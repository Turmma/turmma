import type { Locator, Page } from '@playwright/test'
import { MENSAGENS_DE_ERRO } from '../packages/shared/src/errors/messages.ts'
import { apiError, gate, type AssistenteApiMock } from './support/assistente.ts'
import { SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { horizontalOverflow, larguraExcedenteDoDialogo, seriousViolations } from './support/checks.ts'
import { principal } from './support/professor-flow.ts'
import { abrirODestaque, fecharOPainel } from './support/professor/aprovar.ts'
import { abrirJaEntrando, activate, comLote, irPara, prepararSemEntrar, SCREEN_TIMEOUT_MS, VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { expect, loadUnthrottled, test } from './support/profiles.ts'

/**
 * Corrigir o gabarito pela tela (correcao-e-atencao, 10.0; PRD, RF2, §7; `cenarios.md` §4 e §4b). A API das telas é a simulada na página; a sessão e a turma são de verdade. Os textos do diálogo, o resultado por
 * turma e cada erro são do componente (`CorrigirGabarito.test.tsx`); aqui ficam o fluxo no navegador, o foco, o recomeço, o encaixe na tela e o axe, nos dois projetos.
 */

const GRAFITE = 'rgb(51, 51, 51)'
const doDialogo = (page: Page, questao: number) => page.getByRole('alertdialog', { name: `Corrigir o gabarito da questão ${String(questao)}` })
const botaoDaQuestao = (page: Page, questao: number) => page.getByRole('button', { name: `Corrigir o gabarito da questão ${String(questao)}` })
/** A opção é um rótulo com o rádio dentro, escondido da vista: o toque é no rótulo. */
const opcao = (dialogo: Locator, letra: string) => dialogo.locator('label').filter({ has: dialogo.page().getByRole('radio', { name: letra, exact: true }) })
const corpo = (dialogo: Locator, rotulo: string) => dialogo.locator('dt', { hasText: rotulo }).locator('+ dd')
const cheios = (alvo: Locator) => alvo.getByRole('button').evaluateAll((botoes, cor) => botoes.filter((botao) => getComputedStyle(botao).backgroundColor === cor).length, GRAFITE)
const pedidosDeCorrecao = (api: AssistenteApiMock) => api.pedidosEm(/\/gabarito$/).map((pedido) => pedido.corpo)

/** O diálogo aberto fica inteiro dentro da janela (o que não cabe rola por dentro dele), e nada rola de lado, nem nele nem na página (`cenarios.md` §4b: a página de `Aprovar` já rolava, e não é medida). */
async function cabeNaJanela(page: Page, dialogo: Locator): Promise<void> {
  const janela = page.viewportSize()
  if (janela === null) throw new Error('a página sem viewport')
  const caixa = await dialogo.boundingBox()
  if (caixa === null) throw new Error('o diálogo sem caixa')
  expect(caixa.y).toBeGreaterThanOrEqual(0)
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(janela.height)
  expect(await larguraExcedenteDoDialogo(page)).toBe(0)
  expect(await horizontalOverflow(page)).toBe(0)
}

const O_QUE_MUDOU = 'section[aria-label="O que mudou no gabarito"]'
const quemMudou = (quantos: number) => Array.from({ length: quantos }, (_, n) => ({ alunoId: `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`, nome: `Aluno sintético ${String(n).padStart(2, '0')}`, antes: { acertos: 1, total: 2 }, agora: { acertos: 2, total: 2 } }))

/** A professora com uma correção pendente de duas questões (o gabarito da 1 é B, o da 2 é C), no resumo por questão. */
async function noResumo(page: Page, antes?: (api: AssistenteApiMock, atividadeId: string) => void) {
  const cena = await prepararSemEntrar(page)
  const { atividadeId } = comLote(cena.api, cena.turmaId)
  cena.api.nomeDaTurmaNoGabarito = cena.turmaNome
  antes?.(cena.api, atividadeId)
  // Nenhum caso daqui afirma quanto tempo a tela leva para carregar.
  await loadUnthrottled(page, async () => {
    await abrirJaEntrando(page, cena.professora, `/professor/aprovar/${atividadeId}?aba=resumo`)
    await expect(botaoDaQuestao(page, 2)).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
  })
  return { ...cena, atividadeId }
}

test.describe('Corrigir o gabarito (correcao-e-atencao, 10.0)', () => {
  test('o diálogo carrega, erra com "Tentar de novo" e mostra o que vai acontecer; uma ação cheia, o diálogo cabe na janela, e o foco volta a quem o abriu', async ({ page, hasTouch }) => {
    const segura = gate()
    const { api, turmaNome } = await noResumo(page, (simulada, atividadeId) => {
      const lote = simulada.correcoes.get(atividadeId)
      if (lote === undefined) throw new Error('faltou o lote')
      // A linha mais comprida do resumo, que a 360 px quebra em vez de empurrar a tela para o lado.
      simulada.correcoes.set(atividadeId, { ...lote, resumo: { ...lote.resumo, porQuestao: lote.resumo.porQuestao.map((questao) => (questao.numero === 1 ? { ...questao, acertos: 27, quaseTodosAcertaram: true } : questao)) } })
      simulada.contestacoesDoGabarito = [
        { questao: 2, alternativa: 1, quantidade: 2 },
        { questao: 2, alternativa: 3, quantidade: 1 },
      ]
      simulada.trocar('lerGabarito', async () => {
        await segura.aberta
        return apiError(404, 'NAO_ENCONTRADO')
      })
    })
    await expect(page.getByRole('region', { name: 'Por questão' })).toContainText('27 de 28 · Quase todos acertaram')
    expect(await horizontalOverflow(page)).toBe(0)
    const abre = botaoDaQuestao(page, 2)
    expect(await abre.evaluate((botao) => getComputedStyle(botao).backgroundColor)).not.toBe(GRAFITE)

    await activate(abre, hasTouch)
    const dialogo = doDialogo(page, 2)
    await expect(dialogo).toContainText('Carregando o gabarito…', { timeout: SCREEN_TIMEOUT_MS })
    segura.abrir()
    await expect(dialogo.getByRole('alert').filter({ hasText: MENSAGENS_DE_ERRO.NAO_ENCONTRADO })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    api.trocar('lerGabarito')
    await activate(dialogo.getByRole('button', { name: 'Tentar de novo' }), hasTouch)

    await expect(dialogo).toContainText(`A atividade foi aplicada em ${turmaNome}. A turma volta a “para revisar”, e o resultado anterior vale até a nova aprovação.`, { timeout: SCREEN_TIMEOUT_MS })
    await expect(corpo(dialogo, 'Gabarito de agora')).toHaveText('C')
    // A região das contagens, ainda vazia, já está na árvore de acessibilidade: o primeiro anúncio não se perde.
    await expect(dialogo.locator('[aria-live="polite"]').first()).not.toHaveCSS('display', 'none')
    await activate(opcao(dialogo, 'B'), hasTouch)
    await expect(corpo(dialogo, 'Gabarito novo')).toHaveText('B')
    await expect(dialogo).toContainText('2 contestações marcaram B e serão aceitas.')
    await expect(dialogo).toContainText('1 contestação marcou outra alternativa. Estas continuam abertas')
    expect(await cheios(dialogo)).toBe(1)
    await cabeNaJanela(page, dialogo)
    expect(await seriousViolations(page)).toEqual([])
    await expect(dialogo).not.toContainText(VOCABULARIO_DE_NOTA)

    await activate(dialogo.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(dialogo).toBeHidden()
    await expect(abre).toBeFocused()
    await expect(principal(page)).not.toContainText(VOCABULARIO_DE_NOTA)
    expect(pedidosDeCorrecao(api)).toEqual([])
  })

  test('recomeço: a resposta que se perde relê o lote por baixo do diálogo, sem fechá-lo, e a tela deixa conferir', async ({ page, hasTouch }) => {
    const { api } = await noResumo(page)
    api.trocar('corrigirGabarito', (pedido) => {
      api.responder('corrigirGabarito', pedido)
      return apiError(503, 'INDISPONIVEL_TENTE_DE_NOVO')
    })
    await activate(botaoDaQuestao(page, 2), hasTouch)
    const dialogo = doDialogo(page, 2)
    await activate(opcao(dialogo, 'B'), hasTouch)
    await activate(dialogo.getByRole('button', { name: 'Corrigir o gabarito' }), hasTouch)
    await expect(dialogo.getByRole('alert')).toHaveText('Não sabemos se foi salvo. Confira abaixo antes de tentar de novo.', { timeout: SCREEN_TIMEOUT_MS })
    await expect(corpo(dialogo, 'Gabarito de agora')).toHaveText('B', { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.locator(O_QUE_MUDOU)).toContainText('questão 2, de C para B')
    await expect(dialogo.getByRole('button', { name: 'Corrigir o gabarito' })).toBeDisabled()
    await activate(dialogo.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(dialogo).toBeHidden()
    expect(pedidosDeCorrecao(api)).toHaveLength(1)
  })

  test('com o pedido no ar o Esc não fecha; e a resposta atrasada de um diálogo deixado para trás não aparece no seguinte', async ({ page, hasTouch }) => {
    const segura = gate()
    const { api, atividadeId } = await noResumo(page, (simulada) => {
      simulada.trocar('corrigirGabarito', async (pedido) => {
        await segura.aberta
        return simulada.responder('corrigirGabarito', pedido)
      })
    })
    await activate(botaoDaQuestao(page, 1), hasTouch)
    const daPrimeira = doDialogo(page, 1)
    await activate(opcao(daPrimeira, 'C'), hasTouch)
    await activate(daPrimeira.getByRole('button', { name: 'Corrigir o gabarito' }), hasTouch)
    await expect(daPrimeira.getByRole('button', { name: 'Corrigindo…' })).toBeDisabled()
    // O segundo Esc sem gesto no meio é o que o Chrome não deixa segurar.
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await expect(daPrimeira.getByRole('button', { name: 'Corrigindo…' })).toBeVisible()

    // A professora sai da tela com o pedido no ar, volta e abre o diálogo de outra questão: a resposta que chega depois não é dele. A tela de aprovar só desmonta quando a outra aparece.
    await irPara(page, '/professor/time/assistente')
    await expect(page.getByRole('heading', { level: 1, name: 'Assistente de ensino' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await irPara(page, `/professor/aprovar/${atividadeId}?aba=resumo`)
    await activate(botaoDaQuestao(page, 2), hasTouch)
    const outra = doDialogo(page, 2)
    await expect(outra.getByRole('radio')).toHaveCount(4, { timeout: SCREEN_TIMEOUT_MS })
    segura.abrir()
    // O lote relido pela resposta atrasada chega por baixo; o diálogo segue na escolha dele.
    await expect(page.locator(O_QUE_MUDOU)).toContainText('questão 1, de B para C', { timeout: SCREEN_TIMEOUT_MS })
    await expect(outra.getByRole('radio')).toHaveCount(4)
    await expect(outra.getByRole('list', { name: 'Resultado por turma' })).toHaveCount(0)
    await expect(outra.getByRole('button', { name: 'Cancelar' })).toBeEnabled()
    expect(pedidosDeCorrecao(api)).toHaveLength(1)
  })

  test('o fluxo inteiro: aprova, corrige o gabarito, vê o que mudou, e o lote novo pede a aprovação de novo', async ({ page, hasTouch }) => {
    const { api, turmaNome } = await noResumo(page, (simulada, atividadeId) => {
      const lote = simulada.correcoes.get(atividadeId)
      const destaque = lote?.destaques[0]
      if (lote === undefined || destaque === undefined) throw new Error('faltou o lote')
      // Um destaque só, já aberto: a primeira aprovação está liberada.
      simulada.correcoes.set(atividadeId, { ...lote, destaques: [{ ...destaque, abertoEm: '2026-10-05T14:10:00.000Z' }], destaquesAbertos: 1, podeAprovar: true })
      simulada.mudamAoCorrigir = quemMudou(2)
    })
    const aprovar = page.getByRole('group', { name: 'Aprovação do lote' }).getByRole('button', { name: 'Aprovar 28 correções' })
    const confirmacao = page.getByRole('alertdialog', { name: 'Aprovar 28 correções' })
    await activate(aprovar, hasTouch)
    await activate(confirmacao.getByRole('button', { name: 'Aprovar 28 correções' }), hasTouch)
    await expect(page.locator('[data-situacao-do-lote="aprovada"]')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })

    await activate(botaoDaQuestao(page, 2), hasTouch)
    const dialogo = doDialogo(page, 2)
    await activate(opcao(dialogo, 'B'), hasTouch)
    await activate(dialogo.getByRole('button', { name: 'Corrigir o gabarito' }), hasTouch)
    await expect(dialogo.getByRole('list', { name: 'Resultado por turma' })).toHaveText(`${turmaNome}: para revisar`, { timeout: SCREEN_TIMEOUT_MS })
    expect(pedidosDeCorrecao(api)).toEqual([{ questao: 2, alternativa: 1 }])
    await cabeNaJanela(page, dialogo)
    expect(await seriousViolations(page)).toEqual([])
    await activate(dialogo.getByRole('button', { name: 'Fechar' }), hasTouch)
    await expect(dialogo).toBeHidden()
    await expect(botaoDaQuestao(page, 2)).toBeFocused()

    const mudou = page.locator(O_QUE_MUDOU)
    await expect(mudou).toContainText(/Gabarito corrigido: questão 2, de C para B \(Camila Souza sintética, \d{2}\/\d{2}, \d{2}h\d{2}\)/)
    await expect(mudou).toContainText('2 alunos mudaram')
    await expect(mudou).toContainText('O resultado anterior vale até você aprovar.')
    expect(await seriousViolations(page)).toEqual([])

    // O lote é outro: o destaque volta fechado, e a aprovação volta a esperar por ele.
    await activate(page.getByRole('tab', { name: 'Destaques' }), hasTouch)
    await expect(page.locator('[data-destaque="fechado"]')).toHaveCount(1)
    await expect(aprovar).toBeDisabled()
    expect(api.pedidosEm(/aprovar-lote$/)).toHaveLength(1)
  })

  test('o fluxo inteiro, na volta: no recorrigido, abrir o destaque libera a aprovação, e aprovado o anterior deixa de valer', async ({ page, hasTouch }) => {
    const { api } = await noResumo(page, (simulada, atividadeId) => {
      const lote = simulada.correcoes.get(atividadeId)
      const destaque = lote?.destaques[0]
      if (lote === undefined || destaque === undefined) throw new Error('faltou o lote')
      // O recorrigido que a professora encontra: o lote aprovado antes, e o gabarito corrigido sobre ele.
      simulada.correcoes.set(atividadeId, { ...lote, entrega: { ...lote.entrega, estado: 'aprovada' }, destaques: [{ ...destaque, abertoEm: '2026-10-05T14:10:00.000Z' }], destaquesAbertos: 1 })
      simulada.mudamAoCorrigir = quemMudou(2)
      simulada.responder('corrigirGabarito', { corpo: { questao: 2, alternativa: 1 }, url: new URL('http://simulada.invalida'), ids: [atividadeId] })
    })
    const mudou = page.locator(O_QUE_MUDOU)
    await expect(mudou).toContainText('O resultado anterior vale até você aprovar.')
    const aprovar = page.getByRole('group', { name: 'Aprovação do lote' }).getByRole('button', { name: 'Aprovar 28 correções' })
    await activate(page.getByRole('tab', { name: 'Destaques' }), hasTouch)
    await expect(aprovar).toBeDisabled()
    await abrirODestaque(page, page.locator('[data-destaque="fechado"]'), hasTouch)
    await fecharOPainel(page, hasTouch)
    await expect(aprovar).toBeEnabled({ timeout: SCREEN_TIMEOUT_MS })
    await activate(aprovar, hasTouch)
    await activate(page.getByRole('alertdialog', { name: 'Aprovar 28 correções' }).getByRole('button', { name: 'Aprovar 28 correções' }), hasTouch)
    await expect(page.locator('[data-situacao-do-lote="aprovada"]')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(mudou).not.toContainText('O resultado anterior vale')
    expect(api.pedidosEm(/aprovar-lote$/)).toHaveLength(1)
  })

  test('com mais alunos que mudaram do que a tela desenha de uma vez, a lista aberta traz todos, nada rola de lado e o axe passa', async ({ page, hasTouch }) => {
    await noResumo(page, (simulada, atividadeId) => {
      const lote = simulada.correcoes.get(atividadeId)
      if (lote === undefined) throw new Error('faltou o lote')
      // O recorrigido que a professora encontra: o lote aprovado antes, e o gabarito corrigido sobre ele.
      simulada.correcoes.set(atividadeId, { ...lote, entrega: { ...lote.entrega, estado: 'aprovada' } })
      simulada.mudamAoCorrigir = quemMudou(70)
      simulada.responder('corrigirGabarito', { corpo: { questao: 2, alternativa: 1 }, url: new URL('http://simulada.invalida'), ids: [atividadeId] })
    })
    const mudou = page.locator(O_QUE_MUDOU)
    await activate(mudou.getByText('70 alunos mudaram'), hasTouch)
    const lista = mudou.getByRole('list', { name: 'Alunos que mudaram de acertos' })
    await expect(lista.getByRole('listitem')).toHaveCount(70)
    await expect(lista.getByRole('listitem').first()).toContainText('antes 1 de 2 · agora 2 de 2')
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
    await expect(principal(page)).not.toContainText(VOCABULARIO_DE_NOTA)
  })
})
