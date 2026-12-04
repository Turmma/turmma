import { randomUUID } from 'node:crypto'
import type { Locator, Page } from '@playwright/test'
import { MENSAGENS_DE_ERRO } from '../packages/shared/src/errors/messages.ts'
import type { ContestacaoDoAluno, MinhaAtividade } from '../packages/shared/src/index.ts'
import { diagnosticoDa, minhaAtividade, mockAlunoApi, provaDa, type AlunoApiMock } from './support/aluno.ts'
import { contestarPelaApi, entrarComoAlunoPelaApi, responderPelaApi } from './support/aluno-api.ts'
import { apiError, gate, type AssistenteApiMock, type ContestacaoSimulada } from './support/assistente.ts'
import { criarAtividadeNoBanco, ProfessoraApiClient } from './support/atividade-db.ts'
import { entrarPelaApiSemMedirAPrimeiraCarga, SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { horizontalOverflow, larguraExcedenteDoDialogo, seriousViolations } from './support/checks.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { abrirJaEntrando, activate, comLote, irPara, prepararSemEntrar, SCREEN_TIMEOUT_MS, VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { expect, loadUnthrottled, test } from './support/profiles.ts'
import { colocarAlunoNaTurma, confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarAlunoComMatricula, criarEquipeComSenha, type AlunoDeTeste } from './support/seed.ts'

/**
 * A contestação de uma questão, do aluno ao professor e de volta (correcao-e-atencao, 11.0; PRD, RF3, RF4; `cenarios.md` §4 e §4b). Os quatro primeiros casos são o fluxo **contra a API real**, um por tela (o aluno
 * contesta, a professora vê a contagem, a professora recusa, o aluno lê); o que veio antes de cada um é feito pela API, porque várias cargas de tela com o perfil não cabem num caso só. Neles a primeira carga vai sem a
 * rede do perfil (`loadUnthrottled`), que volta antes do que o caso faz: quanto essas telas levam para abrir na rede lenta fica com os casos simulados, abaixo. Os demais usam a API das telas simulada na página.
 * Os textos de cada erro e cada limite são dos testes de componente (`ContestacoesDaQuestao.test.tsx`, `Contestar.test.tsx`); aqui ficam o navegador, o foco, o recomeço, o encaixe na tela e o axe, nos dois projetos.
 */

const JUSTIFICATIVA = 'A massa molar da água soma 18 g/mol, e a alternativa B continua certa.'
const principal = (page: Page) => page.getByRole('main')
const contestacoes = (page: Page) => page.getByRole('region', { name: 'Contestações abertas' })
const aRecusa = (page: Page) => page.getByRole('alertdialog', { name: 'Recusar a contestação' })
const recusarDe = (page: Page, nome: string, questao: number) => page.getByRole('button', { name: `Recusar a contestação de ${nome}, questão ${String(questao)}` })

/** O aluno entra pela API no contexto da página: o cookie fica, e o endereço abre numa carga só. */
async function abrirComoAluno(page: Page, aluno: Pick<AlunoDeTeste, 'slug' | 'matricula' | 'senha'>, endereco: string): Promise<void> {
  const entrada = await page.context().request.post('/v1/sessao/matricula', { data: { slug: aluno.slug, matricula: aluno.matricula, senha: aluno.senha } })
  expect(entrada.ok(), 'a entrada do aluno pela API').toBe(true)
  await page.goto(endereco)
}

/** O resultado do aluno aberto com a sessão que já está no contexto, até o primeiro botão que o caso usa; a rede do perfil volta em seguida. */
async function abrirOResultado(page: Page, endereco: string, aparece: Locator): Promise<void> {
  await loadUnthrottled(page, async () => {
    await page.goto(endereco)
    await expect(aparece).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
  })
}

/** A escola de verdade com a lista já aprovada: o aluno marcou A na questão 1, cujo gabarito é B. O que prepara é feito pela API, e a sessão que fica no contexto da página é a do aluno, a última que entrou. */
async function comResultadoAprovado(page: Page, titulo: string) {
  const professora = await criarEquipeComSenha()
  const alocacao = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, ['Química'])
  await confirmarVinculosNoBanco(professora.escolaId, alocacao.vinculoIds)
  const aluno = await criarAlunoComMatricula({ escola: professora })
  await colocarAlunoNaTurma(aluno, { turmaId: alocacao.turmaId, turmaNome: alocacao.turmaNome, serieNome: '' })
  const { artefatoId } = await criarAtividadeNoBanco(professora.escolaId, professora.usuarioId, alocacao.turmaId, 'Química', titulo)
  const dela = await ProfessoraApiClient.entrar(page.request, professora)
  const atividadeAplicadaId = await dela.aplicar(artefatoId, alocacao.turmaId, false)
  const doAluno = await entrarComoAlunoPelaApi(page.request, aluno)
  await responderPelaApi(page.request, doAluno, atividadeAplicadaId, [0, 2, 0])
  await dela.encerrarEAprovar(atividadeAplicadaId)
  /** O aluno contesta a questão 1 marcando a A, como a folha dele faria, com a sessão que já tem. */
  const contestar = () => contestarPelaApi(page.request, doAluno, atividadeAplicadaId, 1, 0)
  return { professora, dela, aluno, contestar, turmaId: alocacao.turmaId, atividadeAplicadaId, resultado: `/aluno/atividades/${atividadeAplicadaId}` }
}

/** O diálogo aberto fica inteiro dentro da janela (o que não cabe rola por dentro dele), e nada rola de lado, nem nele nem na página (`cenarios.md` §4b: a página de `Aprovar` já rolava, e não é medida). */
async function cabeNaJanela(page: Page, dialogo: Locator): Promise<void> {
  const janela = page.viewportSize()
  const caixa = await dialogo.boundingBox()
  if (janela === null || caixa === null) throw new Error('a página sem viewport ou o diálogo sem caixa')
  expect(caixa.y).toBeGreaterThanOrEqual(0)
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(janela.height)
  expect(await larguraExcedenteDoDialogo(page)).toBe(0)
  expect(await horizontalOverflow(page)).toBe(0)
}

/** As faces cheias de uma ação, como o navegador as devolve no tema claro: o vermelho do perigo, o grafite do oficial e o laranja da primária. */
const FACES_CHEIAS = ['rgb(242, 84, 91)', 'rgb(51, 51, 51)', 'rgb(232, 115, 46)']

/** Quantos botões do diálogo têm a face cheia de uma ação. */
const acoesCheias = (dialogo: Locator) =>
  dialogo.getByRole('button').evaluateAll((botoes, cheias) => botoes.filter((botao) => cheias.includes(getComputedStyle(botao).backgroundColor)).length, FACES_CHEIAS)

const contestada = (atividadeAplicadaId: string, nome: string, questao: number, alternativa: number): ContestacaoSimulada => ({ atividadeAplicadaId, id: randomUUID(), aluno: { id: randomUUID(), nome }, questao, alternativa, estado: 'aberta', justificativa: null, criadaEm: '2026-10-05T14:20:00.000Z', decididaEm: null })

/** A professora no resumo de uma correção, com a API das telas simulada. */
async function noResumo(page: Page, antes: (api: AssistenteApiMock, atividadeId: string) => void) {
  const cena = await prepararSemEntrar(page)
  const { atividadeId } = comLote(cena.api, cena.turmaId)
  antes(cena.api, atividadeId)
  await abrirJaEntrando(page, cena.professora, `/professor/aprovar/${atividadeId}?aba=resumo`)
  await expect(contestacoes(page)).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
  return { ...cena, atividadeId }
}

/** O aluno no resultado de uma atividade, com a API das telas dele simulada; o `POST` da contestação grava no diagnóstico simulado, como o servidor. */
async function resultadoSimulado(page: Page, antes: (api: AlunoApiMock, atividade: MinhaAtividade) => void) {
  const api = await mockAlunoApi(page)
  const atividade = minhaAtividade({ situacao: 'com_diagnostico', respondidas: 3, enviadaEm: '2026-10-05T13:30:00.000Z' })
  api.atividades = [atividade]
  api.provas.set(atividade.id, provaDa(atividade, { enviadaEm: atividade.enviadaEm }))
  antes(api, atividade)
  await page.route('**/v1/atividades-aplicadas/*/contestacoes', (rota) => {
    const contestacao: ContestacaoDoAluno = { questao: 2, alternativa: 3, estado: 'aberta', situacao: 'aberta', justificativa: null, criadaEm: new Date().toISOString(), decididaEm: null }
    const lido = diagnosticoDa(atividade)
    api.diagnosticos.set(atividade.id, { ...lido, questoes: lido.questoes.map((questao) => (questao.numero === 2 ? { ...questao, contestacao } : questao)) })
    return rota.fulfill({ status: 201, json: contestacao })
  })
  const aluno = await criarAlunoComMatricula()
  await colocarAlunoNaTurma(aluno)
  await abrirComoAluno(page, aluno, `/aluno/atividades/${atividade.id}`)
  return { api, atividade }
}

const pedidosDeRecusa = (api: AssistenteApiMock) => api.pedidosEm(/\/recusar$/).map((pedido) => pedido.corpo)

test.describe('contestar uma questão (correcao-e-atencao, 11.0)', () => {
  test('o fluxo, contra a API real: o aluno contesta uma questão do resultado aprovado, e fica esperando a resposta', async ({ page, hasTouch }) => {
    const { resultado } = await comResultadoAprovado(page, 'Lista de estequiometria')
    const abre = principal(page).getByRole('button', { name: 'Contestar esta questão: questão 1' })
    await abrirOResultado(page, resultado, abre)
    await activate(abre, hasTouch)
    const folha = page.getByRole('dialog', { name: 'Contestar a questão 1' })
    await activate(folha.getByText('A. 16 g/mol'), hasTouch)
    await activate(folha.getByRole('button', { name: 'Enviar a contestação' }), hasTouch)
    await expect(principal(page)).toContainText('Contestação enviada. Quem dá a aula ainda vai responder.', { timeout: SCREEN_TIMEOUT_MS })
    expect(await seriousViolations(page)).toEqual([])
  })

  test('o fluxo, contra a API real: a professora vê a contagem na lista da turma', async ({ page }) => {
    const { professora, contestar, turmaId } = await comResultadoAprovado(page, 'Lista de estequiometria')
    await contestar()
    const linha = principal(page).getByRole('region', { name: 'Atividades da turma' }).getByRole('button', { name: /Lista de estequiometria/ })
    await entrarPelaApiSemMedirAPrimeiraCarga(page, professora, `/professor/turmas/${turmaId}?aba=atividades`, () => expect(linha).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS }))
    await expect(linha).toContainText('1 contestação aberta')
    expect(await seriousViolations(page)).toEqual([])
  })

  test('o fluxo, contra a API real: a professora abre a correção e recusa com justificativa', async ({ page, hasTouch }) => {
    const { professora, dela, aluno, contestar, atividadeAplicadaId } = await comResultadoAprovado(page, 'Lista de estequiometria')
    await contestar()
    const daQuestao = contestacoes(page).getByRole('list', { name: 'Questão 1' })
    await entrarPelaApiSemMedirAPrimeiraCarga(page, professora, `/professor/aprovar/${atividadeAplicadaId}?aba=resumo`, () => expect(daQuestao).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS }))
    await expect(daQuestao).toContainText(`${aluno.nome} · acha que a certa é A`)
    await activate(recusarDe(page, aluno.nome, 1), hasTouch)
    await aRecusa(page).getByRole('textbox').fill(JUSTIFICATIVA)
    await activate(aRecusa(page).getByRole('button', { name: 'Recusar', exact: true }), hasTouch)
    await expect(contestacoes(page)).toContainText('Nenhuma contestação aberta nesta atividade.', { timeout: SCREEN_TIMEOUT_MS })
    expect(await dela.contestacoes(atividadeAplicadaId)).toMatchObject([{ estado: 'recusada', justificativa: JUSTIFICATIVA }])
    expect(await seriousViolations(page)).toEqual([])
  })

  test('o fluxo, contra a API real: o aluno lê a recusa com a justificativa, no resultado', async ({ page }) => {
    const { dela, contestar, atividadeAplicadaId, resultado } = await comResultadoAprovado(page, 'Lista de estequiometria')
    await contestar()
    await dela.recusarContestacao(atividadeAplicadaId, JUSTIFICATIVA)
    const lida = principal(page).locator('[data-resultado-da-contestacao]').first()
    await abrirOResultado(page, resultado, lida)
    await expect(lida).toContainText('Recusada por quem dá a aula:')
    await expect(lida).toContainText(JUSTIFICATIVA)
    await expect(principal(page)).not.toContainText(VOCABULARIO_DE_NOTA)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('na tela da professora: as contestações carregando, com erro, vazias e, lidas de novo, com dado', async ({ page, hasTouch }) => {
    const segura = gate()
    const { api, atividadeId } = await noResumo(page, (simulada) => {
      simulada.trocar('contestacoes', async () => {
        await segura.aberta
        return apiError(404, 'NAO_ENCONTRADO')
      })
    })
    await expect(contestacoes(page)).toContainText('Carregando as contestações…')
    segura.abrir()
    await expect(contestacoes(page).getByRole('alert')).toHaveText(MENSAGENS_DE_ERRO.NAO_ENCONTRADO, { timeout: SCREEN_TIMEOUT_MS })
    api.trocar('contestacoes')
    await activate(contestacoes(page).getByRole('button', { name: 'Tentar de novo' }), hasTouch)
    await expect(contestacoes(page)).toContainText('Nenhuma contestação nesta atividade.', { timeout: SCREEN_TIMEOUT_MS })
    await expect(contestacoes(page)).toContainText('Quando um aluno contestar uma questão, ela aparece aqui.')

    // A professora sai e volta à tela: a lista, que tem nome de aluno, não ficou na memória, e é lida de novo.
    api.contestacoes = [contestada(atividadeId, 'Bruno Sintético', 2, 3)]
    await irPara(page, '/professor/time/assistente')
    await expect(page.getByRole('heading', { level: 1, name: 'Assistente de ensino' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await irPara(page, `/professor/aprovar/${atividadeId}?aba=resumo`)
    await expect(contestacoes(page).getByRole('list', { name: 'Questão 2' })).toContainText('Bruno Sintético · acha que a certa é D', { timeout: SCREEN_TIMEOUT_MS })
  })

  test('o diálogo de recusar cabe na janela com o texto mais longo, tem uma ação cheia, e o foco volta a quem o abriu', async ({ page, hasTouch }) => {
    const comprido = `Aluna Sintética de Nome ${'Muito'.repeat(12)} Comprido`
    const { api } = await noResumo(page, (simulada, atividadeId) => {
      simulada.contestacoes = [contestada(atividadeId, comprido, 1, 0)]
    })
    const abre = recusarDe(page, comprido, 1)
    await expect(abre).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    expect(await horizontalOverflow(page)).toBe(0)
    await activate(abre, hasTouch)
    const dialogo = aRecusa(page)
    // O texto mais longo que o campo aceita, sem um espaço onde quebrar: a prévia não pode empurrar o diálogo para o lado.
    await dialogo.getByRole('textbox').fill('a'.repeat(500))
    await expect(dialogo.locator('[data-previa-da-recusa]')).toContainText('O aluno vai ler:')
    await cabeNaJanela(page, dialogo)
    expect(await acoesCheias(dialogo)).toBe(1)
    expect(await seriousViolations(page)).toEqual([])
    await expect(dialogo).not.toContainText(VOCABULARIO_DE_NOTA)
    await activate(dialogo.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(dialogo).toBeHidden()
    await expect(abre).toBeFocused()
    await expect(contestacoes(page)).not.toContainText(VOCABULARIO_DE_NOTA)
    expect(pedidosDeRecusa(api)).toEqual([])
  })

  test('recomeço: a resposta que se perde relê a lista por baixo do diálogo, sem fechá-lo nem apagar o texto, e o foco fica na seção', async ({ page, hasTouch }) => {
    const { api } = await noResumo(page, (simulada, atividadeId) => {
      simulada.contestacoes = [contestada(atividadeId, 'Ana Sintética', 1, 0), contestada(atividadeId, 'Bruno Sintético', 1, 2)]
      simulada.trocar('recusar', (pedido) => {
        simulada.responder('recusar', pedido)
        return apiError(503, 'INDISPONIVEL_TENTE_DE_NOVO')
      })
    })
    await activate(recusarDe(page, 'Ana Sintética', 1), hasTouch)
    const dialogo = aRecusa(page)
    await dialogo.getByRole('textbox').fill(JUSTIFICATIVA)
    await activate(dialogo.getByRole('button', { name: 'Recusar', exact: true }), hasTouch)
    await expect(dialogo.getByRole('alert')).toHaveText('Não sabemos se foi salvo. Confira abaixo antes de tentar de novo.', { timeout: SCREEN_TIMEOUT_MS })
    await expect(recusarDe(page, 'Ana Sintética', 1)).toHaveCount(0, { timeout: SCREEN_TIMEOUT_MS })
    await expect(dialogo.getByRole('textbox')).toHaveValue(JUSTIFICATIVA)
    await activate(dialogo.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(dialogo).toBeHidden()
    // O botão que abriu saiu com a linha: o foco fica na seção das contestações, e não no corpo da página.
    await expect(contestacoes(page)).toBeFocused()
    expect(pedidosDeRecusa(api)).toEqual([{ justificativa: JUSTIFICATIVA }])
  })

  test('a tela do aluno: o resultado carregando, com erro e com dado, sem a página rolar', async ({ page, hasTouch }) => {
    const segura = gate()
    const { api, atividade } = await resultadoSimulado(page, (simulada) => {
      simulada.trocar('diagnostico', async () => {
        await segura.aberta
        // `NAO_ENCONTRADO` é o resultado que ainda não saiu; o erro é outro, e este não é repetido sozinho.
        return apiError(429, 'LIMITE_EXCEDIDO')
      })
    })
    await expect(principal(page)).toContainText('Procurando o resultado…', { timeout: SIGN_IN_TIMEOUT_MS })
    segura.abrir()
    await expect(principal(page).getByRole('alert')).toHaveText(MENSAGENS_DE_ERRO.LIMITE_EXCEDIDO, { timeout: SCREEN_TIMEOUT_MS })
    api.diagnosticos.set(atividade.id, diagnosticoDa(atividade))
    api.trocar('diagnostico')
    await activate(principal(page).getByRole('button', { name: 'Tentar de novo' }), hasTouch)
    await expect(principal(page).getByRole('button', { name: 'Contestar esta questão: questão 2' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await paginaNaoRola(page)
    await expect(principal(page)).not.toContainText(VOCABULARIO_DE_NOTA)
  })

  test('a tela do aluno: depois de enviar o foco fica na resposta; nada rola de lado a 360 px nem fala em nota', async ({ page, hasTouch }) => {
    await resultadoSimulado(page, (simulada, atividade) => {
      simulada.diagnosticos.set(atividade.id, diagnosticoDa(atividade))
    })
    const abre = principal(page).getByRole('button', { name: 'Contestar esta questão: questão 2' })
    await activate(abre, hasTouch)
    const folha = page.getByRole('dialog', { name: 'Contestar a questão 2' })
    await activate(folha.getByText('D. 6 mol'), hasTouch)
    await activate(folha.getByRole('button', { name: 'Enviar a contestação' }), hasTouch)
    await expect(folha).toBeHidden({ timeout: SCREEN_TIMEOUT_MS })
    const resposta = principal(page).locator('[data-resultado-da-contestacao]').filter({ hasText: 'Contestação enviada. Quem dá a aula ainda vai responder.' })
    await expect(resposta).toBeFocused()
    await paginaNaoRola(page)
    await page.setViewportSize({ width: 360, height: 800 })
    await expect(resposta).toBeVisible()
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
    await expect(principal(page)).not.toContainText(VOCABULARIO_DE_NOTA)
  })
})
