import { geometriaDaFolha, type GeometriaDaFolha } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { esperadoDaQuestao, type QuestaoDesenhada } from './folha-desenhada'
import { generateFotoDeTeste, type Deformacao } from './gerar-foto.fixture'
import type { ImagemCinza } from './imagem'
import type { PedidoDeLeitura } from './protocolo'
import { createProcessador } from './processar-pedido'

const CODIGO = 'M4N5P6Q7R8S9'
const MARCAS: readonly QuestaoDesenhada[] = [[{ alternativa: 0, fracao: 1 }], [], [{ alternativa: 3, fracao: 1 }], [{ alternativa: 1, fracao: 1 }]]
const OUTRAS: readonly QuestaoDesenhada[] = [[{ alternativa: 2, fracao: 1 }], [], [{ alternativa: 3, fracao: 1 }], [{ alternativa: 1, fracao: 1 }]]
const GEOMETRIA: GeometriaDaFolha = geometriaDaFolha(MARCAS.length)

const foto = (marcas: readonly QuestaoDesenhada[], deformacao: Deformacao = { rotacaoGraus: 3 }): ImagemCinza => generateFotoDeTeste({ codigo: CODIGO, marcas, deformacao, seed: 5 })

/** Um decodificador de mentira: devolve as imagens da fila, uma por pedido, ou lança o que a fila diz. */
function decodificadorDe(fila: Array<ImagemCinza | Error>) {
  return (): Promise<ImagemCinza> => {
    const proximo = fila.shift()
    if (proximo === undefined) return Promise.reject(new Error('fila vazia'))
    return proximo instanceof Error ? Promise.reject(proximo) : Promise.resolve(proximo)
  }
}

const pedido = (id: number, origem: 'foto' | 'camera'): PedidoDeLeitura => ({ id, fonte: new Blob([]), geometria: GEOMETRIA, origem })

describe('o que o Web Worker faz com cada pedido', () => {
  it('uma foto da galeria: lê uma vez e responde com o código e as questões, no id do pedido', async () => {
    const processar = createProcessador(decodificadorDe([foto(MARCAS)]))
    const resposta = await processar(pedido(41, 'foto'))
    if (resposta.tipo !== 'lida') throw new Error(`respondeu ${resposta.tipo}`)
    expect([resposta.id, resposta.codigo]).toEqual([41, CODIGO])
    expect(resposta.questoes.map((q) => q.leitura.resultado)).toEqual(MARCAS.map((questao) => esperadoDaQuestao(questao).resultado))
  })

  it('a foto que não lê responde o aviso, no id do pedido: escura é "Mais luz"', async () => {
    const processar = createProcessador(decodificadorDe([foto(MARCAS, { luz: 0.3 })]))
    expect(await processar(pedido(7, 'foto'))).toEqual({ tipo: 'nao_lida', id: 7, aviso: 'mais_luz' })
  })

  it('o arquivo que o navegador não abre responde ilegível, e não lança: o worker não cai', async () => {
    const processar = createProcessador(decodificadorDe([new Error('não é imagem'), foto(MARCAS)]))
    expect(await processar(pedido(1, 'foto'))).toEqual({ tipo: 'ilegivel', id: 1 })
    // O worker segue de pé: o pedido seguinte lê.
    expect((await processar(pedido(2, 'foto'))).tipo).toBe('lida')
  })

  it('câmera: o primeiro quadro aguarda, e o segundo, igual, emite a leitura', async () => {
    const processar = createProcessador(decodificadorDe([foto(MARCAS), foto(MARCAS, { rotacaoGraus: -2 })]))
    expect(await processar(pedido(1, 'camera'))).toEqual({ tipo: 'aguardando', id: 1 })
    const segunda = await processar(pedido(2, 'camera'))
    expect(segunda.tipo === 'lida' && segunda.codigo).toBe(CODIGO)
  })

  it('câmera: dois quadros diferentes aguardam os dois', async () => {
    const processar = createProcessador(decodificadorDe([foto(MARCAS), foto(OUTRAS)]))
    expect(await processar(pedido(1, 'camera'))).toEqual({ tipo: 'aguardando', id: 1 })
    expect(await processar(pedido(2, 'camera'))).toEqual({ tipo: 'aguardando', id: 2 })
  })

  it('câmera: o quadro que não lê responde o aviso na hora, sem esperar o par, e desfaz a espera', async () => {
    const processar = createProcessador(decodificadorDe([foto(MARCAS), foto(MARCAS, { luz: 0.3 }), foto(MARCAS)]))
    expect(await processar(pedido(1, 'camera'))).toEqual({ tipo: 'aguardando', id: 1 })
    expect(await processar(pedido(2, 'camera'))).toEqual({ tipo: 'nao_lida', id: 2, aviso: 'mais_luz' })
    // O primeiro quadro bom não conta mais: um par só vale de dois quadros seguidos.
    expect(await processar(pedido(3, 'camera'))).toEqual({ tipo: 'aguardando', id: 3 })
  })

  it('a foto da galeria não espera par: duas fotos seguidas da mesma folha respondem lida as duas vezes', async () => {
    const processar = createProcessador(decodificadorDe([foto(MARCAS), foto(MARCAS)]))
    expect((await processar(pedido(1, 'foto'))).tipo).toBe('lida')
    expect((await processar(pedido(2, 'foto'))).tipo).toBe('lida')
  })

  it('a leitura que lança responde ilegível, e não deixa a tela esperando: o worker segue de pé', async () => {
    const processar = createProcessador(decodificadorDe([foto(MARCAS), foto(MARCAS)]))
    const semGeometria = { ...pedido(1, 'foto'), geometria: {} as GeometriaDaFolha }
    expect(await processar(semGeometria)).toEqual({ tipo: 'ilegivel', id: 1 })
    expect((await processar(pedido(2, 'foto'))).tipo).toBe('lida')
  })

  it('câmera: dois quadros no ar ao mesmo tempo respondem cada um no seu id, aguardando e depois lida', async () => {
    const processar = createProcessador(decodificadorDe([foto(MARCAS), foto(MARCAS, { rotacaoGraus: -2 })]))
    const [primeira, segunda] = await Promise.all([processar(pedido(1, 'camera')), processar(pedido(2, 'camera'))])
    expect(primeira).toEqual({ tipo: 'aguardando', id: 1 })
    expect(segunda.tipo === 'lida' && [segunda.id, segunda.codigo]).toEqual([2, CODIGO])
  })
})
