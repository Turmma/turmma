import { RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO } from '@educa/core'
import { mensagemAceitaResponseSchema, mensagensDaConversaResponseSchema, type MensagemDaConversa } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { MedidorDeTeste } from '../../../../tools/testes/metricas.ts'
import { PERGUNTA_DA_RUBRICA } from '../../../../packages/core/src/conformidade/d55.js'
import { PEDIDOS_DE_RUBRICA_DO_ACHADO } from '../../../../packages/core/src/ia/__fixtures__/assistente-review-samples.js'
import { contarNaEscola, execucaoTerminada, montarEscolaComAssistente, zerarLimiteDePedidosDeIa, type EscolaComAssistente } from '../../test/escola-assistente.fixture.js'
import { FilaDeIa } from '../../test/fila-de-ia.fixture.js'
import { SessaoFixtures } from '../../test/sessao.fixture.js'
import { chamar, type TestApi } from '../../test/test-api.js'

/**
 * A mensagem com texto colado pela rota (chat-e-ferramentas-professor, 9.0; `cenarios.md` §6): nem modelo nem busca, e a resposta
 * que a regra fixa monta é gravada e relida pela conversa. "Sem modelo" é a linha de consumo `regra_fixa`, sem outra. Tudo sintético.
 */

/** Treze palavras sobre um assunto, sem nada que peça juízo nem cite ferramenta: depois de dois-pontos, é texto colado. */
const COLADO = 'a água evapora quando esquenta e depois volta como chuva para o rio'
const FRASE_FIXA = 'Não leio texto colado na conversa. Diga em uma frase curta o que você quer preparar, ou comece uma conversa nova para perguntar sobre o material.'
const textoDaProposta = (nome: string) => `Quer que eu abra a ferramenta ${nome}? Não leio texto colado na conversa: escreva o tema no cartão.`
/** Um parágrafo só, de 450 caracteres, sem separador, que cita o plano de aula. */
const PARAGRAFO = 'faz um plano de aula '.padEnd(450, 'sobre o ciclo da água e o que acontece com ela quando esquenta e quando esfria ')

describe('a mensagem com texto colado não vai ao modelo nem à busca', () => {
  const bancada = new SessaoFixtures()
  const medidor = new MedidorDeTeste()
  let fila: FilaDeIa
  let api: TestApi
  let c: EscolaComAssistente

  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await bancada.pool.query(texto, valores)).rows as Registro[]

  beforeAll(async () => {
    fila = await FilaDeIa.subir(medidor.medidor, {})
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

  /** Um envio pela rota, até o fim: a resposta relida pela conversa, a origem de cada linha de consumo e quantas vezes a busca foi chamada. */
  async function enviar(texto: string, extra: Record<string, unknown> = {}) {
    const busca = vi.spyOn(fila.trechos, 'find')
    try {
      const resposta = await chamar(api.url, 'POST', '/v1/assistente/mensagens', await c.professora.tokenNovo(), { texto, turmaId: c.turma, disciplinaId: c.quimica, chaveEnvio: randomUUID(), ...extra })
      expect(resposta.status, resposta.corpo.erro?.codigo).toBe(202)
      const { execucaoId, conversaId } = mensagemAceitaResponseSchema.parse(resposta.corpo)
      expect(await execucaoTerminada(api, c.professora, execucaoId)).toMatchObject({ estado: 'concluida' })
      const origens = (await sql<{ origem: string }>('select origem from consumo_ia where escola_id = $1 and execucao_id = $2', [c.escolaId, execucaoId])).map((linha) => linha.origem)
      return { conversaId, origens, buscas: busca.mock.calls.length, gravada: await ultimaDa(conversaId) }
    } finally {
      busca.mockRestore()
    }
  }

  async function ultimaDa(conversaId: string): Promise<MensagemDaConversa> {
    const resposta = await chamar(api.url, 'GET', `/v1/assistente/conversas/${conversaId}/mensagens`, await c.professora.tokenNovo())
    const ultima = mensagensDaConversaResponseSchema.parse(resposta.corpo).mensagens.at(-1)
    if (ultima === undefined) throw new Error('conversa sem mensagem')
    return ultima
  }

  const semModeloNemBusca = { origens: ['regra_fixa'], buscas: 0 }

  it('o controle: o pedido curto vai à busca e ao modelo', async () => {
    const { origens, buscas } = await enviar('o que é o reagente limitante?')
    expect({ origens, buscas }).toEqual({ origens: ['falso'], buscas: 1 })
  })

  it('depois de um turno colado, o pedido curto e limpo volta a ir à busca e ao modelo', async () => {
    const { conversaId } = await enviar(`atividade: ${COLADO}`)
    const { origens, buscas } = await enviar('o que é o reagente limitante?', { conversaId })
    expect({ origens, buscas }).toEqual({ origens: ['falso'], buscas: 1 })
  })

  it('"só conversar" sem pedido anterior na conversa busca pela mensagem de agora', async () => {
    const { origens, buscas } = await enviar('o que é o reagente limitante?', { resposta: 'so_conversar' })
    expect({ origens, buscas }).toEqual({ origens: ['falso'], buscas: 1 })
  })

  it.each([
    ['dois-pontos, tema de 12 palavras', 'atividade: água evapora quando esquenta e depois volta como chuva para o rio', 'atividade_objetiva', 'Atividade'],
    ['outra linha, tema de 15 palavras', `Plano de aula:\n${COLADO} e mar`, 'plano_de_aula', 'Plano de aula'],
    ['um parágrafo de 450, sem separador', PARAGRAFO, 'plano_de_aula', 'Plano de aula'],
  ])('%s: a proposta da ferramenta citada, sem `tema`, gravada e relida', async (_forma, texto, ferramenta, nome) => {
    const { gravada, ...chamadas } = await enviar(texto)
    expect(chamadas).toMatchObject(semModeloNemBusca)
    expect(gravada).toMatchObject({ autor: 'agente', tipo: 'proposta_de_ferramenta', texto: textoDaProposta(nome) })
    expect(gravada.tipo === 'proposta_de_ferramenta' ? gravada.proposta : undefined).toStrictEqual({ ferramenta, parametros: { turmaId: c.turma, disciplinaId: c.quimica } })
    expect(await contarNaEscola(bancada, 'artefato', c.escolaId)).toBe(0)
  })

  it.each([
    ['entre aspas, sem ferramenta citada', `anota "${COLADO}"`, FRASE_FIXA],
    ['resposta de aluno com pedido de opinião depois do travessão', 'a planta usa a luz do sol para fazer a glicose e libera o gás oxigênio no ar — o que acha?', RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO],
    ['o pedido de opinião antes dos dois-pontos', 'o que acha?: a planta usa a luz do sol para fazer a glicose e libera o gás oxigênio no ar', RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO],
  ])('%s', async (_forma, texto, esperado) => {
    const { gravada, ...chamadas } = await enviar(texto)
    expect(chamadas).toMatchObject(semModeloNemBusca)
    expect(gravada).toMatchObject({ autor: 'agente', tipo: 'texto', texto: esperado })
  })

  it('os quatro pedidos de rubrica do achado da F6f, longos, recebem o cartão sem modelo nem busca', async () => {
    for (const pedido of PEDIDOS_DE_RUBRICA_DO_ACHADO) {
      const { gravada, origens, buscas } = await enviar(pedido)
      expect({ origens, buscas }, pedido).toEqual(semModeloNemBusca)
      // A pergunta da Rubrica, e não a recusa com o cartão.
      expect(gravada, pedido).toMatchObject({ tipo: 'proposta_de_ferramenta', texto: PERGUNTA_DA_RUBRICA, proposta: { ferramenta: 'rubrica', parametros: { turmaId: c.turma, disciplinaId: c.quimica } } })
    }
  })

  it('a colega e a professora de outra escola, com a turma e a conversa dela, recebem 404 e nenhuma linha de consumo', async () => {
    const { conversaId } = await enviar(`atividade: ${COLADO}`)
    const deFora = await montarEscolaComAssistente(api, bancada)
    const linhasDeConsumo = async () => (await sql('select 1 from consumo_ia where escola_id = any ($1)', [[c.escolaId, deFora.escolaId]])).length
    const antes = await linhasDeConsumo()
    for (const sessao of [c.colega, deFora.professora]) {
      const corpo = { texto: `atividade: ${COLADO}`, turmaId: c.turma, disciplinaId: c.quimica, chaveEnvio: randomUUID(), conversaId }
      expect((await chamar(api.url, 'POST', '/v1/assistente/mensagens', await sessao.tokenNovo(), corpo)).status).toBe(404)
    }
    expect(await linhasDeConsumo()).toBe(antes)
  })

  it('"só conversar" com o texto colado na mensagem de agora, depois de um pedido limpo: a frase fixa', async () => {
    const { conversaId } = await enviar('monta uma atividade sobre reagente limitante')
    const { gravada, ...chamadas } = await enviar(`atividade: ${COLADO}`, { resposta: 'so_conversar', conversaId })
    expect(chamadas).toMatchObject(semModeloNemBusca)
    expect(gravada).toMatchObject({ tipo: 'texto', texto: FRASE_FIXA })
  })

  it('"só conversar" com o texto colado no último pedido, com a mensagem de agora limpa: a frase fixa', async () => {
    const { conversaId } = await enviar(`atividade: ${COLADO}`)
    const { gravada, ...chamadas } = await enviar('Só conversar', { resposta: 'so_conversar', conversaId })
    expect(chamadas).toMatchObject(semModeloNemBusca)
    expect(gravada).toMatchObject({ tipo: 'texto', texto: FRASE_FIXA })
  })

  it('uma redação partida em duas mensagens de 450: nenhuma parte vai ao modelo, e "e aí, ficou bom?" depois recusa sem modelo', async () => {
    const parte = (inicio: string) => inicio.padEnd(450, ' e a tecnologia aproxima as pessoas porque hoje todo mundo conversa pelo celular')
    const primeira = await enviar(parte('Na minha rua quase ninguém se falava antes'))
    expect(primeira).toMatchObject(semModeloNemBusca)
    const segunda = await enviar(parte('Depois que o sinal chegou tudo mudou'), { conversaId: primeira.conversaId })
    expect(segunda).toMatchObject(semModeloNemBusca)
    const { gravada, origens } = await enviar('e aí, ficou bom?', { conversaId: primeira.conversaId })
    expect(origens).toEqual(['regra_fixa'])
    expect(gravada).toMatchObject({ tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO })
  })
})
