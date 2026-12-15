import { randomUUID } from 'node:crypto'
import type { Page } from '@playwright/test'
import { MENSAGENS_DE_ERRO } from '../packages/shared/src/errors/messages.ts'
import { apiError, atividadeSintetica, mockAssistenteApi, rubricaSintetica } from './support/assistente.ts'
import { horizontalOverflow, isFocusVisible, larguraExcedenteDoDialogo, seriousViolations } from './support/checks.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { activate, SCREEN_TIMEOUT_MS, VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { expect, loadUnthrottled, test } from './support/profiles.ts'
import { confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarEquipeComSenha } from './support/seed.ts'

/**
 * A tela de aplicar com "No papel" (prova-no-papel, 11.0; RF1): onde a turma faz a prova, o dia, o horário, as versões e o embaralhar, sem duração nem tempo
 * adicional, e o erro de cada campo ao lado dele. A API das atividades é a simulada do Assistente; a sessão, a turma e os vínculos são os de verdade. Cada
 * caso paga a entrada da professora, por isso cada um prova uma coisa só (`professor-turma-atividades.spec.ts`: a carga da página custa perto de 10 s, e um
 * caso com duas passa dos 15 s que o portão cobra). A tela em si, campo a campo, está em `AplicacaoDoArtefato.test.tsx`.
 */

const DIA_DA_PROVA = { abre: '2030-03-12T10:00', fecha: '2030-03-12T11:40' }
const JANELA_DA_PROVA = { abreEm: '2030-03-12T13:00:00.000Z', fechaEm: '2030-03-12T14:40:00.000Z' }

/**
 * A professora com a turma de Química confirmada, entrada pela API (o cookie fica na aba), e a atividade objetiva aberta na aba "Na turma", com o diálogo
 * "Aplicar à turma" aberto e "É avaliativa" marcada. Uma carga de página só, sem passar pela tela de entrada.
 */
async function abrirOAplicarAvaliativo(page: Page, hasTouch: boolean, montarAtividade: typeof atividadeSintetica = atividadeSintetica) {
  const api = await mockAssistenteApi(page)
  const professora = await criarEquipeComSenha()
  const turma = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, ['Química'])
  await confirmarVinculosNoBanco(professora.escolaId, turma.vinculoIds)
  const entrada = await page.request.post('/v1/sessao/email', { data: { email: professora.email, senha: professora.senha } })
  expect(entrada.ok(), 'a entrada pela API').toBe(true)
  // A atividade simulada fala da turma de verdade; a disciplina dela não é lida pela tela de aplicar. A primeira carga da página (uma cascata de uns oitenta
  // arquivos, cada salto com a latência inteira do Fast 3G) vai sem a rede do perfil: o que o caso afirma é o diálogo, e não quanto a tela leva para baixar.
  const atividade = montarAtividade(turma.turmaId, randomUUID())
  api.artefatos = [atividade]
  await loadUnthrottled(page, async () => {
    await page.goto(`/professor/artefatos/${atividade.id}?aba=turma`)
    await expect(page.getByRole('button', { name: 'Aplicar à turma' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
  })
  await activate(page.getByRole('button', { name: 'Aplicar à turma' }), hasTouch)
  const dialogo = page.getByRole('alertdialog', { name: 'Aplicar à turma' })
  await expect(dialogo).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
  await activate(dialogo.getByRole('radio', { name: /^É avaliativa/ }), hasTouch)
  return { api, dialogo, atividade, turmaId: turma.turmaId }
}

/** A opção de um grupo de escolha (`OptionCard`): o `input` é só do leitor de tela, e quem recebe o toque é o rótulo dela. */
const opcao = (dialogo: ReturnType<Page['locator']>, nome: string) => dialogo.locator('label').filter({ hasText: new RegExp(`^${nome}$`) })

test.describe('aplicar no papel (prova-no-papel, 11.0)', () => {
  test('"No papel": o pedido leva o modo e as versões, com a janela em UTC e sem duração nem tempo adicional', async ({ page, hasTouch }) => {
    test.slow()
    const { api, dialogo, atividade, turmaId } = await abrirOAplicarAvaliativo(page, hasTouch)
    await expect(dialogo.getByRole('radio', { name: 'No computador' })).toBeChecked()
    await activate(opcao(dialogo, 'No papel'), hasTouch)
    await expect(dialogo.getByLabel('Duração (minutos)')).toHaveCount(0)
    await dialogo.getByLabel('Abre em').fill(DIA_DA_PROVA.abre)
    await dialogo.getByLabel('Fecha em').fill(DIA_DA_PROVA.fecha)
    await dialogo.getByLabel('Versões', { exact: true }).selectOption('3')
    await activate(opcao(dialogo, 'Embaralhar questões'), hasTouch)
    // A atividade tem duas questões: só embaralhá-las dá duas ordens, e três versões pedem também as alternativas (Tech Spec §5, passo 1).
    await activate(opcao(dialogo, 'Embaralhar alternativas'), hasTouch)

    await activate(dialogo.getByRole('button', { name: 'Aplicar à turma' }), hasTouch)
    await expect(dialogo).toBeHidden({ timeout: SCREEN_TIMEOUT_MS })
    expect(api.pedidosEm(/atividades-aplicadas$/).map((pedido) => pedido.corpo)).toEqual([
      { artefatoId: atividade.id, turmaId, avaliativa: true, modo: 'papel_foto', versoes: 3, janela: JANELA_DA_PROVA, embaralhar: { questoes: true, alternativas: true }, tempoAdicional: [] },
    ])
  })

  test('no papel, o diálogo cabe a 1366 × 768 sem a página rolar e a 360 px sem rolagem horizontal; os alvos têm 24 px e nenhum texto fala em nota', async ({ page, hasTouch }) => {
    test.slow()
    const { dialogo } = await abrirOAplicarAvaliativo(page, hasTouch)
    await activate(opcao(dialogo, 'No papel'), hasTouch)
    await expect(dialogo.getByLabel('Versões', { exact: true })).toBeVisible()
    await expect(dialogo).toContainText('Cada aluno recebe uma versão. Nada no papel diz qual.')
    // A leitura terminada: sem "Carregando…" na página, a medida é a de verdade (`paginaNaoRola`).
    await paginaNaoRola(page)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await larguraExcedenteDoDialogo(page)).toBe(0)

    // Cada controle com o alvo de 24 px (WCAG 2.5.8); o botão de confirmar, o de ação principal, com 44 px.
    for (const campo of [dialogo.getByLabel('Abre em'), dialogo.getByLabel('Fecha em'), dialogo.getByLabel('Versões', { exact: true }), opcao(dialogo, 'No computador'), opcao(dialogo, 'No papel'), opcao(dialogo, 'Embaralhar questões')]) {
      expect((await campo.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(24)
    }
    expect((await dialogo.getByRole('button', { name: 'Aplicar à turma' }).boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
    expect(await dialogo.innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
  })

  test('no papel, o foco do campo "Versões" aparece e o diálogo não tem violação séria', async ({ page, hasTouch }) => {
    test.slow()
    const { dialogo } = await abrirOAplicarAvaliativo(page, hasTouch)
    await activate(opcao(dialogo, 'No papel'), hasTouch)
    await expect(dialogo.getByLabel('Versões', { exact: true })).toBeVisible()
    // Foco visível no campo das versões, chegando pelo teclado (o `datetime-local` guarda o Tab para as partes dele, e por isso se parte do embaralhar).
    await dialogo.getByRole('checkbox', { name: 'Embaralhar questões' }).focus()
    await page.keyboard.press('Shift+Tab')
    await expect(dialogo.getByLabel('Versões', { exact: true })).toBeFocused()
    expect(await isFocusVisible(page)).toBe(true)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('recomeço: o erro de campo e o da API saem ao corrigir e enviar de novo, com o diálogo aberto', async ({ page, hasTouch }) => {
    test.slow()
    const { api, dialogo, atividade, turmaId } = await abrirOAplicarAvaliativo(page, hasTouch)
    await activate(opcao(dialogo, 'No papel'), hasTouch)
    // Os horários vazios: o erro de cada um ao lado do campo, e nenhum pedido sai (o do embaralhar, com duas versões, está na unidade).
    await activate(dialogo.getByRole('button', { name: 'Aplicar à turma' }), hasTouch)
    await expect(dialogo.getByLabel('Abre em')).toHaveAttribute('aria-invalid', 'true')
    await expect(dialogo.getByText('Diga quando a prova abre.')).toBeVisible()
    expect(api.pedidosEm(/atividades-aplicadas$/)).toHaveLength(0)

    // Corrigido, o pedido sai e o servidor falha: o erro dos campos sai, e a falha é a da API.
    await dialogo.getByLabel('Abre em').fill(DIA_DA_PROVA.abre)
    await dialogo.getByLabel('Fecha em').fill(DIA_DA_PROVA.fecha)
    api.trocar('aplicar', () => apiError(503, 'INDISPONIVEL_TENTE_DE_NOVO'))
    await activate(dialogo.getByRole('button', { name: 'Aplicar à turma' }), hasTouch)
    await expect(dialogo.getByRole('alert').filter({ hasText: MENSAGENS_DE_ERRO.INDISPONIVEL_TENTE_DE_NOVO })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(dialogo.getByText('Diga quando a prova abre.')).toHaveCount(0)

    // A API volta, e o mesmo pedido, de novo: a falha anterior sai e o diálogo fecha.
    api.trocar('aplicar')
    await activate(dialogo.getByRole('button', { name: 'Aplicar à turma' }), hasTouch)
    await expect(dialogo).toBeHidden({ timeout: SCREEN_TIMEOUT_MS })
    // O reenvio é o mesmo pedido, com o modo e as versões: a falha anterior não mudou o que a professora escreveu.
    const [primeiro, segundo] = api.pedidosEm(/atividades-aplicadas$/).map((pedido) => pedido.corpo)
    expect(api.pedidosEm(/atividades-aplicadas$/)).toHaveLength(2)
    expect(segundo).toEqual({ artefatoId: atividade.id, turmaId, avaliativa: true, modo: 'papel_foto', versoes: 1, janela: JANELA_DA_PROVA, embaralhar: { questoes: false, alternativas: false }, tempoAdicional: [] })
    expect(segundo).toEqual(primeiro)
  })

  test('recomeço: aplicar de novo abre em "No computador", sem as versões nem o dia de antes', async ({ page, hasTouch }) => {
    test.slow()
    const { dialogo } = await abrirOAplicarAvaliativo(page, hasTouch)
    await activate(opcao(dialogo, 'No papel'), hasTouch)
    await dialogo.getByLabel('Versões', { exact: true }).selectOption('4')
    await dialogo.getByLabel('Abre em').fill(DIA_DA_PROVA.abre)
    await activate(dialogo.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(dialogo).toBeHidden()

    await activate(page.getByRole('button', { name: 'Aplicar à turma' }), hasTouch)
    await activate(dialogo.getByRole('radio', { name: /^É avaliativa/ }), hasTouch)
    await expect(dialogo.getByRole('radio', { name: 'No computador' })).toBeChecked()
    await expect(dialogo.getByLabel('Versões', { exact: true })).toHaveCount(0)
    await expect(dialogo.getByLabel('Abre em')).toHaveValue('')
    await activate(opcao(dialogo, 'No papel'), hasTouch)
    await expect(dialogo.getByLabel('Versões', { exact: true })).toHaveValue('1')
    // O que o papel escreveu não ficou: a duração do computador também está vazia.
    await activate(opcao(dialogo, 'No computador'), hasTouch)
    await expect(dialogo.getByLabel('Duração (minutos)')).toHaveValue('')
  })

  test('só com discursiva, "No papel": a rubrica na folha, sem correção cega (com o porquê), sem versões nem embaralhar, e o pedido sem `correcaoCega`', async ({ page, hasTouch }) => {
    test.slow()
    const { api, dialogo, atividade, turmaId } = await abrirOAplicarAvaliativo(page, hasTouch, (turma, disciplina) => rubricaSintetica(turma, disciplina))
    await activate(opcao(dialogo, 'No papel'), hasTouch)
    const rubrica = dialogo.getByRole('switch', { name: 'Imprimir a rubrica na folha das discursivas' })
    await expect(rubrica).toHaveAttribute('aria-checked', 'true')
    await expect(dialogo.getByRole('switch', { name: 'Correção cega' })).toHaveCount(0)
    await expect(dialogo).toContainText('No papel não há correção às cegas')
    await expect(dialogo.getByLabel('Versões', { exact: true })).toHaveCount(0)
    await expect(dialogo.getByRole('group', { name: 'Embaralhar a prova' })).toHaveCount(0)
    await dialogo.getByLabel('Abre em').fill(DIA_DA_PROVA.abre)
    await dialogo.getByLabel('Fecha em').fill(DIA_DA_PROVA.fecha)
    expect((await rubrica.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(24)
    await paginaNaoRola(page)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await larguraExcedenteDoDialogo(page)).toBe(0)
    expect(await dialogo.innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(await seriousViolations(page)).toEqual([])

    await activate(dialogo.getByRole('button', { name: 'Aplicar à turma' }), hasTouch)
    await expect(dialogo).toBeHidden({ timeout: SCREEN_TIMEOUT_MS })
    expect(api.pedidosEm(/atividades-aplicadas$/).map((pedido) => pedido.corpo)).toEqual([
      { artefatoId: atividade.id, turmaId, avaliativa: true, modo: 'papel_foto', versoes: 1, janela: JANELA_DA_PROVA, embaralhar: { questoes: false, alternativas: false }, tempoAdicional: [], mostrarRubrica: true },
    ])
  })
})
