import type { Locator, Page } from '@playwright/test'
import { expect } from '../profiles.ts'
import { paginaNaoRola } from '../coordenacao.ts'
import { seriousViolations } from '../checks.ts'
import { caixa } from '../professor-flow.ts'
import { activate, VOCABULARIO_DE_NOTA } from './scenario.ts'

/** O que as suítes da conversa do professor com o Assistente dividem (`professor-conversa*.spec.ts`). */

export async function enviarPedido(page: Page, texto: string, hasTouch: boolean): Promise<void> {
  await caixa(page).fill(texto)
  await activate(page.getByRole('button', { name: 'Enviar' }), hasTouch)
}

/** A largura e a altura, em pixels inteiros, para comparar duas opções. */
export async function medida(alvo: Locator): Promise<readonly [largura: number, altura: number]> {
  const moldura = await alvo.boundingBox()
  return [Math.round(moldura?.width ?? 0), Math.round(moldura?.height ?? 0)]
}

/** As faces cheias de uma ação no tema claro: perigo, oficial e primária. */
export const FACES_CHEIAS = ['rgb(242, 84, 91)', 'rgb(51, 51, 51)', 'rgb(232, 115, 46)']

/** Quantos botões ligados do miolo têm uma delas. */
export const acoesCheias = (page: Page) =>
  page
    .getByRole('main')
    .getByRole('button')
    .evaluateAll(
      (botoes, cheias) => botoes.filter((botao) => !(botao as HTMLButtonElement).disabled && cheias.includes(getComputedStyle(botao).backgroundColor)).length,
      FACES_CHEIAS,
    )

/** O que vale em todo estado da conversa: nada de lado, a página parada, nenhuma palavra de nota e o axe limpo (regras 50 e 70). */
export async function conferirATela(page: Page, cheias: number): Promise<void> {
  await paginaNaoRola(page)
  await expect.poll(() => acoesCheias(page)).toBe(cheias)
  expect(await page.getByRole('main').innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
  expect(await seriousViolations(page)).toEqual([])
}

/** Abaixo de 768 px: o cabeçalho da conversa tem menu, e a lista está na gaveta. */
export const estreita = (page: Page): boolean => (page.viewportSize()?.width ?? 0) < 768

/** "Renomear" ou "Apagar" no cabeçalho da conversa: os botões no computador, o menu "Mais ações" no celular. */
export async function acionarNaConversa(page: Page, acao: 'Renomear' | 'Apagar', hasTouch: boolean): Promise<void> {
  if (!estreita(page)) return activate(page.getByRole('button', { name: acao, exact: true }), hasTouch)
  await activate(page.getByRole('button', { name: 'Mais ações' }), hasTouch)
  await activate(page.getByRole('menuitem', { name: acao }), hasTouch)
}
