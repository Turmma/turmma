import type { Locator, Page, Route } from '@playwright/test'
import { criarAtividadeNoBanco, ProfessoraApiClient, type TamanhoDaRubrica } from './support/atividade-db.ts'
import { gate } from './support/assistente.ts'
import { SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { horizontalOverflow, seriousViolations } from './support/checks.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { activate, VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { expect, test } from './support/profiles.ts'
import { colocarAlunoNaTurma, confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarAlunoComMatricula, criarEquipeComSenha } from './support/seed.ts'

/**
 * **Lançar as discursivas da prova no papel, contra a API real** (assistente-e-papel-na-discursiva; RF5; `cenarios.md` §6): da "Prova no papel" encerrada e do "Faltam N discursivas" do Aprovar até a aprovação com o resumo do papel,
 * o recomeço da tela e a medida a 1366 × 768 e a 360 px com a rubrica no teto. A prova é só de discursivas, aplicada no papel pela API, e o aluno entra no lote pela presença marcada. Cada caso monta a escola no banco e abre a sessão
 * pela API; nenhum passa de 15 s (metade do prazo da esteira).
 */
const DISCIPLINA = 'Química'
const TITULO = 'Prova de estequiometria'
const ALVO_PRINCIPAL_PX = 44
const RUBRICA_NO_TETO: TamanhoDaRubrica = { criterios: 6, niveis: 6 }

interface Escola {
  readonly turmaId: string
  readonly atividadeId: string
  readonly dela: ProfessoraApiClient
}

/** A escola com a professora, Ana Souza, Bia Lima e Caio Rocha na turma, e a prova de `discursivas` questões aplicada no papel, com a presença de Ana e Bia marcada (Caio faltou) e já encerrada. */
async function montarEscola(page: Page, { discursivas = 2, rubrica }: { discursivas?: number; rubrica?: TamanhoDaRubrica } = {}): Promise<Escola> {
  const professora = await criarEquipeComSenha()
  const alocacao = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, [DISCIPLINA])
  await confirmarVinculosNoBanco(professora.escolaId, alocacao.vinculoIds)
  const turma = { turmaId: alocacao.turmaId, turmaNome: alocacao.turmaNome, serieNome: '' }
  for (const nome of ['Ana Souza', 'Bia Lima', 'Caio Rocha']) await colocarAlunoNaTurma(await criarAlunoComMatricula({ escola: professora, nome }), turma)
  const { artefatoId } = await criarAtividadeNoBanco(professora.escolaId, professora.usuarioId, alocacao.turmaId, DISCIPLINA, TITULO, 0, discursivas, rubrica)
  await page.route('**/assets/**', async (rota) => rota.fulfill({ response: await rota.fetch() }))
  const dela = await ProfessoraApiClient.entrar(page.request, professora)
  const atividadeId = await dela.aplicarNoPapel(artefatoId, alocacao.turmaId, 1)
  for (const nome of ['Ana Souza', 'Bia Lima']) await dela.lancarAMaoDe(atividadeId, nome, [])
  await dela.encerrar(atividadeId)
  return { turmaId: alocacao.turmaId, atividadeId, dela }
}

const barra = (page: Page): Locator => page.getByRole('group', { name: 'Lançamento do aluno' })
const aluno = (page: Page, nome: string): Locator => page.getByRole('heading', { level: 2, name: nome })
const questao = (page: Page, numero: number): Locator => page.getByRole('region', { name: `Questão ${String(numero)}` })
const devolutiva = (page: Page, numero: number): Locator => questao(page, numero).getByLabel('Devolutiva para o aluno')
const marcadas = (page: Page): Locator => page.locator('[data-tela-de-trabalho] input[type="radio"]:checked')
const doAluno = (url: string): boolean => /\/papel\/alunos\/[^/]+\/discursivas$/.test(url)

/** Marca, em cada critério da questão, o nível da posição `nivel`, pelo rótulo: o rádio em si não aparece. */
async function marcar(page: Page, numero: number, nivel: number, hasTouch: boolean): Promise<void> {
  await expect(questao(page, numero)).toBeVisible()
  for (const criterio of await questao(page, numero).locator('fieldset').all()) await activate(criterio.locator('label').nth(nivel), hasTouch)
}

async function abrirATela(page: Page, escola: Escola, nome = 'Ana Souza'): Promise<void> {
  await page.goto(`/professor/lancar-discursivas/${escola.atividadeId}`)
  await expect(aluno(page, nome)).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
  await expect(questao(page, 1)).toBeVisible()
}

test.describe('lançar as discursivas da prova no papel, contra a API real (12.0)', () => {
  test('da "Prova no papel" encerrada: aluno por aluno, o foco vai ao próximo e nada do anterior sobra', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    await page.goto(`/professor/turmas/${escola.turmaId}?aba=atividades&atividade=${escola.atividadeId}`)
    const painel = page.getByRole('dialog', { name: TITULO })
    const lancar = painel.getByRole('link', { name: 'Lançar as discursivas' })
    await expect(lancar).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await activate(lancar, hasTouch)
    await expect(aluno(page, 'Ana Souza')).toBeVisible()
    await expect(page.getByText('Aluno 1 de 2')).toBeVisible()
    await marcar(page, 1, 1, hasTouch)
    await devolutiva(page, 1).fill('Relacionou os reagentes.')
    // Falta a segunda questão: o botão não salva o aluno pela metade.
    await expect(barra(page).getByRole('button', { name: 'Salvar e ir para o próximo aluno' })).toBeDisabled()
    await expect(barra(page)).toContainText('Marque um nível em cada critério')
    await activate(questao(page, 2).getByRole('checkbox', { name: /^Em branco/ }), hasTouch)
    await activate(barra(page).getByRole('button', { name: 'Salvar e ir para o próximo aluno' }), hasTouch)
    await expect(aluno(page, 'Bia Lima')).toBeFocused()
    await expect(marcadas(page)).toHaveCount(0)
    await expect(devolutiva(page, 1)).toHaveValue('')
    await expect(barra(page).getByRole('button', { name: 'Salvar e voltar à correção' })).toBeDisabled()
  })

  test('o último aluno salva e volta à correção, e o que foi salvo está no servidor, e não só na tela que saiu', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    await escola.dela.lancarDiscursivaDe(escola.atividadeId, 'Ana Souza', 1, [1])
    await escola.dela.lancarDiscursivaDe(escola.atividadeId, 'Ana Souza', 2, [1])
    await abrirATela(page, escola, 'Bia Lima')
    await marcar(page, 1, 0, hasTouch)
    await devolutiva(page, 1).fill('Relacionou os reagentes.')
    await activate(questao(page, 2).getByRole('checkbox', { name: /^Em branco/ }), hasTouch)
    await activate(barra(page).getByRole('button', { name: 'Salvar e voltar à correção' }), hasTouch)
    await expect(page).toHaveURL(new RegExp(`/professor/aprovar/${escola.atividadeId}$`))
    await expect(page.getByRole('group', { name: 'Aprovação do lote' })).not.toContainText('discursiva')
    await abrirATela(page, escola, 'Ana Souza')
    await activate(barra(page).getByRole('button', { name: 'Deixar para depois' }), hasTouch)
    await expect(aluno(page, 'Bia Lima')).toBeVisible()
    await expect(devolutiva(page, 1)).toHaveValue('Relacionou os reagentes.')
    await expect(questao(page, 2).getByRole('checkbox', { name: /^Em branco/ })).toBeChecked()
  })

  test('o "Faltam N discursivas" do Aprovar leva à tela; lançado tudo, o diálogo de aprovar mostra o resumo do papel', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, { discursivas: 1 })
    await page.goto(`/professor/aprovar/${escola.atividadeId}`)
    const aprovacao = page.getByRole('group', { name: 'Aprovação do lote' })
    const faltam = aprovacao.getByRole('link', { name: 'Faltam 2 discursivas' })
    await expect(faltam).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    expect((await faltam.boundingBox())?.height).toBeGreaterThanOrEqual(ALVO_PRINCIPAL_PX)
    await activate(faltam, hasTouch)
    await expect(aluno(page, 'Ana Souza')).toBeVisible()
    await marcar(page, 1, 1, hasTouch)
    await activate(barra(page).getByRole('button', { name: 'Salvar e ir para o próximo aluno' }), hasTouch)
    await expect(aluno(page, 'Bia Lima')).toBeVisible()
    await activate(questao(page, 1).getByRole('checkbox', { name: /^Em branco/ }), hasTouch)
    await activate(barra(page).getByRole('button', { name: 'Salvar e voltar à correção' }), hasTouch)
    await activate(aprovacao.getByRole('button', { name: /^Aprovar/ }), hasTouch)
    const dialogo = page.getByRole('alertdialog')
    // As contas são da API: a Ana com os níveis marcados é a corrigida, e a Bia, em branco, é a em branco.
    await expect(dialogo).toContainText(/Discursivas corrigidas\s*1(?!\d)/)
    await expect(dialogo).toContainText(/Discursivas em branco\s*1(?!\d)/)
    await expect(dialogo).toContainText('Sem correção cega: no papel você lança pelo nome')
  })

  test('aprovado, o Aprovar leva ao lançamento, e o "Rever correção" reabre a correção, que volta a ser editável', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, { discursivas: 1 })
    for (const nome of ['Ana Souza', 'Bia Lima']) await escola.dela.lancarDiscursivaDe(escola.atividadeId, nome, 1, [1])
    await escola.dela.aprovar(escola.atividadeId)
    await page.goto(`/professor/aprovar/${escola.atividadeId}`)
    const rever = page.getByRole('region', { name: 'Rever correção' })
    await expect(rever).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await activate(rever.getByRole('link', { name: 'Lançar as discursivas' }), hasTouch)
    await expect(aluno(page, 'Ana Souza')).toBeVisible()
    await expect(devolutiva(page, 1)).toHaveAttribute('readonly', '')
    await activate(questao(page, 1).getByRole('button', { name: /^Rever correção/ }), hasTouch)
    const confirmacao = page.getByRole('alertdialog', { name: 'Rever correção' })
    await activate(confirmacao.getByRole('button', { name: 'Reabrir a correção' }), hasTouch)
    await expect(questao(page, 1)).toContainText('Correção reaberta.')
    await expect(devolutiva(page, 1)).not.toHaveAttribute('readonly', '')
  })

  test('recomeço: a leitura presa do aluno anterior, solta depois, não preenche o seguinte', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, { discursivas: 1 })
    const presa = gate()
    let leituras = 0
    let solta: Promise<void> = Promise.resolve()
    await page.route(
      (url) => doAluno(url.pathname),
      async (rota: Route) => {
        leituras += 1
        if (leituras > 1) return rota.fallback()
        // A primeira leitura (a da Ana) fica presa; solta, responde com uma correção que não pode aparecer na Bia.
        solta = presa.aberta.then(async () => {
          const resposta = await rota.fetch()
          const corpo = (await resposta.json()) as { discursivas: { correcao?: unknown }[] }
          await rota.fulfill({ response: resposta, json: { ...corpo, discursivas: corpo.discursivas.map((d) => ({ ...d, correcao: { niveis: [1], devolutiva: 'Da aluna anterior.', versao: 1, aprovada: false } })) } }).catch(() => undefined)
        })
        await solta
      },
    )
    await page.goto(`/professor/lancar-discursivas/${escola.atividadeId}`)
    await expect(aluno(page, 'Ana Souza')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.getByText('Carregando as discursivas…')).toBeVisible()
    await activate(barra(page).getByRole('button', { name: 'Deixar para depois' }), hasTouch)
    await expect(aluno(page, 'Bia Lima')).toBeVisible()
    await expect(questao(page, 1)).toBeVisible()
    presa.abrir()
    await solta
    await expect(marcadas(page)).toHaveCount(0)
    await expect(devolutiva(page, 1)).toHaveValue('')
  })

  test('a falha da leitura não prende no aluno; o marcado fica ao trocar de aluno, e sair e voltar pelo mesmo link não o traz', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, { discursivas: 1 })
    await abrirATela(page, escola)
    await activate(barra(page).getByRole('button', { name: 'Deixar para depois' }), hasTouch)
    await expect(aluno(page, 'Bia Lima')).toBeVisible()
    await expect(questao(page, 1)).toBeVisible()
    await marcar(page, 1, 1, hasTouch)
    // Sem cache do aluno anterior (a leitura sai da memória com a tela dele), voltar a ele lê de novo, e a leitura falha.
    await page.route(
      (url) => doAluno(url.pathname),
      (rota) => rota.abort('failed'),
    )
    await activate(barra(page).getByRole('button', { name: 'Anterior' }), hasTouch)
    await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await page.unrouteAll({ behavior: 'wait' })
    await activate(barra(page).getByRole('button', { name: 'Deixar para depois' }), hasTouch)
    await expect(aluno(page, 'Bia Lima')).toBeVisible()
    // O marcado na Bia e não salvo continua enquanto a tela está aberta…
    await expect(marcadas(page)).toHaveCount(1)
    // …e sair e voltar pelo mesmo link começa do que o servidor tem.
    await activate(page.getByRole('link', { name: 'Voltar para a correção' }), hasTouch)
    await activate(page.getByRole('group', { name: 'Aprovação do lote' }).getByRole('link', { name: /^Faltam/ }), hasTouch)
    await expect(aluno(page, 'Ana Souza')).toBeVisible()
    await activate(barra(page).getByRole('button', { name: 'Deixar para depois' }), hasTouch)
    await expect(questao(page, 1)).toBeVisible()
    await expect(marcadas(page)).toHaveCount(0)
  })

  test('com a rubrica 6 × 6, a página não rola a 1366 × 768 nem de lado a 360 px, o botão fica à vista, os alvos têm 44 px e a tela não fala em nota', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, { discursivas: 2, rubrica: RUBRICA_NO_TETO })
    await abrirATela(page, escola)
    await expect(questao(page, 1).locator('fieldset')).toHaveCount(6)
    await expect(questao(page, 1).locator('fieldset').first().getByRole('radio')).toHaveCount(6)
    await paginaNaoRola(page)
    const alvos = [
      questao(page, 1).locator('fieldset label').first(),
      questao(page, 2).locator('fieldset label').last(),
      questao(page, 1).locator('label', { hasText: 'Em branco' }),
      barra(page).getByRole('button', { name: 'Deixar para depois' }),
      barra(page).getByRole('button').last(),
      page.getByRole('link', { name: 'Voltar para a correção' }),
    ]
    for (const alvo of alvos) expect((await alvo.boundingBox())?.height).toBeGreaterThanOrEqual(ALVO_PRINCIPAL_PX)
    await marcar(page, 1, 5, hasTouch)
    await marcar(page, 2, 5, hasTouch)
    await expect(marcadas(page)).toHaveCount(12)
    // O botão principal continua à vista depois de rolar até o fim do miolo.
    await devolutiva(page, 2).scrollIntoViewIfNeeded()
    await expect(barra(page).getByRole('button', { name: 'Salvar e ir para o próximo aluno' })).toBeInViewport({ ratio: 1 })
    await paginaNaoRola(page)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await page.getByRole('main').innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(await seriousViolations(page)).toEqual([])
  })
})
