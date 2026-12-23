import { randomUUID } from 'node:crypto'
import { gate, mensagemDela, mockAssistenteApi, propostaDeAtividade } from './support/assistente.ts'
import { entrarPelaApi, escolherNoSeletor, nomeNoSeletor, SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { soltarEEsperarO202Lido } from './support/o-202-lido.ts'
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
})
