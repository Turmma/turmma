import { ALFABETO_DO_CODIGO_DA_FOLHA, geometriaDaFolha, TAMANHO_DO_CODIGO_DA_FOLHA } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { esperadoDaQuestao, type QuestaoDesenhada } from './folha-desenhada'
import { generateFotoDeTeste } from './gerar-foto.fixture'
import { readFolha } from './leitor'

/**
 * A folha de respostas da prova **mista** (assistente-e-papel-na-discursiva, 5.0; RF4): 3 objetivas e 2 discursivas em 2 versões. As discursivas ficam numa folha à parte, e a de respostas tem só as três linhas das objetivas, na geometria de 3: a leitura da
 * foto é a mesma do conjunto. Cada versão é uma folha, com o código dela e as letras marcadas na ordem do caderno dela. Fotos geradas, sintéticas.
 */

const OBJETIVAS = 3
const codigo = (letra: number): string => (ALFABETO_DO_CODIGO_DA_FOLHA[letra] ?? '0').repeat(TAMANHO_DO_CODIGO_DA_FOLHA)
const cheia = (alternativa: number): QuestaoDesenhada => [{ alternativa, fracao: 1 }]
const VERSOES: ReadonlyArray<{ readonly codigo: string; readonly marcas: readonly QuestaoDesenhada[] }> = [
  { codigo: codigo(1), marcas: [cheia(0), cheia(1), cheia(2)] },
  { codigo: codigo(2), marcas: [cheia(3), [], cheia(0)] },
]

describe('a folha de respostas da prova mista', () => {
  it.each(VERSOES)('as três objetivas da versão da folha $codigo são lidas como marcadas, sem conferência, com a foto torta e na sombra', (versao) => {
    expect(versao.marcas).toHaveLength(OBJETIVAS)
    const foto = generateFotoDeTeste({ codigo: versao.codigo, marcas: versao.marcas, seed: 7, deformacao: { rotacaoGraus: 8, perspectiva: 0.1, sombra: 0.3, ruido: 5 } })
    const leitura = readFolha(foto, geometriaDaFolha(OBJETIVAS))
    expect(leitura.tipo).toBe('lida')
    if (leitura.tipo !== 'lida') return
    expect(leitura.codigo).toBe(versao.codigo)
    expect(leitura.questoes.map((questao) => (questao.leitura.resultado === 'letra' ? 'ABCD'.indexOf(questao.leitura.letra) : questao.leitura.resultado))).toEqual(
      versao.marcas.map((questao) => {
        const esperado = esperadoDaQuestao(questao)
        return esperado.resultado === 'letra' ? esperado.alternativa : esperado.resultado
      }),
    )
  })
})
