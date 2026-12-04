import { createPool, runInContext, type DatabasePool, type RequestContext } from '@educa/core'
import {
  contestacaoDoAlunoSchema,
  contestacaoRecusadaResponseSchema,
  correcaoDoLoteResponseSchema,
  listaDeAtividadesAplicadasResponseSchema,
  listaDeContestacoesResponseSchema,
  MAXIMO_DE_CONTESTACOES_POR_APLICACAO,
  meuDiagnosticoResponseSchema,
  type PapelDeUsuario,
  type SituacaoDaContestacao,
} from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../../tools/testes/integracao.setup.ts'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { alunosComSessao, aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, encerrarAtividade, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, NOME_DA_PROFESSORA_DE_TESTE, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { atividadeNasTresTurmas, montarTresTurmas, semearContestacao, type TresTurmas } from '../../../test/gabarito.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { semearVolumeDoPlano } from '../../../test/volume-do-plano.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { aguardar, esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'
import { AtividadeAplicadaRepository } from '../atividade-aplicada/atividade-aplicada.repository.js'
import { ContestacaoRepository } from './contestacao.repository.js'

/**
 * O professor lista e recusa as contestações, o lote e a lista da turma contam as abertas, e o aluno lê a situação da dele (correcao-e-atencao, 8.0; PRD, RF3, RF4 e seção 8; Tech Spec, seções 4, 5.5, 5.6 e 7; `cenarios.md` §1 a §3).
 * Alunos sintéticos; o gabarito de teste é A, B, C, D, A.
 */
describe('o professor responde a contestação', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  const linhasDeLog: string[] = []
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: TresTurmas
  let b: EscolaComAssistente
  /** O pool dos gatilhos e das conferências: cada gatilho armado segura uma conexão, e a bancada só tem duas. */
  let apoio: DatabasePool

  const NOME_DA_ALUNA = 'Aluna Sintética Ana Beatriz'
  const NOME_DO_ALUNO = 'Aluno Sintético Zeca Moura'
  const JUSTIFICATIVA = 'A alternativa que vale continua a mesma: releia o enunciado.'
  const OK = { status: 200, codigo: undefined }
  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }
  const ENTRADA_INVALIDA = { status: 400, codigo: 'ENTRADA_INVALIDA' }
  const JA_DECIDIDA = { status: 409, codigo: 'CONTESTACAO_JA_DECIDIDA' }

  const sql = async <Row extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Row[]> => (await bancada.pool.query(texto, valores)).rows as Row[]
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  const contexto = (escolaId: string, anoLetivoId: string, sessao: TestSessao, papel: PapelDeUsuario): RequestContext => ({ requisicaoId: randomUUID(), escolaId, usuarioId: sessao.usuarioId, papel, sessaoId: sessao.sessaoId, anoLetivoId })

  const listar = (sessao: TestSessao, id: string) => rotas.pedir(sessao, 'GET', `/v1/atividades-aplicadas/${id}/contestacoes`)
  const recusar = (sessao: TestSessao, contestacaoId: string, corpo: unknown = { justificativa: JUSTIFICATIVA }) => rotas.pedir(sessao, 'POST', `/v1/contestacoes/${contestacaoId}/recusar`, corpo)
  const lista = async (sessao: TestSessao, id: string) => {
    const resposta = await listar(sessao, id)
    expect(erro(resposta)).toEqual(OK)
    return listaDeContestacoesResponseSchema.parse(resposta.corpo)
  }
  const recusada = async (sessao: TestSessao, contestacaoId: string, justificativa = JUSTIFICATIVA) => {
    const resposta = await recusar(sessao, contestacaoId, { justificativa })
    expect(erro(resposta)).toEqual(OK)
    return contestacaoRecusadaResponseSchema.parse(resposta.corpo)
  }
  const contestada = async (aluno: TestSessao, id: string, questao: number, alternativa: number) => {
    const resposta = await rotas.pedir(aluno, 'POST', `/v1/atividades-aplicadas/${id}/contestacoes`, { questao, alternativa })
    expect(erro(resposta)).toEqual({ status: 201, codigo: undefined })
    return contestacaoDoAlunoSchema.parse(resposta.corpo)
  }
  const corrigir = async (sessao: TestSessao, id: string, questao: number, alternativa: number) => {
    const resposta = await rotas.pedir(sessao, 'POST', `/v1/atividades-aplicadas/${id}/gabarito`, { questao, alternativa })
    expect(erro(resposta)).toEqual(OK)
  }
  const diagnostico = async (aluno: TestSessao, id: string) => {
    const resposta = await rotas.diagnostico(aluno, id)
    expect(erro(resposta)).toEqual(OK)
    return meuDiagnosticoResponseSchema.parse(resposta.corpo)
  }
  const daQuestao = async (aluno: TestSessao, id: string, questao: number) => (await diagnostico(aluno, id)).questoes[questao - 1]?.contestacao
  const situacaoDe = async (aluno: TestSessao, id: string, questao: number): Promise<SituacaoDaContestacao | undefined> => (await daQuestao(aluno, id, questao))?.situacao
  const abertasNoLote = async (sessao: TestSessao, id: string) => {
    const resposta = await rotas.correcao(sessao, id)
    expect(erro(resposta)).toEqual(OK)
    return correcaoDoLoteResponseSchema.parse(resposta.corpo).contestacoesAbertas
  }
  const abertasNaLista = async (sessao: TestSessao, turmaId: string, id: string) => {
    const resposta = await rotas.listar(sessao, `?turmaId=${turmaId}&limite=100`)
    expect(erro(resposta)).toEqual(OK)
    return listaDeAtividadesAplicadasResponseSchema.parse(resposta.corpo).itens.find((item) => item.id === id)?.contestacoesAbertas
  }

  interface ContestacaoNoBanco extends Record<string, unknown> {
    id: string
    aluno_id: string
    questao: number
    alternativa: number
    estado: string
    criada_em: Date
    decidida_por: string | null
    decidida_em: Date | null
    justificativa: string | null
    gabarito_corrigido_id: string | null
  }
  const contestacoesDe = (aplicacaoId: string) => sql<ContestacaoNoBanco>('select * from contestacao_de_questao where atividade_aplicada_id = $1 order by id', [aplicacaoId])
  const linhaDe = async (aplicacaoId: string, aluno: TestSessao, questao: number): Promise<ContestacaoNoBanco> => {
    const achada = (await contestacoesDe(aplicacaoId)).find((linha) => linha.aluno_id === aluno.usuarioId && linha.questao === questao)
    if (achada === undefined) throw new Error('a contestação de teste não existe')
    return achada
  }
  const auditoriasDaRecusa = (escolaId: string) => sql<{ entidade: string; entidade_id: string; autor_usuario_id: string; antes: unknown; depois: unknown }>(`select entidade, entidade_id, autor_usuario_id, antes, depois from auditoria where escola_id = $1 and acao = 'contestacao.recusada' order by id`, [escolaId])

  /** Uma atividade nova no 2ºB da escola, respondida pelos alunos dados, encerrada e com o lote aprovado: o resultado que o aluno lê e contesta. */
  async function aprovada(escola: EscolaComAssistente, alunos: readonly TestSessao[]) {
    const artefatoId = await criarAtividade(bancada, escola, { conteudo: conteudoDeTeste(escola.materialId, `Lista sintética ${randomUUID()}`) })
    const id = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
    for (const aluno of alunos) await responderProva(rotas, aluno, id, [0, 3, 2, 3, 0])
    await encerrarAtividade(rotas, escola.professora, id)
    await aprovarOLote(rotas, escola.professora, id)
    return { id, artefatoId }
  }

  const alunosNovos = (escola: EscolaComAssistente, nomes: readonly string[] = [NOME_DA_ALUNA]) => alunosComSessao(bancada, escola, escola.turma, nomes)

  /** O pendente do lote da aplicação, para rejeitar. */
  async function pendenteDe(aplicacaoId: string): Promise<string> {
    const [linha] = await sql<{ id: string }>(`select id from entrega where atividade_aplicada_id = $1 and tipo = 'lote_de_correcao' and estado = 'pendente'`, [aplicacaoId])
    if (linha === undefined) throw new Error('não há lote pendente')
    return linha.id
  }

  /** O pedido em andamento, com a marca de que já respondeu. */
  function acompanhado(pedido: Promise<RespostaHttp>) {
    const marca = { respondeu: false, resposta: pedido }
    void pedido.finally(() => (marca.respondeu = true))
    return marca
  }

  beforeAll(async () => {
    apoio = createPool({ url: urlDoBancoDeTeste(), maximoConexoes: 5, timeoutConexaoMs: 5_000, timeoutConsultaMs: 30_000 }, () => undefined)
    // Os limites por usuário e por escola do F0 vêm altos: o teste prova a contestação, não o rate limit geral.
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, linhasDeLog)
    rotas = rotasDaAtividade(api)
    a = await montarTresTurmas(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
  })

  afterAll(async () => {
    await api.app.close()
    await apoio.end()
    await bancada.fechar()
    await medidor.encerrar()
  })

  describe('o professor lista e recusa', () => {
    it('lista as da aplicação com o nome, a questão, a alternativa e o estado, as abertas primeiro; recusa com justificativa, e cada aluno lê só as dele daquela atividade, sem quem decidiu', async () => {
      const { escola } = a
      const [zeca, ana] = (await alunosNovos(escola, [NOME_DO_ALUNO, NOME_DA_ALUNA])) as [TestSessao, TestSessao]
      const { id } = await aprovada(escola, [zeca, ana])
      const outra = await aprovada(escola, [ana])
      await contestada(zeca, id, 1, 1)
      await contestada(zeca, id, 3, 0)
      await contestada(ana, id, 1, 2)
      await contestada(ana, outra.id, 2, 0)
      const [dele1, dele3, dela] = [await linhaDe(id, zeca, 1), await linhaDe(id, zeca, 3), await linhaDe(id, ana, 1)]
      const naLista = (linha: ContestacaoNoBanco, aluno: TestSessao, nome: string) => ({ id: linha.id, aluno: { id: aluno.usuarioId, nome }, questao: linha.questao, alternativa: linha.alternativa, estado: 'aberta', justificativa: null, criadaEm: linha.criada_em.toISOString(), decididaEm: null })

      // Por questão e, na mesma questão, por nome; a da outra atividade não entra.
      expect(await lista(escola.professora, id)).toEqual({ atividadeAplicadaId: id, contestacoes: [naLista(dela, ana, NOME_DA_ALUNA), naLista(dele1, zeca, NOME_DO_ALUNO), naLista(dele3, zeca, NOME_DO_ALUNO)] })

      const resposta = await recusada(escola.professora, dela.id)

      const gravada = await linhaDe(id, ana, 1)
      const esperada = { ...naLista(dela, ana, NOME_DA_ALUNA), estado: 'recusada', justificativa: JUSTIFICATIVA, decididaEm: gravada.decidida_em?.toISOString() }
      expect(resposta).toEqual(esperada)
      expect(gravada).toMatchObject({ estado: 'recusada', decidida_por: escola.professora.usuarioId, justificativa: JUSTIFICATIVA, gabarito_corrigido_id: null })
      // A decidida desce para depois das abertas, também a de questão menor; as outras não mudaram.
      expect((await lista(escola.professora, id)).contestacoes).toEqual([naLista(dele1, zeca, NOME_DO_ALUNO), naLista(dele3, zeca, NOME_DO_ALUNO), esperada])
      expect(await linhaDe(id, zeca, 1)).toEqual(dele1)

      const lido = await rotas.diagnostico(ana, id)
      expect(meuDiagnosticoResponseSchema.parse(lido.corpo).questoes.map((questao) => questao.contestacao)).toEqual([
        { questao: 1, alternativa: 2, estado: 'recusada', situacao: 'recusada', justificativa: JUSTIFICATIVA, criadaEm: dela.criada_em.toISOString(), decididaEm: gravada.decidida_em?.toISOString() },
        undefined,
        undefined,
        undefined,
        undefined,
      ])
      const texto = JSON.stringify(lido.corpo)
      expect(texto).toContain(JUSTIFICATIVA)
      expect(texto).not.toContain(escola.professora.usuarioId)
      expect((await diagnostico(zeca, id)).questoes.map((questao) => questao.contestacao && [questao.contestacao.alternativa, questao.contestacao.situacao])).toEqual([[1, 'aberta'], undefined, [0, 'aberta'], undefined, undefined])
      expect((await diagnostico(ana, outra.id)).questoes.map((questao) => questao.contestacao?.alternativa)).toEqual([undefined, 0, undefined, undefined, undefined])
    })

    it('a contestação do aluno transferido de turma depois de contestar continua na lista da professora da turma em que fez a prova, que a recusa; ele já não lê o diagnóstico dela', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])
      await contestada(aluna, id, 1, 1)
      const { id: contestacaoId } = await linhaDe(id, aluna, 1)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [escola.escolaId, aluna.usuarioId, escola.turma])
      await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) values ($1, $2, $3, $4, 'aluno', 'confirmado', $5, now())`, [escola.escolaId, escola.anoLetivoId, aluna.usuarioId, escola.outraTurma, escola.coordenacao.usuarioId])

      expect((await lista(escola.professora, id)).contestacoes).toMatchObject([{ id: contestacaoId, aluno: { id: aluna.usuarioId, nome: NOME_DA_ALUNA }, estado: 'aberta' }])
      expect(await abertasNoLote(escola.professora, id)).toEqual([{ questao: 1, abertas: 1 }])
      expect(await recusada(escola.professora, contestacaoId)).toMatchObject({ id: contestacaoId, estado: 'recusada', justificativa: JUSTIFICATIVA })
      // O alcance do aluno é pela turma atual (a lacuna do diagnóstico da turma antiga, da F6): a resposta não chega a ele por aqui.
      expect(erro(await rotas.diagnostico(aluna, id))).toEqual(NAO_ENCONTRADO)
    })

    it('a lista e a recusa saem com no-store', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])
      await contestada(aluna, id, 1, 1)
      const { id: contestacaoId } = await linhaDe(id, aluna, 1)
      const cabecalho = async (metodo: string, caminho: string, corpo?: unknown) => {
        const resposta = await fetch(`${api.url}${caminho}`, { method: metodo, headers: { Authorization: `Bearer ${await escola.professora.tokenNovo()}`, 'Content-Type': 'application/json' }, ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }) })
        return [resposta.status, resposta.headers.get('cache-control')]
      }

      expect(await cabecalho('GET', `/v1/atividades-aplicadas/${id}/contestacoes`)).toEqual([200, 'no-store'])
      expect(await cabecalho('POST', `/v1/contestacoes/${contestacaoId}/recusar`, { justificativa: JUSTIFICATIVA })).toEqual([200, 'no-store'])
    })

    it('a justificativa vazia, de 7 ou de 501 caracteres é ENTRADA_INVALIDA e nada muda; a de 8 e a de 500 passam', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])
      await contestada(aluna, id, 1, 1)
      await contestada(aluna, id, 2, 2)
      const antes = await contestacoesDe(id)
      const [primeira, segunda] = [await linhaDe(id, aluna, 1), await linhaDe(id, aluna, 2)]
      const recusados: unknown[] = [{}, { justificativa: '' }, { justificativa: 'x'.repeat(7) }, { justificativa: `   ${'x'.repeat(7)}   ` }, { justificativa: 'x'.repeat(501) }, { justificativa: JUSTIFICATIVA, alunoId: aluna.usuarioId }]

      for (const corpo of recusados) expect(erro(await recusar(escola.professora, primeira.id, corpo)), JSON.stringify(corpo)).toEqual(ENTRADA_INVALIDA)
      expect(await contestacoesDe(id)).toEqual(antes)

      expect((await recusada(escola.professora, primeira.id, 'x'.repeat(8))).justificativa).toBe('x'.repeat(8))
      expect((await recusada(escola.professora, segunda.id, 'y'.repeat(500))).justificativa).toBe('y'.repeat(500))
    })

    it('recusar a aceita ou a já recusada é CONTESTACAO_JA_DECIDIDA, e o estado e a justificativa de antes ficam', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const { id } = await aprovada(escola, [escola.aluno])
      await contestada(escola.aluno, id, 1, 1)
      await contestada(escola.aluno, id, 2, 2)
      await corrigir(escola.professora, id, 2, 2)
      const [aRecusar, aceita] = [await linhaDe(id, escola.aluno, 1), await linhaDe(id, escola.aluno, 2)]
      expect(aceita.estado).toBe('aceita')
      await recusada(escola.professora, aRecusar.id)
      const antes = await contestacoesDe(id)

      for (const { id: contestacaoId } of [aceita, aRecusar]) expect(erro(await recusar(escola.professora, contestacaoId, { justificativa: 'Outra justificativa sintética' }))).toEqual(JA_DECIDIDA)

      expect(await contestacoesDe(id)).toEqual(antes)
      expect((await auditoriasDaRecusa(escola.escolaId)).map((linha) => linha.entidade_id)).toEqual([aRecusar.id])
    })

    it('duas recusas ao mesmo tempo: a primeira grava, a outra espera e é CONTESTACAO_JA_DECIDIDA, com uma auditoria só', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const { id } = await aprovada(escola, [escola.aluno])
      await contestada(escola.aluno, id, 1, 1)
      const { id: contestacaoId } = await linhaDe(id, escola.aluno, 1)
      const parada = new WriteBlockTrigger(apoio, { tabela: 'contestacao_de_questao', evento: 'update', quando: `new.id = '${contestacaoId}'` })
      await parada.armar()
      let primeira: Promise<RespostaHttp> | undefined
      let segunda: Promise<RespostaHttp> | undefined
      try {
        primeira = recusar(escola.professora, contestacaoId)
        await parada.esperarParadas()
        segunda = recusar(escola.professora, contestacaoId, { justificativa: 'Segunda justificativa sintética' })
        await esperarNaTrava(apoio, 'update "contestacao_de_questao"%', 2)
        await parada.soltar()
        expect(erro(await primeira)).toEqual(OK)
        expect(erro(await segunda)).toEqual(JA_DECIDIDA)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([primeira, segunda])
      }
      expect((await linhaDe(id, escola.aluno, 1)).justificativa).toBe(JUSTIFICATIVA)
      expect(await auditoriasDaRecusa(escola.escolaId)).toHaveLength(1)
    })
  })

  describe('as abertas no lote e na lista da turma', () => {
    it('o lote conta por questão e a lista da turma conta o total, só as abertas e só as daquela aplicação', async () => {
      const { escola, regente, caio, ana, davi, eva, turmaD } = a
      const { seteA, seteB, seteC } = await atividadeNasTresTurmas(rotas, bancada, a)
      await aprovarOLote(rotas, escola.professora, seteA)
      await aprovarOLote(rotas, regente, seteB)
      for (const [aluno, questao, alternativa] of [[caio, 1, 1], [ana, 1, 1], [ana, 3, 0], [caio, 2, 2], [caio, 4, 0]] as const) await contestada(aluno, seteA, questao, alternativa)
      for (const [aluno, questao] of [[davi, 1], [davi, 5], [eva, 5]] as const) await contestada(aluno, seteB, questao, 1)
      await recusada(escola.professora, (await linhaDe(seteA, caio, 4)).id)
      // A correção aceita a que marcou C na questão 2: sai da contagem.
      await corrigir(escola.professora, seteA, 2, 2)
      expect((await contestacoesDe(seteA)).map((linha) => linha.estado).sort()).toEqual(['aberta', 'aberta', 'aberta', 'aceita', 'recusada'])

      expect(await abertasNoLote(escola.professora, seteA)).toEqual([{ questao: 1, abertas: 2 }, { questao: 3, abertas: 1 }])
      expect(await abertasNoLote(regente, seteB)).toEqual([{ questao: 1, abertas: 1 }, { questao: 5, abertas: 2 }])
      expect(await abertasNaLista(escola.professora, escola.turma, seteA)).toBe(3)
      expect(await abertasNaLista(regente, escola.outraTurma, seteB)).toBe(3)
      expect(await abertasNaLista(regente, turmaD, seteC)).toBe(0)
      const sem = await aprovada(escola, [escola.aluno])
      expect(await abertasNoLote(escola.professora, sem.id)).toEqual([])
    })

    it('a correção e o diagnóstico não levam o id de quem corrigiu o gabarito nem o do registro', async () => {
      const { escola, regente } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id, artefatoId } = await aprovada(escola, [aluna])
      await contestada(aluna, id, 2, 2)
      await corrigir(regente, id, 2, 2)
      const [registro] = await sql<{ id: string }>('select id from gabarito_corrigido where artefato_id = $1', [artefatoId])
      expect(registro).toBeDefined()

      const correcao = await rotas.correcao(escola.professora, id)
      await aprovarOLote(rotas, escola.professora, id)
      const meu = await rotas.diagnostico(aluna, id)

      // Os controles: a recorreção e a contestação aceita estão mesmo nas respostas.
      expect(correcaoDoLoteResponseSchema.parse(correcao.corpo).recorrecao?.questoes[0]?.corrigidoPor).not.toBeNull()
      expect(meuDiagnosticoResponseSchema.parse(meu.corpo).questoes[1]?.contestacao?.estado).toBe('aceita')
      for (const resposta of [correcao, meu]) {
        const texto = JSON.stringify(resposta.corpo)
        expect(texto).not.toContain(regente.usuarioId)
        expect(texto).not.toContain(registro?.id)
      }
      expect(JSON.stringify(meu.corpo)).not.toContain('corrigidoPor')
    })
  })

  describe('a situação no diagnóstico do aluno', () => {
    it('a aceita de C: pendente e rejeitado dão aceita_esperando; reaprovado, aceita_valendo; C para D pendente segue aceita_valendo; C para D reaprovado, aceita_corrigida_de_novo', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])
      await contestada(aluna, id, 2, 2)
      expect(await situacaoDe(aluna, id, 2)).toBe('aberta')

      await corrigir(escola.professora, id, 2, 2)
      expect(await situacaoDe(aluna, id, 2)).toBe('aceita_esperando')
      expect((await rotas.rejeitar(escola.professora, await pendenteDe(id))).status).toBe(200)
      expect(await situacaoDe(aluna, id, 2)).toBe('aceita_esperando')
      expect((await rotas.encerrar(escola.professora, id)).status).toBe(200)
      await aprovarOLote(rotas, escola.professora, id)
      expect(await situacaoDe(aluna, id, 2)).toBe('aceita_valendo')
      await corrigir(escola.professora, id, 2, 3)
      expect(await situacaoDe(aluna, id, 2)).toBe('aceita_valendo')
      await aprovarOLote(rotas, escola.professora, id)

      expect(await daQuestao(aluna, id, 2)).toMatchObject({ estado: 'aceita', situacao: 'aceita_corrigida_de_novo', justificativa: null })
      expect((await linhaDe(id, aluna, 2)).estado).toBe('aceita')
    })

    it('a aceita de C com o gabarito corrigido de volta para B e reaprovado é aceita_corrigida_de_novo', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])
      await contestada(aluna, id, 2, 2)
      await corrigir(escola.professora, id, 2, 2)
      await aprovarOLote(rotas, escola.professora, id)
      await corrigir(escola.professora, id, 2, 1)
      await aprovarOLote(rotas, escola.professora, id)

      expect(await situacaoDe(aluna, id, 2)).toBe('aceita_corrigida_de_novo')
    })

    it('com A para B aprovado e B para C pendente, a que marcou C é aceita_esperando', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])
      await contestada(aluna, id, 1, 2)
      await corrigir(escola.professora, id, 1, 1)
      await aprovarOLote(rotas, escola.professora, id)
      expect(await situacaoDe(aluna, id, 1)).toBe('aberta')

      await corrigir(escola.professora, id, 1, 2)

      expect(await situacaoDe(aluna, id, 1)).toBe('aceita_esperando')
    })

    it('com a função suspensa, a aceita é aceita_esperando', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const { id } = await aprovada(escola, [escola.aluno])
      await contestada(escola.aluno, id, 2, 2)
      await sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [escola.escolaId, 'correcao_de_objetiva', escola.coordenacao.usuarioId])

      await corrigir(escola.professora, id, 2, 2)

      expect(await sql(`select id from entrega where atividade_aplicada_id = $1 and estado = 'pendente'`, [id])).toEqual([])
      expect(await situacaoDe(escola.aluno, id, 2)).toBe('aceita_esperando')
    })

    it('a recusada que marcou C, com o gabarito corrigido para C: pendente, segue recusada; reaprovado, recusada_e_corrigida; no banco continua recusada', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])
      await contestada(aluna, id, 2, 2)
      const { id: contestacaoId } = await linhaDe(id, aluna, 2)
      await recusada(escola.professora, contestacaoId)

      await corrigir(escola.professora, id, 2, 2)
      expect(await situacaoDe(aluna, id, 2)).toBe('recusada')
      await aprovarOLote(rotas, escola.professora, id)

      expect(await daQuestao(aluna, id, 2)).toMatchObject({ estado: 'recusada', situacao: 'recusada_e_corrigida', justificativa: JUSTIFICATIVA })
      expect(await linhaDe(id, aluna, 2)).toMatchObject({ estado: 'recusada', justificativa: JUSTIFICATIVA, gabarito_corrigido_id: null })
    })
  })

  describe('rastro', () => {
    it('a recusa grava a auditoria contestacao.recusada só com ids, e a justificativa com nome de aluno não vai à auditoria nem ao log', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const { id } = await aprovada(escola, [escola.aluno])
      await contestada(escola.aluno, id, 1, 1)
      const { id: contestacaoId } = await linhaDe(id, escola.aluno, 1)
      const justificativa = `${NOME_DA_ALUNA} confundiu a massa com o volume.`
      const antes = linhasDeLog.length

      await recusada(escola.professora, contestacaoId, justificativa)
      expect(erro(await recusar(escola.professora, contestacaoId, { justificativa }))).toEqual(JA_DECIDIDA)
      expect(erro(await recusar(escola.professora, contestacaoId, { justificativa: justificativa.repeat(10) }))).toEqual(ENTRADA_INVALIDA)

      expect(await auditoriasDaRecusa(escola.escolaId)).toEqual([{ entidade: 'contestacao_de_questao', entidade_id: contestacaoId, autor_usuario_id: escola.professora.usuarioId, antes: null, depois: { atividadeAplicadaId: id, alunoId: escola.aluno.usuarioId } }])
      // Os dois erros são o controle de que o log é capturado: sem eles, o `not.toContain` passaria com o log mudo.
      const novas = linhasDeLog.slice(antes)
      expect(novas.map((linha) => (JSON.parse(linha) as Record<string, unknown>)['codigo'])).toEqual(['CONTESTACAO_JA_DECIDIDA', 'ENTRADA_INVALIDA'])
      const texto = novas.join('')
      for (const proibido of [NOME_DA_ALUNA, NOME_DA_PROFESSORA_DE_TESTE, 'confundiu', 'justificativa']) expect(texto, proibido).not.toContain(proibido)
    })
  })

  describe('alcance antes de tudo', () => {
    it('o professor de outra escola, o de vínculo encerrado na turma, o de outra disciplina e o aluno recebem NAO_ENCONTRADO na lista e na recusa da já recusada, e nada muda', async () => {
      const { escola, regente, caio } = a
      const { seteA, seteB } = await atividadeNasTresTurmas(rotas, bancada, a)
      await aprovarOLote(rotas, escola.professora, seteA)
      await contestada(caio, seteA, 1, 1)
      const { id: contestacaoId } = await linhaDe(seteA, caio, 1)
      await recusada(escola.professora, contestacaoId)
      const saiu = await bancada.sessao(escola.escolaId, 'professor')
      for (const turmaId of [escola.turma, escola.outraTurma]) await vincularProfessor(bancada, escola, saiu.usuarioId, turmaId, escola.quimica)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and turma_id = $3`, [escola.escolaId, saiu.usuarioId, escola.turma])
      const antes = await contestacoesDe(seteA)
      const auditorias = await auditoriasDaRecusa(escola.escolaId)

      for (const [quem, sessao] of Object.entries({ 'o professor de outra escola': b.professora, 'o de vínculo encerrado': saiu, 'a de outra disciplina': escola.deFisica, 'o próprio aluno': caio })) {
        expect(erro(await listar(sessao, seteA)), quem).toEqual(NAO_ENCONTRADO)
        expect(erro(await recusar(sessao, contestacaoId)), quem).toEqual(NAO_ENCONTRADO)
      }
      expect(erro(await listar(escola.professora, randomUUID()))).toEqual(NAO_ENCONTRADO)
      expect(erro(await recusar(escola.professora, randomUUID()))).toEqual(NAO_ENCONTRADO)

      expect(await contestacoesDe(seteA)).toEqual(antes)
      expect(await auditoriasDaRecusa(escola.escolaId)).toEqual(auditorias)
      // Os controles: quem alcança lê e recebe o código da já decidida; o que saiu do 2ºB segue lendo o 2ºC; o regente, as duas.
      expect(erro(await recusar(escola.professora, contestacaoId))).toEqual(JA_DECIDIDA)
      expect((await lista(saiu, seteB)).contestacoes).toEqual([])
      expect((await lista(regente, seteA)).contestacoes).toHaveLength(1)
    })

    it('a professora que dá Física e Química na mesma turma alcança a contestação da atividade de Química; encerrado só o vínculo de Química, o de Física não basta: NAO_ENCONTRADO', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])
      await contestada(aluna, id, 1, 1)
      await contestada(aluna, id, 2, 2)
      const [primeira, segunda] = [await linhaDe(id, aluna, 1), await linhaDe(id, aluna, 2)]
      const dasDuas = await bancada.sessao(escola.escolaId, 'professor')
      // O de Física primeiro: um alcance que olhasse um vínculo qualquer da pessoa na turma acharia este.
      await vincularProfessor(bancada, escola, dasDuas.usuarioId, escola.turma, escola.fisica)
      await vincularProfessor(bancada, escola, dasDuas.usuarioId, escola.turma, escola.quimica)

      expect((await lista(dasDuas, id)).contestacoes).toHaveLength(2)
      await recusada(dasDuas, primeira.id)

      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2 and disciplina_id = $3`, [escola.escolaId, dasDuas.usuarioId, escola.quimica])
      expect(erro(await listar(dasDuas, id))).toEqual(NAO_ENCONTRADO)
      expect(erro(await recusar(dasDuas, segunda.id))).toEqual(NAO_ENCONTRADO)
      expect((await linhaDe(id, aluna, 2)).estado).toBe('aberta')
    })

    it('a coordenação não lê nem recusa uma contestação aberta: NAO_ENCONTRADO, e ela segue aberta', async () => {
      const { escola } = a
      const [aluna] = (await alunosNovos(escola)) as [TestSessao]
      const { id } = await aprovada(escola, [aluna])
      await contestada(aluna, id, 1, 1)
      const antes = await contestacoesDe(id)

      expect(erro(await listar(escola.coordenacao, id))).toEqual(NAO_ENCONTRADO)
      expect(erro(await recusar(escola.coordenacao, antes[0]?.id ?? ''))).toEqual(NAO_ENCONTRADO)

      expect(await contestacoesDe(id)).toEqual(antes)
      expect(antes).toMatchObject([{ estado: 'aberta' }])
    })

    it('a escola sem ano em curso: NAO_ENCONTRADO na lista, na recusa, na correção e no diagnóstico, e a contestação segue aberta', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const { id } = await aprovada(escola, [escola.aluno])
      await contestada(escola.aluno, id, 1, 1)
      const antes = await contestacoesDe(id)
      expect((await rotas.pedir(escola.coordenacao, 'POST', `/v1/anos-letivos/${escola.anoLetivoId}/encerrar`)).status).toBe(200)

      expect(erro(await listar(escola.professora, id))).toEqual(NAO_ENCONTRADO)
      expect(erro(await recusar(escola.professora, antes[0]?.id ?? ''))).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.correcao(escola.professora, id))).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.diagnostico(escola.aluno, id))).toEqual(NAO_ENCONTRADO)

      expect(await contestacoesDe(id)).toEqual(antes)
      expect(antes).toMatchObject([{ estado: 'aberta' }])
    })

    it('no repository, com os ids da escola B no contexto da A, ou com só a escola ou só o ano trocado, nada é achado nem recusado; no contexto da dona, acha e recusa', async () => {
      const { escola } = a
      const [colega] = (await alunosNovos(b, [NOME_DO_ALUNO])) as [TestSessao]
      const { id } = await aprovada(b, [b.aluno, colega])
      await contestada(b.aluno, id, 1, 1)
      await contestada(colega, id, 1, 1)
      const antes = await contestacoesDe(id)
      const minha = (await linhaDe(id, b.aluno, 1)).id
      const como = <Lido>(escolaId: string, anoLetivoId: string, sessao: TestSessao, papel: PapelDeUsuario, ler: (repositorio: ContestacaoRepository) => Promise<Lido>): Promise<Lido> => runInContext(contexto(escolaId, anoLetivoId, sessao, papel), () => ler(new ContestacaoRepository(bancada.banco)))
      const leituras: Record<string, readonly [TestSessao, PapelDeUsuario, (repositorio: ContestacaoRepository) => Promise<unknown>]> = {
        'as do aluno': [b.aluno, 'aluno', (repositorio: ContestacaoRepository) => repositorio.doAlunoDaSessao(id)],
        'as da turma': [b.professora, 'professor', (repositorio: ContestacaoRepository) => repositorio.daTurma(id)],
        'as abertas por questão': [b.professora, 'professor', (repositorio: ContestacaoRepository) => repositorio.abertasPorQuestao(id)],
        'a do id': [b.professora, 'professor', (repositorio: ContestacaoRepository) => repositorio.noAlcance(minha)],
        'a recusa': [b.professora, 'professor', (repositorio: ContestacaoRepository) => repositorio.recusar(minha, JUSTIFICATIVA)],
      }
      const alheios = { 'o contexto da A': [escola.escolaId, escola.anoLetivoId], 'só a escola trocada': [escola.escolaId, b.anoLetivoId], 'só o ano trocado': [b.escolaId, escola.anoLetivoId] } as const

      for (const [onde, [escolaId, anoLetivoId]] of Object.entries(alheios)) {
        for (const [oQue, [sessao, papel, ler]] of Object.entries(leituras)) {
          const lido = await como(escolaId, anoLetivoId, sessao, papel, ler)
          expect(lido === undefined || (Array.isArray(lido) && lido.length === 0), `${oQue}, ${onde}`).toBe(true)
        }
      }
      expect(await contestacoesDe(id)).toEqual(antes)

      const daDona = <Lido>(sessao: TestSessao, papel: PapelDeUsuario, ler: (repositorio: ContestacaoRepository) => Promise<Lido>) => como(b.escolaId, b.anoLetivoId, sessao, papel, ler)
      expect(await daDona(b.aluno, 'aluno', (repositorio) => repositorio.doAlunoDaSessao(id))).toHaveLength(1)
      expect(await daDona(b.professora, 'professor', (repositorio) => repositorio.daTurma(id))).toHaveLength(2)
      expect(await daDona(b.professora, 'professor', (repositorio) => repositorio.abertasPorQuestao(id))).toEqual([{ questao: 1, abertas: 2 }])
      expect(await daDona(b.professora, 'professor', (repositorio) => repositorio.noAlcance(minha))).toMatchObject({ id: minha, atividadeAplicadaId: id, alunoId: b.aluno.usuarioId })
      expect(await daDona(b.professora, 'professor', (repositorio) => repositorio.recusar(minha, JUSTIFICATIVA))).toMatchObject({ estado: 'recusada', justificativa: JUSTIFICATIVA })
      // Só a do id mudou: a do colega segue aberta.
      expect((await contestacoesDe(id)).map((linha) => [linha.aluno_id, linha.estado])).toEqual([[b.aluno.usuarioId, 'recusada'], [colega.usuarioId, 'aberta']])
    })
  })

  describe('as corridas', () => {
    it('corrigir primeiro: a recusa espera a contestação que a correção segura e é CONTESTACAO_JA_DECIDIDA; o estado final é aceita', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const { id, artefatoId } = await aprovada(escola, [escola.aluno])
      await contestada(escola.aluno, id, 2, 2)
      const { id: contestacaoId } = await linhaDe(id, escola.aluno, 2)
      // A auditoria é a última escrita da correção: parada nela, a contestação já foi aceita e a linha dela segue travada.
      const parada = new WriteBlockTrigger(apoio, { tabela: 'auditoria', evento: 'insert', quando: `new.acao = 'gabarito.corrigido' and new.entidade_id = '${artefatoId}'` })
      await parada.armar()
      let correcao: Promise<RespostaHttp> | undefined
      let recusa: Promise<RespostaHttp> | undefined
      try {
        correcao = rotas.pedir(escola.professora, 'POST', `/v1/atividades-aplicadas/${id}/gabarito`, { questao: 2, alternativa: 2 })
        await parada.esperarParadas()
        const emCurso = acompanhado(recusar(escola.professora, contestacaoId))
        recusa = emCurso.resposta
        await esperarNaTrava(apoio, 'update "contestacao_de_questao"%')
        expect(emCurso.respondeu).toBe(false)
        await parada.soltar()
        expect(erro(await correcao)).toEqual(OK)
        expect(erro(await recusa)).toEqual(JA_DECIDIDA)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([correcao, recusa])
      }
      expect(await linhaDe(id, escola.aluno, 2)).toMatchObject({ estado: 'aceita', justificativa: null })
      expect(await auditoriasDaRecusa(escola.escolaId)).toEqual([])
    })

    it('recusar primeiro: a correção espera a contestação, responde com sucesso e grava o gabarito, e a recusada fica como está', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const { id, artefatoId } = await aprovada(escola, [escola.aluno])
      await contestada(escola.aluno, id, 2, 2)
      const { id: contestacaoId } = await linhaDe(id, escola.aluno, 2)
      const parada = new WriteBlockTrigger(apoio, { tabela: 'contestacao_de_questao', evento: 'update', quando: `new.id = '${contestacaoId}'` })
      await parada.armar()
      let recusa: Promise<RespostaHttp> | undefined
      let correcao: Promise<RespostaHttp> | undefined
      try {
        recusa = recusar(escola.professora, contestacaoId)
        await parada.esperarParadas()
        const emCurso = acompanhado(rotas.pedir(escola.professora, 'POST', `/v1/atividades-aplicadas/${id}/gabarito`, { questao: 2, alternativa: 2 }))
        correcao = emCurso.resposta
        // Duas na tabela: a recusa, parada no gatilho, e o `update` da correção, esperando a linha. Sem prazo de relógio.
        await aguardar(async () => {
          if (emCurso.respondeu) return true
          const { rows } = await apoio.query<{ total: number }>(`select count(*)::int as total from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock' and query ilike 'update "contestacao_de_questao"%'`)
          return (rows[0]?.total ?? 0) >= 2
        }, 'a correção responder ou esperar a contestação')
        expect(emCurso.respondeu).toBe(false)
        await parada.soltar()
        expect(erro(await recusa)).toEqual(OK)
        expect(erro(await correcao)).toEqual(OK)
      } finally {
        await parada.desarmar()
        await Promise.allSettled([recusa, correcao])
      }
      expect(await linhaDe(id, escola.aluno, 2)).toMatchObject({ estado: 'recusada', justificativa: JUSTIFICATIVA, gabarito_corrigido_id: null })
      expect(await sql('select questao, alternativa from gabarito_corrigido where artefato_id = $1', [artefatoId])).toEqual([{ questao: 2, alternativa: 2 }])
    })
  })

  describe('o teto da lista e os planos', () => {
    it('com mais contestações que o teto, a lista responde com 700, todas as abertas entre elas', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const alunos = await alunosNovos(escola, Array.from({ length: 36 }, (_, indice) => `Aluno Sintético ${String(indice).padStart(2, '0')}`))
      const aplicacao = await aplicarAtividade(rotas, escola.professora, await criarAtividade(bancada, escola), escola.turma)
      const ids = alunos.map((aluno) => aluno.usuarioId)
      await sql('insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id) select $1, $2, $3, aluno from unnest($4::uuid[]) as aluno', [escola.escolaId, escola.anoLetivoId, aplicacao, ids])
      // 36 alunos por 20 questões são 720. As 30 recusadas estão na questão 1: na ordem só por questão elas tomariam o lugar de abertas.
      for (const aluno of alunos.slice(0, 30)) await semearContestacao(bancada, escola, aplicacao, aluno, 1, 1, 'recusada')
      await sql(
        `insert into contestacao_de_questao (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, questao, alternativa)
         select $1, $2, $3, aluno, questao, 1 from unnest($4::uuid[]) with ordinality as lista(aluno, posicao), generate_series(1, 20) as questao where not (questao = 1 and posicao <= 30)`,
        [escola.escolaId, escola.anoLetivoId, aplicacao, ids],
      )

      const { contestacoes } = await lista(escola.professora, aplicacao)

      expect(contestacoes).toHaveLength(MAXIMO_DE_CONTESTACOES_POR_APLICACAO)
      expect(contestacoes.filter((contestacao) => contestacao.estado === 'aberta')).toHaveLength(690)
    })

    it('o EXPLAIN da lista, das abertas por questão e da contagem na lista da turma desce por índice da contestação que começa pela escola e pela aplicação', async () => {
      const { escola } = a
      const aplicacao = await aplicarAtividade(rotas, escola.professora, await criarAtividade(bancada, escola), escola.turma)
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        // O volume sem montar as FKs: só dentro desta transação, que termina em `rollback`.
        await cliente.query('set local session_replication_role = replica')
        const contestacoes = await cliente.query(
          `insert into contestacao_de_questao (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, questao, alternativa)
           select $1, $2, case when n % 40 = 0 then $3::uuid else gen_random_uuid() end, gen_random_uuid(), 1 + n % 20, 1 from generate_series(1, 8000) as n`,
          [escola.escolaId, escola.anoLetivoId, aplicacao],
        )
        expect(contestacoes.rowCount).toBe(8000)
        // As outras tabelas que as três consultas juntam, na mesma transação.
        await semearVolumeDoPlano(cliente, { escolaId: escola.escolaId, anoLetivoId: escola.anoLetivoId, turmaId: escola.turma, disciplinaId: escola.quimica, autorId: escola.professora.usuarioId }, ['usuario', 'vinculo', 'artefato', 'atividade_aplicada', 'tentativa_atividade', 'tempo_adicional', 'entrega'])
        await cliente.query('analyze contestacao_de_questao')
        // Com o `seqscan` e o `bitmapscan` desligados o teste prova que há um caminho pelo índice com a escola e a aplicação, e não que o planejador o escolhe com as estatísticas reais.
        await cliente.query('set local enable_seqscan = off')
        await cliente.query('set local enable_bitmapscan = off')
        // Na lista, a junção com o nome também fica só em hash: pelo laço aninhado o planejador pode partir do usuário e entrar pelo índice do aluno, conforme as estatísticas de `usuario` que a execução anterior deixou.
        await cliente.query('set local enable_nestloop = off')
        await cliente.query('set local enable_mergejoin = off')
        const consultas = runInContext(contexto(escola.escolaId, escola.anoLetivoId, escola.professora, 'professor'), () => ({
          'a lista': new ContestacaoRepository(bancada.banco).consultaDaTurma(aplicacao).toSQL(),
          'as abertas por questão': new ContestacaoRepository(bancada.banco).consultaDasAbertas(aplicacao).toSQL(),
          'a contagem na lista da turma': new AtividadeAplicadaRepository(bancada.banco).consultaDaLista({ turmaId: escola.turma, limite: 20 }).toSQL(),
        }))

        for (const [oQue, { sql: texto, params }] of Object.entries(consultas)) {
          const { rows } = await cliente.query<{ 'QUERY PLAN': Array<{ Plan: Record<string, unknown> }> }>(`explain (format json) ${texto}`, params as unknown[])
          const nos: Array<Record<string, unknown>> = []
          const andar = (no: Record<string, unknown> | undefined): void => {
            if (no === undefined) return
            nos.push(no)
            for (const filho of (no['Plans'] as Array<Record<string, unknown>> | undefined) ?? []) andar(filho)
          }
          andar(rows[0]?.['QUERY PLAN'][0]?.Plan)
          const resumo = `${oQue}: ${nos.map((no) => `${String(no['Node Type'])} ${String(no['Relation Name'] ?? '-')} ${String(no['Index Name'] ?? '-')} ${String(no['Index Cond'] ?? '')}`).join(' > ')}`
          const daContestacao = nos.filter((no) => no['Relation Name'] === 'contestacao_de_questao')
          expect(daContestacao.length, resumo).toBeGreaterThan(0)
          for (const no of daContestacao) {
            expect(String(no['Index Name']), resumo).toMatch(/^contestacao_de_questao_(aplicacao_idx|uma_por_aluno_na_questao)$/)
            expect(String(no['Index Cond']), resumo).toMatch(/escola_id.*atividade_aplicada_id/)
          }
        }
      } finally {
        await cliente.query('rollback')
        cliente.release()
      }
    })
  })
})
