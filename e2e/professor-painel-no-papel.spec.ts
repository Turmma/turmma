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
 * (metade do prazo da esteira). As situações "lida" e "à mão" também estão na unidade (`PainelNoPapel.test.tsx`); o "Encerrar e corrigir" e o lote com a origem e as anuladas (17.0) estão no fim deste arquivo.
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
async function montarEscola(page: Page, { alunosAMais = [], semEmbaralhar = false, questoes = 3, discursivas = 0 }: { alunosAMais?: readonly string[]; semEmbaralhar?: boolean; questoes?: number; discursivas?: number } = {}): Promise<Escola> {
  const professora = await criarEquipeComSenha()
  const alocacao = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, [DISCIPLINA])
  await confirmarVinculosNoBanco(professora.escolaId, alocacao.vinculoIds)
  const turma = { turmaId: alocacao.turmaId, turmaNome: alocacao.turmaNome, serieNome: '' }
  await colocarAlunoNaTurma(await criarAlunoComMatricula({ escola: professora, nome: 'Ana Souza' }), turma)
  await colocarAlunoNaTurma(await criarAlunoComMatricula({ escola: professora, nome: 'Bia Lima' }), turma)
  if (alunosAMais.length > 0) await colocarAlunosNaTurmaNoBanco(professora.escolaId, alocacao.turmaId, alunosAMais)
  const { artefatoId } = await criarAtividadeNoBanco(professora.escolaId, professora.usuarioId, alocacao.turmaId, DISCIPLINA, TITULO, questoes, discursivas)
  await servirOsAssetsDireto(page)
  const dela = await ProfessoraApiClient.entrar(page.request, professora)
  // `semEmbaralhar`: um caderno só, na ordem do artefato, e a posição da folha é a questão do lote (a origem "conferida" diz a questão pela numeração original).
  // Sem objetiva não há caderno: a tela aplica com uma versão e sem embaralhar.
  const umCadernoSo = semEmbaralhar || questoes === 0
  const atividadeId = umCadernoSo ? await dela.aplicarNoPapel(artefatoId, alocacao.turmaId, 1, false) : await dela.aplicarNoPapel(artefatoId, alocacao.turmaId, 2)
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
    // A situação da atividade diz o papel e "com respostas", nunca "enviaram" (textos-do-papel).
    await expect(painel).toContainText(/Aberta · no papel · 0 de \d+ alunos? com respostas/)
    await expect(painel).not.toContainText('enviaram')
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
    expect((await painel.getByRole('button', { name: 'Encerrar e corrigir' }).boundingBox())?.height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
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

/** As marcas de uma folha de três questões: a letra de cada posição do caderno, e a que a professora resolveu na tela (`conferida`). */
const marcasDe = (...letras: readonly (string | { readonly marca: string; readonly conferida: true })[]) =>
  letras.map((letra, indice) => (typeof letra === 'string' ? { posicao: indice + 1, marca: letra } : { posicao: indice + 1, ...letra }))
const ehOEncerrar = (atividadeId: string) => (pedido: Request) => new URL(pedido.url()).pathname === `/v1/atividades-aplicadas/${atividadeId}/encerrar` && pedido.method() === 'POST'

test.describe('"Encerrar e corrigir" no painel no papel, contra a API real (prova-no-papel, 17.0; RF15)', () => {
  test('o botão tem 44 px e a confirmação diz quantos ficam sem folha (quem falta ler mais quem entrou depois: nem zero, nem a turma toda); dois cliques mandam um pedido só; nenhuma palavra de nota', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, { alunosAMais: ['Caio Rocha'] })
    // Ana lida e Bia lançada à mão têm respostas; Caio tem folha e falta ler (1); Dora entra depois e não tem folha (1): são 2 sem folha, de 4 na turma.
    await escola.dela.lerFolhaDe(escola.atividadeId, 'Ana Souza', marcasDe('A', 'B', 'C'))
    await escola.dela.lancarAMaoDe(escola.atividadeId, 'Bia Lima', marcasDe('B', 'B', 'A'))
    await colocarAlunosNaTurmaNoBanco(escola.professora.escolaId, escola.turmaId, ['Dora Alves'])
    const painel = await abrirOPainel(page, escola)
    await expect(cartaoDe(painel, 'Dora Alves')).toContainText('Sem folha', { timeout: SIGN_IN_TIMEOUT_MS })
    // O texto da prova online não está no painel da prova no papel: nem a frase, nem o botão.
    await expect(painel).not.toContainText('Os alunos estão respondendo')
    await expect(painel.getByRole('button', { name: 'Encerrar a atividade' })).toHaveCount(0)
    const encerrar = painel.getByRole('button', { name: 'Encerrar e corrigir' })
    expect((await encerrar.boundingBox())?.height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    await encerrar.focus()
    if (!hasTouch) expect(await isFocusVisible(page)).toBe(true)
    await activate(encerrar, hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Encerrar e corrigir' })
    await expect(dialogo).toContainText('2 alunos ficam sem folha. Eles entram na segunda chamada, se você abrir.')
    await expect(dialogo).toContainText('A leitura das folhas fecha agora')
    expect(await dialogo.innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(await dialogo.innerText()).not.toMatch(/Assistente/)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])

    const pedidos: string[] = []
    page.on('request', (pedido) => {
      if (ehOEncerrar(escola.atividadeId)(pedido)) pedidos.push(pedido.url())
    })
    await dialogo.getByRole('button', { name: 'Encerrar e corrigir' }).dblclick()
    await expect(dialogo).toBeHidden({ timeout: SIGN_IN_TIMEOUT_MS })
    expect(pedidos).toHaveLength(1)
    // Encerrada: o botão sai, e a correção espera a professora.
    await expect(painel.getByRole('button', { name: 'Encerrar e corrigir' })).toHaveCount(0)
    await expect(painel.getByRole('link', { name: 'Revisar a correção' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
  })

  test('a lista relida com a confirmação aberta troca o n: ele é o de agora, e a confirmação continua a mesma', async ({ page, hasTouch }) => {
    // O relógio é da página: a releitura aos 15 s vem por um salto, e não por 15 s de espera.
    await page.clock.install()
    const escola = await montarEscola(page)
    const painel = await abrirOPainel(page, escola)
    await expect(cartaoDe(painel, 'Bia Lima')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    const aoAbrir = page.waitForResponse((r) => ehAsFolhas(escola.atividadeId)(r.request()))
    await activate(painel.getByRole('button', { name: 'Encerrar e corrigir' }), hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Encerrar e corrigir' })
    await expect(dialogo).toContainText('2 alunos ficam sem folha. Eles entram na segunda chamada, se você abrir.')
    // A releitura da abertura termina antes de a Ana ser lida: a próxima é a do intervalo.
    await aoAbrir
    // A Ana é lida por outra tela (ou outro aparelho) enquanto a confirmação está aberta.
    await escola.dela.lerFolhaDe(escola.atividadeId, 'Ana Souza', marcasDe('A', 'B', 'C'))
    const relida = page.waitForResponse((r) => ehAsFolhas(escola.atividadeId)(r.request()))
    await page.clock.fastForward(16_000)
    await relida
    await expect(dialogo).toContainText('1 aluno fica sem folha. Ele entra na segunda chamada, se você abrir.')
    await expect(dialogo).not.toContainText('2 alunos ficam sem folha')
  })

  test('a falha de encerrar com o diálogo aberto fica nele, em português, e sai ao reabrir', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    const painel = await abrirOPainel(page, escola)
    await expect(cartaoDe(painel, 'Ana Souza')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await activate(painel.getByRole('button', { name: 'Encerrar e corrigir' }), hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Encerrar e corrigir' })
    // O servidor falha uma vez (encerrar de novo é idempotente na API, `200`; o que sobra a recusar é a falha de rede ou do servidor).
    let falhou = false
    await page.route(`**/v1/atividades-aplicadas/${escola.atividadeId}/encerrar`, async (rota) => {
      if (falhou) return rota.continue()
      falhou = true
      return rota.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'indisponível' }) })
    })
    await activate(dialogo.getByRole('button', { name: 'Encerrar e corrigir' }), hasTouch)
    await expect(dialogo.getByRole('alert')).toHaveText(/\S/, { timeout: SIGN_IN_TIMEOUT_MS })
    expect(await dialogo.getByRole('alert').innerText()).not.toMatch(/\b4\d\d\b|ATIVIDADE_|LIMITE_/)
    await activate(dialogo.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(dialogo).toBeHidden()
    // Fechada a confirmação, a mensagem fica ao lado do botão.
    await expect(painel.getByRole('alert').filter({ hasText: /\S/ })).toHaveCount(1)
    await activate(painel.getByRole('button', { name: 'Encerrar e corrigir' }), hasTouch)
    const reaberto = page.getByRole('alertdialog', { name: 'Encerrar e corrigir' })
    await expect(reaberto).toBeVisible()
    await expect(reaberto.getByRole('alert').filter({ hasText: /\S/ })).toHaveCount(0)
    await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveCount(0)
  })
})

/** O lote de uma prova no papel já encerrada: o texto das duas abas da lista, que repartem os alunos entre "destaque" e "outras" por uma regra que o caso não precisa conhecer. */
async function textoDosAlunosDoLote(page: Page): Promise<string> {
  const principal = page.getByRole('main')
  const destaques = await principal.innerText()
  await activateTab(page, 'Outras')
  return `${destaques}\n${await principal.innerText()}`
}
async function activateTab(page: Page, nome: string): Promise<void> {
  await page.getByRole('tab', { name: nome }).click()
  await expect(page.getByRole('tab', { name: nome })).toHaveAttribute('aria-selected', 'true')
}

test.describe('o lote da prova no papel: como a resposta entrou e as anuladas, contra a API real (prova-no-papel, 17.0; RF16)', () => {
  test('cada aluno diz "lida", "conferida na questão n" ou "lançada à mão", a questão anulada diz "1 anulada", e a prova no papel não fala em nota', async ({ page }) => {
    const escola = await montarEscola(page, { alunosAMais: ['Caio Rocha', 'Dora Alves'], semEmbaralhar: true })
    await escola.dela.lerFolhaDe(escola.atividadeId, 'Ana Souza', marcasDe('A', 'B', 'C'))
    await escola.dela.lancarAMaoDe(escola.atividadeId, 'Bia Lima', marcasDe('B', 'B', 'A'))
    await escola.dela.lerFolhaDe(escola.atividadeId, 'Caio Rocha', marcasDe({ marca: 'A', conferida: true }, 'B', { marca: 'C', conferida: true }))
    await escola.dela.lerFolhaDe(escola.atividadeId, 'Dora Alves', marcasDe({ marca: 'anulada', conferida: true }, 'A', 'D'))
    await escola.dela.encerrar(escola.atividadeId)
    await page.goto(`/professor/aprovar/${escola.atividadeId}`)
    await expect(page.getByRole('group', { name: 'Números da correção' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.getByRole('group', { name: 'Números da correção' })).toContainText('Quem ficou sem folha lida ou lançada não tem correção.')
    const alunos = await textoDosAlunosDoLote(page)
    expect(alunos).toContain('lançada à mão')
    expect(alunos.match(/\blida\b/g)?.length ?? 0).toBeGreaterThanOrEqual(1)
    // Sem embaralhar, a posição da folha é a questão do lote: Caio resolveu a 1 e a 3 (no plural, em ordem), e Dora, a 1 (a anulada).
    expect(alunos.match(/conferida nas questões 1 e 3/g)).toHaveLength(1)
    expect(alunos.match(/conferida na questão 1\b/g)).toHaveLength(1)
    expect(alunos).not.toMatch(VOCABULARIO_DE_NOTA)
    // Não há aba de prova no papel: nem a coluna nem o aviso da saída da aba (a API não manda o aviso no lote do papel).
    expect(alunos).not.toContain('Saiu da aba')
    expect(alunos).not.toContain('perdeu o foco')
    expect(await horizontalOverflow(page)).toBe(0)

    await activateTab(page, 'Resumo')
    await expect(page.getByRole('main')).toContainText('Anuladas')
    await expect(page.getByRole('main')).toContainText('1 anulada')
    await expect(page.getByRole('main')).toContainText('Nenhuma')
    expect(await page.getByRole('main').innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('com 45 alunos o lote não rola de lado, e a barra de aprovar fica na janela (1366 × 768 e 360 px)', async ({ page }) => {
    const nomes = Array.from({ length: 43 }, (_, n) => `Aluno sintético ${String(n + 1).padStart(2, '0')}`)
    const escola = await montarEscola(page, { alunosAMais: nomes })
    const todos = ['Ana Souza', 'Bia Lima', ...nomes]
    for (let inicio = 0; inicio < todos.length; inicio += 5) {
      await Promise.all(todos.slice(inicio, inicio + 5).map((nome, indice) => escola.dela.lerFolhaDe(escola.atividadeId, nome, marcasDe(['A', 'B', 'C', 'D'][(inicio + indice) % 4] ?? 'A', 'B', 'C'))))
    }
    await escola.dela.encerrar(escola.atividadeId)
    await page.goto(`/professor/aprovar/${escola.atividadeId}?aba=outras`)
    await expect(page.getByRole('group', { name: 'Aprovação do lote' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    // O lote é uma página que rola (como em `professor-aprovar.spec.ts`): o que não pode é rolar de lado, nem a barra de aprovar sair da janela, no topo e no fim da rolagem.
    expect(await horizontalOverflow(page)).toBe(0)
    for (const rolar of [false, true]) {
      if (rolar) await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      const barra = await page.getByRole('group', { name: 'Aprovação do lote' }).boundingBox()
      expect((barra?.y ?? 0) + (barra?.height ?? 0), `a barra de aprovar na janela (rolou: ${String(rolar)})`).toBeLessThanOrEqual(page.viewportSize()?.height ?? 0)
    }
    expect(await page.getByRole('main').innerText()).toMatch(/\blida\b/)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('a segunda pessoa na mesma aba, com o mesmo endereço do lote da primeira: não vê a prova dela', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    await escola.dela.lerFolhaDe(escola.atividadeId, 'Ana Souza', marcasDe('A', 'B', 'C'))
    await escola.dela.encerrar(escola.atividadeId)
    await page.goto(`/professor/aprovar/${escola.atividadeId}`)
    await expect(page.getByRole('group', { name: 'Números da correção' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    expect(await textoDosAlunosDoLote(page)).toContain('Ana Souza')
    await abrirNavegacao(page, hasTouch)
    await activate(lateral(page).getByRole('button', { name: 'Sair' }), hasTouch)
    await expect(page).toHaveURL(/\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
    const outro = await criarEquipeComSenha()
    const alocacao = await criarAlocacaoDoProfessor(outro.escolaId, outro.usuarioId, [DISCIPLINA])
    await confirmarVinculosNoBanco(outro.escolaId, alocacao.vinculoIds)
    await entrarPorEmail(page, outro, hasTouch)
    await esperarNovaConversa(page, outro.nome)
    await page.evaluate((caminho) => {
      window.history.pushState(null, '', caminho)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }, `/professor/aprovar/${escola.atividadeId}`)
    await expect(page.getByText('Esta correção não está disponível')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.locator('body')).not.toContainText('Ana Souza')
    await expect(page.getByRole('group', { name: 'Aprovação do lote' })).toHaveCount(0)
  })
})

/** A presença gravada pela tela: o `PUT` sem marca nenhuma do lançamento à mão. */
const ehAPresenca = (atividadeId: string) => (pedido: Request) => new RegExp(`/atividades-aplicadas/${atividadeId}/papel/alunos/[^/]+/respostas$`).test(new URL(pedido.url()).pathname) && pedido.method() === 'PUT'
/** O que o painel diz quando o `404` vem de uma prova que já fechou. */
const PRESENCA_RECUSADA = 'Não foi possível marcar a presença: a prova pode ter sido encerrada.'

/** Segura o `PUT` da presença até `liberar`, e então responde `resposta` (ou deixa seguir para a API). */
async function segurarAPresenca(page: Page, atividadeId: string, resposta?: { readonly status: number; readonly codigo: string }): Promise<() => void> {
  let liberar: () => void = () => undefined
  const segurada = new Promise<void>((resolver) => (liberar = resolver))
  await page.route(`**/v1/atividades-aplicadas/${atividadeId}/papel/alunos/*/respostas`, async (rota: Route) => {
    await segurada
    if (resposta === undefined) return rota.fallback()
    await rota.fulfill({ status: resposta.status, contentType: 'application/json', body: JSON.stringify({ erro: { codigo: resposta.codigo, mensagem: 'x', requisicaoId: randomUUID() } }) })
  })
  return () => liberar()
}

test.describe('a prova no papel com discursiva, contra a API real (assistente-e-papel-na-discursiva; RF4)', () => {
  test('só discursiva: "Marcar presente" com o pedido no ar manda um só, quem entrou depois também é marcado, e "Desfazer" confirma antes', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, { questoes: 0, discursivas: 2 })
    await colocarAlunosNaTurmaNoBanco(escola.professora.escolaId, escola.turmaId, ['Caio Rocha'])
    const pedidos: string[] = []
    page.on('request', (pedido) => {
      if (ehAPresenca(escola.atividadeId)(pedido)) pedidos.push(pedido.postData() ?? '')
    })
    const painel = await abrirOPainel(page, escola)
    const papel = secaoDoPapel(painel)
    await expect(papel.getByText('0 presentes · 3 sem presença marcada')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(papel.getByText('Imprima as discursivas e, depois da prova, marque quem esteve presente.')).toBeVisible()
    await expect(papel.getByRole('button', { name: 'Imprimir cadernos' })).toHaveCount(0)
    await expect(papel.getByRole('link', { name: 'Ler folhas' })).toHaveCount(0)
    await expect(painel).toContainText('0 de 3 alunos presentes')
    const liberar = await segurarAPresenca(page, escola.atividadeId)
    const daAna = papel.getByRole('button', { name: 'Marcar presente: Ana Souza' })
    expect((await daAna.boundingBox())?.height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    await daAna.dblclick()
    const gravando = papel.getByRole('button', { name: 'Marcando…: Ana Souza' })
    await expect(gravando).toBeDisabled()
    await expect(gravando).toHaveText('Marcando…')
    await expect(papel.getByRole('button', { name: 'Marcar presente: Bia Lima' })).toBeEnabled()
    liberar()
    await expect(cartaoDe(papel, 'Ana Souza').getByText('Presente', { exact: true })).toBeVisible()
    await expect(cartaoDe(papel, 'Ana Souza')).toBeFocused()
    expect(pedidos).toEqual([JSON.stringify({ marcas: [], substituir: false })])
    await activate(papel.getByRole('button', { name: 'Marcar presente: Caio Rocha' }), hasTouch)
    await expect(papel.getByText('2 presentes · 1 sem presença marcada')).toBeVisible()
    await expect(painel).toContainText('2 de 3 alunos presentes')

    await activate(papel.getByRole('button', { name: 'Desfazer a presença de Caio Rocha' }), hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Desfazer a presença' })
    await expect(dialogo).toContainText('Caio Rocha deixa de contar como presente')
    await activate(dialogo.getByRole('button', { name: 'Desfazer a presença' }), hasTouch)
    await expect(dialogo).toBeHidden()
    await expect(papel.getByText('1 presente · 2 sem presença marcada')).toBeVisible()
    await expect(painel).toContainText('1 de 3 alunos presentes')
    expect(await papel.innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('só discursiva: "Imprimir as discursivas" baixa o PDF; encerrada a prova, quem esteve presente diz "0 de 2 lançadas", e quem faltou não diz nada', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, { questoes: 0, discursivas: 2 })
    await escola.dela.lancarAMaoDe(escola.atividadeId, 'Ana Souza', [])
    const painel = await abrirOPainel(page, escola)
    const papel = secaoDoPapel(painel)
    const botao = papel.getByRole('button', { name: 'Imprimir as discursivas' })
    await expect(botao).toBeEnabled({ timeout: SIGN_IN_TIMEOUT_MS })
    const baixou = page.waitForEvent('download')
    const resposta = page.waitForResponse((r) => new URL(r.url()).pathname === `/v1/atividades-aplicadas/${escola.atividadeId}/papel/discursivas.pdf`)
    await activate(botao, hasTouch)
    const pdf = await resposta
    expect(pdf.status()).toBe(200)
    expect(pdf.headers()['content-type']).toContain('application/pdf')
    await baixou
    await expect(botao).toBeEnabled()

    await activate(painel.getByRole('button', { name: 'Encerrar a prova' }), hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Encerrar a prova' })
    await expect(dialogo).toContainText('1 aluno fica sem presença marcada. Ele entra na segunda chamada, se você abrir.')
    await expect(dialogo).toContainText('Presentes')
    expect(await dialogo.innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
    await activate(dialogo.getByRole('button', { name: 'Encerrar a prova' }), hasTouch)
    await expect(dialogo).toBeHidden({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(cartaoDe(papel, 'Ana Souza')).toContainText('Discursivas: 0 de 2 lançadas', { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(cartaoDe(papel, 'Bia Lima')).not.toContainText('Discursivas:')
    await expect(painel).not.toContainText('0 de 0')
    await expect(papel.getByRole('button', { name: /Marcar presente|Desfazer/ })).toHaveCount(0)
  })

  test('recomeço: com o "Marcar presente" no ar, a outra prova não herda o "Marcando…" nem o erro que chega depois', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, { questoes: 0, discursivas: 1 })
    const outra = await criarAtividadeNoBanco(escola.professora.escolaId, escola.professora.usuarioId, escola.turmaId, DISCIPLINA, OUTRO_TITULO, 0, 1)
    const outraId = await escola.dela.aplicarNoPapel(outra.artefatoId, escola.turmaId, 1, false)
    const painel = await abrirOPainel(page, escola)
    const liberar = await segurarAPresenca(page, escola.atividadeId, { status: 404, codigo: 'NAO_ENCONTRADO' })
    const daAna = secaoDoPapel(painel).getByRole('button', { name: 'Marcar presente: Ana Souza' })
    await activate(daAna, hasTouch)
    await expect(secaoDoPapel(painel).getByRole('button', { name: 'Marcando…: Ana Souza' })).toBeDisabled()
    await page.evaluate((caminho) => {
      window.history.pushState(null, '', caminho)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }, enderecoDoPainel(escola, outraId))
    const novo = secaoDoPapel(painelDe(page, OUTRO_TITULO))
    await expect(novo.getByRole('button', { name: 'Marcar presente: Ana Souza' })).toBeEnabled({ timeout: SIGN_IN_TIMEOUT_MS })
    const chegou = page.waitForResponse((r) => ehAPresenca(escola.atividadeId)(r.request()))
    liberar()
    await chegou
    await expect(novo.getByRole('button', { name: 'Marcar presente: Ana Souza' })).toBeEnabled()
    await expect(page.locator('body')).not.toContainText(PRESENCA_RECUSADA)
  })

  test('a prova encerrada por fora com o painel aberto: o erro fica na linha do aluno, em português, e a lista é relida', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, { questoes: 0, discursivas: 1 })
    const painel = await abrirOPainel(page, escola)
    const papel = secaoDoPapel(painel)
    const daAna = papel.getByRole('button', { name: 'Marcar presente: Ana Souza' })
    await expect(daAna).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await encerrarNoBanco(escola.professora.escolaId, escola.atividadeId)
    await activate(daAna, hasTouch)
    await expect(cartaoDe(papel, 'Ana Souza').getByRole('alert')).toHaveText(PRESENCA_RECUSADA, { timeout: SIGN_IN_TIMEOUT_MS })
    // A atividade relida já é a encerrada: os botões saem, e o erro fica.
    await expect(papel.getByRole('button', { name: /Marcar presente/ })).toHaveCount(0)
    await expect(painel).toContainText('Encerrada · no papel')
    await expect(cartaoDe(papel, 'Ana Souza').getByRole('alert')).toHaveText(PRESENCA_RECUSADA)
  })

  test('só discursiva com 45 alunos: o painel cabe sem a página rolar e sem rolagem lateral, com "Marcar presente" de 44 px', async ({ page }) => {
    const escola = await montarEscola(page, { questoes: 0, discursivas: 1, alunosAMais: Array.from({ length: 43 }, (_, n) => `Aluno sintético ${String(n + 1).padStart(2, '0')}`) })
    const painel = await abrirOPainel(page, escola)
    await expect(painel.locator('[data-folha-do-aluno]')).toHaveCount(45, { timeout: SIGN_IN_TIMEOUT_MS })
    await paginaNaoRola(page)
    expect(await horizontalOverflow(page)).toBe(0)
    const marcar = cartaoDe(painel, 'Aluno sintético 01').getByRole('button', { name: /^Marcar presente/ })
    await marcar.scrollIntoViewIfNeeded()
    expect((await marcar.boundingBox())?.height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    expect((await secaoDoPapel(painel).getByRole('button', { name: 'Imprimir as discursivas' }).boundingBox())?.height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('com objetiva e discursiva, "Imprimir as discursivas" fica ao lado de "Imprimir cadernos" e baixa o PDF delas', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, { discursivas: 1 })
    const papel = secaoDoPapel(await abrirOPainel(page, escola))
    await expect(papel.getByRole('button', { name: 'Imprimir cadernos' })).toBeEnabled({ timeout: SIGN_IN_TIMEOUT_MS })
    const botao = papel.getByRole('button', { name: 'Imprimir as discursivas' })
    await expect(botao).toBeEnabled()
    await expect(papel.getByRole('button', { name: /Marcar presente/ })).toHaveCount(0)
    const baixou = page.waitForEvent('download')
    await activate(botao, hasTouch)
    await baixou
    await expect(botao).toBeEnabled()
    expect(await horizontalOverflow(page)).toBe(0)
  })
})
