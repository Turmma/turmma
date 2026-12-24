// @vitest-environment jsdom
import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { describe, expect, it } from 'vitest'
import { createQueryClient } from '../../../api/query-client'
import { ConversasAnchorContext } from '../../../components/conversas/conversas-anchor-context'
import { DrawerContext } from '../../../components/drawer-context'
import { setupScreen, fakeNetwork, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import { conversaDoAssistenteQueryOptions } from '../assistente/api/assistente'
import ConversasNaLateral from './ConversasNaLateral'
import Conversas from './Conversas'

/**
 * A lista das conversas (chat-e-ferramentas-professor, 6.0; RF2): os quatro estados, o ano de ano encerrado, a falha da
 * segunda página e o recomeço. A rede é falsa; a lista, o cliente de consultas e o endereço são os de verdade. A medida, o
 * foco no navegador, a lateral e o trilho são do e2e (`professor-conversas.spec.ts`).
 */
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const CAMINHO = '/v1/assistente/conversas'

function conversa(n: number, titulo: string, campos: Record<string, unknown> = {}) {
  return { id: id(n), titulo, atualizadaEm: new Date().toISOString(), anoLetivo: { id: id(900), ano: 2026 }, somenteLeitura: false, ...campos }
}
const ok = (conversas: readonly unknown[], proximo?: string): FakeResponse => ({ status: 200, corpo: { conversas, ...(proximo === undefined ? {} : { proximo }) } })
// Um erro que o cliente não repete sozinho: a tela mostra a falha na primeira resposta.
const falha: FakeResponse = { status: 400, corpo: { erro: { codigo: 'ENTRADA_INVALIDA', mensagem: 'x', requisicaoId: id(1) } } }

function montar(tela = <Conversas />, caminho = '/conversas') {
  const cliente = createQueryClient()
  const localizacao = memoryLocation({ path: caminho, record: true })
  const resultado = render(
    <QueryClientProvider client={cliente}>
      <Router hook={localizacao.hook}>{tela}</Router>
    </QueryClientProvider>,
  )
  return { cliente, localizacao, ...resultado }
}

const chamadas = (rede: FakeNetwork) => rede.chamadas.map((chamada) => chamada.caminho)

describe('a lista das conversas: os estados', () => {
  it('carregando: a leitura presa diz "Carregando as conversas…", sem a frase do vazio', async () => {
    const rede = fakeNetwork()
    rede.segurar()
    montar()
    expect(screen.getByRole('status').textContent).toBe('Carregando as conversas…')
    expect(screen.queryByText('Suas conversas com o Assistente aparecem aqui')).toBeNull()
  })

  it('vazia: a frase do vazio e "Nova conversa", sem erro nem botão de mais junto', async () => {
    const rede = fakeNetwork()
    rede.responderPor(CAMINHO, ok([]))
    montar()
    expect(await screen.findByText('Suas conversas com o Assistente aparecem aqui')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Nova conversa' }).getAttribute('href')).toBe('/nova-conversa')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('erro: a frase e "Tentar de novo", que lê outra vez e traz a lista', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let leituras = 0
    rede.responderPor(CAMINHO, () => {
      leituras += 1
      return leituras === 1 ? falha : ok([conversa(1, 'Prova de estequiometria')])
    })
    montar()
    expect((await screen.findByRole('alert')).textContent).toBe('Não foi possível carregar as conversas.')
    expect(screen.queryByText('Suas conversas com o Assistente aparecem aqui')).toBeNull()

    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('link', { name: 'Prova de estequiometria' })).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('a releitura que falha com a lista na tela deixa a lista, sem a falha no lugar', async () => {
    const rede = fakeNetwork()
    let leituras = 0
    rede.responderPor(CAMINHO, () => {
      leituras += 1
      return leituras === 1 ? ok([conversa(1, 'Prova de estequiometria')]) : falha
    })
    const { cliente } = montar()
    await screen.findByRole('link', { name: 'Prova de estequiometria' })

    await cliente.invalidateQueries()
    await waitFor(() => expect(leituras).toBe(2))
    expect(screen.getByRole('link', { name: 'Prova de estequiometria' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull()
  })

  it('a de ano encerrado traz o ano por escrito; a do ano em curso, não', async () => {
    const rede = fakeNetwork()
    rede.responderPor(CAMINHO, ok([conversa(1, 'Do ano em curso'), conversa(2, 'Do ano que acabou', { somenteLeitura: true, anoLetivo: { id: id(901), ano: 2025 } })]))
    montar()
    const encerrada = await screen.findByRole('link', { name: /Do ano que acabou/ })
    expect(encerrada.textContent).toBe('Do ano que acabou2025')
    expect(screen.getByRole('link', { name: /Do ano em curso/ }).textContent).toBe('Do ano em curso')
  })

  it('só a conversa do endereço tem `aria-current`, também com duas de mesmo título', async () => {
    const rede = fakeNetwork()
    rede.responderPor(CAMINHO, ok([conversa(1, 'Plano de aula'), conversa(2, 'Plano de aula')]))
    montar(<Conversas />, `/conversa/${id(2)}`)
    const links = await screen.findAllByRole('link', { name: 'Plano de aula' })
    expect(links.map((link) => link.getAttribute('aria-current'))).toEqual([null, 'page'])
    expect(links.map((link) => link.getAttribute('href'))).toEqual([`/conversa/${id(1)}`, `/conversa/${id(2)}`])
    // A aberta também se vê: é a única com a face acesa.
    expect(links.map((link) => link.classList.contains('bg-azul-claro'))).toEqual([false, true])
  })

  it('cada grupo é uma lista com o nome dele, e o grupo vazio não aparece', async () => {
    const rede = fakeNetwork()
    rede.responderPor(CAMINHO, ok([conversa(1, 'De hoje'), conversa(2, 'De antes', { atualizadaEm: '2020-01-10T12:00:00.000Z' })]))
    montar()
    await screen.findByRole('link', { name: 'De hoje' })
    expect(within(screen.getByRole('list', { name: 'Hoje' })).getAllByRole('link')).toHaveLength(1)
    expect(within(screen.getByRole('list', { name: 'Mais antigas' })).getByRole('link', { name: 'De antes' })).toBeTruthy()
    expect(screen.queryByRole('list', { name: 'Ontem' })).toBeNull()
    expect(screen.queryByText('Suas conversas com o Assistente aparecem aqui')).toBeNull()
  })

  it('o toque numa conversa, a aberta inclusive, e em "Nova conversa" fecha a gaveta', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    rede.responderPor(CAMINHO, ok([conversa(1, 'A aberta')]))
    let fechamentos = 0
    montar(
      <DrawerContext value={{ close: () => (fechamentos += 1) }}>
        <Conversas />
      </DrawerContext>,
      `/conversa/${id(1)}`,
    )
    await usuario.click(await screen.findByRole('link', { name: 'A aberta' }))
    expect(fechamentos).toBe(1)
    await usuario.click(screen.getByRole('link', { name: 'Nova conversa' }))
    expect(fechamentos).toBe(2)
  })
})

describe('a lista das conversas: as seguintes', () => {
  it('a falha da segunda página mantém as que vieram, e "Tentar de novo" toma o lugar do botão, com o mesmo cursor', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let seguintes = 0
    rede.responderPor(/\?cursor=/, () => {
      seguintes += 1
      return seguintes === 1 ? falha : ok([conversa(2, 'A da segunda página')])
    })
    rede.responderPor(CAMINHO, ok([conversa(1, 'A da primeira página')], 'cursor-1'))
    montar()

    await usuario.click(await screen.findByRole('button', { name: 'Mostrar mais conversas' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Não foi possível carregar mais conversas.')
    expect(screen.getByRole('link', { name: 'A da primeira página' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Mostrar mais conversas' })).toBeNull()
    const tentar = screen.getByRole('button', { name: 'Tentar de novo' })
    // O foco não sai do botão com a falha.
    expect(document.activeElement).toBe(tentar)

    await usuario.click(tentar)
    const nova = await screen.findByRole('link', { name: 'A da segunda página' })
    await waitFor(() => expect(document.activeElement).toBe(nova))
    expect(chamadas(rede)).toEqual([CAMINHO, `${CAMINHO}?cursor=cursor-1`, `${CAMINHO}?cursor=cursor-1`])
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull()
  })

  it('enquanto as seguintes vêm o botão diz "Carregando…", e o segundo toque não pede outra vez', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const segunda = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    rede.responderPor(/\?cursor=/, () => segunda)
    rede.responderPor(CAMINHO, ok([conversa(1, 'A da primeira página')], 'cursor-1'))
    montar()
    await usuario.click(await screen.findByRole('button', { name: 'Mostrar mais conversas' }))
    await usuario.click(await screen.findByRole('button', { name: 'Carregando…' }))
    liberar(ok([conversa(2, 'A da segunda página')]))
    await screen.findByRole('link', { name: 'A da segunda página' })
    expect(chamadas(rede)).toEqual([CAMINHO, `${CAMINHO}?cursor=cursor-1`])
  })

  it('a conversa que subiu entre duas páginas não aparece duas vezes, e o foco vai à primeira que é nova', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    rede.responderPor(/\?cursor=/, ok([conversa(1, 'Repetida'), conversa(2, 'Nova de verdade')]))
    rede.responderPor(CAMINHO, ok([conversa(1, 'Repetida')], 'cursor-1'))
    montar()
    await usuario.click(await screen.findByRole('button', { name: 'Mostrar mais conversas' }))
    const nova = await screen.findByRole('link', { name: 'Nova de verdade' })
    expect(screen.getAllByRole('link', { name: 'Repetida' })).toHaveLength(1)
    await waitFor(() => expect(document.activeElement).toBe(nova))
  })
})

describe('a lista das conversas: a releitura no meio do pedido das seguintes', () => {
  /** A primeira página com "A da primeira página" e um cursor; a releitura é a resposta que o caso der. */
  function comReleitura(releitura: () => FakeResponse | Promise<FakeResponse>, seguinte: (vez: number) => FakeResponse | Promise<FakeResponse>) {
    const rede = fakeNetwork()
    const leituras = { primeiras: 0, seguintes: 0 }
    rede.responderPor(/\?cursor=/, () => seguinte((leituras.seguintes += 1)))
    rede.responderPor(CAMINHO, () => {
      leituras.primeiras += 1
      return leituras.primeiras === 1 ? ok([conversa(1, 'A da primeira página')], 'cursor-1') : releitura()
    })
    return { rede, leituras, ...montar() }
  }
  const comANova = ok([conversa(3, 'A conversa nova'), conversa(1, 'A da primeira página')], 'cursor-1')
  const aSeguinte = () => ok([conversa(2, 'A da segunda página')])
  const titulos = () => screen.getAllByRole('listitem').map((linha) => linha.textContent)
  const focoNaSeguinte = async () => {
    const link = await screen.findByRole('link', { name: 'A da segunda página' })
    await waitFor(() => expect(document.activeElement).toBe(link))
  }
  const botaoDeMais = () => screen.findByRole('button', { name: 'Mostrar mais conversas' })

  it('o toque com a releitura no ar diz "Carregando…", espera por ela, pede a seguinte uma vez e leva o foco a ela', async () => {
    const usuario = userEvent.setup()
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const presa = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    // A segunda página tem uma terceira depois dela: o toque traz **uma** página, e não o resto da lista.
    const { rede, leituras, cliente } = comReleitura(
      () => presa,
      (vez) => (vez === 1 ? ok([conversa(2, 'A da segunda página')], 'cursor-2') : ok([conversa(4, 'A da terceira página')])),
    )
    const mais = await botaoDeMais()
    void cliente.invalidateQueries()
    await waitFor(() => expect(leituras.primeiras).toBe(2))

    await usuario.click(mais)
    expect(screen.getByRole('button', { name: 'Carregando…' })).toBeTruthy()
    expect(chamadas(rede)).toEqual([CAMINHO, CAMINHO])

    liberar(comANova)
    await focoNaSeguinte()
    expect(chamadas(rede)).toEqual([CAMINHO, CAMINHO, `${CAMINHO}?cursor=cursor-1`])
    expect(titulos()).toEqual(['A conversa nova', 'A da primeira página', 'A da segunda página'])
  })

  it('a releitura que chega no meio do pedido não o engole: a lista é relida, a seguinte é pedida outra vez e o foco vai a ela', async () => {
    const usuario = userEvent.setup()
    const { rede, leituras, cliente } = comReleitura(
      () => comANova,
      (vez) => (vez === 1 ? new Promise<FakeResponse>(() => undefined) : aSeguinte()),
    )
    await usuario.click(await botaoDeMais())
    await waitFor(() => expect(leituras.seguintes).toBe(1))

    void cliente.invalidateQueries()
    await focoNaSeguinte()
    expect(chamadas(rede)).toEqual([CAMINHO, `${CAMINHO}?cursor=cursor-1`, CAMINHO, `${CAMINHO}?cursor=cursor-1`])
    expect(titulos()).toEqual(['A conversa nova', 'A da primeira página', 'A da segunda página'])
  })

  it('a releitura no ar que falha não engole o toque: a seguinte é pedida depois dela', async () => {
    const usuario = userEvent.setup()
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const presa = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    const { rede, leituras, cliente } = comReleitura(() => presa, aSeguinte)
    const mais = await botaoDeMais()
    void cliente.invalidateQueries()
    await waitFor(() => expect(leituras.primeiras).toBe(2))
    await usuario.click(mais)

    liberar(falha)
    await focoNaSeguinte()
    expect(chamadas(rede)).toEqual([CAMINHO, CAMINHO, `${CAMINHO}?cursor=cursor-1`])
  })

  it('se a releitura diz que não há mais, o toque termina sem pedido, e o botão sai', async () => {
    const usuario = userEvent.setup()
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const presa = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    const { rede, leituras, cliente } = comReleitura(() => presa, aSeguinte)
    const mais = await botaoDeMais()
    void cliente.invalidateQueries()
    await waitFor(() => expect(leituras.primeiras).toBe(2))
    await usuario.click(mais)

    liberar(ok([conversa(1, 'A da primeira página')]))
    await waitFor(() => expect(screen.queryByRole('button')).toBeNull())
    expect(chamadas(rede)).toEqual([CAMINHO, CAMINHO])
  })

  it('a chave da lista não é a de conversa nenhuma: a de id "lista" não lê as páginas dela', async () => {
    const rede = fakeNetwork()
    rede.responderPor(CAMINHO, ok([conversa(1, 'Prova de estequiometria')]))
    const { cliente } = montar()
    await screen.findByRole('link', { name: 'Prova de estequiometria' })
    expect(cliente.getQueryData(conversaDoAssistenteQueryOptions('lista').queryKey)).toBeUndefined()
  })
})

describe('a lista na lateral', () => {
  const naAncora = (elemento: HTMLElement | null) => (
    <ConversasAnchorContext value={{ elemento }}>
      <ConversasNaLateral />
    </ConversasAnchorContext>
  )

  it('sem âncora (o trilho, a gaveta fechada) nada é desenhado nem lido', async () => {
    const rede = fakeNetwork()
    const { container } = montar(naAncora(null))
    await new Promise((resolver) => setTimeout(resolver, 20))
    expect(chamadas(rede)).toEqual([])
    expect(container.innerHTML).toBe('')
  })

  it('com a âncora, a lista vai para dentro dela, na navegação "Suas conversas"', async () => {
    const rede = fakeNetwork()
    rede.responderPor(CAMINHO, ok([conversa(1, 'Prova de estequiometria')]))
    const ancora = document.body.appendChild(document.createElement('div'))
    montar(naAncora(ancora))
    const link = await screen.findByRole('link', { name: 'Prova de estequiometria' })
    expect(ancora.contains(link)).toBe(true)
    expect(screen.getByRole('navigation', { name: 'Suas conversas' }).contains(link)).toBe(true)
    ancora.remove()
  })

  it('a sessão que troca esvazia a lista: a leitura da pessoa anterior, que chega depois, não entra na tela', async () => {
    const rede = fakeNetwork()
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const primeira = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    let leituras = 0
    rede.responderPor(CAMINHO, () => {
      leituras += 1
      return leituras === 1 ? primeira : ok([])
    })
    const { cliente } = montar()
    await waitFor(() => expect(leituras).toBe(1))

    // É o que `main.tsx` faz em toda sessão nova: `resetQueries`.
    void cliente.resetQueries()
    expect(await screen.findByText('Suas conversas com o Assistente aparecem aqui')).toBeTruthy()
    liberar(ok([conversa(1, 'Conversa da pessoa anterior')]))
    await new Promise((resolver) => setTimeout(resolver, 50))
    expect(screen.queryByRole('link', { name: 'Conversa da pessoa anterior' })).toBeNull()
  })
})
