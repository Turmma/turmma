import { z } from 'zod'
import { habilidadeSchema } from '../assistente/conteudo.js'
import { alternativaContestadaSchema, questaoContestadaSchema, SITUACOES_DA_CONTESTACAO } from './contestacao.js'
import { acertoPorHabilidadeSchema } from './prova.js'

/**
 * "Atenção na turma" (atencao-na-turma, 1.0; Tech Spec, seções 1, 4 e 5; D88): os contratos das três leituras do professor da turma, as rotas da seção 4: `GET /v1/turmas/:id/atencao`, a ficha
 * (`GET /v1/turmas/:id/alunos/:alunoId/ficha`) e `GET /v1/turmas/:id/evolucao`. Só contagem e entrega: não há nota, média, posição, cor, texto sobre aluno nem nada do Tutor (regra 70, itens 2 e 7).
 * Todo objeto daqui é **estrito**: campo a mais não passa.
 *
 * **A atividade** é a unidade (Tech Spec, seção 1): o artefato original aplicado à turma, juntando as versões adaptadas e as segundas chamadas. O `id` e o `atividadeId` daqui são o dela.
 */

/** A D88: o motivo de habilidade só existe com pelo menos tantas atividades **e** tantas questões dela. */
export const MINIMO_DE_ATIVIDADES_NA_HABILIDADE = 2
export const MINIMO_DE_QUESTOES_NA_HABILIDADE = 4

/** O piso da tela projetada em sala (D88; PRD, RF4): contagem de alunos abaixo dele, e maior que zero, sai como "menos de 3". */
export const PISO_DA_TELA_PROJETADA = 3

/** Os tetos da seção 4 da Tech Spec: alunos em `/atencao`; habilidades na ficha e em `/evolucao`; atividades em cada habilidade e em `entregas[]`; contestações na ficha. */
export const MAXIMO_DE_ALUNOS_NA_ATENCAO = 200
export const MAXIMO_DE_HABILIDADES_NA_ATENCAO = 60
export const MAXIMO_DE_ATIVIDADES_NA_ATENCAO = 200
export const MAXIMO_DE_CONTESTACOES_NA_FICHA = 700

/** Uma contagem de alunos que pode ir à tela projetada: zero, três ou mais, ou `'menos_de_3'`. O 1 e o 2 não têm como ser escritos. */
export const contagemProjetadaSchema = z.union([z.literal(0), z.number().int().min(PISO_DA_TELA_PROJETADA), z.literal('menos_de_3')])
export type ContagemProjetada = z.infer<typeof contagemProjetadaSchema>

/** A contagem de alunos como ela pode ser projetada. Mora no `shared` porque a API e a tela precisam da mesma regra (Tech Spec, seção 2). */
export function pisoDeTres(alunos: number): ContagemProjetada {
  if (alunos === 0) return 0
  return alunos < PISO_DA_TELA_PROJETADA ? 'menos_de_3' : alunos
}

const tituloSchema = z.string().min(1)
const acertosSchema = z.number().int().nonnegative()
const totalSchema = z.number().int().min(1)

/** Por que o aluno está em atenção. São só dois tipos (D88): abaixo da metade numa habilidade, ou uma atividade devida que ele não enviou. A tela escreve a frase. */
export const motivoDeAtencaoSchema = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('abaixo_da_metade'), habilidade: habilidadeSchema, acertos: acertosSchema, total: totalSchema, atividades: z.number().int().min(1) }),
  z.strictObject({ tipo: z.literal('nao_enviou'), atividadeId: z.uuid(), titulo: tituloSchema, encerradaEm: z.iso.datetime() }),
])
export type MotivoDeAtencao = z.infer<typeof motivoDeAtencaoSchema>

/** Um aluno em "Precisam de atenção": só quem tem ao menos um motivo entra na lista. */
export const alunoEmAtencaoSchema = z.strictObject({ alunoId: z.uuid(), nome: z.string().min(1), motivos: z.array(motivoDeAtencaoSchema).min(1) })
export type AlunoEmAtencao = z.infer<typeof alunoEmAtencaoSchema>

/** Resposta de `GET /v1/turmas/:id/atencao`. */
export const atencaoDaTurmaResponseSchema = z.strictObject({ alunos: z.array(alunoEmAtencaoSchema).max(MAXIMO_DE_ALUNOS_NA_ATENCAO), truncada: z.boolean() })
export type AtencaoDaTurmaResponse = z.infer<typeof atencaoDaTurmaResponseSchema>

/** O acerto do aluno numa atividade, dentro de uma habilidade. */
export const atividadeNaHabilidadeSchema = z.strictObject({ id: z.uuid(), titulo: tituloSchema, data: z.iso.datetime(), acertos: acertosSchema, total: totalSchema })

/** O acerto do aluno numa habilidade, atividade a atividade. `habilidade: null` é a linha das questões sem habilidade, como no desempenho. */
export const habilidadeNaFichaSchema = z.strictObject({ ...acertoPorHabilidadeSchema.shape, atividades: z.array(atividadeNaHabilidadeSchema).max(MAXIMO_DE_ATIVIDADES_NA_ATENCAO) })

/** Como está a entrega de uma atividade na ficha: o aluno enviou; não enviou uma atividade que já é devida; ou ela ainda não é devida. */
export const SITUACOES_DA_ENTREGA_NA_FICHA = ['enviou', 'nao_enviou', 'aberta'] as const
export type SituacaoDaEntregaNaFicha = (typeof SITUACOES_DA_ENTREGA_NA_FICHA)[number]

/** A correção da entrega: aprovada, ou esperando o professor. `null` no campo é "nenhuma". */
export const CORRECOES_DA_ENTREGA_NA_FICHA = ['aprovada', 'esperando_voce'] as const
export type CorrecaoDaEntregaNaFicha = (typeof CORRECOES_DA_ENTREGA_NA_FICHA)[number]

/** Uma atividade na lista do que o aluno enviou. `enviadaEm` é nula sem envio e também no envio que não tem hora do aluno (o encerramento e o papel). */
export const entregaNaFichaSchema = z.strictObject({
  atividadeId: z.uuid(),
  titulo: tituloSchema,
  data: z.iso.datetime(),
  situacao: z.enum(SITUACOES_DA_ENTREGA_NA_FICHA),
  enviadaEm: z.iso.datetime().nullable(),
  correcao: z.enum(CORRECOES_DA_ENTREGA_NA_FICHA).nullable(),
})
export type EntregaNaFicha = z.infer<typeof entregaNaFichaSchema>

/** Uma contestação do aluno na ficha: sem a justificativa da recusa e sem quem decidiu. */
export const contestacaoNaFichaSchema = z.strictObject({
  atividadeId: z.uuid(),
  titulo: tituloSchema,
  questao: questaoContestadaSchema,
  alternativa: alternativaContestadaSchema,
  situacao: z.enum(SITUACOES_DA_CONTESTACAO),
  criadaEm: z.iso.datetime(),
  decididaEm: z.iso.datetime().nullable(),
})
export type ContestacaoNaFicha = z.infer<typeof contestacaoNaFichaSchema>

/** Resposta de `GET /v1/turmas/:id/alunos/:alunoId/ficha`. `desde` é o início do vínculo do aluno na turma, e é nulo para quem saiu dela. */
export const fichaDoAlunoResponseSchema = z.strictObject({
  aluno: z.strictObject({ id: z.uuid(), nome: z.string().min(1) }),
  saiuDaTurma: z.boolean(),
  desde: z.iso.datetime().nullable(),
  porHabilidade: z.array(habilidadeNaFichaSchema).max(MAXIMO_DE_HABILIDADES_NA_ATENCAO),
  entregas: z.array(entregaNaFichaSchema).max(MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
  motivos: z.array(motivoDeAtencaoSchema),
  contestacoes: z.array(contestacaoNaFichaSchema).max(MAXIMO_DE_CONTESTACOES_NA_FICHA),
  truncada: z.boolean(),
})
export type FichaDoAlunoResponse = z.infer<typeof fichaDoAlunoResponseSchema>

/** Um ponto da evolução da turma: uma atividade. `acertos` e `total` são opcionais: o ponto com menos de 3 corrigidos sai sem eles. */
export const pontoDaEvolucaoSchema = z.strictObject({
  id: z.uuid(),
  titulo: tituloSchema,
  data: z.iso.datetime(),
  alunosCorrigidos: contagemProjetadaSchema,
  acertos: acertosSchema.optional(),
  total: totalSchema.optional(),
})
export type PontoDaEvolucao = z.infer<typeof pontoDaEvolucaoSchema>

/**
 * Uma habilidade da turma em `/evolucao`. `habilidade: null` são as questões sem habilidade, e a linha delas não leva `alunosAbaixoDaMetade`. `acertos` e
 * `total` faltam quando nenhum ponto pode entrar na soma.
 */
export const habilidadeNaEvolucaoSchema = z.strictObject({
  habilidade: habilidadeSchema.nullable(),
  alunosCorrigidos: contagemProjetadaSchema,
  alunosAbaixoDaMetade: contagemProjetadaSchema.optional(),
  acertos: acertosSchema.optional(),
  total: totalSchema.optional(),
  atividades: z.array(pontoDaEvolucaoSchema).max(MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
})
export type HabilidadeNaEvolucao = z.infer<typeof habilidadeNaEvolucaoSchema>

/** Resposta de `GET /v1/turmas/:id/evolucao`, a da tela projetada em sala: nenhum campo de id ou nome de aluno, e toda contagem de alunos é projetada. */
export const evolucaoDaTurmaResponseSchema = z.strictObject({
  lotesAprovados: z.number().int().nonnegative(),
  porHabilidade: z.array(habilidadeNaEvolucaoSchema).max(MAXIMO_DE_HABILIDADES_NA_ATENCAO),
  truncada: z.boolean(),
})
export type EvolucaoDaTurmaResponse = z.infer<typeof evolucaoDaTurmaResponseSchema>
