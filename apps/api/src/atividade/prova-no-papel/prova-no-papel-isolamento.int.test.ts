import { runInContext, type RequestContext } from '@educa/core'
import { randomUUID } from 'node:crypto'
import { conteudoDeAtividadeSchema } from '@educa/shared'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { subirApi, type TestApi, type RespostaHttp } from '../../../test/test-api.js'
import { alunosComSessao, aplicarAtividade, conteudoDeTeste, criarAtividade, encerrarAtividade, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { CorrecaoDiscursivaRepository } from '../discursiva/correcao-discursiva.repository.js'
import { TEST_APP_OPTIONS } from '../../../test/test-config.js'
import { novoCodigoDaFolha } from './codigo-da-folha.js'
import { FolhasRepository } from './folhas.repository.js'
import { RespostasDoPapelRepository } from './respostas-do-papel.repository.js'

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

  /** O PDF dos cadernos (4.0), ou o da folha das discursivas: o `404` é JSON, e nunca um PDF. */
  const pdf = async (sessao: TestSessao, id: string, consulta = '', documento: 'cadernos' | 'discursivas' = 'cadernos'): Promise<{ status: number; codigo: string | undefined; tipo: string | null }> => {
    const resposta = await fetch(`${api.url}/v1/atividades-aplicadas/${id}/papel/${documento}.pdf${consulta}`, { headers: { Authorization: `Bearer ${await sessao.tokenNovo()}` } })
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

  describe('a leitura da folha (prova-no-papel, 5.0; Tech Spec §6)', () => {
    const MARCAS = [{ posicao: 1, marca: 'A', conferida: false }]
    const ler = (sessao: TestSessao, id: string, codigo: string, substituir = false) => rotas.pedir(sessao, 'PUT', `/v1/atividades-aplicadas/${id}/papel/leituras/${codigo}`, { marcas: MARCAS, substituir })
    const codigoAtivo = async (id: string, alunoId: string) => (await sql<{ codigo: string }>('select codigo from folha_resposta where atividade_aplicada_id = $1 and aluno_id = $2 and substituida_em is null', [id, alunoId]))[0]?.codigo as string
    const gravado = async (escolaId: string) => ({
      tentativas: await contar('tentativa_atividade', 'escola_id = $1', [escolaId]),
      respostas: await contar('resposta_atividade', 'escola_id = $1', [escolaId]),
    })
    /** O `404` do inexistente: o corpo que toda recusa tem de repetir, menos o id da requisição. */
    const corpoDoInexistente = async () => {
      const resposta = await ler(a.professora, idA, '0123456789AB')
      return { status: resposta.status, erro: { ...resposta.corpo.erro, requisicaoId: undefined } }
    }
    const semRequisicao = (resposta: RespostaHttp) => ({ status: resposta.status, erro: { ...resposta.corpo.erro, requisicaoId: undefined } })

    it('o código da escola A lido por quem não alcança a aplicação (a professora da B, sem vínculo, vínculo encerrado, outra disciplina, outra turma): `404` igual, e nada é gravado', async () => {
      const codigo = await codigoAtivo(idA, ana.usuarioId)
      const semVinculo = await bancada.sessao(a.escolaId, 'professor')
      const encerradoNela = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, encerradoNela.usuarioId, a.turma, a.quimica)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, encerradoNela.usuarioId, a.turma])
      await vincularProfessor(bancada, a, encerradoNela.usuarioId, a.outraTurma, a.quimica)
      const antes = [await gravado(a.escolaId), await gravado(b.escolaId)]
      const inexistente = await rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${randomUUID()}/papel/leituras/${codigo}`, { marcas: MARCAS })
      expect(erro(inexistente)).toEqual(NAO_ENCONTRADO)
      for (const [nome, sessao] of [
        ['a professora da escola B', b.professora],
        ['sem vínculo', semVinculo],
        ['vínculo encerrado nela e aberto noutra', encerradoNela],
        ['noutra disciplina (Física no 2ºB)', a.deFisica],
        ['a professora de Química da outra turma', a.colega],
      ] as const) {
        const resposta = await ler(sessao, idA, codigo)
        expect([nome, semRequisicao(resposta)]).toEqual([nome, semRequisicao(inexistente)])
      }
      expect([await gravado(a.escolaId), await gravado(b.escolaId)]).toEqual(antes)
      // A aplicação da B, com a folha da B, na mão da professora da A: o mesmo `404` do código que não é da prova.
      const codigoDaB = await codigoAtivo(idB, daB.usuarioId)
      expect(semRequisicao(await ler(a.professora, idB, codigoDaB))).toEqual(semRequisicao(inexistente))
      expect([await gravado(a.escolaId), await gravado(b.escolaId)]).toEqual(antes)
      // O controle: a dona da aplicação grava.
      expect((await ler(a.professora, idA, codigo)).status).toBe(200)
    })

    it('o código da B na aplicação da A, e o da A na da B, com a professora de cada uma: `404` do código que não é da prova, e nada é gravado', async () => {
      const antes = [await gravado(a.escolaId), await gravado(b.escolaId)]
      const doInexistente = await corpoDoInexistente()
      const codigoDaA = await codigoAtivo(idA, ana.usuarioId)
      const codigoDaB = await codigoAtivo(idB, daB.usuarioId)
      // O código da B na aplicação da A, e o da A na da B, cada um com a professora da própria escola: o corpo é o do código que não existe.
      for (const resposta of [await ler(a.professora, idA, codigoDaB), await ler(b.professora, idB, codigoDaA)]) expect(semRequisicao(resposta)).toEqual(doInexistente)
      // A professora da B com o código dela na aplicação da A não alcança a aplicação: é o `404` da aplicação que não existe, o mesmo de uma aplicação inventada.
      const daAplicacaoInventada = await rotas.pedir(b.professora, 'PUT', `/v1/atividades-aplicadas/${randomUUID()}/papel/leituras/${codigoDaB}`, { marcas: MARCAS })
      expect(semRequisicao(await ler(b.professora, idA, codigoDaB))).toEqual(semRequisicao(daAplicacaoInventada))
      expect([await gravado(a.escolaId), await gravado(b.escolaId)]).toEqual(antes)
    })

    it('a coordenação e o aluno não leem folha: `404`, o do inexistente (a guarda da matriz), e nada é gravado', async () => {
      const codigo = await codigoAtivo(idA, ana.usuarioId)
      const antes = await gravado(a.escolaId)
      for (const sessao of [a.coordenacao, ana]) {
        const resposta = await ler(sessao, idA, codigo)
        expect(erro(resposta)).toEqual(NAO_ENCONTRADO)
      }
      expect(await gravado(a.escolaId)).toEqual(antes)
    })

    it('escola sem ano letivo em curso (a virada do ano com a prova aberta): `404` e nada gravado', async () => {
      const codigo = await codigoAtivo(idA, ana.usuarioId)
      const antes = await gravado(a.escolaId)
      const situacao = (await sql<{ situacao: string }>('select situacao from ano_letivo where id = $1', [a.anoLetivoId]))[0]?.situacao
      await sql("update ano_letivo set situacao = 'encerrado' where id = $1", [a.anoLetivoId])
      try {
        expect(erro(await ler(a.professora, idA, codigo)).status).toBe(404)
      } finally {
        await sql('update ano_letivo set situacao = $2 where id = $1', [a.anoLetivoId, situacao])
      }
      expect(await gravado(a.escolaId)).toEqual(antes)
    })

    it('os repositories, sozinhos, sem os outros termos: o código é da aplicação e do aluno dela, a ordem é da aplicação e da versão, e a tentativa e as respostas são do aluno desta aplicação', async () => {
      const outra = await aplicarNoPapel(a)
      const codigoDeAna = await codigoAtivo(idA, ana.usuarioId)
      const codigoDaOutra = await codigoAtivo(outra, ana.usuarioId)
      // A aluna lê as duas provas, e só a da `idA` tem a leitura que o resto do caso procura.
      expect((await ler(a.professora, idA, codigoDeAna)).status).toBe(200)
      const ordemDe = async (id: string, numero: number) => (await sql<{ ordem: unknown }>('select ordem from versao_da_prova where atividade_aplicada_id = $1 and numero = $2', [id, numero]))[0]?.ordem
      await sql('update versao_da_prova set ordem = $2 where atividade_aplicada_id = $1 and numero = 1', [outra, JSON.stringify({ questoes: [5, 4, 3, 2, 1], alternativas: Array.from({ length: 5 }, () => [3, 2, 1, 0]) })])
      expect(await ordemDe(idA, 1)).not.toEqual(await ordemDe(outra, 1))
      expect(await ordemDe(idA, 1)).not.toEqual(await ordemDe(idA, 2))
      const resposta = new RespostasDoPapelRepository(bancada.banco)
      await runInContext(contexto(a, a.professora), async () => {
        // O código de uma prova não é o da outra, nem o substituído; a ordem é a da aplicação e da versão que se pede.
        expect((await repositorio().folhaDoCodigoTravada(idA, codigoDeAna))?.alunoId).toBe(ana.usuarioId)
        expect(await repositorio().folhaDoCodigoTravada(idA, codigoDaOutra)).toBeUndefined()
        expect(await repositorio().folhaDoCodigoTravada(outra, codigoDeAna)).toBeUndefined()
        expect(await repositorio().folhaDoCodigoTravada(idA, '0123456789AB')).toBeUndefined()
        expect(await repositorio().ordemDaVersao(idA, 1)).toEqual(await ordemDe(idA, 1))
        expect(await repositorio().ordemDaVersao(outra, 1)).toEqual(await ordemDe(outra, 1))
        expect(await repositorio().ordemDaVersao(idA, 2)).toEqual(await ordemDe(idA, 2))
        // A tentativa e as respostas são da aluna e da prova: a outra prova, e a colega que não leu, não as têm.
        expect(await resposta.hasTentativa(idA, ana.usuarioId)).toBe(true)
        expect(await resposta.hasTentativa(outra, ana.usuarioId)).toBe(false)
        expect(await resposta.hasTentativa(idA, doC.usuarioId)).toBe(false)
        expect(await resposta.respostas(idA, ana.usuarioId)).toHaveLength(1)
        expect(await resposta.respostas(outra, ana.usuarioId)).toEqual([])
        expect(await resposta.respostas(idA, doC.usuarioId)).toEqual([])
      })
    })

    it('a troca das respostas, sozinha, com o contexto de outra escola e de outro ano: não apaga nada e não grava; no contexto da A troca só a aluna e a prova dadas', async () => {
      const outra = await aplicarNoPapel(a)
      const [colega] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Colega Da Troca'])) as [TestSessao]
      // A colega entrou depois de `idA` ser aplicada: a primeira folha dela é a da reimpressão.
      expect((await reimprimir(a.professora, idA, colega.usuarioId)).status).toBe(201)
      for (const [aplicacao, aluna] of [[idA, ana], [idA, colega], [outra, ana]] as const) expect((await ler(a.professora, aplicacao, await codigoAtivo(aplicacao, aluna.usuarioId))).status).toBe(200)
      const respostasDe = (id: string, aluna: TestSessao) => sql('select questao, alternativa, anulada, origem, registrada_por from resposta_atividade where atividade_aplicada_id = $1 and aluno_id = $2 order by questao', [id, aluna.usuarioId])
      const antes = { daAluna: await respostasDe(idA, ana), daColega: await respostasDe(idA, colega), daOutraProva: await respostasDe(outra, ana) }
      const troca = [{ questao: 3, alternativa: 2, anulada: false, origem: 'leitura' as const }]
      const emOutroContexto = [
        ['a escola B com o ano dela', () => contexto(b, b.professora)],
        ['o ano da B com a escola A', () => ({ ...contexto(a, a.professora), anoLetivoId: b.anoLetivoId })],
        ['a escola B com o ano da A', () => ({ ...contexto(b, b.professora), anoLetivoId: a.anoLetivoId })],
      ] as const
      for (const [nome, fazer] of emOutroContexto) {
        // O `delete` casa com nada, e a gravação seguinte falha pela chave estrangeira: com um termo de escopo a menos, o `delete` apagava a aluna antes de o erro vir.
        await expect(runInContext(fazer(), () => new RespostasDoPapelRepository(bancada.banco).substituir(idA, ana.usuarioId, troca)), nome).rejects.toThrow()
        expect([nome, await respostasDe(idA, ana)]).toEqual([nome, antes.daAluna])
      }
      // Sem respostas não se grava: o `values([])` do drizzle diria outra coisa, e a troca vazia apagaria a aluna sem nada no lugar.
      await expect(runInContext(contexto(a, a.professora), () => new RespostasDoPapelRepository(bancada.banco).saveRespostas(idA, ana.usuarioId, []))).rejects.toThrow('gravação sem respostas')
      expect(await respostasDe(idA, ana)).toEqual(antes.daAluna)
      await runInContext(contexto(a, a.professora), () => new RespostasDoPapelRepository(bancada.banco).substituir(idA, ana.usuarioId, troca))
      expect((await respostasDe(idA, ana)).map((linha) => linha['questao'])).toEqual([3])
      expect(await respostasDe(idA, colega)).toEqual(antes.daColega)
      expect(await respostasDe(outra, ana)).toEqual(antes.daOutraProva)
    })

    it('os repositories, sozinhos, com o contexto de outra escola e de outro ano: o código da A, a ordem da versão e a tentativa voltam vazios; no contexto da A voltam inteiros', async () => {
      const aluno = ana.usuarioId
      const codigo = await codigoAtivo(idA, aluno)
      const emOutroContexto = [
        ['a escola B com o ano dela', () => contexto(b, b.professora)],
        ['o ano da B com a escola A', () => ({ ...contexto(a, a.professora), anoLetivoId: b.anoLetivoId })],
        ['a escola B com o ano da A', () => ({ ...contexto(b, b.professora), anoLetivoId: a.anoLetivoId })],
      ] as const
      // A aluna já leu a folha: sem a tentativa e a resposta gravadas, "voltam vazios" fora do contexto não provaria nada.
      expect((await ler(a.professora, idA, codigo, true)).status).toBe(200)
      const dentro = await runInContext(contexto(a, a.professora), async () => ({
        folha: (await repositorio().folhaDoCodigoTravada(idA, codigo))?.alunoId,
        ordem: await repositorio().ordemDaVersao(idA, 1),
        tentativa: await new RespostasDoPapelRepository(bancada.banco).hasTentativa(idA, aluno),
        respostas: (await new RespostasDoPapelRepository(bancada.banco).respostas(idA, aluno)).length,
      }))
      expect(dentro.folha).toBe(aluno)
      expect(dentro.ordem).toBeDefined()
      expect([dentro.tentativa, dentro.respostas]).toEqual([true, 1])
      for (const [nome, fazer] of emOutroContexto) {
        const fora = await runInContext(fazer(), async () => ({
          folha: await repositorio().folhaDoCodigoTravada(idA, codigo),
          ordem: await repositorio().ordemDaVersao(idA, 1),
          tentativa: await new RespostasDoPapelRepository(bancada.banco).hasTentativa(idA, aluno),
          respostas: await new RespostasDoPapelRepository(bancada.banco).respostas(idA, aluno),
        }))
        expect([nome, fora]).toEqual([nome, { folha: undefined, ordem: undefined, tentativa: false, respostas: [] }])
      }
    })
  })

  describe('o lançamento à mão e o desfazer (prova-no-papel, 6.0; Tech Spec §6)', () => {
    const MARCAS = [{ posicao: 1, marca: 'A' }]
    const lancar = (sessao: TestSessao, id: string, alunoId: string) => rotas.pedir(sessao, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${alunoId}/respostas`, { marcas: MARCAS })
    const desfazer = (sessao: TestSessao, id: string, alunoId: string) => rotas.pedir(sessao, 'DELETE', `/v1/atividades-aplicadas/${id}/papel/alunos/${alunoId}/respostas`)
    /** As duas rotas, um caso cada uma: o nome vai na asserção para dizer qual delas falhou. Cada uma só dispara quando o caso a chama (`await resposta()`), uma depois da outra: o motivo da falha não depende de qual chegou primeiro. */
    const nasDuasRotasDoLancamento = (sessao: TestSessao, id: string, alunoId: string) => [['PUT', () => lancar(sessao, id, alunoId)], ['DELETE', () => desfazer(sessao, id, alunoId)]] as const
    const gravado = async (escolaId: string) => ({
      tentativas: await contar('tentativa_atividade', 'escola_id = $1', [escolaId]),
      respostas: await contar('resposta_atividade', 'escola_id = $1', [escolaId]),
      auditorias: await contar('auditoria', "escola_id = $1 and acao like 'prova_papel.%'", [escolaId]),
    })
    const semRequisicao = (resposta: RespostaHttp) => ({ status: resposta.status, erro: { ...resposta.corpo.erro, requisicaoId: undefined } })

    it('a aplicação da escola B, com o aluno dela, no contexto da A: `404` do inexistente nas duas rotas, e a B não muda', async () => {
      const antes = [await gravado(a.escolaId), await gravado(b.escolaId)]
      // A aluna da B já tem o que desfazer: sem o escopo, o desfazer a apagaria.
      expect((await lancar(b.professora, idB, daB.usuarioId)).status).toBe(204)
      const daBantes = await gravado(b.escolaId)
      const inexistente = randomUUID()
      for (const [rota, resposta] of nasDuasRotasDoLancamento(a.professora, idB, daB.usuarioId)) {
        const [comAplicacaoDaB, comAplicacaoInventada] = [await resposta(), await (rota === 'PUT' ? lancar(a.professora, inexistente, daB.usuarioId) : desfazer(a.professora, inexistente, daB.usuarioId))]
        expect([rota, erro(comAplicacaoDaB)]).toEqual([rota, NAO_ENCONTRADO])
        expect([rota, semRequisicao(comAplicacaoDaB)]).toEqual([rota, semRequisicao(comAplicacaoInventada)])
      }
      expect(await gravado(b.escolaId)).toEqual(daBantes)
      expect(await gravado(a.escolaId)).toEqual(antes[0])
      // A aluna da B segue com a tentativa dela.
      expect(await contar('tentativa_atividade', 'atividade_aplicada_id = $1', [idB])).toBe(1)
    })

    it('sem vínculo na turma; com vínculo encerrado nela e aberto noutra; com vínculo na turma, mas noutra disciplina; a colega de outra turma: `404` em cada rota, e a tentativa da aluna fica', async () => {
      const semVinculo = await bancada.sessao(a.escolaId, 'professor')
      const encerradoNela = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, encerradoNela.usuarioId, a.turma, a.quimica)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, encerradoNela.usuarioId, a.turma])
      await vincularProfessor(bancada, a, encerradoNela.usuarioId, a.outraTurma, a.quimica)
      // A aluna já tem respostas: o desfazer de quem não alcança a aplicação apagaria algo se a conferência faltasse.
      expect((await lancar(a.professora, idA, ana.usuarioId)).status).toBe(204)
      const antes = await gravado(a.escolaId)
      for (const [nome, sessao] of [
        ['sem vínculo', semVinculo],
        ['vínculo encerrado nela e aberto noutra', encerradoNela],
        ['noutra disciplina (Física no 2ºB)', a.deFisica],
        ['a professora de Química da outra turma', a.colega],
      ] as const) {
        for (const [rota, resposta] of nasDuasRotasDoLancamento(sessao, idA, ana.usuarioId)) expect([nome, rota, erro(await resposta())]).toEqual([nome, rota, NAO_ENCONTRADO])
      }
      expect(await gravado(a.escolaId)).toEqual(antes)
      // O controle: a dona da aplicação alcança as duas rotas.
      expect((await desfazer(a.professora, idA, ana.usuarioId)).status).toBe(204)
      expect((await gravado(a.escolaId)).tentativas).toBe(antes.tentativas - 1)
    })

    it('escola sem ano letivo em curso (a virada do ano com a prova aberta): `404` nas duas rotas, e nada é gravado nem apagado', async () => {
      expect((await lancar(a.professora, idA, ana.usuarioId)).status).toBe(204)
      const antes = await gravado(a.escolaId)
      const situacao = (await sql<{ situacao: string }>('select situacao from ano_letivo where id = $1', [a.anoLetivoId]))[0]?.situacao
      await sql("update ano_letivo set situacao = 'encerrado' where id = $1", [a.anoLetivoId])
      try {
        for (const [rota, resposta] of nasDuasRotasDoLancamento(a.professora, idA, ana.usuarioId)) expect([rota, erro(await resposta())]).toEqual([rota, NAO_ENCONTRADO])
      } finally {
        await sql('update ano_letivo set situacao = $2 where id = $1', [a.anoLetivoId, situacao])
      }
      expect(await gravado(a.escolaId)).toEqual(antes)
      expect((await desfazer(a.professora, idA, ana.usuarioId)).status).toBe(204)
    })

    it('o `alunoId` de outra turma da A: `404` de "não é desta prova" nas duas rotas, nada gravado, e a tentativa dele noutra prova fica', async () => {
      // O aluno do 2ºC já tem tentativa na prova do 2ºC (aplicada pela professora de lá): o desfazer e o lançamento de `idA` não podem tocar nela.
      const abre = new Date(Date.now() + 24 * 60 * MIN)
      const noC = await rotas.aplicar(a.colega, {
        artefatoId: await criarAtividade(bancada, a, { turmaId: a.outraTurma }),
        turmaId: a.outraTurma,
        avaliativa: true,
        modo: 'papel_foto',
        versoes: 2,
        janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() },
        embaralhar: { questoes: true, alternativas: false },
      })
      expect(noC.status).toBe(201)
      const idC = noC.corpo['id'] as string
      expect((await rotas.pedir(a.colega, 'PUT', `/v1/atividades-aplicadas/${idC}/papel/alunos/${doC.usuarioId}/respostas`, { marcas: MARCAS })).status).toBe(204)
      const dele = () => sql('select r.questao, r.alternativa, r.anulada, r.origem, r.registrada_por, t.id as tentativa from resposta_atividade r join tentativa_atividade t on t.escola_id = r.escola_id and t.atividade_aplicada_id = r.atividade_aplicada_id and t.aluno_id = r.aluno_id where r.atividade_aplicada_id = $1 and r.aluno_id = $2 order by r.questao', [idC, doC.usuarioId])
      const dDoC = await dele()
      expect(dDoC.length).toBeGreaterThan(0)
      const antes = await gravado(a.escolaId)
      for (const [rota, resposta] of nasDuasRotasDoLancamento(a.professora, idA, doC.usuarioId)) expect([rota, erro(await resposta())]).toEqual([rota, NAO_E_DESTA_PROVA])
      expect(await gravado(a.escolaId)).toEqual(antes)
      expect(await dele()).toEqual(dDoC)
    })

    it('o `alunoId` da escola B, o professor, a coordenação e o inexistente: `404` igual ao do aluno de outra turma (não `23503`) nas duas rotas, e nada é gravado', async () => {
      const antes = [await gravado(a.escolaId), await gravado(b.escolaId)]
      for (const alunoId of [daB.usuarioId, a.professora.usuarioId, a.coordenacao.usuarioId, randomUUID()]) {
        for (const [rota, resposta] of nasDuasRotasDoLancamento(a.professora, idA, alunoId)) expect([alunoId, rota, erro(await resposta())]).toEqual([alunoId, rota, NAO_E_DESTA_PROVA])
      }
      expect([await gravado(a.escolaId), await gravado(b.escolaId)]).toEqual(antes)
    })

    it('o `alunoId` ou a aplicação fora do formato de UUID: `404` do inexistente, como a reimpressão', async () => {
      for (const [rota, resposta] of nasDuasRotasDoLancamento(a.professora, idA, 'nao-e-um-uuid')) expect([rota, erro(await resposta())]).toEqual([rota, NAO_ENCONTRADO])
      for (const [rota, resposta] of nasDuasRotasDoLancamento(a.professora, 'nao-e-um-uuid', ana.usuarioId)) expect([rota, erro(await resposta())]).toEqual([rota, NAO_ENCONTRADO])
    })

    it('a coordenação, o aluno e a professora de outra escola: `404`, o do inexistente (a guarda da matriz), e não `403`, nas duas rotas; nada é gravado nem apagado', async () => {
      expect((await lancar(a.professora, idA, ana.usuarioId)).status).toBe(204)
      const antes = await gravado(a.escolaId)
      for (const [nome, sessao] of [['a coordenação', a.coordenacao], ['a aluna', ana], ['a professora da B', b.professora]] as const) {
        for (const [rota, resposta] of nasDuasRotasDoLancamento(sessao, idA, ana.usuarioId)) expect([nome, rota, erro(await resposta())]).toEqual([nome, rota, NAO_ENCONTRADO])
      }
      expect(await gravado(a.escolaId)).toEqual(antes)
      expect((await desfazer(a.professora, idA, ana.usuarioId)).status).toBe(204)
    })

    it('o repository, sozinho, com o contexto de outra escola e de outro ano: o desfazer não apaga a tentativa nem as respostas da A; no contexto da A apaga só as do aluno e da prova dados', async () => {
      const outra = await aplicarNoPapel(a)
      const [colega] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Colega Do Desfazer'])) as [TestSessao]
      // A colega entrou depois de `idA` ser aplicada: a primeira folha dela é a da reimpressão.
      expect((await reimprimir(a.professora, idA, colega.usuarioId)).status).toBe(201)
      for (const [aplicacao, aluna] of [[idA, ana], [idA, colega], [outra, ana]] as const) expect((await lancar(a.professora, aplicacao, aluna.usuarioId)).status).toBe(204)
      const respostasDe = (id: string, aluna: TestSessao) => sql('select questao, alternativa, anulada, origem, registrada_por from resposta_atividade where atividade_aplicada_id = $1 and aluno_id = $2 order by questao', [id, aluna.usuarioId])
      const tentativasDe = (id: string, aluna: TestSessao) => contar('tentativa_atividade', 'atividade_aplicada_id = $1 and aluno_id = $2', [id, aluna.usuarioId])
      const antes = { daAluna: await respostasDe(idA, ana), daColega: await respostasDe(idA, colega), daOutraProva: await respostasDe(outra, ana) }
      expect(antes.daAluna.length).toBeGreaterThan(0)
      for (const [nome, fazer] of [
        ['a escola B com o ano dela', () => contexto(b, b.professora)],
        ['o ano da B com a escola A', () => ({ ...contexto(a, a.professora), anoLetivoId: b.anoLetivoId })],
        ['a escola B com o ano da A', () => ({ ...contexto(b, b.professora), anoLetivoId: a.anoLetivoId })],
      ] as const) {
        expect([nome, await runInContext(fazer(), () => new RespostasDoPapelRepository(bancada.banco).desfazer(idA, ana.usuarioId))]).toEqual([nome, false])
        expect([nome, await respostasDe(idA, ana), await tentativasDe(idA, ana)]).toEqual([nome, antes.daAluna, 1])
      }
      expect(await runInContext(contexto(a, a.professora), () => new RespostasDoPapelRepository(bancada.banco).desfazer(idA, ana.usuarioId))).toBe(true)
      expect([await respostasDe(idA, ana), await tentativasDe(idA, ana)]).toEqual([[], 0])
      expect(await respostasDe(idA, colega)).toEqual(antes.daColega)
      expect(await respostasDe(outra, ana)).toEqual(antes.daOutraProva)
      expect(await tentativasDe(idA, colega)).toBe(1)
      expect(await tentativasDe(outra, ana)).toBe(1)
    })
  })

  describe('a folha das discursivas (assistente-e-papel-na-discursiva, 5.0; cenarios.md §2)', () => {
    const folha = (sessao: TestSessao, id: string) => pdf(sessao, id, '', 'discursivas')
    /** A mista aplicada no papel, na escola dada. */
    async function aplicarMista(escola: EscolaComAssistente): Promise<string> {
      const rubrica = { criterios: [{ nome: 'Argumentação', niveis: [{ nome: 'Ausente', descricao: 'Sem.' }, { nome: 'Presente', descricao: 'Com.' }] }] }
      const conteudo = conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(escola.materialId, `Mista do isolamento ${randomUUID()}`), discursivas: [{ formato: 'discursiva', enunciado: 'Explique.', habilidade: null, limiteDeCaracteres: 800, rubrica }] })
      const abre = new Date(Date.now() + 24 * 60 * MIN)
      const resposta = await rotas.aplicar(escola.professora, { artefatoId: await criarAtividade(bancada, escola, { conteudo }), turmaId: escola.turma, avaliativa: true, modo: 'papel_foto', versoes: 1, janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() }, embaralhar: { questoes: false, alternativas: false } })
      if (resposta.status !== 201) throw new Error(`mista não aplicada: ${String(resposta.status)}`)
      return resposta.corpo['id'] as string
    }

    it('a aplicação da escola B, o colega sem vínculo, o vínculo encerrado nela e aberto noutra, a coordenação, o aluno e o ano encerrado: o `404` do inexistente; a dona recebe o PDF', async () => {
      const daA = await aplicarMista(a)
      const daB = await aplicarMista(b)
      const semVinculo = await bancada.sessao(a.escolaId, 'professor')
      const encerradoNela = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, encerradoNela.usuarioId, a.turma, a.quimica)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, encerradoNela.usuarioId, a.turma])
      await vincularProfessor(bancada, a, encerradoNela.usuarioId, a.outraTurma, a.quimica)
      expect(await folha(a.professora, daB)).toEqual(NAO_ENCONTRADO_NO_PDF)
      expect(await folha(a.professora, randomUUID())).toEqual(NAO_ENCONTRADO_NO_PDF)
      expect(await folha(a.professora, 'nao-e-um-uuid')).toEqual(NAO_ENCONTRADO_NO_PDF)
      for (const [nome, sessao] of [
        ['sem vínculo', semVinculo],
        ['vínculo encerrado nela e aberto noutra', encerradoNela],
        ['a colega de Química da outra turma', a.colega],
        ['a coordenação', a.coordenacao],
        ['o aluno', ana],
        ['a professora de outra escola', b.professora],
      ] as const) expect([nome, await folha(sessao, daA)]).toEqual([nome, NAO_ENCONTRADO_NO_PDF])
      // O controle: cada dona recebe a sua.
      expect(await folha(a.professora, daA)).toMatchObject({ status: 200, tipo: 'application/pdf' })
      expect(await folha(b.professora, daB)).toMatchObject({ status: 200, tipo: 'application/pdf' })
      const situacao = (await sql<{ situacao: string }>('select situacao from ano_letivo where id = $1', [a.anoLetivoId]))[0]?.situacao
      await sql("update ano_letivo set situacao = 'encerrado' where id = $1", [a.anoLetivoId])
      try {
        expect(await folha(a.professora, daA)).toEqual(NAO_ENCONTRADO_NO_PDF)
      } finally {
        await sql('update ano_letivo set situacao = $2 where id = $1', [a.anoLetivoId, situacao])
      }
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

  describe('o lançamento das discursivas (assistente-e-papel-na-discursiva, 7.0)', () => {
    const DISCURSIVA = {
      formato: 'discursiva',
      enunciado: 'Enunciado sintético do isolamento.',
      habilidade: null,
      limiteDeCaracteres: 800,
      rubrica: { criterios: [{ nome: 'Argumentação', niveis: [{ nome: 'Ausente', descricao: 'Sem argumento sintético.' }, { nome: 'Presente', descricao: 'Com argumento sintético.' }] }] },
    }
    let presente: TestSessao
    let faltou: TestSessao
    let deOutraAplicacao: TestSessao
    let presenteDaB: TestSessao
    let encerradaA: string
    let encerradaB: string

    /** A aplicação no papel encerrada, com três objetivas (1 a 3), a discursiva 4 e os presentes dados. */
    async function encerradaNoPapel(escola: EscolaComAssistente, presentes: readonly TestSessao[], antesDeEncerrar: () => Promise<unknown> = () => Promise.resolve()): Promise<string> {
      const titulo = `Mista sintética ${randomUUID()}`
      const conteudo = conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(escola.materialId, titulo, [0, 1, 2]), discursivas: [DISCURSIVA] })
      const abre = new Date(Date.now() + 24 * 60 * MIN)
      const id = await aplicarAtividade(rotas, escola.professora, await criarAtividade(bancada, escola, { turmaId: escola.turma, conteudo }), escola.turma, true, {
        modo: 'papel_foto',
        versoes: 1,
        janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() },
        embaralhar: { questoes: false, alternativas: false },
      })
      const marcas = [1, 2, 3].map((posicao) => ({ posicao, marca: 'branco' }))
      for (const aluno of presentes) expect((await rotas.pedir(escola.professora, 'PUT', `/v1/atividades-aplicadas/${id}/papel/alunos/${aluno.usuarioId}/respostas`, { marcas })).status).toBe(204)
      await antesDeEncerrar()
      await encerrarAtividade(rotas, escola.professora, id)
      return id
    }

    const caminho = (id: string, alunoId: string): string => `/v1/atividades-aplicadas/${id}/papel/alunos/${alunoId}/discursivas`
    const CORPO = { niveis: [1], devolutiva: null }
    const asDuasRotas = async (sessao: TestSessao, id: string, alunoId: string, corpo: unknown = CORPO) => [
      erro(await rotas.pedir(sessao, 'GET', caminho(id, alunoId))),
      erro(await rotas.pedir(sessao, 'PUT', `${caminho(id, alunoId)}/4`, corpo)),
    ]
    const NAS_DUAS = [NAO_ENCONTRADO, NAO_ENCONTRADO]
    const lancamentosDe = (id: string) => sql<{ aluno_id: string }>('select aluno_id from correcao_discursiva where atividade_aplicada_id = $1 order by aluno_id', [id])

    beforeAll(async () => {
      ;[presente, faltou, deOutraAplicacao] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Presente', 'Aluno Sintético Que Faltou', 'Aluna Sintética De Outra Aplicação'])) as [TestSessao, TestSessao, TestSessao]
      ;[presenteDaB] = (await alunosComSessao(bancada, b, b.turma, ['Aluna Sintética Presente Da B'])) as [TestSessao]
      encerradaA = await encerradaNoPapel(a, [presente])
      encerradaB = await encerradaNoPapel(b, [presenteDaB])
      await encerradaNoPapel(a, [deOutraAplicacao])
    })

    it('a aplicação da escola B, com o aluno dela, no contexto da A: o `404` do inexistente no `GET` e no `PUT`, e nada é gravado', async () => {
      expect(await asDuasRotas(a.professora, encerradaB, presenteDaB.usuarioId)).toEqual(NAS_DUAS)
      expect(await asDuasRotas(a.professora, randomUUID(), presenteDaB.usuarioId)).toEqual(NAS_DUAS)
      expect(await lancamentosDe(encerradaB)).toEqual([])
    })

    it('sem vínculo na turma, com o vínculo encerrado nela e aberto noutra, noutra disciplina, a colega de outra turma, a coordenação, o aluno e a professora da B: o `404` nas duas rotas, e nada é gravado', async () => {
      const semVinculo = await bancada.sessao(a.escolaId, 'professor')
      const encerradoNela = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, encerradoNela.usuarioId, a.turma, a.quimica)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, encerradoNela.usuarioId, a.turma])
      await vincularProfessor(bancada, a, encerradoNela.usuarioId, a.outraTurma, a.quimica)
      for (const [nome, sessao] of [
        ['sem vínculo', semVinculo],
        ['vínculo encerrado nela e aberto noutra', encerradoNela],
        ['na turma só com Física, numa prova de Química', a.deFisica],
        ['professora de Química da outra turma', a.colega],
        ['a coordenação', a.coordenacao],
        ['a aluna', presente],
        ['a professora da B', b.professora],
      ] as const) {
        expect([nome, await asDuasRotas(sessao, encerradaA, presente.usuarioId)]).toEqual([nome, NAS_DUAS])
      }
      expect(await lancamentosDe(encerradaA)).toEqual([])
    })

    it('escola sem ano letivo em curso (a virada com a prova encerrada): `404` nas duas rotas, nada gravado', async () => {
      const situacao = (await sql<{ situacao: string }>('select situacao from ano_letivo where id = $1', [a.anoLetivoId]))[0]?.situacao
      await sql("update ano_letivo set situacao = 'encerrado' where id = $1", [a.anoLetivoId])
      try {
        expect(await asDuasRotas(a.professora, encerradaA, presente.usuarioId)).toEqual(NAS_DUAS)
      } finally {
        await sql('update ano_letivo set situacao = $2 where id = $1', [a.anoLetivoId, situacao])
      }
      expect(await lancamentosDe(encerradaA)).toEqual([])
    })

    it('o aluno da B, o de outra turma, o de outra aplicação da mesma turma, o que faltou, a professora e o inexistente: o mesmo `404`; e o id, o aluno ou o `numero` fora do formato também', async () => {
      for (const [nome, alunoId] of [
        ['da escola B', presenteDaB.usuarioId],
        ['de outra turma', doC.usuarioId],
        ['de outra aplicação', deOutraAplicacao.usuarioId],
        ['faltou', faltou.usuarioId],
        ['a professora', a.professora.usuarioId],
        ['inexistente', randomUUID()],
        ['fora do formato', 'nao-e-um-uuid'],
      ] as const) {
        expect([nome, await asDuasRotas(a.professora, encerradaA, alunoId)]).toEqual([nome, NAS_DUAS])
      }
      expect(await asDuasRotas(a.professora, 'nao-e-um-uuid', presente.usuarioId)).toEqual(NAS_DUAS)
      expect(erro(await rotas.pedir(a.professora, 'PUT', `${caminho(encerradaA, presente.usuarioId)}/quatro`, CORPO))).toEqual(NAO_ENCONTRADO)
      expect(await lancamentosDe(encerradaA)).toEqual([])
    })

    it('o corpo com `escolaId`, `alunoId` ou `texto` é `ENTRADA_INVALIDA`, e nada é gravado', async () => {
      for (const campo of [{ escolaId: b.escolaId }, { alunoId: presenteDaB.usuarioId }, { texto: 'Resposta sintética.' }]) {
        const resposta = await rotas.pedir(a.professora, 'PUT', `${caminho(encerradaA, presente.usuarioId)}/4`, { ...CORPO, ...campo })
        expect([Object.keys(campo)[0], erro(resposta)]).toEqual([Object.keys(campo)[0], { status: 400, codigo: 'ENTRADA_INVALIDA' }])
      }
      expect(await lancamentosDe(encerradaA)).toEqual([])
    })

    it('o transferido depois da prova (vínculo encerrado na turma, aberto noutra) é lido e lançado: vale a tentativa dele nesta aplicação', async () => {
      const [transferida] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Transferida Do Lançamento'])) as [TestSessao]
      const id = await encerradaNoPapel(a, [transferida], async () => {
        await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [a.escolaId, transferida.usuarioId, a.turma])
        await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`, [a.escolaId, a.anoLetivoId, transferida.usuarioId, a.outraTurma, a.coordenacao.usuarioId])
      })
      expect((await rotas.pedir(a.professora, 'GET', caminho(id, transferida.usuarioId))).status).toBe(200)
      expect((await rotas.pedir(a.professora, 'PUT', `${caminho(id, transferida.usuarioId)}/4`, CORPO)).status).toBe(200)
      expect(await lancamentosDe(id)).toEqual([{ aluno_id: transferida.usuarioId }])
    })

    it('o repository, sozinho: o lançamento de um aluno não volta no contexto de outra escola nem no de outro ano; no da A volta', async () => {
      const id = await encerradaNoPapel(a, [presente])
      expect((await rotas.pedir(a.professora, 'PUT', `${caminho(id, presente.usuarioId)}/4`, CORPO)).status).toBe(200)
      const ler = (dentroDe: RequestContext) => runInContext(dentroDe, async () => (await new CorrecaoDiscursivaRepository(bancada.banco).correcoesDoAluno(id, presente.usuarioId)).map((correcao) => correcao.numero))

      expect(await ler(contexto(a, a.professora))).toEqual([4])
      expect(await ler({ ...contexto(b, b.professora), anoLetivoId: a.anoLetivoId })).toEqual([])
      expect(await ler({ ...contexto(a, a.professora), anoLetivoId: b.anoLetivoId })).toEqual([])
    })
  })
})
