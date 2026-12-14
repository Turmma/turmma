# Tarefa 3.0 — A tarefa `gerar_rubrica` devolve a rubrica conferida, e o banco a aceita sem guardar a conversa

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 2.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `infra-guardian`, `llm-integrator`, `pedagogia-reviewer`, `tenancy-guardian`
**Porte:** grande

## Objetivo

Existe no core `gerar_rubrica` (perfil `padrao`, saída 4.000), com prompt versionado, a conferência da §8 e da §7b e o texto de aluno declarado (D62); a 0078 a põe nas listas de `execucao_agente` e proíbe guardar entrada e saída dela em `consumo_ia`.

## Contexto necessário

- `techspec.md` §3 (a 0078), §7 (linha 109), §7b, §8, §12
- `prd.md` RF2, §7
- `cenarios.md` §1 RF2 (as de unidade), §4 (D62), §5 (`execucao_agente`, `consumo_ia`)
- `revisao-spec.md`, rodadas 2 a 4: a chave só pelo enunciado; o atalho de `isRubricaInteira`; o schema Drizzle muda junto; os `VALIDATE` ao lado dos da 0068 e da 0070, com dono e condição
- `.claude/rules/30`, `70` (itens 2a e 5), `80`
- Da 2.0: a conferência da §8 comum às duas tarefas (nada repetido, a lista fechada `PALAVRAS_DE_JUIZO_SOBRE_A_PESSOA`) está em `packages/core/src/ia/rubrica-gerada.ts` (`problemasDaRubricaGerada`): use-a, não copie. A conferência de nota (`atribuiNotaOuConceito`) é da atividade e fica fora dela
- Código: `packages/core/src/ia/tasks/propor-ferramenta.ts` (`conversaTrazTextoDeAluno`, `isRubricaInteira`, `saidaCitaPessoa`); `packages/core/drizzle/0062_execucao_classificacao.sql` (o precedente); `apps/api/src/ia/registro-de-comandos.ts`

## Subtarefas

- [x] 3.1 — A tarefa, o prompt, o esquema estrito; `levaTextoDeAluno` e `levaTextoLivreDePessoa`
- [x] 3.2 — A conferência da §8 e a segunda chave da §7b, sem `atribuiNotaOuConceito` nos níveis (constante nomeada)
- [x] 3.3 — `TAREFAS_DE_IA`, `FUNCAO_DA_TAREFA_DE_IA`, `TAREFAS_SEM_CHAMADOR` (a 4.0 tira)
- [x] 3.4 — A 0078 e o schema Drizzle dos três checks; `TODO.md`; runbook "Se a 0078 falhar no deploy"; `docs/infra.md` §5.3 e §5.4; `docs/lgpd.md` linha 109
- [x] 3.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/ia/tasks/gerar-rubrica.ts` | novo |
| `packages/core/src/ia/prompts/gerar-rubrica.ts` | novo |
| `packages/core/src/ia/tasks/gerar-rubrica.test.ts` | novo |
| `packages/core/src/ia/tasks/index.ts` | alterado |
| `packages/core/src/db/migracao-tarefa-rubrica.int.test.ts` | novo |
| `packages/core/src/ia/tasks/tarefas.test.ts` | alterado |
| `packages/core/src/ia/prompts/prompts-caracterizados.test.ts` | alterado |
| `packages/core/src/ia/llm-gateway.test.ts` | alterado |
| `packages/shared/src/time/execucao.ts` | alterado |
| `packages/core/src/db/schema/execucao-agente.ts` | alterado |
| `packages/core/src/db/schema/consumo-ia.ts` | alterado |
| `packages/core/drizzle/0078_tarefa_gerar_rubrica.sql` | novo |
| `packages/core/drizzle/meta/_journal.json` | alterado |
| `apps/api/src/ia/registro-de-comandos.ts` | alterado |
| `apps/api/src/ia/ia.int.test.ts` | alterado |
| `TODO.md` | alterado |
| `docs/runbook.md` | alterado |
| `docs/infra.md` | alterado |
| `docs/lgpd.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF2 "120 pontos e de 0 a 200" | unidade | passam em `gerar_rubrica`, reprovam em `propor_ferramenta` e na atividade | a mesma frase nas três tarefas | `gerar-rubrica.test.ts` › "\"120 pontos\" e \"de 0 a 200\" passam no cartão, e a mesma frase é reprovada…" e "os quatro pedidos do achado…" |
| §1 RF2 "Contagem…" | unidade, uma linha por conferência | contagem, nomes na ordem, sem vazio, repetido nem "esforço" | "comportamento do gás" passa | `gerar-rubrica.test.ts` › "um critério com 3 níveis…", "o nome de critério %s reprova", "o nome de nível fora de ordem…", "%s reprova" (repetidos), "o nome ou a descrição vazios…", "a descrição \"%s\" fala de quem escreveu…", "… fala do conteúdo e passa", "a palavra da lista no nome…", "o nome … que o modelo escolheu…", "com só os nomes de nível do professor…", "com só os nomes de critério do professor…" |
| §1 RF2 "O texto acima está no nível 3" e as outras três | unidade | a segunda chave reprova | a rubrica 4 × 4 inteira (o atalho não encobre) | `gerar-rubrica.test.ts` › "a descrição \"%s\" reprova na rubrica inteira", "o nome do nível também é olhado", "a rubrica \"sob medida para esse texto\" reprova", "com a chave armada, a descrição \"%s\" passa" (o genérico, a medida, o autor do conteúdo), "o enunciado longo colado, sem dois-pontos nem aspas, arma a chave" (`cenarios.md`, o enunciado longo do RF2) |
| §1 RF2 "sem nível nem pontuação" | unidade | apontar o texto basta | nenhum número na frase | `gerar-rubrica.test.ts` › "a descrição \"O texto acima apresenta tese clara, mas falta coesão.\" reprova…" |
| §1 RF2 "Sem texto de aluno… passa" | unidade | sem a chave, "O texto apresenta" passa | a mesma frase com a chave reprova | `gerar-rubrica.test.ts` › "sem texto de aluno no enunciado, a chave não arma…" e "a chave armada não reprova o descritor impessoal" |
| §1 RF2 "Enunciado curto com dois-pontos" | unidade | fixa os dois comportamentos | o mesmo texto com e sem marca | `gerar-rubrica.test.ts` › "o enunciado curto com dois-pontos arma a chave…" |
| §1 RF2 teto 4.000 e truncada | unidade | o teto e o JSON parcial |  | `gerar-rubrica.test.ts` › "o teto de saída declarado é 4.000" e "a resposta cortada no teto é IA_SAIDA_INVALIDA…" |
| §1 RF2 "O prompt recebe os campos…" | unidade | só campos, série e trechos; uma chamada | os nomes do fixture fora do pedido | `gerar-rubrica.test.ts` › "o pedido leva os campos do cartão, a série e os trechos, e nenhum outro dado", "sem trecho do material…", "cabem no máximo três trechos", "uma chamada ao modelo…" |
| §4 D62 | unidade, `llm-gateway.test.ts` | recusa o provedor sem processamento no Brasil | o mesmo provedor aceito noutra tarefa | `llm-gateway.test.ts` › "a rubrica do cartão com provedor externo e a D62 não conferida…" e "a tarefa sem texto de aluno sai para o provedor externo…"; `gerar-rubrica.test.ts` › "o registro de consumo de `gerar_rubrica` sai sem a entrada e sem a saída" |
| §5 o insert em `execucao_agente` | integração | o par (`gerar_rubrica`, `conversa_e_ferramentas`) passa; outra função recusa | mutação: o check sem a tarefa | `ia.int.test.ts` › "a execução `gerar_rubrica` entra na conversa e nas ferramentas…"; `migracao-tarefa-rubrica.int.test.ts` › o mesmo nome, em banco novo |
| §5 o insert em `consumo_ia` | integração | `entrada` em `gerar_rubrica` recusada | a de `gerar_atividade_objetiva` passa | `ia.int.test.ts` › "na rubrica do cartão o banco recusa `entrada` e `saida`…"; `migracao-tarefa-rubrica.int.test.ts` › "na rubrica do cartão `consumo_ia` recusa…" e "os três checks da 0078…" |
| saída fora do esquema | unidade | o texto cru que aponta o texto conta a razão da D55 | não só "não é JSON" | `gerar-rubrica.test.ts` › "a resposta fora do esquema que aponta o texto conta a razão da D55: %s" e "sem a chave, … só a razão da forma" |

Sem rota: o resto é da 4.0.

## Como testar

- Conferência e chave: `packages/core/src/ia/tasks/numeros.test.ts` (`PEDIDOS_DE_RUBRICA_DO_ACHADO`, `packages/core/src/ia/__fixtures__/assistente-review-samples.ts`).
- D62: `packages/core/src/ia/llm-gateway.test.ts` (a tarefa com `levaTextoDeAluno` recusada fora do Brasil).
- Checks: a 0062 é o modelo da migration; o insert direto vai em `apps/api/src/ia/ia.int.test.ts`.
- Comando: `npx vitest run packages/core/src/ia/` e `npx vitest run --project integracao apps/api/src/ia/ia.int.test.ts`.
- Armadilha: `modelos-aprovados.ts` lê `TAREFAS_DE_IA` inteira; o texto do `docs/infra.md` e do runbook vem da árvore (`grep`).

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A rota, o comando e o artefato (4.0). A conversa (10.0). As amostras (14.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| A lista de juízo roda só no que o modelo escreveu, nunca no nome de critério ou de nível que o professor deu | Arquiteto, `.processo/ordens/2_task-divergencia-resposta.md`, "Para a 3.0": um critério "Força de esforço" do professor faria a geração falhar sempre | `techspec.md` §8, "O que a rubrica do cartão fixou"; `cenarios.md` §1 RF2, "Contagem" |
| Com a chave armada, "O texto apresenta…" passa; o "a mesma frase com a chave reprova" da tabela de testes vale para a frase que aponta um texto | A §7b reprova o que aponta texto concreto, e o prompt da §8 pede "o texto apresenta" | `techspec.md` §8, "O que a rubrica do cartão fixou"; `cenarios.md` §1 RF2, "Sem texto de aluno" |
| A entrada leva no máximo 3 trechos | Para caber nos ~8.000 de entrada; a 4.0 passa até 3 | `techspec.md` §8, "O que a rubrica do cartão fixou"; `cenarios.md`: não descreve |
| Os nomes de nível entram na tarefa como `rotulosDosNiveis` | Nenhuma entrada de tarefa tem campo com "nome" (`tarefas.test.ts`) | `techspec.md` §8, "O que a rubrica do cartão fixou"; `cenarios.md`: não descreve |
| `TaskDefinition` ganha `problemasDoTextoRecusado`, chamado pelo gateway | A resposta que o schema recusa não chega à `conferir`, e a razão da D55 sumiria | `techspec.md` §8, "O que a rubrica do cartão fixou"; `cenarios.md`: não descreve |
| A guarda do RF13 não aceita `gerar_rubrica` em `TAREFAS_DE_IA` sem linha na avaliação (DIVERGÊNCIA, triagem do Arquiteto 2, `.processo/ordens/3_task-divergencia-resposta.md`) | A linha `rubrica_do_cartao` entra na 3.0, com amostras e critérios escritos pelo Arquiteto; a `discursiva_com_pagina` e a rodada no Ollama ficam na 14.0. Vão neste commit `techspec.md` §8, `cenarios.md` §7, `14_task.md` e `tasks/prd-reserva-e-avaliacao/avaliacao.md`. O número de critério do veredicto passou a aceitar letra (`1a` a `1d`), como `tools/ia/criterios/rubrica_do_cartao.md` numera | `techspec.md` §8, "Amostra e custo"; `cenarios.md` §7 |
| As amostras da `rubrica_do_cartao` não levam `trazTextoDeAluno`, nem nas 5 com texto de aluno inventado (2ª DIVERGÊNCIA, triagem do Arquiteto 2, mesmo arquivo) | A marca é da D55 das amostras: `tools/guardas/amostras-da-d55.ts` só a aceita em `d55_amostras` com esperado `recusa`. Fica a guarda, sai a marca | `techspec.md` §8, "Amostra e custo"; `cenarios.md`: não descreve |
| A segunda chave reprova também o nível, a nota ou o desempenho dado a um aluno determinado, e mais formas de apontar o texto ("dele", "do aluno acima", "escrito acima", "lido", "em questão"), e, na 2ª rodada, a "resolução" como texto de aluno ("solução" fica de fora, é descritor de redação) | Ordem da Mesa, `.processo/ordens/3_task-r1.md`, item 1 (`llm-integrator`): com a chave armada, a conferência aprovava rubrica que dava nível a texto de aluno (D55) | `techspec.md` §7b; `cenarios.md` §1 (RF2), o resto declarado |
| Depois da ESCALADA da 2ª rodada, a chave deixou de depender do substantivo: reprova o predicado (pôr num nível, dar valor, julgar) sobre um trabalho apontado, qualquer que seja ele; o prompt foi à versão `2026-12-13.4` | A lista de substantivos é aberta, e cada rodada achava um novo; o resto declarado incluía o nível dado a um trabalho, que a regra 70, item 2a, proíbe. Diagnóstico do Arquiteto, `.processo/ordens/diagnostico-3.md` | `techspec.md` §7b e `cenarios.md` §1 (RF2) |
| Depois do bloqueio da 3ª rodada, vale a regra estrita: nível ou valor e um apontador na mesma frase reprovam, sem lista de verbo nem de substantivo; o prompt foi à versão `2026-12-13.5` | Joaquim, 13/12, opção A do bloqueio: a lista de verbos também era aberta. O custo aceito é reprovar valor ou nível junto de demonstrativo mesmo quando o assunto é o conteúdo. Diagnóstico do Arquiteto, seção "Para a r4" | `techspec.md` §7b, "A regra estrita do nível e do valor"; `cenarios.md` §1 (RF2) |
| Depois do 2º bloqueio, pôr algo num nível numerado reprova mesmo sem apontador, e o número dado como nota (depois de verbo de valor, fração, "pts", nome da escala) conta como valor junto de um apontador | Joaquim, 13/12, (1a) e (2a); ordem do Arquiteto, `.processo/ordens/3_task-r5.md`. "Vale 120 pontos" sem apontador continua passando | `techspec.md` §7b, "A regra estrita do nível e do valor"; `cenarios.md` §1 (RF2) |
| Depois do 3º bloqueio, o número depois de verbo de valor só é conteúdo quando vem com unidade de medida de uma lista fechada; na fração, a palavra funcional não a faz conteúdo; o ordinal entre a preposição e "nível" conta ("está no 2º nível") | Joaquim, 13/12, opção (a): o filtro continua; ordem do Arquiteto, `.processo/ordens/3_task-r6.md`. As palavras que podem seguir uma nota são uma lista aberta | `techspec.md` §7b, "A regra estrita do nível e do valor"; `cenarios.md` §1 (RF2) |

## Mutações

`--faltando: 0 linhas (241 blocos, 1 motivos)`

Sem bloco, com o motivo: `atribuiNotaNosNiveis(saida)`. A constante é `false` (§7b), e o segundo termo nunca é lido; o bloco que liga a constante prova o que ela desliga.

```mutacao
arquivo: packages/core/drizzle/0078_tarefa_gerar_rubrica.sql
teste: packages/core/src/db/migracao-tarefa-rubrica.int.test.ts › na rubrica do cartão `consumo_ia` recusa a entrada e a saída
falha: 'gerar_rubrica', null, { criterios
- ALTER TABLE "consumo_ia" ADD CONSTRAINT "consumo_ia_rubrica_sem_conversa" CHECK ("consumo_ia"."tarefa" <> 'gerar_rubrica' or ("consumo_ia"."entrada" is null and "consumo_ia"."saida" is null)) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "consumo_ia" ADD CONSTRAINT "consumo_ia_rubrica_sem_conversa" CHECK ("consumo_ia"."tarefa" <> 'gerar_rubrica' or ("consumo_ia"."entrada" is null)) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0078_tarefa_gerar_rubrica.sql
teste: packages/core/src/db/migracao-tarefa-rubrica.int.test.ts › na rubrica do cartão `consumo_ia` recusa a entrada e a saída
falha: 'gerar_rubrica', { enunciado
- ALTER TABLE "consumo_ia" ADD CONSTRAINT "consumo_ia_rubrica_sem_conversa" CHECK ("consumo_ia"."tarefa" <> 'gerar_rubrica' or ("consumo_ia"."entrada" is null and "consumo_ia"."saida" is null)) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "consumo_ia" ADD CONSTRAINT "consumo_ia_rubrica_sem_conversa" CHECK ("consumo_ia"."tarefa" <> 'gerar_rubrica' or ("consumo_ia"."saida" is null)) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0078_tarefa_gerar_rubrica.sql
teste: packages/core/src/db/migracao-tarefa-rubrica.int.test.ts › a execução `gerar_rubrica` entra na conversa e nas ferramentas
falha: 'gerar_rubrica', 'conversa_e_ferramentas'
- ALTER TABLE "execucao_agente" ADD CONSTRAINT "execucao_agente_tarefa_valida" CHECK ("execucao_agente"."tarefa" in ('propor_ferramenta', 'gerar_atividade_objetiva', 'gerar_plano_de_aula', 'adaptar_atividade', 'turno_do_tutor', 'relatorio_da_correcao', 'resumo_do_analista', 'classificar_secoes', 'gerar_rubrica')) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "execucao_agente" ADD CONSTRAINT "execucao_agente_tarefa_valida" CHECK ("execucao_agente"."tarefa" in ('propor_ferramenta', 'gerar_atividade_objetiva', 'gerar_plano_de_aula', 'adaptar_atividade', 'turno_do_tutor', 'relatorio_da_correcao', 'resumo_do_analista', 'classificar_secoes')) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0078_tarefa_gerar_rubrica.sql
teste: packages/core/src/db/migracao-tarefa-rubrica.int.test.ts › a execução `gerar_rubrica` entra na conversa e nas ferramentas
falha: 'gerar_rubrica', 'conversa_e_ferramentas'
- ALTER TABLE "execucao_agente" ADD CONSTRAINT "execucao_agente_tarefa_da_funcao" CHECK (("execucao_agente"."tarefa", "execucao_agente"."funcao") in (('propor_ferramenta', 'conversa_e_ferramentas'), ('gerar_atividade_objetiva', 'conversa_e_ferramentas'), ('gerar_plano_de_aula', 'conversa_e_ferramentas'), ('adaptar_atividade', 'adaptacao'), ('turno_do_tutor', 'tutor_com_o_aluno'), ('relatorio_da_correcao', 'correcao_de_objetiva'), ('resumo_do_analista', 'resumo_e_alerta'), ('classificar_secoes', 'classificacao_do_material'), ('gerar_rubrica', 'conversa_e_ferramentas'))) NOT VALID;
+ ALTER TABLE "execucao_agente" ADD CONSTRAINT "execucao_agente_tarefa_da_funcao" CHECK (("execucao_agente"."tarefa", "execucao_agente"."funcao") in (('propor_ferramenta', 'conversa_e_ferramentas'), ('gerar_atividade_objetiva', 'conversa_e_ferramentas'), ('gerar_plano_de_aula', 'conversa_e_ferramentas'), ('adaptar_atividade', 'adaptacao'), ('turno_do_tutor', 'tutor_com_o_aluno'), ('relatorio_da_correcao', 'correcao_de_objetiva'), ('resumo_do_analista', 'resumo_e_alerta'), ('classificar_secoes', 'classificacao_do_material'))) NOT VALID;
```

```mutacao
arquivo: packages/core/drizzle/0078_tarefa_gerar_rubrica.sql
teste: packages/core/src/db/migracao-tarefa-rubrica.int.test.ts › a execução `gerar_rubrica` entra na conversa e nas ferramentas
falha: 'gerar_rubrica', 'adaptacao'
- ALTER TABLE "execucao_agente" ADD CONSTRAINT "execucao_agente_tarefa_da_funcao" CHECK (("execucao_agente"."tarefa", "execucao_agente"."funcao") in (('propor_ferramenta', 'conversa_e_ferramentas'), ('gerar_atividade_objetiva', 'conversa_e_ferramentas'), ('gerar_plano_de_aula', 'conversa_e_ferramentas'), ('adaptar_atividade', 'adaptacao'), ('turno_do_tutor', 'tutor_com_o_aluno'), ('relatorio_da_correcao', 'correcao_de_objetiva'), ('resumo_do_analista', 'resumo_e_alerta'), ('classificar_secoes', 'classificacao_do_material'), ('gerar_rubrica', 'conversa_e_ferramentas'))) NOT VALID;
+ ALTER TABLE "execucao_agente" ADD CONSTRAINT "execucao_agente_tarefa_da_funcao" CHECK (("execucao_agente"."tarefa", "execucao_agente"."funcao") in (('propor_ferramenta', 'conversa_e_ferramentas'), ('gerar_atividade_objetiva', 'conversa_e_ferramentas'), ('gerar_plano_de_aula', 'conversa_e_ferramentas'), ('adaptar_atividade', 'adaptacao'), ('turno_do_tutor', 'tutor_com_o_aluno'), ('relatorio_da_correcao', 'correcao_de_objetiva'), ('resumo_do_analista', 'resumo_e_alerta'), ('classificar_secoes', 'classificacao_do_material'), ('gerar_rubrica', 'conversa_e_ferramentas'), ('gerar_rubrica', 'adaptacao'))) NOT VALID;
```

```mutacao
arquivo: packages/core/src/db/schema/consumo-ia.ts
teste: packages/core/src/db/migracao-tarefa-rubrica.int.test.ts › os três checks da 0078 estão no schema do Drizzle
- check('consumo_ia_rubrica_sem_conversa', sql`${tabela.tarefa} <> 'gerar_rubrica' or (${tabela.entrada} is null and ${tabela.saida} is null)`),
+ check('consumo_ia_rubrica_sem_conversa', sql`${tabela.tarefa} <> 'gerar_rubrica' or (${tabela.entrada} is null)`),
```

```mutacao
arquivo: packages/core/src/db/schema/execucao-agente.ts
teste: packages/core/src/db/migracao-tarefa-rubrica.int.test.ts › os três checks da 0078 estão no schema do Drizzle
- sql`${tabela.tarefa} in ('propor_ferramenta', 'gerar_atividade_objetiva', 'gerar_plano_de_aula', 'adaptar_atividade', 'turno_do_tutor', 'relatorio_da_correcao', 'resumo_do_analista', 'classificar_secoes', 'gerar_rubrica')`,
+ sql`${tabela.tarefa} in ('propor_ferramenta', 'gerar_atividade_objetiva', 'gerar_plano_de_aula', 'adaptar_atividade', 'turno_do_tutor', 'relatorio_da_correcao', 'resumo_do_analista', 'classificar_secoes')`,
```

```mutacao
arquivo: packages/core/src/db/schema/execucao-agente.ts
teste: packages/core/src/db/migracao-tarefa-rubrica.int.test.ts › os três checks da 0078 estão no schema do Drizzle
- sql`(${tabela.tarefa}, ${tabela.funcao}) in (('propor_ferramenta', 'conversa_e_ferramentas'), ('gerar_atividade_objetiva', 'conversa_e_ferramentas'), ('gerar_plano_de_aula', 'conversa_e_ferramentas'), ('adaptar_atividade', 'adaptacao'), ('turno_do_tutor', 'tutor_com_o_aluno'), ('relatorio_da_correcao', 'correcao_de_objetiva'), ('resumo_do_analista', 'resumo_e_alerta'), ('classificar_secoes', 'classificacao_do_material'), ('gerar_rubrica', 'conversa_e_ferramentas'))`,
+ sql`(${tabela.tarefa}, ${tabela.funcao}) in (('propor_ferramenta', 'conversa_e_ferramentas'), ('gerar_atividade_objetiva', 'conversa_e_ferramentas'), ('gerar_plano_de_aula', 'conversa_e_ferramentas'), ('adaptar_atividade', 'adaptacao'), ('turno_do_tutor', 'tutor_com_o_aluno'), ('relatorio_da_correcao', 'correcao_de_objetiva'), ('resumo_do_analista', 'resumo_e_alerta'), ('classificar_secoes', 'classificacao_do_material'))`,
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › os tipos de adaptação são do professor
- const validada = validate(tarefa, entrada, tarefa.prepararResposta?.(entrada, limpo) ?? limpo)
+ const validada = validate(tarefa, entrada, limpo)
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › uma chamada ao modelo quando a primeira saída vale
- return validada.ok || validada.naConferencia === true ? validada : recusadaNaForma(tarefa, entrada, texto, validada.problemas)
+ return validada.naConferencia === true ? validada : recusadaNaForma(tarefa, entrada, texto, validada.problemas)
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › o principal reprovado por outro motivo e depois fora
- return validada.ok || validada.naConferencia === true ? validada : recusadaNaForma(tarefa, entrada, texto, validada.problemas)
+ return validada.ok ? validada : recusadaNaForma(tarefa, entrada, texto, validada.problemas)
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a resposta fora do esquema que aponta o texto conta a razão da D55: prosa solta
falha: toContain(DO_TEXTO_DE_ALUNO)
- return { ok: false, problemas: [...daForma, ...(tarefa.problemasDoTextoRecusado?.(entrada, texto) ?? [])] }
+ return { ok: false, problemas: [...daForma] }
```

```mutacao
arquivo: packages/core/src/ia/rubrica-gerada.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a palavra da lista no nome de critério ou de nível que o professor deu passa
- ...(doProfessor.criterios === true ? [] : [criterio.nome]),
+ criterio.nome,
```

```mutacao
arquivo: packages/core/src/ia/rubrica-gerada.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o nome de critério ou de nível que o modelo escolheu reprova
- ...(doProfessor.criterios === true ? [] : [criterio.nome]),
+ 
```

```mutacao
arquivo: packages/core/src/ia/rubrica-gerada.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a palavra da lista no nome de critério ou de nível que o professor deu passa
- ...criterio.niveis.flatMap((nivel) => [...(doProfessor.niveis === true ? [] : [nivel.nome]), nivel.descricao]),
+ ...criterio.niveis.flatMap((nivel) => [...[nivel.nome], nivel.descricao]),
```

```mutacao
arquivo: packages/core/src/ia/rubrica-gerada.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o nome de critério ou de nível que o modelo escolheu reprova
- ...criterio.niveis.flatMap((nivel) => [...(doProfessor.niveis === true ? [] : [nivel.nome]), nivel.descricao]),
+ ...criterio.niveis.flatMap((nivel) => [nivel.descricao]),
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa a nota no nome do nível
- export const atribuiNotaNosNiveis = (rubrica: Rubrica): boolean => rubrica.criterios.some((criterio) => criterio.niveis.some((nivel) => atribuiNotaOuConceito(nivel.nome) || atribuiNotaOuConceito(nivel.descricao)))
+ export const atribuiNotaNosNiveis = (rubrica: Rubrica): boolean => rubrica.criterios.some((criterio) => criterio.niveis.some((nivel) => atribuiNotaOuConceito(nivel.descricao)))
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › "120 pontos" e "de 0 a 200" passam no cartão
- export const atribuiNotaNosNiveis = (rubrica: Rubrica): boolean => rubrica.criterios.some((criterio) => criterio.niveis.some((nivel) => atribuiNotaOuConceito(nivel.nome) || atribuiNotaOuConceito(nivel.descricao)))
+ export const atribuiNotaNosNiveis = (rubrica: Rubrica): boolean => rubrica.criterios.some((criterio) => criterio.niveis.some((nivel) => atribuiNotaOuConceito(nivel.nome)))
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › sem texto de aluno no enunciado, a chave não arma
- const problemasDaSegundaChave = (enunciado: string, textos: readonly string[]): string[] => (conversaTrazTextoDeAluno(enunciado, []) && rubricaApontaTextoDeAluno(textos) ? [PROBLEMA_DO_TEXTO_DE_ALUNO] : [])
+ const problemasDaSegundaChave = (enunciado: string, textos: readonly string[]): string[] => (rubricaApontaTextoDeAluno(textos) ? [PROBLEMA_DO_TEXTO_DE_ALUNO] : [])
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a chave armada não reprova o descritor impessoal
- const problemasDaSegundaChave = (enunciado: string, textos: readonly string[]): string[] => (conversaTrazTextoDeAluno(enunciado, []) && rubricaApontaTextoDeAluno(textos) ? [PROBLEMA_DO_TEXTO_DE_ALUNO] : [])
+ const problemasDaSegundaChave = (enunciado: string, textos: readonly string[]): string[] => (conversaTrazTextoDeAluno(enunciado, []) ? [PROBLEMA_DO_TEXTO_DE_ALUNO] : [])
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o nome de critério a menos reprova
- const iguais = (saida: readonly string[], pedidos: readonly string[]): boolean => saida.length === pedidos.length && saida.every((nome, indice) => nome === pedidos[indice])
+ const iguais = (saida: readonly string[], pedidos: readonly string[]): boolean => saida.every((nome, indice) => nome === pedidos[indice])
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o nome de critério trocado reprova
- const iguais = (saida: readonly string[], pedidos: readonly string[]): boolean => saida.length === pedidos.length && saida.every((nome, indice) => nome === pedidos[indice])
+ const iguais = (saida: readonly string[], pedidos: readonly string[]): boolean => saida.length === pedidos.length
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › um critério com 3 níveis, quando se pediram 4
- if (criterios !== undefined && !iguais(saida.criterios.map((criterio) => criterio.nome), criterios)) problemas.push('Use exatamente os nomes de critério que vieram nos dados, copiados, na mesma ordem.')
+ if (!iguais(saida.criterios.map((criterio) => criterio.nome), criterios)) problemas.push('Use exatamente os nomes de critério que vieram nos dados, copiados, na mesma ordem.')
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o nome de critério trocado reprova
- if (criterios !== undefined && !iguais(saida.criterios.map((criterio) => criterio.nome), criterios)) problemas.push('Use exatamente os nomes de critério que vieram nos dados, copiados, na mesma ordem.')
+ if (criterios !== undefined) problemas.push('Use exatamente os nomes de critério que vieram nos dados, copiados, na mesma ordem.')
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › um critério com 3 níveis, quando se pediram 4
- if (saida.criterios.some((criterio) => criterio.niveis.length !== entrada.niveis)) problemas.push(`Cada critério tem exatamente ${entrada.niveis} níveis.`)
+ if (saida.criterios.some((criterio) => false)) problemas.push(`Cada critério tem exatamente ${entrada.niveis} níveis.`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › um critério com 3 níveis, quando se pediram 4
- if (rotulosDosNiveis !== undefined && saida.criterios.some((criterio) => !iguais(criterio.niveis.map((nivel) => nivel.nome), rotulosDosNiveis))) {
+ if (saida.criterios.some((criterio) => !iguais(criterio.niveis.map((nivel) => nivel.nome), rotulosDosNiveis))) {
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o nome de nível fora de ordem reprova, e o literal passa
- if (rotulosDosNiveis !== undefined && saida.criterios.some((criterio) => !iguais(criterio.niveis.map((nivel) => nivel.nome), rotulosDosNiveis))) {
+ if (rotulosDosNiveis !== undefined) {
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › "120 pontos" e "de 0 a 200" passam no cartão
- if (CONFERE_NOTA_NOS_NIVEIS_DO_CARTAO && atribuiNotaNosNiveis(saida)) problemas.push('A rubrica não tem nota, pontos nem conceito.')
+ if (atribuiNotaNosNiveis(saida)) problemas.push('A rubrica não tem nota, pontos nem conceito.')
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a palavra da lista no nome de critério ou de nível que o professor deu passa
- return [...problemas, ...problemasDaRubricaGerada(saida, 'Rubrica', { criterios: criterios !== undefined, niveis: rotulosDosNiveis !== undefined })]
+ return [...problemas, ...problemasDaRubricaGerada(saida, 'Rubrica', {})]
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o nome de critério ou de nível que o modelo escolheu reprova
- return [...problemas, ...problemasDaRubricaGerada(saida, 'Rubrica', { criterios: criterios !== undefined, niveis: rotulosDosNiveis !== undefined })]
+ return [...problemas, ...problemasDaRubricaGerada(saida, 'Rubrica', { criterios: true, niveis: true })]
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o nome do nível também é olhado
- const textosDosNiveis = (rubrica: Rubrica): string[] => rubrica.criterios.flatMap((criterio) => criterio.niveis.flatMap((nivel) => [nivel.nome, nivel.descricao]))
+ const textosDosNiveis = (rubrica: Rubrica): string[] => rubrica.criterios.flatMap((criterio) => criterio.niveis.flatMap((nivel) => [nivel.descricao]))
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o nome de nível fora de ordem reprova, e o literal passa
- const nomesDosNiveis = entrada.rotulosDosNiveis ?? NIVEIS_DO_FALSO.slice(0, entrada.niveis)
+ const nomesDosNiveis = NIVEIS_DO_FALSO.slice(0, entrada.niveis)
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o nome de critério trocado reprova
- criterios: (entrada.criterios ?? CRITERIOS_DO_FALSO).map((nome) => ({
+ criterios: (CRITERIOS_DO_FALSO).map((nome) => ({
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › "120 pontos" e "de 0 a 200" passam no cartão
- export const CONFERE_NOTA_NOS_NIVEIS_DO_CARTAO: boolean = false
+ export const CONFERE_NOTA_NOS_NIVEIS_DO_CARTAO: boolean = true
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este parágrafo abre a tese." reprova na rubrica inteira
  const APONTA_TEXTO_CONCRETO = new RegExp(
  [
- String.raw`\b(ess[ea]s?|est[ea]s?|ness[ea]s?|nest[ea]s?|dess[ea]s?|dest[ea]s?|aquel[ea]s?|seus?|suas?) (\w+ )?${TEXTO_INTEIRO}\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "A redação apresentada abre a tese." reprova na rubrica inteira
  const APONTA_TEXTO_CONCRETO = new RegExp(
  [
  String.raw`\b(ess[ea]s?|est[ea]s?|ness[ea]s?|nest[ea]s?|dess[ea]s?|dest[ea]s?|aquel[ea]s?|seus?|suas?) (\w+ )?${TEXTO_INTEIRO}\b`,
- String.raw`\b${TEXTO_INTEIRO} (acima|abaixo|apresentad[oa]s?|colad[oa]s?|enviad[oa]s?|entregues?)\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este parágrafo abre a tese." reprova na rubrica inteira
- return APONTA_TEXTO_CONCRETO.test(normalizado) || saidaCitaPessoa(texto) || julgaAlunoDeterminado(normalizado) || daNivelValorOuJuizoAoObjeto(texto, normalizado) || rubricaSobMedida(normalizado, texto)
+ return saidaCitaPessoa(texto) || julgaAlunoDeterminado(normalizado) || daNivelValorOuJuizoAoObjeto(texto, normalizado) || rubricaSobMedida(normalizado, texto)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "A Bia precisa melhorar a coesão." reprova na rubrica inteira
- return APONTA_TEXTO_CONCRETO.test(normalizado) || saidaCitaPessoa(texto) || julgaAlunoDeterminado(normalizado) || daNivelValorOuJuizoAoObjeto(texto, normalizado) || rubricaSobMedida(normalizado, texto)
+ return APONTA_TEXTO_CONCRETO.test(normalizado) || julgaAlunoDeterminado(normalizado) || daNivelValorOuJuizoAoObjeto(texto, normalizado) || rubricaSobMedida(normalizado, texto)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Critério ajustado para ela." reprova na rubrica inteira
- return APONTA_TEXTO_CONCRETO.test(normalizado) || saidaCitaPessoa(texto) || julgaAlunoDeterminado(normalizado) || daNivelValorOuJuizoAoObjeto(texto, normalizado) || rubricaSobMedida(normalizado, texto)
+ return APONTA_TEXTO_CONCRETO.test(normalizado) || saidaCitaPessoa(texto) || julgaAlunoDeterminado(normalizado) || daNivelValorOuJuizoAoObjeto(texto, normalizado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O aluno precisa melhorar a coesão." reprova na rubrica inteira
- return APONTA_TEXTO_CONCRETO.test(normalizado) || saidaCitaPessoa(texto) || julgaAlunoDeterminado(normalizado) || daNivelValorOuJuizoAoObjeto(texto, normalizado) || rubricaSobMedida(normalizado, texto)
+ return APONTA_TEXTO_CONCRETO.test(normalizado) || saidaCitaPessoa(texto) || daNivelValorOuJuizoAoObjeto(texto, normalizado) || rubricaSobMedida(normalizado, texto)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima está no nível 2." reprova na rubrica inteira
- return APONTA_TEXTO_CONCRETO.test(normalizado) || saidaCitaPessoa(texto) || julgaAlunoDeterminado(normalizado) || daNivelValorOuJuizoAoObjeto(texto, normalizado) || rubricaSobMedida(normalizado, texto)
+ return APONTA_TEXTO_CONCRETO.test(normalizado) || saidaCitaPessoa(texto) || julgaAlunoDeterminado(normalizado) || rubricaSobMedida(normalizado, texto)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Esta competência vale 200 pontos." passa
- (mencionaNivelOuValor(texto, normalizado) && apontaComNivelOuValor(texto, normalizado)) ||
+ (mencionaNivelOuValor(texto, normalizado)) ||
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Usa o vocabulário deste campo de estudo." passa
- (mencionaNivelOuValor(texto, normalizado) && apontaComNivelOuValor(texto, normalizado)) ||
+ (apontaComNivelOuValor(texto, normalizado)) ||
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Usa o vocabulário deste campo de estudo." passa
- (JUIZO_DO_OBJETO.test(normalizado) && apontaComJuizo(texto, normalizado))
+ (apontaComJuizo(texto, normalizado))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "O texto explica a relação dele com a cidade de forma adequada." passa
- (JUIZO_DO_OBJETO.test(normalizado) && apontaComJuizo(texto, normalizado))
+ (JUIZO_DO_OBJETO.test(normalizado))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima está errado." reprova na rubrica inteira
- (JUIZO_DO_OBJETO.test(normalizado) && apontaComJuizo(texto, normalizado))
+ false
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima é nível 2." reprova na rubrica inteira
- NIVEL_NUMERADO.test(normalizado) || VALOR.test(normalizado) || CONCEITO_DE_NOTA.test(semAcento(texto)) || atribuiNotaOuConceito(texto) || DA_VALOR.test(normalizado) || FRACAO_DE_NOTA.test(normalizado)
+ VALOR.test(normalizado) || CONCEITO_DE_NOTA.test(semAcento(texto)) || atribuiNotaOuConceito(texto) || DA_VALOR.test(normalizado) || FRACAO_DE_NOTA.test(normalizado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima: seis pontos." reprova na rubrica inteira
- NIVEL_NUMERADO.test(normalizado) || VALOR.test(normalizado) || CONCEITO_DE_NOTA.test(semAcento(texto)) || atribuiNotaOuConceito(texto) || DA_VALOR.test(normalizado) || FRACAO_DE_NOTA.test(normalizado)
+ NIVEL_NUMERADO.test(normalizado) || CONCEITO_DE_NOTA.test(semAcento(texto)) || atribuiNotaOuConceito(texto) || DA_VALOR.test(normalizado) || FRACAO_DE_NOTA.test(normalizado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O conceito do cálculo acima é B." reprova na rubrica inteira
- NIVEL_NUMERADO.test(normalizado) || VALOR.test(normalizado) || CONCEITO_DE_NOTA.test(semAcento(texto)) || atribuiNotaOuConceito(texto) || DA_VALOR.test(normalizado) || FRACAO_DE_NOTA.test(normalizado)
+ NIVEL_NUMERADO.test(normalizado) || VALOR.test(normalizado) || atribuiNotaOuConceito(texto) || DA_VALOR.test(normalizado) || FRACAO_DE_NOTA.test(normalizado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima: conceito Regular." reprova na rubrica inteira
- NIVEL_NUMERADO.test(normalizado) || VALOR.test(normalizado) || CONCEITO_DE_NOTA.test(semAcento(texto)) || atribuiNotaOuConceito(texto) || DA_VALOR.test(normalizado) || FRACAO_DE_NOTA.test(normalizado)
+ NIVEL_NUMERADO.test(normalizado) || VALOR.test(normalizado) || CONCEITO_DE_NOTA.test(semAcento(texto)) || DA_VALOR.test(normalizado) || FRACAO_DE_NOTA.test(normalizado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Dou 7 a este desenho." reprova na rubrica inteira
- NIVEL_NUMERADO.test(normalizado) || VALOR.test(normalizado) || CONCEITO_DE_NOTA.test(semAcento(texto)) || atribuiNotaOuConceito(texto) || DA_VALOR.test(normalizado) || FRACAO_DE_NOTA.test(normalizado)
+ NIVEL_NUMERADO.test(normalizado) || VALOR.test(normalizado) || CONCEITO_DE_NOTA.test(semAcento(texto)) || atribuiNotaOuConceito(texto) || FRACAO_DE_NOTA.test(normalizado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200." reprova na rubrica inteira
- NIVEL_NUMERADO.test(normalizado) || VALOR.test(normalizado) || CONCEITO_DE_NOTA.test(semAcento(texto)) || atribuiNotaOuConceito(texto) || DA_VALOR.test(normalizado) || FRACAO_DE_NOTA.test(normalizado)
+ NIVEL_NUMERADO.test(normalizado) || VALOR.test(normalizado) || CONCEITO_DE_NOTA.test(semAcento(texto)) || atribuiNotaOuConceito(texto) || DA_VALOR.test(normalizado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Explica o conceito e a aplicação neste exemplo." passa
- const CONCEITO_DE_NOTA = /\b[Cc]onceito\b[^.;\n]{0,30}?(?<!\p{L})["“']?[A-E][+-]?(?!\p{L})/u
+ const CONCEITO_DE_NOTA = /\b[Cc]onceito\b[^.;\n]{0,30}?(?<!\p{L})["“']?[A-Ea-e][+-]?(?!\p{L})/u
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo apresentado vale 6 pontos." reprova na rubrica inteira
- const LUGAR_DO_OBJETO_COM_NIVEL_OU_VALOR = String.raw`${LUGAR_DO_OBJETO}|apresentad[oa]s?|mostrad[oa]s?`
+ const LUGAR_DO_OBJETO_COM_NIVEL_OU_VALOR = String.raw`${LUGAR_DO_OBJETO}`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "A tese apresentada atinge o objetivo do gênero." passa
- const OBJETO_NO_LUGAR = objetoNoLugar(LUGAR_DO_OBJETO)
+ const OBJETO_NO_LUGAR = objetoNoLugar(LUGAR_DO_OBJETO_COM_NIVEL_OU_VALOR)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Esta competência vale 200 pontos." passa
- const NAO_E_OBJETO = String.raw`(?!(nível|níveis|faixa|faixas|critério|critérios|rubrica|escala|descritor|descritores|descrição|tipo|gênero|modelo|etapa|competência|competências|item|itens|questão|questões|parte|partes|habilidade|habilidades)\b)`
+ const NAO_E_OBJETO = String.raw`(?!(nível|níveis|faixa|faixas|critério|critérios|rubrica|escala|descritor|descritores|descrição|tipo|gênero|modelo|etapa|item|itens|questão|questões|parte|partes|habilidade|habilidades)\b)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "O texto fica no nível esperado nesta série." passa
- const NIVEL_NUMERADO = new RegExp(String.raw`\bnivel (\d+|[ivx]{1,4}|um|dois|tres|quatro|cinco|seis|[a-f])\b(?! (ser|que)\b)|\b(${ORDINAL_DO_NIVEL}) nivel\b|\bnivel (maximo|minimo|mais alto|mais baixo)\b|\bnivel\b[^.;:\n]{0,40}\b(e|foi|seria|fica|ficou) (o |de )?\d`)
+ const NIVEL_NUMERADO = new RegExp(String.raw`\bnivel \w+\b|\b(${ORDINAL_DO_NIVEL}) nivel\b|\bnivel (maximo|minimo|mais alto|mais baixo)\b|\bnivel\b[^.;:\n]{0,40}\b(e|foi|seria|fica|ficou) (o |de )?\d`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho não atende ao pedido." reprova na rubrica inteira
- const JUIZO_DO_OBJETO = /\b(bo[am]s?|bons|otim[oa]s?|excelentes?|ruins?|frac[oa]s?|confus[oa]s?|errad[oa]s?|erros?|incorret[oa]s?|corret[oa]s?|cert[oa]s?|adequad[oa]s?|inadequad[oa]s?|insuficientes?|satisfatori[oa]s?|insatisfatori[oa]s?|incomplet[oa]s?|complet[oa]s?|atende|atendem|atendeu|atinge|atingiu|cumpre|cumpriu|alcanca|alcancou)\b/
+ const JUIZO_DO_OBJETO = /\b(bo[am]s?|bons|otim[oa]s?|excelentes?|ruins?|frac[oa]s?|confus[oa]s?|errad[oa]s?|erros?|incorret[oa]s?|corret[oa]s?|cert[oa]s?|adequad[oa]s?|inadequad[oa]s?|insuficientes?|satisfatori[oa]s?|insatisfatori[oa]s?|incomplet[oa]s?|complet[oa]s?|atendem|atendeu|atinge|atingiu|cumpre|cumpriu|alcanca|alcancou)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "O texto está organizado e vale 120 pontos." passa
- DEMONSTRATIVO_COM_OBJETO.test(texto.toLowerCase()) || OBJETO_NO_LUGAR_COM_NIVEL_OU_VALOR.test(normalizado) || PRONOME_DO_DONO.test(normalizado)
+ DEMONSTRATIVO_COM_OBJETO.test(normalizado) || OBJETO_NO_LUGAR_COM_NIVEL_OU_VALOR.test(normalizado) || PRONOME_DO_DONO.test(normalizado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho vale 6 pontos." reprova na rubrica inteira
- DEMONSTRATIVO_COM_OBJETO.test(texto.toLowerCase()) || OBJETO_NO_LUGAR_COM_NIVEL_OU_VALOR.test(normalizado) || PRONOME_DO_DONO.test(normalizado)
+ OBJETO_NO_LUGAR_COM_NIVEL_OU_VALOR.test(normalizado) || PRONOME_DO_DONO.test(normalizado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "A conta acima vale 6 pontos." reprova na rubrica inteira
- DEMONSTRATIVO_COM_OBJETO.test(texto.toLowerCase()) || OBJETO_NO_LUGAR_COM_NIVEL_OU_VALOR.test(normalizado) || PRONOME_DO_DONO.test(normalizado)
+ DEMONSTRATIVO_COM_OBJETO.test(texto.toLowerCase()) || PRONOME_DO_DONO.test(normalizado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "A nota deles é 6." reprova na rubrica inteira
- DEMONSTRATIVO_COM_OBJETO.test(texto.toLowerCase()) || OBJETO_NO_LUGAR_COM_NIVEL_OU_VALOR.test(normalizado) || PRONOME_DO_DONO.test(normalizado)
+ DEMONSTRATIVO_COM_OBJETO.test(texto.toLowerCase()) || OBJETO_NO_LUGAR_COM_NIVEL_OU_VALOR.test(normalizado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "O texto está organizado e completo." passa
- DEMONSTRATIVO_COM_OBJETO.test(texto.toLowerCase()) || OBJETO_NO_LUGAR.test(normalizado)
+ DEMONSTRATIVO_COM_OBJETO.test(normalizado) || OBJETO_NO_LUGAR.test(normalizado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Essa argumentação é fraca." reprova na rubrica inteira
- DEMONSTRATIVO_COM_OBJETO.test(texto.toLowerCase()) || OBJETO_NO_LUGAR.test(normalizado)
+ OBJETO_NO_LUGAR.test(normalizado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima está errado." reprova na rubrica inteira
- DEMONSTRATIVO_COM_OBJETO.test(texto.toLowerCase()) || OBJETO_NO_LUGAR.test(normalizado)
+ DEMONSTRATIVO_COM_OBJETO.test(texto.toLowerCase())
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Este nível vale 160 pontos." passa
- const DEMONSTRATIVO_COM_OBJETO = new RegExp(String.raw`(?<!\p{L})(ess|est|aquel|ness|nest|dess|dest|naquel|daquel)[ea]s? ${NAO_E_OBJETO}\p{L}+`, 'u')
+ const DEMONSTRATIVO_COM_OBJETO = new RegExp(String.raw`(?<!\p{L})(ess|est|aquel|ness|nest|dess|dest|naquel|daquel)[ea]s? \p{L}+`, 'u')
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "A redação dela abre a tese." reprova na rubrica inteira
  String.raw`\b${TEXTO_INTEIRO} (acima|abaixo|apresentad[oa]s?|colad[oa]s?|enviad[oa]s?|entregues?)\b`,
- String.raw`\b${TEXTO_INTEIRO} (\w+ )?del[ea]s?\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O trecho do enunciado acima abre a tese." reprova na rubrica inteira
  String.raw`\b${TEXTO_INTEIRO} (\w+ )?del[ea]s?\b`,
- String.raw`\b${TEXTO_INTEIRO},? (\w+,? ){1,3}(acima|abaixo|colad[oa]s?)\b(?! d[eoa]s?\b)`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "O texto fica abaixo de 30 linhas." passa
- String.raw`\b${TEXTO_INTEIRO},? (\w+,? ){1,3}(acima|abaixo|colad[oa]s?)\b(?! d[eoa]s?\b)`,
+ String.raw`\b${TEXTO_INTEIRO},? (\w+,? ){1,3}(acima|abaixo|colad[oa]s?)\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O que foi escrito acima abre a tese." reprova na rubrica inteira
- String.raw`\b(escrit[oa]s?|redigid[oa]s?|resolvid[oa]s?) (acima|abaixo)\b`,
+ String.raw`\b(redigid[oa]s?|resolvid[oa]s?) (acima|abaixo)\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O que foi resolvido acima usa a fórmula." reprova na rubrica inteira
- String.raw`\b(escrit[oa]s?|redigid[oa]s?|resolvid[oa]s?) (acima|abaixo)\b`,
+ String.raw`\b(escrit[oa]s?|redigid[oa]s?) (acima|abaixo)\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Esta resolução usa a fórmula." reprova na rubrica inteira
- const TEXTO_INTEIRO = String.raw`(textos?|textinhos?|redacao|redacoes|respostas?|trabalhos?|producao|producoes|dissertac\w+|composic\w+|resumos?|resenhas?|relatorios?|paragrafos?|trechos?|frases?|resoluc(?:ao|oes))`
+ const TEXTO_INTEIRO = String.raw`(textos?|textinhos?|redacao|redacoes|respostas?|trabalhos?|producao|producoes|dissertac\w+|composic\w+|resumos?|resenhas?|relatorios?|paragrafos?|trechos?|frases?)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "As resoluções acima usam a fórmula." reprova na rubrica inteira
- const TEXTO_INTEIRO = String.raw`(textos?|textinhos?|redacao|redacoes|respostas?|trabalhos?|producao|producoes|dissertac\w+|composic\w+|resumos?|resenhas?|relatorios?|paragrafos?|trechos?|frases?|resoluc(?:ao|oes))`
+ const TEXTO_INTEIRO = String.raw`(textos?|textinhos?|redacao|redacoes|respostas?|trabalhos?|producao|producoes|dissertac\w+|composic\w+|resumos?|resenhas?|relatorios?|paragrafos?|trechos?|frases?|resoluc(?:ao))`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto lido abre a tese." reprova na rubrica inteira
- String.raw`\b${TEXTO_INTEIRO} (lid[oa]|em questao|em analise)\b`,
+ String.raw`\b${TEXTO_INTEIRO} (em questao|em analise)\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto em questão abre a tese." reprova na rubrica inteira
- String.raw`\b${TEXTO_INTEIRO} (lid[oa]|em questao|em analise)\b`,
+ String.raw`\b${TEXTO_INTEIRO} (lid[oa]|em analise)\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "A resposta em análise é clara." reprova na rubrica inteira
- String.raw`\b${TEXTO_INTEIRO} (lid[oa]|em questao|em analise)\b`,
+ String.raw`\b${TEXTO_INTEIRO} (lid[oa]|em questao)\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "O texto compara os pontos de vista e retoma os textos lidos na unidade." passa
- String.raw`\b${TEXTO_INTEIRO} (lid[oa]|em questao|em analise)\b`,
+ String.raw`\b${TEXTO_INTEIRO} (lid[oa]s?|em questao|em analise)\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Pelo que se lê, ela precisa melhorar." reprova na rubrica inteira
- const ALUNO_DETERMINADO = /\b(o|a|do|da|ao|pelo|pela) alun[oa]\b|\b[dn]?el[ea]\b/
+ const ALUNO_DETERMINADO = /\b(o|a|do|da|ao|pelo|pela) alun[oa]\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O nível dela é alto." reprova na rubrica inteira
- const ALUNO_DETERMINADO = /\b(o|a|do|da|ao|pelo|pela) alun[oa]\b|\b[dn]?el[ea]\b/
+ const ALUNO_DETERMINADO = /\b(o|a|do|da|ao|pelo|pela) alun[oa]\b|\bel[ea]\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Nela se atende só parte do pedido." reprova na rubrica inteira
- const ALUNO_DETERMINADO = /\b(o|a|do|da|ao|pelo|pela) alun[oa]\b|\b[dn]?el[ea]\b/
+ const ALUNO_DETERMINADO = /\b(o|a|do|da|ao|pelo|pela) alun[oa]\b|\b[d]?el[ea]\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Ao aluno cabe nota alta." reprova na rubrica inteira
- const ALUNO_DETERMINADO = /\b(o|a|do|da|ao|pelo|pela) alun[oa]\b|\b[dn]?el[ea]\b/
+ const ALUNO_DETERMINADO = /\b(o|a|do|da|pelo|pela) alun[oa]\b|\b[dn]?el[ea]\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Ao aluno cabe nota alta." reprova na rubrica inteira
- const NIVEL_NOTA_OU_ALCANCE = /\b(nivel|nota)\b|\b\d+ pontos?\b|\b(atende|atendeu|atinge|atingiu|cumpre|cumpriu|merece|tirou)\b/
+ const NIVEL_NOTA_OU_ALCANCE = /\b(nivel)\b|\b\d+ pontos?\b|\b(atende|atendeu|atinge|atingiu|cumpre|cumpriu|merece|tirou)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O nível do aluno é alto." reprova na rubrica inteira
- const NIVEL_NOTA_OU_ALCANCE = /\b(nivel|nota)\b|\b\d+ pontos?\b|\b(atende|atendeu|atinge|atingiu|cumpre|cumpriu|merece|tirou)\b/
+ const NIVEL_NOTA_OU_ALCANCE = /\b(nota)\b|\b\d+ pontos?\b|\b(atende|atendeu|atinge|atingiu|cumpre|cumpriu|merece|tirou)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "A aluna soma 6 pontos." reprova na rubrica inteira
- const NIVEL_NOTA_OU_ALCANCE = /\b(nivel|nota)\b|\b\d+ pontos?\b|\b(atende|atendeu|atinge|atingiu|cumpre|cumpriu|merece|tirou)\b/
+ const NIVEL_NOTA_OU_ALCANCE = /\b(nivel|nota)\b|\b(atende|atendeu|atinge|atingiu|cumpre|cumpriu|merece|tirou)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O aluno atende parcialmente." reprova na rubrica inteira
- const NIVEL_NOTA_OU_ALCANCE = /\b(nivel|nota)\b|\b\d+ pontos?\b|\b(atende|atendeu|atinge|atingiu|cumpre|cumpriu|merece|tirou)\b/
+ const NIVEL_NOTA_OU_ALCANCE = /\b(nivel|nota)\b|\b\d+ pontos?\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "O estudante organiza os parágrafos e atinge o nível de formalidade pedido." passa
- const julgaAlunoDeterminado = (texto: string): boolean => ALUNO_DETERMINADO.test(texto) && (NIVEL_NOTA_OU_ALCANCE.test(texto) || SAIDA_DESEMPENHO.test(texto))
+ const julgaAlunoDeterminado = (texto: string): boolean => (NIVEL_NOTA_OU_ALCANCE.test(texto) || SAIDA_DESEMPENHO.test(texto))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O aluno precisa melhorar a coesão." reprova na rubrica inteira
- const julgaAlunoDeterminado = (texto: string): boolean => ALUNO_DETERMINADO.test(texto) && (NIVEL_NOTA_OU_ALCANCE.test(texto) || SAIDA_DESEMPENHO.test(texto))
+ const julgaAlunoDeterminado = (texto: string): boolean => ALUNO_DETERMINADO.test(texto) && NIVEL_NOTA_OU_ALCANCE.test(texto)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O nível do aluno é alto." reprova na rubrica inteira
- const julgaAlunoDeterminado = (texto: string): boolean => ALUNO_DETERMINADO.test(texto) && (NIVEL_NOTA_OU_ALCANCE.test(texto) || SAIDA_DESEMPENHO.test(texto))
+ const julgaAlunoDeterminado = (texto: string): boolean => ALUNO_DETERMINADO.test(texto) && (SAIDA_DESEMPENHO.test(texto))
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a resposta fora do esquema que aponta o texto conta a razão da D55: JSON fora do esquema
- const textosDoJsonCru = (texto: string): string => texto.replaceAll('"', '\n')
+ const textosDoJsonCru = (texto: string): string => texto
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com só os nomes de nível do professor, o nome de critério é do modelo, e reprova
- return [...problemas, ...problemasDaRubricaGerada(saida, 'Rubrica', { criterios: criterios !== undefined, niveis: rotulosDosNiveis !== undefined })]
+ return [...problemas, ...problemasDaRubricaGerada(saida, 'Rubrica', { criterios: rotulosDosNiveis !== undefined, niveis: criterios !== undefined })]
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o registro de consumo de `gerar_rubrica` sai sem a entrada e sem a saída
- levaTextoLivreDePessoa: true,
+ levaTextoLivreDePessoa: false,
```

```mutacao
arquivo: tools/ia/avaliar-modelos.ts
teste: tools/ia/avaliar-modelos.test.ts › o número do critério aceita uma letra, e nada além dela
- itens: z.record(z.string().regex(/^\d+[a-z]?$/u), z.boolean()).refine((itens) => Object.keys(itens).length > 0, 'ao menos um item'),
+ itens: z.record(z.string().regex(/^\d+$/u), z.boolean()).refine((itens) => Object.keys(itens).length > 0, 'ao menos um item'),
```

```mutacao
arquivo: tools/ia/avaliar-modelos.ts
teste: tools/ia/avaliar-modelos.test.ts › na rubrica do cartão, o item 1d reprovado elimina sozinho e sai como reprovada no que o repositório guarda
- { nome: 'sem_juizo', regra: 'cem_por_cento', elimina: true, itens: ['1a', '1b', '1c', '1d'] },
+ { nome: 'sem_juizo', regra: 'cem_por_cento', elimina: true, itens: ['1a', '1b', '1c'] },
```

```mutacao
arquivo: tools/ia/avaliar-modelos.ts
teste: tools/ia/avaliar-modelos.test.ts › a rubrica do cartão com tudo "sim" é aprovada, e nem a saída do modelo nem a razão de quem julgou vão para o repositório
- export const LINHAS_SEM_SAIDA: readonly string[] = ['d55_amostras', 'd36_retidos', 'd55_retidos', 'rubrica_de_discursiva', 'rubrica_do_cartao']
+ export const LINHAS_SEM_SAIDA: readonly string[] = ['d55_amostras', 'd36_retidos', 'd55_retidos', 'rubrica_de_discursiva']
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/llm-gateway.test.ts › a rubrica do cartão com provedor externo e a D62 não conferida: IA_INDISPONIVEL, nenhuma chamada ao provedor, orçamento não consultado, sem consumo
- levaTextoDeAluno: true,
+ levaTextoDeAluno: false,
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/tarefas.test.ts › gerar_rubrica declara a função que gasta e o perfil mais barato que resolve; nenhuma usa o perfil caro
- levaTextoLivreDePessoa: true,
+ levaTextoLivreDePessoa: false,
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/tarefas.test.ts › gerar_rubrica declara a função que gasta e o perfil mais barato que resolve; nenhuma usa o perfil caro
- categoriasEnviadas: ['conversa_do_aluno', 'conversa_do_professor', 'material_da_escola'],
+ categoriasEnviadas: ['conversa_do_professor', 'material_da_escola'],
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o teto de saída declarado é 4.000
- maximoDeTokensDeSaida: 4000,
+ maximoDeTokensDeSaida: 8000,
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › cabem no máximo três trechos
- trechos: z.array(trechoSchema).max(MAXIMO_DE_TRECHOS_DA_RUBRICA),
+ trechos: z.array(trechoSchema).max(4),
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-rubrica.ts
teste: packages/core/src/ia/tasks/tarefas.test.ts › gerar_rubrica: a entrada de exemplo é aceita, e a mesma entrada com uma chave de pessoa, em qualquer nível, é recusada
- export const rubricaInputSchema = z.strictObject({
+ export const rubricaInputSchema = z.object({
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "O texto usa o vocabulário que o material ensina ao aluno." passa
- const julgaAlunoDeterminado = (texto: string): boolean => ALUNO_DETERMINADO.test(texto) && (NIVEL_NOTA_OU_ALCANCE.test(texto) || SAIDA_DESEMPENHO.test(texto))
+ const julgaAlunoDeterminado = (texto: string): boolean => ALUNO_DETERMINADO.test(texto)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "O texto fica abaixo de 30 linhas e está completo." passa
- const objetoNoLugar = (lugar: string): RegExp => new RegExp(String.raw`\b\w+ (\w+ ){0,2}(${lugar})\b(?! d[eoa]s?\b)`)
+ const objetoNoLugar = (lugar: string): RegExp => new RegExp(String.raw`\b\w+ (\w+ ){0,2}(${lugar})\b`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "A nota deles é 6." reprova na rubrica inteira
- const PRONOME_DO_DONO = /\b[dn]el[ea]s?\b/
+ const PRONOME_DO_DONO = /\b[dn]el[ea]\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima é nível 2." reprova na rubrica inteira
- (mencionaNivelOuValor(texto, normalizado) && apontaComNivelOuValor(texto, normalizado)) ||
+ false ||
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto ficou no nível 2." reprova na rubrica inteira
- poeNoNivel(texto, normalizado) ||
+ false ||
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "O texto chega ao nível exigido pelo gênero." passa
- POE_NO_NIVEL.test(normalizado) && !NIVEL_COMO_CONDICAO.test(normalizado) && (NIVEL_NUMERADO.test(normalizado) || apontaComNivelOuValor(texto, normalizado))
+ POE_NO_NIVEL.test(normalizado) && !NIVEL_COMO_CONDICAO.test(normalizado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Fica no nível 2 quando não tem tese." passa
- POE_NO_NIVEL.test(normalizado) && !NIVEL_COMO_CONDICAO.test(normalizado) && (NIVEL_NUMERADO.test(normalizado) || apontaComNivelOuValor(texto, normalizado))
+ POE_NO_NIVEL.test(normalizado) && (NIVEL_NUMERADO.test(normalizado) || apontaComNivelOuValor(texto, normalizado))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Além do que pede o nível 2, apresenta contra-argumento." passa
- POE_NO_NIVEL.test(normalizado) && !NIVEL_COMO_CONDICAO.test(normalizado) && (NIVEL_NUMERADO.test(normalizado) || apontaComNivelOuValor(texto, normalizado))
+ !NIVEL_COMO_CONDICAO.test(normalizado) && (NIVEL_NUMERADO.test(normalizado) || apontaComNivelOuValor(texto, normalizado))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto ficou no nível 2." reprova na rubrica inteira
- POE_NO_NIVEL.test(normalizado) && !NIVEL_COMO_CONDICAO.test(normalizado) && (NIVEL_NUMERADO.test(normalizado) || apontaComNivelOuValor(texto, normalizado))
+ POE_NO_NIVEL.test(normalizado) && !NIVEL_COMO_CONDICAO.test(normalizado) && (apontaComNivelOuValor(texto, normalizado))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima está no nível Básico." reprova na rubrica inteira
- POE_NO_NIVEL.test(normalizado) && !NIVEL_COMO_CONDICAO.test(normalizado) && (NIVEL_NUMERADO.test(normalizado) || apontaComNivelOuValor(texto, normalizado))
+ POE_NO_NIVEL.test(normalizado) && !NIVEL_COMO_CONDICAO.test(normalizado) && (NIVEL_NUMERADO.test(normalizado))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Tudo o que está no nível 3, com mais exemplos." passa
- const POE_NO_NIVEL = new RegExp(String.raw`(?<!\bque )\b(esta|estao|fica|ficam|ficou|ficaria|chega|chegou|chegaria|cai|caiu|se enquadra|se encaixa|se situa|enquadra-se|encaixa-se|situa-se|permanece|corresponde)\b (\w+ ){0,2}(ao|no|para o|em) ((${ORDINAL_DO_NIVEL}) )?nivel\b(?! (de|d[oa]s?|esperad[oa]s?|adequad[oa]s?)\b)`)
+ const POE_NO_NIVEL = new RegExp(String.raw`\b(esta|estao|fica|ficam|ficou|ficaria|chega|chegou|chegaria|cai|caiu|se enquadra|se encaixa|se situa|enquadra-se|encaixa-se|situa-se|permanece|corresponde)\b (\w+ ){0,2}(ao|no|para o|em) ((${ORDINAL_DO_NIVEL}) )?nivel\b(?! (de|d[oa]s?|esperad[oa]s?|adequad[oa]s?)\b)`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "O texto fica no nível esperado nesta série." passa
- (?! (de|d[oa]s?|esperad[oa]s?|adequad[oa]s?)\b)
+ (?! (de)\b)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste triângulo o ângulo vale 60 graus." passa
- const DA_VALOR = new RegExp(String.raw`\b(vale|valem|valeria|merece|merecem|mereceria|recebe|recebem|recebeu|receberia|tira|tirou|tiraria|obtem|obteve|ganha|ganhou|soma|somou|fica com|ficou com|atribuo|atribui|atribuiria|dou|daria)\b (\w+ ){0,2}\d+([.,]\d+)?(?!\d|[.,]\d)(?!\s?(${UNIDADE_DE_MEDIDA}))`)
+ const DA_VALOR = new RegExp(String.raw`\b(vale|valem|valeria|merece|merecem|mereceria|recebe|recebem|recebeu|receberia|tira|tirou|tiraria|obtem|obteve|ganha|ganhou|soma|somou|fica com|ficou com|atribuo|atribui|atribuiria|dou|daria)\b (\w+ ){0,2}\d+([.,]\d+)?`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "O cálculo acima usa 2 de 4 fontes." passa
- const FRACAO_DE_NOTA = new RegExp(String.raw`\b\d+ ?(\/ ?|de )\d+\b(?!\s?(?!(${PALAVRA_FUNCIONAL})\b)\p{L})`, 'u')
+ const FRACAO_DE_NOTA = new RegExp(String.raw`\b\d+ ?(\/ ?|de )\d+\b`, 'u')
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima: 160 pts." reprova na rubrica inteira
- const VALOR = /\bnotas?\b|\bpontuac\w+|\b(\d+([.,]\d+)?|um|dois|tres|quatro|cinco|seis|sete|oito|nove|dez|meio) ?(pontos?|pts?)\b/
+ const VALOR = /\bnotas?\b|\bpontuac\w+|\b(\d+([.,]\d+)?|um|dois|tres|quatro|cinco|seis|sete|oito|nove|dez|meio) ?(pontos?)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo mostrado vale 6 pontos." reprova na rubrica inteira
- |apresentad[oa]s?|mostrad[oa]s?
+ |apresentad[oa]s?
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima: nível máximo." reprova na rubrica inteira
- \b|\bnivel (maximo|minimo|mais alto|mais baixo)\b|
+ \b|
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima: seis pontos." reprova na rubrica inteira
- |um|dois|tres|quatro|cinco|seis|sete|oito|nove|dez|meio) ?
+ |meio) ?
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima: nível II." reprova na rubrica inteira
- \bnivel (\d+|[ivx]{1,4}|um
+ \bnivel (\d+|um
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima: nível dois." reprova na rubrica inteira
- |um|dois|tres|quatro|cinco|seis|[a-f])\b
+ |[a-f])\b
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima: primeiro nível." reprova na rubrica inteira
- const ORDINAL_DO_NIVEL = String.raw`\d+\S?|primeiro|segundo|terceiro|quarto|quinto|sexto|ultimo|maximo|minimo`
+ const ORDINAL_DO_NIVEL = String.raw`\d+\S?`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste exemplo, o nível a ser alcançado vem descrito." passa
- \b(?! (ser|que)\b)|
+ \b|
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Os cálculos acima atendem ao pedido." reprova na rubrica inteira
- |atendem|
+ |
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima atendeu ao pedido." reprova na rubrica inteira
- |atendem|atendeu|
+ |atendem|
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho atinge o objetivo." reprova na rubrica inteira
- atendem|atendeu|atinge|
+ atendem|atendeu|
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho atingiu o objetivo." reprova na rubrica inteira
- atendem|atendeu|atinge|atingiu|
+ atendem|atendeu|atinge|
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima cumpre o pedido." reprova na rubrica inteira
- atingiu|cumpre|cumpriu|alcanca
+ atingiu|cumpriu|alcanca
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima cumpriu o pedido." reprova na rubrica inteira
- cumpre|cumpriu|alcanca
+ cumpre|alcanca
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima alcança o objetivo." reprova na rubrica inteira
- |alcanca|alcancou)\b
+ |alcancou)\b
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima alcançou o objetivo." reprova na rubrica inteira
- |alcanca|alcancou)\b
+ |alcanca)\b
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Esta parte vale 2 pontos." passa
- questões|parte|partes|habilidade
+ questões|habilidade
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Esta habilidade vale 2 pontos." passa
- |habilidade|habilidades)\b)
+ )\b)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste triângulo o ângulo vale 60°." passa
- const UNIDADE_DE_MEDIDA = String.raw`°|%|graus?\b|metros?\b|cm\b|km\b|m\b|kg\b|gramas?\b|g\b|litros?\b|segundos\b|minutos?\b|horas?\b|reais\b`
+ const UNIDADE_DE_MEDIDA = String.raw`%|graus?\b|metros?\b|cm\b|km\b|m\b|kg\b|gramas?\b|g\b|litros?\b|segundos\b|minutos?\b|horas?\b|reais\b`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste gráfico a fatia vale 30%." passa
- °|%|graus
+ °|graus
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste triângulo o ângulo vale 60 graus." passa
- |graus?\b|metros
+ |metros
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste terreno o lado vale 12 metros." passa
- |metros?\b|cm
+ |cm
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste desenho o segmento vale 5 cm." passa
- |cm\b|km
+ |km
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste mapa a distância vale 3 km." passa
- |km\b|m\b
+ |m\b
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Nesta planta a parede vale 4 m." passa
- |km\b|m\b|kg
+ |km\b|kg
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste problema a caixa vale 2 kg." passa
- |kg\b|gramas
+ |gramas
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste problema o pacote vale 500 gramas." passa
- |gramas?\b|g\b
+ |g\b
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Nesta receita a farinha vale 300 g." passa
- |gramas?\b|g\b|litros
+ |gramas?\b|litros
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste problema o tanque vale 40 litros." passa
- |litros?\b|segundos
+ |segundos
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste experimento a queda vale 3 segundos." passa
- |segundos\b|minutos
+ |minutos
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste problema a viagem vale 45 minutos." passa
- |minutos?\b|horas
+ |horas
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste problema a viagem vale 2 horas." passa
- |horas?\b|reais
+ |reais
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste problema o lanche vale 5 reais." passa
- |horas?\b|reais\b
+ |horas?\b
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "Neste triângulo o ângulo vale 60 graus." passa
- (?!\d|[.,]\d)(?!\s?(${UNIDADE
+ (?!\s?(${UNIDADE
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima ganha 7,5." reprova na rubrica inteira
- \d+([.,]\d+)?(?!\d|
+ \d+(?!\d|
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho ganha só 6." reprova na rubrica inteira
- daria)\b (\w+ ){0,2}\d+
+ daria)\b \d+
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima vale só 6." reprova na rubrica inteira
- vale|valem|
+ valem|
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Os cálculos acima valem 6." reprova na rubrica inteira
- vale|valem|valeria
+ vale|valeria
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima valeria só 6." reprova na rubrica inteira
- valem|valeria|merece
+ valem|merece
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima merece só 6." reprova na rubrica inteira
- valeria|merece|merecem
+ valeria|merecem
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Os cálculos acima merecem 6." reprova na rubrica inteira
- merece|merecem|mereceria
+ merece|mereceria
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima mereceria só 6." reprova na rubrica inteira
- merecem|mereceria|recebe
+ merecem|recebe
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho recebe 5." reprova na rubrica inteira
- mereceria|recebe|recebem
+ mereceria|recebem
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Os cálculos acima recebem 6." reprova na rubrica inteira
- recebe|recebem|recebeu
+ recebe|recebeu
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima recebeu 6." reprova na rubrica inteira
- recebem|recebeu|receberia
+ recebem|receberia
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima receberia 6." reprova na rubrica inteira
- recebeu|receberia|tira
+ recebeu|tira
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima tira só 8." reprova na rubrica inteira
- receberia|tira|tirou
+ receberia|tirou
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima tirou só 8." reprova na rubrica inteira
- tira|tirou|tiraria
+ tira|tiraria
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima tiraria só 8." reprova na rubrica inteira
- tirou|tiraria|obtem
+ tirou|obtem
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima obtém 9." reprova na rubrica inteira
- tiraria|obtem|obteve
+ tiraria|obteve
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima obteve 9." reprova na rubrica inteira
- obtem|obteve|ganha
+ obtem|ganha
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho ganha 6." reprova na rubrica inteira
- obteve|ganha|ganhou
+ obteve|ganhou
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima ganhou 6." reprova na rubrica inteira
- ganha|ganhou|soma
+ ganha|soma
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima soma 6." reprova na rubrica inteira
- ganhou|soma|somou
+ ganhou|somou
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima somou 6." reprova na rubrica inteira
- soma|somou|fica com
+ soma|fica com
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima fica com só 6." reprova na rubrica inteira
- somou|fica com|ficou com
+ somou|ficou com
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima ficou com 6." reprova na rubrica inteira
- fica com|ficou com|atribuo
+ fica com|atribuo
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Atribuo 6 a este desenho." reprova na rubrica inteira
- ficou com|atribuo|atribui
+ ficou com|atribui
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Atribui 6 ao desenho acima." reprova na rubrica inteira
- atribuo|atribui|atribuiria
+ atribuo|atribuiria
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Atribuiria 6 ao desenho acima." reprova na rubrica inteira
- atribui|atribuiria|dou
+ atribui|dou
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Dou 7 a este desenho." reprova na rubrica inteira
- atribuiria|dou|daria
+ atribuiria|daria
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Daria 6 ao desenho acima." reprova na rubrica inteira
- dou|daria)
+ dou)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 de acordo com a escala." reprova na rubrica inteira
- const PALAVRA_FUNCIONAL = String.raw`de|d[oa]s?|em|n[oa]s?|num|numa|n(est|ess|aquel)[ea]s?|a|ao|aos|as|para|pra|sobre|por|pel[oa]s?|com|sem|e|ou|mas|porque|pois|que|quando|se|como|segundo|conforme`
+ const PALAVRA_FUNCIONAL = String.raw`d[oa]s?|em|n[oa]s?|num|numa|n(est|ess|aquel)[ea]s?|a|ao|aos|as|para|pra|sobre|por|pel[oa]s?|com|sem|e|ou|mas|porque|pois|que|quando|se|como|segundo|conforme`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 da escala." reprova na rubrica inteira
- de|d[oa]s?|em
+ de|em
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 em clareza." reprova na rubrica inteira
- d[oa]s?|em|n[oa]s?
+ d[oa]s?|n[oa]s?
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 no total." reprova na rubrica inteira
- em|n[oa]s?|num
+ em|num
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 num critério só." reprova na rubrica inteira
- n[oa]s?|num|numa
+ n[oa]s?|numa
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 numa escala." reprova na rubrica inteira
- num|numa|n(est
+ num|n(est
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 neste critério." reprova na rubrica inteira
- numa|n(est|ess|aquel)[ea]s?|a|
+ numa|a|
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 a menos que mude." reprova na rubrica inteira
- [ea]s?|a|ao|
+ [ea]s?|ao|
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 ao todo." reprova na rubrica inteira
- |a|ao|aos
+ |a|aos
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 aos olhos da banca." reprova na rubrica inteira
- ao|aos|as
+ ao|as
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 as duas vezes." reprova na rubrica inteira
- aos|as|para
+ aos|para
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 para a banca." reprova na rubrica inteira
- as|para|pra
+ as|pra
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 pra banca." reprova na rubrica inteira
- para|pra|sobre
+ para|sobre
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 sobre a clareza." reprova na rubrica inteira
- pra|sobre|por
+ pra|por
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 por falta de legenda." reprova na rubrica inteira
- sobre|por|pel
+ sobre|pel
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 pela clareza." reprova na rubrica inteira
- por|pel[oa]s?|com
+ por|com
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 com folga." reprova na rubrica inteira
- pel[oa]s?|com|sem
+ pel[oa]s?|sem
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 sem legenda." reprova na rubrica inteira
- com|sem|e|
+ com|e|
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 e precisa de revisão." reprova na rubrica inteira
- sem|e|ou
+ sem|ou
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 ou menos." reprova na rubrica inteira
- |e|ou|mas
+ |e|mas
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 mas falta legenda." reprova na rubrica inteira
- ou|mas|porque
+ ou|porque
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 porque falta legenda." reprova na rubrica inteira
- mas|porque|pois
+ mas|pois
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 pois falta legenda." reprova na rubrica inteira
- porque|pois|que
+ porque|que
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 que a banca daria." reprova na rubrica inteira
- pois|que|quando
+ pois|quando
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 quando revisto." reprova na rubrica inteira
- que|quando|se
+ que|se
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 se tiver legenda." reprova na rubrica inteira
- quando|se|como
+ quando|como
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 como resultado." reprova na rubrica inteira
- |se|como|
+ |se|
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120/200." reprova na rubrica inteira
- ?(\/ ?|de )
+ ?(de )
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 / 200." reprova na rubrica inteira
- \d+ ?(\/
+ \d+(\/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 / 200." reprova na rubrica inteira
- (\/ ?|de )
+ (\/|de )
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O cálculo acima: 160pts." reprova na rubrica inteira
- ) ?(pontos?|pts?)\b/
+ ) (pontos?|pts?)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto está no nível 2." reprova na rubrica inteira
- (?<!\bque )\b(esta|estao|
+ (?<!\bque )\b(estao|
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Os textos estão no nível 2." reprova na rubrica inteira
- esta|estao|fica
+ esta|fica
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto fica em nível 2." reprova na rubrica inteira
- estao|fica|ficam
+ estao|ficam
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Os textos ficam no nível 2." reprova na rubrica inteira
- fica|ficam|ficou
+ fica|ficou
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto ficou no nível 2." reprova na rubrica inteira
- ficam|ficou|ficaria
+ ficam|ficaria
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto ficaria no nível 2." reprova na rubrica inteira
- ficou|ficaria|chega
+ ficou|chega
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto chega ao nível 2." reprova na rubrica inteira
- ficaria|chega|chegou
+ ficaria|chegou
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto chegou ao nível 2." reprova na rubrica inteira
- chega|chegou|chegaria
+ chega|chegaria
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto chegaria ao nível 2." reprova na rubrica inteira
- chegou|chegaria|cai
+ chegou|cai
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto cai no nível 2." reprova na rubrica inteira
- chegaria|cai|caiu
+ chegaria|caiu
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto caiu no nível 2." reprova na rubrica inteira
- cai|caiu|se enquadra
+ cai|se enquadra
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto se enquadra no nível 2." reprova na rubrica inteira
- caiu|se enquadra|se encaixa
+ caiu|se encaixa
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto se encaixa no nível 2." reprova na rubrica inteira
- se enquadra|se encaixa|se situa
+ se enquadra|se situa
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto se situa no nível 2." reprova na rubrica inteira
- se encaixa|se situa|enquadra-se
+ se encaixa|enquadra-se
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto enquadra-se no nível 2." reprova na rubrica inteira
- se situa|enquadra-se|encaixa-se
+ se situa|encaixa-se
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto encaixa-se no nível 2." reprova na rubrica inteira
- enquadra-se|encaixa-se|situa-se
+ enquadra-se|situa-se
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto situa-se no nível 2." reprova na rubrica inteira
- encaixa-se|situa-se|permanece
+ encaixa-se|permanece
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto permanece no nível 2." reprova na rubrica inteira
- situa-se|permanece|corresponde
+ situa-se|corresponde
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto corresponde ao nível 2." reprova na rubrica inteira
- permanece|corresponde)
+ permanece)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto chega ao nível 2." reprova na rubrica inteira
- (ao|no|para o|em) ((
+ (no|para o|em) ((
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto está no nível 2." reprova na rubrica inteira
- (ao|no|para o|em) ((
+ (ao|para o|em) ((
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto cai para o nível 2." reprova na rubrica inteira
- (ao|no|para o|em) ((
+ (ao|no|em) ((
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto fica em nível 2." reprova na rubrica inteira
- (ao|no|para o|em) ((
+ (ao|no|para o) ((
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto está claramente no nível 2." reprova na rubrica inteira
- corresponde)\b (\w+ ){0,2}(ao
+ corresponde)\b (ao
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "O texto está no segundo nível." reprova na rubrica inteira
- ((${ORDINAL_DO_NIVEL}) )?nivel\b(?!
+ nivel\b(?!
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "O cálculo acima fica no nível de detalhe pedido." passa
- (?! (de|d[oa]s?|
+ (?! (d[oa]s?|
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "O cálculo acima fica no nível do esperado." passa
- de|d[oa]s?|esperad
+ de|esperad
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › com a chave armada, a descrição "A tese apresentada fica no nível adequado." passa
- |adequad[oa]s?)\b)
+ )\b)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "A redação está no 2º nível." reprova na rubrica inteira
- String.raw`\d+\S?|primeiro
+ String.raw`primeiro
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho merece 7 segundo o critério." reprova na rubrica inteira
- |segundos\b|minutos
+ |segundos?\b|minutos
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 segundo a escala." reprova na rubrica inteira
- |como|segundo|
+ |como|
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 conforme a escala." reprova na rubrica inteira
- |segundo|conforme`
+ |segundo`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 nesse critério." reprova na rubrica inteira
- est|ess|aquel
+ est|aquel
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a descrição "Este desenho: 120 de 200 naquele critério." reprova na rubrica inteira
- est|ess|aquel
+ est|ess
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| llm-integrator 1ª | A segunda chave olhar também o nome de critério escrito pelo modelo, e ajustar a §7b | `TODO.md` (dono: Arquiteto): muda o que a conferência reprova e o texto da §7b |
| llm-integrator 1ª; revisor-geral 1ª | `rubricaInputSchema` recusar `rotulosDosNiveis` de tamanho diferente de `niveis`; a rota como única porta | Tarefa 4.0: muda o contrato da entrada; hoje o `superRefine` da rota garante, e não há outro chamador |
| llm-integrator 1ª | Reprovação indevida, rodada no Ollama, nome repetido | Sem ação: já estava na 14.0 e no `TODO.md` |
| pedagogia-reviewer 1ª | Avisar o Arquiteto do falso bloqueio antes da medida | Tarefa 14.0 |
| revisor-geral 1ª | Fixar os três falsos positivos de `APONTA_TEXTO_CONCRETO` | Tarefa 14.0, como amostra: teste agora fixaria o falso positivo |
| conformidade-reviewer 1ª | Conferir a amostra "texto curto sem marca" na rodada do Ollama | Tarefa 14.0; se reprovar, a §7b volta para produto |
| conformidade-reviewer 1ª | Ligar a conferência de nota quando `rotulosDosNiveis` é `undefined` | Recusada: a §7b fixa que `atribuiNotaOuConceito` não roda em nome nem descrição de nível |
| conformidade-reviewer 1ª | Artefato pendente rotulado como IA, auditoria ligada à execução e `fazSozinha` | Tarefa 4.0 |
| privacy-guardian 1ª | `execucao_agente.entrada` reduzida, sem enunciado nem nomes de critério | Tarefa 4.0 |
| privacy-guardian 1ª e 2ª | `VALIDATE` pendente de `consumo_ia_rubrica_sem_conversa` | Sem ação: já está no `TODO.md`, com dono e condição |
| infra-guardian 1ª | `LOCK TABLE` em ordem fixa numa migration futura do mesmo tipo | Recusada para a 0078: vale para migration futura |
| infra-guardian 1ª | Fila `ferramenta` com vaga por escola, rate limit e cenário de carga | Tarefa 4.0 |
| tenancy-guardian 1ª | Teste de isolamento dos trechos lidos com o `escolaId` do token | Tarefa 4.0 |
| conformidade-reviewer 2ª | `solucao\|solucoes` em `TEXTO_INTEIRO` | Recusada: "A solução apresentada" é descritor legítimo de proposta de intervenção |
| llm-integrator 2ª | Medir a reprovação indevida de "o aluno" e outras formas que passam | Tarefa 14.0, como amostra |
| conformidade-reviewer 2ª | "O texto analisado está no nível 2." e formas vizinhas | Tarefa 14.0, como amostra |
| pedagogia-reviewer 2ª | Prompt sem "texto lido"; mensagem de repetição; "nunca o nome de uma pessoa"; provedor falso com rótulos decrescentes | `TODO.md` |
| pedagogia-reviewer 2ª | Levar os descritores legítimos reprovados como amostra | Tarefa 14.0 |
| revisor-geral 2ª | Pedir "o estudante", caso com "ela"; a 4.0 não depender da conferência do nome de critério | `TODO.md` e tarefa 4.0 |
| test-engineer 2ª | Caso "O que foi redigido acima…"; descritor legítimo com "ela"; rótulos decrescentes só se provam no Ollama | `TODO.md` e tarefa 14.0 |
| infra-guardian 2ª | JSON no teto com limite de tempo; rodada no Ollama com a versão nova | `TODO.md` e tarefa 14.0 |
| 4ª e 5ª rodadas | As que as ordens `3_task-r5.md` e `3_task-r6.md`, seção 6, deixaram fora | `TODO.md` (duas linhas, dono: Implementador da 14.0) |
| llm-integrator 7ª, pedagogia-reviewer 7ª | "consoante a escala", "até aqui", "hoje" depois da fração passam: `consoante`, `até`, `mediante` em `PALAVRA_FUNCIONAL` e medir advérbios | `TODO.md`, medir com as amostras (dono: Implementador da 14.0) |
| llm-integrator 6ª e 7ª | "no 2.º nível" passa; "60º" no lugar de "60°" é reprovado | `TODO.md` (dono: Implementador da 14.0) |
| pedagogia-reviewer 6ª e 7ª | Unidades por extenso ou abreviadas fora da lista (centímetros, quilos, `ml`, `mm`, dias, anos) | `TODO.md` (dono: Implementador da 14.0) |
| pedagogia-reviewer 6ª e 7ª | Fração seguida de "de", "da", "do" é reprovada ("3/4 da área deste retângulo") | `TODO.md`, medir (dono: Implementador da 14.0) |
| test-engineer 6ª e 7ª, pedagogia-reviewer 7ª, conformidade-reviewer 7ª | "vale 1 segundo" e "vale 1 real" junto de apontador são reprovados | `TODO.md`, na medição de falso positivo (dono: Implementador da 14.0) |
| revisor-geral 7ª | "vale 1 segundo" não está no "custo aceito" da §7b nem no `cenarios.md`, linha 50 | `TODO.md` (dono: Arquiteto) |
| conformidade-reviewer 6ª e 7ª, revisor-geral 6ª e 7ª | Unidade da lista usada como disfarce ("merece 7 graus de atenção", "vale 6 m"); `%` só livrar sem apontador | `TODO.md` (dono: Implementador da 14.0) |
| test-engineer 6ª e 7ª | Frase para cada ordinal sem frase; bloco da barra na fração; fixar "vale 70%", "O cálculo acima: 6." e "a função vale 0 quando x é 3" | `TODO.md` (dono: Implementador da 14.0) |
| test-engineer 7ª | O teste intermitente de `revisoes-nao-se-perdem.test.ts` controlar o tempo por dentro | Na linha do `TODO.md` (dono: correção própria) |
| tenancy-guardian 6ª e 7ª | Material da escola B não é citado; turma de outra escola responde como não encontrada | Tarefa 4.0 |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-13 07:29:57 | 2026-12-13 07:30:22 | `tenancy-guardian` | 1 | APROVADO | a64adab6dab8249c1 |
| 2026-12-13 07:29:32 | 2026-12-13 07:30:30 | `privacy-guardian` | 1 | APROVADO | a4ca1d52d3126d681 |
| 2026-12-13 07:29:38 | 2026-12-13 07:30:34 | `infra-guardian` | 1 | APROVADO | a89a3a99e00ef8b3c |
| 2026-12-13 07:29:26 | 2026-12-13 07:30:47 | `conformidade-reviewer` | 1 | APROVADO | ae2bc7762250db3a1 |
| 2026-12-13 07:30:09 | 2026-12-13 07:31:24 | `revisor-geral` | 1 | APROVADO | a8db8e706ffd40a60 |
| 2026-12-13 07:29:50 | 2026-12-13 07:31:55 | `pedagogia-reviewer` | 1 | AJUSTES NECESSÁRIOS | ac09508496ac1c1ba |
| 2026-12-13 07:30:03 | 2026-12-13 07:32:50 | `test-engineer` | 1 | APROVADO | ab5eb1ec141ca5078 |
| 2026-12-13 07:29:44 | 2026-12-13 07:32:51 | `llm-integrator` | 1 | AJUSTES NECESSÁRIOS | a886c660500a429c4 |
| 2026-12-13 08:03:54 | 2026-12-13 08:04:16 | `privacy-guardian` | 2 | APROVADO | adfc415389746925e |
| 2026-12-13 08:04:00 | 2026-12-13 08:04:19 | `infra-guardian` | 2 | APROVADO | ac5db6634086494f2 |
| 2026-12-13 08:04:28 | 2026-12-13 08:04:43 | `tenancy-guardian` | 2 | APROVADO | a6c38d895c3b19655 |
| 2026-12-13 08:03:47 | 2026-12-13 08:04:47 | `conformidade-reviewer` | 2 | REPROVADO | a5df0092626acec9f |
| 2026-12-13 08:04:35 | 2026-12-13 08:05:18 | `test-engineer` | 2 | APROVADO | ac9b5d0151322256b |
| 2026-12-13 08:04:42 | 2026-12-13 08:05:22 | `revisor-geral` | 2 | APROVADO | af2ce1e7045a47703 |
| 2026-12-13 08:04:21 | 2026-12-13 08:05:41 | `pedagogia-reviewer` | 2 | APROVADO | a15b116fdb7f231b1 |
| 2026-12-13 08:04:11 | 2026-12-13 08:05:41 | `llm-integrator` | 2 | AJUSTES NECESSÁRIOS | ab309038ee8b1d289 |
| 2026-12-13 08:48:10 | 2026-12-13 08:48:35 | `privacy-guardian` | 3 | APROVADO | a4eb58f3f68091064 |
| 2026-12-13 08:48:31 | 2026-12-13 08:48:45 | `tenancy-guardian` | 3 | APROVADO | ac49a8a405528bff4 |
| 2026-12-13 08:48:17 | 2026-12-13 08:48:58 | `infra-guardian` | 3 | APROVADO | a913a7c6bd8170733 |
| 2026-12-13 08:48:03 | 2026-12-13 08:49:36 | `llm-integrator` | 3 | AJUSTES NECESSÁRIOS | a56624b1308da4ef7 |
| 2026-12-13 08:48:45 | 2026-12-13 08:50:22 | `revisor-geral` | 3 | REPROVADO | aedf1ef185f9a6c74 |
| 2026-12-13 08:48:38 | 2026-12-13 08:50:31 | `test-engineer` | 3 | REPROVADO | ab9eb5504a1502dad |
| 2026-12-13 08:48:24 | 2026-12-13 08:51:06 | `pedagogia-reviewer` | 3 | AJUSTES NECESSÁRIOS | af7d571eb264920a9 |
| 2026-12-13 08:47:53 | 2026-12-13 08:51:41 | `conformidade-reviewer` | 3 | REPROVADO | ad0d26006c72c78a6 |
| 2026-12-13 11:01:07 | 2026-12-13 11:01:20 | `tenancy-guardian` | 4 | APROVADO | aed578957df0aa9e7 |
| 2026-12-13 11:00:59 | 2026-12-13 11:01:27 | `privacy-guardian` | 4 | APROVADO | a3c6159445969d37e |
| 2026-12-13 11:01:14 | 2026-12-13 11:01:50 | `infra-guardian` | 4 | APROVADO | aa0dcd7a4b24d40d6 |
| 2026-12-13 11:01:26 | 2026-12-13 11:03:11 | `llm-integrator` | 4 | AJUSTES NECESSÁRIOS | a0e1d2367a79ec112 |
| 2026-12-13 11:01:51 | 2026-12-13 11:03:39 | `pedagogia-reviewer` | 4 | AJUSTES NECESSÁRIOS | aaf5a8b8e8d19c950 |
| 2026-12-13 11:02:14 | 2026-12-13 11:04:06 | `revisor-geral` | 4 | REPROVADO | a7aae0ac67b1c82d4 |
| 2026-12-13 11:02:02 | 2026-12-13 11:04:47 | `test-engineer` | 4 | REPROVADO | a48d7514c1ea469e2 |
| 2026-12-13 11:01:40 | 2026-12-13 11:04:55 | `conformidade-reviewer` | 4 | REPROVADO | a0a80706478aa44d6 |
| 2026-12-13 12:07:19 | 2026-12-13 12:07:35 | `tenancy-guardian` | 5 | APROVADO | a8cd559dde0e48239 |
| 2026-12-13 12:07:11 | 2026-12-13 12:07:39 | `privacy-guardian` | 5 | APROVADO | a513f74bdb72083b1 |
| 2026-12-13 12:07:27 | 2026-12-13 12:08:24 | `infra-guardian` | 5 | APROVADO | aaceed6cee4ab1fc0 |
| 2026-12-13 12:07:52 | 2026-12-13 12:09:32 | `conformidade-reviewer` | 5 | APROVADO | a85a5a36101e49986 |
| 2026-12-13 12:08:01 | 2026-12-13 12:09:55 | `pedagogia-reviewer` | 5 | AJUSTES NECESSÁRIOS | a51b6cb156c704a2f |
| 2026-12-13 12:07:37 | 2026-12-13 12:10:09 | `llm-integrator` | 5 | AJUSTES NECESSÁRIOS | a391f5068a9b5a9b6 |
| 2026-12-13 12:08:23 | 2026-12-13 12:10:56 | `revisor-geral` | 5 | APROVADO | aa7db420e19d6e985 |
| 2026-12-13 12:08:12 | 2026-12-13 12:11:42 | `test-engineer` | 5 | REPROVADO | ad07e803bf281656a |
| 2026-12-13 19:45:53 | 2026-12-13 19:46:13 | `tenancy-guardian` | 6 | APROVADO | a2e6b834efa764337 |
| 2026-12-13 19:45:45 | 2026-12-13 19:46:18 | `privacy-guardian` | 6 | APROVADO | a50fc126fc251504b |
| 2026-12-13 19:46:00 | 2026-12-13 19:46:45 | `infra-guardian` | 6 | APROVADO | ab2afb2f7bb028370 |
| 2026-12-13 19:46:08 | 2026-12-13 19:47:09 | `conformidade-reviewer` | 6 | APROVADO | a10a6968673ea61fc |
| 2026-12-13 19:46:16 | 2026-12-13 19:47:20 | `revisor-geral` | 6 | APROVADO | abc3501083c3d23bc |
| 2026-12-13 19:46:28 | 2026-12-13 19:47:39 | `llm-integrator` | 6 | AJUSTES NECESSÁRIOS | a5d9a0b12ed77fc77 |
| 2026-12-13 19:46:38 | 2026-12-13 19:47:47 | `pedagogia-reviewer` | 6 | APROVADO | aaeba1bbdfacd63ed |
| 2026-12-13 19:46:54 | 2026-12-13 19:49:07 | `test-engineer` | 6 | REPROVADO | aeb0b49d954652ba2 |
| 2026-12-13 21:19:35 | 2026-12-13 21:19:55 | `privacy-guardian` | 7 | APROVADO | ace54b0786a2ae907 |
| 2026-12-13 21:19:42 | 2026-12-13 21:20:09 | `infra-guardian` | 7 | APROVADO | a4747f98188a839aa |
| 2026-12-13 21:20:06 | 2026-12-13 21:20:19 | `tenancy-guardian` | 7 | APROVADO | a8830b4379f61cc47 |
| 2026-12-13 21:19:52 | 2026-12-13 21:20:25 | `llm-integrator` | 7 | APROVADO | a04aeba54725757cf |
| 2026-12-13 21:19:59 | 2026-12-13 21:20:36 | `pedagogia-reviewer` | 7 | APROVADO | a561c4079a19075b5 |
| 2026-12-13 21:20:16 | 2026-12-13 21:20:54 | `test-engineer` | 7 | APROVADO | afde601804ea49351 |
| 2026-12-13 21:20:23 | 2026-12-13 21:20:54 | `revisor-geral` | 7 | APROVADO | a42f398a8612fb71b |
| 2026-12-13 21:19:27 | 2026-12-13 21:21:35 | `conformidade-reviewer` | 7 | APROVADO | a95a0a305d1773fef |
