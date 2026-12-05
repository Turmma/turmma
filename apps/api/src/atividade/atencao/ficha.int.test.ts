import { createPool, type Database } from '@educa/core'
import { descricaoParaOModelo, fichaDoAlunoResponseSchema, atencaoDaTurmaResponseSchema, type ConteudoDeAtividade, type FichaDoAlunoResponse, type MotivoDeAtencao } from '@educa/shared'
import { drizzle } from 'drizzle-orm/node-postgres'
import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, criarVersaoAdaptada, encerrarAtividade, GABARITO_DE_TESTE, HABILIDADE_DAS_DUAS_ULTIMAS, HABILIDADE_DAS_TRES_PRIMEIRAS, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { comoPessoa, montarEscolaComAssistente, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type TestApi } from '../../../test/test-api.js'
import { esperarNaTrava } from '../../../test/write-block-trigger.js'
import { urlDoBancoDeTeste } from '../../../../../tools/testes/integracao.setup.ts'
import { AtencaoRepository } from './atencao.repository.js'
import { FichaService } from './ficha.service.js'

/**
 * `GET /v1/turmas/:id/alunos/:alunoId/ficha` (atencao-na-turma, 5.0 e 6.0; RF2, RF5; D88): a ficha de um aluno, por habilidade, com as entregas, as contestações e os tetos. Cada caso monta a **própria turma**, com a professora do arquivo em Química, e as asserções comparam o corpo
 * inteiro. O isolamento e o alcance estão em `atencao-isolamento.int.test.ts`; os fatos que a lista também usa (a regra da D88, o limite efetivo), em `atencao.int.test.ts`.
 */
describe('a ficha do aluno', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: EscolaComAssistente

  /** Todas as erradas de `GABARITO_DE_TESTE`: 0 de 3 numa habilidade e 0 de 2 na outra. */
  const TUDO_ERRADO = [1, 2, 3, 0, 1] as const
  const MIN = 60_000

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const em = (minutos: number): Date => new Date(Date.now() + minutos * MIN)
  const janelaEm = (abreMin: number, fechaMin: number) => ({ abreEm: em(abreMin).toISOString(), fechaEm: em(fechaMin).toISOString() })
  /** O pulso de agora: o banco de teste não tem a API pulsando. */
  const pulsar = () => sql('update pulso_da_api set ultimo_em = now()')

  beforeAll(async () => {
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '4000' } })
    rotas = rotasDaAtividade(api)
    a = await montarEscolaComAssistente(api, bancada)
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  interface Turma {
    readonly id: string
    readonly alunos: TestSessao[]
  }

  /** Uma turma nova da escola, com a professora em Química e os alunos dos nomes dados, já na turma. */
  async function novaTurma(nomes: readonly string[]): Promise<Turma> {
    const [criada] = await sql<{ id: string }>('insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, $4) returning id', [a.escolaId, a.anoLetivoId, a.serieId, `Turma sintética ${randomUUID().slice(0, 8)}`])
    if (criada === undefined) throw new Error('turma de teste não criada')
    await vincularProfessor(bancada, a, a.professora.usuarioId, criada.id, a.quimica)
    return { id: criada.id, alunos: nomes.length === 0 ? [] : await alunosComSessao(bancada, a, criada.id, nomes) }
  }

  interface Aplicacao {
    readonly id: string
    readonly artefatoId: string
    readonly titulo: string
  }

  interface AplicacaoOptions {
    readonly conteudo?: ConteudoDeAtividade
    readonly disciplinaId?: string
    readonly professor?: TestSessao
    readonly avaliativa?: boolean
    readonly prova?: Record<string, unknown>
  }

  const conteudoNovo = (gabarito: readonly number[] = GABARITO_DE_TESTE): ConteudoDeAtividade => conteudoDeTeste(a.materialId, `Lista sintética ${randomUUID().slice(0, 8)}`, gabarito)

  /** Uma atividade nova, de título próprio, aplicada à turma pela rota (por padrão pela professora, em Química e não avaliativa). */
  async function aplicar(turma: Turma, opcoes: AplicacaoOptions = {}): Promise<Aplicacao> {
    const conteudo = opcoes.conteudo ?? conteudoNovo()
    const artefatoId = await criarAtividade(bancada, a, { turmaId: turma.id, conteudo, ...(opcoes.disciplinaId === undefined ? {} : { disciplinaId: opcoes.disciplinaId }) })
    const id = await aplicarAtividade(rotas, opcoes.professor ?? a.professora, artefatoId, turma.id, opcoes.avaliativa ?? false, opcoes.prova ?? {})
    return { id, artefatoId, titulo: conteudo.titulo }
  }

  /** A versão adaptada da atividade, aplicada à mesma turma. */
  async function aplicarAdaptada(turma: Turma, original: Aplicacao): Promise<Aplicacao> {
    const artefatoId = await criarVersaoAdaptada(bancada, { ...a, turma: turma.id }, original.artefatoId, 'aprovada')
    return { id: await aplicarAtividade(rotas, a.professora, artefatoId, turma.id), artefatoId, titulo: 'Estequiometria: versão adaptada sintética' }
  }

  const encerrar = (aplicacao: Aplicacao, professor: TestSessao = a.professora) => encerrarAtividade(rotas, professor, aplicacao.id)

  /** Aplica, cada aluno da lista responde e envia, e a atividade é encerrada. */
  async function aplicadaEEncerrada(turma: Turma, respostas: readonly (readonly [TestSessao, readonly number[]])[] = [], opcoes: AplicacaoOptions = {}): Promise<Aplicacao> {
    const aplicacao = await aplicar(turma, opcoes)
    for (const [aluno, marcadas] of respostas) await responderProva(rotas, aluno, aplicacao.id, marcadas)
    await encerrar(aplicacao, opcoes.professor)
    return aplicacao
  }

  const aprovar = (aplicacao: Aplicacao, professor: TestSessao = a.professora) => aprovarOLote(rotas, professor, aplicacao.id)

  /** A prova avaliativa aplicada e encerrada, e a segunda chamada dela aberta para os convocados. */
  async function comSegundaChamada(turma: Turma, convocados: readonly TestSessao[], respostasDaOriginal: readonly (readonly [TestSessao, readonly number[]])[] = [], opcoes: AplicacaoOptions = {}): Promise<{ original: Aplicacao; segunda: Aplicacao }> {
    await pulsar()
    const original = await aplicadaEEncerrada(turma, respostasDaOriginal, { ...opcoes, avaliativa: true, prova: { janela: janelaEm(-5, 60), duracaoMin: 40 } })
    await pulsar()
    const resposta = await rotas.segundaChamada(a.professora, original.id, { alunoIds: convocados.map((aluno) => aluno.usuarioId), janela: janelaEm(-5, 120), duracaoMin: 40 })
    expect({ status: resposta.status, codigo: resposta.corpo.erro?.codigo }).toEqual({ status: 201, codigo: undefined })
    return { original, segunda: { ...original, id: resposta.corpo['id'] as string } }
  }

  /** O corpo da ficha como a rota o devolve, conferido com o contrato. */
  async function ficha(turma: Turma, aluno: TestSessao, sessao: TestSessao = a.professora): Promise<FichaDoAlunoResponse> {
    const resposta = await rotas.pedir(sessao, 'GET', `/v1/turmas/${turma.id}/alunos/${aluno.usuarioId}/ficha`)
    expect({ status: resposta.status, codigo: resposta.corpo.erro?.codigo }).toEqual({ status: 200, codigo: undefined })
    fichaDoAlunoResponseSchema.parse(resposta.corpo)
    return resposta.corpo as unknown as FichaDoAlunoResponse
  }

  const identidade = async (aluno: TestSessao) => ({ id: aluno.usuarioId, nome: (await sql<{ nome: string }>('select nome from usuario where id = $1', [aluno.usuarioId]))[0]?.nome ?? '' })
  const vinculoDoAluno = (turma: Turma, aluno: TestSessao, atribuicao: string, valores: unknown[] = []) => sql(`update vinculo set ${atribuicao} where turma_id = $1 and usuario_id = $2 and estado = 'confirmado'`, [turma.id, aluno.usuarioId, ...valores])
  const novoVinculoDoAluno = (turma: Turma, aluno: TestSessao, estado: 'confirmado' | 'pendente') =>
    sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', $5, $6, case when $5 = 'confirmado' then now() end)`, [a.escolaId, a.anoLetivoId, aluno.usuarioId, turma.id, estado, a.coordenacao.usuarioId])
  const encerrarVinculo = (turma: Turma, aluno: TestSessao) => vinculoDoAluno(turma, aluno, `estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now()`)
  const desdeDe = async (turma: Turma, aluno: TestSessao) => (await sql<{ decidido_em: Date }>(`select decidido_em from vinculo where turma_id = $1 and usuario_id = $2 and estado = 'confirmado'`, [turma.id, aluno.usuarioId]))[0]?.decidido_em.toISOString() ?? ''

  /** A ficha inteira de quem está na turma, com as partes dadas; sem elas, vazias. */
  const naTurma = async (turma: Turma, aluno: TestSessao, partes: Partial<Pick<FichaDoAlunoResponse, 'porHabilidade' | 'entregas' | 'motivos'>> = {}): Promise<FichaDoAlunoResponse> => ({
    aluno: await identidade(aluno),
    saiuDaTurma: false,
    desde: await desdeDe(turma, aluno),
    porHabilidade: [],
    entregas: [],
    motivos: [],
    contestacoes: [],
    truncada: false,
    ...partes,
  })
  const quemSaiu = async (aluno: TestSessao): Promise<FichaDoAlunoResponse> => ({ aluno: await identidade(aluno), saiuDaTurma: true, desde: null, porHabilidade: [], entregas: [], motivos: [], contestacoes: [], truncada: false })

  const aplicadaEmDe = async (aplicacao: Aplicacao) => (await sql<{ aplicada_em: Date }>('select aplicada_em from atividade_aplicada where id = $1', [aplicacao.id]))[0]?.aplicada_em.toISOString() ?? ''
  const encerramentoDe = async (aplicacao: Aplicacao) => (await sql<{ encerrada_em: Date }>('select encerrada_em from atividade_aplicada where id = $1', [aplicacao.id]))[0]?.encerrada_em.toISOString() ?? ''
  const tentativaDe = async (aplicacao: Aplicacao, aluno: TestSessao) => (await sql<{ enviada_em: Date | null; limite_base_em: Date | null }>('select enviada_em, limite_base_em from tentativa_atividade where atividade_aplicada_id = $1 and aluno_id = $2', [aplicacao.id, aluno.usuarioId]))[0]
  const horaDoEnvio = async (aplicacao: Aplicacao, aluno: TestSessao) => (await tentativaDe(aplicacao, aluno))?.enviada_em?.toISOString() ?? 'sem hora'

  type Entrega = FichaDoAlunoResponse['entregas'][number]
  /** A linha de uma atividade em `entregas[]`: a atividade, o título e a data são os da aplicação dada. */
  const linha = async (aplicacao: Aplicacao, situacao: Entrega['situacao'], correcao: Entrega['correcao'] = null, enviadaEm: string | null = null): Promise<Entrega> => ({ atividadeId: aplicacao.artefatoId, titulo: aplicacao.titulo, data: await aplicadaEmDe(aplicacao), situacao, enviadaEm, correcao })
  const naoEnviou = async (aplicacao: Aplicacao): Promise<MotivoDeAtencao> => ({ tipo: 'nao_enviou', atividadeId: aplicacao.artefatoId, titulo: aplicacao.titulo, encerradaEm: await encerramentoDe(aplicacao) })
  const abaixo = (habilidade: { codigo: string; descricao: string }, acertos: number, total: number, atividades: number): MotivoDeAtencao => ({ tipo: 'abaixo_da_metade', habilidade, acertos, total, atividades })

  describe('por habilidade, atividade a atividade', () => {
    it('em ordem de data, com o título do original e a menor aplicada_em fora das segundas chamadas; a linha sem habilidade por último, e o acerto do colega não entra', async () => {
      const turma = await novaTurma(['Aluna Sintética Da Ficha', 'Aluno Sintético Colega'])
      const [aluna, colega] = turma.alunos as [TestSessao, TestSessao]
      await vinculoDoAluno(turma, aluna, `decidido_em = now() - interval '30 days'`)
      const base = conteudoNovo()
      const comUmaSemHabilidade: ConteudoDeAtividade = { ...base, questoes: base.questoes.map((questao, indice) => (indice === 4 ? { ...questao, habilidade: null } : questao)) }
      // A de data mais nova é aplicada primeiro: nem a ordem de criação nem a dos ids dá a ordem de data.
      const { original: depois, segunda } = await comSegundaChamada(turma, [aluna], [[colega, TUDO_ERRADO]], { conteudo: comUmaSemHabilidade })
      await pulsar()
      await responderProva(rotas, aluna, segunda.id, [0, 1, 0, 0, 1])
      await encerrar(segunda)
      const antes = await aplicar(turma)
      const adaptada = await aplicarAdaptada(turma, antes)
      await responderProva(rotas, aluna, antes.id, TUDO_ERRADO)
      await responderProva(rotas, colega, adaptada.id, GABARITO_DE_TESTE)
      await encerrar(antes)
      await encerrar(adaptada)
      for (const aplicacao of [depois, segunda, antes, adaptada]) await aprovar(aplicacao)
      // A original de `antes` há 5 dias e a adaptada há 8; `depois` há 6 e a segunda chamada dela há 10. Valem 8 e 6.
      for (const [aplicacao, dias] of [[antes, 5], [adaptada, 8], [depois, 6], [segunda, 10]] as const) await sql('update atividade_aplicada set aplicada_em = now() - make_interval(days => $2::int) where id = $1', [aplicacao.id, dias])

      const dataDeAntes = await aplicadaEmDe(adaptada)
      const dataDeDepois = await aplicadaEmDe(depois)
      const naAntes = (acertos: number, total: number) => ({ id: antes.artefatoId, titulo: antes.titulo, data: dataDeAntes, acertos, total })
      const naDepois = (acertos: number, total: number) => ({ id: depois.artefatoId, titulo: depois.titulo, data: dataDeDepois, acertos, total })
      expect(await ficha(turma, aluna)).toEqual(
        await naTurma(turma, aluna, {
          porHabilidade: [
            { habilidade: HABILIDADE_DAS_TRES_PRIMEIRAS, acertos: 2, total: 6, atividades: [naAntes(0, 3), naDepois(2, 3)] },
            { habilidade: HABILIDADE_DAS_DUAS_ULTIMAS, acertos: 0, total: 3, atividades: [naAntes(0, 2), naDepois(0, 1)] },
            { habilidade: null, acertos: 0, total: 1, atividades: [naDepois(0, 1)] },
          ],
          entregas: [
            { atividadeId: antes.artefatoId, titulo: antes.titulo, data: dataDeAntes, situacao: 'enviou', enviadaEm: await horaDoEnvio(antes, aluna), correcao: 'aprovada' },
            { atividadeId: depois.artefatoId, titulo: depois.titulo, data: dataDeDepois, situacao: 'enviou', enviadaEm: await horaDoEnvio(segunda, aluna), correcao: 'aprovada' },
          ],
          motivos: [abaixo(HABILIDADE_DAS_TRES_PRIMEIRAS, 2, 6, 2)],
        }),
      )
    })

    it('os motivos são os mesmos de /atencao para o aluno, com a descrição oficial na habilidade', async () => {
      const turma = await novaTurma(['Aluna Sintética Com Motivos', 'Aluno Sintético Colega'])
      const [aluna, colega] = turma.alunos as [TestSessao, TestSessao]
      const conteudo = (): ConteudoDeAtividade => {
        const base = conteudoNovo([0, 1])
        return { ...base, questoes: base.questoes.map((questao) => ({ ...questao, habilidade: { codigo: 'EF07MA01', descricao: 'Paráfrase gravada no artefato' } })) }
      }
      const respondidas = [await aplicadaEEncerrada(turma, [[aluna, [1, 0]]], { conteudo: conteudo() }), await aplicadaEEncerrada(turma, [[aluna, [0, 0]]], { conteudo: conteudo() })]
      for (const aplicacao of respondidas) await aprovar(aplicacao)
      const semEnvio = await aplicadaEEncerrada(turma, [[colega, [0, 1]]])
      const [oficial] = await sql<{ descricao: string }>(`select descricao from habilidade_bncc where codigo = 'EF07MA01'`)
      const habilidade = { codigo: 'EF07MA01', descricao: descricaoParaOModelo(oficial?.descricao ?? '') }
      const esperados = [abaixo(habilidade, 1, 4, 2), await naoEnviou(semEnvio)]

      const lida = await ficha(turma, aluna)
      const lista = atencaoDaTurmaResponseSchema.parse((await rotas.pedir(a.professora, 'GET', `/v1/turmas/${turma.id}/atencao`)).corpo)
      expect(lida.motivos).toEqual(esperados)
      expect(lida.motivos).toEqual(lista.alunos.find((aluno) => aluno.alunoId === aluna.usuarioId)?.motivos)
      expect(lida.porHabilidade.map((parte) => parte.habilidade)).toEqual([habilidade])
    })

    it('o gabarito corrigido: com o recorrigido pendente a ficha lê o lote aprovado anterior, e aprovado o novo lê o novo, a atividade uma vez só', async () => {
      const turma = await novaTurma(['Aluna Sintética Recorrigida'])
      const [aluna] = turma.alunos as [TestSessao]
      const aplicacao = await aplicadaEEncerrada(turma, [[aluna, [0, 0]]], { conteudo: conteudoNovo([0, 1]) })
      await aprovar(aplicacao)
      const comAcertos = async (acertos: number) =>
        naTurma(turma, aluna, {
          porHabilidade: [{ habilidade: HABILIDADE_DAS_TRES_PRIMEIRAS, acertos, total: 2, atividades: [{ id: aplicacao.artefatoId, titulo: aplicacao.titulo, data: await aplicadaEmDe(aplicacao), acertos, total: 2 }] }],
          entregas: [await linha(aplicacao, 'enviou', 'aprovada', await horaDoEnvio(aplicacao, aluna))],
        })
      expect(await ficha(turma, aluna)).toEqual(await comAcertos(1))

      expect((await rotas.pedir(a.professora, 'POST', `/v1/atividades-aplicadas/${aplicacao.id}/gabarito`, { questao: 1, alternativa: 1 })).status).toBe(200)
      expect(await sql(`select estado from entrega where atividade_aplicada_id = $1 order by id`, [aplicacao.id])).toEqual([{ estado: 'aprovada' }, { estado: 'pendente' }])
      expect(await ficha(turma, aluna)).toEqual(await comAcertos(1))

      await aprovar(aplicacao)
      expect(await ficha(turma, aluna)).toEqual(await comAcertos(0))
    })

    it('o aluno de uma turma sem aplicação: a ficha vem inteira e vazia', async () => {
      const turma = await novaTurma(['Aluno Sintético Sem Nada'])
      const [aluno] = turma.alunos as [TestSessao]

      expect(await ficha(turma, aluno)).toEqual(await naTurma(turma, aluno))
    })

    it('o sinal travou do Tutor e as saídas da aba não são motivo: o aluno acima da metade sai sem motivo', async () => {
      const turma = await novaTurma(['Aluna Sintética Travou'])
      const [travou] = turma.alunos as [TestSessao]
      const respondidas = [await aplicadaEEncerrada(turma, [[travou, GABARITO_DE_TESTE]], { avaliativa: true }), await aplicadaEEncerrada(turma, [[travou, GABARITO_DE_TESTE]])]
      for (const aplicacao of respondidas) await aprovar(aplicacao)
      await sql(`insert into sinal_tutor (escola_id, ano_letivo_id, turma_id, aluno_id, tipo) values ($1, $2, $3, $4, 'travou')`, [a.escolaId, a.anoLetivoId, turma.id, travou.usuarioId])
      for (let saida = 0; saida < 3; saida += 1) await sql('insert into saida_da_aba (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, chave) values ($1, $2, $3, $4, $5)', [a.escolaId, a.anoLetivoId, respondidas[0]?.id, travou.usuarioId, randomUUID()])

      const lida = await ficha(turma, travou)
      expect(lida.motivos).toEqual([])
      expect(lida.porHabilidade.map((parte) => [parte.acertos, parte.total])).toEqual([[6, 6], [4, 4]])
    })
  })

  describe('o que o aluno enviou', () => {
    it('só as atividades aplicadas desde que ele está na turma: a anterior, encerrada ou aberta, não aparece; a do mesmo instante aparece', async () => {
      const turma = await novaTurma(['Aluno Sintético Chegou Depois'])
      const [novo] = turma.alunos as [TestSessao]
      await aplicadaEEncerrada(turma)
      await aplicar(turma)
      const noInstante = await aplicadaEEncerrada(turma)
      const depois = await aplicadaEEncerrada(turma)
      await vinculoDoAluno(turma, novo, 'decidido_em = (select aplicada_em from atividade_aplicada where id = $3)', [noInstante.id])

      expect(await ficha(turma, novo)).toEqual(await naTurma(turma, novo, { entregas: [await linha(noInstante, 'nao_enviou'), await linha(depois, 'nao_enviou')], motivos: [await naoEnviou(noInstante), await naoEnviou(depois)] }))
    })

    it('quem saiu e voltou à turma: a ficha vem inteira, com o desde do vínculo atual nas entregas; o acerto aprovado de antes segue contando, como na lista', async () => {
      const turma = await novaTurma(['Aluno Sintético Voltou'])
      const [voltou] = turma.alunos as [TestSessao]
      await vinculoDoAluno(turma, voltou, `decidido_em = now() - interval '30 days'`)
      const primeira = await aplicadaEEncerrada(turma, [[voltou, TUDO_ERRADO]])
      const segunda = await aplicadaEEncerrada(turma, [[voltou, TUDO_ERRADO]])
      for (const aplicacao of [primeira, segunda]) await aprovar(aplicacao)
      await encerrarVinculo(turma, voltou)
      await novoVinculoDoAluno(turma, voltou, 'confirmado')
      const depoisDaVolta = await aplicadaEEncerrada(turma)
      const doAntes = async (habilidade: { codigo: string; descricao: string }, questoes: number) => ({
        habilidade,
        acertos: 0,
        total: 2 * questoes,
        atividades: await Promise.all([primeira, segunda].map(async (aplicacao) => ({ id: aplicacao.artefatoId, titulo: aplicacao.titulo, data: await aplicadaEmDe(aplicacao), acertos: 0, total: questoes }))),
      })

      expect(await ficha(turma, voltou)).toEqual(
        await naTurma(turma, voltou, {
          porHabilidade: [await doAntes(HABILIDADE_DAS_TRES_PRIMEIRAS, 3), await doAntes(HABILIDADE_DAS_DUAS_ULTIMAS, 2)],
          entregas: [await linha(depoisDaVolta, 'nao_enviou')],
          motivos: [abaixo(HABILIDADE_DAS_TRES_PRIMEIRAS, 0, 6, 2), abaixo(HABILIDADE_DAS_DUAS_ULTIMAS, 0, 4, 2), await naoEnviou(depoisDaVolta)],
        }),
      )
    })

    it('na aberta já enviada, enviou com a hora; na aberta sem envio, começada ou não, aberta; na encerrada sem envio, nao_enviou, mesmo com o colega tendo enviado e sido corrigido', async () => {
      const turma = await novaTurma(['Aluna Sintética Três Estados', 'Aluno Sintético Colega'])
      const [aluna, colega] = turma.alunos as [TestSessao, TestSessao]
      const enviada = await aplicar(turma)
      await responderProva(rotas, aluna, enviada.id, GABARITO_DE_TESTE)
      const comecada = await aplicar(turma)
      await responderProva(rotas, aluna, comecada.id, [0], false)
      const intocada = await aplicar(turma)
      await responderProva(rotas, colega, intocada.id, GABARITO_DE_TESTE)
      const semEnvio = await aplicadaEEncerrada(turma, [[colega, GABARITO_DE_TESTE]])
      await aprovar(semEnvio)

      expect(await ficha(turma, aluna)).toEqual(
        await naTurma(turma, aluna, {
          entregas: [await linha(enviada, 'enviou', null, await horaDoEnvio(enviada, aluna)), await linha(comecada, 'aberta'), await linha(intocada, 'aberta'), await linha(semEnvio, 'nao_enviou')],
          motivos: [await naoEnviou(semEnvio)],
        }),
      )
    })

    it('a correção da entrega: aprovada com o lote aprovado, esperando_voce com o pendente, e nenhuma com o rejeitado', async () => {
      const turma = await novaTurma(['Aluna Sintética Correções'])
      const [aluna] = turma.alunos as [TestSessao]
      const aprovada = await aplicadaEEncerrada(turma, [[aluna, GABARITO_DE_TESTE]])
      await aprovar(aprovada)
      const pendente = await aplicadaEEncerrada(turma, [[aluna, GABARITO_DE_TESTE]])
      const rejeitada = await aplicar(turma)
      await responderProva(rotas, aluna, rejeitada.id, GABARITO_DE_TESTE)
      const lote = await encerrar(rejeitada)
      expect((await rotas.rejeitar(a.professora, lote ?? '')).status).toBe(200)

      expect((await ficha(turma, aluna)).entregas).toEqual([
        await linha(aprovada, 'enviou', 'aprovada', await horaDoEnvio(aprovada, aluna)),
        await linha(pendente, 'enviou', 'esperando_voce', await horaDoEnvio(pendente, aluna)),
        await linha(rejeitada, 'enviou', null, await horaDoEnvio(rejeitada, aluna)),
      ])
    })

    it('com a original e a adaptada enviadas, a atividade é uma linha, com a hora conhecida mais tarde', async () => {
      const turma = await novaTurma(['Aluna Sintética Duas Entregas'])
      const [aluna] = turma.alunos as [TestSessao]
      const original = await aplicar(turma)
      const adaptada = await aplicarAdaptada(turma, original)
      await responderProva(rotas, aluna, original.id, GABARITO_DE_TESTE)
      await responderProva(rotas, aluna, adaptada.id, GABARITO_DE_TESTE)
      await sql(`update tentativa_atividade set iniciada_em = now() - interval '1 hour' where aluno_id = $1`, [aluna.usuarioId])
      const enviadaHa = (aplicacao: Aplicacao, minutos: number) => sql('update tentativa_atividade set enviada_em = now() - make_interval(mins => $3::int) where atividade_aplicada_id = $1 and aluno_id = $2', [aplicacao.id, aluna.usuarioId, minutos])
      const horas = async () => (await ficha(turma, aluna)).entregas.map((entrega) => entrega.enviadaEm)

      await enviadaHa(original, 1)
      await enviadaHa(adaptada, 3)
      expect(await horas()).toEqual([await horaDoEnvio(original, aluna)])

      await enviadaHa(adaptada, 0)
      expect(await horas()).toEqual([await horaDoEnvio(adaptada, aluna)])

      // A entrega sem hora (o aluno ainda no tempo quando a adaptada é encerrada) não apaga a hora conhecida.
      await sql('update tentativa_atividade set enviada_em = null, envio = null where atividade_aplicada_id = $1', [adaptada.id])
      await encerrar(adaptada)
      expect(await horas()).toEqual([await horaDoEnvio(original, aluna)])
    })

    it('encerrada pela professora com o aluno no tempo: enviou sem hora, com a correção esperando_voce e depois aprovada', async () => {
      const turma = await novaTurma(['Aluna Sintética No Tempo'])
      const [noTempo] = turma.alunos as [TestSessao]
      const aplicacao = await aplicar(turma)
      await responderProva(rotas, noTempo, aplicacao.id, GABARITO_DE_TESTE, false)
      await encerrar(aplicacao)
      expect((await tentativaDe(aplicacao, noTempo))?.enviada_em).toBeNull()
      expect((await ficha(turma, noTempo)).entregas).toEqual([await linha(aplicacao, 'enviou', 'esperando_voce')])

      await aprovar(aplicacao)
      expect((await ficha(turma, noTempo)).entregas).toEqual([await linha(aplicacao, 'enviou', 'aprovada')])
    })

    it('encerrada com o aluno no tempo e a correção de objetiva suspensa, sem lote: enviou sem hora e sem correção', async () => {
      const turma = await novaTurma(['Aluno Sintético Suspensa'])
      const [noTempo] = turma.alunos as [TestSessao]
      const aplicacao = await aplicar(turma)
      await responderProva(rotas, noTempo, aplicacao.id, GABARITO_DE_TESTE, false)
      await sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [a.escolaId, 'correcao_de_objetiva', a.coordenacao.usuarioId])
      try {
        expect(await encerrar(aplicacao)).toBeNull()
        expect(await ficha(turma, noTempo)).toEqual(await naTurma(turma, noTempo, { entregas: [await linha(aplicacao, 'enviou')] }))
      } finally {
        await sql('update suspensao_de_funcao set retomada_em = greatest(now(), suspensa_em), retomada_por = $2 where escola_id = $1 and retomada_em is null', [a.escolaId, a.coordenacao.usuarioId])
      }
    })

    it('prova no papel: a folha lançada é enviou sem hora, embora o banco tenha a hora do lançamento; a folha não lançada é nao_enviou', async () => {
      const turma = await novaTurma(['Aluna Sintética Papel', 'Aluno Sintético Sem Folha'])
      const [aluna, semFolha] = turma.alunos as [TestSessao, TestSessao]
      const abre = em(24 * 60)
      const aplicacao = await aplicar(turma, { avaliativa: true, prova: { modo: 'papel_foto', versoes: 1, janela: { abreEm: abre.toISOString(), fechaEm: new Date(abre.getTime() + 90 * MIN).toISOString() }, embaralhar: { questoes: false, alternativas: false } } })
      const marcas = [1, 2, 3, 4, 5].map((posicao) => ({ posicao, marca: 'A' }))
      expect((await rotas.pedir(a.professora, 'PUT', `/v1/atividades-aplicadas/${aplicacao.id}/papel/alunos/${aluna.usuarioId}/respostas`, { marcas })).status).toBe(204)
      await encerrar(aplicacao)
      expect((await tentativaDe(aplicacao, aluna))?.enviada_em).toBeInstanceOf(Date)

      expect((await ficha(turma, aluna)).entregas).toEqual([await linha(aplicacao, 'enviou', 'esperando_voce')])
      expect((await ficha(turma, semFolha)).entregas).toEqual([await linha(aplicacao, 'nao_enviou')])
    })

    describe('a segunda chamada aberta e o limite efetivo', () => {
      /** A indisponibilidade é global: nenhuma queda recente pode sobrar, nem daqui nem de outro arquivo (os de integração rodam um de cada vez). */
      const apagarQuedasRecentes = () => sql(`delete from indisponibilidade where fim > now() - interval '3 hours'`)
      beforeEach(apagarQuedasRecentes)
      afterEach(async () => {
        await apagarQuedasRecentes()
        await pulsar()
      })

      /** O aluno começa a prova sem enviar, e a tentativa é levada para trás pelo banco: começou há `iniciadaHaMin` e o limite base passou há `venceuHaMin`. */
      async function comecouEVenceu(aplicacao: Aplicacao, aluno: TestSessao, iniciadaHaMin: number, venceuHaMin: number): Promise<void> {
        await pulsar()
        await responderProva(rotas, aluno, aplicacao.id, [0], false)
        await sql('update tentativa_atividade set iniciada_em = now() - make_interval(mins => $3::int), limite_base_em = now() - make_interval(mins => $4::int) where atividade_aplicada_id = $1 and aluno_id = $2', [aplicacao.id, aluno.usuarioId, iniciadaHaMin, venceuHaMin])
      }
      const limiteBaseDe = async (aplicacao: Aplicacao, aluno: TestSessao) => (await tentativaDe(aplicacao, aluno))?.limite_base_em?.getTime() ?? Number.NaN
      /** A professora dá `minutos` a mais ao aluno, pela rota de estender. */
      async function estender(aplicacao: Aplicacao, aluno: TestSessao, minutos: number): Promise<void> {
        await pulsar()
        expect((await rotas.pedir(a.professora, 'POST', `/v1/atividades-aplicadas/${aplicacao.id}/extensoes`, { minutos, chave: randomUUID(), alunoId: aluno.usuarioId })).status).toBe(200)
      }
      const pulsouHa = (minutos: number) => sql('update pulso_da_api set ultimo_em = now() - make_interval(mins => $1::int)', [minutos])

      it('a segunda chamada aberta com a original encerrada: nao_enviou, e não aberta, para o convocado e para o não convocado', async () => {
        const turma = await novaTurma(['Aluna Sintética Convocada', 'Aluno Sintético Fora'])
        const [convocada, fora] = turma.alunos as [TestSessao, TestSessao]
        const { original } = await comSegundaChamada(turma, [convocada])

        for (const aluno of [convocada, fora]) expect(await ficha(turma, aluno)).toEqual(await naTurma(turma, aluno, { entregas: [await linha(original, 'nao_enviou')], motivos: [await naoEnviou(original)] }))
      })

      it('o limite base vencido há 20 min e a extensão do aluno de 10: enviou, com a hora do limite efetivo, o base mais 10 min', async () => {
        const turma = await novaTurma(['Aluna Sintética Venceu'])
        const [venceu] = turma.alunos as [TestSessao]
        const { original, segunda } = await comSegundaChamada(turma, [venceu])
        await comecouEVenceu(segunda, venceu, 40, 20)
        await estender(segunda, venceu, 10)

        const base = await limiteBaseDe(segunda, venceu)
        await pulsar()
        expect(await ficha(turma, venceu)).toEqual(await naTurma(turma, venceu, { entregas: [await linha(original, 'enviou', null, new Date(base + 10 * MIN).toISOString())] }))
      })

      it('o limite base vencido há 5 min e a extensão do aluno de 10: segue nao_enviou, e não aberta', async () => {
        const turma = await novaTurma(['Aluno Sintético No Tempo Estendido'])
        const [aluno] = turma.alunos as [TestSessao]
        const { original, segunda } = await comSegundaChamada(turma, [aluno])
        await comecouEVenceu(segunda, aluno, 20, 5)
        await estender(segunda, aluno, 10)

        await pulsar()
        expect((await ficha(turma, aluno)).entregas).toEqual([await linha(original, 'nao_enviou')])
      })

      it('o limite base vencido há 5 min e o pulso parado há 10: sem enviou, a lacuna dentro da tentativa devolve o tempo', async () => {
        const turma = await novaTurma(['Aluno Sintético Pulso Parado'])
        const [aluno] = turma.alunos as [TestSessao]
        const { original, segunda } = await comSegundaChamada(turma, [aluno])
        await comecouEVenceu(segunda, aluno, 20, 5)
        await pulsouHa(10)

        expect((await ficha(turma, aluno)).entregas).toEqual([await linha(original, 'nao_enviou')])
      })

      it('o limite base vencido há 5 min e o pulso parado há 2: enviou, com a hora do limite base', async () => {
        const turma = await novaTurma(['Aluna Sintética Pulso Velho'])
        const [aluna] = turma.alunos as [TestSessao]
        const { original, segunda } = await comSegundaChamada(turma, [aluna])
        await comecouEVenceu(segunda, aluna, 20, 5)
        const base = await limiteBaseDe(segunda, aluna)
        await pulsouHa(2)

        expect((await ficha(turma, aluna)).entregas).toEqual([await linha(original, 'enviou', null, new Date(base).toISOString())])
      })
    })
  })

  type Contestacao = FichaDoAlunoResponse['contestacoes'][number]

  /** O aluno contesta a questão do resultado aprovado, pela rota, marcando a alternativa que acha certa. */
  async function contestar(aluno: TestSessao, aplicacao: Aplicacao, questao: number, alternativa: number): Promise<void> {
    const resposta = await rotas.pedir(aluno, 'POST', `/v1/atividades-aplicadas/${aplicacao.id}/contestacoes`, { questao, alternativa })
    expect({ status: resposta.status, codigo: resposta.corpo.erro?.codigo }).toEqual({ status: 201, codigo: undefined })
  }
  const contestacaoNoBanco = async (aplicacao: Aplicacao, aluno: TestSessao, questao: number) =>
    (await sql<{ id: string; criada_em: Date; decidida_em: Date | null; decidida_por: string | null; justificativa: string | null }>('select id, criada_em, decidida_em, decidida_por, justificativa from contestacao_de_questao where atividade_aplicada_id = $1 and aluno_id = $2 and questao = $3', [aplicacao.id, aluno.usuarioId, questao]))[0]
  /** A linha de uma contestação em `contestacoes[]`: a atividade e o título são os da aplicação dada, e as datas, as do banco. */
  async function contestada(aplicacao: Aplicacao, aluno: TestSessao, questao: number, alternativa: number, situacao: Contestacao['situacao'], atividade: Aplicacao = aplicacao): Promise<Contestacao> {
    const lida = await contestacaoNoBanco(aplicacao, aluno, questao)
    return { atividadeId: atividade.artefatoId, titulo: atividade.titulo, questao, alternativa, situacao, criadaEm: lida?.criada_em.toISOString() ?? 'sem linha', decididaEm: lida?.decidida_em?.toISOString() ?? null }
  }
  async function corrigirGabarito(aplicacao: Aplicacao, questao: number, alternativa: number): Promise<void> {
    expect((await rotas.pedir(a.professora, 'POST', `/v1/atividades-aplicadas/${aplicacao.id}/gabarito`, { questao, alternativa })).status).toBe(200)
  }

  describe('as contestações', () => {
    it('a aceita pela correção do gabarito: com o recorrigido pendente é aceita_esperando, e aprovado o novo é aceita_valendo; a do colega na mesma aplicação não aparece', async () => {
      const turma = await novaTurma(['Aluna Sintética Contesta', 'Aluno Sintético Colega'])
      const [aluna, colega] = turma.alunos as [TestSessao, TestSessao]
      const aplicacao = await aplicadaEEncerrada(turma, [[aluna, TUDO_ERRADO], [colega, TUDO_ERRADO]])
      const outra = await aplicadaEEncerrada(turma, [[aluna, TUDO_ERRADO]])
      for (const aprovada of [aplicacao, outra]) await aprovar(aprovada)
      expect((await ficha(turma, aluna)).contestacoes).toEqual([])

      // `TUDO_ERRADO` marcou B na questão 1, cujo gabarito é A: a aluna e o colega contestam a mesma questão.
      await contestar(aluna, aplicacao, 1, 1)
      await contestar(colega, aplicacao, 1, 1)
      expect((await ficha(turma, aluna)).contestacoes).toEqual([await contestada(aplicacao, aluna, 1, 1, 'aberta')])

      await corrigirGabarito(aplicacao, 1, 1)
      expect(await sql('select estado from entrega where atividade_aplicada_id = $1 order by id', [aplicacao.id])).toEqual([{ estado: 'aprovada' }, { estado: 'pendente' }])
      expect((await ficha(turma, aluna)).contestacoes).toEqual([await contestada(aplicacao, aluna, 1, 1, 'aceita_esperando')])

      await aprovar(aplicacao)
      expect((await ficha(turma, aluna)).contestacoes).toEqual([await contestada(aplicacao, aluna, 1, 1, 'aceita_valendo')])
    })

    it('a contestação da versão adaptada leva a atividade e o título do original, e a situação lê as correções do gabarito dele', async () => {
      const turma = await novaTurma(['Aluna Sintética Adaptada'])
      const [aluna] = turma.alunos as [TestSessao]
      const original = await aplicar(turma)
      const adaptada = await aplicarAdaptada(turma, original)
      await responderProva(rotas, aluna, adaptada.id, TUDO_ERRADO)
      await encerrar(original)
      await encerrar(adaptada)
      await aprovar(adaptada)
      await contestar(aluna, adaptada, 1, 1)
      await corrigirGabarito(adaptada, 1, 1)

      expect((await ficha(turma, aluna)).contestacoes).toEqual([await contestada(adaptada, aluna, 1, 1, 'aceita_esperando', original)])
    })

    it('contestar não muda os motivos nem põe o aluno em Precisa de atenção: com a contestação aberta, recusada e aceita à espera, a ficha e /atencao dizem o mesmo', async () => {
      const turma = await novaTurma(['Aluna Sintética Com Motivo', 'Aluno Sintético Sem Motivo'])
      const [comMotivo, semMotivo] = turma.alunos as [TestSessao, TestSessao]
      // Quem não tem motivo fica na metade exata de cada habilidade: errou tudo numa atividade e acertou tudo na outra.
      const primeira = await aplicadaEEncerrada(turma, [[comMotivo, TUDO_ERRADO], [semMotivo, TUDO_ERRADO]])
      const segunda = await aplicadaEEncerrada(turma, [[comMotivo, TUDO_ERRADO], [semMotivo, GABARITO_DE_TESTE]])
      for (const aplicacao of [primeira, segunda]) await aprovar(aplicacao)
      const atencao = async () => atencaoDaTurmaResponseSchema.parse((await rotas.pedir(a.professora, 'GET', `/v1/turmas/${turma.id}/atencao`)).corpo)
      const lido = async () => ({ lista: await atencao(), doComMotivo: (await ficha(turma, comMotivo)).motivos, doSemMotivo: (await ficha(turma, semMotivo)).motivos })
      const antes = await lido()
      expect(antes.lista.alunos.map((emAtencao) => emAtencao.alunoId)).toEqual([comMotivo.usuarioId])
      expect([antes.doComMotivo.length > 0, antes.doSemMotivo]).toEqual([true, []])

      for (const aluno of [comMotivo, semMotivo]) await contestar(aluno, primeira, 1, 1)
      await contestar(semMotivo, primeira, 2, 2)
      expect(await lido()).toEqual(antes)

      const recusada = await contestacaoNoBanco(primeira, semMotivo, 2)
      expect((await rotas.pedir(a.professora, 'POST', `/v1/contestacoes/${recusada?.id ?? ''}/recusar`, { justificativa: 'Justificativa sintética da recusa' })).status).toBe(200)
      await corrigirGabarito(primeira, 1, 1)
      expect((await ficha(turma, semMotivo)).contestacoes.map((contestacao) => contestacao.situacao)).toEqual(['aceita_esperando', 'recusada'])
      expect(await lido()).toEqual(antes)
    })

    it('a recusada: a ficha traz a situação e as datas, sem a justificativa nem quem decidiu, que o banco tem', async () => {
      const turma = await novaTurma(['Aluno Sintético Recusado'])
      const [aluno] = turma.alunos as [TestSessao]
      const aplicacao = await aplicadaEEncerrada(turma, [[aluno, TUDO_ERRADO]])
      await aprovar(aplicacao)
      await contestar(aluno, aplicacao, 2, 2)
      const justificativa = `Justificativa sintética ${randomUUID()}`
      const aberta = await contestacaoNoBanco(aplicacao, aluno, 2)
      expect((await rotas.pedir(a.professora, 'POST', `/v1/contestacoes/${aberta?.id ?? ''}/recusar`, { justificativa })).status).toBe(200)
      expect(await contestacaoNoBanco(aplicacao, aluno, 2)).toMatchObject({ justificativa, decidida_por: a.professora.usuarioId })

      const lida = await ficha(turma, aluno)
      expect(lida.contestacoes).toEqual([await contestada(aplicacao, aluno, 2, 2, 'recusada')])
      expect(lida.contestacoes[0]?.decididaEm).not.toBeNull()
      expect(JSON.stringify(lida)).not.toContain(justificativa)
      expect(JSON.stringify(lida)).not.toContain(a.professora.usuarioId)
    })

    it('a contestação do mesmo aluno numa atividade de outra turma não aparece: a ficha de cada turma só tem a dela', async () => {
      const antiga = await novaTurma(['Aluna Sintética Mudou De Turma'])
      const [aluna] = antiga.alunos as [TestSessao]
      const naAntiga = await aplicadaEEncerrada(antiga, [[aluna, TUDO_ERRADO]])
      await aprovar(naAntiga)
      await contestar(aluna, naAntiga, 1, 1)
      const nova = await novaTurma([])
      await encerrarVinculo(antiga, aluna)
      await novoVinculoDoAluno(nova, aluna, 'confirmado')

      const naNova = await aplicadaEEncerrada(nova, [[aluna, TUDO_ERRADO]])
      await aprovar(naNova)
      await contestar(aluna, naNova, 2, 2)
      expect((await ficha(nova, aluna)).contestacoes).toEqual([await contestada(naNova, aluna, 2, 2, 'aberta')])
    })

    it('as abertas saem primeiro, a criada por último na frente, e no empate a de maior id; depois as decididas, da decisão mais recente, e no empate a criada por último', async () => {
      const turma = await novaTurma(['Aluna Sintética Ordem'])
      const [aluna] = turma.alunos as [TestSessao]
      const primeira = await aplicadaEEncerrada(turma, [[aluna, TUDO_ERRADO]])
      const segunda = await aplicadaEEncerrada(turma, [[aluna, TUDO_ERRADO]])
      for (const aplicacao of [primeira, segunda]) await aprovar(aplicacao)
      const [menor, doMeio, maior, maiorDeTodos] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()].sort() as [string, string, string, string]
      const agora = Date.now()
      const ha = (horas: number) => new Date(agora - horas * 60 * MIN)
      // As datas são relativas ao mesmo instante: o empate é de milissegundo, por construção.
      const semear = (aplicacao: Aplicacao, questao: number, id: string, criadaHa: number, decididaHa: number | null) =>
        sql(
          `insert into contestacao_de_questao (id, escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, questao, alternativa, criada_em, estado, decidida_por, decidida_em, justificativa)
           values ($1, $2, $3, $4, $5, $6, 3, $7, case when $8::timestamptz is null then 'aberta' else 'recusada' end, case when $8::timestamptz is null then null else $9::uuid end, $8, case when $8::timestamptz is null then null else 'Justificativa sintética da recusa' end)`,
          [id, a.escolaId, a.anoLetivoId, aplicacao.id, aluna.usuarioId, questao, ha(criadaHa), decididaHa === null ? null : ha(decididaHa), a.professora.usuarioId],
        )
      await semear(primeira, 1, maiorDeTodos, 10, null)
      await semear(primeira, 2, menor, 5, null)
      await semear(primeira, 3, doMeio, 7, null)
      await semear(primeira, 4, maior, 7, null)
      await semear(primeira, 5, randomUUID(), 20, 1)
      await semear(segunda, 1, randomUUID(), 9, 3)
      await semear(segunda, 2, randomUUID(), 4, 3)

      expect((await ficha(turma, aluna)).contestacoes.map((lida) => [lida.atividadeId, lida.questao, lida.situacao])).toEqual([
        [primeira.artefatoId, 2, 'aberta'],
        [primeira.artefatoId, 4, 'aberta'],
        [primeira.artefatoId, 3, 'aberta'],
        [primeira.artefatoId, 1, 'aberta'],
        [primeira.artefatoId, 5, 'recusada'],
        [segunda.artefatoId, 2, 'recusada'],
        [segunda.artefatoId, 1, 'recusada'],
      ])
    })
  })

  describe('os tetos', () => {
    interface Semeada {
      readonly aplicacaoId: string
      readonly atividadeId: string
      readonly titulo: string
    }

    /**
     * As estatísticas das tabelas que a semeadura por SQL encheu. Sem isso o planejador pode achar que seguem vazias (o `analyze` automático passou por elas assim) e escolher um plano que, com a máquina carregada, estoura o `statement_timeout` de 2 s da API.
     */
    async function analisar(...tabelas: readonly string[]): Promise<void> {
      for (const tabela of tabelas) await sql(`analyze ${tabela}`)
    }

    /**
     * `quantas` atividades encerradas da turma, gravadas por SQL numa transação (pelas rotas seriam milhares de pedidos), uma por minuto: a primeira foi aplicada há `primeiraHaMin`, e cada uma, um minuto depois da anterior. Saem da mais antiga para a mais nova.
     * Com `codigos`, o aluno respondeu cada uma, e o lote aprovado dela, com o registro da validação, dá 0 de 2 em cada código; sem eles, ninguém respondeu.
     */
    async function semearAtividades(turma: Turma, aluno: TestSessao, quantas: number, primeiraHaMin: number, codigos: readonly string[] | null): Promise<Semeada[]> {
      const semeadas = Array.from({ length: quantas }, (_, indice) => ({ aplicacaoId: randomUUID(), atividadeId: randomUUID(), loteId: randomUUID(), titulo: `Atividade sintética do teto ${String(primeiraHaMin - indice)}` }))
      const aplicacoes = semeadas.map((semeada) => semeada.aplicacaoId)
      const lotes = semeadas.map((semeada) => semeada.loteId)
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        await cliente.query(
          `insert into artefato (id, escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, criado_por) select id, $1, $2, $3, $4, 'atividade_objetiva', titulo, $5::jsonb, $6 from unnest($7::uuid[], $8::text[]) as lista(id, titulo)`,
          [a.escolaId, a.anoLetivoId, turma.id, a.quimica, JSON.stringify(conteudoNovo()), a.professora.usuarioId, semeadas.map((semeada) => semeada.atividadeId), semeadas.map((semeada) => semeada.titulo)],
        )
        await cliente.query(
          `insert into atividade_aplicada (id, escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, estado, aplicada_por, aplicada_em, encerrada_em)
           select id, $1, $2, $3, artefato, false, 'encerrada', $4, now() - make_interval(mins => $5::int - (posicao::int - 1)), now() from unnest($6::uuid[], $7::uuid[]) with ordinality as lista(id, artefato, posicao)`,
          [a.escolaId, a.anoLetivoId, turma.id, a.professora.usuarioId, primeiraHaMin, aplicacoes, semeadas.map((semeada) => semeada.atividadeId)],
        )
        if (codigos !== null) {
          await cliente.query(
            `insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, iniciada_em, enviada_em, envio) select escola_id, ano_letivo_id, id, $2, aplicada_em, aplicada_em, 'aluno' from atividade_aplicada where id = any($1::uuid[])`,
            [aplicacoes, aluno.usuarioId],
          )
          await cliente.query(
            `insert into entrega (id, escola_id, ano_letivo_id, turma_id, funcao, tipo, atividade_aplicada_id, estado, decidida_por, decidida_em) select lote, $1, $2, $3, 'correcao_de_objetiva', 'lote_de_correcao', aplicacao, 'aprovada', $4, now() from unnest($5::uuid[], $6::uuid[]) as lista(lote, aplicacao)`,
            [a.escolaId, a.anoLetivoId, turma.id, a.professora.usuarioId, lotes, aplicacoes],
          )
          await cliente.query(
            `insert into correcao (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, aluno_id, acertos, total, em_branco, por_habilidade) select $1, $2, lote, aplicacao, $3, 0, 20, 0, $4::jsonb from unnest($5::uuid[], $6::uuid[]) as lista(lote, aplicacao)`,
            [a.escolaId, a.anoLetivoId, aluno.usuarioId, JSON.stringify(codigos.map((codigo) => ({ codigo, acertos: 0, total: 2 }))), lotes, aplicacoes],
          )
          const apresentado = { resumo: { alunosDaTurma: 1, corrigidos: 1, questoes: 5, mediaDeAcertos: 0, distribuicao: [{ de: 0, ate: 0, alunos: 1 }], porHabilidade: [], porQuestao: [{ numero: 1, habilidade: null, gabarito: 0, acertos: 0, porAlternativa: [0, 1, 0, 0], emBranco: 0 }] }, destaques: [] }
          await cliente.query(
            `insert into validacao_do_lote (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, apresentado, aberto, confirmada_por) select $1, $2, lote, aplicacao, $3, '[]', $4 from unnest($5::uuid[], $6::uuid[]) as lista(lote, aplicacao)`,
            [a.escolaId, a.anoLetivoId, JSON.stringify(apresentado), a.professora.usuarioId, lotes, aplicacoes],
          )
        }
        await cliente.query('commit')
      } catch (erro) {
        await cliente.query('rollback')
        throw erro
      } finally {
        cliente.release()
      }
      await analisar('artefato', 'atividade_aplicada', 'tentativa_atividade', 'entrega', 'correcao', 'validacao_do_lote')
      return semeadas
    }

    const ids = (semeadas: readonly Semeada[]) => semeadas.map((semeada) => semeada.atividadeId)

    /** O aluno está na turma há mais tempo que qualquer atividade semeada. */
    async function turmaAntiga(nome: string): Promise<{ turma: Turma; aluno: TestSessao }> {
      const turma = await novaTurma([nome])
      const [aluno] = turma.alunos as [TestSessao]
      await vinculoDoAluno(turma, aluno, `decidido_em = now() - interval '100 days'`)
      return { turma, aluno }
    }

    it('200 atividades cabem; com 202, ficam as 200 mais recentes em entregas e na habilidade, truncada, e os motivos e as somas contam todas', async () => {
      const { turma, aluno } = await turmaAntiga('Aluna Sintética Teto De Atividades')
      const recentes = await semearAtividades(turma, aluno, 200, 5000, ['EF07MA01'])
      const noTeto = await ficha(turma, aluno)
      expect(noTeto.truncada).toBe(false)
      expect(noTeto.entregas.map((entrega) => entrega.atividadeId)).toEqual(ids(recentes))
      expect(noTeto.porHabilidade.map((parte) => [parte.total, parte.atividades.length])).toEqual([[400, 200]])

      // A mais antiga de todas, sem envio: só `entregas[]` passa do teto.
      const [semEnvio] = await semearAtividades(turma, aluno, 1, 7000, null)
      const comUmaSemEnvio = await ficha(turma, aluno)
      expect(comUmaSemEnvio.truncada).toBe(true)
      expect(comUmaSemEnvio.entregas.map((entrega) => entrega.atividadeId)).toEqual(ids(recentes))
      expect(comUmaSemEnvio.porHabilidade[0]?.atividades.map((atividade) => atividade.id)).toEqual(ids(recentes))

      // A segunda mais antiga, corrigida: a habilidade passa a ter 201.
      const antigaCorrigida = await semearAtividades(turma, aluno, 1, 6000, ['EF07MA01'])
      const cheia = await ficha(turma, aluno)
      expect(cheia.truncada).toBe(true)
      expect(cheia.entregas.map((entrega) => entrega.atividadeId)).toEqual(ids(recentes))
      expect(cheia.porHabilidade.map((parte) => [parte.acertos, parte.total])).toEqual([[0, 402]])
      expect(cheia.porHabilidade[0]?.atividades.map((atividade) => atividade.id)).toEqual(ids(recentes))
      expect(cheia.porHabilidade[0]?.atividades.map((atividade) => atividade.id)).not.toContain(antigaCorrigida[0]?.atividadeId)
      expect(cheia.motivos).toMatchObject([
        { tipo: 'abaixo_da_metade', acertos: 0, total: 402, atividades: 201 },
        { tipo: 'nao_enviou', atividadeId: semEnvio?.atividadeId },
      ])
      const daLista = await rotas.pedir(a.professora, 'GET', `/v1/turmas/${turma.id}/atencao`)
      expect({ status: daLista.status, codigo: daLista.corpo.erro?.codigo }).toEqual({ status: 200, codigo: undefined })
      const lista = atencaoDaTurmaResponseSchema.parse(daLista.corpo)
      expect(cheia.motivos).toEqual(lista.alunos.find((emAtencao) => emAtencao.alunoId === aluno.usuarioId)?.motivos)

      // Com o aluno entrando agora, `entregas[]` fica vazia: só a habilidade passa do teto.
      await vinculoDoAluno(turma, aluno, 'decidido_em = now()')
      const soAHabilidade = await ficha(turma, aluno)
      expect([soAHabilidade.entregas.length, soAHabilidade.porHabilidade[0]?.atividades.length, soAHabilidade.truncada]).toEqual([0, 200, true])
    }, 60_000)

    it('60 habilidades cabem; com 61, semeadas fora da ordem do código, ficam as 60 primeiras por código, truncada', async () => {
      const { turma, aluno } = await turmaAntiga('Aluno Sintético Teto De Habilidades')
      const codigo = (numero: number) => `TETO-${String(numero).padStart(2, '0')}`
      const deDoisA = (ultimo: number) => Array.from({ length: ultimo - 1 }, (_, indice) => codigo(indice + 2))
      await semearAtividades(turma, aluno, 1, 100, deDoisA(61).reverse())
      const lidos = async () => {
        const lida = await ficha(turma, aluno)
        return { codigos: lida.porHabilidade.map((parte) => parte.habilidade?.codigo), truncada: lida.truncada }
      }
      expect(await lidos()).toEqual({ codigos: deDoisA(61), truncada: false })

      // A 61ª entra por último, no banco e no tempo, e é a primeira pelo código: quem sai é a última do código.
      await semearAtividades(turma, aluno, 1, 50, [codigo(1)])
      expect(await lidos()).toEqual({ codigos: [codigo(1), ...deDoisA(60)], truncada: true })
    })

    it('700 contestações cabem; com 701, ficam todas as abertas, as mais antigas, e depois as decididas mais recentes, truncada', async () => {
      const { turma, aluno } = await turmaAntiga('Aluna Sintética Teto De Contestações')
      const atividades = await semearAtividades(turma, aluno, 36, 500, ['EF07MA01'])
      // 36 atividades por 20 questões são 720 lugares: as 100 primeiras contestações abertas e antigas, e as outras recusadas, cada uma decidida num segundo diferente, depois delas.
      const lugares = atividades.flatMap((atividade) => Array.from({ length: 20 }, (_, indice) => ({ ...atividade, questao: indice + 1 })))
      const abertas = lugares.slice(0, 100)
      const recusadas = lugares.slice(100, 700)
      await sql(
        `insert into contestacao_de_questao (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, questao, alternativa, criada_em)
         select $1, $2, aplicacao, $3, questao, case when questao = 4 then 1 else 3 end, now() - interval '30 days' - make_interval(secs => posicao::int) from unnest($4::uuid[], $5::int[]) with ordinality as lista(aplicacao, questao, posicao)`,
        [a.escolaId, a.anoLetivoId, aluno.usuarioId, abertas.map((lugar) => lugar.aplicacaoId), abertas.map((lugar) => lugar.questao)],
      )
      // Nenhuma marca o gabarito da questão (o das cinco primeiras é A, B, C, D, A): toda recusada se lê `recusada`.
      const recusar = (dosLugares: readonly (typeof lugares)[number][], decididaHaS: number) =>
        sql(
          `insert into contestacao_de_questao (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, questao, alternativa, criada_em, estado, decidida_por, decidida_em, justificativa)
           select $1, $2, aplicacao, $3, questao, case when questao = 4 then 1 else 3 end, now() - interval '2 days', 'recusada', $6, now() - make_interval(secs => $7::int + posicao::int), 'Justificativa sintética da recusa' from unnest($4::uuid[], $5::int[]) with ordinality as lista(aplicacao, questao, posicao)`,
          [a.escolaId, a.anoLetivoId, aluno.usuarioId, dosLugares.map((lugar) => lugar.aplicacaoId), dosLugares.map((lugar) => lugar.questao), a.professora.usuarioId, decididaHaS],
        )
      await recusar(recusadas, 0)
      await analisar('contestacao_de_questao')
      const chave = (atividadeId: string, questao: number) => `${atividadeId}:${String(questao)}`
      const esperadas = [...abertas, ...recusadas].map((lugar) => chave(lugar.atividadeId, lugar.questao))
      const lidas = async () => {
        const lida = await ficha(turma, aluno)
        return { chaves: lida.contestacoes.map((contestacao) => chave(contestacao.atividadeId, contestacao.questao)), situacoes: lida.contestacoes.map((contestacao) => contestacao.situacao), truncada: lida.truncada }
      }
      const noTeto = await lidas()
      expect(noTeto.truncada).toBe(false)
      expect(noTeto.chaves).toEqual(esperadas)

      // A 701ª é a decidida há mais tempo.
      await recusar([lugares[700] as (typeof lugares)[number]], 86_400)
      const cheia = await lidas()
      expect(cheia.truncada).toBe(true)
      expect(cheia.chaves).toEqual(esperadas)
      expect(cheia.situacoes).toEqual([...abertas.map(() => 'aberta'), ...recusadas.map(() => 'recusada')])

      // Com 702, a consulta lê só uma a mais que o teto.
      await recusar([lugares[701] as (typeof lugares)[number]], 90_000)
      await analisar('contestacao_de_questao')
      const doRepository = await comoPessoa(a, a.professora, 'professor', () => new AtencaoRepository(bancada.banco).contestacoes(atividades.map((atividade) => atividade.aplicacaoId), aluno.usuarioId))
      expect(doRepository).toHaveLength(701)
    }, 60_000)
  })

  describe('quem saiu da turma', () => {
    /** Um aluno com acerto aprovado abaixo da metade e uma atividade sem envio na turma: o que a ficha de quem saiu não pode mostrar. */
    async function comDadoNaTurma(nome: string): Promise<{ turma: Turma; aluno: TestSessao }> {
      const turma = await novaTurma([nome])
      const [aluno] = turma.alunos as [TestSessao]
      const respondidas = [await aplicadaEEncerrada(turma, [[aluno, TUDO_ERRADO]]), await aplicadaEEncerrada(turma, [[aluno, TUDO_ERRADO]])]
      for (const aplicacao of respondidas) await aprovar(aplicacao)
      await aplicadaEEncerrada(turma)
      const antes = await ficha(turma, aluno)
      expect([antes.saiuDaTurma, antes.porHabilidade.length, antes.entregas.length, antes.motivos.length]).toEqual([false, 2, 3, 3])
      return { turma, aluno }
    }

    it('o transferido, com dado na turma antiga: saiuDaTurma e nenhum número', async () => {
      const { turma, aluno } = await comDadoNaTurma('Aluno Sintético Transferido')
      await encerrarVinculo(turma, aluno)
      await novoVinculoDoAluno(await novaTurma([]), aluno, 'confirmado')

      expect(await ficha(turma, aluno)).toEqual(await quemSaiu(aluno))
    })

    it('o desativado com o vínculo confirmado: saiuDaTurma e nenhum número', async () => {
      const { turma, aluno } = await comDadoNaTurma('Aluna Sintética Desativada')
      await sql('update usuario set desativado_em = now() where id = $1', [aluno.usuarioId])

      expect(await ficha(turma, aluno)).toEqual(await quemSaiu(aluno))
    })

    it('o vínculo encerrado com outro pendente na turma: saiuDaTurma e nenhum número', async () => {
      const { turma, aluno } = await comDadoNaTurma('Aluno Sintético Pendente De Novo')
      await encerrarVinculo(turma, aluno)
      await novoVinculoDoAluno(turma, aluno, 'pendente')

      expect(await ficha(turma, aluno)).toEqual(await quemSaiu(aluno))
    })
  })

  describe('RF5: cada professor vê só a disciplina dele', () => {
    /** Uma turma com a professora em Química, a de Física em Física e uma terceira nas duas, e um aluno. */
    async function turmaDeDuasDisciplinas(): Promise<{ turma: Turma; dasDuas: TestSessao; aluno: TestSessao }> {
      const turma = await novaTurma(['Aluna Sintética Duas Disciplinas'])
      const [aluno] = turma.alunos as [TestSessao]
      const dasDuas = await bancada.sessao(a.escolaId, 'professor')
      await vincularProfessor(bancada, a, a.deFisica.usuarioId, turma.id, a.fisica)
      await vincularProfessor(bancada, a, dasDuas.usuarioId, turma.id, a.quimica)
      await vincularProfessor(bancada, a, dasDuas.usuarioId, turma.id, a.fisica)
      return { turma, dasDuas, aluno }
    }
    const emFisica = (): AplicacaoOptions => ({ disciplinaId: a.fisica, professor: a.deFisica })

    it('o acerto de Química aprovado não aparece na ficha da professora só de Física; a das duas vê', async () => {
      const { turma, dasDuas, aluno } = await turmaDeDuasDisciplinas()
      const quimica = [await aplicadaEEncerrada(turma, [[aluno, TUDO_ERRADO]]), await aplicadaEEncerrada(turma, [[aluno, TUDO_ERRADO]])]
      for (const aplicacao of quimica) await aprovar(aplicacao)

      expect(await ficha(turma, aluno, a.deFisica)).toEqual(await naTurma(turma, aluno))
      const dela = await ficha(turma, aluno, dasDuas)
      expect(dela.porHabilidade.map((parte) => [parte.acertos, parte.total])).toEqual([[0, 6], [0, 4]])
      expect(dela.motivos).toHaveLength(2)
    })

    it('a atividade de Química encerrada sem envio não está nas entregas nem nos motivos da professora só de Física; a das duas vê', async () => {
      const { turma, dasDuas, aluno } = await turmaDeDuasDisciplinas()
      const quimica = await aplicadaEEncerrada(turma)
      const fisica = await aplicadaEEncerrada(turma, [], emFisica())

      expect(await ficha(turma, aluno, a.deFisica)).toEqual(await naTurma(turma, aluno, { entregas: [await linha(fisica, 'nao_enviou')], motivos: [await naoEnviou(fisica)] }))
      expect((await ficha(turma, aluno, dasDuas)).entregas).toEqual([await linha(quimica, 'nao_enviou'), await linha(fisica, 'nao_enviou')])
    })

    it('a contestação em atividade de Química não aparece na ficha da professora só de Física; a das duas vê', async () => {
      const { turma, dasDuas, aluno } = await turmaDeDuasDisciplinas()
      const quimica = await aplicadaEEncerrada(turma, [[aluno, TUDO_ERRADO]])
      await aprovar(quimica)
      await contestar(aluno, quimica, 1, 1)

      expect((await ficha(turma, aluno, a.deFisica)).contestacoes).toEqual([])
      expect((await ficha(turma, aluno, dasDuas)).contestacoes).toEqual([await contestada(quimica, aluno, 1, 1, 'aberta')])
    })

    it('a entrega enviada e corrigida em Química não aparece na ficha da professora só de Física; a das duas vê', async () => {
      const { turma, dasDuas, aluno } = await turmaDeDuasDisciplinas()
      const quimica = await aplicadaEEncerrada(turma, [[aluno, GABARITO_DE_TESTE]])
      const fisica = await aplicadaEEncerrada(turma, [], emFisica())

      expect((await ficha(turma, aluno, a.deFisica)).entregas).toEqual([await linha(fisica, 'nao_enviou')])
      expect((await ficha(turma, aluno, dasDuas)).entregas).toEqual([await linha(quimica, 'enviou', 'esperando_voce', await horaDoEnvio(quimica, aluno)), await linha(fisica, 'nao_enviou')])
    })
  })

  describe('a resposta e a leitura', () => {
    it('a resposta sai com Cache-Control: no-store', async () => {
      const turma = await novaTurma(['Aluno Sintético Cabeçalho'])
      const resposta = await fetch(`${api.url}/v1/turmas/${turma.id}/alunos/${turma.alunos[0]?.usuarioId ?? ''}/ficha`, { headers: { authorization: `Bearer ${await a.professora.tokenNovo()}` } })
      expect([resposta.status, resposta.headers.get('cache-control')]).toEqual([200, 'no-store'])
    })

    it('a ficha lê só as tentativas do aluno pedido: a consulta delas leva o id dele', async () => {
      const turma = await novaTurma(['Aluno Sintético Só Dele', 'Aluna Sintética Colega'])
      const [aluno, colega] = turma.alunos as [TestSessao, TestSessao]
      await aplicadaEEncerrada(turma, [[aluno, GABARITO_DE_TESTE], [colega, GABARITO_DE_TESTE]])
      const consultas: { texto: string; valores: unknown[] }[] = []
      const banco = drizzle({ client: bancada.pool, casing: 'snake_case', logger: { logQuery: (texto, valores) => consultas.push({ texto, valores }) } }) as unknown as Database
      await comoPessoa(a, a.professora, 'professor', () => new FichaService(banco).read(turma.id, aluno.usuarioId))

      const dasTentativas = consultas.filter((consulta) => consulta.texto.includes('from "tentativa_atividade"'))
      expect(dasTentativas).toHaveLength(1)
      expect(dasTentativas[0]?.valores).toContain(aluno.usuarioId)
    })

    it('os fatos são lidos numa transação repeatable read, read only', async () => {
      const turma = await novaTurma(['Aluno Sintético Transação'])
      const [aluno] = turma.alunos as [TestSessao]
      // Com uma contestação, a leitura chega às consultas dela e às das correções do gabarito.
      const aplicacao = await aplicadaEEncerrada(turma, [[aluno, TUDO_ERRADO]])
      await aprovar(aplicacao)
      await contestar(aluno, aplicacao, 1, 1)
      const consultas: string[] = []
      // Com uma conexão só, a consulta que saísse da transação esperaria a conexão que a transação segura, e o pedido cairia.
      const pool = createPool({ url: urlDoBancoDeTeste(), maximoConexoes: 1, timeoutConexaoMs: 1_000, timeoutConsultaMs: 15_000 }, () => undefined)
      try {
        const banco = drizzle({ client: pool, casing: 'snake_case', logger: { logQuery: (consulta) => consultas.push(consulta) } }) as unknown as Database
        await expect(comoPessoa(a, a.professora, 'professor', () => new FichaService(banco).read(turma.id, aluno.usuarioId))).resolves.toMatchObject({ contestacoes: [{ questao: 1, situacao: 'aberta' }] })
      } finally {
        await pool.end()
      }

      expect([consultas[0], consultas.at(-1)]).toEqual(['begin isolation level repeatable read read only', 'commit'])
      const das = (tabela: string) => consultas.filter((consulta) => consulta.includes(`from "${tabela}"`)).length
      expect([das('contestacao_de_questao'), das('gabarito_corrigido')]).toEqual([1, 1])
    })

    it('a aprovação gravada com a leitura no meio não entra pela metade: a entrega diz esperando_voce e o acerto não está na ficha', async () => {
      const turma = await novaTurma(['Aluna Sintética No Meio'])
      const [aluna] = turma.alunos as [TestSessao]
      const aplicacao = await aplicar(turma)
      await responderProva(rotas, aluna, aplicacao.id, GABARITO_DE_TESTE)
      const lote = await encerrar(aplicacao)
      const enviada = await horaDoEnvio(aplicacao, aluna)

      const apoio = await bancada.pool.connect()
      let pedido: Promise<FichaDoAlunoResponse>
      try {
        await apoio.query('begin')
        await apoio.query('lock table tentativa_atividade in access exclusive mode')
        pedido = ficha(turma, aluna)
        // Se a conexão de apoio falhar daqui em diante, a rejeição do pedido não fica sem tratamento; quem a lê é o `await` abaixo.
        pedido.catch(() => undefined)
        await esperarNaTrava(bancada.pool, '%tentativa_atividade%')
        // A aprovação por SQL, sem tocar `tentativa_atividade`: os destaques abertos, o registro da validação e o lote aprovado.
        await apoio.query('update correcao set destaque_aberto_em = now(), destaque_aberto_por = $2 where entrega_id = $1 and cardinality(destaques) > 0', [lote, a.professora.usuarioId])
        const apresentado = { resumo: { alunosDaTurma: 1, corrigidos: 1, questoes: 5, mediaDeAcertos: 5, distribuicao: [{ de: 5, ate: 5, alunos: 1 }], porHabilidade: [], porQuestao: [{ numero: 1, habilidade: null, gabarito: 0, acertos: 1, porAlternativa: [1, 0, 0, 0], emBranco: 0 }] }, destaques: [] }
        await apoio.query(`insert into validacao_do_lote (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, apresentado, aberto, confirmada_por) values ($1, $2, $3, $4, $5, '[]', $6)`, [a.escolaId, a.anoLetivoId, lote, aplicacao.id, JSON.stringify(apresentado), a.professora.usuarioId])
        await apoio.query(`update entrega set estado = 'aprovada', decidida_por = $2, decidida_em = now() where id = $1`, [lote, a.professora.usuarioId])
        await apoio.query('commit')
      } catch (erro) {
        await apoio.query('rollback')
        throw erro
      } finally {
        apoio.release()
      }

      expect(await pedido).toEqual(await naTurma(turma, aluna, { entregas: [await linha(aplicacao, 'enviou', 'esperando_voce', enviada)] }))
      const seguinte = await ficha(turma, aluna)
      expect(seguinte.entregas.map((entrega) => entrega.correcao)).toEqual(['aprovada'])
      expect(seguinte.porHabilidade.map((parte) => [parte.acertos, parte.total])).toEqual([[3, 3], [2, 2]])
    })
  })
})
