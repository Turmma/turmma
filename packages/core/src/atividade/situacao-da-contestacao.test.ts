import type { SituacaoDaContestacao } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { situacaoDaContestacao, type ContestacaoLida } from './situacao-da-contestacao.js'

/** A `situacao` de uma contestação (correcao-e-atencao, 8.0; Tech Spec, seção 5.5; `cenarios.md` §1, RF3). Alternativas: A = 0, B = 1, C = 2, D = 3. */
describe('a situação da contestação', () => {
  const [A, B, C, D] = [0, 1, 2, 3]
  const casos: readonly (readonly [string, ContestacaoLida, SituacaoDaContestacao])[] = [
    ['aberta, com o gabarito em B', { estado: 'aberta', marcada: C, doLote: B, efetivo: B }, 'aberta'],
    // O estado manda na aberta: nem o gabarito que chegou ao que ele marcou a muda.
    ['aberta, com o lote e o efetivo em C', { estado: 'aberta', marcada: C, doLote: C, efetivo: C }, 'aberta'],
    ['aceita, B para C reaprovado', { estado: 'aceita', marcada: C, doLote: C, efetivo: C }, 'aceita_valendo'],
    ['aceita, B para C pendente, rejeitado ou com a função suspensa', { estado: 'aceita', marcada: C, doLote: B, efetivo: C }, 'aceita_esperando'],
    ['aceita, A para B aprovado e B para C pendente', { estado: 'aceita', marcada: C, doLote: B, efetivo: C }, 'aceita_esperando'],
    ['aceita, C para D pendente: nada novo antes da reaprovação', { estado: 'aceita', marcada: C, doLote: C, efetivo: D }, 'aceita_valendo'],
    ['aceita, C para D reaprovado', { estado: 'aceita', marcada: C, doLote: D, efetivo: D }, 'aceita_corrigida_de_novo'],
    ['aceita, C para B reaprovado, de volta ao que era', { estado: 'aceita', marcada: C, doLote: B, efetivo: B }, 'aceita_corrigida_de_novo'],
    ['aceita, A no lote e D no efetivo: em nenhum dos dois', { estado: 'aceita', marcada: C, doLote: A, efetivo: D }, 'aceita_corrigida_de_novo'],
    ['recusada, com o gabarito em B', { estado: 'recusada', marcada: C, doLote: B, efetivo: B }, 'recusada'],
    ['recusada, corrigida para C e ainda pendente', { estado: 'recusada', marcada: C, doLote: B, efetivo: C }, 'recusada'],
    ['recusada, corrigida para C e reaprovada', { estado: 'recusada', marcada: C, doLote: C, efetivo: C }, 'recusada_e_corrigida'],
    ['recusada, o lote em C e o efetivo já em D', { estado: 'recusada', marcada: C, doLote: C, efetivo: D }, 'recusada_e_corrigida'],
  ]

  it.each(casos)('%s', (_nome, contestacao, situacao) => {
    expect(situacaoDaContestacao(contestacao)).toBe(situacao)
  })
})
