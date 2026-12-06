import { randomUUID } from 'node:crypto'
import { expect, type Locator, type Page } from '@playwright/test'
import { entregaDoLote, loteSintetico, mockAssistenteApi, type AssistenteApiMock } from '../assistente.ts'
import { entrarPorEmail, esperarATelaDepoisDaRecarga, esperarNovaConversa } from '../casca.ts'
import { paginaNaoRola } from '../coordenacao.ts'
import { activate } from '../professor-flow.ts'
import { sinoDe } from './sino.ts'
import { confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarEquipeComSenha, type EquipeDeTeste } from '../seed.ts'

export { activate }

/** O prazo de uma tela do professor aparecer, com a API das telas simulada na página. */
export const SCREEN_TIMEOUT_MS = 15_000
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** A tela inteira não fala em nota: é diagnóstico (D46). Um número seguido de "ponto" ou "pontos" também é nota; o "ponto de parada" do aluno (D59) não. */
export const VOCABULARIO_DE_NOTA = /\bnotas?\b|\bconceitos?\b|pontuaç|\b\d+\s+pontos?\b/i

export interface Scenario {
  readonly api: AssistenteApiMock
  readonly professora: EquipeDeTeste
  readonly turmaId: string
  readonly turmaNome: string
  readonly disciplinaId: string
}

/** O sino da professora, aberto: o pé dele leva às duas telas do que a IA fez (telas do professor, 2.0). */
export async function abrirOSino(page: Page, hasTouch: boolean): Promise<void> {
  await activate(sinoDe(page), hasTouch)
}

/** Abre o sino e vai a um link do pé dele. A lista fecha ao se ir a um item. */
export async function irPeloPeDoSino(page: Page, rotulo: string, hasTouch: boolean): Promise<void> {
  await abrirOSino(page, hasTouch)
  await activate(page.getByRole('dialog', { name: 'Esperando você' }).getByRole('region', { name: 'Acompanhar a IA' }).getByRole('link', { name: rotulo }), hasTouch)
}

/** Navega dentro da aplicação, sem recarregar: a sessão e a memória da aba continuam, como num clique. */
export async function irPara(page: Page, caminho: string): Promise<void> {
  await page.evaluate((destino) => {
    window.history.pushState(null, '', destino)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, caminho)
}

/**
 * A professora entra, com a API do Assistente simulada. `comTurma` dá a ela uma turma de Química com o vínculo confirmado (de
 * verdade, no banco); `outrasDisciplinas` dá a ela mais uma turma confirmada para cada disciplina da lista (o professor com mais de
 * uma turma, desde a entrada: o que a lista lê ao entrar já as traz). `antes` monta o que a escola já tinha antes de ela entrar: a Home lê o time logo na entrada.
 */
export async function entrar(
  page: Page,
  hasTouch: boolean,
  { comTurma = true, outrasDisciplinas = [], antes }: { comTurma?: boolean; outrasDisciplinas?: readonly string[]; antes?: (api: AssistenteApiMock, turmaId: string) => void } = {},
): Promise<Scenario> {
  const api = await mockAssistenteApi(page)
  const professora = await criarEquipeComSenha()
  let turmaId = ''
  let turmaNome = ''
  if (comTurma) {
    const alocacao = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, ['Química'])
    await confirmarVinculosNoBanco(professora.escolaId, alocacao.vinculoIds)
    turmaId = alocacao.turmaId
    turmaNome = alocacao.turmaNome
    for (const disciplina of outrasDisciplinas) {
      const outra = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, [disciplina])
      await confirmarVinculosNoBanco(professora.escolaId, outra.vinculoIds)
    }
  }
  antes?.(api, turmaId)
  await page.goto('/entrar')
  // A professora abre em "Nova conversa", que lê as turmas dela: a resposta de verdade é esperada desde antes da entrada.
  const vinculos = page.waitForResponse((resposta) => new URL(resposta.url()).pathname === '/v1/meus-vinculos' && resposta.ok())
  await entrarPorEmail(page, professora, hasTouch)
  await esperarNovaConversa(page, professora.nome)
  let disciplinaId = ''
  if (comTurma) {
    // A disciplina da turma, como a API de verdade a devolve: é com ela que as respostas simuladas falam da mesma turma.
    const { itens } = (await (await vinculos).json()) as { itens: { disciplina?: { id: string } }[] }
    disciplinaId = itens[0]?.disciplina?.id ?? ''
    expect(disciplinaId).toMatch(UUID)
  }
  return { api, professora, turmaId, turmaNome, disciplinaId }
}

/**
 * Recarrega a página depois de o teste mudar o que a API simulada devolve: é a professora que volta à tela mais tarde. Sem
 * isto a tela usaria a leitura de segundos atrás, que ainda vale (o que muda por uma ação dela a própria tela relê).
 */
export async function recarregar(page: Page): Promise<void> {
  await page.reload()
  // A tela da área só existe com a sessão de volta e o `/v1/eu` lido: antes disso a lateral ainda não tem os itens.
  await esperarATelaDepoisDaRecarga(page)
}

export const selosDeIA = (alvo: Page | Locator) => alvo.locator('[data-selo-ia]')

/** Uma atividade encerrada, com o lote de correção pendente e a entrega dele (a que o sino e a tela do Assistente mostram). */
export function comLote(api: AssistenteApiMock, turmaId: string): { atividadeId: string; titulo: string } {
  const aplicada = { id: randomUUID(), titulo: 'Atividade de estequiometria' }
  const lote = loteSintetico(aplicada)
  api.correcoes.set(aplicada.id, lote)
  api.entregas = [entregaDoLote(lote, turmaId)]
  api.aplicadas = [
    { id: aplicada.id, artefatoId: randomUUID(), turmaId, titulo: aplicada.titulo, avaliativa: true, estado: 'encerrada', questoes: 2, aplicadaEm: '2026-10-05T13:00:00.000Z', encerradaEm: '2026-10-05T13:50:00.000Z', participacao: { alunos: 30, iniciaram: 28, enviaram: 26 }, entrega: lote.entrega },
  ]
  return { atividadeId: aplicada.id, titulo: aplicada.titulo }
}

/**
 * A turma aberta mantém a página parada e deixa só o painel da aba rolar (RF22; `mockup.md` 10.2: "a página não rola, rola a mesa"),
 * medido a 1366 × 768 com a aba já lida: a página não passa da janela (`paginaNaoRola`), o painel tem mais do que mostra e chega ao pé da
 * janela, e o título e as abas ficam onde estavam com o painel rolado até o fim. Abaixo de 768 px a página rola inteira, e só a largura se mede.
 */
export async function soOPainelDaAbaRola(page: Page): Promise<void> {
  await paginaNaoRola(page)
  if ((page.viewportSize()?.width ?? 0) < 768) return
  const painel = page.getByRole('tabpanel')
  expect(await painel.evaluate((elemento) => elemento.scrollHeight - elemento.clientHeight), 'o painel da aba rola por dentro').toBeGreaterThan(0)
  // O painel vai até o pé da janela (menos os 2,5rem de margem e folga): `--topo-do-painel`, medido, é o que o faz ocupar o resto dela.
  // Sem a medida vale o `24,5rem` de reserva, que é mais baixo que o cabeçalho da turma, e o painel termina uns 100 px acima do pé.
  const caixa = await painel.boundingBox()
  const altura = page.viewportSize()?.height ?? 0
  expect((caixa?.y ?? 0) + (caixa?.height ?? 0), 'o painel da aba chega ao pé da janela').toBeGreaterThanOrEqual(altura - 48)
  const abas = page.getByRole('tab', { selected: true })
  const antes = await abas.boundingBox()
  expect(antes, 'as abas têm caixa antes de o painel rolar').not.toBeNull()
  await painel.evaluate((elemento) => elemento.scrollTo(0, elemento.scrollHeight))
  expect((await abas.boundingBox())?.y, 'as abas não saem do lugar com o painel rolando').toBe(antes?.y)
  await paginaNaoRola(page)
}

/** A professora com a turma confirmada, a API do Assistente simulada, e a sessão ainda por abrir (`abrirJaEntrando`). */
export async function prepararSemEntrar(page: Page): Promise<{ api: AssistenteApiMock; professora: EquipeDeTeste; turmaId: string; turmaNome: string }> {
  const api = await mockAssistenteApi(page)
  const professora = await criarEquipeComSenha()
  const turma = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, ['Química'])
  await confirmarVinculosNoBanco(professora.escolaId, turma.vinculoIds)
  return { api, professora, turmaId: turma.turmaId, turmaNome: turma.turmaNome }
}

/** Entra pela API (o cookie fica na aba) e abre o endereço: uma carga de página só, sem passar pela tela de entrada, que custa perto de 10 s. */
export async function abrirJaEntrando(page: Page, professora: EquipeDeTeste, endereco: string): Promise<void> {
  const resposta = await page.request.post('/v1/sessao/email', { data: { email: professora.email, senha: professora.senha } })
  expect(resposta.ok(), 'a entrada pela API').toBe(true)
  await page.goto(endereco)
}
