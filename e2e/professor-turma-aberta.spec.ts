import { randomUUID } from 'node:crypto'
import type { Locator, Page, Request, Route } from '@playwright/test'
import { mockAssistenteApi } from './support/assistente.ts'
import { semearAtencaoNaTurma } from './support/atencao-db.ts'
import { SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { ALVO_DE_TOQUE_PRINCIPAL_PX, seriousViolations } from './support/checks.ts'
import { principal } from './support/professor-flow.ts'
import { abrirJaEntrando, activate, comLote, entrar, irPara, prepararSemEntrar, SCREEN_TIMEOUT_MS, soOPainelDaAbaRola, VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { queryCache } from './support/query-cache.ts'
import { confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarEquipeComSenha, encerrarVinculosNoBanco, type AlocacaoDeTeste, type EquipeDeTeste } from './support/seed.ts'
import { expect, test } from './support/profiles.ts'

/**
 * A turma aberta em três abas, Hoje, Atividades e Alunos, no endereço (D69, X3 telas do professor, 10.0). Separado de
 * `professor-turma.spec.ts` pela 2.5. Os blocos do Tutor em Hoje ficam em `professor-tutor.spec.ts`. Cada caso paga a entrada
 * da professora (cerca de 11 s na máquina), por isso cada um prova uma coisa só: o caso que passa de 15 s o portão reprova.
 */

const TURMA_INDISPONIVEL = 'Esta turma não está disponível para você agora'
const abaSelecionada = (page: Page) => page.getByRole('tab', { selected: true })
const regiaoDoAcerto = (page: Page): Locator => page.getByRole('region', { name: 'Acerto por habilidade' })
const resumoDe = (page: Page, habilidade: string): Locator => regiaoDoAcerto(page).locator('summary').filter({ hasText: `Atividade a atividade de ${habilidade}` })
const atividadesDe = (page: Page, habilidade: string): Locator => regiaoDoAcerto(page).getByRole('list', { name: `Atividades de ${habilidade}` })

/**
 * A professora de Matemática com a semente da atenção na turma e a lista de dois: em EF07MA01, duas atividades que passam do piso de 3 e uma abaixo dele; em EF07MA08, só a prova que dois enviaram. A evolução é a da API de
 * verdade; o resto da casca é simulado (`mockAssistenteApi` não atende `/evolucao`), pelo prazo de 15 s.
 */
async function prepararEvolucao(page: Page, opcoes: { readonly tituloDaProva?: string } = {}): Promise<{ readonly professora: EquipeDeTeste; readonly turma: AlocacaoDeTeste; readonly marca: string }> {
  await mockAssistenteApi(page)
  const marca = randomUUID().slice(0, 8)
  const professora = await criarEquipeComSenha()
  const turma = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, ['Matemática'])
  await confirmarVinculosNoBanco(professora.escolaId, turma.vinculoIds)
  await semearAtencaoNaTurma(professora.escolaId, turma.turmaId, professora.usuarioId, { marca, comListaDeDois: true, ...opcoes })
  return { professora, turma, marca }
}

/** O fim do pedido, quando o navegador o entrega ou o aborta: depois dele não há resposta a caminho. */
function fimDoPedido(page: Page, caminho: string): Promise<Request> {
  const eDele = (pedido: Request): boolean => new URL(pedido.url()).pathname === caminho
  return Promise.race([page.waitForEvent('requestfinished', eDele), page.waitForEvent('requestfailed', eDele)])
}

test.describe('a turma aberta em três abas (D69)', () => {
  test('a turma abre em Hoje, com as três abas em ordem, o título e o caminho de volta', async ({ page, hasTouch }) => {
    const { turmaId, turmaNome } = await entrar(page, hasTouch)
    await irPara(page, `/professor/turmas/${turmaId}`)
    await expect(page.getByRole('tab')).toHaveText(['Hoje', 'Atividades', 'Alunos'], { timeout: SCREEN_TIMEOUT_MS })
    await expect(abaSelecionada(page)).toHaveText('Hoje')
    await expect(principal(page).getByRole('heading', { level: 1 })).toHaveText(`Turma ${turmaNome}`)
    await expect(principal(page).getByRole('link', { name: 'Voltar para Turmas' })).toBeVisible()
    await expect(page.getByText(/Seu time/)).toHaveCount(0)
  })

  test('a aba guardada no endereço vale ao abrir: `?aba=alunos` abre Alunos (recarregar a página a mantém: `acesso-da-turma.spec.ts`)', async ({ page, hasTouch }) => {
    const { turmaId } = await entrar(page, hasTouch)
    await irPara(page, `/professor/turmas/${turmaId}?aba=alunos`)
    await expect(abaSelecionada(page)).toHaveText('Alunos', { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.getByRole('heading', { name: 'Acesso dos alunos' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
  })

  test('um valor de aba que não existe, e o `visao-geral` de antes, abrem Hoje', async ({ page, hasTouch }) => {
    const { turmaId } = await entrar(page, hasTouch)
    await irPara(page, `/professor/turmas/${turmaId}?aba=qualquer-coisa`)
    await expect(abaSelecionada(page)).toHaveText('Hoje', { timeout: SCREEN_TIMEOUT_MS })
    await irPara(page, `/professor/turmas/${turmaId}?aba=visao-geral`)
    await expect(abaSelecionada(page)).toHaveText('Hoje')
    await expect(page.getByRole('region', { name: 'Sinais da turma' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
  })

  test('trocar de aba guarda a aba no endereço e não empilha histórico: o Voltar sai da turma, e não passa pelas abas', async ({ page, hasTouch }) => {
    const { turmaId } = await entrar(page, hasTouch)
    await irPara(page, `/professor/turmas/${turmaId}`)
    await expect(abaSelecionada(page)).toHaveText('Hoje', { timeout: SCREEN_TIMEOUT_MS })
    await activate(page.getByRole('tab', { name: 'Alunos' }), hasTouch)
    await expect(page).toHaveURL(new RegExp(`/professor/turmas/${turmaId}\\?aba=alunos$`))
    await activate(page.getByRole('tab', { name: 'Atividades' }), hasTouch)
    await expect(page).toHaveURL(new RegExp(`\\?aba=atividades$`))
    await page.goBack()
    await expect(page).not.toHaveURL(new RegExp(`/professor/turmas/${turmaId}`))
  })

  test('com lote aprovado, Hoje mostra o acerto da API de verdade com o piso de 3, "Atividade a atividade" recolhido, barra neutra e nem nota, ranking nem aluno', async ({ page, hasTouch }) => {
    const { professora, turma, marca } = await prepararEvolucao(page)
    const lidos: string[] = []
    page.on('request', (pedido) => lidos.push(new URL(pedido.url()).pathname))
    await abrirJaEntrando(page, professora, `/professor/turmas/${turma.turmaId}`)
    const habilidades = regiaoDoAcerto(page)
    // A soma de EF07MA01 é a das duas atividades com 3 ou mais corrigidos (9 e 10 de 16): a de dois fica fora dela.
    await expect(habilidades).toContainText('19 de 32', { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(habilidades).toContainText('Menos de 3 alunos abaixo da metade nesta habilidade')
    await expect(habilidades).toContainText('Nenhuma atividade com 3 ou mais alunos corrigidos')
    await expect(habilidades).toContainText('Nenhum aluno abaixo da metade nesta habilidade')
    await expect(atividadesDe(page, 'EF07MA01')).toBeHidden()
    await activate(resumoDe(page, 'EF07MA01'), hasTouch)
    await expect(atividadesDe(page, 'EF07MA01').getByRole('listitem')).toHaveText([
      /^Múltiplos e divisores: lista 1, \d\d\/\d\d: 9\sde\s16$/,
      /^Múltiplos e divisores: lista 2, \d\d\/\d\d: 10\sde\s16$/,
      /^Múltiplos e divisores: lista curta, \d\d\/\d\d: Menos de 3 alunos corrigidos$/,
    ])
    // A barra é neutra: cinza, nunca vermelha. Só uma habilidade tem barra.
    expect(await habilidades.locator('svg rect').evaluateAll((retangulos) => retangulos.map((retangulo) => getComputedStyle(retangulo).fill))).toEqual(['rgb(240, 240, 240)', 'rgb(93, 93, 93)'])
    await expect(principal(page)).not.toContainText(VOCABULARIO_DE_NOTA)
    await expect(principal(page)).not.toContainText(/ranking|pódio|posição|º lugar/i)
    await expect(principal(page)).not.toContainText(marca)
    await expect(principal(page).getByRole('region', { name: 'Por aluno' })).toHaveCount(0)
    expect(lidos).toContain(`/v1/turmas/${turma.turmaId}/evolucao`)
    expect(lidos).not.toContain(`/v1/turmas/${turma.turmaId}/desempenho`)
  })

  for (const [largura, altura] of [
    [1366, 768],
    [360, 800],
  ] as const) {
    test(`${String(largura)} × ${String(altura)} com "Atividade a atividade" aberto: sem rolagem de lado, o resumo com 44 px, e a 1366 só o painel rola`, async ({ page, hasTouch }) => {
      await page.setViewportSize({ width: largura, height: altura })
      const comprido = `Prova${'defraçõesequivalentes'.repeat(4)}`
      const { professora, turma } = await prepararEvolucao(page, { tituloDaProva: comprido })
      await abrirJaEntrando(page, professora, `/professor/turmas/${turma.turmaId}`)
      await expect(regiaoDoAcerto(page)).toContainText('19 de 32', { timeout: SIGN_IN_TIMEOUT_MS })
      const alvo = await resumoDe(page, 'EF07MA08').boundingBox()
      expect(alvo?.height ?? 0).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
      await activate(resumoDe(page, 'EF07MA08'), hasTouch)
      await expect(atividadesDe(page, 'EF07MA08')).toContainText(comprido)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(largura)
      // O título comprido e sem espaço quebra dentro do cartão: o painel da aba também não rola de lado.
      expect(await page.getByRole('tabpanel').evaluate((painel) => painel.scrollWidth - painel.clientWidth)).toBeLessThanOrEqual(0)
      await soOPainelDaAbaRola(page)
    })
  }

  test('com "Atividade a atividade" aberto, Hoje não tem violação grave de acessibilidade', async ({ page, hasTouch }) => {
    const { professora, turma } = await prepararEvolucao(page)
    await abrirJaEntrando(page, professora, `/professor/turmas/${turma.turmaId}`)
    await expect(regiaoDoAcerto(page)).toContainText('19 de 32', { timeout: SIGN_IN_TIMEOUT_MS })
    await activate(resumoDe(page, 'EF07MA01'), hasTouch)
    await expect(atividadesDe(page, 'EF07MA01')).toBeVisible()
    expect(await seriousViolations(page)).toEqual([])
  })

  // Prova o comportamento de ponta a ponta, e não o `gcTime: 0` nem o `turmaId` na chave: o pedido é cancelado pelo `signal` quando a aba da primeira turma sai, e a asserção do cache passaria sem os dois. Quem os prova são os casos de
  // componente de `TurmaHoje.test.tsx`, com os blocos de mutação deles.
  test('resposta atrasada: a evolução da primeira turma, ainda a caminho quando a professora abre a segunda, não aparece nela nem fica no cache', async ({ page }) => {
    const { professora, turma, marca } = await prepararEvolucao(page)
    const segunda = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, ['Física'], `8ºB sintética ${marca}`)
    await confirmarVinculosNoBanco(professora.escolaId, segunda.vinculoIds)
    const caminho = `/v1/turmas/${turma.turmaId}/evolucao`
    let abrir: () => void = () => undefined
    const aberta = new Promise<void>((resolver) => {
      abrir = resolver
    })
    await page.route(`**${caminho}`, async (rota: Route) => {
      await aberta
      await rota.fallback().catch(() => undefined)
    })

    await abrirJaEntrando(page, professora, `/professor/turmas/${turma.turmaId}`)
    await expect(regiaoDoAcerto(page).getByRole('status').filter({ hasText: 'Carregando o desempenho da turma…' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    const fim = fimDoPedido(page, caminho)
    await irPara(page, `/professor/turmas/${segunda.turmaId}`)
    await expect(regiaoDoAcerto(page)).toContainText('Ainda não há correção aprovada nesta turma', { timeout: SIGN_IN_TIMEOUT_MS })
    abrir()
    await fim
    await expect.poll(async () => JSON.stringify((await queryCache(page)).filter((consulta) => JSON.stringify(consulta.chave).includes('evolucao'))), { timeout: 5_000 }).not.toContain('EF07MA01')
    await expect(regiaoDoAcerto(page)).toContainText('Ainda não há correção aprovada nesta turma')
    await expect(regiaoDoAcerto(page)).not.toContainText('EF07MA01')
  })

  test('com lote aprovado, Atividades mostra a atividade encerrada e o caminho para a correção', async ({ page, hasTouch }) => {
    const { api, turmaId } = await entrar(page, hasTouch)
    comLote(api, turmaId)
    await irPara(page, `/professor/turmas/${turmaId}?aba=atividades`)
    const atividades = page.getByRole('region', { name: 'Atividades da turma' })
    await expect(atividades).toContainText('Encerrada · avaliativa · 26 de 30 alunos enviaram', { timeout: SIGN_IN_TIMEOUT_MS })
    // A linha abre o painel da atividade (11.0), e é nele que mora o caminho para a correção.
    await activate(atividades.getByRole('button', { name: /Atividade de estequiometria/ }), hasTouch)
    await expect(page.getByRole('dialog', { name: 'Atividade de estequiometria' }).getByRole('link', { name: 'Revisar a correção' })).toBeVisible()
  })
  // Alunos, com lote aprovado (ordem de nome, acertos, sem nota nem ranking), é de `professor-turma-alunos.spec.ts` (telas do professor, 12.0): a lista
  // de nomes vem da API de verdade, e o caso paga a entrada da professora uma vez só.
})

test.describe('a turma aberta: quem alcança e quem perde (regra 10)', () => {
  test('a turma de outra escola responde "Turma indisponível", sem o nome dela nem o que ela guarda', async ({ page }) => {
    // A professora entra pela API e abre direto o endereço da turma alheia: uma carga só (o portão reprova caso alterado acima de 15 s).
    const { professora } = await prepararSemEntrar(page)
    const outra = await criarEquipeComSenha()
    const dela = await criarAlocacaoDoProfessor(outra.escolaId, outra.usuarioId, ['Geografia'])
    await confirmarVinculosNoBanco(outra.escolaId, dela.vinculoIds)
    // Os pedidos da aba Hoje, vistos por quem os faz: nenhum sai para a turma de outra escola (a aba só monta com a turma lida).
    const pedidosDaAba: string[] = []
    page.on('request', (pedido) => {
      const url = new URL(pedido.url())
      if (url.pathname === '/v1/sinais' || url.pathname === '/v1/tutor/uso' || url.pathname.endsWith('/evolucao')) pedidosDaAba.push(`${url.pathname}${url.search}`)
    })
    await abrirJaEntrando(page, professora, `/professor/turmas/${dela.turmaId}?aba=hoje`)
    await expect(principal(page).getByRole('status').filter({ hasText: TURMA_INDISPONIVEL })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.locator('body')).not.toContainText(dela.turmaNome)
    await expect(principal(page).getByRole('region', { name: 'Sinais da turma' })).toHaveCount(0)
    expect(pedidosDaAba.filter((pedido) => pedido.includes(dela.turmaId))).toEqual([])
  })

  test('a turma que não existe responde "Turma indisponível", igual à de outra escola', async ({ page, hasTouch }) => {
    await entrar(page, hasTouch)
    await irPara(page, `/professor/turmas/${randomUUID()}?aba=hoje`)
    await expect(principal(page).getByRole('status').filter({ hasText: TURMA_INDISPONIVEL })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.getByRole('tab')).toHaveCount(0)
  })

  test('o vínculo encerrado tira a turma: a página responde "Turma indisponível"', async ({ page, hasTouch }) => {
    const { professora, turmaId } = await entrar(page, hasTouch)
    await encerrarVinculosNoBanco(professora.escolaId, turmaId, professora.usuarioId)
    await irPara(page, `/professor/turmas/${turmaId}`)
    await expect(principal(page).getByRole('status').filter({ hasText: TURMA_INDISPONIVEL })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(page.getByRole('tab')).toHaveCount(0)
  })
})
