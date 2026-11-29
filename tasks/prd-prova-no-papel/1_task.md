# Tarefa 1.0 — O banco aceita a prova no papel e recusa o inválido, e a rotina das vencidas não a toca

**Funcionalidade:** prova-no-papel · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `test-engineer`, `revisor-geral`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

A migration 0070 cria as tabelas e colunas da prova no papel com os checks e gatilhos da §3; o arquivo do titular e o
expurgo as alcançam; e a rotina das vencidas nunca tenta encerrar prova no papel.

## Contexto necessário

- `techspec.md` §3, §7 (arquivo do titular, retenção), §7c (prova online, rotina das vencidas, volta do código)
- `prd.md` §6, §8
- `cenarios.md` §1: as linhas "banco" e c:78, c:80 a c:82, c:86, c:91
- `packages/core/drizzle/0068_prova_online.sql`: o molde (`NOT VALID` e `VALIDATE`, `lock_timeout`, `exigir_equipe_da_escola`)
- `packages/core/src/atividade/provas-vencidas.repository.ts`, `encerramento.ts`; `apps/worker/src/prova-aberta-gauge.ts`

## Subtarefas

- [x] 1.1 — Migration `0070_prova_no_papel`, à mão, e o schema Drizzle (§3)
- [x] 1.2 — Classificação `trabalho_do_aluno`, expurgo, arquivo do titular (§7) e as exceções do `architecture.test.ts`;
  as colunas em `docs/modelo-de-dados.md`, "Correção por foto"
- [x] 1.3 — As três consultas das vencidas filtram `online_objetiva`; `encerrarPeloLimite` dá `nao_aplicavel` no papel
- [x] 1.4 — `docs/runbook.md`, "Voltar o código da prova no papel" (§7c), com o caso que prova cada frase
- [x] 1.5 — Carga: `infra/k6/prova-online.js` com a 0070, contra a `develop` sem ela
- [x] 1.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/drizzle/0070_prova_no_papel.sql`, `packages/core/drizzle/meta/_journal.json` | novo, alterado |
| `packages/core/src/db/schema/prova-no-papel.ts`, `packages/core/src/db/schema/prova-no-papel.int.test.ts` | novos |
| `packages/core/src/db/schema/atividade-aplicada.ts`, `packages/core/src/db/schema/tentativa-atividade.ts`, `packages/core/src/db/schema/resposta-atividade.ts` | alterados |
| `packages/core/src/atividade/provas-vencidas.repository.ts`, `packages/core/src/atividade/encerramento.ts`, `packages/core/src/index.ts` | alterados |
| `packages/core/src/retencao/expurgo-da-escola.repository.ts`, `packages/core/src/titular/leitura-do-titular.ts` | alterados |
| `packages/shared/src/privacidade/classificacao.ts` | alterado |
| `apps/worker/src/prova-aberta-gauge.ts`, `apps/worker/test/encerrar-provas.int.test.ts` | alterados |
| `apps/api/test/architecture.test.ts`, `apps/api/test/arquivo-do-titular.int.test.ts` | alterados |
| `docs/runbook.md`, `docs/modelo-de-dados.md` | alterados |
| `packages/core/src/atividade/encerramento.repository.ts` (o `modo` no `lockDaRotina`, subtarefa 1.3), `apps/worker/test/expurgo-da-escola.int.test.ts` (o caso da folha) | alterados, fora da lista inicial |
| `packages/core/src/atividade/correcao-de-objetiva.repository.ts`, `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts`, `tools/guardas/tabelas-do-nucleo.mjs` | alterados; as três estão na tabela "Divergências resolvidas" |
| `apps/api/test/sessao.fixture.ts` (a limpeza das duas tabelas novas), `apps/api/src/atividade/prova-online-aluno.int.test.ts`, `packages/core/src/titular/leitura-do-titular.test.ts`, `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` (os gatilhos novos, `registrada_por` entre as colunas de pessoa e a coluna de texto `origem`, presa por check à D55) | alterados: testes que a mudança quebrou ou que provam o que ela acrescenta |

`apps/api/test/architecture.test.ts` **não mudou**: a subtarefa 1.2 previa "as exceções", e não houve nenhuma, porque as duas tabelas novas têm `escola_id`, estão classificadas em `CLASSIFICACAO_DAS_TABELAS` e a leitura do arquivo as cobre.

## Testes que provam a regra

"Banco" é o comando direto que espera `23514` ou o erro do gatilho, com o válido ao lado. Cada check tem o seu bloco de mutação.

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| cada check novo da §3, um caso por check (c:13, c:80) | banco | recusa o inválido | o válido ao lado passa: papel completo, `versoes` 1 e 4, só alternativas, branco com `leitura`, anulada `conferida` |  `packages/core/src/db/schema/prova-no-papel.int.test.ts` › `o modo é…`, `o papel é avaliativo e tem janela…`, `o papel não tem duração…`, `as versões vão de 1 a 4 e só no papel…`, `mais de uma versão só com algum embaralhamento…` (aplicação); `a origem é leitura, conferida ou manual…`, `a questão em branco tem linha só com origem…`, `a anulada conta como erro…` (resposta); `o envio papel só com a hora de envio e sem limite…` (tentativa); `a versão vai de 1 a 4 e não se repete…` (versão da prova) |
| gatilhos do envio (INSERT e `UPDATE OF envio`) e da origem | banco | o papel só com `envio = 'papel'` e resposta com origem | a online passa nos dois |  `packages/core/src/db/schema/prova-no-papel.int.test.ts` › `na aplicação do papel só nasce tentativa com envio papel, no INSERT e no UPDATE do envio; na online, o comecar anterior e o envio do aluno passam`; `a resposta de tentativa com envio papel exige origem, inclusive o upsert do código anterior…` |
| `registrada_por` de aluno, e de pessoa da B | banco | `exigir_equipe_da_escola` | o professor passa |  `packages/core/src/db/schema/prova-no-papel.int.test.ts` › `quem registra é professor ou coordenação da escola: o aluno e a pessoa de outra escola são recusados, o professor passa` |
| `encerrada` no papel sem `set_config` | banco | gatilho | com ele passa; online sem ele passa |  `packages/core/src/db/schema/prova-no-papel.int.test.ts` › `a aplicação do papel só passa de aberta a encerrada com a marca na transação…` |
| folha: aluno da B; duas ativas; código repetido; versão inexistente | banco | as FKs e os uniques | a segunda com a primeira substituída passa; o código noutra escola passa |  `packages/core/src/db/schema/prova-no-papel.int.test.ts` › `a folha é de aluno da escola e de versão que a prova tem…`, `a folha e a versão são do ano da aplicação…`, `só uma folha ativa por aluno e aplicação…`, `o código é único na escola…`, `eliminar o aluno apaga a folha dele em cascata…` |
| `escolasComProvaVencida` | integração | não lista o papel | escola com online vencida aparece |  `apps/worker/test/encerrar-provas.int.test.ts` › `a prova no papel não é da rotina (prova-no-papel, 1.0; Tech Spec §7c)` › `escolasComProvaVencida não lista a escola cuja única prova vencida é a do papel…` |
| `vencidasDaEscola` | integração | não encerra o papel | mais papéis vencidos que o lote, semeados antes: a online volta |  `apps/worker/test/encerrar-provas.int.test.ts` › `a prova no papel não é da rotina…` › `vencidasDaEscola e o job: com mais papéis vencidos que o lote, semeados antes…` |
| medidor `prova.aberta_alem_do_fim` | integração (worker) | conta 1 | papel e online vencidas |  `apps/worker/test/encerrar-provas.int.test.ts` › `a prova no papel não é da rotina…` › `o medidor prova.aberta_alem_do_fim conta a online vencida e não o papel vencido…` |
| `encerrarPeloLimite` no papel | integração | `nao_aplicavel`, segue `aberta` | a online dá o desfecho de hoje |  `apps/worker/test/encerrar-provas.int.test.ts` › `a prova no papel não é da rotina…` › `encerrarPeloLimite na prova do papel dá nao_aplicavel e a deixa aberta…` |
| titular: folhas com versão e datas, sem `codigo` | integração | §7 | duas folhas, uma substituída; o valor do código procurado no JSON inteiro |  `apps/api/test/arquivo-do-titular.int.test.ts` › `a prova no papel (prova-no-papel, 1.0)` › `as folhas do aluno vão com a versão e as datas, a substituída também, e o código do QR não vai em nenhuma das duas versões; a do colega não` |
| titular: `origem` e `anulada` nas duas versões | integração | §7 | uma lida, uma anulada |  `apps/api/test/arquivo-do-titular.int.test.ts` › `a prova no papel (prova-no-papel, 1.0)` › `a origem e a anulada da resposta vão nas duas versões…` |
| titular: sem `registrada_por` | integração | D85 | o uuid do professor em lugar nenhum |  o mesmo caso da origem e da anulada: `expect(textoDoObjeto(…)).not.toContain(professor.id)` e `not.toContain('registrada_por')` nas duas versões |
| titular: folha nas duas escolas | integração | regressão do escopo (o isolamento em si é a FK `(escola_id, aluno_id)` da folha, provada em `prova-no-papel.int.test.ts`) | matrícula repetida |  `apps/api/test/arquivo-do-titular.int.test.ts` › `a prova no papel (prova-no-papel, 1.0)` › `regressão: a folha de outra escola não entra no arquivo, mesmo com o mesmo código e a mesma matrícula…` |
| expurgo | integração | a folha sai com a tentativa | a de outra escola fica |  `apps/worker/test/expurgo-da-escola.int.test.ts` › `a prova no papel (prova-no-papel, 1.0)` › `o ano vencido apaga as folhas do aluno (a ativa e a substituída) com a tentativa…` |
| [C] k6 com a 0070 | carga | p95 de `put_fluxo_normal_ms` abaixo de `LIMITE_P95_DO_PUT_MS`; `put_falhas_fora_da_queda` 0 | base da `develop`, mesma máquina e dia |  `npm run carga:prova` em 29/11/2026: com a 0070, p95 de `put_fluxo_normal_ms` 18,9 ms; base sem ela, 33,0 ms; teto 500 ms; `put_falhas_fora_da_queda` 0 nas duas ("A carga da 1.5", abaixo) |

## Como testar

- Banco: `packages/core/src/db/schema/prova-online.int.test.ts › a janela vem inteira e ordenada…` e `› cada check que a
  migration cria está no schema…` (copie o segundo para a 0070)
- Rotina: `apps/worker/test/encerrar-provas.int.test.ts › encerra a prova vencida da escola do job e deixa a de outra…`
- Titular: `apps/api/test/arquivo-do-titular.int.test.ts › o tempo adicional e a extensão ficam no arquivo do aluno…`
- `npx vitest run --project integracao packages/core/src/db/schema/prova-no-papel.int.test.ts`
- Carga: `docs/runbook.md`, "Quando a carga vale como registro"

## Autoconferência

O plano e as doze respostas, escritos antes de codar (`executar-task`, passo 2).

**Plano.** Uma migration à mão (`0070_prova_no_papel`, molde da 0068) e o schema Drizzle espelho: `modo` e `versoes` na aplicação, `origem`, `registrada_por` e `anulada` na resposta (`alternativa` nula), `papel` no envio da tentativa, as tabelas `versao_da_prova` e `folha_resposta` e os quatro gatilhos. Por cima: a classificação `trabalho_do_aluno` e o expurgo da folha, a leitura dela no arquivo do titular (sem `codigo` nem `registrada_por`), o filtro `online_objetiva` nas três consultas da rotina das vencidas e o `nao_aplicavel` em `encerrarPeloLimite`. Testes: um arquivo de banco novo (`prova-no-papel.int.test.ts`, banco descartável construído pelas migrations da pasta) e casos novos nos três arquivos de integração que a tarefa lista; carga com a 0070 contra a `develop` sem ela. O `docs/runbook.md` e o `docs/modelo-de-dados.md` ganham o texto, com o caso que prova cada frase.

1. **Mutação de cada cláusula.** Um bloco por check da migration (cada termo: `avaliativa`, `abre_em`, o `modo = 'online_objetiva' or`, os dois lados de `between 1 and 4`, cada operando do `embaralhar`), por FK, índice, `ON DELETE cascade`, gatilho (função, `WHEN`, lista de colunas) e `VALIDATE`; um bloco por check do schema (o texto do `drizzle-kit` é o que o caso `cada check que a migration cria está no schema` compara); um por consulta da rotina e do titular, pelo termo; e a cópia de cada regra em outro arquivo (o filtro de `alternativa` nula em dois repositórios). O `--faltando` está na seção "Mutações". Termos que não se observam têm o motivo escrito lá, com a crase igual ao termo.
2. **O texto que a tela mostra.** A tarefa não tem tela nem texto de interface: `grep -rln` por `papel_foto`, `prova no papel` e `folha` em `e2e/` e `apps/web/src` não acha uso do que ela muda.
3. **O que distingue está no teste.** Aplicação do papel e online lado a lado em cada gatilho (o que passa e o que não); a folha com duas versões e o aluno de outra escola; o código repetido na escola e noutra; a reimpressão (a segunda folha passa quando a primeira foi substituída); o papel vencido semeado **antes** da online, com mais papéis (3) que o lote (2); a escola B com a folha de código igual e matrícula repetida.
4. **Checagem anterior que responde antes.** Os checks da resposta (`origem`, `anulada`, branco) valem em qualquer modo, e o gatilho da origem (BEFORE) roda antes deles na tentativa do papel: os casos dos checks usam a tentativa online, onde o gatilho não interfere, e o caso do gatilho usa a do papel. A sobra de outro arquivo no `LIMIT` da rotina: o caso `vencidasDaEscola` semeia três papéis vencidos antes da online, com lote de 2.
5. **A asserção olha o resultado.** Todas comparam o que o banco devolve (código SQL e nome da restrição, estado lido, contagem, o JSON do arquivo), nunca o texto do código. `EXPLAIN`: nenhuma consulta nova no caminho quente além do gatilho da origem, que é uma leitura de índice por `PUT` online, e a carga da 1.5 a mede.
6. **Guarda nova.** Nenhuma regra de lint, teste estrutural ou trava de pasta. As guardas que a tabela nova alcança (`tabelas-do-nucleo`, `architecture.test.ts`, a classificação) são só conferidas.
7. **Comentário que afirma o que o código não faz.** Conferi cada frase do runbook e do modelo de dados com o caso que a prova (citado na própria frase) e os nomes de gatilho, coluna e métrica com `grep` na árvore (`atividade_aplicada_encerrar_papel`, `tentativa_atividade_envio_do_modo`, `resposta_atividade_origem_no_papel`, `prova.aberta_alem_do_fim`, `prova.nao_encerrada`). O texto antigo da regra: nenhum `grep` em `apps/web/src` acha a regra de "só a online" ou de `alternativa` não nula.
8. **A divergência.** Três linhas na tabela, cada uma com a palavra do código na `techspec.md` (§3 e §7c, fora de tabela). O `prd.md` não diz o contrário (RF e casos de borda procurados por `alternativa`, `branco` e `chave única`).
9. **Peça que já existe.** `exigir_equipe_da_escola` (0023) para `registrada_por`; o molde `NOT VALID` e `VALIDATE` da 0068; `prova-online.int.test.ts` para o banco descartável e o espelho schema ⇔ migration; `SEMEAR` e `trabalhoDoAluno` do expurgo; `LEITURAS_DO_ARQUIVO`; `AplicacaoDaRotina`. Nada copiado.
10. **Concorrência.** Nenhuma operação nova que corra em paralelo: as restrições de unicidade (código; uma folha ativa por aluno e aplicação) são provadas pelo banco no segundo insert, e as duas travas do §7c (`FOR SHARE` e `FOR UPDATE`) são das tarefas de repository (3.0 em diante), não desta.
11. **Isolamento.** O aluno da escola B na folha da A, a versão e a aplicação de outro ano da escola, o professor da B em `registrada_por`, a folha da B no arquivo da A (mesmo código, mesma matrícula) e o expurgo de A que não alcança B: cada um com o segundo dado que torna a cláusula observável.
12. **Guardiões.** `tenancy-guardian`: `escola_id` e `ano_letivo_id` nas duas tabelas, FK composta, `on delete cascade` do aluno, folha de B no arquivo de A. `privacy-guardian`: a folha na tabela de dados de `docs/lgpd.md` (já escrita na F6b, linhas 60 a 63), `codigo` e `registrada_por` fora do arquivo, categoria `trabalho_do_aluno` e expurgo. `infra-guardian`: expandir só, `lock_timeout`, `NOT VALID` e `VALIDATE`, o gatilho no caminho quente medido na carga, o runbook da volta, o alerta da vencida que não conta o papel. O `achados/indice.md` da pasta ainda não existe.

## A carga da 1.5

`npm run carga:prova` (a prova da manhã: 2.100 alunos, 20 itens, a queda de 90 s, 10% sem rede), em 29/11/2026, duas rodadas seguidas na mesma máquina, a base primeiro:

| | base (`17151fcf`, sem a 0070) | com a 0070 |
|---|---|---|
| `put_fluxo_normal_ms` p95 (teto 500 ms) | 33,0 ms (média 14,0) | 18,9 ms (média 11,0) |
| `put_falhas_fora_da_queda` | 0 | 0 |
| `respostas_inesperadas` | 0 | 0 |
| respostas enviadas, gravadas, esperadas | 42.000, 42.000, 42.000 | 42.000, 42.000, 42.000 |
| fila mais lenta da volta (teto 60 s) | 26 s | 26 s |
| PUT na volta, p95 (sem teto) | 5.220 ms | 4.915 ms |
| hash de senha na máquina, antes e depois (mediana de 20) | 26,9 e 34,4 ms | 26,9 e 34,9 ms |
| load de 1 min no começo | 3,85 | 1,48 |

A base é o `HEAD` da linha em um `git worktree` à parte (o checkout da `develop` desta máquina está com `node_modules` velho e não compilou), com o mesmo script e o mesmo compose. O gatilho `resposta_atividade_origem_no_papel` roda em cada `PUT` online (uma leitura de índice da tentativa) e não aparece na medida: a média subiu zero, e a base é que teve o p95 maior (33 contra 19 ms), com a máquina mais carregada na hora (load 3,85 contra 1,48). Condições do runbook: o hash nas duas pontas fica abaixo de ~35 ms (34,4 e 34,9, no limite, na segunda ponta de cada rodada); **o `cpu.stat` das duas APIs não foi lido** (condição 3), e havia o compose de teste (`educa-teste-1`) parado de pé. Por isso a rodada vale como comparação entre as duas, com a margem larga que ela tem (19 e 33 ms contra o teto de 500 ms), e não como registro de capacidade absoluta.

## Fora do escopo desta tarefa

Contratos, matriz, `folha.ts` e dependências (2.0); o `encerrarProva` com o `set_config` (7.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A leitura das respostas passa a ignorar a linha sem `alternativa`: `respostasPorAluno` (`correcao-de-objetiva.repository.ts`) e `respostas` e `responder` de `MinhaAtividadeRepository` (`minha-atividade.repository.ts`), dois arquivos que a tarefa não lista em "Arquivos previstos" | `alternativa` perde o `not null` (§3), e o tipo derruba os dois leitores. A linha sem letra é o branco lido ou a anulada da prova no papel: a correção não a pode contar como resposta e o aluno não a lê. O diagnóstico dela é da 7.0 e da 10.0 | `techspec.md` §3, o parágrafo depois da lista ("a leitura das respostas ignora a linha sem `alternativa`"); `cenarios.md`: nenhum id novo (o banco é a linha de c:78 a c:91) |
| `folhaResposta` e `versaoDaProva` entram em `tools/guardas/tabelas-do-nucleo.mjs`, arquivo que a tarefa não lista | a guarda `tools/guardas/tabelas-do-nucleo.test.ts` exige toda tabela nova ali; sem a linha o teste fica vermelho | `techspec.md` §3, o parágrafo "`folhaResposta` e `versaoDaProva` entram em `tools/guardas/tabelas-do-nucleo.mjs`" |
| O gatilho da origem lê a **tentativa** pela chave única `(escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id)`, e não a aplicação pela chave primária como a linha "Prova online" do §7c diz | o `envio = 'papel'` está na tentativa, e o gatilho é "resposta de tentativa com envio papel exige origem" (§3). É uma leitura de índice por `PUT` online (o `WHEN origem IS NULL` o dispara só na resposta online), e a carga da 1.5 a mede | `techspec.md` §7c, o parágrafo depois da tabela ("O gatilho `resposta_atividade_origem_no_papel` lê a tentativa pela chave única") |

## Mutações

--faltando: 26 linhas (91 blocos, 12 motivos)

Cada bloco sai da migration, do schema ou do repository e roda o caso que o nome diz. Os da migration aplicam a mudança numa cópia do arquivo da pasta, que o `prova-no-papel.int.test.ts` migra num banco descartável; os do schema quebram a igualdade que o caso `cada check que a migration cria está no schema` confere; os de `alternativa` nula e do papel na rotina saem do código. O motivo dos termos sem bloco está depois dos blocos.

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › o modo é
- ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_modo_valido" CHECK ("atividade_aplicada"."modo" in ('online_objetiva', 'papel_foto')) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_modo_valido" CHECK ("atividade_aplicada"."modo" in ('online_objetiva', 'papel_foto', 'presencial')) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › o papel é avaliativo e tem janela
- ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_papel_avaliativa_com_janela" CHECK ("atividade_aplicada"."modo" = 'online_objetiva' or ("atividade_aplicada"."avaliativa" and "atividade_aplicada"."abre_em" is not null)) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_papel_avaliativa_com_janela" CHECK ("atividade_aplicada"."modo" = 'online_objetiva' or ("atividade_aplicada"."abre_em" is not null)) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › o papel é avaliativo e tem janela
- ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_papel_avaliativa_com_janela" CHECK ("atividade_aplicada"."modo" = 'online_objetiva' or ("atividade_aplicada"."avaliativa" and "atividade_aplicada"."abre_em" is not null)) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_papel_avaliativa_com_janela" CHECK ("atividade_aplicada"."modo" = 'online_objetiva' or ("atividade_aplicada"."avaliativa")) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › o papel é avaliativo e tem janela
- ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_papel_avaliativa_com_janela" CHECK ("atividade_aplicada"."modo" = 'online_objetiva' or ("atividade_aplicada"."avaliativa" and "atividade_aplicada"."abre_em" is not null)) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_papel_avaliativa_com_janela" CHECK (false or ("atividade_aplicada"."avaliativa" and "atividade_aplicada"."abre_em" is not null)) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › o papel não tem duração
- ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_papel_sem_duracao" CHECK ("atividade_aplicada"."modo" = 'online_objetiva' or "atividade_aplicada"."duracao_min" is null) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_papel_sem_duracao" CHECK ("atividade_aplicada"."modo" = 'online_objetiva' or true) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › o papel não tem duração
- ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_papel_sem_duracao" CHECK ("atividade_aplicada"."modo" = 'online_objetiva' or "atividade_aplicada"."duracao_min" is null) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_papel_sem_duracao" CHECK (false or "atividade_aplicada"."duracao_min" is null) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › as versões vão de 1 a 4
- ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_do_modo" CHECK (("atividade_aplicada"."modo" = 'papel_foto') = ("atividade_aplicada"."versoes" is not null) and ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" between 1 and 4)) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_do_modo" CHECK (true and ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" between 1 and 4)) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › as versões vão de 1 a 4
- ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_do_modo" CHECK (("atividade_aplicada"."modo" = 'papel_foto') = ("atividade_aplicada"."versoes" is not null) and ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" between 1 and 4)) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_do_modo" CHECK (("atividade_aplicada"."modo" = 'papel_foto') = ("atividade_aplicada"."versoes" is not null) and true) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › as versões vão de 1 a 4
- ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_do_modo" CHECK (("atividade_aplicada"."modo" = 'papel_foto') = ("atividade_aplicada"."versoes" is not null) and ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" between 1 and 4)) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_do_modo" CHECK (("atividade_aplicada"."modo" = 'papel_foto') = ("atividade_aplicada"."versoes" is not null) and ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" between 0 and 4)) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › as versões vão de 1 a 4
- ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_do_modo" CHECK (("atividade_aplicada"."modo" = 'papel_foto') = ("atividade_aplicada"."versoes" is not null) and ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" between 1 and 4)) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_do_modo" CHECK (("atividade_aplicada"."modo" = 'papel_foto') = ("atividade_aplicada"."versoes" is not null) and ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" between 1 and 5)) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › mais de uma versão só com algum embaralhamento
- ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_embaralham" CHECK ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" = 1 or "atividade_aplicada"."embaralhar_questoes" or "atividade_aplicada"."embaralhar_alternativas") NOT VALID;--> statement-breakpoint
+ ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_embaralham" CHECK ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" = 2 or "atividade_aplicada"."embaralhar_questoes" or "atividade_aplicada"."embaralhar_alternativas") NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › mais de uma versão só com algum embaralhamento
- ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_embaralham" CHECK ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" = 1 or "atividade_aplicada"."embaralhar_questoes" or "atividade_aplicada"."embaralhar_alternativas") NOT VALID;--> statement-breakpoint
+ ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_embaralham" CHECK ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" = 1 or "atividade_aplicada"."embaralhar_alternativas") NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › mais de uma versão só com algum embaralhamento
- ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_embaralham" CHECK ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" = 1 or "atividade_aplicada"."embaralhar_questoes" or "atividade_aplicada"."embaralhar_alternativas") NOT VALID;--> statement-breakpoint
+ ALTER TABLE "atividade_aplicada" ADD CONSTRAINT "atividade_aplicada_versoes_embaralham" CHECK ("atividade_aplicada"."versoes" is null or "atividade_aplicada"."versoes" = 1 or "atividade_aplicada"."embaralhar_questoes") NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a origem é leitura, conferida ou manual
- ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_origem_valida" CHECK ("resposta_atividade"."origem" is null or "resposta_atividade"."origem" in ('leitura', 'conferida', 'manual')) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_origem_valida" CHECK ("resposta_atividade"."origem" is null or "resposta_atividade"."origem" in ('leitura', 'conferida', 'manual', 'foto')) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a origem é leitura, conferida ou manual
- ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_origem_e_autor_juntos" CHECK (("resposta_atividade"."origem" is null) = ("resposta_atividade"."registrada_por" is null)) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_origem_e_autor_juntos" CHECK (true) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a resposta da online não muda
- ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_alternativa_nula_so_com_origem" CHECK ("resposta_atividade"."alternativa" is not null or "resposta_atividade"."origem" is not null) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_alternativa_nula_so_com_origem" CHECK (false or "resposta_atividade"."origem" is not null) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a questão em branco tem linha só com origem
- ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_alternativa_nula_so_com_origem" CHECK ("resposta_atividade"."alternativa" is not null or "resposta_atividade"."origem" is not null) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_alternativa_nula_so_com_origem" CHECK ("resposta_atividade"."alternativa" is not null or false) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a resposta da online não muda
- ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_anulada_valida" CHECK (not "resposta_atividade"."anulada" or ("resposta_atividade"."alternativa" is null and "resposta_atividade"."origem" in ('conferida', 'manual'))) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_anulada_valida" CHECK (false or ("resposta_atividade"."alternativa" is null and "resposta_atividade"."origem" in ('conferida', 'manual'))) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a anulada conta como erro
- ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_anulada_valida" CHECK (not "resposta_atividade"."anulada" or ("resposta_atividade"."alternativa" is null and "resposta_atividade"."origem" in ('conferida', 'manual'))) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_anulada_valida" CHECK (not "resposta_atividade"."anulada" or ("resposta_atividade"."origem" in ('conferida', 'manual'))) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a anulada conta como erro
- ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_anulada_valida" CHECK (not "resposta_atividade"."anulada" or ("resposta_atividade"."alternativa" is null and "resposta_atividade"."origem" in ('conferida', 'manual'))) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "resposta_atividade" ADD CONSTRAINT "resposta_atividade_anulada_valida" CHECK (not "resposta_atividade"."anulada" or ("resposta_atividade"."alternativa" is null and "resposta_atividade"."origem" in ('leitura', 'conferida', 'manual'))) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › só com a hora de envio
- ALTER TABLE "tentativa_atividade" ADD CONSTRAINT "tentativa_atividade_envio_valido" CHECK ("tentativa_atividade"."envio" is null or ("tentativa_atividade"."envio" in ('aluno', 'limite', 'encerramento', 'papel') and "tentativa_atividade"."enviada_em" is not null)) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "tentativa_atividade" ADD CONSTRAINT "tentativa_atividade_envio_valido" CHECK ("tentativa_atividade"."envio" is null or ("tentativa_atividade"."envio" in ('aluno', 'limite', 'encerramento') and "tentativa_atividade"."enviada_em" is not null)) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › só com a hora de envio
- ALTER TABLE "tentativa_atividade" ADD CONSTRAINT "tentativa_atividade_envio_valido" CHECK ("tentativa_atividade"."envio" is null or ("tentativa_atividade"."envio" in ('aluno', 'limite', 'encerramento', 'papel') and "tentativa_atividade"."enviada_em" is not null)) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "tentativa_atividade" ADD CONSTRAINT "tentativa_atividade_envio_valido" CHECK ("tentativa_atividade"."envio" is null or ("tentativa_atividade"."envio" in ('aluno', 'limite', 'encerramento', 'papel'))) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › só com a hora de envio
- ALTER TABLE "tentativa_atividade" ADD CONSTRAINT "tentativa_atividade_papel_sem_limite" CHECK ("tentativa_atividade"."envio" is distinct from 'papel' or "tentativa_atividade"."limite_base_em" is null) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "tentativa_atividade" ADD CONSTRAINT "tentativa_atividade_papel_sem_limite" CHECK (false or "tentativa_atividade"."limite_base_em" is null) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › só com a hora de envio
- ALTER TABLE "tentativa_atividade" ADD CONSTRAINT "tentativa_atividade_papel_sem_limite" CHECK ("tentativa_atividade"."envio" is distinct from 'papel' or "tentativa_atividade"."limite_base_em" is null) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "tentativa_atividade" ADD CONSTRAINT "tentativa_atividade_papel_sem_limite" CHECK ("tentativa_atividade"."envio" is distinct from 'papel' or true) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a versão vai de 1 a 4 e não se repete
- CONSTRAINT "versao_da_prova_numero_valido" CHECK ("versao_da_prova"."numero" between 1 and 4)
+ CONSTRAINT "versao_da_prova_numero_valido" CHECK ("versao_da_prova"."numero" between 0 and 4)
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a versão vai de 1 a 4 e não se repete
- CONSTRAINT "versao_da_prova_numero_valido" CHECK ("versao_da_prova"."numero" between 1 and 4)
+ CONSTRAINT "versao_da_prova_numero_valido" CHECK ("versao_da_prova"."numero" between 1 and 5)
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › o código é único na escola
- CONSTRAINT "folha_resposta_codigo_unico" UNIQUE("escola_id","codigo")
+ CONSTRAINT "folha_resposta_codigo_unico" UNIQUE("escola_id","codigo","id")
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › eliminar o aluno apaga a folha
- ALTER TABLE "folha_resposta" ADD CONSTRAINT "folha_resposta_aluno_da_escola_fk" FOREIGN KEY ("escola_id","aluno_id") REFERENCES "public"."usuario"("escola_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
+ ALTER TABLE "folha_resposta" ADD CONSTRAINT "folha_resposta_aluno_da_escola_fk" FOREIGN KEY ("escola_id","aluno_id") REFERENCES "public"."usuario"("escola_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a folha é de aluno da escola e de versão que a prova tem
- ALTER TABLE "folha_resposta" ADD CONSTRAINT "folha_resposta_aluno_da_escola_fk" FOREIGN KEY ("escola_id","aluno_id") REFERENCES "public"."usuario"("escola_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a folha é de aluno da escola e de versão que a prova tem
- ALTER TABLE "folha_resposta" ADD CONSTRAINT "folha_resposta_versao_da_prova_fk" FOREIGN KEY ("escola_id","atividade_aplicada_id","versao") REFERENCES "public"."versao_da_prova"("escola_id","atividade_aplicada_id","numero") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a folha e a versão são do ano da aplicação
- ALTER TABLE "folha_resposta" ADD CONSTRAINT "folha_resposta_aplicacao_do_ano_da_escola_fk" FOREIGN KEY ("escola_id","ano_letivo_id","atividade_aplicada_id") REFERENCES "public"."atividade_aplicada"("escola_id","ano_letivo_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a folha e a versão são do ano da aplicação
- ALTER TABLE "versao_da_prova" ADD CONSTRAINT "versao_da_prova_aplicacao_do_ano_da_escola_fk" FOREIGN KEY ("escola_id","ano_letivo_id","atividade_aplicada_id") REFERENCES "public"."atividade_aplicada"("escola_id","ano_letivo_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › só uma folha ativa por aluno e aplicação
- CREATE UNIQUE INDEX "folha_resposta_uma_ativa_por_aluno" ON "folha_resposta" USING btree ("escola_id","atividade_aplicada_id","aluno_id") WHERE "folha_resposta"."substituida_em" is null;--> statement-breakpoint
+ CREATE INDEX "folha_resposta_uma_ativa_por_aluno" ON "folha_resposta" USING btree ("escola_id","atividade_aplicada_id","aluno_id") WHERE "folha_resposta"."substituida_em" is null;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › só uma folha ativa por aluno e aplicação
- CREATE UNIQUE INDEX "folha_resposta_uma_ativa_por_aluno" ON "folha_resposta" USING btree ("escola_id","atividade_aplicada_id","aluno_id") WHERE "folha_resposta"."substituida_em" is null;--> statement-breakpoint
+ CREATE UNIQUE INDEX "folha_resposta_uma_ativa_por_aluno" ON "folha_resposta" USING btree ("escola_id","atividade_aplicada_id","aluno_id");--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › cada índice que a migration cria está no schema
- CREATE INDEX "folha_resposta_aluno_idx" ON "folha_resposta" USING btree ("escola_id","aluno_id");--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › as colunas novas têm padrão constante
- ALTER TABLE "atividade_aplicada" ADD COLUMN "modo" text DEFAULT 'online_objetiva' NOT NULL;--> statement-breakpoint
+ ALTER TABLE "atividade_aplicada" ADD COLUMN "modo" text NOT NULL;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › as colunas novas têm padrão constante
- ALTER TABLE "resposta_atividade" ADD COLUMN "anulada" boolean DEFAULT false NOT NULL;--> statement-breakpoint
+ ALTER TABLE "resposta_atividade" ADD COLUMN "anulada" boolean NOT NULL;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › as colunas novas têm padrão constante
- ALTER TABLE "resposta_atividade" ALTER COLUMN "alternativa" DROP NOT NULL;--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › os onze checks que a migration cria
- ALTER TABLE "atividade_aplicada" VALIDATE CONSTRAINT "atividade_aplicada_modo_valido";--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › os onze checks que a migration cria
- ALTER TABLE "atividade_aplicada" VALIDATE CONSTRAINT "atividade_aplicada_papel_avaliativa_com_janela";--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › os onze checks que a migration cria
- ALTER TABLE "atividade_aplicada" VALIDATE CONSTRAINT "atividade_aplicada_papel_sem_duracao";--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › os onze checks que a migration cria
- ALTER TABLE "atividade_aplicada" VALIDATE CONSTRAINT "atividade_aplicada_versoes_do_modo";--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › os onze checks que a migration cria
- ALTER TABLE "atividade_aplicada" VALIDATE CONSTRAINT "atividade_aplicada_versoes_embaralham";--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › os onze checks que a migration cria
- ALTER TABLE "resposta_atividade" VALIDATE CONSTRAINT "resposta_atividade_origem_valida";--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › os onze checks que a migration cria
- ALTER TABLE "resposta_atividade" VALIDATE CONSTRAINT "resposta_atividade_origem_e_autor_juntos";--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › os onze checks que a migration cria
- ALTER TABLE "resposta_atividade" VALIDATE CONSTRAINT "resposta_atividade_alternativa_nula_so_com_origem";--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › os onze checks que a migration cria
- ALTER TABLE "resposta_atividade" VALIDATE CONSTRAINT "resposta_atividade_anulada_valida";--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › os onze checks que a migration cria
- ALTER TABLE "tentativa_atividade" VALIDATE CONSTRAINT "tentativa_atividade_papel_sem_limite";--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › os onze checks que a migration cria
- ALTER TABLE "tentativa_atividade" VALIDATE CONSTRAINT "tentativa_atividade_envio_valido";--> statement-breakpoint
+ SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a aplicação do papel só passa de aberta a encerrada com a marca
- IF coalesce(current_setting('educa.encerra_papel', true), '') <> 'sim' THEN
+ IF coalesce(current_setting('educa.encerra_papel', true), '') <> 'nao' THEN
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a aplicação do papel só passa de aberta a encerrada com a marca
- FOR EACH ROW WHEN (NEW."modo" = 'papel_foto' AND OLD."estado" = 'aberta' AND NEW."estado" = 'encerrada')
+ FOR EACH ROW WHEN (OLD."estado" = 'aberta' AND NEW."estado" = 'encerrada')
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a aplicação do papel só passa de aberta a encerrada com a marca
- FOR EACH ROW WHEN (NEW."modo" = 'papel_foto' AND OLD."estado" = 'aberta' AND NEW."estado" = 'encerrada')
+ FOR EACH ROW WHEN (NEW."modo" = 'papel_foto' AND NEW."estado" = 'encerrada')
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a aplicação do papel só passa de aberta a encerrada com a marca
- FOR EACH ROW WHEN (NEW."modo" = 'papel_foto' AND OLD."estado" = 'aberta' AND NEW."estado" = 'encerrada')
+ FOR EACH ROW WHEN (NEW."modo" = 'papel_foto' AND OLD."estado" = 'aberta')
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › na aplicação do papel só nasce tentativa
- PERFORM 1 FROM "atividade_aplicada" WHERE "escola_id" = NEW."escola_id" AND "id" = NEW."atividade_aplicada_id" AND "modo" = 'papel_foto';
+ PERFORM 1 FROM "atividade_aplicada" WHERE "escola_id" = NEW."escola_id" AND "id" = NEW."atividade_aplicada_id" AND "modo" = 'online_objetiva';
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › na aplicação do papel só nasce tentativa
- PERFORM 1 FROM "atividade_aplicada" WHERE "escola_id" = NEW."escola_id" AND "id" = NEW."atividade_aplicada_id" AND "modo" = 'papel_foto';
+ PERFORM 1 FROM "atividade_aplicada" WHERE "id" = NEW."atividade_aplicada_id" AND "modo" = 'papel_foto';
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › na aplicação do papel só nasce tentativa
- FOR EACH ROW WHEN (NEW."envio" IS DISTINCT FROM 'papel')
+ FOR EACH ROW WHEN (NEW."envio" IS NULL)
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › na aplicação do papel só nasce tentativa
- CREATE TRIGGER "tentativa_atividade_envio_do_modo" BEFORE INSERT OR UPDATE OF "envio" ON "tentativa_atividade"
+ CREATE TRIGGER "tentativa_atividade_envio_do_modo" BEFORE INSERT ON "tentativa_atividade"
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › exige origem, inclusive
- PERFORM 1 FROM "tentativa_atividade" WHERE "escola_id" = NEW."escola_id" AND "ano_letivo_id" = NEW."ano_letivo_id" AND "atividade_aplicada_id" = NEW."atividade_aplicada_id" AND "aluno_id" = NEW."aluno_id" AND "envio" = 'papel';
+ PERFORM 1 FROM "tentativa_atividade" WHERE "escola_id" = NEW."escola_id" AND "ano_letivo_id" = NEW."ano_letivo_id" AND "atividade_aplicada_id" = NEW."atividade_aplicada_id" AND "aluno_id" = NEW."aluno_id" AND "envio" = 'aluno';
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › exige origem, inclusive
- FOR EACH ROW WHEN (NEW."origem" IS NULL)
+ FOR EACH ROW WHEN (false)
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › exige origem, inclusive
- CREATE TRIGGER "resposta_atividade_origem_no_papel" BEFORE INSERT OR UPDATE OF "origem" ON "resposta_atividade"
+ CREATE TRIGGER "resposta_atividade_origem_no_papel" BEFORE INSERT ON "resposta_atividade"
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › quem registra é professor ou coordenação da escola
- FOR EACH ROW WHEN (NEW."registrada_por" IS NOT NULL)
+ FOR EACH ROW WHEN (false)
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › quem registra é professor ou coordenação da escola
- EXECUTE FUNCTION "exigir_equipe_da_escola"('registrada_por', 'resposta_atividade_registrada_por_da_escola_fk');
+ EXECUTE FUNCTION "exigir_equipe_da_escola"('registrada_por', 'outra_restricao');
```

```mutacao
arquivo: packages/core/drizzle/0070_prova_no_papel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › quem registra é professor ou coordenação da escola
- CREATE CONSTRAINT TRIGGER "resposta_atividade_registrada_por_da_equipe" AFTER INSERT OR UPDATE OF "escola_id", "registrada_por" ON "resposta_atividade"
+ CREATE CONSTRAINT TRIGGER "resposta_atividade_registrada_por_da_equipe" AFTER INSERT ON "resposta_atividade"
```

```mutacao
arquivo: packages/core/src/db/schema/atividade-aplicada.ts
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › cada check que a migration cria está no schema
- check('atividade_aplicada_modo_valido', sql`${tabela.modo} in ('online_objetiva', 'papel_foto')`),
+ check('atividade_aplicada_modo_valido', sql`true and ${tabela.modo} in ('online_objetiva', 'papel_foto')`),
```

```mutacao
arquivo: packages/core/src/db/schema/atividade-aplicada.ts
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › cada check que a migration cria está no schema
- check('atividade_aplicada_papel_avaliativa_com_janela', sql`${tabela.modo} = 'online_objetiva' or (${tabela.avaliativa} and ${tabela.abreEm} is not null)`),
+ check('atividade_aplicada_papel_avaliativa_com_janela', sql`true and ${tabela.modo} = 'online_objetiva' or (${tabela.avaliativa} and ${tabela.abreEm} is not null)`),
```

```mutacao
arquivo: packages/core/src/db/schema/atividade-aplicada.ts
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › cada check que a migration cria está no schema
- check('atividade_aplicada_papel_sem_duracao', sql`${tabela.modo} = 'online_objetiva' or ${tabela.duracaoMin} is null`),
+ check('atividade_aplicada_papel_sem_duracao', sql`true and ${tabela.modo} = 'online_objetiva' or ${tabela.duracaoMin} is null`),
```

```mutacao
arquivo: packages/core/src/db/schema/atividade-aplicada.ts
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › cada check que a migration cria está no schema
- check('atividade_aplicada_versoes_do_modo', sql`(${tabela.modo} = 'papel_foto') = (${tabela.versoes} is not null) and (${tabela.versoes} is null or ${tabela.versoes} between 1 and 4)`),
+ check('atividade_aplicada_versoes_do_modo', sql`true and (${tabela.modo} = 'papel_foto') = (${tabela.versoes} is not null) and (${tabela.versoes} is null or ${tabela.versoes} between 1 and 4)`),
```

```mutacao
arquivo: packages/core/src/db/schema/atividade-aplicada.ts
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › cada check que a migration cria está no schema
- check('atividade_aplicada_versoes_embaralham', sql`${tabela.versoes} is null or ${tabela.versoes} = 1 or ${tabela.embaralharQuestoes} or ${tabela.embaralharAlternativas}`),
+ check('atividade_aplicada_versoes_embaralham', sql`true and ${tabela.versoes} is null or ${tabela.versoes} = 1 or ${tabela.embaralharQuestoes} or ${tabela.embaralharAlternativas}`),
```

```mutacao
arquivo: packages/core/src/db/schema/resposta-atividade.ts
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › cada check que a migration cria está no schema
- check('resposta_atividade_origem_valida', sql`${tabela.origem} is null or ${tabela.origem} in ('leitura', 'conferida', 'manual')`),
+ check('resposta_atividade_origem_valida', sql`true and ${tabela.origem} is null or ${tabela.origem} in ('leitura', 'conferida', 'manual')`),
```

```mutacao
arquivo: packages/core/src/db/schema/resposta-atividade.ts
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › cada check que a migration cria está no schema
- check('resposta_atividade_origem_e_autor_juntos', sql`(${tabela.origem} is null) = (${tabela.registradaPor} is null)`),
+ check('resposta_atividade_origem_e_autor_juntos', sql`true and (${tabela.origem} is null) = (${tabela.registradaPor} is null)`),
```

```mutacao
arquivo: packages/core/src/db/schema/resposta-atividade.ts
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › cada check que a migration cria está no schema
- check('resposta_atividade_alternativa_nula_so_com_origem', sql`${tabela.alternativa} is not null or ${tabela.origem} is not null`),
+ check('resposta_atividade_alternativa_nula_so_com_origem', sql`true and ${tabela.alternativa} is not null or ${tabela.origem} is not null`),
```

```mutacao
arquivo: packages/core/src/db/schema/resposta-atividade.ts
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › cada check que a migration cria está no schema
- check('resposta_atividade_anulada_valida', sql`not ${tabela.anulada} or (${tabela.alternativa} is null and ${tabela.origem} in ('conferida', 'manual'))`),
+ check('resposta_atividade_anulada_valida', sql`true and not ${tabela.anulada} or (${tabela.alternativa} is null and ${tabela.origem} in ('conferida', 'manual'))`),
```

```mutacao
arquivo: packages/core/src/db/schema/tentativa-atividade.ts
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › cada check que a migration cria está no schema
- check('tentativa_atividade_envio_valido', sql`${tabela.envio} is null or (${tabela.envio} in ('aluno', 'limite', 'encerramento', 'papel') and ${tabela.enviadaEm} is not null)`),
+ check('tentativa_atividade_envio_valido', sql`true and ${tabela.envio} is null or (${tabela.envio} in ('aluno', 'limite', 'encerramento', 'papel') and ${tabela.enviadaEm} is not null)`),
```

```mutacao
arquivo: packages/core/src/db/schema/tentativa-atividade.ts
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › cada check que a migration cria está no schema
- check('tentativa_atividade_papel_sem_limite', sql`${tabela.envio} is distinct from 'papel' or ${tabela.limiteBaseEm} is null`),
+ check('tentativa_atividade_papel_sem_limite', sql`true and ${tabela.envio} is distinct from 'papel' or ${tabela.limiteBaseEm} is null`),
```

```mutacao
arquivo: packages/core/src/db/schema/prova-no-papel.ts
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › cada check que a migration cria está no schema
- check('versao_da_prova_numero_valido', sql`${tabela.numero} between 1 and 4`),
+ check('versao_da_prova_numero_valido', sql`true and ${tabela.numero} between 1 and 4`),
```

```mutacao
arquivo: packages/core/src/db/schema/prova-no-papel.ts
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › cada índice que a migration cria está no schema
- uniqueIndex('folha_resposta_uma_ativa_por_aluno').on(tabela.escolaId, tabela.atividadeAplicadaId, tabela.alunoId).where(sql`${tabela.substituidaEm} is null`),
+ uniqueIndex('folha_resposta_uma_ativa_por_aluno').on(tabela.escolaId, tabela.atividadeAplicadaId, tabela.alunoId).where(sql`${tabela.substituidaEm} is not null`),
```

```mutacao
arquivo: packages/core/src/atividade/provas-vencidas.repository.ts
teste: apps/worker/test/encerrar-provas.int.test.ts › não lista a escola cuja única prova vencida
falha: not.toContain(c.escolaId)
  eq(atividadeAplicada.avaliativa, true),
- eq(atividadeAplicada.modo, 'online_objetiva'),
  eq(atividadeAplicada.estado, 'aberta'),
  isNotNull(atividadeAplicada.fechaEm),
  lt(atividadeAplicada.fechaEm, sql`now()`),
```

```mutacao
arquivo: packages/core/src/atividade/provas-vencidas.repository.ts
teste: apps/worker/test/encerrar-provas.int.test.ts › e o job: com mais papéis
  eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()),
  eq(atividadeAplicada.avaliativa, true),
- eq(atividadeAplicada.modo, 'online_objetiva'),
  eq(atividadeAplicada.estado, 'aberta'),
```

```mutacao
arquivo: packages/core/src/atividade/provas-vencidas.repository.ts
teste: apps/worker/test/encerrar-provas.int.test.ts › conta a online vencida e não o papel vencido
  eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()),
  eq(atividadeAplicada.avaliativa, true),
- eq(atividadeAplicada.modo, 'online_objetiva'),
  eq(atividadeAplicada.estado, 'aberta'),
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/worker/test/encerrar-provas.int.test.ts › na prova do papel dá
- if (aplicacao.estado !== 'aberta' || !aplicacao.avaliativa || aplicacao.modo !== 'online_objetiva' || aplicacao.fechaEm === null) return 'nao_aplicavel'
+ if (aplicacao.estado !== 'aberta' || !aplicacao.avaliativa || aplicacao.fechaEm === null) return 'nao_aplicavel'
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.repository.ts
teste: apps/worker/test/encerrar-provas.int.test.ts › na prova do papel dá
- modo: atividadeAplicada.modo,
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › a correção não conta o branco lido
- for (const resposta of respostas) if (resposta.alternativa !== null) porAluno.get(resposta.alunoId)?.set(resposta.questao, resposta.alternativa)
+ for (const resposta of respostas) porAluno.get(resposta.alunoId)?.set(resposta.questao, resposta.alternativa as number)
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/prova-online-aluno.int.test.ts › a linha sem letra
- return linhas.flatMap(({ alternativa, ...resto }) => (alternativa === null ? [] : [{ ...resto, alternativa }]))
+ return linhas.map(({ alternativa, ...resto }) => ({ ...resto, alternativa: alternativa as number }))
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › as folhas do aluno vão com a versão e as datas
- sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'versao', 'criada_em', 'substituida_em')} from folha_resposta t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
+ sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'versao', 'criada_em', 'substituida_em')} from folha_resposta t where t.escola_id = ${escolaId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › a prova no papel no arquivo
- sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'versao', 'criada_em', 'substituida_em')} from folha_resposta t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
+ sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'versao', 'criada_em')} from folha_resposta t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › a prova no papel no arquivo
- sql`select ${selectColumns('id', 'ano_letivo_id', 'turma_id', 'artefato_id', 'avaliativa', 'estado', 'aplicada_em', 'encerrada_em', 'abre_em', 'fecha_em', 'duracao_min', 'embaralhar_questoes', 'embaralhar_alternativas', 'segunda_chamada_de', 'modo', 'versoes')} from atividade_aplicada t where t.escola_id = ${escolaId} and t.aplicada_por = ${titularId}`,
+ sql`select ${selectColumns('id', 'ano_letivo_id', 'turma_id', 'artefato_id', 'avaliativa', 'estado', 'aplicada_em', 'encerrada_em', 'abre_em', 'fecha_em', 'duracao_min', 'embaralhar_questoes', 'embaralhar_alternativas', 'segunda_chamada_de')} from atividade_aplicada t where t.escola_id = ${escolaId} and t.aplicada_por = ${titularId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › a origem e a anulada da resposta vão nas duas versões
- sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'questao', 'alternativa', 'sequencia', 'respondida_em', 'origem', 'anulada')} from resposta_atividade t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
+ sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'questao', 'alternativa', 'sequencia', 'respondida_em')} from resposta_atividade t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › o ano vencido apaga as folhas do aluno
- trabalho_do_aluno: ['tempo_adicional', 'extensao_de_tempo', 'convocado_da_segunda_chamada', 'folha_resposta', 'tentativa_atividade'],
+ trabalho_do_aluno: ['tempo_adicional', 'extensao_de_tempo', 'convocado_da_segunda_chamada', 'tentativa_atividade'],
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › o ano vencido apaga as folhas do aluno
- folha_resposta: (escolaId, prazo, limite) => doAnoEncerradoAlemDoPrazo('folha_resposta', escolaId, prazo, limite),
+ folha_resposta: (escolaId, prazo, limite) => doAnoEncerradoAlemDoPrazo('tempo_adicional', escolaId, prazo, limite),
```

```mutacao
arquivo: packages/shared/src/privacidade/classificacao.ts
teste: apps/api/test/architecture.test.ts › as tabelas lidas são exatamente as que a classificação
- folha_resposta: categoria(['trabalho_do_aluno'], 'aluno_id'),
+ folha_resposta: SEM_PESSOA,
```

```mutacao
arquivo: packages/shared/src/privacidade/classificacao.ts
teste: apps/api/test/architecture.test.ts › as tabelas lidas são exatamente as que a classificação
- versao_da_prova: SEM_PESSOA,
+ versao_da_prova: categoria(['trabalho_do_aluno'], 'aluno_id'),
```

Termos e linhas sem bloco, com o motivo (a crase é o termo que o `--faltando` lista):

- `aplicacao.estado !== 'aberta'`, `!aplicacao.avaliativa` e `aplicacao.fechaEm === null` (`encerramento.ts`): termos que já existiam; a linha só ganhou o do modo, que tem bloco acima. Estão provados pelos casos de `encerrar-provas.int.test.ts` de antes da 1.0.
- `lida === undefined` (`minha-atividade.repository.ts`, `responder`): termo que já existia antes da 1.0; o `if` só ganhou o operando abaixo.
- `lida.alternativa === null` (`minha-atividade.repository.ts`, `responder`): só estreita o tipo de `alternativa`. O `insert` desta rota grava sempre uma letra, e o gatilho `resposta_atividade_origem_no_papel` recusa a gravação que a tentativa do papel receberia sem origem, então nenhum caso chega ao ramo.
- A linha `"resposta_atividade"."origem" is null or`, primeiro termo do check `resposta_atividade_origem_valida`: um check que dá `NULL` passa no Postgres, então o termo é redundante e tirá-lo não muda resultado nenhum (mutante equivalente). Fica porque é o texto do §3 e o do schema.
- O termo `"atividade_aplicada"."versoes" is null or` do check `atividade_aplicada_versoes_embaralham`: um check que dá `NULL` passa no Postgres, e `versoes = 1 or …` com `versoes` nula dá `NULL`, então o termo é redundante e tirá-lo não muda resultado nenhum (mutante equivalente), como o da origem acima. Fica porque é o texto do §3 e o do schema.
- O `"escola_id"` da lista `UPDATE OF "escola_id", "registrada_por"` do gatilho `resposta_atividade_registrada_por_da_equipe`: trocar a escola de uma resposta já é recusado pelas FKs compostas da tentativa (`escola_id` faz parte delas), antes ou depois do gatilho `AFTER`, então nenhum dado distingue a lista com e sem ele. A lista é a do molde da 0023. O `"registrada_por"` da lista tem o bloco do `AFTER INSERT ON` acima, com os `UPDATE` do caso.
- O `UPDATE OF "estado"` do gatilho `atividade_aplicada_encerrar_papel`: sem a lista de colunas o `WHEN` (`OLD.estado = 'aberta'` e `NEW.estado = 'encerrada'`) só é verdadeiro quando o estado muda; é só para o gatilho nem avaliar nas outras gravações.
- Os termos de escopo do `PERFORM` de `exigir_origem_na_resposta_do_papel` (`escola_id`, `ano_letivo_id`, `atividade_aplicada_id`, `aluno_id`): a consulta usa a chave única da tentativa, e a FK composta da resposta já impede resposta sem a tentativa daquele aluno nesta aplicação e escola; tirar um termo alcança uma tentativa que a FK não deixa existir, e nenhum dado distingue as duas.
- `t.escola_id = ${escolaId}` nas três leituras do titular que ganharam coluna (`folha_resposta`, `resposta_atividade`, `atividade_aplicada`): o titular é um uuid de uma escola só, então o resultado é o mesmo sem o termo; é a cláusula de escopo da regra 10, conferida pelo `tenancy-guardian` e igual à das outras leituras do arquivo.
- A `UNIQUE("escola_id","atividade_aplicada_id","numero")` de `versao_da_prova`: é o alvo da FK `folha_resposta_versao_da_prova_fk`; sem ela a migration nem cria a FK (erro de carga, não vermelho de caso).
- As duas FKs simples `*_escola_id_escola_id_fk`: são as que o `drizzle-kit` gera para toda coluna `references(() => escola.id)`; as FKs compostas da aplicação e do aluno já exigem a escola, e o Postgres não distingue qual FK reporta primeiro.
- `SET LOCAL lock_timeout = '5s'` e a ordem `NOT VALID` e `VALIDATE`: convenção da 0068, conferida pelo `infra-guardian` pelo texto; o `VALIDATE` tem bloco (os onze).
- A coluna `modo` (`.default('online_objetiva')`) e `anulada` (`.default(false)`) no schema do Drizzle: o `insert` do Drizzle omite a coluna e o padrão que vale é o do banco, que tem bloco na migration.

## Recomendações sem aplicar

Da ordem `.processo/ordens/1_task-r1.md`, seção "Sem aplicar", e cada linha com destino `TODO.md` já está no `TODO.md` (seção "Da prova no papel (F6b), tarefa 1.0, fora dela").

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (1ª) | Quando a F12 trouxer os indicadores de professor, um caso que prove que nenhuma consulta agrega por `registrada_por` (D45, D64) | `TODO.md`, ligado à F12: não há indicador de professor nesta tarefa |
| conformidade-reviewer (1ª) | Nas tarefas do registro da validação (7.0 em diante), conferir que o registro da D56 deixa visível à coordenação que `conferida` não prova o que o professor viu (AIA §1.10) | A tarefa 7.0 (o registro da validação); fica no `TODO.md` como item da 7.0 |
| privacy-guardian (1ª) | Decidir se o arquivo do professor ganha uma leitura `where registrada_por = titular` (só id, aplicação, questão e data), e registrar na linha 63 do `lgpd.md` | `TODO.md`: muda o que o arquivo do titular entrega (§7 da Tech Spec), decisão do Arquiteto |
| privacy-guardian (1ª) | Frase na linha 63 do `lgpd.md` dizendo que o id do professor eliminado fica órfão em `registrada_por` | `TODO.md`: o `docs/lgpd.md` não é arquivo desta tarefa; entra junto da decisão acima |
| privacy-guardian (1ª) | Os testes do arquivo e do expurgo montam o código da folha com `randomUUID` cortado, não com o base32 do schema | Tarefa 2.0 (traz o gerador do código): usar o gerador nos testes quando ele existir; fica no `TODO.md` como item da 2.0 |
| infra-guardian (1ª) | `modo` e `versoes` imutáveis depois da criação (gatilho ou check) | Muda comportamento e contrato da §3; fica para a tarefa que grava a aplicação do papel, no `TODO.md` |
| infra-guardian (1ª), revisor-geral (1ª) | Recusar também o sentido inverso: `envio = 'papel'` em tentativa de aplicação online | Muda a §3 (o gatilho de hoje só cobre um sentido); `TODO.md`, para o Arquiteto decidir antes da 3.0 |
| infra-guardian (1ª) | Acrescentar `modo` ao predicado do índice parcial se o papel vencido esquecido virar comum | Sem custo com o volume de hoje; `TODO.md`, com o gatilho "se virar comum" |
| infra-guardian (1ª), revisor-geral (1ª), test-engineer (1ª) | Repetir a carga da 1.5 com as três condições do runbook (`cpu.stat` lido, sem compose de teste de pé) antes de citá-la como capacidade | O documento já diz que a rodada vale só como comparação (seção "A carga da 1.5"); repetir é do infra na próxima carga, `TODO.md` |
| revisor-geral (1ª) | A troca na guarda da D55 precisa do aval do `conformidade-reviewer` | Já dado: o `conformidade-reviewer` aprovou a troca na 1ª rodada, sem ressalva |
| privacy-guardian (2ª) | A fábrica `codigo()` do expurgo (`expurgo-da-escola.int.test.ts`) também corta um `randomUUID`, e não usa o base32 do schema | Tarefa 2.0 (traz o gerador do código); já é o item do `TODO.md` da 1ª rodada |
| test-engineer (2ª) | A matrícula repetida em `arquivo-do-titular.int.test.ts` é só montagem: o arquivo não lê `credencial_matricula` para escolher as folhas | Recusada: o nome do caso já diz que é regressão e que o isolamento é a FK, provada em `prova-no-papel.int.test.ts`; não muda o que o caso prova |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 06:06:46 | 2026-11-29 06:07:49 | `conformidade-reviewer` | 1 | APROVADO | ae39d66066f319846 |
| 2026-11-29 06:06:27 | 2026-11-29 06:07:53 | `tenancy-guardian` | 1 | APROVADO | aaf63519157171459 |
| 2026-11-29 06:06:31 | 2026-11-29 06:08:26 | `privacy-guardian` | 1 | APROVADO | a1bff1230c25ea6f4 |
| 2026-11-29 06:06:35 | 2026-11-29 06:08:31 | `infra-guardian` | 1 | REPROVADO | abc45fcd92b0fa60c |
| 2026-11-29 06:06:42 | 2026-11-29 06:08:38 | `revisor-geral` | 1 | APROVADO | ad49bca896ae008ec |
| 2026-11-29 06:06:38 | 2026-11-29 06:11:06 | `test-engineer` | 1 | REPROVADO | a82c414d35e51ce7b |
| 2026-11-29 06:38:38 | 2026-11-29 06:39:03 | `tenancy-guardian` | 2 | APROVADO | a265888787de5e91b |
| 2026-11-29 06:38:45 | 2026-11-29 06:39:11 | `privacy-guardian` | 2 | APROVADO | a2b094e5176b74cea |
| 2026-11-29 06:38:52 | 2026-11-29 06:39:12 | `infra-guardian` | 2 | APROVADO | a711144562ff71fa9 |
| 2026-11-29 06:39:14 | 2026-11-29 06:39:43 | `conformidade-reviewer` | 2 | APROVADO | a1bfd6ad334d7a120 |
| 2026-11-29 06:39:08 | 2026-11-29 06:39:43 | `revisor-geral` | 2 | APROVADO | a0625b9bec043658b |
| 2026-11-29 06:39:02 | 2026-11-29 06:39:48 | `test-engineer` | 2 | APROVADO | abde9091c656ceb91 |
