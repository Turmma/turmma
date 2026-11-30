import jpeg from 'jpeg-js'
import { generateFotoDeTeste } from '../../../apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts'

/**
 * As fotos de folha do e2e da leitura (prova-no-papel, 15.0): o `generateFotoDeTeste` da 14.0 desenha a folha com o código do aluno e as marcas pedidas, e aqui ela vira o JPEG que a professora escolheria na
 * galeria. **Tudo é função da semente**: a mesma semente dá o mesmo arquivo, e nenhum caso depende de sorte. A foto é limpa e reta (sem deformação): o que o e2e prova é a tela, o leitor no navegador e a rede,
 * e a taxa de acerto do leitor sobre fotos tortas e com sombra é da 14.0 (a unidade, sobre o conjunto fixo).
 */
/** Uma letra, `null` (a linha em branco) ou `'dupla'`: duas bolinhas cheias, que o leitor manda à conferência (RF8). */
export type LetraDaFolha = 'A' | 'B' | 'C' | 'D' | 'dupla' | null

const ALTERNATIVA: Record<'A' | 'B' | 'C' | 'D', number> = { A: 0, B: 1, C: 2, D: 3 }
const QUALIDADE_DO_JPEG = 80

export interface FotoDeFolha {
  readonly name: string
  readonly mimeType: 'image/jpeg'
  readonly buffer: Buffer
}

/**
 * A foto da folha de `codigo`, com uma letra por questão na posição do caderno (`null` deixa a linha em branco), no formato de `setInputFiles`. `semQr` desenha a folha sem o QR: o espaço dele em branco.
 */
export function fotoDaFolha({ codigo, letras, seed, nome = `folha-${String(seed)}.jpg`, semQr = false }: { readonly codigo: string; readonly letras: readonly LetraDaFolha[]; readonly seed: number; readonly nome?: string; readonly semQr?: boolean }): FotoDeFolha {
  const marcas = letras.map((letra) => {
    if (letra === null) return []
    if (letra === 'dupla') return [{ alternativa: 0, fracao: 1 }, { alternativa: 1, fracao: 1 }]
    return [{ alternativa: ALTERNATIVA[letra], fracao: 1 }]
  })
  const foto = generateFotoDeTeste({ codigo, marcas, seed, semQr })
  const rgba = new Uint8Array(foto.largura * foto.altura * 4)
  foto.pixels.forEach((valor, i) => rgba.set([valor, valor, valor, 255], i * 4))
  return { name: nome, mimeType: 'image/jpeg', buffer: Buffer.from(jpeg.encode({ data: rgba, width: foto.largura, height: foto.altura }, QUALIDADE_DO_JPEG).data) }
}

/** Uma folha com a mesma letra em toda questão, para quando o caso só quer saber que a folha foi lida. */
export const letrasIguais = (questoes: number, letra: Exclude<LetraDaFolha, null | 'dupla'> = 'A'): LetraDaFolha[] => Array.from({ length: questoes }, () => letra)
