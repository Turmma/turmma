import { corrigirLote, runInContext, type RequestContext } from '@educa/core'
import { gabaritoCorrigidoResponseSchema, gabaritoLidoResponseSchema, meuDiagnosticoResponseSchema, type PapelDeUsuario } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import {
  aplicarAtividade,
  aprovarOLote,
  conteudoDeTeste,
  criarAtividade,
  criarVersaoAdaptada,
  encerrarAtividade,
  janelaAberta,
  responderProva,
  rotasDaAtividade,
  type RotasDaAtividade,
} from '../../../test/atividade.fixture.js'
import { montarEscolaComAssistente, NOME_DA_PROFESSORA_DE_TESTE, vincularProfessor, type EscolaComAssistente } from '../../../test/escola-assistente.fixture.js'
import { atividadeNasTresTurmas, montarTresTurmas, semearContestacao, type TresTurmas } from '../../../test/gabarito.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { CorrecaoDoGabaritoRepository } from './gabarito.repository.js'

/**
 * Corrigir o gabarito pela rota, e ler o que vale (correcao-e-atencao, 6.0; PRD, RF2, RF4 e seção 7; Tech Spec, seções 4 e 5.1; `cenarios.md` §1 e §2): grava no artefato original, aceita as contestações abertas
 * da alternativa nova e recorrige cada aplicação encerrada, em qualquer turma. As corridas estão em `gabarito-corridas.int.test.ts`.
 */
describe('a correção do gabarito', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: TresTurmas
  let b: EscolaComAssistente

  const NAO_ENCONTRADO = { status: 404, codigo: 'NAO_ENCONTRADO' }
  const ENTRADA_INVALIDA = { status: 400, codigo: 'ENTRADA_INVALIDA' }
  const JA_E_ESTE = { status: 409, codigo: 'GABARITO_JA_E_ESTE' }

  /** A leitura do repository que não achou nada: nenhuma linha, ou nenhum valor. */
  const naoAchou = (lido: unknown) => lido === undefined || (Array.isArray(lido) && lido.length === 0)
  const sql = async <Row extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Row[]> => (await bancada.pool.query(texto, valores)).rows as Row[]
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  const contexto = (escolaId: string, anoLetivoId: string, sessao: TestSessao, papel: PapelDeUsuario = 'professor'): RequestContext => ({ requisicaoId: randomUUID(), escolaId, usuarioId: sessao.usuarioId, papel, sessaoId: sessao.sessaoId, anoLetivoId })

  const lerGabarito = (sessao: TestSessao, id: string) => rotas.pedir(sessao, 'GET', `/v1/atividades-aplicadas/${id}/gabarito`)
  const corrigir = (sessao: TestSessao, id: string, questao: number, alternativa: number) => rotas.pedir(sessao, 'POST', `/v1/atividades-aplicadas/${id}/gabarito`, { questao, alternativa })
  const corrigido = async (sessao: TestSessao, id: string, questao: number, alternativa: number) => {
    const resposta = await corrigir(sessao, id, questao, alternativa)
    expect(erro(resposta)).toEqual({ status: 200, codigo: undefined })
    return gabaritoCorrigidoResponseSchema.parse(resposta.corpo)
  }
  /** O resultado de cada aplicação na resposta, pelo id dela. */
  const resultados = (resposta: { aplicacoes: readonly { atividadeAplicadaId: string; resultado: string }[] }) => Object.fromEntries(resposta.aplicacoes.map((aplicacao) => [aplicacao.atividadeAplicadaId, aplicacao.resultado]))

  type Lote = { readonly id: string; readonly estado: string; readonly gabarito: number[] | null; readonly substitui_id: string | null }
  const lotesDe = (aplicacaoId: string) => sql<Lote>(`select id, estado, gabarito, substitui_id from entrega where atividade_aplicada_id = $1 and tipo = 'lote_de_correcao' order by id`, [aplicacaoId])
  const acertosDe = async (entregaId: string | undefined): Promise<Map<string, number>> => new Map((await sql<{ aluno_id: string; acertos: number }>('select aluno_id, acertos from correcao where entrega_id = $1', [entregaId])).map((linha) => [linha.aluno_id, linha.acertos]))
  const registrosDe = (artefatoId: string) =>
    sql<{ id: string; questao: number; alternativa: number; anterior: number; corrigido_por: string }>('select id, questao, alternativa, anterior, corrigido_por from gabarito_corrigido where artefato_id = $1 order by id', [artefatoId])
  const contestacoesDe = (aplicacoes: readonly string[]) =>
    sql<{ id: string; estado: string; decidida_por: string | null; decidida_em: Date | null; gabarito_corrigido_id: string | null }>('select id, estado, decidida_por, decidida_em, gabarito_corrigido_id from contestacao_de_questao where atividade_aplicada_id = any($1) order by id', [aplicacoes])
  const auditoriasDe = (entidadeId: string) =>
    sql<{ acao: string; entidade: string; autor_usuario_id: string; antes: Record<string, unknown>; depois: Record<string, unknown>; finalidade: string | null; em: Date }>(`select acao, entidade, autor_usuario_id, antes, depois, finalidade, em from auditoria where entidade_id = $1 order by em, id`, [entidadeId])
  const suspender = (escola: EscolaComAssistente) => sql('insert into suspensao_de_funcao (escola_id, funcao, suspensa_por) values ($1, $2, $3)', [escola.escolaId, 'correcao_de_objetiva', escola.coordenacao.usuarioId])
  const retomar = (escola: EscolaComAssistente) => sql('update suspensao_de_funcao set retomada_em = greatest(now(), suspensa_em), retomada_por = $2 where escola_id = $1 and retomada_em is null', [escola.escolaId, escola.coordenacao.usuarioId])
  const pulsar = () => sql('update pulso_da_api set ultimo_em = now()')

  /** Outra atividade da escola, de gabarito diferente, aplicada no 2ºB e encerrada com a resposta da Ana: o que é dela não entra em nada que se faça na primeira. Criada **antes** da atividade do caso. */
  async function outraAtividade() {
    const { escola } = a
    const artefatoId = await criarAtividade(bancada, escola, { conteudo: conteudoDeTeste(escola.materialId, `Outra lista sintética ${randomUUID()}`, [3, 3, 3, 3, 3]) })
    const aplicacaoId = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
    await responderProva(rotas, a.ana, aplicacaoId, [0, 2, 2, 3, 0])
    await encerrarAtividade(rotas, escola.professora, aplicacaoId)
    return { artefatoId, aplicacaoId }
  }

  beforeAll(async () => {
    // Os limites por usuário e por escola do F0 vêm altos: o teste prova a correção, não o rate limit geral.
    api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } })
    rotas = rotasDaAtividade(api)
    a = await montarTresTurmas(api, bancada)
    b = await montarEscolaComAssistente(api, bancada)
  })

  afterAll(async () => {
    await api.app.close()
    await bancada.fechar()
  })

  describe('a recorreção em toda turma', () => {
    it('com 7A aprovada, 7B pendente e 7C aberta: 7B é recalculada no lugar, 7A ganha o pendente que substitui o aprovado, e 7C encerra já no efetivo', async () => {
      const { escola, regente } = a
      const { artefatoId, seteA, seteB, seteC } = await atividadeNasTresTurmas(rotas, bancada, a)
      await aprovarOLote(rotas, escola.professora, seteA)
      const [aprovadoDeA] = await lotesDe(seteA)
      const [pendenteDeB] = await lotesDe(seteB)
      const diagnosticoAntes = meuDiagnosticoResponseSchema.parse((await rotas.diagnostico(a.ana, seteA)).corpo)

      const resposta = await corrigido(escola.professora, seteA, 2, 2)

      expect(resposta).toEqual({
        questao: 2,
        alternativa: 2,
        aplicacoes: [
          { atividadeAplicadaId: seteA, turmaId: escola.turma, resultado: 'recorrigida' },
          { atividadeAplicadaId: seteB, turmaId: escola.outraTurma, resultado: 'recorrigida' },
          { atividadeAplicadaId: seteC, turmaId: a.turmaD, resultado: 'sem_lote' },
        ],
        contestacoesAceitas: 0,
      })
      expect(await registrosDe(artefatoId)).toMatchObject([{ questao: 2, alternativa: 2, anterior: 1, corrigido_por: escola.professora.usuarioId }])
      const deA = await lotesDe(seteA)
      expect(deA).toMatchObject([
        { id: aprovadoDeA?.id, estado: 'aprovada' },
        { estado: 'pendente', substitui_id: aprovadoDeA?.id, gabarito: [0, 2, 2, 3, 0] },
      ])
      expect(await acertosDe(deA[1]?.id)).toEqual(new Map([[a.ana.usuarioId, 5], [a.caio.usuarioId, 3]]))
      expect(await lotesDe(seteB)).toMatchObject([{ id: pendenteDeB?.id, estado: 'pendente', substitui_id: null, gabarito: [0, 2, 2, 3, 0] }])
      expect(await acertosDe(pendenteDeB?.id)).toEqual(new Map([[a.davi.usuarioId, 5], [a.eva.usuarioId, 4]]))
      // Antes da nova aprovação, a aluna lê o aprovado, no gabarito dele (D56).
      expect(meuDiagnosticoResponseSchema.parse((await rotas.diagnostico(a.ana, seteA)).corpo)).toEqual(diagnosticoAntes)
      // A aberta não ganhou lote; ao encerrar, ele nasce no efetivo.
      expect(await lotesDe(seteC)).toEqual([])
      await encerrarAtividade(rotas, regente, seteC)
      const [deC] = await lotesDe(seteC)
      expect(deC).toMatchObject({ estado: 'pendente', gabarito: [0, 2, 2, 3, 0] })
      expect(await acertosDe(deC?.id)).toEqual(new Map([[a.gil.usuarioId, 5]]))
    })

    it('pelo `:id` da versão adaptada: grava no original, e o lote do original, o da segunda chamada e o da adaptada são recorrigidos', async () => {
      const { escola } = a
      const originalId = await criarAtividade(bancada, escola, { conteudo: conteudoDeTeste(escola.materialId, `Lista sintética ${randomUUID()}`) })
      await pulsar()
      const original = await aplicarAtividade(rotas, escola.professora, originalId, escola.turma, true, { janela: janelaAberta() })
      await pulsar()
      await responderProva(rotas, a.caio, original, [0, 1, 2, 3, 1])
      await encerrarAtividade(rotas, escola.professora, original)
      await pulsar()
      const aberta = await rotas.segundaChamada(escola.professora, original, { alunoIds: [a.ana.usuarioId], janela: janelaAberta(), duracaoMin: 40 })
      expect(erro(aberta)).toEqual({ status: 201, codigo: undefined })
      const segunda = aberta.corpo['id'] as string
      await pulsar()
      await responderProva(rotas, a.ana, segunda, [0, 2, 2, 3, 0])
      await encerrarAtividade(rotas, escola.professora, segunda)
      const adaptadaId = await criarVersaoAdaptada(bancada, escola, originalId, 'aprovada')
      const adaptada = await aplicarAtividade(rotas, escola.professora, adaptadaId, escola.turma)
      await responderProva(rotas, a.caio, adaptada, [0, 2, 2, 3, 0])
      await encerrarAtividade(rotas, escola.professora, adaptada)

      const resposta = await corrigido(escola.professora, adaptada, 2, 2)

      expect(resultados(resposta)).toEqual({ [original]: 'recorrigida', [segunda]: 'recorrigida', [adaptada]: 'recorrigida' })
      expect(await registrosDe(originalId)).toHaveLength(1)
      expect(await registrosDe(adaptadaId)).toEqual([])
      for (const [id, aluno, acertos] of [[original, a.caio, 3], [segunda, a.ana, 5], [adaptada, a.caio, 5]] as const) {
        const [lote, ...outros] = await lotesDe(id)
        expect(outros).toEqual([])
        expect(lote).toMatchObject({ estado: 'pendente', gabarito: [0, 2, 2, 3, 0] })
        expect(await acertosDe(lote?.id)).toEqual(new Map([[aluno.usuarioId, acertos]]))
      }
    })

    it('com a função suspensa, o gabarito grava e as abertas são aceitas: a que tem lote responde `esperando_a_funcao`, a encerrada sem ninguém, `sem_lote`, e nenhum lote muda', async () => {
      const { escola, regente } = a
      const artefatoId = await criarAtividade(bancada, escola)
      const comLote = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
      await responderProva(rotas, a.ana, comLote, [0, 2, 2, 3, 0])
      await encerrarAtividade(rotas, escola.professora, comLote)
      const semNinguem = await aplicarAtividade(rotas, regente, artefatoId, escola.outraTurma)
      expect(await encerrarAtividade(rotas, regente, semNinguem)).toBeNull()
      const aberta = await semearContestacao(bancada, escola, comLote, a.ana, 2, 2)
      const antes = await lotesDe(comLote)
      await suspender(escola)
      try {
        const resposta = await corrigido(escola.professora, comLote, 2, 2)

        expect(resultados(resposta)).toEqual({ [comLote]: 'esperando_a_funcao', [semNinguem]: 'sem_lote' })
        expect(resposta.contestacoesAceitas).toBe(1)
        expect(await registrosDe(artefatoId)).toHaveLength(1)
        expect(await contestacoesDe([comLote])).toMatchObject([{ id: aberta, estado: 'aceita' }])
        expect(await lotesDe(comLote)).toEqual(antes)
        expect(await lotesDe(semNinguem)).toEqual([])
        expect((await auditoriasDe(artefatoId))[0]?.depois).toMatchObject({ aplicacoesRecorrigidas: [], contestacoesAceitas: [aberta] })
      } finally {
        await retomar(escola)
      }
    })

    it('o `:id` sem lote (a aberta, e a encerrada sem ninguém) responde `NAO_ENCONTRADO` e nada se grava, mesmo com outra aplicação da atividade já com lote', async () => {
      const { escola, regente } = a
      const artefatoId = await criarAtividade(bancada, escola)
      const comLote = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
      await responderProva(rotas, a.ana, comLote, [0, 2, 2, 3, 0])
      await encerrarAtividade(rotas, escola.professora, comLote)
      const aberta = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
      await responderProva(rotas, a.caio, aberta, [0, 2, 2, 3, 0])
      const semNinguem = await aplicarAtividade(rotas, regente, artefatoId, escola.outraTurma)
      await encerrarAtividade(rotas, regente, semNinguem)

      expect(erro(await corrigir(escola.professora, aberta, 2, 2))).toEqual(NAO_ENCONTRADO)
      expect(erro(await corrigir(regente, semNinguem, 2, 2))).toEqual(NAO_ENCONTRADO)

      expect(await registrosDe(artefatoId)).toEqual([])
      expect(await auditoriasDe(artefatoId)).toEqual([])
      expect(await lotesDe(comLote)).toHaveLength(1)
      // A leitura não pede lote: as mesmas aplicações são lidas.
      expect((await lerGabarito(escola.professora, aberta)).status).toBe(200)
    })

    it('B → C → D: o efetivo é D e a segunda linha tem `anterior` C; D de novo é `GABARITO_JA_E_ESTE`, e a questão que a atividade não tem, `ENTRADA_INVALIDA`, sem gravar; C depois de D é correção válida', async () => {
      const { escola } = a
      const { artefatoId, seteA } = await atividadeNasTresTurmas(rotas, bancada, a)
      await corrigido(escola.professora, seteA, 2, 2)
      await corrigido(escola.professora, seteA, 2, 3)

      expect(await registrosDe(artefatoId)).toMatchObject([{ questao: 2, anterior: 1, alternativa: 2 }, { questao: 2, anterior: 2, alternativa: 3 }])
      expect(gabaritoLidoResponseSchema.parse((await lerGabarito(escola.professora, seteA)).corpo).questoes[1]).toMatchObject({ gabaritoDoArtefato: 1, gabaritoEfetivo: 3 })
      expect((await lotesDe(seteA))[0]?.gabarito).toEqual([0, 3, 2, 3, 0])
      const lotes = await lotesDe(seteA)

      expect(erro(await corrigir(escola.professora, seteA, 2, 3))).toEqual(JA_E_ESTE)
      // A questão 5 é a última; a 6 não existe. E a alternativa que o artefato já tem na 5 é "já é este".
      expect(erro(await corrigir(escola.professora, seteA, 6, 1))).toEqual(ENTRADA_INVALIDA)
      expect(erro(await corrigir(escola.professora, seteA, 5, 0))).toEqual(JA_E_ESTE)
      expect(await registrosDe(artefatoId)).toHaveLength(2)
      expect(await auditoriasDe(artefatoId)).toHaveLength(2)
      expect(await lotesDe(seteA)).toEqual(lotes)

      // C já foi efetivo e saiu: pedi-lo de volta é correção nova, com `anterior` D.
      await corrigido(escola.professora, seteA, 2, 2)
      expect((await registrosDe(artefatoId))[2]).toMatchObject({ questao: 2, anterior: 3, alternativa: 2 })
      expect((await lotesDe(seteA))[0]?.gabarito).toEqual([0, 2, 2, 3, 0])
    })

    it('com o recorrigido rejeitado, voltar ao gabarito do aprovado não escreve lote: a resposta é `recorrigida`, e a auditoria e a métrica não contam a aplicação', async () => {
      const turmas = await montarTresTurmas(api, bancada)
      const { escola } = turmas
      const artefatoId = await criarAtividade(bancada, escola)
      const id = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
      await responderProva(rotas, turmas.ana, id, [0, 2, 2, 3, 0])
      await encerrarAtividade(rotas, escola.professora, id)
      await aprovarOLote(rotas, escola.professora, id)
      await corrigido(escola.professora, id, 2, 2)
      const recorrigido = (await lotesDe(id)).find((lote) => lote.estado === 'pendente')
      expect((await rotas.rejeitar(escola.professora, recorrigido?.id ?? '')).status).toBe(200)
      expect(erro(await corrigir(escola.professora, id, 2, 2))).toEqual(JA_E_ESTE)

      const volta = await corrigido(escola.professora, id, 2, 1)

      expect(resultados(volta)).toEqual({ [id]: 'recorrigida' })
      expect((await lotesDe(id)).map((lote) => lote.estado)).toEqual(['aprovada', 'rejeitada'])
      expect((await auditoriasDe(artefatoId)).map((linha) => linha.depois['aplicacoesRecorrigidas'])).toEqual([[id], []])
      // A métrica desta escola: três pedidos medidos (dois corrigidos e o recusado), uma aplicação recorrigida; o único rótulo é a escola.
      const daEscola = async (nome: string) => (await medidor.pontos(nome)).filter((ponto) => ponto.atributos['escola_id'] === escola.escolaId)
      const duracao = await daEscola('correcao.gabarito.duracao')
      expect(duracao.map((ponto) => Object.keys(ponto.atributos))).toEqual([['escola_id']])
      expect(duracao[0]?.valor).toMatchObject({ contagem: 3 })
      // Em segundos, e não em milissegundos: os três pedidos somam bem menos que 5.
      expect((duracao[0]?.valor as { soma: number }).soma).toBeLessThan(5)
      expect(await daEscola('correcao.gabarito.recorrigidas')).toEqual([{ atributos: { escola_id: escola.escolaId }, valor: 1 }])
    })
  })

  describe('as contestações e a auditoria', () => {
    /** 7A e 7B com contestações na questão 2 (abertas em C e D, e uma recusada em C) e uma aberta em C de outra questão. */
    async function comContestacoes() {
      const { escola } = a
      const cena = await atividadeNasTresTurmas(rotas, bancada, a)
      const aceitaDeA = await semearContestacao(bancada, escola, cena.seteA, a.ana, 2, 2)
      const emD = await semearContestacao(bancada, escola, cena.seteA, a.caio, 2, 3)
      const outraQuestao = await semearContestacao(bancada, escola, cena.seteA, a.ana, 4, 2)
      const aceitaDeB = await semearContestacao(bancada, escola, cena.seteB, a.davi, 2, 2)
      const recusada = await semearContestacao(bancada, escola, cena.seteB, a.eva, 2, 2, 'recusada')
      return { ...cena, aceitaDeA, emD, outraQuestao, aceitaDeB, recusada }
    }

    it('aceita as abertas da questão que marcaram a alternativa nova, nas duas turmas, ligadas à correção; a de D, a de outra questão e a recusada não mudam', async () => {
      const { escola } = a
      const outra = await outraAtividade()
      const deOutraAtividade = await semearContestacao(bancada, escola, outra.aplicacaoId, a.ana, 2, 2)
      const cena = await comContestacoes()
      const antes = new Map((await contestacoesDe([cena.seteA, cena.seteB])).map((linha) => [linha.id, linha]))

      const resposta = await corrigido(escola.professora, cena.seteA, 2, 2)

      expect(resposta.contestacoesAceitas).toBe(2)
      const [registro] = await registrosDe(cena.artefatoId)
      const depois = new Map((await contestacoesDe([cena.seteA, cena.seteB])).map((linha) => [linha.id, linha]))
      for (const id of [cena.aceitaDeA, cena.aceitaDeB]) {
        expect(depois.get(id)).toMatchObject({ estado: 'aceita', decidida_por: escola.professora.usuarioId, gabarito_corrigido_id: registro?.id })
        expect(depois.get(id)?.decidida_em).toBeInstanceOf(Date)
      }
      for (const id of [cena.emD, cena.outraQuestao, cena.recusada]) expect(depois.get(id)).toEqual(antes.get(id))
      expect(await contestacoesDe([outra.aplicacaoId])).toMatchObject([{ id: deOutraAtividade, estado: 'aberta', gabarito_corrigido_id: null }])
    })

    it('a auditoria `gabarito.corrigido` diz quem, o antes, o depois, as aplicações recorrigidas e as aceitas, só ids; e com a nova aprovação responde a cadeia do aprovado ao substituto', async () => {
      const { escola } = a
      const cena = await comContestacoes()
      await aprovarOLote(rotas, escola.professora, cena.seteA)
      const [aprovado] = await lotesDe(cena.seteA)

      await corrigido(escola.professora, cena.seteA, 2, 2)

      const [auditada, ...outras] = await auditoriasDe(cena.artefatoId)
      expect(outras).toEqual([])
      expect(auditada).toMatchObject({ acao: 'gabarito.corrigido', entidade: 'artefato', autor_usuario_id: escola.professora.usuarioId, finalidade: null })
      expect(auditada?.antes).toEqual({ alternativa: 1 })
      expect(auditada?.depois).toEqual({ questao: 2, alternativa: 2, aplicacoesRecorrigidas: [cena.seteA, cena.seteB], contestacoesAceitas: expect.any(Array) as unknown })
      expect([...(auditada?.depois['contestacoesAceitas'] as string[])].sort()).toEqual([cena.aceitaDeA, cena.aceitaDeB].sort())

      await aprovarOLote(rotas, escola.professora, cena.seteA)
      const substituto = (await lotesDe(cena.seteA)).find((lote) => lote.estado === 'aprovada')
      const daAprovacao = await auditoriasDe(aprovado?.id ?? '')
      const doSubstituto = await auditoriasDe(substituto?.id ?? '')
      const elo = (linhas: Awaited<ReturnType<typeof auditoriasDe>>, acao: string) => linhas.find((linha) => linha.acao === acao)
      expect(elo(doSubstituto, 'lote.aprovado')?.depois).toMatchObject({ atividadeAplicadaId: cena.seteA, substituiu: aprovado?.id })
      const momentos = [elo(daAprovacao, 'lote.aprovado'), auditada, elo(doSubstituto, 'lote.aprovado')].map((linha) => linha?.em.getTime() ?? 0)
      expect(momentos).toEqual([...momentos].sort((x, y) => x - y))
    })
  })

  describe('a leitura', () => {
    it('`GET …/gabarito` traz o efetivo, as correções com quem e quando, de cada turma só o nome e o estado do lote, e das turmas sem vínculo as abertas só em contagem por turma', async () => {
      const { escola } = a
      const outra = await outraAtividade()
      await sql('insert into gabarito_corrigido (escola_id, ano_letivo_id, artefato_id, questao, alternativa, anterior, corrigido_por) values ($1, $2, $3, 3, 1, 3, $4)', [escola.escolaId, escola.anoLetivoId, outra.artefatoId, escola.professora.usuarioId])
      await semearContestacao(bancada, escola, outra.aplicacaoId, a.ana, 3, 2)
      const { artefatoId, seteA, seteB, seteC } = await atividadeNasTresTurmas(rotas, bancada, a)
      await aprovarOLote(rotas, escola.professora, seteA)
      await corrigido(escola.professora, seteA, 2, 2)
      // Quem corrigiu a questão 5 saiu da escola: o registro fica, sem nome.
      const quemSaiu = await bancada.sessao(escola.escolaId, 'professor')
      await sql('insert into gabarito_corrigido (escola_id, ano_letivo_id, artefato_id, questao, alternativa, anterior, corrigido_por) values ($1, $2, $3, 5, 1, 0, $4)', [escola.escolaId, escola.anoLetivoId, artefatoId, quemSaiu.usuarioId])
      await sql('delete from sessao where usuario_id = $1', [quemSaiu.usuarioId])
      await sql('delete from usuario where id = $1', [quemSaiu.usuarioId])
      await semearContestacao(bancada, escola, seteA, a.ana, 2, 3)
      await semearContestacao(bancada, escola, seteA, a.caio, 4, 0)
      await semearContestacao(bancada, escola, seteA, a.ana, 4, 0)
      await semearContestacao(bancada, escola, seteA, a.caio, 2, 0, 'recusada')
      // No 2ºC, um aluno só em cada questão: contado por questão e alternativa, a contagem diria quem foi.
      await semearContestacao(bancada, escola, seteB, a.davi, 2, 3)
      await semearContestacao(bancada, escola, seteB, a.eva, 4, 1)
      await semearContestacao(bancada, escola, seteB, a.davi, 1, 1, 'recusada')

      const resposta = await lerGabarito(escola.professora, seteA)

      expect(resposta.status).toBe(200)
      const questao = (numero: number, gabaritoDoArtefato: number, extra: Record<string, unknown> = {}) => ({ numero, gabaritoDoArtefato, gabaritoEfetivo: gabaritoDoArtefato, correcoes: [], abertas: [], ...extra })
      const [daQ2, daQ5] = await sql<{ corrigido_em: Date }>('select corrigido_em from gabarito_corrigido where artefato_id = $1 order by id', [artefatoId])
      expect(resposta.corpo).toEqual({
        atividadeAplicadaId: seteA,
        questoes: [
          questao(1, 0),
          questao(2, 1, { gabaritoEfetivo: 2, correcoes: [{ anterior: 1, alternativa: 2, corrigidoPor: { nome: NOME_DA_PROFESSORA_DE_TESTE }, corrigidoEm: daQ2?.corrigido_em.toISOString() }], abertas: [{ alternativa: 3, quantidade: 1 }] }),
          questao(3, 2),
          questao(4, 3, { abertas: [{ alternativa: 0, quantidade: 2 }] }),
          questao(5, 0, { gabaritoEfetivo: 1, correcoes: [{ anterior: 0, alternativa: 1, corrigidoPor: null, corrigidoEm: daQ5?.corrigido_em.toISOString() }] }),
        ],
        aplicacoes: [
          { atividadeAplicadaId: seteA, turmaId: escola.turma, turmaNome: '2ºB', estadoDoLote: 'pendente' },
          { atividadeAplicadaId: seteB, turmaId: escola.outraTurma, turmaNome: '2ºC', estadoDoLote: 'pendente' },
          { atividadeAplicadaId: seteC, turmaId: a.turmaD, turmaNome: '2ºD', estadoDoLote: null },
        ],
        abertasDeOutrasTurmas: [{ turmaId: escola.outraTurma, abertas: 2 }],
      })
    })
  })

  describe('isolamento e alcance', () => {
    it('a professora de outra escola recebe o `NAO_ENCONTRADO` do inexistente, com a alternativa efetiva e com a questão que a atividade não tem, e nada se grava', async () => {
      const { artefatoId, seteA } = await atividadeNasTresTurmas(rotas, bancada, a)
      for (const [questao, alternativa] of [[2, 1], [9, 1], [2, 2]] as const) {
        const resposta = erro(await corrigir(b.professora, seteA, questao, alternativa))
        expect(resposta).toEqual(erro(await corrigir(b.professora, randomUUID(), questao, alternativa)))
        expect(resposta).toEqual(NAO_ENCONTRADO)
      }
      expect(erro(await lerGabarito(b.professora, seteA))).toEqual(NAO_ENCONTRADO)
      expect(await registrosDe(artefatoId)).toEqual([])
    })

    it('com o vínculo encerrado naquela turma e aberto em outra, pendente, de outra disciplina, a coordenação e o aluno recebem `NAO_ENCONTRADO` no `POST` e no `GET`', async () => {
      const { escola } = a
      const { artefatoId, seteA } = await atividadeNasTresTurmas(rotas, bancada, a)
      const trocada = await bancada.sessao(escola.escolaId, 'professor')
      await vincularProfessor(bancada, escola, trocada.usuarioId, escola.turma, escola.quimica)
      await sql(`update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and usuario_id = $2`, [escola.escolaId, trocada.usuarioId])
      await vincularProfessor(bancada, escola, trocada.usuarioId, escola.outraTurma, escola.quimica)
      const pendente = await bancada.sessao(escola.escolaId, 'professor')
      await vincularProfessor(bancada, escola, pendente.usuarioId, escola.turma, escola.quimica, 'pendente')

      for (const sessao of [trocada, pendente, escola.deFisica, escola.coordenacao, a.caio]) {
        // A alternativa efetiva: quem alcança receberia `GABARITO_JA_E_ESTE`.
        expect(erro(await corrigir(sessao, seteA, 2, 1))).toEqual(NAO_ENCONTRADO)
        expect(erro(await corrigir(sessao, seteA, 2, 2))).toEqual(NAO_ENCONTRADO)
        expect(erro(await lerGabarito(sessao, seteA))).toEqual(NAO_ENCONTRADO)
      }
      expect(await registrosDe(artefatoId)).toEqual([])
      expect((await lerGabarito(escola.professora, seteA)).status).toBe(200)
    })

    it('a professora com duas disciplinas na mesma turma, só uma delas a da atividade, alcança a leitura e a correção', async () => {
      const { escola } = a
      const { artefatoId, seteA } = await atividadeNasTresTurmas(rotas, bancada, a)
      const duas = await bancada.sessao(escola.escolaId, 'professor')
      // A de outra disciplina primeiro: o alcance não pode parar no primeiro vínculo da turma.
      await vincularProfessor(bancada, escola, duas.usuarioId, escola.turma, escola.fisica)
      await vincularProfessor(bancada, escola, duas.usuarioId, escola.turma, escola.quimica)

      expect(erro(await lerGabarito(duas, seteA))).toEqual({ status: 200, codigo: undefined })
      await corrigido(duas, seteA, 2, 2)

      expect(await registrosDe(artefatoId)).toMatchObject([{ questao: 2, alternativa: 2, corrigido_por: duas.usuarioId }])
    })

    it('a escola sem ano em curso: `NAO_ENCONTRADO` no `gabarito` e no `correcao`, e nada se grava', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const artefatoId = await criarAtividade(bancada, escola)
      const id = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
      await responderProva(rotas, escola.aluno, id, [0, 2, 2, 3, 0])
      await encerrarAtividade(rotas, escola.professora, id)
      expect((await lerGabarito(escola.professora, id)).status).toBe(200)
      expect((await rotas.pedir(escola.coordenacao, 'POST', `/v1/anos-letivos/${escola.anoLetivoId}/encerrar`)).status).toBe(200)

      expect(erro(await corrigir(escola.professora, id, 2, 2))).toEqual(NAO_ENCONTRADO)
      expect(erro(await lerGabarito(escola.professora, id))).toEqual(NAO_ENCONTRADO)
      expect(erro(await rotas.correcao(escola.professora, id))).toEqual(NAO_ENCONTRADO)
      expect(await registrosDe(artefatoId)).toEqual([])
    })

    it('no repository, os ids da dona com a escola ou o ano trocado não acham nem mudam nada; no contexto da dona, acham', async () => {
      const { escola } = a
      await outraAtividade()
      const { artefatoId, seteA, seteB } = await atividadeNasTresTurmas(rotas, bancada, a)
      await corrigido(escola.professora, seteA, 4, 0)
      await semearContestacao(bancada, escola, seteA, a.ana, 2, 2)
      const contestacoes = await contestacoesDe([seteA, seteB])
      const [registro] = await registrosDe(artefatoId)
      const aplicacoes = [seteA, seteB]
      const lerComo = <Lido>(escolaId: string, anoLetivoId: string, ler: (repositorio: CorrecaoDoGabaritoRepository) => Promise<Lido>): Promise<Lido> =>
        runInContext(contexto(escolaId, anoLetivoId, escola.professora), () => ler(new CorrecaoDoGabaritoRepository(bancada.banco)))

      const leituras: Record<string, (repositorio: CorrecaoDoGabaritoRepository) => Promise<unknown>> = {
        'a aplicação no alcance': (repositorio) => repositorio.aplicacaoNoAlcance(seteA),
        'o conteúdo do artefato': (repositorio) => repositorio.conteudoDoArtefato(artefatoId),
        'o artefato travado': (repositorio) => repositorio.lockArtefato(artefatoId),
        'as correções': (repositorio) => repositorio.correcoes(artefatoId),
        'as aplicações do artefato': (repositorio) => repositorio.aplicacoesDoArtefato(artefatoId),
        'as aplicações na tela': (repositorio) => repositorio.aplicacoesNaTela(artefatoId),
        'as abertas por alternativa': (repositorio) => repositorio.abertasPorAlternativa(aplicacoes),
        'as abertas por turma': (repositorio) => repositorio.abertasPorTurma(aplicacoes),
        'as aceitas': (repositorio) => repositorio.aceitarAbertas(aplicacoes, 2, 2, registro?.id ?? ''),
      }
      const trocados = [['a escola trocada', b.escolaId, escola.anoLetivoId], ['o ano trocado', escola.escolaId, b.anoLetivoId]] as const
      for (const [nome, ler] of Object.entries(leituras)) {
        for (const [onde, escolaId, anoLetivoId] of trocados) {
          const lido = await lerComo(escolaId, anoLetivoId, ler)
          expect(naoAchou(lido), `${nome} com ${onde}`).toBe(true)
        }
      }
      expect(await contestacoesDe(aplicacoes)).toEqual(contestacoes)
      for (const [, escolaId, anoLetivoId] of trocados) {
        await expect(lerComo(escolaId, anoLetivoId, (repositorio) => repositorio.lock(seteA, 'update'))).rejects.toThrow('aplicação do artefato não encontrada')
        await expect(lerComo(escolaId, anoLetivoId, (repositorio) => repositorio.save({ artefatoId, questao: 2, alternativa: 2, anterior: 1 }))).rejects.toThrow()
      }
      expect(await registrosDe(artefatoId)).toHaveLength(1)
      // No contexto da dona, as mesmas leituras acham: o vazio acima é do escopo, e não de um repository quebrado.
      for (const [nome, ler] of Object.entries(leituras)) {
        const lido = await lerComo(escola.escolaId, escola.anoLetivoId, ler)
        expect(naoAchou(lido), `${nome}, a dona`).toBe(false)
      }
      // E acham o que foi pedido pelo id, com outra atividade na mesma escola: o conteúdo é o deste artefato, e a aplicação travada é a pedida, com a turma e o conteúdo dela.
      const [gravado] = await sql<{ conteudo: unknown }>('select conteudo from artefato where id = $1', [artefatoId])
      expect(await lerComo(escola.escolaId, escola.anoLetivoId, (repositorio) => repositorio.conteudoDoArtefato(artefatoId))).toEqual(gravado?.conteudo)
      expect(await lerComo(escola.escolaId, escola.anoLetivoId, (repositorio) => repositorio.lockArtefato(artefatoId))).toEqual(gravado?.conteudo)
      expect(await lerComo(escola.escolaId, escola.anoLetivoId, (repositorio) => repositorio.lock(seteB, 'share'))).toMatchObject({ id: seteB, turmaId: escola.outraTurma, estado: 'encerrada', conteudo: gravado?.conteudo })
    })

    it('o `EXPLAIN` das aplicações do artefato desce pelos índices do artefato (o id e o `origem_id`) e pelo `atividade_aplicada_artefato_idx`, os compostos a partir da escola, sem varrer a tabela', async () => {
      const { escola } = a
      const originalId = await criarAtividade(bancada, escola)
      const cliente = await bancada.pool.connect()
      try {
        await cliente.query('begin')
        // O volume sem montar as FKs: só dentro desta transação, que termina em `rollback`.
        await cliente.query('set local session_replication_role = replica')
        const artefatos = await cliente.query(
          `insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, origem_id, criado_por)
           select escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo || '{"adaptacao": {"tipos": ["fonte_ampliada"]}}'::jsonb, case when n % 400 = 0 then id else gen_random_uuid() end, criado_por from artefato, generate_series(1, 4000) as n where id = $1`,
          [originalId],
        )
        const aplicacoes = await cliente.query(
          `insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, estado, aplicada_por, encerrada_em)
           select escola_id, ano_letivo_id, turma_id, id, false, 'encerrada', criado_por, now() from artefato where escola_id = $1`,
          [escola.escolaId],
        )
        // O volume só prova se existe: sem o artefato original, o primeiro `insert` gravaria zero e o empate voltaria calado.
        expect([artefatos.rowCount, (aplicacoes.rowCount ?? 0) > 4000]).toEqual([4000, true])
        for (const tabela of ['artefato', 'atividade_aplicada']) await cliente.query(`analyze ${tabela}`)
        await cliente.query('set local enable_seqscan = off')

        const consulta = runInContext(contexto(escola.escolaId, escola.anoLetivoId, escola.professora), () => new CorrecaoDoGabaritoRepository(bancada.banco).consultaDasAplicacoes(originalId))
        const { sql: texto, params } = consulta.toSQL()
        const { rows } = await cliente.query<{ 'QUERY PLAN': Array<{ Plan: Record<string, unknown> }> }>(`explain (format json) ${texto}`, params as unknown[])
        const nos: Array<Record<string, unknown>> = []
        const andar = (no: Record<string, unknown> | undefined): void => {
          if (no === undefined) return
          nos.push(no)
          for (const filho of (no['Plans'] as Array<Record<string, unknown>> | undefined) ?? []) andar(filho)
        }
        andar(rows[0]?.['QUERY PLAN'][0]?.Plan)
        const resumo = nos.map((no) => `${String(no['Node Type'])} ${String(no['Relation Name'] ?? '-')} ${String(no['Index Name'] ?? '-')} ${String(no['Index Cond'] ?? '')}`).join(' > ')
        const indices = nos.map((no) => String(no['Index Name'] ?? ''))
        const condicaoDe = (indice: string) => String(nos.find((no) => no['Index Name'] === indice)?.['Index Cond'])
        // O ramo do id desce pela chave primária (o id é UUID), com a escola no filtro de quem lê a linha; os dois índices compostos começam pela escola (regra 80, item 8).
        expect(indices, resumo).toContain('artefato_pkey')
        expect(condicaoDe('artefato_pkey'), resumo).toBe(`(id = '${originalId}'::uuid)`)
        expect(String(nos.find((no) => no['Relation Name'] === 'artefato')?.['Filter']), resumo).toContain(`(escola_id = '${escola.escolaId}'::uuid) AND (ano_letivo_id = '${escola.anoLetivoId}'::uuid)`)
        for (const indice of ['artefato_origem_idx', 'atividade_aplicada_artefato_idx']) {
          expect(indices, resumo).toContain(indice)
          expect(condicaoDe(indice).startsWith(`((escola_id = '${escola.escolaId}'::uuid) AND `), resumo).toBe(true)
        }
        expect(nos.filter((no) => no['Node Type'] === 'Seq Scan'), resumo).toEqual([])
      } finally {
        await cliente.query('rollback')
        cliente.release()
      }
    })
  })

  describe('a medida', () => {
    /**
     * O pior caso que o produto aceita para a correção síncrona (Tech Spec, seções 7c e 10): a atividade de 20 questões aplicada em 30 turmas de 45 alunos, todas respondidas, com o lote aprovado (a correção cria um
     * recorrigido em cada uma). **O tempo é impresso, sem asserção**: acima de 2 s a correção vai para a fila (§10).
     */
    it('30 aplicações de 45 alunos e 20 questões, todas aprovadas: as 30 são recorrigidas, e a duração é impressa', async () => {
      const escola = await montarEscolaComAssistente(api, bancada)
      const { escolaId, anoLetivoId, professora } = escola
      const gabarito = Array.from({ length: 20 }, (_, indice) => indice % 4)
      const artefatoId = await criarAtividade(bancada, escola, { conteudo: conteudoDeTeste(escola.materialId, 'Lista sintética da medida', gabarito) })
      const novas = await sql<{ id: string }>(`insert into turma (escola_id, ano_letivo_id, serie_id, nome) select $1, $2, $3, 'Medida ' || n from generate_series(1, 29) as n returning id`, [escolaId, anoLetivoId, escola.serieId])
      const aplicacoes: string[] = []
      for (const turmaId of [escola.turma, ...novas.map((turma) => turma.id)]) {
        const [aplicacao] = await sql<{ id: string }>('insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, aplicada_por) values ($1, $2, $3, $4, false, $5) returning id', [escolaId, anoLetivoId, turmaId, artefatoId, professora.usuarioId])
        const id = aplicacao?.id ?? ''
        aplicacoes.push(id)
        const alunos = (await sql<{ id: string }>(`insert into usuario (escola_id, papel, nome) select $1, 'aluno', 'Aluno sintético da medida' from generate_series(1, 45) returning id`, [escolaId])).map((aluno) => aluno.id)
        await sql(`insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, criado_por, decidido_em) select $1, $2, aluno, $3, 'aluno', 'confirmado', $4, now() from unnest($5::uuid[]) as aluno`, [escolaId, anoLetivoId, turmaId, escola.coordenacao.usuarioId, alunos])
        await sql(`insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, enviada_em, envio) select $1, $2, $3, aluno, now(), 'aluno' from unnest($4::uuid[]) as aluno`, [escolaId, anoLetivoId, id, alunos])
        await sql(`insert into resposta_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, questao, alternativa) select $1, $2, $3, aluno, questao, (posicao + questao) % 4 from unnest($4::uuid[]) with ordinality as alunos(aluno, posicao), generate_series(1, 20) as questao`, [escolaId, anoLetivoId, id, alunos])
        await sql(`update atividade_aplicada set estado = 'encerrada', encerrada_em = now() where id = $1`, [id])
        await runInContext(contexto(escolaId, anoLetivoId, professora), () => bancada.banco.transaction(async (tx) => corrigirLote(tx, await new CorrecaoDoGabaritoRepository(tx).lock(id, 'update'), async () => false)))
      }
      // A aprovação direta, com o registro da validação que o banco exige (D56): o apresentado não é lido pela correção.
      await sql(
        `with validacoes as (insert into validacao_do_lote (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, apresentado, aberto, confirmada_por)
           select escola_id, ano_letivo_id, id, atividade_aplicada_id, '{"resumo": {}, "destaques": []}', '[]', $2 from entrega where escola_id = $1 and tipo = 'lote_de_correcao' returning entrega_id)
         update entrega set estado = 'aprovada', decidida_por = $2, decidida_em = now() where id in (select entrega_id from validacoes)`,
        [escolaId, professora.usuarioId],
      )
      expect(await sql('select count(*)::int as total from entrega e join correcao c on c.entrega_id = e.id where e.escola_id = $1 and e.estado = $2', [escolaId, 'aprovada'])).toEqual([{ total: 30 * 45 }])

      const inicio = performance.now()
      const resposta = await corrigido(professora, aplicacoes[0] ?? '', 2, 2)
      const duracaoMs = Math.round(performance.now() - inicio)
      process.stdout.write(`medida da correção do gabarito: 30 aplicações de 45 alunos e 20 questões em ${String(duracaoMs)} ms\n`)

      expect(resposta.aplicacoes.map((aplicacao) => aplicacao.resultado)).toEqual(Array.from({ length: 30 }, () => 'recorrigida'))
      expect(await sql(`select count(*)::int as total from entrega where escola_id = $1 and estado = 'pendente' and substitui_id is not null`, [escolaId])).toEqual([{ total: 30 }])
    }, 120_000)
  })
})
