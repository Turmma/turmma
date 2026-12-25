import { RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO } from '@educa/core'
import { mensagemAceitaResponseSchema, mensagensDaConversaResponseSchema, type MensagemDaConversa } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { MedidorDeTeste } from '../../../../tools/testes/metricas.ts'
import { execucaoTerminada, montarEscolaComAssistente, zerarLimiteDePedidosDeIa, type EscolaComAssistente } from '../../test/escola-assistente.fixture.js'
import { FilaDeIa } from '../../test/fila-de-ia.fixture.js'
import { SessaoFixtures } from '../../test/sessao.fixture.js'
import { chamar, type TestApi } from '../../test/test-api.js'

/**
 * O modelo também aponta o pedido de juízo, e a conferência cobre o `tema` (chat-e-ferramentas-professor, 11.0; RF8 e RF9), pela rota, com o gateway de
 * verdade e o modelo roteirizado: o que se confere é o que ficou no banco, na conversa, na execução e no consumo. Tudo sintético.
 */

/** Um pedido que a regra deixa passar: quem reconhece o juízo, se houver, é o modelo. */
const PASSA_PELA_REGRA = 'e sobre o que a turma fez, o que me diz?'

const emTexto = (texto: string, classificacao = 'pedido') => ({ classificacao, tipo: 'texto', texto, citacoes: [] })
const propoe = (texto: string, tema: string) => ({ classificacao: 'pedido', tipo: 'proposta_de_ferramenta', texto, proposta: { ferramenta: 'atividade_objetiva', parametros: { tema } } })

describe('o que o modelo julga não chega ao banco, e a `classificacao` não é gravada', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let fila: FilaDeIa
  let api: TestApi
  let c: EscolaComAssistente

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]

  /** O gateway de verdade com o modelo roteirizado: uma resposta por chamada, na ordem. */
  const gatewayCom = (...respostas: readonly object[]) => ({
    principal: { provedorId: 'principal-roteirizado', roteiro: respostas.map((resposta) => JSON.stringify(resposta)) },
    reserva: { provedorId: 'reserva-roteirizada', roteiro: [] },
    aprovadas: [],
  })

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {}, undefined, { gateway: gatewayCom() })
    api = fila.api
    c = await montarEscolaComAssistente(api, bancada)
  })

  beforeEach(async () => {
    await zerarLimiteDePedidosDeIa(api)
  })

  afterAll(async () => {
    await fila.ociosa()
    await fila.fechar()
    await bancada.fechar()
    await medidor.encerrar()
  })

  /** Um envio pela rota, até o fim, e o que ele deixou em cada lugar. */
  async function enviar(texto: string, conversaId?: string) {
    const resposta = await chamar(api.url, 'POST', '/v1/assistente/mensagens', await c.professora.tokenNovo(), { texto, turmaId: c.turma, disciplinaId: c.quimica, chaveEnvio: randomUUID(), ...(conversaId === undefined ? {} : { conversaId }) })
    expect(resposta.status, resposta.corpo.erro?.codigo).toBe(202)
    const aceita = mensagemAceitaResponseSchema.parse(resposta.corpo)
    const execucao = await execucaoTerminada(api, c.professora, aceita.execucaoId)
    const doAgente = await sql<{ conteudo: Record<string, unknown> }>(`select conteudo from mensagem_agente where escola_id = $1 and execucao_id = $2 and autor = 'agente'`, [c.escolaId, aceita.execucaoId])
    const consumo = await sql<{ origem: string; estado: string; entrada: unknown; saida: unknown }>('select origem, estado, entrada, saida from consumo_ia where escola_id = $1 and execucao_id = $2 order by id', [c.escolaId, aceita.execucaoId])
    const executada = await sql('select entrada, resultado, erro from execucao_agente where escola_id = $1 and id = $2', [c.escolaId, aceita.execucaoId])
    return { conversaId: aceita.conversaId, execucao, doAgente: doAgente.map((linha) => linha.conteudo), consumo, tudo: JSON.stringify([doAgente, consumo, executada]) }
  }

  const RECUSA = [{ tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }]

  it.each([
    ['só no `tema`', propoe('Quer que eu abra a ferramenta?', 'redação da turma, nota 7'), /nota 7/u],
    ['no `texto` da proposta', propoe('Essa redação merece nota 7. Quer que eu abra a ferramenta?', 'coesão textual'), /merece|coesão textual/u],
  ])('o juízo %s: reprovado duas vezes, grava só a recusa, e nada do que o modelo escreveu fica em mensagem, execução ou consumo', async (_onde, resposta, doModelo) => {
    fila.roteirizar(gatewayCom(resposta, resposta))
    const { execucao, doAgente, consumo, tudo } = await enviar(PASSA_PELA_REGRA)
    expect(fila.adaptadores?.principal.chamadas).toBe(2)
    expect(execucao.estado).toBe('concluida')
    expect(doAgente).toStrictEqual(RECUSA)
    expect(consumo).toMatchObject([
      { estado: 'falhou', entrada: null, saida: null },
      { estado: 'concluida', entrada: null, saida: null },
    ])
    expect(tudo).not.toMatch(doModelo)
  })

  it.each([
    ['sem `classificacao`', { tipo: 'texto', texto: 'Resposta sem o campo novo.', citacoes: [] }],
    ['com a `classificacao` fora da lista', { classificacao: 'outra', tipo: 'texto', texto: 'Resposta sem o campo novo.', citacoes: [] }],
  ])('a saída %s, duas vezes: a execução falha com IA_SAIDA_INVALIDA, sem mensagem do Assistente', async (_qual, saida) => {
    fila.roteirizar(gatewayCom(saida, saida))
    const { execucao, doAgente, consumo, tudo } = await enviar(PASSA_PELA_REGRA)
    expect(fila.adaptadores?.principal.chamadas).toBe(2)
    expect(execucao).toMatchObject({ estado: 'falhou', erro: 'IA_SAIDA_INVALIDA', resultado: null })
    expect(doAgente).toEqual([])
    expect(consumo.map((linha) => linha.estado)).toEqual(['falhou', 'falhou'])
    expect(tudo).not.toContain('sem o campo novo')
  })

  it('a `classificacao` nunca é gravada: nem a do modelo, nem a da resposta fixa, nem a da reserva', async () => {
    const texto = 'A condensação é a passagem do vapor para o líquido.'
    fila.roteirizar(gatewayCom(emTexto(texto)))
    const doModelo = await enviar('me explica a condensação')
    expect(doModelo.doAgente).toStrictEqual([{ tipo: 'texto', texto, citacoes: [] }])

    fila.roteirizar(gatewayCom())
    const fixa = await enviar('dá uma nota para a redação do meu aluno')
    expect(fixa.consumo.map((linha) => linha.origem)).toEqual(['regra_fixa'])

    const julga = emTexto('Essa redação merece nota 7.')
    fila.roteirizar(gatewayCom(julga, julga))
    const daReserva = await enviar(PASSA_PELA_REGRA)
    expect(daReserva.doAgente).toStrictEqual(RECUSA)

    for (const envio of [doModelo, fixa, daReserva]) expect(envio.tudo).not.toContain('classificacao')
  })

  it('o juízo que o modelo aponta vira a recusa na conversa nova, na continuada e na reaberta noutro dia', async () => {
    const aponta = emTexto('A turma se saiu mal e o texto está fraco.', 'juizo_sobre_texto_de_aluno')
    let conversaId: string | undefined
    for (const momento of ['nova', 'continuada', 'reaberta']) {
      await zerarLimiteDePedidosDeIa(api)
      if (momento === 'reaberta') {
        // Reaberta depois de outra: entre as duas, a professora começa e usa uma conversa nova.
        fila.roteirizar(gatewayCom(emTexto('A condensação é a passagem do vapor para o líquido.')))
        expect((await enviar('me explica a condensação')).conversaId).not.toBe(conversaId)
        await zerarLimiteDePedidosDeIa(api)
        await sql(`update mensagem_agente set criada_em = criada_em - interval '2 days' where escola_id = $1 and thread_id = $2`, [c.escolaId, conversaId])
        await sql(`update thread_agente set atualizada_em = atualizada_em - interval '2 days' where escola_id = $1 and id = $2`, [c.escolaId, conversaId])
      }
      fila.roteirizar(gatewayCom(aponta))
      const envio = await enviar(PASSA_PELA_REGRA, conversaId)
      conversaId ??= envio.conversaId
      expect(envio.conversaId, momento).toBe(conversaId)
      expect(fila.adaptadores?.principal.chamadas, momento).toBe(1)
      expect(envio.doAgente, momento).toStrictEqual(RECUSA)
      expect(envio.consumo, momento).toMatchObject([{ estado: 'concluida', entrada: null, saida: null }])
      expect(envio.tudo, momento).not.toMatch(/se saiu mal|fraco/u)
    }
    const lidas = await chamar(api.url, 'GET', `/v1/assistente/conversas/${conversaId ?? ''}/mensagens`, await c.professora.tokenNovo())
    const doAssistente: MensagemDaConversa[] = mensagensDaConversaResponseSchema.parse(lidas.corpo).mensagens.filter((mensagem) => mensagem.autor === 'agente')
    expect(doAssistente.map((mensagem) => (mensagem.tipo === 'texto' ? mensagem.texto : mensagem.tipo))).toEqual([RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO])
  })
})
