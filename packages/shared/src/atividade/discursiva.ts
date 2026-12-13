import { z } from 'zod'
import { camposDaDiscursiva, conferirDiscursiva, countCaracteres, FORMATOS_DA_DISCURSIVA, MAXIMO_DE_CRITERIOS_DA_RUBRICA, MAXIMO_DE_ITENS_NA_ATIVIDADE, rubricaSchema, type FormatoDaDiscursiva } from '../assistente/conteudo.js'
import { CODIGOS_DA_BNCC } from '../bncc/codigos-da-bncc.js'
import { idempotencyKeySchema } from '../time/idempotency-key.js'
import { MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA } from './atividade-aplicada.js'

/**
 * A discursiva e a redação (discursiva-e-redacao; Tech Spec, seção 4): os contratos das rotas. **Nível e devolutiva existem só com autor humano** (D55): nenhum contrato daqui leva texto de aluno a um modelo, nem soma, total,
 * média ou nota. O conteúdo da questão (`discursivaSchema`, `rubricaSchema`) é do artefato, em `assistente/conteudo.ts`.
 */

/** O teto da devolutiva que o professor escreve, em pontos de código (`countCaracteres`), por formato (RF12). */
export const MAXIMO_DA_DEVOLUTIVA: Readonly<Record<FormatoDaDiscursiva, number>> = { discursiva: 1500, redacao: 3000 }

/** A discursiva como o professor a escreve: a habilidade vai só o código, de lista fechada, e a descrição o servidor lê da tabela da BNCC. */
export const discursivaEscritaSchema = z.strictObject({ ...camposDaDiscursiva, habilidade: z.enum(CODIGOS_DA_BNCC).nullable() }).superRefine(conferirDiscursiva)
export type DiscursivaEscrita = z.infer<typeof discursivaEscritaSchema>

/**
 * Corpo de `POST /v1/artefatos/a-mao`: a turma, a disciplina, o título e as discursivas (ou a redação, sozinha). Responde o artefato. A `chaveEnvio` é sorteada pela tela a cada artefato novo: repetida pela mesma pessoa (o clique
 * duplo, a rede que demorou), responde o artefato já gravado (regra 80, item 7).
 */
export const escreverArtefatoRequestSchema = z.strictObject({
  chaveEnvio: idempotencyKeySchema,
  turmaId: z.uuid(),
  disciplinaId: z.uuid(),
  titulo: z.string().trim().min(1).max(160),
  discursivas: z.array(discursivaEscritaSchema).min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE),
})
export type EscreverArtefatoRequest = z.infer<typeof escreverArtefatoRequestSchema>

/**
 * Corpo de `PUT /v1/artefatos/:id/discursivas`: **a lista inteira**, que substitui a gravada; vazia, tira todas. O total com as objetivas do artefato (de 1 a 20) e a redação sozinha são conferidos pela rota, que conhece o
 * artefato.
 */
export const escreverDiscursivasRequestSchema = z.strictObject({ discursivas: z.array(discursivaEscritaSchema).max(MAXIMO_DE_ITENS_NA_ATIVIDADE) })
export type EscreverDiscursivasRequest = z.infer<typeof escreverDiscursivasRequestSchema>

/** O número da discursiva na atividade: depois das objetivas, até 20. */
const numeroDaDiscursivaSchema = z.number().int().min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE)

/** A `sequencia` do texto, como a da alternativa: só a maior substitui a gravada. */
const sequenciaDoTextoSchema = z.number().int().nonnegative()

/**
 * Uma discursiva na prova do aluno (`GET …/prova`): sem habilidade, e a `rubrica` só quando o professor deixou o aluno lê-la (RF7). `texto` é o que ele já salvou, vazio quando nada foi salvo, e então a `sequencia` é nula.
 */
export const discursivaDaProvaSchema = z.strictObject({
  numero: numeroDaDiscursivaSchema,
  formato: z.enum(FORMATOS_DA_DISCURSIVA),
  enunciado: z.string().min(1),
  genero: z.string().min(1).optional(),
  textoMotivador: z.string().min(1).optional(),
  limiteDeCaracteres: z.number().int().positive(),
  rubrica: rubricaSchema.optional(),
  texto: z.string(),
  sequencia: sequenciaDoTextoSchema.nullable(),
})
export type DiscursivaDaProva = z.infer<typeof discursivaDaProvaSchema>

/**
 * Corpo de `PUT /v1/atividades-aplicadas/:id/discursivas/:numero`: o texto e a `sequencia`. O limite de caracteres é o da questão, que o corpo não sabe: passar dele é `TEXTO_ACIMA_DO_LIMITE`, da rota, e não corpo inválido.
 */
export const escreverRespostaDiscursivaRequestSchema = z.strictObject({ texto: z.string(), sequencia: sequenciaDoTextoSchema })
export type EscreverRespostaDiscursivaRequest = z.infer<typeof escreverRespostaDiscursivaRequestSchema>

/** A `sequencia` que ficou gravada: maior que a pedida quando outra aba escreveu depois. */
export const respostaDiscursivaSalvaResponseSchema = z.strictObject({ sequencia: sequenciaDoTextoSchema })
export type RespostaDiscursivaSalvaResponse = z.infer<typeof respostaDiscursivaSalvaResponseSchema>

/** A referência opaca da resposta na correção: não é o id do aluno nem o da tentativa. */
export const refDaRespostaSchema = z.string().regex(/^[0-9a-f]{32}$/)

/** Um nível marcado por critério, na ordem da rubrica: o índice do nível, a partir de zero. */
const niveisDaCorrecaoSchema = z.array(z.number().int().nonnegative()).min(1).max(MAXIMO_DE_CRITERIOS_DA_RUBRICA)

/** A correção do professor sobre uma resposta. `niveis` é nulo na resposta em branco. `aprovada` diz se já passou pela validação do lote. */
export const correcaoDiscursivaSchema = z.strictObject({
  niveis: niveisDaCorrecaoSchema.nullable(),
  devolutiva: z.string().min(1).nullable(),
  corrigidaEm: z.iso.datetime(),
  aprovada: z.boolean(),
})
export type CorrecaoDiscursiva = z.infer<typeof correcaoDiscursivaSchema>

/** O aluno, só quando a correção não é cega ou o nome já foi revelado (RF13). */
const alunoDaRespostaSchema = z.strictObject({ id: z.uuid(), nome: z.string().min(1) })

export const respostaParaCorrigirSchema = z.strictObject({
  ref: refDaRespostaSchema,
  /** A posição na tela ("Resposta 7"), a partir de 1. */
  ordem: z.number().int().min(1),
  texto: z.string(),
  emBranco: z.boolean(),
  correcao: correcaoDiscursivaSchema.optional(),
  aluno: alunoDaRespostaSchema.optional(),
})

/**
 * A questão que a tela Corrigir mostra ao lado das respostas (divergência da 13.0): o enunciado, o formato, o limite e a rubrica **sempre** (`mostrarRubrica` é só do aluno). Sem habilidade, texto nem `sequencia`: não é `discursivaDaProvaSchema`.
 * Conteúdo do professor, sem dado de aluno.
 */
export const questaoParaCorrigirSchema = z.strictObject({
  formato: z.enum(FORMATOS_DA_DISCURSIVA),
  enunciado: z.string().min(1),
  genero: z.string().min(1).optional(),
  textoMotivador: z.string().min(1).optional(),
  limiteDeCaracteres: z.number().int().positive(),
  rubrica: rubricaSchema,
})
export type QuestaoParaCorrigir = z.infer<typeof questaoParaCorrigirSchema>

/** Resposta de `GET /v1/atividades-aplicadas/:id/discursivas/:numero/respostas`: a questão e a turma inteira que abriu a prova, na ordem da `ref`. */
export const respostasDiscursivasResponseSchema = z.strictObject({
  cega: z.boolean(),
  revelada: z.boolean(),
  questao: questaoParaCorrigirSchema,
  respostas: z.array(respostaParaCorrigirSchema).max(MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA),
})
export type RespostasDiscursivasResponse = z.infer<typeof respostasDiscursivasResponseSchema>

/**
 * Corpo de `PUT …/discursivas/:numero/respostas/:ref`: o nível de cada critério (nulo na em branco), a devolutiva e, depois da aprovação, `reabrir`. O nível que a rubrica não tem é `NIVEL_INVALIDO`, da rota, e por isso o corpo
 * aceita qualquer inteiro. O teto da devolutiva aqui é o maior; o da discursiva comum é da rota, que sabe o formato.
 */
export const corrigirRespostaDiscursivaRequestSchema = z.strictObject({
  niveis: z.array(z.number().int()).nullable(),
  devolutiva: z
    .string()
    .refine((texto) => countCaracteres(texto) <= MAXIMO_DA_DEVOLUTIVA.redacao, 'devolutiva acima do teto')
    .nullable(),
  reabrir: z.boolean().optional(),
})
export type CorrigirRespostaDiscursivaRequest = z.infer<typeof corrigirRespostaDiscursivaRequestSchema>

/** Resposta do `PUT` da correção: a correção gravada, sem aluno quando cega. */
export const respostaCorrigidaResponseSchema = z.strictObject({ ref: refDaRespostaSchema, correcao: correcaoDiscursivaSchema, aluno: alunoDaRespostaSchema.optional() })
export type RespostaCorrigidaResponse = z.infer<typeof respostaCorrigidaResponseSchema>

/**
 * Uma discursiva no diagnóstico do aluno (`GET …/meu-diagnostico`; RF17): o texto dele, a rubrica e, quando houve correção, o nível de cada critério, a devolutiva e quem corrigiu (nulo se saiu da escola). **Sem total, soma,
 * média ou percentual.** `correcao` é nula na resposta em branco que ninguém comentou.
 */
export const discursivaDoDiagnosticoSchema = z.strictObject({
  numero: numeroDaDiscursivaSchema,
  formato: z.enum(FORMATOS_DA_DISCURSIVA),
  enunciado: z.string().min(1),
  genero: z.string().min(1).optional(),
  textoMotivador: z.string().min(1).optional(),
  rubrica: rubricaSchema,
  /** Nulo na prova no papel: a resposta está na folha, e o texto não entra no sistema (assistente-e-papel-na-discursiva; RF5). */
  texto: z.string().nullable(),
  emBranco: z.boolean(),
  correcao: z.strictObject({ niveis: niveisDaCorrecaoSchema.nullable(), devolutiva: z.string().min(1).nullable(), corrigidaPor: z.strictObject({ nome: z.string().min(1) }).nullable() }).nullable(),
})
export type DiscursivaDoDiagnostico = z.infer<typeof discursivaDoDiagnosticoSchema>
