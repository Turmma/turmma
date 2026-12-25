import type { MensagemDaConversa } from '../packages/shared/src/index.ts'
import { mensagemDela, propostaDeAtividade } from './support/assistente.ts'
import { horizontalOverflow } from './support/checks.ts'
import { conferirATela, enviarPedido } from './support/professor/conversa.ts'
import { caixa } from './support/professor-flow.ts'
import { activate, entrar, irPara, SCREEN_TIMEOUT_MS, selosDeIA } from './support/professor/scenario.ts'
import { expect, loadUnthrottled, test } from './support/profiles.ts'

/**
 * A mensagem com texto colado na tela (chat-e-ferramentas-professor, 9.0; `cenarios.md` §3): a frase fixa e a proposta sem tema, como o
 * Assistente as responde sem modelo, e o cartão que abre com o tema em branco. As respostas são as simuladas; a rota de verdade é
 * provada em `apps/api/src/assistente/texto-colado.int.test.ts`.
 */

const FRASE_FIXA = 'Não leio texto colado na conversa. Diga em uma frase curta o que você quer preparar, ou comece uma conversa nova para perguntar sobre o material.'
const PROPOSTA_FIXA = 'Quer que eu abra a ferramenta Atividade? Não leio texto colado na conversa: escreva o tema no cartão.'
/** Sintético, sem ferramenta citada. */
const SEM_FERRAMENTA = 'anota para mim: a água evapora quando esquenta e depois volta como chuva para o rio'
/** Sintético, no teto da caixa: 600 caracteres num parágrafo que cita a atividade. */
const DE_600 = 'atividade: '.padEnd(600, 'a água evapora quando esquenta e depois volta como chuva para o rio e para o mar ')

test('o texto colado recebe a frase fixa ou a proposta como mensagem do Assistente, e o cartão abre com o tema em branco, sem nada do que foi colado', async ({ page, hasTouch }) => {
  test.slow()
  const { api, turmaId, disciplinaId } = await loadUnthrottled(page, () => entrar(page, hasTouch))
  await irPara(page, '/professor/nova-conversa')
  await expect(caixa(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
  const conversa = page.getByRole('log', { name: 'Conversa com o Assistente de ensino' })
  const responder = async (pedido: string, resposta: Extract<MensagemDaConversa, { autor: 'agente' }>, envios: number) => {
    await enviarPedido(page, pedido, hasTouch)
    await expect.poll(() => api.pedidosEm(/mensagens$/).length).toBe(envios)
    api.conversa = [...api.conversa, mensagemDela(pedido, turmaId, disciplinaId), resposta]
    api.concluir(api.ultimaExecucao(), { tipo: 'mensagem', mensagem: resposta })
  }

  const frase: Extract<MensagemDaConversa, { autor: 'agente' }> = { id: crypto.randomUUID(), criadaEm: new Date().toISOString(), autor: 'agente', tipo: 'texto', texto: FRASE_FIXA, citacoes: [] }
  await responder(SEM_FERRAMENTA, frase, 1)
  // Uma resposta do Assistente, com o selo de IA, e não um aviso de erro.
  const daFrase = conversa.locator('article').filter({ hasText: FRASE_FIXA })
  await expect(daFrase).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
  await expect(selosDeIA(daFrase)).toHaveCount(1)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await conferirATela(page, 0)

  const semTema: Extract<MensagemDaConversa, { autor: 'agente' }> = { ...propostaDeAtividade(turmaId, disciplinaId), texto: PROPOSTA_FIXA, proposta: { ferramenta: 'atividade_objetiva', parametros: { turmaId, disciplinaId } } }
  await responder(DE_600, semTema, 2)
  await expect(conversa.getByText(PROPOSTA_FIXA)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
  await conferirATela(page, 0)
  await activate(page.getByRole('button', { name: /^Usar a ferramenta Atividade/ }), hasTouch)
  const cartao = page.locator('[data-cartao-de-ferramenta="atividade_objetiva"]')
  await expect(cartao.getByLabel(/^tema/i)).toHaveValue('', { timeout: SCREEN_TIMEOUT_MS })
  await expect(cartao.getByLabel('Turma e disciplina')).toHaveValue(`${turmaId}:${disciplinaId}`)
  const preenchido = await cartao.locator('input, textarea').evaluateAll((campos) => campos.map((campo) => (campo as HTMLInputElement).value).join(' '))
  expect(`${preenchido} ${await cartao.innerText()}`).not.toContain('evapora')
  // Com o cartão aberto: a página parada no computador, uma ação cheia, sem palavra de nota e o axe limpo.
  await conferirATela(page, 1)
  await page.setViewportSize({ width: 360, height: 800 })
  expect(await horizontalOverflow(page)).toBe(0)
})
