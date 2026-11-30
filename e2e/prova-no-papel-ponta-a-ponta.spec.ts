import type { Page } from '@playwright/test'
import { entrarComoAlunoPelaApi } from './support/aluno-api.ts'
import { servirOsAssetsDireto } from './support/assets-diretos.ts'
import { criarAtividadeNoBanco, ProfessoraApiClient } from './support/atividade-db.ts'
import { SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { seriousViolations } from './support/checks.ts'
import { activate } from './support/professor-flow.ts'
import { abrirODestaque, fecharOPainel } from './support/professor/aprovar.ts'
import { fotoDaFolha } from './support/professor/folhas.ts'
import { VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { expect, test } from './support/profiles.ts'
import { confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarAlunoComMatricula, criarEquipeComSenha, colocarAlunoNaTurma, type AlunoDeTeste, type EquipeDeTeste } from './support/seed.ts'

/**
 * **O caminho feliz da prova no papel, de ponta a ponta** (prova-no-papel, 18.0; `cenarios.md` §7), contra a API real, no `chromebook` (CPU ×4, Fast 3G) e no `celular`: a professora aplica no papel, imprime os cadernos, lê três
 * fotos (uma com conferência), encerra, aprova o lote, e a aluna vê o resultado. **Um passo por caso, em série**: o caso sem prazo próprio tem 30 s no runner da esteira e o portão cobra metade dele, e o caminho inteiro, com a
 * carga de cada tela na CPU ×4, não cabe em um caso só. O que passa de um passo para o outro é o banco, e o estado de cada passo (a escola, a aplicação) vive no módulo, por trabalhador. A tela de cada passo, campo a campo,
 * é do spec dela (`professor-prova-no-papel`, `professor-painel-no-papel`, `professor-leitura-de-folhas`, `professor-conferencia`, `professor-aprovar`, `aluno-prova-no-papel`).
 */
const DISCIPLINA = 'Química'
const TITULO = 'Prova de estequiometria'
const FUSO = 'America/Sao_Paulo'
const ESPERA_DA_LEITURA_MS = 20_000

interface Caminho {
  readonly professora: EquipeDeTeste
  readonly dela: ProfessoraApiClient
  readonly turmaId: string
  readonly artefatoId: string
  readonly ana: AlunoDeTeste
  readonly bia: AlunoDeTeste
  readonly caio: AlunoDeTeste
  /** O id da aplicação, que o primeiro passo cria pela tela. */
  atividadeId?: string
  /** O dia em que a janela abre, o do "Abre em" que o passo 1 digita (uma hora antes de agora): fixo naquele instante, e por isso um só, mesmo se o caso rodar na virada da meia-noite. */
  dia?: string
}

let caminho: Caminho | undefined

function doCaminho(): Caminho {
  if (caminho === undefined) throw new Error('o primeiro passo do caminho não montou a escola')
  return caminho
}
function aplicacao(): string {
  const id = doCaminho().atividadeId
  if (id === undefined) throw new Error('o primeiro passo do caminho não aplicou a prova')
  return id
}

/** "2026-11-24T10:00": o instante como o campo `datetime-local` o escreve, na hora da escola. */
function noCampoDaEscola(instante: number): string {
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(instante))
  const valor = (tipo: string): string => partes.find((parte) => parte.type === tipo)?.value ?? ''
  return `${valor('year')}-${valor('month')}-${valor('day')}T${valor('hour')}:${valor('minute')}`
}
const diaDaEscola = (instante: number): string => {
  const [, mes = '', dia = ''] = /^\d{4}-(\d{2})-(\d{2})/.exec(noCampoDaEscola(instante)) ?? []
  return `${dia}/${mes}`
}

/** A escola com a professora, a turma de Química, três alunos com matrícula e a atividade de três questões: tudo menos a aplicação, que o primeiro passo faz pela tela. */
async function montarEscola(page: Page): Promise<Caminho> {
  const professora = await criarEquipeComSenha()
  const alocacao = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, [DISCIPLINA])
  await confirmarVinculosNoBanco(professora.escolaId, alocacao.vinculoIds)
  const turma = { turmaId: alocacao.turmaId, turmaNome: alocacao.turmaNome, serieNome: '' }
  const base = String(Date.now()).slice(-7)
  const [ana, bia, caio] = await Promise.all(
    [
      ['Ana Souza', '1'],
      ['Bia Lima', '2'],
      ['Caio Rocha', '3'],
    ].map(async ([nome, fim]) => {
      const aluno = await criarAlunoComMatricula({ escola: professora, nome: nome ?? '', matricula: `${base}${fim ?? ''}` })
      await colocarAlunoNaTurma(aluno, turma)
      return aluno
    }),
  )
  if (ana === undefined || bia === undefined || caio === undefined) throw new Error('faltou aluno na escola do caminho')
  const { artefatoId } = await criarAtividadeNoBanco(professora.escolaId, professora.usuarioId, alocacao.turmaId, DISCIPLINA, TITULO)
  // Os pedaços do aplicativo vêm direto, sem a rede do perfil: o que cada passo mede é a tela dele, e não o download do bundle.
  await servirOsAssetsDireto(page)
  const dela = await ProfessoraApiClient.entrar(page.request, professora)
  return { professora, dela, turmaId: alocacao.turmaId, artefatoId, ana, bia, caio }
}

/**
 * A professora na sessão deste passo: o cookie fica na aba, sem passar pela tela de entrada, e a API dela é a do contexto deste caso (a do passo anterior morreu com o caso).
 */
async function entrarComoProfessora(page: Page): Promise<ProfessoraApiClient> {
  await servirOsAssetsDireto(page)
  const { professora } = doCaminho()
  const entrada = await page.request.post('/v1/sessao/email', { data: { email: professora.email, senha: professora.senha } })
  expect(entrada.ok(), 'a entrada da professora pela API').toBe(true)
  return ProfessoraApiClient.entrar(page.request, professora)
}

const principal = (page: Page) => page.getByRole('main')
const painelDaAtividade = (page: Page) => page.getByRole('dialog', { name: TITULO })

test.describe('o caminho feliz da prova no papel (18.0; cenarios §7)', () => {
  test.describe.configure({ mode: 'serial' })

  test('1. a professora aplica a prova no papel pela tela: o dia, as duas versões e o embaralhar; a atividade aparece aplicada', async ({ page, hasTouch }) => {
    caminho = await montarEscola(page)
    const cena = doCaminho()
    const agora = Date.now()
    cena.dia = diaDaEscola(agora - 60 * 60_000)
    await page.goto(`/professor/artefatos/${cena.artefatoId}?aba=turma`)
    await activate(page.getByRole('button', { name: 'Aplicar à turma' }), hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Aplicar à turma' })
    await expect(dialogo).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await activate(dialogo.getByRole('radio', { name: /^É avaliativa/ }), hasTouch)
    await activate(dialogo.locator('label').filter({ hasText: /^No papel$/ }), hasTouch)
    await dialogo.getByLabel('Abre em').fill(noCampoDaEscola(agora - 60 * 60_000))
    await dialogo.getByLabel('Fecha em').fill(noCampoDaEscola(agora + 23 * 60 * 60_000))
    await dialogo.getByLabel('Versões', { exact: true }).selectOption('2')
    await activate(dialogo.locator('label').filter({ hasText: /^Embaralhar questões$/ }), hasTouch)
    await activate(dialogo.locator('label').filter({ hasText: /^Embaralhar alternativas$/ }), hasTouch)

    const criada = page.waitForResponse((resposta) => new URL(resposta.url()).pathname === '/v1/atividades-aplicadas' && resposta.request().method() === 'POST')
    await activate(dialogo.getByRole('button', { name: 'Aplicar à turma' }), hasTouch)
    const resposta = await criada
    expect(resposta.status()).toBe(201)
    cena.atividadeId = ((await resposta.json()) as { id: string }).id
    await expect(dialogo).toBeHidden({ timeout: SIGN_IN_TIMEOUT_MS })
    const folhas = await cena.dela.folhasDoPapel(aplicacao())
    expect(folhas.alunos.map((aluno) => aluno.nome).sort()).toEqual(['Ana Souza', 'Bia Lima', 'Caio Rocha'])
    expect(folhas.alunos.every((aluno) => aluno.codigo !== undefined)).toBe(true)
  })

  test('2. ela abre o painel no papel, vê as três folhas por ler e imprime os cadernos: o PDF baixa pela sessão', async ({ page, hasTouch }) => {
    const cena = doCaminho()
    await entrarComoProfessora(page)
    await page.goto(`/professor/turmas/${cena.turmaId}?aba=atividades&atividade=${aplicacao()}`)
    const painel = painelDaAtividade(page)
    const papel = painel.getByRole('region', { name: 'Prova no papel' })
    await expect(papel.getByText('0 lidas · 3 faltam')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    const baixou = page.waitForEvent('download')
    const pdf = page.waitForResponse((resposta) => new URL(resposta.url()).pathname === `/v1/atividades-aplicadas/${aplicacao()}/papel/cadernos.pdf`)
    await activate(papel.getByRole('button', { name: 'Imprimir cadernos' }), hasTouch)
    expect((await pdf).status()).toBe(200)
    expect((await baixou).suggestedFilename()).toMatch(/\.pdf$/)
    expect(await papel.innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
  })

  test('3. ela lê as três fotos pela tela: duas lidas e uma com dúvida, que só sobe depois de ela conferir a questão', async ({ page, hasTouch }) => {
    const dela = await entrarComoProfessora(page)
    const folhas = await dela.folhasDoPapel(aplicacao())
    const codigoDe = (nome: string): string => {
      const codigo = folhas.alunos.find((aluno) => aluno.nome === nome)?.codigo
      if (codigo === undefined) throw new Error(`${nome} não tem folha`)
      return codigo
    }
    const leituras: string[] = []
    page.on('request', (pedido) => {
      if (pedido.method() === 'PUT' && pedido.url().includes('/papel/leituras/')) leituras.push(pedido.url())
    })
    await page.goto(`/professor/ler-folhas/${aplicacao()}`)
    await expect(page.getByRole('button', { name: 'Escolher fotos' })).toBeEnabled({ timeout: SIGN_IN_TIMEOUT_MS })
    await page.locator('input[type="file"]').setInputFiles([
      fotoDaFolha({ codigo: codigoDe('Ana Souza'), letras: ['A', 'B', 'C'], seed: 31 }),
      fotoDaFolha({ codigo: codigoDe('Bia Lima'), letras: ['dupla', 'B', 'C'], seed: 32 }),
      fotoDaFolha({ codigo: codigoDe('Caio Rocha'), letras: ['D', 'A', 'B'], seed: 33 }),
    ])
    const linhas = page.getByRole('list', { name: 'Folhas lidas' })
    await expect(linhas.getByText('Lida: Ana Souza')).toBeVisible({ timeout: ESPERA_DA_LEITURA_MS })
    await expect(linhas.getByText('Lida: Caio Rocha')).toBeVisible({ timeout: ESPERA_DA_LEITURA_MS })
    await expect(linhas.getByText('Confira 1 questão')).toBeVisible({ timeout: ESPERA_DA_LEITURA_MS })
    expect(leituras).toHaveLength(2)

    // A dúvida é da professora: ela abre a conferência da Bia, escolhe a letra e confirma; só então a folha sobe.
    await activate(page.getByRole('button', { name: 'Conferir a folha de Bia Lima' }), hasTouch)
    const conferencia = page.getByRole('dialog', { name: 'Conferir a folha' })
    await expect(conferencia).toBeVisible()
    await conferencia.getByRole('radio', { name: 'A', exact: true }).check()
    await activate(conferencia.getByRole('button', { name: 'Confirmar' }), hasTouch)
    await expect(linhas.getByText('Lida: Bia Lima')).toBeVisible({ timeout: ESPERA_DA_LEITURA_MS })
    expect(leituras).toHaveLength(3)
    await expect(page.getByText('3 lidas · 0 em conferência · 0 não enviadas')).toBeVisible()
  })

  test('4. ela encerra e corrige pelo painel: a leitura fecha e a correção espera por ela, sem falar em nota', async ({ page, hasTouch }) => {
    const cena = doCaminho()
    await entrarComoProfessora(page)
    await page.goto(`/professor/turmas/${cena.turmaId}?aba=atividades&atividade=${aplicacao()}`)
    const painel = painelDaAtividade(page)
    await expect(painel.getByText('3 lidas · 0 faltam')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await activate(painel.getByRole('button', { name: 'Encerrar e corrigir' }), hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Encerrar e corrigir' })
    await expect(dialogo).toContainText('A leitura das folhas fecha agora')
    expect(await dialogo.innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
    await activate(dialogo.getByRole('button', { name: 'Encerrar e corrigir' }), hasTouch)
    await expect(dialogo).toBeHidden({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(painel.getByRole('link', { name: 'Revisar a correção' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
  })

  test('5. ela abre cada destaque e aprova o lote: a validação fica registrada em nome dela', async ({ page, hasTouch }) => {
    const cena = doCaminho()
    await entrarComoProfessora(page)
    await page.goto(`/professor/aprovar/${aplicacao()}`)
    await expect(page.getByRole('group', { name: 'Números da correção' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    const destaques = page.locator('[data-destaque="fechado"]')
    const quantos = await destaques.count()
    for (let indice = 0; indice < quantos; indice += 1) {
      await abrirODestaque(page, destaques.first(), hasTouch)
      await fecharOPainel(page, hasTouch)
    }
    const barra = page.getByRole('group', { name: 'Aprovação do lote' })
    const aprovar = barra.getByRole('button', { name: /^Aprovar \d+ correç/ })
    await expect(aprovar).toBeEnabled({ timeout: SIGN_IN_TIMEOUT_MS })
    await activate(aprovar, hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: /^Aprovar \d+ correç/ })
    await activate(dialogo.getByRole('button', { name: /^Aprovar \d+ correç/ }), hasTouch)
    await expect(dialogo).toBeHidden({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.locator('[data-situacao-do-lote="aprovada"]').locator('[data-aprovacao="aprovada"]')).toContainText(`Validação registrada por ${cena.professora.nome}`, { timeout: SIGN_IN_TIMEOUT_MS })
    expect(await principal(page).innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
  })

  test('6. a aluna entra e vê o resultado: "Prova no papel · <dia>", o diagnóstico de hoje, sem "Começar" e sem nota', async ({ page }) => {
    const cena = doCaminho()
    await servirOsAssetsDireto(page)
    await entrarComoAlunoPelaApi(page.request, cena.ana)
    await page.goto(`/aluno/atividades/${aplicacao()}`)
    const resultado = principal(page).getByRole('region', { name: 'Seu resultado' })
    await expect(resultado).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(principal(page).getByRole('heading', { name: `Prova no papel · ${cena.dia ?? ''}` })).toBeVisible()
    await expect(resultado.locator('[data-questao-corrigida]')).toHaveCount(3)
    const texto = await principal(page).innerText()
    expect(texto).not.toMatch(/Você respondeu|Enviada em|Começar/)
    expect(texto).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(texto).not.toMatch(/\bvers[ãa]o\b|\bcaderno\b|\blida\b|\bconferida\b/i)
    expect(await seriousViolations(page)).toEqual([])
  })
})
