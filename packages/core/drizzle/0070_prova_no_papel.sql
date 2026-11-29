-- A prova no papel (prova-no-papel, tarefa 1.0; Tech Spec, seção 3; regra 80, item 9). Só expande: o código anterior ignora as colunas e as tabelas novas, e nenhuma coluna sai.
-- 1. `atividade_aplicada` ganha `modo` (`default` constante, `online_objetiva`: as linhas de antes ficam como estavam, sem backfill) e `versoes`; `resposta_atividade` ganha `origem`, `registrada_por` e `anulada`, e `alternativa` perde o `not null`
--    (a questão em branco lida ou lançada tem linha, com a origem; antes, em branco não tinha linha). Duas tabelas novas, `versao_da_prova` e `folha_resposta`, ambas com `escola_id` e `ano_letivo_id` e FK composta.
-- 2. Os checks novos em tabela existente entram `NOT VALID` e são validados em seguida, como a 0068. O `migrar` roda tudo numa transação só, então o `VALIDATE` percorre a tabela com a escrita parada: com o volume sintético de hoje cabe, e a partir do
--    staging ele vai para arquivo próprio (`TODO.md`). O check do envio da tentativa é trocado (sai o antigo, entra o novo com `papel`): o código anterior só grava `aluno`, `limite` e `encerramento`, que o novo aceita.
-- 3. Quatro gatilhos escritos à mão, todos que o código anterior **não conhece**, e por isso barram o que ele faria com a prova no papel (`docs/runbook.md`, "Voltar o código da prova no papel"):
--    a. `atividade_aplicada_encerrar_papel`: a aplicação `papel_foto` só passa de `aberta` a `encerrada` com `set_config('educa.encerra_papel', 'sim', true)` na transação (o `encerrarProva` novo o põe, 7.0). Sem ele, a rotina das vencidas e o encerrar
--       anterior falham em vez de corrigir um lote em que o branco contaria como erro. O `WHEN` deixa a aplicação online de fora: a função nem roda.
--    b. `tentativa_atividade_envio_do_modo`: em aplicação `papel_foto` só existe tentativa com `envio = 'papel'`, no INSERT e no `UPDATE OF envio`. É o que fecha o `comecar` anterior (a tentativa nasce sem `envio`) e o envio do aluno. Lê a aplicação pela chave primária, na escola da tentativa: a aplicação de outra escola não se confirma por este gatilho (o `BEFORE` responde antes da FK composta, e o erro tem de ser o da FK, o mesmo de um id que não existe).
--    c. `resposta_atividade_origem_no_papel`: a resposta de tentativa com `envio = 'papel'` exige `origem`. Roda no INSERT antes do `on conflict`, então o `PUT` anterior (sem origem) não grava por cima. O `WHEN` só o dispara sem origem, que é o caso da
--       resposta online: ela custa uma leitura da tentativa pela chave única `(escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id)`, que acha `envio` diferente de `papel`.
--    d. `resposta_atividade_registrada_por_da_equipe`: o autor da resposta é professor ou coordenação da escola (a função da 0023), sem FK, como `aplicada_por`: a eliminação da pessoa não apaga a resposta. O `WHEN` o deixa de fora da resposta online.
-- 4. As tabelas do aluno têm o `on delete cascade` do aluno (regra 20, item 15). O código de `folha_resposta` é único na escola, e só uma folha por aluno e aplicação fica ativa (`substituida_em` nulo). Sem `concurrently`, como a 0068: as tabelas são novas ou
--    não têm volume, o deploy roda fora do horário letivo, e o `lock_timeout` de 5 s desfaz a transação se a trava não vier.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
CREATE TABLE "versao_da_prova" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"escola_id" uuid NOT NULL,
	"ano_letivo_id" uuid NOT NULL,
	"atividade_aplicada_id" uuid NOT NULL,
	"numero" smallint NOT NULL,
	"ordem" jsonb NOT NULL,
	CONSTRAINT "versao_da_prova_numero_unico" UNIQUE("escola_id","atividade_aplicada_id","numero"),
	CONSTRAINT "versao_da_prova_numero_valido" CHECK ("versao_da_prova"."numero" between 1 and 4)
);
--> statement-breakpoint
CREATE TABLE "folha_resposta" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"escola_id" uuid NOT NULL,
	"ano_letivo_id" uuid NOT NULL,
	"atividade_aplicada_id" uuid NOT NULL,
	"aluno_id" uuid NOT NULL,
	"versao" smallint NOT NULL,
	"codigo" text NOT NULL,
	"criada_em" timestamp with time zone DEFAULT now() NOT NULL,
	"substituida_em" timestamp with time zone,
	CONSTRAINT "folha_resposta_codigo_unico" UNIQUE("escola_id","codigo")
);
--> statement-breakpoint
ALTER TABLE "atividade_aplicada" ADD COLUMN "modo" text DEFAULT 'online_objetiva' NOT NULL;--> statement-breakpoint
ALTER TABLE "atividade_aplicada" ADD COLUMN "versoes" smallint;--> statement-breakpoint
ALTER TABLE "resposta_atividade" ALTER COLUMN "alternativa" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "resposta_atividade" ADD COLUMN "origem" text;--> statement-breakpoint
ALTER TABLE "resposta_atividade" ADD COLUMN "registrada_por" uuid;--> statement-breakpoint
ALTER TABLE "resposta_atividade" ADD COLUMN "anulada" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "versao_da_prova" ADD CONSTRAINT "versao_da_prova_escola_id_escola_id_fk" FOREIGN KEY ("escola_id") REFERENCES "public"."escola"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "versao_da_prova" ADD CONSTRAINT "versao_da_prova_aplicacao_do_ano_da_escola_fk" FOREIGN KEY ("escola_id","ano_letivo_id","atividade_aplicada_id") REFERENCES "public"."atividade_aplicada"("escola_id","ano_letivo_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folha_resposta" ADD CONSTRAINT "folha_resposta_escola_id_escola_id_fk" FOREIGN KEY ("escola_id") REFERENCES "public"."escola"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folha_resposta" ADD CONSTRAINT "folha_resposta_aplicacao_do_ano_da_escola_fk" FOREIGN KEY ("escola_id","ano_letivo_id","atividade_aplicada_id") REFERENCES "public"."atividade_aplicada"("escola_id","ano_letivo_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folha_resposta" ADD CONSTRAINT "folha_resposta_aluno_da_escola_fk" FOREIGN KEY ("escola_id","aluno_id") REFERENCES "public"."usuario"("escola_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folha_resposta" ADD CONSTRAINT "folha_resposta_versao_da_prova_fk" FOREIGN KEY ("escola_id","atividade_aplicada_id","versao") REFERENCES "public"."versao_da_prova"("escola_id","atividade_aplicada_id","numero") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "folha_resposta_uma_ativa_por_aluno" ON "folha_resposta" USING btree ("escola_id","atividade_aplicada_id","aluno_id") WHERE "folha_resposta"."substituida_em" is null;--> statement-breakpoint
CREATE INDEX "folha_resposta_aluno_idx" ON "folha_resposta" USING btree ("escola_id","aluno_id");--> statement-breakpoint
ALTER TABLE "tentativa_atividade" DROP CONSTRAINT "tentativa_atividade_envio_valido";--> statement-breakpoint
ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_modo_valido" CHECK ("atividade_aplicada"."modo" in ('online_objetiva', 'papel_foto')) NOT VALID;--> statement-breakpoint
ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_papel_avaliativa_com_janela" CHECK ("atividade_aplicada"."modo" = 'online_objetiva' or ("atividade_aplicada"."avaliativa" and "atividade_aplicada"."abre_em" is not null)) NOT VALID;--> statement-breakpoint
ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_papel_sem_duracao" CHECK ("atividade_aplicada"."modo" = 'online_objetiva' or "atividade_aplicada"."duracao_min" is null) NOT VALID;--> statement-breakpoint
ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_do_modo" CHECK (("atividade_aplicada"."modo" = 'papel_foto') = ("atividade_aplicada"."versoes" is not null) and ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" between 1 and 4)) NOT VALID;--> statement-breakpoint
ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_embaralham" CHECK ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" = 1 or "atividade_aplicada"."embaralhar_questoes" or "atividade_aplicada"."embaralhar_alternativas") NOT VALID;--> statement-breakpoint
ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_origem_valida" CHECK ("resposta_atividade"."origem" is null or "resposta_atividade"."origem" in ('leitura', 'conferida', 'manual')) NOT VALID;--> statement-breakpoint
ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_origem_e_autor_juntos" CHECK (("resposta_atividade"."origem" is null) = ("resposta_atividade"."registrada_por" is null)) NOT VALID;--> statement-breakpoint
ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_alternativa_nula_so_com_origem" CHECK ("resposta_atividade"."alternativa" is not null or "resposta_atividade"."origem" is not null) NOT VALID;--> statement-breakpoint
ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_anulada_valida" CHECK (not "resposta_atividade"."anulada" or ("resposta_atividade"."alternativa" is null and "resposta_atividade"."origem" in ('conferida', 'manual'))) NOT VALID;--> statement-breakpoint
ALTER TABLE "tentativa_atividade" ADD CONSTRAINT "tentativa_atividade_papel_sem_limite" CHECK ("tentativa_atividade"."envio" is distinct from 'papel' or "tentativa_atividade"."limite_base_em" is null) NOT VALID;--> statement-breakpoint
ALTER TABLE "tentativa_atividade" ADD CONSTRAINT "tentativa_atividade_envio_valido" CHECK ("tentativa_atividade"."envio" is null or ("tentativa_atividade"."envio" in ('aluno', 'limite', 'encerramento', 'papel') and "tentativa_atividade"."enviada_em" is not null)) NOT VALID;--> statement-breakpoint
ALTER TABLE "atividade_aplicada" VALIDATE CONSTRAINT "atividade_aplicada_modo_valido";--> statement-breakpoint
ALTER TABLE "atividade_aplicada" VALIDATE CONSTRAINT "atividade_aplicada_papel_avaliativa_com_janela";--> statement-breakpoint
ALTER TABLE "atividade_aplicada" VALIDATE CONSTRAINT "atividade_aplicada_papel_sem_duracao";--> statement-breakpoint
ALTER TABLE "atividade_aplicada" VALIDATE CONSTRAINT "atividade_aplicada_versoes_do_modo";--> statement-breakpoint
ALTER TABLE "atividade_aplicada" VALIDATE CONSTRAINT "atividade_aplicada_versoes_embaralham";--> statement-breakpoint
ALTER TABLE "resposta_atividade" VALIDATE CONSTRAINT "resposta_atividade_origem_valida";--> statement-breakpoint
ALTER TABLE "resposta_atividade" VALIDATE CONSTRAINT "resposta_atividade_origem_e_autor_juntos";--> statement-breakpoint
ALTER TABLE "resposta_atividade" VALIDATE CONSTRAINT "resposta_atividade_alternativa_nula_so_com_origem";--> statement-breakpoint
ALTER TABLE "resposta_atividade" VALIDATE CONSTRAINT "resposta_atividade_anulada_valida";--> statement-breakpoint
ALTER TABLE "tentativa_atividade" VALIDATE CONSTRAINT "tentativa_atividade_papel_sem_limite";--> statement-breakpoint
ALTER TABLE "tentativa_atividade" VALIDATE CONSTRAINT "tentativa_atividade_envio_valido";--> statement-breakpoint
CREATE FUNCTION "exigir_marca_para_encerrar_papel"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF coalesce(current_setting('educa.encerra_papel', true), '') <> 'sim' THEN
    RAISE EXCEPTION 'a prova no papel só se encerra pelo código que a conhece' USING ERRCODE = 'check_violation', CONSTRAINT = 'atividade_aplicada_encerrar_papel', TABLE = TG_TABLE_NAME;
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER "atividade_aplicada_encerrar_papel" BEFORE UPDATE OF "estado" ON "atividade_aplicada"
  FOR EACH ROW WHEN (NEW."modo" = 'papel_foto' AND OLD."estado" = 'aberta' AND NEW."estado" = 'encerrada')
  EXECUTE FUNCTION "exigir_marca_para_encerrar_papel"();--> statement-breakpoint
CREATE FUNCTION "exigir_envio_papel_na_prova_no_papel"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM "atividade_aplicada" WHERE "escola_id" = NEW."escola_id" AND "id" = NEW."atividade_aplicada_id" AND "modo" = 'papel_foto';
  IF FOUND THEN
    RAISE EXCEPTION 'a tentativa da prova no papel só nasce da leitura ou do lançamento' USING ERRCODE = 'check_violation', CONSTRAINT = 'tentativa_atividade_envio_do_modo', TABLE = TG_TABLE_NAME;
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER "tentativa_atividade_envio_do_modo" BEFORE INSERT OR UPDATE OF "envio" ON "tentativa_atividade"
  FOR EACH ROW WHEN (NEW."envio" IS DISTINCT FROM 'papel')
  EXECUTE FUNCTION "exigir_envio_papel_na_prova_no_papel"();--> statement-breakpoint
CREATE FUNCTION "exigir_origem_na_resposta_do_papel"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM "tentativa_atividade" WHERE "escola_id" = NEW."escola_id" AND "ano_letivo_id" = NEW."ano_letivo_id" AND "atividade_aplicada_id" = NEW."atividade_aplicada_id" AND "aluno_id" = NEW."aluno_id" AND "envio" = 'papel';
  IF FOUND THEN
    RAISE EXCEPTION 'a resposta da prova no papel diz como entrou' USING ERRCODE = 'check_violation', CONSTRAINT = 'resposta_atividade_origem_no_papel', TABLE = TG_TABLE_NAME;
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER "resposta_atividade_origem_no_papel" BEFORE INSERT OR UPDATE OF "origem" ON "resposta_atividade"
  FOR EACH ROW WHEN (NEW."origem" IS NULL)
  EXECUTE FUNCTION "exigir_origem_na_resposta_do_papel"();--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "resposta_atividade_registrada_por_da_equipe" AFTER INSERT OR UPDATE OF "escola_id", "registrada_por" ON "resposta_atividade"
  FOR EACH ROW WHEN (NEW."registrada_por" IS NOT NULL)
  EXECUTE FUNCTION "exigir_equipe_da_escola"('registrada_por', 'resposta_atividade_registrada_por_da_escola_fk');
