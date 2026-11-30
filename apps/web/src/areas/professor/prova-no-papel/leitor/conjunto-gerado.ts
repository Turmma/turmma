import { ALFABETO_DO_CODIGO_DA_FOLHA, TAMANHO_DO_CODIGO_DA_FOLHA } from '@educa/shared'
import { DUVIDA_DESENHADA_ATE, DUVIDA_DESENHADA_DE, RASURA_DESENHADA_DE, esperadoDaQuestao, type EsperadoDaQuestao, type MarcaDesenhada, type QuestaoDesenhada } from './folha-desenhada'
import type { Deformacao, PedidoDeFoto } from './gerar-foto.fixture'
import { createSorteador, type Sorteador } from './sorteador'

/** O conjunto gerado (`cenarios.md` §3): 200 folhas de semente fixa, 120 boas e 80 com dúvida. */
export const FOLHAS_BOAS_DO_CONJUNTO = 120
export const FOLHAS_COM_DUVIDA_DO_CONJUNTO = 80
const SEMENTE_DO_CONJUNTO = 20_261_129

export interface FolhaDoConjunto {
  readonly grupo: 'boa' | 'duvida'
  readonly pedido: PedidoDeFoto
  /** O que a leitura deve devolver por questão: o que o desenho diz, e não o que o leitor entende. */
  readonly esperado: readonly EsperadoDaQuestao[]
  /** As questões desenhadas como dúvida (de 1), e nenhuma nas boas. */
  readonly questoesDeDuvida: readonly number[]
}

const letra = (sorteador: Sorteador): number => sorteador.inteiroEntre(0, 3)

/** Uma questão respondida por inteiro: nenhuma marca (15% das vezes: o branco) ou uma bolinha cheia. */
function questaoBoa(sorteador: Sorteador): QuestaoDesenhada {
  return sorteador.proximo() < 0.15 ? [] : [{ alternativa: letra(sorteador), fracao: 1 }]
}

const outraAlternativa = (primeira: number, sorteador: Sorteador): number => (primeira + sorteador.inteiroEntre(1, 3)) % 4

/**
 * As quatro formas de dúvida do PRD (RF8): duas marcas cheias; a meia-lua (fração de 0,2 a 0,55); uma cheia e outra fraca; a rasura em X.
 * `tipo` é 0 a 3 e escolhe a forma.
 */
function questaoDeDuvida(tipo: number, sorteador: Sorteador): QuestaoDesenhada {
  const primeira = letra(sorteador)
  const fraca = (): MarcaDesenhada => ({ alternativa: primeira, fracao: sorteador.entre(DUVIDA_DESENHADA_DE, DUVIDA_DESENHADA_ATE) })
  if (tipo === 0) return [{ alternativa: primeira, fracao: 1 }, { alternativa: outraAlternativa(primeira, sorteador), fracao: 1 }]
  if (tipo === 1) return [fraca()]
  if (tipo === 2) return [{ alternativa: primeira, fracao: 1 }, { alternativa: outraAlternativa(primeira, sorteador), fracao: sorteador.entre(DUVIDA_DESENHADA_DE, DUVIDA_DESENHADA_ATE) }]
  return [{ alternativa: primeira, fracao: sorteador.entre(RASURA_DESENHADA_DE, DUVIDA_DESENHADA_ATE), forma: 'rasura' }]
}

/** A deformação de uma foto: dentro do que o PRD pede (até 15° de giro, 20% de perspectiva, sombra e ruído), e sem o canto cortado. */
function deformacaoSorteada(sorteador: Sorteador): Deformacao {
  return {
    rotacaoGraus: sorteador.entre(-15, 15),
    perspectiva: sorteador.entre(0, 0.2),
    sombra: sorteador.proximo() < 0.5 ? sorteador.entre(0.1, 0.5) : 0,
    ruido: sorteador.entre(0, 10),
    desfoque: sorteador.proximo() < 0.5 ? 1 : 0,
    luz: sorteador.entre(0.8, 1),
  }
}

function codigoSorteado(sorteador: Sorteador): string {
  let codigo = ''
  for (let i = 0; i < TAMANHO_DO_CODIGO_DA_FOLHA; i += 1) codigo += ALFABETO_DO_CODIGO_DA_FOLHA[sorteador.inteiroEntre(0, ALFABETO_DO_CODIGO_DA_FOLHA.length - 1)]
  return codigo
}

/** A foto do conjunto na altura pedida, com a proporção de 3 por 4 da padrão (960 × 1280): `undefined` deixa o tamanho padrão do gerador. */
const tamanhoDaFoto = (altura: number | undefined): { larguraPx?: number; alturaPx?: number } => (altura === undefined ? {} : { larguraPx: Math.round((altura * 3) / 4), alturaPx: altura })

function folhaDoConjunto(indice: number, alturaDaFoto: number | undefined): FolhaDoConjunto {
  const sorteador = createSorteador(SEMENTE_DO_CONJUNTO + indice)
  const grupo = indice < FOLHAS_BOAS_DO_CONJUNTO ? 'boa' : 'duvida'
  const linhas = sorteador.inteiroEntre(8, 20)
  const marcas: QuestaoDesenhada[] = Array.from({ length: linhas }, () => questaoBoa(sorteador))
  const questoesDeDuvida: number[] = []
  if (grupo === 'duvida') {
    const quantas = sorteador.inteiroEntre(1, 3)
    for (let n = 0; n < quantas; n += 1) {
      const posicao = sorteador.inteiroEntre(0, linhas - 1)
      marcas[posicao] = questaoDeDuvida((indice + n) % 4, sorteador)
      if (!questoesDeDuvida.includes(posicao + 1)) questoesDeDuvida.push(posicao + 1)
    }
  }
  const pedido: PedidoDeFoto = { codigo: codigoSorteado(sorteador), marcas, deformacao: deformacaoSorteada(sorteador), seed: SEMENTE_DO_CONJUNTO + indice, ...tamanhoDaFoto(alturaDaFoto) }
  return { grupo, pedido, esperado: marcas.map(esperadoDaQuestao), questoesDeDuvida: questoesDeDuvida.sort((a, b) => a - b) }
}

/**
 * As 200 folhas do conjunto, sempre as mesmas: 120 boas (uma letra por questão, ou branco) e 80 com ao menos uma questão em dúvida. `alturaDaFoto` muda só o tamanho da
 * foto (a 19.0 as lê também a 3072, o `LADO_MAIOR_DO_BITMAP_PX` do produto): o desenho, as marcas e o esperado são os mesmos, e por isso o que uma folha pede não muda com a escala.
 */
export function conjuntoGerado(alturaDaFoto?: number): FolhaDoConjunto[] {
  return Array.from({ length: FOLHAS_BOAS_DO_CONJUNTO + FOLHAS_COM_DUVIDA_DO_CONJUNTO }, (_, indice) => folhaDoConjunto(indice, alturaDaFoto))
}
