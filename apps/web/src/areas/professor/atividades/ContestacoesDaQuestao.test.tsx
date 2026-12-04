// @vitest-environment jsdom
import { QueryObserver } from '@tanstack/react-query'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeNetwork, renderScreen, setupScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import { createQueryClient } from '../../../api/query-client'
import { contestacoesQueryOptions } from './api/contestacoes'
import { Contestacoes } from './ContestacoesDaQuestao'

/**
 * As contestações abertas no "Revisar a correção" (correcao-e-atencao, 11.0; PRD, RF4; `cenarios.md` §4): a lista por questão, os estados, a recusa com justificativa e cada erro dela. A rede é falsa; o diálogo e o cliente de
 * consultas são os da aba. O "Aceitar" que abre o diálogo do gabarito é do `Aprovar.test.tsx`; a regra no servidor, do `recusa.int.test.ts`; o fluxo na tela, do e2e.
 */
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const ATIVIDADE = id(1)
const LISTA = `/v1/atividades-aplicadas/${ATIVIDADE}/contestacoes`
const recusarEm = (contestacao: number) => `/v1/contestacoes/${id(contestacao)}/recusar`
const QUANDO = '2026-10-05T14:00:00.000Z'

type EstadoDaContestacao = 'aberta' | 'aceita' | 'recusada'
function contestacao(n: number, nome: string, questao: number, alternativa: number, estado: EstadoDaContestacao = 'aberta') {
  return { id: id(n), aluno: { id: id(100 + n), nome }, questao, alternativa, estado, justificativa: estado === 'recusada' ? 'A resposta certa continua sendo a B.' : null, criadaEm: QUANDO, decididaEm: estado === 'aberta' ? null : QUANDO }
}
const ANA = contestacao(11, 'Ana Sintética', 2, 2)
const BRUNO = contestacao(12, 'Bruno Sintético', 2, 3)

const ok = (corpo: unknown): FakeResponse => ({ status: 200, corpo })
const erro = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })
const lista = (contestacoes: readonly unknown[]) => ok({ atividadeAplicadaId: ATIVIDADE, contestacoes })

type Resposta = (vez: number) => FakeResponse | Promise<FakeResponse>
const chamadas = (rede: FakeNetwork, caminho: string) => rede.chamadas.filter((chamada) => chamada.caminho === caminho).length

/** A lista e a recusa da Ana. `vez` conta as chamadas daquele caminho, a partir de 1. */
function instalar({ ler = (() => lista([ANA, BRUNO])) as Resposta, recusar = (() => ok({ ...ANA, estado: 'recusada', justificativa: 'x'.repeat(8), decididaEm: QUANDO })) as Resposta } = {}): FakeNetwork {
  const rede = fakeNetwork()
  rede.responderPor(LISTA, () => ler(chamadas(rede, LISTA)))
  rede.responderPor(recusarEm(11), () => recusar(chamadas(rede, recusarEm(11))))
  return rede
}

/** O corpo que a tela mandou na recusa: o `fetch` falso guarda a chamada, e o corpo se lê dele. */
const corposDaRecusa = () =>
  vi
    .mocked(fetch)
    .mock.calls.filter(([caminho]) => caminho === recusarEm(11))
    .map(([, opcoes]) => JSON.parse(String(opcoes?.body)) as unknown)

function montar({ estrito = false } = {}) {
  const aoAceitar = vi.fn()
  const peca = <Contestacoes atividadeAplicadaId={ATIVIDADE} aoAceitar={aoAceitar} />
  renderScreen(estrito ? <StrictMode>{peca}</StrictMode> : peca)
  return { aoAceitar }
}

const secao = () => screen.getByRole('region', { name: 'Contestações abertas' })
const dialogo = () => screen.getByRole('alertdialog', { name: 'Recusar a contestação' })
const semDialogo = () => screen.queryByRole('alertdialog')
const campo = () => within(dialogo()).getByRole('textbox') as HTMLTextAreaElement
const confirmar = () => within(dialogo()).getByRole('button', { name: /^(Recusar|Recusando…)$/ }) as HTMLButtonElement
const previa = () => dialogo().querySelector('[data-previa-da-recusa]')
const avisos = () => within(secao()).queryAllByRole('status').map((regiao) => regiao.textContent)
const recusarDe = (nome: string) => screen.getByRole('button', { name: new RegExp(`^Recusar a contestação de ${nome}`) })
const escrever = (texto: string) => fireEvent.change(campo(), { target: { value: texto } })

async function abrirARecusa(nome = 'Ana Sintética') {
  const usuario = userEvent.setup()
  await usuario.click(await screen.findByRole('button', { name: new RegExp(`^Recusar a contestação de ${nome}`) }))
  return usuario
}

function presa() {
  let liberar: (resposta: FakeResponse) => void = () => undefined
  const resposta = new Promise<FakeResponse>((resolver) => (liberar = resolver))
  return { resposta, liberar: async (valor: FakeResponse) => void (await act(async () => liberar(valor))) }
}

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
afterEach(() => vi.unstubAllGlobals())

describe('Contestações abertas: a lista por questão', () => {
  it('cada questão com aberta traz o nome e a alternativa que o aluno acha certa, com "Aceitar" e "Recusar"; a aceita e a recusada não vêm, nem a questão só com respondidas', async () => {
    instalar({
      ler: () => lista([contestacao(13, 'Caio Sintético', 1, 0, 'aceita'), ANA, contestacao(14, 'Dora Sintética', 2, 0, 'aceita'), contestacao(15, 'Elis Sintética', 2, 0, 'recusada'), contestacao(16, 'Fabio Sintético', 3, 0)]),
    })
    montar()
    const daSegunda = await screen.findByRole('list', { name: 'Questão 2' })
    expect(within(daSegunda).getAllByRole('listitem').map((linha) => linha.querySelector('p')?.textContent)).toEqual(['Ana Sintética · acha que a certa é C'])
    expect(within(daSegunda).getByRole('button', { name: 'Aceitar a contestação de Ana Sintética, questão 2' }).textContent).toBe('Aceitar')
    expect(within(daSegunda).getByRole('button', { name: 'Recusar a contestação de Ana Sintética, questão 2' }).textContent).toBe('Recusar')
    expect(within(screen.getByRole('list', { name: 'Questão 3' })).getByRole('listitem').textContent).toContain('Fabio Sintético · acha que a certa é A')
    expect(screen.queryByRole('list', { name: 'Questão 1' })).toBeNull()
    expect(secao().textContent).not.toMatch(/Caio|Dora|Elis/)
    expect(within(secao()).getAllByRole('heading', { level: 3 }).map((titulo) => titulo.textContent)).toEqual(['Questão 2', 'Questão 3'])
  })

  it('duas da mesma questão ficam juntas, na ordem em que a API as manda; "Aceitar" entrega a contestação daquele aluno, com a alternativa dele', async () => {
    const usuario = userEvent.setup()
    instalar()
    const { aoAceitar } = montar()
    const daSegunda = await screen.findByRole('list', { name: 'Questão 2' })
    expect(within(daSegunda).getAllByRole('listitem').map((linha) => linha.querySelector('p')?.textContent)).toEqual(['Ana Sintética · acha que a certa é C', 'Bruno Sintético · acha que a certa é D'])
    await usuario.click(within(daSegunda).getByRole('button', { name: /^Aceitar a contestação de Bruno/ }))
    await usuario.click(within(daSegunda).getByRole('button', { name: /^Aceitar a contestação de Ana/ }))
    expect(aoAceitar.mock.calls.map(([dada]) => [(dada as typeof ANA).aluno.nome, (dada as typeof ANA).alternativa])).toEqual([
      ['Bruno Sintético', 3],
      ['Ana Sintética', 2],
    ])
    expect(semDialogo()).toBeNull()
  })

  it.each([
    [60, false],
    [61, true],
  ])('com %i abertas, o navegador pula o desenho das linhas fora da vista: %s; todas continuam no documento', async (quantas, pula) => {
    instalar({ ler: () => lista(Array.from({ length: quantas }, (_, n) => contestacao(500 + n, `Aluno ${String(n).padStart(2, '0')}`, 1, 0))) })
    montar()
    const linhas = within(await screen.findByRole('list', { name: 'Questão 1' })).getAllByRole('listitem')
    expect(linhas).toHaveLength(quantas)
    expect(linhas.every((linha) => linha.className.includes('content-visibility'))).toBe(pula)
    expect(linhas.some((linha) => linha.className.includes('content-visibility'))).toBe(pula)
  })
})

describe('Contestações abertas: o que fica na memória da aba', () => {
  it('fora da tela a lista não fica guardada (`gcTime: 0`): sem observador, o cache não guarda nome nenhum', async () => {
    instalar()
    const cliente = createQueryClient()
    const guardado = () => JSON.stringify(cliente.getQueryCache().getAll().map((consulta) => consulta.state.data))
    const observador = new QueryObserver(cliente, contestacoesQueryOptions(ATIVIDADE))
    const largar = observador.subscribe(() => undefined)
    await vi.waitFor(() => expect(guardado()).toContain('Ana Sintética'))
    largar()
    await vi.waitFor(() => expect(cliente.getQueryCache().getAll()).toHaveLength(0))
    expect(guardado()).not.toContain('Ana Sintética')
  })
})

describe('Contestações abertas: os estados', () => {
  it('carregando; depois, com dado', async () => {
    const trava = presa()
    instalar({ ler: () => trava.resposta })
    montar()
    expect(await screen.findByText('Carregando as contestações…')).toBeTruthy()
    expect(screen.queryByRole('list')).toBeNull()
    expect(secao().textContent).not.toContain('Nenhuma contestação')
    await trava.liberar(lista([ANA]))
    expect(await screen.findByRole('list', { name: 'Questão 2' })).toBeTruthy()
    expect(screen.queryByText('Carregando as contestações…')).toBeNull()
  })

  it('erro: a mensagem do catálogo e "Tentar de novo", que lê de novo e mostra a lista', async () => {
    const usuario = userEvent.setup()
    const rede = instalar({ ler: (vez) => (vez === 1 ? erro(429, 'LIMITE_EXCEDIDO') : lista([ANA])) })
    montar()
    expect(await within(await screen.findByRole('region', { name: 'Contestações abertas' })).findByRole('alert')).toBeTruthy()
    expect(secao().textContent).not.toMatch(/Nenhuma contestação|Carregando/)
    await usuario.click(within(secao()).getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('list', { name: 'Questão 2' })).toBeTruthy()
    expect(chamadas(rede, LISTA)).toBe(2)
  })

  it('o vazio diz o que aparece ali', async () => {
    instalar({ ler: () => lista([]) })
    montar()
    expect(await screen.findByText('Nenhuma contestação nesta atividade.')).toBeTruthy()
    expect(secao().textContent).toContain('Quando um aluno contestar uma questão, ela aparece aqui.')
    expect(screen.queryByRole('list')).toBeNull()
  })

  it('só com contestações já respondidas, o vazio fala das abertas, sem dizer que não houve nenhuma', async () => {
    instalar({ ler: () => lista([contestacao(13, 'Caio Sintético', 1, 0, 'aceita'), contestacao(15, 'Elis Sintética', 2, 0, 'recusada')]) })
    montar()
    expect(await screen.findByText('Nenhuma contestação aberta nesta atividade.')).toBeTruthy()
    expect(secao().textContent).toContain('Quando um aluno contestar uma questão, ela aparece aqui.')
    expect(screen.queryByText('Nenhuma contestação nesta atividade.')).toBeNull()
    expect(screen.queryByRole('list')).toBeNull()
  })
})

describe('Contestações abertas: a recusa', () => {
  it('traz no alto o aluno, a questão e a alternativa, o aviso do campo, e a prévia é o texto digitado', async () => {
    instalar()
    montar()
    await abrirARecusa('Bruno Sintético')
    const caixa = dialogo()
    expect([...caixa.querySelectorAll('dt')].map((rotulo) => `${rotulo.textContent ?? ''}: ${rotulo.nextElementSibling?.textContent ?? ''}`)).toEqual(['Aluno: Bruno Sintético', 'Questão: 2', 'Acha que a certa é: D'])
    expect(caixa.textContent).toContain('O aluno lê a sua justificativa no resultado. O gabarito e o resultado não mudam. Fica registrado que você recusou, com a data e a hora.')
    expect(within(caixa).getByRole('textbox', { name: /Por que você está recusando\?/ })).toBe(campo())
    expect(caixa.textContent).toContain('Escreva sobre a questão, não sobre o aluno. O aluno lê o que você escrever.')
    expect(previa()).toBeNull()
    escrever('   ')
    expect(previa()).toBeNull()
    escrever('  A alternativa D soma errado os mols.  ')
    expect([...(previa()?.querySelectorAll('p') ?? [])].map((p) => p.textContent)).toEqual(['O aluno vai ler:', 'A alternativa D soma errado os mols.'])
    escrever('A resposta é a C.')
    expect(previa()?.textContent).toBe('O aluno vai ler:A resposta é a C.')
  })

  it('com 7 caracteres (os espaços das pontas não contam) não envia e diz o que falta; com 8 envia, sem os espaços', async () => {
    const rede = instalar()
    montar()
    const usuario = await abrirARecusa()
    expect(dialogo().textContent).not.toContain('Escreva pelo menos')
    escrever('  1234567  ')
    await usuario.click(confirmar())
    expect(dialogo().textContent).toContain('Escreva pelo menos 8 caracteres: falta 1.')
    expect(chamadas(rede, recusarEm(11))).toBe(0)
    escrever('  12345678  ')
    await usuario.click(confirmar())
    await waitFor(() => expect(semDialogo()).toBeNull())
    expect(corposDaRecusa()).toEqual([{ justificativa: '12345678' }])
  })

  it.each([
    [500, 500],
    [501, 500],
  ])('com %i caracteres colados, o campo guarda e envia %i: 501 nunca sai', async (colados, enviados) => {
    instalar()
    montar()
    const usuario = await abrirARecusa()
    escrever('a'.repeat(colados))
    expect(campo().value).toHaveLength(enviados)
    await usuario.click(confirmar())
    await waitFor(() => expect(semDialogo()).toBeNull())
    expect(corposDaRecusa()).toEqual([{ justificativa: 'a'.repeat(enviados) }])
  })

  it('recusada: a lista é relida antes de o diálogo sair, a linha some, o aviso é dito e o foco vai à seção', async () => {
    const releitura = presa()
    const rede = instalar({ ler: (vez) => (vez === 1 ? lista([ANA, BRUNO]) : releitura.resposta) })
    montar()
    const usuario = await abrirARecusa()
    escrever('A alternativa C soma errado.')
    await usuario.click(confirmar())
    await waitFor(() => expect(chamadas(rede, LISTA)).toBe(2))
    expect(semDialogo()).not.toBeNull()
    await releitura.liberar(lista([{ ...ANA, estado: 'recusada', justificativa: 'A alternativa C soma errado.', decididaEm: QUANDO }, BRUNO]))
    await waitFor(() => expect(semDialogo()).toBeNull())
    expect(screen.queryByRole('button', { name: /de Ana Sintética/ })).toBeNull()
    expect(screen.getByRole('button', { name: /^Recusar a contestação de Bruno/ })).toBeTruthy()
    expect(avisos()).toContain('Contestação recusada. A justificativa fica no resultado do aluno.')
    expect(document.activeElement).toBe(secao())
  })

  it('cancelar não manda nada, devolve o foco a quem abriu, e o diálogo reaberto vem em branco', async () => {
    const rede = instalar()
    montar()
    const usuario = await abrirARecusa()
    escrever('Um texto que não vai.')
    await usuario.click(within(dialogo()).getByRole('button', { name: 'Cancelar' }))
    expect(semDialogo()).toBeNull()
    expect(document.activeElement).toBe(recusarDe('Ana Sintética'))
    expect(chamadas(rede, recusarEm(11))).toBe(0)
    await usuario.click(recusarDe('Ana Sintética'))
    expect(campo().value).toBe('')
  })

  it('dois cliques no mesmo instante mandam uma recusa só, e o botão diz "Recusando…" com o campo desligado', async () => {
    const trava = presa()
    const rede = instalar({ recusar: () => trava.resposta })
    montar({ estrito: true })
    await abrirARecusa()
    escrever('A alternativa C soma errado.')
    const botao = confirmar()
    act(() => {
      fireEvent.click(botao)
      fireEvent.click(botao)
    })
    await waitFor(() => expect(confirmar().textContent).toBe('Recusando…'))
    expect(confirmar().disabled).toBe(true)
    expect(campo().disabled).toBe(true)
    expect(chamadas(rede, recusarEm(11))).toBe(1)
    await trava.liberar(ok({ ...ANA, estado: 'recusada', justificativa: 'A alternativa C soma errado.', decididaEm: QUANDO }))
    await waitFor(() => expect(semDialogo()).toBeNull())
  })

  it('depois de uma falha, a segunda tentativa sai', async () => {
    const rede = instalar({ recusar: (vez) => (vez === 1 ? erro(429, 'LIMITE_EXCEDIDO') : ok({ ...ANA, estado: 'recusada', justificativa: 'A alternativa C soma errado.', decididaEm: QUANDO })) })
    montar()
    const usuario = await abrirARecusa()
    escrever('A alternativa C soma errado.')
    await usuario.click(confirmar())
    await waitFor(() => expect(within(dialogo()).getByRole('alert').textContent).not.toBe(''))
    await usuario.click(confirmar())
    await waitFor(() => expect(semDialogo()).toBeNull())
    expect(chamadas(rede, recusarEm(11))).toBe(2)
  })

  it('`CONTESTACAO_JA_DECIDIDA`: o diálogo fecha, a frase é dita e a lista é relida', async () => {
    const rede = instalar({ ler: (vez) => lista(vez === 1 ? [ANA, BRUNO] : [{ ...ANA, estado: 'aceita', decididaEm: QUANDO }, BRUNO]), recusar: () => erro(409, 'CONTESTACAO_JA_DECIDIDA') })
    montar()
    const usuario = await abrirARecusa()
    escrever('A alternativa C soma errado.')
    await usuario.click(confirmar())
    await waitFor(() => expect(semDialogo()).toBeNull())
    expect(avisos()).toContain('Esta contestação já foi respondida.')
    expect(chamadas(rede, LISTA)).toBe(2)
    expect(screen.queryByRole('button', { name: /de Ana Sintética/ })).toBeNull()
    expect(document.activeElement).toBe(secao())
  })

  it.each([
    ['o prazo estourado', () => erro(504, 'TEMPO_ESGOTADO')],
    ['o indisponível', () => erro(503, 'INDISPONIVEL_TENTE_DE_NOVO')],
  ])('com %s não se sabe se salvou: a frase fica no diálogo, o texto não se perde e a lista é relida por baixo, sem fechá-lo', async (_nome, falha) => {
    const rede = instalar({ ler: (vez) => lista(vez === 1 ? [ANA, BRUNO] : [{ ...ANA, estado: 'recusada', justificativa: 'A alternativa C soma errado.', decididaEm: QUANDO }, BRUNO]), recusar: falha })
    montar()
    const usuario = await abrirARecusa()
    escrever('A alternativa C soma errado.')
    await usuario.click(confirmar())
    await waitFor(() => expect(within(dialogo()).getByRole('alert').textContent).toBe('Não sabemos se foi salvo. Confira abaixo antes de tentar de novo.'))
    await waitFor(() => expect(screen.queryByRole('button', { name: /de Ana Sintética/ })).toBeNull())
    expect(chamadas(rede, LISTA)).toBe(2)
    expect(campo().value).toBe('A alternativa C soma errado.')
    expect(dialogo().textContent).toContain('Ana Sintética')
  })

  it('outro erro diz a frase do catálogo no diálogo, sem reler a lista', async () => {
    const rede = instalar({ recusar: () => erro(404, 'NAO_ENCONTRADO') })
    montar()
    const usuario = await abrirARecusa()
    expect(within(dialogo()).getByRole('alert').textContent).toBe('')
    escrever('A alternativa C soma errado.')
    await usuario.click(confirmar())
    await waitFor(() => expect(within(dialogo()).getByRole('alert').textContent).not.toBe(''))
    expect(within(dialogo()).getByRole('alert').textContent).not.toContain('Não sabemos')
    expect(chamadas(rede, LISTA)).toBe(1)
    expect(campo().value).toBe('A alternativa C soma errado.')
  })

  it('a resposta que chega depois de o diálogo sair não fecha o diálogo de outro aluno nem fala por ele, e a lista é relida', async () => {
    const trava = presa()
    const rede = instalar({ recusar: () => trava.resposta })
    montar()
    const usuario = await abrirARecusa()
    escrever('A alternativa C soma errado.')
    await usuario.click(confirmar())
    await usuario.click(within(dialogo()).getByRole('button', { name: 'Cancelar' }))
    await usuario.click(recusarDe('Bruno Sintético'))
    await trava.liberar(ok({ ...ANA, estado: 'recusada', justificativa: 'A alternativa C soma errado.', decididaEm: QUANDO }))
    await waitFor(() => expect(chamadas(rede, LISTA)).toBe(2))
    expect(dialogo().textContent).toContain('Bruno Sintético')
    expect(avisos()).not.toContain('Contestação recusada. A justificativa fica no resultado do aluno.')
  })

  it('abrir outra recusa apaga o aviso da anterior', async () => {
    instalar()
    montar()
    const usuario = await abrirARecusa()
    escrever('A alternativa C soma errado.')
    await usuario.click(confirmar())
    await waitFor(() => expect(avisos()).toContain('Contestação recusada. A justificativa fica no resultado do aluno.'))
    await usuario.click(recusarDe('Bruno Sintético'))
    expect(avisos()).not.toContain('Contestação recusada. A justificativa fica no resultado do aluno.')
  })

  it('a tela não fala em nota', async () => {
    instalar()
    montar()
    await abrirARecusa()
    expect(document.body.textContent).not.toMatch(/\bnotas?\b|\bconceitos?\b|pontuaç/i)
  })
})
