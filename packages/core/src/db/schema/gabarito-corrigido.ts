import { sql } from 'drizzle-orm'
import { check, foreignKey, index, pgTable, smallint, timestamp, unique, uuid } from 'drizzle-orm/pg-core'
import { artefato } from './artefato.js'
import { escola } from './escola.js'

/**
 * O gabarito que um professor corrigiu depois da aprovação (correcao-e-atencao, 1.0; Tech Spec, seção 3; D56, D88): **um registro por
 * correção**, de uma questão do artefato **original**, com a alternativa de antes e a nova. O artefato não muda (o gabarito que a IA
 * escreveu fica); o **gabarito efetivo** da questão é o último registro dela (maior `id`, que é v7), e vale para o original e para as
 * versões adaptadas. Cada lote guarda o gabarito com que foi corrigido (`entrega.gabarito`).
 *
 * - `questao` é o número da questão (1 a 20), e `alternativa` e `anterior` vão de 0 a 3 (A a D), como a resposta do aluno. Check por coluna.
 * - O artefato por FK composta com a escola e o ano: a correção nunca aponta para o artefato de outra escola nem de outro ano letivo.
 * - `corrigido_por` é conferido na gravação pelo gatilho `gabarito_corrigido_corrigido_por_da_equipe` (a função `exigir_equipe_da_escola`,
 *   da 0023: professor ou coordenação da escola, nunca aluno), e **não por FK**: a eliminação do professor não apaga o gabarito que vale,
 *   porque a contestação aceita aponta para ele e o último registro é o que o aluno lê.
 * - `unique (escola_id, ano_letivo_id, id)` é o alvo da contestação aceita (`gabarito_corrigido_id`).
 * - Índice `(escola_id, artefato_id, questao, id)`: o efetivo de uma questão é a última linha dela, e o do artefato inteiro é uma passada
 *   por esse índice (regra 80, item 8). A tabela cresce por correção de professor, não por aluno.
 * - Dado de pessoa só no autor (`corrigido_por`): `registro_de_decisao`, vigência + 5 anos (`docs/lgpd.md`). Não leva texto nem dado de aluno.
 */
export const gabaritoCorrigido = pgTable(
  'gabarito_corrigido',
  {
    id: uuid().primaryKey().default(sql`uuidv7()`),
    escolaId: uuid()
      .notNull()
      .references(() => escola.id),
    anoLetivoId: uuid().notNull(),
    artefatoId: uuid().notNull(),
    questao: smallint().notNull(),
    alternativa: smallint().notNull(),
    anterior: smallint().notNull(),
    corrigidoPor: uuid().notNull(),
    corrigidoEm: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (tabela) => [
    unique('gabarito_corrigido_escola_ano_id_unico').on(tabela.escolaId, tabela.anoLetivoId, tabela.id),
    foreignKey({
      name: 'gabarito_corrigido_artefato_do_ano_da_escola_fk',
      columns: [tabela.escolaId, tabela.anoLetivoId, tabela.artefatoId],
      foreignColumns: [artefato.escolaId, artefato.anoLetivoId, artefato.id],
    }),
    index('gabarito_corrigido_questao_idx').on(tabela.escolaId, tabela.artefatoId, tabela.questao, tabela.id),
    check('gabarito_corrigido_questao_valida', sql`${tabela.questao} between 1 and 20`),
    check('gabarito_corrigido_alternativa_valida', sql`${tabela.alternativa} between 0 and 3`),
    check('gabarito_corrigido_anterior_valido', sql`${tabela.anterior} between 0 and 3`),
  ],
)
