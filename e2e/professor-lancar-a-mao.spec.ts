import type { Locator, Page, Request, Route } from '@playwright/test'
import { criarAtividadeNoBanco, ProfessoraApiClient } from './support/atividade-db.ts'
import { abrirNavegacao, entrarPorEmail, esperarNovaConversa, lateral, SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { horizontalOverflow, isFocusVisible, seriousViolations } from './support/checks.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { activate, VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { expect, test } from './support/profiles.ts'
import { colocarAlunoNaTurma, colocarAlunosNaTurmaNoBanco, confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarAlunoComMatricula, criarEquipeComSenha, type EquipeDeTeste } from './support/seed.ts'

/**
 * **Lançar à mão e desfazer a leitura, do lado do professor, contra a API real** (prova-no-papel, 13.0; RF12): a folha de baixo (painel ao lado no computador) com uma linha por posição do caderno, o `409` que vira a pergunta,
 * o "Desfazer leitura" com a confirmação antes, o foco preso e devolvido, a medida a 1366 × 768 e a 360 px, e o recomeço da tela. A prova é aplicada no papel pela API (a tela de aplicar é de `professor-prova-no-papel.spec.ts`)
 * e o aluno "lido" é lido pela API, como o leitor da 15.0 o faria. Cada caso monta a escola no banco e abre a sessão pela API; nenhum passa de 15 s (metade do prazo da esteira).
 */
const DISCIPLINA = 'Química'
const TITULO = 'Prova de estequiometria'
const TEXTO_DO_ERRO = 'Não foi possível salvar. Tente de novo em instantes.'
const AS_TRES = [
  { posicao: 1, marca: 'A' },
  { posicao: 2, marca: 'B' },
  { posicao: 3, marca: 'C' },
] as const

interface Escola {
  readonly professora: EquipeDeTeste
  readonly dela: ProfessoraApiClient
  readonly turmaId: string
  readonly atividadeId: string
}

/** A escola com a professora, a turma de Química com Ana Souza e Bia Lima, a prova no papel aplicada (cada aluno com folha) e, se pedido, mais alunos ou mais questões. */
async function montarEscola(page: Page, { alunosAMais = [], questoes = 3 }: { alunosAMais?: readonly string[]; questoes?: number } = {}): Promise<Escola> {
  const professora = await criarEquipeComSenha()
  const alocacao = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, [DISCIPLINA])
  await confirmarVinculosNoBanco(professora.escolaId, alocacao.vinculoIds)
  const turma = { turmaId: alocacao.turmaId, turmaNome: alocacao.turmaNome, serieNome: '' }
  await colocarAlunoNaTurma(await criarAlunoComMatricula({ escola: professora, nome: 'Ana Souza' }), turma)
  await colocarAlunoNaTurma(await criarAlunoComMatricula({ escola: professora, nome: 'Bia Lima' }), turma)
  if (alunosAMais.length > 0) await colocarAlunosNaTurmaNoBanco(professora.escolaId, alocacao.turmaId, alunosAMais)
  const { artefatoId } = await criarAtividadeNoBanco(professora.escolaId, professora.usuarioId, alocacao.turmaId, DISCIPLINA, TITULO, questoes)
  await page.route('**/assets/**', async (rota) => rota.fulfill({ response: await rota.fetch() }))
  const dela = await ProfessoraApiClient.entrar(page.request, professora)
  const atividadeId = await dela.aplicarNoPapel(artefatoId, alocacao.turmaId, 2)
  return { professora, dela, turmaId: alocacao.turmaId, atividadeId }
}

/** Bem menos que os 15 s da atualização automática da lista: a releitura que o salvar manda não pode ser confundida com ela. */
const PRAZO_DA_RELEITURA_MS = 4_000

const painelDe = (page: Page): Locator => page.getByRole('dialog', { name: TITULO })
const secaoDoPapel = (painel: Locator): Locator => painel.getByRole('region', { name: 'Prova no papel' })
const cartaoDe = (painel: Locator, nome: string): Locator => painel.locator('[data-folha-do-aluno]').filter({ hasText: nome })
const folhaDeBaixo = (page: Page): Locator => page.getByRole('dialog', { name: 'Lançar à mão' })
const questao = (folha: Locator, n: number): Locator => folha.getByRole('group', { name: new RegExp(`^Questão ${String(n)}( ·.*)?$`) })
const botaoDeLancar = (painel: Locator, nome: string): Locator => secaoDoPapel(painel).getByRole('button', { name: `Lançar à mão as respostas de ${nome}` })
const respostasDoAluno = (pedido: Request): boolean => pedido.url().includes('/papel/alunos/') && pedido.url().endsWith('/respostas')

async function abrirOPainel(page: Page, escola: Escola): Promise<Locator> {
  await page.goto(`/professor/turmas/${escola.turmaId}?aba=atividades&atividade=${escola.atividadeId}`)
  const painel = painelDe(page)
  await expect(painel).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
  await expect(secaoDoPapel(painel).locator('[data-folha-do-aluno]').first()).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
  return painel
}

/** Marca as três questões com D, A e C: letras diferentes, em posições que uma permutação mudaria. */
async function marcarDAC(folha: Locator): Promise<void> {
  await questao(folha, 1).getByRole('radio', { name: 'D', exact: true }).check()
  await questao(folha, 2).getByRole('radio', { name: 'A', exact: true }).check()
  await questao(folha, 3).getByRole('radio', { name: 'C', exact: true }).check()
}

/** Abre a folha de baixo do aluno, pelo botão do cartão, e devolve a folha. */
async function abrirALancar(page: Page, painel: Locator, nome: string, hasTouch: boolean): Promise<Locator> {
  await activate(botaoDeLancar(painel, nome), hasTouch)
  const folha = folhaDeBaixo(page)
  await expect(folha).toBeVisible()
  await expect(folha.getByText(nome, { exact: true })).toBeVisible()
  return folha
}

/** A caixa do elemento está inteira dentro da janela (o que não passa dela não precisa de rolagem da página para aparecer). */
async function caiNaJanela(page: Page, elemento: Locator): Promise<boolean> {
  const caixa = await elemento.boundingBox()
  const janela = page.viewportSize()
  if (caixa === null || janela === null) return false
  return caixa.y >= 0 && caixa.y + caixa.height <= janela.height && caixa.x >= 0 && caixa.x + caixa.width <= janela.width
}

const nenhumaMarcada = async (folha: Locator): Promise<void> => {
  await expect(folha.getByRole('radio', { checked: true })).toHaveCount(0)
}

test.describe('lançar à mão e desfazer a leitura, contra a API real (13.0)', () => {
  test('por cima de uma leitura: o `409` vira a pergunta com o nome e a situação, e só ao confirmar sai o pedido com `substituir`; a lista passa a dizer "Lançada à mão"', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    await escola.dela.lerFolhaDe(escola.atividadeId, 'Ana Souza', AS_TRES)
    const pedidos: { metodo: string; corpo: unknown }[] = []
    page.on('request', (pedido) => {
      if (respostasDoAluno(pedido)) pedidos.push({ metodo: pedido.method(), corpo: pedido.postDataJSON() as unknown })
    })
    const painel = await abrirOPainel(page, escola)
    await expect(cartaoDe(painel, 'Ana Souza')).toContainText('Lida')
    const folha = await abrirALancar(page, painel, 'Ana Souza', hasTouch)
    await marcarDAC(folha)
    const primeira = page.waitForResponse((r) => respostasDoAluno(r.request()))
    await activate(folha.getByRole('button', { name: 'Salvar' }), hasTouch)
    expect((await primeira).status()).toBe(409)
    const pergunta = page.getByRole('alertdialog', { name: 'Trocar as respostas' })
    await expect(pergunta).toContainText('Ana Souza já tem respostas (lida). Trocar pelas suas?')
    // Com a rede contada: até aqui só o primeiro pedido saiu, sem `substituir`.
    expect(pedidos).toEqual([{ metodo: 'PUT', corpo: { marcas: [{ posicao: 1, marca: 'D' }, { posicao: 2, marca: 'A' }, { posicao: 3, marca: 'C' }], substituir: false } }])
    const segunda = page.waitForResponse((r) => respostasDoAluno(r.request()))
    await activate(pergunta.getByRole('button', { name: 'Trocar pelas minhas' }), hasTouch)
    expect((await segunda).status()).toBe(204)
    expect(pedidos[1]?.corpo).toEqual({ marcas: [{ posicao: 1, marca: 'D' }, { posicao: 2, marca: 'A' }, { posicao: 3, marca: 'C' }], substituir: true })
    await expect(folhaDeBaixo(page)).toBeHidden()
    await expect(cartaoDe(painel, 'Ana Souza')).toContainText('Lançada à mão', { timeout: SIGN_IN_TIMEOUT_MS })
  })

  test('"Desfazer leitura" confirma antes: o DELETE só sai ao confirmar, a lista volta a "Falta ler", e o foco vai ao cartão que perdeu o botão', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    await escola.dela.lerFolhaDe(escola.atividadeId, 'Ana Souza', AS_TRES)
    const apagados: string[] = []
    page.on('request', (pedido) => {
      if (respostasDoAluno(pedido) && pedido.method() === 'DELETE') apagados.push(pedido.url())
    })
    const painel = await abrirOPainel(page, escola)
    await expect(cartaoDe(painel, 'Ana Souza')).toContainText('Lida')
    await expect(cartaoDe(painel, 'Bia Lima').getByRole('button', { name: /^Desfazer leitura/ })).toHaveCount(0)
    await activate(secaoDoPapel(painel).getByRole('button', { name: 'Desfazer leitura de Ana Souza' }), hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Desfazer a leitura' })
    await expect(dialogo).toContainText('As respostas de Ana Souza saem. A folha pode ser lida de novo.')
    expect(apagados).toEqual([])
    const apagou = page.waitForResponse((r) => respostasDoAluno(r.request()) && r.request().method() === 'DELETE')
    await activate(dialogo.getByRole('button', { name: 'Desfazer leitura' }), hasTouch)
    expect((await apagou).status()).toBe(204)
    expect(apagados).toHaveLength(1)
    await expect(dialogo).toBeHidden()
    await expect(cartaoDe(painel, 'Ana Souza')).toContainText('Falta ler', { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(cartaoDe(painel, 'Ana Souza')).toBeFocused()
    // A folha pode ser lida de novo: o mesmo código grava outra vez.
    await escola.dela.lerFolhaDe(escola.atividadeId, 'Ana Souza', AS_TRES)
  })

  test('o foco fica preso na folha e volta ao "Lançar à mão" do aluno certo, e não ao do outro', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    const painel = await abrirOPainel(page, escola)
    const folha = await abrirALancar(page, painel, 'Bia Lima', hasTouch)
    for (let volta = 0; volta < 14; volta += 1) {
      await page.keyboard.press('Tab')
      expect(await folha.evaluate((raiz) => raiz.contains(document.activeElement)), 'o foco saiu da folha').toBe(true)
    }
    // O "Cancelar" e o "Fechar" fecham só a folha. O Esc, no Chromium, fecha também o painel por baixo (o `<dialog>` que sai da página dentro do `cancel` leva o pai junto): é do `Sheet`, antigo, e está no TODO.md.
    await activate(folha.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(folha).toBeHidden()
    await expect(botaoDeLancar(painel, 'Bia Lima')).toBeFocused()
    await expect(botaoDeLancar(painel, 'Ana Souza')).not.toBeFocused()
  })

  test('alvos de 24 px, foco visível e sem violação séria de acessibilidade, com a folha aberta; o texto não fala em nota nem em versão', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    const painel = await abrirOPainel(page, escola)
    const folha = await abrirALancar(page, painel, 'Bia Lima', hasTouch)
    for (const alvo of [folha.getByRole('radio').first(), folha.getByRole('radio').last(), folha.getByRole('button', { name: 'Salvar' }), folha.getByRole('button', { name: 'Cancelar' }), folha.getByRole('button', { name: 'Fechar' })]) {
      const caixa = await alvo.boundingBox()
      expect(caixa?.width).toBeGreaterThanOrEqual(24)
      expect(caixa?.height).toBeGreaterThanOrEqual(24)
    }
    // O foco entra no miolo da folha; o primeiro Tab vai à primeira opção, e o teclado é quem liga o anel.
    await page.keyboard.press('Tab')
    await expect(questao(folha, 1).getByRole('radio', { name: 'A', exact: true })).toBeFocused()
    if (!hasTouch) expect(await isFocusVisible(page)).toBe(true)
    expect(await folha.innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(await folha.innerText()).not.toMatch(/vers[ãa]o/i)
    expect(await seriousViolations(page)).toEqual([])
    expect(await horizontalOverflow(page)).toBe(0)
  })

  test('com 20 questões a folha rola por dentro, o "Salvar" fica à vista e a página não rola nem de lado (360 px: folha de baixo)', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, { questoes: 20 })
    const painel = await abrirOPainel(page, escola)
    const folha = await abrirALancar(page, painel, 'Bia Lima', hasTouch)
    await expect(folha.getByRole('group', { name: /^Questão 20/ })).toBeAttached()
    await expect(folha.getByRole('group', { name: /^Questão 21/ })).toHaveCount(0)
    const miolo = folha.locator('[data-painel-miolo]')
    expect(await miolo.evaluate((elemento) => elemento.scrollHeight - elemento.clientHeight), 'o miolo da folha rola por dentro').toBeGreaterThan(0)
    await expect.poll(() => caiNaJanela(page, folha.getByRole('button', { name: 'Salvar' })), 'o "Salvar" fica dentro da janela, sem rolar').toBe(true)
    await paginaNaoRola(page)
    expect(await horizontalOverflow(page)).toBe(0)
    // A folha de baixo cabe na janela: o miolo rola, e a folha não passa dela.
    expect(await caiNaJanela(page, folha)).toBe(true)
  })

  test('com 45 alunos e a folha aberta, a página não rola nem de lado', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, { alunosAMais: Array.from({ length: 43 }, (_, n) => `Aluno sintético ${String(n + 1).padStart(2, '0')}`) })
    const painel = await abrirOPainel(page, escola)
    await expect(painel.locator('[data-folha-do-aluno]')).toHaveCount(45, { timeout: SIGN_IN_TIMEOUT_MS })
    await abrirALancar(page, painel, 'Bia Lima', hasTouch)
    await paginaNaoRola(page)
    expect(await horizontalOverflow(page)).toBe(0)
  })
})

test.describe('o recomeço da folha de lançar à mão', () => {
  test('uma falha e abrir para outro aluno: as marcas e o erro do anterior saem', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    await page.route('**/papel/alunos/*/respostas', async (rota: Route) => rota.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ erro: { codigo: 'ERRO_INTERNO', mensagem: 'x', requisicaoId: 'r' } }) }))
    const painel = await abrirOPainel(page, escola)
    const folha = await abrirALancar(page, painel, 'Bia Lima', hasTouch)
    await marcarDAC(folha)
    await activate(folha.getByRole('button', { name: 'Salvar' }), hasTouch)
    await expect(folha.getByRole('alert')).toHaveText(TEXTO_DO_ERRO, { timeout: SIGN_IN_TIMEOUT_MS })
    await activate(folha.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(folha).toBeHidden()
    const outra = await abrirALancar(page, painel, 'Ana Souza', hasTouch)
    await expect(outra.getByRole('alert')).toHaveCount(0)
    await nenhumaMarcada(outra)
  })

  test('reabrir o mesmo aluno mostra o gravado', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    const painel = await abrirOPainel(page, escola)
    const folha = await abrirALancar(page, painel, 'Bia Lima', hasTouch)
    await marcarDAC(folha)
    const salvou = page.waitForResponse((r) => respostasDoAluno(r.request()))
    await activate(folha.getByRole('button', { name: 'Salvar' }), hasTouch)
    expect((await salvou).status()).toBe(204)
    await expect(folha).toBeHidden()
    await expect(cartaoDe(painel, 'Bia Lima')).toContainText('Lançada à mão', { timeout: SIGN_IN_TIMEOUT_MS })
    const reaberta = await abrirALancar(page, painel, 'Bia Lima', hasTouch)
    await expect(questao(reaberta, 1).getByRole('radio', { name: 'D', exact: true })).toBeChecked()
    await expect(questao(reaberta, 2).getByRole('radio', { name: 'A', exact: true })).toBeChecked()
    await expect(questao(reaberta, 3).getByRole('radio', { name: 'C', exact: true })).toBeChecked()
    // As mesmas marcas por cima do gravado: o servidor não pergunta nada.
    const denovo = page.waitForResponse((r) => respostasDoAluno(r.request()))
    await activate(reaberta.getByRole('button', { name: 'Salvar' }), hasTouch)
    expect((await denovo).status()).toBe(204)
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
  })

  test('o salvar atrasado: com a folha fechada, a resposta que chega não a reabre, e a lista mostra o que foi gravado', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    let liberar: () => void = () => undefined
    const segurada = new Promise<void>((resolver) => (liberar = resolver))
    let pedida: () => void = () => undefined
    const foiPedido = new Promise<void>((resolver) => (pedida = resolver))
    await page.route('**/papel/alunos/*/respostas', async (rota: Route) => {
      pedida()
      await segurada
      await rota.continue()
    })
    const painel = await abrirOPainel(page, escola)
    const folha = await abrirALancar(page, painel, 'Bia Lima', hasTouch)
    await marcarDAC(folha)
    await activate(folha.getByRole('button', { name: 'Salvar' }), hasTouch)
    await foiPedido
    await activate(folha.getByRole('button', { name: 'Fechar' }), hasTouch)
    await expect(folha).toBeHidden()
    // A releitura que o salvar manda tem de chegar bem antes da automática (a lista se atualiza sozinha a cada 15 s): sem ela, o prazo curto vence.
    const relida = page.waitForResponse((r) => new URL(r.url()).pathname.endsWith('/papel/folhas') && r.request().method() === 'GET', { timeout: PRAZO_DA_RELEITURA_MS })
    liberar()
    await relida
    await expect(cartaoDe(painel, 'Bia Lima')).toContainText('Lançada à mão', { timeout: PRAZO_DA_RELEITURA_MS })
    await expect(folhaDeBaixo(page)).toHaveCount(0)
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
  })

  test('a segunda pessoa na mesma aba, sem recarregar: a folha dela abre vazia e o nome da primeira não aparece', async ({ page, request, hasTouch }) => {
    const escola = await montarEscola(page)
    // A escola da segunda pessoa se prepara enquanto a primeira usa a tela (o caso não passa de metade do prazo). Entra por `request`, um contexto à parte:
    // por `page.request` a sessão dela trocaria a da primeira na aba.
    const preparada = (async () => {
      const outro = await criarEquipeComSenha()
      const alocacao = await criarAlocacaoDoProfessor(outro.escolaId, outro.usuarioId, [DISCIPLINA])
      await confirmarVinculosNoBanco(outro.escolaId, alocacao.vinculoIds)
      await colocarAlunosNaTurmaNoBanco(outro.escolaId, alocacao.turmaId, ['Eva Dias'])
      const { artefatoId } = await criarAtividadeNoBanco(outro.escolaId, outro.usuarioId, alocacao.turmaId, DISCIPLINA, TITULO)
      const atividadeId = await (await ProfessoraApiClient.entrar(request, outro)).aplicarNoPapel(artefatoId, alocacao.turmaId, 2)
      return { outro, turmaId: alocacao.turmaId, atividadeId }
    })()
    const painel = await abrirOPainel(page, escola)
    const folha = await abrirALancar(page, painel, 'Bia Lima', hasTouch)
    await marcarDAC(folha)
    const salvou = page.waitForResponse((r) => respostasDoAluno(r.request()))
    await activate(folha.getByRole('button', { name: 'Salvar' }), hasTouch)
    await salvou
    await expect(folha).toBeHidden()
    await activate(painel.getByRole('button', { name: 'Fechar' }), hasTouch)
    await abrirNavegacao(page, hasTouch)
    await activate(lateral(page).getByRole('button', { name: 'Sair' }), hasTouch)
    await expect(page).toHaveURL(/\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
    const { outro, turmaId, atividadeId } = await preparada
    await entrarPorEmail(page, outro, hasTouch)
    await esperarNovaConversa(page, outro.nome)
    await page.evaluate((caminho) => {
      window.history.pushState(null, '', caminho)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }, `/professor/turmas/${turmaId}?aba=atividades&atividade=${atividadeId}`)
    const novo = painelDe(page)
    await expect(cartaoDe(novo, 'Eva Dias')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    const dele = await abrirALancar(page, novo, 'Eva Dias', hasTouch)
    await nenhumaMarcada(dele)
    await expect(page.locator('body')).not.toContainText('Bia Lima')
  })
})
