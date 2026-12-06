import type { Page } from '@playwright/test'
import type { CorrecaoDoLoteResponse, QuestaoParaCorrigir, RespostasDiscursivasResponse } from '../packages/shared/src/index.ts'
import { MENSAGENS_DE_ERRO } from '../packages/shared/src/errors/messages.ts'
import { ALUNOS_DO_LOTE, apiError, entregaDoLote, gate, mockAssistenteApi, QUEM_DECIDE, type AssistenteApiMock } from './support/assistente.ts'
import { abrirNavegacao, entrarPelaApiSemMedirAPrimeiraCarga, entrarPorEmail, esperarNovaConversa, lateral, SIGN_IN_TIMEOUT_MS, secoes } from './support/casca.ts'
import { queryCache, semAcessosDaConta } from './support/query-cache.ts'
import { principal } from './support/professor-flow.ts'
import { expect, test } from './support/profiles.ts'
import { abrirODestaque, fecharOPainel, painelDoDestaque } from './support/professor/aprovar.ts'
import { activate, comLote, entrar, irPara, SCREEN_TIMEOUT_MS, recarregar } from './support/professor/scenario.ts'
import { confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarEquipeComSenha, criarProfessoraNaEscola, encerrarSessoesDoUsuario, type EquipeDeTeste } from './support/seed.ts'
import { horizontalOverflow, larguraExcedenteDoDialogo, seriousViolations } from './support/checks.ts'
import { randomUUID } from 'node:crypto'

/**
 * Aprovar a correção (11.5, A3, pacote W; telas do professor, 14.0). Separado de `professor-turma.spec.ts` pela 2.5. Nos dois
 * projetos: a faixa de números, as três abas no endereço, o painel do destaque aberto, a barra presa com o único botão oficial,
 * e o recomeço (recarregar, a sessão que vence com a confirmação aberta, a segunda pessoa na mesma aba).
 */

/** O que nenhuma tela do professor diz de uma correção: nota, conceito, pontuação, média, ranking (D46, D57, D64). */
const VOCABULARIO_PROIBIDO = /\bnotas?\b|\bconceitos?\b|pontuaç|\bmédia\b|ranking/i

/** O que o portão do e2e reprova: o nome de um aluno do lote em qualquer linha de console da web (regra 20, item 9). */
function semNomeDeAluno(rastros: readonly string[]): void {
  for (const rastro of rastros) for (const aluno of ALUNOS_DO_LOTE) expect(rastro, 'nome de aluno no console da web').not.toContain(aluno.nome)
}

test.describe('aprovar a correção (11.5)', () => {
  test('carregando, erro e a correção que não existe; e, com dado, o resumo assinado pela IA, sem falar em nota', async ({ page, hasTouch }) => {
    test.slow()
    const { api, professora, turmaId, turmaNome } = await entrar(page, hasTouch, { antes: (simulada, turma) => void comLote(simulada, turma) })
    const atividadeId = [...api.correcoes.keys()][0] ?? ''
    const segura = gate()
    api.trocar('correcao', async () => {
      await segura.aberta
      return apiError(503, 'INDISPONIVEL_TENTE_DE_NOVO')
    })
    await irPara(page, `/professor/aprovar/${atividadeId}`)
    await expect(page.getByText('Carregando a correção…')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    segura.abrir()
    await expect(principal(page).getByRole('alert')).toHaveText(MENSAGENS_DE_ERRO.INDISPONIVEL_TENTE_DE_NOVO, { timeout: SCREEN_TIMEOUT_MS })
    api.trocar('correcao', () => apiError(404, 'NAO_ENCONTRADO'))
    await activate(page.getByRole('button', { name: 'Tentar de novo' }), hasTouch)
    await expect(page.getByText('Esta correção não está disponível')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    // Nenhum texto diz "Seu time", e sem a turma da correção o caminho de volta é a lista de turmas.
    await expect(page.getByText(/Seu time/)).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Voltar para a turma' })).toHaveAttribute('href', '/professor/turmas')
    api.trocar('correcao')
    // Sai e volta: a tela de aprovar só desmonta quando a outra aparece, e é a volta que relê a correção.
    await irPara(page, '/professor/time/assistente')
    await expect(page.getByRole('heading', { level: 1, name: 'Assistente de ensino' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await irPara(page, `/professor/aprovar/${atividadeId}`)

    await expect(page.getByRole('heading', { level: 1, name: 'Revisar a correção' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(page).toHaveTitle('Revisar a correção · Turmma')
    await expect(principal(page)).toContainText(`Atividade de estequiometria · ${turmaNome}`)
    // A correção é saída de IA: a função assina, com o selo.
    await expect(page.getByText('Assistente · correção de objetiva')).toBeVisible()
    await expect(principal(page).locator('[data-selo-ia]')).toHaveCount(1)
    // Com a entrega lida, "Voltar para a turma" leva à turma da correção, e nenhum texto diz "Seu time".
    await expect(page.getByRole('link', { name: 'Voltar para a turma' })).toHaveAttribute('href', `/professor/turmas/${turmaId}`, { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByText(/Seu time/)).toHaveCount(0)
    const faixa = page.getByRole('group', { name: 'Números da correção' })
    await expect(faixa).toContainText('Corrigidas')
    await expect(faixa).toContainText('28')
    await expect(faixa).toContainText('Na turma hoje: 30')
    await expect(faixa).toContainText('Destaques abertos')
    await expect(faixa).toContainText('0 de 2')
    await expect(faixa).toContainText('Acerto médio')
    await expect(faixa).toContainText('1,3 de 2 questões')
    await expect(page.locator('[data-situacao-do-lote="pendente"] [data-aprovacao="pendente"]')).toHaveText('Esperando você')

    // As três abas, no endereço: trocar de aba troca o último passo do histórico (`replace`), e a barra presa fica nas três.
    const abas = page.getByRole('tablist', { name: 'Seções da correção' })
    const barra = page.getByRole('group', { name: 'Aprovação do lote' })
    await expect(abas.getByRole('tab')).toHaveText(['Destaques', 'Outras', 'Resumo'])
    await expect(abas.getByRole('tab', { name: 'Destaques' })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('region', { name: 'Abra estes 2 antes de aprovar' })).toBeVisible()
    await expect(barra).toBeVisible()
    await expect(principal(page)).not.toContainText(VOCABULARIO_PROIBIDO)
    const passos = await page.evaluate(() => window.history.length)

    await activate(abas.getByRole('tab', { name: 'Outras' }), hasTouch)
    await expect(page).toHaveURL(new RegExp(`/professor/aprovar/${atividadeId}\\?aba=outras$`))
    await expect(page.getByRole('region', { name: 'As outras 2 correções' })).toContainText('Caio Sintético')
    await expect(page.getByRole('region', { name: 'As outras 2 correções' })).toContainText('Dora Sintética')
    await expect(barra).toBeVisible()
    await expect(principal(page)).not.toContainText(VOCABULARIO_PROIBIDO)

    await activate(abas.getByRole('tab', { name: 'Resumo' }), hasTouch)
    await expect(page).toHaveURL(new RegExp(`/professor/aprovar/${atividadeId}\\?aba=resumo$`))
    await expect(page.getByRole('region', { name: 'Distribuição dos acertos' })).toContainText('2 acertos')
    await expect(page.getByRole('region', { name: 'Acerto por habilidade' })).toContainText('EM13CNT102')
    await expect(page.getByRole('region', { name: 'Acerto por habilidade' })).toContainText('15 de 28')
    await expect(page.getByRole('region', { name: 'Por questão' })).toContainText('a: 8 · b: 2 · c: 15 · d: 2')
    await expect(page.getByRole('region', { name: 'Por questão' })).toContainText('pode ter o gabarito errado')
    await expect(barra).toBeVisible()
    // A 360 px a barra presa fica acima da barra de baixo, na aba mais comprida e no fim da rolagem.
    if (hasTouch) {
      for (const rolar of [false, true]) {
        if (rolar) await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
        const presa = await barra.boundingBox()
        const debaixo = await secoes(page).boundingBox()
        expect(presa, 'a barra presa sem caixa').not.toBeNull()
        expect(debaixo, 'a barra de baixo sem caixa').not.toBeNull()
        expect((presa?.y ?? 0) + (presa?.height ?? 0), `a barra presa acima da barra de baixo (rolou: ${String(rolar)})`).toBeLessThanOrEqual((debaixo?.y ?? 0) + 1)
        expect(presa?.y ?? -1, 'a barra presa à vista').toBeGreaterThanOrEqual(0)
      }
    }
    // D46: é diagnóstico, não nota. A tela inteira fala em acertos e habilidades.
    await expect(principal(page)).not.toContainText(VOCABULARIO_PROIBIDO)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
    expect(await page.evaluate(() => window.history.length)).toBe(passos)

    // O que não é aba cai em Destaques, sem erro.
    await irPara(page, `/professor/aprovar/${atividadeId}?aba=todas`)
    await expect(abas.getByRole('tab', { name: 'Destaques' })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('region', { name: 'Abra estes 2 antes de aprovar' })).toBeVisible()
    expect(await seriousViolations(page)).toEqual([])

    // Recarregar com o endereço de um destaque ainda fechado não abre o painel nem registra abertura: abrir é o clique.
    await irPara(page, `/professor/aprovar/${atividadeId}?ver=${ALUNOS_DO_LOTE[0]?.alunoId ?? ''}`)
    await recarregar(page)
    await expect(page.locator('[data-destaque="fechado"]')).toHaveCount(2, { timeout: SCREEN_TIMEOUT_MS })
    await expect(painelDoDestaque(page)).toHaveCount(0)
    expect(api.pedidosEm(/abrir$/)).toHaveLength(0)

    // A segunda professora, na mesma aba, não encontra o lote da primeira: a API responde como a correção que não existe, e nada
    // do que a primeira leu (nome de aluno, título) fica na tela nem no cache de consultas.
    const segunda = await criarProfessoraNaEscola(professora)
    const dela = await criarAlocacaoDoProfessor(segunda.escolaId, segunda.usuarioId, ['Biologia'])
    await confirmarVinculosNoBanco(segunda.escolaId, dela.vinculoIds)
    await abrirNavegacao(page, hasTouch)
    await activate(lateral(page).getByRole('button', { name: 'Sair' }), hasTouch)
    await expect(page).toHaveURL(/\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
    api.correcoes.delete(atividadeId)
    api.entregas = []
    await entrarPorEmail(page, segunda, hasTouch)
    await esperarNovaConversa(page, segunda.nome)
    await irPara(page, `/professor/aprovar/${atividadeId}`)
    await expect(page.getByText('Esta correção não está disponível')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    const cache = semAcessosDaConta(await queryCache(page))
    const corpo = page.locator('body')
    for (const aluno of ALUNOS_DO_LOTE) {
      await expect(corpo).not.toContainText(aluno.nome)
      expect(cache).not.toContain(aluno.nome)
      expect(cache).not.toContain(aluno.alunoId)
    }
    await expect(corpo).not.toContainText(professora.nome)
    expect(cache).not.toContain('Atividade de estequiometria')
  })

  test('o botão de aprovar fica desligado até o último destaque ser aberto, com o contador dizendo por quê; abrir fica registrado; a confirmação diz o que acontece; e a tela mostra a validação registrada', async ({ page, hasTouch }) => {
    test.slow()
    const rastros: string[] = []
    page.on('console', (mensagem) => rastros.push(mensagem.text()))
    const { api, turmaNome } = await entrar(page, hasTouch, { antes: (simulada, turma) => void comLote(simulada, turma) })
    const atividadeId = [...api.correcoes.keys()][0] ?? ''
    const entregaId = api.correcoes.get(atividadeId)?.entrega.id ?? ''
    const [anaDoLote, brunoDoLote] = ALUNOS_DO_LOTE
    await irPara(page, `/professor/aprovar/${atividadeId}`)

    const destaques = page.getByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    await expect(destaques.locator('[data-destaque="fechado"]')).toHaveCount(2, { timeout: SCREEN_TIMEOUT_MS })
    // Cada destaque diz o motivo em texto, como fato do trabalho, e está fechado como pendente.
    const ana = destaques.getByRole('listitem').filter({ hasText: 'Ana Sintética' })
    await expect(ana).toContainText('Em branco')
    await expect(ana).toContainText('0 de 2 acertos · 2 em branco')
    await expect(ana).toContainText('Falta abrir')
    const bruno = destaques.getByRole('listitem').filter({ hasText: 'Bruno Sintético' })
    await expect(bruno).toContainText('Falta abrir')

    // O único `oficial` da tela, preso embaixo e desligado, com o contador ao lado dizendo por quê.
    const barra = page.getByRole('group', { name: 'Aprovação do lote' })
    expect(await barra.evaluate((elemento) => getComputedStyle(elemento).position)).toBe('sticky')
    const aprovar = barra.getByRole('button', { name: 'Aprovar 28 correções' })
    await expect(aprovar).toBeDisabled()
    const contador = barra.locator('[data-contador-dos-destaques]')
    await expect(contador).toHaveText('0 de 2 destaques abertos. Abra os 2 destaques que faltam para liberar a aprovação.')
    // O leitor de tela lê o porquê junto do botão desligado.
    await expect(aprovar).toHaveAccessibleDescription('0 de 2 destaques abertos. Abra os 2 destaques que faltam para liberar a aprovação.')
    expect(await principal(page).getByRole('button').evaluateAll((botoes) => botoes.filter((botao) => getComputedStyle(botao).backgroundColor === 'rgb(232, 115, 46)').length)).toBe(0)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])

    // Abrir: dois cliques seguidos mandam uma abertura só, e o painel ao lado mostra as respostas e o histórico do aluno.
    await ana.getByRole('button').evaluate((botao: HTMLButtonElement) => {
      botao.click()
      botao.click()
    })
    const painel = painelDoDestaque(page)
    await expect(painel.locator('[data-destaque-aberto]')).toContainText('Em branco', { timeout: SCREEN_TIMEOUT_MS })
    await expect(painel.locator('[data-destaque-aberto]')).toContainText('Nenhuma questão foi respondida.')
    await expect(painel.locator('[data-destaque-aberto]')).toContainText('Atividade de balanceamento: 4 de 5 acertos')
    await expect(page).toHaveURL(new RegExp(`\\?ver=${anaDoLote?.alunoId ?? ''}$`))
    expect(api.pedidosEm(/abrir$/).map(({ caminho, corpo }) => ({ caminho, corpo }))).toEqual([{ caminho: `/v1/atividades-aplicadas/${atividadeId}/correcao/destaques/${anaDoLote?.alunoId ?? ''}/abrir`, corpo: {} }])
    // No computador o painel é uma coluna de 480 px colada à direita; no celular, uma folha de baixo que não passa de 88% da altura.
    const janela = page.viewportSize()
    const caixa = await painel.boundingBox()
    if (janela === null || caixa === null) throw new Error('faltou a medida do painel')
    if (hasTouch) {
      expect(caixa.width).toBeCloseTo(janela.width, 0)
      expect(caixa.y + caixa.height).toBeCloseTo(janela.height, 0)
      expect(caixa.y).toBeGreaterThan(0)
      expect(caixa.height).toBeLessThanOrEqual(janela.height * 0.88 + 1)
    } else {
      expect(caixa.width).toBeCloseTo(480, 0)
      expect(caixa.x + caixa.width).toBeCloseTo(janela.width, 0)
      expect(caixa.height).toBeCloseTo(janela.height, 0)
    }
    expect(await larguraExcedenteDoDialogo(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
    await fecharOPainel(page, hasTouch)
    await expect(page).not.toHaveURL(/ver=/)
    await expect(ana).toContainText(/Aberto · \d{2}\/\d{2}, \d{2}h\d{2}/, { timeout: SCREEN_TIMEOUT_MS })
    await expect(contador).toHaveText('1 de 2 destaques abertos. Abra o destaque que falta para liberar a aprovação.')
    await expect(aprovar).toBeDisabled()

    const doBruno = await abrirODestaque(page, bruno, hasTouch)
    await expect(doBruno).toContainText('Os acertos ficaram bem acima ou bem abaixo dos que ele teve nas correções aprovadas desta disciplina.')
    // Abaixo de 768 px a tabela vira lista, com o mesmo nome.
    await expect(doBruno.getByRole(hasTouch ? 'list' : 'table', { name: `Respostas de ${brunoDoLote?.nome ?? ''}` })).toBeVisible()
    await fecharOPainel(page, hasTouch)
    await expect(contador).toHaveText('2 de 2 destaques abertos. Tudo aberto: a aprovação está liberada.', { timeout: SCREEN_TIMEOUT_MS })
    await expect(aprovar).toBeEnabled()
    expect(await aprovar.evaluate((botao) => getComputedStyle(botao).backgroundColor)).toBe('rgb(51, 51, 51)')

    // A coordenação suspende a correção de objetiva com a tela aberta: a API recusa a aprovação, e o lote passa a só se rejeitar.
    api.suspensas.add('correcao_de_objetiva')
    api.trocar('aprovarLote', () => apiError(409, 'FUNCAO_SUSPENSA'))
    await activate(aprovar, hasTouch)
    await activate(page.getByRole('alertdialog').getByRole('button', { name: 'Aprovar 28 correções' }), hasTouch)
    await expect(page.locator('[data-entrega-de-funcao-suspensa]')).toContainText('por ora, só pode ser rejeitada', { timeout: SCREEN_TIMEOUT_MS })
    await expect(principal(page).getByRole('status').filter({ hasText: 'Nada foi aprovado. Fale com a coordenação.' })).toBeVisible()
    await expect(contador).toHaveText('2 de 2 destaques abertos. A aprovação está parada: a função está suspensa nesta escola.')
    await expect(aprovar).toBeDisabled()
    await expect(barra.getByRole('button', { name: 'Rejeitar a correção' })).toBeEnabled()
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
    // Retomada: a recarga de baixo lê o time de novo, e o botão volta a ligar.
    api.suspensas.delete('correcao_de_objetiva')
    api.trocar('aprovarLote')

    // Recarregar mantém a aba e os destaques já abertos, e o endereço do painel de um destaque aberto o traz de volta.
    await irPara(page, `/professor/aprovar/${atividadeId}?aba=resumo&ver=${anaDoLote?.alunoId ?? ''}`)
    await recarregar(page)
    await expect(aprovar, 'retomada a função, o botão volta a ligar').toBeEnabled({ timeout: SCREEN_TIMEOUT_MS })
    await expect(painelDoDestaque(page).locator('[data-destaque-aberto]')).toContainText('Em branco', { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByRole('tab', { name: 'Resumo' })).toHaveAttribute('aria-selected', 'true')
    await fecharOPainel(page, hasTouch)
    await expect(page).toHaveURL(new RegExp(`\\?aba=resumo$`))
    await expect(page.getByRole('region', { name: 'Distribuição dos acertos' })).toBeVisible()
    await expect(contador).toHaveText('2 de 2 destaques abertos. Tudo aberto: a aprovação está liberada.')
    await expect(aprovar).toBeEnabled()

    // A confirmação diz a atividade, a turma, quantas correções, e que o diagnóstico chega aos alunos.
    await activate(aprovar, hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Aprovar 28 correções' })
    await expect(dialogo).toContainText('Atividade de estequiometria')
    await expect(dialogo).toContainText(turmaNome)
    await expect(dialogo).toContainText('28 alunos responderam · 30 na turma hoje')
    await expect(dialogo).toContainText('O diagnóstico por habilidade chega aos alunos da turma.')
    await expect(dialogo).not.toContainText(VOCABULARIO_PROIBIDO)
    // Até aqui, só o pedido que a suspensão recusou.
    expect(api.pedidosEm(/aprovar-lote$/)).toHaveLength(1)
    expect(await larguraExcedenteDoDialogo(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])

    // Dois cliques em confirmar: uma aprovação só, de corpo vazio (a tela não manda o que mostrou).
    const segura = gate()
    api.trocar('aprovarLote', async (pedido) => {
      await segura.aberta
      return api.responder('aprovarLote', pedido)
    })
    await dialogo.getByRole('button', { name: 'Aprovar 28 correções' }).evaluate((botao: HTMLButtonElement) => {
      botao.click()
      botao.click()
    })
    await expect(dialogo.getByRole('button', { name: 'Aprovando…' })).toBeDisabled()
    segura.abrir()
    await expect(dialogo).toBeHidden({ timeout: SCREEN_TIMEOUT_MS })
    expect(api.pedidosEm(/aprovar-lote$/).slice(1).map(({ caminho, corpo }) => ({ caminho, corpo }))).toEqual([{ caminho: `/v1/entregas/${entregaId}/aprovar-lote`, corpo: {} }])

    // Depois: a validação registrada, com quem e quando; a barra de decisão sai; o foco fica na situação.
    const situacao = page.locator('[data-situacao-do-lote="aprovada"]')
    await expect(situacao.locator('[data-aprovacao="aprovada"]')).toContainText(new RegExp(`^Validação registrada por ${QUEM_DECIDE.nome} · \\d{2}/\\d{2}, \\d{2}h\\d{2}$`), { timeout: SCREEN_TIMEOUT_MS })
    await expect(situacao).toBeFocused()
    await expect(barra).toHaveCount(0)
    await expect(principal(page)).not.toContainText(VOCABULARIO_PROIBIDO)
    expect(await seriousViolations(page)).toEqual([])
    semNomeDeAluno(rastros)
  })

  test('rejeitar a correção exige justificativa; e a aprovação recusada porque o lote mudou vira aviso calmo, com a tela relida', async ({ page, hasTouch }) => {
    test.slow()
    const { api, professora } = await entrar(page, hasTouch, { antes: (simulada, turma) => void comLote(simulada, turma) })
    const atividadeId = [...api.correcoes.keys()][0] ?? ''
    const lote = api.correcoes.get(atividadeId)
    if (lote === undefined) throw new Error('faltou o lote')
    // Todos os destaques já abertos: a aprovação está liberada.
    api.correcoes.set(atividadeId, { ...lote, destaques: lote.destaques.map((destaque) => ({ ...destaque, abertoEm: '2026-10-05T14:10:00.000Z' })), destaquesAbertos: 2, podeAprovar: true })
    await irPara(page, `/professor/aprovar/${atividadeId}`)
    const barra = page.getByRole('group', { name: 'Aprovação do lote' })
    const aprovar = barra.getByRole('button', { name: 'Aprovar 28 correções' })
    await expect(aprovar).toBeEnabled({ timeout: SCREEN_TIMEOUT_MS })

    // O lote mudou desde a leitura: a API recusa com conflito, e a tela relê e pede para conferir de novo, sem erro cru.
    api.trocar('aprovarLote', () => apiError(409, 'CONFLITO'))
    await activate(aprovar, hasTouch)
    await activate(page.getByRole('alertdialog').getByRole('button', { name: 'Aprovar 28 correções' }), hasTouch)
    await expect(page.getByRole('alertdialog')).toBeHidden({ timeout: SCREEN_TIMEOUT_MS })
    await expect(principal(page).getByRole('status').filter({ hasText: 'A correção mudou desde que você abriu. Confira de novo antes de aprovar.' })).toBeVisible()
    await expect(principal(page).getByRole('alert')).toHaveCount(0)
    await expect(principal(page)).not.toContainText('CONFLITO')
    // O lote continua pendente e liberado: o foco volta ao botão que abriu o diálogo, e não se perde no `body`.
    await expect(page.locator('[data-situacao-do-lote="pendente"]')).toBeVisible()
    await expect(aprovar).toBeFocused()
    api.trocar('aprovarLote')

    // A sessão vence com a confirmação aberta: a decisão não sai sozinha quando a pessoa volta a entrar. A API de aprovar
    // responde 401 e a renovação também (a sessão foi encerrada); depois do login, a rota volta a aceitar, e se a tela repetisse
    // a decisão por conta própria ela passaria agora.
    await activate(aprovar, hasTouch)
    const confirmacao = page.getByRole('alertdialog', { name: 'Aprovar 28 correções' })
    await expect(confirmacao).toBeVisible()
    const antesDaSessao = api.pedidosEm(/aprovar-lote$/).length
    api.trocar('aprovarLote', () => apiError(401, 'NAO_AUTENTICADO'))
    await encerrarSessoesDoUsuario(professora.usuarioId)
    await activate(confirmacao.getByRole('button', { name: 'Aprovar 28 correções' }), hasTouch)
    const login = page.getByRole('dialog', { name: 'Sua sessão expirou' })
    await expect(login).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    api.trocar('aprovarLote')
    await login.getByLabel('E-mail').fill(professora.email)
    await login.getByLabel('Senha').fill(professora.senha)
    await activate(login.getByRole('button', { name: /^Entrar$/ }), hasTouch)
    await expect(login).toBeHidden({ timeout: SIGN_IN_TIMEOUT_MS })
    // Só a tentativa que falhou saiu, nada foi aprovado, e o lote continua esperando a professora.
    await expect(page.locator('[data-situacao-do-lote="pendente"]')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    expect(api.pedidosEm(/aprovar-lote$/)).toHaveLength(antesDaSessao + 1)
    expect(api.correcoes.get(atividadeId)?.entrega.estado).toBe('pendente')
    if (await confirmacao.isVisible()) await activate(confirmacao.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await expect(confirmacao).toBeHidden()

    // Rejeitar é `perigo`, e pede a justificativa antes de mandar.
    await activate(barra.getByRole('button', { name: 'Rejeitar a correção' }), hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Rejeitar a correção' })
    await expect(dialogo).toContainText('Nenhum aluno recebe o diagnóstico desta correção.')
    await activate(dialogo.getByRole('button', { name: 'Rejeitar a correção' }), hasTouch)
    await expect(dialogo.getByText('Escreva pelo menos 8 caracteres.')).toBeVisible()
    expect(api.pedidosEm(/decidir$/)).toHaveLength(0)
    await dialogo.getByLabel(/Por que você está rejeitando\?/).fill('O gabarito da questão 2 está errado.')
    await activate(dialogo.getByRole('button', { name: 'Rejeitar a correção' }), hasTouch)
    await expect(dialogo).toBeHidden({ timeout: SCREEN_TIMEOUT_MS })
    expect(api.pedidosEm(/decidir$/).map((pedido) => pedido.corpo)).toEqual([{ decisao: 'rejeitar', justificativa: 'O gabarito da questão 2 está errado.' }])
    const situacao = page.locator('[data-situacao-do-lote="rejeitada"]')
    await expect(situacao.locator('[data-aprovacao="rejeitada"]')).toContainText(`${QUEM_DECIDE.nome} rejeitou`, { timeout: SCREEN_TIMEOUT_MS })
    await expect(situacao.locator('[data-aprovacao="rejeitada"]')).toContainText('Motivo: O gabarito da questão 2 está errado.')
    await expect(barra).toHaveCount(0)
    await expect(page.getByText(/Seu time/)).toHaveCount(0)
    expect(await seriousViolations(page)).toEqual([])

    // Sem a leitura das entregas, a decisão só é afirmada com quem decidiu: a tela diz onde ver, pelo sino, sem "Seu time".
    api.entregas = []
    await recarregar(page)
    await expect(principal(page)).toContainText('Esta correção foi rejeitada. Quem rejeitou e por quê está em “O que o Assistente fez”, pelo sino.', { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByText(/Seu time/)).toHaveCount(0)
    const decidida = api.correcoes.get(atividadeId)
    if (decidida === undefined) throw new Error('faltou o lote')
    api.correcoes.set(atividadeId, { ...decidida, entrega: { ...decidida.entrega, estado: 'aprovada' } })
    await recarregar(page)
    await expect(principal(page)).toContainText('Esta correção já foi decidida. A decisão está em “O que o Assistente fez”, pelo sino.', { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByText(/Seu time/)).toHaveCount(0)
  })
})

/** A professora entra pela API já na tela Aprovar do lote que `preparar` semeou (devolve o id da aplicação): o login pela tela tem os casos dele, e com o argon2 e a CPU ×4 do perfil não cabe nos 15 s do portão. */
async function entrarNaAprovacao(
  page: Page,
  preparar: (api: AssistenteApiMock, turmaId: string) => string,
): Promise<{ readonly api: AssistenteApiMock; readonly professora: EquipeDeTeste; readonly atividadeId: string }> {
  const api = await mockAssistenteApi(page)
  const professora = await criarEquipeComSenha()
  const atividadeId = preparar(api, randomUUID())
  await entrarPelaApiSemMedirAPrimeiraCarga(page, professora, `/professor/aprovar/${atividadeId}`, async () => expect(page.getByRole('heading', { level: 1, name: 'Revisar a correção' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS }))
  return { api, professora, atividadeId }
}

/**
 * As discursivas na tela Aprovar (discursiva-e-redacao, 14.0; RF11, RF15, RF16; `cenarios.md` §1): o "Faltam N" junto do botão, o diálogo com as contas, o erro que não aprova, a redação sem "0 de 0", e "Rever correção".
 * A API é a simulada na página (`support/assistente.ts`); a sessão e a turma são de verdade. **A IA não aparece em nada que é da discursiva** (D55): nenhum nível vem marcado, e a tela não diz nota, conceito nem pontuação.
 */
const REF_DA_CAMILA = 'c'.repeat(32)
const REF_EM_BRANCO = 'd'.repeat(32)
const CAMILA = { id: randomUUID(), nome: 'Camila Discursiva Sintética' }
const QUESTAO_DISCURSIVA: QuestaoParaCorrigir = {
  formato: 'discursiva',
  enunciado: 'Explique, com as suas palavras, o balanceamento de uma equação.',
  limiteDeCaracteres: 800,
  rubrica: { criterios: [{ nome: 'Clareza', niveis: [{ nome: '0', descricao: 'Não explica.' }, { nome: '1', descricao: 'Explica.' }] }] },
}

type LoteComDiscursivas = { readonly pendentes: Readonly<Record<string, number>>; readonly estado?: 'pendente' | 'aprovada'; readonly semObjetivas?: boolean }

/** O lote da `comLote`, com as discursivas: as contas do servidor (`discursivasPendentes`, `discursivas`) e a lista de entregas com a contagem dela. */
function comDiscursivas(api: AssistenteApiMock, turmaId: string, { pendentes, estado = 'pendente', semObjetivas = false }: LoteComDiscursivas): { atividadeId: string; entregaId: string } {
  const { atividadeId } = comLote(api, turmaId)
  const base = api.correcoes.get(atividadeId)
  if (base === undefined) throw new Error('faltou o lote')
  const faltam = Object.values(pendentes).reduce((soma, quantas) => soma + quantas, 0)
  const aberto = base.destaques.map((destaque) => ({ ...destaque, abertoEm: '2026-10-05T14:10:00.000Z' }))
  const doLote: CorrecaoDoLoteResponse = {
    ...base,
    ...(semObjetivas ? { resumo: { ...base.resumo, corrigidos: 0, questoes: 0, mediaDeAcertos: 0, distribuicao: [], porHabilidade: [], porQuestao: [] }, destaques: [], outras: [], destaquesAbertos: 0 } : { destaques: aberto, destaquesAbertos: aberto.length }),
    entrega: { ...base.entrega, estado },
    podeAprovar: estado === 'pendente' && faltam === 0,
    discursivasPendentes: pendentes,
    discursivas: { corrigidas: 12, emBranco: 2, cega: true, corrigidasPor: [{ id: randomUUID(), nome: 'Helena Discursiva' }] },
  }
  api.correcoes.set(atividadeId, doLote)
  const decidida = estado === 'aprovada' ? { decididaEm: '2026-10-05T15:00:00.000Z', decididaPor: QUEM_DECIDE } : {}
  api.entregas = [{ ...entregaDoLote(doLote, turmaId), ...decidida, discursivas: { objetivas: semObjetivas ? 0 : 2, pendentes: faltam } }]
  return { atividadeId, entregaId: doLote.entrega.id }
}

/** A leitura de cada discursiva do lote: uma resposta corrigida e aprovada da Camila e uma em branco, com o nome só quando o lote já foi revelado. */
function semearAsRespostas(api: AssistenteApiMock, atividadeId: string, numeros: readonly number[]): void {
  for (const numero of numeros) {
    const respostas: RespostasDiscursivasResponse['respostas'] = [
      { ref: REF_DA_CAMILA, ordem: 1, texto: 'Texto sintético da resposta.', emBranco: false, correcao: { niveis: [1], devolutiva: 'Explicou bem.', corrigidaEm: '2026-10-05T14:00:00.000Z', aprovada: true }, aluno: CAMILA },
      { ref: REF_EM_BRANCO, ordem: 2, texto: '', emBranco: true },
    ]
    api.discursivas.set(`${atividadeId}:${String(numero)}`, { cega: true, revelada: true, questao: QUESTAO_DISCURSIVA, respostas })
  }
}

test.describe('aprovar a correção com discursivas (14.0)', () => {
  test('"Faltam N" junto do botão desligado; corrigidas todas, o diálogo traz as contas e o foco volta ao botão', async ({ page, hasTouch }) => {
    const { api, atividadeId } = await entrarNaAprovacao(page, (simulada, turma) => comDiscursivas(simulada, turma, { pendentes: { '3': 2, '4': 1 } }).atividadeId)

    const barra = page.getByRole('group', { name: 'Aprovação do lote' })
    const aprovar = barra.getByRole('button', { name: 'Aprovar 28 correções' })
    await expect(barra.locator('[data-discursivas-que-faltam]')).toHaveText('Faltam 3 discursivas.', { timeout: SCREEN_TIMEOUT_MS })
    await expect(aprovar).toBeDisabled()
    await expect(aprovar).toHaveAccessibleDescription(/Faltam 3 discursivas\./)
    await expect(principal(page).getByRole('region', { name: 'Questões discursivas' })).toContainText('Questão 3 · Faltam 2 respostas')
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
    expect(await principal(page).innerText()).not.toMatch(VOCABULARIO_PROIBIDO)

    // A professora corrige o que faltava: o lote que a API devolve agora libera o botão, e a barra deixa de falar em discursiva.
    const lote = api.correcoes.get(atividadeId)
    if (lote === undefined) throw new Error('faltou o lote')
    api.correcoes.set(atividadeId, { ...lote, discursivasPendentes: { '3': 0, '4': 0 }, podeAprovar: true })
    await recarregar(page)
    await expect(aprovar).toBeEnabled({ timeout: SCREEN_TIMEOUT_MS })
    await expect(barra.locator('[data-discursivas-que-faltam]')).toHaveCount(0)

    // O diálogo diz o que a tela leu do servidor, e o teclado o fecha devolvendo o foco ao botão que o abriu.
    await activate(aprovar, hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Aprovar 28 correções' })
    await expect(dialogo).toContainText('Discursivas corrigidas')
    await expect(dialogo).toContainText('Discursivas em branco')
    await expect(dialogo).toContainText('Sim, todas sem o nome do aluno')
    await expect(dialogo).toContainText('Helena Discursiva')
    await expect(dialogo).toContainText('os níveis e a devolutiva que você escreveu chegam aos alunos da turma')
    expect(await larguraExcedenteDoDialogo(page)).toBe(0)
    if (!hasTouch) {
      await page.keyboard.press('Escape')
      await expect(dialogo).toBeHidden()
      await expect(aprovar).toBeFocused()
      await activate(aprovar, hasTouch)
    }
  })

  test('a falha que a tela não conhece diz que nada foi publicado: o lote segue pendente, e o botão de confirmar volta a servir', async ({ page, hasTouch }) => {
    const { api, atividadeId } = await entrarNaAprovacao(page, (simulada, turma) => comDiscursivas(simulada, turma, { pendentes: { '3': 0 } }).atividadeId)
    const aprovar = page.getByRole('group', { name: 'Aprovação do lote' }).getByRole('button', { name: 'Aprovar 28 correções' })
    await expect(aprovar).toBeEnabled({ timeout: SCREEN_TIMEOUT_MS })
    const segura = gate()
    api.trocar('aprovarLote', async () => {
      await segura.aberta
      return apiError(500, 'ERRO_INTERNO')
    })
    await activate(aprovar, hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Aprovar 28 correções' })
    await activate(dialogo.getByRole('button', { name: 'Aprovar 28 correções' }), hasTouch)
    // Com o pedido no ar (D56): nada aparece como aprovado antes da resposta, e o lote segue pendente.
    await expect(dialogo.getByRole('button', { name: 'Aprovando…' })).toBeDisabled()
    await expect(page.locator('[data-situacao-do-lote="pendente"]')).toBeVisible()
    await expect(page.locator('[data-situacao-do-lote="aprovada"]')).toHaveCount(0)
    await expect(page.getByRole('group', { name: 'Aprovação do lote' })).toBeAttached()
    await expect(page.getByText('Validação registrada')).toHaveCount(0)
    segura.abrir()
    await expect(dialogo).toContainText('Não foi possível aprovar. Nada foi publicado. Tente de novo em instantes.', { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.locator('[data-situacao-do-lote="pendente"]')).toBeVisible()
    expect(api.correcoes.get(atividadeId)?.entrega.estado).toBe('pendente')
    await expect(dialogo.getByRole('button', { name: 'Aprovar 28 correções' })).toBeEnabled()
  })

  test('a redação, sem objetiva: nenhum "0 de 0", nenhum resumo de acerto, nenhuma assinatura nem selo de IA; a correção é da professora', async ({ page, hasTouch }) => {
    await entrarNaAprovacao(page, (simulada, turma) => comDiscursivas(simulada, turma, { pendentes: { '1': 0 }, semObjetivas: true }).atividadeId)
    await expect(page.getByRole('heading', { level: 1, name: 'Revisar a correção' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    const barra = page.getByRole('group', { name: 'Aprovação do lote' })
    await expect(barra.getByRole('button', { name: 'Aprovar 12 correções' })).toBeEnabled({ timeout: SCREEN_TIMEOUT_MS })
    const texto = await principal(page).innerText()
    expect(texto).not.toContain('0 de 0')
    expect(texto).not.toContain('Acerto médio')
    expect(texto).not.toContain('Assistente · correção de objetiva')
    expect(texto).not.toMatch(VOCABULARIO_PROIBIDO)
    await expect(principal(page)).toContainText('Você corrigiu as discursivas, resposta por resposta.')
    await expect(principal(page).locator('[data-selo-ia]')).toHaveCount(0)
    await expect(page.getByRole('tab')).toHaveCount(0)
    expect(texto).not.toContain('Destaques abertos')
    // A tela Aprovar é um documento que rola (desde a 11.5), então a página não "não rola": o que se mede é a barra presa à janela, com o botão à vista, a 1366 × 768 e a 360 px.
    const caixa = await barra.getByRole('button', { name: /^Aprovar/ }).boundingBox()
    expect((caixa?.y ?? -1) + (caixa?.height ?? 0), 'o botão de aprovar está dentro da janela').toBeLessThanOrEqual(page.viewportSize()?.height ?? 0)
    expect(caixa?.height ?? 0, 'alvo de toque').toBeGreaterThanOrEqual(44)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
    await activate(barra.getByRole('button', { name: /^Aprovar/ }), hasTouch)
    const dialogo = page.getByRole('alertdialog')
    await expect(dialogo).toContainText('Os níveis e a devolutiva que você escreveu chegam aos alunos da turma.')
    await expect(dialogo).not.toContainText('diagnóstico por habilidade')
    await expect(dialogo).not.toContainText('0 de 0')
  })

  test('"Rever correção": a confirmação antes de qualquer pedido, o foco de volta ao botão, e só então a reabertura; a lista relida depois já é a do lote pendente (recomeço 4)', async ({ page, hasTouch }) => {
    const { api, atividadeId } = await entrarNaAprovacao(page, (simulada, turma) => {
      const { atividadeId } = comDiscursivas(simulada, turma, { pendentes: { '3': 0 }, estado: 'aprovada' })
      semearAsRespostas(simulada, atividadeId, [3])
      return atividadeId
    })
    // A reabertura, como a API: a resposta volta a esperar, e o lote substituto nasce pendente com uma discursiva por corrigir.
    api.trocar('corrigirDiscursiva', ({ corpo }) => {
      const lote = api.correcoes.get(atividadeId)
      if (lote === undefined) return apiError(404, 'NAO_ENCONTRADO')
      const reaberto: CorrecaoDoLoteResponse = { ...lote, entrega: { ...lote.entrega, estado: 'pendente' }, discursivasPendentes: { '3': 1 }, podeAprovar: false }
      api.correcoes.set(atividadeId, reaberto)
      api.entregas = [{ ...entregaDoLote(reaberto, api.entregas[0]?.turmaId ?? ''), discursivas: { objetivas: 2, pendentes: 1 } }]
      expect((corpo as { reabrir?: boolean }).reabrir).toBe(true)
      return { status: 200, corpo: { ref: REF_DA_CAMILA, correcao: { niveis: [1], devolutiva: 'Explicou bem.', corrigidaEm: '2026-10-05T14:00:00.000Z', aprovada: false }, aluno: CAMILA } }
    })
    const areaDeRever = principal(page).getByRole('region', { name: 'Rever correção' })
    await expect(areaDeRever).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByRole('group', { name: 'Aprovação do lote' })).toHaveCount(0)
    // A lista da questão só é lida quando a professora a abre.
    expect(api.pedidosEm(/respostas$/)).toHaveLength(0)
    await activate(areaDeRever.getByRole('button', { name: /Questão 3/ }), hasTouch)
    const rever = areaDeRever.getByRole('button', { name: 'Rever correção de Camila Discursiva Sintética, questão 3' })
    await expect(rever).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    expect((await rever.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
    await expect(areaDeRever.getByRole('button', { name: 'Rever correção de Resposta 2, questão 3' })).toBeVisible()
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])

    await activate(rever, hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Rever correção' })
    await expect(dialogo).toContainText('Camila Discursiva Sintética')
    await expect(dialogo).toContainText('Segue lendo a versão anterior até você aprovar de novo')
    await expect(dialogo).toContainText('Volta a esperar a sua aprovação')
    expect(api.pedidosEm(/respostas\/[0-9a-f]{32}$/)).toHaveLength(0)
    if (!hasTouch) {
      await page.keyboard.press('Escape')
      await expect(dialogo).toBeHidden()
      await expect(rever).toBeFocused()
      expect(api.pedidosEm(/respostas\/[0-9a-f]{32}$/)).toHaveLength(0)
      await activate(rever, hasTouch)
    }
    await activate(dialogo.getByRole('button', { name: 'Reabrir a correção' }), hasTouch)
    await expect(dialogo).toBeHidden({ timeout: SCREEN_TIMEOUT_MS })
    expect(api.pedidosEm(/respostas\/[0-9a-f]{32}$/)).toHaveLength(1)
    // O lote relido é o pendente: a seção de rever sai, a barra volta com "Falta 1 discursiva", e o aviso diz o que acontece com o aluno.
    await expect(page.getByRole('group', { name: 'Aprovação do lote' }).locator('[data-discursivas-que-faltam]')).toHaveText('Falta 1 discursiva.', { timeout: SCREEN_TIMEOUT_MS })
    await expect(areaDeRever).toHaveCount(0)
    await expect(principal(page).getByRole('status').filter({ hasText: 'Correção reaberta. O aluno segue lendo a versão anterior' })).toBeVisible()
  })

  test('recomeço (1): a outra professora, na mesma aba, não encontra a correção nem os nomes da primeira', async ({ page, hasTouch }) => {
    const { api, professora, atividadeId } = await entrarNaAprovacao(page, (simulada, turma) => {
      const { atividadeId } = comDiscursivas(simulada, turma, { pendentes: { '3': 0 }, estado: 'aprovada' })
      semearAsRespostas(simulada, atividadeId, [3])
      return atividadeId
    })
    const areaDeRever = principal(page).getByRole('region', { name: 'Rever correção' })
    await activate(areaDeRever.getByRole('button', { name: /Questão 3/ }), hasTouch)
    await expect(areaDeRever.getByRole('button', { name: 'Rever correção de Camila Discursiva Sintética, questão 3' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })

    const segunda = await criarProfessoraNaEscola(professora)
    await abrirNavegacao(page, hasTouch)
    await activate(lateral(page).getByRole('button', { name: 'Sair' }), hasTouch)
    await expect(page).toHaveURL(/\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
    api.correcoes.delete(atividadeId)
    api.discursivas.clear()
    await entrarPorEmail(page, segunda, hasTouch)
    await esperarNovaConversa(page, segunda.nome)
    await irPara(page, `/professor/aprovar/${atividadeId}`)
    await expect(page.getByText('Esta correção não está disponível')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(page.locator('body')).not.toContainText(CAMILA.nome)
    const cache = JSON.stringify(await queryCache(page))
    for (const rastro of [CAMILA.nome, CAMILA.id, REF_DA_CAMILA]) expect(cache).not.toContain(rastro)
  })

  test('recomeço (2): o mesmo endereço colado de novo abre o lote sem diálogo aberto e com as questões recolhidas', async ({ page, hasTouch }) => {
    const { api, professora, atividadeId } = await entrarNaAprovacao(page, (simulada, turma) => {
      const { atividadeId } = comDiscursivas(simulada, turma, { pendentes: { '3': 0 }, estado: 'aprovada' })
      semearAsRespostas(simulada, atividadeId, [3])
      return atividadeId
    })
    const areaDeRever = principal(page).getByRole('region', { name: 'Rever correção' })
    await activate(areaDeRever.getByRole('button', { name: /Questão 3/ }), hasTouch)
    await activate(areaDeRever.getByRole('button', { name: 'Rever correção de Camila Discursiva Sintética, questão 3' }), hasTouch)
    await expect(page.getByRole('alertdialog', { name: 'Rever correção' })).toBeVisible()
    await irPara(page, '/professor/nova-conversa')
    await esperarNovaConversa(page, professora.nome)
    await irPara(page, `/professor/aprovar/${atividadeId}`)
    await expect(principal(page).getByRole('region', { name: 'Rever correção' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await expect(principal(page).getByRole('button', { name: /Questão 3/ })).toHaveAttribute('aria-expanded', 'false')
    expect(api.pedidosEm(/respostas\/[0-9a-f]{32}$/)).toHaveLength(0)
  })

  test('recomeço (3): a aprovação atrasada, depois de a professora sair da tela, não a leva a lugar nenhum e sai uma vez só', async ({ page, hasTouch }) => {
    const segura = gate()
    const { api, professora } = await entrarNaAprovacao(page, (simulada, turma) => comDiscursivas(simulada, turma, { pendentes: { '3': 0 } }).atividadeId)
    api.trocar('aprovarLote', async (pedido) => {
      await segura.aberta
      return api.responder('aprovarLote', pedido)
    })
    const aprovar = page.getByRole('group', { name: 'Aprovação do lote' }).getByRole('button', { name: 'Aprovar 28 correções' })
    await expect(aprovar).toBeEnabled({ timeout: SCREEN_TIMEOUT_MS })
    await activate(aprovar, hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Aprovar 28 correções' })
    await activate(dialogo.getByRole('button', { name: 'Aprovar 28 correções' }), hasTouch)
    await expect(dialogo.getByRole('button', { name: 'Aprovando…' })).toBeDisabled()
    await irPara(page, '/professor/nova-conversa')
    await esperarNovaConversa(page, professora.nome)
    const respondeu = page.waitForResponse((resposta) => new URL(resposta.url()).pathname.endsWith('/aprovar-lote'))
    segura.abrir()
    await respondeu
    await expect(page).toHaveURL(/\/professor\/nova-conversa$/)
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    expect(api.pedidosEm(/aprovar-lote$/)).toHaveLength(1)
  })
})
