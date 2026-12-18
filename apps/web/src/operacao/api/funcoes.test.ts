import { ESCOLAS_POR_PAGINA, MAXIMA_PAGINA_DO_PAINEL, type EscolasDoPainelResponse } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { caminhoDasFuncoesDaEscola, proximaPaginaDasEscolas, trocarFuncaoNaLista } from './funcoes'

/**
 * As peças puras da aba Funções (agentes, F11, 12.0): o caminho da escola, a página seguinte da busca e a troca de uma função na
 * lista em cache. A tela, com a rede falsa, está em `pages/Funcoes.test.tsx`; aqui ficam os limites que a tela não alcança
 * (a página mais alta que a API aceita, a lista que não está em cache).
 */
const pagina = (numero: number, total: number): EscolasDoPainelResponse => ({ itens: [], pagina: numero, total })

describe('caminhoDasFuncoesDaEscola', () => {
  it('é a rota das funções da escola, com o id codificado', () => {
    expect(caminhoDasFuncoesDaEscola('0190f5a0-0000-7000-8000-000000000001')).toBe('/v1/operacao/escolas/0190f5a0-0000-7000-8000-000000000001/funcoes')
    expect(caminhoDasFuncoesDaEscola('a/b?c')).toBe('/v1/operacao/escolas/a%2Fb%3Fc/funcoes')
  })
})

describe('proximaPaginaDasEscolas', () => {
  it('há página seguinte enquanto o que foi lido não chegou ao total', () => {
    expect(proximaPaginaDasEscolas(pagina(1, ESCOLAS_POR_PAGINA + 1))).toBe(2)
    expect(proximaPaginaDasEscolas(pagina(2, 2 * ESCOLAS_POR_PAGINA))).toBeUndefined()
    expect(proximaPaginaDasEscolas(pagina(1, ESCOLAS_POR_PAGINA))).toBeUndefined()
  })

  it('não passa da página mais alta que a API aceita, mesmo com mais escolas que isso', () => {
    const total = (MAXIMA_PAGINA_DO_PAINEL + 5) * ESCOLAS_POR_PAGINA
    expect(proximaPaginaDasEscolas(pagina(MAXIMA_PAGINA_DO_PAINEL - 1, total))).toBe(MAXIMA_PAGINA_DO_PAINEL)
    expect(proximaPaginaDasEscolas(pagina(MAXIMA_PAGINA_DO_PAINEL, total))).toBeUndefined()
  })
})

describe('trocarFuncaoNaLista', () => {
  interface Marcada {
    readonly chave: 'adaptacao' | 'tutor_com_o_aluno'
    readonly marca: string
  }
  const lista: { readonly funcoes: readonly Marcada[] } = { funcoes: [{ chave: 'adaptacao', marca: 'velha' }, { chave: 'tutor_com_o_aluno', marca: 'velha' }] }

  it('troca só a função da chave, na ordem em que estava, sem mexer na lista que veio', () => {
    const nova: Marcada = { chave: 'tutor_com_o_aluno', marca: 'nova' }
    const trocada = trocarFuncaoNaLista(lista, nova)
    expect(trocada?.funcoes).toEqual([lista.funcoes[0], nova])
    expect(lista.funcoes[1]?.marca).toBe('velha')
  })

  it('a lista que não está em cache fica sem lista: a leitura a traz, a resposta não a inventa', () => {
    expect(trocarFuncaoNaLista<Marcada>(undefined, { chave: 'adaptacao', marca: 'x' })).toBeUndefined()
  })
})
