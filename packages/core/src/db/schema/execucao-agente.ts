import { sql } from 'drizzle-orm'
import { check, foreignKey, index, jsonb, pgTable, text, timestamp, unique, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import type { ChaveDeFuncao, ErrorCode, ExecucaoInput, EstadoDeExecucao, ResultadoGravado, TarefaDeIa } from '@educa/shared'
import { anoLetivo } from './ano-letivo.js'
import { escola } from './escola.js'
import { usuario } from './usuario.js'

/**
 * Uma execução de agente (MVP, seção 4, item 1; `docs/agentes.md`, "Requisitos de runtime"; D49): todo `POST` que
 * dispara IA grava a linha `pendente` e o job `ia.executar` na mesma transação e responde na hora; o `main-worker` (`worker-ia`) roda a
 * execução depois e ela termina `concluida` ou `falhou` (reengenharia-continuacao, 5.0). É a tabela do `ExecucaoRepository` (o
 * processador do worker) e do `ExecucaoDaSessaoRepository` (a pessoa da sessão), ambos em `apps/api/src/ia`.
 *
 * - `chave_envio` é a chave de idempotência (a `chave` da `ExecucaoAgendada`), que a tela sorteia a cada envio. Índice
 *   único `(escola_id, chave_envio)`: o reenvio, o clique duplo e a reexecução caem no 23505, e quem grava relê a execução
 *   pela chave e devolve a mesma, **depois de conferir que é de quem pede** (a chave de outra pessoa responde como
 *   inexistente).
 * - `tarefa` é o nome da tarefa de IA (`TAREFAS_DE_IA`), e `funcao`, a chave do catálogo `FUNCOES`: é por ela que a
 *   suspensão da coordenação alcança a execução (D60). O check `execucao_agente_tarefa_da_funcao` prende cada tarefa à
 *   função dela (`FUNCAO_DA_TAREFA_DE_IA`).
 * - `ano_letivo_id` é nulo só na `classificar_secoes` (check `execucao_agente_ano_so_nulo_na_classificacao`): a classificação do material roda pela rotina, sem
 *   pessoa nem ano, porque o material não tem ano (classificacao-bncc, Tech Spec, seção 3). A FK composta com o ano e o `unique (escola_id, ano_letivo_id, id)` não
 *   alcançam a linha de ano nulo, e o que a classificação grava aponta para a execução por `(escola_id, id)`.
 * - As passagens de estado são um `update` condicional (`pendente` → `rodando` → `concluida` ou `falhou`): duas instâncias
 *   não rodam a mesma execução (regra 80, item 7). Os checks prendem o resultado à concluída, o erro à que falhou e a data
 *   do fim às duas.
 * - `resultado` (`resultadoGravadoSchema`) é **só a referência** ao que a execução gravou: o id da mensagem, do artefato,
 *   da entrega ou do resumo. O texto da resposta do Assistente e do Tutor não é copiado para cá. Cada uma dessas linhas
 *   aponta de volta para a execução por `execucao_id`, com índice único: executar duas vezes não cria dois artefatos nem
 *   duas respostas (D49).
 * - `entrada` leva só o que não está em outra linha (os parâmetros da ferramenta, os tipos de adaptação), validada por
 *   `execucaoInputSchema`. O texto do professor e o do aluno ficam em `mensagem_agente` e `mensagem_tutor`, e nunca
 *   são copiados para cá. Os ids da entrada são conferidos pelo repository, no escopo, na hora de executar.
 * - `erro` é um `ErrorCode` (`IA_INDISPONIVEL`, `EXECUCAO_INTERROMPIDA`...), e o check só aceita o formato de código:
 *   a mensagem do provedor, que pode repetir o prompt, não cabe (regra 20, item 9).
 * - `solicitada_por` é quem pediu, por FK composta com a escola, `on delete set null (solicitada_por)` (escrito à mão na
 *   0022): só quem pediu consulta a execução, e a de quem foi eliminado não responde a mais ninguém.
 * - `unique (escola_id, ano_letivo_id, id)` (0023) é o alvo do que a execução produz (mensagem, artefato, entrega, sinal,
 *   resumo): o produto nunca aponta para a execução de outra escola nem de outro ano letivo. `unique (escola_id, id)` fica
 *   para o consumo, que não tem ano.
 * - O consumo de cada chamada ao modelo fica em `consumo_ia`, com tokens, custo e duração (regra 30, item 4).
 * - Cresce com o Tutor (uma por troca). Lê-se por id ou pela chave. O índice parcial das abertas, `(escola_id, estado,
 *   criada_em)`, só tem as `pendente` e `rodando`: é o das abertas. A varredura do `main-worker` (rotina
 *   nossa entre escolas, `@Unscoped`, a cada 60 s, em lotes de 200) encerra as que ficaram para trás: a `pendente` sem job vivo
 *   (`encerrarPendentesSemJob`) lê as abertas por ele, e a `rodando` velha (`encerrarRodandasVelhas`) cruza as escolas e ordena
 *   por `iniciada_em`, então percorre as abertas inteiras, que são poucas: só entram `pendente` e `rodando`.
 * - **Anonimizada no prazo** (F3, tarefa 4.0; categoria `execucao_agente` da retenção): o expurgo noturno da escola troca
 *   a `entrada` por `{ tarefa }` (o que o check `execucao_agente_entrada_da_tarefa` exige), anula `solicitada_por` e
 *   grava `anonimizada_em`. A linha, o estado, o `resultado` e o `erro` ficam, e com eles as FKs de quem aponta para ela:
 *   o que a IA gerou continua ligado ao que foi aprovado (regra 70, item 6). O índice parcial `(escola_id, criada_em)`
 *   onde `anonimizada_em is null` é o do lote, e a linha anonimizada sai dele: a noite seguinte não a relê. A execução do
 *   Tutor tem o aluno em `solicitada_por`, e o consumo dela aponta para ela: ela é anonimizada também no prazo de
 *   `consumo_por_aluno`, que nunca passa da conversa do Tutor, pelo índice parcial dela (`funcao = 'tutor_com_o_aluno'`).
 *   Anonimizada, ela não responde a ninguém: a releitura pela chave filtra por `solicitada_por` e dá `NAO_ENCONTRADO`.
 */
export const execucaoAgente = pgTable(
  'execucao_agente',
  {
    id: uuid().primaryKey().default(sql`uuidv7()`),
    escolaId: uuid()
      .notNull()
      .references(() => escola.id),
    // Nulo só na classificação do material (`execucao_agente_ano_so_nulo_na_classificacao`): o material não tem ano.
    anoLetivoId: uuid(),
    funcao: text().$type<ChaveDeFuncao>().notNull(),
    tarefa: text().$type<TarefaDeIa>().notNull(),
    solicitadaPor: uuid(),
    chaveEnvio: uuid().notNull(),
    estado: text().$type<EstadoDeExecucao>().notNull().default('pendente'),
    entrada: jsonb().$type<ExecucaoInput>().notNull(),
    resultado: jsonb().$type<ResultadoGravado>(),
    erro: text().$type<ErrorCode>(),
    criadaEm: timestamp({ withTimezone: true }).notNull().defaultNow(),
    iniciadaEm: timestamp({ withTimezone: true }),
    concluidaEm: timestamp({ withTimezone: true }),
    anonimizadaEm: timestamp({ withTimezone: true }),
  },
  (tabela) => [
    unique('execucao_agente_escola_id_unico').on(tabela.escolaId, tabela.id),
    unique('execucao_agente_escola_ano_id_unico').on(tabela.escolaId, tabela.anoLetivoId, tabela.id),
    foreignKey({ name: 'execucao_agente_ano_letivo_da_escola_fk', columns: [tabela.escolaId, tabela.anoLetivoId], foreignColumns: [anoLetivo.escolaId, anoLetivo.id] }),
    // A migration escreve `on delete set null ("solicitada_por")`: o `set null` inteiro anularia também a escola.
    foreignKey({ name: 'execucao_agente_solicitada_por_da_escola_fk', columns: [tabela.escolaId, tabela.solicitadaPor], foreignColumns: [usuario.escolaId, usuario.id] }).onDelete('set null'),
    uniqueIndex('execucao_agente_chave_na_escola_unica').on(tabela.escolaId, tabela.chaveEnvio),
    // Por pessoa: a eliminação dela (o `on delete set null` da FK `execucao_agente_solicitada_por_da_escola_fk`) acha as execuções por aqui (F3, tarefa 5.0).
    index('execucao_agente_solicitada_por_idx').on(tabela.escolaId, tabela.solicitadaPor).where(sql`${tabela.solicitadaPor} is not null`),
    index('execucao_agente_abertas_idx').on(tabela.escolaId, tabela.estado, tabela.criadaEm).where(sql`${tabela.estado} in ('pendente', 'rodando')`),
    // A medição do alerta `classificacao-atrasada` (classificacao-bncc, 5.0): a `falhou` por `concluida_em` e a `pendente` pelo estado, só das execuções da classificação, que são poucas perto dos turnos do Tutor.
    index('execucao_agente_classificacao_idx').on(tabela.escolaId, tabela.estado, tabela.concluidaEm).where(sql`${tabela.funcao} = 'classificacao_do_material'`),
    // As execuções que pararam no limite da execução (agentes, 1.0; Tech Spec, seção 3): a contagem "hoje e no mês" do painel da Operação, por escola e dia (10.0). Parcial só nessa falha: é rara, e o índice só guarda ela.
    index('execucao_agente_no_limite_idx').on(tabela.escolaId, tabela.concluidaEm).where(sql`${tabela.erro} = 'LIMITE_DA_EXECUCAO'`),
    index('execucao_agente_a_anonimizar_idx').on(tabela.escolaId, tabela.criadaEm).where(sql`${tabela.anonimizadaEm} is null`),
    index('execucao_agente_do_tutor_a_anonimizar_idx')
      .on(tabela.escolaId, tabela.criadaEm)
      .where(sql`${tabela.anonimizadaEm} is null and ${tabela.funcao} = 'tutor_com_o_aluno'`),
    check(
      'execucao_agente_funcao_valida',
      sql`${tabela.funcao} in ('conversa_e_ferramentas', 'correcao_de_objetiva', 'adaptacao', 'tutor_com_o_aluno', 'sinais_para_o_professor', 'resumo_e_alerta', 'classificacao_do_material')`,
    ),
    check(
      'execucao_agente_tarefa_valida',
      sql`${tabela.tarefa} in ('propor_ferramenta', 'gerar_atividade_objetiva', 'gerar_plano_de_aula', 'adaptar_atividade', 'turno_do_tutor', 'relatorio_da_correcao', 'resumo_do_analista', 'classificar_secoes', 'gerar_rubrica')`,
    ),
    check(
      'execucao_agente_tarefa_da_funcao',
      sql`(${tabela.tarefa}, ${tabela.funcao}) in (('propor_ferramenta', 'conversa_e_ferramentas'), ('gerar_atividade_objetiva', 'conversa_e_ferramentas'), ('gerar_plano_de_aula', 'conversa_e_ferramentas'), ('adaptar_atividade', 'adaptacao'), ('turno_do_tutor', 'tutor_com_o_aluno'), ('relatorio_da_correcao', 'correcao_de_objetiva'), ('resumo_do_analista', 'resumo_e_alerta'), ('classificar_secoes', 'classificacao_do_material'), ('gerar_rubrica', 'conversa_e_ferramentas'))`,
    ),
    check('execucao_agente_ano_so_nulo_na_classificacao', sql`${tabela.anoLetivoId} is not null or ${tabela.tarefa} = 'classificar_secoes'`),
    check('execucao_agente_estado_valido', sql`${tabela.estado} in ('pendente', 'rodando', 'concluida', 'falhou')`),
    check('execucao_agente_entrada_da_tarefa', sql`jsonb_typeof(${tabela.entrada}) = 'object' and coalesce(${tabela.entrada} ->> 'tarefa', '') = ${tabela.tarefa}`),
    check(
      'execucao_agente_resultado_so_na_concluida',
      sql`(${tabela.estado} = 'concluida') = (${tabela.resultado} is not null) and (${tabela.resultado} is null or (jsonb_typeof(${tabela.resultado}) = 'object' and coalesce(${tabela.resultado} ->> 'tipo', '') in ('mensagem', 'artefato', 'mensagem_do_tutor', 'lote_de_correcao', 'resumo_do_analista', 'classificacao_do_material')))`,
    ),
    // `FORMATO_DO_CODIGO_DE_ERRO` do contrato (`packages/shared`): código nosso, nunca a mensagem do provedor.
    check('execucao_agente_erro_e_codigo', sql`${tabela.erro} is null or ${tabela.erro} ~ '^[A-Z][A-Z0-9_]{2,63}$'`),
    check('execucao_agente_erro_so_na_que_falhou', sql`(${tabela.estado} = 'falhou') = (${tabela.erro} is not null)`),
    check('execucao_agente_rodando_tem_inicio', sql`${tabela.estado} <> 'rodando' or ${tabela.iniciadaEm} is not null`),
    check('execucao_agente_fim_so_na_terminada', sql`(${tabela.estado} in ('concluida', 'falhou')) = (${tabela.concluidaEm} is not null)`),
  ],
)
