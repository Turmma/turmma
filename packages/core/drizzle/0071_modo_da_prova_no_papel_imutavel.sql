-- O envio do modo nos dois sentidos e o modo da aplicação que não muda (prova-no-papel, tarefa 3.0; Tech Spec, seção 3, "A 0071"; decisões do Arquiteto de 29/11). Só substitui um gatilho e cria outro, nenhuma coluna: o código anterior continua gravando
-- como gravava (ele nunca grava `envio = 'papel'` nem muda o modo ou as versões de uma aplicação).
-- 1. `tentativa_atividade_envio_do_modo` perde o `WHEN` e a função passa a recusar nos dois sentidos: a tentativa só tem `envio = 'papel'` se a aplicação é `papel_foto`, e a de `papel_foto` só tem `envio = 'papel'` (o `envio` nulo do `comecar` conta como não
--    papel). Antes só o segundo sentido era recusado, e a tentativa online com `envio = 'papel'` fazia o gatilho `resposta_atividade_origem_no_papel` recusar o `PUT` do aluno. A função continua com o mesmo nome (o gatilho do código anterior a chama) e
--    a aplicação que não se acha na escola da tentativa passa: a FK responde, com o erro de um id que não existe (regra 10, item 6). Sem o `WHEN`, o gatilho lê a aplicação pela chave primária em todo INSERT de tentativa e em todo UPDATE do `envio`
--    (o `comecar` e o envio da prova online já eram assim na 0070, cujo `WHEN` só deixava de fora o `envio` papel; a leitura que passa a existir é a do INSERT da tentativa do papel): o k6 de `infra/k6/prova-online.js` mede o custo.
-- 2. `atividade_aplicada_modo_imutavel`: `modo` e `versoes` não mudam depois do INSERT. As versões e as folhas gravadas valem pelo modo e pelas versões do aplicar, e a segunda chamada é outra aplicação, que não esbarra. O `WHEN` deixa de fora o UPDATE que
--    repete o valor (e o que muda `abre_em`, `estado` ou qualquer outra coluna): a função nem roda.
-- Sem `concurrently` e sem `NOT VALID`: nenhum índice nem check novo; o `lock_timeout` de 5 s desfaz a transação se a trava das duas tabelas não vier.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
CREATE OR REPLACE FUNCTION "exigir_envio_papel_na_prova_no_papel"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  papel boolean;
BEGIN
  SELECT "modo" = 'papel_foto' INTO papel FROM "atividade_aplicada" WHERE "escola_id" = NEW."escola_id" AND "id" = NEW."atividade_aplicada_id";
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;
  IF papel <> (NEW."envio" IS NOT DISTINCT FROM 'papel') THEN
    RAISE EXCEPTION 'a tentativa é do papel se e só se a aplicação é do papel' USING ERRCODE = 'check_violation', CONSTRAINT = 'tentativa_atividade_envio_do_modo', TABLE = TG_TABLE_NAME;
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint
DROP TRIGGER "tentativa_atividade_envio_do_modo" ON "tentativa_atividade";--> statement-breakpoint
CREATE TRIGGER "tentativa_atividade_envio_do_modo" BEFORE INSERT OR UPDATE OF "envio" ON "tentativa_atividade"
  FOR EACH ROW EXECUTE FUNCTION "exigir_envio_papel_na_prova_no_papel"();--> statement-breakpoint
CREATE FUNCTION "exigir_modo_e_versoes_imutaveis"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'o modo e as versões da aplicação não mudam depois de gravados' USING ERRCODE = 'check_violation', CONSTRAINT = 'atividade_aplicada_modo_imutavel', TABLE = TG_TABLE_NAME;
END
$$;--> statement-breakpoint
CREATE TRIGGER "atividade_aplicada_modo_imutavel" BEFORE UPDATE OF "modo", "versoes" ON "atividade_aplicada"
  FOR EACH ROW WHEN (OLD."modo" IS DISTINCT FROM NEW."modo" OR OLD."versoes" IS DISTINCT FROM NEW."versoes")
  EXECUTE FUNCTION "exigir_modo_e_versoes_imutaveis"();
