import { createDatabase, runInContext, type RequestContext } from '@educa/core'
import { conteudoDeAtividadeSchema, ErrorCode, type ConteudoDeAtividade, type Discursiva } from '@educa/shared'
import { createHash, randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, encerrarAtividade, rotasDaAtividade, semearLote, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarAnoAnterior, montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { CorrecaoRepository } from '../correcao/correcao.repository.js'
import { MinhaAtividadeRepository } from '../minha-atividade/minha-atividade.repository.js'
import { CorrecaoDiscursivaRepository } from './correcao-discursiva.repository.js'
import { RespostaDiscursivaRepository } from './resposta-discursiva.repository.js'

/**
 * O isolamento do `PUT` do texto (discursiva-e-redacao, 5.0; regra 10, itens 4 a 6; `cenarios.md` §2): quem não é o aluno daquela turma, daquela escola e daquele ano recebe o mesmo 404 do id que não existe, e nada se grava.
 * Cada recusado que pode ter uma tentativa a tem, posta por SQL: sem ela a rota responderia 404 pela falta da tentativa, e o alcance não seria provado. Tudo sintético.
 */

const RUBRICA = { criterios: [{ nome: 'Argumentação', niveis: [{ nome: '0', descricao: 'Não argumenta.' }, { nome: '1', descricao: 'Argumenta com um exemplo.' }] }] }
const DISCURSIVA: Discursiva = { formato: 'discursiva', enunciado: 'Enunciado sintético da discursiva', habilidade: null, limiteDeCaracteres: 800, rubrica: RUBRICA }

describe('isolamento do texto da discursiva', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente
  let b: EscolaComAssistente
  let ana: TestSessao
  let bia: TestSessao
  let alunoDoC: TestSessao
  let alunoDaB: TestSessao

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  /** O corpo do erro sem o id da requisição, que muda a cada chamada: é como "responde igual" se compara. */
  const semRequisicao = (resposta: RespostaHttp) => ({ status: resposta.status, erro: { ...resposta.corpo.erro, requisicaoId: undefined } })
  /** Três objetivas (as questões 1 a 3) e duas discursivas (4 e 5). */
  const mista = (escola: EscolaComAssistente): ConteudoDeAtividade => conteudoDeAtividadeSchema.parse({ ...conteudoDeTeste(escola.materialId, `Mista sintética ${randomUUID()}`, [0, 1, 2]), discursivas: [DISCURSIVA, DISCURSIVA] })
  const aplicar = async (escola: EscolaComAssistente): Promise<string> => aplicarAtividade(rotas, escola.professora, await criarAtividade(bancada, escola, { conteudo: mista(escola) }), escola.turma)
  const tentativaPorSql = (escola: EscolaComAssistente, anoLetivoId: string, id: string, aluno: TestSessao) =>
    sql('insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id) values ($1, $2, $3, $4)', [escola.escolaId, anoLetivoId, id, aluno.usuarioId])
  const textoPorSql = (escola: EscolaComAssistente, anoLetivoId: string, id: string, aluno: TestSessao, numero: number, sequencia: number) =>
    sql('insert into resposta_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, texto, sequencia) values ($1, $2, $3, $4, $5, $6, $7)', [escola.escolaId, anoLetivoId, id, aluno.usuarioId, numero, 'Texto sintético semeado', sequencia])
  const textosEm = async (id: string): Promise<number> => Number((await sql<{ total: string }>('select count(*) as total from resposta_discursiva where atividade_aplicada_id = $1', [id]))[0]?.total)
  const vincular = (escola: EscolaComAssistente, anoLetivoId: string, aluno: TestSessao, turmaId: string, estado: string) =>
    sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', $5, $6, case when $5 = 'pendente' then null else now() end)`, [escola.escolaId, anoLetivoId, aluno.usuarioId, turmaId, estado, escola.coordenacao.usuarioId])
  const contexto = (escolaId: string, anoLetivoId: string, aluno: TestSessao): RequestContext => ({ requisicaoId: randomUUID(), escolaId, usuarioId: aluno.usuarioId, papel: 'aluno', sessaoId: aluno.sessaoId, anoLetivoId })

  /** Uma aplicação do ano anterior da escola A, por SQL (nenhuma rota escreve em ano encerrado), com a Ana na turma daquele ano, a tentativa dela e o texto da questão 4. */
  async function aplicacaoDoAnoAnterior(): Promise<{ id: string; anoLetivoId: string }> {
    const anterior = await montarAnoAnterior(bancada, a)
    await vincular(a, anterior.anoLetivoId, ana, anterior.turmaId, 'confirmado')
    const artefatoId = await criarAtividade(bancada, a, { conteudo: mista(a), anoLetivoId: anterior.anoLetivoId, turmaId: anterior.turmaId })
    const [aplicacao] = await sql<{ id: string }>('insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, aplicada_por) values ($1, $2, $3, $4, false, $5) returning id', [a.escolaId, anterior.anoLetivoId, anterior.turmaId, artefatoId, a.professora.usuarioId])
    const id = aplicacao?.id ?? ''
    await tentativaPorSql(a, anterior.anoLetivoId, id, ana)
    await textoPorSql(a, anterior.anoLetivoId, id, ana, 4, 1)
    return { id, anoLetivoId: anterior.anoLetivoId }
  }
  let daVirada: { id: string; anoLetivoId: string }

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } })
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
    ;[ana, bia] = (await alunosComSessao(bancada, a, a.turma, ['Aluna Sintética Ana', 'Aluna Sintética Bia'])) as [TestSessao, TestSessao]
    ;[alunoDoC] = (await alunosComSessao(bancada, a, a.outraTurma, ['Aluno Sintético do 2ºC'])) as [TestSessao]
    ;[alunoDaB] = (await alunosComSessao(bancada, b, b.turma, ['Aluno Sintético da B'])) as [TestSessao]
    daVirada = await aplicacaoDoAnoAnterior()
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  it('a escola B, a outra turma, sem vínculo, o vínculo pendente, contestado ou movido, o ano anterior e o id malformado respondem o 404 do inexistente, na `prova` e no `PUT`, sem gravar', async () => {
    const id = await aplicar(a)
    const daB = await aplicar(b)
    expect((await rotas.comecar(ana, id)).status).toBe(200)
    expect((await rotas.comecar(alunoDaB, daB)).status).toBe(200)
    const [pendente, contestado, movido, semVinculo] = (await bancada.sessoes(a.escolaId, { papel: 'aluno', quantidade: 4 })) as [TestSessao, TestSessao, TestSessao, TestSessao]
    await vincular(a, a.anoLetivoId, pendente, a.turma, 'pendente')
    await vincular(a, a.anoLetivoId, contestado, a.turma, 'pendente')
    await sql(`update vinculo set estado = 'contestado', contestacao = 'turma_errada', decidido_em = now() where escola_id = $1 and usuario_id = $2`, [a.escolaId, contestado.usuarioId])
    await vincular(a, a.anoLetivoId, movido, a.turma, 'confirmado')
    await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2`, [a.escolaId, movido.usuarioId])
    await vincular(a, a.anoLetivoId, movido, a.outraTurma, 'confirmado')
    for (const aluno of [pendente, contestado, movido, semVinculo, alunoDoC]) await tentativaPorSql(a, a.anoLetivoId, id, aluno)

    const inexistente = semRequisicao(await rotas.escrever(ana, randomUUID(), 4, 'Texto sintético', 1))
    expect(inexistente).toMatchObject({ status: 404, erro: { codigo: ErrorCode.NAO_ENCONTRADO } })
    const provaInexistente = semRequisicao(await rotas.prova(ana, randomUUID()))
    expect(provaInexistente).toMatchObject({ status: 404, erro: { codigo: ErrorCode.NAO_ENCONTRADO } })
    for (const [quem, sessao, alvo] of [
      ['o aluno da escola A com o id da B', ana, daB],
      ['o aluno da escola B', alunoDaB, id],
      ['o aluno de outra turma', alunoDoC, id],
      ['o aluno sem vínculo', semVinculo, id],
      ['o vínculo pendente', pendente, id],
      ['o vínculo contestado', contestado, id],
      ['o vínculo encerrado nesta turma, com outro aberto noutra', movido, id],
      ['o ano anterior', ana, daVirada.id],
      ['o id malformado', ana, 'nao-e-um-uuid'],
    ] as const) {
      expect(semRequisicao(await rotas.escrever(sessao, alvo, 4, 'Texto sintético de quem não alcança', 9)), quem).toEqual(inexistente)
      expect(semRequisicao(await rotas.prova(sessao, alvo)), quem).toEqual(provaInexistente)
    }
    expect([await textosEm(id), await textosEm(daB), await textosEm(daVirada.id)]).toEqual([0, 0, 1])
    // O positivo na mesma cena: a aluna da turma grava.
    expect((await rotas.escrever(ana, id, 4, 'Texto sintético de quem alcança', 1)).status).toBe(200)
  })

  it('o número de uma objetiva, o que passa da última discursiva e o que não é número respondem o mesmo 404, sem gravar', async () => {
    const id = await aplicar(a)
    expect((await rotas.comecar(ana, id)).status).toBe(200)
    const inexistente = semRequisicao(await rotas.escrever(ana, randomUUID(), 4, 'Texto sintético', 1))
    // 1 a 3 são as objetivas; 6 passa da última discursiva.
    for (const numero of [1, 2, 3, 6, 20, 0, 21, -1, '4.5', 'quatro']) expect(semRequisicao(await rotas.escrever(ana, id, numero, 'Texto sintético fora das discursivas', 1)), String(numero)).toEqual(inexistente)
    expect(await textosEm(id)).toBe(0)
    for (const numero of [4, 5]) expect((await rotas.escrever(ana, id, numero, 'Texto sintético', 1)).status).toBe(200)
  })

  it('o número de uma objetiva em atividade encerrada responde o 404 do inexistente, e o de uma discursiva responde ATIVIDADE_ENCERRADA', async () => {
    const id = await aplicar(a)
    expect((await rotas.comecar(ana, id)).status).toBe(200)
    expect((await rotas.encerrar(a.professora, id)).status).toBe(200)
    const inexistente = semRequisicao(await rotas.escrever(ana, randomUUID(), 4, 'Texto sintético', 1))
    for (const numero of [1, 2, 3, 6, 0]) expect(semRequisicao(await rotas.escrever(ana, id, numero, 'Texto sintético fora das discursivas', 1)), String(numero)).toEqual(inexistente)
    for (const numero of [4, 5]) expect([(await rotas.escrever(ana, id, numero, 'Texto sintético depois do encerramento', 1)).status, (await rotas.escrever(ana, id, numero, 'Texto sintético depois do encerramento', 1)).corpo.erro?.codigo], String(numero)).toEqual([409, ErrorCode.ATIVIDADE_ENCERRADA])
    expect(await textosEm(id)).toBe(0)
  })

  it('o professor da turma e a coordenação não escrevem no `PUT` do aluno: 404, sem gravar', async () => {
    const id = await aplicar(a)
    expect((await rotas.comecar(ana, id)).status).toBe(200)
    const inexistente = semRequisicao(await rotas.escrever(ana, randomUUID(), 4, 'Texto sintético de quem não é aluno', 1))
    for (const [quem, sessao] of [['a professora', a.professora], ['a coordenação', a.coordenacao]] as const) {
      expect(semRequisicao(await rotas.escrever(sessao, id, 4, 'Texto sintético de quem não é aluno', 1)), quem).toEqual(inexistente)
    }
    expect(await textosEm(id)).toBe(0)
  })

  it('a escola sem ano letivo em curso responde o mesmo 404, sem gravar', async () => {
    const c = await montarEscolaComAssistente(api, bancada)
    const [aluno] = (await alunosComSessao(bancada, c, c.turma, ['Aluno Sintético Sem Ano'])) as [TestSessao]
    const id = await aplicar(c)
    expect((await rotas.comecar(aluno, id)).status).toBe(200)
    const inexistente = semRequisicao(await rotas.escrever(ana, randomUUID(), 4, 'Texto sintético', 1))
    await sql(`update ano_letivo set situacao = 'encerrado' where escola_id = $1`, [c.escolaId])
    expect(semRequisicao(await rotas.escrever(aluno, id, 4, 'Texto sintético sem ano em curso', 1))).toEqual(inexistente)
    expect(await textosEm(id)).toBe(0)
  })

  it('no repository, o contexto da escola A com os ids da B, e o do ano em curso com a aplicação do ano anterior, não acham nada', async () => {
    const daB = await aplicar(b)
    expect((await rotas.comecar(alunoDaB, daB)).status).toBe(200)
    expect((await rotas.escrever(alunoDaB, daB, 4, 'Texto sintético da B', 3)).status).toBe(200)
    const lidos = (escolaId: string, anoLetivoId: string, aluno: TestSessao, id: string, numero = 4) =>
      runInContext(contexto(escolaId, anoLetivoId, aluno), async () => {
        const banco = createDatabase(bancada.pool)
        return [await new MinhaAtividadeRepository(banco).lockParaEscrever(id, numero), await new RespostaDiscursivaRepository(banco).sequenciaGravada(id, numero)]
      })
    // O positivo: no contexto certo os dois acham.
    expect(await lidos(b.escolaId, b.anoLetivoId, alunoDaB, daB)).toEqual([{ estado: 'aberta', modo: 'online_objetiva', limiteDeCaracteres: 800 }, 3])
    // A escola A com todos os outros ids da B, inclusive o ano e o aluno dela.
    expect(await lidos(a.escolaId, b.anoLetivoId, alunoDaB, daB)).toEqual([undefined, undefined])
    // O ano em curso da A com a aplicação do ano anterior, da própria Ana.
    expect(await lidos(a.escolaId, a.anoLetivoId, ana, daVirada.id)).toEqual([undefined, undefined])

    // A `sequencia` é a da questão, a da aplicação e a do aluno da sessão, e nenhuma outra.
    const id = await aplicar(a)
    const outra = await aplicar(a)
    for (const [aluno, atividade] of [[ana, id], [bia, id]] as const) expect((await rotas.comecar(aluno, atividade)).status).toBe(200)
    // Com uma atividade que a Ana alcança no ano em curso, o id que não existe continua sem achar nada.
    expect((await lidos(a.escolaId, a.anoLetivoId, ana, randomUUID()))[0]).toBeUndefined()
    expect((await rotas.escrever(bia, id, 4, 'Texto sintético da Bia', 7)).status).toBe(200)
    const sequencia = async (aluno: TestSessao, atividade: string, numero: number) => (await lidos(a.escolaId, a.anoLetivoId, aluno, atividade, numero))[1]
    expect([await sequencia(bia, id, 4), await sequencia(ana, id, 4), await sequencia(bia, id, 5), await sequencia(bia, outra, 4)]).toEqual([7, undefined, undefined, undefined])
  })

  describe('as rotas do professor que corrige (7.0)', () => {
    const NIVEIS = [1]
    const refDe = async (id: string, aluno: TestSessao): Promise<string> => {
      const [linha] = await sql<{ semente: string }>('select semente_da_cega::text as semente from atividade_aplicada where id = $1', [id])
      return createHash('md5').update(`${linha?.semente ?? ''}${aluno.usuarioId}`).digest('hex')
    }
    const ler = (sessao: TestSessao, id: string, numero: number | string) => rotas.pedir(sessao, 'GET', `/v1/atividades-aplicadas/${id}/discursivas/${String(numero)}/respostas`)
    const corrigir = (sessao: TestSessao, id: string, numero: number | string, ref: string) =>
      rotas.pedir(sessao, 'PUT', `/v1/atividades-aplicadas/${id}/discursivas/${String(numero)}/respostas/${ref}`, { niveis: NIVEIS, devolutiva: 'Devolutiva sintética de quem não alcança.' })
    const correcoesEm = async (id: string): Promise<number> => Number((await sql<{ total: string }>('select count(*) as total from correcao_discursiva where atividade_aplicada_id = $1', [id]))[0]?.total)
    /** Uma aplicação mista da escola, com a tentativa e o texto da questão 4 de cada aluno, encerrada. */
    async function encerrada(escola: EscolaComAssistente, alunos: readonly TestSessao[]): Promise<string> {
      const id = await aplicar(escola)
      for (const aluno of alunos) {
        expect((await rotas.comecar(aluno, id)).status).toBe(200)
        expect((await rotas.escrever(aluno, id, 4, 'Texto sintético de quem escreveu', 1)).status).toBe(200)
      }
      await encerrarAtividade(rotas, escola.professora, id)
      return id
    }
    const professorComVinculo = async (estado: 'confirmado' | 'pendente', turmaId: string): Promise<TestSessao> => {
      const [professor] = (await bancada.sessoes(a.escolaId, { papel: 'professor', quantidade: 1 })) as [TestSessao]
      await vincularProfessor(bancada, a, professor.usuarioId, turmaId, a.quimica, estado)
      return professor
    }

    it('a escola B, a outra turma, a outra disciplina, sem vínculo, o vínculo pendente ou encerrado, o aluno, a coordenação, o ano anterior e os ids malformados respondem o 404 do inexistente, no `GET` e no `PUT`, sem gravar', async () => {
      const id = await encerrada(a, [ana])
      const daB = await encerrada(b, [alunoDaB])
      const outraDaA = await encerrada(a, [ana])
      const refDaAna = await refDe(id, ana)
      const semVinculo = await professorComVinculo('confirmado', a.outraTurma)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'desligamento', encerrado_em = now() where escola_id = $1 and usuario_id = $2`, [a.escolaId, semVinculo.usuarioId])
      const pendente = await professorComVinculo('pendente', a.turma)
      const contestado = await professorComVinculo('pendente', a.turma)
      await sql(`update vinculo set estado = 'contestado', contestacao = 'turma_errada', decidido_em = now() where escola_id = $1 and usuario_id = $2`, [a.escolaId, contestado.usuarioId])
      // O vínculo desta turma encerrado, com outro aberto noutra turma: o alcance é o da turma da aplicação.
      const movido = await professorComVinculo('confirmado', a.turma)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2`, [a.escolaId, movido.usuarioId])
      await vincularProfessor(bancada, a, movido.usuarioId, a.outraTurma, a.quimica)
      const [naoVinculado] = (await bancada.sessoes(a.escolaId, { papel: 'professor', quantidade: 1 })) as [TestSessao]
      // A aplicação do ano anterior, encerrada: o que a deixa fora do alcance é o ano, e não o estado dela.
      const anterior = daVirada
      await sql(`update atividade_aplicada set estado = 'encerrada', encerrada_em = now() where id = $1`, [anterior.id])
      await sql('update tentativa_atividade set enviada_em = now() where atividade_aplicada_id = $1', [anterior.id])

      const inexistenteLer = semRequisicao(await ler(a.professora, randomUUID(), 4))
      const inexistenteCorrigir = semRequisicao(await corrigir(a.professora, randomUUID(), 4, refDaAna))
      expect(inexistenteLer).toMatchObject({ status: 404, erro: { codigo: ErrorCode.NAO_ENCONTRADO } })
      for (const [quem, sessao, alvo, numero, ref] of [
        ['a professora da escola B', b.professora, id, 4, refDaAna],
        ['a professora de A com o id da aplicação da B', a.professora, daB, 4, refDaAna],
        ['o professor da outra turma', a.colega, id, 4, refDaAna],
        ['a professora de outra disciplina da mesma turma', a.deFisica, id, 4, refDaAna],
        ['o professor com o vínculo encerrado', semVinculo, id, 4, refDaAna],
        ['o vínculo pendente', pendente, id, 4, refDaAna],
        ['o vínculo contestado', contestado, id, 4, refDaAna],
        ['o vínculo desta turma encerrado, com outro aberto noutra', movido, id, 4, refDaAna],
        ['o professor sem vínculo', naoVinculado, id, 4, refDaAna],
        ['o aluno dono da resposta', ana, id, 4, refDaAna],
        ['o aluno de outra turma', alunoDoC, id, 4, refDaAna],
        ['a coordenação', a.coordenacao, id, 4, refDaAna],
        ['a `ref` de outra aplicação', a.professora, id, 4, await refDe(outraDaA, ana)],
        ['a `ref` malformada', a.professora, id, 4, 'nao-e-uma-ref'],
        ['o número de uma objetiva', a.professora, id, 1, refDaAna],
        ['o número que passa da última discursiva', a.professora, id, 6, refDaAna],
        ['o número zero', a.professora, id, 0, refDaAna],
        ['o número que não é número', a.professora, id, 'quatro', refDaAna],
        ['o número em hexadecimal', a.professora, id, '0x4', refDaAna],
        ['o número com sinal', a.professora, id, '+4', refDaAna],
        ['o ano anterior', a.professora, anterior.id, 4, await refDe(anterior.id, ana)],
        ['o id malformado', a.professora, 'nao-e-um-uuid', 4, refDaAna],
      ] as const) {
        // `ref` de outra aplicação e malformada só valem no `PUT`; o `GET` não tem `ref`.
        if (!['a `ref` de outra aplicação', 'a `ref` malformada'].includes(quem)) expect(semRequisicao(await ler(sessao, alvo, numero)), `GET: ${quem}`).toEqual(inexistenteLer)
        expect(semRequisicao(await corrigir(sessao, alvo, numero, ref)), `PUT: ${quem}`).toEqual(inexistenteCorrigir)
      }
      expect([await correcoesEm(id), await correcoesEm(daB), await correcoesEm(anterior.id)]).toEqual([0, 0, 0])
      // O positivo na mesma cena: a professora da turma e da disciplina lê e corrige, e o professor que dá Química e Física na mesma turma lê e corrige a aplicação de Química.
      const comDuas = await professorComVinculo('confirmado', a.turma)
      await vincularProfessor(bancada, a, comDuas.usuarioId, a.turma, a.fisica)
      expect((await ler(comDuas, id, 4)).status).toBe(200)
      expect((await corrigir(comDuas, id, 4, refDaAna)).status).toBe(200)
      expect(await correcoesEm(id)).toBe(1)
      expect((await ler(a.professora, id, 4)).status).toBe(200)
      expect((await corrigir(a.professora, id, 4, refDaAna)).status).toBe(200)
      // A professora da turma edita a mesma pendente: segue uma linha só.
      expect(await correcoesEm(id)).toBe(1)
    })

    it('as rotas do professor: a escola sem ano letivo em curso responde o mesmo 404, sem gravar', async () => {
      const c = await montarEscolaComAssistente(api, bancada)
      const id = await encerrada(c, [c.aluno])
      const inexistente = semRequisicao(await ler(c.professora, randomUUID(), 4))
      expect((await ler(c.professora, id, 4)).status).toBe(200)
      await sql(`update ano_letivo set situacao = 'encerrado' where escola_id = $1`, [c.escolaId])
      expect(semRequisicao(await ler(c.professora, id, 4))).toEqual(inexistente)
      expect(semRequisicao(await corrigir(c.professora, id, 4, await refDe(id, c.aluno)))).toEqual(semRequisicao(await corrigir(c.professora, randomUUID(), 4, await refDe(id, c.aluno))))
      expect(await correcoesEm(id)).toBe(0)
    })

    it('no repository, o contexto da escola B com o ano e a professora da A, e o da A com o ano da B, não acham nada em nenhuma leitura; o certo acha todas, e cada leitura é da aplicação, do aluno e da questão pedidos', async () => {
      // Outro artefato da mesma escola e do mesmo ano, criado antes e com outro título: a leitura da aplicação traz o conteúdo do artefato dela.
      await aplicar(a)
      const id = await encerrada(a, [ana, bia])
      expect((await corrigir(a.professora, id, 4, await refDe(id, ana))).status).toBe(200)
      await semearLote(bancada, a, id, 'aprovada', { posicao: 1 })
      // A versão 1 da Ana foi aprovada e a 2 espera: a leitura é da mais nova.
      await sql(`update correcao_discursiva set aprovada_em = now(), validacao_id = (select id from validacao_do_lote where atividade_aplicada_id = $1) where atividade_aplicada_id = $1`, [id])
      await sql(
        `insert into correcao_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, versao, niveis, devolutiva, cega, corrigida_por) values ($1, $2, $3, $4, 4, 2, '{1}', 'Segunda versão sintética', false, $5)`,
        [a.escolaId, a.anoLetivoId, id, ana.usuarioId, a.professora.usuarioId],
      )
      const refDaAna = await refDe(id, ana)
      const lidos = (escolaId: string, anoLetivoId: string, professora: TestSessao) =>
        runInContext({ requisicaoId: randomUUID(), escolaId, usuarioId: professora.usuarioId, papel: 'professor', sessaoId: professora.sessaoId, anoLetivoId } satisfies RequestContext, async () => {
          const repositorio = new CorrecaoDiscursivaRepository(createDatabase(bancada.pool))
          return {
            aplicacao: await repositorio.aplicacao(id),
            travada: await repositorio.aplicacaoTravada(id),
            deOutraAplicacao: [await repositorio.aplicacao(randomUUID()), await repositorio.aplicacaoTravada(randomUUID())],
            respostas: (await repositorio.respostas(id, 4, true)).length,
            semNome: (await repositorio.respostas(id, 4, false)).map(({ nome }) => nome),
            aluno: await repositorio.alunoDaRef(id, refDaAna),
            alunoDeOutraAplicacao: await repositorio.alunoDaRef(randomUUID(), refDaAna),
            nome: await repositorio.nomeDoAluno(ana.usuarioId),
            nomeDeOutro: await repositorio.nomeDoAluno(randomUUID()),
            escrita: await repositorio.escrita(id, ana.usuarioId, 4),
            escritaDeOutros: [await repositorio.escrita(id, alunoDoC.usuarioId, 4), await repositorio.escrita(id, ana.usuarioId, 5), await repositorio.escrita(randomUUID(), ana.usuarioId, 4)],
            correcoes: (await repositorio.correcoes(id, 4)).map(({ alunoId, versao }) => ({ alunoId, versao })),
            correcoesDeOutras: [(await repositorio.correcoes(id, 5)).length, (await repositorio.correcoes(randomUUID(), 4)).length],
            correcao: (await repositorio.correcaoDe(id, ana.usuarioId, 4))?.versao,
            correcaoDeOutros: [await repositorio.correcaoDe(id, bia.usuarioId, 4), await repositorio.correcaoDe(id, ana.usuarioId, 5), await repositorio.correcaoDe(randomUUID(), ana.usuarioId, 4)],
            tentativas: (await repositorio.consultaDasTentativas(id)).length,
            textos: (await repositorio.consultaDosTextos(id, 4)).length,
            textosDeOutros: [(await repositorio.consultaDosTextos(id, 5)).length, (await repositorio.consultaDosTextos(randomUUID(), 4)).length],
            nomes: (await repositorio.consultaDosNomes([ana.usuarioId, randomUUID()])).map(({ nome }) => nome),
            aprovado: await repositorio.loteJaAprovado(id),
            aprovadoDeOutra: await repositorio.loteJaAprovado(randomUUID()),
          }
        })
      const certo = await lidos(a.escolaId, a.anoLetivoId, a.professora)
      // O conteúdo é o do artefato **desta** aplicação, e não o de outro da escola.
      const [doArtefato] = await sql<{ conteudo: unknown }>('select a.conteudo from artefato a join atividade_aplicada p on p.escola_id = a.escola_id and p.artefato_id = a.id where p.id = $1', [id])
      expect(certo.aplicacao?.conteudo).toEqual(doArtefato?.conteudo)
      expect(certo).toMatchObject({
        aplicacao: { estado: 'encerrada' },
        travada: { estado: 'encerrada' },
        deOutraAplicacao: [undefined, undefined],
        respostas: 2,
        semNome: [null, null],
        aluno: ana.usuarioId,
        alunoDeOutraAplicacao: undefined,
        nome: 'Aluna Sintética Ana',
        nomeDeOutro: undefined,
        escrita: true,
        escritaDeOutros: [false, false, false],
        correcoes: [{ alunoId: ana.usuarioId, versao: 2 }],
        correcoesDeOutras: [0, 0],
        correcao: 2,
        correcaoDeOutros: [undefined, undefined, undefined],
        tentativas: 2,
        textos: 2,
        textosDeOutros: [0, 0],
        nomes: ['Aluna Sintética Ana'],
        aprovado: true,
        aprovadoDeOutra: false,
      })
      const nada = {
        aplicacao: undefined,
        travada: undefined,
        deOutraAplicacao: [undefined, undefined],
        respostas: 0,
        semNome: [],
        aluno: undefined,
        alunoDeOutraAplicacao: undefined,
        nome: undefined,
        nomeDeOutro: undefined,
        escrita: false,
        escritaDeOutros: [false, false, false],
        correcoes: [],
        correcoesDeOutras: [0, 0],
        correcao: undefined,
        correcaoDeOutros: [undefined, undefined, undefined],
        tentativas: 0,
        textos: 0,
        textosDeOutros: [0, 0],
        nomes: [],
        aprovado: false,
        aprovadoDeOutra: false,
      }
      // A escola B com o ano e a professora da A: só a cláusula da escola separa.
      expect(await lidos(b.escolaId, a.anoLetivoId, a.professora)).toEqual(nada)
      // A escola A com o ano da B: só a cláusula do ano separa. O usuário não é do ano (só da escola): o nome do aluno da A continua achado.
      expect(await lidos(a.escolaId, b.anoLetivoId, a.professora)).toEqual({ ...nada, nome: 'Aluna Sintética Ana', nomes: ['Aluna Sintética Ana'] })
      // O `save` com o contexto trocado e a aplicação da A: a chave estrangeira composta (escola, ano, aplicação) recusa, e nada nasce.
      const salvarEm = (escolaId: string, anoLetivoId: string) =>
        runInContext({ requisicaoId: randomUUID(), escolaId, usuarioId: a.professora.usuarioId, papel: 'professor', sessaoId: a.professora.sessaoId, anoLetivoId } satisfies RequestContext, () =>
          new CorrecaoDiscursivaRepository(createDatabase(bancada.pool)).save({ atividadeAplicadaId: id, alunoId: bia.usuarioId, numero: 4, niveis: NIVEIS, devolutiva: null, cega: true }),
        )
      const gravadasDeBia = async (): Promise<number> => Number((await sql<{ total: string }>('select count(*) as total from correcao_discursiva where atividade_aplicada_id = $1 and aluno_id = $2', [id, bia.usuarioId]))[0]?.total)
      await expect(salvarEm(b.escolaId, a.anoLetivoId)).rejects.toThrow()
      await expect(salvarEm(a.escolaId, b.anoLetivoId)).rejects.toThrow()
      expect(await gravadasDeBia()).toBe(0)
      // O controle: o contexto certo grava.
      await expect(salvarEm(a.escolaId, a.anoLetivoId)).resolves.toMatchObject({ alunoId: bia.usuarioId, versao: 1 })
      expect(await gravadasDeBia()).toBe(1)
    })
  })
  describe('aprovar o lote e ler o resultado (8.0)', () => {
    const NIVEIS = [1]
    const refDe = async (id: string, aluno: TestSessao): Promise<string> => {
      const [linha] = await sql<{ semente: string }>('select semente_da_cega::text as semente from atividade_aplicada where id = $1', [id])
      return createHash('md5').update(`${linha?.semente ?? ''}${aluno.usuarioId}`).digest('hex')
    }
    /** Uma aplicação mista da escola A, com o texto da questão 4 de cada aluno, encerrada e corrigida pela professora; devolve a entrega do lote. */
    async function corrigida(alunos: readonly TestSessao[]): Promise<{ id: string; entregaId: string }> {
      const id = await aplicar(a)
      for (const aluno of alunos) {
        expect((await rotas.comecar(aluno, id)).status).toBe(200)
        expect((await rotas.escrever(aluno, id, 4, `Texto sintético de ${aluno.usuarioId}`, 1)).status).toBe(200)
      }
      const entregaId = await encerrarAtividade(rotas, a.professora, id)
      for (const aluno of alunos) {
        const resposta = await rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${id}/discursivas/4/respostas/${await refDe(id, aluno)}`, { niveis: NIVEIS, devolutiva: `Devolutiva sintética de ${aluno.usuarioId}` })
        expect(resposta.status).toBe(200)
      }
      if (entregaId === null) throw new Error('o lote não nasceu')
      return { id, entregaId }
    }
    const comoProfessora = <T>(escolaId: string, anoLetivoId: string, funcao: () => Promise<T>): Promise<T> =>
      runInContext({ requisicaoId: randomUUID(), escolaId, usuarioId: a.professora.usuarioId, papel: 'professor', sessaoId: a.professora.sessaoId, anoLetivoId } satisfies RequestContext, funcao)
    const versoes = async (id: string) => sql<{ aprovada_em: Date | null; validacao_id: string | null }>('select aprovada_em, validacao_id from correcao_discursiva where atividade_aplicada_id = $1', [id])

    it('o professor da outra escola, o da outra turma e o aluno não aprovam o lote: 404 igual ao do lote inexistente, e nenhuma versão é marcada', async () => {
      const { id, entregaId } = await corrigida([ana])
      const lida = await rotas.correcao(a.professora, id)
      expect(lida.status).toBe(200)
      const inexistente = semRequisicao(await rotas.aprovarLote(a.professora, randomUUID()))
      expect(inexistente).toMatchObject({ status: 404, erro: { codigo: ErrorCode.NAO_ENCONTRADO } })
      for (const [quem, sessao] of [['a professora da escola B', b.professora], ['a professora da outra turma', a.colega], ['a de outra disciplina', a.deFisica], ['a coordenação', a.coordenacao], ['a aluna', ana]] as const) {
        expect(semRequisicao(await rotas.aprovarLote(sessao, entregaId)), quem).toEqual(inexistente)
      }
      expect(await versoes(id)).toEqual([{ aprovada_em: null, validacao_id: null }])
    })

    it('`meu-diagnostico`: o colega da mesma turma, o aluno da outra turma, o da escola B e o do ano anterior recebem o 404 do inexistente; a Ana lê o próprio texto e só o dele', async () => {
      const { id } = await corrigida([ana])
      expect((await aprovarOLote(rotas, a.professora, id)).status).toBe(200)
      const inexistente = semRequisicao(await rotas.diagnostico(ana, randomUUID()))
      expect(inexistente).toMatchObject({ status: 404, erro: { codigo: ErrorCode.NAO_ENCONTRADO } })
      for (const [quem, sessao, alvo] of [['o colega da mesma turma', bia, id], ['o aluno de outra turma', alunoDoC, id], ['o aluno da escola B', alunoDaB, id], ['a Ana no ano anterior', ana, daVirada.id]] as const) {
        expect(semRequisicao(await rotas.diagnostico(sessao, alvo)), quem).toEqual(inexistente)
      }
      const lido = await rotas.diagnostico(ana, id)
      expect(lido.status).toBe(200)
      expect(JSON.stringify(lido.corpo)).toContain(`Texto sintético de ${ana.usuarioId}`)
      expect(JSON.stringify(lido.corpo)).not.toContain(bia.usuarioId)
    })

    it('no repository, a leitura das discursivas de `meu-diagnostico` no contexto da escola B, do ano anterior ou do colega, com os ids da A, não acha nada; o contexto certo acha o texto e a versão aprovada dela', async () => {
      const { id } = await corrigida([ana])
      await aprovarOLote(rotas, a.professora, id)
      // O ano anterior da escola, com a Ana: o texto da questão 4 já está lá (`daVirada`), e a versão aprovada entra por SQL (a rota não escreve em ano encerrado), sem os gatilhos.
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        await cliente.query('set local session_replication_role = replica')
        await cliente.query(
          `insert into correcao_discursiva (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero, versao, niveis, devolutiva, cega, corrigida_por, aprovada_em) values ($1, $2, $3, $4, 4, 1, '{1}', 'Devolutiva do ano anterior', false, $5, now())`,
          [a.escolaId, daVirada.anoLetivoId, daVirada.id, ana.usuarioId, a.professora.usuarioId],
        )
        await cliente.query('commit')
      } finally {
        cliente.release()
      }
      const lidos = (escolaId: string, anoLetivoId: string, aluno: TestSessao, alvo: string) =>
        runInContext(contexto(escolaId, anoLetivoId, aluno), async () => {
          const repositorio = new MinhaAtividadeRepository(createDatabase(bancada.pool))
          return { textos: (await repositorio.textosDoDiagnostico(alvo)).map(({ numero }) => numero), correcoes: (await repositorio.correcoesAprovadasDasDiscursivas(alvo)).map(({ numero, devolutiva }) => [numero, devolutiva]) }
        })
      const nada = { textos: [], correcoes: [] }
      // O nome de quem corrigiu é da escola do contexto: pedido o id da professora, só ela vem (a escola tem outros usuários), e a escola B não alcança ninguém da A.
      const nomes = (escolaId: string) =>
        runInContext(contexto(escolaId, a.anoLetivoId, ana), async () => [...(await new MinhaAtividadeRepository(createDatabase(bancada.pool)).nomesDeQuemCorrigiu([a.professora.usuarioId])).values()])
      expect(await nomes(a.escolaId)).toEqual(['Professora Sintética Helena Prado'])
      expect(await nomes(b.escolaId)).toEqual([])
      // O positivo: a Ana, na escola e no ano certos, acha o texto e a versão aprovada.
      expect(await lidos(a.escolaId, a.anoLetivoId, ana, id)).toEqual({ textos: [4], correcoes: [[4, `Devolutiva sintética de ${ana.usuarioId}`]] })
      expect(await lidos(a.escolaId, daVirada.anoLetivoId, ana, daVirada.id)).toEqual({ textos: [4], correcoes: [[4, 'Devolutiva do ano anterior']] })
      // Só a escola separa: o ano, a aplicação e a aluna são os da A.
      expect(await lidos(b.escolaId, a.anoLetivoId, ana, id)).toEqual(nada)
      // Só o ano separa: a aplicação do ano anterior, vista do ano em curso, e a de agora vista do ano anterior.
      expect(await lidos(a.escolaId, a.anoLetivoId, ana, daVirada.id)).toEqual(nada)
      expect(await lidos(a.escolaId, daVirada.anoLetivoId, ana, id)).toEqual(nada)
      // Só o aluno separa: a Bia, na mesma turma, não alcança nem o texto nem a correção da Ana.
      expect(await lidos(a.escolaId, a.anoLetivoId, bia, id)).toEqual(nada)
      // Só a aplicação separa: a Ana, com o id de outra aplicação.
      expect(await lidos(a.escolaId, a.anoLetivoId, ana, randomUUID())).toEqual(nada)
    })

    it('no repository, as leituras do lote e a marca das versões (`CorrecaoRepository`) no contexto da escola B, do ano anterior ou de outra aplicação não alcançam nada, e a marcação não toca versão alheia', async () => {
      const { id } = await corrigida([ana])
      // A Bia, em outra aplicação da mesma escola, com a correção dela: a aplicação é o que separa as duas.
      const outra = await corrigida([bia])
      const lidos = (escolaId: string, anoLetivoId: string, aplicacao: string) =>
        comoProfessora(escolaId, anoLetivoId, async () => {
          const repositorio = new CorrecaoRepository(createDatabase(bancada.pool))
          return {
            escritas: (await repositorio.escritasDaAplicacao(aplicacao)).map(({ alunoId, numero }) => [alunoId, numero]),
            ultimas: (await repositorio.ultimasCorrecoesDiscursivas(aplicacao)).map(({ alunoId, numero }) => [alunoId, numero]),
            nomes: [...(await repositorio.nomesDe([a.professora.usuarioId])).values()],
          }
        })
      const nada = { escritas: [], ultimas: [], nomes: [] }
      // O positivo: só a Ana, com a questão 4; o nome é o da professora, e só o dela (a escola tem outros usuários, e o `inArray` os deixa de fora); a outra aplicação é da Bia.
      expect(await lidos(a.escolaId, a.anoLetivoId, id)).toEqual({ escritas: [[ana.usuarioId, 4]], ultimas: [[ana.usuarioId, 4]], nomes: ['Professora Sintética Helena Prado'] })
      expect(await lidos(a.escolaId, a.anoLetivoId, outra.id)).toMatchObject({ escritas: [[bia.usuarioId, 4]], ultimas: [[bia.usuarioId, 4]] })
      // Só a escola separa as escritas e as correções; o nome é do usuário da escola (a professora da A não existe na B).
      expect(await lidos(b.escolaId, a.anoLetivoId, id)).toEqual(nada)
      // Só o ano separa.
      expect(await lidos(a.escolaId, b.anoLetivoId, id)).toMatchObject({ escritas: [], ultimas: [] })
      // Só a aplicação separa: o id de outra aplicação não acha escrita nem correção.
      expect(await lidos(a.escolaId, a.anoLetivoId, randomUUID())).toMatchObject({ escritas: [], ultimas: [] })

      // A marcação: com a validação inventada, qualquer contexto que alcançasse a versão pendente a marcaria e a chave estrangeira recusaria; o certo marca zero ali, porque nenhuma é dele.
      const marcar = (escolaId: string, anoLetivoId: string, aplicacao: string) =>
        comoProfessora(escolaId, anoLetivoId, () => new CorrecaoRepository(createDatabase(bancada.pool)).aprovarDiscursivas(aplicacao, randomUUID()))
      expect(await marcar(b.escolaId, a.anoLetivoId, id)).toBe(0)
      expect(await marcar(a.escolaId, b.anoLetivoId, id)).toBe(0)
      expect(await marcar(a.escolaId, a.anoLetivoId, randomUUID())).toBe(0)
      expect((await versoes(id)).map((versao) => versao.aprovada_em)).toEqual([null])
    })
  })
})
