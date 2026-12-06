import type { Locator, Page } from '@playwright/test'
import type { DiscursivaDaProva } from '../packages/shared/src/index.ts'
import { entrarComoAlunoPelaApi } from './support/aluno-api.ts'
import { apiError, gate, mockAlunoApi, minhaAtividade, provaDa, QUESTOES_SINTETICAS, type AlunoApiMock } from './support/aluno.ts'
import { servirOsAssetsDireto } from './support/assets-diretos.ts'
import { abrirNavegacao, esperarATelaDepoisDaRecarga, esperarInicioDoAluno, lateral, SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { ALVO_DE_TOQUE_PRINCIPAL_PX, horizontalOverflow, seriousViolations } from './support/checks.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { expect, test } from './support/profiles.ts'
import { colocarAlunoNaTurma, criarAlunoComMatricula } from './support/seed.ts'

/**
 * A discursiva e a redação na tela do aluno (discursiva-e-redacao, 12.0; RF8, RF9, RF10; regra 80, item 6), com a API das telas do aluno simulada na página
 * (`support/aluno.ts`, que ganhou o `PUT` do texto) e a sessão de verdade, nos projetos `chromebook` e `celular` (360 px). Cada caso prova uma coisa: a carga do
 * aplicativo no Chromebook com CPU ×4 já custa uns 8 s. **Nada aqui lê o texto do aluno com IA** (D55): a tela guarda e mostra, e o que o caso confere é isso.
 */
const SCREEN_TIMEOUT_MS = 15_000
/** A tela tenta de novo sozinha em 2 s, 4 s e 8 s (recuo com variação): o teste espera até a terceira tentativa, com folga. */
const PRAZO_DO_REENVIO_MS = 25_000
const FALHA_QUE_PASSA_SOZINHA = 'Não foi possível confirmar agora se o texto foi salvo'

const principal = (page: Page): Locator => page.getByRole('main')
const campo = (page: Page): Locator => principal(page).getByRole('textbox')
const mapa = (page: Page): Locator => principal(page).getByRole('navigation', { name: 'Questões' })
const estado = (page: Page): Locator => principal(page).locator('[data-resposta]')
const tutor = (page: Page): Locator => principal(page).getByRole('link', { name: /Pedir ajuda ao Tutor/ })

async function activate(alvo: Locator, hasTouch: boolean): Promise<void> {
  await (hasTouch ? alvo.tap() : alvo.click())
}

/** Navega dentro da aplicação, sem recarregar: a sessão e a memória da aba continuam, como num clique. */
async function irPara(page: Page, caminho: string): Promise<void> {
  await page.evaluate((destino) => {
    window.history.pushState(null, '', destino)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, caminho)
}

const RUBRICA = {
  criterios: ['Coesão', 'Argumentação', 'Repertório', 'Proposta de intervenção', 'Norma culta', 'Clareza'].map((nome) => ({
    nome,
    niveis: [0, 40, 120, 200].map((valor) => ({ nome: String(valor), descricao: `Descrição sintética do nível ${String(valor)} de ${nome}, escrita em uma frase comprida o bastante para ocupar mais de uma linha numa tela estreita.` })),
  })),
}

function discursiva(numero: number, campos: Partial<DiscursivaDaProva> = {}): DiscursivaDaProva {
  return { numero, formato: 'discursiva', enunciado: `Explique, com as suas palavras, o item ${String(numero)}.`, limiteDeCaracteres: 1_500, texto: '', sequencia: null, ...campos }
}

/** A atividade com a questão objetiva 1 e as discursivas dadas, a partir da 2. */
function montarAtividade(api: AlunoApiMock, discursivas: readonly DiscursivaDaProva[], titulo = 'Lista com discursiva') {
  const atividade = minhaAtividade({ titulo, questoes: 1 + discursivas.length })
  api.atividades = [atividade]
  api.provas.set(atividade.id, provaDa(atividade, { questoes: [QUESTOES_SINTETICAS[0] as (typeof QUESTOES_SINTETICAS)[number]], discursivas: [...discursivas] }))
  return atividade
}

/**
 * A sessão do aluno abre pela API, no contexto da página, e os pedaços do aplicativo vêm direto: a carga do aplicativo na rede lenta do perfil leva uns 10 s de um caso de 15 s,
 * e a carga é de `casca.spec.ts`. A CPU ×4 e a rede do perfil seguem para o que estes casos provam: a fila, o relógio e a tela.
 */
async function entrarPelaApi(page: Page, aluno: Parameters<typeof entrarComoAlunoPelaApi>[1]): Promise<void> {
  await servirOsAssetsDireto(page)
  await entrarComoAlunoPelaApi(page.request, aluno)
}

/** O aluno entra com a API simulada pronta, e abre a atividade pelo endereço. */
async function entrarEAbrir(page: Page, preparar: (api: AlunoApiMock) => ReturnType<typeof minhaAtividade>) {
  const api = await mockAlunoApi(page)
  const atividade = preparar(api)
  const aluno = await criarAlunoComMatricula()
  await colocarAlunoNaTurma(aluno)
  await entrarPelaApi(page, aluno)
  await page.goto(`/aluno/atividades/${atividade.id}`)
  await expect(mapa(page)).toContainText(`Questão 1 de ${String(atividade.questoes)}`, { timeout: SCREEN_TIMEOUT_MS })
  return { api, atividade, aluno }
}

async function irParaOItem(page: Page, numero: number, hasTouch: boolean): Promise<void> {
  await activate(mapa(page).getByRole('button', { name: new RegExp(`^Questão ${String(numero)},`) }), hasTouch)
  await expect(principal(page).getByText(`Questão ${String(numero)} de`)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
}

/** Digita como o aluno e sai do campo: a gravação sai na hora, sem esperar a pausa. */
async function escrever(page: Page, texto: string): Promise<void> {
  await campo(page).click()
  await campo(page).pressSequentially(texto)
  await campo(page).blur()
}

test.describe('a discursiva na atividade (12.0)', () => {
  test('sem "Pedir ajuda ao Tutor" na discursiva, o contador anda, e "Resposta salva" só aparece com a confirmação do servidor', async ({ page, hasTouch }) => {
    const { api } = await entrarEAbrir(page, (simulada) => montarAtividade(simulada, [discursiva(2)]))

    // A objetiva oferece o caminho até o Tutor; a discursiva não: a IA não lê nem comenta o texto do aluno (D55).
    await expect(tutor(page)).toHaveCount(1)
    await irParaOItem(page, 2, hasTouch)
    await expect(tutor(page)).toHaveCount(0)
    await expect(principal(page)).not.toContainText(/Tutor/)
    await expect(principal(page).getByText('Faltam 1.500 caracteres')).toBeVisible()
    await expect(campo(page)).toHaveAccessibleName('Sua resposta')

    // Salva: o contador anda, e o `PUT` leva o texto e a `sequencia`.
    await escrever(page, 'Resposta curta')
    await expect(principal(page).getByText('Faltam 1.486 caracteres')).toBeVisible()
    await expect(estado(page)).toHaveText('Resposta salva', { timeout: SCREEN_TIMEOUT_MS })
    expect(api.pedidosEm(/\/discursivas\/2$/).at(-1)?.corpo).toEqual({ texto: 'Resposta curta', sequencia: 14 })
    await expect(mapa(page).getByRole('button', { name: 'Questão 2, respondida' })).toBeVisible()
    expect(await seriousViolations(page)).toEqual([])
  })

  test('a queda de rede não diz "Resposta salva", não perde o texto, e o "Tentar salvar agora" sobe o texto quando a rota volta', async ({ page, hasTouch }) => {
    const { api } = await entrarEAbrir(page, (simulada) => montarAtividade(simulada, [discursiva(2)]))
    await irParaOItem(page, 2, hasTouch)
    await escrever(page, 'Resposta curta')
    await expect(estado(page)).toHaveText('Resposta salva', { timeout: SCREEN_TIMEOUT_MS })

    // A rede cai: a tela não diz que salvou, o texto continua, e o mapa diz que ainda não foi salvo.
    api.trocar('discursiva', () => apiError(503, 'INDISPONIVEL_TENTE_DE_NOVO'))
    await escrever(page, ' e mais um pouco')
    await expect(estado(page)).toContainText(FALHA_QUE_PASSA_SOZINHA, { timeout: SCREEN_TIMEOUT_MS })
    await expect(estado(page)).not.toContainText('Resposta salva')
    await expect(campo(page)).toHaveValue('Resposta curta e mais um pouco')
    await expect(mapa(page).getByRole('button', { name: 'Questão 2, resposta ainda não salva' })).toBeVisible()

    // A rota volta, e o aluno pede para tentar agora, sem esperar o recuo.
    api.trocar('discursiva')
    await activate(principal(page).getByRole('button', { name: 'Tentar salvar agora' }), hasTouch)
    await expect(estado(page)).toHaveText('Resposta salva', { timeout: SCREEN_TIMEOUT_MS })
    expect(api.provas.get(api.atividades[0]?.id ?? '')?.discursivas?.[0]?.texto).toBe('Resposta curta e mais um pouco')
  })

  test('o F5 com o texto ainda não salvo: o espelho da aba o devolve, e ele sobe quando a rota volta', async ({ page, hasTouch }) => {
    const { api, atividade } = await entrarEAbrir(page, (simulada) => montarAtividade(simulada, [discursiva(2)]))
    await irParaOItem(page, 2, hasTouch)
    api.trocar('discursiva', () => apiError(503, 'INDISPONIVEL_TENTE_DE_NOVO'))
    await escrever(page, 'Resposta curta e mais um pouco')
    await expect(estado(page)).toContainText(FALHA_QUE_PASSA_SOZINHA, { timeout: SCREEN_TIMEOUT_MS })

    await page.reload()
    await esperarATelaDepoisDaRecarga(page)
    await irParaOItem(page, 2, hasTouch)
    await expect(campo(page)).toHaveValue('Resposta curta e mais um pouco', { timeout: SCREEN_TIMEOUT_MS })
    api.trocar('discursiva')
    await expect(estado(page)).toHaveText('Resposta salva', { timeout: PRAZO_DO_REENVIO_MS })
    expect(api.provas.get(atividade.id)?.discursivas?.[0]?.texto).toBe('Resposta curta e mais um pouco')
    for (const pedido of api.pedidosEm(/\/discursivas\/2$/)) expect(JSON.stringify(pedido.corpo)).not.toContain('"texto":""')
  })

  test('depois de salvo e recarregado, o texto vem do servidor, e nada é mandado de novo', async ({ page, hasTouch }) => {
    const { api } = await entrarEAbrir(page, (simulada) => montarAtividade(simulada, [discursiva(2)]))
    await irParaOItem(page, 2, hasTouch)
    await escrever(page, 'Resposta curta e mais um pouco')
    await expect(estado(page)).toHaveText('Resposta salva', { timeout: SCREEN_TIMEOUT_MS })
    const antes = api.pedidosEm(/\/discursivas\/2$/).length

    await page.reload()
    await esperarATelaDepoisDaRecarga(page)
    await irParaOItem(page, 2, hasTouch)
    await expect(campo(page)).toHaveValue('Resposta curta e mais um pouco', { timeout: SCREEN_TIMEOUT_MS })
    await expect(estado(page)).toHaveText('Resposta salva')
    expect(api.pedidosEm(/\/discursivas\/2$/)).toHaveLength(antes)
  })

  test('carregando, erro com "Tentar de novo" e com dado', async ({ page, hasTouch }) => {
    const api = await mockAlunoApi(page)
    const atividade = montarAtividade(api, [discursiva(2)])
    const aluno = await criarAlunoComMatricula()
    await colocarAlunoNaTurma(aluno)
    await entrarPelaApi(page, aluno)

    const segurada = gate()
    api.trocar('prova', async (entrada) => {
      await segurada.aberta
      return api.responder('prova', entrada)
    })
    await page.goto(`/aluno/atividades/${atividade.id}`)
    await expect(principal(page).getByText('Carregando a atividade…')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(campo(page)).toHaveCount(0)
    segurada.abrir()
    await expect(mapa(page)).toContainText('Questão 1 de 2', { timeout: SCREEN_TIMEOUT_MS })
    api.trocar('prova')

    // O erro: a leitura da prova falha, e a tela diz o que fazer.
    api.trocar('prova', () => apiError(503, 'INDISPONIVEL_TENTE_DE_NOVO'))
    await page.reload()
    await expect(principal(page).getByRole('alert')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    api.trocar('prova')
    await activate(principal(page).getByRole('button', { name: 'Tentar de novo' }), hasTouch)
    await irParaOItem(page, 2, hasTouch)
    await expect(campo(page)).toBeVisible()
  })
})

/** A redação de 5.000 caracteres, com tema, gênero, texto motivador e a rubrica de 6 critérios, aberta na prova em foco pelo endereço. */
async function abrirARedacaoNaProva(page: Page, hasTouch: boolean): Promise<Awaited<ReturnType<typeof mockAlunoApi>>> {
  const api = await mockAlunoApi(page)
  const redacao = discursiva(2, {
    formato: 'redacao',
    enunciado: 'A importância da leitura na formação do cidadão contemporâneo',
    genero: 'Dissertação argumentativa',
    textoMotivador: 'Texto motivador sintético sobre a leitura. '.repeat(20).trim(),
    limiteDeCaracteres: 5_000,
    rubrica: RUBRICA,
  })
  const atividade = montarAtividade(api, [redacao], 'Redação sintética')
  const aluno = await criarAlunoComMatricula()
  await colocarAlunoNaTurma(aluno)
  await entrarPelaApi(page, aluno)
  await page.goto(`/aluno/prova/${atividade.id}`)
  await expect(principal(page).getByText('Questão 1 de 2')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
  await activate(principal(page).getByRole('button', { name: /^Questão 2,/ }), hasTouch)
  await expect(campo(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
  return api
}

/** A rubrica chega recolhida, e abri-la não passa de 44 px de alvo. */
async function abrirARubrica(page: Page, hasTouch: boolean): Promise<void> {
  const ver = principal(page).getByRole('button', { name: 'Ver a rubrica' })
  await expect(ver).toHaveAttribute('aria-expanded', 'false')
  expect((await ver.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
  await activate(ver, hasTouch)
  await expect(principal(page).getByRole('button', { name: 'Esconder a rubrica' })).toHaveAttribute('aria-expanded', 'true')
}

/** Em duas colunas o enunciado com a rubrica rola por dentro, com nome e foco, e o campo cabe na janela. */
async function conferirDuasColunas(page: Page): Promise<void> {
  const coluna = principal(page).getByRole('group', { name: 'Enunciado e rubrica' })
  await expect(coluna).toBeVisible()
  expect(await coluna.evaluate((no) => no.scrollHeight > no.clientHeight)).toBe(true)
  const caixa = await campo(page).boundingBox()
  expect((caixa?.y ?? 0) + (caixa?.height ?? 0)).toBeLessThanOrEqual(page.viewportSize()?.height ?? 0)
}

/** Em duas colunas (1024 px ou mais) vale a rolagem por dentro; abaixo disso, o alvo de fechar a rubrica tem 44 px. */
async function conferirAsColunas(page: Page): Promise<void> {
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    await conferirDuasColunas(page)
    return
  }
  const esconder = await principal(page).getByRole('button', { name: 'Esconder a rubrica' }).boundingBox()
  expect(esconder?.height ?? 0).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
}

test.describe('a redação na prova em foco: o tamanho da tela (12.0)', () => {
  test('1366 × 768: a página não rola, o enunciado e a rubrica rolam por dentro e o campo fica à vista; a 360 px, sem rolar de lado e com alvos de 44 px; sem vocabulário de nota', async ({ page, hasTouch }) => {
    test.slow()
    const api = await abrirARedacaoNaProva(page, hasTouch)

    // Tema, gênero e texto motivador à vista, e a rubrica recolhida até o aluno abrir.
    await expect(principal(page).getByText(/^Tema$/)).toBeVisible()
    await expect(principal(page).getByText('Dissertação argumentativa')).toBeVisible()
    await expect(principal(page).getByRole('region', { name: 'Texto motivador' })).toBeVisible()
    await abrirARubrica(page, hasTouch)

    // A redação inteira, no limite, com a rubrica aberta: a página não rola (1366 × 768) e nada rola de lado (360 px).
    await campo(page).fill('a'.repeat(5_000))
    await expect(principal(page).getByText('Você chegou ao limite de 5.000 caracteres.')).toBeVisible()
    await paginaNaoRola(page)
    expect(await horizontalOverflow(page)).toBe(0)
    await conferirAsColunas(page)

    // Com a falha aberta (a mensagem longa, o "Tentar salvar agora" e o aviso "Sem conexão" da faixa), o campo ainda tem altura para escrever, e a página continua sem rolar.
    api.trocar('discursiva', () => apiError(503, 'INDISPONIVEL_TENTE_DE_NOVO'))
    await campo(page).fill('a'.repeat(4_999))
    await campo(page).blur()
    await expect(estado(page)).toContainText(FALHA_QUE_PASSA_SOZINHA, { timeout: SCREEN_TIMEOUT_MS })
    await expect(principal(page).getByRole('button', { name: 'Tentar salvar agora' })).toBeVisible()
    await paginaNaoRola(page)
    expect(await horizontalOverflow(page)).toBe(0)
    if ((page.viewportSize()?.width ?? 0) >= 1024) expect((await campo(page).boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(128)

    // Nem nota, nem conceito, nem pontuação: o aluno vê a rubrica, e a rubrica não é nota.
    await expect(principal(page)).not.toContainText(VOCABULARIO_DE_NOTA)
    await expect(principal(page).getByText('Descrição sintética do nível 200 de Coesão', { exact: false }).first()).toBeAttached()
    expect(await seriousViolations(page)).toEqual([])
  })
})

test.describe('o recomeço: nada do anterior aparece no que vem depois (12.0)', () => {
  test('(1) o aluno seguinte, na mesma aba e sem recarregar, não herda o texto nem a falha do anterior, e o espelho do anterior sai', async ({ page, hasTouch }) => {
    test.slow()
    const api = await mockAlunoApi(page)
    const atividade = montarAtividade(api, [discursiva(2)])
    const primeiro = await criarAlunoComMatricula()
    const segundo = await criarAlunoComMatricula({ escola: primeiro })
    await colocarAlunoNaTurma(primeiro)
    await entrarPelaApi(page, primeiro)
    await page.goto(`/aluno/atividades/${atividade.id}`)
    await expect(mapa(page)).toContainText('Questão 1 de 2', { timeout: SCREEN_TIMEOUT_MS })
    await irParaOItem(page, 2, hasTouch)

    // O primeiro escreve com a rota fora: o texto fica na tela e no espelho da aba, e a falha aparece.
    api.trocar('discursiva', () => apiError(503, 'INDISPONIVEL_TENTE_DE_NOVO'))
    await escrever(page, 'Texto só do primeiro aluno')
    await expect(estado(page)).toContainText(FALHA_QUE_PASSA_SOZINHA, { timeout: SCREEN_TIMEOUT_MS })
    expect(await page.evaluate(() => JSON.stringify(window.sessionStorage))).toContain('Texto só do primeiro aluno')

    await abrirNavegacao(page, hasTouch)
    await activate(lateral(page).getByRole('button', { name: 'Sair' }).and(page.locator(':not(main *)')), hasTouch)
    await expect(page).toHaveURL(/\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
    expect(await page.evaluate(() => JSON.stringify(window.sessionStorage))).not.toContain('Texto só do primeiro aluno')
    const pedidosDoPrimeiro = api.pedidosEm(/\/discursivas\/2$/).length

    // O segundo entra na mesma aba, sem recarregar, e a mesma atividade chega limpa. A rota já voltou: o que o primeiro deixou não pode subir como dele.
    api.trocar('discursiva')
    await irPara(page, `/e/${segundo.slug}`)
    await page.getByLabel('Matrícula').fill(segundo.matricula)
    await page.getByLabel('Senha').fill(segundo.senha)
    await activate(page.getByRole('button', { name: /^Entrar$/ }), hasTouch)
    await esperarInicioDoAluno(page, segundo.nome)
    await irPara(page, `/aluno/atividades/${atividade.id}`)
    await expect(mapa(page)).toContainText('Questão 1 de 2', { timeout: SCREEN_TIMEOUT_MS })
    await irParaOItem(page, 2, hasTouch)
    await expect(campo(page)).toHaveValue('')
    await expect(estado(page)).not.toContainText(FALHA_QUE_PASSA_SOZINHA)
    await expect(estado(page)).not.toContainText('Resposta salva')
    await page.waitForTimeout(3_200)
    expect(api.provas.get(atividade.id)?.discursivas?.[0]?.texto).toBe('')
    // Nada do primeiro subiu com a sessão do segundo: nenhum `PUT` do texto saiu depois da saída dele.
    expect(api.pedidosEm(/\/discursivas\/2$/)).toHaveLength(pedidosDoPrimeiro)
  })

  test('(2) a mesma atividade aberta de novo pelo endereço traz o texto salvo, sem aviso velho e sem mandar nada', async ({ page, hasTouch }) => {
    const { api, atividade } = await entrarEAbrir(page, (simulada) => montarAtividade(simulada, [discursiva(2)]))
    await irParaOItem(page, 2, hasTouch)
    await escrever(page, 'Texto salvo')
    await expect(estado(page)).toHaveText('Resposta salva', { timeout: SCREEN_TIMEOUT_MS })
    const antes = api.pedidosEm(/\/discursivas\/2$/).length

    await page.goto(`/aluno/atividades/${atividade.id}`)
    await esperarATelaDepoisDaRecarga(page)
    await irParaOItem(page, 2, hasTouch)
    await expect(campo(page)).toHaveValue('Texto salvo', { timeout: SCREEN_TIMEOUT_MS })
    await expect(estado(page)).toHaveText('Resposta salva')
    await expect(estado(page)).not.toContainText('alterada em outra janela')
    expect(api.pedidosEm(/\/discursivas\/2$/)).toHaveLength(antes)
  })

  test('(3) a resposta atrasada do item anterior não mexe no item que o aluno já abriu', async ({ page, hasTouch }) => {
    test.slow()
    const { api } = await entrarEAbrir(page, (simulada) => montarAtividade(simulada, [discursiva(2), discursiva(3)]))
    const segurada = gate()
    api.trocar('discursiva', async (entrada) => {
      // Só o item 2 fica no ar: o 3 responde como sempre.
      if (!entrada.url.pathname.endsWith('/discursivas/2')) return api.responder('discursiva', entrada)
      await segurada.aberta
      return api.responder('discursiva', entrada)
    })

    await irParaOItem(page, 2, hasTouch)
    await escrever(page, 'Texto do item dois')
    await irParaOItem(page, 3, hasTouch)
    await escrever(page, 'Texto do item três')
    await expect(estado(page)).toHaveText('Resposta salva', { timeout: SCREEN_TIMEOUT_MS })

    // A resposta do item 2 chega agora, com o item 3 na tela: ele continua com o texto e a marca dele.
    segurada.abrir()
    await page.evaluate(() => new Promise<void>((pronto) => requestAnimationFrame(() => requestAnimationFrame(() => pronto()))))
    await expect(campo(page)).toHaveValue('Texto do item três')
    await expect(estado(page)).toHaveText('Resposta salva')
    await irParaOItem(page, 2, hasTouch)
    await expect(campo(page)).toHaveValue('Texto do item dois')
    await expect(estado(page)).toHaveText('Resposta salva', { timeout: SCREEN_TIMEOUT_MS })
  })

  test('(4) a falha ao gravar com a rubrica aberta: a rubrica fica aberta, o texto fica, e o aviso da falha sai quando grava', async ({ page, hasTouch }) => {
    test.slow()
    const { api } = await entrarEAbrir(page, (simulada) => montarAtividade(simulada, [discursiva(2, { rubrica: RUBRICA })]))
    await irParaOItem(page, 2, hasTouch)
    await activate(principal(page).getByRole('button', { name: 'Ver a rubrica' }), hasTouch)
    await expect(principal(page).getByRole('button', { name: 'Esconder a rubrica' })).toHaveAttribute('aria-expanded', 'true')

    api.trocar('discursiva', () => apiError(503, 'INDISPONIVEL_TENTE_DE_NOVO'))
    await escrever(page, 'Texto escrito com a rubrica aberta')
    await expect(estado(page)).toContainText(FALHA_QUE_PASSA_SOZINHA, { timeout: SCREEN_TIMEOUT_MS })
    await expect(principal(page).getByRole('button', { name: 'Esconder a rubrica' })).toHaveAttribute('aria-expanded', 'true')
    await expect(campo(page)).toHaveValue('Texto escrito com a rubrica aberta')

    api.trocar('discursiva')
    await expect(estado(page)).toHaveText('Resposta salva', { timeout: PRAZO_DO_REENVIO_MS })
    await expect(estado(page)).not.toContainText(FALHA_QUE_PASSA_SOZINHA)
    await expect(principal(page).getByRole('button', { name: 'Esconder a rubrica' })).toHaveAttribute('aria-expanded', 'true')
  })
})
