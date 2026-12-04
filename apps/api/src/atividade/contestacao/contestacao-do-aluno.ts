import { situacaoDaContestacao } from '@educa/core'
import { contestacaoDoAlunoSchema, type ContestacaoDoAluno } from '@educa/shared'
import type { ContestacaoDoAlunoLida } from './contestacao.repository.js'

/**
 * A contestação como o **aluno** a recebe, no `POST …/contestacoes` e no `meu-diagnostico` (correcao-e-atencao, 7.0 e 8.0; Tech Spec, seções 4 e 5.5; D85): campo a campo, **sem quem decidiu**, com a `situacao` calculada aqui, no servidor, pela alternativa marcada contra o gabarito
 * do lote que ele lê (`doLote`) e o efetivo, os dois **da questão contestada**.
 */
export function contestacaoParaOAluno(lida: ContestacaoDoAlunoLida, doLote: number | undefined, efetivo: number | undefined): ContestacaoDoAluno {
  return contestacaoDoAlunoSchema.parse({
    questao: lida.questao,
    alternativa: lida.alternativa,
    estado: lida.estado,
    situacao: situacaoDaContestacao({ estado: lida.estado, marcada: lida.alternativa, doLote, efetivo }),
    justificativa: lida.justificativa,
    criadaEm: lida.criadaEm.toISOString(),
    decididaEm: lida.decididaEm?.toISOString() ?? null,
  })
}
