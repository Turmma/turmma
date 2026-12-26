import { randomUUID } from 'node:crypto'
import type { Locator, Page, Route } from '@playwright/test'
import type { ResumoDaConversa } from '../packages/shared/src/assistente/conversa.ts'
import { gate, mockAssistenteApi, type AssistenteApiMock } from './support/assistente.ts'
import { abrirNavegacao, entrarPelaApi, entrarPorEmail, escolherNoSeletor, esperarNovaConversa, gaveta, lateral, nomeNoSeletor, SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { ALVO_DE_TOQUE_PRINCIPAL_PX, horizontalOverflow, seriousViolations } from './support/checks.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { acionarNaConversa, conferirATela, enviarPedido, estreita, FACES_CHEIAS } from './support/professor/conversa.ts'
import { activate, entrar, irPara, SCREEN_TIMEOUT_MS, VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { expect, loadUnthrottled, test } from './support/profiles.ts'
import { confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarConversaNoBanco, criarEquipeComSenha, criarUsuarioEmOutraEscola, type EquipeDeTeste } from './support/seed.ts'

/**
 * A lista das conversas do professor (chat-e-ferramentas-professor, 6.0; RF2): na lateral, pelo trilho em `/conversas` e pela
 * gaveta. A API do Assistente é a simulada (`support/assistente.ts`), menos no recomeço, que usa a de verdade: é a API que
 * separa a escola e a pessoa.
 */

const LISTA_DA_API = /\/v1\/assistente\/conversas(\?|$)/
const NOME_EM_B = 'Professora sintética na outra escola'

/** Um título de 80 letras, o maior que a API aceita, sem espaço: o que mais empurra a tela para o lado. */
const TITULO_DE_80 = 'estequiometria'.repeat(6).slice(0, 80)

const conversa = (id: string, titulo: string): ResumoDaConversa => ({
  id,
  titulo,
  atualizadaEm: new Date().toISOString(),
  anoLetivo: { id: randomUUID(), ano: 2026 },
  somenteLeitura: false,
})

const sessenta = (): ResumoDaConversa[] => Array.from({ length: 60 }, (_, n) => conversa(randomUUID(), `Conversa ${String(n + 1).padStart(2, '0')}`))

/** A lista em páginas de 30, como a API, com o cursor de cada leitura anotado; a das seguintes fica presa até `soltar`. */
function emPaginas(api: AssistenteApiMock, todas: readonly ResumoDaConversa[]) {
  const leituras: (string | null)[] = []
  const segunda = gate()
  api.trocar('conversas', async ({ url }) => {
    const cursor = url.searchParams.get('cursor')
    leituras.push(cursor)
    if (cursor !== null) await segunda.aberta
    const inicio = Number(cursor ?? 0)
    const proximo = inicio + 30 < todas.length ? { proximo: String(inicio + 30) } : {}
    return { status: 200, corpo: { conversas: todas.slice(inicio, inicio + 30), ...proximo } }
  })
  return { leituras, soltar: () => segunda.abrir() }
}

/** A lista na lateral: na página no computador, na gaveta no celular. */
const naLateral = (page: Page): Locator => lateral(page).getByRole('navigation', { name: 'Suas conversas' })
/** As linhas de conversa de uma lista, sem o "Nova conversa". */
const linhas = (raiz: Locator): Locator => raiz.locator('[data-conversa] a')
const rolagem = (raiz: Locator): Locator => raiz.locator('[data-lista-de-conversas]')

const fecharAGaveta = async (page: Page, hasTouch: boolean) => {
  if (estreita(page)) await activate(gaveta(page).getByRole('button', { name: 'Fechar o menu' }), hasTouch)
}

/** Dois quadros: o que o gesto ia disparar já teve onde disparar. */
const desenhar = (page: Page) => page.evaluate(() => new Promise<void>((pronto) => requestAnimationFrame(() => requestAnimationFrame(() => pronto()))))

/** Quantas conversas estão inteiras dentro do que rola, e dentro da janela. */
const inteirasNaLista = (lista: Locator) =>
  lista.evaluate((caixa) => {
    const limite = caixa.getBoundingClientRect()
    return [...caixa.querySelectorAll('[data-conversa] a')].filter((link) => {
      const moldura = link.getBoundingClientRect()
      return moldura.top >= limite.top && moldura.bottom <= limite.bottom && moldura.bottom <= window.innerHeight
    }).length
  })

/** "Nova conversa" sem face cheia: a lista não põe uma segunda ação principal na tela (regra 50). `acoesCheias` só conta botão do miolo. */
const semFaceCheia = async (raiz: Locator) =>
  expect(FACES_CHEIAS).not.toContain(await raiz.getByRole('link', { name: 'Nova conversa' }).evaluate((link) => getComputedStyle(link).backgroundColor))

/** O bloco da pessoa contra o que se vê do que rola na lateral: inteiro à vista, inteiro abaixo da dobra, ou cortado. */
const peDaPessoa = (raiz: Locator) =>
  raiz.locator('[data-pe-da-pessoa]').evaluate((bloco) => {
    const visivel = bloco.closest('.overflow-y-auto')?.getBoundingClientRect()
    const moldura = bloco.getBoundingClientRect()
    if (!visivel) return 'fora do que rola'
    if (moldura.top >= visivel.bottom) return 'abaixo'
    return moldura.bottom <= visivel.bottom ? 'inteiro' : 'cortado'
  })

test.describe('a lista de conversas (chat-e-ferramentas-professor, 6.0)', () => {
  test('só a aberta tem `aria-current`, com duas de mesmo título; a lista leva a outra, e "Nova conversa" leva ao Início', async ({ page, hasTouch }) => {
    const outra = randomUUID()
    const { api } = await loadUnthrottled(page, () =>
      entrar(page, hasTouch, {
        antes: (mock) => {
          mock.conversas = [conversa(mock.conversaId, 'Plano de aula'), conversa(outra, 'Plano de aula')]
        },
      }),
    )
    await irPara(page, `/professor/conversa/${api.conversaId}`)
    await expect(page.getByRole('heading', { level: 1, name: api.tituloDaConversa })).toBeAttached({ timeout: SCREEN_TIMEOUT_MS })
    await abrirNavegacao(page, hasTouch)
    const lista = naLateral(page)
    await expect(linhas(lista)).toHaveCount(2)
    await expect(linhas(lista).nth(0)).toHaveAttribute('aria-current', 'page')
    await expect(lista.locator('[data-conversa] a[aria-current]')).toHaveCount(1)

    await activate(linhas(lista).nth(1), hasTouch)
    await expect(page).toHaveURL(new RegExp(`/professor/conversa/${outra}$`))
    await expect(gaveta(page)).toBeHidden()
    await abrirNavegacao(page, hasTouch)
    await expect(linhas(lista).nth(1)).toHaveAttribute('aria-current', 'page')
    await expect(lista.locator('[data-conversa] a[aria-current]')).toHaveCount(1)

    await activate(lista.getByRole('link', { name: 'Nova conversa' }), hasTouch)
    await expect(page).toHaveURL(/\/professor\/nova-conversa$/)
    await expect(gaveta(page)).toBeHidden()
  })

  test('60 conversas: rolar não carrega; "Mostrar mais conversas" traz as 30 seguintes num pedido só, e o foco vai à 31ª', async ({ page, hasTouch }) => {
    let paginas: ReturnType<typeof emPaginas> | undefined
    await loadUnthrottled(page, () =>
      entrar(page, hasTouch, {
        antes: (mock) => {
          paginas = emPaginas(mock, sessenta())
        },
      }),
    )
    await abrirNavegacao(page, hasTouch)
    const lista = naLateral(page)
    await expect(linhas(lista)).toHaveCount(30, { timeout: SCREEN_TIMEOUT_MS })
    await rolagem(lista).evaluate((caixa) => caixa.scrollTo(0, caixa.scrollHeight))
    await desenhar(page)
    const mais = lista.getByRole('button', { name: 'Mostrar mais conversas' })
    await expect(mais).toBeInViewport()
    expect(paginas?.leituras).toEqual([null])
    expect((await mais.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)

    await activate(mais, hasTouch)
    // O segundo toque, com a primeira leitura ainda no ar.
    await activate(lista.getByRole('button', { name: 'Carregando…' }), hasTouch)
    await desenhar(page)
    paginas?.soltar()
    await expect(linhas(lista)).toHaveCount(60)
    await expect(linhas(lista).nth(30)).toBeFocused()
    await expect(lista.getByRole('button')).toHaveCount(0)
    expect(paginas?.leituras).toEqual([null, '30'])
  })

  test('na lateral, 60 conversas rolam por dentro, a página não, e o "Sair" fica à vista; a 600 px de altura ainda cabem duas', async ({ page, hasTouch }) => {
    await page.setViewportSize({ width: 1366, height: 768 })
    await loadUnthrottled(page, () =>
      entrar(page, hasTouch, {
        antes: (mock) => {
          emPaginas(mock, sessenta()).soltar()
        },
      }),
    )
    const lista = naLateral(page)
    await activate(lista.getByRole('button', { name: 'Mostrar mais conversas' }), hasTouch)
    await expect(linhas(lista)).toHaveCount(60)
    expect(await naLateral(page).innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
    // No miolo, nenhuma ação cheia (o enviar está desligado, com a caixa vazia); na lateral, "Nova conversa" sem face cheia.
    await conferirATela(page, 0)
    await semFaceCheia(lista)
    const caixa = rolagem(lista)
    expect(await caixa.evaluate((alvo) => alvo.scrollHeight - alvo.clientHeight)).toBeGreaterThan(0)
    const sair = page.getByRole('button', { name: 'Sair' })
    // Em janela alta a pessoa fica à vista no pé; abaixo de 1024 px de altura, inteira abaixo da dobra, e nunca cortada.
    for (const height of [1100, 768, 600]) {
      await page.setViewportSize({ width: 1366, height })
      await expect.poll(() => peDaPessoa(lateral(page)), { message: `o bloco da pessoa a ${String(height)} px de altura` }).toBe(height < 1024 ? 'abaixo' : 'inteiro')
      await caixa.scrollIntoViewIfNeeded()
      await caixa.evaluate((alvo) => alvo.scrollTo(0, 0))
      await expect.poll(() => inteirasNaLista(caixa), { message: `conversas inteiras a ${String(height)} px de altura` }).toBeGreaterThanOrEqual(2)
      await expect(sair).toBeInViewport({ ratio: 1 })
      await paginaNaoRola(page)
    }
  })

  test('no trilho, "Conversas" leva a `/conversas`, com o "Sair" à vista a 600 px; alargada a janela, a lateral mostra a mesma lista sem outra leitura', async ({ page, hasTouch }) => {
    await page.setViewportSize({ width: 900, height: 600 })
    let leituras = 0
    await loadUnthrottled(page, () =>
      entrar(page, hasTouch, {
        antes: (mock) => {
          mock.trocar('conversas', () => {
            leituras += 1
            return { status: 200, corpo: { conversas: [conversa(mock.conversaId, 'Plano de aula')] } }
          })
        },
      }),
    )
    const item = page.getByRole('link', { name: 'Conversas', exact: true })
    await expect(item).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sair' })).toBeInViewport({ ratio: 1 })
    await expect(item).toBeInViewport({ ratio: 1 })
    expect((await item.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    // Nada é espremido para a pilha caber: a marca segue com a altura de um alvo principal.
    expect((await page.getByRole('link', { name: 'Turmma, página inicial' }).boundingBox())?.height).toBe(ALVO_DE_TOQUE_PRINCIPAL_PX)
    // O trilho não lê a lista: ela não está à vista.
    expect(leituras).toBe(0)

    await activate(item, hasTouch)
    await expect(page).toHaveURL(/\/professor\/conversas$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Conversas' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(item).toHaveAttribute('aria-current', 'page')
    const principal = page.getByRole('main')
    await expect(linhas(principal)).toHaveText(['Plano de aula'])
    await conferirATela(page, 0)
    await semFaceCheia(principal)
    expect(leituras).toBe(1)

    await page.setViewportSize({ width: 1366, height: 768 })
    await expect(linhas(naLateral(page))).toHaveText(['Plano de aula'])
    await expect(linhas(principal)).toHaveText(['Plano de aula'])
    await desenhar(page)
    expect(leituras).toBe(1)
  })

  test('a 360 px a lista está na gaveta, e só a abrindo ela é lida; a barra segue com quatro lugares, e nada rola de lado com um título de 80 letras', async ({ page, hasTouch }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    let leituras = 0
    const { api } = await loadUnthrottled(page, () =>
      entrar(page, hasTouch, {
        antes: (mock) => {
          mock.trocar('conversas', () => {
            leituras += 1
            return { status: 200, corpo: { conversas: [conversa(mock.conversaId, TITULO_DE_80)] } }
          })
        },
      }),
    )
    await expect(page.getByRole('navigation', { name: 'Seções' }).getByRole('link')).toHaveText(['Início', 'Turmas', 'Ferramentas', 'Criados'])
    expect(leituras).toBe(0)

    await abrirNavegacao(page, hasTouch)
    const lista = naLateral(page)
    await expect(linhas(lista)).toHaveText([TITULO_DE_80])
    expect(leituras).toBe(1)
    await semFaceCheia(lista)
    // Numa gaveta baixa, a pessoa também começa depois da dobra, sem fatia dela acima do "Sair".
    await page.setViewportSize({ width: 360, height: 640 })
    await expect.poll(() => peDaPessoa(gaveta(page))).toBe('abaixo')
    for (const alvo of [gaveta(page), rolagem(lista)]) expect(await alvo.evaluate((caixa) => caixa.scrollWidth - caixa.clientWidth)).toBeLessThanOrEqual(0)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await lista.innerText()).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(await seriousViolations(page)).toEqual([])

    await activate(linhas(lista), hasTouch)
    await expect(page).toHaveURL(new RegExp(`/professor/conversa/${api.conversaId}$`))
    await expect(gaveta(page)).toBeHidden()
    await irPara(page, '/professor/conversas')
    await expect(linhas(page.getByRole('main'))).toHaveText([TITULO_DE_80])
    await conferirATela(page, 0)
  })

  test('a conversa nova entra na lista com o pedido aceito, e o nome novo e o apagar aparecem sem recarregar', async ({ page, hasTouch }) => {
    const { api } = await loadUnthrottled(page, () =>
      entrar(page, hasTouch, {
        antes: (mock) => {
          mock.trocar('conversas', () => {
            const existe = mock.pedidosEm(/\/mensagens$/).length > 0 && !mock.apagadas.has(mock.conversaId)
            return { status: 200, corpo: { conversas: existe ? [mock.resumoDaConversa(mock.conversaId)] : [] } }
          })
        },
      }),
    )
    const lista = naLateral(page)
    const vazia = lista.getByText('Suas conversas com o Assistente aparecem aqui')
    const naListaAgora = async (titulos: readonly string[]) => {
      await abrirNavegacao(page, hasTouch)
      await expect(linhas(lista)).toHaveText(titulos)
      await fecharAGaveta(page, hasTouch)
    }
    await abrirNavegacao(page, hasTouch)
    await expect(vazia).toBeVisible()
    await fecharAGaveta(page, hasTouch)

    // A execução fica sem resposta: quem faz a lista ser relida aqui é o `202`.
    await enviarPedido(page, 'uma atividade sobre reagente limitante', hasTouch)
    await expect(page).toHaveURL(new RegExp(`/professor/conversa/${api.conversaId}$`), { timeout: SCREEN_TIMEOUT_MS })
    await naListaAgora([api.tituloDaConversa])

    await acionarNaConversa(page, 'Renomear', hasTouch)
    await page.getByLabel('Nome da conversa').fill('Reagente limitante, 2º A')
    await activate(page.getByRole('button', { name: 'Salvar', exact: true }), hasTouch)
    await naListaAgora(['Reagente limitante, 2º A'])

    await acionarNaConversa(page, 'Apagar', hasTouch)
    await activate(page.getByRole('alertdialog').getByRole('button', { name: 'Apagar' }), hasTouch)
    await expect(page).toHaveURL(/\/professor\/nova-conversa$/, { timeout: SCREEN_TIMEOUT_MS })
    await abrirNavegacao(page, hasTouch)
    await expect(vazia).toBeVisible()
    await expect(linhas(lista)).toHaveCount(0)
  })

  test('a mensagem numa conversa que já existe a leva ao primeiro lugar da lista, com o pedido aceito e sem recarregar', async ({ page, hasTouch }) => {
    const outra = conversa(randomUUID(), 'A mais recente')
    const { api } = await loadUnthrottled(page, () =>
      entrar(page, hasTouch, {
        antes: (mock) => {
          mock.trocar('conversas', () => {
            const aberta = conversa(mock.conversaId, 'A aberta')
            const enviou = mock.pedidosEm(/\/mensagens$/).length > 0
            return { status: 200, corpo: { conversas: enviou ? [aberta, outra] : [outra, aberta] } }
          })
        },
      }),
    )
    await irPara(page, `/professor/conversa/${api.conversaId}`)
    await expect(page.getByRole('heading', { level: 1, name: api.tituloDaConversa })).toBeAttached({ timeout: SCREEN_TIMEOUT_MS })
    const lista = naLateral(page)
    await abrirNavegacao(page, hasTouch)
    await expect(linhas(lista)).toHaveText(['A mais recente', 'A aberta'])
    await fecharAGaveta(page, hasTouch)

    // A execução fica sem resposta: quem faz a lista ser relida é o `202`.
    await enviarPedido(page, 'mais duas questões', hasTouch)
    await expect.poll(() => api.pedidosEm(/\/mensagens$/).length).toBe(1)
    await abrirNavegacao(page, hasTouch)
    await expect(linhas(lista)).toHaveText(['A aberta', 'A mais recente'])
  })

  test('trocada a escola, a lista é a da outra, e a leitura da primeira que chega depois não entra', async ({ page, hasTouch }) => {
    const emA = await criarEquipeComSenha()
    const emB = await criarUsuarioEmOutraEscola(emA.contaId)
    await criarConversaNoBanco(emA.escolaId, emA.usuarioId, 'Conversa sintética da escola A')
    await criarConversaNoBanco(emB.escolaId, emB.usuarioId, 'Conversa sintética da escola B')
    const segurada = gate()
    let leituras = 0
    await page.route(LISTA_DA_API, async (rota: Route) => {
      leituras += 1
      if (leituras === 1) await segurada.aberta
      // A leitura de A pode ter sido cancelada pela troca: aí não há mais a quem responder.
      await rota.continue().catch(() => undefined)
    })
    await loadUnthrottled(page, () => entrarNaEscolaA(page, emA, hasTouch))
    await abrirNavegacao(page, hasTouch)
    const lista = naLateral(page)
    await expect(lista.getByText('Carregando as conversas…')).toBeVisible()

    await escolherNoSeletor(page, nomeNoSeletor(emB, 'professor'), hasTouch)
    await esperarNovaConversa(page, NOME_EM_B)
    segurada.abrir()
    await desenhar(page)
    await abrirNavegacao(page, hasTouch)
    await expect(linhas(lista)).toHaveText(['Conversa sintética da escola B'], { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.locator('body')).not.toContainText('Conversa sintética da escola A')
  })

  test('quem sai e outra professora entra na mesma aba não vê a lista de quem saiu, nem pelo endereço dela', async ({ page, hasTouch }) => {
    const primeira = await criarEquipeComSenha()
    const segunda = await criarEquipeComSenha()
    await criarConversaNoBanco(primeira.escolaId, primeira.usuarioId, 'Conversa sintética de quem saiu')
    await loadUnthrottled(page, () => entrarNaConta(page, primeira, hasTouch))
    await abrirNavegacao(page, hasTouch)
    await expect(linhas(naLateral(page))).toHaveText(['Conversa sintética de quem saiu'], { timeout: SCREEN_TIMEOUT_MS })
    await fecharAGaveta(page, hasTouch)

    await activate(page.getByRole('button', { name: 'Sair' }), hasTouch)
    await expect(page).toHaveURL(/\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
    await entrarPorEmail(page, segunda, hasTouch)
    await esperarNovaConversa(page, segunda.nome)
    await abrirNavegacao(page, hasTouch)
    await expect(naLateral(page).getByText('Suas conversas com o Assistente aparecem aqui')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await fecharAGaveta(page, hasTouch)
    await irPara(page, '/professor/conversas')
    await expect(page.getByRole('main').getByText('Suas conversas com o Assistente aparecem aqui')).toBeVisible()
    await expect(page.locator('body')).not.toContainText('Conversa sintética de quem saiu')
  })
})

test.describe('em Turmas, a tela que se projeta, a lateral começa recolhida (chat-e-ferramentas-professor, 16.0)', () => {
  const TITULO = 'Reforço sintético de estequiometria'
  const itemDaNavegacao = (page: Page, nome: string) => page.getByRole('navigation', { name: 'Seções' }).getByRole('link', { name: nome, exact: true })
  const abrir = (page: Page) => page.getByRole('button', { name: 'Abrir a lateral' })
  const recolher = (page: Page) => page.getByRole('button', { name: 'Recolher a lateral' })

  /** A professora no computador, com uma conversa à vista na lateral do Início. */
  async function entrarComUmaConversa(page: Page, hasTouch: boolean) {
    await page.setViewportSize({ width: 1366, height: 768 })
    await loadUnthrottled(page, () =>
      entrar(page, hasTouch, {
        antes: (mock) => {
          mock.conversas = [conversa(mock.conversaId, TITULO)]
        },
      }),
    )
    await expect(linhas(naLateral(page))).toHaveText([TITULO], { timeout: SCREEN_TIMEOUT_MS })
  }

  test('pela lateral: o trilho, nenhum título, e o foco vai ao "Turmas" do trilho; na saída, volta ao lugar da lateral', async ({ page, hasTouch }) => {
    await entrarComUmaConversa(page, hasTouch)

    await activate(itemDaNavegacao(page, 'Turmas'), hasTouch)
    await expect(abrir(page)).toBeVisible()
    await expect(recolher(page)).toHaveCount(0)
    await expect(itemDaNavegacao(page, 'Turmas')).toBeFocused()
    await expect(page.locator('body')).not.toContainText(TITULO)

    await activate(abrir(page), hasTouch)
    await expect(linhas(naLateral(page))).toHaveText([TITULO])
    await expect(recolher(page)).toBeFocused()

    await activate(itemDaNavegacao(page, 'Início'), hasTouch)
    await expect(page).toHaveURL(/\/professor\/nova-conversa$/)
    await activate(itemDaNavegacao(page, 'Turmas'), hasTouch)
    await expect(abrir(page)).toBeVisible()
    await activate(itemDaNavegacao(page, 'Início'), hasTouch)
    await expect(recolher(page)).toBeVisible()
    await expect(itemDaNavegacao(page, 'Início')).toBeFocused()
  })

  test('por endereço digitado e ao recarregar, com a escolha guardada aberta, a lista não é lida nem desenhada', async ({ page, hasTouch }) => {
    await page.setViewportSize({ width: 1366, height: 768 })
    let leituras = 0
    const api = await mockAssistenteApi(page)
    api.trocar('conversas', () => {
      leituras += 1
      return { status: 200, corpo: { conversas: [conversa(api.conversaId, TITULO)] } }
    })
    const professora = await criarEquipeComSenha()
    const alocacao = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, ['Química'])
    await confirmarVinculosNoBanco(professora.escolaId, alocacao.vinculoIds)

    // A turma na tela entra na carga sem limite de rede: os pedaços da tela só são baixados depois do `load`.
    const carregarATurma = (carregar: () => Promise<unknown>) =>
      loadUnthrottled(page, async () => {
        await carregar()
        await expect(page.getByRole('main').getByText(alocacao.turmaNome).first()).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
      })
    const semLista = async (quando: string) => {
      await expect(abrir(page), quando).toBeVisible()
      await desenhar(page)
      await expect(page.locator('body'), quando).not.toContainText(TITULO)
      expect(leituras, quando).toBe(0)
    }
    // Sem passar pelo Início: a primeira tela que a aba desenha já é Turmas, e a lista não foi lida nenhuma vez.
    await carregarATurma(() => entrarPelaApi(page, professora, `/professor/turmas/${alocacao.turmaId}`))
    expect(await page.evaluate(() => window.localStorage.getItem('educa.lateral-recolhida'))).toBeNull()
    await semLista('uma turma, digitado')
    await carregarATurma(() => page.reload())
    await semLista('ao recarregar')
    await carregarATurma(() => page.goto('/professor/turmas'))
    await semLista('a lista de turmas, digitada')

    // O controle do zero: aberta a lateral, a mesma simulação é lida uma vez, e o título aparece.
    await activate(abrir(page), hasTouch)
    await expect(linhas(naLateral(page))).toHaveText([TITULO])
    expect(leituras).toBe(1)
  })
})

async function entrarNaConta(page: Page, professora: EquipeDeTeste, hasTouch: boolean): Promise<void> {
  await page.goto('/entrar')
  await entrarPorEmail(page, professora, hasTouch)
  await esperarNovaConversa(page, professora.nome)
}

/** Quem tem duas escolas escolhe a primeira na entrada. */
async function entrarNaEscolaA(page: Page, emA: EquipeDeTeste, hasTouch: boolean): Promise<void> {
  await page.goto('/entrar')
  await entrarPorEmail(page, emA, hasTouch)
  await activate(page.getByRole('button', { name: `${emA.escolaNome} · professor` }), hasTouch)
  await esperarNovaConversa(page, emA.nome)
}
