import { randomUUID } from 'node:crypto'
import type { Locator, Page } from '@playwright/test'
import type { QuestaoParaCorrigir, RespostasDiscursivasResponse } from '../packages/shared/src/index.ts'
import { MENSAGENS_DE_ERRO } from '../packages/shared/src/errors/messages.ts'
import { apiError, gate, mockAssistenteApi, type AssistenteApiMock } from './support/assistente.ts'
import { abrirNavegacao, entrarPelaApiSemMedirAPrimeiraCarga, entrarPorEmail, escolherNoSeletor, lateral, nomeNoSeletor, SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { ALVO_DE_TOQUE_PRINCIPAL_PX, horizontalOverflow } from './support/checks.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { principal } from './support/professor-flow.ts'
import { expect, test } from './support/profiles.ts'
import { invalidarConsultas, queryCache } from './support/query-cache.ts'
import { activate, irPara, SCREEN_TIMEOUT_MS, VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { criarEquipeComSenha, criarProfessoraNaEscola, criarUsuarioEmOutraEscola, type EquipeDeTeste } from './support/seed.ts'

/**
 * Corrigir a discursiva e a redação, às cegas (discursiva-e-redacao, 13.0; RF12 a RF14; `cenarios.md` §6): a tela de trabalho nos projetos `chromebook` (1366 × 768) e `celular` (360 px), com a API das respostas simulada na página
 * (`support/assistente.ts`) e a sessão de verdade. **A IA não aparece** (D55): o nível e a devolutiva são da professora, e o caso confere que a tela não fala em nota nem leva o selo de IA.
 */
const ref = (n: number): string => n.toString(16).padStart(32, '0')

const rubrica = (criterios: number, niveis: number) => ({
  criterios: Array.from({ length: criterios }, (_, posicao) => ({
    nome: `Critério ${String(posicao + 1)}`,
    niveis: Array.from({ length: niveis }, (_, nivel) => ({
      nome: String(nivel * 40),
      descricao: `Descrição sintética do nível ${String(nivel * 40)} do critério ${String(posicao + 1)}, escrita numa frase comprida o bastante para ocupar mais de uma linha numa coluna estreita.`,
    })),
  })),
})

const DISCURSIVA: QuestaoParaCorrigir = { formato: 'discursiva', enunciado: 'Explique, com as suas palavras, o balanceamento de uma equação.', limiteDeCaracteres: 800, rubrica: rubrica(2, 3) }
const REDACAO: QuestaoParaCorrigir = {
  formato: 'redacao',
  enunciado: 'Tema sintético da redação.',
  genero: 'Artigo de opinião',
  textoMotivador: 'Texto motivador sintético. '.repeat(40).trim(),
  limiteDeCaracteres: 5000,
  rubrica: rubrica(5, 6),
}

type Resposta = RespostasDiscursivasResponse['respostas'][number]
const resposta = (n: number, campos: Partial<Resposta> = {}): Resposta => ({ ref: ref(n), ordem: n, texto: `Texto sintético da resposta ${String(n)}.`, emBranco: false, ...campos })

/** A leitura da questão `numero` da aplicação, como a API a devolve; o `aluno` de cada resposta só sai quando a API o revela. */
function semear(api: AssistenteApiMock, atividadeId: string, respostas: readonly Resposta[], { numero = 1, questao = DISCURSIVA, cega = true }: { numero?: number; questao?: QuestaoParaCorrigir; cega?: boolean } = {}): void {
  api.discursivas.set(`${atividadeId}:${String(numero)}`, { cega, revelada: false, questao, respostas: [...respostas] })
}

const enderecoDe = (atividadeId: string, numero = 1): string => `/professor/corrigir/${atividadeId}/${String(numero)}`
const titulo = (page: Page, nome: string): Locator => principal(page).getByRole('heading', { level: 2, name: nome })
const principalDoRodape = (page: Page): Locator => page.getByRole('group', { name: 'Correção da resposta' }).getByRole('button').last()
const devolutiva = (page: Page): Locator => principal(page).getByLabel('Devolutiva para o aluno')

/** Marca o nível `nivel` de cada critério, na ordem: um alvo de toque inteiro (o rádio é só o desenho). */
async function marcar(page: Page, niveis: readonly number[], hasTouch: boolean): Promise<void> {
  for (const [criterio, nivel] of niveis.entries()) {
    const grupo = principal(page).getByRole('group', { name: `Critério ${String(criterio + 1)}` })
    await activate(grupo.locator('label').nth(nivel), hasTouch)
  }
}

/**
 * A professora entra pela API (o login pela tela tem os casos dele, e com o argon2 e a CPU ×4 do perfil não cabe nos 15 s do portão com um login a mais) e já abre a correção: a rede simulada e a leitura semeada existem antes da primeira carga.
 * `aguardar` espera a primeira tela que o caso afirma, e por padrão é o título da primeira resposta.
 */
async function entrarNaCorrecao(
  page: Page,
  preparar: (api: AssistenteApiMock, atividadeId: string) => void,
  aguardar: (atividadeId: string) => Promise<void> = async () => expect(titulo(page, 'Resposta 1')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS }),
): Promise<{ readonly api: AssistenteApiMock; readonly professora: EquipeDeTeste; readonly atividadeId: string }> {
  const api = await mockAssistenteApi(page)
  const professora = await criarEquipeComSenha()
  const atividadeId = randomUUID()
  preparar(api, atividadeId)
  await entrarPelaApiSemMedirAPrimeiraCarga(page, professora, enderecoDe(atividadeId), () => aguardar(atividadeId))
  return { api, professora, atividadeId }
}

/** A tela só sai de fato quando a seguinte termina de abrir (até lá o React a mantém escondida, com o estado): voltar antes disso a traz de volta como estava. */
async function esperarASaida(page: Page, nome: string): Promise<void> {
  const primeiroNome = (nome.trim().split(/\s+/)[0] ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  await expect(page.getByText(new RegExp(`^(Bom dia|Boa tarde|Boa noite), ${primeiroNome}\\.$`))).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
}

async function abrirACorrecao(page: Page, atividadeId: string, numero = 1): Promise<void> {
  await irPara(page, enderecoDe(atividadeId, numero))
}

/** Em duas colunas a página inteira cabe na janela, o botão está dentro dela, e o texto e a rubrica rolam por dentro, com nome e foco. */
async function conferirOMiolo(page: Page): Promise<void> {
  const medidas = await page.evaluate(() => ({ pagina: document.scrollingElement?.scrollHeight ?? 0, janela: window.innerHeight }))
  expect(medidas.pagina, 'a página rola: o miolo deveria rolar por dentro').toBeLessThanOrEqual(medidas.janela)
  const caixa = await principalDoRodape(page).boundingBox()
  expect((caixa?.y ?? 0) + (caixa?.height ?? 0), 'o botão está dentro da janela').toBeLessThanOrEqual(medidas.janela)
  for (const nome of ['Texto da resposta', 'Rubrica']) {
    const grupo = principal(page).getByRole('group', { name: nome })
    expect(await grupo.evaluate((elemento) => elemento.scrollHeight - elemento.clientHeight), `"${nome}" rola por dentro`).toBeGreaterThan(0)
    await expect(grupo).toHaveAttribute('tabindex', '0')
  }
}

/** A 360 px a página rola na vertical, e a barra do botão fica presa: com a página no fim, ele está na janela e nada rola de lado. */
async function conferirUmaColuna(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  const caixa = await principalDoRodape(page).boundingBox()
  const altura = page.viewportSize()?.height ?? 0
  expect(caixa?.y ?? -1).toBeGreaterThanOrEqual(0)
  expect((caixa?.y ?? 0) + (caixa?.height ?? 0)).toBeLessThanOrEqual(altura)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
}

test.describe('corrigir a discursiva e a redação (13.0)', () => {
  test('carregando, erro, o vazio só com a leitura terminada e, com dado, a primeira que espera; sem selo de IA e sem nota', async ({ page, hasTouch }) => {
    test.slow()
    const segura = gate()
    const { api, atividadeId } = await entrarNaCorrecao(
      page,
      (simulada) =>
        simulada.trocar('respostasDiscursivas', async () => {
          await segura.aberta
          return apiError(400, 'ENTRADA_INVALIDA')
        }),
      async () => expect(page.getByText('Carregando as respostas…')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS }),
    )
    await expect(page.getByText('Nenhuma resposta nesta questão')).toHaveCount(0)
    segura.abrir()
    await expect(principal(page).getByRole('alert')).toHaveText(MENSAGENS_DE_ERRO.ENTRADA_INVALIDA, { timeout: SCREEN_TIMEOUT_MS })
    // O erro não é o vazio: a lista que não veio não é "ninguém respondeu".
    await expect(page.getByText('Nenhuma resposta nesta questão')).toHaveCount(0)

    semear(api, atividadeId, [])
    api.trocar('respostasDiscursivas')
    await activate(page.getByRole('button', { name: 'Tentar de novo' }), hasTouch)
    await expect(page.getByText('Nenhuma resposta nesta questão')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(principal(page).getByRole('alert')).toHaveCount(0)
    await expect(principal(page).getByRole('link', { name: 'Voltar para a correção' })).toHaveAttribute('href', `/professor/aprovar/${atividadeId}`)

    // Com dado: três corrigidas, e a tela, relida, abre na quarta.
    const corrigida = { niveis: [1, 1], devolutiva: 'Bom trabalho.', corrigidaEm: '2026-12-06T12:00:00.000Z', aprovada: false }
    semear(api, atividadeId, [resposta(1, { correcao: corrigida }), resposta(2, { correcao: corrigida }), resposta(3, { correcao: corrigida }), resposta(4), resposta(5)])
    await invalidarConsultas(page)
    await expect(page.getByRole('heading', { level: 1, name: 'Corrigir a questão 1' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(page).toHaveTitle('Corrigir a questão · Turmma')
    await expect(titulo(page, 'Resposta 4')).toBeVisible()
    await expect(principal(page).getByText('4 de 5')).toBeVisible()
    await expect(principal(page).getByText('Texto sintético da resposta 4.')).toBeVisible()
    await expect(principal(page)).not.toContainText(VOCABULARIO_DE_NOTA)
    await expect(principal(page).locator('[data-selo-ia]')).toHaveCount(0)
  })

  test('às cegas: nenhum nome nem id de aluno na tela nem no cache; corrigida a última que esperava, a leitura traz o nome', async ({ page, hasTouch }) => {
    // O que garante que a API não manda nome nem id na cega é a API (o teste de integração da 7.0, `cenarios.md` RF13): aqui a simulada faz o mesmo (`comoALeitura`), e o caso prova que a tela e o cache não o inventam nem o guardam.
    test.slow()
    const ana = { id: randomUUID(), nome: 'Ana Sintética' }
    const maria = { id: randomUUID(), nome: 'Maria Sintética' }
    const corrigida = { niveis: [1, 1], devolutiva: null, corrigidaEm: '2026-12-06T12:00:00.000Z', aprovada: false }
    const { api } = await entrarNaCorrecao(
      page,
      (simulada, id) => semear(simulada, id, [resposta(7, { aluno: ana }), resposta(8, { aluno: maria, correcao: corrigida })]),
      async () => expect(titulo(page, 'Resposta 7')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS }),
    )
    await expect(principal(page)).toContainText('Correção às cegas')
    for (const aluno of [ana, maria]) await expect(page.locator('body')).not.toContainText(aluno.nome)
    const cache = JSON.stringify(await queryCache(page))
    for (const aluno of [ana, maria]) {
      expect(cache).not.toContain(aluno.nome)
      expect(cache).not.toContain(aluno.id)
    }

    await marcar(page, [1, 2], hasTouch)
    await activate(principalDoRodape(page), hasTouch)
    // Com a última que esperava corrigida, a leitura é relida: o nome vem com a resposta, e a frase da cega sai.
    await expect(titulo(page, 'Resposta 8')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(principal(page).getByText('Maria Sintética')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(principal(page)).not.toContainText('Correção às cegas')
    expect(api.pedidosEm(/\/respostas\//).map((pedido) => pedido.corpo)).toEqual([{ niveis: [1, 2], devolutiva: null }])
  })

  test('a redação de 5.000 caracteres com a rubrica 5 × 6 cabe: a página não rola a 1366 × 768, o texto e a rubrica rolam por dentro, e o botão fica à vista; a 360 px, sem rolar de lado', async ({ page }) => {
    test.slow()
    const texto = 'Parágrafo sintético da redação, com bastante texto para rolar. '.repeat(80).slice(0, 5000)
    await entrarNaCorrecao(page, (simulada, id) => semear(simulada, id, [resposta(1, { texto }), resposta(2)], { questao: REDACAO }))
    await expect(page.getByRole('heading', { level: 1, name: 'Corrigir a redação' })).toBeVisible()
    await paginaNaoRola(page)
    await expect(principalDoRodape(page)).toBeVisible()
    expect(await horizontalOverflow(page)).toBe(0)
    if ((page.viewportSize()?.width ?? 0) >= 768) await conferirOMiolo(page)
    else await conferirUmaColuna(page)
    await expect(principal(page)).not.toContainText(VOCABULARIO_DE_NOTA)
  })

  test('os alvos de toque têm 44 px: o botão de salvar, os de navegar e cada nível da rubrica', async ({ page }) => {
    test.slow()
    await entrarNaCorrecao(page, (simulada, id) => semear(simulada, id, [resposta(1), resposta(2)], { questao: REDACAO }))
    const alturas = async (alvo: Locator): Promise<number[]> => alvo.evaluateAll((elementos) => elementos.map((elemento) => elemento.getBoundingClientRect().height))
    const rodape = page.getByRole('group', { name: 'Correção da resposta' })
    for (const altura of await alturas(rodape.getByRole('button'))) expect(altura).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    await expect(principalDoRodape(page)).toHaveText(/próxima$/)
    // O rádio é o desenho; o alvo é o rótulo inteiro, de 44 px ou mais, e são 30 (5 critérios de 6 níveis).
    const niveis = principal(page).getByRole('group', { name: 'Rubrica' }).locator('label')
    await expect(niveis).toHaveCount(30)
    for (const altura of await alturas(niveis)) expect(altura).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    await expect(principal(page).getByRole('link', { name: 'Voltar para a correção' })).toBeVisible()
    expect((await principal(page).getByRole('link', { name: 'Voltar para a correção' }).boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
  })

  test('salvar e ir para a próxima: grava com o nível de cada critério e a devolutiva, abre a seguinte com o foco no título, e a devolutiva vazia avisa sem travar', async ({ page, hasTouch }) => {
    test.slow()
    const { api } = await entrarNaCorrecao(page, (simulada, id) => semear(simulada, id, [resposta(1), resposta(2), resposta(3, { texto: '', emBranco: true })]))
    await expect(principalDoRodape(page)).toBeDisabled()
    await marcar(page, [2, 0], hasTouch)
    await expect(principal(page)).toContainText('Sem devolutiva: o aluno verá só os níveis que você marcou.')
    await devolutiva(page).fill('Boa estrutura.')
    await expect(principal(page)).not.toContainText('Sem devolutiva')
    await activate(principalDoRodape(page), hasTouch)
    await expect(titulo(page, 'Resposta 2')).toBeFocused({ timeout: SCREEN_TIMEOUT_MS })
    expect(api.pedidosEm(/\/respostas\//).map((pedido) => pedido.corpo)).toEqual([{ niveis: [2, 0], devolutiva: 'Boa estrutura.' }])
    // Os níveis da anterior não passaram para a seguinte.
    await expect(principal(page).locator('input[type="radio"]:checked')).toHaveCount(0)
    await expect(devolutiva(page)).toHaveValue('')
    // Devolutiva vazia com níveis: salva, sem travar, e a em branco, a seguir, não tem rubrica.
    await marcar(page, [1, 1], hasTouch)
    await activate(principalDoRodape(page), hasTouch)
    await expect(titulo(page, 'Resposta 3')).toBeFocused({ timeout: SCREEN_TIMEOUT_MS })
    expect(api.pedidosEm(/\/respostas\//).at(-1)?.corpo).toEqual({ niveis: [1, 1], devolutiva: null })
    await expect(principal(page).getByText(/^Sem resposta:/)).toBeVisible()
    await expect(principal(page).locator('input[type="radio"]')).toHaveCount(0)
    await expect(principalDoRodape(page)).toHaveText('Voltar à correção')
  })

  test('recomeço (1): a outra professora, na mesma aba, não encontra o texto nem o rascunho da primeira', async ({ page, hasTouch }) => {
    test.slow()
    const maria = { id: randomUUID(), nome: 'Maria Sintética' }
    const SENTINELA = `RASCUNHO-${randomUUID()}`
    const { api, professora, atividadeId } = await entrarNaCorrecao(page, (simulada, id) => semear(simulada, id, [resposta(1, { texto: `Texto de ${SENTINELA}`, aluno: maria })]))
    await devolutiva(page).fill(SENTINELA)

    const segunda = await criarProfessoraNaEscola(professora)
    await abrirNavegacao(page, hasTouch)
    await activate(lateral(page).getByRole('button', { name: 'Sair' }), hasTouch)
    await expect(page).toHaveURL(/\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
    api.discursivas.delete(`${atividadeId}:1`)
    await entrarPorEmail(page, segunda, hasTouch)
    await expect(page).toHaveURL(/\/professor\/nova-conversa$/, { timeout: SIGN_IN_TIMEOUT_MS })
    await abrirACorrecao(page, atividadeId)
    await expect(page.getByText('Esta correção não está disponível')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    const corpo = page.locator('body')
    await expect(corpo).not.toContainText(SENTINELA)
    await expect(corpo).not.toContainText(maria.nome)
    const cache = JSON.stringify(await queryCache(page))
    for (const rastro of [SENTINELA, maria.nome, maria.id]) expect(cache).not.toContain(rastro)
    expect(await page.evaluate(() => JSON.stringify({ ...sessionStorage }))).not.toContain(SENTINELA)
  })

  test('recomeço (2): o mesmo endereço colado de novo abre na primeira que espera, sem o rascunho de antes', async ({ page, hasTouch }) => {
    test.slow()
    const { atividadeId, professora } = await entrarNaCorrecao(page, (simulada, id) => semear(simulada, id, [resposta(1), resposta(2), resposta(3)]))
    await activate(page.getByRole('button', { name: 'Deixar para depois' }), hasTouch)
    await expect(titulo(page, 'Resposta 2')).toBeVisible()
    await devolutiva(page).fill('Rascunho que não foi salvo.')
    // A professora sai da tela e cola o mesmo endereço: a tela nasce de novo, na primeira que espera, sem nada do que ficou escrito.
    await irPara(page, '/professor/nova-conversa')
    await esperarASaida(page, professora.nome)
    await abrirACorrecao(page, atividadeId)
    await expect(titulo(page, 'Resposta 1')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(titulo(page, 'Resposta 2')).toHaveCount(0)
    await expect(devolutiva(page)).toHaveValue('')
    expect(await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }))).not.toContain('Rascunho que não foi salvo.')
  })

  test('recomeço (3): o salvar atrasado, depois de a professora sair da tela, não a leva a lugar nenhum; enquanto ele está no ar, não se vai a outra resposta', async ({ page, hasTouch }) => {
    test.slow()
    const segura = gate()
    const { api, professora } = await entrarNaCorrecao(page, (simulada, id) => {
      semear(simulada, id, [resposta(1, { texto: '', emBranco: true }), resposta(2, { texto: '', emBranco: true })])
      simulada.trocar('corrigirDiscursiva', async (pedido) => {
        await segura.aberta
        return simulada.responder('corrigirDiscursiva', pedido)
      })
    })
    await devolutiva(page).fill('Devolutiva que vai no pedido atrasado.')
    await activate(principalDoRodape(page), hasTouch)
    await expect(principalDoRodape(page)).toHaveText('Salvando…')
    await expect(page.getByRole('button', { name: 'Anterior' })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Deixar para depois' })).toBeDisabled()
    // A professora sai da tela e, só então, o pedido responde: a tela de onde ele saiu não existe mais, e a de agora é a que ela abriu.
    await irPara(page, '/professor/nova-conversa')
    await esperarASaida(page, professora.nome)
    const respondeu = page.waitForResponse((resposta) => /\/respostas\/[0-9a-f]{32}$/.test(new URL(resposta.url()).pathname))
    segura.abrir()
    await respondeu
    await expect(page).toHaveURL(/\/professor\/nova-conversa$/)
    expect(api.pedidosEm(/\/respostas\//)).toHaveLength(1)
  })

  test('recomeço (4): a lista relida com a resposta aberta não troca de resposta, não apaga o que foi escrito, e o foco não fica no que sumiu', async ({ page, hasTouch }) => {
    test.slow()
    const { api, atividadeId } = await entrarNaCorrecao(page, (simulada, id) => semear(simulada, id, [resposta(1), resposta(2), resposta(3)]))
    await activate(page.getByRole('button', { name: 'Deixar para depois' }), hasTouch)
    await expect(titulo(page, 'Resposta 2')).toBeVisible()
    await marcar(page, [1], hasTouch)
    await devolutiva(page).fill('Rascunho da segunda.')
    // Outra janela corrigiu a primeira: a relida a traz corrigida, e a segunda continua aberta, com o que foi escrito nela.
    const corrigida = { niveis: [0, 0], devolutiva: null, corrigidaEm: '2026-12-06T12:00:00.000Z', aprovada: false }
    semear(api, atividadeId, [resposta(1, { correcao: corrigida }), resposta(2), resposta(3)])
    const relida = page.waitForResponse((resposta) => new URL(resposta.url()).pathname.endsWith('/respostas'))
    await invalidarConsultas(page)
    await relida
    await expect(titulo(page, 'Resposta 2')).toBeVisible()
    await expect(devolutiva(page)).toHaveValue('Rascunho da segunda.')
    await expect(principal(page).locator('input[type="radio"]:checked')).toHaveCount(1)
    // A resposta que sai da lista (a tentativa apagada) leva a tela à primeira que espera, com o foco no título, e nunca no `body`.
    semear(api, atividadeId, [resposta(1, { correcao: corrigida }), resposta(3)])
    await invalidarConsultas(page)
    await expect(titulo(page, 'Resposta 3')).toBeFocused({ timeout: SCREEN_TIMEOUT_MS })
    await expect(principal(page)).toContainText('Esta resposta não está mais na lista')
    await expect(devolutiva(page)).toHaveValue('')
  })

  test('a troca de escola (D87) tira a tela da correção e não deixa o texto nem o rascunho para a outra escola', async ({ page, hasTouch }) => {
    test.slow()
    const SENTINELA = `RESPOSTA-${randomUUID()}`
    const { professora } = await entrarNaCorrecao(page, (simulada, id) => semear(simulada, id, [resposta(1, { texto: `Texto de ${SENTINELA}` })]))
    // A segunda escola da mesma conta passa a existir com a tela já aberta: a sessão a conhece quando as consultas são relidas, e o seletor aparece.
    const emB = await criarUsuarioEmOutraEscola(professora.contaId)
    await invalidarConsultas(page)
    await expect(principal(page)).toContainText(SENTINELA)
    await devolutiva(page).fill('Rascunho da escola A.')

    await escolherNoSeletor(page, nomeNoSeletor(emB, 'professor'), hasTouch)
    await expect.poll(() => new URL(page.url()).pathname, { timeout: SIGN_IN_TIMEOUT_MS }).toBe('/professor/nova-conversa')
    await expect(page.locator('body')).not.toContainText(SENTINELA)
    await expect(page.locator('body')).not.toContainText('Rascunho da escola A.')
    expect(JSON.stringify(await queryCache(page))).not.toContain(SENTINELA)
  })
})
