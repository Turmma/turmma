/**
 * Por que a Turmma suspende uma função de IA (agentes, F11; D60, D76): código fixo, nunca texto livre, porque o motivo chega à
 * escola (Governança) e o que a Operação escreve não pode chegar como texto (PRD, seção 6). Diferente da lista da coordenação
 * (`MOTIVOS_DE_SUSPENSAO`), este é obrigatório: quem desliga uma função na escola dos outros diz por quê.
 *
 * Mora num arquivo sem importação porque a Operação (`funcoes.ts`) e a Governança (`governanca.ts`) a leem, e a Operação já lê a lista da
 * coordenação da Governança: a lista no `funcoes.ts` fecharia um ciclo de importação. `funcoes.ts` a reexporta.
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
