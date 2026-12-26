-- Várias conversas por professor (chat-e-ferramentas-professor, F7, tarefa 2.0; Tech Spec, seções 3 e 7c; regra 80, item 9). Nenhuma coluna nem linha sai.
--
-- (1) o check do conteúdo passa a aceitar `artefato_gerado`, só do agente, e continua recusando o resto. Entra `NOT VALID`; o `VALIDATE` está na 0082.
--     O migrador aplica as pendentes numa transação só, então no deploy que leva as duas o `VALIDATE` roda ainda com a trava do `ADD`;
-- (2) sai o índice único `thread_agente_uma_por_pessoa`. O código da 1.0 funciona sem ele.
--
-- O `DROP` e o `ADD` pedem `ACCESS EXCLUSIVE`, e o `lock_timeout` de 5 s desfaz a transação se a trava não vier. Voltar o código para antes da 1.0 pede o bloco
-- "Voltar o código depois da F7 (rollback)" do `docs/runbook.md`, que junta as conversas e recria o índice.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
ALTER TABLE "mensagem_agente" DROP CONSTRAINT "mensagem_agente_conteudo_do_autor";--> statement-breakpoint
DROP INDEX "thread_agente_uma_por_pessoa";--> statement-breakpoint
ALTER TABLE "mensagem_agente" ADD CONSTRAINT "mensagem_agente_conteudo_do_autor" CHECK (jsonb_typeof("mensagem_agente"."conteudo") = 'object' and (coalesce("mensagem_agente"."conteudo" ->> 'tipo', '') = 'texto' or ("mensagem_agente"."autor" = 'agente' and coalesce("mensagem_agente"."conteudo" ->> 'tipo', '') in ('proposta_de_ferramenta', 'artefato_gerado')))) NOT VALID;