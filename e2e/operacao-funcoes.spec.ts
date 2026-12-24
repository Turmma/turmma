import type { Locator, Page, Request, Route } from '@playwright/test'
import { funcaoDaOperacaoResponseSchema, funcoesDaEscolaNaOperacaoResponseSchema, funcoesDaOperacaoResponseSchema, type SuspensaoDaTurmma } from '../packages/shared/src/operacao/funcoes.ts'
import { criarOperadorComSegundoFator as criarOperador, codigoDoOperador, removerContaSintetica, removerOperador, retomarNaEscolaNoBanco, suspenderPelaCoordenacaoNoBanco, type OperadorDeTeste } from './support/operacao.ts'
import { removerEscolaSemConvite, semearEscolaDoConvite, type EscolaDoConvite } from './support/painel.ts'
import { suspenderFuncaoPelaTurmma, suspensoesDaTurmmaNoBanco } from './support/governanca.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { expect, loadUnthrottled, test } from './support/profiles.ts'
import { activate, entrarNaOperacao, SIGN_IN_TIMEOUT_MS } from './support/operacao-screen.ts'
import { ALVO_DE_TOQUE_PRINCIPAL_PX, horizontalOverflow, larguraExcedenteDoDialogo, seriousViolations } from './support/checks.ts'

/**
 * Funções, a terceira aba da Operação (agentes, F11, tarefa 12.0; RF8 e RF10), nos projetos `chromebook` e `celular`: o estado de cada função em todas as
 * escolas e, com uma escola escolhida pela busca, as três linhas (em todas, nesta escola, pela coordenação, só leitura); suspender e retomar com a
 * confirmação; e o que a tela faz com a resposta que chega depois, com o operador seguinte e com a suspensão que já saiu. A retomada ponta a ponta (a
 * suspensão pela tela e o efeito na escola) é do Validador (`5_task.md`, "o caso em que a Turmma retoma"): aqui a retomada é provada pela tela.
 *
 * **Nenhum caso grava a suspensão em todas no banco:** ela valeria para todas as escolas do banco do e2e, que todos os specs usam em paralelo (o Painel da
 * coordenação, o Hoje do professor, o turno do Tutor). Onde a tela precisa dela, a escrita e o `emTodas` da leitura são trocados na rota
 * (`emTodasSoNaTela`), com o contrato de `packages/shared`; a rota está provada em `apps/api/test/operacao-funcoes-em-todas.int.test.ts`. A escrita numa
 * escola é real, na escola do caso.
 */

/** As sete funções, na ordem do catálogo, como a tela as nomeia (lidas aqui por extenso: a conferência é independente do código). */
const NOMES_DAS_FUNCOES = ['Conversa e ferramentas', 'Correção de objetiva', 'Adaptação', 'Classificação do material', 'Tutor com o aluno', 'Sinais para o professor', 'Resumo e alerta']
/** O motivo, em português, na ordem da lista fechada. */
const NOMES_DOS_MOTIVOS = [
  'Houve um incidente e a Turmma está apurando',
  'A função errou mais de uma vez',
  'A Turmma está trocando o modelo ou as instruções da função',
  'A Turmma está revendo a avaliação de impacto da função',
  'Pedido da escola',
]
const TEXTO_DO_503 = 'O Turmma está indisponível agora. Tente de novo em instantes.'
/** Qualquer chave de função ou de motivo da lista fechada com sublinhado: nunca na tela. */
const CHAVE_CRUA = /\b[a-z]+(?:_[a-z]+)+\b/

const ROTA_DAS_FUNCOES = (url: URL) => url.pathname === '/v1/operacao/funcoes'
const ROTA_DAS_FUNCOES_DA = (escolaId: string) => (url: URL) => url.pathname === `/v1/operacao/escolas/${escolaId}/funcoes`
const ROTA_DE_ESCRITA = /\/v1\/operacao\/(?:escolas\/[0-9a-f-]+\/)?funcoes\/[a-z_]+\/(?:suspender|retomar)$/

/** A dos casos que suspendem, na escola do caso ou só na tela. */
const FUNCAO_NA_ESCOLA = { chave: 'adaptacao', nome: 'Adaptação' } as const

const operadores: string[] = []
const escolas: EscolaDoConvite[] = []
const contas: string[] = []

async function novoOperador(): Promise<OperadorDeTeste> {
  const operador = await criarOperador()
  operadores.push(operador.operadorId)
  return operador
}

/** Uma escola com o nome que abre a lista por nome: está na primeira página que a busca lê. */
async function novaEscola(): Promise<EscolaDoConvite> {
  const escola = await semearEscolaDoConvite('sem_convite')
  escolas.push(escola)
  return escola
}

test.afterEach(async () => {
  for (const operadorId of operadores.splice(0)) await removerOperador(operadorId)
  for (const escola of escolas.splice(0)) await removerEscolaSemConvite(escola)
  for (const contaId of contas.splice(0)) await removerContaSintetica(contaId)
})

/**
 * A suspensão em todas **deste caso**, só no navegador (ver o topo). As leituras vão ao servidor, e só o `emTodas` da função do caso é trocado; a escrita
 * não chega a ele, e a resposta passa pelo mesmo contrato. Registrada antes de abrir a aba, para a primeira leitura já passar por aqui.
 */
async function emTodasSoNaTela(page: Page, funcao: { chave: string; nome: string }, apelido: string, inicial: SuspensaoDaTurmma | null = null) {
  let emTodas = inicial
  const corpos: unknown[] = []
  const trocar = <T extends { chave: string; emTodas: SuspensaoDaTurmma | null }>(lista: readonly T[]) => lista.map((f) => (f.chave === funcao.chave ? { ...f, emTodas } : f))
  await page.route(ROTA_DAS_FUNCOES, async (rota) => {
    const resposta = await rota.fetch()
    const lida = funcoesDaOperacaoResponseSchema.parse(await resposta.json())
    await rota.fulfill({ response: resposta, json: { funcoes: trocar(lida.funcoes) } })
  })
  await page.route(
    (url) => /^\/v1\/operacao\/escolas\/[0-9a-f-]+\/funcoes$/.test(url.pathname),
    async (rota) => {
      const resposta = await rota.fetch()
      const lida = funcoesDaEscolaNaOperacaoResponseSchema.parse(await resposta.json())
      await rota.fulfill({ response: resposta, json: { funcoes: trocar(lida.funcoes) } })
    },
  )
  await page.route(
    (url) => url.pathname === `/v1/operacao/funcoes/${funcao.chave}/suspender` || url.pathname === `/v1/operacao/funcoes/${funcao.chave}/retomar`,
    async (rota) => {
      const corpo: unknown = rota.request().postDataJSON()
      corpos.push(corpo)
      const suspender = new URL(rota.request().url()).pathname.endsWith('/suspender')
      emTodas = suspender ? { suspensaEm: new Date().toISOString(), motivo: (corpo as { motivo: SuspensaoDaTurmma['motivo'] }).motivo, suspensaPor: apelido } : null
      await rota.fulfill({ status: 200, headers: { 'cache-control': 'no-store' }, json: funcaoDaOperacaoResponseSchema.parse({ chave: funcao.chave, nome: funcao.nome, emTodas }) })
    },
  )
  return { corpos }
}

const tocar = (alvo: Locator, hasTouch: boolean) => (hasTouch ? alvo.tap() : alvo.click())
const dialogo = (page: Page) => page.getByRole('alertdialog')
const cartao = (page: Page, nome: string) => page.locator('li[data-funcao]').filter({ has: page.getByRole('heading', { level: 3, name: nome, exact: true }) })
const link = (page: Page) => page.getByRole('navigation', { name: 'Operação' }).getByRole('link', { name: 'Funções' })
const nomeNoNumero = (total: number) => `${new Intl.NumberFormat('pt-BR').format(total)} ${total === 1 ? 'escola' : 'escolas'}`

/** Os botões do primeiro cartão inteiros à vista, sem rolar: a 1366 × 768, com a escola escolhida, o topo não pode tomar a janela (regra 50, item 1). */
async function botoesDoPrimeiroCartaoAVista(page: Page): Promise<void> {
  const botoes = await page.locator('li[data-funcao]').first().getByRole('button').all()
  expect(botoes.length).toBeGreaterThan(0)
  for (const botao of botoes) await expect(botao).toBeInViewport({ ratio: 1 })
}

/** Com um termo que acha várias escolas, as achadas não fazem a página rolar. */
async function buscaComAchadasNaoRola(page: Page): Promise<void> {
  const campo = page.getByLabel('Buscar escola pelo nome')
  await campo.fill('Escola')
  await expect(page.getByRole('list', { name: 'Escolas achadas' }).getByRole('button')).toHaveCount(5)
  await paginaNaoRola(page)
  expect(await horizontalOverflow(page)).toBe(0)
  await campo.fill('')
  await expect(page.getByRole('list', { name: 'Escolas achadas' })).toHaveCount(0)
}

/**
 * A caixa das achadas é um popup sobre a lista (regra 50, item 11; WCAG 2.4.11): o Tab que passa do "Ler mais" a fecha e o focado fica à vista; o "Ler mais"
 * acionado nela não a fecha (o botão se desliga e o Chromium tira o foco dele); o Escape numa achada fecha, devolve o foco ao campo e guarda o termo.
 */
async function caixaDasAchadasFechaComOFoco(page: Page): Promise<void> {
  const campo = page.getByLabel('Buscar escola pelo nome')
  const lista = page.getByRole('list', { name: 'Escolas achadas' })
  const lerMais = page.getByRole('button', { name: 'Ler mais escolas' })

  await campo.fill('Escola')
  await expect(lista.getByRole('button')).toHaveCount(5)
  await expect(lerMais).toBeVisible()
  for (let passo = 0; passo < 10 && (await lista.count()) > 0; passo++) await page.keyboard.press('Tab')
  await expect(lista).toHaveCount(0)
  // O focado não está coberto: nos quatro pontos, 4 px para dentro, o que está por cima é ele.
  const cortado = await page.evaluate(() => {
    const focado = document.activeElement as HTMLElement
    const caixa = focado.getBoundingClientRect()
    const pontos = [
      [caixa.left + 4, caixa.top + 4],
      [caixa.right - 4, caixa.top + 4],
      [caixa.left + 4, caixa.bottom - 4],
      [caixa.right - 4, caixa.bottom - 4],
    ] as const
    return pontos.filter(([x, y]) => !focado.contains(document.elementFromPoint(x, y))).length
  })
  expect(cortado).toBe(0)

  // "Ler mais" dentro da caixa: ela segue aberta, com o foco nela.
  await campo.focus()
  const segunda = page.waitForResponse((resposta) => new URL(resposta.url()).searchParams.get('pagina') === '2')
  await lerMais.click()
  await segunda
  await expect(lista.getByRole('button')).toHaveCount(5)
  expect(await lista.evaluate((elemento) => elemento.closest('[tabindex="-1"]')?.contains(document.activeElement) ?? false)).toBe(true)

  await campo.fill('Escola')
  await campo.focus()
  await page.keyboard.press('Tab')
  await expect(lista.getByRole('button').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(lista).toHaveCount(0)
  await expect(campo).toBeFocused()
  await expect(campo).toHaveValue('Escola')
  await campo.fill('')
}

/**
 * No celular a caixa das achadas está no fluxo da página: se ela saísse quando o campo perde o foco, o que vem abaixo subiria antes do clique e o primeiro toque
 * num botão de função se perderia. Com o termo digitado, um toque só abre o diálogo daquele botão. A ancoragem de rolagem é desligada: no Chromium, com a
 * página rolada, ela compensa a saída e esconde o defeito, e nem todo navegador de celular a tem.
 */
async function umToqueComOTermoAbreODialogo(page: Page, escola: EscolaDoConvite): Promise<void> {
  await page.addStyleTag({ content: '* { overflow-anchor: none !important }' })
  const campo = page.getByLabel('Buscar escola pelo nome')
  await campo.fill('Escola')
  await expect(page.getByRole('list', { name: 'Escolas achadas' }).getByRole('button')).toHaveCount(5)
  const funcao = NOMES_DAS_FUNCOES[0] ?? ''
  await cartao(page, funcao).getByRole('button', { name: /^Suspender nesta escola/ }).tap()
  await expect(dialogo(page).getByRole('heading', { name: `Suspender a função ${funcao}` })).toBeVisible()
  await expect(dialogo(page)).toContainText(escola.nome)
  await dialogo(page).getByRole('button', { name: 'Cancelar' }).tap()
  await expect(dialogo(page)).toHaveCount(0)
  await campo.fill('')
}

/** Entra, vai à aba Funções e espera as sete funções. Devolve o número de escolas que a API deu (o da confirmação em todas). */
async function abrirFuncoes(page: Page, operador: OperadorDeTeste, hasTouch: boolean): Promise<number> {
  // O assunto destes casos não é a carga: sem o limite de rede na primeira, o caso cabe no prazo (quanto a operação leva para baixar é do orçamento do build).
  await loadUnthrottled(page, () => entrarNaOperacao(page, operador, hasTouch))
  const lida = page.waitForResponse((resposta) => {
    const url = new URL(resposta.url())
    return url.pathname === '/v1/operacao/escolas' && url.searchParams.get('pagina') === '1' && resposta.ok()
  })
  await tocar(link(page), hasTouch)
  await expect(page).toHaveURL(/\/operacao\/funcoes$/)
  await expect(page).toHaveTitle('Funções · Operação Turmma')
  await expect(page.getByRole('heading', { level: 3 })).toHaveText(NOMES_DAS_FUNCOES, { timeout: SIGN_IN_TIMEOUT_MS })
  return ((await (await lida).json()) as { total: number }).total
}

/** Escolhe a escola pela busca: digita o nome inteiro e toca na achada. */
async function escolherPelaBusca(page: Page, escola: EscolaDoConvite, hasTouch: boolean): Promise<void> {
  await page.getByLabel('Buscar escola pelo nome').fill(escola.nome)
  await tocar(page.getByRole('list', { name: 'Escolas achadas' }).getByRole('button').filter({ hasText: escola.nome }), hasTouch)
  await expect(page.getByRole('heading', { level: 2, name: `Funções na escola ${escola.nome}` })).toBeVisible()
}

test.describe('Funções: suspender e retomar, numa escola ou em todas (agentes, 12.0)', () => {
  test('em todas: as sete funções, cancelar não suspende, o motivo em português', async ({ page, hasTouch }) => {
    test.slow()
    const funcao = FUNCAO_NA_ESCOLA
    await novaEscola()
    await novaEscola()
    const operador = await novoOperador()
    const total = await abrirFuncoes(page, operador, hasTouch)
    expect(total).toBeGreaterThanOrEqual(2)
    const dela = cartao(page, funcao.nome)
    const suspender = dela.getByRole('button', { name: /^Suspender em todas as escolas/ })
    const retomar = dela.getByRole('button', { name: /^Retomar em todas as escolas/ })

    // Cada uma das sete funções tem o botão dela, "Suspender" ou "Retomar"; a deste caso, sem suspensão, mostra só "Suspender". Nenhuma chave na tela.
    await expect(page.getByRole('button', { name: /^(Suspender|Retomar) em todas as escolas/ })).toHaveCount(7)
    await expect(suspender).toHaveCount(1)
    await expect(retomar).toHaveCount(0)
    expect(await page.getByRole('main').innerText()).not.toMatch(CHAVE_CRUA)
    expect(await seriousViolations(page)).toEqual([])

    // Nenhum pedido de escrita em todas sai deste caso: a rota conta e aborta (um "Cancelar" ligado à confirmação suspenderia de verdade, em todas).
    let escritas = 0
    await page.route(
      (url) => url.pathname === `/v1/operacao/funcoes/${funcao.chave}/suspender` || url.pathname === `/v1/operacao/funcoes/${funcao.chave}/retomar`,
      async (rota) => {
        escritas++
        await rota.abort()
      },
    )

    // A confirmação diz a função, a abrangência com o número de escolas da API e o efeito; o motivo é obrigatório e da lista, em português.
    await tocar(suspender, hasTouch)
    await expect(dialogo(page)).toBeVisible()
    await expect(dialogo(page).getByRole('heading', { name: `Suspender a função ${funcao.nome}` })).toBeVisible()
    await expect(dialogo(page)).toContainText(`Em todas as escolas (${nomeNoNumero(total)})`)
    await expect(dialogo(page)).toContainText('Vale também para as escolas criadas depois')
    await expect(dialogo(page).getByLabel(/Motivo/).locator('option')).toHaveText(['Escolha o motivo', ...NOMES_DOS_MOTIVOS])
    expect(await dialogo(page).innerText()).not.toMatch(CHAVE_CRUA)
    await expect(dialogo(page).getByRole('button', { name: `Suspender ${funcao.nome}`, exact: true })).toBeDisabled()
    expect(await larguraExcedenteDoDialogo(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])

    // Cancelar não suspende, com o motivo já escolhido e o confirmar ligado: nenhum pedido de escrita sai, e a lista segue sem "Retomar".
    await dialogo(page).getByLabel(/Motivo/).selectOption({ label: NOMES_DOS_MOTIVOS[1] ?? '' })
    await expect(dialogo(page).getByRole('button', { name: `Suspender ${funcao.nome}`, exact: true })).toBeEnabled()
    await tocar(dialogo(page).getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(dialogo(page)).toHaveCount(0)
    await expect(retomar).toHaveCount(0)
    expect(escritas).toBe(0)
  })

  test('em todas: suspender anuncia e devolve o foco, e retomar diz o que volta', async ({ page, hasTouch }) => {
    test.slow()
    const funcao = FUNCAO_NA_ESCOLA
    const operador = await novoOperador()
    const { corpos } = await emTodasSoNaTela(page, funcao, operador.apelido)
    await abrirFuncoes(page, operador, hasTouch)
    const dela = cartao(page, funcao.nome)
    const suspender = dela.getByRole('button', { name: /^Suspender em todas as escolas/ })
    const retomar = dela.getByRole('button', { name: /^Retomar em todas as escolas/ })

    // Suspender: o motivo escolhido pelo nome vai como chave, o anúncio, a linha com "Retomar" e o foco nele.
    await tocar(suspender, hasTouch)
    await dialogo(page).getByLabel(/Motivo/).selectOption({ label: NOMES_DOS_MOTIVOS[1] ?? '' })
    await tocar(dialogo(page).getByRole('button', { name: `Suspender ${funcao.nome}`, exact: true }), hasTouch)
    await expect(dialogo(page)).toHaveCount(0)
    await expect(page.getByRole('status').filter({ hasText: `A função "${funcao.nome}" está suspensa em todas as escolas.` })).toBeVisible()
    await expect(retomar).toBeFocused()
    await expect(dela).toContainText(`Motivo: ${NOMES_DOS_MOTIVOS[1] ?? ''}.`)
    expect(corpos).toEqual([{ motivo: 'erro_recorrente' }])
    expect(await page.getByRole('main').innerText()).not.toMatch(CHAVE_CRUA)
    expect(await seriousViolations(page)).toEqual([])

    // Retomar: a confirmação diz o que volta a funcionar, não pede motivo, e a linha volta a "Suspender" com o foco nele.
    await tocar(retomar, hasTouch)
    await expect(dialogo(page).getByRole('heading', { name: `Retomar a função ${funcao.nome}` })).toBeVisible()
    await expect(dialogo(page)).toContainText('volta a funcionar nas escolas em que a suspensão em todas era a única que a segurava')
    await expect(dialogo(page).getByLabel(/Motivo/)).toHaveCount(0)
    await tocar(dialogo(page).getByRole('button', { name: `Retomar ${funcao.nome}`, exact: true }), hasTouch)
    await expect(dialogo(page)).toHaveCount(0)
    await expect(suspender).toBeFocused()
    await expect(page.getByRole('status').filter({ hasText: `A suspensão da função "${funcao.nome}" em todas as escolas foi retomada.` })).toBeVisible()
    expect(corpos).toEqual([{ motivo: 'erro_recorrente' }, {}])
  })

  test('o clique duplo em confirmar manda um pedido só, e uma suspensão', async ({ page, hasTouch }) => {
    test.slow()
    const escola = await novaEscola()
    const operador = await novoOperador()
    await abrirFuncoes(page, operador, hasTouch)
    await escolherPelaBusca(page, escola, hasTouch)
    let pedidos = 0
    // A resposta demora, para o segundo clique cair com o pedido ainda no ar.
    await page.route(ROTA_DE_ESCRITA, async (rota: Route) => {
      pedidos++
      await new Promise((resolver) => setTimeout(resolver, 600))
      await rota.fallback()
    })
    await tocar(cartao(page, FUNCAO_NA_ESCOLA.nome).getByRole('button', { name: /^Suspender nesta escola/ }), hasTouch)
    await dialogo(page).getByLabel(/Motivo/).selectOption({ label: NOMES_DOS_MOTIVOS[0] ?? '' })
    const confirmar = dialogo(page).getByRole('button', { name: `Suspender ${FUNCAO_NA_ESCOLA.nome}`, exact: true })
    // Dois cliques na mesma tarefa do navegador, antes de qualquer resposta: o segundo não espera o botão (que some com o diálogo).
    await confirmar.evaluate((botao: HTMLElement) => {
      botao.click()
      botao.click()
    })
    await expect(dialogo(page)).toHaveCount(0)
    expect(pedidos).toBe(1)
    expect(await suspensoesDaTurmmaNoBanco(escola.id, FUNCAO_NA_ESCOLA.chave)).toHaveLength(1)
  })

  test('com a escola escolhida: três linhas por função, cada botão só no que existe, a da coordenação só leitura; sem rolagem a 1366 × 768 e a 360 px', async ({ page, hasTouch }) => {
    test.slow()
    const funcao = FUNCAO_NA_ESCOLA
    // As achadas de "Escola" vêm do que este caso semeia: o banco do e2e é de todos os specs, e numa fatia da esteira o caso roda com ele quase vazio. São
    // seis: uma a mais que as cinco da caixa, para o 5 das asserções ser o corte da tela em qualquer banco. A escolhida é a última semeada, e na ordem por
    // nome vem antes das outras cinco deste caso.
    for (let outra = 0; outra < 5; outra++) await novaEscola()
    const escola = await novaEscola()
    const operador = await novoOperador()
    await emTodasSoNaTela(page, funcao, operador.apelido, { suspensaEm: new Date().toISOString(), motivo: 'incidente', suspensaPor: operador.apelido })
    // Há mais escolas que as lidas, para o "Ler mais" existir na caixa das achadas: só o total da primeira página muda, na tela.
    await page.route(
      (url) => url.pathname === '/v1/operacao/escolas' && url.searchParams.get('pagina') === '1',
      async (rota) => {
        const resposta = await rota.fetch()
        const lida = (await resposta.json()) as { total: number }
        await rota.fulfill({ response: resposta, json: { ...lida, total: Math.max(lida.total, 40) } })
      },
    )
    await abrirFuncoes(page, operador, hasTouch)
    await buscaComAchadasNaoRola(page)
    // A mesma função com as três suspensões vigentes: a da Turmma em todas (só na tela), a da Turmma só nesta escola e a da coordenação (no banco).
    await suspenderFuncaoPelaTurmma(escola.id, funcao.chave, 'a_pedido_da_escola')
    contas.push(await suspenderPelaCoordenacaoNoBanco(escola.id, funcao.chave))
    await escolherPelaBusca(page, escola, hasTouch)

    const dela = cartao(page, funcao.nome)
    await expect(dela.locator('[data-linha-da-funcao]')).toHaveCount(3, { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(dela.locator('[data-linha-da-funcao]').nth(0)).toContainText('Em todas as escolas')
    await expect(dela.locator('[data-linha-da-funcao]').nth(1)).toContainText('Nesta escola')
    await expect(dela.locator('[data-linha-da-funcao]').nth(1)).toContainText('Pedido da escola')
    await expect(dela.locator('[data-linha-da-funcao]').nth(2)).toContainText('Pela coordenação')
    await expect(dela.locator('[data-linha-da-funcao]').nth(2)).toContainText('Sem motivo registrado.')
    await expect(dela.locator('[data-linha-da-funcao]').nth(2)).toContainText('Esta tela só mostra: a escola retoma a dela.')
    // "Retomar" nas duas da Turmma, nenhum botão na da coordenação.
    await expect(dela.getByRole('button')).toHaveCount(2)
    await expect(dela.getByRole('button', { name: /^Retomar em todas as escolas/ })).toBeVisible()
    await expect(dela.getByRole('button', { name: /^Retomar nesta escola/ })).toBeVisible()
    await expect(dela.locator('[data-linha-da-funcao$=":coordenacao"]').getByRole('button')).toHaveCount(0)
    // As outras seis: nesta escola, só "Suspender". Em todas, cada função tem um botão, "Suspender" ou "Retomar".
    await expect(page.getByRole('button', { name: /^Suspender nesta escola/ })).toHaveCount(6)
    await expect(page.getByRole('button', { name: /^Retomar nesta escola/ })).toHaveCount(1)
    await expect(page.getByRole('button', { name: /^(Suspender|Retomar) em todas as escolas/ })).toHaveCount(7)
    await expect(page.locator('[data-linha-da-funcao$=":coordenacao"]').getByRole('button')).toHaveCount(0)
    expect(await page.getByRole('main').innerText()).not.toMatch(CHAVE_CRUA)

    // O botão tocado saiu da tela: o foco está no título da lista.
    await expect(page.getByRole('heading', { level: 2, name: `Funções na escola ${escola.nome}` })).toBeFocused()

    // RF23: no Chromebook a página não rola (a lista rola por dentro, com as três linhas de todas as funções); no celular nada rola de lado e o toque cabe.
    await paginaNaoRola(page)
    expect(await horizontalOverflow(page)).toBe(0)
    if (!hasTouch) await botoesDoPrimeiroCartaoAVista(page)
    await buscaComAchadasNaoRola(page)
    if (!hasTouch) await caixaDasAchadasFechaComOFoco(page)
    else await umToqueComOTermoAbreODialogo(page, escola)
    if (hasTouch) {
      for (const botao of await page.getByRole('main').getByRole('button').all()) {
        const caixa = await botao.boundingBox()
        expect(caixa?.height ?? 0).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
      }
    }
    expect(await seriousViolations(page)).toEqual([])

    // O caminho de volta: "Ver todas as escolas" mostra a lista em todas, sem as linhas da escola.
    await tocar(page.getByRole('button', { name: 'Ver todas as escolas' }), hasTouch)
    await expect(page.getByRole('heading', { level: 2, name: 'Funções em todas as escolas' })).toBeVisible()
    await expect(page.locator('[data-linha-da-funcao$=":coordenacao"]')).toHaveCount(0)
    await expect(page.getByLabel('Buscar escola pelo nome')).toBeFocused()
  })

  test('A e depois B com a leitura de A segurada: a de A chega e não aparece em B; a mesma escola de novo não lê outra vez', async ({ page, hasTouch }) => {
    test.slow()
    const funcao = FUNCAO_NA_ESCOLA
    const a = await novaEscola()
    const b = await novaEscola()
    await suspenderFuncaoPelaTurmma(a.id, funcao.chave)
    const operador = await novoOperador()
    await abrirFuncoes(page, operador, hasTouch)

    let soltarA: () => void = () => undefined
    const portaDeA = new Promise<void>((resolver) => {
      soltarA = resolver
    })
    // A leitura de A fica no ar. Ao passar a B a tela a cancela (o TanStack aborta a consulta sem observador), e o que chega depois, se chegasse, iria à chave de A.
    let terminouA = false
    const fim = (pedido: Request) => {
      if (ROTA_DAS_FUNCOES_DA(a.id)(new URL(pedido.url()))) terminouA = true
    }
    page.on('requestfinished', fim)
    page.on('requestfailed', fim)
    await page.route(ROTA_DAS_FUNCOES_DA(a.id), async (rota) => {
      await portaDeA
      await rota.fallback().catch(() => undefined)
    })
    let leiturasDeB = 0
    page.on('request', (pedido) => {
      if (ROTA_DAS_FUNCOES_DA(b.id)(new URL(pedido.url()))) leiturasDeB++
    })

    // A é escolhida e a leitura dela fica no ar; a pessoa passa a B, que carrega.
    await page.getByLabel('Buscar escola pelo nome').fill(a.nome)
    await tocar(page.getByRole('list', { name: 'Escolas achadas' }).getByRole('button').filter({ hasText: a.nome }), hasTouch)
    await expect(page.getByRole('status').filter({ hasText: 'Carregando as funções da escola…' })).toBeVisible()
    await escolherPelaBusca(page, b, hasTouch)
    await expect(page.locator('[data-linha-da-funcao$=":na-escola"]')).toHaveCount(7, { timeout: SIGN_IN_TIMEOUT_MS })

    // A leitura de A termina agora (a resposta, ou o cancelamento); a ausência é afirmada depois dela: nenhuma suspensão de A em B.
    soltarA()
    await expect.poll(() => terminouA, { timeout: SIGN_IN_TIMEOUT_MS }).toBe(true)
    await expect(page.getByRole('heading', { level: 2, name: `Funções na escola ${b.nome}` })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Retomar nesta escola/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /^Suspender nesta escola/ })).toHaveCount(7)
    await expect(page.getByRole('main')).not.toContainText(a.nome)

    // B de novo: nada muda, e a leitura dela não sai outra vez.
    expect(leiturasDeB).toBe(1)
    await page.getByLabel('Buscar escola pelo nome').fill(b.nome)
    await tocar(page.getByRole('list', { name: 'Escolas achadas' }).getByRole('button').filter({ hasText: b.nome }), hasTouch)
    await expect(page.getByRole('heading', { level: 2, name: `Funções na escola ${b.nome}` })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Suspender nesta escola/ })).toHaveCount(7)
    expect(leiturasDeB).toBe(1)
  })

  test('a suspensão que já saiu: o diálogo fica com o aviso, a lista é lida de novo e o botão de confirmar sai; reabrir traz um diálogo limpo', async ({ page, hasTouch }) => {
    test.slow()
    const funcao = FUNCAO_NA_ESCOLA
    const escola = await novaEscola()
    await suspenderFuncaoPelaTurmma(escola.id, funcao.chave)
    const operador = await novoOperador()
    await abrirFuncoes(page, operador, hasTouch)
    await escolherPelaBusca(page, escola, hasTouch)
    const dela = cartao(page, funcao.nome)
    await tocar(dela.getByRole('button', { name: /^Retomar nesta escola/ }), hasTouch)
    await expect(dialogo(page)).toBeVisible()

    // Com o diálogo aberto, outra pessoa retoma: o pedido volta com `NAO_ENCONTRADO`.
    await retomarNaEscolaNoBanco(escola.id, funcao.chave)
    const leitura = page.waitForResponse((resposta) => ROTA_DAS_FUNCOES_DA(escola.id)(new URL(resposta.url())) && resposta.request().method() === 'GET')
    await tocar(dialogo(page).getByRole('button', { name: `Retomar ${funcao.nome}`, exact: true }), hasTouch)
    await expect(dialogo(page).getByRole('alert')).toHaveText('Essa suspensão já não está em vigor. A lista foi atualizada.')
    await leitura
    await expect(dialogo(page).getByRole('button', { name: `Retomar ${funcao.nome}`, exact: true })).toBeDisabled()
    await tocar(dialogo(page).getByRole('button', { name: 'Fechar' }), hasTouch)
    await expect(dialogo(page)).toHaveCount(0)

    // A lista já mostra a função sem suspensão na escola, e o diálogo que se abre agora é o de suspender, sem o aviso de antes.
    await expect(dela.getByRole('button', { name: /^Retomar nesta escola/ })).toHaveCount(0)
    await tocar(dela.getByRole('button', { name: /^Suspender nesta escola/ }), hasTouch)
    await expect(dialogo(page).getByRole('heading', { name: `Suspender a função ${funcao.nome}` })).toBeVisible()
    // Sem falha, o lugar do aviso fica vazio e escondido: nenhum `alert` na tela.
    await expect(dialogo(page).getByRole('alert')).toHaveCount(0)
  })

  test('sem sessão, o endereço das Funções leva à entrada da operação, sem ler nada', async ({ page }) => {
    let leituras = 0
    page.on('request', (pedido) => {
      const url = new URL(pedido.url())
      // A leitura é a da API; o documento da página (`/operacao/funcoes`) não conta.
      if (url.pathname.startsWith('/v1/operacao/') && url.pathname.endsWith('/funcoes')) leituras++
    })
    await page.goto('/operacao/funcoes')
    await expect(page).toHaveURL(/\/operacao\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.getByRole('heading', { name: 'Entrar na operação' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(0)
    expect(leituras).toBe(0)
  })

  test('outro operador na mesma aba não vê a escola nem a confirmação do primeiro, que sai pelo aviso de inatividade de dentro dela', async ({ page, hasTouch }) => {
    test.slow()
    const escola = await novaEscola()
    const primeiro = await novoOperador()
    const segundo = await novoOperador()
    await page.clock.install()
    await abrirFuncoes(page, primeiro, hasTouch)
    await escolherPelaBusca(page, escola, hasTouch)
    await expect(page.locator('[data-linha-da-funcao$=":na-escola"]')).toHaveCount(7, { timeout: SIGN_IN_TIMEOUT_MS })
    await tocar(cartao(page, FUNCAO_NA_ESCOLA.nome).getByRole('button', { name: /^Suspender nesta escola/ }), hasTouch)
    await expect(dialogo(page)).toBeVisible()

    // Parada com a confirmação aberta: o aviso aparece dentro dela, e só lá (o de fora ficaria inerte atrás do diálogo modal). O "Sair" é o dele.
    await page.clock.fastForward('00:27:30')
    const aviso = dialogo(page).getByRole('region', { name: 'Aviso de inatividade' })
    await expect(aviso).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.getByRole('region', { name: 'Aviso de inatividade' })).toHaveCount(1)
    await aviso.getByRole('button', { name: 'Sair' }).evaluate((botao: HTMLElement) => botao.click())
    await expect(page.getByRole('heading', { name: 'Entrar na operação' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await page.getByLabel('E-mail').fill(segundo.email)
    await page.getByLabel('Senha').fill(segundo.senha)
    await activate(page, /^Entrar$/, hasTouch)
    await expect(page.getByRole('heading', { name: 'Segundo fator' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await page.getByLabel('Código do aplicativo').fill(codigoDoOperador(segundo))
    await activate(page, /^Entrar$/, hasTouch)
    await expect(page.getByRole('banner')).toContainText(segundo.nome, { timeout: SIGN_IN_TIMEOUT_MS })

    await tocar(link(page), hasTouch)
    await expect(page.getByRole('heading', { level: 3 })).toHaveText(NOMES_DAS_FUNCOES, { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.getByRole('heading', { level: 2, name: 'Funções em todas as escolas' })).toBeVisible()
    await expect(page.getByText('Escola escolhida:')).toHaveCount(0)
    await expect(page.getByRole('main')).not.toContainText(escola.nome)
    await expect(dialogo(page)).toHaveCount(0)
  })

  test('carregando, erro com "Tentar de novo" e com dado, com axe em cada um', async ({ page, hasTouch }) => {
    test.slow()
    await novaEscola()
    const operador = await novoOperador()
    await loadUnthrottled(page, () => entrarNaOperacao(page, operador, hasTouch))
    let soltar: () => void = () => undefined
    const porta = new Promise<void>((resolver) => {
      soltar = resolver
    })
    let falhar = true
    await page.route(ROTA_DAS_FUNCOES, async (rota) => {
      if (rota.request().method() !== 'GET') return rota.fallback()
      await porta
      if (!falhar) return rota.fallback()
      return rota.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ erro: { codigo: 'INDISPONIVEL_TENTE_DE_NOVO', mensagem: 'texto da API que a tela não usa', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } }) })
    })
    await tocar(link(page), hasTouch)
    await expect(page.getByRole('status').filter({ hasText: 'Carregando as funções…' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    expect(await seriousViolations(page)).toEqual([])
    soltar()
    // O 503 é repetido sozinho uma vez; só depois a tela mostra o erro, dentro da tela, que fica.
    await expect(page.getByRole('alert').filter({ hasText: TEXTO_DO_503 })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(0)
    expect(await seriousViolations(page)).toEqual([])
    falhar = false
    await tocar(page.getByRole('button', { name: 'Tentar de novo' }), hasTouch)
    await expect(page.getByRole('heading', { level: 3 })).toHaveText(NOMES_DAS_FUNCOES, { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.getByRole('alert').filter({ hasText: TEXTO_DO_503 })).toHaveCount(0)
    expect(await seriousViolations(page)).toEqual([])
  })
})
