// @vitest-environment jsdom
import { buildTime, type ChaveDeFuncao } from '@educa/shared'
import { act, cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { setupScreen, fakeNetwork, renderScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import { AVISO_DA_ADAPTACAO_SUSPENSA } from '../artefatos/entregas'
import Time from './Time'

/**
 * "O que o Assistente fez", o miolo (telas do professor, correção `2026-10-19-formulario-e-assistente-rolam-a-pagina`; RF22):
 * a conversa é a única parte que rola a partir de 768 px, com a faixa "Esperando você", o filtro e o cabeçalho parados, e o
 * "Ver mais entregas" dentro dela, porque fora ele passaria a página da janela. O `jsdom` não faz layout: o que prova a altura
 * a 1366 × 768 é o e2e (`professor-entregas.spec.ts`); este arquivo prova as peças que a produzem, e a variável que o painel
 * mede de si.
 */
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const TURMA_A = { id: id(101), nome: '1º A' }
const QUIMICA = { id: id(500), nome: 'Química' }
const VINCULO: FakeResponse = { status: 200, corpo: { itens: [{ id: id(401), turma: TURMA_A, disciplina: QUIMICA, estado: 'confirmado' }] } }

const entrega = (n: number, estado: 'pendente' | 'aprovada') => ({
  id: id(900 + n),
  tipo: 'versao_adaptada',
  funcao: 'adaptacao',
  estado,
  turmaId: TURMA_A.id,
  titulo: `Atividade ${String(n)} (versão adaptada)`,
  artefatoId: id(700 + n),
  atividadeAplicadaId: null,
  criadaEm: `2026-10-05T13:4${String(n)}:00.000Z`,
  decididaEm: estado === 'pendente' ? null : '2026-10-05T14:00:00.000Z',
  decididaPor: estado === 'pendente' ? null : { id: id(1), nome: 'Professora sintética' },
  justificativa: null,
})

function instalar(rede: FakeNetwork, quem: { entregas: readonly unknown[]; maisUma?: boolean }): void {
  rede.responderPor('/v1/meus-vinculos', VINCULO)
  rede.responderPor('/v1/time', { status: 200, corpo: buildTime(new Set()) })
  rede.responderPor(/^\/v1\/entregas(\?|$)/, { status: 200, corpo: { itens: quem.entregas, ...(quem.maisUma === true ? { proxima: id(999) } : {}) } })
}

function montar() {
  const localizacao = memoryLocation({ path: '/time/assistente', record: true })
  renderScreen(
    <Router hook={localizacao.hook}>
      <Time />
    </Router>,
  )
}

afterEach(() => {
  cleanup()
})

describe('o miolo da conversa', () => {
  it('só o painel do filtro rola, a partir de 768 px: a faixa e as abas ficam fora dele, e o "Ver mais entregas" dentro', async () => {
    const rede = fakeNetwork()
    instalar(rede, { entregas: [entrega(1, 'pendente'), entrega(2, 'aprovada')], maisUma: true })
    montar()
    const painel = await screen.findByRole('tabpanel')
    // As três pistas do miolo: rola por dentro, limita a altura pela janela menos o topo medido, e prende o que for posicionado.
    expect(painel.className).toContain('md:overflow-y-auto')
    expect(painel.className).toContain('md:max-h-[calc(100dvh-var(--topo-do-painel,24.5rem)-2.5rem)]')
    expect(painel.className).toContain('md:relative')
    // Nenhuma classe de altura sem o `md:`: abaixo de 768 px a página rola inteira, como qualquer outra.
    expect(painel.className.split(/\s+/).filter((classe) => /overflow|max-h/.test(classe) && !classe.startsWith('md:'))).toEqual([])
    // A conversa, e a paginação com ela.
    await waitFor(() => expect(within(painel).getAllByText(/versão adaptada/).length).toBeGreaterThan(0))
    expect(within(painel).getByRole('button', { name: 'Ver mais entregas' })).toBeTruthy()
    // O que fica parado: a faixa e a lista de abas.
    const faixa = document.querySelector('[data-faixa-esperando]') as HTMLElement
    expect(faixa).not.toBeNull()
    expect(painel.contains(faixa)).toBe(false)
    expect(painel.contains(screen.getByRole('tablist'))).toBe(false)
  })

  it('o painel mede onde começa: a variável `--topo-do-painel` fica na caixa das abas, e sai com a tela', async () => {
    const rede = fakeNetwork()
    instalar(rede, { entregas: [entrega(1, 'pendente')] })
    montar()
    const painel = await screen.findByRole('tabpanel')
    // O `jsdom` não tem layout: o topo medido é 0, e o que importa é que a medida foi gravada no elemento que envolve as abas.
    const caixa = painel.closest('[style*="--topo-do-painel"]') as HTMLElement | null
    expect(caixa, 'a variável do topo está numa caixa acima do painel').not.toBeNull()
    expect(caixa?.style.getPropertyValue('--topo-do-painel')).toBe('0px')
    cleanup()
    expect(caixa?.style.getPropertyValue('--topo-do-painel')).toBe('')
  })

  it('sem "Ver mais": quando não há outra página, o botão não existe', async () => {
    const rede = fakeNetwork()
    instalar(rede, { entregas: [entrega(1, 'pendente')] })
    montar()
    await screen.findByRole('tabpanel')
    expect(screen.queryByRole('button', { name: 'Ver mais entregas' })).toBeNull()
  })
})

/** O que a professora vê de uma adaptação pendente quando a função está suspensa (agentes, 6.0; RF14): só o Rejeitar, e o aviso da escola. */
describe('a adaptação pendente com a função suspensa', () => {
  // O `jsdom` não traz o diálogo modal: abrir e fechar é pôr e tirar o atributo, como no `RespostaDiscursiva.test.tsx`.
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '')
    }
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      if (!this.hasAttribute('open')) return
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    }
  })
  const erro = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })
  const timeCom = (...suspensas: ChaveDeFuncao[]): FakeResponse => ({ status: 200, corpo: buildTime(new Set(suspensas)) })
  const decidirDe = (n: number) => `/v1/entregas/${id(900 + n)}/decidir`
  const entregaNaTela = (n: number) => waitFor(() => expect(document.getElementById(`entrega-${id(900 + n)}`)).not.toBeNull())
  const botoesDaEntrega = (n: number) => within(document.getElementById(`entrega-${id(900 + n)}`) as HTMLElement)
  /** O time muda entre uma leitura e outra: `suspensas` é lido na hora em que a chamada chega. */
  function instalarComTime(rede: FakeNetwork, quem: { entregas: readonly unknown[] }, time: () => FakeResponse | Promise<FakeResponse>): void {
    rede.responderPor('/v1/meus-vinculos', VINCULO)
    rede.responderPor('/v1/time', () => time())
    rede.responderPor(/^\/v1\/entregas(\?|$)/, { status: 200, corpo: { itens: quem.entregas } })
  }

  it('com a adaptação suspensa, a pendente perde o Aprovar e fica o Rejeitar, com o aviso; com a função ativa os dois botões ficam e o aviso não existe', async () => {
    const rede = fakeNetwork()
    instalarComTime(rede, { entregas: [entrega(1, 'pendente')] }, () => timeCom('adaptacao'))
    montar()
    await entregaNaTela(1)
    await waitFor(() => expect(document.querySelector('[data-entrega-de-funcao-suspensa]')).not.toBeNull())
    expect(botoesDaEntrega(1).queryByRole('button', { name: /^Aprovar/ })).toBeNull()
    expect(botoesDaEntrega(1).getByRole('button', { name: /^Rejeitar/ })).toBeTruthy()
    cleanup()

    const ativa = fakeNetwork()
    instalarComTime(ativa, { entregas: [entrega(1, 'pendente')] }, () => timeCom())
    montar()
    await entregaNaTela(1)
    await waitFor(() => expect(ativa.chamadas.some((chamada) => chamada.caminho === '/v1/time')).toBe(true))
    expect(botoesDaEntrega(1).getByRole('button', { name: /^Aprovar/ })).toBeTruthy()
    expect(botoesDaEntrega(1).getByRole('button', { name: /^Rejeitar/ })).toBeTruthy()
    expect(document.querySelector('[data-entrega-de-funcao-suspensa]')).toBeNull()
  })

  it('o selo da função suspensa na lista das funções diz "Suspensa nesta escola", e só nela', async () => {
    const rede = fakeNetwork()
    instalarComTime(rede, { entregas: [] }, () => timeCom('adaptacao'))
    montar()
    const suspensa = await waitFor(() => {
      const achada = document.querySelector<HTMLElement>('[data-funcao="adaptacao"]')
      if (achada === null) throw new Error('a função ainda não está na tela')
      return achada
    })
    expect(within(suspensa).getByText('Suspensa nesta escola')).toBeTruthy()
    expect(within(document.querySelector<HTMLElement>('[data-funcao="conversa_e_ferramentas"]') as HTMLElement).queryByText('Suspensa nesta escola')).toBeNull()
    expect(document.body.textContent).not.toMatch(/suspensa pela|coordenação suspendeu/i)
  })

  it('o aviso diz que a função está suspensa nesta escola e que só se rejeita, e não diz quem suspendeu', async () => {
    const rede = fakeNetwork()
    instalarComTime(rede, { entregas: [entrega(1, 'pendente'), entrega(2, 'aprovada')] }, () => timeCom('adaptacao'))
    montar()
    await waitFor(() => expect(document.querySelectorAll('[data-entrega-de-funcao-suspensa]')).toHaveLength(1))
    const aviso = document.querySelector('[data-entrega-de-funcao-suspensa]')?.textContent ?? ''
    expect(aviso).toBe('Esta função está suspensa nesta escola: a versão adaptada só pode ser rejeitada.')
    expect(aviso).toBe(AVISO_DA_ADAPTACAO_SUSPENSA)
    expect(aviso).not.toMatch(/coordena|turmma/i)
    // A decidida não espera ninguém: não tem o aviso nem o botão.
    expect(botoesDaEntrega(2).queryByRole('button', { name: /^(Aprovar|Rejeitar)/ })).toBeNull()
  })

  it('o time ainda carregando, ou com a leitura falhando, não afirma a suspensão: o Aprovar fica e o aviso não aparece (a metade em que a leitura chega e o Aprovar some é a do caso da tela aberta)', async () => {
    const rede = fakeNetwork()
    let leitura: { liberar(resposta: FakeResponse): void } | undefined
    instalarComTime(rede, { entregas: [entrega(1, 'pendente')] }, () => new Promise<FakeResponse>((resolver) => (leitura = { liberar: resolver })))
    montar()
    await entregaNaTela(1)
    await waitFor(() => expect(leitura).toBeDefined())
    // Com a leitura do time no ar.
    expect(botoesDaEntrega(1).getByRole('button', { name: /^Aprovar/ })).toBeTruthy()
    expect(document.querySelector('[data-entrega-de-funcao-suspensa]')).toBeNull()
    // A leitura falha: a tela segue sem afirmar a suspensão.
    await act(async () => leitura?.liberar(erro(404, 'NAO_ENCONTRADO')))
    await waitFor(() => expect(screen.queryByText('Carregando as funções…')).toBeNull())
    expect(botoesDaEntrega(1).getByRole('button', { name: /^Aprovar/ })).toBeTruthy()
    expect(document.querySelector('[data-entrega-de-funcao-suspensa]')).toBeNull()
  })

  it('suspensa com a tela aberta, aprovar é recusado: nada foi aprovado, a tela relê o time, e o item perde o Aprovar e ganha o aviso; com o pedido no ar o botão fica desligado, e a falha não aparece no diálogo', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let suspensa = false
    const leitura: { segura?: Promise<void> } = {}
    instalarComTime(rede, { entregas: [entrega(1, 'pendente')] }, async () => {
      await leitura.segura
      return timeCom(...(suspensa ? (['adaptacao'] as const) : []))
    })
    let soltar: (resposta: FakeResponse) => void = () => undefined
    rede.responderPor(decidirDe(1), () => new Promise<FakeResponse>((resolver) => (soltar = resolver)))
    montar()
    await entregaNaTela(1)
    await usuario.click(await botoesDaEntrega(1).findByRole('button', { name: /^Aprovar/ }))
    const dialogo = await screen.findByRole('alertdialog', { name: 'Aprovar a versão adaptada' })
    expect(within(dialogo).getByRole('alert').textContent).toBe('')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Aprovar a versão adaptada' }))
    // O pedido está no ar: o diálogo segue aberto, com o botão desligado, e a tela ainda não afirma suspensão.
    expect(await within(dialogo).findByRole('button', { name: 'Aprovando…' })).toHaveProperty('disabled', true)
    expect(document.querySelector('[data-entrega-de-funcao-suspensa]')).toBeNull()
    const leiturasDoTime = () => rede.chamadas.filter((chamada) => chamada.caminho === '/v1/time').length
    const antes = leiturasDoTime()
    suspensa = true
    // A releitura do time fica no ar: é nela que a falha do pedido apareceria no diálogo, e ela não aparece.
    let liberarALeitura: () => void = () => undefined
    leitura.segura = new Promise<void>((resolver) => (liberarALeitura = resolver))
    await act(async () => soltar(erro(409, 'FUNCAO_SUSPENSA')))
    await waitFor(() => expect(leiturasDoTime()).toBeGreaterThan(antes))
    expect(within(dialogo).getByRole('alert').textContent).toBe('')
    await act(async () => liberarALeitura())
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(screen.getByRole('status').textContent).toContain('A função foi suspensa enquanto você decidia, e nada foi aprovado.')
    expect(screen.getByRole('status').textContent).toContain(AVISO_DA_ADAPTACAO_SUSPENSA)
    await waitFor(() => expect(botoesDaEntrega(1).queryByRole('button', { name: /^Aprovar/ })).toBeNull())
    expect(botoesDaEntrega(1).getByRole('button', { name: /^Rejeitar/ })).toBeTruthy()
    expect(document.querySelector('[data-entrega-de-funcao-suspensa]')?.textContent).toBe(AVISO_DA_ADAPTACAO_SUSPENSA)
    // E a entrega segue pendente: só o pedido de decidir saiu uma vez.
    expect(rede.chamadas.filter((chamada) => chamada.caminho === decidirDe(1))).toHaveLength(1)
  })

  it('a entrega que outra aba já decidiu: o diálogo fecha depois de a tela reler, sem a falha dentro dele, e o aviso é o de "já decidida", e não o da suspensão', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let decidida = false
    const leitura: { segura?: Promise<void> } = {}
    rede.responderPor('/v1/meus-vinculos', VINCULO)
    rede.responderPor('/v1/time', timeCom())
    rede.responderPor(/^\/v1\/entregas(\?|$)/, async () => {
      await leitura.segura
      return { status: 200, corpo: { itens: [entrega(1, decidida ? 'aprovada' : 'pendente')] } }
    })
    let soltar: (resposta: FakeResponse) => void = () => undefined
    rede.responderPor(decidirDe(1), () => new Promise<FakeResponse>((resolver) => (soltar = resolver)))
    montar()
    await entregaNaTela(1)
    await usuario.click(await botoesDaEntrega(1).findByRole('button', { name: /^Aprovar/ }))
    const dialogo = await screen.findByRole('alertdialog', { name: 'Aprovar a versão adaptada' })
    await usuario.click(within(dialogo).getByRole('button', { name: 'Aprovar a versão adaptada' }))
    await within(dialogo).findByRole('button', { name: 'Aprovando…' })
    decidida = true
    let liberarALeitura: () => void = () => undefined
    leitura.segura = new Promise<void>((resolver) => (liberarALeitura = resolver))
    const leiturasDaLista = () => rede.chamadas.filter((chamada) => /^\/v1\/entregas(\?|$)/.test(chamada.caminho)).length
    const antes = leiturasDaLista()
    await act(async () => soltar(erro(409, 'ENTREGA_JA_DECIDIDA')))
    await waitFor(() => expect(leiturasDaLista()).toBeGreaterThan(antes))
    expect(within(dialogo).getByRole('alert').textContent).toBe('')
    await act(async () => liberarALeitura())
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(screen.getByRole('status').textContent).toBe('Esta entrega já tinha sido decidida. A tela foi atualizada com a decisão.')
    await waitFor(() => expect(botoesDaEntrega(1).queryByRole('button', { name: /^(Aprovar|Rejeitar)/ })).toBeNull())
    expect(document.querySelector('[data-entrega-de-funcao-suspensa]')).toBeNull()
  })

  it('outro erro da decisão fica no diálogo, com a mensagem do catálogo: o diálogo segue aberto, a tela não afirma suspensão, e o time não é relido', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalarComTime(rede, { entregas: [entrega(1, 'pendente')] }, () => timeCom())
    rede.responderPor(decidirDe(1), erro(500, 'ERRO_INTERNO'))
    montar()
    await entregaNaTela(1)
    await usuario.click(await botoesDaEntrega(1).findByRole('button', { name: /^Aprovar/ }))
    const dialogo = await screen.findByRole('alertdialog', { name: 'Aprovar a versão adaptada' })
    const leiturasDoTime = () => rede.chamadas.filter((chamada) => chamada.caminho === '/v1/time').length
    await waitFor(() => expect(leiturasDoTime()).toBe(1))
    await usuario.click(within(dialogo).getByRole('button', { name: 'Aprovar a versão adaptada' }))
    await waitFor(() => expect(within(dialogo).getByRole('alert').textContent).toBe('Não foi possível concluir agora. Tente de novo em instantes.'))
    expect(screen.queryByRole('alertdialog')).toBeTruthy()
    expect(screen.queryByText(/nada foi aprovado|já tinha sido decidida/)).toBeNull()
    expect(document.querySelector('[data-entrega-de-funcao-suspensa]')).toBeNull()
    expect(leiturasDoTime()).toBe(1)
  })
})
