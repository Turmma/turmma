import { sql } from 'drizzle-orm'
import { check, foreignKey, index, pgTable, text, timestamp, unique, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import type { Agente } from '@educa/shared'
import { anoLetivo } from './ano-letivo.js'
import { escola } from './escola.js'
import { usuario } from './usuario.js'

/**
 * A thread de uma pessoa com um agente (glossário, "Agente"; MVP, A2). Nesta fatia só existe a do professor com o
 * Assistente de ensino: os sinais do Tutor e as entregas que "Seu time" mostra são lidos de `sinal_tutor` e de `entrega`,
 * e a conversa do aluno com o Tutor fica em `mensagem_tutor`.
 *
 * - **Só o dono lê a thread** (regra 70, item 8): a coordenação nunca alcança a conversa do professor. O dono vem da
 *   sessão, nunca de argumento.
 * - Índice único `(escola_id, ano_letivo_id, usuario_id, agente)`: uma thread por pessoa, agente e ano. As duas primeiras
 *   mensagens ao mesmo tempo criam uma thread só (`on conflict do nothing`; regra 80, item 7), e a conversa de 2026 não
 *   segue para 2027 (regra 60, item 5).
 * - O dono por FK composta com a escola, `on delete cascade`: a conversa é dele, e a eliminação a apaga de fato, com as
 *   mensagens (regra 20, item 15).
 * - `unique (escola_id, ano_letivo_id, id)` é o alvo da mensagem, que carrega o ano da thread.
 * - **É a conversa** (F7, 1.0): `titulo` (1 a 80), `atualizada_em` (a data da última mensagem) e `apagada_em` (exclusão
 *   lógica). O código já escolhe a mais recente não apagada, e funciona com mais de uma thread por pessoa; o índice único
 *   sai na F7, tarefa 2.0.
 * - Índice da lista `(escola_id, usuario_id, atualizada_em desc, id desc)`, só das conversas do Assistente não apagadas, e
 *   `(escola_id, id)`, por onde a troca de nome percorre os títulos em faixas.
 */
export const threadAgente = pgTable(
  'thread_agente',
  {
    id: uuid().primaryKey().default(sql`uuidv7()`),
    escolaId: uuid()
      .notNull()
      .references(() => escola.id),
    anoLetivoId: uuid().notNull(),
    usuarioId: uuid().notNull(),
    agente: text().$type<Agente>().notNull(),
    criadaEm: timestamp({ withTimezone: true }).notNull().defaultNow(),
    titulo: text().notNull().default('Conversa com o Assistente'),
    atualizadaEm: timestamp({ withTimezone: true }).notNull().defaultNow(),
    apagadaEm: timestamp({ withTimezone: true }),
  },
  (tabela) => [
    unique('thread_agente_escola_ano_id_unico').on(tabela.escolaId, tabela.anoLetivoId, tabela.id),
    foreignKey({ name: 'thread_agente_ano_letivo_da_escola_fk', columns: [tabela.escolaId, tabela.anoLetivoId], foreignColumns: [anoLetivo.escolaId, anoLetivo.id] }),
    foreignKey({ name: 'thread_agente_usuario_da_escola_fk', columns: [tabela.escolaId, tabela.usuarioId], foreignColumns: [usuario.escolaId, usuario.id] }).onDelete('cascade'),
    uniqueIndex('thread_agente_uma_por_pessoa').on(tabela.escolaId, tabela.anoLetivoId, tabela.usuarioId, tabela.agente),
    index('thread_agente_lista_idx')
      .on(tabela.escolaId, tabela.usuarioId, tabela.atualizadaEm.desc().nullsFirst(), tabela.id.desc().nullsFirst())
      .where(sql`${tabela.agente} = 'assistente_de_ensino' and ${tabela.apagadaEm} is null`),
    index('thread_agente_escola_id_idx').on(tabela.escolaId, tabela.id),
    check('thread_agente_titulo_valido', sql`char_length(${tabela.titulo}) between 1 and 80`),
    check('thread_agente_agente_valido', sql`${tabela.agente} in ('assistente_de_ensino', 'tutor', 'analista_de_desempenho_escolar')`),
  ],
)
