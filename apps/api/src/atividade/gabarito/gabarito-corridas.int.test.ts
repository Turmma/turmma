import { createPool, type DatabasePool } from '@educa/core'
import { gabaritoCorrigidoResponseSchema } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../../../tools/testes/integracao.setup.ts'
import { MedidorDeTeste } from '../../../../../tools/testes/metricas.ts'
import { aplicarAtividade, aprovarOLote, conteudoDeTeste, criarAtividade, encerrarAtividade, responderProva, rotasDaAtividade, type RotasDaAtividade } from '../../../test/atividade.fixture.js'
import { atividadeNasTresTurmas, montarTresTurmas, type TresTurmas } from '../../../test/gabarito.fixture.js'
import { SessaoFixtures, type TestSessao } from '../../../test/sessao.fixture.js'
import { subirApi, type RespostaHttp, type TestApi } from '../../../test/test-api.js'
import { aguardar, esperarNaTrava, WriteBlockTrigger } from '../../../test/write-block-trigger.js'

/**
 * As corridas da correção do gabarito (correcao-e-atencao, 6.0; `cenarios.md` §3), com a ordem forçada: um gatilho do banco de teste para uma escrita no meio da transação, e o outro lado é disparado com ela
 * parada. A ordem das travas é: artefato original, aplicações por id (encerradas `for update`, abertas `for share`), lote pendente, lote aprovado.
 */
describe('as corridas da correção do gabarito', () => {
  const bancada = new SessaoFixtures()
  let api: TestApi
  let rotas: RotasDaAtividade
  let a: TresTurmas
  /** O pool dos gatilhos e das conferências: cada gatilho armado segura uma conexão, e a bancada só tem duas. */
  let apoio: DatabasePool

  const sql = async <Row extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Row[]> => (await bancada.pool.query(texto, valores)).rows as Row[]
  const erro = (resposta: RespostaHttp) => ({ status: resposta.status, codigo: resposta.corpo.erro?.codigo })
  const OK = { status: 200, codigo: undefined }
  const corrigir = (sessao: TestSessao, id: string, questao: number, alternativa: number) => rotas.pedir(sessao, 'POST', `/v1/atividades-aplicadas/${id}/gabarito`, { questao, alternativa })
  const lotesDe = (aplicacaoId: string) => sql<{ id: string; estado: string; gabarito: number[] | null; substitui_id: string | null }>(`select id, estado, gabarito, substitui_id from entrega where atividade_aplicada_id = $1 and tipo = 'lote_de_correcao' order by id`, [aplicacaoId])
  const registrosDe = (artefatoId: string) => sql<{ questao: number; alternativa: number; anterior: number }>('select questao, alternativa, anterior from gabarito_corrigido where artefato_id = $1 order by id', [artefatoId])
  const paradaNoRegistro = (artefatoId: string) => new WriteBlockTrigger(apoio, { tabela: 'gabarito_corrigido', evento: 'insert', quando: `new.artefato_id = '${artefatoId}'` })
  /** A auditoria é a última escrita da correção: parada nela, todas as travas dela estão na mão e a recorreção já foi feita. */
  const paradaNaAuditoria = (artefatoId: string) => new WriteBlockTrigger(apoio, { tabela: 'auditoria', evento: 'insert', quando: `new.acao = 'gabarito.corrigido' and new.entidade_id = '${artefatoId}'` })

  /** O pedido em andamento, com a marca de que já respondeu. */
  function acompanhado(pedido: Promise<RespostaHttp>) {
    const marca = { respondeu: false, resposta: pedido }
    void pedido.finally(() => (marca.respondeu = true))
    return marca
  }

  /** Espera o segundo pedido ou responder, ou parar numa trava (`quantos` processos esperando, contando o que está parado no gatilho): sem prazo de relógio. */
  const respondeuOuEsperou = (pedido: { respondeu: boolean }, quantos = 2) =>
    aguardar(async () => {
      if (pedido.respondeu) return true
      const { rows } = await apoio.query<{ total: number }>(`select count(*)::int as total from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid() and wait_event_type = 'Lock'`)
      return (rows[0]?.total ?? 0) >= quantos
    }, 'o segundo pedido responder ou esperar a trava')

  beforeAll(async () => {
    apoio = createPool({ url: urlDoBancoDeTeste(), maximoConexoes: 5, timeoutConexaoMs: 5_000, timeoutConsultaMs: 30_000 }, () => undefined)
    api = await subirApi(new MedidorDeTeste().medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } })
    rotas = rotasDaAtividade(api)
    a = await montarTresTurmas(api, bancada)
  })

  afterAll(async () => {
    await api.app.close()
    await apoio.end()
    await bancada.fechar()
  })

  it('clique duplo: a segunda correção espera a primeira, relê o efetivo e responde `GABARITO_JA_E_ESTE`: uma linha só', async () => {
    const { escola } = a
    const { artefatoId, seteA } = await atividadeNasTresTurmas(rotas, bancada, a)
    const parada = paradaNoRegistro(artefatoId)
    await parada.armar()
    let primeira: Promise<RespostaHttp> | undefined
    let segunda: Promise<RespostaHttp> | undefined
    try {
      primeira = corrigir(escola.professora, seteA, 2, 2)
      await parada.esperarParadas()
      segunda = corrigir(escola.professora, seteA, 2, 2)
      // A segunda está numa leitura parada numa trava (a parada no gatilho é um `insert`); a consulta dela é lida aqui e conferida depois do efeito.
      await esperarNaTrava(apoio, 'select %')
      const { rows: esperando } = await apoio.query<{ query: string }>(`select query from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock' and query ilike 'select %'`)
      await parada.soltar()
      expect(erro(await primeira)).toEqual(OK)
      expect(erro(await segunda)).toEqual({ status: 409, codigo: 'GABARITO_JA_E_ESTE' })
      // Esperava no artefato, antes de ler o efetivo.
      expect(esperando.map((linha) => linha.query)).toEqual([expect.stringMatching(/^select "conteudo" from "artefato" .* for update$/) as unknown])
    } finally {
      await parada.desarmar()
      await Promise.allSettled([primeira, segunda])
    }
    expect(await registrosDe(artefatoId)).toEqual([{ questao: 2, alternativa: 2, anterior: 1 }])
  })

  it('duas correções de questões diferentes ao mesmo tempo, por turmas diferentes: as duas linhas, e o lote de cada turma fica com as duas no gabarito', async () => {
    const { escola, regente } = a
    const { artefatoId, seteA, seteB } = await atividadeNasTresTurmas(rotas, bancada, a)
    const parada = paradaNoRegistro(artefatoId)
    await parada.armar()
    let primeira: Promise<RespostaHttp> | undefined
    let segunda: Promise<RespostaHttp> | undefined
    try {
      primeira = corrigir(escola.professora, seteA, 2, 2)
      await parada.esperarParadas()
      segunda = corrigir(regente, seteB, 4, 0)
      await esperarNaTrava(apoio, 'select %')
      await parada.soltar()
      expect(erro(await primeira)).toEqual(OK)
      expect(erro(await segunda)).toEqual(OK)
    } finally {
      await parada.desarmar()
      await Promise.allSettled([primeira, segunda])
    }
    expect(await registrosDe(artefatoId)).toEqual([{ questao: 2, alternativa: 2, anterior: 1 }, { questao: 4, alternativa: 0, anterior: 3 }])
    for (const aplicacao of [seteA, seteB]) expect(await lotesDe(aplicacao)).toMatchObject([{ estado: 'pendente', gabarito: [0, 2, 2, 0, 0] }])
  })

  it('correção × encerrar, o encerrar primeiro: a correção espera a aplicação, a encontra encerrada, passa a travá-la `for update` e recorrige o lote que nasceu no gabarito antigo', async () => {
    const { escola, regente } = a
    const { artefatoId, seteA, seteC } = await atividadeNasTresTurmas(rotas, bancada, a)
    const noLote = new WriteBlockTrigger(apoio, { tabela: 'entrega', evento: 'insert', quando: `new.atividade_aplicada_id = '${seteC}'` })
    const naAuditoria = paradaNaAuditoria(artefatoId)
    let encerrar: Promise<RespostaHttp> | undefined
    let correcao: Promise<RespostaHttp> | undefined
    try {
      await noLote.armar()
      await naAuditoria.armar()
      encerrar = rotas.encerrar(regente, seteC)
      // O encerrar já leu o efetivo (o antigo) e está gravando o lote, com a aplicação travada.
      await noLote.esperarParadas()
      const emCurso = acompanhado(corrigir(escola.professora, seteA, 2, 2))
      correcao = emCurso.resposta
      await respondeuOuEsperou(emCurso)
      await noLote.soltar()
      expect(erro(await encerrar)).toEqual(OK)
      await naAuditoria.esperarParadas()
      // Com a correção parada, a aplicação que ela achou encerrada não se deixa ler em `for share`: a trava subiu para `for update`.
      await expect(apoio.query('select 1 from atividade_aplicada where id = $1 for share nowait', [seteC])).rejects.toMatchObject({ code: '55P03' })
      await naAuditoria.soltar()
      const resposta = await correcao
      expect(erro(resposta)).toEqual(OK)
      expect(gabaritoCorrigidoResponseSchema.parse(resposta.corpo).aplicacoes.find((aplicacao) => aplicacao.atividadeAplicadaId === seteC)?.resultado).toBe('recorrigida')
    } finally {
      await noLote.desarmar()
      await naAuditoria.desarmar()
      await Promise.allSettled([encerrar, correcao])
    }
    // Nunca um lote no gabarito antigo sem pendente que o substitua: o que nasceu no antigo foi recalculado no lugar.
    expect(await lotesDe(seteC)).toMatchObject([{ estado: 'pendente', gabarito: [0, 2, 2, 3, 0] }])
  })

  it('correção × encerrar, a correção primeiro: o encerrar espera a correção terminar, e o lote da turma nasce no efetivo', async () => {
    const { escola, regente } = a
    const { artefatoId, seteA, seteC } = await atividadeNasTresTurmas(rotas, bancada, a)
    const parada = paradaNaAuditoria(artefatoId)
    await parada.armar()
    let correcao: Promise<RespostaHttp> | undefined
    let encerrar: Promise<RespostaHttp> | undefined
    try {
      correcao = corrigir(escola.professora, seteA, 2, 2)
      await parada.esperarParadas()
      const emCurso = acompanhado(rotas.encerrar(regente, seteC))
      encerrar = emCurso.resposta
      await respondeuOuEsperou(emCurso)
      expect(emCurso.respondeu).toBe(false)
      // A aplicação já encerrada está travada `for update`: nem leitura em `for share` passa enquanto a correção corre.
      await expect(apoio.query('select 1 from atividade_aplicada where id = $1 for share nowait', [seteA])).rejects.toMatchObject({ code: '55P03' })
      await parada.soltar()
      expect(erro(await correcao)).toEqual(OK)
      expect(erro(await encerrar)).toEqual(OK)
    } finally {
      await parada.desarmar()
      await Promise.allSettled([correcao, encerrar])
    }
    expect(await lotesDe(seteC)).toMatchObject([{ estado: 'pendente', gabarito: [0, 2, 2, 3, 0] }])
  })

  it('dois "Corrigir de novo" ao mesmo tempo sobre o aprovado desatualizado: o segundo espera a aplicação, e nasce um pendente só', async () => {
    const { escola } = a
    const { seteA } = await atividadeNasTresTurmas(rotas, bancada, a)
    await aprovarOLote(rotas, escola.professora, seteA)
    expect(erro(await corrigir(escola.professora, seteA, 2, 2))).toEqual(OK)
    // Rejeitado o recorrigido, o aprovado fica desatualizado e a atividade oferece corrigir de novo.
    const recorrigido = (await lotesDe(seteA)).find((lote) => lote.estado === 'pendente')
    expect((await rotas.rejeitar(escola.professora, recorrigido?.id ?? '')).status).toBe(200)
    const aprovado = (await lotesDe(seteA)).find((lote) => lote.estado === 'aprovada')
    const parada = new WriteBlockTrigger(apoio, { tabela: 'entrega', evento: 'insert', quando: `new.atividade_aplicada_id = '${seteA}'` })
    await parada.armar()
    let primeiro: Promise<RespostaHttp> | undefined
    let segundo: Promise<RespostaHttp> | undefined
    try {
      primeiro = rotas.encerrar(escola.professora, seteA)
      await parada.esperarParadas()
      const emCurso = acompanhado(rotas.encerrar(escola.professora, seteA))
      segundo = emCurso.resposta
      await respondeuOuEsperou(emCurso)
      await parada.soltar()
      expect(erro(await primeiro)).toEqual(OK)
      expect(erro(await segundo)).toEqual(OK)
    } finally {
      await parada.desarmar()
      await Promise.allSettled([primeiro, segundo])
    }
    const lotes = await lotesDe(seteA)
    expect(lotes.map((lote) => lote.estado)).toEqual(['aprovada', 'rejeitada', 'pendente'])
    expect(lotes[2]).toMatchObject({ substitui_id: aprovado?.id, gabarito: [0, 2, 2, 3, 0] })
  })

  it('a resposta da prova aberta noutra turma não espera a correção: grava com a correção ainda parada', async () => {
    const { escola, regente } = a
    const artefatoId = await criarAtividade(bancada, escola, { conteudo: conteudoDeTeste(escola.materialId, `Lista sintética ${randomUUID()}`) })
    const encerrada = await aplicarAtividade(rotas, escola.professora, artefatoId, escola.turma)
    await responderProva(rotas, a.caio, encerrada, [0, 1, 2, 3, 1])
    await encerrarAtividade(rotas, escola.professora, encerrada)
    const aberta = await aplicarAtividade(rotas, regente, artefatoId, a.turmaD)
    await responderProva(rotas, a.gil, aberta, [], false)
    const parada = paradaNaAuditoria(artefatoId)
    await parada.armar()
    let correcao: Promise<RespostaHttp> | undefined
    let resposta: Promise<RespostaHttp> | undefined
    try {
      correcao = corrigir(escola.professora, encerrada, 2, 2)
      await parada.esperarParadas()
      const emCurso = acompanhado(rotas.responder(a.gil, aberta, 1, 0))
      resposta = emCurso.resposta
      await respondeuOuEsperou(emCurso)
      expect(emCurso.respondeu).toBe(true)
      expect((await resposta).status).toBe(200)
      expect(await sql('select alternativa from resposta_atividade where atividade_aplicada_id = $1 and aluno_id = $2', [aberta, a.gil.usuarioId])).toEqual([{ alternativa: 0 }])
      await parada.soltar()
      expect(erro(await correcao)).toEqual(OK)
    } finally {
      await parada.desarmar()
      await Promise.allSettled([correcao, resposta])
    }
  })
})
