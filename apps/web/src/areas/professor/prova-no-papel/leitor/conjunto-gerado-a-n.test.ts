import { geometriaDaFolha } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { conjuntoGerado } from './conjunto-gerado'
import { generateFotoDeTeste } from './gerar-foto.fixture'
import { LADO_MAIOR_DO_BITMAP_PX } from './constantes'
import { readFolha } from './leitor'

// As 80 folhas com dúvida do conjunto gerado, na escala em que o produto abre a foto (prova-no-papel, 19.0; `cenarios.md` §3, "A resolução"; techspec §5.4): o mesmo
// desenho e o mesmo esperado do conjunto de 1280 px, em fotos de 2304 × 3072. É o que prova que a dúvida desenhada não vira letra na escala do produto.
// Fica em arquivo próprio: são uns 2 minutos de leitura, e o arquivo roda ao lado dos outros.

const PRAZO_MS = 600_000

describe('o conjunto gerado a 3072 px: as 80 folhas com dúvida (RF8, cenarios.md §3)', () => {
  it('nenhuma dúvida desenhada vira letra, e nenhuma letra diferente da desenhada entra sem conferência', { timeout: PRAZO_MS }, () => {
    const duvidosas = conjuntoGerado(LADO_MAIOR_DO_BITMAP_PX).filter((folha) => folha.grupo === 'duvida')
    expect(duvidosas).toHaveLength(80)
    const naoLidas: string[] = []
    const letrasNoLugarDaConferencia: string[] = []
    let duvidas = 0
    for (const folha of duvidosas) {
      const foto = generateFotoDeTeste(folha.pedido)
      expect(Math.max(foto.largura, foto.altura)).toBe(LADO_MAIOR_DO_BITMAP_PX)
      const leitura = readFolha(foto, geometriaDaFolha(folha.pedido.marcas.length))
      if (leitura.tipo !== 'lida') {
        naoLidas.push(folha.pedido.codigo)
        continue
      }
      folha.esperado.forEach((esperado, i) => {
        if (esperado.resultado !== 'conferencia') return
        duvidas += 1
        const lido = leitura.questoes[i]
        if (lido?.leitura.resultado !== 'conferencia') letrasNoLugarDaConferencia.push(`${folha.pedido.codigo} questão ${String(i + 1)}: ${JSON.stringify(folha.pedido.marcas[i])} → ${JSON.stringify(lido?.leitura)} ${JSON.stringify(lido?.fracoes.map((f) => Number(f.toFixed(2))))}`)
      })
    }
    // O caso mede sobre questões que existem: sem dúvida desenhada, a lista vazia passaria por qualquer leitor.
    expect(duvidas).toBeGreaterThan(80)
    expect(naoLidas).toEqual([])
    expect(letrasNoLugarDaConferencia).toEqual([])
  })
})
