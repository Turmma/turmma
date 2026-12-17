# Tarefa 1.0 — O banco guarda a suspensão da Turmma, e a porta da suspensão a lê

**Funcionalidade:** agentes · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

A `0079` cria `suspensao_pela_turmma` (e o índice parcial de `execucao_agente` que a 10.0 lê), e a porta `SuspensaoDeFuncao`
passa a responder "suspensa" com qualquer suspensão vigente: a da coordenação, a da Turmma na escola ou a da Turmma em todas,
com `vigentes()` numa consulta. Uma cerca garante que só a porta lê as duas tabelas.

## Contexto necessário

- `techspec.md` §3 (inteira), §5 "Suspensão" item 3 (a porta), §6, §7 (os campos novos), §7c ("Migration e volta"), §11
- `prd.md` RF9, RF10 (a porta: qualquer uma vigente), §6, §8
- `cenarios.md` §2 (RF8 e RF9, a leitura), §3 (a linha da cerca), §5 ("Motivos")
- `.claude/rules/10` (itens 1, 3, 7, 9), `20` (item 1), `70` (item 6a), `80` (item 9)
- Código: `packages/core/src/ia/suspensao.ts`, `suspensao.repository.ts`, `packages/core/src/db/schema/suspensao-de-funcao.ts`;
  `packages/core/src/auditoria/auditoria-recorder.ts:23` (`ENTIDADES_DE_AUDITORIA_SEM_ESCOLA`); a trava de
  `packages/core/drizzle/0052_licenca_de_material.sql`, `0058_fila_ferramenta.sql`, `0062_execucao_classificacao.sql`; a cerca do
  incidente em `apps/api/test/architecture.test.ts:291` e `:579`
- Os leitores (Governança, `GET /v1/time`, classificação) passam pela porta na 2.0; o escritor e os endpoints são da 3.0

## Subtarefas

- [ ] 1.1 — `0079`, só expansão: a tabela, o único parcial `NULLS NOT DISTINCT`, os checks (motivo, retomada, `FORMATO_OPERADOR`), o
  check `auditoria_escola_ou_operacao_global` com a entidade nova, o índice parcial de `execucao_agente`; o schema
- [ ] 1.2 — `MOTIVOS_DA_TURMMA` e `NOME_DO_MOTIVO_DA_TURMMA` em `packages/shared`; o check da migration tem a mesma lista
- [ ] 1.3 — `ENTIDADES_DE_AUDITORIA_SEM_ESCOLA` com a entidade nova, igual ao check
- [ ] 1.4 — `vigentes()` e `estaSuspensa` sobre as duas tabelas, numa consulta; `InMemorySuspensoes` ganha a da Turmma
- [ ] 1.5 — A cerca no `architecture.test.ts`: só o `SuspensaoRepository` lê a tabela nova, sem `@Unscoped`, com os métodos fixados
- [ ] 1.6 — `docs/modelo-de-dados.md` (a exceção da regra 10, item 1) e `docs/lgpd.md` (a linha nova do apelido, com a retenção da
  linha global)
- [ ] 1.7 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/drizzle/0079_suspensao_pela_turmma.sql` | novo |
| `packages/core/drizzle/meta/_journal.json` | alterado |
| `packages/core/src/db/schema/suspensao-pela-turmma.ts` | novo |
| `packages/core/src/db/schema/auditoria.ts` | alterado |
| `packages/core/src/db/schema/execucao-agente.ts` | alterado |
| `packages/core/src/db/schema/mvp/tables.ts` | alterado |
| `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` | alterado |
| `packages/core/src/auditoria/auditoria-recorder.ts` | alterado |
| `packages/core/src/auditoria/auditoria.int.test.ts` | alterado |
| `packages/core/src/ia/suspensao.ts` | alterado |
| `packages/core/src/ia/suspensao.repository.ts` | alterado |
| `packages/core/src/index.ts` | alterado |
| `packages/shared/src/operacao/funcoes.ts` | novo |
| `packages/shared/src/operacao/funcoes.test.ts` | novo |
| `packages/shared/src/index.ts` | alterado |
| `apps/api/src/ia/ia.int.test.ts` | alterado |
| `apps/api/test/architecture.test.ts` | alterado |
| `docs/modelo-de-dados.md` | alterado |
| `docs/lgpd.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `estaSuspensa`, só a da coordenação | integração | o de hoje segue | outra função e B ativas |  `apps/api/src/ia/ia.int.test.ts` › as duas origens… › só a da coordenação: a de hoje segue valendo, e a outra função e a escola B continuam ativas |
| `estaSuspensa`, só a da Turmma na escola | integração | lê a tabela nova | sem linha da coordenação; B ativa |  `apps/api/src/ia/ia.int.test.ts` › as duas origens… › só a da Turmma na escola: lê a tabela nova, sem linha da coordenação, e a outra função e a escola B continuam ativas |
| `estaSuspensa`, só a global | integração | vale na escola do contexto | A e B sem linha própria |  `apps/api/src/ia/ia.int.test.ts` › as duas origens… › só a da Turmma em todas: vale na escola do contexto, e a outra função segue ativa, sem linha própria em A nem em B |
| `estaSuspensa`, nenhuma vigente | integração | retomada não conta | as três origens retomadas |  `apps/api/src/ia/ia.int.test.ts` › as duas origens… › nenhuma vigente: a retomada das três origens não conta, e a função volta a ficar ativa |
| `vigentes()`: coordenação, `emTodas` e escola, numa consulta | integração | | as três vigentes; a de B fora |  `apps/api/src/ia/ia.int.test.ts` › as duas origens… › vigentes(): a da coordenação, a da Turmma em todas e a da Turmma na escola, numa consulta só, sem as de B e sem quem suspendeu |
| porta sem escola no contexto | integração | lança antes de ler | uma global vigente |  `apps/api/src/ia/ia.int.test.ts` › as duas origens… › sem escola no contexto, lança antes de ler, com uma global vigente: nem `estaSuspensa` nem `vigentes()` respondem |
| cerca: só `SuspensaoRepository` toca a tabela nova | unidade | | `existsSync` de cada permitido |  `apps/api/test/architecture.test.ts` › arquitetura: a suspensão pela Turmma só é lida pelo SuspensaoRepository… › só o SuspensaoRepository a toca, por import, por namespace, pelo arquivo do schema ou pelo nome em SQL |
| cerca acusa import, alias, namespace, reexportação, schema, SQL | unidade | quem contorna é acusado | variável, comentário e teste passam |  `apps/api/test/architecture.test.ts` › arquitetura: a suspensão pela Turmma… › a varredura pega o uso em qualquer forma, e não confunde variável, comentário nem teste com tabela |
| `SuspensaoRepository`: só lê, sem `@Unscoped` | unidade | | métodos fixados |  `apps/api/test/architecture.test.ts` › arquitetura: a suspensão pela Turmma… › o SuspensaoRepository só lê, não toca outra tabela além das duas suspensões, e nenhum método dele é @SemEscopo |
| `suspensao_de_funcao`: escreve só `GovernancaRepository`; leem porta e titular | unidade | leitores diretos saíram | | não entra na 1.0: é a 2.4 (ver "Divergências resolvidas") |
| duas vigentes, mesma função e escola | integração | índice parcial recusa | retomada a primeira, entra |  `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` › a suspensão pela Turmma e o índice do limite… › duas vigentes da mesma função na mesma escola: o índice parcial recusa; retomada a primeira, a segunda entra |
| duas vigentes em todas, mesma função | integração | `NULLS NOT DISTINCT` recusa | escola nula nas duas |  `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` › a suspensão pela Turmma e o índice do limite… › duas vigentes "em todas" da mesma função: o NULLS NOT DISTINCT recusa, com a escola nula nas duas; retomada a primeira, a segunda entra |
| em todas e na escola, mesma função | integração | coexistem | |  `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` › a suspensão pela Turmma e o índice do limite… › "em todas" e "na escola", mesma função: coexistem, e retomar uma não retoma a outra |
| motivo fora da lista; função fora do catálogo | integração | recusados | um caso por check |  `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` › a suspensão pela Turmma e o índice do limite… › motivo fora da lista e função fora do catálogo são recusados, um check para cada, e o motivo é obrigatório |
| check de motivo = `MOTIVOS_DA_TURMMA` | integração | banco e contrato iguais | lê a definição do check |  `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` › a suspensão pela Turmma e o índice do limite… › o check do motivo e o da função são exatamente as listas do contrato |
| checks de retomada | integração | | um caso por cláusula |  `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` › a suspensão pela Turmma e o índice do limite… › os checks de retomada: a data e o apelido andam juntos, a data não vem antes da suspensão, e o apelido tem o formato do operador |
| auditoria da entidade nova, sem escola, com operador | integração | aceita | |  `packages/core/src/auditoria/auditoria.int.test.ts` › escola nula com operador é aceita para a rede, o suboperador, o job e a suspensão pela Turmma, e só para eles |
| outra entidade sem escola; a nova com usuário | integração | recusadas | |  `packages/core/src/auditoria/auditoria.int.test.ts` › escola nula com operador e entidade diferente das quatro é recusada…; a entidade da suspensão pela Turmma, sem escola e com autor usuário, é recusada |
| `RegistroDeAuditoria` × check | integração | aceitam e recusam o mesmo | |  `packages/core/src/auditoria/auditoria.int.test.ts` › a lista do `AuditoriaRecorder` e o check do banco aceitam e recusam as mesmas entidades sem escola |
| índice parcial do limite em `execucao_agente` | integração | colunas e predicado | |  `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` › a suspensão pela Turmma e o índice do limite… › o índice parcial do limite em `execucao_agente` tem as colunas e o predicado que a contagem da Operação lê, e começa pela escola |
| o que o código de hoje grava, com a 0079 | integração | segue aceito (§7c) | suspensão da coordenação; auditorias de hoje |  `packages/core/src/db/migracao-agentes.int.test.ts` › o que o código de antes grava segue aceito (sobre o banco migrado até a 0078 e depois até a 0079); e `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` › com a 0079, o que o código de hoje grava segue aceito |
| `NOME_DO_MOTIVO_DA_TURMMA` cobre cada motivo | unidade | §5/105 | nenhum nome é a chave |  `packages/shared/src/operacao/funcoes.test.ts` › NOME_DO_MOTIVO_DA_TURMMA cobre cada motivo e só eles, e nenhum nome é a chave nem a deixa aparecer |
| concorrência e log | — | não se aplicam: linhas por SQL | | |

## Como testar

- Porta: `apps/api/src/ia/ia.int.test.ts` (o `SuspensaoRepository` e o caso "sem escola no contexto, lança antes de ler"), com a
  linha da Turmma inserida por SQL.
- Banco: `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › a suspensão pela Turmma e o índice do limite (agentes, 1.0; migration
  0079)` (o `describe` inteiro, com o caso "o schema do Drizzle e a migration 0079 dizem o mesmo" e o "o check do motivo e o da função são
  exatamente as listas do contrato"); a migration sobre dado de antes, `packages/core/src/db/migracao-agentes.int.test.ts`; a auditoria sem
  escola, `packages/core/src/auditoria/auditoria.int.test.ts`.
- Cerca: `apps/api/test/architecture.test.ts › arquitetura: a suspensão pela Turmma só é lida pelo SuspensaoRepository…` (o `describe`
  inteiro, com o caso "a varredura pega o uso em qualquer forma…").
- Comando: `npx vitest run --project integracao apps/api/src/ia/ia.int.test.ts`.
- Armadilha: a linha global (`escola_id` nulo) fica no banco compartilhado e alcança as outras suítes que rodam junto: retome-a no
  `afterEach`, com uma função que nenhum outro arquivo usa ao mesmo tempo.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano:

1. **Mutação de cada cláusula:** a seção "Mutações" tem um bloco por cláusula do diff (cada termo do `where` do repository, cada check e índice da migration e do schema, a trava, a validação, a lista do recorder, a lista de motivos e cada termo da porta em memória); o `--faltando` está vazio.
2. **Texto na tela:** a tarefa não tem tela.
3. **O que distingue está no teste:** cada caso da porta tem a outra função e a escola B com linha própria (a global é a única sem dono, e vale nas duas); os de banco têm o segundo dado (retomada a primeira, entra a segunda; `escola_id` nulo nas duas).
4. **Checagem anterior que responde antes:** nenhuma; a porta lê `requireEscolaId()` primeiro, e o caso "sem escola no contexto" tem uma global vigente, que responderia "suspensa" se a leitura viesse antes.
5. **A asserção olha o resultado:** os casos leem o resultado da porta e do banco; os que leem texto são os de equivalência com o schema (`o schema do Drizzle e a migration 0079`), que existem porque o `drizzle-kit` não expressa `NULLS NOT DISTINCT`, e o comportamento do banco tem os próprios casos.
6. **A guarda nova tem fixture de quem a contorna:** a cerca da tabela nova acusa import, alias, namespace, reexportação, arquivo do schema e SQL, e passa variável, comentário e teste; reprova o leitor que escreve ou toca outra tabela.
7. **Comentário que afirma o que o código não faz:** conferidos o docblock da porta, o do repository e o cabeçalho da migration; o da migration diz que o `execucaoResponseSchema` antigo recusa `LIMITE_DA_EXECUCAO`, o que é de antes (a 10.0 o ajusta).
8. **Divergência que muda regra:** nenhuma muda regra; a coluna "Onde está na spec" está preenchida.
9. **Peça que já existe:** `InMemorySuspensoes`, `SuspensaoRepository`, `FORMATO_OPERADOR`, o padrão do `migracao-f6c.int.test.ts` e o do `incidente` na cerca; nada foi duplicado.
10. **Operação concorrente:** a única que importa é a dupla suspensão; é resolvida no banco (índice único parcial, com o caso de duas vigentes e o de duas "em todas"), e não há escrita pelo código nesta tarefa.
11. **Isolamento quebra sem a cláusula:** os blocos que tiram `escola_id = <contexto>` e o `or ... is null` do repository fazem os casos de A e B caírem.
12. **O que os guardiões pedem:** `tenancy-guardian` (escopo no repository, `escola_id` nulo declarado em `docs/modelo-de-dados.md`, cerca com o leitor fixado), `conformidade-reviewer` (a função suspensa por qualquer origem, o apelido que não sai para a escola, motivo de lista fechada) e `infra-guardian` (só expansão, `lock_timeout`, `NOT VALID` e `VALIDATE`, o índice do limite que começa pela escola, tudo provado no banco descartável).
13. **Medida que sustenta um número:** a tarefa não tem número da spec que dependa de medida.

## Fora do escopo desta tarefa

Os leitores pela porta e os efeitos (2.0). O escritor, os endpoints, a auditoria e `autorParaAEscola` (3.0, 4.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A linha da tabela de testes "`suspensao_de_funcao`: escreve só `GovernancaRepository`; leem porta e titular" **não entra na 1.0**: a cerca da tabela antiga é a subtarefa 2.4 | hoje a Governança (`suspensoesVigentes`) e o `assistente/suspensoes-da-escola.repository.ts` ainda leem a `suspensao_de_funcao` direto, e só saem dali nas 2.1 e 2.2; uma cerca que exige "leem porta e titular" ficaria vermelha na 1.0, e a subtarefa 1.5 só fixa a tabela nova | `techspec.md` §3, o item da exceção da regra 10 ("A `suspensao_de_funcao` passa a ser lida só pelo `SuspensaoRepository`…"); `cenarios.md` §3, a linha do `architecture.test.ts` e a linha nova logo abaixo dela; a subtarefa 2.4 da tarefa 2.0 |
| `packages/core/src/db/schema/mvp/tables.ts`, listado como alterado, **não foi alterado**: a tabela nova sai direto pelo `packages/core/src/index.ts`, como a `correcaoDiscursiva` | `mvp-tables.int.test.ts` exige que `mvpTables` tenha exatamente as dezessete tabelas do MVP, todas com `escola_id` NOT NULL, e a tabela nova tem `escola_id` nulo na linha "em todas" | `techspec.md` §3, o item "Ao implementar a 1.0", (b); `cenarios.md`: não descreve |
| Arquivos além dos previstos: `packages/core/src/db/migracao-agentes.int.test.ts` e `packages/core/src/ia/suspensao.test.ts` (novos), `packages/core/drizzle/meta/0079_snapshot.json` (gerado pelo `drizzle-kit`), `packages/shared/src/privacidade/classificacao.ts` (a linha da tabela nova), `tools/guardas/tabelas-do-nucleo.mjs` (o nome da tabela nova), e os stubs de `SuspensaoDeFuncao` de `packages/core/src/ia/llm-gateway.test.ts` e `apps/api/src/ia/funcao-suspension-check.test.ts` | a migration sobre dado de antes e a trava são provadas só num banco descartável (§7c); `CLASSIFICACAO_DAS_TABELAS` e `TABELAS_DO_NUCLEO` são listas fechadas e a unidade fica vermelha sem a tabela nova; a interface ganhou `vigentes()` e os stubs não compilam sem ele | `techspec.md` §3, o item "Ao implementar a 1.0", (c), e §7c ("Migration e volta"); `cenarios.md`: não descreve |
| `docs/lgpd.md`: a linha do operador na auditoria passa a dizer que o apelido não sai para a escola, e a nova linha do apelido da suspensão põe a retenção da linha global em vigência + 5 anos, contados da retomada | o texto antigo da linha do operador ("prestação de contas à escola") diria o contrário do que a Governança mostra ("Turmma"); a linha global não é de escola e não sai com o fim de contrato de nenhuma | `techspec.md` §7, a linha "Campos novos"; `cenarios.md`: não descreve |
| `porFuncaoEData` é exportada de `suspensao.ts` e usada pelo repository e pela porta em memória | a ordem das vigentes é uma só nas duas implementações; o desempate por origem foi tirado, porque dois instantes iguais de origens diferentes não têm ordem de negócio | `techspec.md` §3, o item "Ao implementar a 1.0", (d), e §5, "Suspensão", item 3 (a porta); `cenarios.md`: não descreve |

## Mutações

--faltando: 0 linhas (43 blocos, 0 motivos)

Os blocos da migration e os do schema quebram a igualdade que o caso "o schema do Drizzle e a migration 0079 dizem o mesmo" confere (cada check com a mesma expressão, o índice único com `NULLS NOT DISTINCT`, a FK, o índice do limite e o check da auditoria); os da trava, da validação e da recriação do check da auditoria rodam no banco descartável de `migracao-agentes.int.test.ts`, migrado até a 0078 e depois até a 0079. Os do repository rodam nos casos de `ia.int.test.ts` com a linha da Turmma inserida por SQL, e os da porta em memória nos de `suspensao.test.ts`.

```mutacao
arquivo: packages/core/drizzle/0079_suspensao_pela_turmma.sql
teste: packages/core/src/db/migracao-agentes.int.test.ts › com a `auditoria` travada
-SET LOCAL lock_timeout = '5s';--> statement-breakpoint
+SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0079_suspensao_pela_turmma.sql
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-	CONSTRAINT "suspensao_pela_turmma_funcao_valida" CHECK ("suspensao_pela_turmma"."funcao" in ('conversa_e_ferramentas', 'correcao_de_objetiva', 'adaptacao', 'tutor_com_o_aluno', 'sinais_para_o_professor', 'resumo_e_alerta', 'classificacao_do_material')),
+	CONSTRAINT "suspensao_pela_turmma_funcao_valida" CHECK ("suspensao_pela_turmma"."funcao" in ('conversa_e_ferramentas', 'correcao_de_objetiva', 'tutor_com_o_aluno', 'sinais_para_o_professor', 'resumo_e_alerta', 'classificacao_do_material')),
```

```mutacao
arquivo: packages/core/drizzle/0079_suspensao_pela_turmma.sql
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-	CONSTRAINT "suspensao_pela_turmma_motivo_valido" CHECK ("suspensao_pela_turmma"."motivo" in ('incidente', 'erro_recorrente', 'troca_de_modelo_ou_prompt', 'revisao_da_aia', 'a_pedido_da_escola')),
+	CONSTRAINT "suspensao_pela_turmma_motivo_valido" CHECK ("suspensao_pela_turmma"."motivo" in ('erro_recorrente', 'troca_de_modelo_ou_prompt', 'revisao_da_aia', 'a_pedido_da_escola')),
```

```mutacao
arquivo: packages/core/drizzle/0079_suspensao_pela_turmma.sql
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-	CONSTRAINT "suspensao_pela_turmma_suspensa_por_formato" CHECK ("suspensao_pela_turmma"."suspensa_por" ~ '^[a-z][a-z0-9-]{1,31}$'),
+	CONSTRAINT "suspensao_pela_turmma_suspensa_por_formato" CHECK ("suspensao_pela_turmma"."suspensa_por" ~ '^[a-z][a-z0-9-]{1,32}$'),
```

```mutacao
arquivo: packages/core/drizzle/0079_suspensao_pela_turmma.sql
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-	CONSTRAINT "suspensao_pela_turmma_retomada_por_formato" CHECK ("suspensao_pela_turmma"."retomada_por" is null or "suspensao_pela_turmma"."retomada_por" ~ '^[a-z][a-z0-9-]{1,31}$'),
+	CONSTRAINT "suspensao_pela_turmma_retomada_por_formato" CHECK ("suspensao_pela_turmma"."retomada_por" is null or "suspensao_pela_turmma"."retomada_por" ~ '^[a-z][a-z0-9-]{1,32}$'),
```

```mutacao
arquivo: packages/core/drizzle/0079_suspensao_pela_turmma.sql
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-	CONSTRAINT "suspensao_pela_turmma_retomada_registrada" CHECK (("suspensao_pela_turmma"."retomada_em" is null) = ("suspensao_pela_turmma"."retomada_por" is null)),
+	CONSTRAINT "suspensao_pela_turmma_retomada_registrada" CHECK (("suspensao_pela_turmma"."retomada_em" is null) <> ("suspensao_pela_turmma"."retomada_por" is null)),
```

```mutacao
arquivo: packages/core/drizzle/0079_suspensao_pela_turmma.sql
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-	CONSTRAINT "suspensao_pela_turmma_retomada_depois" CHECK ("suspensao_pela_turmma"."retomada_em" is null or "suspensao_pela_turmma"."retomada_em" >= "suspensao_pela_turmma"."suspensa_em")
+	CONSTRAINT "suspensao_pela_turmma_retomada_depois" CHECK ("suspensao_pela_turmma"."retomada_em" is null or "suspensao_pela_turmma"."retomada_em" > "suspensao_pela_turmma"."suspensa_em")
```

```mutacao
arquivo: packages/core/drizzle/0079_suspensao_pela_turmma.sql
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-ALTER TABLE "suspensao_pela_turmma" ADD CONSTRAINT "suspensao_pela_turmma_escola_id_escola_id_fk" FOREIGN KEY ("escola_id") REFERENCES "public"."escola"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
+ALTER TABLE "suspensao_pela_turmma" ADD CONSTRAINT "suspensao_pela_turmma_escola_id_escola_id_fk" FOREIGN KEY ("escola_id") REFERENCES "public"."escola"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0079_suspensao_pela_turmma.sql
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-CREATE UNIQUE INDEX "suspensao_pela_turmma_uma_vigente" ON "suspensao_pela_turmma" USING btree ("funcao","escola_id") NULLS NOT DISTINCT WHERE "suspensao_pela_turmma"."retomada_em" is null;--> statement-breakpoint
+CREATE UNIQUE INDEX "suspensao_pela_turmma_uma_vigente" ON "suspensao_pela_turmma" USING btree ("funcao","escola_id") WHERE "suspensao_pela_turmma"."retomada_em" is null;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0079_suspensao_pela_turmma.sql
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-CREATE INDEX "execucao_agente_no_limite_idx" ON "execucao_agente" USING btree ("escola_id","concluida_em") WHERE "execucao_agente"."erro" = 'LIMITE_DA_EXECUCAO';--> statement-breakpoint
+CREATE INDEX "execucao_agente_no_limite_idx" ON "execucao_agente" USING btree ("escola_id","concluida_em") WHERE "execucao_agente"."erro" = 'OUTRO';--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0079_suspensao_pela_turmma.sql
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-ALTER TABLE "auditoria" ADD CONSTRAINT "auditoria_escola_ou_operacao_global" CHECK (escola_id is not null or (autor_operador is not null and entidade in ('rede', 'suboperador', 'job', 'suspensao_pela_turmma'))) NOT VALID;--> statement-breakpoint
+ALTER TABLE "auditoria" ADD CONSTRAINT "auditoria_escola_ou_operacao_global" CHECK (escola_id is not null or (autor_operador is not null and entidade in ('rede', 'suboperador', 'job'))) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0079_suspensao_pela_turmma.sql
teste: packages/core/src/db/migracao-agentes.int.test.ts › o check da auditoria termina validado
-ALTER TABLE "auditoria" VALIDATE CONSTRAINT "auditoria_escola_ou_operacao_global";
+SELECT 1;
```

```mutacao
arquivo: packages/core/drizzle/0079_suspensao_pela_turmma.sql
teste: packages/core/src/db/migracao-agentes.int.test.ts › a migration roda sobre o dado de antes
-ALTER TABLE "auditoria" DROP CONSTRAINT "auditoria_escola_ou_operacao_global";--> statement-breakpoint
+SELECT 1;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/src/db/schema/suspensao-pela-turmma.ts
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-    uniqueIndex('suspensao_pela_turmma_uma_vigente').on(tabela.funcao, tabela.escolaId).where(sql`${tabela.retomadaEm} is null`),
+    uniqueIndex('suspensao_pela_turmma_uma_vigente').on(tabela.funcao, tabela.escolaId).where(sql`${tabela.retomadaEm} is not null`),
```

```mutacao
arquivo: packages/core/src/db/schema/suspensao-pela-turmma.ts
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-      sql`${tabela.funcao} in ('conversa_e_ferramentas', 'correcao_de_objetiva', 'adaptacao', 'tutor_com_o_aluno', 'sinais_para_o_professor', 'resumo_e_alerta', 'classificacao_do_material')`,
+      sql`${tabela.funcao} in ('conversa_e_ferramentas', 'correcao_de_objetiva', 'tutor_com_o_aluno', 'sinais_para_o_professor', 'resumo_e_alerta', 'classificacao_do_material')`,
```

```mutacao
arquivo: packages/core/src/db/schema/suspensao-pela-turmma.ts
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-    check('suspensao_pela_turmma_motivo_valido', sql`${tabela.motivo} in ('incidente', 'erro_recorrente', 'troca_de_modelo_ou_prompt', 'revisao_da_aia', 'a_pedido_da_escola')`),
+    check('suspensao_pela_turmma_motivo_valido', sql`${tabela.motivo} in ('erro_recorrente', 'troca_de_modelo_ou_prompt', 'revisao_da_aia', 'a_pedido_da_escola')`),
```

```mutacao
arquivo: packages/core/src/db/schema/suspensao-pela-turmma.ts
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-    check('suspensao_pela_turmma_suspensa_por_formato', sql`${tabela.suspensaPor} ~ '^[a-z][a-z0-9-]{1,31}$'`),
+    check('suspensao_pela_turmma_suspensa_por_formato', sql`${tabela.suspensaPor} ~ '^[a-z][a-z0-9-]{1,30}$'`),
```

```mutacao
arquivo: packages/core/src/db/schema/suspensao-pela-turmma.ts
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-    check('suspensao_pela_turmma_retomada_por_formato', sql`${tabela.retomadaPor} is null or ${tabela.retomadaPor} ~ '^[a-z][a-z0-9-]{1,31}$'`),
+    check('suspensao_pela_turmma_retomada_por_formato', sql`${tabela.retomadaPor} is null or ${tabela.retomadaPor} ~ '^[a-z][a-z0-9-]{1,30}$'`),
```

```mutacao
arquivo: packages/core/src/db/schema/suspensao-pela-turmma.ts
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-    check('suspensao_pela_turmma_retomada_registrada', sql`(${tabela.retomadaEm} is null) = (${tabela.retomadaPor} is null)`),
+    check('suspensao_pela_turmma_retomada_registrada', sql`(${tabela.retomadaEm} is null) <> (${tabela.retomadaPor} is null)`),
```

```mutacao
arquivo: packages/core/src/db/schema/suspensao-pela-turmma.ts
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-    check('suspensao_pela_turmma_retomada_depois', sql`${tabela.retomadaEm} is null or ${tabela.retomadaEm} >= ${tabela.suspensaEm}`),
+    check('suspensao_pela_turmma_retomada_depois', sql`${tabela.retomadaEm} is null or ${tabela.retomadaEm} > ${tabela.suspensaEm}`),
```

```mutacao
arquivo: packages/core/src/db/schema/execucao-agente.ts
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-    index('execucao_agente_no_limite_idx').on(tabela.escolaId, tabela.concluidaEm).where(sql`${tabela.erro} = 'LIMITE_DA_EXECUCAO'`),
+    index('execucao_agente_no_limite_idx').on(tabela.escolaId, tabela.concluidaEm).where(sql`${tabela.erro} = 'OUTRO'`),
```

```mutacao
arquivo: packages/core/src/db/schema/auditoria.ts
teste: packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › o schema do Drizzle e a migration 0079
-    check('auditoria_escola_ou_operacao_global', sql`escola_id is not null or (autor_operador is not null and entidade in ('rede', 'suboperador', 'job', 'suspensao_pela_turmma'))`),
+    check('auditoria_escola_ou_operacao_global', sql`escola_id is not null or (autor_operador is not null and entidade in ('rede', 'suboperador', 'job'))`),
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-recorder.ts
teste: packages/core/src/auditoria/auditoria.int.test.ts › a lista do `AuditoriaRecorder` e o check do banco
-export const ENTIDADES_DE_AUDITORIA_SEM_ESCOLA: readonly string[] = ['rede', 'suboperador', 'job', 'suspensao_pela_turmma']
+export const ENTIDADES_DE_AUDITORIA_SEM_ESCOLA: readonly string[] = ['rede', 'suboperador', 'job']
```

```mutacao
arquivo: packages/shared/src/operacao/funcoes.ts
teste: packages/shared/src/operacao/funcoes.test.ts › a lista fechada tem os cinco motivos
-export const MOTIVOS_DA_TURMMA = ['incidente', 'erro_recorrente', 'troca_de_modelo_ou_prompt', 'revisao_da_aia', 'a_pedido_da_escola'] as const
+export const MOTIVOS_DA_TURMMA = ['incidente', 'erro_recorrente', 'troca_de_modelo_ou_prompt', 'a_pedido_da_escola'] as const
```

```mutacao
arquivo: packages/shared/src/operacao/funcoes.ts
teste: packages/shared/src/operacao/funcoes.test.ts › NOME_DO_MOTIVO_DA_TURMMA cobre cada motivo
-  erro_recorrente: 'A função errou mais de uma vez',
+  erro_recorrente: 'erro_recorrente',
```

```mutacao
arquivo: packages/core/src/ia/suspensao.repository.ts
teste: apps/api/src/ia/ia.int.test.ts › só a da coordenação:
-      .where(and(eq(suspensaoDeFuncao.escolaId, escolaId), isNull(suspensaoDeFuncao.retomadaEm), funcao === undefined ? undefined : eq(suspensaoDeFuncao.funcao, funcao)))
+      .where(and(isNull(suspensaoDeFuncao.retomadaEm), funcao === undefined ? undefined : eq(suspensaoDeFuncao.funcao, funcao)))
```

```mutacao
arquivo: packages/core/src/ia/suspensao.repository.ts
teste: apps/api/src/ia/ia.int.test.ts › nenhuma vigente:
-      .where(and(eq(suspensaoDeFuncao.escolaId, escolaId), isNull(suspensaoDeFuncao.retomadaEm), funcao === undefined ? undefined : eq(suspensaoDeFuncao.funcao, funcao)))
+      .where(and(eq(suspensaoDeFuncao.escolaId, escolaId), funcao === undefined ? undefined : eq(suspensaoDeFuncao.funcao, funcao)))
```

```mutacao
arquivo: packages/core/src/ia/suspensao.repository.ts
teste: apps/api/src/ia/ia.int.test.ts › só a da coordenação:
-      .where(and(eq(suspensaoDeFuncao.escolaId, escolaId), isNull(suspensaoDeFuncao.retomadaEm), funcao === undefined ? undefined : eq(suspensaoDeFuncao.funcao, funcao)))
+      .where(and(eq(suspensaoDeFuncao.escolaId, escolaId), isNull(suspensaoDeFuncao.retomadaEm), undefined))
```

```mutacao
arquivo: packages/core/src/ia/suspensao.repository.ts
teste: apps/api/src/ia/ia.int.test.ts › só a da Turmma na escola:
-      .where(and(or(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.escolaId)), isNull(suspensaoPelaTurmma.retomadaEm), funcao === undefined ? undefined : eq(suspensaoPelaTurmma.funcao, funcao)))
+      .where(and(isNull(suspensaoPelaTurmma.escolaId), isNull(suspensaoPelaTurmma.retomadaEm), funcao === undefined ? undefined : eq(suspensaoPelaTurmma.funcao, funcao)))
```

```mutacao
arquivo: packages/core/src/ia/suspensao.repository.ts
teste: apps/api/src/ia/ia.int.test.ts › só a da Turmma na escola:
-      .where(and(or(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.escolaId)), isNull(suspensaoPelaTurmma.retomadaEm), funcao === undefined ? undefined : eq(suspensaoPelaTurmma.funcao, funcao)))
+      .where(and(isNull(suspensaoPelaTurmma.retomadaEm), funcao === undefined ? undefined : eq(suspensaoPelaTurmma.funcao, funcao)))
```

```mutacao
arquivo: packages/core/src/ia/suspensao.repository.ts
teste: apps/api/src/ia/ia.int.test.ts › só a da Turmma em todas:
-      .where(and(or(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.escolaId)), isNull(suspensaoPelaTurmma.retomadaEm), funcao === undefined ? undefined : eq(suspensaoPelaTurmma.funcao, funcao)))
+      .where(and(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.retomadaEm), funcao === undefined ? undefined : eq(suspensaoPelaTurmma.funcao, funcao)))
```

```mutacao
arquivo: packages/core/src/ia/suspensao.repository.ts
teste: apps/api/src/ia/ia.int.test.ts › nenhuma vigente:
-      .where(and(or(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.escolaId)), isNull(suspensaoPelaTurmma.retomadaEm), funcao === undefined ? undefined : eq(suspensaoPelaTurmma.funcao, funcao)))
+      .where(and(or(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.escolaId)), funcao === undefined ? undefined : eq(suspensaoPelaTurmma.funcao, funcao)))
```

```mutacao
arquivo: packages/core/src/ia/suspensao.repository.ts
teste: apps/api/src/ia/ia.int.test.ts › só a da Turmma na escola:
-      .where(and(or(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.escolaId)), isNull(suspensaoPelaTurmma.retomadaEm), funcao === undefined ? undefined : eq(suspensaoPelaTurmma.funcao, funcao)))
+      .where(and(or(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.escolaId)), isNull(suspensaoPelaTurmma.retomadaEm), undefined))
```

```mutacao
arquivo: packages/core/src/ia/suspensao.repository.ts
teste: apps/api/src/ia/ia.int.test.ts › a da coordenação, a da Turmma em todas e a da Turmma na escola, numa consulta só
-        return linha.origem === 'turmma'
+        return linha.origem === 'coordenacao'
```

```mutacao
arquivo: packages/core/src/ia/suspensao.repository.ts
teste: apps/api/src/ia/ia.int.test.ts › a da coordenação, a da Turmma em todas e a da Turmma na escola, numa consulta só
-          ? { origem: 'turmma', funcao: linha.funcao, suspensaEm, motivo: linha.motivo as MotivoDaTurmma, emTodas: linha.emTodas }
+          ? { origem: 'turmma', funcao: linha.funcao, suspensaEm, motivo: linha.motivo as MotivoDaTurmma, emTodas: false }
```

```mutacao
arquivo: packages/core/src/ia/suspensao.ts
teste: packages/core/src/ia/suspensao.test.ts › por função e, dentro dela
-  return a.funcao.localeCompare(b.funcao) || a.suspensaEm.getTime() - b.suspensaEm.getTime()
+  return a.suspensaEm.getTime() - b.suspensaEm.getTime()
```

```mutacao
arquivo: packages/core/src/ia/suspensao.ts
teste: packages/core/src/ia/suspensao.test.ts › por função e, dentro dela
-  return a.funcao.localeCompare(b.funcao) || a.suspensaEm.getTime() - b.suspensaEm.getTime()
+  return a.funcao.localeCompare(b.funcao)
```

```mutacao
arquivo: packages/core/src/ia/suspensao.ts
teste: packages/core/src/ia/suspensao.test.ts › a função volta só com as três retomadas
-    this.daTurmma.set(`${escolaId ?? '*'}:${funcao}`, { escolaId, funcao, suspensaEm: new Date(), motivo })
+    this.daTurmma.set(`*:${funcao}`, { escolaId, funcao, suspensaEm: new Date(), motivo })
```

```mutacao
arquivo: packages/core/src/ia/suspensao.ts
teste: packages/core/src/ia/suspensao.test.ts › a função volta só com as três retomadas
-    this.daTurmma.delete(`${escolaId ?? '*'}:${funcao}`)
+    this.daTurmma.delete(`*:${funcao}`)
```

```mutacao
arquivo: packages/core/src/ia/suspensao.ts
teste: packages/core/src/ia/suspensao.test.ts › a da Turmma em todas vale em qualquer escola
-    return (await this.vigentes()).some((suspensao) => suspensao.funcao === funcao)
+    return (await this.vigentes()).some((suspensao) => true)
```

```mutacao
arquivo: packages/core/src/ia/suspensao.ts
teste: packages/core/src/ia/suspensao.test.ts › a da coordenação vale só na escola dela
-      .filter((suspensao) => suspensao.escolaId === escolaId)
+      .filter((suspensao) => true)
```

```mutacao
arquivo: packages/core/src/ia/suspensao.ts
teste: packages/core/src/ia/suspensao.test.ts › a da coordenação vale só na escola dela
-      .filter((suspensao) => suspensao.escolaId === escolaId || suspensao.escolaId === null)
+      .filter((suspensao) => suspensao.escolaId === null)
```

```mutacao
arquivo: packages/core/src/ia/suspensao.ts
teste: packages/core/src/ia/suspensao.test.ts › a da Turmma em todas vale em qualquer escola
-      .filter((suspensao) => suspensao.escolaId === escolaId || suspensao.escolaId === null)
+      .filter((suspensao) => suspensao.escolaId === escolaId)
```


## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | `afterEach` de `ia.int.test.ts` e de `mvp-tables.int.test.ts` apaga todas as linhas globais (`escola_id is null`): restringir aos ids que o caso criou | `apps/api/test/operacao-funcoes.int.test.ts` (tarefa 3.0): é quando outra suíte passa a gravar linha global; hoje é seguro com `fileParallelism: false` |
| test-engineer (1ª) | teste de corrida de verdade da dupla suspensão e da dupla retomada (dois `POST` em paralelo) | tarefa 3.0 (`cenarios.md` §4, "corridas na mesma escola e retomar × retomar"): a 1.0 não tem escritor |
| tenancy-guardian (1ª) | a cerca deve fixar que o `SuspensaoPelaTurmmaRepository` escreve só nessa tabela e só por rota da operação, nos moldes do grupo do incidente | tarefa 3.0, que já traz "a cerca do `architecture.test.ts` ganha aqui o escritor" (seção "Da 1.0") |
| conformidade-reviewer (1ª) | a Governança mostra as duas origens em português comum, sem o apelido; a 3.0 grava `funcao.suspensa_pela_turmma` e `funcao.retomada_pela_turmma` na auditoria de cada escola afetada, inclusive as criadas depois da "em todas" | Governança: tarefa 5.0 (o selo, `2_task.md` "Fora do escopo"); auditoria: subtarefa 3.4 |
| conformidade-reviewer (1ª) | o motivo `a_pedido_da_escola` não registra quem, na escola, pediu | recusada: o próprio revisor diz que "ninguém exige isso hoje", e a lista fechada de motivos da `techspec.md` §3 não tem campo de quem pediu; se a coordenação precisar provar o pedido, o lugar é o chamado ou a auditoria, nunca texto livre na tabela |
| infra-guardian (1ª), revisor-geral (1ª) | `estaSuspensa` mapeia e ordena as linhas só para contar; um `exists` sobre o `union all` diria a intenção com mais clareza | recusada: o `infra-guardian` rodou o `EXPLAIN`, aprovou as duas pernas por índice parcial, e não pediu a troca; mudar a consulta refaz as mutações do repository sem ganho medido |
| revisor-geral (3ª) | o docblock de `SuspensaoRepository` pode citar também `correcao-discursiva.service.ts:87` (recusa reabrir discursiva com a função suspensa) | recusada: o próprio revisor diz que "não contradiz o docblock" e "é só redação"; reabrir é execução nova, que o docblock já cobre ao dizer que suspender recusa execução nova |
| revisor-geral (3ª) | dividir a frase do docblock, que ficou longa, em duas | recusada: é só leitura de comentário já aprovado; editá-lo caduca de novo o `revisor-geral` por ganho nenhum de comportamento nem de regra |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-16 19:37:30 | 2026-12-16 19:38:27 | `conformidade-reviewer` | 1 | APROVADO | a110bd36a928b61a0 |
| 2026-12-16 19:37:26 | 2026-12-16 19:38:45 | `tenancy-guardian` | 1 | APROVADO | adbcde88d8cf3ce82 |
| 2026-12-16 19:37:41 | 2026-12-16 19:38:52 | `revisor-geral` | 1 | APROVADO | ad75e31b5a0c345af |
| 2026-12-16 19:37:44 | 2026-12-16 19:39:09 | `privacy-guardian` | 1 | APROVADO | a9255a2c5e3c8245a |
| 2026-12-16 19:37:34 | 2026-12-16 19:39:48 | `infra-guardian` | 1 | APROVADO | a464c0321ee6d1186 |
| 2026-12-16 19:37:37 | 2026-12-16 19:39:52 | `test-engineer` | 1 | APROVADO | ad5ae155c89338d7c |
| 2026-12-16 23:07:31 | 2026-12-16 23:07:46 | `tenancy-guardian` | 2 | APROVADO | ad640cfbdd97f7184 |
| 2026-12-16 23:07:44 | 2026-12-16 23:08:03 | `infra-guardian` | 2 | APROVADO | a2fb7d26585f36fe5 |
| 2026-12-16 23:07:38 | 2026-12-16 23:08:09 | `conformidade-reviewer` | 2 | APROVADO | a63bef481ef709f50 |
| 2026-12-16 23:08:05 | 2026-12-16 23:08:34 | `privacy-guardian` | 2 | APROVADO | a72ef8f1320f2e63b |
| 2026-12-16 23:07:51 | 2026-12-16 23:08:34 | `test-engineer` | 2 | APROVADO | ad341b1e5ba79b1d8 |
| 2026-12-16 23:07:58 | 2026-12-16 23:08:41 | `revisor-geral` | 2 | REPROVADO | acbd222950d18ceda |
| 2026-12-16 23:39:00 | 2026-12-16 23:39:12 | `revisor-geral` | 3 | APROVADO | aaad1c7a852f58d24 |
