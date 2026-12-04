-- A contestação aceita assina com o autor da correção (correcao-e-atencao, tarefa 7.0; Tech Spec, seção 3, "A aceita assina com o autor da correção"; regra 70, itens 1 e 6; regra 80, item 9). Só troca gatilhos: nenhuma coluna, índice ou
-- check muda, e o código anterior continua gravando como gravava (a aceita que ele grava, na correção do gabarito, já tem `decidida_por` = `corrigido_por`).
-- 1. `contestacao_de_questao_decidida_por_da_equipe` (0073) passa a valer só sem `gabarito_corrigido_id`, a recusada, como hoje. Na aceita ele recusaria a contestação que nasce depois de o autor da correção ser eliminado: a linha do `usuario`
--    dele não existe mais, e quem decidiu continua sendo quem corrigiu.
-- 2. Entra `contestacao_de_questao_aceita_pelo_autor_da_correcao`: a aceita só entra, e só muda, com `decidida_por` igual ao `corrigido_por` do `gabarito_corrigido` ligado, na mesma escola e no mesmo ano. O banco confere a igualdade, e não a equipe de hoje: o
--    `corrigido_por` já foi conferido como equipe quando o registro entrou (`gabarito_corrigido_corrigido_por_da_equipe`), e nenhum caminho o altera. O erro é `check_violation` com o nome da regra, sem valor na mensagem.
-- Sem `concurrently` e sem `NOT VALID`: nenhum índice nem check; o `lock_timeout` de 5 s desfaz a transação se a trava da tabela não vier.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
DROP TRIGGER "contestacao_de_questao_decidida_por_da_equipe" ON "contestacao_de_questao";--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "contestacao_de_questao_decidida_por_da_equipe" AFTER INSERT OR UPDATE OF "escola_id", "decidida_por" ON "contestacao_de_questao"
  FOR EACH ROW WHEN (NEW."decidida_por" IS NOT NULL AND NEW."gabarito_corrigido_id" IS NULL)
  EXECUTE FUNCTION "exigir_equipe_da_escola"('decidida_por', 'contestacao_de_questao_decidida_por_da_escola_fk');--> statement-breakpoint
CREATE FUNCTION "exigir_autor_da_correcao_na_aceita"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM "gabarito_corrigido" g
    WHERE g."escola_id" = NEW."escola_id"
      AND g."ano_letivo_id" = NEW."ano_letivo_id"
      AND g."id" = NEW."gabarito_corrigido_id"
      AND g."corrigido_por" = NEW."decidida_por";
  IF NOT FOUND THEN
    RAISE EXCEPTION 'a contestação aceita é assinada por quem fez a correção do gabarito' USING ERRCODE = 'check_violation', CONSTRAINT = 'contestacao_de_questao_aceita_pelo_autor_da_correcao', TABLE = TG_TABLE_NAME;
  END IF;
  RETURN NULL;
END
$$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "contestacao_de_questao_aceita_pelo_autor_da_correcao" AFTER INSERT OR UPDATE OF "escola_id", "ano_letivo_id", "decidida_por", "gabarito_corrigido_id" ON "contestacao_de_questao"
  FOR EACH ROW WHEN (NEW."gabarito_corrigido_id" IS NOT NULL)
  EXECUTE FUNCTION "exigir_autor_da_correcao_na_aceita"();
