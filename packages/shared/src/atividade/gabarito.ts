import { z } from 'zod'
import { MAXIMO_DE_QUESTOES_POR_ATIVIDADE } from '../assistente/conversa.js'
import { ESTADOS_DE_ENTREGA } from '../assistente/entrega.js'
import { alternativaContestadaSchema, questaoContestadaSchema } from './contestacao.js'

/**
 * Corrigir o gabarito depois da aprovação (correcao-e-atencao, 1.0; Tech Spec, seção 3, 4 e 5.1; PRD, RF2; D56): `GET` e `POST /v1/atividades-aplicadas/:id/gabarito`. O gabarito corrigido é um
 * registro à parte, por questão do artefato **original**: o do modelo fica, e o **efetivo** é o último registro da questão, valendo para o original e para as adaptadas. Corrigir é ato de uma pessoa
 * e a recorreção **nasce pendente**: nada aqui é nota, e nada vai ao aluno antes da nova aprovação (regra 70, itens 1 e 3). Sem IA.
 */

/**
 * Corpo de `POST …/gabarito`: a questão e a nova alternativa certa. **Estrito.** Questão fora da atividade responde `ENTRADA_INVALIDA` (só depois do alcance, regra 10, item 6), e a
 * alternativa que já é a efetiva, `GABARITO_JA_E_ESTE`.
 */
export const corrigirGabaritoRequestSchema = z.strictObject({ questao: questaoContestadaSchema, alternativa: alternativaContestadaSchema })
export type CorrigirGabaritoRequest = z.infer<typeof corrigirGabaritoRequestSchema>

/** O que a correção fez em cada aplicação do artefato: o lote foi recorrigido, a correção espera a função voltar (a função está suspensa na escola), ou a aplicação encerrada não tem lote (ninguém abriu a prova). */
export const RESULTADOS_DA_RECORRECAO = ['recorrigida', 'esperando_a_funcao', 'sem_lote'] as const
export type ResultadoDaRecorrecao = (typeof RESULTADOS_DA_RECORRECAO)[number]

/**
 * Resposta de `POST …/gabarito`: **por aplicação** do artefato (a original, as adaptadas e a segunda chamada, em qualquer turma da escola): só a turma e o que aconteceu. A aplicação ainda
 * aberta entra como `sem_lote` e encerra já no gabarito efetivo. Nenhum nome de professor de outra turma, nenhum aluno.
 */
export const gabaritoCorrigidoResponseSchema = z.strictObject({
  questao: questaoContestadaSchema,
  alternativa: alternativaContestadaSchema,
  aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.uuid(), resultado: z.enum(RESULTADOS_DA_RECORRECAO) })).min(1),
  /** Quantas contestações abertas, que marcavam a alternativa nova, esta correção aceitou (as de outra alternativa seguem abertas). Só a contagem. */
  contestacoesAceitas: z.number().int().nonnegative(),
})
export type GabaritoCorrigidoResponse = z.infer<typeof gabaritoCorrigidoResponseSchema>

/** Uma correção do gabarito, como a tela a lista: de qual alternativa para qual, quem corrigiu (nulo se saiu da escola) e quando. */
export const correcaoDoGabaritoSchema = z.strictObject({
  anterior: alternativaContestadaSchema,
  alternativa: alternativaContestadaSchema,
  corrigidoPor: z.strictObject({ nome: z.string().min(1) }).nullable(),
  corrigidoEm: z.iso.datetime(),
})
export type CorrecaoDoGabarito = z.infer<typeof correcaoDoGabaritoSchema>

/**
 * Resposta de `GET …/gabarito`, só para o professor da turma, **por questão**: o gabarito do artefato, o efetivo, as correções (quem e quando) e as contestações abertas, em contagem por
 * alternativa que o aluno marcou (a tela do diálogo diz quantas serão aceitas e quantas ficam abertas). **Por aplicação** do artefato, **só** a turma (id e nome, para a tela listá-las antes de confirmar) e o estado do lote. As abertas das turmas
 * **sem vínculo dele** vêm só como contagem por turma: sem aluno, sem questão e sem alternativa.
 */
export const gabaritoLidoResponseSchema = z.strictObject({
  atividadeAplicadaId: z.uuid(),
  questoes: z
    .array(
      z.strictObject({
        numero: questaoContestadaSchema,
        gabaritoDoArtefato: alternativaContestadaSchema,
        gabaritoEfetivo: alternativaContestadaSchema,
        correcoes: z.array(correcaoDoGabaritoSchema),
        abertas: z.array(z.strictObject({ alternativa: alternativaContestadaSchema, quantidade: z.number().int().positive() })),
      }),
    )
    .min(1)
    .max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
  aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.uuid(), turmaNome: z.string().min(1), estadoDoLote: z.enum(ESTADOS_DE_ENTREGA).nullable() })).min(1),
  abertasDeOutrasTurmas: z.array(z.strictObject({ turmaId: z.uuid(), abertas: z.number().int().positive() })),
})
export type GabaritoLidoResponse = z.infer<typeof gabaritoLidoResponseSchema>
