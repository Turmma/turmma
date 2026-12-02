import type { QuestaoObjetiva } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { comOGabarito, gabaritoDesatualizado, gabaritoDoArtefato, gabaritoDoLote, gabaritoEfetivo, mesmoGabarito } from './gabarito.js'

const DO_ARTEFATO = [0, 1, 2, 3, 0]

function questao(gabarito: number): QuestaoObjetiva {
  return {
    enunciado: 'Enunciado sintético',
    alternativas: ['a', 'b', 'c', 'd'],
    gabarito,
    habilidade: null,
    citacao: { materialId: '018f4e2a-7b1c-7d3e-9a4b-0123456789ab', pagina: 1, trecho: 'trecho' },
    explicacao: 'explicação',
  }
}

describe('o gabarito efetivo (Tech Spec, seção 5.2)', () => {
  it('sem nenhuma correção é o do artefato', () => {
    expect(gabaritoEfetivo(DO_ARTEFATO, [])).toEqual(DO_ARTEFATO)
  })

  it('o último registro de cada questão vale: B → C e depois C → D deixa D, e as outras questões ficam como estavam', () => {
    const registros = [
      { questao: 2, alternativa: 2 },
      { questao: 5, alternativa: 1 },
      { questao: 2, alternativa: 3 },
    ]
    expect(gabaritoEfetivo(DO_ARTEFATO, registros)).toEqual([0, 3, 2, 3, 1])
  })

  it('o primeiro registro não vence o segundo, e a ordem da lista é a da correção (a mais antiga primeiro)', () => {
    expect(gabaritoEfetivo(DO_ARTEFATO, [{ questao: 1, alternativa: 3 }, { questao: 1, alternativa: 2 }])[0]).toBe(2)
    expect(gabaritoEfetivo(DO_ARTEFATO, [{ questao: 1, alternativa: 2 }, { questao: 1, alternativa: 3 }])[0]).toBe(3)
  })

  it('registro de uma questão que a atividade não tem não muda nada, e o resultado tem o tamanho do artefato', () => {
    expect(gabaritoEfetivo(DO_ARTEFATO, [{ questao: 9, alternativa: 3 }])).toEqual(DO_ARTEFATO)
    expect(gabaritoEfetivo([2, 2], [{ questao: 2, alternativa: 0 }])).toEqual([2, 0])
  })
})

describe('o gabarito do lote', () => {
  it('o lote de antes da F6d (nulo) lê o do artefato; o lote novo lê o que gravou, mesmo diferente do artefato', () => {
    expect(gabaritoDoLote(null, DO_ARTEFATO)).toEqual(DO_ARTEFATO)
    expect(gabaritoDoLote([0, 2, 2, 3, 0], DO_ARTEFATO)).toEqual([0, 2, 2, 3, 0])
  })

  it('duas leituras são o mesmo gabarito só com o mesmo tamanho e a mesma alternativa em cada questão', () => {
    expect(mesmoGabarito([0, 1], [0, 1])).toBe(true)
    expect(mesmoGabarito([0, 1], [0, 2])).toBe(false)
    expect(mesmoGabarito([0, 1], [0, 1, 2])).toBe(false)
    expect(mesmoGabarito([0, 1, 2], [0, 1])).toBe(false)
  })

  it('as questões saem com o gabarito dado no lugar do que o modelo escreveu, sem mexer no resto', () => {
    const questoes = DO_ARTEFATO.map(questao)
    const trocadas = comOGabarito(questoes, [0, 2, 2, 3, 0])
    expect(gabaritoDoArtefato(trocadas)).toEqual([0, 2, 2, 3, 0])
    expect(trocadas[1]).toEqual({ ...questoes[1], gabarito: 2 })
    expect(gabaritoDoArtefato(questoes)).toEqual(DO_ARTEFATO)
  })
})

describe('gabaritoDesatualizado: o lote vigente fora do efetivo', () => {
  const registros = [{ questao: 2, alternativa: 2 }]

  it('o pendente e o aprovado no gabarito antigo, com o efetivo diferente, estão desatualizados', () => {
    expect(gabaritoDesatualizado('aprovada', DO_ARTEFATO, DO_ARTEFATO, registros)).toBe(true)
    expect(gabaritoDesatualizado('pendente', [...DO_ARTEFATO], DO_ARTEFATO, registros)).toBe(true)
  })

  it('o lote no gabarito efetivo não está, e o de antes da F6d (nulo) lê o do artefato', () => {
    expect(gabaritoDesatualizado('aprovada', [0, 2, 2, 3, 0], DO_ARTEFATO, registros)).toBe(false)
    expect(gabaritoDesatualizado('aprovada', null, DO_ARTEFATO, [])).toBe(false)
    expect(gabaritoDesatualizado('aprovada', null, DO_ARTEFATO, registros)).toBe(true)
  })

  it('o rejeitado, o substituído e a aplicação sem lote não são vigentes: nunca estão desatualizados', () => {
    for (const estado of ['rejeitada', 'substituida', null] as const) expect(gabaritoDesatualizado(estado, DO_ARTEFATO, DO_ARTEFATO, registros)).toBe(false)
  })
})
