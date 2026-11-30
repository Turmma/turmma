// @vitest-environment jsdom
import type { MarcaGravada } from '@educa/shared'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DuasLeituras } from './DuasLeituras'

/**
 * As duas leituras do `409` (prova-no-papel, 16.0; RF11; `cenarios.md` §5): a frase, a anterior e a nova na posição do caderno, a questão que difere dita em texto, e os dois botões. O leiaute (lado a lado, empilhadas a
 * 360 px) é do e2e: o jsdom não calcula grade.
 */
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

afterEach(() => cleanup())

const ANTERIOR: MarcaGravada[] = [
  { posicao: 1, marca: 'A' },
  { posicao: 2, marca: 'B' },
  { posicao: 3, marca: 'branco' },
]
const NOVA: MarcaGravada[] = [
  { posicao: 1, marca: 'A' },
  { posicao: 2, marca: 'D' },
  { posicao: 3, marca: 'anulada' },
]

interface Partes {
  readonly anterior?: readonly MarcaGravada[]
  readonly nova?: readonly MarcaGravada[]
  readonly salvando?: boolean
  readonly falhou?: boolean
  readonly aoFicarComAAnterior?: () => void
  readonly aoUsarANova?: () => void
  readonly aoFechar?: () => void
}

function montar({ anterior = ANTERIOR, nova = NOVA, salvando = false, falhou = false, aoFicarComAAnterior = () => undefined, aoUsarANova = () => undefined, aoFechar = () => undefined }: Partes = {}) {
  render(<DuasLeituras nome="Ana Souza" anterior={anterior} nova={nova} salvando={salvando} falhou={falhou} aoFicarComAAnterior={aoFicarComAAnterior} aoUsarANova={aoUsarANova} aoFechar={aoFechar} focoDeReserva={() => undefined} />)
}
const dialogo = () => screen.getByRole('dialog', { name: 'Duas leituras' })
const secao = (nome: string) => within(dialogo()).getByRole('region', { name: nome })
const linhasDe = (nome: string) => within(secao(nome)).getAllByRole('listitem').map((item) => item.textContent)

describe('DuasLeituras: o que a tela diz', () => {
  it('a frase, o aluno e as duas leituras, cada uma na posição do caderno, com os rótulos das opções', () => {
    montar()
    expect(within(dialogo()).getByText('Esta folha já foi lida com outras marcas.')).toBeTruthy()
    expect(within(dialogo()).getByText('Ana Souza')).toBeTruthy()
    expect(within(dialogo()).queryByRole('alert')).toBeNull()
    expect(linhasDe('Leitura anterior')).toEqual(['Questão 1: A', 'Questão 2: B · diferente', 'Questão 3: Em branco · diferente'])
    expect(linhasDe('Leitura nova')).toEqual(['Questão 1: A', 'Questão 2: D · diferente', 'Questão 3: Anulada (conta como erro) · diferente'])
  })

  it('a questão que as duas leituras têm igual não diz "diferente"', () => {
    montar({ anterior: ANTERIOR, nova: [{ posicao: 1, marca: 'A' }, { posicao: 2, marca: 'B' }, { posicao: 3, marca: 'branco' }] })
    expect(linhasDe('Leitura anterior').some((linha) => linha?.includes('diferente'))).toBe(false)
    expect(linhasDe('Leitura nova').some((linha) => linha?.includes('diferente'))).toBe(false)
  })

  it('a posição que só uma das leituras tem diz "sem marca" na outra, e nunca inventa uma letra', () => {
    montar({ anterior: [{ posicao: 1, marca: 'C' }], nova: [{ posicao: 1, marca: 'C' }, { posicao: 2, marca: 'D' }] })
    expect(linhasDe('Leitura anterior')).toEqual(['Questão 1: C', 'Questão 2: sem marca · diferente'])
    expect(linhasDe('Leitura nova')).toEqual(['Questão 1: C', 'Questão 2: D · diferente'])
  })

  it('a falha de gravar a troca diz "Não foi possível salvar. Tente de novo em instantes."', () => {
    montar({ falhou: true })
    expect(within(dialogo()).getByRole('alert').textContent).toBe('Não foi possível salvar. Tente de novo em instantes.')
  })

  it('nenhuma palavra de nota, conceito ou pontuação, e nada de versão nem de ordem do caderno', () => {
    montar()
    expect(dialogo().textContent).not.toMatch(/nota|conceito|pontua|versão|gabarito/i)
  })
})

describe('DuasLeituras: as duas escolhas', () => {
  it('"Ficar com a anterior" e "Usar a nova" chamam cada um o seu, uma vez', async () => {
    const aoFicar = vi.fn()
    const aoUsar = vi.fn()
    montar({ aoFicarComAAnterior: aoFicar, aoUsarANova: aoUsar })
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Ficar com a anterior' }))
    expect(aoFicar).toHaveBeenCalledTimes(1)
    expect(aoUsar).not.toHaveBeenCalled()
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Usar a nova' }))
    expect(aoUsar).toHaveBeenCalledTimes(1)
    expect(aoFicar).toHaveBeenCalledTimes(1)
  })

  it('gravando, os dois botões ficam desligados ("Salvando…"), e "Fechar" continua livre', async () => {
    const aoFechar = vi.fn()
    montar({ salvando: true, aoFechar })
    expect((within(dialogo()).getByRole('button', { name: 'Ficar com a anterior' }) as HTMLButtonElement).disabled).toBe(true)
    expect((within(dialogo()).getByRole('button', { name: 'Salvando…' }) as HTMLButtonElement).disabled).toBe(true)
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Fechar' }))
    expect(aoFechar).toHaveBeenCalledTimes(1)
  })

  it('o Tab que sairia da janela volta para dentro dela', async () => {
    montar()
    within(dialogo()).getByRole('button', { name: 'Usar a nova' }).focus()
    await userEvent.tab()
    expect(dialogo().contains(document.activeElement)).toBe(true)
    expect(document.activeElement).not.toBe(within(dialogo()).getByRole('button', { name: 'Usar a nova' }))
  })
})
