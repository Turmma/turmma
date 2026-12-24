import { randomUUID } from 'node:crypto'
import { gate, mensagemDela, mockAssistenteApi, propostaDeAtividade } from './support/assistente.ts'
import { entrarPelaApi, escolherNoSeletor, nomeNoSeletor, SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { soltarEEsperarO202Lido } from './support/o-202-lido.ts'
import { ALVO_DE_TOQUE_PRINCIPAL_PX, horizontalOverflow } from './support/checks.ts'
import { conferirATela, enviarPedido } from './support/professor/conversa.ts'
import { preencherTemaDaAtividade } from './support/professor-flow.ts'
import { activate, entrar, irPara, SCREEN_TIMEOUT_MS } from './support/professor/scenario.ts'
import { expect, loadUnthrottled, test } from './support/profiles.ts'
import { confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarEquipeComSenha, criarUsuarioEmOutraEscola } from './support/seed.ts'

/** A geração do cartão é de uma conversa só (chat-e-ferramentas-professor, 14.0). Separado de `professor-conversa.spec.ts` pelo tamanho. */
test.describe('a geração do cartão é de cada conversa (chat-e-ferramentas-professor, 14.0)', () => {
  test('a mesma ferramenta gerando numa conversa e aberta em outra: a outra mostra o formulário, e a primeira guarda o "Gerando…"', async ({ page, hasTouch }) => {
    test.slow()
    const { api, turmaId, disciplinaId } = await loadUnthrottled(page, () => entrar(page, hasTouch))
    const outra = randomUUID()
    api.conversa = [mensagemDela('atividade na primeira', turmaId, disciplinaId), propostaDeAtividade(turmaId, disciplinaId)]
    api.outrasConversas.set(outra, [mensagemDela('atividade na segunda', turmaId, disciplinaId), propostaDeAtividade(turmaId, disciplinaId)])
    const cartao = page.locator('[data-cartao-de-ferramenta="atividade_objetiva"]')
    const gerando = cartao.getByRole('status').filter({ hasText: 'Gerando' })
    const abrirEGerar = async (conversaId: string) => {
      await irPara(page, `/professor/conversa/${conversaId}`)
      await activate(page.getByRole('button', { name: /^Usar a ferramenta Atividade/ }), hasTouch)
      await expect(cartao.getByRole('button', { name: 'Gerar atividade' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
      await expect(gerando).toHaveCount(0)
      await activate(cartao.getByRole('button', { name: 'Gerar atividade' }), hasTouch)
      await expect(gerando).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    }
    await abrirEGerar(api.conversaId)
    await abrirEGerar(outra)
    await expect.poll(() => api.pedidosEm(/gerar$/).length).toBe(2)
    expect(api.pedidosEm(/gerar$/).map((pedido) => (pedido.corpo as Record<string, unknown>)['conversaId'])).toEqual([api.conversaId, outra])

    await irPara(page, `/professor/conversa/${api.conversaId}`)
    await expect(gerando).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(cartao.getByRole('button', { name: 'Gerar atividade' })).toHaveCount(0)
    // E a página Ferramentas tem a geração dela: nenhuma das duas aparece lá.
    await irPara(page, '/professor/ferramentas/atividade_objetiva')
    await expect(cartao.getByRole('button', { name: 'Gerar atividade' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(gerando).toHaveCount(0)
  })

  test('recomeço da geração: trocar de escola leva o "Gerando…" embora, e o `202` atrasado do cartão da primeira não chega à segunda', async ({ page, hasTouch }) => {
    const api = await mockAssistenteApi(page)
    const emA = await criarEquipeComSenha()
    const alocacaoA = await criarAlocacaoDoProfessor(emA.escolaId, emA.usuarioId, ['Química'])
    await confirmarVinculosNoBanco(emA.escolaId, alocacaoA.vinculoIds)
    const emB = await criarUsuarioEmOutraEscola(emA.contaId)
    const alocacaoB = await criarAlocacaoDoProfessor(emB.escolaId, emB.usuarioId, ['Química'])
    await confirmarVinculosNoBanco(emB.escolaId, alocacaoB.vinculoIds)
    api.conversa = [mensagemDela('monta uma atividade', alocacaoA.turmaId, randomUUID()), propostaDeAtividade(alocacaoA.turmaId, randomUUID())]
    const usar = page.getByRole('button', { name: /^Usar a ferramenta Atividade/ })
    const cartao = page.locator('[data-cartao-de-ferramenta="atividade_objetiva"]')
    const endereco = `/professor/conversa/${api.conversaId}`
    const segura = gate()
    api.trocar('gerar', async () => {
      await segura.aberta
      return { status: 202, corpo: { execucaoId: randomUUID() } }
    })

    await loadUnthrottled(page, async () => {
      await entrarPelaApi(page, emA, endereco, emA.usuarioId)
      await expect(usar).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    })
    await activate(usar, hasTouch)
    await cartao.getByLabel('Turma e disciplina').selectOption({ index: 1 })
    await activate(cartao.getByRole('button', { name: 'Gerar atividade' }), hasTouch)
    await expect.poll(() => api.pedidosEm(/gerar$/).length).toBe(1)

    api.conversa = [mensagemDela('monta uma atividade', alocacaoB.turmaId, randomUUID()), propostaDeAtividade(alocacaoB.turmaId, randomUUID())]
    await escolherNoSeletor(page, nomeNoSeletor(emB, 'professor'), hasTouch)
    await expect(page).toHaveURL(/\/professor\/nova-conversa$/, { timeout: SIGN_IN_TIMEOUT_MS })
    await soltarEEsperarO202Lido(page, segura.abrir, '/gerar')
    // A conversa simulada responde o mesmo id nas duas escolas: o cartão da primeira não está nela, e o que abre agora começa no formulário.
    await irPara(page, endereco)
    await activate(usar, hasTouch)
    await expect(cartao.getByRole('button', { name: 'Gerar atividade' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(cartao.getByRole('status').filter({ hasText: 'Gerando' })).toHaveCount(0)
    expect(api.consultasDeExecucao).toHaveLength(0)
  })

  test('o `202` com o cartão gerando em `/conversa`: a tela fica, o foco também, e a linha leva à conversa do pedido (15.0)', async ({ page, hasTouch }) => {
    const { api } = await loadUnthrottled(page, () => entrar(page, hasTouch))
    const envio = gate()
    api.trocar('mensagens', async (entrada) => {
      await envio.aberta
      return api.responder('mensagens', entrada)
    })
    const cartao = page.locator('[data-cartao-de-ferramenta="atividade_objetiva"]')
    const gerando = cartao.getByRole('status').filter({ hasText: 'Gerando' })
    await enviarPedido(page, 'o que é reagente limitante?', hasTouch)
    await expect(page).toHaveURL(/\/professor\/conversa$/)
    await irPara(page, '/professor/nova-conversa')
    await activate(page.getByRole('group', { name: 'Atalhos de ferramenta' }).getByRole('button', { name: 'Atividade' }), hasTouch)
    await preencherTemaDaAtividade(cartao)
    await activate(cartao.getByRole('button', { name: 'Gerar atividade' }), hasTouch)
    await expect(gerando).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect.poll(() => api.pedidosEm(/gerar$/).length).toBe(1)
    const doCartao = api.ultimaExecucao()
    await page.evaluate(() => document.activeElement?.setAttribute('data-foco-antes', ''))

    envio.abrir()
    const linha = page.getByText('O pedido que você enviou abriu uma conversa, e a resposta aparece nela.')
    await expect(linha).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(page).toHaveURL(/\/professor\/conversa$/)
    await expect(gerando).toBeVisible()
    await expect(page.locator('[data-foco-antes]')).toBeFocused()
    await expect(page.locator('[data-pensando]')).toHaveCount(0)
    const link = page.getByRole('link', { name: 'Abrir a conversa do pedido' })
    expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    const semRolarDeLadoA360 = async () => {
      const largura = page.viewportSize()
      await page.setViewportSize({ width: 360, height: 800 })
      expect(await horizontalOverflow(page)).toBe(0)
      if (largura !== null) await page.setViewportSize(largura)
    }
    await conferirATela(page, 0)
    await semRolarDeLadoA360()

    // Com a geração em falha, a ação cheia é uma só, a do formulário: o link da linha não disputa com ela.
    api.falhar(doCartao, 'IA_INDISPONIVEL')
    await expect(cartao.getByRole('button', { name: 'Tentar de novo' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(linha).toBeVisible()
    await conferirATela(page, 1)
    await semRolarDeLadoA360()

    await activate(link, hasTouch)
    await expect(page).toHaveURL(new RegExp(`/professor/conversa/${api.conversaId}$`))
    await expect(linha).toHaveCount(0)
    await expect(cartao).toHaveCount(0)
  })
})
