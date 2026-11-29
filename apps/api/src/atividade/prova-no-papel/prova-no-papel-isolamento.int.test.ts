import { runInContext, type RequestContext } from '@educa/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { subirApi, type TestApi, type RespostaHttp } from '../../../test/test-api.js'
import { alunosComSessao, criarAtividade, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { novoCodigoDaFolha } from './codigo-da-folha.js'
import { FolhasRepository } from './folhas.repository.js'

/**
 * O isolamento das rotas da lista e da reimpressão (prova-no-papel, 3.0; regra 10; Tech Spec §6 e `cenarios.md` §2): tudo o que a professora de A não alcança responde o mesmo `404` do inexistente, nas duas rotas, e nada é gravado.
 * O repository é provado também sozinho, com o contexto de outra escola e de outro ano: tirar um termo de escopo derruba um caso daqui.
 */
describe('o isolamento das folhas da prova no papel', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  let ana: TestSessao
  let doC: TestSessao
  let daB: TestSessao
  let idA: string
  let idB: string

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const contar = async (tabela: string, filtro: string, valores: unknown[]): Promise<number> => Number((await sql<{ total: string }>(`select count(*) as total from ${tabela} where ${filtro}`, valores))[0]?.total)
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }
  /** O `404` do aluno que não é desta prova (Tech Spec §4): o mesmo corpo para o de outra turma, o da escola B, o professor, a coordenação e o inexistente. */
  const NAO_E_DESTA_PROVA = { status: 404, codigo: 'FOLHA_NAO_E_DESTA_PROVA' }
  const MIN = 60_000

  async function aplicarNoPapel(escola: EscolaComAssistente): Promise<string> {
    const abre = new Date(Date.now() + 24 * 60 * MIN)
    const resposta = await rotas.aplicar(escola.professora, {
      artefatoId: await criarAtividade(bancada, escola),
      turmaId: escola.turma,
      avaliativa: true,
      modo: 'papel_foto',
      versoes: 2,
      janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() },
      embaralhar: { questoes: true, alternativas: false },
    })
    if (resposta.status !== 201) throw new Error(`prova no papel não aplicada: ${String(resposta.status)}`)
    return resposta.corpo['id'] as string
  }

  const lista = (sessao: TestSessao, id: string) => rotas.pedir(sessao, 'GET', `/v1/atividades-aplicadas/${id}/papel/folhas`)
  const reimprimir = (sessao: TestSessao, id: string, alunoId: string) => rotas.pedir(sessao, 'POST', `/v1/atividades-aplicadas/${id}/papel/folhas/${alunoId}/reimpressao`, {})
  const folhasDaAplicacao = (id: string) => sql<{ id: string; aluno_id: string; codigo: string; substituida_em: Date | null }>('select id, aluno_id, codigo, substituida_em from folha_resposta where atividade_aplicada_id = $1 order by id', [id])
  const contexto = (escola: EscolaComAssistente, sessao: TestSessao): RequestContext => ({ requisicaoId: randomUUID(), escolaId: escola.escolaId, usuarioId: sessao.usuarioId, papel: 'professor', sessaoId: sessao.sessaoId, anoLetivoId: escola.anoLetivoId })

  const repositorio = () => new FolhasRepository(bancada.banco)

  /** O PDF dos cadernos (4.0): o `404` é JSON, e nunca um PDF. */
  const pdf = async (sessao: TestSessao, id: string, consulta = ''): Promise<{ status: number; codigo: string | undefined; tipo: string | null }> => {
    const resposta = await fetch(`${api.url}/v1/atividades-aplicadas/${id}/papel/cadernos.pdf${consulta}`, { headers: { Authorization: `Bearer ${await sessao.tokenNovo()}` } })
    const tipo = resposta.headers.get('content-type')
    const codigo = (tipo ?? '').includes('json') ? ((await resposta.json()) as { erro?: { codigo?: string } }).erro?.codigo : undefined
    if (codigo === undefined) await resposta.arrayBuffer()
    return { status: resposta.status, codigo, tipo }
  }
  const NAO_ENCONTRADO_NO_PDF = { status: 404, codigo: 'NAO_ENCONTRADO', tipo: expect.stringContaining('json') as unknown }
  const NAO_E_DESTA_PROVA_NO_PDF = { status: 404, codigo: 'FOLHA_NAO_E_DESTA_PROVA', tipo: expect.stringContaining('json') as unknown }

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, undefined, TEST_APP_OPTIONS)
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
    ;[ana] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana'])) as [TestSessao]
    ;[doC] = (await alunosComSessao(bancada, a, a.outraTurma, ['Aluno Sintético do 2ºC'])) as [TestSessao]
    ;[daB] = (await alunosComSessao(bancada, b, b.turma, ['Aluno Sintético da Escola B'])) as [TestSessao]
    idA = await aplicarNoPapel(a)
    idB = await aplicarNoPapel(b)
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  /** Os dois caminhos de cada caso: a lista e a reimpressão da aplicação dada, do aluno dado. */
  const nasDuasRotas = (sessao: TestSessao, id: string, alunoId: string) => [lista(sessao, id), reimprimir(sessao, id, alunoId)] as const

  describe('quem não alcança a aplicação', () => {
    it('a aplicação da escola B, com o aluno dela, no contexto da A: `404` nas duas rotas, igual ao inexistente, e a folha da B não muda', async () => {
      const antes = await folhasDaAplicacao(idB)
      const inexistente = randomUUID()
      const [comLista, comReimpressao] = await Promise.all(nasDuasRotas(a.professora, idB, daB.usuarioId))
      expect([erro(comLista), erro(comReimpressao)]).toEqual([NAO_ENCONTRADO, NAO_ENCONTRADO])
      const [semLista, semReimpressao] = await Promise.all(nasDuasRotas(a.professora, inexistente, daB.usuarioId))
      // O corpo é o mesmo, menos o id da requisição, que muda a cada chamada.
      const semRequisicao = (resposta: RespostaHttp) => ({ ...resposta.corpo.erro, requisicaoId: undefined })
      expect(semRequisicao(comLista)).toEqual(semRequisicao(semLista))
      expect(semRequisicao(comReimpressao)).toEqual(semRequisicao(semReimpressao))
      expect(await folhasDaAplicacao(idB)).toEqual(antes)
    })

    it('sem vínculo na turma; com vínculo encerrado nela e aberto noutra turma; com vínculo na turma, mas noutra disciplina: `404` em cada rota, embora o vínculo aberto exista', async () => {
      const semVinculo = await bancada.sessao(a.escolaId, 'professor')
      const encerradoNela = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, encerradoNela.usuarioId, a.turma, a.quimica)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, encerradoNela.usuarioId, a.turma])
      await vincularProfessor(bancada, a, encerradoNela.usuarioId, a.outraTurma, a.quimica)
      const antes = await folhasDaAplicacao(idA)
      for (const [nome, sessao] of [
        ['sem vínculo', semVinculo],
        ['vínculo encerrado nela e aberto noutra', encerradoNela],
        ['noutra disciplina (Física no 2ºB)', a.deFisica],
        ['professora de Química da outra turma', a.colega],
      ] as const) {
        const [comLista, comReimpressao] = await Promise.all(nasDuasRotas(sessao, idA, ana.usuarioId))
        expect([nome, erro(comLista)]).toEqual([nome, NAO_ENCONTRADO])
        expect([nome, erro(comReimpressao)]).toEqual([nome, NAO_ENCONTRADO])
      }
      expect(await folhasDaAplicacao(idA)).toEqual(antes)
      // O controle: a dona da aplicação alcança as duas rotas.
      expect((await lista(a.professora, idA)).status).toBe(200)
      expect((await reimprimir(a.professora, idA, ana.usuarioId)).status).toBe(201)
    })

    it('a coordenação, o aluno e a professora de outra escola nas duas rotas: `404`, o do inexistente (a guarda da matriz), e nada é gravado', async () => {
      const antes = await folhasDaAplicacao(idA)
      for (const sessao of [a.coordenacao, ana, b.professora]) {
        const [comLista, comReimpressao] = await Promise.all(nasDuasRotas(sessao, idA, ana.usuarioId))
        expect([erro(comLista), erro(comReimpressao)]).toEqual([NAO_ENCONTRADO, NAO_ENCONTRADO])
      }
      expect(await folhasDaAplicacao(idA)).toEqual(antes)
    })

    it('escola sem ano letivo em curso: `404` nas duas rotas, nada gravado', async () => {
      const antes = await folhasDaAplicacao(idA)
      const situacao = (await sql<{ situacao: string }>('select situacao from ano_letivo where id = $1', [a.anoLetivoId]))[0]?.situacao
      await sql("update ano_letivo set situacao = 'encerrado' where id = $1", [a.anoLetivoId])
      try {
        const [comLista, comReimpressao] = await Promise.all(nasDuasRotas(a.professora, idA, ana.usuarioId))
        expect([erro(comLista), erro(comReimpressao)]).toEqual([NAO_ENCONTRADO, NAO_ENCONTRADO])
      } finally {
        await sql('update ano_letivo set situacao = $2 where id = $1', [a.anoLetivoId, situacao])
      }
      expect(await folhasDaAplicacao(idA)).toEqual(antes)
    })

    it('o id fora do formato é `404` como o inexistente, na aplicação e no aluno', async () => {
      expect(erro(await lista(a.professora, 'nao-e-um-uuid'))).toEqual(NAO_ENCONTRADO)
      expect(erro(await reimprimir(a.professora, idA, 'nao-e-um-uuid'))).toEqual(NAO_ENCONTRADO)
    })
  })

  describe('o `alunoId` da reimpressão', () => {
    it('o aluno de outra turma da A, o da escola B (não `23503`), o professor da A e o inexistente: `404` igual, e nenhuma folha nasce', async () => {
      const [novo] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Que Chegou Depois'])) as [TestSessao]
      const antes = await folhasDaAplicacao(idA)
      const total = await contar('folha_resposta', 'atividade_aplicada_id = $1', [idA])
      for (const alunoId of [doC.usuarioId, daB.usuarioId, a.professora.usuarioId, a.coordenacao.usuarioId, randomUUID()]) {
        const resposta = await reimprimir(a.professora, idA, alunoId)
        expect([alunoId, erro(resposta)]).toEqual([alunoId, NAO_E_DESTA_PROVA])
      }
      expect(await folhasDaAplicacao(idA)).toEqual(antes)
      expect(await contar('folha_resposta', 'atividade_aplicada_id = $1', [idA])).toBe(total)
      // O controle: o aluno da turma que ainda não tem folha ganha a primeira, e a lista o traz.
      const primeira = await reimprimir(a.professora, idA, novo.usuarioId)
      expect(primeira.status).toBe(201)
      expect(await contar('folha_resposta', 'atividade_aplicada_id = $1', [idA])).toBe(total + 1)
    })

    it('o aluno de outra turma da A tem a mesma resposta na lista e não aparece nela', async () => {
      const { corpo } = await lista(a.professora, idA)
      const ids = (corpo['alunos'] as Array<{ alunoId: string }>).map((aluno) => aluno.alunoId)
      expect(ids).toContain(ana.usuarioId)
      expect(ids).not.toContain(doC.usuarioId)
      expect(ids).not.toContain(daB.usuarioId)
    })
  })

  describe('o repository, sozinho, com o contexto de outra escola e de outro ano', () => {
    const emOutroContexto = [
      ['a escola B com o ano dela', () => contexto(b, b.professora)],
      ['o ano da B com a escola A', () => ({ ...contexto(a, a.professora), anoLetivoId: b.anoLetivoId })],
      ['a escola B com o ano da A', () => ({ ...contexto(b, b.professora), anoLetivoId: a.anoLetivoId })],
    ] as const

    it('a aplicação, a lista e as folhas da A voltam vazios no contexto de fora; no da A voltam inteiros', async () => {
      const [ativa] = await folhasDaAplicacao(idA).then((folhas) => folhas.filter((folha) => folha.substituida_em === null))
      expect(ativa).toBeDefined()
      const dentro = await runInContext(contexto(a, a.professora), async () => ({
        aplicacao: (await repositorio().aplicacao(idA))?.id,
        lista: (await repositorio().lista(idA, a.turma)).length,
        ativa: (await repositorio().folhaAtiva(idA, ativa?.aluno_id as string))?.codigo,
        travada: (await repositorio().folhaAtivaTravada(idA, ativa?.aluno_id as string))?.codigo,
      }))
      expect(dentro).toEqual({ aplicacao: idA, lista: expect.any(Number), ativa: ativa?.codigo, travada: ativa?.codigo })
      expect(dentro.lista).toBeGreaterThan(0)
      for (const [nome, fazer] of emOutroContexto) {
        const fora = await runInContext(fazer(), async () => ({
          aplicacao: await repositorio().aplicacao(idA),
          travada: await repositorio().aplicacaoTravada(idA),
          lista: await repositorio().lista(idA, a.turma),
          ativa: await repositorio().folhaAtiva(idA, ativa?.aluno_id as string),
          folhaTravada: await repositorio().folhaAtivaTravada(idA, ativa?.aluno_id as string),
        }))
        expect([nome, fora]).toEqual([nome, { aplicacao: undefined, travada: undefined, lista: [], ativa: undefined, folhaTravada: undefined }])
      }
    })

    it('substituir marca só a folha dada, e uma vez só: a já substituída mantém o instante e a outra do mesmo aluno da turma segue ativa', async () => {
      const [um, dois] = (await alunosComSessao(bancada, a, a.turma, ['Aluno Sintético Do Substituir Um', 'Aluno Sintético Do Substituir Dois'])) as [TestSessao, TestSessao]
      const [folhaUm, folhaDois] = await runInContext(contexto(a, a.professora), async () => {
        const repo = new FolhasRepository(bancada.banco)
        return [await repo.saveSeNaoTemAtiva(idA, um.usuarioId, { versao: 1, codigo: novoCodigoDaFolha() }), await repo.saveSeNaoTemAtiva(idA, dois.usuarioId, { versao: 1, codigo: novoCodigoDaFolha() })]
      })
      const instante = async (id?: string) => (await sql<{ substituida_em: Date | null }>('select substituida_em from folha_resposta where id = $1', [id]))[0]?.substituida_em
      await runInContext(contexto(a, a.professora), () => new FolhasRepository(bancada.banco).substituir(folhaUm?.id as string))
      const primeiro = await instante(folhaUm?.id)
      expect(primeiro).not.toBeNull()
      expect(await instante(folhaDois?.id)).toBeNull()
      await runInContext(contexto(a, a.professora), () => new FolhasRepository(bancada.banco).substituir(folhaUm?.id as string))
      expect(await instante(folhaUm?.id)).toEqual(primeiro)
    })

    it('a versão de menos folhas não alcança as versões da A de fora, e substituir uma folha da A de fora não a marca', async () => {
      const [ativa] = await folhasDaAplicacao(idA).then((folhas) => folhas.filter((folha) => folha.substituida_em === null))
      for (const [nome, fazer] of emOutroContexto) {
        await runInContext(fazer(), async () => {
          await expect(new FolhasRepository(bancada.banco).versaoComMenosFolhas(idA), nome).rejects.toThrow('sem versões')
          await new FolhasRepository(bancada.banco).substituir(ativa?.id as string)
        })
      }
      expect((await sql<{ substituida_em: Date | null }>('select substituida_em from folha_resposta where id = $1', [ativa?.id]))[0]?.substituida_em).toBeNull()
    })
  })

  describe('o PDF dos cadernos (prova-no-papel, 4.0; Tech Spec §6)', () => {
    it('a aplicação da escola B no contexto da A: `404` igual ao do inexistente, sem PDF', async () => {
      expect(await pdf(a.professora, idB)).toEqual(NAO_ENCONTRADO_NO_PDF)
      expect(await pdf(a.professora, randomUUID())).toEqual(NAO_ENCONTRADO_NO_PDF)
      expect(await pdf(a.professora, 'nao-e-um-uuid')).toEqual(NAO_ENCONTRADO_NO_PDF)
    })

    it('sem vínculo; com vínculo encerrado na turma e aberto noutra; noutra disciplina; a colega de outra turma: `404`, um caso cada, embora o vínculo aberto exista', async () => {
      const semVinculo = await bancada.sessao(a.escolaId, 'professor')
      const encerradoNela = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, encerradoNela.usuarioId, a.turma, a.quimica)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, encerradoNela.usuarioId, a.turma])
      await vincularProfessor(bancada, a, encerradoNela.usuarioId, a.outraTurma, a.quimica)
      for (const [nome, sessao] of [
        ['sem vínculo', semVinculo],
        ['vínculo encerrado nela e aberto noutra', encerradoNela],
        ['noutra disciplina (Física no 2ºB)', a.deFisica],
        ['a colega de Química da outra turma', a.colega],
      ] as const) expect([nome, await pdf(sessao, idA)]).toEqual([nome, NAO_ENCONTRADO_NO_PDF])
      // O controle: a dona da aplicação recebe o PDF.
      expect(await pdf(a.professora, idA)).toMatchObject({ status: 200, tipo: 'application/pdf' })
    })

    it('a coordenação, o aluno e a professora de outra escola: `404`, o do inexistente (a guarda da matriz), e não `403`', async () => {
      for (const sessao of [a.coordenacao, ana, b.professora]) expect(await pdf(sessao, idA)).toEqual(NAO_ENCONTRADO_NO_PDF)
    })

    it('o `alunoId` de outra turma da A, o da escola B, o professor, a coordenação e o inexistente: o mesmo `404` de "não é desta prova"', async () => {
      for (const alunoId of [doC.usuarioId, daB.usuarioId, a.professora.usuarioId, a.coordenacao.usuarioId, randomUUID()]) expect([alunoId, await pdf(a.professora, idA, `?alunoId=${alunoId}`)]).toEqual([alunoId, NAO_E_DESTA_PROVA_NO_PDF])
      // O `alunoId` fora do formato de UUID é o mesmo erro (o schema da consulta), e a do aluno da turma que tem folha passa.
      expect(await pdf(a.professora, idA, '?alunoId=nao-e-um-uuid')).toEqual(NAO_E_DESTA_PROVA_NO_PDF)
      expect(await pdf(a.professora, idA, `?alunoId=${ana.usuarioId}`)).toMatchObject({ status: 200, tipo: 'application/pdf' })
    })

    it('escola sem ano letivo em curso (a virada do ano com a prova aberta): `404`', async () => {
      const situacao = (await sql<{ situacao: string }>('select situacao from ano_letivo where id = $1', [a.anoLetivoId]))[0]?.situacao
      await sql("update ano_letivo set situacao = 'encerrado' where id = $1", [a.anoLetivoId])
      try {
        expect(await pdf(a.professora, idA)).toEqual(NAO_ENCONTRADO_NO_PDF)
      } finally {
        await sql('update ano_letivo set situacao = $2 where id = $1', [a.anoLetivoId, situacao])
      }
    })

    it('o repository, sozinho, com o contexto de outra escola e de outro ano: a prova e os alunos com folha da A voltam vazios; no da A voltam inteiros', async () => {
      const dentro = await runInContext(contexto(a, a.professora), async () => ({ prova: await repositorio().prova(idA), alunos: await repositorio().alunosParaImprimir(idA) }))
      expect(dentro.prova?.turma).toBeDefined()
      expect(dentro.alunos.map((aluno) => aluno.alunoId)).toContain(ana.usuarioId)
      for (const [nome, fazer] of [
        ['a escola B com o ano dela', () => contexto(b, b.professora)],
        ['o ano da B com a escola A', () => ({ ...contexto(a, a.professora), anoLetivoId: b.anoLetivoId })],
        ['a escola B com o ano da A', () => ({ ...contexto(b, b.professora), anoLetivoId: a.anoLetivoId })],
      ] as const) {
        const fora = await runInContext(fazer(), async () => ({ prova: await repositorio().prova(idA), alunos: await repositorio().alunosParaImprimir(idA), um: await repositorio().alunosParaImprimir(idA, ana.usuarioId) }))
        expect([nome, fora]).toEqual([nome, { prova: undefined, alunos: [], um: [] }])
      }
    })
  })
})
