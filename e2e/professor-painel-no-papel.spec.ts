import type { Locator, Page, Request, Route } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { servirOsAssetsDireto } from './support/assets-diretos.ts'
import { criarAtividadeNoBanco, encerrarNoBanco, ProfessoraApiClient } from './support/atividade-db.ts'
import { abrirNavegacao, entrarPorEmail, esperarNovaConversa, lateral, SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { ALVO_DE_TOQUE_PRINCIPAL_PX, horizontalOverflow, isFocusVisible, seriousViolations } from './support/checks.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { activate, VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { expect, test } from './support/profiles.ts'
import { colocarAlunoNaTurma, colocarAlunosNaTurmaNoBanco, confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarAlunoComMatricula, criarEquipeComSenha, type EquipeDeTeste } from './support/seed.ts'

/**
 * **O painel no papel, do lado do professor, contra a API real** (prova-no-papel, 12.0; RF2, RF4, RF14): a prova aplicada no papel (pela API: a tela de aplicar é de `professor-prova-no-papel.spec.ts`), as
 * contagens e a situação de cada aluno em texto, o PDF dos cadernos, o reimprimir com a confirmação antes e o recomeço da tela. Nos projetos `chromebook` e `celular` (360 px), com axe. Cada caso monta a escola no
 * banco e abre a sessão pela API (o cookie vai no contexto da página), e os pedaços do aplicativo (`/assets/`) vêm direto, sem a rede do perfil, como em `professor-prova.spec.ts`: nenhum caso passa de 15 s
 * (metade do prazo da esteira). Ler e lançar à mão (5.0 e 6.0) ainda não existem na API: as situações "lida" e "à mão" estão na unidade (`PainelNoPapel.test.tsx`).
 */
const DISCIPLINA = 'Química'
const TITULO = 'Prova de estequiometria'
const OUTRO_TITULO = 'Prova de termoquímica'

interface Escola {
  readonly professora: EquipeDeTeste
  readonly dela: ProfessoraApiClient
  readonly turmaId: string
  readonly artefatoId: string
  readonly atividadeId: string
}

/**
 * A escola com a professora, a turma de Química, Ana Souza e Bia Lima, a atividade de três questões e a prova **aplicada no papel** com duas versões (cada aluno já tem a folha). `alunosAMais` põe mais
 * alunos na turma **antes** de aplicar, e é com eles que a turma chega a 45. A professora tem a sessão aberta, e cada caso abre a tela que quer.
 */
async function montarEscola(page: Page, { alunosAMais = [] }: { alunosAMais?: readonly string[] } = {}): Promise<Escola> {
  const professora = await criarEquipeComSenha()
  const alocacao = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, [DISCIPLINA])
  await confirmarVinculosNoBanco(professora.escolaId, alocacao.vinculoIds)
  const turma = { turmaId: alocacao.turmaId, turmaNome: alocacao.turmaNome, serieNome: '' }
  await colocarAlunoNaTurma(await criarAlunoComMatricula({ escola: professora, nome: 'Ana Souza' }), turma)
  await colocarAlunoNaTurma(await criarAlunoComMatricula({ escola: professora, nome: 'Bia Lima' }), turma)
  if (alunosAMais.length > 0) await colocarAlunosNaTurmaNoBanco(professora.escolaId, alocacao.turmaId, alunosAMais)
  const { artefatoId } = await criarAtividadeNoBanco(professora.escolaId, professora.usuarioId, alocacao.turmaId, DISCIPLINA, TITULO)
  await servirOsAssetsDireto(page)
  const dela = await ProfessoraApiClient.entrar(page.request, professora)
  const atividadeId = await dela.aplicarNoPapel(artefatoId, alocacao.turmaId, 2)
  return { professora, dela, turmaId: alocacao.turmaId, artefatoId, atividadeId }
}

const enderecoDoPainel = (escola: Escola, atividadeId = escola.atividadeId): string => `/professor/turmas/${escola.turmaId}?aba=atividades&atividade=${atividadeId}`
const painelDe = (page: Page, titulo = TITULO): Locator => page.getByRole('dialog', { name: titulo })
const secaoDoPapel = (painel: Locator): Locator => painel.getByRole('region', { name: 'Prova no papel' })
const cartaoDe = (painel: Locator, nome: string): Locator => painel.locator('[data-folha-do-aluno]').filter({ hasText: nome })
const ehAsFolhas = (atividadeId: string) => (pedido: Request) => new URL(pedido.url()).pathname === `/v1/atividades-aplicadas/${atividadeId}/papel/folhas` && pedido.method() === 'GET'

async function abrirOPainel(page: Page, escola: Escola, atividadeId = escola.atividadeId, titulo = TITULO): Promise<Locator> {
  await page.goto(enderecoDoPainel(escola, atividadeId))
  const painel = painelDe(page, titulo)
  await expect(painel).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
  return painel
}

interface FolhasDaApi {
  readonly questoes: number
  readonly alunos: readonly { readonly alunoId: string; readonly nome: string; readonly codigo?: string; readonly situacao: string }[]
  readonly contagens: { readonly alunos: number; readonly lidas: number; readonly faltam: number; readonly semFolha: number }
}

test.describe('o painel no papel, contra a API real (12.0)', () => {
  test('as contagens, a situação de cada aluno em texto, o convite de imprimir, e quem entrou depois sem folha; nenhuma palavra de nota nem de versão', async ({ page }) => {
    const escola = await montarEscola(page)
    // A terceira aluna entra na turma depois da aplicação: não tem folha.
    await colocarAlunosNaTurmaNoBanco(escola.professora.escolaId, escola.turmaId, ['Caio Rocha'])
    const painel = await abrirOPainel(page, escola)
    const papel = secaoDoPapel(painel)
    await expect(papel.getByText('0 lidas · 2 faltam')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(papel.getByText('Imprima os cadernos e, depois da prova, leia as folhas.')).toBeVisible()
    await expect(cartaoDe(papel, 'Ana Souza')).toContainText('Falta ler')
    await expect(cartaoDe(papel, 'Bia Lima')).toContainText('Falta ler')
    await expect(cartaoDe(papel, 'Caio Rocha')).toContainText('Sem folha')
    await expect(cartaoDe(papel, 'Caio Rocha').getByRole('button', { name: 'Imprimir caderno de Caio Rocha' })).toBeVisible()
    await expect(cartaoDe(papel, 'Ana Souza').getByRole('button', { name: 'Imprimir caderno de Ana Souza' })).toHaveCount(0)
    // O lugar do "Acompanhar" é do painel das folhas: a prova no papel não tem relógio de aluno.
    await expect(painel.getByRole('region', { name: 'Acompanhar' })).toHaveCount(0)
    await expect(papel.getByRole('link', { name: 'Ler folhas' })).toHaveAttribute('href', `/professor/ler-folhas/${escola.atividadeId}`)
    expect(await papel.innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(await papel.innerText()).not.toMatch(/vers[ãa]o/i)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('"Imprimir cadernos" baixa o PDF da turma, pela sessão, e o botão volta', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    const painel = await abrirOPainel(page, escola)
    const botao = secaoDoPapel(painel).getByRole('button', { name: 'Imprimir cadernos' })
    await expect(botao).toBeEnabled({ timeout: SIGN_IN_TIMEOUT_MS })
    const baixou = page.waitForEvent('download')
    const resposta = page.waitForResponse((r) => new URL(r.url()).pathname === `/v1/atividades-aplicadas/${escola.atividadeId}/papel/cadernos.pdf`)
    await activate(botao, hasTouch)
    const pdf = await resposta
    expect(pdf.status()).toBe(200)
    expect(pdf.headers()['content-type']).toContain('application/pdf')
    expect(new URL(pdf.url()).search).toBe('')
    await baixou
    await expect(botao).toBeEnabled()
    await expect(painel.getByRole('alert').filter({ hasText: /PDF/ })).toHaveCount(0)
  })

  test('"Reimprimir" confirma antes e só então grava: com duas "Ana Souza" (só uma com folha), a confirmação diz qual é, e a lista relida traz o código novo', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    // A segunda Ana Souza: dois nomes iguais, e a tela os distingue por "(1 de 2)" e "(2 de 2)".
    await colocarAlunosNaTurmaNoBanco(escola.professora.escolaId, escola.turmaId, ['Ana Souza'])
    const pedidos: string[] = []
    page.on('request', (pedido) => {
      if (pedido.method() === 'POST' && pedido.url().includes('/reimpressao')) pedidos.push(pedido.url())
    })
    const primeira = page.waitForResponse((r) => ehAsFolhas(escola.atividadeId)(r.request()))
    // A segunda Ana entra depois da aplicação e fica "Sem folha": só a de antes tem "Reimprimir". O que o e2e prova é o nome com "(n de 2)" na confirmação e o pedido do aluno dela; o pedido
    // do clicado entre duas que poderiam ser clicadas é do caso de unidade (`PainelNoPapel.test.tsx` › dois alunos com o mesmo nome).
    const painel = await abrirOPainel(page, escola)
    const antes = (await (await primeira).json()) as FolhasDaApi
    // As linhas da folha vêm da API, do artefato da prova (a atividade de três questões): é com elas que a tela de leitura monta a geometria.
    expect(antes.questoes).toBe(3)
    const ana = antes.alunos.find((aluno) => aluno.nome === 'Ana Souza' && aluno.codigo !== undefined)
    if (ana?.codigo === undefined) throw new Error('a Ana com folha não veio na lista')
    const nomeNaTela = antes.alunos.filter((aluno) => aluno.nome === 'Ana Souza').sort((a, b) => (a.alunoId < b.alunoId ? -1 : 1))[0]?.alunoId === ana.alunoId ? 'Ana Souza (1 de 2)' : 'Ana Souza (2 de 2)'
    const papel = secaoDoPapel(painel)
    await expect(papel.getByText(nomeNaTela, { exact: true })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await activate(papel.getByRole('button', { name: `Reimprimir a folha de ${nomeNaTela}` }), hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Reimprimir a folha' })
    await expect(dialogo).toContainText(`A folha atual de ${nomeNaTela} deixa de valer.`)
    expect(pedidos).toEqual([])
    const relida = page.waitForResponse((r) => ehAsFolhas(escola.atividadeId)(r.request()))
    const pdf = page.waitForResponse((r) => new URL(r.url()).searchParams.get('alunoId') === ana.alunoId && r.url().includes('/cadernos.pdf'))
    await activate(dialogo.getByRole('button', { name: 'Reimprimir' }), hasTouch)
    await expect(dialogo).toBeHidden({ timeout: SIGN_IN_TIMEOUT_MS })
    expect(pedidos).toHaveLength(1)
    expect(pedidos[0]).toContain(`/folhas/${ana.alunoId}/reimpressao`)
    const depois = (await (await relida).json()) as FolhasDaApi
    const codigoNovo = depois.alunos.find((aluno) => aluno.alunoId === ana.alunoId)?.codigo
    expect(codigoNovo).toBeDefined()
    expect(codigoNovo).not.toBe(ana.codigo)
    expect((await pdf).status()).toBe(200)
  })

  test('com 45 alunos, o painel cabe sem a página rolar e sem rolagem lateral; "Imprimir cadernos" tem 44 px, o resto 24, e o foco aparece', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, { alunosAMais: Array.from({ length: 43 }, (_, n) => `Aluno sintético ${String(n + 1).padStart(2, '0')}`) })
    const painel = await abrirOPainel(page, escola)
    await expect(cartaoDe(painel, 'Aluno sintético 43')).toBeAttached({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(painel.locator('[data-folha-do-aluno]')).toHaveCount(45)
    await paginaNaoRola(page)
    expect(await horizontalOverflow(page)).toBe(0)
    // O painel ao lado rola por dentro: o miolo tem mais do que mostra, e a página não passa da janela.
    const miolo = painel.locator('[tabindex="0"]').first()
    expect(await miolo.evaluate((elemento) => elemento.scrollHeight - elemento.clientHeight), 'o miolo do painel rola por dentro').toBeGreaterThan(0)
    const imprimir = secaoDoPapel(painel).getByRole('button', { name: 'Imprimir cadernos' })
    expect((await imprimir.boundingBox())?.height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    expect((await secaoDoPapel(painel).getByRole('link', { name: 'Ler folhas' }).boundingBox())?.height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    const reimprimir = cartaoDe(painel, 'Aluno sintético 01').getByRole('button', { name: /^Reimprimir/ })
    await reimprimir.scrollIntoViewIfNeeded()
    const caixa = await reimprimir.boundingBox()
    expect(caixa?.height).toBeGreaterThanOrEqual(24)
    expect(caixa?.width).toBeGreaterThanOrEqual(24)
    await imprimir.focus()
    if (!hasTouch) expect(await isFocusVisible(page)).toBe(true)
    expect(await seriousViolations(page)).toEqual([])
  })
})

test.describe('o recomeço do painel no papel', () => {
  test('a resposta atrasada de outra prova não troca a lista: o `GET folhas` da primeira, segurado, é entregue ou cancelado depois de a segunda estar na tela', async ({ page }) => {
    const escola = await montarEscola(page)
    // Uma segunda prova no papel, de outra atividade, na mesma turma.
    const outra = await criarAtividadeNoBanco(escola.professora.escolaId, escola.professora.usuarioId, escola.turmaId, DISCIPLINA, OUTRO_TITULO)
    const outraId = await escola.dela.aplicarNoPapel(outra.artefatoId, escola.turmaId, 2)
    let liberar: () => void = () => undefined
    const segurada = new Promise<void>((resolver) => (liberar = resolver))
    let desfecho: 'entregue' | 'cancelada' | undefined
    let seguradaPedida: () => void = () => undefined
    const pedida = new Promise<void>((resolver) => (seguradaPedida = resolver))
    await page.route(`**/v1/atividades-aplicadas/${escola.atividadeId}/papel/folhas`, async (rota: Route) => {
      seguradaPedida()
      await segurada
      // A resposta velha chega com outra lista: se ela trocasse a da segunda prova, "Fantasma Antigo" apareceria.
      try {
        await rota.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ questoes: 5, alunos: [{ alunoId: randomUUID(), nome: 'Fantasma Antigo', situacao: 'falta', codigo: 'ABCDEFGHJKMN' }], contagens: { alunos: 1, lidas: 0, manuais: 0, faltam: 1, semFolha: 0 } }),
        })
        desfecho = 'entregue'
      } catch {
        // O painel cancela o pedido antigo ao trocar de prova: a resposta já não tem para quem chegar.
        desfecho = 'cancelada'
      }
    })
    await page.goto(enderecoDoPainel(escola))
    await expect(painelDe(page)).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await pedida
    // A professora segue para a outra prova (pelo endereço, sem recarregar), e a lista dela chega.
    await page.evaluate((caminho) => {
      window.history.pushState(null, '', caminho)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }, enderecoDoPainel(escola, outraId))
    const painel = painelDe(page, OUTRO_TITULO)
    await expect(cartaoDe(painel, 'Ana Souza')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    liberar()
    // A resposta velha foi entregue ou o pedido dela foi cancelado com a troca do painel (o que acontecer primeiro): nos dois casos nada dela entra na lista da segunda.
    await expect.poll(() => desfecho).toBeDefined()
    await expect(page.locator('body')).not.toContainText('Fantasma Antigo')
    await expect(cartaoDe(painel, 'Ana Souza')).toBeVisible()
  })

  test('a mesma entrada: fechar o painel e abrir de novo relê as contagens, com quem entrou na turma nesse meio tempo', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    const painel = await abrirOPainel(page, escola)
    await expect(secaoDoPapel(painel).getByText('0 lidas · 2 faltam')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(cartaoDe(painel, 'Dora Alves')).toHaveCount(0)
    await colocarAlunosNaTurmaNoBanco(escola.professora.escolaId, escola.turmaId, ['Dora Alves'])
    await activate(painel.getByRole('button', { name: 'Fechar' }), hasTouch)
    await expect(painel).toBeHidden()
    const relida = page.waitForResponse((r) => ehAsFolhas(escola.atividadeId)(r.request()))
    await activate(page.getByRole('button', { name: new RegExp(`^${TITULO}`) }).first(), hasTouch)
    await relida
    await expect(cartaoDe(painelDe(page), 'Dora Alves')).toContainText('Sem folha', { timeout: SIGN_IN_TIMEOUT_MS })
  })

  test('a lista relida com o "Reimprimir" aberto não troca a confirmação de aluno, e o erro de gravar sai ao reabrir', async ({ page, hasTouch }) => {
    // O relógio é da página: a releitura aos 15 s vem por um salto, e não por 15 s de espera.
    await page.clock.install()
    const escola = await montarEscola(page)
    const painel = await abrirOPainel(page, escola)
    const papel = secaoDoPapel(painel)
    await expect(cartaoDe(papel, 'Bia Lima')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await activate(papel.getByRole('button', { name: 'Reimprimir a folha de Bia Lima' }), hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Reimprimir a folha' })
    await expect(dialogo).toContainText('A folha atual de Bia Lima deixa de valer.')
    // A lista é relida por trás do diálogo, já com uma aluna a mais antes da Bia na ordem de nome: a confirmação continua sendo da Bia.
    await colocarAlunosNaTurmaNoBanco(escola.professora.escolaId, escola.turmaId, ['Alice Alves'])
    const relida = page.waitForResponse((r) => ehAsFolhas(escola.atividadeId)(r.request()))
    await page.clock.fastForward(16_000)
    await relida
    await expect(page.locator('[data-folha-do-aluno]').filter({ hasText: 'Alice Alves' })).toBeAttached()
    await expect(dialogo).toContainText('A folha atual de Bia Lima deixa de valer.')
    // A prova encerrada recusa a reimpressão (RF12): o erro fica no diálogo, em português, e sai ao reabrir.
    await encerrarNoBanco(escola.professora.escolaId, escola.atividadeId)
    await activate(dialogo.getByRole('button', { name: 'Reimprimir' }), hasTouch)
    await expect(dialogo.getByRole('alert')).toHaveText('Não foi possível salvar. Tente de novo em instantes.', { timeout: SIGN_IN_TIMEOUT_MS })
    await activate(dialogo.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(dialogo).toBeHidden()
    await activate(papel.getByRole('button', { name: 'Reimprimir a folha de Bia Lima' }), hasTouch)
    const reaberto = page.getByRole('alertdialog', { name: 'Reimprimir a folha' })
    await expect(reaberto).toContainText('A folha atual de Bia Lima deixa de valer.')
    await expect(reaberto).not.toContainText('Não foi possível salvar')
  })

  test('a segunda pessoa na mesma aba, sem recarregar: a lista da anterior não aparece nem enquanto a dela está no ar', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    const painel = await abrirOPainel(page, escola)
    await expect(cartaoDe(painel, 'Ana Souza')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await activate(painel.getByRole('button', { name: 'Fechar' }), hasTouch)
    await abrirNavegacao(page, hasTouch)
    await activate(lateral(page).getByRole('button', { name: 'Sair' }), hasTouch)
    await expect(page).toHaveURL(/\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
    // Outra professora, de outra escola, com a prova dela. A lista dela fica segurada: é aí que a Ana da primeira apareceria.
    const outro = await criarEquipeComSenha()
    const alocacao = await criarAlocacaoDoProfessor(outro.escolaId, outro.usuarioId, [DISCIPLINA])
    await confirmarVinculosNoBanco(outro.escolaId, alocacao.vinculoIds)
    await colocarAlunosNaTurmaNoBanco(outro.escolaId, alocacao.turmaId, ['Eva Dias'])
    const dele = { turmaId: alocacao.turmaId }
    const { artefatoId } = await criarAtividadeNoBanco(outro.escolaId, outro.usuarioId, alocacao.turmaId, DISCIPLINA, TITULO)
    let liberar: () => void = () => undefined
    const segurada = new Promise<void>((resolver) => (liberar = resolver))
    await page.route('**/papel/folhas', async (rota: Route) => {
      await segurada
      await rota.fallback()
    })
    await entrarPorEmail(page, outro, hasTouch)
    await esperarNovaConversa(page, outro.nome)
    const atividadeDele = await (await ProfessoraApiClient.entrar(page.request, outro)).aplicarNoPapel(artefatoId, dele.turmaId, 2)
    await page.evaluate((caminho) => {
      window.history.pushState(null, '', caminho)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }, `/professor/turmas/${dele.turmaId}?aba=atividades&atividade=${atividadeDele}`)
    const novo = painelDe(page)
    await expect(secaoDoPapel(novo).getByText('Carregando as folhas da prova…')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.locator('body')).not.toContainText('Ana Souza')
    liberar()
    await expect(cartaoDe(novo, 'Eva Dias')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.locator('body')).not.toContainText('Ana Souza')
  })
})
