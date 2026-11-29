import { sql } from 'drizzle-orm'
import { check, foreignKey, index, jsonb, pgTable, smallint, text, timestamp, unique, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { atividadeAplicada } from './atividade-aplicada.js'
import { escola } from './escola.js'
import { usuario } from './usuario.js'

/**
 * As duas tabelas da prova no papel (prova-no-papel, 1.0; Tech Spec, seção 3). Cada uma tem `escola_id` e `ano_letivo_id`, FK composta com a escola e o ano da aplicação, e só um repository com `requireEscolaId()` as toca (regra 10).
 *
 * - **`versao_da_prova`**: uma linha por versão (1 a 4) da aplicação `papel_foto`, com a `ordem` das questões e das alternativas no mesmo formato de `tentativa_atividade.ordem`. **Sem pessoa**: a versão é do caderno, não do aluno, e fica
 *   enquanto a aplicação existir. `unique (escola_id, atividade_aplicada_id, numero)` é também o alvo da folha: não existe folha de versão que a prova não tem.
 * - **`folha_resposta`**: a folha de um aluno numa aplicação, com a versão sorteada e o `codigo` opaco que o QR carrega (12 caracteres base32 de Crockford, 60 bits, de `crypto.randomBytes`, novo a cada folha: o QR nunca leva nome, versão nem
 *   gabarito, e o servidor acha a folha por ele). **Trabalho do aluno** (`trabalho_do_aluno`): sai no expurgo do ano encerrado e na eliminação do aluno (`on delete cascade`), e entra no arquivo do titular pelo `aluno_id`, **sem o `codigo`**
 *   (identificador técnico, como uma chave). `unique (escola_id, codigo)` acha a folha e recusa o código repetido na escola (o mesmo código noutra escola passa); o índice único parcial deixa **uma folha ativa por aluno e aplicação**: a
 *   reimpressão marca a anterior com `substituida_em` e cria a nova, e o código antigo deixa de valer. Folha de aluno de outra escola, de outro ano ou de versão que a aplicação não tem é recusada pelas FKs compostas.
 */
export const versaoDaProva = pgTable(
  'versao_da_prova',
  {
    id: uuid().primaryKey().default(sql`uuidv7()`),
    escolaId: uuid()
      .notNull()
      .references(() => escola.id),
    anoLetivoId: uuid().notNull(),
    atividadeAplicadaId: uuid().notNull(),
    numero: smallint().notNull(),
    ordem: jsonb().notNull(),
  },
  (tabela) => [
    unique('versao_da_prova_numero_unico').on(tabela.escolaId, tabela.atividadeAplicadaId, tabela.numero),
    foreignKey({
      name: 'versao_da_prova_aplicacao_do_ano_da_escola_fk',
      columns: [tabela.escolaId, tabela.anoLetivoId, tabela.atividadeAplicadaId],
      foreignColumns: [atividadeAplicada.escolaId, atividadeAplicada.anoLetivoId, atividadeAplicada.id],
    }),
    check('versao_da_prova_numero_valido', sql`${tabela.numero} between 1 and 4`),
  ],
)

export const folhaResposta = pgTable(
  'folha_resposta',
  {
    id: uuid().primaryKey().default(sql`uuidv7()`),
    escolaId: uuid()
      .notNull()
      .references(() => escola.id),
    anoLetivoId: uuid().notNull(),
    atividadeAplicadaId: uuid().notNull(),
    alunoId: uuid().notNull(),
    versao: smallint().notNull(),
    codigo: text().notNull(),
    criadaEm: timestamp({ withTimezone: true }).notNull().defaultNow(),
    substituidaEm: timestamp({ withTimezone: true }),
  },
  (tabela) => [
    unique('folha_resposta_codigo_unico').on(tabela.escolaId, tabela.codigo),
    uniqueIndex('folha_resposta_uma_ativa_por_aluno').on(tabela.escolaId, tabela.atividadeAplicadaId, tabela.alunoId).where(sql`${tabela.substituidaEm} is null`),
    foreignKey({
      name: 'folha_resposta_aplicacao_do_ano_da_escola_fk',
      columns: [tabela.escolaId, tabela.anoLetivoId, tabela.atividadeAplicadaId],
      foreignColumns: [atividadeAplicada.escolaId, atividadeAplicada.anoLetivoId, atividadeAplicada.id],
    }),
    foreignKey({ name: 'folha_resposta_aluno_da_escola_fk', columns: [tabela.escolaId, tabela.alunoId], foreignColumns: [usuario.escolaId, usuario.id] }).onDelete('cascade'),
    foreignKey({
      name: 'folha_resposta_versao_da_prova_fk',
      columns: [tabela.escolaId, tabela.atividadeAplicadaId, tabela.versao],
      foreignColumns: [versaoDaProva.escolaId, versaoDaProva.atividadeAplicadaId, versaoDaProva.numero],
    }),
    // Por aluno: a eliminação dele (o `on delete cascade` acha as folhas por aqui) e o arquivo do titular.
    index('folha_resposta_aluno_idx').on(tabela.escolaId, tabela.alunoId),
  ],
)
