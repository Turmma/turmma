import { randomBytes } from 'node:crypto'
import { ALFABETO_DO_CODIGO_DA_FOLHA, TAMANHO_DO_CODIGO_DA_FOLHA } from '@educa/shared'

/** De onde vêm os bytes do código: em produção, `crypto.randomBytes`; o teste injeta os que quer. */
export type FonteDeBytes = (quantos: number) => Uint8Array

/** Bytes que cobrem os bits do código (12 caracteres de 5 bits = 60 bits): oito, e os 4 bits de baixo se descartam. */
const BYTES_LIDOS = 8
const BITS_POR_CARACTERE = 5
const BITS_DESCARTADOS = BYTES_LIDOS * 8 - TAMANHO_DO_CODIGO_DA_FOLHA * BITS_POR_CARACTERE

/**
 * O código opaco da folha (prova-no-papel, 2.0; Tech Spec §3): 12 caracteres base32 de Crockford (`ALFABETO_DO_CODIGO_DA_FOLHA`, sem `I`, `L`, `O` nem `U`), 60 bits de `crypto.randomBytes`, **novo a cada folha**. Nada
 * nele vem do aluno, da versão ou da aplicação: o QR carrega só ele, e quem o decodifica não tira a versão de ninguém. Um código derivado (um hash do aluno com a versão) daria o mesmo código em duas
 * aplicações e na reimpressão, e é exatamente o que esta função evita.
 */
export function novoCodigoDaFolha(bytes: FonteDeBytes = randomBytes): string {
  const lidos = bytes(BYTES_LIDOS)
  if (lidos.length !== BYTES_LIDOS) throw new RangeError('a fonte de bytes devolveu menos que o pedido')
  let valor = 0n
  for (const byte of lidos) valor = (valor << 8n) | BigInt(byte)
  valor >>= BigInt(BITS_DESCARTADOS)
  let codigo = ''
  for (let posicao = TAMANHO_DO_CODIGO_DA_FOLHA - 1; posicao >= 0; posicao -= 1) {
    codigo += ALFABETO_DO_CODIGO_DA_FOLHA[Number((valor >> BigInt(posicao * BITS_POR_CARACTERE)) & 31n)]
  }
  return codigo
}
