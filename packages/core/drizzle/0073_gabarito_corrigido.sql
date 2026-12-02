-- O gabarito corrigido, a contestação de questão e o lote substituído (correcao-e-atencao, tarefa 1.0; Tech Spec, seções 3 e 7c; regra 80, item 9). Só expande: o código anterior ignora as tabelas e as colunas novas, e nenhuma coluna sai.
-- 1. Duas tabelas novas, `gabarito_corrigido` e `contestacao_de_questao`, ambas com `escola_id` e `ano_letivo_id` e FK composta (a contestação para a tentativa, `on delete cascade`: some com o trabalho do aluno). O autor de cada uma
--    (`corrigido_por`, `decidida_por`) é conferido pelo gatilho `exigir_equipe_da_escola`, da 0023, e não por FK: a eliminação do professor não apaga o gabarito que vale nem a decisão.
-- 2. `entrega` ganha `gabarito` (`smallint[]`, nulo é o gabarito do artefato: o lote de antes não muda) e `substitui_id` (FK composta com a escola e a aplicação, para o lote aprovado que este substitui), os dois só em lote, e o estado `substituida`.
--    Os checks novos em tabela existente entram `NOT VALID` e são validados em seguida, como a 0068 e a 0070. O `migrar` roda tudo numa transação só, então o `VALIDATE` percorre a tabela com a escrita parada: `entrega` e
--    `atividade_aplicada` têm centenas de linhas por escola (a contagem de quando a tarefa foi feita está no documento dela), e cabe. Sem `CONCURRENTLY`, pelo mesmo motivo e porque o deploy roda fora do horário letivo; o `lock_timeout` de 5 s
--    desfaz a transação se a trava não vier.
-- 3. O índice único `entrega_um_lote_por_aplicacao` (um lote não rejeitado por aplicação) sai, e entram dois parciais: **um pendente e um aprovado por aplicação**. Os dois são criados **antes** de o antigo sair, e nenhum dado de antes os
--    viola (o antigo era mais estreito: no máximo um lote que não fosse rejeitado). O pendente e o aprovado passam a conviver: é o lote recorrigido esperando a aprovação. Nenhuma linha vira `substituida` nesta migration: quem a grava é a
--    aprovação do recorrigido (tarefa 5.0), e o código de antes, que não conhece o estado, só o lê depois dela. Voltar o código depois disso é a nota do runbook (Tech Spec, 7c, "Migration e volta").
-- 4. `atividade_aplicada` ganha o índice `(escola_id, artefato_id)`: a correção do gabarito acha as aplicações do artefato, a original e as adaptadas.
-- 5. O gatilho adiado `entrega_lote_aprovado_com_validacao` (D56) passa a valer também para o lote `substituida`: o lote que uma pessoa aprovou e que uma correção nova trocou continua sendo uma correção que chegou ao aluno, e não existe sem o
--    registro da validação, mesmo por SQL direto. A função é a da 0023 com o estado a mais; o gatilho é refeito porque o `WHEN` dele lista os estados. Nenhuma linha de antes tem `substituida`, então nada de antes é reprovado.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
CREATE TABLE "gabarito_corrigido" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"escola_id" uuid NOT NULL,
	"ano_letivo_id" uuid NOT NULL,
	"artefato_id" uuid NOT NULL,
	"questao" smallint NOT NULL,
	"alternativa" smallint NOT NULL,
	"anterior" smallint NOT NULL,
	"corrigido_por" uuid NOT NULL,
	"corrigido_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gabarito_corrigido_escola_ano_id_unico" UNIQUE("escola_id","ano_letivo_id","id"),
	CONSTRAINT "gabarito_corrigido_questao_valida" CHECK ("gabarito_corrigido"."questao" between 1 and 20),
	CONSTRAINT "gabarito_corrigido_alternativa_valida" CHECK ("gabarito_corrigido"."alternativa" between 0 and 3),
	CONSTRAINT "gabarito_corrigido_anterior_valido" CHECK ("gabarito_corrigido"."anterior" between 0 and 3)
);
--> statement-breakpoint
CREATE TABLE "contestacao_de_questao" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"escola_id" uuid NOT NULL,
	"ano_letivo_id" uuid NOT NULL,
	"atividade_aplicada_id" uuid NOT NULL,
	"aluno_id" uuid NOT NULL,
	"questao" smallint NOT NULL,
	"alternativa" smallint NOT NULL,
	"criada_em" timestamp with time zone DEFAULT now() NOT NULL,
	"estado" text DEFAULT 'aberta' NOT NULL,
	"decidida_por" uuid,
	"decidida_em" timestamp with time zone,
	"justificativa" text,
	"gabarito_corrigido_id" uuid,
	CONSTRAINT "contestacao_de_questao_uma_por_aluno_na_questao" UNIQUE("escola_id","atividade_aplicada_id","aluno_id","questao"),
	CONSTRAINT "contestacao_de_questao_questao_valida" CHECK ("contestacao_de_questao"."questao" between 1 and 20),
	CONSTRAINT "contestacao_de_questao_alternativa_valida" CHECK ("contestacao_de_questao"."alternativa" between 0 and 3),
	CONSTRAINT "contestacao_de_questao_estado_valido" CHECK ("contestacao_de_questao"."estado" in ('aberta', 'aceita', 'recusada')),
	CONSTRAINT "contestacao_de_questao_decisao_registrada" CHECK (("contestacao_de_questao"."estado" = 'aberta') = ("contestacao_de_questao"."decidida_por" is null) and ("contestacao_de_questao"."decidida_por" is null) = ("contestacao_de_questao"."decidida_em" is null)),
	CONSTRAINT "contestacao_de_questao_aceita_com_gabarito" CHECK (("contestacao_de_questao"."estado" = 'aceita') = ("contestacao_de_questao"."gabarito_corrigido_id" is not null)),
	CONSTRAINT "contestacao_de_questao_recusada_com_justificativa" CHECK (("contestacao_de_questao"."estado" = 'recusada') = ("contestacao_de_questao"."justificativa" is not null)),
	CONSTRAINT "contestacao_de_questao_justificativa_preenchida" CHECK ("contestacao_de_questao"."justificativa" is null or char_length(btrim("contestacao_de_questao"."justificativa")) between 8 and 500)
);
--> statement-breakpoint
ALTER TABLE "gabarito_corrigido" ADD CONSTRAINT "gabarito_corrigido_escola_id_escola_id_fk" FOREIGN KEY ("escola_id") REFERENCES "public"."escola"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gabarito_corrigido" ADD CONSTRAINT "gabarito_corrigido_artefato_do_ano_da_escola_fk" FOREIGN KEY ("escola_id","ano_letivo_id","artefato_id") REFERENCES "public"."artefato"("escola_id","ano_letivo_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contestacao_de_questao" ADD CONSTRAINT "contestacao_de_questao_escola_id_escola_id_fk" FOREIGN KEY ("escola_id") REFERENCES "public"."escola"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contestacao_de_questao" ADD CONSTRAINT "contestacao_de_questao_tentativa_fk" FOREIGN KEY ("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") REFERENCES "public"."tentativa_atividade"("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contestacao_de_questao" ADD CONSTRAINT "contestacao_de_questao_gabarito_corrigido_fk" FOREIGN KEY ("escola_id","ano_letivo_id","gabarito_corrigido_id") REFERENCES "public"."gabarito_corrigido"("escola_id","ano_letivo_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "gabarito_corrigido_questao_idx" ON "gabarito_corrigido" USING btree ("escola_id","artefato_id","questao","id");--> statement-breakpoint
CREATE INDEX "contestacao_de_questao_aplicacao_idx" ON "contestacao_de_questao" USING btree ("escola_id","atividade_aplicada_id","estado");--> statement-breakpoint
CREATE INDEX "contestacao_de_questao_aluno_idx" ON "contestacao_de_questao" USING btree ("escola_id","aluno_id");--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "gabarito_corrigido_corrigido_por_da_equipe" AFTER INSERT OR UPDATE OF "escola_id", "corrigido_por" ON "gabarito_corrigido"
  FOR EACH ROW EXECUTE FUNCTION "exigir_equipe_da_escola"('corrigido_por', 'gabarito_corrigido_corrigido_por_da_escola_fk');--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "contestacao_de_questao_decidida_por_da_equipe" AFTER INSERT OR UPDATE OF "escola_id", "decidida_por" ON "contestacao_de_questao"
  FOR EACH ROW WHEN (NEW."decidida_por" IS NOT NULL)
  EXECUTE FUNCTION "exigir_equipe_da_escola"('decidida_por', 'contestacao_de_questao_decidida_por_da_escola_fk');--> statement-breakpoint
ALTER TABLE "entrega" ADD COLUMN "gabarito" smallint[];--> statement-breakpoint
ALTER TABLE "entrega" ADD COLUMN "substitui_id" uuid;--> statement-breakpoint
ALTER TABLE "entrega" ADD CONSTRAINT "entrega_substitui_da_aplicacao_fk" FOREIGN KEY ("escola_id","substitui_id","atividade_aplicada_id") REFERENCES "public"."entrega"("escola_id","id","atividade_aplicada_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "entrega_um_pendente_por_aplicacao" ON "entrega" USING btree ("escola_id","atividade_aplicada_id") WHERE "entrega"."atividade_aplicada_id" is not null and "entrega"."estado" = 'pendente';--> statement-breakpoint
CREATE UNIQUE INDEX "entrega_um_aprovado_por_aplicacao" ON "entrega" USING btree ("escola_id","atividade_aplicada_id") WHERE "entrega"."atividade_aplicada_id" is not null and "entrega"."estado" = 'aprovada';--> statement-breakpoint
DROP INDEX "entrega_um_lote_por_aplicacao";--> statement-breakpoint
CREATE INDEX "atividade_aplicada_artefato_idx" ON "atividade_aplicada" USING btree ("escola_id","artefato_id");--> statement-breakpoint
ALTER TABLE "entrega" DROP CONSTRAINT "entrega_estado_valido";--> statement-breakpoint
ALTER TABLE "entrega" ADD CONSTRAINT "entrega_estado_valido" CHECK ("entrega"."estado" in ('pendente', 'aprovada', 'rejeitada', 'substituida')) NOT VALID;--> statement-breakpoint
ALTER TABLE "entrega" ADD CONSTRAINT "entrega_substitui_so_no_lote" CHECK ("entrega"."substitui_id" is null or "entrega"."tipo" = 'lote_de_correcao') NOT VALID;--> statement-breakpoint
ALTER TABLE "entrega" ADD CONSTRAINT "entrega_gabarito_so_no_lote" CHECK ("entrega"."gabarito" is null or "entrega"."tipo" = 'lote_de_correcao') NOT VALID;--> statement-breakpoint
ALTER TABLE "entrega" VALIDATE CONSTRAINT "entrega_estado_valido";--> statement-breakpoint
ALTER TABLE "entrega" VALIDATE CONSTRAINT "entrega_substitui_so_no_lote";--> statement-breakpoint
ALTER TABLE "entrega" VALIDATE CONSTRAINT "entrega_gabarito_so_no_lote";--> statement-breakpoint
DROP TRIGGER "entrega_lote_aprovado_com_validacao" ON "entrega";--> statement-breakpoint
CREATE OR REPLACE FUNCTION "exigir_validacao_do_lote_aprovado"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM "entrega" e WHERE e."escola_id" = NEW."escola_id" AND e."id" = NEW."id" AND e."tipo" = 'lote_de_correcao' AND e."estado" in ('aprovada', 'substituida');
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  PERFORM 1 FROM "validacao_do_lote" v WHERE v."escola_id" = NEW."escola_id" AND v."entrega_id" = NEW."id";
  IF NOT FOUND THEN
    RAISE EXCEPTION 'lote de correção aprovado sem o registro da validação' USING ERRCODE = 'check_violation', CONSTRAINT = 'entrega_lote_aprovado_com_validacao', TABLE = TG_TABLE_NAME;
  END IF;
  RETURN NULL;
END
$$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "entrega_lote_aprovado_com_validacao" AFTER INSERT OR UPDATE OF "estado" ON "entrega"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW."tipo" = 'lote_de_correcao' AND NEW."estado" in ('aprovada', 'substituida'))
  EXECUTE FUNCTION "exigir_validacao_do_lote_aprovado"();
