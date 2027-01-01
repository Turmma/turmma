// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { setupOperacaoScreen } from './render-operacao-screen'

setupOperacaoScreen()

// O par de `__fixtures__/render-screen.test.tsx`, para as telas da operação: a demora é um relógio, e não a carga.
describe('setupOperacaoScreen: a espera por estado da tela', () => {
  it('aguenta o que demora mais que o padrão de 1 s da testing-library', async () => {
    setTimeout(() => document.body.append('chegou depois'), 1_500)

    expect(await screen.findByText('chegou depois')).toBeTruthy()
  })
})
