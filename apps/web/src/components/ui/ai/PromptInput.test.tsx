// @vitest-environment jsdom
import { MENSAGENS_DE_ERRO, TAMANHO_MAXIMO_DA_PERGUNTA_AO_TUTOR } from '@educa/shared'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { classesOf, tokenOf } from '../../../__fixtures__/class-colors'
import { PromptInput } from './PromptInput'

/**
 * A caixa de pedido na pele da D80 (`docs/interface.md` 10.2 e 11.2): canto de 16 px e borda de 2 px, o enviar redondo de
 * 44 px em laranja e o "Parar" `secundario`. O que o `jsdom` não faz é medir texto: ele devolve `scrollHeight` 0, e por
 * isso o teste da altura do exemplo o substitui por uma conta que diz **quanto o navegador mediria** com o valor que o
 * campo tem naquele instante. O exemplo quebrado a 360 px, visto de verdade, é do e2e (`e2e/components-ai.spec.ts`).
 */
const EXEMPLO = 'Peça uma atividade, um plano de aula ou uma lista de exercícios para a sua turma'
const UMA_LINHA = 45
const DUAS_LINHAS = 70

function medirComo(altura: (valor: string) => number, largura: () => number = () => 300): void {
  Object.defineProperty(HTMLTextAreaElement.prototype, 'scrollHeight', {
    configurable: true,
    get(this: HTMLTextAreaElement) {
      return altura(this.value)
    },
  })
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get() {
      return largura()
    },
  })
}

/** A conta do navegador: o exemplo, quebrado, ocupa duas linhas; o que se digita cabe em uma. */
const conta = (valor: string): number => (valor === EXEMPLO ? DUAS_LINHAS : UMA_LINHA)

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(HTMLTextAreaElement.prototype, 'scrollHeight')
  Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth')
})

const props = { rotulo: 'Pedido ao Assistente de ensino', aoMudar: () => undefined, aoEnviar: () => undefined } as const

describe('CaixaPedido, a altura do campo', () => {
  it('vazio, o campo mede o exemplo: ele aparece inteiro, e o valor da peça continua vazio', () => {
    medirComo(conta)
    render(<PromptInput {...props} exemplo={EXEMPLO} valor="" />)
    const campo = screen.getByLabelText('Pedido ao Assistente de ensino') as HTMLTextAreaElement
    expect(campo.style.height).toBe(`${String(DUAS_LINHAS)}px`)
    // A medida é do espelho, fora do campo: o exemplo não vira texto do campo, e o espelho não é lido nem focado.
    expect(campo.value).toBe('')
    expect(campo.placeholder).toBe(EXEMPLO)
  })

  it('com texto, o campo cresce pelo que foi digitado, e o texto digitado fica', () => {
    medirComo(conta)
    render(<PromptInput {...props} exemplo={EXEMPLO} valor="monta uma atividade" />)
    const campo = screen.getByLabelText('Pedido ao Assistente de ensino') as HTMLTextAreaElement
    expect(campo.style.height).toBe(`${String(UMA_LINHA)}px`)
    expect(campo.value).toBe('monta uma atividade')
  })

  it('sem exemplo, o campo vazio mede o que tem, e não existe espelho nem texto inventado', () => {
    // `'undefined'` é o que um exemplo ausente viraria se fosse posto como valor: a conta o faz crescer, e o teste vê.
    medirComo((valor) => (valor === 'undefined' ? 200 : UMA_LINHA))
    const { container } = render(<PromptInput {...props} valor="" />)
    const campo = screen.getByLabelText('Pedido ao Assistente de ensino') as HTMLTextAreaElement
    expect(campo.style.height).toBe(`${String(UMA_LINHA)}px`)
    expect(campo.value).toBe('')
    expect(container.querySelector('[data-espelho-do-exemplo]')).toBeNull()
  })

  it('o espelho é só para medir: escondido do leitor de tela, fora da ordem de foco, sem edição e do mesmo tamanho de letra', () => {
    medirComo(conta)
    const { container } = render(<PromptInput {...props} exemplo={EXEMPLO} valor="" />)
    const espelho = container.querySelector('[data-espelho-do-exemplo]') as HTMLTextAreaElement
    const campo = screen.getByLabelText('Pedido ao Assistente de ensino') as HTMLTextAreaElement
    expect(espelho).not.toBe(campo)
    expect(espelho.value).toBe(EXEMPLO)
    expect(espelho.getAttribute('aria-hidden')).toBe('true')
    expect(espelho.tabIndex).toBe(-1)
    expect(espelho.readOnly).toBe(true)
    expect(classesOf(espelho).has('invisible')).toBe(true)
    expect(classesOf(espelho).has('absolute')).toBe(true)
    // O mesmo tamanho de letra e o mesmo respiro do campo: senão o exemplo quebra em outro lugar e a medida mente.
    for (const classe of ['t-corpo', 'px-3', 'py-2.5', 'min-h-11', 'w-full']) {
      expect(classesOf(espelho).has(classe), classe).toBe(true)
      expect(classesOf(campo).has(classe), classe).toBe(true)
    }
    // O leitor de tela não o encontra, e o campo continua sendo o único com o nome do pedido.
    expect(screen.getAllByRole('textbox')).toEqual([campo])
  })

  it('apagar o pedido não escreve no campo: a medida do exemplo não leva o histórico do desfazer', () => {
    medirComo(conta)
    const original = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value') as PropertyDescriptor & {
      get: () => string
      set: (valor: string) => void
    }
    const { rerender } = render(<PromptInput {...props} exemplo={EXEMPLO} valor="monta uma atividade" />)
    const campo = screen.getByLabelText('Pedido ao Assistente de ensino') as HTMLTextAreaElement
    const escritas: string[] = []
    Object.defineProperty(campo, 'value', {
      configurable: true,
      get(this: HTMLTextAreaElement) {
        return original.get.call(this)
      },
      set(this: HTMLTextAreaElement, valor: string) {
        escritas.push(valor)
        original.set.call(this, valor)
      },
    })
    rerender(<PromptInput {...props} exemplo={EXEMPLO} valor="" />)
    // Só o React escreve no campo, uma vez, o vazio. A medida do exemplo (o antigo "põe o exemplo e devolve") não aparece.
    expect(escritas).not.toContain(EXEMPLO)
    expect(escritas.length).toBeLessThanOrEqual(1)
    expect(campo.style.height).toBe(`${String(DUAS_LINHAS)}px`)
  })

  it('o campo para de crescer em 192 px e rola por dentro', () => {
    medirComo(() => 500)
    render(<PromptInput {...props} exemplo={EXEMPLO} valor={'linha\n'.repeat(30)} />)
    expect((screen.getByLabelText('Pedido ao Assistente de ensino') as HTMLTextAreaElement).style.height).toBe('192px')
  })

  it('o exemplo é medido de novo quando a largura da caixa muda, e só quando ela muda', () => {
    let largura = 300
    let alturaDoExemplo = DUAS_LINHAS
    const avisos: (() => void)[] = []
    const observados: Element[] = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(aviso: () => void) {
          avisos.push(aviso)
        }
        observe(alvo: Element): void {
          observados.push(alvo)
        }
        unobserve(): void {}
        disconnect(): void {}
      },
    )
    medirComo((valor) => (valor === EXEMPLO ? alturaDoExemplo : UMA_LINHA), () => largura)
    const { container } = render(<PromptInput {...props} exemplo={EXEMPLO} valor="" />)
    const campo = screen.getByLabelText('Pedido ao Assistente de ensino') as HTMLTextAreaElement
    expect(campo.style.height).toBe(`${String(DUAS_LINHAS)}px`)
    expect(avisos).toHaveLength(1)
    // Quem se observa é o espelho, que não muda de altura com o campo: a caixa mudaria, e o ajuste a observaria de novo.
    expect(observados).toEqual([container.querySelector('[data-espelho-do-exemplo]')])

    // A caixa foi ouvida, mas a largura é a mesma (a altura mudou por causa do próprio campo): nada a medir de novo.
    alturaDoExemplo = UMA_LINHA + 5
    for (const avisar of avisos) avisar()
    expect(campo.style.height).toBe(`${String(DUAS_LINHAS)}px`)

    // A lateral recolheu, a caixa alargou, e o exemplo cabe em menos linhas.
    largura = 600
    for (const avisar of avisos) avisar()
    expect(campo.style.height).toBe(`${String(UMA_LINHA + 5)}px`)

    // A largura nova passou a ser a de referência: ouvir de novo, sem mudança, não mede outra vez.
    alturaDoExemplo = DUAS_LINHAS
    for (const avisar of avisos) avisar()
    expect(campo.style.height).toBe(`${String(UMA_LINHA + 5)}px`)
  })
})

describe('CaixaPedido, o pedido longo ao Assistente (F7; RF7)', () => {
  const contador = () => document.querySelector('[data-contador-do-pedido]')?.textContent
  const anuncio = () => document.querySelector('[data-anuncio-do-contador]')?.textContent
  const campo = () => screen.getByLabelText('Pedido ao Assistente de ensino') as HTMLTextAreaElement
  const enviar = () => screen.getByRole('button', { name: 'Enviar' }) as HTMLButtonElement
  const com = (caracteres: number) => 'a'.repeat(caracteres)

  it('o contador aparece a partir de 500 caracteres do texto que iria no pedido, e não antes', () => {
    medirComo(conta)
    const { rerender } = render(<PromptInput {...props} valor={`  ${com(499)}  `} />)
    expect(contador()).toBeUndefined()
    expect(campo().getAttribute('aria-describedby')?.split(' ')).toHaveLength(1)
    rerender(<PromptInput {...props} valor={com(500)} />)
    expect(contador()).toBe('500 de 600 caracteres')
    expect(campo().getAttribute('aria-describedby')?.split(' ')).toHaveLength(2)
  })

  it('o contador conta como o servidor: o emoji e a letra com o acento à parte contam um', () => {
    medirComo(conta)
    const { rerender } = render(<PromptInput {...props} valor={'😀'.repeat(600)} />)
    expect(contador()).toBe('600 de 600 caracteres')
    expect(screen.queryByRole('alert')).toBeNull()
    rerender(<PromptInput {...props} valor={'e\u0301'.repeat(600)} />)
    expect(contador()).toBe('600 de 600 caracteres')
    expect(enviar().disabled).toBe(false)
  })

  it('a região viva, educada, anuncia só em 500, 550 e 600: entre um marco e outro o texto dela não muda', () => {
    medirComo(conta)
    const { rerender } = render(<PromptInput {...props} valor={com(499)} />)
    expect(document.querySelector('[data-anuncio-do-contador]')?.getAttribute('aria-live')).toBe('polite')
    const ouvido: (string | null | undefined)[] = []
    for (const caracteres of [499, 500, 501, 549, 550, 551, 599, 600, 601]) {
      rerender(<PromptInput {...props} valor={com(caracteres)} />)
      ouvido.push(anuncio())
    }
    expect(ouvido).toEqual(['', '500 de 600 caracteres', '500 de 600 caracteres', '500 de 600 caracteres', '550 de 600 caracteres', '550 de 600 caracteres', '550 de 600 caracteres', '600 de 600 caracteres', '600 de 600 caracteres'])
  })

  it('a colagem grande aparece no contador com o separador de milhar', () => {
    medirComo(conta)
    render(<PromptInput {...props} valor={com(48_001)} />)
    expect(contador()).toBe('48.001 de 600 caracteres')
  })

  it('acima de 600 a frase aparece em `role="alert"`, o envio não sai pelo botão nem pelo Enter, e o texto fica; com 600 sai', async () => {
    medirComo(conta)
    const aoEnviar = vi.fn()
    const usuario = userEvent.setup()
    const { rerender } = render(<PromptInput {...props} aoEnviar={aoEnviar} valor={com(601)} />)
    expect(screen.getByRole('alert').textContent).toBe(MENSAGENS_DE_ERRO.MENSAGEM_LONGA_DEMAIS)
    expect(document.querySelector('[data-contador-do-pedido]')?.classList.contains('text-erro')).toBe(true)
    expect(campo().getAttribute('aria-invalid')).toBe('true')
    // O campo cede lugar ao contador e à frase: acima do limite ele para mais baixo (o efeito na tela é do e2e).
    expect([campo().classList.contains('max-h-28'), campo().classList.contains('max-h-48')]).toEqual([true, false])
    expect(campo().getAttribute('aria-describedby')?.split(' ')).toContain(screen.getByRole('alert').id)
    expect(enviar().disabled).toBe(true)
    campo().focus()
    await usuario.keyboard('{Enter}')
    fireEvent.submit(campo().closest('form') as HTMLFormElement)
    expect(aoEnviar).not.toHaveBeenCalled()
    expect(campo().value).toBe(com(601))
    expect(document.activeElement).toBe(campo())

    rerender(<PromptInput {...props} aoEnviar={aoEnviar} valor={com(600)} />)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(document.querySelector('[data-contador-do-pedido]')?.classList.contains('text-erro')).toBe(false)
    expect(campo().getAttribute('aria-invalid')).toBeNull()
    expect([campo().classList.contains('max-h-28'), campo().classList.contains('max-h-48')]).toEqual([false, true])
    await usuario.keyboard('{Enter}')
    expect(aoEnviar).toHaveBeenCalledExactlyOnceWith(com(600))
  })

  it('colar 700 caracteres não corta o texto: o campo do professor não tem `maxlength`', async () => {
    medirComo(conta)
    const aoMudar = vi.fn()
    const usuario = userEvent.setup()
    render(<PromptInput {...props} aoMudar={aoMudar} valor="" />)
    expect(campo().getAttribute('maxlength')).toBeNull()
    await usuario.click(campo())
    await usuario.paste(com(700))
    expect(aoMudar).toHaveBeenCalledExactlyOnceWith(com(700))
  })

  it('a caixa do Tutor não tem contador, frase nem anúncio, e o campo dela para no limite da pergunta', () => {
    medirComo(conta)
    render(<PromptInput {...props} variante="so-texto" valor={com(700)} />)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(document.querySelector('[data-contador-do-pedido]')).toBeNull()
    expect(document.querySelector('[data-anuncio-do-contador]')).toBeNull()
    expect(campo().getAttribute('maxlength')).toBe(String(TAMANHO_MAXIMO_DA_PERGUNTA_AO_TUTOR))
    expect(enviar().disabled).toBe(false)
  })
})

describe('CaixaPedido, o desenho', () => {
  it('a caixa tem canto de 16 px e borda de 2 px em `borda-campo`, sem sombra, e o campo é do mesmo chão', () => {
    medirComo(conta)
    const { container } = render(<PromptInput {...props} exemplo={EXEMPLO} valor="" />)
    const caixa = container.querySelector('[data-caixa-pedido]') as HTMLElement
    const classes = classesOf(caixa)
    expect(classes.has('rounded-caixa')).toBe(true)
    expect(classes.has('border-2')).toBe(true)
    expect(tokenOf(caixa, 'border')).toBe('borda-campo')
    expect(tokenOf(caixa, 'bg')).toBe('campo')
    expect([...classes].filter((classe) => classe.startsWith('shadow'))).toEqual([])
    const campo = screen.getByLabelText('Pedido ao Assistente de ensino')
    expect(tokenOf(campo, 'bg')).toBe('campo')
    // Desligado, o campo é outro desenho e continua legível: `fundo-suave` com texto `apoio`, e não o `inativo`.
    expect(tokenOf(campo, 'bg', 'disabled:')).toBe('fundo-suave')
    expect(tokenOf(campo, 'text', 'disabled:')).toBe('apoio')
  })

  it('o anel de foco é da caixa, por focus-within, e o campo de dentro não desenha contorno', () => {
    medirComo(conta)
    for (const variante of ['completa', 'so-texto'] as const) {
      const { container } = render(<PromptInput {...props} variante={variante} exemplo={EXEMPLO} valor="" />)
      const caixa = container.querySelector('[data-caixa-pedido]') as HTMLElement
      // O mesmo anel do produto (foco, 3 px, sólido), colado à borda da caixa, e não afastado dentro dela (`OptionCard`, 10.1).
      expect([...classesOf(caixa)].filter((classe) => classe.startsWith('focus-within:outline')).sort(), variante).toEqual([
        'focus-within:outline-3',
        'focus-within:outline-foco',
        'focus-within:outline-offset-0',
        'focus-within:outline-solid',
      ])
      // O contorno global (`:focus-visible` do `index.css`) cairia no `textarea`, dentro da moldura: ele não desenha o seu.
      const campo = screen.getByLabelText('Pedido ao Assistente de ensino')
      expect(classesOf(campo).has('outline-none'), variante).toBe(true)
      cleanup()
    }
  })

  it('o enviar é o primário redondo de 44 px; enquanto a resposta chega, o "Parar" é o secundário e não o oficial', () => {
    medirComo(conta)
    const { rerender } = render(<PromptInput {...props} exemplo={EXEMPLO} valor="oi" />)
    const enviar = screen.getByRole('button', { name: 'Enviar' })
    expect(tokenOf(enviar, 'bg')).toBe('laranja')
    expect(classesOf(enviar).has('size-11')).toBe(true)
    expect(classesOf(enviar).has('rounded-full')).toBe(true)

    rerender(<PromptInput {...props} exemplo={EXEMPLO} valor="" estado="gerando" aoParar={() => undefined} />)
    expect(screen.queryByRole('button', { name: 'Enviar' })).toBeNull()
    const parar = screen.getByRole('button', { name: 'Parar' })
    expect(tokenOf(parar, 'bg')).toBe('superficie')
    expect(classesOf(parar).has('degrau-borda')).toBe(true)
    for (const proibida of ['laranja', 'grafite', 'noite']) expect(tokenOf(parar, 'bg'), proibida).not.toBe(proibida)
    expect(classesOf(parar).has('degrau-grafite')).toBe(false)
  })
})
