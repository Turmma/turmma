-- A conversa do professor (chat-e-ferramentas-professor, F7, tarefa 1.0; Tech Spec, seções 3 e 7c; regra 80, item 9). **Só expande**: nenhuma coluna nem
-- linha sai, o índice único `thread_agente_uma_por_pessoa` fica (sai na 2.0), e o código anterior continua gravando, porque `titulo` e `atualizada_em`
-- têm padrão. Três coisas:
--
-- (1) `titulo` (1 a 80), `atualizada_em` e `apagada_em` em `thread_agente`. As threads que já existem ficam com o título padrão e com `atualizada_em`
--     na última mensagem delas, ou em `criada_em` quando não há nenhuma: sem o `update`, a data seria a do deploy. A tabela tem uma linha por professor
--     e ano, e o `update` é pequeno;
-- (2) o índice da lista, parcial, das conversas do Assistente não apagadas;
-- (3) o índice `(escola_id, id)`, por onde a troca de nome percorre os títulos em faixas.
--
-- Voltar o código para antes desta migration não pede nada: as colunas sobram, e o `insert` antigo passa.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
ALTER TABLE "thread_agente" ADD COLUMN "titulo" text DEFAULT 'Conversa com o Assistente' NOT NULL;--> statement-breakpoint
ALTER TABLE "thread_agente" ADD COLUMN "atualizada_em" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "thread_agente" ADD COLUMN "apagada_em" timestamp with time zone;--> statement-breakpoint
UPDATE "thread_agente" t SET "atualizada_em" = coalesce(
	(SELECT max(m."criada_em") FROM "mensagem_agente" m WHERE m."escola_id" = t."escola_id" AND m."thread_id" = t."id"),
	t."criada_em"
);--> statement-breakpoint
CREATE INDEX "thread_agente_lista_idx" ON "thread_agente" USING btree ("escola_id","usuario_id","atualizada_em" DESC NULLS FIRST,"id" DESC NULLS FIRST) WHERE "thread_agente"."agente" = 'assistente_de_ensino' and "thread_agente"."apagada_em" is null;--> statement-breakpoint
CREATE INDEX "thread_agente_escola_id_idx" ON "thread_agente" USING btree ("escola_id","id");--> statement-breakpoint
ALTER TABLE "thread_agente" ADD CONSTRAINT "thread_agente_titulo_valido" CHECK (char_length("thread_agente"."titulo") between 1 and 80);