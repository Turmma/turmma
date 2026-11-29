import { ConfirmadorDeQuadros } from './confirmador-de-quadros'
import type { ImagemCinza } from './imagem'
import { readFolha, type ResultadoDaLeitura } from './leitor'
import type { PedidoDeLeitura, RespostaDeLeitura } from './protocolo'

/** Abre a foto e a entrega em cinza no tamanho do leitor: no navegador é `createImageBitmap` e `OffscreenCanvas`; no teste, um dublê. */
export type Decodificador = (fonte: Blob | ImageBitmap) => Promise<ImagemCinza>

function resposta(id: number, leitura: ResultadoDaLeitura): RespostaDeLeitura {
  return leitura.tipo === 'lida' ? { tipo: 'lida', id, codigo: leitura.codigo, questoes: leitura.questoes } : { tipo: 'nao_lida', id, aviso: leitura.aviso }
}

/**
 * O que o Web Worker faz com cada pedido: decodifica, lê e responde. O confirmador de quadros mora aqui, uma vez por worker, porque o worker é
 * o dono da sequência de quadros da câmera. Erro ao abrir a imagem ou ao lê-la é a resposta `ilegivel`, nunca exceção que some no worker e deixa a tela esperando.
 */
export function createProcessador(decodificar: Decodificador): (pedido: PedidoDeLeitura) => Promise<RespostaDeLeitura> {
  const confirmador = new ConfirmadorDeQuadros()
  return async (pedido) => {
    let leitura: ResultadoDaLeitura
    try {
      leitura = readFolha(await decodificar(pedido.fonte), pedido.geometria)
    } catch {
      return { tipo: 'ilegivel', id: pedido.id }
    }
    if (pedido.origem === 'foto') return resposta(pedido.id, leitura)
    const confirmada = confirmador.receber(leitura)
    if (confirmada !== undefined) return resposta(pedido.id, confirmada)
    return leitura.tipo === 'lida' ? { tipo: 'aguardando', id: pedido.id } : resposta(pedido.id, leitura)
  }
}
