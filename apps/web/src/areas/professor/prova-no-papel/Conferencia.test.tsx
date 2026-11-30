// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Conferencia } from './Conferencia'
import type { ImagemRgba } from './leitor/imagem'

/**
 * A conferência da dúvida (prova-no-papel, 16.0; RF8; `cenarios.md` §5 e §6): o recorte com nome acessível, as seis escolhas **sem nenhuma marcada**, "Confirmar", a frase de quem confirma sem escolher, o erro de gravar, o
 * foco preso e devolvido, e o recorte que só é pintado na tela (nunca vira URL nem texto). O leiaute (uma coluna a 360 px, 44 px, a página que não rola) é do e2e.
 */
const RECORTE: ImagemRgba = { largura: 4, altura: 1, pixels: new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255, 10, 20, 30, 255, 40, 50, 60, 255]) }

let pintadas: { dados: Uint8ClampedArray; largura: number; altura: number }[]
let aTrazerAVista: ReturnType<typeof vi.fn>

beforeEach(() => {
  pintadas = []
  aTrazerAVista = vi.fn()
  Element.prototype.scrollIntoView = aTrazerAVista as unknown as typeof Element.prototype.scrollIntoView
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
  // O jsdom não tem `canvas` nem `ImageData`: o contexto de teste só guarda o que foi pintado.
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
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      ({
        putImageData: (imagem: { data: Uint8ClampedArray; width: number; height: number }) => pintadas.push({ dados: imagem.data, largura: imagem.width, altura: imagem.height }),
      }) as unknown as CanvasRenderingContext2D,
  )
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
})

interface Partes {
  readonly posicao?: number
  readonly ordem?: number
  readonly total?: number
  readonly semRecorte?: boolean
  readonly salvando?: boolean
  readonly falhou?: boolean
  readonly aoConfirmar?: (marca: string) => void
  readonly aoFechar?: () => void
}

function montar({ posicao = 7, ordem = 1, total = 1, semRecorte = false, salvando = false, falhou = false, aoConfirmar = () => undefined, aoFechar = () => undefined }: Partes = {}) {
  const peca = (p: Partes = {}) => (
    <Conferencia
      nome="Ana Souza"
      posicao={p.posicao ?? posicao}
      ordem={p.ordem ?? ordem}
      total={p.total ?? total}
      recorte={(p.semRecorte ?? semRecorte) ? undefined : RECORTE}
      salvando={p.salvando ?? salvando}
      falhou={p.falhou ?? falhou}
      aoConfirmar={aoConfirmar}
      aoFechar={aoFechar}
      focoDeReserva={() => undefined}
    />
  )
  const tela = render(peca())
  return { ...tela, remontar: (p: Partes) => tela.rerender(peca(p)) }
}

const dialogo = () => screen.getByRole('dialog', { name: 'Conferir a folha' })
const opcoes = () => within(dialogo()).getAllByRole('radio')

describe('Conferencia: o recorte e as seis escolhas', () => {
  it('as seis escolhas, nesta ordem, com os textos da tela, e nenhuma marcada de saída', () => {
    montar()
    expect(opcoes().map((opcao) => opcao.closest('label')?.textContent)).toEqual(['A', 'B', 'C', 'D', 'Em branco', 'Anulada (conta como erro)'])
    expect(opcoes().filter((opcao) => (opcao as HTMLInputElement).checked)).toHaveLength(0)
    expect(within(dialogo()).getByRole('button', { name: 'Confirmar' })).toBeTruthy()
    expect(within(dialogo()).getByRole('group', { name: 'Questão 7' })).toBeTruthy()
    // Nada de erro nem de "salvando" antes de a pessoa fazer qualquer coisa.
    expect(within(dialogo()).queryByRole('alert')).toBeNull()
    expect(within(dialogo()).getByRole('status').textContent).toBe('')
  })

  it('o recorte tem nome acessível com a questão e o aluno, e é pintado no `canvas` com os pixels que o leitor mandou', () => {
    montar()
    const recorte = within(dialogo()).getByRole('img', { name: 'Questão 7 da folha de Ana Souza' }) as HTMLCanvasElement
    expect(recorte.tagName).toBe('CANVAS')
    expect(recorte.width).toBe(4)
    expect(recorte.height).toBe(1)
    expect(pintadas).toHaveLength(1)
    expect(Array.from(pintadas[0]?.dados ?? [])).toEqual(Array.from(RECORTE.pixels))
    expect([pintadas[0]?.largura, pintadas[0]?.altura]).toEqual([4, 1])
  })

  it.each([null, undefined])('o navegador sem contexto 2D do canvas (%s) não pinta nada, e a janela segue com a questão e as seis escolhas', (semContexto) => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => semContexto as unknown as CanvasRenderingContext2D)
    montar()
    expect(pintadas).toHaveLength(0)
    expect(within(dialogo()).getByRole('img', { name: 'Questão 7 da folha de Ana Souza' })).toBeTruthy()
    expect(within(dialogo()).getAllByRole('radio')).toHaveLength(6)
  })

  it('a imagem nunca vira texto, URL nem arquivo: nem `toDataURL`, nem `toBlob`, nem URL de objeto, nem `<img>`', () => {
    const urlDeDados = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL')
    const arquivo = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob')
    // O jsdom não tem `URL.createObjectURL`: o global entra só neste caso e sai no `finally`, para não vazar para os outros.
    const original = URL.createObjectURL
    const criar = vi.fn(() => 'blob:nao-deveria')
    URL.createObjectURL = criar
    try {
      montar()
      expect(urlDeDados).not.toHaveBeenCalled()
      expect(arquivo).not.toHaveBeenCalled()
      expect(criar).not.toHaveBeenCalled()
      expect(document.querySelector('img')).toBeNull()
      expect(document.body.innerHTML).not.toContain('data:image')
    } finally {
      if (original === undefined) Reflect.deleteProperty(URL, 'createObjectURL')
      else URL.createObjectURL = original
    }
  })

  it('uma folha com mais de uma dúvida diz qual é: "Ana Souza · 2 de 2", e o foco que estava no "Confirmar" da primeira vai ao título da segunda', () => {
    const { remontar } = montar({ posicao: 1, ordem: 1, total: 2 })
    expect(within(dialogo()).getByText('Ana Souza · 1 de 2')).toBeTruthy()
    within(dialogo()).getByRole('button', { name: 'Confirmar' }).focus()
    remontar({ posicao: 3, ordem: 2, total: 2 })
    const titulo = within(dialogo()).getByText('Ana Souza · 2 de 2')
    expect(document.activeElement).toBe(titulo)
  })

  it('com uma dúvida só, o nome vem sem a conta', () => {
    montar()
    expect(within(dialogo()).getByText('Ana Souza')).toBeTruthy()
    expect(screen.queryByText(/ de /)).toBeNull()
  })
})

describe('Conferencia: confirmar', () => {
  it('a escolha vai a quem confirmou, uma vez: a letra, "Em branco" e "Anulada"', async () => {
    const aoConfirmar = vi.fn()
    montar({ aoConfirmar })
    await userEvent.click(screen.getByRole('radio', { name: 'B' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(aoConfirmar).toHaveBeenCalledTimes(1)
    expect(aoConfirmar).toHaveBeenLastCalledWith('B')
    await userEvent.click(screen.getByRole('radio', { name: 'Em branco' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(aoConfirmar).toHaveBeenLastCalledWith('branco')
    await userEvent.click(screen.getByRole('radio', { name: 'Anulada (conta como erro)' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(aoConfirmar).toHaveBeenLastCalledWith('anulada')
  })

  it('"Confirmar" sem escolher não confirma: diz "Escolha uma opção." e leva o foco à primeira opção', async () => {
    const aoConfirmar = vi.fn()
    montar({ aoConfirmar })
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(aoConfirmar).not.toHaveBeenCalled()
    expect(within(dialogo()).getByRole('alert').textContent).toBe('Escolha uma opção.')
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'A' }))
    // O aviso é trazido à vista: o miolo rola, e o "Confirmar" fica no rodapé fixo.
    expect(aTrazerAVista).toHaveBeenCalledWith({ block: 'nearest' })
    await userEvent.click(screen.getByRole('radio', { name: 'C' }))
    expect(screen.queryByText('Escolha uma opção.')).toBeNull()
  })

  it('a questão seguinte começa sem escolha: a da anterior não passa para ela', async () => {
    const { remontar } = montar({ posicao: 1, ordem: 1, total: 2 })
    await userEvent.click(screen.getByRole('radio', { name: 'D' }))
    expect((screen.getByRole('radio', { name: 'D' }) as HTMLInputElement).checked).toBe(true)
    remontar({ posicao: 3, ordem: 2, total: 2 })
    expect(opcoes().filter((opcao) => (opcao as HTMLInputElement).checked)).toHaveLength(0)
    expect(within(dialogo()).getByRole('img', { name: 'Questão 3 da folha de Ana Souza' })).toBeTruthy()
  })

  it('o erro de gravar diz "Não foi possível salvar. Tente de novo em instantes." e a escolha continua marcada', async () => {
    const { remontar } = montar()
    await userEvent.click(screen.getByRole('radio', { name: 'C' }))
    remontar({ falhou: true })
    expect(within(dialogo()).getByRole('alert').textContent).toBe('Não foi possível salvar. Tente de novo em instantes.')
    expect(aTrazerAVista).toHaveBeenCalledWith({ block: 'nearest' })
    expect((screen.getByRole('radio', { name: 'C' }) as HTMLInputElement).checked).toBe(true)
  })

  it('gravando: o botão diz "Salvando…" e fica desligado, as opções também, e "Fechar" continua livre', async () => {
    const aoFechar = vi.fn()
    montar({ salvando: true, aoFechar })
    const botao = within(dialogo()).getByRole('button', { name: 'Salvando…' }) as HTMLButtonElement
    expect(botao.disabled).toBe(true)
    for (const opcao of opcoes()) expect(opcao.matches(':disabled')).toBe(true)
    expect(within(dialogo()).getByRole('status').textContent).toBe('Salvando as respostas…')
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Fechar' }))
    expect(aoFechar).toHaveBeenCalledTimes(1)
  })

  it('sem o recorte não há o que conferir: a tela diz o que fazer, e nem o botão nem as opções aceitam escolha', () => {
    montar({ semRecorte: true })
    expect(within(dialogo()).getByRole('alert').textContent).toBe('Não foi possível mostrar a linha desta questão. Escolha a foto desta folha de novo.')
    expect(within(dialogo()).queryByRole('img')).toBeNull()
    expect((within(dialogo()).getByRole('button', { name: 'Confirmar' }) as HTMLButtonElement).disabled).toBe(true)
    for (const opcao of opcoes()) expect(opcao.matches(':disabled')).toBe(true)
  })
})

describe('Conferencia: o foco', () => {
  it('o Tab que sairia da conferência volta para dentro dela, e o Shift+Tab no primeiro vai ao último', async () => {
    montar()
    const confirmar = within(dialogo()).getByRole('button', { name: 'Confirmar' })
    confirmar.focus()
    await userEvent.tab()
    expect(dialogo().contains(document.activeElement)).toBe(true)
    expect(document.activeElement).not.toBe(confirmar)
    const fechar = within(dialogo()).getByRole('button', { name: 'Fechar' })
    fechar.focus()
    await userEvent.tab({ shift: true })
    expect(dialogo().contains(document.activeElement)).toBe(true)
  })

  it('fechada, devolve o foco a quem a abriu', async () => {
    function JanelaDeTeste() {
      const [aberta, definirAberta] = useState(false)
      return (
        <>
          <button onClick={() => definirAberta(true)}>Conferir a folha de Ana Souza</button>
          {aberta && <Conferencia nome="Ana Souza" posicao={7} ordem={1} total={1} recorte={RECORTE} salvando={false} falhou={false} aoConfirmar={() => undefined} aoFechar={() => definirAberta(false)} focoDeReserva={() => undefined} />}
        </>
      )
    }
    render(<JanelaDeTeste />)
    const abridor = screen.getByRole('button', { name: 'Conferir a folha de Ana Souza' })
    await userEvent.click(abridor)
    expect(dialogo()).toBeTruthy()
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(abridor)
  })

  it('quando quem a abriu já saiu da página (a folha ficou "Lida"), o foco vai para a reserva, uma vez', async () => {
    const reserva = vi.fn()
    let tirarOAbridor: () => void = () => undefined
    function JanelaDeTeste() {
      const [aberta, definirAberta] = useState(false)
      const [abridor, definirAbridor] = useState(true)
      tirarOAbridor = () => definirAbridor(false)
      return (
        <>
          {abridor && <button onClick={() => definirAberta(true)}>Conferir a folha de Ana Souza</button>}
          {aberta && <Conferencia nome="Ana Souza" posicao={7} ordem={1} total={1} recorte={RECORTE} salvando={false} falhou={false} aoConfirmar={() => undefined} aoFechar={() => definirAberta(false)} focoDeReserva={reserva} />}
        </>
      )
    }
    render(<JanelaDeTeste />)
    await userEvent.click(screen.getByRole('button', { name: 'Conferir a folha de Ana Souza' }))
    act(() => tirarOAbridor())
    expect(reserva).not.toHaveBeenCalled()
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Fechar' }))
    expect(reserva).toHaveBeenCalledTimes(1)
  })
})
