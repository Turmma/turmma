// @vitest-environment jsdom
import { ErrorCode, MENSAGENS_DE_ERRO, type ContestacaoDoAluno, type MeuDiagnosticoResponse } from '@educa/shared'
import { focusManager } from '@tanstack/react-query'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { fakeNetwork, renderScreen, setupScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import { PRAZOS_DA_CHAMADA_MS } from '../../../api/client'
import Atividade from '../Atividade'

/**
 * "Contestar esta questão" no resultado da atividade (correcao-e-atencao, 12.0; PRD, RF3; `cenarios.md` §4). A rede é falsa; a tela, o cliente de consultas e a folha são os de verdade.
 *
 * A prova chega **embaralhada**: a questão que o aluno vê primeiro é a de número 2, e as alternativas dela estão fora da ordem original. É o que separa a posição da tela do número e do índice que o pedido leva.
 */
setupScreen()

beforeEach(() => {
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: true, media: consulta, addEventListener: () => undefined, removeEventListener: () => undefined }))
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})

afterEach(() => focusManager.setFocused(undefined))

const idDaAtividade = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const citacao = { materialId: '0190f5a0-0000-7000-8000-0000000000b1', pagina: 3, trecho: 'Trecho sintético.' }
const DECIDIDA_EM = '2026-12-01T12:00:00.000Z'
const ENVIADA = 'Contestação enviada. Quem dá a aula ainda vai responder.'
const INCERTO = 'Não sabemos se foi salvo. Confira abaixo antes de tentar de novo.'
const JA_CONTESTADA = 'Você já contestou esta questão. A resposta aparece aqui.'
const MUITAS = 'Muitas contestações em pouco tempo. Espere um minuto e tente de novo.'

function prova(atividadeAplicadaId: string): FakeResponse {
  return {
    status: 200,
    corpo: {
      comecou: true, modo: 'online_objetiva', janela: null,
      atividadeAplicadaId,
      titulo: 'Lista sintética',
      avaliativa: false,
      estado: 'aberta',
      adaptacao: null,
      questoes: [
        { numero: 2, enunciado: 'Quanto é dois mais dois?', alternativas: ['Seis', 'Quatro', 'Sete', 'Cinco'], ordemDasAlternativas: [2, 0, 3, 1] },
        { numero: 1, enunciado: 'Enunciado sintético da outra questão', alternativas: ['Um', 'Dois', 'Três', 'Zero'], ordemDasAlternativas: [0, 1, 2, 3] },
      ],
      respostas: [],
      enviadaEm: '2026-10-22T13:20:00.000Z',
      tempo: { limiteEm: null, agora: '2026-10-22T13:30:00.000Z', envio: 'aluno' },
    },
  }
}

type QuestaoCorrigida = MeuDiagnosticoResponse['questoes'][number]

function resultado(atividadeAplicadaId: string, daDois: Partial<QuestaoCorrigida> = {}, daUm: Partial<QuestaoCorrigida> = {}): FakeResponse {
  const corpo: MeuDiagnosticoResponse = {
    atividadeAplicadaId,
    titulo: 'Lista sintética',
    acertos: 0,
    total: 2,
    porHabilidade: [],
    questoes: [
      { numero: 1, alternativa: 1, gabarito: 0, correta: false, explicacao: 'Explicação sintética um.', citacao, ...daUm },
      { numero: 2, alternativa: 1, gabarito: 0, correta: false, explicacao: 'Explicação sintética dois.', citacao, ...daDois },
    ],
    aprovadoPor: { nome: 'Professora Sintética' },
    aprovadoEm: '2026-11-30T15:00:00.000Z',
  }
  return { status: 200, corpo }
}

const contestacao = (campos: Partial<ContestacaoDoAluno> = {}): ContestacaoDoAluno => ({ questao: 2, alternativa: 1, estado: 'aberta', situacao: 'aberta', justificativa: null, criadaEm: '2026-11-30T16:00:00.000Z', decididaEm: null, ...campos })
const criada: FakeResponse = { status: 201, corpo: contestacao() }
const apiError = (status: number, codigo: ErrorCode): FakeResponse => ({ status, corpo: { erro: { codigo } } })

/** Uma resposta que o caso solta quando quiser. */
function segurada() {
  let soltar: (resposta: FakeResponse) => void = () => undefined
  const promessa = new Promise<FakeResponse>((resolver) => (soltar = resolver))
  return { promessa, soltar: (resposta: FakeResponse) => act(async () => soltar(resposta)) }
}

interface Cena {
  /** A primeira leitura do resultado e as seguintes, na ordem; a última vale para as que vierem depois. */
  readonly leituras?: (id: string) => readonly (FakeResponse | Promise<FakeResponse>)[]
  readonly envio?: () => FakeResponse | Promise<FakeResponse>
}

async function abrirResultado(n: number, { leituras = (id) => [resultado(id)], envio = () => criada }: Cena = {}) {
  const id = idDaAtividade(n)
  const rede = fakeNetwork()
  const respostas = leituras(id)
  let lidas = 0
  rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id))
  rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, () => Promise.resolve(respostas[Math.min(lidas++, respostas.length - 1)] as FakeResponse))
  rede.responderPor(`/v1/atividades-aplicadas/${id}/contestacoes`, () => Promise.resolve(envio()))
  const localizacao = memoryLocation({ path: `/aluno/atividades/${id}` })
  renderScreen(
    <Router hook={localizacao.hook}>
      <Atividade atividadeAplicadaId={id} porta={{ comecou: true, modo: 'online_objetiva', janela: null }} />
    </Router>,
  )
  await screen.findByRole('region', { name: 'Seu resultado' })
  return { id, rede }
}

const pedidos = (rede: FakeNetwork) =>
  rede.chamadas.flatMap((chamada, indice) => (chamada.metodo === 'POST' && chamada.caminho.endsWith('/contestacoes') ? [JSON.parse(String(vi.mocked(fetch).mock.calls[indice]?.[1]?.body)) as unknown] : []))
const leiturasDoResultado = (rede: FakeNetwork) => rede.chamadas.filter((chamada) => chamada.caminho.endsWith('/meu-diagnostico')).length
const contestar = (posicao: number) => screen.queryByRole('button', { name: `Contestar esta questão: questão ${String(posicao)}` })
const botaoDeContestar = (posicao: number) => screen.getByRole('button', { name: `Contestar esta questão: questão ${String(posicao)}` })
const folha = () => screen.queryByRole('dialog')
const enviar = () => within(screen.getByRole('dialog')).getByRole('button', { name: /^(Enviar a contestação|Enviando…)$/ }) as HTMLButtonElement
const item = (posicao: number) => document.querySelectorAll<HTMLElement>('[data-questao-corrigida]')[posicao - 1] as HTMLElement
const regiao = (posicao: number) => item(posicao).querySelector<HTMLElement>('[data-resultado-da-contestacao]') as HTMLElement
const alertaDaFolha = () => within(screen.getByRole('dialog')).getByRole('alert').textContent

/** Abre a folha da primeira questão da tela e marca "D. Cinco", o índice original 1. */
async function marcar(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.click(botaoDeContestar(1))
  await usuario.click(within(screen.getByRole('dialog')).getByRole('radio', { name: 'D. Cinco' }))
}

describe('contestar uma questão: a folha (RF3)', () => {
  it('cada questão do resultado oferece contestar; a folha pergunta, mostra o efeito antes de enviar e só tem as alternativas: nenhum campo de texto', async () => {
    const usuario = userEvent.setup()
    await abrirResultado(1)
    expect(contestar(1)).toBeTruthy()
    expect(contestar(2)).toBeTruthy()
    // Contagem, e não `queryByRole`: com mais de uma folha aberta ele estoura antes de a asserção olhar.
    expect(screen.queryAllByRole('dialog')).toHaveLength(0)

    await usuario.click(botaoDeContestar(1))
    const aberta = screen.getByRole('dialog', { name: 'Contestar a questão 1' })
    expect(within(aberta).getByRole('group', { name: 'Qual você acha que é a resposta certa?' })).toBeTruthy()
    expect(within(aberta).getByText('Quanto é dois mais dois?')).toBeTruthy()
    const descricao = document.getElementById(aberta.getAttribute('aria-describedby') ?? '')
    expect(descricao?.textContent).toBe('Quem dá a aula vai ver e responder aqui.')
    expect(within(aberta).getAllByRole('radio')).toHaveLength(3)
    expect(within(aberta).queryAllByRole('textbox')).toHaveLength(0)
    expect(aberta.querySelectorAll('textarea, input:not([type="radio"]), [contenteditable]')).toHaveLength(0)
  })

  it('a alternativa do gabarito não é oferecida, e as outras vêm com a letra e na ordem em que o aluno as viu', async () => {
    const usuario = userEvent.setup()
    await abrirResultado(2)
    await usuario.click(botaoDeContestar(1))
    const nomes = within(screen.getByRole('dialog')).getAllByRole('radio').map((radio) => radio.closest('label')?.textContent)
    expect(nomes).toEqual(['A. Seis', 'C. Sete', 'D. Cinco'])
  })

  it('nada sai sem alternativa marcada; enviar leva o número original e o índice original, e só os dois', async () => {
    const usuario = userEvent.setup()
    const { rede } = await abrirResultado(3)
    await usuario.click(botaoDeContestar(1))
    expect(enviar().disabled).toBe(true)
    fireEvent.submit(enviar().form as HTMLFormElement)
    await act(() => new Promise<void>((pronto) => setTimeout(pronto, 20)))
    expect(pedidos(rede)).toHaveLength(0)
    await usuario.click(within(screen.getByRole('dialog')).getByRole('radio', { name: 'D. Cinco' }))
    expect((within(screen.getByRole('dialog')).getByRole('radio', { name: 'D. Cinco' }) as HTMLInputElement).checked).toBe(true)
    expect(enviar().disabled).toBe(false)
    await usuario.click(enviar())
    await waitFor(() => expect(folha()).toBeNull())
    expect(pedidos(rede)).toEqual([{ questao: 2, alternativa: 1 }])
  })

  it('cancelar é um toque: nada é enviado, o foco volta a quem abriu, e a folha reaberta vem sem marca', async () => {
    const usuario = userEvent.setup()
    const { rede } = await abrirResultado(4)
    await marcar(usuario)
    await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }))
    expect(folha()).toBeNull()
    expect(document.activeElement).toBe(botaoDeContestar(1))
    expect(pedidos(rede)).toHaveLength(0)

    await usuario.click(botaoDeContestar(1))
    expect(within(screen.getByRole('dialog')).getAllByRole('radio').filter((radio) => (radio as HTMLInputElement).checked)).toHaveLength(0)
    expect(enviar().disabled).toBe(true)
  })

  it('o resultado relido com a folha aberta torna gabarito a alternativa marcada: ela sai das opções e o envio desliga', async () => {
    const usuario = userEvent.setup()
    await abrirResultado(5, { leituras: (id) => [resultado(id), resultado(id, { gabarito: 1 })] })
    await marcar(usuario)
    expect(enviar().disabled).toBe(false)
    act(() => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })
    await waitFor(() => expect(within(screen.getByRole('dialog')).queryByRole('radio', { name: 'D. Cinco' })).toBeNull())
    expect(enviar().disabled).toBe(true)
  })
})

describe('contestar uma questão: o que volta do envio (RF3)', () => {
  it('a contestação aparece na questão, numa região `aria-live`, com o foco nela, antes mesmo de a releitura voltar; depois, vale o que a releitura trouxe', async () => {
    const usuario = userEvent.setup()
    const releitura = segurada()
    const { id, rede } = await abrirResultado(6, { leituras: (atividade) => [resultado(atividade), releitura.promessa] })
    await marcar(usuario)
    await usuario.click(enviar())

    await waitFor(() => expect(regiao(1).textContent).toBe(ENVIADA))
    expect(regiao(1).getAttribute('aria-live')).toBe('polite')
    expect(folha()).toBeNull()
    expect(document.activeElement).toBe(regiao(1))
    expect(contestar(1)).toBeNull()
    // Só a questão contestada ganhou a contestação.
    expect(contestar(2)).toBeTruthy()
    expect(regiao(2).textContent).toBe('')

    expect(leiturasDoResultado(rede)).toBe(2)
    await releitura.soltar(resultado(id, { contestacao: contestacao({ estado: 'aceita', situacao: 'aceita_esperando' }) }))
    await waitFor(() => expect(regiao(1).textContent).toBe('Aceita: o gabarito foi corrigido. O resultado muda quando quem dá a aula aprovar a nova correção.'))
  })

  it('dois cliques no mesmo instante mandam uma contestação só', async () => {
    const usuario = userEvent.setup()
    const pedido = segurada()
    const { rede } = await abrirResultado(7, { envio: () => pedido.promessa })
    await marcar(usuario)
    const botao = enviar()
    act(() => {
      fireEvent.click(botao)
      fireEvent.click(botao)
    })
    await waitFor(() => expect(enviar().textContent).toBe('Enviando…'))
    expect(enviar().disabled).toBe(true)
    await pedido.soltar(criada)
    await waitFor(() => expect(folha()).toBeNull())
    expect(pedidos(rede)).toHaveLength(1)
  })

  it('`JA_CONTESTADA`: a frase fica na questão, a folha fecha e o resultado relido mostra a que já existe', async () => {
    const usuario = userEvent.setup()
    const { rede } = await abrirResultado(8, {
      leituras: (id) => [resultado(id), resultado(id, { contestacao: contestacao() })],
      envio: () => apiError(409, ErrorCode.JA_CONTESTADA),
    })
    await marcar(usuario)
    await usuario.click(enviar())

    await waitFor(() => expect(within(regiao(1)).getByText(ENVIADA)).toBeTruthy())
    expect(within(regiao(1)).getByText(JA_CONTESTADA)).toBeTruthy()
    expect(folha()).toBeNull()
    expect(document.activeElement).toBe(regiao(1))
    expect(leiturasDoResultado(rede)).toBe(2)
  })

  it('o prazo estourado no navegador: não se sabe se salvou, a folha fecha e o resultado é relido', async () => {
    const usuario = userEvent.setup()
    const { rede } = await abrirResultado(17)
    // A resposta que não chega: o pedido só termina quando o próprio cliente o aborta, no fim do prazo.
    const daRede = vi.mocked(fetch).getMockImplementation()
    if (daRede === undefined) throw new Error('a rede falsa não foi montada')
    vi.mocked(fetch).mockImplementation((caminho, opcoes) =>
      String(caminho).endsWith('/contestacoes') ? new Promise((_, rejeitar) => opcoes?.signal?.addEventListener('abort', () => rejeitar(new DOMException('abortado', 'AbortError')))) : daRede(caminho, opcoes),
    )
    await marcar(usuario)
    vi.useFakeTimers()
    try {
      fireEvent.click(enviar())
      await act(() => vi.advanceTimersByTimeAsync(PRAZOS_DA_CHAMADA_MS.leitura))
    } finally {
      vi.useRealTimers()
    }

    await waitFor(() => expect(folha()).toBeNull())
    expect(regiao(1).textContent).toBe(INCERTO)
    await waitFor(() => expect(leiturasDoResultado(rede)).toBe(2))
  })

  it('a conexão que cai: não se sabe se salvou, a folha fecha, o resultado é relido, e abrir de novo tira o aviso', async () => {
    const usuario = userEvent.setup()
    const { rede } = await abrirResultado(9, { envio: () => Promise.reject(new TypeError('sem rede')) })
    await marcar(usuario)
    await usuario.click(enviar())

    await waitFor(() => expect(regiao(1).textContent).toBe(INCERTO))
    expect(folha()).toBeNull()
    expect(document.activeElement).toBe(regiao(1))
    await waitFor(() => expect(leiturasDoResultado(rede)).toBe(2))
    expect(contestar(1)).toBeTruthy()

    await usuario.click(botaoDeContestar(1))
    expect(regiao(1).textContent).toBe('')
    expect(alertaDaFolha()).toBe('')
  })

  it('429: a frase fica na folha, sem reler, dá para tentar de novo, e cancelar leva a frase embora', async () => {
    const usuario = userEvent.setup()
    const { rede } = await abrirResultado(10, { envio: () => apiError(429, ErrorCode.LIMITE_EXCEDIDO) })
    await marcar(usuario)
    await usuario.click(enviar())

    await waitFor(() => expect(alertaDaFolha()).toBe(MUITAS))
    // Fora do miolo que rola: no fim dele, o erro nascia abaixo da dobra a 360 px (a medida na janela está no e2e `aluno-atividade`).
    expect(within(screen.getByRole('dialog')).getByRole('alert').closest('[data-painel-miolo]')).toBeNull()
    expect(regiao(1).textContent).toBe('')
    expect(leiturasDoResultado(rede)).toBe(1)
    await waitFor(() => expect(enviar().disabled).toBe(false))
    expect((within(screen.getByRole('dialog')).getByRole('radio', { name: 'D. Cinco' }) as HTMLInputElement).checked).toBe(true)
    await usuario.click(enviar())
    await waitFor(() => expect(pedidos(rede)).toHaveLength(2))

    await waitFor(() => expect(alertaDaFolha()).toBe(MUITAS))
    await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }))
    expect(regiao(1).textContent).toBe('')
    expect(document.activeElement).toBe(botaoDeContestar(1))
  })

  it('a folha fechada com o pedido no ar: reaberta, continua enviando; a confirmação chega à questão, com o foco', async () => {
    const usuario = userEvent.setup()
    const pedido = segurada()
    const { rede } = await abrirResultado(11, { leituras: (id) => [resultado(id), resultado(id, { contestacao: contestacao() })], envio: () => pedido.promessa })
    await marcar(usuario)
    await usuario.click(enviar())
    await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }))
    expect(folha()).toBeNull()

    await usuario.click(botaoDeContestar(1))
    expect(enviar().textContent).toBe('Enviando…')
    expect(enviar().disabled).toBe(true)
    expect(within(screen.getByRole('dialog')).getAllByRole('radio').every((radio) => (radio as HTMLInputElement).disabled)).toBe(true)
    await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }))

    await pedido.soltar(criada)
    await waitFor(() => expect(regiao(1).textContent).toBe(ENVIADA))
    await waitFor(() => expect(document.activeElement).toBe(regiao(1)))
    expect(pedidos(rede)).toHaveLength(1)
  })

  it('a recusa do servidor que chega com a folha fechada é dita na questão', async () => {
    const usuario = userEvent.setup()
    const pedido = segurada()
    await abrirResultado(12, { envio: () => pedido.promessa })
    await marcar(usuario)
    await usuario.click(enviar())
    await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }))
    await pedido.soltar(apiError(500, ErrorCode.ERRO_INTERNO))
    await waitFor(() => expect(regiao(1).textContent).toBe(MENSAGENS_DE_ERRO.ERRO_INTERNO))
    expect(contestar(1)).toBeTruthy()
  })
})

describe('a questão já contestada ou corrigida (RF3)', () => {
  it('a questão do resultado que não está na prova lida não oferece contestar: não há alternativa para mostrar', async () => {
    await abrirResultado(16, {
      leituras: (id) => {
        const lido = resultado(id).corpo as MeuDiagnosticoResponse
        return [{ status: 200, corpo: { ...lido, total: 3, questoes: [...lido.questoes, { numero: 3, alternativa: null, gabarito: 0, correta: false, explicacao: 'Explicação sintética três.', citacao }] } }]
      },
    })
    expect(document.querySelectorAll('[data-questao-corrigida]')).toHaveLength(3)
    expect(screen.getAllByRole('button', { name: /^Contestar esta questão/ })).toHaveLength(2)
  })

  it('a contestada não oferece contestar de novo: diz a frase da `situacao`, com a justificativa; a outra segue com o botão', async () => {
    await abrirResultado(13, {
      leituras: (id) => [resultado(id, { contestacao: contestacao({ estado: 'recusada', situacao: 'recusada_e_corrigida', justificativa: 'Releia o enunciado.', decididaEm: DECIDIDA_EM }) })],
    })
    expect(contestar(1)).toBeNull()
    expect(contestar(2)).toBeTruthy()
    expect([...regiao(1).querySelectorAll('p')].map((frase) => frase.textContent)).toEqual(['Recusada por quem dá a aula:', 'Releia o enunciado.', 'Depois, o gabarito foi corrigido para a alternativa que você marcou.'])
  })

  it('a questão corrigida diz quando foi corrigida, contestada ou não; sem `gabaritoCorrigidoEm`, nada', async () => {
    const frase = 'O gabarito desta questão foi corrigido por um professor da escola em 01/12/2026.'
    await abrirResultado(14, { leituras: (id) => [resultado(id, { explicacao: undefined, gabaritoCorrigidoEm: DECIDIDA_EM })] })
    expect(item(1).textContent).toContain(frase)
    expect(contestar(1)).toBeTruthy()
    expect(item(2).textContent).toContain('Explicação sintética um.')
    expect(item(2).textContent).not.toContain('foi corrigido por um professor')
  })

  it('a questão corrigida e contestada diz as duas coisas', async () => {
    await abrirResultado(15, { leituras: (id) => [resultado(id, { explicacao: undefined, gabaritoCorrigidoEm: DECIDIDA_EM, contestacao: contestacao({ estado: 'aceita', situacao: 'aceita_valendo', decididaEm: DECIDIDA_EM }) })] })
    expect(item(1).textContent).toContain('O gabarito desta questão foi corrigido por um professor da escola em 01/12/2026.')
    expect(regiao(1).textContent).toBe('Aceita: o gabarito foi corrigido, e o seu resultado já é o novo.')
    // Uma frase e mais nada: sem erro, justificativa nem "depois" vazios.
    expect(regiao(1).querySelectorAll('p')).toHaveLength(1)
  })
})
