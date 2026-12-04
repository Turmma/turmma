import { sql } from 'drizzle-orm'
import { check, foreignKey, index, pgTable, smallint, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core'
import type { EstadoDeContestacao } from '@educa/shared'
import { escola } from './escola.js'
import { gabaritoCorrigido } from './gabarito-corrigido.js'
import { tentativaAtividade } from './tentativa-atividade.js'

/**
 * A contestação de uma questão pelo aluno (correcao-e-atencao, 1.0; Tech Spec, seção 3; PRD, seção 8; LGPD, art. 20; D88): o aluno diz **qual
 * alternativa acha certa** (de A a D, lista fechada: nenhum campo de texto do aluno). É **trabalho do aluno** (`trabalho_do_aluno`,
 * `docs/lgpd.md`): sai com a tentativa, no expurgo do ano encerrado e na eliminação do aluno, por `on delete cascade`.
 *
 * - **Uma por aluno, aplicação e questão** (`unique`): contestar duas vezes, ou em duas abas, grava uma linha só (o `on conflict do nothing` da
 *   API responde `JA_CONTESTADA`; regra 80, item 7). A decisão não se refaz: o `update … where estado = 'aberta'` da 8.0 é o que a fecha.
 * - A tentativa por FK composta `(escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id)`, `on delete cascade`: contestação só existe
 *   de quem tem tentativa na aplicação, e some com ela. A correção aceita por FK composta com a escola e o ano (`gabarito_corrigido_id`).
 * - Check `contestacao_de_questao_decisao_registrada`: a aberta não tem quem decidiu nem data; a aceita e a recusada têm os dois. Check
 *   `contestacao_de_questao_aceita_com_gabarito`: **aceita se e só se há `gabarito_corrigido_id`** (a aceita é ligada à correção que a atendeu); check
 *   `contestacao_de_questao_recusada_com_justificativa`: recusada se e só se há justificativa, de 8 a 500 caracteres (os mesmos limites da rejeição da
 *   entrega). A justificativa é texto do professor ao aluno sobre a questão: nunca em log nem em auditoria.
 * - `decidida_por` não tem FK: a eliminação do professor não apaga a decisão. Quem a confere é um de dois gatilhos (migration 0074): na **recusada**,
 *   `contestacao_de_questao_decidida_por_da_equipe` (`exigir_equipe_da_escola`); na **aceita**, `contestacao_de_questao_aceita_pelo_autor_da_correcao`, que exige o
 *   `corrigido_por` do `gabarito_corrigido` ligado, também se ele foi eliminado depois (quem decidiu foi quem corrigiu).
 * - Índices pelo escopo (regra 80, item 8): `(escola_id, atividade_aplicada_id, estado)` para as abertas de uma aplicação, e `(escola_id, aluno_id)`
 *   para a eliminação do aluno e o arquivo do titular.
 */
export const contestacaoDeQuestao = pgTable(
  'contestacao_de_questao',
  {
    id: uuid().primaryKey().default(sql`uuidv7()`),
    escolaId: uuid()
      .notNull()
      .references(() => escola.id),
    anoLetivoId: uuid().notNull(),
    atividadeAplicadaId: uuid().notNull(),
    alunoId: uuid().notNull(),
    questao: smallint().notNull(),
    alternativa: smallint().notNull(),
    criadaEm: timestamp({ withTimezone: true }).notNull().defaultNow(),
    estado: text().$type<EstadoDeContestacao>().notNull().default('aberta'),
    decididaPor: uuid(),
    decididaEm: timestamp({ withTimezone: true }),
    justificativa: text(),
    gabaritoCorrigidoId: uuid(),
  },
  (tabela) => [
    unique('contestacao_de_questao_uma_por_aluno_na_questao').on(tabela.escolaId, tabela.atividadeAplicadaId, tabela.alunoId, tabela.questao),
    foreignKey({
      name: 'contestacao_de_questao_tentativa_fk',
      columns: [tabela.escolaId, tabela.anoLetivoId, tabela.atividadeAplicadaId, tabela.alunoId],
      foreignColumns: [tentativaAtividade.escolaId, tentativaAtividade.anoLetivoId, tentativaAtividade.atividadeAplicadaId, tentativaAtividade.alunoId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'contestacao_de_questao_gabarito_corrigido_fk',
      columns: [tabela.escolaId, tabela.anoLetivoId, tabela.gabaritoCorrigidoId],
      foreignColumns: [gabaritoCorrigido.escolaId, gabaritoCorrigido.anoLetivoId, gabaritoCorrigido.id],
    }),
    index('contestacao_de_questao_aplicacao_idx').on(tabela.escolaId, tabela.atividadeAplicadaId, tabela.estado),
    index('contestacao_de_questao_aluno_idx').on(tabela.escolaId, tabela.alunoId),
    check('contestacao_de_questao_questao_valida', sql`${tabela.questao} between 1 and 20`),
    check('contestacao_de_questao_alternativa_valida', sql`${tabela.alternativa} between 0 and 3`),
    check('contestacao_de_questao_estado_valido', sql`${tabela.estado} in ('aberta', 'aceita', 'recusada')`),
    check(
      'contestacao_de_questao_decisao_registrada',
      sql`(${tabela.estado} = 'aberta') = (${tabela.decididaPor} is null) and (${tabela.decididaPor} is null) = (${tabela.decididaEm} is null)`,
    ),
    check('contestacao_de_questao_aceita_com_gabarito', sql`(${tabela.estado} = 'aceita') = (${tabela.gabaritoCorrigidoId} is not null)`),
    check('contestacao_de_questao_recusada_com_justificativa', sql`(${tabela.estado} = 'recusada') = (${tabela.justificativa} is not null)`),
    // 8 e 500 são `TAMANHO_MINIMO_DA_JUSTIFICATIVA` e `TAMANHO_MAXIMO_DA_JUSTIFICATIVA` do contrato (`packages/shared`).
    check('contestacao_de_questao_justificativa_preenchida', sql`${tabela.justificativa} is null or char_length(btrim(${tabela.justificativa})) between 8 and 500`),
  ],
)
