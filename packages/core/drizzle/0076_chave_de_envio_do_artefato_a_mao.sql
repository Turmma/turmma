-- A chave do pedido da escrita à mão (discursiva-e-redacao, tarefa 2.0; regra 80, itens 7 e 9): o clique duplo no `POST /v1/artefatos/a-mao` não grava dois artefatos. Só expande: uma coluna anulável, sem default, e um índice único
-- parcial pela escola; o código anterior continua gravando como gravava (sem a chave, a linha fica fora do índice). Sem `concurrently`: o `migrar` roda tudo numa transação, no deploy, fora do horário letivo, e o `lock_timeout` de 5 s desfaz
-- tudo se a trava da tabela não vier.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
ALTER TABLE "artefato" ADD COLUMN "chave_envio" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "artefato_chave_de_envio_unica" ON "artefato" USING btree ("escola_id","chave_envio") WHERE "artefato"."chave_envio" is not null;
