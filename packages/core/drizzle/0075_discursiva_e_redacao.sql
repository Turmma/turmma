-- Discursiva e redação (discursiva-e-redacao, tarefa 1.0; Tech Spec, seções 3, 7 e 7c; D55, D56; regra 10; regra 70, item 2a; regra 80, itens 8 e 9). Só expande: duas tabelas, três colunas em `atividade_aplicada`, uma unicidade em
-- `validacao_do_lote`, o check de contagem de `correcao` trocado por um mais largo (aceita `total = 0`, a atividade só discursiva) e três gatilhos. Nenhuma coluna sai nem muda de nome, e o código anterior continua gravando como gravava.
-- O drizzle-kit gera as FKs antes da unicidade que uma delas referencia: a ordem abaixo é a que o banco aceita, escrita à mão.
-- O `migrar` aplica tudo numa transação, sob `lock_timeout`: se a trava de uma tabela não vier em 5 s, a migration inteira é desfeita. Roda no deploy, fora do horário letivo.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
-- 1. As duas tabelas novas, vazias: o texto do aluno e o juízo do professor sobre ele.
CREATE TABLE "resposta_discursiva" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"escola_id" uuid NOT NULL,
	"ano_letivo_id" uuid NOT NULL,
	"atividade_aplicada_id" uuid NOT NULL,
	"aluno_id" uuid NOT NULL,
	"numero" smallint NOT NULL,
	"texto" text NOT NULL,
	"sequencia" bigint DEFAULT 0 NOT NULL,
	"respondida_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resposta_discursiva_numero_valido" CHECK ("resposta_discursiva"."numero" between 1 and 20),
	CONSTRAINT "resposta_discursiva_texto_valido" CHECK (char_length("resposta_discursiva"."texto") <= 5000)
);--> statement-breakpoint
CREATE TABLE "correcao_discursiva" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"escola_id" uuid NOT NULL,
	"ano_letivo_id" uuid NOT NULL,
	"atividade_aplicada_id" uuid NOT NULL,
	"aluno_id" uuid NOT NULL,
	"numero" smallint NOT NULL,
	"versao" smallint NOT NULL,
	"niveis" smallint[],
	"devolutiva" text,
	"cega" boolean NOT NULL,
	"corrigida_por" uuid NOT NULL,
	"corrigida_em" timestamp with time zone DEFAULT now() NOT NULL,
	"aprovada_em" timestamp with time zone,
	"validacao_id" uuid,
	CONSTRAINT "correcao_discursiva_numero_valido" CHECK ("correcao_discursiva"."numero" between 1 and 20),
	CONSTRAINT "correcao_discursiva_devolutiva_valida" CHECK (char_length("correcao_discursiva"."devolutiva") <= 3000)
);--> statement-breakpoint
-- 2. `atividade_aplicada`: as duas escolhas nascem ligadas (default constante, que não reescreve a tabela).
ALTER TABLE "atividade_aplicada" ADD COLUMN "mostrar_rubrica" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "atividade_aplicada" ADD COLUMN "correcao_cega" boolean DEFAULT true NOT NULL;--> statement-breakpoint
-- 3. A semente da correção cega, em passos, para a tabela não ser reescrita: a coluna entra sem default; o default vem em comando à parte, e vale só para o que se inserir depois (o insert do código anterior, que não a manda, a herda);
--    o `UPDATE` preenche as aplicações de antes, uma semente por linha; e o check de presença entra `NOT VALID` e é validado.
ALTER TABLE "atividade_aplicada" ADD COLUMN "semente_da_cega" uuid;--> statement-breakpoint
ALTER TABLE "atividade_aplicada" ALTER COLUMN "semente_da_cega" SET DEFAULT gen_random_uuid();--> statement-breakpoint
UPDATE "atividade_aplicada" SET "semente_da_cega" = gen_random_uuid() WHERE "semente_da_cega" IS NULL;--> statement-breakpoint
-- O `NOT VALID` seguido de `VALIDATE` não alivia a trava aqui: o `migrar` aplica tudo numa transação, e o `ALTER TABLE` segura `ACCESS EXCLUSIVE` em `atividade_aplicada` (e, abaixo, em `correcao`) até o commit, com o `VALIDATE` varrendo a
-- tabela debaixo dela (como na 0049). É seguro hoje: só há dado sintético, e o deploy roda fora do horário letivo.
ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_semente_presente" CHECK ("atividade_aplicada"."semente_da_cega" is not null) NOT VALID;--> statement-breakpoint
ALTER TABLE "atividade_aplicada" VALIDATE CONSTRAINT "atividade_aplicada_semente_presente";--> statement-breakpoint
-- 4. A atividade só discursiva tem a correção com `total = 0`. O check troca pelo mais largo.
ALTER TABLE "correcao" DROP CONSTRAINT "correcao_contagem_valida";--> statement-breakpoint
ALTER TABLE "correcao" ADD CONSTRAINT "correcao_contagem_valida" CHECK ("correcao"."total" between 0 and 20 and "correcao"."acertos" >= 0 and "correcao"."em_branco" >= 0 and "correcao"."acertos" + "correcao"."em_branco" <= "correcao"."total") NOT VALID;--> statement-breakpoint
ALTER TABLE "correcao" VALIDATE CONSTRAINT "correcao_contagem_valida";--> statement-breakpoint
-- 5. O alvo da FK da versão aprovada, antes das FKs; depois as FKs compostas (a tentativa com `on delete cascade`) e os índices, todos pela escola.
ALTER TABLE "validacao_do_lote" ADD CONSTRAINT "validacao_do_lote_escola_id_aplicacao_unico" UNIQUE("escola_id","id","atividade_aplicada_id");--> statement-breakpoint
ALTER TABLE "correcao_discursiva" ADD CONSTRAINT "correcao_discursiva_escola_id_escola_id_fk" FOREIGN KEY ("escola_id") REFERENCES "public"."escola"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "correcao_discursiva" ADD CONSTRAINT "correcao_discursiva_tentativa_fk" FOREIGN KEY ("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") REFERENCES "public"."tentativa_atividade"("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "correcao_discursiva" ADD CONSTRAINT "correcao_discursiva_validacao_da_aplicacao_fk" FOREIGN KEY ("escola_id","validacao_id","atividade_aplicada_id") REFERENCES "public"."validacao_do_lote"("escola_id","id","atividade_aplicada_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resposta_discursiva" ADD CONSTRAINT "resposta_discursiva_escola_id_escola_id_fk" FOREIGN KEY ("escola_id") REFERENCES "public"."escola"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resposta_discursiva" ADD CONSTRAINT "resposta_discursiva_tentativa_fk" FOREIGN KEY ("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") REFERENCES "public"."tentativa_atividade"("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "correcao_discursiva_uma_por_versao" ON "correcao_discursiva" USING btree ("escola_id","atividade_aplicada_id","aluno_id","numero","versao");--> statement-breakpoint
CREATE UNIQUE INDEX "correcao_discursiva_uma_pendente" ON "correcao_discursiva" USING btree ("escola_id","atividade_aplicada_id","aluno_id","numero") WHERE "correcao_discursiva"."aprovada_em" is null;--> statement-breakpoint
CREATE INDEX "correcao_discursiva_numero_idx" ON "correcao_discursiva" USING btree ("escola_id","atividade_aplicada_id","numero");--> statement-breakpoint
CREATE INDEX "correcao_discursiva_aluno_idx" ON "correcao_discursiva" USING btree ("escola_id","aluno_id");--> statement-breakpoint
CREATE INDEX "correcao_discursiva_corrigida_por_idx" ON "correcao_discursiva" USING btree ("escola_id","corrigida_por");--> statement-breakpoint
CREATE UNIQUE INDEX "resposta_discursiva_uma_por_numero" ON "resposta_discursiva" USING btree ("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id","numero");--> statement-breakpoint
CREATE INDEX "resposta_discursiva_aluno_idx" ON "resposta_discursiva" USING btree ("escola_id","aluno_id");--> statement-breakpoint
-- 6. Quem corrige é da equipe da escola, professor ou coordenação, nunca aluno e nunca vazio (a coluna é `NOT NULL`): a IA não tem como ser autora (D55). Sem FK, para a eliminação da pessoa não apagar quem corrigiu. É a função da 0023.
CREATE CONSTRAINT TRIGGER "correcao_discursiva_corrigida_por_da_equipe" AFTER INSERT OR UPDATE OF "escola_id", "corrigida_por" ON "correcao_discursiva"
  FOR EACH ROW EXECUTE FUNCTION "exigir_equipe_da_escola"('corrigida_por', 'correcao_discursiva_corrigida_por_da_escola_fk');--> statement-breakpoint
-- 7. A versão aprovada não muda nem sai: o que muda é uma versão nova. O `delete` passa quando a tentativa já não existe: é a cascata do expurgo do ano e da eliminação do aluno, que apaga a tentativa primeiro, no mesmo comando. No `update` a
--    tentativa sempre existe (a FK), e ele é sempre recusado. A leitura é pela escola, pelo ano e pela chave da tentativa. A pendente (`aprovada_em` nulo) muda e sai à vontade, e é o `update` dela que a aprova.
CREATE FUNCTION "recusar_mudanca_na_correcao_aprovada"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM "tentativa_atividade" t
    WHERE t."escola_id" = OLD."escola_id"
      AND t."ano_letivo_id" = OLD."ano_letivo_id"
      AND t."atividade_aplicada_id" = OLD."atividade_aplicada_id"
      AND t."aluno_id" = OLD."aluno_id";
  IF NOT FOUND THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'a correção aprovada não muda nem sai: o que muda é uma versão nova' USING ERRCODE = 'check_violation', CONSTRAINT = 'correcao_discursiva_aprovada_imutavel', TABLE = TG_TABLE_NAME;
END
$$;--> statement-breakpoint
CREATE TRIGGER "correcao_discursiva_aprovada_imutavel" BEFORE UPDATE OR DELETE ON "correcao_discursiva"
  FOR EACH ROW WHEN (OLD."aprovada_em" IS NOT NULL) EXECUTE FUNCTION "recusar_mudanca_na_correcao_aprovada"();--> statement-breakpoint
-- 8. A validação do lote (D56) só entra com toda resposta não vazia dos alunos do lote corrigida por uma pessoa. Não vazia é a que tem algum caractere que não seja espaço, tabulação ou quebra de linha. Qualquer versão conta, a pendente
--    também: é a aprovação que a marca, na mesma transação, depois da validação. A versão achada fica travada (`for share`) até o commit, para não ser apagada entre a conferência e a aprovação. São leituras de uma tabela só, cada uma pelo
--    prefixo de um índice único, pela escola (regra 10, item 3; regra 80, item 7).
CREATE FUNCTION "exigir_discursivas_do_lote_corrigidas"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  escrita record;
BEGIN
  FOR escrita IN
    SELECT r."aluno_id", r."numero" FROM "resposta_discursiva" r
    WHERE r."escola_id" = NEW."escola_id" AND r."ano_letivo_id" = NEW."ano_letivo_id" AND r."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND r."texto" ~ '\S'
  LOOP
    PERFORM 1 FROM "correcao" c WHERE c."escola_id" = NEW."escola_id" AND c."entrega_id" = NEW."entrega_id" AND c."aluno_id" = escrita."aluno_id";
    IF NOT FOUND THEN
      CONTINUE;
    END IF;
    PERFORM 1 FROM "correcao_discursiva" d
      WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."aluno_id" = escrita."aluno_id" AND d."numero" = escrita."numero"
      FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'há discursiva do lote sem a correção do professor' USING ERRCODE = 'check_violation', CONSTRAINT = 'validacao_do_lote_discursivas_corrigidas', TABLE = TG_TABLE_NAME;
    END IF;
  END LOOP;
  RETURN NULL;
END
$$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "validacao_do_lote_discursivas_corrigidas" AFTER INSERT OR UPDATE OF "escola_id", "ano_letivo_id", "entrega_id", "atividade_aplicada_id" ON "validacao_do_lote"
  FOR EACH ROW EXECUTE FUNCTION "exigir_discursivas_do_lote_corrigidas"();
