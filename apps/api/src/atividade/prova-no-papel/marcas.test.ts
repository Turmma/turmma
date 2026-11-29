import { ErrorCode, InvariantException, type MarcaDaFolha } from '@educa/shared'
import { DomainException } from '@educa/core'
import { describe, expect, it } from 'vitest'
import type { OrdemDaProva } from '../minha-atividade/ordem-da-prova.js'
import { mesmasMarcas, paraANumeracaoOriginal, paraAPosicaoDoCaderno, type MarcaNaPosicao } from './marcas.js'

/**
 * As marcas entre a posição do caderno e a numeração original (prova-no-papel, 5.0; RF15; Tech Spec §3 e §5, passo 5). Sem banco: a ordem é a do `versao_da_prova`, no formato de `tentativa.ordem`.
 *
 * A ordem de teste muda **as duas coisas ao mesmo tempo**, a questão e a alternativa: a posição 1 é a questão 3, cuja letra A é a alternativa original 3. A das alternativas da questão 1 é um ciclo de quatro, que não é a própria inversa:
 * converter só a questão, só a alternativa, ou no sentido contrário, dá outra resposta em alguma posição.
 */
describe('as marcas da folha, da posição do caderno à numeração original', () => {
  const ORDEM: OrdemDaProva = {
    questoes: [3, 1, 2],
    alternativas: [
      [1, 2, 3, 0],
      [2, 3, 0, 1],
      [3, 2, 1, 0],
    ],
  }
  /** A mesma ordem das questões, com as alternativas na ordem original: o que muda é só a questão. */
  const SO_AS_QUESTOES: OrdemDaProva = { questoes: [3, 1, 2], alternativas: [[0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3]] }
  /** A ordem original das questões, com as alternativas embaralhadas: o que muda é só a letra. */
  const SO_AS_ALTERNATIVAS: OrdemDaProva = { questoes: [1, 2, 3], alternativas: ORDEM.alternativas }

  const marcas = (...letras: MarcaDaFolha[]): MarcaNaPosicao[] => letras.map((marca, indice) => ({ posicao: indice + 1, marca, conferida: false }))
  const sem = (lista: readonly { readonly conferida: boolean }[]) => lista.map(({ conferida: _conferida, ...resto }) => resto)

  describe('paraANumeracaoOriginal', () => {
    it('a posição vira a questão original e a letra vira a alternativa original, cada uma pela sua conta', () => {
      // Posição 1 = questão 3 (alternativas [3,2,1,0]): A é a 3. Posição 2 = questão 1 ([1,2,3,0]): D é a 0. Posição 3 = questão 2 ([2,3,0,1]): C é a 0. A lista sai na ordem das posições.
      expect(sem(paraANumeracaoOriginal(marcas('A', 'D', 'C'), ORDEM))).toEqual([
        { questao: 3, alternativa: 3, anulada: false },
        { questao: 1, alternativa: 0, anulada: false },
        { questao: 2, alternativa: 0, anulada: false },
      ])
    })

    it('só as questões embaralhadas: a letra segue igual e a questão muda; só as alternativas: a questão segue igual e a letra muda', () => {
      expect(sem(paraANumeracaoOriginal(marcas('B', 'B', 'B'), SO_AS_QUESTOES))).toEqual([
        { questao: 3, alternativa: 1, anulada: false },
        { questao: 1, alternativa: 1, anulada: false },
        { questao: 2, alternativa: 1, anulada: false },
      ])
      // As posições 1, 2 e 3 são as questões 1, 2 e 3: a letra B é a segunda de cada lista (2, 3 e 2).
      expect(sem(paraANumeracaoOriginal(marcas('B', 'B', 'B'), SO_AS_ALTERNATIVAS))).toEqual([
        { questao: 1, alternativa: 2, anulada: false },
        { questao: 2, alternativa: 3, anulada: false },
        { questao: 3, alternativa: 2, anulada: false },
      ])
    })

    it('a lista sai na ordem das posições, mesmo com o corpo fora de ordem', () => {
      const fora: MarcaNaPosicao[] = [
        { posicao: 3, marca: 'C', conferida: false },
        { posicao: 1, marca: 'A', conferida: false },
        { posicao: 2, marca: 'D', conferida: false },
      ]
      // A posição 1 é a questão 3, a 2 é a 1 e a 3 é a 2: a ordem é a das posições, e não a das questões.
      expect(paraANumeracaoOriginal(fora, ORDEM).map((resposta) => resposta.questao)).toEqual([3, 1, 2])
    })

    it('branco e anulada não têm alternativa; só a anulada leva `anulada`', () => {
      expect(sem(paraANumeracaoOriginal(marcas('branco', 'anulada', 'A'), ORDEM))).toEqual([
        { questao: 3, alternativa: null, anulada: false },
        { questao: 1, alternativa: null, anulada: true },
        { questao: 2, alternativa: 2, anulada: false },
      ])
    })

    it('a conferência da marca acompanha a resposta, e a marca sem `conferida` (o lançamento à mão) não é conferida', () => {
      const lidas: MarcaNaPosicao[] = [
        { posicao: 1, marca: 'A', conferida: true },
        { posicao: 2, marca: 'branco', conferida: false },
        { posicao: 3, marca: 'anulada', conferida: true },
      ]
      expect(paraANumeracaoOriginal(lidas, ORDEM).map((resposta) => [resposta.questao, resposta.conferida])).toEqual([
        [3, true],
        [1, false],
        [2, true],
      ])
      expect(paraANumeracaoOriginal([{ posicao: 1, marca: 'A' }], ORDEM).map((resposta) => resposta.conferida)).toEqual([false])
    })

    it('a posição que a prova não tem é `ENTRADA_INVALIDA`: a última posição passa, a seguinte não, e a zero também não', () => {
      expect(paraANumeracaoOriginal([{ posicao: 3, marca: 'A', conferida: false }], ORDEM)).toHaveLength(1)
      for (const posicao of [4, 20, 0]) {
        const erro = (() => {
          try {
            paraANumeracaoOriginal([{ posicao, marca: 'A', conferida: false }], ORDEM)
          } catch (e) {
            return e
          }
        })()
        expect([posicao, erro instanceof DomainException && erro.codigo]).toEqual([posicao, ErrorCode.ENTRADA_INVALIDA])
      }
    })

    it('uma ordem sem as alternativas da questão é defeito dos dados, e não entrada do professor', () => {
      expect(() => paraANumeracaoOriginal([{ posicao: 1, marca: 'A', conferida: false }], { questoes: [1], alternativas: [] })).toThrow(InvariantException)
      // E no caminho de volta: a questão gravada tem de ter as alternativas na ordem, senão a letra é `A` por engano.
      expect(() => paraAPosicaoDoCaderno([{ questao: 1, alternativa: 0, anulada: false }], { questoes: [1], alternativas: [] })).toThrow(InvariantException)
    })
  })

  describe('paraAPosicaoDoCaderno', () => {
    it('o caminho de volta: o que `paraANumeracaoOriginal` gravou volta às mesmas marcas, em cada posição e em cada letra, nas três ordens', () => {
      for (const ordem of [ORDEM, SO_AS_QUESTOES, SO_AS_ALTERNATIVAS]) {
        for (const letra of ['A', 'B', 'C', 'D'] as const) {
          const idas = marcas(letra, letra, letra)
          expect(paraAPosicaoDoCaderno(paraANumeracaoOriginal(idas, ordem), ordem)).toEqual(idas.map(({ posicao, marca }) => ({ posicao, marca })))
        }
      }
      const variadas = marcas('D', 'branco', 'anulada')
      expect(paraAPosicaoDoCaderno(paraANumeracaoOriginal(variadas, ORDEM), ORDEM)).toEqual(variadas.map(({ posicao, marca }) => ({ posicao, marca })))
    })

    it('a posição é a do caderno, e não a numeração original: a questão 1 gravada aparece na posição 2', () => {
      expect(paraAPosicaoDoCaderno([{ questao: 1, alternativa: 0, anulada: false }], ORDEM)).toEqual([{ posicao: 2, marca: 'D' }])
    })

    it('a anulada ganha da ausência de alternativa, o branco é a ausência sem anulada, e a lista sai na ordem das posições', () => {
      expect(
        paraAPosicaoDoCaderno(
          [
            { questao: 2, alternativa: null, anulada: true },
            { questao: 1, alternativa: null, anulada: false },
            { questao: 3, alternativa: 3, anulada: false },
          ],
          ORDEM,
        ),
      ).toEqual([
        { posicao: 1, marca: 'A' },
        { posicao: 2, marca: 'branco' },
        { posicao: 3, marca: 'anulada' },
      ])
    })

    it('a linha de uma questão que a versão não tem, ou com uma alternativa que ela não tem, é defeito dos dados', () => {
      expect(() => paraAPosicaoDoCaderno([{ questao: 9, alternativa: 0, anulada: false }], ORDEM)).toThrow(InvariantException)
      // A anulada e o branco não têm alternativa que denuncie a questão: só a posição que não existe a denuncia.
      expect(() => paraAPosicaoDoCaderno([{ questao: 9, alternativa: null, anulada: true }], ORDEM)).toThrow(InvariantException)
      expect(() => paraAPosicaoDoCaderno([{ questao: 9, alternativa: null, anulada: false }], ORDEM)).toThrow(InvariantException)
      expect(() => paraAPosicaoDoCaderno([{ questao: 1, alternativa: 7, anulada: false }], ORDEM)).toThrow(InvariantException)
    })
  })

  describe('mesmasMarcas', () => {
    const base = marcas('A', 'branco', 'anulada')

    it('as mesmas posições e as mesmas marcas são as mesmas, na ordem que vierem, e `conferida` não conta', () => {
      expect(mesmasMarcas(base, base)).toBe(true)
      expect(mesmasMarcas(base, [...base].reverse())).toBe(true)
      expect(mesmasMarcas(base, base.map((marca) => ({ ...marca, conferida: !marca.conferida })))).toBe(true)
      expect(mesmasMarcas(base, base.map(({ posicao, marca }) => ({ posicao, marca })))).toBe(true)
    })

    it('uma letra diferente, uma posição diferente, e branco no lugar de anulada, são outras marcas', () => {
      expect(mesmasMarcas(base, marcas('B', 'branco', 'anulada'))).toBe(false)
      expect(mesmasMarcas(base, marcas('A', 'anulada', 'branco'))).toBe(false)
      expect(mesmasMarcas(base, [{ posicao: 1, marca: 'A' }, { posicao: 2, marca: 'branco' }, { posicao: 4, marca: 'anulada' }])).toBe(false)
    })

    it('uma marca a mais ou a menos são outras marcas, mesmo que as que existem batam', () => {
      expect(mesmasMarcas(base, base.slice(0, 2))).toBe(false)
      expect(mesmasMarcas(base.slice(0, 2), base)).toBe(false)
      expect(mesmasMarcas([], [])).toBe(true)
    })
  })
})
