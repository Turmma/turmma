import { randomUUID } from 'node:crypto'
import type { Locator, Page } from '@playwright/test'
import { MENSAGENS_DE_ERRO } from '../packages/shared/src/errors/messages.ts'
import { atividadeSintetica, apiError, mensagemDela, gate, mockAssistenteApi, propostaDeAtividade, propostaDeRubrica, respostaComPagina, TITULO_DO_MATERIAL } from './support/assistente.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { entrarPelaApi, escolherNoSeletor, nomeNoSeletor, SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { caixa } from './support/professor-flow.ts'
import { activate, entrar, irPara, SCREEN_TIMEOUT_MS, recarregar, selosDeIA, UUID, VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { ALVO_DE_TOQUE_PRINCIPAL_PX, horizontalOverflow, seriousViolations } from './support/checks.ts'
import { expect, loadUnthrottled, test } from './support/profiles.ts'
import { suspenderFuncaoPelaTurmma, suspenderFuncaoPorOutraPessoa } from './support/governanca.ts'
import { confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarEquipeComSenha, criarUsuarioEmOutraEscola } from './support/seed.ts'

/**
 * A conversa com o Assistente (11.3, A2, pacote W), com a pergunta da D18. Separado de `professor-assistente.spec.ts` pela 2.5.
 */

async function enviarPedido(page: Page, texto: string, hasTouch: boolean): Promise<void> {
  await caixa(page).fill(texto)
  await activate(page.getByRole('button', { name: 'Enviar' }), hasTouch)
}

/** A largura e a altura, em pixels inteiros, para comparar duas opções. */
async function medida(alvo: Locator): Promise<readonly [largura: number, altura: number]> {
  const moldura = await alvo.boundingBox()
  return [Math.round(moldura?.width ?? 0), Math.round(moldura?.height ?? 0)]
}

test.describe('a conversa (11.3)', () => {
  test('o pedido aparece na hora, o Assistente pensa, pergunta se ela quer a ferramenta com duas opções do mesmo tamanho, abre o cartão preenchido, gera e responde com a página citada', async ({ page, hasTouch }) => {
    // Entrada, troca de tela e recarga com a CPU ×4 e a rede lenta do perfil: o teste percorre vários estados da mesma tela.
    test.slow()
    const { api, turmaId, disciplinaId } = await entrar(page, hasTouch)
    await irPara(page, '/professor/nova-conversa')
    await expect(caixa(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })

    const pedido = 'monta uma atividade de estequiometria, dez questões'
    await enviarPedido(page, pedido, hasTouch)
    // Enviando e pensando: o pedido dela na tela, a caixa limpa e a assinatura da IA com o texto de quem está preparando.
    await expect(page).toHaveURL(/\/professor\/conversa$/)
    const conversa = page.getByRole('log', { name: 'Conversa com o Assistente de ensino' })
    await expect(conversa.getByText(pedido)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(conversa.locator('[data-pensando]')).toContainText('Assistente de ensino')
    await expect(selosDeIA(conversa.locator('[data-pensando]'))).toHaveCount(1)
    await expect(caixa(page)).toHaveValue('')
    // O enviar da Home saiu da tela com ela: o foco chega na caixa da conversa, e não no `body`.
    await expect(caixa(page)).toBeFocused()
    // A caixa presa embaixo, com a frase de IA depois dela, e 24 px entre a frase e o pé da barra (telas do professor, 4.1).
    const barra = page.getByRole('group', { name: 'Novo pedido' })
    const [caixaDaBarra, caixaDoCampo, caixaDaFrase] = await Promise.all([barra.boundingBox(), caixa(page).boundingBox(), barra.getByText('O Assistente é uma IA e pode errar').boundingBox()])
    expect(caixaDaFrase?.y ?? 0).toBeGreaterThanOrEqual((caixaDoCampo?.y ?? Infinity) + (caixaDoCampo?.height ?? 0))
    expect(Math.round((caixaDaBarra?.y ?? 0) + (caixaDaBarra?.height ?? 0) - ((caixaDaFrase?.y ?? 0) + (caixaDaFrase?.height ?? 0)))).toBe(24)
    await expect(barra.getByText('Nada chega à turma sem você aprovar')).toBeVisible()
    // O pedido saiu uma vez, com a chave do envio, o texto e a turma; nada de escola nem de pessoa.
    await expect.poll(() => api.pedidosEm(/mensagens$/).length).toBe(1)
    const enviado = api.pedidosEm(/mensagens$/)[0]?.corpo as Record<string, unknown>
    expect(Object.keys(enviado).sort()).toEqual(['chaveEnvio', 'disciplinaId', 'texto', 'turmaId'])
    expect(enviado).toMatchObject({ texto: pedido, turmaId, disciplinaId })
    expect(enviado['chaveEnvio']).toMatch(UUID)

    // A execução conclui com a proposta de ferramenta: a pergunta da D18.
    const proposta = propostaDeAtividade(turmaId, disciplinaId)
    api.conversa = [mensagemDela(pedido, turmaId, disciplinaId), proposta]
    // A releitura da conversa demora: enquanto ela não volta, a resposta que a execução trouxe aparece **depois** do
    // pedido, e não acima dele.
    const releitura = gate()
    api.trocar('conversa', async (lido) => {
      await releitura.aberta
      return api.responder('conversa', lido)
    })
    api.concluir(api.ultimaExecucao(), { tipo: 'mensagem', mensagem: proposta })
    const escolha = conversa.getByRole('group', { name: proposta.texto })
    await expect(escolha).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(conversa.locator('article')).toHaveText([new RegExp(`^Você: ${pedido}$`), /Posso fazer isso com a ferramenta Atividade/])
    releitura.abrir()
    api.trocar('conversa')
    await expect(conversa.locator('[data-pensando]')).toHaveCount(0)
    // O pedido não aparece duas vezes quando a conversa lida o traz.
    await expect(conversa.getByText(pedido)).toHaveCount(1)
    const opcoes = escolha.getByRole('button')
    await expect(opcoes).toHaveText([/^Usar a ferramenta Atividade/, /^Só conversar/])
    // Duas opções do mesmo peso (D59): mesmo tamanho e mesmo desenho, e nenhuma com o foco.
    const [usar, soConversar] = await Promise.all([opcoes.nth(0).boundingBox(), opcoes.nth(1).boundingBox()])
    expect(Math.round(usar?.width ?? 0)).toBe(Math.round(soConversar?.width ?? -1))
    expect(Math.round(usar?.height ?? 0)).toBe(Math.round(soConversar?.height ?? -1))
    const desenho = (alvo: Locator) => alvo.evaluate((elemento) => [getComputedStyle(elemento).backgroundColor, getComputedStyle(elemento).color, getComputedStyle(elemento).borderTopColor, getComputedStyle(elemento).fontWeight])
    expect(await desenho(opcoes.nth(0))).toEqual(await desenho(opcoes.nth(1)))
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
    // A consulta da execução parou quando ela concluiu.
    const consultas = api.consultasDeExecucao.length
    await page.waitForTimeout(2_500)
    expect(api.consultasDeExecucao.length).toBe(consultas)

    // Com o sim, o cartão da ferramenta abre dentro da conversa, com o que o Assistente entendeu.
    await activate(opcoes.nth(0), hasTouch)
    await expect(conversa.getByText('Você escolheu:')).toContainText('Usar a ferramenta Atividade')
    const cartao = page.locator('[data-cartao-de-ferramenta="atividade_objetiva"]')
    await expect(cartao.getByLabel('Tema')).toHaveValue('Estequiometria')
    // A opção escolhida saiu da tela: o foco vai para o cartão que abriu.
    const regiao = page.getByRole('region', { name: 'Ferramenta Atividade' })
    await expect(regiao).toBeFocused()
    // O cabeçalho do cartão: o ícone ilustrado de 32 px e o nome, na borda de 2 px (telas do professor, 4.2).
    const icone = regiao.locator('[data-icone-de-ferramenta="atividade_objetiva"]')
    await expect(icone).toBeVisible()
    const caixaDoIcone = await icone.boundingBox()
    expect([Math.round(caixaDoIcone?.width ?? 0), Math.round(caixaDoIcone?.height ?? 0)]).toEqual([32, 32])
    await expect(regiao.getByRole('heading', { level: 2, name: 'Atividade' })).toBeVisible()
    expect(await regiao.evaluate((elemento) => getComputedStyle(elemento).borderTopWidth)).toBe('2px')
    // E na cor do token `borda`, a mesma da linha "Você escolheu:" que a pergunta deixou (`border-2 border-borda`).
    const corDaBorda = (alvo: Locator) => alvo.evaluate((elemento) => getComputedStyle(elemento).borderTopColor)
    expect(await corDaBorda(regiao)).toBe(await corDaBorda(conversa.locator('[data-escolha="feita"]')))
    await expect(cartao.getByLabel('Questões')).toHaveValue('10')
    await expect(cartao.getByLabel('Turma e disciplina')).toHaveValue(`${turmaId}:${disciplinaId}`)
    // Com o cartão aberto, a ação da tela é a dele: a caixa de pedido espera.
    await expect(caixa(page)).toBeDisabled()
    await cartao.getByLabel('Questões').fill('2')
    await activate(cartao.getByRole('button', { name: 'Gerar atividade' }), hasTouch)
    await expect(cartao.getByRole('status').filter({ hasText: 'Gerando' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    // O botão de gerar deu lugar ao pedido recolhido: o foco fica dentro do cartão.
    expect(await page.evaluate(() => document.activeElement?.closest('[data-motor]') !== null && document.activeElement !== document.body)).toBe(true)
    await expect.poll(() => api.pedidosEm(/gerar$/).length).toBe(1)
    const gerar = api.pedidosEm(/gerar$/)[0]
    expect(gerar?.caminho).toBe('/v1/ferramentas/atividade_objetiva/gerar')
    expect(gerar?.corpo).toMatchObject({ turmaId, disciplinaId, tema: 'Estequiometria', quantidade: 2 })

    // A geração conclui: a resposta com a assinatura, a página de cada questão, as fontes e as ações à vista.
    const artefato = atividadeSintetica(turmaId, disciplinaId)
    api.artefatos = [artefato]
    api.concluir(api.ultimaExecucao(), { tipo: 'artefato', artefatoId: artefato.id, entregaId: null })
    await expect(cartao.getByText(artefato.titulo)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    // A troca de "Gerando…" pelo resultado é anunciada a quem não vê a tela.
    await expect(cartao.locator('[data-anuncio-do-resultado]')).toHaveText('Atividade: geração concluída. O resultado está logo abaixo do pedido.')
    await expect(cartao.getByText('Assistente · conversa e ferramentas')).toBeVisible()
    await expect(selosDeIA(cartao)).toHaveCount(1)
    await expect(cartao.getByRole('button', { name: `Fonte: ${TITULO_DO_MATERIAL}, p. 142` })).toBeVisible()
    await expect(cartao.getByText(`Fontes (2): ${TITULO_DO_MATERIAL}, p. 142 · p. 145`)).toBeVisible()
    await expect(cartao.getByRole('link', { name: 'Abrir o artefato' })).toBeVisible()
    await expect(cartao.getByRole('button', { name: 'Exportar em PDF' })).toBeVisible()
    // Toda saída de IA da tela leva o selo: a proposta e o que a ferramenta gerou.
    await expect(selosDeIA(page.getByRole('main'))).toHaveCount(2)
    await expect(page.getByText(/Seu time/)).toHaveCount(0)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await seriousViolations(page)).toEqual([])
    await activate(cartao.getByRole('link', { name: 'Abrir o artefato' }), hasTouch)
    await expect(page).toHaveURL(new RegExp(`/professor/artefatos/${artefato.id}$`))
  })

  test('"Ver mensagens anteriores" traz as antigas, em ordem, sem jogar a tela para o fim da conversa', async ({ page, hasTouch }) => {
    test.slow()
    const { api, turmaId, disciplinaId } = await entrar(page, hasTouch)
    const troca = (numero: number, quando: string) => [mensagemDela(`pergunta ${quando} ${String(numero)}`, turmaId, disciplinaId), respostaComPagina(`Resposta ${quando} ${String(numero)}, com algumas linhas de texto para a conversa ficar mais alta que a janela.`)]
    api.conversaAnterior = [1, 2, 3, 4, 5, 6].flatMap((numero) => troca(numero, 'antiga'))
    api.conversa = [1, 2, 3, 4, 5, 6].flatMap((numero) => troca(numero, 'recente'))
    await irPara(page, '/professor/conversa')
    const conversa = page.getByRole('log')
    const ultima = conversa.getByText('Resposta recente 6,')
    // A conversa abre no fim: a última mensagem à vista.
    await expect(ultima).toBeInViewport({ timeout: SCREEN_TIMEOUT_MS })
    await expect(conversa.getByText('Você: pergunta antiga 1')).toHaveCount(0)

    const anteriores = page.getByRole('button', { name: 'Ver mensagens anteriores' })
    await anteriores.scrollIntoViewIfNeeded()
    await expect(ultima).not.toBeInViewport()
    await activate(anteriores, hasTouch)
    await expect(conversa.getByText('Você: pergunta antiga 1')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(anteriores).toHaveCount(0)
    // Ela foi ler o começo: a tela fica onde ela está, e não volta para o fim.
    await page.evaluate(() => new Promise<void>((pronto) => requestAnimationFrame(() => requestAnimationFrame(() => pronto()))))
    await expect(ultima).not.toBeInViewport()
    // As antigas vêm antes das recentes, cada pergunta antes da resposta dela.
    const falas = await conversa.locator('article').allInnerTexts()
    expect(falas).toHaveLength(24)
    expect(falas[0]).toContain('pergunta antiga 1')
    expect(falas[1]).toContain('Resposta antiga 1,')
    expect(falas[12]).toContain('pergunta recente 1')
    expect(falas[23]).toContain('Resposta recente 6,')
    expect(await horizontalOverflow(page)).toBe(0)
  })

  test('os quatro estados da conversa; a resposta com chip de página e fontes; a falha vira aviso com "Tentar de novo", nunca código; a função suspensa vira aviso que explica', async ({ page, hasTouch }) => {
    // Entrada, troca de tela e recarga com a CPU ×4 e a rede lenta do perfil: o teste percorre vários estados da mesma tela.
    test.slow()
    const { api, turmaId, disciplinaId } = await entrar(page, hasTouch)

    // Carregando e erro.
    const segura = gate()
    api.trocar('conversa', async () => {
      await segura.aberta
      return apiError(503, 'INDISPONIVEL_TENTE_DE_NOVO')
    })
    await irPara(page, '/professor/conversa')
    await expect(page.getByText('Carregando a conversa…')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    segura.abrir()
    await expect(page.getByRole('main').getByRole('alert')).toHaveText(MENSAGENS_DE_ERRO.INDISPONIVEL_TENTE_DE_NOVO, { timeout: SCREEN_TIMEOUT_MS })
    // Vazio: o convite para pedir.
    api.trocar('conversa')
    await activate(page.getByRole('button', { name: 'Tentar de novo' }), hasTouch)
    await expect(page.getByText('Nenhuma conversa ainda')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    expect(await seriousViolations(page)).toEqual([])

    // A execução falha: aviso dentro da conversa, com "Tentar de novo", e nenhum código na tela.
    // O 13º pedido do minuto: a API recusa com 429, e a tela diz com calma que é só esperar, sem alarme e sem código.
    api.trocar('mensagens', () => apiError(429, 'LIMITE_EXCEDIDO'))
    await enviarPedido(page, 'o que é reagente limitante?', hasTouch)
    const limite = page.locator('[data-limite-de-pedidos]')
    await expect(limite).toContainText('Você fez muitos pedidos ao Assistente em pouco tempo.', { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0)
    await expect(page.getByRole('main')).not.toContainText('LIMITE_EXCEDIDO')
    await expect(page.getByRole('log').getByText('o que é reagente limitante?')).toBeVisible()
    // "Pedir de novo" manda o mesmo pedido com a mesma chave: o recusado não chegou a virar execução.
    api.trocar('mensagens')
    await activate(limite.getByRole('button', { name: 'Pedir de novo' }), hasTouch)
    await expect.poll(() => api.pedidosEm(/mensagens$/).length).toBe(2)
    const [recusado, repetido] = api.pedidosEm(/mensagens$/).map((pedido) => pedido.corpo as { texto: string; chaveEnvio: string })
    expect(repetido).toEqual(recusado)
    await expect(limite).toHaveCount(0)

    api.falhar(api.ultimaExecucao(), 'IA_INDISPONIVEL')
    const aviso = page.locator('[data-aviso-fila="falha"]')
    await expect(aviso).toContainText('Não foi possível responder agora.', { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByRole('main')).not.toContainText('IA_INDISPONIVEL')
    await expect(page.getByRole('log').getByText('o que é reagente limitante?')).toBeVisible()
    // "Tentar de novo" manda o mesmo pedido com chave nova: a antiga devolveria a execução que falhou.
    await activate(aviso.getByRole('button', { name: 'Tentar de novo' }), hasTouch)
    await expect.poll(() => api.pedidosEm(/mensagens$/).length).toBe(3)
    const [, primeiro, segundo] = api.pedidosEm(/mensagens$/).map((pedido) => pedido.corpo as { texto: string; chaveEnvio: string })
    expect(segundo?.texto).toBe(primeiro?.texto)
    expect(segundo?.chaveEnvio).not.toBe(primeiro?.chaveEnvio)

    // A execução cortada no limite (agentes, 11.0): a mensagem do catálogo dentro da conversa, sem o código, sem o aviso da fila e sem "Tentar de novo"; quem quer tentar escreve outro pedido.
    api.falhar(api.ultimaExecucao(), 'LIMITE_DA_EXECUCAO')
    const corte = page.getByRole('log').locator('[data-falha-do-pedido]')
    await expect(corte).toHaveText('Não deu para terminar este pedido. Tente de novo, com um pedido menor.', { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByRole('main')).not.toContainText('LIMITE_DA_EXECUCAO')
    await expect(page.locator('[data-aviso-fila]')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Tentar de novo' })).toHaveCount(0)
    await enviarPedido(page, 'o que é reagente limitante?', hasTouch)
    await expect.poll(() => api.pedidosEm(/mensagens$/).length).toBe(4)
    await expect(corte).toHaveCount(0)

    // Com dado: a resposta em texto, com a assinatura, o chip de página e as fontes.
    const resposta = respostaComPagina('O reagente limitante é o que acaba primeiro.\n<b>Ele</b> determina quanto produto se forma.')
    api.conversa = [mensagemDela('o que é reagente limitante?', turmaId, disciplinaId), resposta]
    api.concluir(api.ultimaExecucao(), { tipo: 'mensagem', mensagem: resposta })
    const conversa = page.getByRole('log')
    await expect(conversa.getByText('O reagente limitante é o que acaba primeiro.')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    // O texto do modelo entra como texto: a marcação aparece escrita, e não vira elemento.
    await expect(conversa.locator('[data-texto-da-ia] b')).toHaveCount(0)
    await expect(conversa.getByText('Assistente de ensino', { exact: true })).toHaveCount(1)
    await expect(selosDeIA(conversa)).toHaveCount(1)
    const chip = conversa.getByRole('button', { name: `Fonte: ${TITULO_DO_MATERIAL}, p. 142` })
    await activate(chip, hasTouch)
    await expect(page.getByRole('group', { name: `Fonte: ${TITULO_DO_MATERIAL}, p. 142` })).toContainText('cada mol de carbono')
    expect(await horizontalOverflow(page)).toBe(0)
    await page.keyboard.press('Escape')
    await expect(conversa.getByText(`Fontes (1): ${TITULO_DO_MATERIAL}, p. 142`)).toBeVisible()
    await expect(conversa.getByText('o que é reagente limitante?')).toHaveCount(1)
    await expect(page.getByText(/Seu time/)).toHaveCount(0)
    expect(await seriousViolations(page)).toEqual([])

    // A escola suspende a função: aviso que explica, sem alerta, e a caixa não aceita pedido.
    api.suspensas.add('conversa_e_ferramentas')
    // E a esteira carregada: com o Postgres sem responder por 4 s, a renovação pelo cookie da recarga devolve 500 uma vez e a tela da sessão
    // mostra "Tentar de novo" (correção 2026-10-31-conversa-sem-titulo-na-entrada). A recusa é a da API, na rede: não dá para parar o Postgres
    // num e2e que roda em paralelo com os outros casos. A recarga tenta de novo pela tela e chega à conversa.
    let renovacoes = 0
    await page.route('**/v1/sessao/renovar', async (rota) => {
      renovacoes += 1
      if (renovacoes > 1) return rota.continue()
      const { status, corpo } = apiError(500, 'ERRO_INTERNO')
      return rota.fulfill({ status, contentType: 'application/json', body: JSON.stringify(corpo) })
    })
    await recarregar(page)
    // Exato: a recusa e o clique em "Tentar de novo". A web não renova sozinha em segundo plano entre os dois; se um dia renovar, o número muda aqui.
    expect(renovacoes, 'a renovação recusada e a repetição pela tela').toBe(2)
    // A recusa é desta recarga: a rota sai para não contornar, sem ninguém ver, uma renovação simulada que `mockAssistenteApi` ganhe depois.
    await page.unroute('**/v1/sessao/renovar')
    const explicacao = page.getByRole('note')
    await expect(explicacao).toContainText('A função "Conversa e ferramentas" está suspensa nesta escola.', { timeout: SIGN_IN_TIMEOUT_MS })
    await expect(caixa(page)).toBeDisabled()
    await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0)
    await expect(page.getByRole('main')).not.toContainText('FUNCAO_SUSPENSA')
    expect(await seriousViolations(page)).toEqual([])
  })

  test('o pedido de rubrica: duas opções do mesmo peso, e o sim abre o cartão vazio, só com turma e disciplina, sem levar nada da conversa nem de um cartão anterior (RF3)', async ({ page, hasTouch }) => {
    test.slow()
    // A entrada não é o que se prova aqui: sem o freio de rede, o caso cabe no tempo dele.
    const { api, turmaId, disciplinaId } = await loadUnthrottled(page, () => entrar(page, hasTouch))
    await irPara(page, '/professor/nova-conversa')
    await expect(caixa(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    const conversa = page.getByRole('log', { name: 'Conversa com o Assistente de ensino' })
    const cartao = page.locator('[data-cartao-de-ferramenta="rubrica"]')
    const enunciado = cartao.getByLabel('Enunciado da questão')

    /** Manda o pedido, e a API simulada responde com a proposta: as anteriores continuam na conversa, sem opção. */
    const pedir = async (texto: string, proposta: ReturnType<typeof propostaDeAtividade>) => {
      const antes = api.pedidosEm(/mensagens$/).length
      await enviarPedido(page, texto, hasTouch)
      await expect.poll(() => api.pedidosEm(/mensagens$/).length).toBe(antes + 1)
      api.conversa = [...api.conversa, mensagemDela(texto, turmaId, disciplinaId), proposta]
      api.concluir(api.ultimaExecucao(), { tipo: 'mensagem', mensagem: proposta })
      const escolha = conversa.getByRole('group', { name: proposta.texto }).last()
      await expect(escolha).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
      return escolha.getByRole('button')
    }

    const opcoes = await pedir('me dá critérios pra uma questão discursiva sobre o reagente limitante', propostaDeRubrica(turmaId, disciplinaId))
    await expect(opcoes).toHaveText([/^Usar a ferramenta Rubrica/, /^Só conversar/])
    // Quando a proposta chega, as duas opções estão à vista: recusar não fica atrás de uma rolagem que aceitar não exige (regra 70, item 4b).
    await expect(opcoes.nth(0)).toBeInViewport({ ratio: 1 })
    await expect(opcoes.nth(1)).toBeInViewport({ ratio: 1 })
    const [usar, soConversar] = await Promise.all([medida(opcoes.nth(0)), medida(opcoes.nth(1))])
    expect(usar).toEqual(soConversar)
    expect(usar[1]).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    const desenho = (alvo: Locator) => alvo.evaluate((elemento) => [getComputedStyle(elemento).backgroundColor, getComputedStyle(elemento).color, getComputedStyle(elemento).borderTopColor, getComputedStyle(elemento).fontWeight])
    expect(await desenho(opcoes.nth(0))).toEqual(await desenho(opcoes.nth(1)))
    await paginaNaoRola(page)
    expect(await page.getByRole('main').innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(await seriousViolations(page)).toEqual([])
    await expect(cartao).toHaveCount(0)

    // Dois cliques seguidos abrem um cartão só.
    await opcoes.nth(0).dblclick()
    await expect(cartao).toHaveCount(1)
    await expect(enunciado).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(enunciado).toHaveValue('')
    await expect(cartao.getByLabel('Turma e disciplina')).toHaveValue(`${turmaId}:${disciplinaId}`)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(api.pedidosEm(/gerar$/)).toHaveLength(0)

    // O que ela escreveu num cartão que fechou, e o que o Assistente entendeu de um pedido anterior, não voltam no cartão seguinte.
    await enunciado.fill('Enunciado escrito no primeiro cartão')
    await activate(cartao.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await activate((await pedir('monta uma atividade de estequiometria', propostaDeAtividade(turmaId, disciplinaId))).nth(0), hasTouch)
    const daAtividade = page.locator('[data-cartao-de-ferramenta="atividade_objetiva"]')
    await expect(daAtividade.getByLabel('Tema')).toHaveValue('Estequiometria')
    await activate(daAtividade.getByRole('button', { name: 'Cancelar' }), hasTouch)
    await activate((await pedir('agora uma rubrica de redação', propostaDeRubrica(turmaId, disciplinaId))).nth(0), hasTouch)
    await expect(page.getByRole('region', { name: 'Ferramenta Rubrica' })).toBeFocused()
    await expect(enunciado).toHaveValue('')
    await expect(cartao).not.toContainText('Estequiometria')
    await expect(daAtividade).toHaveCount(0)
  })

  test('sem material da série, a conversa aponta o cartão Rubrica abaixo da recusa, e ele abre vazio (RF8)', async ({ page, hasTouch }) => {
    // A entrada não é o que se prova aqui: sem o freio de rede, o caso cabe no tempo dele.
    const { api, turmaId, disciplinaId } = await loadUnthrottled(page, () => entrar(page, hasTouch))
    await irPara(page, '/professor/nova-conversa')
    await expect(caixa(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    api.trocar('mensagens', () => apiError(422, 'SEM_MATERIAL_DA_SERIE'))
    await enviarPedido(page, 'me dá critérios pra uma questão discursiva sobre o reagente limitante', hasTouch)

    const conversa = page.getByRole('log', { name: 'Conversa com o Assistente de ensino' })
    await expect(conversa.getByRole('alert')).toHaveText(MENSAGENS_DE_ERRO.SEM_MATERIAL_DA_SERIE, { timeout: SCREEN_TIMEOUT_MS })
    await expect(conversa.getByText('A rubrica não depende do material.')).toBeVisible()
    const abrir = conversa.getByRole('button', { name: 'Abrir a rubrica' })
    await expect(abrir).toBeInViewport({ ratio: 1 })
    expect((await medida(abrir))[1]).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    await paginaNaoRola(page)
    expect(await seriousViolations(page)).toEqual([])

    await activate(abrir, hasTouch)
    const cartao = page.locator('[data-cartao-de-ferramenta="rubrica"]')
    await expect(cartao.getByLabel('Enunciado da questão')).toHaveValue('', { timeout: SCREEN_TIMEOUT_MS })
    await expect(cartao.getByLabel('Turma e disciplina')).toHaveValue(`${turmaId}:${disciplinaId}`)
    await expect(page.getByRole('region', { name: 'Ferramenta Rubrica' })).toBeFocused()
    expect(await horizontalOverflow(page)).toBe(0)
    expect(api.pedidosEm(/gerar$/)).toHaveLength(0)
  })

  test('recomeço do pedido de rubrica: trocar de escola fecha o cartão, e a resposta atrasada do pedido feito na primeira não chega à segunda', async ({ page, hasTouch }) => {
    const api = await mockAssistenteApi(page)
    const emA = await criarEquipeComSenha()
    const alocacaoA = await criarAlocacaoDoProfessor(emA.escolaId, emA.usuarioId, ['Química'])
    await confirmarVinculosNoBanco(emA.escolaId, alocacaoA.vinculoIds)
    const emB = await criarUsuarioEmOutraEscola(emA.contaId)
    const alocacaoB = await criarAlocacaoDoProfessor(emB.escolaId, emB.usuarioId, ['Química'])
    await confirmarVinculosNoBanco(emB.escolaId, alocacaoB.vinculoIds)
    // A disciplina é a que o banco deu ao vínculo: a proposta simulada leva a turma da primeira escola.
    api.conversa = [mensagemDela('me dá uma rubrica', alocacaoA.turmaId, randomUUID()), propostaDeRubrica(alocacaoA.turmaId, randomUUID())]
    const conversa = page.getByRole('log', { name: 'Conversa com o Assistente de ensino' })
    const cartao = page.locator('[data-cartao-de-ferramenta="rubrica"]')

    await loadUnthrottled(page, async () => {
      await entrarPelaApi(page, emA, '/professor/conversa', emA.usuarioId)
      await expect(conversa.getByRole('button', { name: /^Usar a ferramenta Rubrica/ })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    })
    await activate(conversa.getByRole('button', { name: /^Usar a ferramenta Rubrica/ }), hasTouch)
    await cartao.getByLabel('Enunciado da questão').fill('Enunciado escrito na primeira escola')
    await activate(cartao.getByRole('button', { name: 'Cancelar' }), hasTouch)

    // Um pedido de rubrica sai na primeira escola, e o 202 dele fica preso até a segunda estar na tela.
    const segura = gate()
    api.trocar('mensagens', async () => {
      await segura.aberta
      return { status: 202, corpo: { execucaoId: randomUUID() } }
    })
    await enviarPedido(page, 'quero critérios de correção', hasTouch)
    await expect.poll(() => api.pedidosEm(/mensagens$/).length).toBe(1)

    api.conversa = []
    await escolherNoSeletor(page, nomeNoSeletor(emB, 'professor'), hasTouch)
    await expect(page).toHaveURL(/\/professor\/nova-conversa$/, { timeout: SIGN_IN_TIMEOUT_MS })
    await irPara(page, '/professor/conversa')
    await expect(page.getByText('Nenhuma conversa ainda')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    // A ausência só se afirma depois de a tela ter lido o corpo do 202 e tido a vez de desenhar.
    await page.evaluate(() => {
      const ler = Response.prototype.json
      Response.prototype.json = function (this: Response) {
        const corpo = ler.call(this)
        if (this.url.endsWith('/assistente/mensagens')) void corpo.then(() => requestAnimationFrame(() => setTimeout(() => document.documentElement.setAttribute('data-202-lido', ''), 0)))
        return corpo
      }
    })
    segura.abrir()
    await expect(page.locator('html[data-202-lido]')).toHaveCount(1, { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByText('Nenhuma conversa ainda')).toBeVisible()
    await expect(cartao).toHaveCount(0)
    await expect(conversa.locator('[data-pensando]')).toHaveCount(0)
    await expect(page.getByRole('main')).not.toContainText('quero critérios de correção')
    expect(api.consultasDeExecucao).toHaveLength(0)
  })
})

/**
 * A função suspensa, **na API de verdade** (agentes, 7.0; RF11): a coordenação e a Turmma suspendem a Conversa e as ferramentas, uma de cada vez, e a professora lê o mesmo aviso e o mesmo selo,
 * que dizem "suspensa nesta escola" e não dizem quem suspendeu. A API simulada acima só sabe de uma origem; aqui a suspensão está no banco, onde cada uma mora.
 */
test.describe('a função suspensa pela coordenação e pela Turmma: a professora lê o mesmo', () => {
  const ORIGENS = [
    ['a coordenação', (escolaId: string) => suspenderFuncaoPorOutraPessoa(escolaId, 'conversa_e_ferramentas')],
    ['a Turmma, na escola', (escolaId: string) => suspenderFuncaoPelaTurmma(escolaId, 'conversa_e_ferramentas')],
  ] as const

  for (const [origem, suspender] of ORIGENS) {
    test(`suspensa por ${origem}: o aviso da conversa e o selo das ferramentas dizem "suspensa nesta escola", sem dizer quem suspendeu`, async ({ page }) => {
      test.slow()
      const equipe = await criarEquipeComSenha()
      const alocacao = await criarAlocacaoDoProfessor(equipe.escolaId, equipe.usuarioId, ['Química'])
      await confirmarVinculosNoBanco(equipe.escolaId, alocacao.vinculoIds)
      await suspender(equipe.escolaId)
      await entrarPelaApi(page, equipe, '/professor/nova-conversa')
      const aviso = page.getByRole('note')
      await expect(aviso).toContainText('A função "Conversa e ferramentas" está suspensa nesta escola.', { timeout: SIGN_IN_TIMEOUT_MS })
      await expect(aviso).toContainText('Fale com a coordenação para saber quando volta.')
      await expect(caixa(page)).toBeDisabled()
      await expect(page.getByRole('main')).not.toContainText(/coordenação suspendeu|suspensa pela|Turmma/)

      await irPara(page, '/professor/ferramentas')
      const selo = page.locator('[data-ferramenta]').getByText('Suspensa nesta escola', { exact: true }).first()
      await expect(selo).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
      await expect(page.getByRole('main')).not.toContainText(/suspensa pela|Turmma/)
      expect(await horizontalOverflow(page)).toBe(0)
    })
  }
})
