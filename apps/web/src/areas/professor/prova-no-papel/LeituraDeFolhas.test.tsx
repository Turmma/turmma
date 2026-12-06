// @vitest-environment jsdom
import type { FolhasResponse } from '@educa/shared'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as Sessao from '../../../api/sessao'
import { createQueryClient } from '../../../api/query-client'
import { SignOutContext } from '../../../components/sign-out-context'
import { setupScreen, fakeNetwork, renderScreen, type FakeResponse } from '../../../__fixtures__/render-screen'
import { LADO_MAIOR_DO_BITMAP_PX } from './leitor/constantes'
import type { RespostaDeLeitura } from './leitor/protocolo'
import { folhasQueryOptions } from './api'
import LeituraDeFolhas from './LeituraDeFolhas'

/**
 * A tela de leitura das folhas (prova-no-papel, 15.0; RF5 a RF7 e RF14): o aviso da galeria, a lista que não carregou, a câmera pedida, negada e parada quando a aba sai, as fotos uma por vez, o bitmap fechado quando a leitura estoura o
 * prazo, a lista em `aria-live` e o "sair" que confirma com conferência pendente. A rede e o leitor são falsos (o leitor é um Web Worker, que o jsdom não tem); a fila, a lista e a tela são as de verdade.
 */
setupScreen()

// Os ouvintes de troca de sessão que a tela registra, para o teste disparar a troca sem passar pelo login.
const ouvintesDeTroca = vi.hoisted(() => new Set<() => void>())
vi.mock('../../../api/sessao', async (importar) => {
  const real = await importar<typeof Sessao>()
  return {
    ...real,
    aoTrocarDeSessao: (ouvinte: () => void) => {
      ouvintesDeTroca.add(ouvinte)
      const cancelar = real.aoTrocarDeSessao(ouvinte)
      return () => {
        ouvintesDeTroca.delete(ouvinte)
        cancelar()
      }
    },
  }
})

const leitor = vi.hoisted(() => ({
  read: vi.fn<(fonte: Blob | ImageBitmap, geometria: { bolinhas: readonly unknown[] }, origem: 'foto' | 'camera') => Promise<RespostaDeLeitura>>(),
  encerrar: vi.fn(),
  abriu: vi.fn(),
}))
const LEITOR_FALSO = {
  openLeitorDeFolha: () => {
    leitor.abriu()
    return { read: leitor.read, encerrar: leitor.encerrar }
  },
}
vi.mock('./leitor/abrir-leitor', () => LEITOR_FALSO)

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const APLICADA = id(1)
const BASE = `/v1/atividades-aplicadas/${APLICADA}/papel`
const codigo = (n: number) => `ABCDEFGHJK${String(10 + n)}`
type Aluno = FolhasResponse['alunos'][number]
const aluno = (n: number, nome: string): Aluno => ({ alunoId: id(100 + n), nome, situacao: 'falta', codigo: codigo(n) })
const TURMA = [aluno(1, 'Ana Souza'), aluno(2, 'Bia Lima')]
const LINHAS_DA_FOLHA = 5

function lista(alunos: readonly Aluno[] = TURMA): FakeResponse {
  return { status: 200, corpo: { questoes: LINHAS_DA_FOLHA, alunos, contagens: { alunos: alunos.length, lidas: 0, manuais: 0, faltam: alunos.length, semFolha: 0 } } }
}
const lidaDe = (n: number, questoes: Extract<RespostaDeLeitura, { tipo: 'lida' }>['questoes'] = [{ posicao: 1, leitura: { resultado: 'letra', letra: 'A' }, fracoes: [] }]): RespostaDeLeitura => ({ tipo: 'lida', id: n, codigo: codigo(n), questoes })
const foto = (nome = 'folha.jpg') => new File(['x'], nome, { type: 'image/jpeg' })

interface Track {
  readonly stop: ReturnType<typeof vi.fn>
}
let faixas: Track[]
let pedirCamera: ReturnType<typeof vi.fn>
let desmontar: () => void

const TAMANHOS_DO_JSDOM = (['videoWidth', 'videoHeight'] as const).map((nome) => [nome, Object.getOwnPropertyDescriptor(HTMLVideoElement.prototype, nome)] as const)

beforeEach(() => {
  leitor.read.mockReset()
  leitor.encerrar.mockReset()
  leitor.abriu.mockReset()
  faixas = []
  pedirCamera = vi.fn(async () => {
    const faixa: Track = { stop: vi.fn() }
    faixas.push(faixa)
    return { getTracks: () => [faixa] } as unknown as MediaStream
  })
  vi.stubGlobal('navigator', { ...navigator, mediaDevices: { getUserMedia: pedirCamera } })
  HTMLMediaElement.prototype.play = vi.fn(async () => undefined)
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: consulta === '(min-width: 768px)', media: consulta, addEventListener: () => undefined, removeEventListener: () => undefined }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  )
  URL.createObjectURL = vi.fn(() => 'blob:nao-deveria')
  URL.revokeObjectURL = vi.fn()
})

afterEach(() => {
  vi.restoreAllMocks()
  // O `/turmas` de um caso (o "Voltar" sem histórico) não passa ao seguinte.
  window.history.replaceState(null, '', '/')
  vi.useRealTimers()
  // O tamanho do quadro que um caso pôs no protótipo não passa ao seguinte: volta o do jsdom (zero).
  for (const [nome, original] of TAMANHOS_DO_JSDOM) {
    if (original === undefined) Reflect.deleteProperty(HTMLVideoElement.prototype, nome)
    else Object.defineProperty(HTMLVideoElement.prototype, nome, original)
  }
})

const SEM_SAIR = { sair: () => undefined, saindo: false }
const ENVELOPE_503: FakeResponse = { status: 503, corpo: { erro: { codigo: 'INDISPONIVEL_TENTE_DE_NOVO', mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } }

/** `put` troca a resposta de toda leitura (o 503 que segura a folha em "Não enviada"); `casca` é o "Sair" da casca. */
function montar(resposta: FakeResponse = lista(), { put, casca = SEM_SAIR }: { put?: FakeResponse | ((caminho: string) => FakeResponse | Promise<FakeResponse>); casca?: typeof SEM_SAIR } = {}) {
  const rede = fakeNetwork()
  rede.responderPor(`${BASE}/folhas`, resposta)
  for (const { alunoId, codigo: cod } of TURMA.flatMap((a) => (a.codigo === undefined ? [] : [{ alunoId: a.alunoId, codigo: a.codigo }]))) rede.responderPor(`${BASE}/leituras/${cod}`, put ?? { status: 200, corpo: { alunoId } })
  desmontar = renderScreen(
    <SignOutContext.Provider value={casca}>
      <LeituraDeFolhas atividadeAplicadaId={APLICADA} />
    </SignOutContext.Provider>,
  ).unmount
  return rede
}
const entradaDeFotos = (): HTMLInputElement => document.querySelector('input[type="file"]') as HTMLInputElement
const pronto = () => waitFor(() => expect(screen.getByRole('button', { name: 'Escolher fotos' }).hasAttribute('disabled')).toBe(false))

/** Segura o pedido da câmera: a espera devolvida só volta depois de a tela pedir a câmera, e traz quem entrega o fluxo. */
function holdCamera(): () => Promise<(fluxo: MediaStream) => void> {
  let entregar: ((fluxo: MediaStream) => void) | undefined
  pedirCamera.mockImplementationOnce(() => new Promise<MediaStream>((resolver) => (entregar = resolver)))
  return () =>
    waitFor(() => {
      if (entregar === undefined) throw new Error('a tela ainda não pediu a câmera')
      return entregar
    })
}

/** Os tempos da máquina carregada: o desenho que passa da fatia de 5 ms do React, e o relógio de zero que vence antes de o efeito rodar. */
const DESENHO_LENTO_MS = 30
const ATRASO_DO_LACO_MS = 3

/**
 * O que a máquina carregada faz, sem depender dela: o texto da câmera chega à tela, e o caso segue, antes de o efeito pedir a câmera.
 * Só reproduz isso enquanto o React agenda o efeito como hoje no jsdom (fatia de 5 ms, relógio de zero): se mudar, deixa de reproduzir sem avisar. Quem garante o caso é o `holdCamera`.
 */
function maquinaCarregada(): void {
  const gastar = (ms: number): void => {
    for (const fim = performance.now() + ms; performance.now() < fim; );
  }
  const criar = document.createElement.bind(document)
  vi.spyOn(document, 'createElement').mockImplementation((nome: string, opcoes?: ElementCreationOptions) => {
    if (nome === 'video') gastar(DESENHO_LENTO_MS)
    return criar(nome, opcoes)
  })
  const agendar = globalThis.setTimeout
  vi.spyOn(globalThis, 'setTimeout').mockImplementation(((feito: (...args: unknown[]) => void, ms?: number, ...args: unknown[]) => {
    const relogio = agendar(feito, ms, ...args)
    if (ms === 0) gastar(ATRASO_DO_LACO_MS)
    return relogio
  }) as typeof setTimeout)
}

describe('LeituraDeFolhas: antes da lista', () => {
  it('carregando, diz que carrega, e nem a câmera nem o leitor abrem', async () => {
    const rede = fakeNetwork()
    rede.responderPor(`${BASE}/folhas`, () => new Promise<FakeResponse>(() => undefined))
    renderScreen(<LeituraDeFolhas atividadeAplicadaId={APLICADA} />)
    expect(await screen.findByText('Carregando a turma…')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(pedirCamera).not.toHaveBeenCalled()
    expect(leitor.abriu).not.toHaveBeenCalled()
    const evento = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(evento)
    expect(evento.defaultPrevented).toBe(false)
  })

  it('a lista que não carregou diz "Não foi possível carregar a turma. Tente de novo.", oferece "Tentar de novo", e o leitor não abre: sem a lista nada é lido', async () => {
    montar({ status: 429, corpo: { erro: { codigo: 'LIMITE_EXCEDIDO', mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })
    expect((await screen.findByRole('alert')).textContent).toBe('Não foi possível carregar a turma. Tente de novo.')
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
    expect(screen.queryByText('Carregando a turma…')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Escolher fotos' })).toBeNull()
    expect(leitor.abriu).not.toHaveBeenCalled()
    expect(pedirCamera).not.toHaveBeenCalled()
  })
})

describe('LeituraDeFolhas: a câmera e o seletor', () => {
  it('pedindo a câmera, diz "Pedindo a câmera…"; com ela ligada, o vídeo está na tela', async () => {
    const cameraPedida = holdCamera()
    maquinaCarregada()
    montar()
    expect(await screen.findByText('Pedindo a câmera…')).toBeTruthy()
    const liberar = await cameraPedida()
    const fluxo = { getTracks: () => [] } as unknown as MediaStream
    await act(async () => {
      liberar(fluxo)
    })
    await waitFor(() => expect(screen.queryByText('Pedindo a câmera…')).toBeNull())
    expect((document.querySelector('video') as HTMLVideoElement).srcObject).toBe(fluxo)
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled()
    expect(pedirCamera).toHaveBeenCalledWith({ video: { facingMode: { ideal: 'environment' }, width: { ideal: LADO_MAIOR_DO_BITMAP_PX } }, audio: false })
  })

  it('com a câmera ligada e nenhuma linha, diz "Aponte a câmera para uma folha inteira, com o código à vista.", e a primeira linha da lista o tira', async () => {
    const cameraPedida = holdCamera()
    maquinaCarregada()
    montar()
    // Pedindo a câmera (a tela já com a lista e sem nenhuma linha), a dica ainda não vale.
    await screen.findByText('Pedindo a câmera…')
    expect(screen.queryByText('Aponte a câmera para uma folha inteira, com o código à vista.')).toBeNull()
    const liberar = await cameraPedida()
    await act(async () => {
      liberar({ getTracks: () => [] } as unknown as MediaStream)
    })
    expect(await screen.findByText('Aponte a câmera para uma folha inteira, com o código à vista.')).toBeTruthy()
    leitor.read.mockResolvedValueOnce(lidaDe(1))
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto()])
    expect(await screen.findByText('Lida: Ana Souza')).toBeTruthy()
    expect(screen.queryByText('Aponte a câmera para uma folha inteira, com o código à vista.')).toBeNull()
  })

  it('a câmera negada diz "Sem câmera. Escolha as fotos das folhas." e o seletor segue à mão', async () => {
    pedirCamera.mockRejectedValueOnce(new DOMException('negada', 'NotAllowedError'))
    montar()
    expect((await screen.findByText('Sem câmera. Escolha as fotos das folhas.')).textContent).toBe('Sem câmera. Escolha as fotos das folhas.')
    await pronto()
    expect(entradaDeFotos().multiple).toBe(true)
  })

  it('o aparelho sem câmera cai no mesmo lugar', async () => {
    vi.stubGlobal('navigator', { ...navigator, mediaDevices: undefined })
    montar()
    expect(await screen.findByText('Sem câmera. Escolha as fotos das folhas.')).toBeTruthy()
  })

  it('o aviso fixo da galeria está junto do seletor, com o texto exato, e descreve o campo', async () => {
    montar()
    await pronto()
    expect(screen.queryByText('Carregando a turma…')).toBeNull()
    const aviso = screen.getByText('Essas fotos têm o nome dos alunos. Apague-as do aparelho e da nuvem depois da leitura.')
    expect(entradaDeFotos().getAttribute('aria-describedby')).toBe(aviso.id)
  })

  it('quando a aba sai da frente as trilhas da câmera param, e quando volta a câmera é pedida de novo', async () => {
    montar()
    await waitFor(() => expect(faixas).toHaveLength(1))
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    expect(faixas[0]?.stop).toHaveBeenCalled()
    expect((document.querySelector('video') as HTMLVideoElement).srcObject).toBeNull()
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    await waitFor(() => expect(faixas).toHaveLength(2))
    // A aba que já tem a câmera ligada e é mostrada de novo não pede outra.
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    await act(async () => void (await new Promise((resolver) => setTimeout(resolver, 20))))
    expect(faixas).toHaveLength(2)
  })

  it('a câmera que chega depois de a tela sair é solta na hora: nenhuma trilha fica ligada', async () => {
    const cameraPedida = holdCamera()
    montar()
    await screen.findByText('Pedindo a câmera…')
    const liberar = await cameraPedida()
    desmontar()
    const faixa: Track = { stop: vi.fn() }
    await act(async () => {
      liberar({ getTracks: () => [faixa] } as unknown as MediaStream)
    })
    expect(faixa.stop).toHaveBeenCalled()
  })

  it('a câmera que chega com a aba escondida é solta na hora, e a tela segue pedindo até a aba voltar', async () => {
    const cameraPedida = holdCamera()
    maquinaCarregada()
    montar()
    await screen.findByText('Pedindo a câmera…')
    // A aba só esconde depois de a câmera ter sido pedida: é a chegada que o caso prova, não o pedido.
    const liberar = await cameraPedida()
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    const faixa: Track = { stop: vi.fn() }
    await act(async () => {
      liberar({ getTracks: () => [faixa] } as unknown as MediaStream)
    })
    expect(faixa.stop).toHaveBeenCalled()
    expect(screen.getByText('Pedindo a câmera…')).toBeTruthy()
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    expect(pedirCamera).toHaveBeenCalledTimes(2)
    await waitFor(() => expect(screen.queryByText('Pedindo a câmera…')).toBeNull())
  })

  it('ao sair da tela a câmera para e o leitor encerra', async () => {
    montar()
    await waitFor(() => expect(faixas).toHaveLength(1))
    await pronto()
    desmontar()
    expect(faixas[0]?.stop).toHaveBeenCalled()
    expect(leitor.encerrar).toHaveBeenCalled()
  })
})

describe('LeituraDeFolhas: as fotos, uma por vez', () => {
  it('três fotos: a segunda só abre depois da resposta da primeira, e cada uma passa com a geometria da folha da lista e a origem "foto"', async () => {
    const respostas: ((r: RespostaDeLeitura) => void)[] = []
    leitor.read.mockImplementation(() => new Promise<RespostaDeLeitura>((resolver) => respostas.push(resolver)))
    montar()
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto('a.jpg'), foto('b.jpg'), foto('c.jpg')])
    await waitFor(() => expect(leitor.read).toHaveBeenCalledTimes(1))
    expect(leitor.read.mock.calls[0]?.[2]).toBe('foto')
    expect(leitor.read.mock.calls[0]?.[0]).toBeInstanceOf(Blob)
    expect((leitor.read.mock.calls[0]?.[1] as { bolinhas: readonly unknown[] }).bolinhas).toHaveLength(LINHAS_DA_FOLHA * 4)
    await act(async () => respostas[0]?.(lidaDe(1)))
    await waitFor(() => expect(leitor.read).toHaveBeenCalledTimes(2))
    await act(async () => respostas[1]?.(lidaDe(2)))
    await waitFor(() => expect(leitor.read).toHaveBeenCalledTimes(3))
  })

  it('"Lida: <nome>" nas folhas da lista, em `aria-live="polite"`, e uma foto que não abriu diz qual foi', async () => {
    const rede = montar()
    leitor.read.mockResolvedValueOnce(lidaDe(1)).mockResolvedValueOnce({ tipo: 'ilegivel', id: 2 }).mockResolvedValueOnce(lidaDe(2))
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto('a.jpg'), foto('b.jpg'), foto('c.jpg')])
    expect(await screen.findByText('Lida: Ana Souza')).toBeTruthy()
    expect(await screen.findByText('Lida: Bia Lima')).toBeTruthy()
    expect(screen.getByText('Foto 2: Não foi possível ler esta foto. Escolha outra.')).toBeTruthy()
    expect(screen.getByRole('list', { name: 'Folhas lidas' }).getAttribute('aria-live')).toBe('polite')
    expect(rede.chamadas.filter((chamada) => chamada.metodo === 'PUT').map((chamada) => chamada.caminho).sort()).toEqual([`${BASE}/leituras/${codigo(1)}`, `${BASE}/leituras/${codigo(2)}`])
  })

  it('a foto de outra prova diz "Esta folha não é desta prova." e nenhum PUT sai', async () => {
    const rede = montar()
    leitor.read.mockResolvedValueOnce({ tipo: 'lida', id: 1, codigo: 'ZZZZZZZZZZZZ', questoes: [] })
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto()])
    expect(await screen.findByText('Foto 1: Esta folha não é desta prova.')).toBeTruthy()
    expect(rede.chamadas.filter((chamada) => chamada.metodo === 'PUT')).toHaveLength(0)
  })

  it('a imagem nunca vira URL de objeto: nada a revogar, e nada da foto fica na tela', async () => {
    montar()
    leitor.read.mockResolvedValueOnce(lidaDe(1))
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto()])
    await screen.findByText('Lida: Ana Souza')
    expect(URL.createObjectURL).not.toHaveBeenCalled()
    expect(document.querySelector('img')).toBeNull()
  })

  it('as contagens locais aparecem, e a folha com dúvida não manda PUT e diz "Confira <n> questões"', async () => {
    const rede = montar()
    leitor.read.mockResolvedValueOnce(lidaDe(1, [{ posicao: 1, leitura: { resultado: 'conferencia' }, fracoes: [] }, { posicao: 2, leitura: { resultado: 'conferencia' }, fracoes: [] }]))
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto()])
    expect(await screen.findByText('Confira 2 questões')).toBeTruthy()
    expect(screen.getByText('0 lidas · 1 em conferência · 0 não enviadas')).toBeTruthy()
    expect(rede.chamadas.filter((chamada) => chamada.metodo === 'PUT')).toHaveLength(0)
  })

  it('o leitor que não responde estoura o prazo: a foto vira "não abriu" e o botão volta', async () => {
    montar()
    leitor.read.mockImplementation(() => new Promise<RespostaDeLeitura>(() => undefined))
    await pronto()
    vi.useFakeTimers({ shouldAdvanceTime: true })
    fireEvent.change(entradaDeFotos(), { target: { files: [foto()] } })
    await waitFor(() => expect(leitor.read).toHaveBeenCalled())
    expect(screen.getByRole('button', { name: 'Lendo…' }).hasAttribute('disabled')).toBe(true)
    await act(async () => void (await vi.advanceTimersByTimeAsync(15_001)))
    expect(await screen.findByText('Foto 1: Não foi possível ler esta foto. Escolha outra.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Escolher fotos' }).hasAttribute('disabled')).toBe(false)
  })
})

describe('LeituraDeFolhas: o quadro da câmera', () => {
  it('um quadro por vez: o seguinte só vai depois da resposta do anterior, e o bitmap que ficou sem resposta é fechado', async () => {
    const fechar = vi.fn()
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ close: fechar, width: 640, height: 480 })))
    leitor.read.mockImplementation(() => new Promise<RespostaDeLeitura>(() => undefined))
    // O jsdom não decodifica vídeo: o tamanho do quadro vem do protótipo, antes de a tela montar.
    Object.defineProperty(HTMLVideoElement.prototype, 'videoWidth', { configurable: true, get: () => 640 })
    Object.defineProperty(HTMLVideoElement.prototype, 'videoHeight', { configurable: true, get: () => 480 })
    vi.useFakeTimers({ shouldAdvanceTime: true })
    montar()
    await waitFor(() => expect(faixas).toHaveLength(1))
    await pronto()
    await act(async () => void (await vi.advanceTimersByTimeAsync(300)))
    expect(leitor.read).toHaveBeenCalledTimes(1)
    expect(leitor.read.mock.calls[0]?.[2]).toBe('camera')
    await act(async () => void (await vi.advanceTimersByTimeAsync(5_000)))
    expect(leitor.read).toHaveBeenCalledTimes(1)
    await act(async () => void (await vi.advanceTimersByTimeAsync(11_000)))
    expect(fechar).toHaveBeenCalled()
    await act(async () => void (await vi.advanceTimersByTimeAsync(500)))
    expect(leitor.read).toHaveBeenCalledTimes(2)
  })
})

describe('LeituraDeFolhas: o quadro que não vai ao leitor', () => {
  async function esperarOsQuadros(): Promise<void> {
    await act(async () => void (await vi.advanceTimersByTimeAsync(1_500)))
  }

  it('o vídeo ainda sem imagem (largura ou altura zero) não manda quadro nenhum', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ close: vi.fn(), width: 1, height: 1 })))
    vi.useFakeTimers({ shouldAdvanceTime: true })
    montar()
    await waitFor(() => expect(faixas).toHaveLength(1))
    await pronto()
    await esperarOsQuadros()
    expect(leitor.read).not.toHaveBeenCalled()
    Object.defineProperty(HTMLVideoElement.prototype, 'videoWidth', { configurable: true, get: () => 640 })
    await esperarOsQuadros()
    expect(leitor.read).not.toHaveBeenCalled()
    Object.defineProperty(HTMLVideoElement.prototype, 'videoHeight', { configurable: true, get: () => 480 })
    Object.defineProperty(HTMLVideoElement.prototype, 'videoWidth', { configurable: true, get: () => 0 })
    await esperarOsQuadros()
    expect(leitor.read).not.toHaveBeenCalled()
  })

  it('com a câmera ainda sendo pedida, mesmo com imagem no vídeo, nenhum quadro vai ao leitor', async () => {
    const criar = vi.fn(async () => ({ close: vi.fn(), width: 640, height: 480 }))
    vi.stubGlobal('createImageBitmap', criar)
    Object.defineProperty(HTMLVideoElement.prototype, 'videoWidth', { configurable: true, get: () => 640 })
    Object.defineProperty(HTMLVideoElement.prototype, 'videoHeight', { configurable: true, get: () => 480 })
    pedirCamera.mockImplementationOnce(() => new Promise<MediaStream>(() => undefined))
    vi.useFakeTimers({ shouldAdvanceTime: true })
    montar()
    await pronto()
    await esperarOsQuadros()
    expect(criar).not.toHaveBeenCalled()
    expect(leitor.read).not.toHaveBeenCalled()
  })

  it('o quadro que o navegador não abre não derruba a leitura: o seguinte vem', async () => {
    const criar = vi.fn(async () => {
      throw new Error('sem bitmap')
    })
    vi.stubGlobal('createImageBitmap', criar)
    Object.defineProperty(HTMLVideoElement.prototype, 'videoWidth', { configurable: true, get: () => 640 })
    Object.defineProperty(HTMLVideoElement.prototype, 'videoHeight', { configurable: true, get: () => 480 })
    vi.useFakeTimers({ shouldAdvanceTime: true })
    montar()
    await waitFor(() => expect(faixas).toHaveLength(1))
    await pronto()
    await esperarOsQuadros()
    expect(criar.mock.calls.length).toBeGreaterThan(1)
    expect(leitor.read).not.toHaveBeenCalled()
  })
})

describe('LeituraDeFolhas: sair', () => {
  it('sem pendência, "Terminar a leitura" sai sem perguntar e encerra o leitor', async () => {
    montar()
    await pronto()
    const voltar = vi.spyOn(window.history, 'back').mockImplementation(() => undefined)
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(3)
    await userEvent.click(screen.getByRole('button', { name: 'Terminar a leitura' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(document.querySelector('dialog[open]')).toBeNull()
    expect(voltar).toHaveBeenCalled()
  })

  it('com uma folha em conferência, confirma antes: "Continuar lendo" fica, e só a confirmação sai', async () => {
    montar()
    leitor.read.mockResolvedValueOnce(lidaDe(1, [{ posicao: 1, leitura: { resultado: 'conferencia' }, fracoes: [] }]))
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto()])
    await screen.findByText('Confira 1 questão')
    const voltar = vi.spyOn(window.history, 'back').mockImplementation(() => undefined)
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(3)
    await userEvent.click(screen.getByRole('button', { name: 'Terminar a leitura' }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(dialogo).toBeTruthy()
    expect(voltar).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Continuar lendo' }))
    expect(voltar).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Terminar a leitura' }))
    await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Terminar a leitura' }))
    expect(voltar).toHaveBeenCalled()
  })
})

describe('LeituraDeFolhas: o aviso do navegador ao fechar a aba', () => {
  const fechar = (): Event => {
    const evento = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(evento)
    return evento
  }

  it('sem nada por conferir ou por enviar, fechar a aba não pergunta; com uma folha em conferência, pergunta; e a pergunta some quando a tela sai', async () => {
    montar()
    leitor.read.mockResolvedValueOnce(lidaDe(1, [{ posicao: 1, leitura: { resultado: 'conferencia' }, fracoes: [] }]))
    await pronto()
    expect(fechar().defaultPrevented).toBe(false)
    await userEvent.upload(entradaDeFotos(), [foto()])
    await screen.findByText('Confira 1 questão')
    expect(fechar().defaultPrevented).toBe(true)
    desmontar()
    expect(fechar().defaultPrevented).toBe(false)
  })
})

describe('LeituraDeFolhas: a linha e o que a segura', () => {
  it('a folha lida é uma frase só; a que pede conferência traz a frase e o que fazer', async () => {
    montar()
    leitor.read.mockResolvedValueOnce(lidaDe(1)).mockResolvedValueOnce(lidaDe(2, [{ posicao: 1, leitura: { resultado: 'conferencia' }, fracoes: [] }]))
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto('a.jpg'), foto('b.jpg')])
    const lidaNaTela = (await screen.findByText('Lida: Ana Souza')).closest('li') as HTMLElement
    expect(lidaNaTela.querySelectorAll('span')).toHaveLength(1)
    const emConferencia = (await screen.findByText('Confira 1 questão')).closest('li') as HTMLElement
    expect(emConferencia.querySelectorAll('span')).toHaveLength(2)
  })

  it('a lista que já chegou e falha na releitura em segundo plano deixa a leitura na tela: o erro da lista é só da primeira leitura', async () => {
    const rede = fakeNetwork()
    let falhando = false
    const erro429: FakeResponse = { status: 429, corpo: { erro: { codigo: 'LIMITE_EXCEDIDO', mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } }
    rede.responderPor(`${BASE}/folhas`, () => (falhando ? erro429 : lista()))
    const cliente = createQueryClient()
    desmontar = render(
      <QueryClientProvider client={cliente}>
        <LeituraDeFolhas atividadeAplicadaId={APLICADA} />
      </QueryClientProvider>,
    ).unmount
    await pronto()
    falhando = true
    await act(async () => void (await cliente.refetchQueries({ queryKey: folhasQueryOptions(APLICADA).queryKey })))
    // O aviso de mudança da consulta chega ao componente num tique seguinte: sem esperar por ele, a asserção de baixo passaria sem ver nada.
    await act(async () => void (await new Promise((resolver) => setTimeout(resolver, 30))))
    expect(cliente.getQueryCache().getAll().map((consulta) => consulta.state.status)).toEqual(['error'])
    expect(rede.chamadas.filter((chamada) => chamada.caminho === `${BASE}/folhas`)).toHaveLength(2)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('button', { name: 'Escolher fotos' })).toBeTruthy()
  })
})

describe('LeituraDeFolhas: o que mais leva a confirmar, o "Sair" e o "Voltar"', () => {
  it('a folha "Não enviada" (a API em 503) também faz "Terminar a leitura" confirmar: ela precisa ser lida de novo', async () => {
    montar(lista(), { put: ENVELOPE_503 })
    leitor.read.mockResolvedValueOnce(lidaDe(1))
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto()])
    expect(await screen.findByText('Não enviada, tentando de novo')).toBeTruthy()
    const voltar = vi.spyOn(window.history, 'back').mockImplementation(() => undefined)
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(3)
    await userEvent.click(screen.getByRole('button', { name: 'Terminar a leitura' }))
    expect(await screen.findByRole('alertdialog')).toBeTruthy()
    expect(voltar).not.toHaveBeenCalled()
  })

  it('a folha "Enviando" que a API não responde faz "Terminar a leitura" e o "Voltar" confirmar, e fechar a aba avisar', async () => {
    montar(lista(), { put: () => new Promise<FakeResponse>(() => undefined) })
    leitor.read.mockResolvedValueOnce(lidaDe(1))
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto()])
    expect(await screen.findByText('Enviando: Ana Souza')).toBeTruthy()
    const evento = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(evento)
    expect(evento.defaultPrevented).toBe(true)
    const voltar = vi.spyOn(window.history, 'back').mockImplementation(() => undefined)
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(3)
    await userEvent.click(screen.getByRole('button', { name: 'Terminar a leitura' }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).getByText('As folhas que ainda não foram enviadas ou conferidas precisam ser lidas de novo.')).toBeTruthy()
    expect(within(dialogo).getByText('Enviando').nextElementSibling?.textContent).toBe('1')
    expect(voltar).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Continuar lendo' }))
    await userEvent.click(screen.getByRole('link', { name: 'Voltar' }))
    expect(await screen.findByRole('alertdialog')).toBeTruthy()
    expect(voltar).not.toHaveBeenCalled()
  })

  it('as folhas "Enviando", a que espera vaga e as que estão no ar, contam todas ao sair', async () => {
    const CINCO = [...TURMA, aluno(3, 'Caio Rocha'), aluno(4, 'Dora Alves'), aluno(5, 'Eva Costa')]
    const rede = montar(lista(CINCO), { put: () => new Promise<FakeResponse>(() => undefined) })
    for (const n of [3, 4, 5]) rede.responderPor(`${BASE}/leituras/${codigo(n)}`, () => new Promise<FakeResponse>(() => undefined))
    for (const n of [1, 2, 3, 4, 5]) leitor.read.mockResolvedValueOnce(lidaDe(n))
    await pronto()
    await userEvent.upload(entradaDeFotos(), [1, 2, 3, 4, 5].map((n) => foto(`${String(n)}.jpg`)))
    expect(await screen.findByText('Enviando: Eva Costa')).toBeTruthy()
    // Quatro no ar, e a quinta espera vaga: nenhuma das cinco pode sair sem perguntar.
    await waitFor(() => expect(rede.chamadas.filter((chamada) => chamada.metodo === 'PUT')).toHaveLength(4))
    const voltar = vi.spyOn(window.history, 'back').mockImplementation(() => undefined)
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(3)
    await userEvent.click(screen.getByRole('button', { name: 'Terminar a leitura' }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).getByText('Enviando').nextElementSibling?.textContent).toBe('5')
    expect(voltar).not.toHaveBeenCalled()
  })

  it('o "Sair" da casca está à vista, é o mesmo da casca, e diz "Saindo…" enquanto sai', async () => {
    const sair = vi.fn()
    montar(lista(), { casca: { sair, saindo: false } })
    await pronto()
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    expect(sair).toHaveBeenCalledTimes(1)
  })

  it('com a saída em curso o botão diz "Saindo…" e fica desligado', async () => {
    montar(lista(), { casca: { sair: () => undefined, saindo: true } })
    await pronto()
    expect(screen.getByRole('button', { name: 'Saindo…' }).hasAttribute('disabled')).toBe(true)
  })

  it('"Voltar" volta pelo histórico quando há para onde', async () => {
    montar()
    await pronto()
    const voltar = vi.spyOn(window.history, 'back').mockImplementation(() => undefined)
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(3)
    await userEvent.click(screen.getByRole('link', { name: 'Voltar' }))
    expect(voltar).toHaveBeenCalledTimes(1)
  })

  it('"Voltar" sem histórico vai às turmas e encerra a leitura', async () => {
    montar()
    leitor.read.mockResolvedValueOnce(lidaDe(1))
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto()])
    expect(await screen.findByText('Lida: Ana Souza')).toBeTruthy()
    const voltar = vi.spyOn(window.history, 'back').mockImplementation(() => undefined)
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(1)
    await userEvent.click(screen.getByRole('link', { name: 'Voltar' }))
    expect(voltar).not.toHaveBeenCalled()
    expect(window.location.pathname).toBe('/turmas')
    expect(screen.queryByText('Lida: Ana Souza')).toBeNull()
  })
})

describe('LeituraDeFolhas: o leitor que não abre', () => {
  it('o leitor que falha ao abrir diz o que fazer, e "Tentar de novo" volta a preparar e abre: o botão nunca fica mudo', async () => {
    leitor.abriu.mockImplementationOnce(() => {
      throw new Error('o Worker não abriu')
    })
    montar()
    const aviso = await screen.findByRole('alert')
    expect(aviso.textContent).toBe('Não foi possível preparar a leitura. Tente de novo.')
    expect(screen.queryByText('Preparando a leitura…')).toBeNull()
    expect(screen.getByRole('button', { name: 'Escolher fotos' }).hasAttribute('disabled')).toBe(true)
    // O Worker que não abriu tem as mesmas duas saídas do chunk que não baixou.
    expect(screen.getByRole('button', { name: 'Recarregar a página' })).toBeTruthy()
    act(() => void fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' })))
    expect(screen.getByText('Preparando a leitura…')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    await pronto()
    expect(screen.queryByText('Preparando a leitura…')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(leitor.abriu).toHaveBeenCalledTimes(2)
  })
})

describe('LeituraDeFolhas: o chunk do leitor que não baixa', () => {
  it('o chunk que rejeita diz o que fazer, com "Tentar de novo" e "Recarregar a página", que recarrega de verdade', async () => {
    // O chunk que não baixou: a fábrica lança, e o `import()` da tela rejeita. Volta ao leitor falso no fim.
    vi.doMock('./leitor/abrir-leitor', () => {
      throw new Error('o chunk não baixou')
    })
    const recarregar = vi.fn()
    const original = window.location
    vi.stubGlobal('location', { ...window.location, reload: recarregar })
    try {
      montar()
      const aviso = await screen.findByRole('alert')
      expect(aviso.textContent).toBe('Não foi possível preparar a leitura. Tente de novo.')
      expect(leitor.abriu).not.toHaveBeenCalled()
      expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Escolher fotos' }).hasAttribute('disabled')).toBe(true)
      expect(recarregar).not.toHaveBeenCalled()
      await userEvent.click(screen.getByRole('button', { name: 'Recarregar a página' }))
      expect(recarregar).toHaveBeenCalledTimes(1)
    } finally {
      vi.stubGlobal('location', original)
      vi.doMock('./leitor/abrir-leitor', () => LEITOR_FALSO)
    }
  })
})

describe('LeituraDeFolhas: a câmera pedida mais de uma vez', () => {
  it('a aba que esconde e volta enquanto a câmera ainda é pedida não pede outra', async () => {
    pedirCamera.mockImplementation(() => new Promise<MediaStream>(() => undefined))
    montar()
    await waitFor(() => expect(pedirCamera).toHaveBeenCalledTimes(1))
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    expect(pedirCamera).toHaveBeenCalledTimes(1)
  })
})

describe('LeituraDeFolhas: o "Voltar" confirma como o "Terminar a leitura"', () => {
  it('com a lista ainda carregando, "Voltar" volta direto pelo histórico, e sem histórico vai às turmas', async () => {
    const rede = fakeNetwork()
    rede.responderPor(`${BASE}/folhas`, () => new Promise<FakeResponse>(() => undefined))
    renderScreen(<LeituraDeFolhas atividadeAplicadaId={APLICADA} />)
    const voltar = vi.spyOn(window.history, 'back').mockImplementation(() => undefined)
    const tamanho = vi.spyOn(window.history, 'length', 'get')
    tamanho.mockReturnValue(3)
    await userEvent.click(await screen.findByRole('link', { name: 'Voltar' }))
    expect(voltar).toHaveBeenCalledTimes(1)
    tamanho.mockReturnValue(1)
    await userEvent.click(screen.getByRole('link', { name: 'Voltar' }))
    expect(voltar).toHaveBeenCalledTimes(1)
    expect(window.location.pathname).toBe('/turmas')
  })

  it('com uma folha em conferência, "Voltar" pergunta antes: "Continuar lendo" fica, e só a confirmação sai', async () => {
    montar()
    leitor.read.mockResolvedValueOnce(lidaDe(1, [{ posicao: 1, leitura: { resultado: 'conferencia' }, fracoes: [] }]))
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto()])
    await screen.findByText('Confira 1 questão')
    const voltar = vi.spyOn(window.history, 'back').mockImplementation(() => undefined)
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(3)
    window.history.replaceState(null, '', '/professor/ler-folhas/x')
    await userEvent.click(screen.getByRole('link', { name: 'Voltar' }))
    expect(await screen.findByRole('alertdialog')).toBeTruthy()
    expect(window.location.pathname).not.toBe('/turmas')
    expect(voltar).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Continuar lendo' }))
    expect(voltar).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('link', { name: 'Voltar' }))
    await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Terminar a leitura' }))
    expect(voltar).toHaveBeenCalledTimes(1)
  })
})

describe('LeituraDeFolhas: o recomeço (a pessoa seguinte na mesma aba não herda nada)', () => {
  const puts = (rede: ReturnType<typeof fakeNetwork>) => rede.chamadas.filter((chamada) => chamada.metodo === 'PUT').length

  async function comUmaFolhaNaoEnviada(cliente = createQueryClient()) {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const rede = fakeNetwork()
    rede.responderPor(`${BASE}/folhas`, lista())
    rede.responderPor(`${BASE}/leituras/${codigo(1)}`, ENVELOPE_503)
    leitor.read.mockResolvedValueOnce(lidaDe(1))
    desmontar = render(
      <QueryClientProvider client={cliente}>
        <LeituraDeFolhas atividadeAplicadaId={APLICADA} />
      </QueryClientProvider>,
    ).unmount
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto()])
    expect(await screen.findByText('Não enviada, tentando de novo')).toBeTruthy()
    expect(puts(rede)).toBe(1)
    return { rede, cliente }
  }

  it('a sessão que troca apaga as linhas e a fila: nenhum PUT da pessoa anterior sai depois, mesmo passado o intervalo', async () => {
    const { rede } = await comUmaFolhaNaoEnviada()
    act(() => ouvintesDeTroca.forEach((ouvinte) => ouvinte()))
    expect(screen.queryByText('Não enviada, tentando de novo')).toBeNull()
    expect(screen.getByRole('list', { name: 'Folhas lidas' }).children).toHaveLength(0)
    expect(document.querySelector('[data-contagens-locais]')?.textContent).toBe('0 lidas · 0 em conferência · 0 não enviadas')
    await act(async () => void (await vi.advanceTimersByTimeAsync(120_000)))
    expect(puts(rede)).toBe(1)
  })

  it('a tela que sai com a folha "Não enviada" não manda nada depois, e a lista de folhas (nomes e códigos) sai da memória', async () => {
    const { rede, cliente } = await comUmaFolhaNaoEnviada()
    expect(cliente.getQueryCache().getAll()).toHaveLength(1)
    desmontar()
    await act(async () => void (await vi.advanceTimersByTimeAsync(120_000)))
    expect(puts(rede)).toBe(1)
    expect(cliente.getQueryCache().getAll()).toHaveLength(0)
  })
})

describe('LeituraDeFolhas: a conferência da dúvida e as duas leituras do 409 (16.0)', () => {
  const recorte = (marca: number) => ({ largura: 2, altura: 1, pixels: new Uint8ClampedArray([marca, marca, marca, 255, marca, marca, marca, 255]) })
  const duvida = (posicao: number) => ({ posicao, leitura: { resultado: 'conferencia' as const }, fracoes: [], recorte: recorte(posicao) })
  const letraA = (posicao: number) => ({ posicao, leitura: { resultado: 'letra' as const, letra: 'A' as const }, fracoes: [] })
  const COM_UMA_DUVIDA = [letraA(1), duvida(2), letraA(3)]
  const COM_DUAS_DUVIDAS = [duvida(1), letraA(2), duvida(3)]
  const ENVELOPE_409 = (marcas: readonly { posicao: number; marca: string }[]): FakeResponse => ({
    status: 409,
    corpo: { erro: { codigo: 'LEITURA_DIFERENTE', mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000002', marcas } },
  })
  const ANTERIOR = [
    { posicao: 1, marca: 'D' },
    { posicao: 2, marca: 'D' },
    { posicao: 3, marca: 'D' },
  ]
  const ENVELOPE_500: FakeResponse = { status: 500, corpo: { erro: { codigo: 'ERRO_INTERNO', mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000003' } } }
  let pintadas: number

  beforeEach(() => {
    pintadas = 0
    vi.stubGlobal(
      'ImageData',
      class {
        constructor(
          readonly data: Uint8ClampedArray,
          readonly width: number,
          readonly height: number,
        ) {}
      },
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({ putImageData: () => (pintadas += 1) }) as unknown as CanvasRenderingContext2D)
  })
  afterEach(() => vi.unstubAllGlobals())

  const puts = () =>
    vi
      .mocked(fetch)
      .mock.calls.filter(([, opcoes]) => (opcoes as RequestInit | undefined)?.method === 'PUT')
      .map(([caminho, opcoes]) => ({ caminho: String(caminho), corpo: JSON.parse(String((opcoes as RequestInit).body)) as { marcas: { posicao: number; marca: string; conferida: boolean }[]; substituir: boolean } }))
  const dialogo = (nome: string) => screen.getByRole('dialog', { name: nome })

  /** A tela com a leitura de uma foto da Ana e a conferência dela aberta. */
  async function comAConferenciaAberta(put?: FakeResponse | ((caminho: string) => FakeResponse | Promise<FakeResponse>), questoes: readonly object[] = COM_UMA_DUVIDA) {
    const rede = montar(lista(), put === undefined ? {} : { put })
    leitor.read.mockResolvedValueOnce(lidaDe(1, questoes as Parameters<typeof lidaDe>[1]))
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto()])
    await userEvent.click(await screen.findByRole('button', { name: 'Conferir a folha de Ana Souza' }))
    return rede
  }

  it('a folha com dúvida oferece "Conferir"; aberta, mostra o recorte da linha em dúvida com o nome da questão, e nenhum PUT sai antes da escolha', async () => {
    await comAConferenciaAberta()
    const janela = dialogo('Conferir a folha')
    expect(within(janela).getByRole('img', { name: 'Questão 2 da folha de Ana Souza' })).toBeTruthy()
    expect(within(janela).getAllByRole('radio')).toHaveLength(6)
    expect(pintadas).toBe(1)
    expect(puts()).toHaveLength(0)
  })

  it('confirmar a única dúvida sobe a folha com `conferida: true` só nela, fecha a conferência, diz "Lida: <nome>" e leva o foco às contagens', async () => {
    await comAConferenciaAberta()
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('radio', { name: 'C' }))
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('button', { name: 'Confirmar' }))
    expect(await screen.findByText('Lida: Ana Souza')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(puts()).toHaveLength(1)
    expect(puts()[0]?.caminho.endsWith(`/leituras/${codigo(1)}`)).toBe(true)
    expect(puts()[0]?.corpo).toEqual({
      substituir: false,
      marcas: [
        { posicao: 1, marca: 'A', conferida: false },
        { posicao: 2, marca: 'C', conferida: true },
        { posicao: 3, marca: 'A', conferida: false },
      ],
    })
    expect(screen.getByText('1 lidas · 0 em conferência · 0 não enviadas')).toBeTruthy()
    expect(document.activeElement).toBe(document.querySelector('[data-contagens-locais]'))
    expect(window.localStorage.length + window.sessionStorage.length).toBe(0)
  })

  it('duas dúvidas: "Confirmar" a primeira abre a segunda sem mandar nada, com outra imagem e sem a escolha da anterior; a segunda sobe a folha', async () => {
    await comAConferenciaAberta(undefined, COM_DUAS_DUVIDAS)
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('radio', { name: 'B' }))
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('button', { name: 'Confirmar' }))
    expect(await within(dialogo('Conferir a folha')).findByRole('img', { name: 'Questão 3 da folha de Ana Souza' })).toBeTruthy()
    expect(within(dialogo('Conferir a folha')).getByText('Ana Souza · 2 de 2')).toBeTruthy()
    expect(within(dialogo('Conferir a folha')).getAllByRole('radio').filter((opcao) => (opcao as HTMLInputElement).checked)).toHaveLength(0)
    expect(puts()).toHaveLength(0)
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('radio', { name: 'Anulada (conta como erro)' }))
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('button', { name: 'Confirmar' }))
    await screen.findByText('Lida: Ana Souza')
    expect(puts()[0]?.corpo.marcas).toEqual([
      { posicao: 1, marca: 'B', conferida: true },
      { posicao: 2, marca: 'A', conferida: false },
      { posicao: 3, marca: 'anulada', conferida: true },
    ])
  })

  it('"Fechar" deixa a folha em conferência e devolve o foco ao "Conferir"; reabrir mostra a mesma questão', async () => {
    await comAConferenciaAberta()
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    const abridor = screen.getByRole('button', { name: 'Conferir a folha de Ana Souza' })
    expect(document.activeElement).toBe(abridor)
    expect(screen.getByText('Confira 1 questão')).toBeTruthy()
    await userEvent.click(abridor)
    expect(within(dialogo('Conferir a folha')).getByRole('img', { name: 'Questão 2 da folha de Ana Souza' })).toBeTruthy()
  })

  it('a API que não grava diz "Não foi possível salvar. Tente de novo em instantes." dentro da conferência, que continua aberta com a escolha; a próxima conferência abre sem o erro', async () => {
    const rede = await comAConferenciaAberta(ENVELOPE_500)
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('radio', { name: 'B' }))
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('button', { name: 'Confirmar' }))
    expect((await within(dialogo('Conferir a folha')).findByRole('alert')).textContent).toBe('Não foi possível salvar. Tente de novo em instantes.')
    expect((within(dialogo('Conferir a folha')).getByRole('radio', { name: 'B' }) as HTMLInputElement).checked).toBe(true)
    expect(screen.getByText('Confira 1 questão')).toBeTruthy()
    // A outra folha, com dúvida também: abre a conferência dela sem o erro da primeira e sem a escolha dela.
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('button', { name: 'Fechar' }))
    leitor.read.mockResolvedValueOnce(lidaDe(2, COM_UMA_DUVIDA as Parameters<typeof lidaDe>[1]))
    await userEvent.upload(entradaDeFotos(), [foto('outra.jpg')])
    await userEvent.click(await screen.findByRole('button', { name: 'Conferir a folha de Bia Lima' }))
    expect(within(dialogo('Conferir a folha')).queryByRole('alert')).toBeNull()
    expect(within(dialogo('Conferir a folha')).getAllByRole('radio').filter((opcao) => (opcao as HTMLInputElement).checked)).toHaveLength(0)
    expect(within(dialogo('Conferir a folha')).getByRole('img', { name: 'Questão 2 da folha de Bia Lima' })).toBeTruthy()
    expect(rede.chamadas.filter((chamada) => chamada.metodo === 'PUT')).toHaveLength(1)
  })

  it('o 409 depois da conferência abre as duas leituras, a anterior da API e a nova com a escolha; "Usar a nova" manda `substituir` com as mesmas marcas e a linha diz "Lida"', async () => {
    let chamadas = 0
    await comAConferenciaAberta(() => (++chamadas === 1 ? ENVELOPE_409(ANTERIOR) : { status: 200, corpo: { alunoId: id(101) } }))
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('radio', { name: 'B' }))
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('button', { name: 'Confirmar' }))
    const duas = await screen.findByRole('dialog', { name: 'Duas leituras' })
    expect(within(duas).getByText('Esta folha já foi lida com outras marcas.')).toBeTruthy()
    expect(within(within(duas).getByRole('region', { name: 'Leitura anterior' })).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Questão 1: D · diferente', 'Questão 2: D · diferente', 'Questão 3: D · diferente'])
    expect(within(within(duas).getByRole('region', { name: 'Leitura nova' })).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Questão 1: A · diferente', 'Questão 2: B · diferente', 'Questão 3: A · diferente'])
    expect(screen.queryByRole('dialog', { name: 'Conferir a folha' })).toBeNull()
    await userEvent.click(within(duas).getByRole('button', { name: 'Usar a nova' }))
    expect(await screen.findByText('Lida: Ana Souza')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(puts()).toHaveLength(2)
    expect(puts()[1]?.corpo).toEqual({ substituir: true, marcas: puts()[0]?.corpo.marcas })
    expect(puts()[0]?.corpo.substituir).toBe(false)
  })

  it('"Ficar com a anterior" não manda nenhum PUT a mais: a linha diz que a anterior ficou, e a janela fecha', async () => {
    await comAConferenciaAberta(ENVELOPE_409(ANTERIOR))
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('radio', { name: 'B' }))
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('button', { name: 'Confirmar' }))
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Duas leituras' })).getByRole('button', { name: 'Ficar com a anterior' }))
    expect(await screen.findByText('Leitura anterior mantida: Ana Souza')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(puts()).toHaveLength(1)
    expect(screen.getByText('1 lidas · 0 em conferência · 0 não enviadas')).toBeTruthy()
  })

  it('a folha sem dúvida que a fila mandou e a API recusou oferece "Ver as duas leituras", e só abre quando a pessoa pede', async () => {
    montar(lista(), { put: ENVELOPE_409(ANTERIOR) })
    leitor.read.mockResolvedValueOnce(lidaDe(1, [letraA(1), letraA(2), letraA(3)]))
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto()])
    const abrir = await screen.findByRole('button', { name: 'Ver as duas leituras de Ana Souza' })
    expect(screen.getByText('Esta folha já foi lida com outras marcas.')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    await userEvent.click(abrir)
    expect(within(dialogo('Duas leituras')).getByRole('region', { name: 'Leitura nova' })).toBeTruthy()
    expect(screen.getByText('0 lidas · 1 em conferência · 0 não enviadas')).toBeTruthy()
  })

  it('o 409 que chega depois de a conferência fechar não abre as duas leituras sobre a conferência de outra folha', async () => {
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const segurada = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    await comAConferenciaAberta(() => segurada)
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('radio', { name: 'B' }))
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('button', { name: 'Confirmar' }))
    await userEvent.click(within(dialogo('Conferir a folha')).getByRole('button', { name: 'Fechar' }))
    leitor.read.mockResolvedValueOnce(lidaDe(2, COM_UMA_DUVIDA as Parameters<typeof lidaDe>[1]))
    await userEvent.upload(entradaDeFotos(), [foto('outra.jpg')])
    await userEvent.click(await screen.findByRole('button', { name: 'Conferir a folha de Bia Lima' }))
    await act(async () => liberar(ENVELOPE_409(ANTERIOR)))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Ver as duas leituras de Ana Souza' })).toBeTruthy())
    expect(screen.queryByRole('dialog', { name: 'Duas leituras' })).toBeNull()
    expect(within(dialogo('Conferir a folha')).getByRole('img', { name: 'Questão 2 da folha de Bia Lima' })).toBeTruthy()
  })

  it('a sessão que troca com a conferência aberta fecha a janela e leva o recorte: nada da pessoa anterior fica na tela', async () => {
    await comAConferenciaAberta()
    expect(dialogo('Conferir a folha')).toBeTruthy()
    act(() => ouvintesDeTroca.forEach((ouvinte) => ouvinte()))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.queryByRole('button', { name: /Conferir a folha de/ })).toBeNull()
  })

  const letrasDe = (letra: 'A' | 'B' | 'C') => [1, 2, 3].map((posicao) => ({ posicao, leitura: { resultado: 'letra' as const, letra }, fracoes: [] }))
  const OK: FakeResponse = { status: 200, corpo: { alunoId: id(101) } }

  it('a folha lida de novo sem dúvida com a conferência aberta fecha a janela, e ela não reabre sozinha na próxima dúvida', async () => {
    await comAConferenciaAberta()
    expect(dialogo('Conferir a folha')).toBeTruthy()
    leitor.read.mockResolvedValueOnce(lidaDe(1, letrasDe('A')))
    await userEvent.upload(entradaDeFotos(), [foto('sem-duvida.jpg')])
    await screen.findByText('Lida: Ana Souza')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    leitor.read.mockResolvedValueOnce(lidaDe(1, COM_UMA_DUVIDA as Parameters<typeof lidaDe>[1]))
    await userEvent.upload(entradaDeFotos(), [foto('com-duvida.jpg')])
    await screen.findByRole('button', { name: 'Conferir a folha de Ana Souza' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  /** A Ana "diferente" (o 409 da leitura dela), com as duas leituras abertas pelo botão da linha. */
  async function comAsDuasLeiturasAbertas(put: (n: number) => FakeResponse | Promise<FakeResponse>) {
    let chamadas = 0
    const rede = montar(lista(), { put: () => put((chamadas += 1)) })
    leitor.read.mockResolvedValueOnce(lidaDe(1, letrasDe('A')))
    await pronto()
    await userEvent.upload(entradaDeFotos(), [foto()])
    await userEvent.click(await screen.findByRole('button', { name: 'Ver as duas leituras de Ana Souza' }))
    return rede
  }

  it('"Usar a nova" que falha diz o erro nas duas leituras, que continuam abertas; a segunda tentativa grava', async () => {
    await comAsDuasLeiturasAbertas((n) => (n === 1 ? ENVELOPE_409(ANTERIOR) : n === 2 ? ENVELOPE_500 : OK))
    const duas = dialogo('Duas leituras')
    await userEvent.click(within(duas).getByRole('button', { name: 'Usar a nova' }))
    expect((await within(duas).findByRole('alert')).textContent).toBe('Não foi possível salvar. Tente de novo em instantes.')
    expect(dialogo('Duas leituras')).toBeTruthy()
    await userEvent.click(within(duas).getByRole('button', { name: 'Usar a nova' }))
    expect(await screen.findByText('Lida: Ana Souza')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(puts().map((envio) => envio.corpo.substituir)).toEqual([false, true, true])
  })

  it('a troca que termina depois de a janela fechar não fecha a conferência de outra folha que abriu no lugar', async () => {
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const segurada = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    await comAsDuasLeiturasAbertas((n) => (n === 1 ? ENVELOPE_409(ANTERIOR) : segurada))
    await userEvent.click(within(dialogo('Duas leituras')).getByRole('button', { name: 'Usar a nova' }))
    await userEvent.click(within(dialogo('Duas leituras')).getByRole('button', { name: 'Fechar' }))
    leitor.read.mockResolvedValueOnce(lidaDe(2, COM_UMA_DUVIDA as Parameters<typeof lidaDe>[1]))
    await userEvent.upload(entradaDeFotos(), [foto('outra.jpg')])
    await userEvent.click(await screen.findByRole('button', { name: 'Conferir a folha de Bia Lima' }))
    await act(async () => liberar(OK))
    await screen.findByText('Lida: Ana Souza')
    expect(within(dialogo('Conferir a folha')).getByRole('img', { name: 'Questão 2 da folha de Bia Lima' })).toBeTruthy()
  })

  it('as duas leituras fecham quando a folha deixa de estar "diferente" e não reabrem sozinhas no próximo 409', async () => {
    await comAsDuasLeiturasAbertas((n) => (n === 2 ? OK : ENVELOPE_409(ANTERIOR)))
    expect(dialogo('Duas leituras')).toBeTruthy()
    leitor.read.mockResolvedValueOnce(lidaDe(1, letrasDe('B')))
    await userEvent.upload(entradaDeFotos(), [foto('b.jpg')])
    await screen.findByText('Lida: Ana Souza')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    leitor.read.mockResolvedValueOnce(lidaDe(1, letrasDe('C')))
    await userEvent.upload(entradaDeFotos(), [foto('c.jpg')])
    await screen.findByRole('button', { name: 'Ver as duas leituras de Ana Souza' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
