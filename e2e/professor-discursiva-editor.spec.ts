import { randomUUID } from 'node:crypto'
import type { Locator, Page } from '@playwright/test'
import { atividadeSintetica, apiError, gate } from './support/assistente.ts'
import type { ArtefatoResponse } from '../packages/shared/src/index.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { horizontalOverflow, seriousViolations } from './support/checks.ts'
import { entrarPelaApi, entrarPorEmail, SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { invalidarConsultas, queryCache, semAcessosDaConta } from './support/query-cache.ts'
import { criarArtefatoDoVinculo, entrarEmCriados } from './support/professor/criados.ts'
import { confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarEquipeComSenha } from './support/seed.ts'
import { activate, irPara, SCREEN_TIMEOUT_MS, VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { expect, loadUnthrottled, test } from './support/profiles.ts'

/**
 * Escrever à mão, editar a rubrica e aplicar a atividade com discursiva (discursiva-e-redacao, 11.0; RF1 a RF4, RF7, RF13; `cenarios.md` §6, "Editor"). A API das telas é simulada na página (a criação, a gravação das
 * discursivas e o `CONFLITO` são dela: o que a API de verdade responde é de `apps/api/test/`). A tela não gera nada: nenhum campo vem preenchido, não há assinatura de IA, e o vocabulário de nota não aparece (D55).
 */

const TEXTO_DO_EDITOR_FECHADO = 'As discursivas e a rubrica não mudam depois que a atividade vai à turma ou ganha versão adaptada. Para mudá-las, escreva outra atividade.'
const RUBRICA = { criterios: [{ nome: 'Argumento', niveis: [{ nome: '0', descricao: 'Não argumenta.' }, { nome: '1', descricao: 'Argumenta com clareza.' }] }] }
const DISCURSIVA = { formato: 'discursiva' as const, enunciado: 'Explique por que a massa se conserva numa reação.', habilidade: null, limiteDeCaracteres: 600, rubrica: RUBRICA }

/** A atividade escrita à mão, só com a discursiva: sem objetiva, sem fonte e sem assinatura de IA. */
function aMao(turmaId: string, disciplinaId: string, campos: Partial<ArtefatoResponse> = {}): ArtefatoResponse {
  return {
    ...atividadeSintetica(turmaId, disciplinaId, { escritoAMao: true, titulo: 'Atividade escrita à mão' }),
    conteudo: { tipo: 'atividade_objetiva', titulo: 'Atividade escrita à mão', questoes: [], discursivas: [DISCURSIVA] },
    secoesDasQuestoes: [],
    fontes: [],
    ...campos,
  }
}

const aplicacao = (turmaId: string) => ({ id: randomUUID(), turmaId, estado: 'aberta' as const, aplicadaEm: '2026-11-20T10:00:00.000Z' })
const editar = (page: Page) => page.getByRole('button', { name: /^Editar (as discursivas|a redação)$/ })
const folha = (page: Page) => page.locator('[data-folha]')

async function entrarNoArtefato(page: Page, campos: (turmaId: string) => Partial<ArtefatoResponse> = () => ({})) {
  const id = randomUUID()
  const cena = await entrarEmCriados(page, {
    endereco: `/professor/artefatos/${id}`,
    semMedirACarga: true,
    antes: ({ api, turmaId, disciplinaId }) => void (api.artefatos = [aMao(turmaId, disciplinaId, { id, ...campos(turmaId) })]),
  })
  await expect(folha(page).getByText('Explique por que a massa se conserva numa reação.')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
  return { ...cena, id }
}

/** Alvo de 24 px em todo controle visível, a tela sem rolar de lado, a página sem rolar no computador e sem violação séria. */
async function conferirATela(page: Page): Promise<void> {
  for (const alvo of await page.getByRole('main').locator('input, button, textarea').all()) {
    if (!(await alvo.isVisible())) continue
    const caixa = await alvo.boundingBox()
    expect(caixa?.width ?? 0, 'largura do alvo').toBeGreaterThanOrEqual(24)
    expect(caixa?.height ?? 0, 'altura do alvo').toBeGreaterThanOrEqual(24)
  }
  expect(await horizontalOverflow(page)).toBe(0)
  expect(await seriousViolations(page)).toEqual([])
}

/** A ação principal tem 44 px de altura (regra 50, item 2a). */
async function conferirAcaoPrincipal(botao: Locator): Promise<void> {
  expect((await botao.boundingBox())?.height ?? 0, 'altura da ação principal').toBeGreaterThanOrEqual(44)
}

const alertaCom = (page: Page, texto: string): Locator => page.getByRole('alert').or(page.getByRole('status')).filter({ hasText: texto })

test.describe('escrever à mão em Criados', () => {
  test('o botão abre o diálogo sem nenhum campo preenchido; criar a redação leva ao documento, sem assinatura de IA e sem vocabulário de nota', async ({ page, hasTouch }) => {
    const { api } = await entrarEmCriados(page, { semMedirACarga: true })
    await activate(page.getByRole('button', { name: 'Escrever à mão' }), hasTouch)
    const dialogo = page.getByRole('dialog', { name: 'Escrever à mão' })
    await expect(dialogo).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(dialogo.getByLabel(/^Título/)).toHaveValue('')
    await expect(dialogo.getByLabel(/^Tema da redação/)).toHaveValue('')
    await expect(dialogo.getByLabel(/^Gênero/)).toHaveValue('')
    await expect(dialogo).not.toContainText(VOCABULARIO_DE_NOTA)
    expect(await horizontalOverflow(page)).toBe(0)

    await dialogo.getByLabel(/^Título/).fill('Redação do bimestre')
    await dialogo.getByLabel(/^Tema da redação/).fill('O uso de telas na escola')
    await dialogo.getByLabel(/^Gênero/).fill('dissertativo-argumentativo')
    await dialogo.getByLabel(/^Limite de caracteres/).fill('3000')
    await dialogo.getByLabel('Nome do critério 1').fill('Argumento')
    await dialogo.getByLabel('Nome do nível 1 do critério 1').fill('0')
    await dialogo.getByLabel('Descrição do nível 1 do critério 1').fill('Não argumenta.')
    await dialogo.getByLabel('Nome do nível 2 do critério 1').fill('1')
    await dialogo.getByLabel('Descrição do nível 2 do critério 1').fill('Argumenta com clareza.')
    await conferirAcaoPrincipal(dialogo.getByRole('button', { name: 'Criar' }))
    await activate(dialogo.getByRole('button', { name: 'Criar' }), hasTouch)

    await expect(page).toHaveURL(/\/professor\/artefatos\/[0-9a-f-]{36}$/, { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByRole('heading', { level: 1, name: 'Redação do bimestre' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(folha(page).getByText('O uso de telas na escola')).toBeVisible()
    await expect(page.getByText('Escrita por você.')).toBeVisible()
    await expect(page.locator('[data-selo-ia]')).toHaveCount(0)
    await expect(page.getByRole('main')).not.toContainText(VOCABULARIO_DE_NOTA)
    const pedidos = api.pedidosEm(/\/v1\/artefatos\/a-mao$/)
    expect(pedidos).toHaveLength(1)
    expect(pedidos[0]?.corpo).toMatchObject({ titulo: 'Redação do bimestre', discursivas: [{ formato: 'redacao', limiteDeCaracteres: 3000, habilidade: null }] })
  })

  test('recomeço (4): a lista relida que falha deixa o diálogo escrito como está, e fechar e abrir o devolve vazio; sem preencher, cada campo diz o erro, o diálogo cabe sem rolar de lado e nenhum pedido sai; a falha do servidor diz o que fazer e deixa tentar de novo', async ({ page, hasTouch }) => {
    const { api } = await entrarEmCriados(page, { semMedirACarga: true })
    await activate(page.getByRole('button', { name: 'Escrever à mão' }), hasTouch)
    const dialogo = page.getByRole('dialog', { name: 'Escrever à mão' })
    // Recomeço (4): a lista relida que falha, com o diálogo aberto e escrito, deixa o diálogo como está; fechar e abrir de novo o devolve vazio.
    await dialogo.getByLabel(/^Título/).fill('Título escrito')
    let leiturasQueFalharam = 0
    api.trocar('artefatos', () => {
      leiturasQueFalharam += 1
      return apiError(500, 'ERRO_INTERNO')
    })
    // A releitura de verdade: a mesma invalidação que a tela faz depois de gravar, provocada de fora (o `focus` não relê uma lista de menos de 30 s).
    await invalidarConsultas(page)
    await expect.poll(() => leiturasQueFalharam, { timeout: SCREEN_TIMEOUT_MS }).toBeGreaterThanOrEqual(1)
    await expect(dialogo.getByLabel(/^Título/)).toHaveValue('Título escrito')
    await activate(dialogo.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(dialogo).toBeHidden()
    api.trocar('artefatos')
    await activate(page.getByRole('button', { name: 'Escrever à mão' }), hasTouch)
    await expect(dialogo.getByLabel(/^Título/)).toHaveValue('')
    await expect(dialogo.getByRole('alert')).toHaveCount(0)
    await activate(dialogo.getByRole('button', { name: 'Criar' }), hasTouch)
    await expect(dialogo.getByText('Dê um título à atividade.')).toBeVisible()
    await expect(dialogo.getByText('Escreva o tema da redação.')).toBeVisible()
    await expect(dialogo.getByText('Diga o gênero do texto que o aluno vai escrever.')).toBeVisible()
    expect(api.pedidosEm(/a-mao$/)).toHaveLength(0)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])

    await dialogo.getByLabel(/^Título/).fill('Redação')
    await dialogo.getByLabel(/^Tema da redação/).fill('Um assunto')
    await dialogo.getByLabel(/^Gênero/).fill('carta')
    await dialogo.getByLabel(/^Limite de caracteres/).fill('600')
    await dialogo.getByLabel('Nome do critério 1').fill('Argumento')
    for (const nivel of [1, 2]) {
      await dialogo.getByLabel(`Nome do nível ${String(nivel)} do critério 1`).fill(String(nivel))
      await dialogo.getByLabel(`Descrição do nível ${String(nivel)} do critério 1`).fill('Descrição.')
    }
    api.trocar('criarAMao', () => apiError(500, 'ERRO_INTERNO'))
    await activate(dialogo.getByRole('button', { name: 'Criar' }), hasTouch)
    await expect(dialogo.getByRole('alert')).toContainText('Não foi possível criar a atividade. Tente de novo em instantes.', { timeout: SCREEN_TIMEOUT_MS })
    await expect(dialogo.getByLabel(/^Tema da redação/)).toHaveValue('Um assunto')
    api.trocar('criarAMao')
    await activate(dialogo.getByRole('button', { name: 'Criar' }), hasTouch)
    await expect(page).toHaveURL(/\/professor\/artefatos\/[0-9a-f-]{36}$/, { timeout: SCREEN_TIMEOUT_MS })
    // O reenvio do mesmo corpo repete a chave de envio: a API devolve a atividade já gravada, e não uma segunda.
    const chaves = api.pedidosEm(/a-mao$/).map((pedido) => (pedido.corpo as { chaveEnvio: string }).chaveEnvio)
    expect(chaves).toHaveLength(2)
    expect(chaves[1]).toBe(chaves[0])
  })
})

test.describe('o editor das discursivas', () => {
  test('a leitura tem o botão de editar; editar mostra o formulário sem rolar de lado nem a página, com o aviso de limite; salvar grava a lista e volta à leitura', async ({ page, hasTouch }) => {
    const { api } = await entrarNoArtefato(page)
    await expect(page.getByText('Escrita por você.')).toBeVisible()
    await expect(page.locator('[data-selo-ia]')).toHaveCount(0)
    await expect(page.getByRole('main')).not.toContainText(VOCABULARIO_DE_NOTA)
    await activate(editar(page), hasTouch)
    await expect(page.getByLabel(/^Enunciado/)).toBeVisible()
    await conferirATela(page)
    if ((page.viewportSize()?.width ?? 0) >= 768) await paginaNaoRola(page)

    await page.getByLabel(/^Enunciado/).fill('Um enunciado novo, escrito pela professora.')
    await page.getByRole('button', { name: 'Acrescentar critério' }).click()
    await page.getByLabel('Nome do critério 2').fill('Clareza')
    for (const nivel of [1, 2]) {
      await page.getByLabel(`Nome do nível ${String(nivel)} do critério 2`).fill(String(nivel))
      await page.getByLabel(`Descrição do nível ${String(nivel)} do critério 2`).fill('Descrição.')
    }
    await conferirAcaoPrincipal(page.getByRole('button', { name: 'Salvar' }))
    await activate(page.getByRole('button', { name: 'Salvar' }), hasTouch)
    await expect(folha(page).getByText('Um enunciado novo, escrito pela professora.')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByLabel(/^Enunciado/)).toHaveCount(0)
    await expect(folha(page).getByText('2. Clareza')).toBeVisible()
    const pedidos = api.pedidosEm(/\/discursivas$/)
    expect(pedidos).toHaveLength(1)
    expect(pedidos[0]?.metodo).toBe('PUT')
    expect(pedidos[0]?.corpo).toMatchObject({ discursivas: [{ enunciado: 'Um enunciado novo, escrito pela professora.', rubrica: { criterios: [{ nome: 'Argumento' }, { nome: 'Clareza' }] } }] })
  })

  test('o erro de um campo vem ao lado dele, no limite os controles de mais não aparecem, "Cancelar" volta à leitura sem gravar nada, o `PUT` no ar deixa o botão desligado dizendo que salva, e o aplicar leva os dois interruptores', async ({ page, hasTouch }) => {
    const { api } = await entrarNoArtefato(page)
    await activate(editar(page), hasTouch)
    await page.getByLabel('Nome do nível 1 do critério 1').fill('')
    await activate(page.getByRole('button', { name: 'Salvar' }), hasTouch)
    await expect(page.getByText('Dê um nome ao nível.')).toBeVisible()
    await expect(page.getByLabel('Nome do nível 1 do critério 1')).toHaveAttribute('aria-invalid', 'true')
    for (let n = 0; n < 6; n += 1) await page.getByRole('button', { name: 'Acrescentar critério' }).click()
    await expect(page.getByLabel(/^Nome do critério \d$/)).toHaveCount(6)
    await expect(page.getByText('A rubrica tem no máximo 6 critérios.')).toBeVisible()
    await activate(page.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(page.getByLabel(/^Enunciado/)).toHaveCount(0)
    await expect(folha(page).getByText('Explique por que a massa se conserva numa reação.')).toBeVisible()
    expect(api.pedidosEm(/\/discursivas$/)).toHaveLength(0)
    // O `PUT` no ar: o botão fica desligado e dizendo que salva, e a resposta, quando chega, traz a leitura nova.
    await activate(editar(page), hasTouch)
    await page.getByLabel(/^Enunciado/).fill('Enunciado salvo devagar.')
    const segura = gate()
    api.trocar('escreverDiscursivas', async (pedido) => {
      await segura.aberta
      return api.responder('escreverDiscursivas', pedido)
    })
    await activate(page.getByRole('button', { name: /^Salvando/ }).or(page.getByRole('button', { name: 'Salvar' })), hasTouch)
    await expect.poll(() => api.pedidosEm(/\/discursivas$/).length).toBe(1)
    await expect(page.getByRole('button', { name: /^Salvando/ })).toBeDisabled()
    segura.abrir()
    await expect(folha(page).getByText('Enunciado salvo devagar.')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })    // Aplicar com discursiva: os dois interruptores ligados; "No papel" troca a rubrica pela da folha e tira a correção cega, com o porquê; e o pedido leva as escolhas.
    await activate(page.getByRole('tab', { name: 'Na turma' }), hasTouch)
    await activate(page.getByRole('button', { name: 'Aplicar à turma' }), hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Aplicar à turma' })
    await expect(dialogo).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    const rubrica = dialogo.getByRole('switch', { name: 'O aluno lê a rubrica antes de responder' })
    const cega = dialogo.getByRole('switch', { name: 'Correção cega' })
    await expect(rubrica).toHaveAttribute('aria-checked', 'true')
    await expect(cega).toHaveAttribute('aria-checked', 'true')
    expect((await rubrica.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(24)
    await activate(dialogo.getByRole('radio', { name: /^É avaliativa/ }), hasTouch)
    await activate(dialogo.locator('label').filter({ hasText: /^No papel$/ }), hasTouch)
    await expect(dialogo.getByRole('switch', { name: 'Imprimir a rubrica na folha das discursivas' })).toBeVisible()
    await expect(cega).toHaveCount(0)
    await expect(dialogo).toContainText('No papel não há correção às cegas')
    await expect(dialogo).not.toContainText(VOCABULARIO_DE_NOTA)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])

    await activate(dialogo.getByRole('radio', { name: /^É prática/ }), hasTouch)
    await activate(cega, hasTouch)
    await expect(cega).toHaveAttribute('aria-checked', 'false')
    await expect(dialogo.getByText('Com o nome do aluno')).toBeVisible()
    await conferirAcaoPrincipal(dialogo.getByRole('button', { name: 'Aplicar à turma' }))
    await activate(dialogo.getByRole('button', { name: 'Aplicar à turma' }), hasTouch)
    await expect.poll(() => api.pedidosEm(/\/v1\/atividades-aplicadas$/).length, { timeout: SCREEN_TIMEOUT_MS }).toBe(1)
    expect(api.pedidosEm(/\/v1\/atividades-aplicadas$/)[0]?.corpo).toMatchObject({ avaliativa: false, mostrarRubrica: true, correcaoCega: false })
  })

  test('a falha de salvar diz o que fazer e mantém o que foi escrito; o `CONFLITO` (aplicada em outra aba) fecha o editor, e a frase diz que nada foi salvo', async ({ page, hasTouch }) => {
    const { api, id, turmaId } = await entrarNoArtefato(page)
    await activate(editar(page), hasTouch)
    await page.getByLabel(/^Enunciado/).fill('Enunciado que fica na tela.')
    api.trocar('escreverDiscursivas', () => apiError(500, 'ERRO_INTERNO'))
    await activate(page.getByRole('button', { name: 'Salvar' }), hasTouch)
    await expect(alertaCom(page, 'Não foi possível salvar as discursivas. Tente de novo em instantes.')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByLabel(/^Enunciado/)).toHaveValue('Enunciado que fica na tela.')

    api.trocar('escreverDiscursivas', () => {
      api.artefatos = api.artefatos.map((item) => (item.id === id ? { ...item, aplicacoes: [aplicacao(turmaId)] } : item))
      return apiError(409, 'CONFLITO')
    })
    await activate(page.getByRole('button', { name: 'Salvar' }), hasTouch)
    await expect(page.getByLabel(/^Enunciado/)).toHaveCount(0, { timeout: SCREEN_TIMEOUT_MS })
    await expect(alertaCom(page, 'foi aplicada ou adaptada enquanto você escrevia')).toBeVisible()
    await expect(page.getByText(TEXTO_DO_EDITOR_FECHADO)).toBeVisible()
    await expect(editar(page)).toHaveCount(0)
    await expect(folha(page).getByText('Explique por que a massa se conserva numa reação.')).toBeVisible()
  })

  test('recomeço (2): colar de novo o mesmo endereço, com o editor aberto, escrito e com a falha de salvar na tela, abre a leitura, sem o que ficou escrito nem o aviso da tentativa anterior', async ({ page, hasTouch }) => {
    const { id, api } = await entrarNoArtefato(page)
    // Recomeço (2): colar de novo o mesmo endereço, com o editor aberto, escrito e com a falha de salvar na tela, abre a leitura, sem o foco nem o aviso da tentativa anterior.
    await activate(editar(page), hasTouch)
    await page.getByLabel(/^Enunciado/).fill('Escrito e não salvo.')
    api.trocar('escreverDiscursivas', () => apiError(500, 'ERRO_INTERNO'))
    await activate(page.getByRole('button', { name: 'Salvar' }), hasTouch)
    await expect(alertaCom(page, 'Não foi possível salvar as discursivas.')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await page.goto(`/professor/artefatos/${id}`)
    await expect(folha(page).getByText('Explique por que a massa se conserva numa reação.')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByLabel(/^Enunciado/)).toHaveCount(0)
    await expect(alertaCom(page, 'Não foi possível salvar as discursivas.')).toHaveCount(0)
    await expect(page.getByText('Escrito e não salvo.')).toHaveCount(0)
  })

  test('recomeço (3): a leitura atrasada do artefato anterior, presa no ar, chega depois de a professora abrir outro, e nada dela aparece no novo', async ({ page }) => {
    const anterior = randomUUID()
    const outro = randomUUID()
    const segura = gate()
    let presas = 0
    let soltas = 0
    const { api } = await entrarEmCriados(page, {
      semMedirACarga: true,
      antes: ({ api: simulada, turmaId, disciplinaId }) => {
        simulada.artefatos = [
          aMao(turmaId, disciplinaId, { id: anterior }),
          aMao(turmaId, disciplinaId, { id: outro, titulo: 'Outra atividade escrita à mão', conteudo: { tipo: 'atividade_objetiva', titulo: 'Outra atividade escrita à mão', questoes: [], discursivas: [{ ...DISCURSIVA, enunciado: 'Enunciado da outra.' }] } }),
        ]
        // A trava entra antes de a primeira leitura sair: a do artefato anterior fica no ar até `segura.abrir()`.
        simulada.trocar('artefato', async (pedido) => {
          if (pedido.ids[0] !== anterior) return simulada.responder('artefato', pedido)
          presas += 1
          await segura.aberta
          soltas += 1
          return simulada.responder('artefato', pedido)
        })
      },
    })
    await irPara(page, `/professor/artefatos/${anterior}`)
    await expect.poll(() => presas, { timeout: SCREEN_TIMEOUT_MS }).toBe(1)
    await irPara(page, `/professor/artefatos/${outro}`)
    await expect(folha(page).getByText('Enunciado da outra.')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    segura.abrir()
    await expect.poll(() => soltas, { timeout: SCREEN_TIMEOUT_MS }).toBe(1)
    await page.waitForLoadState('networkidle')
    await expect(folha(page).getByText('Enunciado da outra.')).toBeVisible()
    await expect(page.getByText('Explique por que a massa se conserva numa reação.')).toHaveCount(0)
    expect(api.pedidosEm(/\/discursivas$/)).toHaveLength(0)
  })

  test('recomeço (1): a professora seguinte entra na mesma aba e o artefato da anterior não lhe aparece, nem o texto da discursiva no cache', async ({ page, hasTouch }) => {
    const sufixo = randomUUID().slice(0, 8)
    const titulo = `Atividade confidencial ${sufixo}`
    const enunciadoDaAnterior = `Enunciado reservado ${sufixo}`
    const primeira = await criarEquipeComSenha()
    const alocacao = await criarAlocacaoDoProfessor(primeira.escolaId, primeira.usuarioId, ['Química'])
    await confirmarVinculosNoBanco(primeira.escolaId, alocacao.vinculoIds)
    const documento = await criarArtefatoDoVinculo(primeira.escolaId, alocacao.vinculoIds[0] ?? '', primeira.usuarioId, titulo, undefined, [{ ...DISCURSIVA, enunciado: enunciadoDaAnterior }])
    const segunda = await criarEquipeComSenha()
    const alocacaoDaSegunda = await criarAlocacaoDoProfessor(segunda.escolaId, segunda.usuarioId, ['Química'])
    await confirmarVinculosNoBanco(segunda.escolaId, alocacaoDaSegunda.vinculoIds)
    await loadUnthrottled(page, async () => {
      await entrarPelaApi(page, primeira, `/professor/artefatos/${documento.artefatoId}`)
      await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
      await expect(folha(page).getByText(enunciadoDaAnterior)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
      await expect(editar(page)).toBeVisible()
    })
    if (hasTouch) await page.getByRole('button', { name: 'Sair' }).tap()
    else await page.getByRole('button', { name: 'Sair' }).click()
    await expect(page).toHaveURL(/\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
    await entrarPorEmail(page, segunda, hasTouch)
    await expect(page).toHaveURL(/\/professor\/nova-conversa$/, { timeout: SCREEN_TIMEOUT_MS })
    await irPara(page, `/professor/artefatos/${documento.artefatoId}`)
    await expect(page.getByText('Este artefato não está disponível')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(page.locator('body')).not.toContainText(titulo)
    await expect(page.locator('body')).not.toContainText(enunciadoDaAnterior)
    await expect(editar(page)).toHaveCount(0)
    const cache = semAcessosDaConta(await queryCache(page))
    expect(cache).not.toContain(titulo)
    expect(cache).not.toContain(enunciadoDaAnterior)
  })
})
