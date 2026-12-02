import { z } from 'zod'
import { ALTERNATIVAS_POR_QUESTAO } from '../assistente/conteudo.js'
import { MAXIMO_DE_QUESTOES_POR_ATIVIDADE } from '../assistente/conversa.js'
import { TAMANHO_MAXIMO_DA_JUSTIFICATIVA, TAMANHO_MINIMO_DA_JUSTIFICATIVA } from '../assistente/entrega.js'

/**
 * A contestação de uma questão (correcao-e-atencao, 1.0; Tech Spec, seção 4 e 5.5 a 5.6; PRD, RF3 e RF4; LGPD, art. 20; D88): o aluno diz **qual alternativa acha
 * certa** (A a D, lista fechada: nenhum campo de texto do aluno), e o professor da turma a aceita, **corrigindo o gabarito**, ou a recusa com justificativa. Sem IA:
 * nada aqui vai ao Tutor, ao Analista, a prompt nem a indicador por aluno (regra 70, itens 4d e 7).
 *
 * Este arquivo não importa `prova.ts`: o `meu-diagnostico` de lá importa este (a contestação do aluno, dentro da questão).
 */

export const ESTADOS_DE_CONTESTACAO = ['aberta', 'aceita', 'recusada'] as const
export type EstadoDeContestacao = (typeof ESTADOS_DE_CONTESTACAO)[number]

/** Quantas vezes por minuto o mesmo aluno pode contestar (`rl:contestacao`, 429 acima): por aluno, nunca por IP, e a `JA_CONTESTADA` também conta (regra 80, item 1). */
export const LIMITE_DA_CONTESTACAO_POR_MINUTO = 30

/** A turma de 35 alunos contestando as 20 questões: o teto da lista do professor, que não tem página (Tech Spec, seção 4). */
export const MAXIMO_DE_CONTESTACOES_POR_APLICACAO = 35 * MAXIMO_DE_QUESTOES_POR_ATIVIDADE

/** O número da questão (a partir de 1) e o índice da alternativa (0 a 3), **sem coerção**: o corpo é JSON, e texto no lugar de número é `ENTRADA_INVALIDA`. */
export const questaoContestadaSchema = z.number().int().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)
export const alternativaContestadaSchema = z.number().int().min(0).max(ALTERNATIVAS_POR_QUESTAO - 1)

/**
 * Corpo de `POST /v1/atividades-aplicadas/:id/contestacoes`: a questão e a alternativa que o aluno acha certa. **Estrito**: chave a mais, em particular texto livre, é
 * `ENTRADA_INVALIDA`. Marcar a alternativa que já é o gabarito do lote responde `ENTRADA_INVALIDA` (depois do alcance), e a segunda contestação da mesma questão, `JA_CONTESTADA`.
 */
export const contestarQuestaoRequestSchema = z.strictObject({ questao: questaoContestadaSchema, alternativa: alternativaContestadaSchema })
export type ContestarQuestaoRequest = z.infer<typeof contestarQuestaoRequestSchema>

/**
 * Corpo de `POST /v1/contestacoes/:id/recusar`: a justificativa, de 8 a 500 caracteres (os mesmos limites da rejeição da entrega). É texto do professor ao aluno **sobre a
 * questão**, e a tela avisa para não escrever sobre a pessoa: nunca vai a log nem a auditoria (`docs/lgpd.md`).
 */
export const recusarContestacaoRequestSchema = z.strictObject({ justificativa: z.string().trim().min(TAMANHO_MINIMO_DA_JUSTIFICATIVA).max(TAMANHO_MAXIMO_DA_JUSTIFICATIVA) })
export type RecusarContestacaoRequest = z.infer<typeof recusarContestacaoRequestSchema>

/**
 * Como a contestação está **para o aluno**, calculada na leitura pela alternativa que ele marcou contra o gabarito do lote vigente e o efetivo (Tech Spec, seção 5.5), e não pelo
 * estado nem pela data. A tela escolhe a frase só por este valor, um texto por valor:
 * - `aberta`: ainda sem resposta;
 * - `aceita_valendo`: aceita, e o lote vigente já está no gabarito que o aluno marcou;
 * - `aceita_esperando`: aceita, o efetivo é o que ele marcou, mas o lote vigente ainda não (a nova correção espera aprovação);
 * - `aceita_corrigida_de_novo`: aceita, e depois o gabarito foi corrigido para outra alternativa;
 * - `recusada`: recusada, e o gabarito continua sem a alternativa dele;
 * - `recusada_e_corrigida`: recusada, e depois o lote vigente passou a ter a alternativa que ele marcou.
 */
export const SITUACOES_DA_CONTESTACAO = ['aberta', 'aceita_valendo', 'aceita_esperando', 'aceita_corrigida_de_novo', 'recusada', 'recusada_e_corrigida'] as const
export type SituacaoDaContestacao = (typeof SITUACOES_DA_CONTESTACAO)[number]

/**
 * A contestação como o **aluno** a lê, e como `POST …/contestacoes` a devolve (201): a questão, a alternativa, o estado, a situação, as datas e, na recusada, a justificativa.
 * **Sem quem decidiu** (D85): o aluno lê o que foi decidido, não quem decidiu.
 */
export const contestacaoDoAlunoSchema = z.strictObject({
  questao: questaoContestadaSchema,
  alternativa: alternativaContestadaSchema,
  estado: z.enum(ESTADOS_DE_CONTESTACAO),
  situacao: z.enum(SITUACOES_DA_CONTESTACAO),
  justificativa: z.string().min(1).nullable(),
  criadaEm: z.iso.datetime(),
  decididaEm: z.iso.datetime().nullable(),
})
export type ContestacaoDoAluno = z.infer<typeof contestacaoDoAlunoSchema>

/** A contestação como o **professor da turma** a lê: com o nome do aluno (só ele o recebe, D34) e sem quem decidiu. */
export const contestacaoDoProfessorSchema = z.strictObject({
  id: z.uuid(),
  aluno: z.strictObject({ id: z.uuid(), nome: z.string().min(1) }),
  questao: questaoContestadaSchema,
  alternativa: alternativaContestadaSchema,
  estado: z.enum(ESTADOS_DE_CONTESTACAO),
  justificativa: z.string().min(1).nullable(),
  criadaEm: z.iso.datetime(),
  decididaEm: z.iso.datetime().nullable(),
})
export type ContestacaoDoProfessor = z.infer<typeof contestacaoDoProfessorSchema>

/** Resposta de `POST /v1/contestacoes/:id/recusar`: a contestação, já `recusada`. A que já tinha decisão responde `CONTESTACAO_JA_DECIDIDA`. */
export const contestacaoRecusadaResponseSchema = contestacaoDoProfessorSchema
export type ContestacaoRecusadaResponse = ContestacaoDoProfessor

/** Resposta de `GET /v1/atividades-aplicadas/:id/contestacoes`: as da aplicação, de até 35 alunos por 20 questões, **sem página**. Só as da turma do professor. */
export const listaDeContestacoesResponseSchema = z.strictObject({
  atividadeAplicadaId: z.uuid(),
  contestacoes: z.array(contestacaoDoProfessorSchema).max(MAXIMO_DE_CONTESTACOES_POR_APLICACAO),
})
export type ListaDeContestacoesResponse = z.infer<typeof listaDeContestacoesResponseSchema>

/** As contestações abertas de uma questão, só a contagem: é o que o lote e a lista da turma mostram, sem aluno. */
export const abertasDaQuestaoSchema = z.strictObject({ questao: questaoContestadaSchema, abertas: z.number().int().positive() })
export type AbertasDaQuestao = z.infer<typeof abertasDaQuestaoSchema>
