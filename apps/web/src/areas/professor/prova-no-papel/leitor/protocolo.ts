import type { GeometriaDaFolha } from '@educa/shared'
import type { AvisoDeLeitura } from './constantes'
import type { QuestaoLida } from './leitor'

/** O que a tela manda ao Web Worker: uma foto (ou um quadro da câmera) e a geometria da folha. */
export interface PedidoDeLeitura {
  readonly id: number
  /** A geometria da folha da prova (`geometriaDaFolha(linhas)`): a mesma do PDF. Vai na mensagem porque o worker não importa o `@educa/shared`. */
  readonly geometria: GeometriaDaFolha
  /** O arquivo da galeria ou o quadro da câmera. O `ImageBitmap` segue na lista de transferência e o worker o fecha. */
  readonly fonte: Blob | ImageBitmap
  /** `camera` passa pela regra dos dois quadros iguais; `foto` lê uma vez. */
  readonly origem: 'foto' | 'camera'
}

export type RespostaDeLeitura =
  | { readonly tipo: 'lida'; readonly id: number; readonly codigo: string; readonly questoes: readonly QuestaoLida[] }
  | { readonly tipo: 'nao_lida'; readonly id: number; readonly aviso: AvisoDeLeitura }
  /** Câmera: leu, mas ainda não há dois quadros iguais. */
  | { readonly tipo: 'aguardando'; readonly id: number }
  /** O arquivo não é uma imagem que o navegador abra. */
  | { readonly tipo: 'ilegivel'; readonly id: number }
