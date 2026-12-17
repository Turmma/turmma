import { z } from 'zod'
import { MOTIVOS_DE_SUSPENSAO } from '../governanca/governanca.js'
import { CHAVES_DE_FUNCAO } from '../time/funcoes.js'
import { chaveDeFuncaoSchema } from '../time/time.js'
import { FORMATO_OPERADOR } from './eu.js'

/**
 * Por que a Turmma suspende uma função de IA (agentes, F11; D60, D76): código fixo, nunca texto livre, porque o motivo chega à
 * escola (Governança) e o que a Operação escreve não pode chegar como texto (PRD, seção 6). Diferente da lista da coordenação
 * (`MOTIVOS_DE_SUSPENSAO`), este é obrigatório: quem desliga uma função na escola dos outros diz por quê.
 *
 * O check `suspensao_pela_turmma_motivo_valido` da migration 0079 a escreve por extenso (o drizzle-kit lê o pacote pelo `dist`, que pode
 * estar atrás); `mvp-tables.int.test.ts` compara o check do banco com esta constante, nos dois sentidos.
 */
export const MOTIVOS_DA_TURMMA = ['incidente', 'erro_recorrente', 'troca_de_modelo_ou_prompt', 'revisao_da_aia', 'a_pedido_da_escola'] as const
export type MotivoDaTurmma = (typeof MOTIVOS_DA_TURMMA)[number]

/** O que a escola e o operador leem no lugar da chave: português comum, sem termo técnico, e nunca a chave (agentes, `cenarios.md` §5, "Motivos"). */
export const NOME_DO_MOTIVO_DA_TURMMA: Readonly<Record<MotivoDaTurmma, string>> = {
  incidente: 'Houve um incidente e a Turmma está apurando',
  erro_recorrente: 'A função errou mais de uma vez',
  troca_de_modelo_ou_prompt: 'A Turmma está trocando o modelo ou as instruções da função',
  revisao_da_aia: 'A Turmma está revendo a avaliação de impacto da função',
  a_pedido_da_escola: 'Pedido da escola',
}

/**
 * O que a Operação lê e escreve sobre a suspensão da Turmma (agentes, F11; Tech Spec, seção 4; D76). Tudo estrito: campo a mais é recusado.
 *
 * - `suspensaPor` é o **apelido do operador**, e só a Operação o lê. A Governança da escola tem o contrato dela (5.0), sem ele, e a auditoria da escola
 *   lê "Turmma" (`autorParaAEscola`). Nenhum contrato daqui leva `suspensa_por` da coordenação: a coordenação suspende por id de pessoa da escola, que a Operação não lê.
 * - O motivo da Turmma é a chave da lista fechada, e a tela da Operação a mostra pelo `NOME_DO_MOTIVO_DA_TURMMA`; o da coordenação, pelo
 *   `NOME_DO_MOTIVO_DE_SUSPENSAO`. Nunca texto livre (PRD, seção 6).
 */
export const suspensaoDaTurmmaSchema = z.strictObject({ suspensaEm: z.iso.datetime(), motivo: z.enum(MOTIVOS_DA_TURMMA), suspensaPor: z.string().regex(FORMATO_OPERADOR) })
export type SuspensaoDaTurmma = z.infer<typeof suspensaoDaTurmmaSchema>

/** A suspensão da coordenação como a Operação a vê, **só leitura**: desde quando e por quê, sem quem (RF10: a Operação não a retoma). */
export const suspensaoDaCoordenacaoNaOperacaoSchema = z.strictObject({ suspensaEm: z.iso.datetime(), motivo: z.enum(MOTIVOS_DE_SUSPENSAO).nullable() })

/** Corpo de `POST /v1/operacao/escolas/:id/funcoes/:chave/suspender` e de `POST /v1/operacao/funcoes/:chave/suspender`: o motivo é obrigatório e de lista fechada. Autor, escola e data nunca vêm do corpo. */
export const suspenderPelaTurmmaRequestSchema = z.strictObject({ motivo: z.enum(MOTIVOS_DA_TURMMA) })
export type SuspenderPelaTurmmaRequest = z.infer<typeof suspenderPelaTurmmaRequestSchema>

/** Uma função com o estado em todas as escolas (`GET /v1/operacao/funcoes` e as respostas dos `POST` em todas, da 4.0). */
export const funcaoDaOperacaoSchema = z.strictObject({ chave: chaveDeFuncaoSchema, nome: z.string().min(1), emTodas: suspensaoDaTurmmaSchema.nullable() })
export type FuncaoDaOperacao = z.infer<typeof funcaoDaOperacaoSchema>

/** Uma função numa escola: a da Turmma em todas e a da Turmma nesta escola (as duas coexistem), e a da coordenação, só leitura. */
export const funcaoDaEscolaNaOperacaoSchema = funcaoDaOperacaoSchema
  .extend({ naEscola: suspensaoDaTurmmaSchema.nullable(), pelaCoordenacao: suspensaoDaCoordenacaoNaOperacaoSchema.nullable() })
  .strict()
export type FuncaoDaEscolaNaOperacao = z.infer<typeof funcaoDaEscolaNaOperacaoSchema>

/** `GET /v1/operacao/funcoes`: as sete funções do catálogo, na ordem dele. */
export const funcoesDaOperacaoResponseSchema = z.strictObject({ funcoes: z.array(funcaoDaOperacaoSchema).length(CHAVES_DE_FUNCAO.length) })
export type FuncoesDaOperacaoResponse = z.infer<typeof funcoesDaOperacaoResponseSchema>

/** `GET /v1/operacao/escolas/:id/funcoes`: as sete funções do catálogo, na ordem dele, com a suspensão de cada origem. */
export const funcoesDaEscolaNaOperacaoResponseSchema = z.strictObject({ funcoes: z.array(funcaoDaEscolaNaOperacaoSchema).length(CHAVES_DE_FUNCAO.length) })
export type FuncoesDaEscolaNaOperacaoResponse = z.infer<typeof funcoesDaEscolaNaOperacaoResponseSchema>

/** A resposta dos `POST` em todas (4.0): a função, como no `GET`. */
export const funcaoDaOperacaoResponseSchema = funcaoDaOperacaoSchema
/** A resposta dos `POST` numa escola: a função, como no `GET`. */
export const funcaoDaEscolaNaOperacaoResponseSchema = funcaoDaEscolaNaOperacaoSchema
