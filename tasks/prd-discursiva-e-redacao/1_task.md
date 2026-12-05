# Tarefa 1.0 — O banco guarda a resposta e a correção da discursiva, e recusa o que a D55 proíbe

**Funcionalidade:** discursiva-e-redacao · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

A `0075` cria `resposta_discursiva` e `correcao_discursiva`, e o banco recusa correção sem pessoa da equipe, mudança na
aprovada, validação com discursiva pendente e duas pendentes da mesma resposta; expurgo e eliminação as apagam em cascata.

## Contexto necessário

- `techspec.md` §3, §7 (linhas "Campos novos" e "Retenção"), §7b(c), §7c ("Índices", "Migration e volta")
- `prd.md` §6, §8
- `cenarios.md` §1 (RF15: gatilho e FK composta; RF16: imutável), §3 ("Índice parcial"), §4 (terceira linha), §5 (quatro
  primeiras linhas)
- `revisao-spec.md`, rodada 5, recomendações 2 e 3
- `.claude/rules/10` (1, 2), `20` (1, 15, 16), `70` (2a), `80` (8, 9)
- Código: `packages/core/drizzle/0023_mvp_restricoes.sql` (o gatilho de autor `correcao_destaque_aberto_por_da_equipe`); a
  `0049` (preenchimento no `migrar`); `packages/core/src/db/schema/resposta-atividade.ts` (FK composta para a
  tentativa, `on delete cascade`); `packages/core/src/retencao/expurgo-da-escola.repository.ts:41`

## Subtarefas

- [x] 1.1 — Schema das duas tabelas e das colunas `mostrar_rubrica`, `correcao_cega` e `semente_da_cega`; exportação no barril
- [x] 1.2 — `0075`: tabelas, FK compostas, índices pela escola, o único parcial, o índice único novo em `validacao_do_lote`; o
  check de `correcao` com `total = 0` e a semente nos passos da §3 (`NOT VALID` e `VALIDATE`, com o comentário da trava)
- [x] 1.3 — Os três gatilhos da §3. O de imutável recusa `update` e `delete` da aprovada e deixa passar o `delete` sem a
  tentativa (a cascata); o comentário diz isso
- [x] 1.4 — `classificacao.ts`: as duas em `trabalho_do_aluno`, pelo `aluno_id`
- [x] 1.5 — `mvp-tables.int.test.ts`: `devolutiva` só em `correcao_discursiva`, pelo nome; as tabelas novas nas listas
- [x] 1.6 — `docs/lgpd.md` ("Resposta de avaliação" sem o "sem texto"; o texto; nível e devolutiva com autor e hora,
  `corrigida_por` sem FK); `docs/modelo-de-dados.md`; `TODO.md`: tolerância ou pouso antes da primeira escola real (§7c)
- [x] 1.7 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/db/schema/discursiva.ts` | novo |
| `packages/core/src/db/schema/atividade-aplicada.ts` | alterado |
| `packages/core/src/index.ts` | alterado |
| `packages/core/drizzle/0075_discursiva_e_redacao.sql` | novo |
| `packages/core/drizzle/meta/` | novo e alterado |
| `packages/core/src/db/schema/discursiva.int.test.ts` | novo |
| `packages/core/src/db/migracao-f6c.int.test.ts` | novo |
| `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` | alterado |
| `packages/shared/src/privacidade/classificacao.ts` | alterado |
| `apps/worker/test/expurgo-da-escola.int.test.ts` | alterado |
| `apps/api/test/ciclo-de-vida.int.test.ts` | alterado |
| `docs/lgpd.md` `docs/modelo-de-dados.md` `TODO.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `corrigida_por` nulo; um aluno | integração | gatilho da equipe | o professor passa | `discursiva.int.test.ts › correção sem autor, com um aluno ou com o professor de outra escola é recusada` |
| `update` e `delete` na aprovada, com a tentativa | integração | imutável | a pendente muda e sai | `discursiva.int.test.ts › a aprovada não muda nem sai enquanto a tentativa existe` |
| validação com resposta não vazia sem correção | integração | gatilho da validação | só espaços e sem linha não pedem | `discursiva.int.test.ts › resposta escrita sem correção segura a validação`; `› sem linha, ou só com espaço, tabulação e quebra de linha, é em branco` |
| `validacao_id` de outra escola; de outra aplicação | integração | FK composta | a da mesma passa | `discursiva.int.test.ts › a validação ligada à versão é a da mesma escola e da mesma aplicação` |
| duas pendentes da mesma resposta | integração | 23505 | duas aprovadas de versões diferentes passam | `discursiva.int.test.ts › duas pendentes da mesma resposta não existem, nem gravadas ao mesmo tempo` |
| texto de 5.001 | integração | check do texto | 5.000 passa | `discursiva.int.test.ts › o texto vai até 5.000 caracteres` |
| `numero` 0 e 21 | integração | check do número | 1 e 20 passam | `discursiva.int.test.ts › o número vai de 1 a 20, na resposta e na correção` |
| `correcao` com `total = 0` | integração | check novo | negativo recusado | `discursiva.int.test.ts › aceita `total = 0`, a atividade só discursiva` |
| insert antigo em `atividade_aplicada`, sem semente | integração | herda o default | | `migracao-f6c.int.test.ts › a aplicação que o código anterior grava, sem semente nem escolhas, herda as três` |
| aplicação de antes da `0075` | integração | ganha semente, encerra, muda a janela | duas antigas, sementes diferentes | `migracao-f6c.int.test.ts › cada aplicação de antes ganha a sua semente` |
| `NOT VALID` validados no fim; nenhuma coluna sai | integração | só expande | | `migracao-f6c.int.test.ts › os checks que a migration cria `NOT VALID` ficam validados`; `› só expande` |
| expurgo com aprovada, substituída e pendente | integração | somem com a tentativa | o mesmo aluno noutro ano fica; a escola B fica | `expurgo-da-escola.int.test.ts › o ano vencido apaga com a tentativa o texto e a correção aprovada, a substituída e a pendente` |
| eliminação com as três versões | integração | somem na transação | as do colega ficam | `ciclo-de-vida.int.test.ts › a discursiva (discursiva-e-redacao, 1.0): eliminar o aluno apaga o texto e as correções dele` |
| índices das duas tabelas | integração | começam pela escola | | `mvp-tables.int.test.ts › regra 80, item 8: nas tabelas que crescem com o aluno`; `arquivo-do-titular.int.test.ts › as leituras do arquivo em tabelas que crescem com o aluno descem pelo índice da pessoa` |
| `devolutiva` em outra tabela do MVP | integração | recusada | | `mvp-tables.int.test.ts › D55: a palavra proibida é recusada em qualquer outra tabela` |
| arquivo do titular, o do aluno, nas duas versões (triagem) | integração | texto e toda versão aprovada; a pendente sem conteúdo | sem `corrigida_por`; o colega e a escola B fora | `arquivo-do-titular.int.test.ts › o aluno: o texto, a correção aprovada e a substituída com nível e devolutiva` |
| arquivo de quem corrigiu (triagem) | integração | só o ato; a atividade sem a semente | o professor que não corrigiu não tem a tabela | `arquivo-do-titular.int.test.ts › quem corrigiu: só o ato` |
| as duas tabelas em `tabelas-do-nucleo.mjs` (`cenarios.md` §4) | unidade | tabela nova fora da lista escapa da guarda | tirar uma das duas linhas fica vermelho | `tabelas-do-nucleo.test.ts › tem toda tabela que o núcleo exporta` |

## Como testar

- Restrições: `packages/core/src/db/schema/prova-no-papel.int.test.ts › cada check que a migration cria está no schema…` (153) e
  `› os onze checks… NOT VALID ficam validados…` (191); dado antigo: `correcao-e-atencao.int.test.ts › o lote que o código
  anterior grava…` (236).
- Migration sobre dado de antes: `packages/core/src/db/migracao-f4b.int.test.ts` (o `scratch` por `statement-breakpoint`, 184).
- Expurgo: `apps/worker/test/expurgo-da-escola.int.test.ts › o ano vencido apaga a contestação com a tentativa…` (738).
  Eliminação: `apps/api/test/ciclo-de-vida.int.test.ts › a correção do gabarito… eliminar o aluno…` (481).
- Comando: `npx vitest run --project integracao packages/core/src/db/schema/discursiva.int.test.ts packages/core/src/db/migracao-f6c.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

Contratos e rotas (2.0 em diante); do arquivo do titular, o que a 10.0 confere com as rotas da 9.0; runbook da volta (6.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| `mvp-tables.int.test.ts` aceita, além de `correcao_discursiva.devolutiva` (1.5), a coluna `atividade_aplicada.mostrar_rubrica`, só nessa tabela, pelo nome e exigindo `boolean` | a lista de palavras proibidas pela D55 casa "rubrica", e a coluna é a escolha de mostrá-la ao aluno, que o §3 define; renomear mudaria o contrato. Triagem do Arquiteto (DETALHE) | `techspec.md` §7b(c); `cenarios.md` §1, a linha do §7b(c) |
| As leituras do arquivo do titular das duas tabelas, as colunas novas de `atividade_aplicada` (`semente_da_cega` em `fora`) e o caso em `arquivo-do-titular.int.test.ts` entram na 1.0, e não na 10.0 ("Fora do escopo"). Arquivos além dos previstos: `leitura-do-titular.ts` e o teste dele, `arquivo-do-titular.int.test.ts` | `CLASSIFICACAO_DAS_TABELAS` é lista fechada: a tabela com `entra: true` sem leitura, e a coluna sem destino, deixam a unidade vermelha na própria tarefa que cria a tabela. Triagem do Arquiteto (DETALHE) | `techspec.md` §7, linha "Arquivo do titular", e §7b(c); `cenarios.md` §5, a linha "Arquivo do titular, versão do aluno e da coordenação"; `10_task.md` |
| Três índices a mais: `resposta_discursiva (escola, aluno)`, `correcao_discursiva (escola, aluno)` e `(escola, corrigida_por)` | as leituras do arquivo são pela pessoa, e nenhum índice previsto serve a elas (regra 80, item 8) | `techspec.md` §7c, linha "Índices"; `cenarios.md` §5, a linha "Plano: as leituras do arquivo" |
| No gatilho da validação, "resposta do lote" é a do aluno com `correcao` naquela entrega, e não vazia é a que casa `texto ~ '\S'` (só espaço, tabulação e quebra de linha é em branco) | o §3 dizia "toda resposta não vazia do lote" sem dizer como o banco decide as duas coisas. O serviço (6.0, 7.0) não pode tratar como em branco mais que isso | `techspec.md` §3, o parágrafo dos gatilhos; `cenarios.md` §1, a linha do RF15 "O gatilho da validação, no banco" |
| `apps/api/test/sessao.fixture.ts`, fora dos arquivos previstos: a limpeza apaga `validacao_do_lote` depois de `tentativa_atividade` | a versão aprovada aponta para a validação (FK sem cascata) e o gatilho não a deixa apagar direto: só sai com a tentativa. Com a ordem antiga o `fechar` quebra na FK. Nenhum caminho de produção apaga validação | `techspec.md` §3, o fim do parágrafo dos gatilhos; `cenarios.md` §1, a linha do RF15 "A validação apontada por uma versão aprovada" |
| `respostaDiscursiva` e `correcaoDiscursiva` entram em `tools/guardas/tabelas-do-nucleo.mjs`, fora dos arquivos previstos | a guarda `tabelas-do-nucleo.test.ts` exige toda tabela nova ali; sem a linha a unidade fica vermelha | `techspec.md` §3, o fim do parágrafo dos gatilhos; `cenarios.md` §4, a linha das duas tabelas em `tabelas-do-nucleo.mjs` |

## Mutações

--faltando: 0 linhas (67 blocos, 4 motivos)

Os blocos da migration rodam nos dois testes que montam um banco descartável pela pasta de migrations (`discursiva.int.test.ts` e `migracao-f6c.int.test.ts`); os do schema quebram a igualdade que os casos "o schema do Drizzle e a migration 0075 dizem o mesmo" conferem. Sem bloco próprio, por não mudarem resultado nenhum: nas leituras dos gatilhos, a cláusula `t."escola_id" = OLD."escola_id"` e a `t."ano_letivo_id" = OLD."ano_letivo_id"`, e as de escola e de ano das três leituras do lote, porque o id da aplicação e o do aluno são únicos no banco e a aplicação tem um ano só: elas estão ali pelo escopo (regra 10) e pelo prefixo do índice. Nas leituras do arquivo, `t.escola_id = ${escolaId}` pelo mesmo motivo: o titular é de uma escola só, e o caso do aluno confere que a escola B não entra.

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › o número vai de 1 a 20
-	CONSTRAINT "resposta_discursiva_numero_valido" CHECK ("resposta_discursiva"."numero" between 1 and 20),
+	CONSTRAINT "resposta_discursiva_numero_valido" CHECK ("resposta_discursiva"."numero" between 0 and 21),
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › o texto vai até 5.000
-	CONSTRAINT "resposta_discursiva_texto_valido" CHECK (char_length("resposta_discursiva"."texto") <= 5000)
+	CONSTRAINT "resposta_discursiva_texto_valido" CHECK (char_length("resposta_discursiva"."texto") <= 5001)
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › o número vai de 1 a 20
-	CONSTRAINT "correcao_discursiva_numero_valido" CHECK ("correcao_discursiva"."numero" between 1 and 20),
+	CONSTRAINT "correcao_discursiva_numero_valido" CHECK ("correcao_discursiva"."numero" between 0 and 21),
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › a devolutiva vai até 3.000
-	CONSTRAINT "correcao_discursiva_devolutiva_valida" CHECK (char_length("correcao_discursiva"."devolutiva") <= 3000)
+	CONSTRAINT "correcao_discursiva_devolutiva_valida" CHECK (char_length("correcao_discursiva"."devolutiva") <= 3001)
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/migracao-f6c.int.test.ts › a aplicação que o código anterior grava
-ALTER TABLE "atividade_aplicada" ALTER COLUMN "semente_da_cega" SET DEFAULT gen_random_uuid();--> statement-breakpoint
+SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/migracao-f6c.int.test.ts › a migration roda sobre o dado de antes
-UPDATE "atividade_aplicada" SET "semente_da_cega" = gen_random_uuid() WHERE "semente_da_cega" IS NULL;--> statement-breakpoint
+SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/migracao-f6c.int.test.ts › só expande
-ALTER TABLE "atividade_aplicada" ADD COLUMN "semente_da_cega" uuid;--> statement-breakpoint
+ALTER TABLE "atividade_aplicada" ADD COLUMN "semente_da_cega" uuid DEFAULT gen_random_uuid();--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/migracao-f6c.int.test.ts › a aplicação que o código anterior grava
-ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_semente_presente" CHECK ("atividade_aplicada"."semente_da_cega" is not null) NOT VALID;--> statement-breakpoint
+ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_semente_presente" CHECK (true) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/migracao-f6c.int.test.ts › os checks que a migration cria
-ALTER TABLE "atividade_aplicada" VALIDATE CONSTRAINT "atividade_aplicada_semente_presente";--> statement-breakpoint
+SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › aceita `total = 0`
-ALTER TABLE "correcao" ADD CONSTRAINT "correcao_contagem_valida" CHECK ("correcao"."total" between 0 and 20 and "correcao"."acertos" >= 0 and "correcao"."em_branco" >= 0 and "correcao"."acertos" + "correcao"."em_branco" <= "correcao"."total") NOT VALID;--> statement-breakpoint
+ALTER TABLE "correcao" ADD CONSTRAINT "correcao_contagem_valida" CHECK ("correcao"."total" between 1 and 20 and "correcao"."acertos" >= 0 and "correcao"."em_branco" >= 0 and "correcao"."acertos" + "correcao"."em_branco" <= "correcao"."total") NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/migracao-f6c.int.test.ts › os checks que a migration cria
-ALTER TABLE "correcao" VALIDATE CONSTRAINT "correcao_contagem_valida";--> statement-breakpoint
+SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › pelo catálogo: cada tabela nova tem a FK da escola
-ALTER TABLE "correcao_discursiva" ADD CONSTRAINT "correcao_discursiva_escola_id_escola_id_fk" FOREIGN KEY ("escola_id") REFERENCES "public"."escola"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
+ALTER TABLE "correcao_discursiva" ADD CONSTRAINT "correcao_discursiva_escola_id_escola_id_fk" FOREIGN KEY ("escola_id") REFERENCES "public"."escola"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › apagar a tentativa leva o texto
-ALTER TABLE "correcao_discursiva" ADD CONSTRAINT "correcao_discursiva_tentativa_fk" FOREIGN KEY ("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") REFERENCES "public"."tentativa_atividade"("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
+ALTER TABLE "correcao_discursiva" ADD CONSTRAINT "correcao_discursiva_tentativa_fk" FOREIGN KEY ("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") REFERENCES "public"."tentativa_atividade"("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › a validação ligada à versão
-ALTER TABLE "correcao_discursiva" ADD CONSTRAINT "correcao_discursiva_validacao_da_aplicacao_fk" FOREIGN KEY ("escola_id","validacao_id","atividade_aplicada_id") REFERENCES "public"."validacao_do_lote"("escola_id","id","atividade_aplicada_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
+SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › pelo catálogo: cada tabela nova tem a FK da escola
-ALTER TABLE "resposta_discursiva" ADD CONSTRAINT "resposta_discursiva_escola_id_escola_id_fk" FOREIGN KEY ("escola_id") REFERENCES "public"."escola"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
+ALTER TABLE "resposta_discursiva" ADD CONSTRAINT "resposta_discursiva_escola_id_escola_id_fk" FOREIGN KEY ("escola_id") REFERENCES "public"."escola"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › apagar a tentativa leva o texto
-ALTER TABLE "resposta_discursiva" ADD CONSTRAINT "resposta_discursiva_tentativa_fk" FOREIGN KEY ("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") REFERENCES "public"."tentativa_atividade"("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
+ALTER TABLE "resposta_discursiva" ADD CONSTRAINT "resposta_discursiva_tentativa_fk" FOREIGN KEY ("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") REFERENCES "public"."tentativa_atividade"("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › a versão é uma só por resposta
-CREATE UNIQUE INDEX "correcao_discursiva_uma_por_versao" ON "correcao_discursiva" USING btree ("escola_id","atividade_aplicada_id","aluno_id","numero","versao");--> statement-breakpoint
+CREATE INDEX "correcao_discursiva_uma_por_versao" ON "correcao_discursiva" USING btree ("escola_id","atividade_aplicada_id","aluno_id","numero","versao");--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › duas pendentes da mesma resposta
-CREATE UNIQUE INDEX "correcao_discursiva_uma_pendente" ON "correcao_discursiva" USING btree ("escola_id","atividade_aplicada_id","aluno_id","numero") WHERE "correcao_discursiva"."aprovada_em" is null;--> statement-breakpoint
+CREATE UNIQUE INDEX "correcao_discursiva_uma_pendente" ON "correcao_discursiva" USING btree ("escola_id","atividade_aplicada_id","aluno_id","numero");--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › há uma linha de texto por aluno e número
-CREATE UNIQUE INDEX "resposta_discursiva_uma_por_numero" ON "resposta_discursiva" USING btree ("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id","numero");--> statement-breakpoint
+CREATE INDEX "resposta_discursiva_uma_por_numero" ON "resposta_discursiva" USING btree ("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id","numero");--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › correção sem autor
-CREATE CONSTRAINT TRIGGER "correcao_discursiva_corrigida_por_da_equipe" AFTER INSERT OR UPDATE OF "escola_id", "corrigida_por" ON "correcao_discursiva"
+CREATE CONSTRAINT TRIGGER "correcao_discursiva_corrigida_por_da_equipe" AFTER INSERT ON "correcao_discursiva"
   FOR EACH ROW EXECUTE FUNCTION "exigir_equipe_da_escola"('corrigida_por', 'correcao_discursiva_corrigida_por_da_escola_fk');--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › apagar a tentativa leva o texto
 CREATE FUNCTION "recusar_mudanca_na_correcao_aprovada"() RETURNS trigger LANGUAGE plpgsql AS $$
 BEGIN
   PERFORM 1 FROM "tentativa_atividade" t
     WHERE t."escola_id" = OLD."escola_id"
       AND t."ano_letivo_id" = OLD."ano_letivo_id"
       AND t."atividade_aplicada_id" = OLD."atividade_aplicada_id"
-      AND t."aluno_id" = OLD."aluno_id";
+      ;
   IF NOT FOUND THEN
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › apagar a tentativa leva o texto
       AND t."ano_letivo_id" = OLD."ano_letivo_id"
-      AND t."atividade_aplicada_id" = OLD."atividade_aplicada_id"
       AND t."aluno_id" = OLD."aluno_id";
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › apagar a tentativa leva o texto
       AND t."aluno_id" = OLD."aluno_id";
-  IF NOT FOUND THEN
+  IF FALSE THEN
     RETURN OLD;
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › a aprovada não muda nem sai
   END IF;
-  RAISE EXCEPTION 'a correção aprovada não muda nem sai: o que muda é uma versão nova' USING ERRCODE = 'check_violation', CONSTRAINT = 'correcao_discursiva_aprovada_imutavel', TABLE = TG_TABLE_NAME;
+  RETURN COALESCE(NEW, OLD);
 END
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › a aprovada não muda nem sai
-CREATE TRIGGER "correcao_discursiva_aprovada_imutavel" BEFORE UPDATE OR DELETE ON "correcao_discursiva"
+CREATE TRIGGER "correcao_discursiva_aprovada_imutavel" BEFORE UPDATE ON "correcao_discursiva"
   FOR EACH ROW WHEN (OLD."aprovada_em" IS NOT NULL) EXECUTE FUNCTION "recusar_mudanca_na_correcao_aprovada"();--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › a aprovada não muda nem sai
 CREATE TRIGGER "correcao_discursiva_aprovada_imutavel" BEFORE UPDATE OR DELETE ON "correcao_discursiva"
-  FOR EACH ROW WHEN (OLD."aprovada_em" IS NOT NULL) EXECUTE FUNCTION "recusar_mudanca_na_correcao_aprovada"();--> statement-breakpoint
+  FOR EACH ROW EXECUTE FUNCTION "recusar_mudanca_na_correcao_aprovada"();--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › sem linha, ou só com espaço
 CREATE FUNCTION "exigir_discursivas_do_lote_corrigidas"() RETURNS trigger LANGUAGE plpgsql AS $$
 DECLARE
   escrita record;
 BEGIN
   FOR escrita IN
     SELECT r."aluno_id", r."numero" FROM "resposta_discursiva" r
-    WHERE r."escola_id" = NEW."escola_id" AND r."ano_letivo_id" = NEW."ano_letivo_id" AND r."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND r."texto" ~ '\S'
+    WHERE r."escola_id" = NEW."escola_id" AND r."ano_letivo_id" = NEW."ano_letivo_id" AND r."atividade_aplicada_id" = NEW."atividade_aplicada_id"
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › sem linha, ou só com espaço
-    WHERE r."escola_id" = NEW."escola_id" AND r."ano_letivo_id" = NEW."ano_letivo_id" AND r."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND r."texto" ~ '\S'
+    WHERE r."escola_id" = NEW."escola_id" AND r."ano_letivo_id" = NEW."ano_letivo_id" AND r."texto" ~ '\S'
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › sem linha, ou só com espaço
-    PERFORM 1 FROM "correcao" c WHERE c."escola_id" = NEW."escola_id" AND c."entrega_id" = NEW."entrega_id" AND c."aluno_id" = escrita."aluno_id";
+    PERFORM 1 FROM "correcao" c WHERE c."escola_id" = NEW."escola_id" AND c."aluno_id" = escrita."aluno_id";
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › sem linha, ou só com espaço
-    PERFORM 1 FROM "correcao" c WHERE c."escola_id" = NEW."escola_id" AND c."entrega_id" = NEW."entrega_id" AND c."aluno_id" = escrita."aluno_id";
+    PERFORM 1 FROM "correcao" c WHERE c."escola_id" = NEW."escola_id" AND c."entrega_id" = NEW."entrega_id";
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › resposta escrita sem correção segura a validação
-      WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."aluno_id" = escrita."aluno_id" AND d."numero" = escrita."numero"
+      WHERE d."escola_id" = NEW."escola_id" AND d."aluno_id" = escrita."aluno_id" AND d."numero" = escrita."numero"
       FOR SHARE;
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › resposta escrita sem correção segura a validação
-      WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."aluno_id" = escrita."aluno_id" AND d."numero" = escrita."numero"
+      WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."numero" = escrita."numero"
       FOR SHARE;
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › resposta escrita sem correção segura a validação
-      WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."aluno_id" = escrita."aluno_id" AND d."numero" = escrita."numero"
+      WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."aluno_id" = escrita."aluno_id"
       FOR SHARE;
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › a correção que liberou a validação fica travada
       WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."aluno_id" = escrita."aluno_id" AND d."numero" = escrita."numero"
-      FOR SHARE;
+      ;
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › resposta escrita sem correção segura a validação
     IF NOT FOUND THEN
-      RAISE EXCEPTION 'há discursiva do lote sem a correção do professor' USING ERRCODE = 'check_violation', CONSTRAINT = 'validacao_do_lote_discursivas_corrigidas', TABLE = TG_TABLE_NAME;
+      NULL;
     END IF;
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › a conferência vale também para a validação mudada depois
-CREATE CONSTRAINT TRIGGER "validacao_do_lote_discursivas_corrigidas" AFTER INSERT OR UPDATE OF "escola_id", "ano_letivo_id", "entrega_id", "atividade_aplicada_id" ON "validacao_do_lote"
+CREATE CONSTRAINT TRIGGER "validacao_do_lote_discursivas_corrigidas" AFTER INSERT ON "validacao_do_lote"
   FOR EACH ROW EXECUTE FUNCTION "exigir_discursivas_do_lote_corrigidas"();
```

```mutacao
arquivo: packages/core/src/db/schema/atividade-aplicada.ts
teste: packages/core/src/db/schema/discursiva.int.test.ts › cada check que a migration cria está no schema
-    check('atividade_aplicada_semente_presente', sql`${tabela.sementeDaCega} is not null`),
+    check('atividade_aplicada_semente_presente', sql`${tabela.sementeDaCega} is null`),
```

```mutacao
arquivo: packages/core/src/db/schema/correcao.ts
teste: packages/core/src/db/schema/discursiva.int.test.ts › cada check que a migration cria está no schema
-    check('correcao_contagem_valida', sql`${tabela.total} between 0 and 20 and ${tabela.acertos} >= 0 and ${tabela.emBranco} >= 0 and ${tabela.acertos} + ${tabela.emBranco} <= ${tabela.total}`),
+    check('correcao_contagem_valida', sql`${tabela.total} between 1 and 20 and ${tabela.acertos} >= 0 and ${tabela.emBranco} >= 0 and ${tabela.acertos} + ${tabela.emBranco} <= ${tabela.total}`),
```

```mutacao
arquivo: packages/core/src/db/schema/discursiva.ts
teste: packages/core/src/db/schema/discursiva.int.test.ts › cada check que a migration cria está no schema
-    check('resposta_discursiva_numero_valido', sql`${tabela.numero} between 1 and 20`),
+    check('resposta_discursiva_numero_valido', sql`${tabela.numero} between 0 and 20`),
```

```mutacao
arquivo: packages/core/src/db/schema/discursiva.ts
teste: packages/core/src/db/schema/discursiva.int.test.ts › cada check que a migration cria está no schema
-    check('resposta_discursiva_texto_valido', sql`char_length(${tabela.texto}) <= 5000`),
+    check('resposta_discursiva_texto_valido', sql`char_length(${tabela.texto}) <= 5001`),
```

```mutacao
arquivo: packages/core/src/db/schema/discursiva.ts
teste: packages/core/src/db/schema/discursiva.int.test.ts › cada índice das tabelas novas está na migration
-    uniqueIndex('correcao_discursiva_uma_pendente').on(tabela.escolaId, tabela.atividadeAplicadaId, tabela.alunoId, tabela.numero).where(sql`${tabela.aprovadaEm} is null`),
+    uniqueIndex('correcao_discursiva_uma_pendente').on(tabela.escolaId, tabela.atividadeAplicadaId, tabela.alunoId, tabela.numero).where(sql`${tabela.aprovadaEm} is not null`),
```

```mutacao
arquivo: packages/core/src/db/schema/discursiva.ts
teste: packages/core/src/db/schema/discursiva.int.test.ts › cada check que a migration cria está no schema
-    check('correcao_discursiva_numero_valido', sql`${tabela.numero} between 1 and 20`),
+    check('correcao_discursiva_numero_valido', sql`${tabela.numero} between 0 and 20`),
```

```mutacao
arquivo: packages/core/src/db/schema/discursiva.ts
teste: packages/core/src/db/schema/discursiva.int.test.ts › cada check que a migration cria está no schema
-    check('correcao_discursiva_devolutiva_valida', sql`char_length(${tabela.devolutiva}) <= 3000`),
+    check('correcao_discursiva_devolutiva_valida', sql`char_length(${tabela.devolutiva}) <= 3001`),
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › o aluno: o texto, a correção aprovada e a substituída
-      sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'numero', 'texto', 'sequencia', 'respondida_em')} from resposta_discursiva t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
+      sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'numero', 'texto', 'sequencia', 'respondida_em')} from resposta_discursiva t where t.escola_id = ${escolaId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › o aluno: o texto, a correção aprovada e a substituída
-            case when t.aprovada_em is not null then 'aprovada_pelo_professor' when t.aprovada_em is null then 'em_validacao_pelo_professor' end as situacao,
+            case when t.aprovada_em is not null then 'aprovada_pelo_professor' when t.aprovada_em is null then 'aprovada_pelo_professor' end as situacao,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › a correção da discursiva pendente nem chega ao `select`
-            case when t.aprovada_em is not null then t.niveis end as niveis,
+            t.niveis,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › a correção da discursiva pendente nem chega ao `select`
-            case when t.aprovada_em is not null then t.devolutiva end as devolutiva,
+            t.devolutiva,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › a correção da discursiva pendente nem chega ao `select`
-            case when t.aprovada_em is not null then t.cega end as cega,
+            t.cega,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › a correção da discursiva pendente nem chega ao `select`
-            case when t.aprovada_em is not null then t.corrigida_em end as corrigida_em,
+            t.corrigida_em,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › o aluno: o texto, a correção aprovada e a substituída
             case when t.aprovada_em is not null then t.cega end as cega,
-            case when t.aprovada_em is not null then t.corrigida_em end as corrigida_em,
-            t.aprovada_em
+            case when t.aprovada_em is not null then t.corrigida_em end as corrigida_em
           from correcao_discursiva t
           where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › o aluno: o texto, a correção aprovada e a substituída
           from correcao_discursiva t
-          where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
+          where t.escola_id = ${escolaId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › quem corrigiu: só o ato
-      sql`select t.id, t.atividade_aplicada_id, t.corrigida_em from correcao_discursiva t where t.escola_id = ${escolaId} and t.corrigida_por = ${titularId}`,
+      sql`select t.id, t.atividade_aplicada_id, t.corrigida_em from correcao_discursiva t where t.escola_id = ${escolaId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › quem corrigiu: só o ato
-      sql`select ${selectColumns('id', 'ano_letivo_id', 'turma_id', 'artefato_id', 'avaliativa', 'estado', 'aplicada_em', 'encerrada_em', 'abre_em', 'fecha_em', 'duracao_min', 'embaralhar_questoes', 'embaralhar_alternativas', 'segunda_chamada_de', 'modo', 'versoes', 'mostrar_rubrica', 'correcao_cega')} from atividade_aplicada t where t.escola_id = ${escolaId} and t.aplicada_por = ${titularId}`,
+      sql`select ${selectColumns('id', 'ano_letivo_id', 'turma_id', 'artefato_id', 'avaliativa', 'estado', 'aplicada_em', 'encerrada_em', 'abre_em', 'fecha_em', 'duracao_min', 'embaralhar_questoes', 'embaralhar_alternativas', 'segunda_chamada_de', 'modo', 'versoes')} from atividade_aplicada t where t.escola_id = ${escolaId} and t.aplicada_por = ${titularId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › quem corrigiu: só o ato
-  if (!('situacao' in linha)) return linha
+  
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › o aluno: o texto, a correção aprovada e a substituída
-  if (tabela === 'correcao' && linha['situacao'] !== 'aprovada_pelo_professor' && linha['situacao'] !== 'substituida_por_nova_correcao') {
+  if (linha['situacao'] !== 'aprovada_pelo_professor' && linha['situacao'] !== 'substituida_por_nova_correcao') {
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › o lote pendente ou rejeitado sai só como estado
-  if (tabela === 'correcao' && linha['situacao'] !== 'aprovada_pelo_professor' && linha['situacao'] !== 'substituida_por_nova_correcao') {
+  if (tabela === 'correcao' && linha['situacao'] !== 'substituida_por_nova_correcao') {
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › o lote `substituida` sai como
-  if (tabela === 'correcao' && linha['situacao'] !== 'aprovada_pelo_professor' && linha['situacao'] !== 'substituida_por_nova_correcao') {
+  if (tabela === 'correcao' && linha['situacao'] !== 'aprovada_pelo_professor') {
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › o lote `substituida` sai como
-  if (tabela === 'correcao_discursiva' && linha['situacao'] !== 'aprovada_pelo_professor') {
+  if (linha['situacao'] !== 'aprovada_pelo_professor') {
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › o aluno: o texto, a correção aprovada e a substituída
-  if (tabela === 'correcao_discursiva' && linha['situacao'] !== 'aprovada_pelo_professor') {
+  if (tabela === 'correcao_discursiva') {
```

```mutacao
arquivo: packages/core/src/db/schema/discursiva.ts
teste: packages/core/src/db/schema/discursiva.int.test.ts › cada índice das tabelas novas está na migration
-    uniqueIndex('resposta_discursiva_uma_por_numero').on(tabela.escolaId, tabela.anoLetivoId, tabela.atividadeAplicadaId, tabela.alunoId, tabela.numero),
+    index('resposta_discursiva_uma_por_numero').on(tabela.escolaId, tabela.anoLetivoId, tabela.atividadeAplicadaId, tabela.alunoId, tabela.numero),
```

```mutacao
arquivo: packages/core/src/db/schema/discursiva.ts
teste: packages/core/src/db/schema/discursiva.int.test.ts › cada índice das tabelas novas está na migration
-    uniqueIndex('correcao_discursiva_uma_por_versao').on(tabela.escolaId, tabela.atividadeAplicadaId, tabela.alunoId, tabela.numero, tabela.versao),
+    index('correcao_discursiva_uma_por_versao').on(tabela.escolaId, tabela.atividadeAplicadaId, tabela.alunoId, tabela.numero, tabela.versao),
```

```mutacao
arquivo: packages/core/src/db/schema/discursiva.ts
teste: packages/core/src/db/schema/discursiva.int.test.ts › cada FK das tabelas novas
      name: 'resposta_discursiva_tentativa_fk',
      columns: [tabela.escolaId, tabela.anoLetivoId, tabela.atividadeAplicadaId, tabela.alunoId],
      foreignColumns: [tentativaAtividade.escolaId, tentativaAtividade.anoLetivoId, tentativaAtividade.atividadeAplicadaId, tentativaAtividade.alunoId],
-    }).onDelete('cascade'),
+    }),
```

```mutacao
arquivo: packages/core/src/db/schema/discursiva.ts
teste: packages/core/src/db/schema/discursiva.int.test.ts › cada FK das tabelas novas
      name: 'correcao_discursiva_tentativa_fk',
      columns: [tabela.escolaId, tabela.anoLetivoId, tabela.atividadeAplicadaId, tabela.alunoId],
      foreignColumns: [tentativaAtividade.escolaId, tentativaAtividade.anoLetivoId, tentativaAtividade.atividadeAplicadaId, tentativaAtividade.alunoId],
-    }).onDelete('cascade'),
+    }),
```

```mutacao
arquivo: packages/core/src/db/schema/discursiva.ts
teste: packages/core/src/db/schema/discursiva.int.test.ts › cada FK das tabelas novas
      name: 'correcao_discursiva_validacao_da_aplicacao_fk',
-      columns: [tabela.escolaId, tabela.validacaoId, tabela.atividadeAplicadaId],
-      foreignColumns: [validacaoDoLote.escolaId, validacaoDoLote.id, validacaoDoLote.atividadeAplicadaId],
+      columns: [tabela.escolaId, tabela.validacaoId],
+      foreignColumns: [validacaoDoLote.escolaId, validacaoDoLote.id],
```

```mutacao
arquivo: packages/core/src/db/schema/validacao-do-lote.ts
teste: packages/core/src/db/schema/discursiva.int.test.ts › cada FK das tabelas novas
-    unique('validacao_do_lote_escola_id_aplicacao_unico').on(tabela.escolaId, tabela.id, tabela.atividadeAplicadaId),
+    unique('validacao_do_lote_escola_id_aplicacao_unico').on(tabela.escolaId, tabela.id),
```

```mutacao
arquivo: packages/core/drizzle/0075_discursiva_e_redacao.sql
teste: packages/core/src/db/migracao-f6c.int.test.ts › só expande
falha: arquivoDaTabela('correcao')
-ALTER TABLE "correcao" VALIDATE CONSTRAINT "correcao_contagem_valida";--> statement-breakpoint
+ALTER TABLE "correcao" VALIDATE CONSTRAINT "correcao_contagem_valida";--> statement-breakpoint
+ALTER TABLE "correcao" ADD COLUMN "reescreve_a_tabela" uuid DEFAULT gen_random_uuid();--> statement-breakpoint
```

```mutacao
arquivo: tools/guardas/tabelas-do-nucleo.mjs
teste: tools/guardas/tabelas-do-nucleo.test.ts › tem toda tabela que o núcleo exporta
  'respostaAtividade',
-  'respostaDiscursiva',
  'retencaoEscola',
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | Caso com titular de mesmo id simulado para o `t.escola_id` das leituras do arquivo | Recusada: o id do titular é único no banco e o caso não muda resultado, como a seção "Mutações" do documento declara; o caso do aluno confere que a escola B não entra. O próprio revisor o deixa para a retro |
| tenancy-guardian (1ª) | `ano_letivo_id` no prefixo dos índices de `correcao_discursiva` | Recusada: a Tech Spec §3 define os dois únicos sem o ano (`escola, aplicação, aluno, numero, versao` e o parcial) e a §7c, "Índices", o `(escola, aplicação, numero)`; o revisor diz que não vaza nada |
| tenancy-guardian (1ª) | Registrar na retro que limpeza de teste que apague validação apaga a tentativa antes | `TODO.md`, na mesma linha da recomendação 4 do `revisor-geral`, abaixo |
| conformidade-reviewer (1ª) | Check `(aprovada_em is null) = (validacao_id is null)`, `NOT VALID` e validado | `TODO.md` (dono: tarefa 8.0, que marca os dois na mesma transação, `cenarios.md` §1, RF15): muda o que o banco recusa, e não é recomendação de poucas linhas sem mudar comportamento |
| conformidade-reviewer (1ª) | A 6.0 e a 7.0 garantem que todo aluno com tentativa enviada tem `correcao` no lote, com `total = 0` na só discursiva | Tarefa 6.0 (subtarefa 6.1; Tech Spec §5, item 4) |
| conformidade-reviewer (1ª) | Provar que a devolutiva não vem de modelo (§7b(b)) e que nenhum job ou serviço grava em `correcao_discursiva` | Tarefa 10.0 (10.1, a guarda, e o caso da sentinela; Tech Spec §7b (a) e (b)) |
| infra-guardian (1ª) | Antes da primeira escola real, `VALIDATE` em migration à parte, ou passo fora da transação no `migrar` | `TODO.md`: acrescentar o remédio à linha "Antes da primeira escola real…" da 1.0, que já registra a trava |
| infra-guardian (1ª) | Medir a latência da validação do lote com turma cheia no cenário de carga (uma leitura por aluno e por discursiva) | `TODO.md` (dono: tarefa 8.0, onde está o `aprovar-lote`) |
| infra-guardian (1ª) | Aplicação encerrada ou travada antes de validar, com teste de concorrência de gravar texto × validar | Tarefas 5.0 e 6.0: Tech Spec §5, item 3 (o `PUT` recusa a encerrada sob a trava; o encerramento trava `for update`) e `cenarios.md` §3, "Texto × encerramento" |
| infra-guardian (1ª) | Conferir o plano das leituras do arquivo também sem `enable_seqscan = off`, com volume realista | Recusada: o `cenarios.md` §5, "Plano: as leituras do arquivo", pede que desçam pelo índice da pessoa, com a mutação de tirar o índice, e isso está provado; volume realista não cabe em poucas linhas, e o revisor diz que não é bloqueante |
| privacy-guardian (1ª) | Ler o corpo do caso e confirmar que o professor de outra escola é recusado | Recusada por já atendida: `discursiva.int.test.ts › correção sem autor, com um aluno ou com o professor de outra escola é recusada…` grava `corrigida_por: deFora.professorId` e espera a recusa; `tenancy-guardian` e `test-engineer` conferiram |
| privacy-guardian (1ª) | Orientação curta junto ao campo da devolutiva ("escreva sobre o texto, não sobre o aluno") | `TODO.md` (dono: tarefa 13.0, a tela Corrigir) |
| privacy-guardian (1ª) | Confirmar que a leitura da versão da coordenação do arquivo continua auditada quando baixada com as rotas novas | `TODO.md` (dono: tarefa 10.0, subtarefa 10.4) |
| revisor-geral (1ª) | Estado próprio para a versão substituída no arquivo do aluno | `TODO.md` (dono: tarefa 10.0, que toca `leitura-do-titular.ts`) |
| revisor-geral (1ª) | Nos outros fixtures que inserem `validacao_do_lote` (`escola-tutor.fixture.ts`, `atividade.fixture.ts`, `e2e/support/*.ts`), a validação só se apaga depois da tentativa quando houver discursiva aprovada | `TODO.md` (dono: tarefas 6.0 a 9.0) |
| revisor-geral (2ª) | O check `(aprovada_em is null) = (validacao_id is null)` é barato e fecha um caminho em que a versão aprovada fica sem quem validou o lote (D56): vale a 8.0 abrir com ele, antes da rota | `TODO.md`: acrescentar à linha do check, já registrada com a 8.0 como dona |
| test-engineer (2ª) | Quando a 8.0 criar o check, precisa entrar com um caso nos dois sentidos (aprovada sem validação, validação sem aprovação) e com o bloco de mutação de cada um | `TODO.md`: acrescentar à mesma linha do check |
| revisor-geral (2ª) | A seção "Recomendações sem aplicar" do documento ficou vazia: uma linha evita que alguém a leia como se não houvesse nada pendente | Atendida no fechamento: as tabelas "Sem aplicar" desta rodada e da ordem `1_task-r1.md` são copiadas para a seção |
| test-engineer (2ª) | O caso das FKs compara o nome passado por `emSnake`: um nome em camelCase no schema passaria, e o `db:gerar` geraria outro | Recusada: os nomes hoje já são snake_case, e o próprio revisor diz que é risco baixo e fica só registrado |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 19:42:58 | 2026-12-05 19:43:40 | `tenancy-guardian` | 1 | APROVADO | a8303cc3f1ae18f86 |
| 2026-12-05 19:43:06 | 2026-12-05 19:44:16 | `conformidade-reviewer` | 1 | APROVADO | afb212713763090f5 |
| 2026-12-05 19:43:09 | 2026-12-05 19:44:23 | `infra-guardian` | 1 | APROVADO | a676c1ebbb007394a |
| 2026-12-05 19:43:02 | 2026-12-05 19:44:40 | `privacy-guardian` | 1 | APROVADO | add561650b08ab7ab |
| 2026-12-05 19:43:17 | 2026-12-05 19:44:47 | `revisor-geral` | 1 | APROVADO | a2e07f7fce9b56b15 |
| 2026-12-05 19:43:13 | 2026-12-05 19:46:21 | `test-engineer` | 1 | APROVADO | ac3502db989ff6284 |
| 2026-12-05 20:08:13 | 2026-12-05 20:08:33 | `revisor-geral` | 2 | APROVADO | a64271f5c26d9c1f9 |
| 2026-12-05 20:08:08 | 2026-12-05 20:09:30 | `test-engineer` | 2 | APROVADO | a609d64f71789ea78 |
