import { sql } from 'drizzle-orm'
import { check, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import type { ChaveDeFuncao, MotivoDaTurmma } from '@educa/shared'
import { escola } from './escola.js'

/**
 * A suspensão de uma função de IA **pela Turmma** (agentes, F11; Tech Spec, seções 3 e 5; D60, D76): a nossa operação desliga a função
 * numa escola ou em todas, a qualquer hora, porque o deploy é proibido no horário letivo (regra 80, item 9). É da operação, e por
 * isso é a **exceção da regra 10, item 1** (`docs/modelo-de-dados.md`): `escola_id` é **nulo** na linha "em todas as escolas".
 * Diferente do incidente, que usa duas tabelas, é uma só: a linha global não tem o que guardar por escola.
 *
 * - **Vale no servidor**, lida só pela porta `SuspensaoDeFuncao` (`SuspensaoRepository`), junto com a `suspensao_de_funcao` da
 *   coordenação: a função está suspensa se **qualquer** das duas tem linha vigente. Uma não retoma a outra (RF10).
 * - Vigente é a que não foi retomada (`retomada_em is null`). Índice único parcial `(funcao, escola_id)` com `NULLS NOT DISTINCT`
 *   (escrito à mão na migration 0079: o drizzle-kit não o expressa): no máximo uma vigente por função e escola, **e** uma só "em todas"
 *   por função, porque dois `null` contam como iguais. A suspensão em todas e a da escola coexistem.
 * - A escola criada depois de uma suspensão em todas já nasce suspensa: a leitura da escola inclui `escola_id is null` (RF9).
 * - `motivo` é obrigatório e de lista fechada (`MOTIVOS_DA_TURMMA`), nunca texto livre: chega à escola pelo nome em português.
 * - `suspensa_por` e `retomada_por` são o **apelido** do operador (`FORMATO_OPERADOR`), como o `auditoria.autor_operador`, sem FK:
 *   a equipe não é da escola. Dado pessoal do operador (`docs/lgpd.md`); a escola nunca o lê (a auditoria dela leva "Turmma").
 * - Sem ano letivo: a suspensão é da função, não do ano, e atravessa a virada. Retomar é um `update` da vigente; a linha fica, como histórico.
 * - Quem escreve é o `SuspensaoPelaTurmmaRepository` (operação, 3.0), e quem lê é só o `SuspensaoRepository`; um teste de arquitetura
 *   procura um terceiro (`apps/api/test/architecture.test.ts`).
 */
export const suspensaoPelaTurmma = pgTable(
  'suspensao_pela_turmma',
  {
    id: uuid().primaryKey().default(sql`uuidv7()`),
    // Nulo = em todas as escolas.
    escolaId: uuid().references(() => escola.id),
    funcao: text().$type<ChaveDeFuncao>().notNull(),
    motivo: text().$type<MotivoDaTurmma>().notNull(),
    suspensaPor: text().notNull(),
    suspensaEm: timestamp({ withTimezone: true }).notNull().defaultNow(),
    retomadaPor: text(),
    retomadaEm: timestamp({ withTimezone: true }),
  },
  (tabela) => [
    // A migration escreve `NULLS NOT DISTINCT` depois da lista de colunas: sem ele, duas linhas "em todas" (escola nula) da mesma função não colidiriam.
    uniqueIndex('suspensao_pela_turmma_uma_vigente').on(tabela.funcao, tabela.escolaId).where(sql`${tabela.retomadaEm} is null`),
    check(
      'suspensao_pela_turmma_funcao_valida',
      sql`${tabela.funcao} in ('conversa_e_ferramentas', 'correcao_de_objetiva', 'adaptacao', 'tutor_com_o_aluno', 'sinais_para_o_professor', 'resumo_e_alerta', 'classificacao_do_material')`,
    ),
    check('suspensao_pela_turmma_motivo_valido', sql`${tabela.motivo} in ('incidente', 'erro_recorrente', 'troca_de_modelo_ou_prompt', 'revisao_da_aia', 'a_pedido_da_escola')`),
    // O `FORMATO_OPERADOR` de `@educa/shared`, escrito por extenso porque o drizzle-kit lê o pacote pelo `dist`, que pode estar atrás.
    check('suspensao_pela_turmma_suspensa_por_formato', sql`${tabela.suspensaPor} ~ '^[a-z][a-z0-9-]{1,31}$'`),
    check('suspensao_pela_turmma_retomada_por_formato', sql`${tabela.retomadaPor} is null or ${tabela.retomadaPor} ~ '^[a-z][a-z0-9-]{1,31}$'`),
    check('suspensao_pela_turmma_retomada_registrada', sql`(${tabela.retomadaEm} is null) = (${tabela.retomadaPor} is null)`),
    check('suspensao_pela_turmma_retomada_depois', sql`${tabela.retomadaEm} is null or ${tabela.retomadaEm} >= ${tabela.suspensaEm}`),
  ],
)
