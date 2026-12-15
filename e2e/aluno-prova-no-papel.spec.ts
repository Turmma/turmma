import type { Locator, Page } from '@playwright/test'
import { entrarComoAlunoPelaApi } from './support/aluno-api.ts'
import { gate } from './support/assistente.ts'
import { servirOsAssetsDireto } from './support/assets-diretos.ts'
import { criarAtividadeNoBanco, ProfessoraApiClient, type TamanhoDaRubrica } from './support/atividade-db.ts'
import { abrirNavegacao, esperarInicioDoAluno, lateral, SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { horizontalOverflow, seriousViolations } from './support/checks.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { activate } from './support/professor-flow.ts'
import { VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { expect, test } from './support/profiles.ts'
import { colocarAlunoNaTurma, confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarAlunoComMatricula, criarEquipeComSenha, type AlunoDeTeste } from './support/seed.ts'

/**
 * **A tela do aluno na prova no papel** (prova-no-papel, 18.0; RF17; `cenarios.md` §1, §5 e §6), contra a API real, nos projetos `chromebook` e `celular`. A professora faz a parte dela pela API (aplicar no papel, ler a folha,
 * encerrar e aprovar o lote); o aluno entra pela API e abre a atividade. O que o caso prova está no título: o caminho inteiro, com a tela da professora, é de `prova-no-papel-ponta-a-ponta.spec.ts`.
 */
const DISCIPLINA = 'Química'
const TITULO = 'Prova de estequiometria'
const FUSO = 'America/Sao_Paulo'
const ROTULO_DA_ANULADA = 'Anulada (conta como erro)'

/** "24/11": o dia da escola de um instante, como a tela o diz. */
function diaDaEscola(instante: number): string {
  const partes = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit' }).formatToParts(new Date(instante))
  const valor = (tipo: string): string => partes.find((parte) => parte.type === tipo)?.value ?? ''
  return `${valor('day')}/${valor('month')}`
}

interface Cena {
  readonly ana: AlunoDeTeste
  readonly bia: AlunoDeTeste
  readonly dela: ProfessoraApiClient
  readonly atividadeId: string
  /** O dia em que a janela da aplicação abre, antes e depois de aplicar: a meia-noite no meio do caso não o torna flaky. */
  readonly dias: readonly [string, string]
}

/** O dia que a tela diz, dentro dos dois que a janela pode ter (a aplicação abre uma hora antes de agora). */
const rotuloDoDia = (cena: Pick<Cena, 'dias'>, sufixo = ''): RegExp => new RegExp(`^Prova no papel · (${cena.dias[0]}|${cena.dias[1]})${sufixo}$`)

/** A escola com a professora, a turma de Química com a Ana e a Bia (as duas entram) e a prova **aplicada no papel**: cada uma já tem a folha. A sessão da professora é a da API. */
async function montarCena(page: Page): Promise<Cena> {
  const professora = await criarEquipeComSenha()
  const alocacao = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, [DISCIPLINA])
  await confirmarVinculosNoBanco(professora.escolaId, alocacao.vinculoIds)
  const turma = { turmaId: alocacao.turmaId, turmaNome: alocacao.turmaNome, serieNome: '' }
  const ana = await criarAlunoComMatricula({ escola: professora, nome: 'Ana Souza', matricula: `${String(Date.now()).slice(-7)}1` })
  await colocarAlunoNaTurma(ana, turma)
  const bia = await criarAlunoComMatricula({ escola: professora, nome: 'Bia Lima', matricula: `${String(Date.now()).slice(-7)}2` })
  await colocarAlunoNaTurma(bia, turma)
  const { artefatoId } = await criarAtividadeNoBanco(professora.escolaId, professora.usuarioId, alocacao.turmaId, DISCIPLINA, TITULO)
  // Os pedaços do aplicativo vêm direto, sem a rede do perfil: o que o caso mede é a tela do aluno, e não o download do bundle.
  await servirOsAssetsDireto(page)
  const dela = await ProfessoraApiClient.entrar(page.request, professora)
  const antes = diaDaEscola(Date.now() - 60 * 60_000)
  const atividadeId = await dela.aplicarNoPapel(artefatoId, alocacao.turmaId, 2)
  return { ana, bia, dela, atividadeId, dias: [antes, diaDaEscola(Date.now() - 60 * 60_000)] }
}

/** A Ana respondeu a letra A, deixou a 2 em branco e a professora anulou a 3 na conferência; a Bia ficou sem folha lida. A correção sai e a professora aprova o lote: o diagnóstico de hoje existe. */
async function lerEAprovar(cena: Cena): Promise<void> {
  await cena.dela.lerFolhaDe(cena.atividadeId, 'Ana Souza', [
    { posicao: 1, marca: 'A' },
    { posicao: 2, marca: 'branco' },
    { posicao: 3, marca: 'anulada', conferida: true },
  ])
  await cena.dela.encerrarEAprovar(cena.atividadeId)
}

/** O aluno entra pela API (o cookie fica na aba) e abre a atividade pelo endereço: o que o caso afirma é a tela dela. */
async function abrir(page: Page, aluno: AlunoDeTeste, atividadeId: string): Promise<void> {
  await entrarComoAlunoPelaApi(page.request, aluno)
  await page.goto(`/aluno/atividades/${atividadeId}`)
}

/** Os `POST …/comecar` que a tela mandou: no papel a rota recusa, e a tela nem pergunta. */
function comecaresDa(page: Page): string[] {
  const pedidos: string[] = []
  page.on('request', (pedido) => {
    if (pedido.method() === 'POST' && pedido.url().endsWith('/comecar')) pedidos.push(pedido.url())
  })
  return pedidos
}

const principal = (page: Page): Locator => page.getByRole('main')
const cartaoDoPapel = (page: Page, cena: Cena, sufixo = ''): Locator => principal(page).getByRole('heading', { name: rotuloDoDia(cena, sufixo) })

/** Navega dentro da aplicação, sem recarregar: a sessão e a memória da aba continuam, como num clique. */
async function irPara(page: Page, caminho: string): Promise<void> {
  await page.evaluate((destino) => {
    window.history.pushState(null, '', destino)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, caminho)
}

/** A Bia entra na mesma aba, sem recarregar, pela tela da escola, depois de a Ana sair. */
async function trocarParaABia(page: Page, bia: AlunoDeTeste, hasTouch: boolean): Promise<void> {
  await abrirNavegacao(page, hasTouch)
  await activate(lateral(page).getByRole('button', { name: 'Sair' }).and(page.locator(':not(main *)')), hasTouch)
  await expect(page).toHaveURL(/\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
  await irPara(page, `/e/${bia.slug}`)
  await page.getByLabel('Matrícula').fill(bia.matricula)
  await page.getByLabel('Senha').fill(bia.senha)
  await activate(page.getByRole('button', { name: /^Entrar$/ }), hasTouch)
  await esperarInicioDoAluno(page, bia.nome)
}

test.describe('a prova no papel na tela do aluno, contra a API real (18.0; RF17)', () => {
  test('antes da aprovação: "Prova no papel · <dia>", sem "Começar", sem o aviso da aba e sem questão, mesmo com a folha já lida; nenhum `comecar` sai', async ({ page }) => {
    const cena = await montarCena(page)
    await cena.dela.lerFolhaDe(cena.atividadeId, 'Ana Souza', [
      { posicao: 1, marca: 'A' },
      { posicao: 2, marca: 'B' },
      { posicao: 3, marca: 'C' },
    ])
    const comecares = comecaresDa(page)
    await abrir(page, cena.ana, cena.atividadeId)

    await expect(cartaoDoPapel(page, cena)).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(principal(page).getByRole('heading', { name: TITULO, level: 1 })).toBeVisible()
    await expect(principal(page).getByRole('button', { name: 'Começar' })).toHaveCount(0)
    await expect(principal(page).getByRole('radio')).toHaveCount(0)
    const texto = await principal(page).innerText()
    // A leitura da folha é ato da professora: a tela não a diz, nem a versão do caderno, nem nota nenhuma.
    expect(texto).not.toMatch(/\baba\b|Antes de começar|\bvers[ãa]o\b|\bcaderno\b|\bfolha\b|\blida\b/i)
    expect(texto).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(comecares).toEqual([])
    await paginaNaoRola(page)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('depois da aprovação: o diagnóstico de hoje, com a anulada ("Anulada (conta como erro)") e o branco distintos, no lugar de "Você respondeu" e "Enviada em"; nenhum `comecar` sai e a tela não fala em nota', async ({ page }) => {
    const cena = await montarCena(page)
    await lerEAprovar(cena)
    const comecares = comecaresDa(page)
    await abrir(page, cena.ana, cena.atividadeId)

    const resultado = principal(page).getByRole('region', { name: 'Seu resultado' })
    await expect(resultado).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(cartaoDoPapel(page, cena)).toBeVisible()
    const itens = resultado.locator('[data-questao-corrigida]')
    await expect(itens).toHaveCount(3)
    // Na posição do caderno dela: a 2 em branco, a 3 anulada. A anulada não é "em branco", e o branco não é anulado.
    await expect(itens.nth(1)).toContainText('Ficou em branco')
    await expect(itens.nth(1)).not.toContainText(ROTULO_DA_ANULADA)
    await expect(itens.nth(2)).toContainText(ROTULO_DA_ANULADA)
    await expect(itens.nth(2)).not.toContainText('Ficou em branco')
    const texto = await principal(page).innerText()
    expect(texto).not.toMatch(/Você respondeu|Enviada em|Atividade enviada/)
    expect(texto).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(texto).not.toMatch(/\bvers[ãa]o\b|\bcaderno\b/i)
    // Como a folha entrou (lida, conferida, lançada à mão) e a pista de quem anulou são do lote da professora (17.0): a tela do aluno não as tem, mesmo com a anulada conferida.
    expect(texto).not.toMatch(/Como entrou|\bconferid[ao]s?\b|lançada à mão|sua decisão/i)
    expect(comecares).toEqual([])
  })

  test('o resultado cabe a 1366 × 768 sem a página rolar e a 360 px sem rolagem horizontal; os alvos têm 24 px e não há violação séria', async ({ page }) => {
    const cena = await montarCena(page)
    await lerEAprovar(cena)
    await abrir(page, cena.ana, cena.atividadeId)

    await expect(principal(page).getByRole('region', { name: 'Seu resultado' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await paginaNaoRola(page)
    expect(await horizontalOverflow(page)).toBe(0)
    for (const alvo of await principal(page).locator('a, button').all()) expect((await alvo.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(24)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('o aluno que ficou sem folha lida continua em "Prova no papel · <dia>" depois da aprovação, sem resultado', async ({ page }) => {
    const cena = await montarCena(page)
    await lerEAprovar(cena)
    const comecares = comecaresDa(page)
    await abrir(page, cena.bia, cena.atividadeId)

    await expect(cartaoDoPapel(page, cena)).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(principal(page).getByRole('region', { name: 'Seu resultado' })).toHaveCount(0)
    await expect(principal(page).getByRole('button', { name: 'Começar' })).toHaveCount(0)
    expect(comecares).toEqual([])
  })
})

test.describe('o recomeço da prova no papel na mesma aba (18.0)', () => {
  test('a Ana vê o resultado dela e sai; a Bia entra na mesma aba, sem recarregar, e o resultado da Ana não aparece', async ({ page, hasTouch }) => {
    const cena = await montarCena(page)
    await lerEAprovar(cena)
    await abrir(page, cena.ana, cena.atividadeId)
    await expect(principal(page).getByRole('region', { name: 'Seu resultado' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })

    await trocarParaABia(page, cena.bia, hasTouch)
    await irPara(page, `/aluno/atividades/${cena.atividadeId}`)

    await expect(cartaoDoPapel(page, cena)).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(principal(page).getByRole('region', { name: 'Seu resultado' })).toHaveCount(0)
    await expect(page.locator('body')).not.toContainText(ROTULO_DA_ANULADA)
  })

  test('a leitura da prova da Ana, no ar quando ela sai e solta depois de a Bia estar na tela, não troca a tela da Bia (a anotação do caso diz se a página a recebeu ou a abortou)', async ({ page, hasTouch }) => {
    const cena = await montarCena(page)
    await lerEAprovar(cena)
    const segurada = gate()
    let entregue: () => void = () => undefined
    const entregaDaAna = new Promise<void>((resolver) => (entregue = resolver))
    let segurou = false
    // A página pode cancelar a leitura da Ana ao sair (o cliente de consultas aborta o que está no ar): então o `fulfill` falha, e a resposta dela nunca chega. O caso registra qual dos dois aconteceu.
    let recebida = 'ainda não solta'
    await page.route(`**/v1/atividades-aplicadas/${cena.atividadeId}/prova`, async (rota) => {
      // A primeira leitura é a da Ana: a resposta verdadeira dela vem agora, e só chega à tela depois de a Bia estar nela.
      if (segurou) return rota.continue()
      segurou = true
      const verdadeira = await rota.fetch()
      await segurada.aberta
      recebida = await rota.fulfill({ response: verdadeira }).then(
        () => 'entregue à página depois de a Bia estar na tela',
        () => 'abortada pela página ao sair (não chegou a ela)',
      )
      entregue()
    })
    await entrarComoAlunoPelaApi(page.request, cena.ana)
    await page.goto('/aluno/inicio')
    await expect(page.getByRole('main').getByRole('heading', { level: 1, name: 'Início' })).toBeAttached({ timeout: SIGN_IN_TIMEOUT_MS })
    await irPara(page, `/aluno/atividades/${cena.atividadeId}`)
    await expect(principal(page).getByRole('status')).toHaveText('Carregando a atividade…', { timeout: SIGN_IN_TIMEOUT_MS })

    // A Ana sai com a leitura no ar; a Bia entra na mesma aba, e a tela dela é a da Bia.
    await trocarParaABia(page, cena.bia, hasTouch)
    await irPara(page, `/aluno/atividades/${cena.atividadeId}`)
    await expect(cartaoDoPapel(page, cena)).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })

    // Agora a resposta da Ana é solta. Duas voltas de quadro depois dela, a tela continua sendo a da Bia, tenha a página recebido a resposta ou a abortado.
    segurada.abrir()
    await entregaDaAna
    test.info().annotations.push({ type: 'leitura da Ana', description: recebida })
    await page.evaluate(() => new Promise<void>((pronto) => requestAnimationFrame(() => requestAnimationFrame(() => pronto()))))
    await expect(principal(page).getByRole('region', { name: 'Seu resultado' })).toHaveCount(0)
    await expect(page.locator('body')).not.toContainText(ROTULO_DA_ANULADA)
  })
})

/**
 * **O resultado da discursiva no papel** (assistente-e-papel-na-discursiva, 13.0; RF5; `cenarios.md` §6, "Resultado do aluno"), contra a API real. A prova é só de duas discursivas, aplicada no papel; a professora marca a presença, lança o nível e a
 * devolutiva de cada aluno pela API, encerra e aprova o lote. O texto do aluno não existe no sistema: a tela diz onde a resposta está, e nada é somado.
 */
async function montarCenaDeDiscursivas(page: Page, rubrica: TamanhoDaRubrica): Promise<Cena> {
  const professora = await criarEquipeComSenha()
  const alocacao = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, [DISCIPLINA])
  await confirmarVinculosNoBanco(professora.escolaId, alocacao.vinculoIds)
  const turma = { turmaId: alocacao.turmaId, turmaNome: alocacao.turmaNome, serieNome: '' }
  const ana = await criarAlunoComMatricula({ escola: professora, nome: 'Ana Souza', matricula: `${String(Date.now()).slice(-7)}1` })
  await colocarAlunoNaTurma(ana, turma)
  const bia = await criarAlunoComMatricula({ escola: professora, nome: 'Bia Lima', matricula: `${String(Date.now()).slice(-7)}2` })
  await colocarAlunoNaTurma(bia, turma)
  const { artefatoId } = await criarAtividadeNoBanco(professora.escolaId, professora.usuarioId, alocacao.turmaId, DISCIPLINA, TITULO, 0, 2, rubrica)
  await servirOsAssetsDireto(page)
  const dela = await ProfessoraApiClient.entrar(page.request, professora)
  const antes = diaDaEscola(Date.now() - 60 * 60_000)
  // Sem objetiva não há caderno para trocar de versão: uma só.
  const atividadeId = await dela.aplicarNoPapel(artefatoId, alocacao.turmaId, 1)
  for (const nome of ['Ana Souza', 'Bia Lima']) await dela.lancarAMaoDe(atividadeId, nome, [])
  return { ana, bia, dela, atividadeId, dias: [antes, diaDaEscola(Date.now() - 60 * 60_000)] }
}

/** A Ana: o nível 1 de cada critério na primeira, com devolutiva, e a segunda em branco. A Bia: o nível 0 na primeira, com a devolutiva dela, e o nível 1 na segunda. O lote é encerrado e aprovado. */
async function lancarEAprovarDiscursivas(cena: Cena, criterios: number): Promise<void> {
  const em = (nivel: number): number[] => Array.from({ length: criterios }, () => nivel)
  await cena.dela.encerrar(cena.atividadeId)
  await cena.dela.lancarDiscursivaDe(cena.atividadeId, 'Ana Souza', 1, em(1), 'Devolutiva da Ana')
  await cena.dela.lancarDiscursivaDe(cena.atividadeId, 'Ana Souza', 2, null)
  await cena.dela.lancarDiscursivaDe(cena.atividadeId, 'Bia Lima', 1, em(0), 'Devolutiva da Bia')
  await cena.dela.lancarDiscursivaDe(cena.atividadeId, 'Bia Lima', 2, em(1))
  await cena.dela.aprovar(cena.atividadeId)
}

test.describe('o resultado da discursiva no papel, contra a API real (13.0; RF5)', () => {
  test('"Sua resposta está na folha que você entregou.", o nível e a devolutiva; a em branco diz que não respondeu; o título do cartão conta as discursivas; nenhum "0 de 0" nem nota; nenhum `comecar`', async ({ page }) => {
    const cena = await montarCenaDeDiscursivas(page, { criterios: 2, niveis: 3 })
    await lancarEAprovarDiscursivas(cena, 2)
    const comecares = comecaresDa(page)
    await abrir(page, cena.ana, cena.atividadeId)

    const resultado = principal(page).getByRole('region', { name: 'Seu resultado' })
    await expect(resultado).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    const itens = resultado.locator('[data-discursiva-corrigida]')
    await expect(itens).toHaveCount(2)
    await expect(itens.nth(0)).toContainText('Sua resposta está na folha que você entregou.')
    await expect(itens.nth(0)).toContainText('Devolutiva da Ana')
    await expect(itens.nth(0).locator('[data-nivel="marcado"]')).toHaveCount(2)
    await expect(itens.nth(0)).toContainText('Corrigida por')
    // A parte da professora não leva assinatura de função nem o selo da IA: a IA não escreveu nada ali (D55).
    await expect(resultado.locator('[data-assinatura], [data-selo-ia]')).toHaveCount(0)
    // A em branco não tem rubrica nem a frase da folha: o que há é o fato.
    await expect(itens.nth(1)).toContainText('Você não respondeu esta questão.')
    await expect(itens.nth(1)).not.toContainText('na folha')
    await expect(itens.nth(1).locator('[data-nivel]')).toHaveCount(0)
    // A contagem das discursivas está no título do cartão, e não numa linha a mais (a 1366 × 768 a linha a mais fazia a página rolar).
    await expect(cartaoDoPapel(page, cena, ' · 2 discursivas')).toBeVisible()
    const texto = await principal(page).innerText()
    expect(texto).not.toMatch(/\d+ de \d+/)
    expect(texto).not.toMatch(/Você respondeu|Enviada em|Você acertou/)
    expect(texto).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(comecares).toEqual([])
  })

  test('com a rubrica no teto (6 × 6): a 1366 × 768 a página não rola, a 360 px nada rola de lado, o alvo principal tem 44 px e não há violação séria', async ({ page }) => {
    const cena = await montarCenaDeDiscursivas(page, { criterios: 6, niveis: 6 })
    await lancarEAprovarDiscursivas(cena, 6)
    // A Bia tem as duas discursivas com rubrica (a segunda da Ana está em branco, e em branco não mostra rubrica): é o pior caso.
    await abrir(page, cena.bia, cena.atividadeId)

    await expect(principal(page).getByRole('region', { name: 'Seu resultado' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(principal(page).getByRole('region', { name: 'Rubrica' })).toHaveCount(2)
    await expect(principal(page).getByText('Sua resposta está na folha que você entregou.')).toHaveCount(2)
    await paginaNaoRola(page)
    expect(await horizontalOverflow(page)).toBe(0)
    expect((await principal(page).getByRole('link', { name: 'Voltar para Tarefas' }).boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
    for (const alvo of await principal(page).locator('a, button').all()) expect((await alvo.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(24)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('recomeço: a leitura do resultado da Ana, no ar quando ela sai e solta depois de a Bia estar na tela, não troca o resultado da Bia (a anotação do caso diz se a página a recebeu ou a abortou)', async ({ page, hasTouch }) => {
    const cena = await montarCenaDeDiscursivas(page, { criterios: 2, niveis: 3 })
    await lancarEAprovarDiscursivas(cena, 2)
    const segurada = gate()
    let entregue: () => void = () => undefined
    const entregaDaAna = new Promise<void>((resolver) => (entregue = resolver))
    let segurou = false
    let recebida = 'ainda não solta'
    await page.route(`**/v1/atividades-aplicadas/${cena.atividadeId}/meu-diagnostico`, async (rota) => {
      // A primeira leitura é a da Ana: a resposta verdadeira dela vem agora, e só chega à tela depois de a Bia estar nela.
      if (segurou) return rota.continue()
      segurou = true
      const verdadeira = await rota.fetch()
      await segurada.aberta
      recebida = await rota.fulfill({ response: verdadeira }).then(
        () => 'entregue à página depois de a Bia estar na tela',
        () => 'abortada pela página ao sair (não chegou a ela)',
      )
      entregue()
    })
    await abrir(page, cena.ana, cena.atividadeId)
    await expect(cartaoDoPapel(page, cena, ' · 2 discursivas')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    // O título do cartão vem da prova, e não do diagnóstico: a pré-condição do caso é a leitura do resultado ainda no ar.
    await expect(principal(page).getByText('Procurando o resultado…')).toBeVisible()
    await expect(principal(page).getByRole('region', { name: 'Seu resultado' })).toHaveCount(0)

    // A Ana sai com a leitura do resultado no ar; a Bia entra na mesma aba, sem recarregar.
    await trocarParaABia(page, cena.bia, hasTouch)
    await irPara(page, `/aluno/atividades/${cena.atividadeId}`)
    const resultadoDaBia = principal(page).getByRole('region', { name: 'Seu resultado' })
    await expect(resultadoDaBia).toContainText('Devolutiva da Bia', { timeout: SIGN_IN_TIMEOUT_MS })

    // Agora a resposta da Ana é solta. Duas voltas de quadro depois dela, a tela continua sendo a da Bia, tenha a página recebido a resposta ou a abortado.
    segurada.abrir()
    await entregaDaAna
    test.info().annotations.push({ type: 'leitura da Ana', description: recebida })
    await page.evaluate(() => new Promise<void>((pronto) => requestAnimationFrame(() => requestAnimationFrame(() => pronto()))))
    await expect(resultadoDaBia).toContainText('Devolutiva da Bia')
    await expect(page.locator('body')).not.toContainText('Devolutiva da Ana')
    await expect(page.locator('body')).not.toContainText('Você não respondeu esta questão.')
  })
})
