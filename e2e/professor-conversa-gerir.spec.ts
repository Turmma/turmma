import { randomUUID } from 'node:crypto'
import type { Locator, Page } from '@playwright/test'
import { apiError, gate, linhaDoArtefato, mensagemDela, propostaDeAtividade, respostaComPagina } from './support/assistente.ts'
import { abrirNavegacao, entrarPorEmail, esperarNovaConversa, lateral, SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { caixa } from './support/professor-flow.ts'
import { conferirATela, enviarPedido, medida } from './support/professor/conversa.ts'
import { activate, entrar, irPara, SCREEN_TIMEOUT_MS } from './support/professor/scenario.ts'
import { ALVO_DE_TOQUE_PRINCIPAL_PX, seriousViolations } from './support/checks.ts'
import { expect, loadUnthrottled, test } from './support/profiles.ts'
import { confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarProfessoraNaEscola } from './support/seed.ts'

/**
 * O professor renomeia e apaga a conversa pela tela, e a de ano encerrado só se lê (chat-e-ferramentas-professor, 10.0).
 * Separado de `professor-conversa.spec.ts` pelo teto de linhas. A API do Assistente é a simulada (`support/assistente.ts`).
 */

const estreita = (page: Page): boolean => (page.viewportSize()?.width ?? 0) < 768

/** "Renomear" ou "Apagar" no cabeçalho da conversa: os botões no computador, o menu "Mais ações" no celular. */
async function acionarNaConversa(page: Page, acao: 'Renomear' | 'Apagar', hasTouch: boolean): Promise<void> {
  if (!estreita(page)) return activate(page.getByRole('button', { name: acao, exact: true }), hasTouch)
  await activate(page.getByRole('button', { name: 'Mais ações' }), hasTouch)
  await activate(page.getByRole('menuitem', { name: acao }), hasTouch)
}

/** Para onde o foco volta quando o campo do nome fecha. */
const voltaDoFoco = (page: Page): Locator => page.getByRole('button', { name: estreita(page) ? 'Mais ações' : 'Renomear', exact: true })

/** Dois quadros: o que a resposta que acabou de chegar ia mudar na tela já está desenhado. */
const desenhar = (page: Page) => page.evaluate(() => new Promise<void>((pronto) => requestAnimationFrame(() => requestAnimationFrame(() => pronto()))))

/** Um título de 80 letras, o maior que a API aceita, sem espaço: o que mais empurra a tela para o lado. */
const TITULO_DE_80 = 'estequiometria'.repeat(6).slice(0, 80)

/** A conversa aberta, com a leitura já na tela. */
async function abrirAConversa(page: Page, hasTouch: boolean, prepara: (api: Awaited<ReturnType<typeof entrar>>['api'], turmaId: string, disciplinaId: string) => void = () => undefined) {
  const cena = await loadUnthrottled(page, () => entrar(page, hasTouch))
  prepara(cena.api, cena.turmaId, cena.disciplinaId)
  await irPara(page, `/professor/conversa/${cena.api.conversaId}`)
  await expect(page.getByRole('heading', { level: 1, name: cena.api.tituloDaConversa })).toBeAttached({ timeout: SCREEN_TIMEOUT_MS })
  return cena
}

test.describe('renomear, apagar e ano encerrado (chat-e-ferramentas-professor, 10.0)', () => {
  test('o campo do nome entra no lugar do título, grava pelos botões e devolve o foco; o `h1` muda e a aba não', async ({ page, hasTouch }) => {
    test.slow()
    const { api } = await abrirAConversa(page, hasTouch)
    const campo = page.getByLabel('Nome da conversa')
    if (estreita(page)) {
      const mais = await page.getByRole('button', { name: 'Mais ações' }).boundingBox()
      expect(Math.round(mais?.width ?? 0)).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
      expect(Math.round(mais?.height ?? 0)).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    } else await expect(page.getByRole('button', { name: 'Mais ações' })).toHaveCount(0)

    await acionarNaConversa(page, 'Renomear', hasTouch)
    await expect(campo).toHaveValue(api.tituloDaConversa)
    await expect(campo).toBeFocused()
    const salvar = page.getByRole('button', { name: 'Salvar', exact: true })
    expect(Math.round((await salvar.boundingBox())?.height ?? 0)).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    await activate(page.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(campo).toHaveCount(0)
    await expect(voltaDoFoco(page)).toBeFocused()
    expect(api.pedidosEm(/conversas/)).toHaveLength(0)

    await acionarNaConversa(page, 'Renomear', hasTouch)
    await campo.fill(TITULO_DE_80)
    await conferirATela(page, 0)
    await activate(salvar, hasTouch)
    await expect(page.getByRole('heading', { level: 1, name: TITULO_DE_80 })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(campo).toHaveCount(0)
    await expect(voltaDoFoco(page)).toBeFocused()
    await expect(page).toHaveTitle('Conversa com o Assistente · Turmma')
    expect(api.pedidosEm(/conversas/).map(({ metodo, corpo }) => ({ metodo, corpo }))).toEqual([{ metodo: 'PATCH', corpo: { titulo: TITULO_DE_80 } }])
    await conferirATela(page, 0)
  })

  test('o diálogo de apagar mostra o que sai e o que fica, com os dois botões do mesmo tamanho; apagada, o Início avisa e foca a caixa', async ({ page, hasTouch }) => {
    test.slow()
    const { api } = await abrirAConversa(page, hasTouch, (mock) => {
      mock.tituloDaConversa = TITULO_DE_80
    })
    await acionarNaConversa(page, 'Apagar', hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: `Apagar “${TITULO_DE_80}”?` })
    await expect(dialogo).toContainText('Não dá para desfazer')
    await expect(dialogo).toContainText('As mensagens saem do sistema na próxima noite.')
    await expect(dialogo).toContainText('O que você criou nela continua em Criados.')
    // O foco começa no texto: um Enter a mais não apaga nada.
    await expect(dialogo.getByRole('button', { name: 'Apagar' })).not.toBeFocused()
    expect(await dialogo.evaluate((caixaDoDialogo) => document.activeElement?.id === caixaDoDialogo.getAttribute('aria-describedby'))).toBe(true)
    expect(await medida(dialogo.getByRole('button', { name: 'Cancelar' }))).toEqual(await medida(dialogo.getByRole('button', { name: 'Apagar' })))
    expect(await dialogo.evaluate((caixaDoDialogo) => caixaDoDialogo.scrollWidth - caixaDoDialogo.clientWidth)).toBeLessThanOrEqual(0)
    await conferirATela(page, 1)
    await activate(dialogo.getByRole('button', { name: 'Apagar' }), hasTouch)
    await expect(page).toHaveURL(/\/professor\/nova-conversa$/, { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByRole('status').filter({ hasText: 'Conversa apagada.' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(caixa(page)).toBeFocused()
    expect(api.pedidosEm(/conversas/).map(({ metodo }) => metodo)).toEqual(['DELETE'])
    await paginaNaoRola(page)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('a de ano encerrado só se lê: a frase com o ano, sem caixa, proposta sem botão e o que foi criado sem link', async ({ page, hasTouch }) => {
    test.slow()
    await abrirAConversa(page, hasTouch, (api, turmaId, disciplinaId) => {
      api.somenteLeitura = true
      api.conversa = [1, 2, 3, 4].flatMap((numero) => [mensagemDela(`pergunta ${String(numero)}`, turmaId, disciplinaId), respostaComPagina(`Resposta ${String(numero)}, com algumas linhas para a conversa ficar mais alta que a janela.`)])
      api.conversa.push(linhaDoArtefato('Atividade do ano que acabou', randomUUID()), mensagemDela('monta uma atividade', turmaId, disciplinaId), propostaDeAtividade(turmaId, disciplinaId))
    })
    const frase = page.getByText('Esta conversa é de 2026. Para continuar, comece uma nova.')
    await expect(frase).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(caixa(page)).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Usar a ferramenta|Só conversar/ })).toHaveCount(0)
    await expect(page.getByText('Atividade do ano que acabou')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Abrir em Criados' })).toHaveCount(0)
    await conferirATela(page, 0)
  })

  test('o ano que acaba com a tela aberta: o 409 troca o estado, e "Começar uma nova" leva o texto à caixa do Início, fora do endereço', async ({ page, hasTouch }) => {
    test.slow()
    const { api } = await abrirAConversa(page, hasTouch)
    api.trocar('mensagens', () => {
      api.somenteLeitura = true
      return apiError(409, 'CONVERSA_DE_ANO_ENCERRADO')
    })
    await enviarPedido(page, 'uma lista sobre reagente em excesso', hasTouch)
    const comecar = page.getByRole('button', { name: 'Começar uma nova' })
    await expect(comecar).toBeFocused({ timeout: SCREEN_TIMEOUT_MS })
    await expect(caixa(page)).toHaveCount(0)
    await conferirATela(page, 0)
    await activate(comecar, hasTouch)
    await expect(page).toHaveURL(/\/professor\/nova-conversa$/)
    await expect(caixa(page)).toHaveValue('uma lista sobre reagente em excesso', { timeout: SCREEN_TIMEOUT_MS })
    await expect(caixa(page)).toBeFocused()
  })

  test('recomeço: o nome digitado, o `PATCH` e o `DELETE` atrasados da primeira professora não chegam à segunda', async ({ page, hasTouch }) => {
    test.slow()
    const { api, professora } = await abrirAConversa(page, hasTouch)
    const segunda = await criarProfessoraNaEscola(professora)
    const dela = await criarAlocacaoDoProfessor(segunda.escolaId, segunda.usuarioId, ['Biologia'])
    await confirmarVinculosNoBanco(segunda.escolaId, dela.vinculoIds)
    const resposta = gate()
    for (const rota of ['apagarConversa', 'renomearConversa'] as const)
      api.trocar(rota, async (entrada) => {
        await resposta.aberta
        return api.responder(rota, entrada)
      })
    // O `DELETE` fica preso com o diálogo fechado, e o `PATCH`, com o campo aberto.
    await acionarNaConversa(page, 'Apagar', hasTouch)
    const dialogo = page.getByRole('alertdialog')
    await activate(dialogo.getByRole('button', { name: 'Apagar' }), hasTouch)
    await activate(dialogo.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await acionarNaConversa(page, 'Renomear', hasTouch)
    await page.getByLabel('Nome da conversa').fill('nome da primeira professora')
    await activate(page.getByRole('button', { name: 'Salvar', exact: true }), hasTouch)
    await expect.poll(() => api.pedidosEm(/conversas/).length).toBe(2)

    await abrirNavegacao(page, hasTouch)
    await activate(lateral(page).getByRole('button', { name: 'Sair' }), hasTouch)
    await expect(page).toHaveURL(/\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
    await entrarPorEmail(page, segunda, hasTouch)
    await esperarNovaConversa(page, segunda.nome)

    // A segunda espera a resposta numa conversa dela, que não é o destino do apagar: é dali que se vê se a resposta a tira.
    const conversaDela = randomUUID()
    api.tituloDaConversa = 'Conversa da segunda'
    await irPara(page, `/professor/conversa/${conversaDela}`)
    await expect(page.getByRole('heading', { level: 1, name: 'Conversa da segunda' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    const chegaram = ['DELETE', 'PATCH'].map((metodo) => page.waitForResponse((chegou) => chegou.request().method() === metodo && chegou.url().includes('/v1/assistente/conversas/')))
    resposta.abrir()
    for (const chegada of chegaram) await (await chegada).finished()
    await desenhar(page)
    await expect(page).toHaveURL(new RegExp(`/professor/conversa/${conversaDela}$`))
    // O aviso é lido pelo Início ao montar: só ali se vê se a primeira o deixou.
    await irPara(page, '/professor/nova-conversa')
    await expect(caixa(page)).toBeVisible()
    await desenhar(page)
    await expect(page.getByText('Conversa apagada.')).toHaveCount(0)

    // A API simulada responde a qualquer pessoa: a mesma conversa abre, para a segunda, sem o campo, o diálogo e o nome digitado.
    api.apagadas.clear()
    api.tituloDaConversa = 'Conversa da segunda'
    await irPara(page, `/professor/conversa/${api.conversaId}`)
    await expect(page.getByRole('heading', { level: 1, name: 'Conversa da segunda' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByLabel('Nome da conversa')).toHaveCount(0)
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
  })
})
