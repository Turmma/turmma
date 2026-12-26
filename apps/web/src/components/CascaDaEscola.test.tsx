// @vitest-environment jsdom
import type { AcessoDaConta, PapelDeUsuario } from '@educa/shared'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useContext } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { euQueryOptions } from '../api/eu'
import { openSessaoPeloCookie } from '../api/sessao'
import { createQueryClient } from '../api/query-client'
import { ROUTES } from '../paths'
import { classesOf } from '../__fixtures__/class-colors'
import { setupScreen, fakeNetwork, type FakeNetwork } from '../__fixtures__/render-screen'
import { CascaDaEscola } from './CascaDaEscola'
import { SignOutContext } from './sign-out-context'

/**
 * A casca da escola (`docs/interface.md` 11.1; D80; 13.0): onde ficam os itens de navegação em cada largura, e a gaveta
 * que fecha quando a rota ou a pessoa da sessão troca (a troca de escola é do `areas.spec.ts › troca de escola pelo
 * seletor…`, no navegador). A rede é falsa e todo o resto é a casca de verdade: a
 * sessão, o cliente de consultas e as rotas. Medida, foco e toque são do e2e (`casca.spec.ts`, `casca-no-celular.spec.ts`).
 *
 * O `jsdom` não tem `matchMedia` nem `showModal`: o teste instala os dois. O `matchMedia` casa só as consultas da largura
 * pedida (as duas quebras da casca, 768 e 1024 px), e o `dialog` modal abre e fecha pelo atributo `open`, com o evento
 * `close` que o navegador dispara. Nenhum dos dois esconde a regra: a decisão de largura e o fechamento são da casca.
 */
setupScreen()

type Largura = 'estreita' | 'media' | 'larga'

const ESCOLA = { id: '0197a1c0-0000-7000-8000-0000000000e1', nome: 'Colégio Vista Alegre', slug: 'vista-alegre' }
const PESSOA_A = '0197a1c0-0000-7000-8000-0000000000a1'
const PESSOA_B = '0197a1c0-0000-7000-8000-0000000000b2'

function respostaEu(papel: PapelDeUsuario, usuarioId: string, nome: string, { escola = ESCOLA, acessos = [] }: { escola?: typeof ESCOLA; acessos?: readonly AcessoDaConta[] } = {}) {
  return { status: 200, corpo: { usuarioId, papel, nome, escola, inatividadeMin: 30, introducaoVistaEm: '2026-02-01T10:00:00.000Z', acessos } }
}

let larguraDaJanela: Largura = 'larga'
const ouvintesDaLargura = new Set<() => void>()

function instalarLargura(largura: Largura): void {
  larguraDaJanela = largura
  ouvintesDaLargura.clear()
  const casa = (consulta: string): boolean =>
    consulta === '(min-width: 768px)' ? larguraDaJanela !== 'estreita' : consulta === '(min-width: 1024px)' ? larguraDaJanela === 'larga' : false
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    get matches() {
      return casa(consulta)
    },
    media: consulta,
    addEventListener: (_evento: string, ouvinte: () => void) => ouvintesDaLargura.add(ouvinte),
    removeEventListener: (_evento: string, ouvinte: () => void) => ouvintesDaLargura.delete(ouvinte),
  }))
}

/** A janela muda de largura com a casca na página (zoom, tablet girado): as consultas passam a casar a nova e avisam. */
function mudarLargura(largura: Largura): void {
  larguraDaJanela = largura
  act(() => {
    for (const ouvinte of [...ouvintesDaLargura]) ouvinte()
  })
}

beforeEach(() => {
  // O `jsdom` não implementa o `dialog` modal. `close` só age aberto, como no navegador: tira o `open` e avisa.
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})

function desenhar(caminho: string) {
  const cliente = createQueryClient()
  const localizacao = memoryLocation({ path: caminho, record: true })
  render(
    <QueryClientProvider client={cliente}>
      <Router hook={localizacao.hook}>
        <CascaDaEscola>
          <p>Tela aberta</p>
        </CascaDaEscola>
      </Router>
    </QueryClientProvider>,
  )
  return { cliente, localizacao }
}

/** A casca no papel e na largura pedidos, com o `/v1/eu` já respondido e a tela de volta. */
async function abrirCasca(rede: FakeNetwork, papel: PapelDeUsuario, largura: Largura, caminho: string) {
  instalarLargura(largura)
  rede.responder(respostaEu(papel, PESSOA_A, 'Camila Souza'))
  const casca = desenhar(caminho)
  await screen.findByText('Camila Souza')
  return casca
}

const gavetaDaPagina = (): HTMLDialogElement => {
  const gaveta = document.querySelector<HTMLDialogElement>('dialog[aria-label="Menu"]')
  if (gaveta === null) throw new Error('a página não tem a gaveta')
  return gaveta
}

describe('a gaveta fecha com a rota e com a pessoa da sessão', () => {
  it('a pessoa da sessão troca sob o mesmo caminho', async () => {
    const rede = fakeNetwork()
    const { cliente, localizacao } = await abrirCasca(rede, 'coordenador', 'media', ROUTES.estrutura)

    // De 768 a 1023 px a lateral abre por cima, pelo trilho: é a gaveta, com o botão que diz que está aberta.
    fireEvent.click(screen.getByRole('button', { name: 'Abrir a lateral' }))
    expect(screen.getByRole('dialog', { name: 'Menu' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Abrir a lateral' }).getAttribute('aria-expanded')).toBe('true')

    // O `/v1/eu` volta com outra pessoa (o seletor de escola, o login por cima), e a rota não mudou.
    rede.responder(respostaEu('coordenador', PESSOA_B, 'Beatriz Lima'))
    await cliente.refetchQueries({ queryKey: euQueryOptions.queryKey })

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull()
    })
    expect(screen.getByRole('button', { name: 'Abrir a lateral' }).getAttribute('aria-expanded')).toBe('false')
    expect(localizacao.history).toEqual([ROUTES.estrutura])
  })

  it('o /v1/eu que chega depois do toque no menu não fecha a gaveta: a pessoa passou de ninguém a alguém, e não de uma a outra', async () => {
    instalarLargura('estreita')
    const rede = fakeNetwork()
    const eu = rede.segurar()
    desenhar(ROUTES.estrutura)

    // A barra do topo já está na tela, e o botão do menu responde, antes de a consulta da pessoa voltar (CPU lenta, rede de escola).
    fireEvent.click(screen.getByRole('button', { name: 'Abrir o menu' }))
    expect(gavetaDaPagina().hasAttribute('open')).toBe(true)

    eu.liberar(respostaEu('coordenador', PESSOA_A, 'Camila Souza'))
    // O nome vem do `/v1/eu`: achá-lo prova que a consulta voltou e a casca já a desenhou (o `textContent` da gaveta lê também o `dialog` fechado,
    // e por isso a espera é pelo nome, e não pelo estado da gaveta).
    await screen.findByText('Camila Souza')
    expect(gavetaDaPagina().hasAttribute('open')).toBe(true)
    expect(screen.getByRole('button', { name: 'Abrir o menu' }).getAttribute('aria-expanded')).toBe('true')
  })

  it('a troca de pessoa como a aplicação faz, de A por ninguém e de ninguém para B, fecha a gaveta aberta no meio: a última pessoa conhecida fica guardada', async () => {
    const rede = fakeNetwork()
    const { cliente } = await abrirCasca(rede, 'coordenador', 'estreita', ROUTES.estrutura)

    // `aoTrocarDeSessao` (main.tsx) esvazia as consultas: o `/v1/eu` de A some e o de B ainda não voltou.
    const deB = rede.segurar()
    void cliente.resetQueries()
    await waitFor(() => {
      expect(cliente.getQueryData(euQueryOptions.queryKey)).toBeUndefined()
    })
    // Sem ninguém na sessão a barra do topo continua na tela, e o toque no menu abre a gaveta.
    fireEvent.click(screen.getByRole('button', { name: 'Abrir o menu' }))
    expect(gavetaDaPagina().hasAttribute('open')).toBe(true)

    // B chega: é outra pessoa, e a gaveta que A deixou aberta não fica por cima da sessão dele.
    deB.liberar(respostaEu('coordenador', PESSOA_B, 'Beatriz Lima'))
    await screen.findByText('Beatriz Lima')
    await waitFor(() => {
      expect(gavetaDaPagina().hasAttribute('open')).toBe(false)
    })
    expect(screen.getByRole('button', { name: 'Abrir o menu' }).getAttribute('aria-expanded')).toBe('false')
  })

  it('a rota troca com a gaveta aberta', async () => {
    const rede = fakeNetwork()
    const { localizacao } = await abrirCasca(rede, 'coordenador', 'media', ROUTES.estrutura)

    fireEvent.click(screen.getByRole('button', { name: 'Abrir a lateral' }))
    expect(screen.getByRole('dialog', { name: 'Menu' })).toBeTruthy()

    localizacao.navigate(ROUTES.governanca)
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull()
    })
    expect(screen.getByRole('button', { name: 'Abrir a lateral' }).getAttribute('aria-expanded')).toBe('false')
  })
})

describe('a âncora do sino (telas da coordenação, 1.0)', () => {
  it('abaixo de 768 px a âncora está na barra do topo, e acima, no conteúdo: uma só por vez, vazia, para o sino se desenhar nela', async () => {
    for (const [largura, dentroDe] of [
      ['estreita', 'header'],
      ['media', 'main'],
      ['larga', 'main'],
    ] as const) {
      const rede = fakeNetwork()
      await abrirCasca(rede, 'coordenador', largura, ROUTES.estrutura)
      const ancoras = document.querySelectorAll('[data-ancora-do-sino]')
      expect(ancoras, largura).toHaveLength(1)
      expect(ancoras[0]?.closest('header, main')?.tagName.toLowerCase(), largura).toBe(dentroDe)
      expect(ancoras[0]?.childElementCount, largura).toBe(0)
      // No conteúdo, o sino fica no canto da direita com ou sem o nome da escola à esquerda, e o nome comprido não o aperta.
      if (dentroDe === 'main') for (const classe of ['ml-auto', 'shrink-0', '-mb-2']) expect(classesOf(ancoras[0] as Element).has(classe), `${largura} ${classe}`).toBe(true)
      cleanup()
    }
  })

  it('no celular a âncora fica na barra do topo, na mesma fileira do "Sair"', async () => {
    const rede = fakeNetwork()
    await abrirCasca(rede, 'coordenador', 'estreita', ROUTES.estrutura)
    const ancora = document.querySelector('[data-ancora-do-sino]')
    expect(ancora?.parentElement?.contains(screen.getByRole('button', { name: 'Sair' }))).toBe(true)
  })
})

describe('onde ficam os itens de navegação em cada largura (RF14)', () => {
  it('abaixo de 768 px, o professor tem os itens na barra de baixo, e a gaveta fica com o resto', async () => {
    const rede = fakeNetwork()
    await abrirCasca(rede, 'professor', 'estreita', ROUTES.turmas)

    // A barra é irmã da gaveta, e não filha dela: com o `dialog` modal aberto o navegador a deixa inerte.
    const barra = screen.getByRole('navigation', { name: 'Seções' })
    expect(barra.closest('dialog')).toBeNull()
    expect(within(barra).getAllByRole('link').map((link) => link.textContent)).toEqual(['Início', 'Turmas', 'Ferramentas', 'Criados'])
    expect(document.documentElement.hasAttribute('data-barra-de-baixo')).toBe(true)

    const gaveta = gavetaDaPagina()
    expect(gaveta.querySelector('nav[aria-label="Seções"]')).toBeNull()
    expect(gaveta.querySelector('nav[aria-label="Sua conta"]')).not.toBeNull()
    // "Seu time" saiu da lateral (X3, 2.0): nenhum grupo de agentes na gaveta nem na página.
    expect(document.querySelector('nav[aria-label="Seu time"]')).toBeNull()
    expect(gaveta.textContent).toContain('Colégio Vista Alegre')

    // O `<main>` guarda embaixo a altura da barra (o lugar dela é a variável do `<html>`).
    expect(classesOf(screen.getByRole('main')).has('pb-[calc(var(--barra-baixo,0px)+2rem)]')).toBe(true)
  })

  it('a casca do professor só lê a sessão: as entregas que esperam ele são do sino da área, e não há leitura para o contador de um grupo da lateral (X3, 2.0)', async () => {
    const rede = fakeNetwork()
    await abrirCasca(rede, 'professor', 'larga', ROUTES.novaConversa)
    // Deixa passar o que a casca pediria depois do `/v1/eu`, se ainda pedisse algo.
    await new Promise((resolver) => setTimeout(resolver, 20))
    expect(rede.chamadas.map((chamada) => chamada.caminho.split('?')[0])).toEqual(['/v1/eu'])
  })

  it('a âncora das conversas só existe na lateral aberta do professor: nem no trilho, nem na gaveta fechada, nem em outro papel (chat-e-ferramentas-professor, 6.0)', async () => {
    const ancoras = () => document.querySelectorAll('[data-ancora-das-conversas]')
    for (const [papel, faixa, caminho, quantas] of [
      ['professor', 'larga', ROUTES.novaConversa, 1],
      ['professor', 'media', ROUTES.novaConversa, 0],
      ['professor', 'estreita', ROUTES.novaConversa, 0],
      ['coordenador', 'larga', ROUTES.estrutura, 0],
      ['aluno', 'larga', ROUTES.inicio, 0],
    ] as const) {
      const rede = fakeNetwork()
      await abrirCasca(rede, papel, faixa, caminho)
      expect(ancoras().length, `${papel} ${faixa}`).toBe(quantas)
      // O pé não se repete: há um "Sair" e uma bolinha de iniciais por lateral desenhada (a da página ou a da gaveta).
      if (faixa !== 'media') expect(document.querySelectorAll('[data-iniciais]'), `${papel} ${faixa}`).toHaveLength(1)
      // A casca não lê nada além da sessão, em papel nenhum: quem lê a lista é a área do professor, na âncora.
      await new Promise((resolver) => setTimeout(resolver, 20))
      expect(rede.chamadas.map((chamada) => chamada.caminho.split('?')[0])).toEqual(['/v1/eu'])
      cleanup()
    }
  })

  it('a âncora das conversas entra com a gaveta aberta e sai com ela fechada, e só o trilho do professor tem "Conversas"', async () => {
    await abrirCasca(fakeNetwork(), 'professor', 'media', ROUTES.turmas)
    // No trilho, o item; e na lateral aberta por cima, a lista no lugar dele.
    expect(screen.getByRole('link', { name: 'Conversas' }).getAttribute('href')).toBe('/professor/conversas')
    fireEvent.click(screen.getByRole('button', { name: 'Abrir a lateral' }))
    expect(document.querySelectorAll('dialog [data-ancora-das-conversas]')).toHaveLength(1)
    act(() => gavetaDaPagina().close())
    await waitFor(() => expect(document.querySelectorAll('[data-ancora-das-conversas]')).toHaveLength(0))
    cleanup()

    await abrirCasca(fakeNetwork(), 'coordenador', 'media', ROUTES.estrutura)
    expect(screen.queryByRole('link', { name: 'Conversas' })).toBeNull()
  })

  it('abaixo de 768 px, o aluno tem Início, Tarefas e Eu na barra, a gaveta fica sem navegação nem rodapé, e Início acende na conversa do Tutor', async () => {
    const rede = fakeNetwork()
    await abrirCasca(rede, 'aluno', 'estreita', ROUTES.tutor)

    const barra = screen.getByRole('navigation', { name: 'Seções' })
    expect(within(barra).getAllByRole('link').map((link) => link.textContent)).toEqual(['Início', 'Tarefas', 'Eu'])
    expect(within(barra).getByRole('link', { name: 'Início' }).getAttribute('aria-current')).toBe('page')
    const gaveta = gavetaDaPagina()
    expect(gaveta.querySelector('nav[aria-label="Seções"]')).toBeNull()
    // "Privacidade" saiu do rodapé: o aluno acha a linha em Eu, e o "Sair" continua no pé da gaveta (D59).
    expect(gaveta.querySelector('nav[aria-label="Rodapé"]')).toBeNull()
    expect(within(gaveta).getByRole('button', { name: 'Sair', hidden: true })).toBeTruthy()
  })

  it('abaixo de 768 px, a coordenação, com os quatro lugares da X2, tem a barra de baixo e a gaveta fica sem a navegação', async () => {
    const rede = fakeNetwork()
    await abrirCasca(rede, 'coordenador', 'estreita', ROUTES.estrutura)

    const barra = screen.getByRole('navigation', { name: 'Seções' })
    expect(within(barra).getAllByRole('link').map((link) => link.textContent)).toEqual(['Painel', 'Analista', 'Escola', 'Registros'])
    // A Estrutura é a aba Turmas de Escola: o lugar aceso é o dela.
    expect(within(barra).getByRole('link', { name: 'Escola' }).getAttribute('aria-current')).toBe('page')
    expect(document.documentElement.hasAttribute('data-barra-de-baixo')).toBe(true)
    expect(gavetaDaPagina().querySelector('nav[aria-label="Seções"]')).toBeNull()
    expect(classesOf(screen.getByRole('main')).has('pb-[calc(var(--barra-baixo,0px)+2rem)]')).toBe(true)
  })

  it('de 768 a 1023 px, fora de Turmas e sem escolha de recolher, é o trilho, e não a lateral aberta', async () => {
    window.localStorage.clear()
    instalarLargura('media')
    fakeNetwork().responder(respostaEu('professor', PESSOA_A, 'Camila Souza'))
    desenhar(ROUTES.novaConversa)
    await screen.findAllByRole('link', { name: 'Turmas' })
    expect(screen.queryByRole('button', { name: 'Recolher a lateral' })).toBeNull()
  })

  it('de 768 a 1023 px o trilho abre a lateral por cima com todos os itens, e não há barra de baixo (A20)', async () => {
    const rede = fakeNetwork()
    await abrirCasca(rede, 'professor', 'media', ROUTES.turmas)

    expect(document.documentElement.hasAttribute('data-barra-de-baixo')).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir a lateral' }))
    const gaveta = screen.getByRole('dialog', { name: 'Menu' })
    expect(within(gaveta).getAllByRole('link', { name: /^(Início|Ferramentas|Turmas|Criados)$/ }).map((link) => link.textContent)).toEqual(['Início', 'Turmas', 'Ferramentas', 'Criados'])
    expect(gaveta.querySelectorAll('nav[aria-label="Seções"]')).toHaveLength(1)
  })

  it('a partir de 1024 px a lateral aberta tem os itens, sem gaveta e sem barra de baixo', async () => {
    const rede = fakeNetwork()
    await abrirCasca(rede, 'professor', 'larga', ROUTES.novaConversa)

    expect(document.querySelector('dialog')).toBeNull()
    expect(document.documentElement.hasAttribute('data-barra-de-baixo')).toBe(false)
    const secoes = screen.getAllByRole('navigation', { name: 'Seções' })
    expect(secoes).toHaveLength(1)
    expect(within(secoes[0] as HTMLElement).getAllByRole('link').map((link) => link.textContent)).toEqual(['Início', 'Turmas', 'Ferramentas', 'Criados'])
  })
})

describe('em Turmas a lateral do professor começa recolhida (chat-e-ferramentas-professor, 16.0)', () => {
  const UMA_TURMA = `${ROUTES.turmas}/0197a1c0-0000-7000-8000-0000000000d1`
  const CHAVE = 'educa.lateral-recolhida'

  beforeEach(() => window.localStorage.clear())

  const aberta = () => screen.queryByRole('button', { name: 'Recolher a lateral' }) !== null
  const ancoras = () => document.querySelectorAll('[data-ancora-das-conversas]').length
  const ir = (localizacao: ReturnType<typeof memoryLocation>, caminho: string) => act(() => localizacao.navigate(caminho))
  const clicar = (nome: string) => fireEvent.click(screen.getByRole('button', { name: nome }))
  const lugar = (nome: string) => screen.getByRole('link', { name: nome })

  /** A casca do professor no computador, já com o `/v1/eu`: o trilho não escreve o nome da pessoa, e a espera é pelo lugar da navegação. */
  async function abrirDoProfessor(caminho: string) {
    instalarLargura('larga')
    const rede = fakeNetwork()
    rede.responder(respostaEu('professor', PESSOA_A, 'Camila Souza'))
    const casca = desenhar(caminho)
    await screen.findByRole('link', { name: 'Turmas' })
    return casca
  }

  it('na lista e numa turma, com a escolha guardada aberta ou recolhida: o trilho, sem o lugar da lista de conversas', async () => {
    for (const guardada of [null, 'sim']) {
      for (const caminho of [ROUTES.turmas, UMA_TURMA]) {
        window.localStorage.clear()
        if (guardada !== null) window.localStorage.setItem(CHAVE, guardada)
        await abrirDoProfessor(caminho)
        expect(screen.getByRole('button', { name: 'Abrir a lateral' }), `${String(guardada)} ${caminho}`).toBeTruthy()
        expect(aberta(), `${String(guardada)} ${caminho}`).toBe(false)
        expect(ancoras(), `${String(guardada)} ${caminho}`).toBe(0)
        cleanup()
      }
    }
  })

  it('a coordenação, numa turma dela, continua com a lateral aberta', async () => {
    await abrirCasca(fakeNetwork(), 'coordenador', 'larga', `${ROUTES.estrutura}/turmas/0197a1c0-0000-7000-8000-0000000000d1`)
    expect(aberta()).toBe(true)
  })

  it('aberta ali, abre no computador sem a gaveta e fica aberta da lista para uma turma', async () => {
    const { localizacao } = await abrirDoProfessor(ROUTES.turmas)
    clicar('Abrir a lateral')
    expect(aberta()).toBe(true)
    expect(ancoras()).toBe(1)
    expect(document.querySelector('dialog')).toBeNull()

    ir(localizacao, UMA_TURMA)
    expect(aberta()).toBe(true)
    expect(ancoras()).toBe(1)
  })

  it('sair de Turmas e voltar: recolhida outra vez', async () => {
    const { localizacao } = await abrirDoProfessor(ROUTES.turmas)
    clicar('Abrir a lateral')
    ir(localizacao, ROUTES.novaConversa)
    expect(aberta()).toBe(true)
    ir(localizacao, ROUTES.turmas)
    expect(aberta()).toBe(false)
    expect(ancoras()).toBe(0)
  })

  it('abrir e recolher ali não mudam a escolha guardada, ausente ou "sim", que volta a valer fora de Turmas', async () => {
    for (const guardada of [null, 'sim']) {
      window.localStorage.clear()
      if (guardada !== null) window.localStorage.setItem(CHAVE, guardada)
      const { localizacao } = await abrirDoProfessor(ROUTES.turmas)

      clicar('Abrir a lateral')
      expect(window.localStorage.getItem(CHAVE), `abrir, ${String(guardada)}`).toBe(guardada)
      clicar('Recolher a lateral')
      expect(aberta()).toBe(false)
      expect(window.localStorage.getItem(CHAVE), `recolher, ${String(guardada)}`).toBe(guardada)

      ir(localizacao, ROUTES.novaConversa)
      expect(aberta(), `fora de Turmas, ${String(guardada)}`).toBe(guardada === null)
      cleanup()
    }
  })

  it('fora de Turmas, recolher e abrir continuam gravando a escolha', async () => {
    await abrirDoProfessor(ROUTES.novaConversa)
    clicar('Recolher a lateral')
    expect(window.localStorage.getItem(CHAVE)).toBe('sim')
    clicar('Abrir a lateral')
    expect(window.localStorage.getItem(CHAVE)).toBeNull()
  })

  it('o foco que estava num lugar da navegação vai ao mesmo lugar do trilho, e ao contrário na saída', async () => {
    const { localizacao } = await abrirDoProfessor(ROUTES.novaConversa)
    const naLateral = lugar('Turmas')
    naLateral.focus()
    ir(localizacao, ROUTES.turmas)
    expect(aberta()).toBe(false)
    expect(lugar('Turmas')).not.toBe(naLateral)
    expect(document.activeElement).toBe(lugar('Turmas'))

    lugar('Ferramentas').focus()
    ir(localizacao, ROUTES.ferramentas)
    expect(aberta()).toBe(true)
    expect(document.activeElement).toBe(lugar('Ferramentas'))
  })

  it('o foco num controle que o outro lado não tem vai ao botão que abre ou recolhe', async () => {
    const { localizacao } = await abrirDoProfessor(ROUTES.novaConversa)
    screen.getByRole('button', { name: 'Recolher a lateral' }).focus()
    ir(localizacao, ROUTES.turmas)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Abrir a lateral' }))

    lugar('Conversas').focus()
    ir(localizacao, ROUTES.conversas)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Recolher a lateral' }))
  })

  it('o toque em recolher ou abrir leva ao botão contrário, mesmo quando o navegador deixou o foco num lugar da lateral', async () => {
    await abrirDoProfessor(ROUTES.novaConversa)
    lugar('Início').focus()
    clicar('Recolher a lateral')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Abrir a lateral' }))

    lugar('Início').focus()
    clicar('Abrir a lateral')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Recolher a lateral' }))
  })

  it('numa tela de foco não há navegação para onde levar o foco, e nada quebra', async () => {
    const { localizacao } = await abrirDoProfessor(ROUTES.novaConversa)
    lugar('Início').focus()
    expect(() => ir(localizacao, ROUTES.bemVindoDoProfessor)).not.toThrow()
    expect(screen.queryByRole('link', { name: 'Turmas' })).toBeNull()
  })

  it('o foco que estava no conteúdo não é puxado para a navegação', async () => {
    const { localizacao } = await abrirDoProfessor(ROUTES.novaConversa)
    const conteudo = screen.getByRole('main')
    conteudo.tabIndex = -1
    conteudo.focus()
    ir(localizacao, ROUTES.turmas)
    expect(document.activeElement).toBe(conteudo)
  })

  it('o foco guardado de uma troca não é usado de novo na seguinte', async () => {
    const { localizacao } = await abrirDoProfessor(ROUTES.novaConversa)
    lugar('Turmas').focus()
    ir(localizacao, ROUTES.turmas)
    const conteudo = screen.getByRole('main')
    conteudo.tabIndex = -1
    conteudo.focus()
    ir(localizacao, ROUTES.novaConversa)
    expect(document.activeElement).toBe(conteudo)
  })
})

describe('em Turmas com o trilho o topo diz a escola ativa (chat-e-ferramentas-professor, 18.0)', () => {
  const UMA_TURMA = `${ROUTES.turmas}/0197a1c0-0000-7000-8000-0000000000d1`
  const OUTRA = { id: '0197a1c0-0000-7000-8000-0000000000e2', nome: 'Escola Municipal do Morro', slug: 'do-morro' }
  const acesso = (usuarioId: string, escola: typeof ESCOLA): AcessoDaConta => ({ usuarioId, papel: 'professor', escolaNome: escola.nome, redeNome: 'Rede sintética' })
  // A escola ativa é a **segunda** da conta: quem lesse a primeira de `acessos` mostraria a outra.
  const DUAS_ESCOLAS = [acesso(PESSOA_B, OUTRA), acesso(PESSOA_A, ESCOLA)]

  beforeEach(() => window.localStorage.clear())

  const conteudo = () => screen.getByRole('main')
  const nomeNoTopo = (): HTMLElement | null => within(conteudo()).queryByText('Escola:')?.parentElement ?? null
  const fileira = (): Element => {
    const linha = document.querySelector('[data-ancora-do-sino]')?.parentElement
    if (linha === null || linha === undefined) throw new Error('a página não tem a fileira do sino')
    return linha
  }

  /** O professor na largura pedida, com o `/v1/eu` lido: a espera é pelo lugar da navegação, que só existe com o papel. */
  async function abrirDoProfessor(largura: Largura, caminho: string, acessos: readonly AcessoDaConta[] = DUAS_ESCOLAS) {
    instalarLargura(largura)
    const rede = fakeNetwork()
    rede.responder(respostaEu('professor', PESSOA_A, 'Camila Souza', { acessos }))
    const casca = desenhar(caminho)
    await screen.findAllByRole('link', { name: 'Turmas' })
    return { ...casca, rede }
  }

  it('na lista e numa turma, com o trilho no computador, o nome da escola ativa, a segunda de `acessos`, está no `<main>`', async () => {
    for (const caminho of [ROUTES.turmas, UMA_TURMA]) {
      await abrirDoProfessor('larga', caminho)
      expect(nomeNoTopo()?.textContent, caminho).toBe('Escola: Colégio Vista Alegre')
      expect(conteudo().textContent, caminho).not.toContain(OUTRA.nome)
      cleanup()
    }
  })

  it('com uma escola só, o nome aparece', async () => {
    await abrirDoProfessor('larga', ROUTES.turmas, [acesso(PESSOA_A, ESCOLA)])
    expect(nomeNoTopo()?.textContent).toBe('Escola: Colégio Vista Alegre')
  })

  it('abrir a lateral ali tira o nome do `<main>`, e recolher o traz de volta', async () => {
    await abrirDoProfessor('larga', ROUTES.turmas)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir a lateral' }))
    expect(conteudo().textContent).not.toContain(ESCOLA.nome)
    fireEvent.click(screen.getByRole('button', { name: 'Recolher a lateral' }))
    expect(nomeNoTopo()?.textContent).toBe('Escola: Colégio Vista Alegre')
  })

  it('de 768 a 1023 px o nome aparece no `<main>`', async () => {
    await abrirDoProfessor('media', ROUTES.turmas)
    expect(nomeNoTopo()?.textContent).toBe('Escola: Colégio Vista Alegre')
  })

  it('aberta em Turmas a lateral e a janela reduzida para menos de 1024 px, o trilho volta, e o nome com ele', async () => {
    await abrirDoProfessor('larga', ROUTES.turmas)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir a lateral' }))
    expect(nomeNoTopo()).toBeNull()

    mudarLargura('media')
    expect(screen.getByRole('button', { name: 'Abrir a lateral' })).toBeTruthy()
    expect(nomeNoTopo()?.textContent, 'depois de reduzir').toBe('Escola: Colégio Vista Alegre')
  })

  it('abaixo de 768 px o nome está uma vez só, na barra de topo, e não no `<main>`', async () => {
    await abrirDoProfessor('estreita', ROUTES.turmas)
    expect(within(screen.getByRole('banner')).getByText(ESCOLA.nome)).toBeTruthy()
    expect(conteudo().textContent).not.toContain(ESCOLA.nome)
  })

  it('fora de Turmas, com a lateral recolhida por escolha, não há nome no `<main>`', async () => {
    window.localStorage.setItem('educa.lateral-recolhida', 'sim')
    await abrirDoProfessor('larga', ROUTES.novaConversa)
    expect(screen.getByRole('button', { name: 'Abrir a lateral' })).toBeTruthy()
    expect(conteudo().textContent).not.toContain(ESCOLA.nome)
  })

  it('a coordenação, numa turma dela, com o trilho, não tem nome no `<main>`', async () => {
    await abrirCasca(fakeNetwork(), 'coordenador', 'media', `${ROUTES.estrutura}/turmas/0197a1c0-0000-7000-8000-0000000000d1`)
    expect(screen.getByRole('button', { name: 'Abrir a lateral' })).toBeTruthy()
    expect(conteudo().textContent).not.toContain(ESCOLA.nome)
  })

  it('o leitor de tela ouve "Escola: " antes do nome, que é texto em uma linha só, e não botão nem link', async () => {
    await abrirDoProfessor('larga', ROUTES.turmas)
    expect(classesOf(within(conteudo()).getByText('Escola:')).has('sr-only')).toBe(true)
    const nome = nomeNoTopo()
    expect(nome?.textContent).toBe('Escola: Colégio Vista Alegre')
    expect(nome?.closest('a, button')).toBeNull()
    expect(nome?.querySelector('a, button')).toBeNull()
    for (const classe of ['truncate', 'min-w-0', '-mb-1']) expect(classesOf(nome as HTMLElement).has(classe), classe).toBe(true)
  })

  it('abrir e recolher a lateral não troca o elemento da âncora do sino', async () => {
    await abrirDoProfessor('larga', ROUTES.turmas)
    const ancora = document.querySelector('[data-ancora-do-sino]')
    expect(ancora).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Abrir a lateral' }))
    expect(document.querySelector('[data-ancora-do-sino]')).toBe(ancora)
    fireEvent.click(screen.getByRole('button', { name: 'Recolher a lateral' }))
    expect(document.querySelector('[data-ancora-do-sino]')).toBe(ancora)
  })

  it('sem sino nem nome, a fileira não ocupa lugar no `<main>`: a caixa é `contents` e a âncora vazia se esconde', async () => {
    await abrirCasca(fakeNetwork(), 'aluno', 'larga', ROUTES.inicio)
    // O `jsdom` não aplica CSS: o que se prova são as duas classes e que não há mais nada dentro da caixa além da âncora.
    expect([...classesOf(fileira())]).toEqual(['contents'])
    expect(fileira().children).toHaveLength(1)
    expect(fileira().firstElementChild?.childElementCount).toBe(0)
    expect(classesOf(fileira().firstElementChild as Element).has('empty:hidden')).toBe(true)
  })

  // Se os centros do nome e do sino coincidem na tela é medida do navegador: `troca-de-escola.spec.ts`, o nome de 80 letras.
  it('com o nome, a caixa vira a fileira flexível, com os itens centrados na altura', async () => {
    await abrirDoProfessor('larga', ROUTES.turmas)
    for (const classe of ['flex', 'items-center']) expect(classesOf(fileira()).has(classe), classe).toBe(true)
    expect(classesOf(fileira()).has('contents')).toBe(false)
  })

  it('outra pessoa, de outra escola, na mesma aba: sem o `/v1/eu` nenhum nome, e com ele o da escola dela', async () => {
    const { cliente, rede } = await abrirDoProfessor('larga', ROUTES.turmas)
    expect(nomeNoTopo()?.textContent).toBe('Escola: Colégio Vista Alegre')

    // Como a aplicação troca de sessão (`main.tsx`): as consultas se esvaziam, e a resposta de quem entrou ainda não voltou.
    const deB = rede.segurar()
    void cliente.resetQueries()
    await waitFor(() => expect(cliente.getQueryData(euQueryOptions.queryKey)).toBeUndefined())
    await waitFor(() => expect(nomeNoTopo()).toBeNull())
    expect(conteudo().textContent).not.toContain(ESCOLA.nome)

    deB.liberar(respostaEu('professor', PESSOA_B, 'Beatriz Lima', { escola: OUTRA, acessos: [acesso(PESSOA_B, OUTRA)] }))
    await waitFor(() => expect(nomeNoTopo()?.textContent).toBe('Escola: Escola Municipal do Morro'))
    expect(document.body.textContent).not.toContain(ESCOLA.nome)
  })
})

describe('a barra de topo do celular (RF14, RF15)', () => {
  it('tem o menu, a marca, a escola cortada com reticências e o "Sair", de 44 px', async () => {
    const rede = fakeNetwork()
    await abrirCasca(rede, 'professor', 'estreita', ROUTES.turmas)

    const topo = screen.getByRole('banner')
    expect(classesOf(topo).has('h-14')).toBe(true)
    // A borda de 2 px em `borda` da D80, no lugar do fio de 1 px em `linha` que a casca antiga tinha.
    for (const classe of ['border-b-2', 'border-borda']) expect(classesOf(topo).has(classe), `a barra de topo: ${classe}`).toBe(true)
    for (const antiga of ['border-b', 'border-linha']) expect(classesOf(topo).has(antiga), `a barra de topo sem a ${antiga} antiga`).toBe(false)
    expect(within(topo).getByRole('button', { name: 'Abrir o menu' }).getAttribute('aria-expanded')).toBe('false')
    expect(within(topo).getByRole('link', { name: 'Turmma, página inicial' })).toBeTruthy()
    const escola = within(topo).getByText('Colégio Vista Alegre')
    for (const classe of ['truncate', 'min-w-0', 'flex-1']) expect(classesOf(escola).has(classe), `a escola: ${classe}`).toBe(true)
    const sair = within(topo).getByRole('button', { name: 'Sair' })
    expect(classesOf(sair).has('min-h-11'), 'o "Sair" tem a face de 44 px').toBe(true)
    expect(classesOf(sair).has('min-w-11')).toBe(true)
  })
})

describe('o espelho da prova de quem saiu não fica ao alcance de quem entrou (53.0, regra 20)', () => {
  const ATIVIDADE_DE_A = '0197a1c0-0000-7000-8000-0000000000c1'
  const ATIVIDADE_DE_B = '0197a1c0-0000-7000-8000-0000000000c2'
  const guardar = (atividade: string, dono: string) =>
    window.sessionStorage.setItem(`educa.escolhas-pendentes.${atividade}`, JSON.stringify({ dono, atividade, pendentes: [{ questao: 1, alternativa: 2, sequencia: 3 }] }))
  const guardada = (atividade: string) => window.sessionStorage.getItem(`educa.escolhas-pendentes.${atividade}`) !== null

  it('o `/v1/eu` de quem entrou apaga o espelho dos outros donos, sem nenhuma atividade aberta, e deixa o dele', async () => {
    window.sessionStorage.clear()
    guardar(ATIVIDADE_DE_A, PESSOA_A)
    guardar(ATIVIDADE_DE_B, PESSOA_B)
    const rede = fakeNetwork()
    await abrirCasca(rede, 'aluno', 'larga', ROUTES.inicio)

    await waitFor(() => expect(guardada(ATIVIDADE_DE_B)).toBe(false))
    expect(guardada(ATIVIDADE_DE_A)).toBe(true)
  })

  it('a pessoa da sessão troca sob a mesma tela: o espelho da anterior sai com o `/v1/eu` novo', async () => {
    window.sessionStorage.clear()
    guardar(ATIVIDADE_DE_A, PESSOA_A)
    const rede = fakeNetwork()
    const { cliente } = await abrirCasca(rede, 'aluno', 'larga', ROUTES.inicio)
    expect(guardada(ATIVIDADE_DE_A)).toBe(true)

    rede.responder(respostaEu('aluno', PESSOA_B, 'Beatriz Lima'))
    await cliente.refetchQueries({ queryKey: euQueryOptions.queryKey })

    await waitFor(() => expect(guardada(ATIVIDADE_DE_A)).toBe(false))
  })
})

describe('a saída que a casca oferece à tela (X4, 2.0; D59)', () => {
  // Cada caso sai de verdade, e a saída esquece a sessão que `setupScreen` abriu uma vez: o seguinte a abre de novo.
  beforeEach(async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ token: 'token-de-teste', expiraEm: new Date(Date.now() + 600_000).toISOString() }), { status: 200 })),
    )
    await openSessaoPeloCookie()
    vi.unstubAllGlobals()
  })

  function LinhaDeSaida() {
    const { sair, saindo } = useContext(SignOutContext)
    return (
      <button type="button" onClick={sair}>
        {saindo ? 'Tela saindo' : 'Tela sair'}
      </button>
    )
  }

  it('a tela que consome o contexto sai pelo mesmo caminho do "Sair" da casca: encerra na API e volta para a entrada, trocando a entrada do histórico', async () => {
    const rede = fakeNetwork()
    instalarLargura('larga')
    rede.responder(respostaEu('aluno', PESSOA_A, 'Camila Souza'))
    const localizacao = memoryLocation({ path: ROUTES.euDoAluno, record: true })
    render(
      <QueryClientProvider client={createQueryClient()}>
        <Router hook={localizacao.hook}>
          <CascaDaEscola>
            <LinhaDeSaida />
          </CascaDaEscola>
        </Router>
      </QueryClientProvider>,
    )
    await screen.findByText('Camila Souza')
    expect(screen.getByRole('button', { name: 'Tela sair' })).toBeTruthy()

    rede.responder({ status: 204 })
    fireEvent.click(screen.getByRole('button', { name: 'Tela sair' }))

    await waitFor(() => expect(localizacao.history?.at(-1)).toBe(ROUTES.entrar))
    expect(rede.chamadas.some((chamada) => chamada.metodo === 'DELETE' && chamada.caminho.startsWith('/v1/sessao'))).toBe(true)
    // `replace`: a entrada ocupa o lugar do Eu, e o "voltar" não devolve a tela de quem saiu.
    expect(localizacao.history).toEqual([ROUTES.entrar])
  })

  it('dois cliques seguidos na saída da tela encerram a sessão uma vez só: o segundo, com a primeira ainda no ar, não pede nada à API', async () => {
    const rede = fakeNetwork()
    instalarLargura('larga')
    rede.responder(respostaEu('aluno', PESSOA_A, 'Camila Souza'))
    const localizacao = memoryLocation({ path: ROUTES.euDoAluno, record: true })
    render(
      <QueryClientProvider client={createQueryClient()}>
        <Router hook={localizacao.hook}>
          <CascaDaEscola>
            <LinhaDeSaida />
          </CascaDaEscola>
        </Router>
      </QueryClientProvider>,
    )
    await screen.findByText('Camila Souza')

    // O encerramento fica no ar: é a janela em que o segundo clique acontece.
    const encerramento = rede.segurar()
    fireEvent.click(screen.getByRole('button', { name: 'Tela sair' }))
    await screen.findByRole('button', { name: 'Tela saindo' })
    fireEvent.click(screen.getByRole('button', { name: 'Tela saindo' }))
    encerramento.liberar({ status: 204 })

    await waitFor(() => expect(localizacao.history).toEqual([ROUTES.entrar]))
    expect(rede.chamadas.filter((chamada) => chamada.metodo === 'DELETE' && chamada.caminho.startsWith('/v1/sessao'))).toHaveLength(1)
  })
})
