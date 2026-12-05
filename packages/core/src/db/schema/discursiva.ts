import { sql } from 'drizzle-orm'
import { bigint, boolean, check, foreignKey, index, pgTable, smallint, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { escola } from './escola.js'
import { tentativaAtividade } from './tentativa-atividade.js'
import { validacaoDoLote } from './validacao-do-lote.js'

/**
 * O texto que o aluno escreveu numa discursiva ou na redação (glossário, "Resposta"; discursiva-e-redacao, 1.0; Tech Spec,
 * seção 3). É "Resposta de avaliação" em `docs/lgpd.md`, e é **trabalho do aluno**. A resposta da objetiva continua em
 * `resposta_atividade`, que não tem texto. Nenhum texto daqui vai a modelo de IA (D55; Tech Spec, seção 7b).
 *
 * - O índice único `(escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, numero)` é uma linha por aluno e número, o
 *   alvo do `on conflict do update`, e por ele se leem as respostas de uma aplicação (regra 80, itens 6, 7 e 8).
 * - `numero` é o número do item na prova (as objetivas vêm antes); `sequencia`, a ordem das gravações daquele texto, como
 *   em `resposta_atividade`.
 * - Os checks seguram o intervalo do número e o teto do texto em qualquer caminho; o limite de cada discursiva é do artefato.
 * - Texto só com espaço em branco (espaço, tabulação, quebra de linha) é questão **em branco**, e a falta de linha também.
 * - A tentativa por FK composta com a escola e o ano, `on delete cascade`: some com a tentativa no expurgo do ano e na
 *   eliminação do aluno.
 * - Índice `(escola_id, aluno_id)`: o arquivo do titular.
 */
export const respostaDiscursiva = pgTable(
  'resposta_discursiva',
  {
    id: uuid().primaryKey().default(sql`uuidv7()`),
    escolaId: uuid()
      .notNull()
      .references(() => escola.id),
    anoLetivoId: uuid().notNull(),
    atividadeAplicadaId: uuid().notNull(),
    alunoId: uuid().notNull(),
    numero: smallint().notNull(),
    texto: text().notNull(),
    sequencia: bigint({ mode: 'number' }).notNull().default(0),
    respondidaEm: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (tabela) => [
    foreignKey({
      name: 'resposta_discursiva_tentativa_fk',
      columns: [tabela.escolaId, tabela.anoLetivoId, tabela.atividadeAplicadaId, tabela.alunoId],
      foreignColumns: [tentativaAtividade.escolaId, tentativaAtividade.anoLetivoId, tentativaAtividade.atividadeAplicadaId, tentativaAtividade.alunoId],
    }).onDelete('cascade'),
    uniqueIndex('resposta_discursiva_uma_por_numero').on(tabela.escolaId, tabela.anoLetivoId, tabela.atividadeAplicadaId, tabela.alunoId, tabela.numero),
    index('resposta_discursiva_aluno_idx').on(tabela.escolaId, tabela.alunoId),
    // 20 é `MAXIMO_DE_QUESTOES_POR_ATIVIDADE`, e 5.000, o teto do limite de caracteres da redação.
    check('resposta_discursiva_numero_valido', sql`${tabela.numero} between 1 and 20`),
    check('resposta_discursiva_texto_valido', sql`char_length(${tabela.texto}) <= 5000`),
  ],
)

/**
 * O juízo do **professor** sobre a resposta discursiva ou a redação de um aluno (discursiva-e-redacao, 1.0; Tech Spec,
 * seções 3 e 7b): um nível por critério da rubrica e a devolutiva escrita. **Nada aqui é escrito por IA** (D55; regra 70,
 * item 2a): `corrigida_por` é obrigatório, e o gatilho `correcao_discursiva_corrigida_por_da_equipe` (0075) exige que seja
 * professor ou coordenação da escola, sem FK, porque a eliminação da pessoa não apaga quem corrigiu. Não é `Nota`, e não
 * existe coluna de total, soma ou conceito.
 *
 * - `niveis` é um índice por critério, na ordem da rubrica; nulo na resposta em branco.
 * - `cega` diz se a correção foi feita sem o nome do aluno à vista.
 * - Versões: salvar antes de aprovar muda a pendente; depois de aprovada, o que muda é uma versão nova. O índice único
 *   parcial `correcao_discursiva_uma_pendente` deixa **uma pendente por resposta** (regra 80, item 7).
 * - `aprovada_em` e `validacao_id` marcam a aprovação do lote (D56). O gatilho `correcao_discursiva_aprovada_imutavel`
 *   (0075) recusa `update` e `delete` da aprovada; o `delete` passa quando a tentativa já não existe, que é a cascata do
 *   expurgo e da eliminação.
 * - A validação do lote só entra com toda resposta não vazia do lote corrigida aqui (gatilho
 *   `validacao_do_lote_discursivas_corrigidas`, 0075).
 * - FK composta `(escola_id, validacao_id, atividade_aplicada_id)`: a validação é da mesma escola e da mesma aplicação.
 *   FK composta para a tentativa, `on delete cascade`. Não referencia a `resposta_discursiva`: a em branco pode receber
 *   devolutiva sem ter linha de resposta.
 * - Índices pela escola: a correção por questão (`aplicação, numero`) e o arquivo do titular, do aluno e de quem corrigiu.
 */
export const correcaoDiscursiva = pgTable(
  'correcao_discursiva',
  {
    id: uuid().primaryKey().default(sql`uuidv7()`),
    escolaId: uuid()
      .notNull()
      .references(() => escola.id),
    anoLetivoId: uuid().notNull(),
    atividadeAplicadaId: uuid().notNull(),
    alunoId: uuid().notNull(),
    numero: smallint().notNull(),
    versao: smallint().notNull(),
    niveis: smallint().array(),
    devolutiva: text(),
    cega: boolean().notNull(),
    corrigidaPor: uuid().notNull(),
    corrigidaEm: timestamp({ withTimezone: true }).notNull().defaultNow(),
    aprovadaEm: timestamp({ withTimezone: true }),
    validacaoId: uuid(),
  },
  (tabela) => [
    foreignKey({
      name: 'correcao_discursiva_tentativa_fk',
      columns: [tabela.escolaId, tabela.anoLetivoId, tabela.atividadeAplicadaId, tabela.alunoId],
      foreignColumns: [tentativaAtividade.escolaId, tentativaAtividade.anoLetivoId, tentativaAtividade.atividadeAplicadaId, tentativaAtividade.alunoId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'correcao_discursiva_validacao_da_aplicacao_fk',
      columns: [tabela.escolaId, tabela.validacaoId, tabela.atividadeAplicadaId],
      foreignColumns: [validacaoDoLote.escolaId, validacaoDoLote.id, validacaoDoLote.atividadeAplicadaId],
    }),
    uniqueIndex('correcao_discursiva_uma_por_versao').on(tabela.escolaId, tabela.atividadeAplicadaId, tabela.alunoId, tabela.numero, tabela.versao),
    uniqueIndex('correcao_discursiva_uma_pendente').on(tabela.escolaId, tabela.atividadeAplicadaId, tabela.alunoId, tabela.numero).where(sql`${tabela.aprovadaEm} is null`),
    index('correcao_discursiva_numero_idx').on(tabela.escolaId, tabela.atividadeAplicadaId, tabela.numero),
    index('correcao_discursiva_aluno_idx').on(tabela.escolaId, tabela.alunoId),
    index('correcao_discursiva_corrigida_por_idx').on(tabela.escolaId, tabela.corrigidaPor),
    check('correcao_discursiva_numero_valido', sql`${tabela.numero} between 1 and 20`),
    // 3.000 é o teto da devolutiva da redação; o da discursiva é menor, e é do contrato.
    check('correcao_discursiva_devolutiva_valida', sql`char_length(${tabela.devolutiva}) <= 3000`),
  ],
)
