// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeNetwork, renderScreen, setupScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import { CorrigirGabarito } from './CorrigirGabarito'

/**
 * "Corrigir o gabarito" (correcao-e-atencao, 10.0; Tech Spec, seção 8; `cenarios.md` §4): o que o diálogo mostra antes de confirmar, o pedido no ar, o resultado por turma e cada erro. A rede é falsa
 * (a leitura e a correção são o mesmo caminho, separadas pelo método); o diálogo e o cliente de consultas são os da aba. A correção de verdade é do `gabarito.int.test.ts` e o fluxo na tela, do e2e.
 */
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const ATIVIDADE = id(1)
const CAMINHO = `/v1/atividades-aplicadas/${ATIVIDADE}/gabarito`
const HABILIDADE = { codigo: 'QUI.EM.05', descricao: 'Interpretar gráficos de solubilidade.' }
const TURMA = { '7A': id(71), '7B': id(72), '7C': id(73), '8A': id(81) } as const
const [APLICADA_7A, ADAPTADA_7A, APLICADA_7B, APLICADA_7C, APLICADA_8A] = [id(11), id(12), id(13), id(14), id(15)]

type EstadoDoLoteDaTurma = 'pendente' | 'aprovada' | 'rejeitada' | null
const aplicacao = (atividadeAplicadaId: string, turma: keyof typeof TURMA, estadoDoLote: EstadoDoLoteDaTurma) => ({ atividadeAplicadaId, turmaId: TURMA[turma], turmaNome: turma as string, estadoDoLote })

/** A questão 1 sem contestação; a 2, com o gabarito B, duas abertas que marcam C e uma que marca D. A 7A tem duas aplicações (a original e a adaptada); a 8A não é turma de quem lê. */
function gabarito(mudanca: { efetivo?: number; aplicacoes?: ReturnType<typeof aplicacao>[]; outras?: { turmaId: string; abertas: number }[] } = {}) {
  const { efetivo = 1, outras = [{ turmaId: TURMA['8A'], abertas: 3 }] } = mudanca
  const aplicacoes = mudanca.aplicacoes ?? [aplicacao(APLICADA_8A, '8A', null), aplicacao(APLICADA_7B, '7B', 'aprovada'), aplicacao(APLICADA_7A, '7A', 'aprovada'), aplicacao(ADAPTADA_7A, '7A', 'aprovada'), aplicacao(APLICADA_7C, '7C', null)]
  return {
    atividadeAplicadaId: ATIVIDADE,
    questoes: [
      { numero: 1, gabaritoDoArtefato: 0, gabaritoEfetivo: 0, correcoes: [], abertas: [] },
      { numero: 2, gabaritoDoArtefato: 1, gabaritoEfetivo: efetivo, correcoes: [], abertas: [{ alternativa: 2, quantidade: 2 }, { alternativa: 3, quantidade: 1 }] },
    ],
    aplicacoes,
    abertasDeOutrasTurmas: outras,
  }
}

/** O gabarito de depois da correção: a 7A com os dois lotes para revisar, a 7B com o aprovado que já estava no gabarito, a 7C aberta e a 8A sem resposta. */
const DEPOIS = gabarito({
  efetivo: 2,
  aplicacoes: [aplicacao(APLICADA_7A, '7A', 'pendente'), aplicacao(ADAPTADA_7A, '7A', 'pendente'), aplicacao(APLICADA_7B, '7B', 'aprovada'), aplicacao(APLICADA_7C, '7C', null), aplicacao(APLICADA_8A, '8A', null)],
})

type Resultado = 'recorrigida' | 'esperando_a_funcao' | 'sem_lote'
const resultado = (atividadeAplicadaId: string, turma: keyof typeof TURMA, desfecho: Resultado) => ({ atividadeAplicadaId, turmaId: TURMA[turma], resultado: desfecho })
function feita(aplicacoes?: ReturnType<typeof resultado>[], contestacoesAceitas = 2) {
  return {
    questao: 2,
    alternativa: 2,
    aplicacoes: aplicacoes ?? [resultado(APLICADA_7A, '7A', 'recorrigida'), resultado(ADAPTADA_7A, '7A', 'recorrigida'), resultado(APLICADA_7B, '7B', 'recorrigida'), resultado(APLICADA_8A, '8A', 'sem_lote'), resultado(APLICADA_7C, '7C', 'sem_lote')],
    contestacoesAceitas,
  }
}

const ok = (corpo: unknown): FakeResponse => ({ status: 200, corpo })
const erro = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })

type Resposta = (vez: number) => FakeResponse | Promise<FakeResponse>
const metodos = (rede: FakeNetwork, metodo: string) => rede.chamadas.filter((chamada) => chamada.metodo === metodo && chamada.caminho === CAMINHO).length

/** A leitura e a correção no mesmo caminho: o método diz qual é. `vez` conta as chamadas daquele método, a partir de 1. */
function instalar(rede: FakeNetwork, { ler = (vez: number) => ok(vez === 1 ? gabarito() : DEPOIS), corrigir = (() => ok(feita())) as Resposta }: { ler?: Resposta; corrigir?: Resposta } = {}): void {
  rede.responderPor(CAMINHO, () => {
    const metodo = rede.chamadas.at(-1)?.metodo ?? 'GET'
    return (metodo === 'POST' ? corrigir : ler)(metodos(rede, metodo))
  })
}

function montar({ numero = 2, habilidade = HABILIDADE as typeof HABILIDADE | null, estrito = false, focoDeReserva = undefined as (() => void) | undefined } = {}) {
  const aoFechar = vi.fn()
  const peca = <CorrigirGabarito atividadeAplicadaId={ATIVIDADE} numeroDaQuestao={numero} habilidade={habilidade} aoFechar={aoFechar} {...(focoDeReserva === undefined ? {} : { focoDeReserva })} />
  const tela = renderScreen(estrito ? <StrictMode>{peca}</StrictMode> : peca)
  return { aoFechar, tela }
}

const dialogo = (numero = 2) => screen.getByRole('alertdialog', { name: `Corrigir o gabarito da questão ${String(numero)}` })
const botao = (nome: string) => within(screen.getByRole('alertdialog')).getByRole('button', { name: nome })
const confirmar = () => botao('Corrigir o gabarito')
const opcao = (nome: string) => within(screen.getByRole('alertdialog')).getByRole('radio', { name: nome }) as HTMLInputElement
const valorDe = (rotulo: string) => within(screen.getByRole('alertdialog')).getByText(rotulo).nextElementSibling?.textContent
const desligado = (elemento: HTMLElement) => elemento.hasAttribute('disabled')

async function aberto(numero = 2) {
  await screen.findByRole('group', { name: 'Qual é a resposta certa?' })
  return dialogo(numero)
}

/** Uma promessa que o teste resolve quando quiser: a resposta no ar. */
function presa() {
  let liberar: (resposta: FakeResponse) => void = () => undefined
  const resposta = new Promise<FakeResponse>((resolver) => (liberar = resolver))
  return { resposta, liberar: async (valor: FakeResponse) => void (await act(async () => liberar(valor))) }
}

async function corrigirPara(letra: string) {
  const usuario = userEvent.setup()
  await aberto()
  await usuario.click(opcao(letra))
  await usuario.click(confirmar())
  return usuario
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

describe('Corrigir o gabarito: o diálogo antes de confirmar', () => {
  it('mostra a questão pelo número e pela habilidade, o gabarito de agora e o novo, as turmas uma vez cada, e confirmar só liga com outra resposta escolhida', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    const caixa = await aberto()
    expect(caixa.textContent).toContain('Questão 2 · QUI.EM.05: Interpretar gráficos de solubilidade.')
    expect(valorDe('Gabarito de agora')).toBe('B')
    expect(valorDe('Gabarito novo')).toBe('a escolher')
    // As turmas em ordem de nome, a 7A uma vez só, com as duas aplicações dela.
    expect(within(caixa).getByText('A atividade foi aplicada em 7A, 7B, 7C e 8A. Cada turma volta a “para revisar”, e o resultado anterior vale até a nova aprovação.')).toBeTruthy()
    expect(within(caixa).getAllByRole('radio')).toHaveLength(4)
    expect(opcao('B (a de agora)').disabled).toBe(true)
    expect(opcao('C').disabled).toBe(false)
    expect(desligado(confirmar())).toBe(true)
    expect(caixa.textContent).not.toMatch(/será aceita|serão aceitas|continuam abertas/)

    await usuario.click(opcao('C'))
    expect(valorDe('Gabarito novo')).toBe('C')
    expect(desligado(confirmar())).toBe(false)
    expect(metodos(rede, 'POST')).toBe(0)
  })

  it('diz quantas contestações a resposta escolhida aceita, quantas ficam abertas, e das outras turmas só a contagem', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    const caixa = await aberto()
    expect(within(caixa).getByText('Contestações abertas nesta atividade em outras turmas: 8A (3). As desta questão que marcam a resposta que você escolher também são aceitas.')).toBeTruthy()

    await usuario.click(opcao('C'))
    expect(within(caixa).getByText('2 contestações marcaram C e serão aceitas.')).toBeTruthy()
    // A aberta de outra alternativa (D) não é aceita: fica para ser respondida.
    expect(within(caixa).getByText('1 contestação marcou outra alternativa. Estas continuam abertas: responda cada uma. O aluno lê a sua justificativa.')).toBeTruthy()

    await usuario.click(opcao('D'))
    expect(within(caixa).getByText('1 contestação marcou D e será aceita.')).toBeTruthy()
    expect(within(caixa).getByText('2 contestações marcaram outra alternativa. Estas continuam abertas: responda cada uma. O aluno lê a sua justificativa.')).toBeTruthy()

    await usuario.click(opcao('A'))
    expect(within(caixa).getByText('Nenhuma contestação aberta desta questão marcou A.')).toBeTruthy()
    expect(within(caixa).getByText('3 contestações marcaram outra alternativa. Estas continuam abertas: responda cada uma. O aluno lê a sua justificativa.')).toBeTruthy()
  })

  it('quando todas as abertas marcam a resposta escolhida, não fala em alguma que continua aberta; a questão sem contestação não fala em contestação, e sem outra turma não há a frase delas', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    const base = gabarito({ outras: [] })
    instalar(rede, { ler: () => ok({ ...base, questoes: base.questoes.map((questao) => (questao.numero === 2 ? { ...questao, abertas: [{ alternativa: 2, quantidade: 2 }] } : questao)) }) })
    montar()
    const caixa = await aberto()
    expect(caixa.textContent).not.toContain('outras turmas')
    await usuario.click(opcao('C'))
    expect(within(caixa).getByText('2 contestações marcaram C e serão aceitas.')).toBeTruthy()
    expect(caixa.textContent).not.toContain('continuam abertas')
  })

  it('a questão 1, sem contestação e sem habilidade, diz "Sem habilidade" e nada sobre contestação', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, { ler: () => ok(gabarito({ outras: [] })) })
    montar({ numero: 1, habilidade: null })
    const caixa = await aberto(1)
    expect(caixa.textContent).toContain('Questão 1 · Sem habilidade')
    expect(valorDe('Gabarito de agora')).toBe('A')
    await usuario.click(opcao('C'))
    expect(valorDe('Gabarito novo')).toBe('C')
    expect(caixa.textContent).not.toMatch(/contesta/i)
  })

  it('com até 5 turmas os nomes vêm na frase; com 6, a frase diz quantas e a lista fica recolhida; com 1, "A turma volta"', async () => {
    const comTurmas = (quantas: number) => gabarito({ outras: [], aplicacoes: Array.from({ length: quantas }, (_, indice) => ({ atividadeAplicadaId: id(200 + indice), turmaId: id(300 + indice), turmaNome: `${String(6 + indice)}A`, estadoDoLote: null })) })
    const rede = fakeNetwork()
    instalar(rede, { ler: () => ok(comTurmas(5)) })
    const cinco = montar()
    let caixa = await aberto()
    expect(caixa.textContent).toContain('A atividade foi aplicada em 6A, 7A, 8A, 9A e 10A. Cada turma volta a “para revisar”')
    expect(caixa.querySelector('details')).toBeNull()
    cinco.tela.unmount()
    vi.unstubAllGlobals()

    const outra = fakeNetwork()
    instalar(outra, { ler: () => ok(comTurmas(6)) })
    const seis = montar()
    caixa = await aberto()
    expect(caixa.textContent).toContain('A atividade foi aplicada em 6 turmas. Cada turma volta a “para revisar”')
    const recolhida = caixa.querySelector('details')
    expect(recolhida?.open).toBe(false)
    expect(recolhida?.querySelector('summary')?.textContent).toBe('Ver as 6 turmas')
    expect(within(recolhida as HTMLElement).getAllByRole('listitem', { hidden: true }).map((item) => item.textContent)).toEqual(['6A', '7A', '8A', '9A', '10A', '11A'])
    seis.tela.unmount()
    vi.unstubAllGlobals()

    const uma = fakeNetwork()
    instalar(uma, { ler: () => ok(comTurmas(1)) })
    montar()
    expect((await aberto()).textContent).toContain('A atividade foi aplicada em 6A. A turma volta a “para revisar”')
  })

  it('carregando, sem confirmar; o erro tem "Tentar de novo", que lê de novo; e o foco começa no texto, não no botão que confirma', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    const primeira = presa()
    instalar(rede, { ler: (vez) => (vez === 1 ? primeira.resposta : ok(gabarito())) })
    const { aoFechar } = montar()
    expect(await screen.findByText('Carregando o gabarito…')).toBeTruthy()
    expect(desligado(confirmar())).toBe(true)
    expect(desligado(botao('Cancelar'))).toBe(false)
    expect(document.activeElement).toBe(screen.getByText(/Questão 2 · QUI\.EM\.05/).parentElement)

    // Limite excedido não é repetido sozinho (`shouldRetry`): o erro chega na hora.
    await primeira.liberar(erro(429, 'LIMITE_EXCEDIDO'))
    expect((await screen.findByText(/Muitas tentativas|Muitos pedidos|Espere/)).closest('[role="alert"]')).toBeTruthy()
    expect(screen.queryByText('Carregando o gabarito…')).toBeNull()
    // Dois cliques no mesmo instante leem uma vez só.
    const tentar = botao('Tentar de novo')
    act(() => {
      tentar.click()
      tentar.click()
    })
    await aberto()
    expect(metodos(rede, 'GET')).toBe(2)
    await usuario.click(botao('Cancelar'))
    expect(aoFechar).toHaveBeenCalledTimes(1)
  })
})

describe('Corrigir o gabarito: o pedido no ar', () => {
  it('"Corrigindo…" desligado, sem "Cancelar" nem troca de escolha; o Esc não fecha, o fechamento do navegador reabre, e dois cliques mandam um pedido só', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    const correcao = presa()
    instalar(rede, { corrigir: () => correcao.resposta })
    const { aoFechar } = montar()
    await aberto()
    await usuario.click(opcao('C'))
    const antes = confirmar()
    act(() => {
      antes.click()
      antes.click()
    })

    await waitFor(() => expect(desligado(botao('Corrigindo…'))).toBe(true))
    expect(metodos(rede, 'POST')).toBe(1)
    expect(desligado(botao('Cancelar'))).toBe(true)
    expect(['A', 'C', 'D'].map((letra) => opcao(letra).disabled)).toEqual([true, true, true])
    const andamento = screen.getByText('Corrigindo as turmas. Espere o resultado.')
    expect(andamento.getAttribute('role')).toBe('status')
    expect(document.activeElement).toBe(andamento)

    // O Esc chega como `cancel`: o diálogo o segura.
    fireEvent(dialogo(), new Event('cancel', { cancelable: true }))
    expect(aoFechar).not.toHaveBeenCalled()
    // O Chrome fecha sozinho no segundo Esc sem gesto: o diálogo volta, com o pedido ainda no ar.
    const fechado = dialogo() as HTMLDialogElement
    await act(async () => fechado.close())
    expect(aoFechar).not.toHaveBeenCalled()
    expect(dialogo()).not.toBe(fechado)
    expect((dialogo() as HTMLDialogElement).open).toBe(true)
    expect(document.activeElement?.textContent).toBe('Corrigindo as turmas. Espere o resultado.')
    expect(metodos(rede, 'POST')).toBe(1)

    await correcao.liberar(ok(feita()))
    expect(await screen.findByRole('list', { name: 'Resultado por turma' })).toBeTruthy()
    // Terminado o pedido, o Esc volta a fechar.
    fireEvent(dialogo(), new Event('cancel', { cancelable: true }))
    expect(aoFechar).toHaveBeenCalledTimes(1)
  })

  it('sem pedido no ar, o fechamento pelo navegador fecha', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    const { aoFechar } = montar()
    await aberto()
    await act(async () => (dialogo() as HTMLDialogElement).close())
    expect(aoFechar).toHaveBeenCalledTimes(1)
  })

  it('quando quem abriu o diálogo não está mais na tela, o foco vai para a reserva ao sair', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    const focoDeReserva = vi.fn()
    const { tela } = montar({ focoDeReserva })
    await aberto()
    expect(focoDeReserva).not.toHaveBeenCalled()
    tela.unmount()
    expect(focoDeReserva).toHaveBeenCalledTimes(1)
  })

  it('o corpo do pedido é a questão do diálogo e a alternativa escolhida', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar({ estrito: true })
    await corrigirPara('D')
    await screen.findByRole('list', { name: 'Resultado por turma' })
    const enviados = vi.mocked(fetch).mock.calls.filter(([, opcoes]) => opcoes?.method === 'POST').map(([caminho, opcoes]) => [caminho, JSON.parse(String(opcoes?.body))])
    expect(enviados).toEqual([[CAMINHO, { questao: 2, alternativa: 3 }]])
  })
})

describe('Corrigir o gabarito: o resultado por turma', () => {
  const linhas = async () => within(await screen.findByRole('list', { name: 'Resultado por turma' })).getAllByRole('listitem').map((item) => item.textContent)

  it('diz as turmas para revisar, a que já estava neste gabarito, e numa frase só a aberta e a sem resposta, lidas depois da correção; o foco vai ao resultado', async () => {
    const rede = fakeNetwork()
    const depois = presa()
    // A leitura de antes da correção diz "aprovada" em todas: o resultado não pode sair dela.
    instalar(rede, { ler: (vez) => (vez === 1 ? ok(gabarito()) : vez === 2 ? ok(gabarito()) : depois.resposta) })
    montar()
    await corrigirPara('C')
    expect(await screen.findByText('Lendo o resultado por turma…')).toBeTruthy()
    expect(screen.queryByRole('list', { name: 'Resultado por turma' })).toBeNull()
    await depois.liberar(ok(DEPOIS))
    expect(await linhas()).toEqual(['7A: para revisar', '7B: o resultado aprovado já está neste gabarito', '7C e 8A: nada a recorrigir: a prova ainda está aberta ou ninguém fez'])
    const caixa = dialogo()
    expect(within(caixa).getByText('Gabarito da questão 2 corrigido para C.')).toBeTruthy()
    expect(within(caixa).getByText('2 contestações aceitas.')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByText(/^Gabarito da questão 2 corrigido para C\.$/).parentElement)
    expect(screen.getByRole('list', { name: 'Resultado por turma' }).parentElement?.getAttribute('aria-live')).toBe('polite')
    expect(within(caixa).queryByRole('radio')).toBeNull()
    expect(within(caixa).queryByRole('button', { name: 'Cancelar' })).toBeNull()
  })

  it('duas turmas para revisar vêm na mesma linha; a turma com a segunda chamada ainda aberta não é repetida na frase de nada a recorrigir; e sem contestação aceita não há contagem', async () => {
    const rede = fakeNetwork()
    const segundaChamada = id(16)
    const depois = gabarito({ efetivo: 2, aplicacoes: [aplicacao(APLICADA_7B, '7B', 'pendente'), aplicacao(APLICADA_7A, '7A', 'pendente'), aplicacao(segundaChamada, '7A', null)] })
    instalar(rede, { ler: (vez) => ok(vez === 1 ? gabarito() : depois), corrigir: () => ok(feita([resultado(APLICADA_7B, '7B', 'recorrigida'), resultado(APLICADA_7A, '7A', 'recorrigida'), resultado(segundaChamada, '7A', 'sem_lote')], 0)) })
    montar()
    await corrigirPara('C')
    expect(await linhas()).toEqual(['7A e 7B: para revisar'])
    expect(dialogo().textContent).not.toMatch(/aceita/)
  })

  it('com a função suspensa, diz que o gabarito fica corrigido e a correção espera, e em quais turmas', async () => {
    const rede = fakeNetwork()
    instalar(rede, { corrigir: () => ok(feita([resultado(APLICADA_7B, '7B', 'esperando_a_funcao'), resultado(APLICADA_7A, '7A', 'esperando_a_funcao'), resultado(APLICADA_7C, '7C', 'sem_lote')], 1)) })
    montar()
    await corrigirPara('C')
    expect(await linhas()).toEqual(['O gabarito fica corrigido, e a correção espera a função voltar. Turmas: 7A e 7B.', '7C: nada a recorrigir: a prova ainda está aberta ou ninguém fez'])
    expect(within(dialogo()).getByText('1 contestação aceita.')).toBeTruthy()
  })

  it('a turma cujo lote foi decidido entre a correção e a leitura não é dita como para revisar', async () => {
    // Rejeitado nesse meio-tempo, ou sem lote nenhum na releitura: nos dois, o que a correção deixou já não é o que a tela leu.
    for (const estado of ['rejeitada', null] as const) {
      const rede = fakeNetwork()
      instalar(rede, { ler: (vez) => ok(vez === 1 ? gabarito() : gabarito({ aplicacoes: [aplicacao(APLICADA_7A, '7A', estado)] })), corrigir: () => ok(feita([resultado(APLICADA_7A, '7A', 'recorrigida')])) })
      const { tela } = montar()
      await corrigirPara('C')
      expect(await linhas(), String(estado)).toEqual(['7A: a correção mudou de novo; confira em Atividades da turma'])
      tela.unmount()
      vi.unstubAllGlobals()
    }
  })

  it('se a leitura de depois falha, diz que o gabarito foi corrigido e oferece "Tentar de novo", sem inventar o resultado com a leitura de antes', async () => {
    const rede = fakeNetwork()
    let falha = true
    instalar(rede, { ler: (vez) => (vez === 1 ? ok(gabarito()) : falha ? erro(429, 'LIMITE_EXCEDIDO') : ok(DEPOIS)) })
    montar()
    await corrigirPara('C')
    expect(await screen.findByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
    expect(within(dialogo()).getByText('Gabarito da questão 2 corrigido para C.')).toBeTruthy()
    expect(screen.queryByRole('list', { name: 'Resultado por turma' })).toBeNull()
    expect(dialogo().textContent).not.toContain('já está neste gabarito')
    falha = false
    const antes = metodos(rede, 'GET')
    const tentar = botao('Tentar de novo')
    act(() => {
      tentar.click()
      tentar.click()
    })
    expect((await linhas())[0]).toBe('7A: para revisar')
    // Os dois cliques no mesmo instante leem uma vez só.
    expect(metodos(rede, 'GET')).toBe(antes + 1)
  })
})

describe('Corrigir o gabarito: os erros', () => {
  const alerta = () => within(dialogo()).getByRole('alert')

  it('"esta já é a resposta certa": diz a frase, volta à escolha e relê o gabarito', async () => {
    const rede = fakeNetwork()
    instalar(rede, { ler: (vez) => ok(vez === 1 ? gabarito() : gabarito({ efetivo: 2 })), corrigir: () => erro(409, 'GABARITO_JA_E_ESTE') })
    montar()
    await corrigirPara('C')
    await waitFor(() => expect(alerta().textContent).toBe('Esta já é a resposta certa da questão.'))
    await waitFor(() => expect(valorDe('Gabarito de agora')).toBe('C'))
    expect(valorDe('Gabarito novo')).toBe('a escolher')
    expect(desligado(confirmar())).toBe(true)
    expect(desligado(botao('Cancelar'))).toBe(false)
    expect(document.activeElement).toBe(alerta())
  })

  it('volta à escolha mesmo que a releitura falhe: nada fica marcado', async () => {
    const rede = fakeNetwork()
    instalar(rede, { ler: (vez) => (vez === 1 ? ok(gabarito()) : erro(429, 'LIMITE_EXCEDIDO')), corrigir: () => erro(409, 'GABARITO_JA_E_ESTE') })
    montar()
    await corrigirPara('C')
    await waitFor(() => expect(metodos(rede, 'GET')).toBe(2))
    await waitFor(() => expect(alerta().textContent).toBe('Esta já é a resposta certa da questão.'))
    expect(opcao('C').checked).toBe(false)
    expect(desligado(confirmar())).toBe(true)
  })

  it.each([
    ['o prazo estourado', () => erro(504, 'TEMPO_ESGOTADO')],
    ['a conexão que caiu', () => Promise.reject(new TypeError('Failed to fetch'))],
  ] satisfies [string, Resposta][])('%s: diz que não sabemos se foi salvo, mantém a escolha e relê', async (_nome, corrigir) => {
    const rede = fakeNetwork()
    instalar(rede, { ler: () => ok(gabarito()), corrigir })
    montar()
    await corrigirPara('C')
    await waitFor(() => expect(alerta().textContent).toBe('Não sabemos se foi salvo. Confira abaixo antes de tentar de novo.'))
    await waitFor(() => expect(metodos(rede, 'GET')).toBe(2))
    expect(opcao('C').checked).toBe(true)
    expect(desligado(confirmar())).toBe(false)
  })

  it('quando a releitura mostra que a correção entrou, confirmar fica desligado: a escolha é a de agora', async () => {
    const rede = fakeNetwork()
    instalar(rede, { ler: (vez) => ok(vez === 1 ? gabarito() : gabarito({ efetivo: 2 })), corrigir: () => erro(504, 'TEMPO_ESGOTADO') })
    montar()
    await corrigirPara('C')
    await waitFor(() => expect(valorDe('Gabarito de agora')).toBe('C'))
    expect(desligado(confirmar())).toBe(true)
  })

  it('o outro erro diz a frase do catálogo, sem reler, e trocar a escolha tira o aviso; confirmar de novo manda outro pedido', async () => {
    const rede = fakeNetwork()
    instalar(rede, { corrigir: () => erro(404, 'NAO_ENCONTRADO') })
    montar()
    const usuario = await corrigirPara('C')
    await waitFor(() => expect(alerta().textContent).not.toBe(''))
    expect(alerta().textContent).not.toContain('NAO_ENCONTRADO')
    expect(alerta().textContent).not.toContain('Não sabemos se foi salvo')
    expect(metodos(rede, 'GET')).toBe(1)
    await usuario.click(confirmar())
    await waitFor(() => expect(metodos(rede, 'POST')).toBe(2))
    await waitFor(() => expect(alerta().textContent).not.toBe(''))
    await usuario.click(opcao('D'))
    expect(alerta().textContent).toBe('')
  })
})
