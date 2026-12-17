-- A suspensão de função pela Turmma (agentes, tarefa 1.0; Tech Spec, seções 3 e 7c; regra 80, item 9). Só expande, e o código anterior continua gravando:
-- nenhuma linha muda, nenhuma coluna sai, e o código anterior não conhece a tabela nova nem a entidade nova da auditoria, de modo que nunca as grava.
-- Quem grava a suspensão é a Operação (3.0 e 4.0), depois desta migration. Três coisas:
--
-- (1) a tabela `suspensao_pela_turmma`, nova e vazia, com `escola_id` nulo na linha "em todas as escolas" (exceção da regra 10, item 1, em `docs/modelo-de-dados.md`)
--     e o único parcial `(funcao, escola_id)` escrito à mão com `NULLS NOT DISTINCT` (o drizzle-kit não o expressa): sem ele, duas suspensões "em todas" da mesma função
--     (escola nula nas duas) não colidiriam. O índice nasce com a tabela, vazia: não segura nada;
-- (2) o check `auditoria_escola_ou_operacao_global` passa a aceitar sem escola também a entidade `suspensao_pela_turmma` (a linha global da auditoria, sempre com
--     `autor_operador`), como a 0052 fez com `job`. O `DROP` e o `ADD CONSTRAINT` seguram `ACCESS EXCLUSIVE` em `auditoria` até o commit, com o `VALIDATE` varrendo a tabela debaixo
--     dela: o `NOT VALID` seguido de `VALIDATE` não alivia a trava, porque o `migrar` aplica tudo numa transação só. A 0029 e a 0052 já o fizeram na tabela inteira, o deploy roda fora do
--     horário letivo, e o `migrar` corre sob `lock_timeout` de 5 s. Quando houver staging ou piloto com volume, o `VALIDATE` vai para uma migration à parte, como a 0058 já registra;
-- (3) o índice parcial `execucao_agente_no_limite_idx` `(escola_id, concluida_em) where erro = 'LIMITE_DA_EXECUCAO'`, que a contagem "paradas no limite" da Operação lê (10.0). Nenhuma linha
--     tem esse erro ainda (o código `LIMITE_DA_EXECUCAO` entra na 8.0), então o índice nasce vazio; criá-lo varre `execucao_agente` com `SHARE` (bloqueia escrita até o commit). É seguro hoje (a
--     tabela ainda não tem o volume do Tutor em produção, e o deploy roda fora do horário letivo); sem `concurrently`, como a Tech Spec do F3, seção 7c, porque o `migrar` usa uma transação.
--
-- Voltar o código para antes desta migration: o `execucaoResponseSchema` antigo recusa `LIMITE_DA_EXECUCAO` e a suspensão da Turmma deixa de valer; o runbook (4.0) manda retomá-las antes.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
CREATE TABLE "suspensao_pela_turmma" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"escola_id" uuid,
	"funcao" text NOT NULL,
	"motivo" text NOT NULL,
	"suspensa_por" text NOT NULL,
	"suspensa_em" timestamp with time zone DEFAULT now() NOT NULL,
	"retomada_por" text,
	"retomada_em" timestamp with time zone,
	CONSTRAINT "suspensao_pela_turmma_funcao_valida" CHECK ("suspensao_pela_turmma"."funcao" in ('conversa_e_ferramentas', 'correcao_de_objetiva', 'adaptacao', 'tutor_com_o_aluno', 'sinais_para_o_professor', 'resumo_e_alerta', 'classificacao_do_material')),
	CONSTRAINT "suspensao_pela_turmma_motivo_valido" CHECK ("suspensao_pela_turmma"."motivo" in ('incidente', 'erro_recorrente', 'troca_de_modelo_ou_prompt', 'revisao_da_aia', 'a_pedido_da_escola')),
	CONSTRAINT "suspensao_pela_turmma_suspensa_por_formato" CHECK ("suspensao_pela_turmma"."suspensa_por" ~ '^[a-z][a-z0-9-]{1,31}$'),
	CONSTRAINT "suspensao_pela_turmma_retomada_por_formato" CHECK ("suspensao_pela_turmma"."retomada_por" is null or "suspensao_pela_turmma"."retomada_por" ~ '^[a-z][a-z0-9-]{1,31}$'),
	CONSTRAINT "suspensao_pela_turmma_retomada_registrada" CHECK (("suspensao_pela_turmma"."retomada_em" is null) = ("suspensao_pela_turmma"."retomada_por" is null)),
	CONSTRAINT "suspensao_pela_turmma_retomada_depois" CHECK ("suspensao_pela_turmma"."retomada_em" is null or "suspensao_pela_turmma"."retomada_em" >= "suspensao_pela_turmma"."suspensa_em")
);
--> statement-breakpoint
ALTER TABLE "auditoria" DROP CONSTRAINT "auditoria_escola_ou_operacao_global";--> statement-breakpoint
ALTER TABLE "suspensao_pela_turmma" ADD CONSTRAINT "suspensao_pela_turmma_escola_id_escola_id_fk" FOREIGN KEY ("escola_id") REFERENCES "public"."escola"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "suspensao_pela_turmma_uma_vigente" ON "suspensao_pela_turmma" USING btree ("funcao","escola_id") NULLS NOT DISTINCT WHERE "suspensao_pela_turmma"."retomada_em" is null;--> statement-breakpoint
CREATE INDEX "execucao_agente_no_limite_idx" ON "execucao_agente" USING btree ("escola_id","concluida_em") WHERE "execucao_agente"."erro" = 'LIMITE_DA_EXECUCAO';--> statement-breakpoint
ALTER TABLE "auditoria" ADD CONSTRAINT "auditoria_escola_ou_operacao_global" CHECK (escola_id is not null or (autor_operador is not null and entidade in ('rede', 'suboperador', 'job', 'suspensao_pela_turmma'))) NOT VALID;--> statement-breakpoint
ALTER TABLE "auditoria" VALIDATE CONSTRAINT "auditoria_escola_ou_operacao_global";