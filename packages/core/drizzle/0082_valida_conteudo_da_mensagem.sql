-- Confere as linhas que já existiam contra o check que a 0081 trocou (chat-e-ferramentas-professor, F7, tarefa 2.0; Tech Spec, seção 3). O `VALIDATE` pede
-- `SHARE UPDATE EXCLUSIVE`, que não barra leitura nem gravação quando roda sozinho.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
ALTER TABLE "mensagem_agente" VALIDATE CONSTRAINT "mensagem_agente_conteudo_do_autor";
