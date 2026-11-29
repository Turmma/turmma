import { describe, expect, it, vi } from 'vitest'
import { ALTERNATIVAS_POR_QUESTAO, InvariantException } from '@educa/shared'
import { ordemDaProvaSchema, type Sorteador } from '../minha-atividade/ordem-da-prova.js'
import { distribuirEmRodizio, embaralharLista, ordemOriginal, ordensDasVersoes, versoesDoPapel } from './distribuicao.js'

/** Um sorteador de sequência fixa (LCG): as sementes variam, e o resultado de cada uma é sempre o mesmo. */
function comSemente(semente: number): Sorteador {
  let estado = semente
  return (limite) => {
    estado = (estado * 1_664_525 + 1_013_904_223) % 4_294_967_296
    return Math.floor((estado / 4_294_967_296) * limite)
  }
}

const alunos = (quantos: number): string[] => Array.from({ length: quantos }, (_, indice) => `aluno-${String(indice)}`)
const contagens = (distribuido: readonly { versao: number }[], versoes: number): number[] => Array.from({ length: versoes }, (_, indice) => distribuido.filter((item) => item.versao === indice + 1).length)

describe('distribuirEmRodizio', () => {
  it('em turmas de 7, 30 e 45, com 1 a 4 versões, a versão com mais folhas passa a com menos por no máximo uma (as 12 combinações, 20 sementes cada)', () => {
    for (const turma of [7, 30, 45]) {
      for (const versoes of [1, 2, 3, 4]) {
        for (let semente = 1; semente <= 20; semente += 1) {
          const feito = contagens(distribuirEmRodizio(alunos(turma), versoes, comSemente(semente)), versoes)
          expect(Math.max(...feito) - Math.min(...feito), `${String(turma)} alunos, ${String(versoes)} versões, semente ${String(semente)}`).toBeLessThanOrEqual(1)
          expect(feito.reduce((soma, parte) => soma + parte, 0)).toBe(turma)
        }
      }
    }
  })

  it('4 versões e 30 alunos: 8, 8, 7, 7', () => {
    expect(contagens(distribuirEmRodizio(alunos(30), 4, comSemente(3)), 4)).toEqual([8, 8, 7, 7])
  })

  it('cada aluno aparece uma vez só, com uma versão de 1 a `versoes`', () => {
    const feito = distribuirEmRodizio(alunos(30), 3, comSemente(9))
    expect(feito.map((item) => item.alunoId).sort()).toEqual(alunos(30).sort())
    for (const item of feito) expect([1, 2, 3]).toContain(item.versao)
  })

  it('o sorteio decide quem fica com a versão a mais: sementes diferentes dão distribuições diferentes', () => {
    const quem = (semente: number) => distribuirEmRodizio(alunos(30), 4, comSemente(semente)).filter((item) => item.versao === 1).map((item) => item.alunoId).sort()
    expect(quem(1)).not.toEqual(quem(2))
  })

  it('um sorteador que sempre devolve 0 gira a lista: a ordem de entrada não decide sozinha, e a lista de entrada não é alterada', () => {
    const entrada = alunos(4)
    expect(distribuirEmRodizio(entrada, 2, () => 0)).toEqual([
      { alunoId: 'aluno-1', versao: 1 },
      { alunoId: 'aluno-2', versao: 2 },
      { alunoId: 'aluno-3', versao: 1 },
      { alunoId: 'aluno-0', versao: 2 },
    ])
    expect(entrada).toEqual(alunos(4))
  })

  it('sem aluno, nada a distribuir, e o sorteador nem é chamado', () => {
    const sortear = vi.fn(() => 0)
    expect(distribuirEmRodizio([], 3, sortear)).toEqual([])
    expect(sortear).not.toHaveBeenCalled()
  })
})

describe('versoesDoPapel', () => {
  it('a versão que falta no pedido do papel é defeito do código, e a que vem passa como está', () => {
    expect(() => versoesDoPapel(undefined)).toThrow(InvariantException)
    expect(versoesDoPapel(1)).toBe(1)
    expect(versoesDoPapel(4)).toBe(4)
  })
})

describe('embaralharLista', () => {
  it('é uma permutação da entrada', () => {
    expect([...embaralharLista(alunos(10), comSemente(5))].sort()).toEqual(alunos(10).sort())
  })

  it('o sorteador pode devolver o último índice: com ele sempre, ninguém muda de lugar (o limite do sorteio é a posição mais um)', () => {
    const limites: number[] = []
    const ultimo: Sorteador = (limite) => {
      limites.push(limite)
      return limite - 1
    }
    expect(embaralharLista(alunos(5), ultimo)).toEqual(alunos(5))
    expect(limites).toEqual([5, 4, 3, 2])
  })
})

describe('ordensDasVersoes', () => {
  it('sem embaralhar, toda versão é a ordem original e o sorteador não é chamado', () => {
    const sortear = vi.fn(() => 1)
    const ordens = ordensDasVersoes(2, 5, { questoes: false, alternativas: false }, sortear)
    expect(ordens).toEqual([
      { numero: 1, ordem: ordemOriginal(5) },
      { numero: 2, ordem: ordemOriginal(5) },
    ])
    expect(sortear).not.toHaveBeenCalled()
    expect(ordemOriginal(5)).toEqual({ questoes: [1, 2, 3, 4, 5], alternativas: Array.from({ length: 5 }, () => [0, 1, 2, 3]) })
  })

  it('com as duas coisas, cada versão guarda a sua ordem, no formato da tentativa, sorteada com a sequência dada', () => {
    const roteiro = [...Array<number>(4 + 5 * (ALTERNATIVAS_POR_QUESTAO - 1)).fill(0), 1, 1, 1, 1, ...Array<number>(5 * (ALTERNATIVAS_POR_QUESTAO - 1)).fill(1)]
    const ordens = ordensDasVersoes(2, 5, { questoes: true, alternativas: true }, () => roteiro.shift() ?? 0)
    expect(ordens.map((versao) => versao.numero)).toEqual([1, 2])
    expect(ordens[0]?.ordem.questoes).toEqual([2, 3, 4, 5, 1])
    expect(ordens[1]?.ordem.questoes).toEqual([1, 3, 4, 5, 2])
    expect(ordens[0]?.ordem.alternativas).not.toEqual(ordens[1]?.ordem.alternativas)
    for (const versao of ordens) expect(ordemDaProvaSchema.safeParse(versao.ordem).success).toBe(true)
  })

  it('só as questões: as alternativas ficam na ordem original; só as alternativas: as questões', () => {
    const [soQuestoes] = ordensDasVersoes(1, 4, { questoes: true, alternativas: false }, () => 0)
    expect(soQuestoes?.ordem.questoes).not.toEqual([1, 2, 3, 4])
    expect(soQuestoes?.ordem.alternativas).toEqual(ordemOriginal(4).alternativas)
    const [soAlternativas] = ordensDasVersoes(1, 4, { questoes: false, alternativas: true }, () => 0)
    expect(soAlternativas?.ordem.questoes).toEqual([1, 2, 3, 4])
    expect(soAlternativas?.ordem.alternativas).not.toEqual(ordemOriginal(4).alternativas)
  })
})
