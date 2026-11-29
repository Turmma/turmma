import { geometriaDaFolha } from '@educa/shared'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openLeitorDeFolha } from './abrir-leitor'
import type { PedidoDeLeitura, RespostaDeLeitura } from './protocolo'

/** Um Worker de mentira: guarda o que recebe e deixa o teste responder na ordem que quiser. */
class TrabalhadorDeMentira {
  static ultimo: TrabalhadorDeMentira | undefined
  enviados: Array<{ pedido: PedidoDeLeitura; transferidos: unknown[] }> = []
  encerrado = false
  readonly ouvintes = new Map<string, Array<(evento: never) => void>>()

  constructor(readonly url: URL) {
    TrabalhadorDeMentira.ultimo = this
  }

  addEventListener(tipo: string, ouvinte: (evento: never) => void): void {
    this.ouvintes.set(tipo, [...(this.ouvintes.get(tipo) ?? []), ouvinte])
  }

  postMessage(pedido: PedidoDeLeitura, transferidos: unknown[] = []): void {
    this.enviados.push({ pedido, transferidos })
  }

  terminate(): void {
    this.encerrado = true
  }

  responder(resposta: RespostaDeLeitura): void {
    for (const ouvinte of this.ouvintes.get('message') ?? []) ouvinte({ data: resposta } as never)
  }

  falhar(): void {
    for (const ouvinte of this.ouvintes.get('error') ?? []) ouvinte({} as never)
  }
}

const GEOMETRIA = geometriaDaFolha(5)
const trabalhador = (): TrabalhadorDeMentira => {
  if (TrabalhadorDeMentira.ultimo === undefined) throw new Error('nenhum worker aberto')
  return TrabalhadorDeMentira.ultimo
}

beforeEach(() => {
  TrabalhadorDeMentira.ultimo = undefined
  vi.stubGlobal('Worker', TrabalhadorDeMentira)
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('a abertura do Web Worker do leitor', () => {
  it('abre o worker do leitor, e o pedido leva a geometria, a origem e um id próprio', () => {
    const leitor = openLeitorDeFolha()
    void leitor.read(new Blob(['a']), GEOMETRIA, 'foto')
    void leitor.read(new Blob(['b']), GEOMETRIA, 'camera')
    const enviados = trabalhador().enviados.map((e) => e.pedido)
    expect(trabalhador().url.pathname).toMatch(/leitor-folha\.worker\.ts$/)
    expect(enviados.map((p) => [p.geometria === GEOMETRIA, p.origem])).toEqual([[true, 'foto'], [true, 'camera']])
    expect(new Set(enviados.map((p) => p.id)).size).toBe(2)
  })

  it('o arquivo vai copiado e o quadro da câmera (ImageBitmap) vai transferido, para o worker o fechar', () => {
    const leitor = openLeitorDeFolha()
    const quadro = { width: 2, height: 2, close: () => undefined } as unknown as ImageBitmap
    void leitor.read(new Blob(['a']), GEOMETRIA, 'foto')
    void leitor.read(quadro, GEOMETRIA, 'camera')
    expect(trabalhador().enviados.map((e) => e.transferidos)).toEqual([[], [quadro]])
  })

  it('cada resposta chega a quem a pediu, pelo id, mesmo fora de ordem', async () => {
    const leitor = openLeitorDeFolha()
    const primeira = leitor.read(new Blob(['a']), GEOMETRIA, 'foto')
    const segunda = leitor.read(new Blob(['b']), GEOMETRIA, 'foto')
    const [um, dois] = trabalhador().enviados.map((e) => e.pedido.id) as [number, number]
    trabalhador().responder({ tipo: 'aguardando', id: dois })
    trabalhador().responder({ tipo: 'nao_lida', id: um, aviso: 'mais_luz' })
    expect(await segunda).toEqual({ tipo: 'aguardando', id: dois })
    expect(await primeira).toEqual({ tipo: 'nao_lida', id: um, aviso: 'mais_luz' })
  })

  it('a resposta de um id que ninguém pediu é ignorada, e a de um id já respondido não responde de novo', async () => {
    const leitor = openLeitorDeFolha()
    const leitura = leitor.read(new Blob(['a']), GEOMETRIA, 'foto')
    const id = trabalhador().enviados[0]?.pedido.id as number
    trabalhador().responder({ tipo: 'ilegivel', id: id + 99 })
    trabalhador().responder({ tipo: 'aguardando', id })
    trabalhador().responder({ tipo: 'ilegivel', id })
    expect(await leitura).toEqual({ tipo: 'aguardando', id })
  })

  it('encerrar para o worker, e a leitura que estava no ar responde ilegível', async () => {
    const leitor = openLeitorDeFolha()
    const noAr = leitor.read(new Blob(['a']), GEOMETRIA, 'foto')
    leitor.encerrar()
    expect(trabalhador().encerrado).toBe(true)
    expect(await noAr).toMatchObject({ tipo: 'ilegivel' })
  })

  it('o worker que falha (erro de carga do chunk) faz a leitura no ar responder ilegível, e não ficar pendurada', async () => {
    const leitor = openLeitorDeFolha()
    const noAr = leitor.read(new Blob(['a']), GEOMETRIA, 'foto')
    trabalhador().falhar()
    expect(await noAr).toMatchObject({ tipo: 'ilegivel' })
    expect(trabalhador().encerrado).toBe(false)
  })
})
