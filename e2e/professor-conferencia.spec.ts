import type { Locator, Page } from '@playwright/test'
import { ALVO_DE_TOQUE_PRINCIPAL_PX, seriousViolations } from './support/checks.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { abrirALeitura, escolher, folhaDe, folhasDe, foto, leiturasEnviadas, LEITURA, linhas, montarEscola, registrosDoNavegador } from './support/professor/leitura.ts'
import { activate } from './support/professor/scenario.ts'
import { expect, test } from './support/profiles.ts'

/**
 * **A conferência da dúvida e as duas leituras do `409`, contra a API real** (prova-no-papel, 16.0; RF8 e RF11; `cenarios.md` §5 e §6): a folha com duas bolinhas cheias na mesma linha vai à conferência com o recorte da
 * linha, e só a professora escolhe; a folha já lida com outras marcas abre as duas leituras, e "Usar a nova" manda `substituir`. Nos projetos `chromebook` (1366 × 768) e `celular` (360 px). A foto é a do `generateFotoDeTeste` da
 * 14.0 (`dupla`: duas bolinhas cheias), e o leitor roda no Web Worker do navegador, com o recorte indo à thread principal por `postMessage`.
 */
const ESPERA_DA_LEITURA_MS = 20_000
const FRASE_DO_409 = 'Esta folha já foi lida com outras marcas.'
const ENVELOPE_409 = { erro: { codigo: 'LEITURA_DIFERENTE', mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000002', marcas: [{ posicao: 1, marca: 'D' }, { posicao: 2, marca: 'D' }, { posicao: 3, marca: 'D' }] } }
const ENVELOPE_503 = { erro: { codigo: 'INDISPONIVEL_TENTE_DE_NOVO', mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } }

const conferencia = (page: Page): Locator => page.getByRole('dialog', { name: 'Conferir a folha' })
const duasLeituras = (page: Page): Locator => page.getByRole('dialog', { name: 'Duas leituras' })
const abrirConferencia = (page: Page, nome: string): Locator => page.getByRole('button', { name: `Conferir a folha de ${nome}` })

interface CorpoDoPut {
  readonly marcas: { posicao: number; marca: string; conferida: boolean }[]
  readonly substituir: boolean
}

/** A caixa que o elemento ocupa na janela: o e2e conta com ela para o alvo de 44 px, o lado a lado e a janela que cabe. */
async function caixa(alvo: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const box = await alvo.boundingBox()
  if (box === null) throw new Error('o elemento não tem caixa na tela')
  return box
}

test.describe('a conferência da dúvida (16.0)', () => {
  test('a folha com dúvida abre o recorte com as seis escolhas, nenhuma marcada; "Confirmar" sem escolher não manda nada; escolhida a letra, só a questão conferida sobe com `conferida: true`', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, ['Ana Souza', 'Bia Lima'])
    const ana = folhaDe(await folhasDe(escola), 'Ana Souza')
    const enviadas = leiturasEnviadas(page)
    await abrirALeitura(page, escola)
    await escolher(page, [foto(ana, ['dupla', 'B', 'C'], 21)])
    await expect(linhas(page).getByText('Confira 1 questão')).toBeVisible({ timeout: ESPERA_DA_LEITURA_MS })
    await activate(abrirConferencia(page, 'Ana Souza'), hasTouch)
    const janela = conferencia(page)
    await expect(janela).toBeVisible()
    await expect(janela.getByRole('img', { name: 'Questão 1 da folha de Ana Souza' })).toBeVisible()
    await expect(janela.getByRole('radio')).toHaveCount(6)
    await expect(janela.getByRole('radio', { checked: true })).toHaveCount(0)
    expect(await janela.locator('canvas').evaluate((canvas) => (canvas as HTMLCanvasElement).width)).toBeGreaterThan(0)
    // O recorte só é pintado: nenhuma imagem no documento, e nada da folha no armazenamento do navegador (nem o código, nem a imagem).
    await expect(page.locator('img')).toHaveCount(0)
    const guardado = await registrosDoNavegador(page)
    expect(guardado).not.toContain(ana.codigo)
    expect(guardado).not.toContain('data:image')
    await activate(janela.getByRole('button', { name: 'Confirmar' }), hasTouch)
    await expect(janela.getByText('Escolha uma opção.')).toBeVisible()
    expect(enviadas).toHaveLength(0)
    await janela.getByRole('radio', { name: 'D', exact: true }).check()
    await activate(janela.getByRole('button', { name: 'Confirmar' }), hasTouch)
    await expect(linhas(page).getByText('Lida: Ana Souza')).toBeVisible({ timeout: ESPERA_DA_LEITURA_MS })
    await expect(janela).toBeHidden()
    expect(enviadas).toHaveLength(1)
    expect(enviadas[0]?.postDataJSON()).toEqual({
      substituir: false,
      marcas: [
        { posicao: 1, marca: 'D', conferida: true },
        { posicao: 2, marca: 'B', conferida: false },
        { posicao: 3, marca: 'C', conferida: false },
      ],
    })
    await expect(page.getByText('1 lidas · 0 em conferência · 0 não enviadas')).toBeVisible()
  })

  test('as escolhas e os botões têm 44 px; a janela cabe e a página não rola; a 360 px as seis escolhas ficam numa coluna; sem violação séria', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, ['Ana Souza', 'Bia Lima'])
    const ana = folhaDe(await folhasDe(escola), 'Ana Souza')
    await abrirALeitura(page, escola)
    await escolher(page, [foto(ana, ['A', 'dupla', 'C'], 22)])
    await expect(linhas(page).getByText('Confira 1 questão')).toBeVisible({ timeout: ESPERA_DA_LEITURA_MS })
    expect((await caixa(abrirConferencia(page, 'Ana Souza'))).height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    await activate(abrirConferencia(page, 'Ana Souza'), hasTouch)
    const janela = conferencia(page)
    await expect(janela.getByRole('img', { name: 'Questão 2 da folha de Ana Souza' })).toBeVisible()
    expect((await caixa(janela.getByRole('button', { name: 'Confirmar' }))).height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    expect((await caixa(janela.getByRole('button', { name: 'Fechar' }))).height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    const opcoes = janela.getByRole('radio')
    for (let i = 0; i < 6; i += 1) expect((await caixa(opcoes.nth(i).locator('xpath=ancestor::label'))).height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    const tela = page.viewportSize()
    const dela = await caixa(janela)
    expect(dela.x).toBeGreaterThanOrEqual(0)
    expect(dela.x + dela.width).toBeLessThanOrEqual((tela?.width ?? 0) + 1)
    expect(dela.y + dela.height).toBeLessThanOrEqual((tela?.height ?? 0) + 1)
    await paginaNaoRola(page)
    if ((tela?.width ?? 0) <= 480) {
      const esquerdas = await Promise.all([0, 1, 2, 3, 4, 5].map(async (i) => Math.round((await caixa(opcoes.nth(i))).x)))
      expect(new Set(esquerdas).size).toBe(1)
    }
    expect(await seriousViolations(page)).toEqual([])
  })

  test('o foco fica preso na conferência, o Esc a fecha sem escolher, a folha segue "Confira 1 questão" e o foco volta ao botão que a abriu', async ({ page }) => {
    const escola = await montarEscola(page, ['Ana Souza', 'Bia Lima'])
    const ana = folhaDe(await folhasDe(escola), 'Ana Souza')
    const enviadas = leiturasEnviadas(page)
    await abrirALeitura(page, escola)
    await escolher(page, [foto(ana, ['dupla', 'A', 'A'], 23)])
    await expect(linhas(page).getByText('Confira 1 questão')).toBeVisible({ timeout: ESPERA_DA_LEITURA_MS })
    const abridor = abrirConferencia(page, 'Ana Souza')
    await abridor.focus()
    await page.keyboard.press('Enter')
    const janela = conferencia(page)
    await expect(janela).toBeVisible()
    for (let i = 0; i < 14; i += 1) {
      await page.keyboard.press('Tab')
      expect(await janela.evaluate((dialogo) => dialogo.contains(document.activeElement))).toBe(true)
    }
    for (let i = 0; i < 14; i += 1) {
      await page.keyboard.press('Shift+Tab')
      expect(await janela.evaluate((dialogo) => dialogo.contains(document.activeElement))).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(janela).toBeHidden()
    await expect(abridor).toBeFocused()
    await expect(linhas(page).getByText('Confira 1 questão')).toBeVisible()
    expect(enviadas).toHaveLength(0)
  })

  test('a folha com duas dúvidas abre a segunda depois da primeira, sem a escolha nem a imagem da anterior, e só a segunda confirmada sobe a folha, com `conferida: true` nas duas', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, ['Ana Souza', 'Bia Lima'])
    const ana = folhaDe(await folhasDe(escola), 'Ana Souza')
    const enviadas = leiturasEnviadas(page)
    await abrirALeitura(page, escola)
    await escolher(page, [foto(ana, ['dupla', 'B', 'dupla'], 24)])
    await expect(linhas(page).getByText('Confira 2 questões')).toBeVisible({ timeout: ESPERA_DA_LEITURA_MS })
    await activate(abrirConferencia(page, 'Ana Souza'), hasTouch)
    const janela = conferencia(page)
    await expect(janela.getByText('Ana Souza · 1 de 2')).toBeVisible()
    await janela.getByRole('radio', { name: 'A', exact: true }).check()
    await activate(janela.getByRole('button', { name: 'Confirmar' }), hasTouch)
    await expect(janela.getByText('Ana Souza · 2 de 2')).toBeVisible()
    await expect(janela.getByRole('img', { name: 'Questão 3 da folha de Ana Souza' })).toBeVisible()
    await expect(janela.getByRole('radio', { checked: true })).toHaveCount(0)
    expect(enviadas).toHaveLength(0)
    await janela.getByRole('radio', { name: 'Anulada (conta como erro)', exact: true }).check()
    await activate(janela.getByRole('button', { name: 'Confirmar' }), hasTouch)
    await expect(linhas(page).getByText('Lida: Ana Souza')).toBeVisible({ timeout: ESPERA_DA_LEITURA_MS })
    expect(enviadas).toHaveLength(1)
    expect((enviadas[0]?.postDataJSON() as CorpoDoPut).marcas).toEqual([
      { posicao: 1, marca: 'A', conferida: true },
      { posicao: 2, marca: 'B', conferida: false },
      { posicao: 3, marca: 'anulada', conferida: true },
    ])
  })

  test('recomeço: a falha de gravar com a conferência aberta diz o erro nela; a conferência da folha seguinte abre sem o erro, sem a escolha e com o recorte dela', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, ['Ana Souza', 'Bia Lima'])
    const folhas = await folhasDe(escola)
    const ana = folhaDe(folhas, 'Ana Souza')
    const bia = folhaDe(folhas, 'Bia Lima')
    await page.route(`**${LEITURA}**`, (rota) => rota.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify(ENVELOPE_503) }))
    await abrirALeitura(page, escola)
    await escolher(page, [foto(ana, ['dupla', 'A', 'A'], 25), foto(bia, ['A', 'dupla', 'A'], 26)])
    await expect(linhas(page).getByText('Confira 1 questão')).toHaveCount(2, { timeout: ESPERA_DA_LEITURA_MS })
    await activate(abrirConferencia(page, 'Ana Souza'), hasTouch)
    const janela = conferencia(page)
    await janela.getByRole('radio', { name: 'C', exact: true }).check()
    await activate(janela.getByRole('button', { name: 'Confirmar' }), hasTouch)
    await expect(janela.getByRole('alert')).toHaveText('Não foi possível salvar. Tente de novo em instantes.')
    // O aviso nasce no fim do miolo que rola: ele tem de estar à vista, e não escondido atrás do rodapé fixo.
    await expect(janela.getByRole('alert')).toBeInViewport()
    await expect(janela.getByRole('radio', { name: 'C', exact: true })).toBeChecked()
    await activate(janela.getByRole('button', { name: 'Fechar' }), hasTouch)
    await expect(janela).toBeHidden()
    await activate(abrirConferencia(page, 'Bia Lima'), hasTouch)
    await expect(janela.getByRole('img', { name: 'Questão 2 da folha de Bia Lima' })).toBeVisible()
    await expect(janela.getByRole('alert')).toHaveCount(0)
    await expect(janela.getByRole('radio', { checked: true })).toHaveCount(0)
  })

  test('recomeço: quem sai da leitura com a folha em conferência não deixa nada na tela, e nenhum PUT sai', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, ['Ana Souza', 'Bia Lima'])
    const ana = folhaDe(await folhasDe(escola), 'Ana Souza')
    const enviadas = leiturasEnviadas(page)
    await abrirALeitura(page, escola)
    await escolher(page, [foto(ana, ['dupla', 'A', 'A'], 27)])
    await expect(linhas(page).getByText('Confira 1 questão')).toBeVisible({ timeout: ESPERA_DA_LEITURA_MS })
    await activate(abrirConferencia(page, 'Ana Souza'), hasTouch)
    await expect(conferencia(page).getByRole('img')).toBeVisible()
    await activate(conferencia(page).getByRole('button', { name: 'Fechar' }), hasTouch)
    await activate(page.getByRole('button', { name: 'Sair' }), hasTouch)
    await expect(page).not.toHaveURL(new RegExp('/professor/ler-folhas/'))
    await expect(page.locator('canvas')).toHaveCount(0)
    await expect(page.getByText('Ana Souza')).toHaveCount(0)
    expect(enviadas).toHaveLength(0)
  })
})

test.describe('as duas leituras do 409 (16.0)', () => {
  /** A Ana lida com A, B, C e, em seguida, a foto dela com a questão 1 em dúvida, conferida com D: a API recusa (409) e as duas leituras abrem. */
  async function ateAsDuasLeituras(page: Page, hasTouch: boolean) {
    const escola = await montarEscola(page, ['Ana Souza', 'Bia Lima'])
    const ana = folhaDe(await folhasDe(escola), 'Ana Souza')
    const enviadas = leiturasEnviadas(page)
    await abrirALeitura(page, escola)
    await escolher(page, [foto(ana, ['A', 'B', 'C'], 31)])
    await expect(linhas(page).getByText('Lida: Ana Souza')).toBeVisible({ timeout: ESPERA_DA_LEITURA_MS })
    await escolher(page, [foto(ana, ['dupla', 'B', 'C'], 32)])
    await expect(abrirConferencia(page, 'Ana Souza')).toBeVisible({ timeout: ESPERA_DA_LEITURA_MS })
    await activate(abrirConferencia(page, 'Ana Souza'), hasTouch)
    await conferencia(page).getByRole('radio', { name: 'D', exact: true }).check()
    await activate(conferencia(page).getByRole('button', { name: 'Confirmar' }), hasTouch)
    await expect(duasLeituras(page)).toBeVisible()
    return { escola, ana, enviadas }
  }

  test('depois do 409, a anterior e a nova na posição do caderno, lado a lado no computador e empilhadas a 360 px, com alvos de 44 px e a página sem rolar', async ({ page, hasTouch }) => {
    await ateAsDuasLeituras(page, hasTouch)
    const janela = duasLeituras(page)
    await expect(janela.getByText(FRASE_DO_409)).toBeVisible()
    const anterior = janela.getByRole('region', { name: 'Leitura anterior' })
    const nova = janela.getByRole('region', { name: 'Leitura nova' })
    await expect(anterior.getByRole('listitem')).toHaveText(['Questão 1: A · diferente', 'Questão 2: B', 'Questão 3: C'])
    await expect(nova.getByRole('listitem')).toHaveText(['Questão 1: D · diferente', 'Questão 2: B', 'Questão 3: C'])
    const [a, n] = [await caixa(anterior), await caixa(nova)]
    if ((page.viewportSize()?.width ?? 0) <= 480) {
      expect(Math.abs(a.x - n.x)).toBeLessThanOrEqual(1)
      expect(n.y).toBeGreaterThan(a.y + a.height - 1)
    } else {
      expect(Math.abs(a.y - n.y)).toBeLessThanOrEqual(1)
      expect(n.x).toBeGreaterThan(a.x + a.width - 1)
    }
    for (const nome of ['Ficar com a anterior', 'Usar a nova', 'Fechar']) expect((await caixa(janela.getByRole('button', { name: nome }))).height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    await paginaNaoRola(page)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('"Usar a nova" manda o PUT com `substituir: true` e as mesmas marcas, e a folha fica "Lida"', async ({ page, hasTouch }) => {
    const { enviadas } = await ateAsDuasLeituras(page, hasTouch)
    expect(enviadas).toHaveLength(2)
    await activate(duasLeituras(page).getByRole('button', { name: 'Usar a nova' }), hasTouch)
    await expect(duasLeituras(page)).toBeHidden()
    await expect(linhas(page).getByText('Lida: Ana Souza')).toBeVisible({ timeout: ESPERA_DA_LEITURA_MS })
    expect(enviadas).toHaveLength(3)
    const recusado = enviadas[1]?.postDataJSON() as CorpoDoPut
    const troca = enviadas[2]?.postDataJSON() as CorpoDoPut
    expect(recusado.substituir).toBe(false)
    expect(troca).toEqual({ substituir: true, marcas: recusado.marcas })
    expect(troca.marcas.map((marca) => [marca.marca, marca.conferida])).toEqual([['D', true], ['B', false], ['C', false]])
  })

  test('"Ficar com a anterior" não manda PUT nenhum: a rede conta os mesmos dois, e a linha diz que a anterior ficou', async ({ page, hasTouch }) => {
    const { enviadas } = await ateAsDuasLeituras(page, hasTouch)
    await activate(duasLeituras(page).getByRole('button', { name: 'Ficar com a anterior' }), hasTouch)
    await expect(duasLeituras(page)).toBeHidden()
    await expect(linhas(page).getByText('Leitura anterior mantida: Ana Souza')).toBeVisible()
    expect(enviadas).toHaveLength(2)
    await page.waitForTimeout(500)
    expect(enviadas).toHaveLength(2)
  })

  test('recomeço: o 409 que chega depois de a conferência fechar não abre as duas leituras sobre a conferência de outra folha', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, ['Ana Souza', 'Bia Lima'])
    const folhas = await folhasDe(escola)
    const ana = folhaDe(folhas, 'Ana Souza')
    const bia = folhaDe(folhas, 'Bia Lima')
    let liberar: () => void = () => undefined
    const segurada = new Promise<void>((resolver) => (liberar = resolver))
    await page.route(`**${LEITURA}${ana.codigo}`, async (rota) => {
      await segurada
      await rota.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify(ENVELOPE_409) })
    })
    await abrirALeitura(page, escola)
    await escolher(page, [foto(ana, ['dupla', 'B', 'C'], 33), foto(bia, ['A', 'dupla', 'A'], 34)])
    await expect(linhas(page).getByText('Confira 1 questão')).toHaveCount(2, { timeout: ESPERA_DA_LEITURA_MS })
    await activate(abrirConferencia(page, 'Ana Souza'), hasTouch)
    await conferencia(page).getByRole('radio', { name: 'A', exact: true }).check()
    await activate(conferencia(page).getByRole('button', { name: 'Confirmar' }), hasTouch)
    await activate(conferencia(page).getByRole('button', { name: 'Fechar' }), hasTouch)
    await expect(conferencia(page)).toBeHidden()
    await activate(abrirConferencia(page, 'Bia Lima'), hasTouch)
    await expect(conferencia(page).getByRole('img', { name: 'Questão 2 da folha de Bia Lima' })).toBeVisible()
    liberar()
    await expect(page.getByRole('button', { name: 'Ver as duas leituras de Ana Souza' })).toBeAttached({ timeout: ESPERA_DA_LEITURA_MS })
    await expect(duasLeituras(page)).toHaveCount(0)
    await expect(conferencia(page).getByRole('img', { name: 'Questão 2 da folha de Bia Lima' })).toBeVisible()
  })
})
