// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { setupScreen } from './render-screen'

setupScreen()

// Com a máquina carregada, a tela leva mais que 1 s (o padrão da `testing-library`) para mostrar o que o caso espera, e o
// `findBy` desistia antes. A demora aqui é um relógio, e não a carga: o vermelho não depende da máquina.
describe('setupScreen: a espera por estado da tela', () => {
  it('aguenta o que demora mais que o padrão de 1 s da testing-library', async () => {
    setTimeout(() => document.body.append('chegou depois'), 1_500)

    expect(await screen.findByText('chegou depois')).toBeTruthy()
  })
})
