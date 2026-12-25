import { citacaoSchema, parametrosDeFerramentaSchema, TITULO_PADRAO_DA_CONVERSA } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'
import { MedidorDeTeste } from '../../../tools/testes/metricas.ts'
import { blocoDoRunbook } from './bloco-do-runbook.js'
import { dispararExecucao, execucaoTerminada, montarAnoAnterior, montarEscolaComAssistente, type EscolaComAssistente } from './escola-assistente.fixture.js'
import { FilaDeIa } from './fila-de-ia.fixture.js'
import { SessaoFixtures, type TestSessao } from './sessao.fixture.js'
import type { TestApi } from './test-api.js'

/**
 * Voltar o código depois da F7 (chat-e-ferramentas-professor, 2.0; Tech Spec §7c): roda os blocos de SQL que a pessoa de plantão copia do `docs/runbook.md`. As conversas nascem pelas rotas de hoje, e o que se confere depois
 * são **o esquema e as consultas de antes da F7**, fixados aqui. Tudo sintético.
 *
 * **Atenção: os blocos agem sobre o banco de teste inteiro**, como em produção agiriam sobre todas as escolas: apagam as conversas apagadas e juntam as de cada pessoa. A integração corre um arquivo por vez
 * (`fileParallelism: false`), e o índice único que o bloco recria sai no `afterAll`, mesmo com falha no meio.
 */

/** O conteúdo de cada mensagem como o código de antes da F7 o lê. */
const conteudoDeAntesSchema = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('texto'), texto: z.string().min(1).max(8000), citacoes: z.array(citacaoSchema).optional() }),
  z.strictObject({
    tipo: z.literal('proposta_de_ferramenta'),
    texto: z.string().min(1).max(1000),
    proposta: z.discriminatedUnion('ferramenta', [
      z.strictObject({ ferramenta: z.enum(['atividade_objetiva', 'plano_de_aula']), parametros: parametrosDeFerramentaSchema }),
      z.strictObject({ ferramenta: z.literal('rubrica'), parametros: z.strictObject({ turmaId: z.uuid(), disciplinaId: z.uuid() }) }),
    ]),
  }),
])

/** A thread do professor e as mensagens dele, como o repositório de antes da F7 as consultava. */
const THREAD_DE_ANTES = `select id from thread_agente where escola_id = $1 and ano_letivo_id = $2 and usuario_id = $3 and agente = 'assistente_de_ensino'`
const MENSAGENS_DE_ANTES = `select m.thread_id, m.autor, m.conteudo from mensagem_agente m
  join thread_agente t on t.escola_id = m.escola_id and t.ano_letivo_id = m.ano_letivo_id and t.id = m.thread_id
 where m.escola_id = $1 and m.ano_letivo_id = $2 and t.usuario_id = $3 and t.agente = 'assistente_de_ensino'
 order by m.id desc limit 50`
/** O `garantirThread` de antes: sem `titulo`, e é o índice único que decide. */
const NASCER_DE_ANTES = `insert into thread_agente (escola_id, ano_letivo_id, usuario_id, agente) values ($1, $2, $3, 'assistente_de_ensino') on conflict do nothing returning id, titulo`

const INDICE = 'thread_agente_uma_por_pessoa'

/** Texto colado que cita o plano de aula: o Assistente propõe a ferramenta **sem `tema`** (9.0), que o código de antes não lê. */
const PLANO_COLADO = 'Plano de aula:\na importância da água limpa para a saúde das pessoas que vivem na cidade grande'
const PROPOSTA_DO_PLANO_SEM_TEMA = 'Quer que eu abra a ferramenta Plano de aula? Não leio texto colado na conversa: escreva o tema no cartão.'

describe('voltar o código depois da F7', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let fila: FilaDeIa
  let api: TestApi

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]
  const restantes = async (): Promise<number> => Number((await sql<{ count: string }>(blocoDoRunbook('confere-a-volta-da-f7')))[0]?.count)
  const semOIndice = () => sql(`drop index if exists ${INDICE}`)

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {})
    api = fila.api
  })

  beforeEach(semOIndice)

  afterAll(async () => {
    try {
      await fila.ociosa()
    } finally {
      await semOIndice()
      await fila.fechar()
      await bancada.fechar()
      await medidor.encerrar()
    }
  })

  /** Um pedido pela rota de hoje, até a resposta gravada. Devolve a conversa em que ele entrou. */
  async function pedir(c: EscolaComAssistente, quem: TestSessao, texto: string, extra: Record<string, unknown> = {}): Promise<string> {
    const execucaoId = await dispararExecucao(api, quem, '/v1/assistente/mensagens', { texto, turmaId: c.turma, disciplinaId: c.quimica, chaveEnvio: randomUUID(), ...extra })
    expect(await execucaoTerminada(api, quem, execucaoId)).toMatchObject({ estado: 'concluida' })
    return (await sql<{ thread_id: string }>(`select thread_id from mensagem_agente where execucao_id = $1 and autor = 'usuario'`, [execucaoId]))[0]?.thread_id ?? ''
  }

  /** Um cartão de atividade da professora, até o artefato gravado. Devolve a execução dele. */
  async function cartao(c: EscolaComAssistente, extra: Record<string, unknown> = {}): Promise<string> {
    const execucaoId = await dispararExecucao(api, c.professora, '/v1/ferramentas/atividade_objetiva/gerar', { turmaId: c.turma, disciplinaId: c.quimica, tema: 'reagente limitante', chaveEnvio: randomUUID(), ...extra })
    expect(await execucaoTerminada(api, c.professora, execucaoId)).toMatchObject({ estado: 'concluida' })
    return execucaoId
  }

  /** Uma conversa gravada direto, com `atualizada_em` no passado; com `pergunta`, com uma mensagem. */
  async function conversaAntiga(c: EscolaComAssistente, usuarioId: string, anoLetivoId: string, pergunta?: { turmaId: string; texto: string }, agente = 'assistente_de_ensino'): Promise<string> {
    const [thread] = await sql<{ id: string }>(
      `insert into thread_agente (escola_id, ano_letivo_id, usuario_id, agente, criada_em, atualizada_em) values ($1, $2, $3, $4, now() - interval '30 days', now() - interval '20 days') returning id`,
      [c.escolaId, anoLetivoId, usuarioId, agente],
    )
    if (pergunta !== undefined) await mensagemDeAntes(c, usuarioId, anoLetivoId, thread?.id ?? '', pergunta)
    return thread?.id ?? ''
  }

  async function execucaoDeAntes(c: EscolaComAssistente, usuarioId: string, anoLetivoId: string): Promise<string> {
    const [execucao] = await sql<{ id: string }>(
      `insert into execucao_agente (escola_id, ano_letivo_id, funcao, tarefa, solicitada_por, chave_envio, entrada) values ($1, $2, 'conversa_e_ferramentas', 'propor_ferramenta', $3, $4, '{"tarefa":"propor_ferramenta"}') returning id`,
      [c.escolaId, anoLetivoId, usuarioId, randomUUID()],
    )
    return execucao?.id ?? ''
  }

  /** A pergunta como o código de antes a gravava: a execução e a mensagem, sem tocar na conversa. */
  async function mensagemDeAntes(c: EscolaComAssistente, usuarioId: string, anoLetivoId: string, threadId: string, { turmaId, texto }: { turmaId: string; texto: string }): Promise<void> {
    await sql(
      `insert into mensagem_agente (escola_id, ano_letivo_id, thread_id, execucao_id, autor, conteudo, turma_id, disciplina_id) values ($1, $2, $3, $4, 'usuario', jsonb_build_object('tipo', 'texto', 'texto', $5::text), $6, $7)`,
      [c.escolaId, anoLetivoId, threadId, await execucaoDeAntes(c, usuarioId, anoLetivoId), texto, turmaId, c.quimica],
    )
  }

  /**
   * Três conversas da professora no ano (uma apagada, e a **primeira** continuada por último, que é a mais recente), uma dela com outro agente, mais antiga, uma da colega (com o cartão da rubrica e a proposta sem `tema`) com uma vazia mais antiga, e uma da professora no ano anterior.
   */
  async function montar() {
    const c = await montarEscolaComAssistente(api, bancada)
    const primeira = await pedir(c, c.professora, 'o que é mol?')
    await pedir(c, c.professora, 'monta uma atividade de estequiometria')
    const apagada = await pedir(c, c.professora, 'o que é o reagente limitante?')
    // O material que um cartão criou dentro dela: a lista o conta, e ele sai com a conversa.
    await cartao(c, { conversaId: apagada })
    await sql('update thread_agente set apagada_em = now() where id = $1', [apagada])
    await pedir(c, c.professora, 'e a massa molar?', { conversaId: primeira })
    // Um cartão na conversa que fica e outro sem conversa: a volta troca a linha do primeiro e tira a conversa do pedido dele.
    const comConversa = await cartao(c, { conversaId: primeira })
    const semConversa = await cartao(c)
    const daColega = await pedir(c, c.colega, 'o que é mol?', { turmaId: c.outraTurma })
    await pedir(c, c.colega, 'monta uma rubrica de redação', { turmaId: c.outraTurma, conversaId: daColega })
    await pedir(c, c.colega, PLANO_COLADO, { turmaId: c.outraTurma, conversaId: daColega })
    const vazia = await conversaAntiga(c, c.colega.usuarioId, c.anoLetivoId)
    const deOutroAgente = await conversaAntiga(c, c.professora.usuarioId, c.anoLetivoId, { turmaId: c.turma, texto: 'a pergunta a outro agente' }, 'analista_de_desempenho_escolar')
    const anterior = await montarAnoAnterior(bancada, c)
    const de2025 = await conversaAntiga(c, c.professora.usuarioId, anterior.anoLetivoId, { turmaId: anterior.turmaId, texto: 'a pergunta de 2025' })
    return { c, primeira, apagada, daColega, vazia, deOutroAgente, anterior, de2025, comConversa, semConversa }
  }

  const doAno = (c: EscolaComAssistente, usuarioId: string, anoLetivoId = c.anoLetivoId) => [c.escolaId, anoLetivoId, usuarioId]
  const threadsDeAntes = async (valores: unknown[]) => (await sql<{ id: string }>(THREAD_DE_ANTES, valores)).map((linha) => linha.id)
  const mensagensDeAntes = async (valores: unknown[]) =>
    (await sql<{ thread_id: string; autor: string; conteudo: unknown }>(MENSAGENS_DE_ANTES, valores)).toReversed().map((linha) => ({ thread: linha.thread_id, autor: linha.autor, ...conteudoDeAntesSchema.parse(linha.conteudo) }))
  const textosDela = async (valores: unknown[]) => (await mensagensDeAntes(valores)).filter((mensagem) => mensagem.autor === 'usuario').map((mensagem) => mensagem.texto)

  it('a lista conta por escola; o bloco apaga a apagada e junta o resto numa conversa por pessoa, na mais recente, e o código de antes lê e grava', async () => {
    const { c, primeira, apagada, daColega, deOutroAgente, anterior, de2025, comConversa, semConversa } = await montar()
    const entradaDa = async (execucaoId: string) => (await sql<{ entrada: unknown }>('select entrada from execucao_agente where id = $1', [execucaoId]))[0]?.entrada
    const pedidoDoCartao = { tarefa: 'gerar_atividade_objetiva', parametros: { turmaId: c.turma, disciplinaId: c.quimica, tema: 'reagente limitante' } }
    expect(await entradaDa(comConversa)).toStrictEqual({ ...pedidoDoCartao, conversaId: primeira })
    const lista = async () => (await sql<{ escola_id: string; conversas: string; apagadas: string; artefatos_na_conversa: string }>(blocoDoRunbook('volta-da-f7: lista'))).filter((linha) => linha.escola_id === c.escolaId)
    expect(await lista()).toEqual([{ escola_id: c.escolaId, conversas: '7', apagadas: '1', artefatos_na_conversa: '2' }])
    expect(await restantes()).toBeGreaterThan(0)
    const ultimaDaColega = async () => (await sql<{ conteudo: unknown }>(`select conteudo from mensagem_agente where thread_id = $1 order by id desc limit 1`, [daColega]))[0]?.conteudo
    expect(await ultimaDaColega()).toStrictEqual({ tipo: 'proposta_de_ferramenta', texto: PROPOSTA_DO_PLANO_SEM_TEMA, proposta: { ferramenta: 'plano_de_aula', parametros: { turmaId: c.outraTurma, disciplinaId: c.quimica } } })

    await sql(blocoDoRunbook('volta-da-f7: bloco'))

    expect(await restantes()).toBe(0)
    expect(await lista()).toEqual([{ escola_id: c.escolaId, conversas: '4', apagadas: '0', artefatos_na_conversa: '0' }])
    expect(await sql('select 1 from mensagem_agente where thread_id = $1', [apagada])).toEqual([])
    // Uma conversa por pessoa no ano, a continuada por último, com tudo o que não foi apagado, na ordem em que foi escrito.
    expect(await threadsDeAntes(doAno(c, c.professora.usuarioId))).toEqual([primeira])
    const dela = await mensagensDeAntes(doAno(c, c.professora.usuarioId))
    expect(dela.map((mensagem) => mensagem.autor)).toEqual(['usuario', 'agente', 'usuario', 'agente', 'usuario', 'agente', 'agente'])
    // A linha do cartão vira o texto fixo, que o esquema de antes lê; o pedido dele perde só a conversa, e o outro fica como está.
    expect(dela.at(-1)).toStrictEqual({ thread: primeira, autor: 'agente', tipo: 'texto', texto: 'Aqui foi criado um material, que está em Criados.', citacoes: [] })
    expect(await entradaDa(comConversa)).toStrictEqual(pedidoDoCartao)
    expect(await entradaDa(semConversa)).toStrictEqual(pedidoDoCartao)
    expect(await textosDela(doAno(c, c.professora.usuarioId))).toEqual(['o que é mol?', 'monta uma atividade de estequiometria', 'e a massa molar?'])
    expect(dela.map((mensagem) => mensagem.tipo)).toContain('proposta_de_ferramenta')
    // A conversa com o outro agente não se junta a nada nem sai: as mensagens dela continuam nela.
    expect(await sql(`select conteudo ->> 'texto' as texto from mensagem_agente where thread_id = $1`, [deOutroAgente])).toEqual([{ texto: 'a pergunta a outro agente' }])
    // A da colega e a do ano anterior seguem delas, e a vazia saiu.
    expect(await threadsDeAntes(doAno(c, c.colega.usuarioId))).toEqual([daColega])
    expect(await textosDela(doAno(c, c.colega.usuarioId))).toEqual(['o que é mol?', 'monta uma rubrica de redação', PLANO_COLADO])
    // A proposta sem `tema` vira o texto dela; a da rubrica, que nunca o leva, e a que tem `tema` ficam propostas.
    const daColegaDepois = await mensagensDeAntes(doAno(c, c.colega.usuarioId))
    expect(daColegaDepois.at(-1)).toStrictEqual({ thread: daColega, autor: 'agente', tipo: 'texto', texto: PROPOSTA_DO_PLANO_SEM_TEMA, citacoes: [] })
    expect(daColegaDepois[3]).toMatchObject({ tipo: 'proposta_de_ferramenta', proposta: { ferramenta: 'rubrica', parametros: { turmaId: c.outraTurma, disciplinaId: c.quimica } } })
    expect(dela[3]).toMatchObject({ tipo: 'proposta_de_ferramenta', proposta: { ferramenta: 'atividade_objetiva', parametros: { tema: expect.any(String) } } })
    expect(await threadsDeAntes(doAno(c, c.professora.usuarioId, anterior.anoLetivoId))).toEqual([de2025])
    expect(await textosDela(doAno(c, c.professora.usuarioId, anterior.anoLetivoId))).toEqual(['a pergunta de 2025'])
    // O código de antes grava sem `titulo`: quem já tem conversa continua nela, e quem não tem ganha a sua.
    expect(await sql(NASCER_DE_ANTES, doAno(c, c.professora.usuarioId))).toEqual([])
    expect(await sql(NASCER_DE_ANTES, doAno(c, c.coordenacao.usuarioId))).toEqual([{ id: expect.any(String), titulo: TITULO_PADRAO_DA_CONVERSA }])
    // A conferência acusa também a apagada que sobrar sozinha, sem conversa a mais da mesma pessoa.
    await sql('update thread_agente set apagada_em = now() where id = $1', [daColega])
    expect(await restantes()).toBe(1)
    // E a segunda conversa da mesma pessoa, sem nenhuma apagada.
    await sql('update thread_agente set apagada_em = null where id = $1', [daColega])
    expect(await restantes()).toBe(0)
    await semOIndice()
    await conversaAntiga(c, c.colega.usuarioId, c.anoLetivoId)
    expect(await restantes()).toBe(1)
    await sql(blocoDoRunbook('volta-da-f7: bloco'))
    // E cada resto da conversa do cartão, sozinho: a linha do artefato e a conversa no pedido da execução.
    await sql(`update mensagem_agente set conteudo = '{"tipo":"artefato_gerado"}' where thread_id = $1 and autor = 'agente' and conteudo ->> 'texto' like 'Aqui foi criado%'`, [primeira])
    expect(await restantes()).toBe(1)
    await sql(`update mensagem_agente set conteudo = '{"tipo":"texto","texto":"x","citacoes":[]}' where conteudo ->> 'tipo' = 'artefato_gerado'`)
    expect(await restantes()).toBe(0)
    await sql(`update execucao_agente set entrada = entrada || jsonb_build_object('conversaId', $2::text) where id = $1`, [comConversa, primeira])
    expect(await restantes()).toBe(1)
    await sql(`update execucao_agente set entrada = entrada - 'conversaId' where id = $1`, [comConversa])
    expect(await restantes()).toBe(0)
    // E a proposta sem `tema` que sobrar sozinha.
    await sql(`update mensagem_agente set conteudo = '{"tipo":"proposta_de_ferramenta","texto":"x","proposta":{"ferramenta":"atividade_objetiva","parametros":{}}}' where thread_id = $1 and autor = 'agente' and conteudo ->> 'texto' = 'x'`, [primeira])
    expect(await restantes()).toBe(1)
  })

  it('o roll-forward tira o índice único e recalcula a `atualizada_em` pela última mensagem, ou pela criação da conversa sem mensagem', async () => {
    const { c, primeira } = await montar()
    await sql(blocoDoRunbook('volta-da-f7: bloco'))
    // No código de antes: uma pergunta a mais, sem tocar na conversa, e a thread de quem ainda não mandou nada.
    await sql(`update thread_agente set atualizada_em = now() - interval '10 days' where id = $1`, [primeira])
    await mensagemDeAntes(c, c.professora.usuarioId, c.anoLetivoId, primeira, { turmaId: c.turma, texto: 'escrita depois da volta' })
    const [semMensagem] = await sql<{ id: string }>(NASCER_DE_ANTES, doAno(c, c.coordenacao.usuarioId))
    await sql(`update thread_agente set atualizada_em = now() + interval '1 day' where id = $1`, [semMensagem?.id])

    await sql(blocoDoRunbook('volta-da-f7: roll-forward'))

    expect(await sql('select 1 from pg_indexes where indexname = $1', [INDICE])).toEqual([])
    const [continuada] = await sql<{ certa: boolean }>(
      `select atualizada_em = (select max(criada_em) from mensagem_agente where thread_id = $1) and atualizada_em > now() - interval '1 hour' as certa from thread_agente where id = $1`,
      [primeira],
    )
    expect(continuada?.certa).toBe(true)
    expect(await sql('select atualizada_em = criada_em as certa from thread_agente where id = $1', [semMensagem?.id])).toEqual([{ certa: true }])
    // Sem o índice, a mesma pessoa volta a abrir outra conversa.
    expect(await pedir(c, c.professora, 'o que é massa?')).not.toBe(primeira)
  })
})
