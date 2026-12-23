import { ExpurgoDaEscolaRepository, LOTE_DO_EXPURGO, runInContext } from '@educa/core'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../tools/testes/metricas.ts'
import { montarEscolaComAssistente, zerarLimiteDePedidosDeIa, type EscolaComAssistente } from './escola-assistente.fixture.js'
import { FilaDeIa } from './fila-de-ia.fixture.js'
import { SessaoFixtures } from './sessao.fixture.js'
import { chamar, type RespostaHttp, type TestApi } from './test-api.js'
import { esperarNaTrava } from './write-block-trigger.js'

/**
 * O expurgo noturno da escola contra o envio ao Assistente (chat-e-ferramentas-professor, 13.0; `cenarios.md` §2), com a API
 * montada pelo `AppModule` e o repository do expurgo que o worker usa. O que o expurgo apaga está em
 * `apps/worker/test/expurgo-da-escola.int.test.ts`.
 */
describe('expurgo × envio da conversa do professor', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let fila: FilaDeIa
  let api: TestApi
  let escola: EscolaComAssistente

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {})
    api = fila.api
    escola = await montarEscolaComAssistente(api, bancada)
    await zerarLimiteDePedidosDeIa(api)
  })

  afterAll(async () => {
    await fila.ociosa()
    await fila.fechar()
    await bancada.fechar()
    await medidor.encerrar()
  })

  it('o expurgo segura a thread vazia e vencida: o envio que chega espera e sai NAO_ENCONTRADO, sem execução nem erro de FK', async () => {
    const { rows } = await bancada.pool.query<{ id: string }>(
      `insert into thread_agente (escola_id, ano_letivo_id, usuario_id, agente, criada_em) values ($1, $2, $3, 'assistente_de_ensino', now() - interval '13 months') returning id`,
      [escola.escolaId, escola.anoLetivoId, escola.professora.usuarioId],
    )
    const conversaId = rows[0]?.id ?? ''
    const execucoes = async (): Promise<number> => (await bancada.pool.query('select 1 from execucao_agente where escola_id = $1', [escola.escolaId])).rowCount ?? 0
    const antes = await execucoes()
    const token = await escola.professora.tokenNovo()
    let envio: Promise<RespostaHttp> | undefined
    let desfecho: string | undefined

    const lote = await runInContext({ requisicaoId: randomUUID(), escolaId: escola.escolaId }, () =>
      new ExpurgoDaEscolaRepository(bancada.banco).expurgarLote('thread_agente', { agora: new Date(), meses: 12, fuso: 'America/Sao_Paulo' }, LOTE_DO_EXPURGO, async () => {
        envio = chamar(api.url, 'POST', '/v1/assistente/mensagens', token, { texto: 'o que é mol?', turmaId: escola.turma, disciplinaId: escola.quimica, chaveEnvio: randomUUID(), conversaId })
        // O envio passa pela primeira conferência (a thread ainda existe) e para numa trava; só então o expurgo confirma.
        desfecho = await Promise.race([esperarNaTrava(bancada.pool, '%_agente"%').then(() => 'o envio esperou na trava'), envio.then(() => 'o envio passou')])
      }),
    )

    expect(desfecho).toBe('o envio esperou na trava')
    expect(lote).toEqual({ linhas: 1, cheio: false })
    expect(await envio).toMatchObject({ status: 404, corpo: { erro: { codigo: 'NAO_ENCONTRADO' } } })
    expect(await execucoes()).toBe(antes)
  })
})
