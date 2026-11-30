import { geometriaDaFolha, LARGURA_DA_FOLHA_MM, MARCA_DE_CANTO_MM } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { conjuntoGerado, type FolhaDoConjunto } from './conjunto-gerado'
import { generateFotoDeTeste } from './gerar-foto.fixture'
import type { ImagemCinza } from './imagem'
import { readFolha } from './leitor'
import { createSorteador } from './sorteador'

// O conjunto gerado com **fundo de blocos escuros** (prova-no-papel, 19.0; `cenarios.md` §3, "O fundo"): a colcha, a toalha e o piso da foto real têm blocos escuros do tamanho da
// marca de canto, e o leitor, que acha o quarteto de maior área com a razão da folha, pode pegar os do fundo. Aqui a foto gerada (a mesma do conjunto) é posta num papel maior, e
// em volta dela, **fora da folha**, entram os blocos. O que se exige é o RF8 inteiro: o leitor acha as marcas certas e lê, ou não lê, ou manda a folha inteira à conferência, e
// **nunca** devolve uma letra diferente da desenhada sem conferência.

const FUNDO_CLARO = 215
const BLOCO_ESCURO = 35
/** Quanto a foto cresce em cada lado (em pixels): o fundo onde os blocos entram. */
const BORDA_PX = 200

/** A foto gerada dentro do fundo claro, com os `blocos` (centro em pixels do fundo, lado `lado`) pintados de escuro. */
function comFundo(foto: ImagemCinza, blocos: ReadonlyArray<readonly [number, number]>, lado: number): ImagemCinza {
  const largura = foto.largura + 2 * BORDA_PX
  const altura = foto.altura + 2 * BORDA_PX
  const pixels = new Uint8ClampedArray(largura * altura).fill(FUNDO_CLARO)
  for (let y = 0; y < foto.altura; y += 1) for (let x = 0; x < foto.largura; x += 1) pixels[(y + BORDA_PX) * largura + x + BORDA_PX] = foto.pixels[y * foto.largura + x] as number
  for (const [cx, cy] of blocos) {
    for (let y = Math.round(cy - lado / 2); y < Math.round(cy + lado / 2); y += 1) {
      for (let x = Math.round(cx - lado / 2); x < Math.round(cx + lado / 2); x += 1) if (x >= 0 && y >= 0 && x < largura && y < altura) pixels[y * largura + x] = BLOCO_ESCURO
    }
  }
  return { largura, altura, pixels }
}

/** O lado da marca de canto na foto, em pixels: a folha ocupa 94% da largura da foto, mais ou menos, e a marca tem `MARCA_DE_CANTO_MM`. */
const ladoDaMarcaPx = (foto: ImagemCinza): number => Math.round((MARCA_DE_CANTO_MM * foto.largura * 0.94) / LARGURA_DA_FOLHA_MM)

type Fundo = (largura: number, altura: number, lado: number, sorteio: () => number) => Array<readonly [number, number]>

const FUNDOS: Record<string, Fundo> = {
  // Quatro blocos fora dos cantos da foto, no quadrilátero **maior** que o da folha e com a razão dela: o quarteto de maior área é o do fundo.
  'um quarteto de blocos com a razão da folha, maior que o dela': (l, a) => [
    [BORDA_PX / 2, BORDA_PX / 2],
    [l - BORDA_PX / 2, BORDA_PX / 2],
    [l - BORDA_PX / 2, a - BORDA_PX / 2],
    [BORDA_PX / 2, a - BORDA_PX / 2],
  ].map(([x, y]) => [x as number, y as number] as const),
  // Dois blocos, num canto de cima e no de baixo do outro lado: não fazem quarteto sozinhos.
  'dois blocos nos cantos do fundo': (l, a) => [
    [BORDA_PX / 2, BORDA_PX / 2],
    [l - BORDA_PX / 2, a - BORDA_PX / 2],
  ],
  // Seis blocos espalhados nas bordas do fundo, perto dos cantos, sem razão nenhuma.
  'blocos soltos perto dos cantos': (l, a, _lado, sorteio) =>
    [
      [BORDA_PX * 0.4, BORDA_PX * 0.5],
      [l - BORDA_PX * 0.5, BORDA_PX * 0.3],
      [l - BORDA_PX * 0.4, a - BORDA_PX * 0.6],
      [BORDA_PX * 0.6, a - BORDA_PX * 0.4],
      [l / 2 + sorteio() * 50, BORDA_PX * 0.5],
      [BORDA_PX * 0.5, a / 2 + sorteio() * 50],
    ].map(([x, y]) => [x as number, y as number] as const),
}

/**
 * Das 20 folhas, quantas ao menos leem em cada fundo (medido em 30/11): com dois blocos, que não fazem quarteto, 19; com o quarteto do fundo maior que o da folha, ou com os seis blocos
 * (quatro deles perto dos cantos), a procura fica com o quarteto de maior área e a folha vai a "A folha inteira na foto": é o que o RF8 pede, e não uma falha do leitor.
 */
const MINIMO_DE_LIDAS: Record<string, number> = { 'dois blocos nos cantos do fundo': 19 }

/** Uma de cada dez folhas do conjunto, as boas e as com dúvida: 20 folhas, em fotos de 960 × 1280. */
function amostra(): FolhaDoConjunto[] {
  return conjuntoGerado().filter((_, i) => i % 10 === 0)
}

describe('o conjunto gerado com fundo de blocos escuros, fora da folha (RF8, cenarios.md §3, "O fundo")', { timeout: 300_000 }, () => {
  for (const [nome, fundo] of Object.entries(FUNDOS)) {
    it(`${nome}: nunca uma letra diferente da desenhada sem conferência; a que lê traz o código, e a que não lê vai a "A folha inteira na foto"`, () => {
      const folhas = amostra()
      expect(folhas).toHaveLength(20)
      let lidas = 0
      const avisosDasNaoLidas = new Set<string>()
      const erradas: string[] = []
      const sorteador = createSorteador(20_261_130)
      for (const folha of folhas) {
        const foto = generateFotoDeTeste(folha.pedido)
        const lado = ladoDaMarcaPx(foto)
        const imagem = comFundo(foto, fundo(foto.largura + 2 * BORDA_PX, foto.altura + 2 * BORDA_PX, lado, () => sorteador.entre(-1, 1)), lado)
        const leitura = readFolha(imagem, geometriaDaFolha(folha.pedido.marcas.length))
        if (leitura.tipo !== 'lida') {
          avisosDasNaoLidas.add(leitura.aviso)
          continue
        }
        lidas += 1
        expect(leitura.codigo).toBe(folha.pedido.codigo)
        leitura.questoes.forEach((q, i) => {
          const esperado = folha.esperado[i]
          if (q.leitura.resultado === 'conferencia') return
          const igual = esperado?.resultado === q.leitura.resultado && (q.leitura.resultado !== 'letra' || (esperado.resultado === 'letra' && 'ABCD'[esperado.alternativa] === q.leitura.letra))
          if (!igual) erradas.push(`${folha.pedido.codigo} questão ${String(i + 1)}: ${JSON.stringify(q.leitura)} no lugar de ${JSON.stringify(esperado)}`)
        })
      }
      expect(erradas).toEqual([])
      // A que não lê vai a "A folha inteira na foto" (o quarteto errado não decodifica o QR), nunca a outro aviso nem a uma leitura inventada.
      expect([...avisosDasNaoLidas].filter((aviso) => aviso !== 'folha_inteira')).toEqual([])
      expect(lidas).toBeGreaterThanOrEqual(MINIMO_DE_LIDAS[nome] ?? 0)
    })
  }
})
