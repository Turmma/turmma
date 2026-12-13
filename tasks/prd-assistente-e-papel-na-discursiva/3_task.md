# Tarefa 3.0 — A tarefa `gerar_rubrica` devolve a rubrica conferida, e o banco a aceita sem guardar a conversa

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 2.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `infra-guardian`, `llm-integrator`, `pedagogia-reviewer`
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

- [ ] 3.1 — A tarefa, o prompt, o esquema estrito; `levaTextoDeAluno` e `levaTextoLivreDePessoa`
- [ ] 3.2 — A conferência da §8 e a segunda chave da §7b, sem `atribuiNotaOuConceito` nos níveis (constante nomeada)
- [ ] 3.3 — `TAREFAS_DE_IA`, `FUNCAO_DA_TAREFA_DE_IA`, `TAREFAS_SEM_CHAMADOR` (a 4.0 tira)
- [ ] 3.4 — A 0078 e o schema Drizzle dos três checks; `TODO.md`; runbook "Se a 0078 falhar no deploy"; `docs/infra.md` §5.3 e §5.4; `docs/lgpd.md` linha 109
- [ ] 3.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/ia/tasks/gerar-rubrica.ts` | novo |
| `packages/core/src/ia/prompts/gerar-rubrica.ts` | novo |
| `packages/core/src/ia/tasks/gerar-rubrica.test.ts` | novo |
| `packages/core/src/ia/tasks/index.ts` | alterado |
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
| §1 RF2 "120 pontos e de 0 a 200" | unidade | passam em `gerar_rubrica`, reprovam em `propor_ferramenta` e na atividade | a mesma frase nas três tarefas | |
| §1 RF2 "Contagem…" | unidade, uma linha por conferência | contagem, nomes na ordem, sem vazio, repetido nem "esforço" | "comportamento do gás" passa | |
| §1 RF2 "O texto acima está no nível 3" e as outras três | unidade | a segunda chave reprova | a rubrica 4 × 4 inteira (o atalho não encobre) | |
| §1 RF2 "sem nível nem pontuação" | unidade | apontar o texto basta | nenhum número na frase | |
| §1 RF2 "Sem texto de aluno… passa" | unidade | sem a chave, "O texto apresenta" passa | a mesma frase com a chave reprova | |
| §1 RF2 "Enunciado curto com dois-pontos" | unidade | fixa os dois comportamentos | o mesmo texto com e sem marca | |
| §1 RF2 teto 4.000 e truncada | unidade | o teto e o JSON parcial |  | |
| §1 RF2 "O prompt recebe os campos…" | unidade | só campos, série e trechos; uma chamada | os nomes do fixture fora do pedido | |
| §4 D62 | unidade, `llm-gateway.test.ts` | recusa o provedor sem processamento no Brasil | o mesmo provedor aceito noutra tarefa | |
| §5 o insert em `execucao_agente` | integração | o par (`gerar_rubrica`, `conversa_e_ferramentas`) passa; outra função recusa | mutação: o check sem a tarefa | |
| §5 o insert em `consumo_ia` | integração | `entrada` em `gerar_rubrica` recusada | a de `gerar_atividade_objetiva` passa | |
| saída fora do esquema | unidade | o texto cru que aponta o texto conta a razão da D55 | não só "não é JSON" | |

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

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
