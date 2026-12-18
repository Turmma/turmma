import type { Locator, Page, Route } from '@playwright/test'
import type { MesDoUsoDeIaDaEscola, OrdemDoUso, UsoDeIaDaEscolaDoPainel, UsoDoPainelResponse } from '../packages/shared/src/operacao/painel.ts'
import { criarOperadorComSegundoFator as criarOperador, removerOperador, type OperadorDeTeste } from './support/operacao.ts'
import {
  criarRedeDoPainel,
  definirUsoDaEscolaSemeada,
  escolasComOEndereco,
  nomeQueVemPrimeiro,
  removerEscolaSemConvite,
  removerPainel,
  semearEscolaDoConvite,
  semearPainel,
  semearParadasNoLimite,
  type EscolaDoConvite,
  type PainelSemeado,
  type UsoDoPainel,
} from './support/painel.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { expect, test } from './support/profiles.ts'
import { activate, conferirAListaQueRola, conferirQueCadaNumeroFicaEmUmaLinha, entrarNaOperacao, preencherAEntradaDaOperacao, SIGN_IN_TIMEOUT_MS, trocarAPrimeiraDaResposta } from './support/operacao-screen.ts'
import { ALVO_DE_TOQUE_PRINCIPAL_PX, rawCodePattern, horizontalOverflow, seriousViolations } from './support/checks.ts'

/**
 * Uso (A0b, tarefa 8.0; cenários W6, W7 e a data de referência), nos projetos `chromebook` e `celular`. A lista é de todas
 * as escolas do banco de teste, que na máquina guarda as das outras suítes e na esteira começa vazio em cada fatia (o caso
 * que só precisa de uma escola semeia a sua). Cada teste confere a tela contra a resposta que ela mesma recebeu, e acha as
 * suas escolas numa página fixa: a primeira por uso, onde as do `semearPainel` têm o maior uso do banco, ou a primeira por
 * nome, com o `nomeQueVemPrimeiro`. Nenhum percorre a lista inteira (o limite do operador é por minuto).
 */

/** O `GET` do uso, com a página e a ordem na query string. */
const ROTA_DO_USO = (url: URL) => url.pathname === '/v1/operacao/uso'
const TEXTO_DO_503 = 'O Turmma está indisponível agora. Tente de novo em instantes.'
const numero = new Intl.NumberFormat('pt-BR')
/** O alvo de toque mínimo de WCAG 2.5.8, que "Definir orçamento" e "Ver meses" cumprem com folga (regra 50, item 2a). */
const ALVO_MINIMO_PX = 24

const operadores: string[] = []
const paineis: PainelSemeado[] = []
const escolasAvulsas: EscolaDoConvite[] = []

async function novoOperador(): Promise<OperadorDeTeste> {
  const operador = await criarOperador()
  operadores.push(operador.operadorId)
  return operador
}

/** O uso das escolas do painel e a conta de quantas ficam na frente de quem as procura estão em `UsoDoPainel`. */
async function novoPainel(uso: UsoDoPainel): Promise<PainelSemeado> {
  const painel = await semearPainel(uso)
  paineis.push(painel)
  return painel
}

/** A resposta real do Uso, só com as escolas do caso: a página do banco de teste traz 25, e desenhar e varrer as outras não prova nada e leva o caso além da metade do prazo. */
async function soComAsEscolas(page: Page, ids: readonly string[]): Promise<void> {
  await page.route(ROTA_DO_USO, async (pedido) => {
    const resposta = await pedido.fetch()
    const lida = (await resposta.json()) as UsoDoPainelResponse
    await pedido.fulfill({ response: resposta, json: { ...lida, itens: lida.itens.filter((escola) => ids.includes(escola.id)) } })
  })
}

/**
 * Uma escola no banco, para o caso que só precisa de a lista não estar vazia. Cada fatia do e2e na esteira começa com o
 * banco vazio e roda uma parte dos casos: o que conta com a escola que outro caso deixou passa na máquina e cai na fatia
 * em que nenhum outro semeou. Uma só, sem uso, e não as 30 do painel: não entra na frente das escolas dos W6 na ordem por
 * uso. O `afterEach` a apaga.
 */
async function umaEscolaNoBanco(): Promise<EscolaDoConvite> {
  const escola = await semearEscolaDoConvite('sem_convite')
  escolasAvulsas.push(escola)
  return escola
}

test.afterEach(async () => {
  for (const operadorId of operadores.splice(0)) await removerOperador(operadorId)
  for (const painel of paineis.splice(0)) await removerPainel(painel)
  for (const escola of escolasAvulsas.splice(0)) await removerEscolaSemConvite(escola)
})

function envelope(codigo: string) {
  return JSON.stringify({ erro: { codigo, mensagem: 'texto da API que a tela não usa', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } })
}

/** A resposta do `GET` do uso com aquela página e ordem, esperada a partir de agora. */
function respostaDoUso(page: Page, pagina: number, ordem: OrdemDoUso) {
  return page.waitForResponse((resposta) => {
    const url = new URL(resposta.url())
    return ROTA_DO_USO(url) && url.searchParams.get('pagina') === String(pagina) && url.searchParams.get('ordem') === ordem && resposta.ok()
  })
}

/** O toque no celular e o clique no Chromebook num botão que o teste já achou pela linha dele. */
async function acionar(botao: Locator, hasTouch: boolean): Promise<void> {
  if (hasTouch) await botao.tap()
  else await botao.click()
}

/** A linha da escola na tabela (Chromebook) ou o cartão dela (celular), pelo nome: o `hasTouch` é o que decide qual das duas a tela desenha. */
function linhaDaEscola(page: Page, hasTouch: boolean, nome: string): Locator {
  if (hasTouch) return page.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 2, name: nome }) })
  return page.getByRole('row').filter({ has: page.locator('[data-nome-da-escola]', { hasText: nome }) })
}

/** Um item da navegação da operação, pelo toque no celular e pelo clique no Chromebook. */
async function irPelaNavegacao(page: Page, item: 'Escolas' | 'Uso', hasTouch: boolean): Promise<void> {
  const link = page.getByRole('navigation', { name: 'Operação' }).getByRole('link', { name: item, exact: true })
  if (hasTouch) await link.tap()
  else await link.click()
}

/** As medidas da infra são as seis primeiras da linha e do cartão; as dez seguintes são as da IA (camada-ia, 8.0; agentes, 10.0). */
const MEDIDAS_DA_INFRA = 6

interface EscolaNaTela {
  readonly nome: string
  /** As seis medidas, na ordem da tela: o dia (requisições, tarefas, armazenamento), depois o mês. */
  readonly valores: string[]
}

/** As escolas na tela, na ordem, com as medidas: as linhas da tabela no Chromebook, os cartões no celular. Uma ida só ao navegador por lista: com as quinze medidas da linha, uma por célula levava a página de 25 a segundos. */
async function usoNaTela(page: Page): Promise<EscolaNaTela[]> {
  const tabela = page.getByRole('table')
  if (await tabela.isVisible()) {
    return tabela.locator('tbody tr').evaluateAll(
      (linhas, quantas) =>
        linhas.map((linha) => ({
          nome: linha.querySelector('[data-nome-da-escola]')?.textContent ?? '',
          valores: [...linha.querySelectorAll('td')].slice(0, quantas).map((celula) => celula.textContent ?? ''),
        })),
      MEDIDAS_DA_INFRA,
    )
  }
  return page
    .getByRole('main')
    .getByRole('listitem')
    .evaluateAll(
      (cartoes, quantas) =>
        cartoes.map((cartao) => ({
          nome: cartao.querySelector('h2')?.textContent ?? '',
          valores: [...cartao.querySelectorAll('dd')].slice(0, quantas).map((definicao) => definicao.textContent ?? ''),
        })),
      MEDIDAS_DA_INFRA,
    )
}

const nomesNaTela = async (page: Page) => (await usoNaTela(page)).map((escola) => escola.nome)

/** `2026-09-23` → `23/09/2026`, para conferir a data de referência que a API mandou. */
const comoDia = (dia: string) => dia.split('-').reverse().join('/')

test.describe('Uso (A0b, tarefa 8.0)', () => {
  test('W6: 30 escolas, página e ordem na barra, o uso de cada escola nas colunas dela, e sem rolagem a 360 px', async ({ page, hasTouch }) => {
    test.slow()
    // No topo da ordem por uso, com só as 2 escolas que o caso afirma: na frente delas ficam no máximo as 2 do W6 do outro
    // projeto, e não os painéis que os outros casos semeiam ao mesmo tempo (a máquina roda o e2e com 6 trabalhadores).
    const painel = await novoPainel('topo')
    // Uma das escolas com uso ganha tarefas e armazenamento: a tela mostra cada medida no formato dela.
    const comMedidas = painel.porEstado.sem_convite
    await definirUsoDaEscolaSemeada(comMedidas.id, { jobs: 1234, bytesStorage: 1_288_490_189 })
    const operador = await novoOperador()
    await entrarNaOperacao(page, operador, hasTouch)

    // "Uso" na navegação, marcado como a página atual.
    const primeira = respostaDoUso(page, 1, 'nome')
    await irPelaNavegacao(page, 'Uso', hasTouch)
    await expect(page).toHaveURL(/\/operacao\/uso$/)
    await expect(page.getByRole('navigation', { name: 'Operação' }).getByRole('link', { name: 'Uso' })).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('navigation', { name: 'Operação' }).getByRole('link', { name: 'Escolas' })).not.toHaveAttribute('aria-current', 'page')
    await expect(page).toHaveTitle('Uso · Operação Turmma')
    const porNome = (await (await primeira).json()) as UsoDoPainelResponse
    await expect.poll(() => nomesNaTela(page)).toEqual(porNome.itens.map((escola) => escola.nome))
    expect(porNome.total).toBeGreaterThanOrEqual(30)
    await expect(page.getByRole('navigation', { name: 'Páginas do uso' })).toContainText(`Página 1 de ${String(Math.ceil(porNome.total / 25))}`)
    await expect(page.getByRole('main')).toContainText(`Último dia fechado: ${comoDia(porNome.dia)}.`)

    // A ordem por uso vai à barra e volta à primeira página; as escolas do teste, com o maior uso do banco, estão nela.
    const porUsoResposta = respostaDoUso(page, 1, 'uso')
    await activate(page, 'Mais uso no mês', hasTouch)
    const porUso = (await (await porUsoResposta).json()) as UsoDoPainelResponse
    await expect(page).toHaveURL(/\/operacao\/uso\?pagina=1&ordem=uso$/)
    await expect(page.getByRole('button', { name: 'Mais uso no mês' })).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => nomesNaTela(page)).toEqual(porUso.itens.map((escola) => escola.nome))

    // As duas escolas do teste com mais uso (a de nome no limite e a com tarefas e armazenamento), cada uma com o seu uso,
    // na ordem do uso e nas colunas dela: o mês delas tem só a linha do dia de referência, e por isso soma e pico são os do
    // dia. Só as duas: o W6 do outro projeto semeia ao mesmo tempo, também no topo, e passa as oito dele na frente; elas
    // seguem na primeira página, que tem 25.
    const naTela = await usoNaTela(page)
    const semeadas = painel.escolas.slice(0, 2)
    expect(semeadas.map((escola) => escola.id)).toEqual([painel.longa.id, comMedidas.id])
    const posicoes = semeadas.map((escola) => porUso.itens.findIndex((item) => item.id === escola.id))
    expect(posicoes.every((posicao) => posicao >= 0)).toBe(true)
    expect(posicoes).toEqual([...posicoes].sort((a, b) => a - b))
    for (const [indice, escola] of semeadas.entries()) {
      const posicao = posicoes[indice] ?? -1
      const requisicoes = numero.format(porUso.itens[posicao]?.dia.requisicoes ?? -1)
      const [tarefas, armazenamento] = escola.id === comMedidas.id ? ['1.234', '1,2 GB'] : ['0', '0 bytes']
      expect(naTela[posicao], escola.nome).toEqual({ nome: escola.nome, valores: [requisicoes, tarefas, armazenamento, requisicoes, tarefas, armazenamento] })
    }

    // A escola de nome no limite cabe na tela, sem rolagem horizontal, também a 360 px; os alvos de toque têm 44 px.
    expect(naTela.map((escola) => escola.nome)).toContain(painel.longa.nome)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
    for (const nome of ['Próxima', 'Nome', 'Mais uso no mês']) {
      const caixa = await page.getByRole('button', { name: nome, exact: true }).boundingBox()
      expect(caixa?.height ?? 0, nome).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
      expect(caixa?.width ?? 0, nome).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    }
    for (const item of ['Escolas', 'Uso']) {
      const caixa = await page.getByRole('navigation', { name: 'Operação' }).getByRole('link', { name: item, exact: true }).boundingBox()
      expect(caixa?.height ?? 0, item).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
      expect(caixa?.width ?? 0, item).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    }

    // A página seguinte vai à barra; a anterior fica na tela, marcada como ocupada, até ela chegar (`placeholderData`).
    let soltarSegunda: () => void = () => undefined
    const segundaSegura = new Promise<void>((resolver) => {
      soltarSegunda = resolver
    })
    const segurarSegunda = async (rota: Route) => {
      if (new URL(rota.request().url()).searchParams.get('pagina') === '2') await segundaSegura
      return rota.fallback()
    }
    await page.route(ROTA_DO_USO, segurarSegunda)
    const segundaResposta = respostaDoUso(page, 2, 'uso')
    await activate(page, 'Próxima', hasTouch)
    await expect(page).toHaveURL(/\/operacao\/uso\?pagina=2&ordem=uso$/)
    await expect(page.getByRole('region', { name: 'Uso por escola' })).toHaveAttribute('aria-busy', 'true')
    expect(await nomesNaTela(page)).toEqual(porUso.itens.map((escola) => escola.nome))
    await expect(page.getByRole('status').filter({ hasText: 'Carregando o uso das escolas…' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Próxima' })).toBeDisabled()
    soltarSegunda()
    const segunda = (await (await segundaResposta).json()) as UsoDoPainelResponse
    await page.unroute(ROTA_DO_USO, segurarSegunda)
    await expect(page.getByRole('region', { name: 'Uso por escola' })).toHaveAttribute('aria-busy', 'false')
    await expect.poll(() => nomesNaTela(page)).toEqual(segunda.itens.map((escola) => escola.nome))
    for (const escola of semeadas) expect(segunda.itens.map((item) => item.id)).not.toContain(escola.id)
    await expect(page.getByRole('navigation', { name: 'Páginas do uso' })).toContainText(`Página 2 de ${String(Math.ceil(segunda.total / 25))}`)
    expect(await horizontalOverflow(page)).toBe(0)

    // O endereço copiado abre a mesma página: a página e a ordem vêm da barra, não da memória da aba.
    const recarregada = respostaDoUso(page, 2, 'uso')
    await page.reload()
    const depoisDaRecarga = (await (await recarregada).json()) as UsoDoPainelResponse
    await expect(page.getByRole('button', { name: 'Mais uso no mês' })).toHaveAttribute('aria-pressed', 'true', { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.getByRole('navigation', { name: 'Páginas do uso' })).toContainText(`Página 2 de ${String(Math.ceil(depoisDaRecarga.total / 25))}`)
    await expect.poll(() => nomesNaTela(page)).toEqual(depoisDaRecarga.itens.map((escola) => escola.nome))

    // "Anterior" volta à primeira página, na mesma ordem, com as escolas do teste.
    const devolta = respostaDoUso(page, 1, 'uso')
    await activate(page, 'Anterior', hasTouch)
    const primeiraDeNovo = (await (await devolta).json()) as UsoDoPainelResponse
    await expect(page).toHaveURL(/\/operacao\/uso\?pagina=1&ordem=uso$/)
    await expect.poll(() => nomesNaTela(page)).toEqual(primeiraDeNovo.itens.map((escola) => escola.nome))
    for (const escola of semeadas) expect(primeiraDeNovo.itens.map((item) => item.id)).toContain(escola.id)
    await expect(page.getByRole('button', { name: 'Anterior' })).toBeDisabled()
  })

  test('14.4: as medidas de uma escola com números grandes ficam inteiras na linha, a 360 e a 1366 px', async ({ page, hasTouch }) => {
    test.slow()
    await novoPainel('nenhum')
    const operador = await novoOperador()
    const grande = { requisicoes: 1_234_567_890, jobs: 1_234_567, bytesStorage: 123_456_789_012 }
    await trocarAPrimeiraDaResposta(page, ROTA_DO_USO, (escola) => ({ ...escola, dia: grande, mes: grande }))
    await entrarNaOperacao(page, operador, hasTouch)
    await irPelaNavegacao(page, 'Uso', hasTouch)
    // Dia e mês trazem o mesmo número: dois trechos de cada, ou uma linha de cartão para cada.
    const numeros = ['1.234.567.890', '1.234.567', '115 GB']
    await conferirQueCadaNumeroFicaEmUmaLinha(page, numeros)
    expect(await horizontalOverflow(page)).toBe(0)
    // A tabela mais estreita que há, a 768 px (abaixo dela é a lista de cartões): as colunas apertam, e o número ainda não quebra.
    if (!hasTouch) {
      await page.setViewportSize({ width: 768, height: 800 })
      await conferirQueCadaNumeroFicaEmUmaLinha(page, numeros)
      expect(await horizontalOverflow(page)).toBe(0)
    }
  })

  test('RF23: no Chromebook a página não rola e a lista rola por dentro, pelo teclado; no celular a página rola e nada rola de lado', async ({ page, hasTouch }) => {
    test.slow()
    await novoPainel('nenhum')
    const operador = await novoOperador()
    await entrarNaOperacao(page, operador, hasTouch)
    await irPelaNavegacao(page, 'Uso', hasTouch)
    await expect.poll(() => nomesNaTela(page), { timeout: SIGN_IN_TIMEOUT_MS }).not.toEqual([])
    if (hasTouch) {
      expect(await horizontalOverflow(page)).toBe(0)
      return
    }
    await conferirAListaQueRola(page, 'Uso por escola', 'Páginas do uso')
  })

  test('sem sessão, o endereço do Uso leva à entrada da operação, sem mostrar uso nenhum', async ({ page }) => {
    let pedidosDoUso = 0
    page.on('request', (pedido) => {
      if (ROTA_DO_USO(new URL(pedido.url()))) pedidosDoUso++
    })
    await page.goto('/operacao/uso?pagina=2&ordem=uso')
    await expect(page).toHaveURL(/\/operacao\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.getByRole('heading', { name: 'Entrar na operação' })).toBeVisible()
    await expect(page.getByRole('table')).toHaveCount(0)
    expect(pedidosDoUso).toBe(0)
  })

  test('W7: carregando, vazio com o link para Escolas, erro com "Tentar de novo" e com dado, com axe em todos', async ({ page, hasTouch }) => {
    test.slow()
    await umaEscolaNoBanco()
    const operador = await novoOperador()
    await entrarNaOperacao(page, operador, hasTouch)

    // O uso fica seguro até o teste olhar o carregando, e então chega vazio.
    let soltar: () => void = () => undefined
    const segura = new Promise<void>((resolver) => {
      soltar = resolver
    })
    const vazio = async (rota: Route) => {
      await segura
      await rota.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ itens: [], pagina: 1, total: 0, dia: '2026-09-23', mes: '2026-09' }) })
    }
    await page.route(ROTA_DO_USO, vazio)
    await irPelaNavegacao(page, 'Uso', hasTouch)
    await expect(page.getByRole('status').filter({ hasText: 'Carregando o uso das escolas…' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])

    soltar()
    await expect(page.getByRole('main')).toContainText('Nenhuma escola criada ainda.', { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.getByRole('main')).toContainText('O uso de cada escola aparece aqui assim que ela é criada.')
    const paraEscolas = page.getByRole('main').getByRole('button', { name: 'Ir para Escolas' })
    await expect(paraEscolas).toBeVisible()
    const caixa = await paraEscolas.boundingBox()
    expect(caixa?.height ?? 0).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    await expect(page.getByRole('navigation', { name: 'Páginas do uso' })).toHaveCount(0)
    await expect(page.getByRole('table')).toHaveCount(0)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
    // O botão do vazio (a peça `EmptyState`) leva a Escolas, onde a escola se cria.
    if (hasTouch) await paraEscolas.tap()
    else await paraEscolas.click()
    await expect(page).toHaveURL(/\/operacao$/)
    await expect(page.getByRole('navigation', { name: 'Operação' }).getByRole('link', { name: 'Escolas' })).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('main').getByRole('button', { name: 'Nova escola' })).toBeVisible()

    // O 503: a mensagem e o "Tentar de novo", e a tela fica. Tentando de novo com a API de volta, o uso de verdade.
    await page.unroute(ROTA_DO_USO, vazio)
    const falhar = (rota: Route) => rota.fulfill({ status: 503, contentType: 'application/json', body: envelope('INDISPONIVEL_TENTE_DE_NOVO') })
    await page.route(ROTA_DO_USO, falhar)
    await page.goto('/operacao/uso')
    await expect(page.getByRole('alert')).toHaveText(TEXTO_DO_503, { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page).toHaveURL(/\/operacao\/uso$/)
    await expect(page.getByRole('main')).not.toContainText(rawCodePattern('503'))
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])

    await page.unroute(ROTA_DO_USO, falhar)
    const lista = respostaDoUso(page, 1, 'nome')
    await activate(page, 'Tentar de novo', hasTouch)
    const dados = (await (await lista).json()) as UsoDoPainelResponse
    await expect.poll(() => nomesNaTela(page)).toEqual(dados.itens.map((escola) => escola.nome))
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(await horizontalOverflow(page)).toBe(0)
    // O axe da tabela com dado é o do W6 e o do "erro com dado", logo abaixo, que lê a mesma lista: com as quinze medidas por escola, cada leitura custa o dobro.

    // Com o uso na tela, a busca seguinte falha (a volta à aba com o dado já velho): a mensagem e o "Tentar de novo" em
    // cima, e o uso que já estava fica. Tentando de novo com a API de volta, a mensagem sai.
    await page.route(ROTA_DO_USO, falhar)
    await page.clock.setFixedTime(new Date(Date.now() + 60_000))
    await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')))
    await expect(page.getByRole('region', { name: 'Uso por escola' }).getByRole('alert')).toHaveText(TEXTO_DO_503, { timeout: SIGN_IN_TIMEOUT_MS })
    expect(await nomesNaTela(page)).toEqual(dados.itens.map((escola) => escola.nome))
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
    await page.unroute(ROTA_DO_USO, falhar)
    const denovo = respostaDoUso(page, 1, 'nome')
    await activate(page, 'Tentar de novo', hasTouch)
    await denovo
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('a página além da última (endereço digitado) tem o vazio dela, com o caminho de volta à primeira', async ({ page, hasTouch }) => {
    test.slow()
    await umaEscolaNoBanco()
    const operador = await novoOperador()
    await entrarNaOperacao(page, operador, hasTouch)
    const alemDaUltima = (rota: Route) =>
      rota.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ itens: [], pagina: 9999, total: 30, dia: '2026-09-23', mes: '2026-09' }) })
    await page.route(ROTA_DO_USO, alemDaUltima)
    // O endereço digitado, sem recarregar a página (a sessão já está de pé): o roteador lê o mesmo endereço que leria numa carga nova.
    await page.evaluate(() => {
      window.history.pushState({}, '', '/operacao/uso?pagina=9999&ordem=uso')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    await expect(page.getByRole('main')).toContainText('Não há escolas nesta página.', { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.getByRole('main')).toContainText('A lista tem 2 páginas.')
    expect(await seriousViolations(page)).toEqual([])
    await page.unroute(ROTA_DO_USO, alemDaUltima)
    await activate(page, 'Ir para a primeira página', hasTouch)
    await expect(page).toHaveURL(/\/operacao\/uso\?pagina=1&ordem=uso$/)
    await expect.poll(() => nomesNaTela(page), { timeout: SIGN_IN_TIMEOUT_MS }).not.toEqual([])
  })

  test('referência: o dia e o mês são os que a API devolveu, e não os de hoje no navegador; cada período nas suas colunas', async ({ page, hasTouch }) => {
    test.slow()
    await umaEscolaNoBanco()
    const operador = await novoOperador()
    await entrarNaOperacao(page, operador, hasTouch)

    // A resposta de verdade, com outra referência (a virada de ano) e medidas diferentes no dia e no mês da primeira
    // escola: o que a tela mostra só pode ter vindo daqui.
    let diaDeVerdade: string | undefined
    const trocada = async (rota: Route) => {
      const resposta = await rota.fetch()
      const corpo = (await resposta.json()) as UsoDoPainelResponse
      diaDeVerdade = corpo.dia
      const [primeira, ...resto] = corpo.itens
      if (primeira === undefined) throw new Error('o banco de teste não tem escola para a referência')
      const itens = [{ ...primeira, dia: { requisicoes: 1234, jobs: 0, bytesStorage: 1023 }, mes: { requisicoes: 98_765, jobs: 12, bytesStorage: 1_288_490_189 } }, ...resto]
      await rota.fulfill({ response: resposta, json: { ...corpo, itens, dia: '2025-12-31', mes: '2025-12' } })
    }
    await page.route(ROTA_DO_USO, trocada)
    await irPelaNavegacao(page, 'Uso', hasTouch)

    const principal = page.getByRole('main')
    await expect(principal).toContainText('Último dia fechado: 31/12/2025. Mês: dezembro de 2025, até 31/12.', { timeout: SIGN_IN_TIMEOUT_MS })
    const hojeNoNavegador = await page.evaluate(() => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date()))
    expect(diaDeVerdade).toBeDefined()
    await expect(principal).not.toContainText(hojeNoNavegador)
    await expect(principal).not.toContainText(comoDia(diaDeVerdade ?? ''))

    // A primeira escola: o dia nas três primeiras colunas (ou no primeiro bloco do cartão) e o mês nas três seguintes.
    const [primeira] = await usoNaTela(page)
    expect(primeira?.valores).toEqual(['1.234', '0', '1.023 bytes', '98.765', '12', '1,2 GB'])
    const titulosDosPeriodos = ['Dia 31/12/2025', 'Mês: dezembro de 2025, até 31/12']
    if (await page.getByRole('table').isVisible()) {
      for (const titulo of titulosDosPeriodos) await expect(page.getByRole('columnheader', { name: titulo })).toBeVisible()
      await expect(page.getByRole('columnheader', { name: 'Tarefas em segundo plano' })).toHaveCount(2)
    } else {
      const cartao = principal.getByRole('listitem').first()
      // O cartão traz, depois da infra, o grupo da IA (camada-ia, 8.0): a conferência é a dos dois períodos da infra, que vêm primeiro.
      expect((await cartao.getByRole('heading', { level: 3 }).allTextContents()).slice(0, titulosDosPeriodos.length)).toEqual(titulosDosPeriodos)
      expect((await cartao.getByRole('term').allTextContents()).slice(0, MEDIDAS_DA_INFRA)).toEqual(['Requisições', 'Tarefas em segundo plano', 'Armazenamento', 'Requisições', 'Tarefas em segundo plano', 'Armazenamento'])
    }
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('IA 14.4: chamadas, tokens, reais, custo por aluno, porcentagem e reserva ficam inteiros na linha, a 360 e a 1366 px, e a porcentagem vem em texto', async ({ page, hasTouch }) => {
    test.slow()
    await novoPainel('nenhum')
    const operador = await novoOperador()
    const grande: UsoDeIaDaEscolaDoPainel = {
      hoje: { execucoes: 9, chamadas: 1_234_567, tokens: 987_654_321, custoMicros: 12_345_678_000_000, chamadasPeloProvedorDeReserva: 2_345_678 },
      mes: { execucoes: 90, chamadas: 7_654_321, tokens: 1_987_654_321, custoMicros: 98_765_432_000_000, chamadasPeloProvedorDeReserva: 3_456_789 },
      alunosAtivos: 112,
      valorPorAlunoMicros: 5_000_000,
      origemDoValor: 'rede',
      porcentagem: 1234,
      situacao: 'definido',
    }
    // Duas tarefas, para o número da lista fechada (sem linha na tela) não ser o do total.
    const paradas = {
      hoje: 1_111_111,
      mes: 2_222_222,
      porTarefa: [
        { tarefa: 'gerar_atividade_objetiva' as const, hoje: 1_000_000, mes: 2_000_000 },
        { tarefa: 'classificar_secoes' as const, hoje: 111_111, mes: 222_222 },
      ],
    }
    await trocarAPrimeiraDaResposta(page, ROTA_DO_USO, (escola) => ({ ...escola, ia: grande, noLimite: paradas }))
    await entrarNaOperacao(page, operador, hasTouch)
    await irPelaNavegacao(page, 'Uso', hasTouch)
    const reais = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    // A porcentagem é texto ("1.234% do orçamento"), nunca só cor; os números não quebram em duas linhas. A reserva de hoje não tem coluna: a da tela é a do mês.
    await conferirQueCadaNumeroFicaEmUmaLinha(page, [
      '1.234.567',
      '987.654.321',
      `R$ ${reais.format(12_345_678)}`,
      '7.654.321',
      '1.987.654.321',
      `R$ ${reais.format(98_765_432)}`,
      `R$ ${reais.format(98_765_432 / 112)} de R$ 5,00`,
      '1.234% do orçamento',
      '3.456.789',
      // As paradas no limite (agentes, 10.0): cada número fica na mesma linha da palavra dele.
      '1.111.111 hoje',
      '2.222.222 no mês',
    ])
    expect(await horizontalOverflow(page)).toBe(0)
    // Aberta a lista por tarefa da escola trocada (a primeira), os números de cada uma também ficam inteiros.
    await acionar(page.getByRole('main').getByRole('button', { name: /Ver por tarefa/ }).first(), hasTouch)
    await conferirQueCadaNumeroFicaEmUmaLinha(page, ['1.000.000 hoje', '2.000.000 no mês', '111.111 hoje', '222.222 no mês'])
    expect(await horizontalOverflow(page)).toBe(0)
    await expect(page.getByRole('main')).toContainText('IA (hoje, até agora, e mês)')
    await expect(page.getByRole('main')).toContainText('A infra mostra o último dia fechado; a IA mostra hoje, até agora, e o mês corrente.')
  })

  test('Paradas no limite: a escola com cortes e a sem, "Ver por tarefa" com os nomes em português, sem rolagem de lado', async ({ page, hasTouch }) => {
    test.slow()
    // Duas escolas sem uso, que a ordem por nome põe na primeira página: só uma delas com execuções cortadas, de duas tarefas.
    const comCortes = await umaEscolaNoBanco()
    const semCortes = await umaEscolaNoBanco()
    await semearParadasNoLimite(comCortes.id, [
      { tarefa: 'gerar_atividade_objetiva', quantas: 2 },
      { tarefa: 'classificar_secoes', quantas: 1 },
    ])
    await soComAsEscolas(page, [comCortes.id, semCortes.id])
    await entrarNaOperacao(page, await novoOperador(), hasTouch)
    const primeira = respostaDoUso(page, 1, 'nome')
    await irPelaNavegacao(page, 'Uso', hasTouch)
    const lida = (await (await primeira).json()) as UsoDoPainelResponse
    const paradas = lida.itens.find((escola) => escola.id === comCortes.id)?.noLimite
    expect(paradas?.porTarefa.map((tarefa) => tarefa.tarefa)).toEqual(['gerar_atividade_objetiva', 'classificar_secoes'])

    const linha = linhaDaEscola(page, hasTouch, comCortes.nome)
    const vizinha = linhaDaEscola(page, hasTouch, semCortes.nome)
    await expect(linha).toContainText(`${numero.format(paradas?.hoje ?? -1)} hoje · ${numero.format(paradas?.mes ?? -1)} no mês`)
    await expect(vizinha).toContainText('0 hoje · 0 no mês')
    await expect(vizinha.getByRole('button', { name: /Ver por tarefa/ })).toHaveCount(0)

    const botao = linha.getByRole('button', { name: /Ver por tarefa/ })
    await expect(botao).toHaveAttribute('aria-expanded', 'false')
    expect((await botao.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(ALVO_MINIMO_PX)
    await acionar(botao, hasTouch)
    await expect(botao).toHaveAttribute('aria-expanded', 'true')
    await expect(linha.getByRole('listitem').filter({ hasText: 'Atividade objetiva' })).toBeVisible()
    await expect(linha.getByRole('listitem').filter({ hasText: 'Classificação do material' })).toBeVisible()
    await expect(linha).not.toContainText(/classificar_secoes|gerar_atividade_objetiva/)
    // Com as duas tarefas abertas: a página não rola de lado, nem de cima a baixo no Chromebook.
    await paginaNaoRola(page)
    // No computador, a região da lista também não: o `sr-only` das colunas da direita escapava do recorte da tabela e a esticava para um vazio.
    if (!hasTouch) {
      const sobraDeLado = await page.getByRole('region', { name: 'Uso por escola' }).evaluate((regiao) => regiao.scrollWidth - regiao.clientWidth)
      expect(sobraDeLado, 'a região "Uso por escola" rola de lado').toBe(0)
    }
    expect(await seriousViolations(page)).toEqual([])
  })

  test('Paradas no limite: o segundo operador na mesma aba não vê o que o primeiro abriu', async ({ page, hasTouch }) => {
    test.slow()
    const escola = await umaEscolaNoBanco()
    await semearParadasNoLimite(escola.id, [{ tarefa: 'gerar_atividade_objetiva', quantas: 1 }])
    await soComAsEscolas(page, [escola.id])
    await entrarNaOperacao(page, await novoOperador(), hasTouch)
    await irPelaNavegacao(page, 'Uso', hasTouch)
    const linha = linhaDaEscola(page, hasTouch, escola.nome)
    const botao = linha.getByRole('button', { name: /Ver por tarefa/ })
    const tarefa = linha.getByRole('listitem').filter({ hasText: 'Atividade objetiva' })
    await acionar(botao, hasTouch)
    await expect(tarefa).toBeVisible()

    await activate(page, 'Sair', hasTouch)
    await preencherAEntradaDaOperacao(page, await novoOperador(), hasTouch)
    await irPelaNavegacao(page, 'Uso', hasTouch)
    await expect(botao).toHaveAttribute('aria-expanded', 'false', { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(tarefa).toHaveCount(0)
  })

  test('IA: a ordem por custo vai à barra e ao pedido, e a tela fica na ordem da resposta', async ({ page, hasTouch }) => {
    test.slow()
    await umaEscolaNoBanco()
    const operador = await novoOperador()
    await entrarNaOperacao(page, operador, hasTouch)
    await irPelaNavegacao(page, 'Uso', hasTouch)
    const resposta = respostaDoUso(page, 1, 'custo')
    await activate(page, 'Mais custo de IA no mês', hasTouch)
    const porCusto = (await (await resposta).json()) as UsoDoPainelResponse
    await expect(page).toHaveURL(/\/operacao\/uso\?pagina=1&ordem=custo$/)
    await expect(page.getByRole('button', { name: 'Mais custo de IA no mês' })).toHaveAttribute('aria-pressed', 'true')
    // A ordem que a API dá é a da integração da 5.0 (`painel-leitura.int.test.ts`): aqui o que se prova é o pedido, o endereço, o botão marcado e a tela na ordem da resposta.
    await expect.poll(() => nomesNaTela(page)).toEqual(porCusto.itens.map((escola) => escola.nome))
  })

  test('IA: "Definir orçamento" abre o diálogo da escola da linha, com alvo de 24 px, e "Cancelar" devolve o foco ao botão', async ({ page, hasTouch }) => {
    test.slow()
    const escola = await umaEscolaNoBanco()
    const operador = await novoOperador()
    await entrarNaOperacao(page, operador, hasTouch)
    await irPelaNavegacao(page, 'Uso', hasTouch)
    const nome = escola.nome
    const linha = linhaDaEscola(page, hasTouch, nome)
    await expect(linha).toContainText('sem orçamento definido', { timeout: SIGN_IN_TIMEOUT_MS })
    const definir = linha.getByRole('button', { name: /^Definir orçamento/ })
    const caixa = await definir.boundingBox()
    expect(caixa?.height ?? 0).toBeGreaterThanOrEqual(ALVO_MINIMO_PX)
    expect(caixa?.width ?? 0).toBeGreaterThanOrEqual(ALVO_MINIMO_PX)
    await acionar(definir, hasTouch)
    const orcamento = page.getByRole('dialog', { name: 'Orçamento de IA' })
    await expect(orcamento).toContainText(nome)
    await expect(orcamento.getByLabel('Valor por aluno por mês (R$)')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    expect(await horizontalOverflow(page)).toBe(0)
    await acionar(orcamento.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(orcamento).toHaveCount(0)
    await expect(definir).toBeFocused()
  })

  test('IA: "Ver meses" abre os 12 meses da escola da linha, com alvo de 24 px e sem rolagem de lado, e "Fechar" devolve o foco ao botão', async ({ page, hasTouch }) => {
    test.slow()
    const escola = await umaEscolaNoBanco()
    const operador = await novoOperador()
    await entrarNaOperacao(page, operador, hasTouch)
    await irPelaNavegacao(page, 'Uso', hasTouch)
    const verMeses = linhaDaEscola(page, hasTouch, escola.nome).getByRole('button', { name: /^Ver meses/ })
    await expect(verMeses).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    const caixa = await verMeses.boundingBox()
    expect(caixa?.height ?? 0).toBeGreaterThanOrEqual(ALVO_MINIMO_PX)
    expect(caixa?.width ?? 0).toBeGreaterThanOrEqual(ALVO_MINIMO_PX)
    // Os 12 meses anteriores a setembro de 2026: os três mais recentes com retrato, os outros nove "sem retrato (antes da medição)".
    const meses: MesDoUsoDeIaDaEscola[] = Array.from({ length: 12 }, (_, posicao) => ({
      mes: new Date(Date.UTC(2026, 8 - posicao, 1)).toISOString().slice(0, 7),
      execucoes: 1,
      chamadas: 12 + posicao,
      tokens: 3400,
      custoMicros: 1_500_000,
      chamadasPeloProvedorDeReserva: 0,
      alunosAtivos: posicao < 3 ? 10 : null,
      valorPorAlunoMicros: posicao < 3 ? 5_000_000 : null,
      origemDoValor: posicao < 3 ? 'rede' : null,
      porcentagem: posicao < 3 ? 3 : null,
      situacao: posicao < 3 ? 'definido' : 'sem_retrato',
    }))
    await page.route((url) => url.pathname === `/v1/operacao/escolas/${escola.id}/uso-ia`, (rota) => rota.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ meses }) }))
    await acionar(verMeses, hasTouch)
    const dialogo = page.getByRole('dialog', { name: 'Meses de IA' })
    await expect(dialogo.getByRole('listitem')).toHaveCount(12, { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(dialogo.getByRole('heading', { level: 3 }).first()).toHaveText('setembro de 2026')
    await expect(dialogo.getByText('sem retrato (antes da medição)')).toHaveCount(9)
    await expect(dialogo.getByText('3% do orçamento')).toHaveCount(3)
    expect(await horizontalOverflow(page)).toBe(0)
    await acionar(dialogo.getByRole('button', { name: 'Fechar' }), hasTouch)
    await expect(dialogo).toHaveCount(0)
    await expect(verMeses).toBeFocused()
  })

  test('Ver meses: erro com "Tentar de novo", o carregando e o vazio sem mês com retrato, sem rolagem de lado', async ({ page, hasTouch }) => {
    test.slow()
    const escola = await umaEscolaNoBanco()
    const operador = await novoOperador()
    await entrarNaOperacao(page, operador, hasTouch)
    await irPelaNavegacao(page, 'Uso', hasTouch)
    const verMeses = linhaDaEscola(page, hasTouch, escola.nome).getByRole('button', { name: /^Ver meses/ })
    const doUsoDeIa = (url: URL) => url.pathname === `/v1/operacao/escolas/${escola.id}/uso-ia`
    const semRetrato = Array.from({ length: 12 }, (_, posicao) => ({
      mes: new Date(Date.UTC(2026, 8 - posicao, 1)).toISOString().slice(0, 7),
      execucoes: 0,
      chamadas: 0,
      tokens: 0,
      custoMicros: 0,
      chamadasPeloProvedorDeReserva: 0,
      alunosAtivos: null,
      valorPorAlunoMicros: null,
      origemDoValor: null,
      porcentagem: null,
      situacao: 'sem_retrato',
    }))
    // O 503 duas vezes (a tela repete uma): a mensagem e o "Tentar de novo". A leitura seguinte fica segura até o teste ver o carregando, e vem vazia.
    let soltar: () => void = () => undefined
    const segura = new Promise<void>((resolver) => {
      soltar = resolver
    })
    let pedidos = 0
    await page.route(doUsoDeIa, async (rota) => {
      pedidos++
      if (pedidos <= 2) return rota.fulfill({ status: 503, contentType: 'application/json', body: envelope('INDISPONIVEL_TENTE_DE_NOVO') })
      await segura
      return rota.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ meses: semRetrato }) })
    })
    await acionar(verMeses, hasTouch)
    const dialogo = page.getByRole('dialog', { name: 'Meses de IA' })
    await expect(dialogo.getByRole('alert')).toHaveText('Não foi possível carregar.', { timeout: SIGN_IN_TIMEOUT_MS })
    expect(await horizontalOverflow(page)).toBe(0)
    await acionar(dialogo.getByRole('button', { name: 'Tentar de novo' }), hasTouch)
    await expect(dialogo.getByRole('status').filter({ hasText: 'Carregando os meses…' })).toBeVisible()
    soltar()
    await expect(dialogo).toContainText('Ainda não há mês fechado com retrato.')
    await expect(dialogo.getByRole('listitem')).toHaveCount(0)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('a escola criada pela tela entra no Uso com zero, mesmo com o Uso aberto há pouco no cache', async ({ page, hasTouch }) => {
    test.slow()
    await umaEscolaNoBanco()
    const rede = await criarRedeDoPainel()
    const operador = await novoOperador()
    await entrarNaOperacao(page, operador, hasTouch)

    // O Uso visitado antes da criação: a primeira página por nome fica no cache.
    const antes = respostaDoUso(page, 1, 'nome')
    await irPelaNavegacao(page, 'Uso', hasTouch)
    await antes
    await expect.poll(() => nomesNaTela(page), { timeout: SIGN_IN_TIMEOUT_MS }).not.toEqual([])
    // O relógio do navegador para aqui (os temporizadores seguem): o cache do Uso não envelhece sozinho durante o teste, e
    // só a criação da escola pode fazê-lo buscar de novo.
    await page.clock.setFixedTime(new Date())

    await irPelaNavegacao(page, 'Escolas', hasTouch)
    const nome = nomeQueVemPrimeiro('Escola sintética do uso')
    const endereco = `uso-${crypto.randomUUID().slice(0, 8)}`
    await activate(page, 'Nova escola', hasTouch)
    const dialogo = page.getByRole('dialog')
    await dialogo.getByLabel('Rede').selectOption(rede.id, { timeout: SIGN_IN_TIMEOUT_MS })
    await dialogo.getByLabel('Nome da escola').fill(nome)
    await dialogo.getByLabel('Endereço da escola').fill(endereco)
    await activate(page, 'Revisar', hasTouch)
    await activate(page, 'Criar escola', hasTouch)
    await expect(page.getByRole('status').filter({ hasText: `Escola ${nome} criada.` })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    expect(await escolasComOEndereco(endereco)).toHaveLength(1)

    // De volta ao Uso: a página busca de novo, e a escola nova, sem uso consolidado, aparece com zero no dia e no mês.
    const depois = respostaDoUso(page, 1, 'nome')
    await irPelaNavegacao(page, 'Uso', hasTouch)
    const lista = (await (await depois).json()) as UsoDoPainelResponse
    expect(lista.itens.map((escola) => escola.nome)).toContain(nome)
    await expect.poll(async () => (await usoNaTela(page)).find((escola) => escola.nome === nome)?.valores).toEqual(['0', '0', '0 bytes', '0', '0', '0 bytes'])
    expect(await horizontalOverflow(page)).toBe(0)
  })
})
