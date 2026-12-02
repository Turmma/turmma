# Tarefa 1.0 — O banco aceita o gabarito corrigido, a contestação e o lote substituído; os contratos e a matriz existem

**Funcionalidade:** correcao-e-atencao · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `frontend-reviewer`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

O esquema da §3 recusa o inválido; os contratos da §4, a matriz, a classificação e o arquivo do titular conhecem o novo.
Ninguém grava `substituida` ainda: é a expansão da §7c.

## Contexto necessário

- `techspec.md` §3, §4, §7 (arquivo do titular), §7c ("Migration e volta")
- `prd.md` §8
- `docs/lgpd.md`: as linhas "Contestação de questão" e "Gabarito corrigido pelo professor"
- `packages/core/src/db/schema/entrega.ts` (o índice que sai) e `packages/shared/src/assistente/entrega.ts`
- `packages/shared/src/privacidade/classificacao.ts:117-121` (o padrão `fixo('registro_de_decisao', …)`)
- `packages/core/src/titular/leitura-do-titular.ts:391-397` (o `else` que hoje engole o estado desconhecido)
- Retro da F6b, causa 7: `grep -rln "entrega_um_lote_por_aplicacao\|ESTADOS_DE_ENTREGA" apps packages`

## Subtarefas

- [x] 1.1 — Migration à mão e schema Drizzle da §3: os dois índices parciais criados antes de o antigo sair; checks
  `NOT VALID` e `VALIDATE`; a contagem de linhas de `entrega` e `atividade_aplicada` no documento
- [x] 1.2 — Contratos da §4, `substituida` em `ESTADOS_DE_ENTREGA`, os três códigos novos com mensagem, as ações da matriz
- [x] 1.3 — Classificação (§7), cascata na eliminação, arquivo do titular (§7; o substituído como "substituída por nova
  correção", com os números); `docs/modelo-de-dados.md`
- [x] 1.4 — "Substituída" em todo `Record<EstadoDeEntrega, …>` da web, para a compilação não quebrar
- [x] 1.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/drizzle/0073_gabarito_corrigido.sql` e `packages/core/drizzle/meta/` | novo |
| `packages/core/src/db/schema/entrega.ts` | alterado |
| `packages/core/src/db/schema/gabarito-corrigido.ts`, `contestacao-de-questao.ts` | novo |
| `packages/core/src/db/schema/atividade-aplicada.ts`, `packages/core/src/index.ts` | alterado |
| `packages/shared/src/assistente/entrega.ts`; `packages/shared/src/atividade/correcao.ts`, `prova.ts`, `atividade-aplicada.ts` | alterado |
| `packages/shared/src/atividade/contestacao.ts`, `packages/shared/src/atividade/gabarito.ts` | novo |
| `packages/shared/src/index.ts` | alterado |
| `packages/shared/src/errors/error-code.ts`, `messages.ts` | alterado |
| `packages/shared/src/permissao/matriz.ts`, `matriz.expectativa.ts` | alterado |
| `packages/shared/src/privacidade/classificacao.ts` | alterado |
| `packages/core/src/titular/leitura-do-titular.ts`, `arquivo-do-titular.repository.ts` | alterado |
| `packages/core/src/db/schema/correcao-e-atencao.int.test.ts` | novo |
| `docs/modelo-de-dados.md` | alterado |
| `apps/web/src/areas/professor/artefatos/criados.ts`; `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts`, `api/governanca.ts`; `apps/web/src/areas/professor/artefatos/entregas.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| um pendente e um aprovado por aplicação | integração | o segundo pendente e o segundo aprovado dão 23505 | um aprovado e um pendente juntos passam; dois rejeitados passam | `correcao-e-atencao.int.test.ts › o segundo pendente e o segundo aprovado da mesma aplicação dão 23505` |
| checks da contestação | integração | `aceita` sem `gabarito_corrigido_id` e `recusada` sem justificativa são recusadas | a aberta com justificativa também; a aceita ligada e a recusada com justificativa passam | `correcao-e-atencao.int.test.ts › a aceita sem gabarito corrigido e a recusada sem justificativa são recusadas` |
| unique da contestação | integração | a segunda do mesmo aluno na mesma questão dá 23505 | outra questão e outro aluno passam | `correcao-e-atencao.int.test.ts › uma por aluno, aplicação e questão` |
| FK composta | integração | `gabarito_corrigido_id` de outra escola e `substitui_id` de outra aplicação são recusados | o mesmo na escola e aplicação certas passa | `correcao-e-atencao.int.test.ts › o substitui_id aponta um lote da mesma escola e da mesma aplicação` e `› a tentativa do aluno na aplicação é obrigatória, e o gabarito corrigido é da escola e do ano` |
| contratos (`cenarios.md` §1) | unidade | `.strict()`, a justificativa de 8 a 500, `explicacao` opcional, `apresentado` sem acertos por aluno | os dois lados de cada limite | `correcao-e-atencao.test.ts › o corpo da contestação é só a questão`, `› a justificativa da recusa tem de 8 a 500`, `› a explicação da questão é opcional`, `› o registro da validação guarda a recorreção só em contagem` e `› os limites de cada campo novo` |
| matriz (`cenarios.md` §2 "Coordenação…") | unidade | professor `turma_vinculada`, aluno `proprio`, coordenação e rede `nunca` | cada ação nova, uma por linha da expectativa: `minha_atividade.contestar`, `gabarito.ler`, `gabarito.corrigir`, `contestacao.ler`, `contestacao.recusar` nos quatro papéis; o aluno só `contestar`, e o professor com as outras quatro | `matriz.test.ts › correcao-e-atencao 1.0` e `› as sessenta e três rotas têm célula` |
| arquivo do titular (`cenarios.md` §2, última linha) | integração | a contestação nas versões `completa` e `coordenacao`, sem quem decidiu; o gabarito corrigido só no do professor; o substituído rotulado e com números | um lote `substituida` semeado por SQL; a contestação do colega e o gabarito de outro professor ficam de fora; o aluno nunca recebe `gabarito_corrigido` | `arquivo-do-titular.int.test.ts › a contestação vai nas duas versões`, `` › o lote `substituida` sai como "substituída por nova correção" `` e `› o gabarito corrigido vai só no arquivo de quem corrigiu` |
| eliminação e expurgo (`cenarios.md` §1, última linha de RF) | integração | apagar o aluno e o expurgo do trabalho levam a contestação | a contestação de outro aluno fica (a eliminação); o ano dentro do prazo e a escola B ficam (o expurgo), e o gabarito corrigido, que não é do aluno, fica nos dois | `ciclo-de-vida.int.test.ts › a correção do gabarito` e `expurgo-da-escola.int.test.ts › a contestação de questão` |
| classificação | integração | a eliminação do professor mantém o gabarito corrigido, só com o id | a linha existe depois **e** não guarda outro dado do professor: o `usuario` some, a contestação aceita continua ligada ao gabarito e a classificação diz `registro_de_decisao` ligado a `corrigido_por` | `ciclo-de-vida.int.test.ts › a correção do gabarito` e `leitura-do-titular.test.ts › correcao-e-atencao 1.0` |
| o rótulo | unidade | o selo e o vazio de `substituida` dizem "Substituída" | o filtro dos criados não oferece "Substituída", e a família é `info` (cinza) | `criados.test.ts › o selo da entrega` e `textos-da-governanca.test.ts › o vazio de cada estado` |
| a aprovação do lote substituído, nas duas telas | unidade | `aprovacaoDoItem` (governança) e `aprovacaoDaEntrega` (lista do professor) devolvem a variante `substituida` de `Aprovacao`, e o texto diz "Aprovado por um professor" ou "Aprovada por <nome>", com a data da aprovação **e "substituída por nova correção"**, em família `info` | o `substituida` nunca diz "rejeitou" nem sai em `erro`, e cada um dos quatro estados tem o seu texto (o próximo estado novo quebra o teste, e não a tela) | `` textos-da-governanca.test.ts › o lote substituído por uma correção nova é aprovado por um professor e marcado como substituído, nunca "rejeitou"; cada um dos quatro estados tem o seu texto ``, `` entregas.test.ts › o lote substituído por uma correção nova diz quem aprovou, quando, e que foi substituído, e nunca vira "rejeitou" ``, `` approval.test.ts › a substituída diz quem aprovou, quando, e que foi substituída: nunca "rejeitou" `` e `` Message.test.tsx › a aprovação do lote substituído diz que foi substituída, em família `info`, e nunca em `erro` `` |
| o lote substituído tem a validação | integração | o lote `substituida` sem o registro da validação dá 23514 `entrega_lote_aprovado_com_validacao`, no insert e no update a partir de `pendente` | com a validação na mesma transação, o insert e o update passam; o lote pendente fica `pendente` depois da recusa | `` correcao-e-atencao.int.test.ts › o lote substituida só existe com o registro da validação, como o aprovado (D56): sem ele o banco recusa no insert e no update a partir de pendente, e com ele passa `` |
| outros arquivos | integração | os que citam o índice antigo ou `ESTADOS_DE_ENTREGA` passam | a Semana não vira 500 com um lote `substituida`: o item some, e a aplicada e a encerrada ficam | `mvp-tables.int.test.ts` (o nome do índice e a FK sem ano), `` semana-itens.int.test.ts › correcao-e-atencao 1.0: o lote `substituida` `` (a correção que uma nova substituiu), `domain.exception.test.ts › correcao-e-atencao 1.0` |

## Como testar

- Checks e índices: copie `packages/core/src/db/schema/prova-no-papel.int.test.ts` (insert por SQL e o 23505 esperado)
- Titular: `apps/api/test/arquivo-do-titular.int.test.ts` (o tempo adicional); eliminação e expurgo: `apps/api/test/ciclo-de-vida.int.test.ts`
- Matriz: `packages/shared/src/permissao/matriz.test.ts` com `matriz.expectativa.ts`
- `npx vitest run --project integracao packages/core/src/db/schema/correcao-e-atencao.int.test.ts`
- Rode os arquivos que o `grep` do Contexto acha
- Eliminação do aluno e expurgo do trabalho: `apps/api/test/ciclo-de-vida.int.test.ts` (a prova online, `avaliacao-e-correcao` 1.0) e `apps/worker/test/expurgo-da-escola.int.test.ts` (`a prova online`)

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito antes de codar.

1. **Mutação de cada cláusula:** cada check, FK, índice, gatilho, coluna e limite zod da migration, do schema, dos contratos, da matriz e das leituras do titular tem bloco na seção "Mutações"; o que não tem (mutante equivalente, erro de carga, guarda de compilação) está com motivo no fim dela. O `--faltando` fecha em zero.
2. **O texto já aparece na tela?** O único texto novo é "Substituída" (selo) e "Nenhuma correção substituída" (vazio). `grep -rln 'Substituíd' e2e apps/web/src` acha só `criados.ts` e o teste dele: nenhum e2e conta esse texto. A tela não oferece o filtro "Substituída" nesta tarefa.
3. **"O que distingue" está no teste?** Cada linha da tabela traz o segundo dado: o aprovado e o pendente juntos (índices), a contestação do colega e o gabarito de outro professor (titular), a escola B e a aplicação de outra turma (FK), o aluno de outra aplicação (cascata).
4. **Checagem anterior que responde antes?** Os casos de banco semeiam por SQL na ordem em que cada índice parcial aceita (aprovado antes do pendente), para o 23505 vir do índice que o caso nomeia e não de outro; o `cancelada` leva a decisão para o check de estado responder, e não o da decisão.
5. **A asserção olha o resultado?** Os de banco olham o código do erro (`23505`, `23514`, `23503`) e o nome da constraint; os do titular, a linha que sai e as colunas que não saem; o `EXPLAIN` não se aplica (nenhuma consulta nova no caminho quente: as duas leituras do titular são por `aluno_id`/`corrigido_por`, e o índice `contestacao_de_questao_aluno_idx` começa pela escola).
6. **Guarda nova:** não há. O `mvp-tables.int.test.ts` (lista de FKs e a exceção do ano) é a guarda existente, e foi atualizada.
7. **Comentário que afirma o que o código não faz:** o cabeçalho da migration diz que "nenhuma linha vira `substituida` aqui" e é verdade (só SQL de teste a grava); `docs/modelo-de-dados.md` descreve as colunas pelo schema. `docs/lgpd.md` já tinha as duas linhas (conferido).
8. **Divergência:** as da tabela abaixo não criam regra; a de `artefato.ts` e a da Semana são ajustes de compilação, com a linha da spec que as pede.
9. **Contagem de linhas (regra 80, item 9):** o `VALIDATE` percorre `entrega` e `atividade_aplicada` com a escrita parada. No banco de teste desta máquina: `entrega` 3 linhas e `atividade_aplicada` 3 (duas escolas, no máximo 2 por escola); no do dev, 0 e 0. Em produção a ordem é de centenas por escola (Tech Spec §7c), e o `lock_timeout` de 5 s desfaz a transação se a trava não vier.
10. **Migration volta?** Só expande; o código anterior ignora as tabelas e as colunas novas. Nenhuma coluna sai, e o índice antigo sai só depois dos dois novos (caso `os dois índices parciais são criados antes de o antigo sair`).
11. **Isolamento (regra 10):** as duas tabelas têm `escola_id` e `ano_letivo_id`, FK composta, o autor conferido pelo gatilho da equipe da escola; os casos de banco provam a escola de fora; o repository novo só nasce nas tarefas 4.0 e 6.0.
12. **Dado pessoal (regra 20):** a contestação é `trabalho_do_aluno`, o gabarito corrigido é `registro_de_decisao` ligado ao `corrigido_por`; nenhuma coluna de texto livre do aluno (a contestação guarda só a alternativa); a justificativa da recusa é do professor e fica fora do log.
13. **Nota/IA (regra 70):** nada grava `Nota` nem lote; ninguém grava `substituida`; a matriz nega à coordenação, à rede e ao aluno (exceto `contestar`, do próprio aluno) as ações de corrigir e recusar.

## Fora do escopo desta tarefa

Gravar `substituida`, `gabarito` e `substitui_id` (4.0, 5.0); o `loteDaTela` (2.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| O gatilho adiado `entrega_lote_aprovado_com_validacao` e a função `exigir_validacao_do_lote_aprovado` valem também para o lote `substituida` | `conformidade-reviewer` (1ª): o lote substituído já chegou ao aluno, e o banco o aceitaria sem o registro da validação por SQL direto (D56; regra 70, itens 1, 3 e 6) | `techspec.md` §3 (o item "O gatilho adiado `entrega_lote_aprovado_com_validacao`"); `cenarios.md` §1 (RF2, a linha do `substituida` com a validação); `docs/modelo-de-dados.md`, "A correção do gabarito" |
| Texto e família da linha de aprovação do lote substituído (detalhe que a spec não fixou): "Aprovado por … · substituída por nova correção", em `info`, por uma variante `substituida` do tipo `Aprovacao` | o Arquiteto decidiu no `diagnostico-1` (escalada da 2ª rodada do `revisor-geral`): a spec já pedia o rótulo em toda tela que mostra o estado, e a saída mínima o apagava da Governança e de "O que o Assistente fez" | `techspec.md` §5.8; `cenarios.md` §4; `docs/interface.md` (selo de IA, 11.x, e "Coordenação: Governança") |

Nenhuma outra divergência da spec. Arquivos que a tarefa tocou além da lista de "Arquivos previstos", todos já pedidos pela spec e sem decisão nova: `apps/web/src/components/ui/ai/approval.ts` e `approval.test.ts`, `ApprovalLine.tsx` e `Message.test.tsx` (a variante `substituida` e a família `info`, pelo diagnóstico do Arquiteto) e `docs/interface.md` (a decisão de texto e cor, do Arquiteto); `apps/web/src/areas/professor/artefatos/entregas.ts` e o teste (`aprovacaoDaEntrega` trata `substituida` à parte, como a `aprovacaoDoItem`; §5.8); `apps/api/test/semana-itens.int.test.ts` (o lote substituído da semente leva a validação); `packages/shared/src/assistente/artefato.ts` e `packages/shared/src/atividade/gabarito.ts` (§4: `ArtefatoResponse` com o gabarito efetivo e as correções); `packages/core/src/semana/semana.repository.ts` (§5.8: a Semana não mostra o substituído); `packages/core/src/error/domain.exception.ts` e o teste (§4: os três códigos são 409); `apps/api/test/sessao.fixture.ts`, `ciclo-de-vida.int.test.ts`, `apps/worker/test/expurgo-da-escola.int.test.ts` e `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` (§3 e §7: a cascata, a limpeza e a FK nova nas listas); e o `grep` do Contexto (`entrega_um_lote_por_aplicacao` e `ESTADOS_DE_ENTREGA`) só acha o teste novo e o `mvp-tables`. Listas fechadas que o portão apontou e que a tarefa atualizou, sem regra nova: `tools/guardas/tabelas-do-nucleo.mjs` (as duas tabelas novas), a `fora` da `entrega` em `leitura-do-titular.ts` (`gabarito` e `substitui_id`, sem destino no arquivo) e o `gabaritoDesatualizado` esperado em `apps/api/test/contracts.test.ts`.

## Mutações

--faltando: 81 linhas (157 blocos, 11 motivos) e as 4 da rodada 1 da ordem e as 10 da rodada 2 (`approval.ts`, `ApprovalLine.tsx` e os dois `case` de cada texto da web), todas com bloco

Cada bloco sai da migration, do schema, do repository, do contrato ou da matriz e roda o caso que o nome diz. Os da migration aplicam a mudança numa cópia do `0073_gabarito_corrigido.sql` que o `correcao-e-atencao.int.test.ts` migra num banco descartável (o mesmo `migrate` que o deploy usa); os do schema do Drizzle quebram a igualdade entre o texto do schema e o da migration, que o caso `cada check que a migration cria está no schema` e o `cada índice que a migration cria está no schema` conferem; os dos contratos mexem no limite e rodam o caso que o prova dos dois lados. As leituras do arquivo do titular rodam no `arquivo-do-titular.int.test.ts` (o caso da seção "correção do gabarito e a contestação") e no unitário `leitura-do-titular.test.ts`. Os blocos da migration que trocam um limite (`between`, a lista de estados) provam o limite pelos dois lados no caso: o valor logo dentro passa e o logo fora é recusado.

A pergunta 1 da autoconferência, cláusula por cláusula: as que o `--faltando` lista têm bloco, e as que ele não vê têm bloco ou motivo abaixo: a FK de cada tabela, o `ON DELETE cascade`, o gatilho (o `AFTER INSERT`, a função e a lista de colunas), o `WHEN`, os dois índices parciais, a ordem de criação e remoção, o `VALIDATE` dos três checks, os índices novos, as duas colunas novas, o default `aberta` e a chave única da contestação.

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a questão vai de 1 a 20 e a alternativa e a anterior
- 	CONSTRAINT "gabarito_corrigido_questao_valida" CHECK ("gabarito_corrigido"."questao" between 1 and 20),
+ 	CONSTRAINT "gabarito_corrigido_questao_valida" CHECK ("gabarito_corrigido"."questao" between 1 and 21),
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a questão vai de 1 a 20 e a alternativa e a anterior
- 	CONSTRAINT "gabarito_corrigido_questao_valida" CHECK ("gabarito_corrigido"."questao" between 1 and 20),
+ 	CONSTRAINT "gabarito_corrigido_questao_valida" CHECK ("gabarito_corrigido"."questao" between 0 and 20),
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a questão vai de 1 a 20 e a alternativa e a anterior
- 	CONSTRAINT "gabarito_corrigido_alternativa_valida" CHECK ("gabarito_corrigido"."alternativa" between 0 and 3),
+ 	CONSTRAINT "gabarito_corrigido_alternativa_valida" CHECK ("gabarito_corrigido"."alternativa" between 0 and 4),
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a questão vai de 1 a 20 e a alternativa e a anterior
- 	CONSTRAINT "gabarito_corrigido_alternativa_valida" CHECK ("gabarito_corrigido"."alternativa" between 0 and 3),
+ 	CONSTRAINT "gabarito_corrigido_alternativa_valida" CHECK ("gabarito_corrigido"."alternativa" between -1 and 3),
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a questão vai de 1 a 20 e a alternativa e a anterior
- 	CONSTRAINT "gabarito_corrigido_anterior_valido" CHECK ("gabarito_corrigido"."anterior" between 0 and 3)
+ 	CONSTRAINT "gabarito_corrigido_anterior_valido" CHECK ("gabarito_corrigido"."anterior" between 0 and 4)
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a questão vai de 1 a 20 e a alternativa e a anterior
- 	CONSTRAINT "gabarito_corrigido_anterior_valido" CHECK ("gabarito_corrigido"."anterior" between 0 and 3)
+ 	CONSTRAINT "gabarito_corrigido_anterior_valido" CHECK ("gabarito_corrigido"."anterior" between -1 and 3)
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a questão vai de 1 a 20 e a alternativa, de 0 a 3
- 	CONSTRAINT "contestacao_de_questao_questao_valida" CHECK ("contestacao_de_questao"."questao" between 1 and 20),
+ 	CONSTRAINT "contestacao_de_questao_questao_valida" CHECK ("contestacao_de_questao"."questao" between 1 and 21),
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a questão vai de 1 a 20 e a alternativa, de 0 a 3
- 	CONSTRAINT "contestacao_de_questao_questao_valida" CHECK ("contestacao_de_questao"."questao" between 1 and 20),
+ 	CONSTRAINT "contestacao_de_questao_questao_valida" CHECK ("contestacao_de_questao"."questao" between 0 and 20),
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a questão vai de 1 a 20 e a alternativa, de 0 a 3
- 	CONSTRAINT "contestacao_de_questao_alternativa_valida" CHECK ("contestacao_de_questao"."alternativa" between 0 and 3),
+ 	CONSTRAINT "contestacao_de_questao_alternativa_valida" CHECK ("contestacao_de_questao"."alternativa" between 0 and 4),
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a questão vai de 1 a 20 e a alternativa, de 0 a 3
- 	CONSTRAINT "contestacao_de_questao_alternativa_valida" CHECK ("contestacao_de_questao"."alternativa" between 0 and 3),
+ 	CONSTRAINT "contestacao_de_questao_alternativa_valida" CHECK ("contestacao_de_questao"."alternativa" between -1 and 3),
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a decisão registrada
- 	CONSTRAINT "contestacao_de_questao_estado_valido" CHECK ("contestacao_de_questao"."estado" in ('aberta', 'aceita', 'recusada')),
+ 	CONSTRAINT "contestacao_de_questao_estado_valido" CHECK ("contestacao_de_questao"."estado" in ('aberta', 'aceita', 'recusada', 'cancelada')),
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a decisão registrada
- 	CONSTRAINT "contestacao_de_questao_decisao_registrada" CHECK (("contestacao_de_questao"."estado" = 'aberta') = ("contestacao_de_questao"."decidida_por" is null) and ("contestacao_de_questao"."decidida_por" is null) = ("contestacao_de_questao"."decidida_em" is null)),
+ 	CONSTRAINT "contestacao_de_questao_decisao_registrada" CHECK (true and ("contestacao_de_questao"."decidida_por" is null) = ("contestacao_de_questao"."decidida_em" is null)),
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a decisão registrada
- 	CONSTRAINT "contestacao_de_questao_decisao_registrada" CHECK (("contestacao_de_questao"."estado" = 'aberta') = ("contestacao_de_questao"."decidida_por" is null) and ("contestacao_de_questao"."decidida_por" is null) = ("contestacao_de_questao"."decidida_em" is null)),
+ 	CONSTRAINT "contestacao_de_questao_decisao_registrada" CHECK (("contestacao_de_questao"."estado" = 'aberta') = ("contestacao_de_questao"."decidida_por" is null) and true),
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a aceita sem gabarito corrigido e a recusada sem justificativa
- 	CONSTRAINT "contestacao_de_questao_aceita_com_gabarito" CHECK (("contestacao_de_questao"."estado" = 'aceita') = ("contestacao_de_questao"."gabarito_corrigido_id" is not null)),
+ 	CONSTRAINT "contestacao_de_questao_aceita_com_gabarito" CHECK (true),
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a aceita sem gabarito corrigido e a recusada sem justificativa
- 	CONSTRAINT "contestacao_de_questao_recusada_com_justificativa" CHECK (("contestacao_de_questao"."estado" = 'recusada') = ("contestacao_de_questao"."justificativa" is not null)),
+ 	CONSTRAINT "contestacao_de_questao_recusada_com_justificativa" CHECK (true),
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a justificativa tem de 8 a 500
- 	CONSTRAINT "contestacao_de_questao_justificativa_preenchida" CHECK ("contestacao_de_questao"."justificativa" is null or char_length(btrim("contestacao_de_questao"."justificativa")) between 8 and 500)
+ 	CONSTRAINT "contestacao_de_questao_justificativa_preenchida" CHECK ("contestacao_de_questao"."justificativa" is null or char_length(btrim("contestacao_de_questao"."justificativa")) between 7 and 500)
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a justificativa tem de 8 a 500
- 	CONSTRAINT "contestacao_de_questao_justificativa_preenchida" CHECK ("contestacao_de_questao"."justificativa" is null or char_length(btrim("contestacao_de_questao"."justificativa")) between 8 and 500)
+ 	CONSTRAINT "contestacao_de_questao_justificativa_preenchida" CHECK ("contestacao_de_questao"."justificativa" is null or char_length(btrim("contestacao_de_questao"."justificativa")) between 8 and 501)
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a justificativa tem de 8 a 500
- 	CONSTRAINT "contestacao_de_questao_justificativa_preenchida" CHECK ("contestacao_de_questao"."justificativa" is null or char_length(btrim("contestacao_de_questao"."justificativa")) between 8 and 500)
+ 	CONSTRAINT "contestacao_de_questao_justificativa_preenchida" CHECK ("contestacao_de_questao"."justificativa" is null or char_length("contestacao_de_questao"."justificativa") between 8 and 500)
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a decisão registrada
- 	"estado" text DEFAULT 'aberta' NOT NULL,
+ 	"estado" text DEFAULT 'aceita' NOT NULL,
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › uma por aluno, aplicação e questão
- 	CONSTRAINT "contestacao_de_questao_uma_por_aluno_na_questao" UNIQUE("escola_id","atividade_aplicada_id","aluno_id","questao"),
+ 	CONSTRAINT "contestacao_de_questao_uma_por_aluno_na_questao" UNIQUE("escola_id","atividade_aplicada_id","questao"),
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › quem corrige é professor ou coordenação da escola
- CREATE CONSTRAINT TRIGGER "gabarito_corrigido_corrigido_por_da_equipe" AFTER INSERT OR UPDATE OF "escola_id", "corrigido_por" ON "gabarito_corrigido"
+ CREATE CONSTRAINT TRIGGER "gabarito_corrigido_corrigido_por_da_equipe" AFTER UPDATE OF "escola_id", "corrigido_por" ON "gabarito_corrigido"
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › quem corrige é professor ou coordenação da escola
-   FOR EACH ROW EXECUTE FUNCTION "exigir_equipe_da_escola"('corrigido_por', 'gabarito_corrigido_corrigido_por_da_escola_fk');--> statement-breakpoint
+   FOR EACH ROW EXECUTE FUNCTION "exigir_equipe_da_escola"('corrigido_por', 'gabarito_corrigido_outro_nome');--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › quem decide é professor ou coordenação da escola
- CREATE CONSTRAINT TRIGGER "contestacao_de_questao_decidida_por_da_equipe" AFTER INSERT OR UPDATE OF "escola_id", "decidida_por" ON "contestacao_de_questao"
+ CREATE CONSTRAINT TRIGGER "contestacao_de_questao_decidida_por_da_equipe" AFTER UPDATE OF "escola_id", "decidida_por" ON "contestacao_de_questao"
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › quem decide é professor ou coordenação da escola
-   FOR EACH ROW WHEN (NEW."decidida_por" IS NOT NULL)
+   FOR EACH ROW WHEN (NEW."decidida_por" IS NULL)
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › quem decide é professor ou coordenação da escola
-   EXECUTE FUNCTION "exigir_equipe_da_escola"('decidida_por', 'contestacao_de_questao_decidida_por_da_escola_fk');--> statement-breakpoint
+   EXECUTE FUNCTION "exigir_equipe_da_escola"('decidida_por', 'contestacao_de_questao_outro_nome');--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › o artefato é da escola e do ano da linha
- ALTER TABLE "gabarito_corrigido" ADD CONSTRAINT "gabarito_corrigido_artefato_do_ano_da_escola_fk" FOREIGN KEY ("escola_id","ano_letivo_id","artefato_id") REFERENCES "public"."artefato"("escola_id","ano_letivo_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a tentativa do aluno na aplicação é obrigatória
- ALTER TABLE "contestacao_de_questao" ADD CONSTRAINT "contestacao_de_questao_tentativa_fk" FOREIGN KEY ("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") REFERENCES "public"."tentativa_atividade"("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › apagar a tentativa leva a contestação
- ALTER TABLE "contestacao_de_questao" ADD CONSTRAINT "contestacao_de_questao_tentativa_fk" FOREIGN KEY ("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") REFERENCES "public"."tentativa_atividade"("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
+ ALTER TABLE "contestacao_de_questao" ADD CONSTRAINT "contestacao_de_questao_tentativa_fk" FOREIGN KEY ("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") REFERENCES "public"."tentativa_atividade"("escola_id","ano_letivo_id","atividade_aplicada_id","aluno_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a tentativa do aluno na aplicação é obrigatória
- ALTER TABLE "contestacao_de_questao" ADD CONSTRAINT "contestacao_de_questao_gabarito_corrigido_fk" FOREIGN KEY ("escola_id","ano_letivo_id","gabarito_corrigido_id") REFERENCES "public"."gabarito_corrigido"("escola_id","ano_letivo_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › aponta um lote da mesma escola e da mesma aplicação
- ALTER TABLE "entrega" ADD CONSTRAINT "entrega_substitui_da_aplicacao_fk" FOREIGN KEY ("escola_id","substitui_id","atividade_aplicada_id") REFERENCES "public"."entrega"("escola_id","id","atividade_aplicada_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada índice que a migration cria está no schema
- CREATE INDEX "gabarito_corrigido_questao_idx" ON "gabarito_corrigido" USING btree ("escola_id","artefato_id","questao","id");--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada índice que a migration cria está no schema
- CREATE INDEX "contestacao_de_questao_aplicacao_idx" ON "contestacao_de_questao" USING btree ("escola_id","atividade_aplicada_id","estado");--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada índice que a migration cria está no schema
- CREATE INDEX "contestacao_de_questao_aluno_idx" ON "contestacao_de_questao" USING btree ("escola_id","aluno_id");--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada índice que a migration cria está no schema
- CREATE INDEX "atividade_aplicada_artefato_idx" ON "atividade_aplicada" USING btree ("escola_id","artefato_id");--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › só no lote de correção: a versão adaptada com qualquer um
- ALTER TABLE "entrega" ADD COLUMN "gabarito" smallint[];--> statement-breakpoint
+ ALTER TABLE "entrega" ADD COLUMN "gabarito" smallint;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › só no lote de correção: a versão adaptada com qualquer um
- ALTER TABLE "entrega" ADD COLUMN "substitui_id" uuid;--> statement-breakpoint
+ ALTER TABLE "entrega" ADD COLUMN "substitui_id" uuid NOT NULL;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › o segundo pendente e o segundo aprovado da mesma aplicação
- CREATE UNIQUE INDEX "entrega_um_pendente_por_aplicacao" ON "entrega" USING btree ("escola_id","atividade_aplicada_id") WHERE "entrega"."atividade_aplicada_id" is not null and "entrega"."estado" = 'pendente';--> statement-breakpoint
+ CREATE UNIQUE INDEX "entrega_um_pendente_por_aplicacao" ON "entrega" USING btree ("escola_id","atividade_aplicada_id") WHERE "entrega"."atividade_aplicada_id" is not null and "entrega"."estado" = 'aprovada';--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › o segundo pendente e o segundo aprovado da mesma aplicação
- CREATE UNIQUE INDEX "entrega_um_aprovado_por_aplicacao" ON "entrega" USING btree ("escola_id","atividade_aplicada_id") WHERE "entrega"."atividade_aplicada_id" is not null and "entrega"."estado" = 'aprovada';--> statement-breakpoint
+ CREATE UNIQUE INDEX "entrega_um_aprovado_por_aplicacao" ON "entrega" USING btree ("escola_id","atividade_aplicada_id") WHERE "entrega"."atividade_aplicada_id" is not null and "entrega"."estado" = 'pendente';--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › o segundo pendente e o segundo aprovado da mesma aplicação
- DROP INDEX "entrega_um_lote_por_aplicacao";--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › os dois índices parciais são criados antes de o antigo sair
+ DROP INDEX "entrega_um_lote_por_aplicacao";--> statement-breakpoint
  CREATE UNIQUE INDEX "entrega_um_pendente_por_aplicacao" ON "entrega" USING btree ("escola_id","atividade_aplicada_id") WHERE "entrega"."atividade_aplicada_id" is not null and "entrega"."estado" = 'pendente';--> statement-breakpoint
  CREATE UNIQUE INDEX "entrega_um_aprovado_por_aplicacao" ON "entrega" USING btree ("escola_id","atividade_aplicada_id") WHERE "entrega"."atividade_aplicada_id" is not null and "entrega"."estado" = 'aprovada';--> statement-breakpoint
- DROP INDEX "entrega_um_lote_por_aplicacao";--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › aceita só com quem aprovou e quando
- ALTER TABLE "entrega" ADD CONSTRAINT "entrega_estado_valido" CHECK ("entrega"."estado" in ('pendente', 'aprovada', 'rejeitada', 'substituida')) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "entrega" ADD CONSTRAINT "entrega_estado_valido" CHECK ("entrega"."estado" in ('pendente', 'aprovada', 'rejeitada')) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › aceita só com quem aprovou e quando
- ALTER TABLE "entrega" ADD CONSTRAINT "entrega_estado_valido" CHECK ("entrega"."estado" in ('pendente', 'aprovada', 'rejeitada', 'substituida')) NOT VALID;--> statement-breakpoint
+ ALTER TABLE "entrega" ADD CONSTRAINT "entrega_estado_valido" CHECK ("entrega"."estado" in ('pendente', 'aprovada', 'rejeitada', 'substituida', 'anulada')) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › só no lote de correção: a versão adaptada com qualquer um
- ALTER TABLE "entrega" ADD CONSTRAINT "entrega_substitui_so_no_lote" CHECK ("entrega"."substitui_id" is null or "entrega"."tipo" = 'lote_de_correcao') NOT VALID;--> statement-breakpoint
+ ALTER TABLE "entrega" ADD CONSTRAINT "entrega_substitui_so_no_lote" CHECK (false or "entrega"."tipo" = 'lote_de_correcao') NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › só no lote de correção: a versão adaptada com qualquer um
- ALTER TABLE "entrega" ADD CONSTRAINT "entrega_substitui_so_no_lote" CHECK ("entrega"."substitui_id" is null or "entrega"."tipo" = 'lote_de_correcao') NOT VALID;--> statement-breakpoint
+ ALTER TABLE "entrega" ADD CONSTRAINT "entrega_substitui_so_no_lote" CHECK ("entrega"."substitui_id" is null or true) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › só no lote de correção: a versão adaptada com qualquer um
- ALTER TABLE "entrega" ADD CONSTRAINT "entrega_gabarito_so_no_lote" CHECK ("entrega"."gabarito" is null or "entrega"."tipo" = 'lote_de_correcao') NOT VALID;--> statement-breakpoint
+ ALTER TABLE "entrega" ADD CONSTRAINT "entrega_gabarito_so_no_lote" CHECK (false or "entrega"."tipo" = 'lote_de_correcao') NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › só no lote de correção: a versão adaptada com qualquer um
- ALTER TABLE "entrega" ADD CONSTRAINT "entrega_gabarito_so_no_lote" CHECK ("entrega"."gabarito" is null or "entrega"."tipo" = 'lote_de_correcao') NOT VALID;--> statement-breakpoint
+ ALTER TABLE "entrega" ADD CONSTRAINT "entrega_gabarito_so_no_lote" CHECK ("entrega"."gabarito" is null or true) NOT VALID;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › os três checks que a migration cria
- ALTER TABLE "entrega" VALIDATE CONSTRAINT "entrega_estado_valido";--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › os três checks que a migration cria
- ALTER TABLE "entrega" VALIDATE CONSTRAINT "entrega_substitui_so_no_lote";--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › os três checks que a migration cria
- ALTER TABLE "entrega" VALIDATE CONSTRAINT "entrega_gabarito_so_no_lote";
```

```mutacao
arquivo: packages/core/src/db/schema/gabarito-corrigido.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada check que a migration cria está no schema
-     check('gabarito_corrigido_questao_valida', sql`${tabela.questao} between 1 and 20`),
+     check('gabarito_corrigido_questao_valida', sql`${tabela.questao} between 1 and 21`),
```

```mutacao
arquivo: packages/core/src/db/schema/gabarito-corrigido.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada check que a migration cria está no schema
-     check('gabarito_corrigido_alternativa_valida', sql`${tabela.alternativa} between 0 and 3`),
+     check('gabarito_corrigido_alternativa_valida', sql`${tabela.alternativa} between 0 and 4`),
```

```mutacao
arquivo: packages/core/src/db/schema/gabarito-corrigido.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada check que a migration cria está no schema
-     check('gabarito_corrigido_anterior_valido', sql`${tabela.anterior} between 0 and 3`),
+     check('gabarito_corrigido_anterior_valido', sql`${tabela.anterior} between 0 and 4`),
```

```mutacao
arquivo: packages/core/src/db/schema/contestacao-de-questao.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada check que a migration cria está no schema
-     check('contestacao_de_questao_questao_valida', sql`${tabela.questao} between 1 and 20`),
+     check('contestacao_de_questao_questao_valida', sql`${tabela.questao} between 1 and 21`),
```

```mutacao
arquivo: packages/core/src/db/schema/contestacao-de-questao.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada check que a migration cria está no schema
-     check('contestacao_de_questao_alternativa_valida', sql`${tabela.alternativa} between 0 and 3`),
+     check('contestacao_de_questao_alternativa_valida', sql`${tabela.alternativa} between 0 and 4`),
```

```mutacao
arquivo: packages/core/src/db/schema/contestacao-de-questao.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada check que a migration cria está no schema
-     check('contestacao_de_questao_estado_valido', sql`${tabela.estado} in ('aberta', 'aceita', 'recusada')`),
+     check('contestacao_de_questao_estado_valido', sql`${tabela.estado} in ('aberta', 'aceita', 'recusada', 'cancelada')`),
```

```mutacao
arquivo: packages/core/src/db/schema/contestacao-de-questao.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada check que a migration cria está no schema
-       sql`(${tabela.estado} = 'aberta') = (${tabela.decididaPor} is null) and (${tabela.decididaPor} is null) = (${tabela.decididaEm} is null)`,
+       sql`(${tabela.estado} = 'aberta') = (${tabela.decididaPor} is null) and (${tabela.decididaPor} is not null) = (${tabela.decididaEm} is null)`,
```

```mutacao
arquivo: packages/core/src/db/schema/contestacao-de-questao.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada check que a migration cria está no schema
-     check('contestacao_de_questao_aceita_com_gabarito', sql`(${tabela.estado} = 'aceita') = (${tabela.gabaritoCorrigidoId} is not null)`),
+     check('contestacao_de_questao_aceita_com_gabarito', sql`(${tabela.estado} = 'aceita') = (${tabela.gabaritoCorrigidoId} is null)`),
```

```mutacao
arquivo: packages/core/src/db/schema/contestacao-de-questao.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada check que a migration cria está no schema
-     check('contestacao_de_questao_recusada_com_justificativa', sql`(${tabela.estado} = 'recusada') = (${tabela.justificativa} is not null)`),
+     check('contestacao_de_questao_recusada_com_justificativa', sql`(${tabela.estado} = 'recusada') = (${tabela.justificativa} is null)`),
```

```mutacao
arquivo: packages/core/src/db/schema/contestacao-de-questao.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada check que a migration cria está no schema
-     check('contestacao_de_questao_justificativa_preenchida', sql`${tabela.justificativa} is null or char_length(btrim(${tabela.justificativa})) between 8 and 500`),
+     check('contestacao_de_questao_justificativa_preenchida', sql`${tabela.justificativa} is null or char_length(btrim(${tabela.justificativa})) between 8 and 501`),
```

```mutacao
arquivo: packages/core/src/db/schema/entrega.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada índice que a migration cria está no schema
-       .where(sql`${tabela.atividadeAplicadaId} is not null and ${tabela.estado} = 'pendente'`),
+       .where(sql`${tabela.atividadeAplicadaId} is not null and ${tabela.estado} = 'rejeitada'`),
```

```mutacao
arquivo: packages/core/src/db/schema/entrega.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada índice que a migration cria está no schema
-       .where(sql`${tabela.atividadeAplicadaId} is not null and ${tabela.estado} = 'aprovada'`),
+       .where(sql`${tabela.atividadeAplicadaId} is not null and ${tabela.estado} = 'rejeitada'`),
```

```mutacao
arquivo: packages/core/src/db/schema/entrega.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada check que a migration cria está no schema
-     check('entrega_estado_valido', sql`${tabela.estado} in ('pendente', 'aprovada', 'rejeitada', 'substituida')`),
+     check('entrega_estado_valido', sql`${tabela.estado} in ('pendente', 'aprovada', 'rejeitada')`),
```

```mutacao
arquivo: packages/core/src/db/schema/entrega.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada check que a migration cria está no schema
-     check('entrega_substitui_so_no_lote', sql`${tabela.substituiId} is null or ${tabela.tipo} = 'lote_de_correcao'`),
+     check('entrega_substitui_so_no_lote', sql`${tabela.substituiId} is null or ${tabela.tipo} = 'versao_adaptada'`),
```

```mutacao
arquivo: packages/core/src/db/schema/entrega.ts
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › cada check que a migration cria está no schema
-     check('entrega_gabarito_so_no_lote', sql`${tabela.gabarito} is null or ${tabela.tipo} = 'lote_de_correcao'`),
+     check('entrega_gabarito_so_no_lote', sql`${tabela.gabarito} is null or ${tabela.tipo} = 'versao_adaptada'`),
```

```mutacao
arquivo: packages/core/src/semana/semana.repository.ts
teste: apps/api/test/semana-itens.int.test.ts › o lote `substituida`
-   return linha.estado !== 'substituida'
+   return linha.estado !== "nunca"
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › a contestação vai nas duas versões
-       sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'questao', 'alternativa', 'criada_em', 'estado', 'decidida_em', 'justificativa')} from contestacao_de_questao t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
+       sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'questao', 'alternativa', 'criada_em', 'estado', 'decidida_em', 'justificativa')} from contestacao_de_questao t where t.escola_id = ${escolaId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › a contestação vai nas duas versões
-       sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'questao', 'alternativa', 'criada_em', 'estado', 'decidida_em', 'justificativa')} from contestacao_de_questao t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
+       sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'questao', 'alternativa', 'criada_em', 'estado', 'decidida_em')} from contestacao_de_questao t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › o gabarito corrigido vai só no arquivo de quem corrigiu
falha: doOutro, 'completa')['tabelas'] as object)).not.toContain('gabarito_corrigido')
-       sql`select ${selectColumns('id', 'ano_letivo_id', 'artefato_id', 'questao', 'alternativa', 'anterior', 'corrigido_em')} from gabarito_corrigido t where t.escola_id = ${escolaId} and t.corrigido_por = ${titularId}`,
+       sql`select ${selectColumns('id', 'ano_letivo_id', 'artefato_id', 'questao', 'alternativa', 'anterior', 'corrigido_em')} from gabarito_corrigido t where t.escola_id = ${escolaId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › o gabarito corrigido vai só no arquivo de quem corrigiu
-       sql`select ${selectColumns('id', 'ano_letivo_id', 'artefato_id', 'questao', 'alternativa', 'anterior', 'corrigido_em')} from gabarito_corrigido t where t.escola_id = ${escolaId} and t.corrigido_por = ${titularId}`,
+       sql`select ${selectColumns('id', 'ano_letivo_id', 'artefato_id', 'questao', 'alternativa', 'corrigido_em')} from gabarito_corrigido t where t.escola_id = ${escolaId} and t.corrigido_por = ${titularId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › com os números que o aluno já leu
-             case e.estado when 'aprovada' then 'aprovada_pelo_professor' when 'substituida' then 'substituida_por_nova_correcao' when 'rejeitada' then 'rejeitada_pelo_professor' when 'pendente' then 'em_validacao_pelo_professor' end as situacao,
+             case e.estado when 'aprovada' then 'aprovada_pelo_professor' when 'rejeitada' then 'rejeitada_pelo_professor' when 'pendente' then 'em_validacao_pelo_professor' end as situacao,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › o lote pendente ou rejeitado sai só como estado
-             case e.estado when 'aprovada' then 'aprovada_pelo_professor' when 'substituida' then 'substituida_por_nova_correcao' when 'rejeitada' then 'rejeitada_pelo_professor' when 'pendente' then 'em_validacao_pelo_professor' end as situacao,
+             case e.estado when 'aprovada' then 'aprovada_pelo_professor' when 'substituida' then 'substituida_por_nova_correcao' when 'rejeitada' then 'rejeitada_pelo_professor' end as situacao,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › com os números que o aluno já leu
-             case when e.estado in ('aprovada', 'substituida') then t.acertos end as acertos,
+             case when e.estado = 'aprovada' then t.acertos end as acertos,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › com os números que o aluno já leu
-             case when e.estado in ('aprovada', 'substituida') then t.total end as total,
+             case when e.estado = 'aprovada' then t.total end as total,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › com os números que o aluno já leu
-             case when e.estado in ('aprovada', 'substituida') then t.em_branco end as em_branco,
+             case when e.estado = 'aprovada' then t.em_branco end as em_branco,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › com os números que o aluno já leu
-             case when e.estado in ('aprovada', 'substituida') then t.por_habilidade end as por_habilidade,
+             case when e.estado = 'aprovada' then t.por_habilidade end as por_habilidade,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › com os números que o aluno já leu
-             case when e.estado in ('aprovada', 'substituida') then t.destaques end as destaques,
+             case when e.estado = 'aprovada' then t.destaques end as destaques,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › com os números que o aluno já leu
-             case when e.estado in ('aprovada', 'substituida') then t.corrigida_em end as corrigida_em
+             case when e.estado = 'aprovada' then t.corrigida_em end as corrigida_em
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › o lote pendente ou rejeitado sai só como estado
-   if (tabela !== 'correcao' || !('situacao' in linha) || linha['situacao'] === 'aprovada_pelo_professor' || linha['situacao'] === 'substituida_por_nova_correcao') return linha
+   if (tabela !== 'correcao' || !('situacao' in linha) || linha['situacao'] === 'substituida_por_nova_correcao') return linha
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › com os números que o aluno já leu
-   if (tabela !== 'correcao' || !('situacao' in linha) || linha['situacao'] === 'aprovada_pelo_professor' || linha['situacao'] === 'substituida_por_nova_correcao') return linha
+   if (tabela !== 'correcao' || !('situacao' in linha) || linha['situacao'] === 'aprovada_pelo_professor') return linha
```

```mutacao
arquivo: packages/shared/src/privacidade/classificacao.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › correcao-e-atencao 1.0: a contestação é do aluno
-   contestacao_de_questao: categoria(['trabalho_do_aluno'], 'aluno_id'),
+   contestacao_de_questao: categoria(['conversa_tutor'], 'aluno_id'),
```

```mutacao
arquivo: packages/shared/src/privacidade/classificacao.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › correcao-e-atencao 1.0: a contestação é do aluno
-   contestacao_de_questao: categoria(['trabalho_do_aluno'], 'aluno_id'),
+   contestacao_de_questao: categoria(['trabalho_do_aluno'], 'usuario_id'),
```

```mutacao
arquivo: packages/shared/src/privacidade/classificacao.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › correcao-e-atencao 1.0: a contestação é do aluno
-   gabarito_corrigido: fixo('registro_de_decisao', FIM_DE_CONTRATO, 'corrigido_por'),
+   gabarito_corrigido: fixo('registro_da_aula', FIM_DE_CONTRATO, 'corrigido_por'),
```

```mutacao
arquivo: packages/shared/src/privacidade/classificacao.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › correcao-e-atencao 1.0: a contestação é do aluno
-   gabarito_corrigido: fixo('registro_de_decisao', FIM_DE_CONTRATO, 'corrigido_por'),
+   gabarito_corrigido: fixo('registro_de_decisao', FIM_DE_CONTRATO, 'criado_por'),
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › correcao-e-atencao 1.0: a contestação sai sem quem decidiu
-       decidida_por: OUTRA_PESSOA,
        gabarito_corrigido_id: 'ligação interna com a correção do gabarito, que é ato do professor: a correção não entra no arquivo do aluno',
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › correcao-e-atencao 1.0: a contestação sai sem quem decidiu
-       gabarito_corrigido_id: 'ligação interna com a correção do gabarito, que é ato do professor: a correção não entra no arquivo do aluno',
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › correcao-e-atencao 1.0: a contestação sai sem quem decidiu
-     fora: { escola_id: ESCOPO, corrigido_por: 'o próprio titular' },
+     fora: { escola_id: ESCOPO },
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › correcao-e-atencao 1.0: a contestação sai sem quem decidiu
-     colunas: ['id', 'ano_letivo_id', 'atividade_aplicada_id', 'questao', 'alternativa', 'criada_em', 'estado', 'decidida_em', 'justificativa'],
+     colunas: ['id', 'ano_letivo_id', 'atividade_aplicada_id', 'questao', 'alternativa', 'criada_em', 'estado', 'decidida_em'],
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › correcao-e-atencao 1.0: a contestação sai sem quem decidiu
-     colunas: ['id', 'ano_letivo_id', 'artefato_id', 'questao', 'alternativa', 'anterior', 'corrigido_em'],
+     colunas: ['id', 'ano_letivo_id', 'artefato_id', 'questao', 'alternativa', 'corrigido_em'],
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o corpo da contestação é só a questão
- export const questaoContestadaSchema = z.number().int().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)
+ export const questaoContestadaSchema = z.number().int().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE + 1)
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o corpo da contestação é só a questão
- export const questaoContestadaSchema = z.number().int().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)
+ export const questaoContestadaSchema = z.number().int().min(0).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o corpo da contestação é só a questão
- export const alternativaContestadaSchema = z.number().int().min(0).max(ALTERNATIVAS_POR_QUESTAO - 1)
+ export const alternativaContestadaSchema = z.number().int().min(0).max(ALTERNATIVAS_POR_QUESTAO)
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o corpo da contestação é só a questão
- export const alternativaContestadaSchema = z.number().int().min(0).max(ALTERNATIVAS_POR_QUESTAO - 1)
+ export const alternativaContestadaSchema = z.number().int().min(-1).max(ALTERNATIVAS_POR_QUESTAO - 1)
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a justificativa da recusa tem de 8 a 500
- export const recusarContestacaoRequestSchema = z.strictObject({ justificativa: z.string().trim().min(TAMANHO_MINIMO_DA_JUSTIFICATIVA).max(TAMANHO_MAXIMO_DA_JUSTIFICATIVA) })
+ export const recusarContestacaoRequestSchema = z.strictObject({ justificativa: z.string().trim().min(1).max(TAMANHO_MAXIMO_DA_JUSTIFICATIVA) })
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a justificativa da recusa tem de 8 a 500
- export const recusarContestacaoRequestSchema = z.strictObject({ justificativa: z.string().trim().min(TAMANHO_MINIMO_DA_JUSTIFICATIVA).max(TAMANHO_MAXIMO_DA_JUSTIFICATIVA) })
+ export const recusarContestacaoRequestSchema = z.strictObject({ justificativa: z.string().trim().min(TAMANHO_MINIMO_DA_JUSTIFICATIVA).max(TAMANHO_MAXIMO_DA_JUSTIFICATIVA + 1) })
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a justificativa da recusa tem de 8 a 500
- export const recusarContestacaoRequestSchema = z.strictObject({ justificativa: z.string().trim().min(TAMANHO_MINIMO_DA_JUSTIFICATIVA).max(TAMANHO_MAXIMO_DA_JUSTIFICATIVA) })
+ export const recusarContestacaoRequestSchema = z.strictObject({ justificativa: z.string().min(TAMANHO_MINIMO_DA_JUSTIFICATIVA).max(TAMANHO_MAXIMO_DA_JUSTIFICATIVA) })
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a contestação: o id é uuid
    situacao: z.enum(SITUACOES_DA_CONTESTACAO),
-   justificativa: z.string().min(1).nullable(),
+   justificativa: z.string().min(0).nullable(),
    criadaEm: z.iso.datetime(),
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a contestação: o id é uuid
    estado: z.enum(ESTADOS_DE_CONTESTACAO),
-   justificativa: z.string().min(1).nullable(),
+   justificativa: z.string().min(0).nullable(),
    criadaEm: z.iso.datetime(),
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a contestação: o id é uuid
  export const contestacaoDoProfessorSchema = z.strictObject({
-   id: z.uuid(),
+   id: z.string(),
    aluno: z.strictObject({ id: z.uuid(), nome: z.string().min(1) }),
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a contestação: o id é uuid
-   aluno: z.strictObject({ id: z.uuid(), nome: z.string().min(1) }),
+   aluno: z.strictObject({ id: z.string(), nome: z.string().min(1) }),
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a contestação: o id é uuid
-   aluno: z.strictObject({ id: z.uuid(), nome: z.string().min(1) }),
+   aluno: z.strictObject({ id: z.uuid(), nome: z.string() }),
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a contestação: o id é uuid
  export const listaDeContestacoesResponseSchema = z.strictObject({
-   atividadeAplicadaId: z.uuid(),
+   atividadeAplicadaId: z.string(),
    contestacoes: z.array(contestacaoDoProfessorSchema).max(MAXIMO_DE_CONTESTACOES_POR_APLICACAO),
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a contestação: o id é uuid
-   contestacoes: z.array(contestacaoDoProfessorSchema).max(MAXIMO_DE_CONTESTACOES_POR_APLICACAO),
+   contestacoes: z.array(contestacaoDoProfessorSchema).max(MAXIMO_DE_CONTESTACOES_POR_APLICACAO + 1),
```

```mutacao
arquivo: packages/shared/src/atividade/contestacao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › as abertas por questão são só a contagem
- export const abertasDaQuestaoSchema = z.strictObject({ questao: questaoContestadaSchema, abertas: z.number().int().positive() })
+ export const abertasDaQuestaoSchema = z.strictObject({ questao: questaoContestadaSchema, abertas: z.number().int().nonnegative() })
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o registro da validação guarda a recorreção só em contagem
-   questoes: z.array(questaoRecorrigidaSchema).min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
+   questoes: z.array(questaoRecorrigidaSchema).min(0).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o registro da validação: o lote que o recorrigido substitui
-   questoes: z.array(questaoRecorrigidaSchema).min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
+   questoes: z.array(questaoRecorrigidaSchema).min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE + 1),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o registro da validação: o lote que o recorrigido substitui
    questoes: z.array(questaoRecorrigidaSchema).min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
-   substitui: z.uuid().optional(),
+   substitui: z.string().optional(),
    mudaram: z.number().int().nonnegative().optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a recorreção da tela: de 1 a 20 questões
      .max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
-   substitui: z.uuid().optional(),
+   substitui: z.string().optional(),
    alunosQueMudaram: z
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o registro da validação: o lote que o recorrigido substitui
-   mudaram: z.number().int().nonnegative().optional(),
+   mudaram: z.number().int().optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a recorreção da tela: de 1 a 20 questões
-     .array(questaoRecorrigidaSchema.extend({ corrigidoPor: z.strictObject({ nome: z.string().min(1) }).nullable(), corrigidoEm: z.iso.datetime() }))
+     .array(questaoRecorrigidaSchema.extend({ corrigidoPor: z.strictObject({ nome: z.string() }).nullable(), corrigidoEm: z.iso.datetime() }))
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a recorreção da tela: de 1 a 20 questões
-     .array(questaoRecorrigidaSchema.extend({ corrigidoPor: z.strictObject({ nome: z.string().min(1) }).nullable(), corrigidoEm: z.iso.datetime() }))
+     .array(questaoRecorrigidaSchema.extend({ corrigidoPor: z.strictObject({ nome: z.string().min(1) }).nullable(), corrigidoEm: z.string() }))
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a recorreção da tela: de 1 a 20 questões
      .array(questaoRecorrigidaSchema.extend({ corrigidoPor: z.strictObject({ nome: z.string().min(1) }).nullable(), corrigidoEm: z.iso.datetime() }))
-     .min(1)
+     .min(0)
      .max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a recorreção da tela: de 1 a 20 questões
      .min(1)
-     .max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
+     .max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE + 1),
    substitui: z.uuid().optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a recorreção da tela: de 1 a 20 questões
          alunoId: z.uuid(),
-         nome: z.string().min(1),
+         nome: z.string(),
          antes: z.strictObject({ acertos: z.number().int().nonnegative(), total: z.number().int().min(1) }),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a recorreção da tela: de 1 a 20 questões
-         antes: z.strictObject({ acertos: z.number().int().nonnegative(), total: z.number().int().min(1) }),
+         antes: z.strictObject({ acertos: z.number().int(), total: z.number().int().min(1) }),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a recorreção da tela: de 1 a 20 questões
-         antes: z.strictObject({ acertos: z.number().int().nonnegative(), total: z.number().int().min(1) }),
+         antes: z.strictObject({ acertos: z.number().int().nonnegative(), total: z.number().int().min(0) }),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a recorreção da tela: de 1 a 20 questões
-         agora: z.strictObject({ acertos: z.number().int().nonnegative(), total: z.number().int().min(1) }),
+         agora: z.strictObject({ acertos: z.number().int(), total: z.number().int().min(1) }),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a recorreção da tela: de 1 a 20 questões
-         agora: z.strictObject({ acertos: z.number().int().nonnegative(), total: z.number().int().min(1) }),
+         agora: z.strictObject({ acertos: z.number().int().nonnegative(), total: z.number().int().min(0) }),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a recorreção da tela: de 1 a 20 questões
      )
-     .max(MAXIMO_DE_ALUNOS_NO_LOTE)
+     .max(MAXIMO_DE_ALUNOS_NO_LOTE + 1)
      .optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › as abertas por questão são só a contagem
-   contestacoesAbertas: z.array(abertasDaQuestaoSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE).optional(),
+   contestacoesAbertas: z.array(abertasDaQuestaoSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE + 1).optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a resposta de corrigir o gabarito traz só a turma
-   aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.uuid(), resultado: z.enum(RESULTADOS_DA_RECORRECAO) })).min(1),
+   aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.uuid(), resultado: z.enum(RESULTADOS_DA_RECORRECAO) })).min(0),
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a resposta de corrigir: a aplicação e a turma
-   aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.uuid(), resultado: z.enum(RESULTADOS_DA_RECORRECAO) })).min(1),
+   aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.string(), turmaId: z.uuid(), resultado: z.enum(RESULTADOS_DA_RECORRECAO) })).min(1),
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a resposta de corrigir: a aplicação e a turma
-   aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.uuid(), resultado: z.enum(RESULTADOS_DA_RECORRECAO) })).min(1),
+   aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.string(), resultado: z.enum(RESULTADOS_DA_RECORRECAO) })).min(1),
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a resposta de corrigir: a aplicação e a turma
-   contestacoesAceitas: z.number().int().nonnegative(),
+   contestacoesAceitas: z.number().int(),
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o gabarito corrigido: cada correção tem
-   corrigidoPor: z.strictObject({ nome: z.string().min(1) }).nullable(),
+   corrigidoPor: z.strictObject({ nome: z.string() }).nullable(),
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o gabarito corrigido: cada correção tem
  export const gabaritoLidoResponseSchema = z.strictObject({
-   atividadeAplicadaId: z.uuid(),
+   atividadeAplicadaId: z.string(),
    questoes: z
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o gabarito corrigido: cada correção tem
-         abertas: z.array(z.strictObject({ alternativa: alternativaContestadaSchema, quantidade: z.number().int().positive() })),
+         abertas: z.array(z.strictObject({ alternativa: alternativaContestadaSchema, quantidade: z.number().int().nonnegative() })),
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o gabarito corrigido: cada correção tem
      )
-     .min(1)
+     .min(0)
      .max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o gabarito corrigido: cada correção tem
      .min(1)
-     .max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
+     .max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE + 1),
    aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.uuid(), estadoDoLote: z.enum(ESTADOS_DE_ENTREGA).nullable() })).min(1),
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o gabarito corrigido: cada correção tem
-   aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.uuid(), estadoDoLote: z.enum(ESTADOS_DE_ENTREGA).nullable() })).min(1),
+   aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.uuid(), estadoDoLote: z.enum(ESTADOS_DE_ENTREGA).nullable() })).min(0),
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o gabarito corrigido: cada correção tem
-   aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.uuid(), estadoDoLote: z.enum(ESTADOS_DE_ENTREGA).nullable() })).min(1),
+   aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.string(), turmaId: z.uuid(), estadoDoLote: z.enum(ESTADOS_DE_ENTREGA).nullable() })).min(1),
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o gabarito corrigido: cada correção tem
-   aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.uuid(), estadoDoLote: z.enum(ESTADOS_DE_ENTREGA).nullable() })).min(1),
+   aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.string(), estadoDoLote: z.enum(ESTADOS_DE_ENTREGA).nullable() })).min(1),
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o gabarito corrigido: cada correção tem
-   abertasDeOutrasTurmas: z.array(z.strictObject({ turmaId: z.uuid(), abertas: z.number().int().positive() })),
+   abertasDeOutrasTurmas: z.array(z.strictObject({ turmaId: z.string(), abertas: z.number().int().positive() })),
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o gabarito corrigido: cada correção tem
-   abertasDeOutrasTurmas: z.array(z.strictObject({ turmaId: z.uuid(), abertas: z.number().int().positive() })),
+   abertasDeOutrasTurmas: z.array(z.strictObject({ turmaId: z.uuid(), abertas: z.number().int().nonnegative() })),
```

```mutacao
arquivo: packages/shared/src/assistente/artefato.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o artefato traz o gabarito efetivo
-     gabaritoEfetivo: z.array(alternativaContestadaSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE).optional(),
+     gabaritoEfetivo: z.array(alternativaContestadaSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE + 1).optional(),
```

```mutacao
arquivo: packages/shared/src/assistente/artefato.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o artefato traz o gabarito efetivo
-       .max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE * MAXIMO_DE_VERSOES_NO_ARTEFATO)
+       .max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE * MAXIMO_DE_VERSOES_NO_ARTEFATO + 1)
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › as abertas por questão são só a contagem
-   contestacoesAbertas: z.number().int().nonnegative().optional(),
+   contestacoesAbertas: z.number().int().optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a explicação da questão é opcional
-   explicacao: z.string().min(1).optional(),
+   explicacao: z.string().min(0).optional(),
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/criados.ts
teste: apps/web/src/areas/professor/artefatos/criados.test.ts › o selo da entrega
- export const SELO_DA_ENTREGA: Readonly<Record<EstadoDeEntrega, string>> = { pendente: 'Esperando você', aprovada: 'Aprovada', rejeitada: 'Rejeitada', substituida: 'Substituída' }
+ export const SELO_DA_ENTREGA: Readonly<Record<EstadoDeEntrega, string>> = { pendente: 'Esperando você', aprovada: 'Aprovada', rejeitada: 'Rejeitada', substituida: 'Substituido' }
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/criados.ts
teste: apps/web/src/areas/professor/artefatos/criados.test.ts › o selo da entrega
- export const FAMILIA_DA_ENTREGA: Readonly<Record<EstadoDeEntrega, StatusFamily>> = { pendente: 'pendente', aprovada: 'ok', rejeitada: 'erro', substituida: 'info' }
+ export const FAMILIA_DA_ENTREGA: Readonly<Record<EstadoDeEntrega, StatusFamily>> = { pendente: 'pendente', aprovada: 'ok', rejeitada: 'erro', substituida: 'ok' }
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/criados.ts
teste: apps/web/src/areas/professor/artefatos/criados.test.ts › o selo da entrega
-   ...ESTADOS_DE_ENTREGA.filter((estado) => estado !== 'substituida').map((estado) => ({ id: estado, rotulo: SELO_DA_ENTREGA[estado] })),
+   ...ESTADOS_DE_ENTREGA.filter((estado) => estado !== 'nunca').map((estado) => ({ id: estado, rotulo: SELO_DA_ENTREGA[estado] })),
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › o vazio de cada estado
-   substituida: { titulo: 'Nenhuma correção substituída', descricao: 'Quando um professor corrigir o gabarito e aprovar a nova correção, a anterior aparece aqui como substituída, com a data da decisão.' },
+   substituida: { titulo: 'Nenhuma entrega substituída', descricao: 'Quando um professor corrigir o gabarito e aprovar a nova correção, a anterior aparece aqui como substituída, com a data da decisão.' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › correcao-e-atencao 1.0
-     gabarito: { ler: 'turma_vinculada', corrigir: 'turma_vinculada' },
+     gabarito: { ler: 'turma_vinculada', corrigir: 'unidade' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › correcao-e-atencao 1.0
-     contestacao: { ler: 'turma_vinculada', recusar: 'turma_vinculada' },
+     contestacao: { ler: 'turma_vinculada', recusar: 'unidade' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › correcao-e-atencao 1.0
-     minha_atividade: { listar: 'proprio', ler_prova: 'proprio', responder: 'proprio', enviar: 'proprio', ler_diagnostico: 'proprio', comecar: 'proprio', ler_tempo: 'proprio', registrar_saida: 'proprio', contestar: 'proprio' },
+     minha_atividade: { listar: 'proprio', ler_prova: 'proprio', responder: 'proprio', enviar: 'proprio', ler_diagnostico: 'proprio', comecar: 'proprio', ler_tempo: 'proprio', registrar_saida: 'proprio', contestar: 'nunca' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › correcao-e-atencao 1.0
-     gabarito: { ler: 'nunca', corrigir: 'nunca' },
+     gabarito: { ler: 'nunca', corrigir: 'unidade' },
      contestacao: { ler: 'nunca', recusar: 'nunca' },
      desempenho_da_turma: { ler: 'nominal_auditado' },
      tutor: { enviar_mensagem: 'nunca', ler_conversa: 'nunca', ler_memoria: 'nunca' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › correcao-e-atencao 1.0
-     gabarito: { ler: 'nunca', corrigir: 'nunca' },
+     gabarito: { ler: 'nunca', corrigir: 'proprio' },
      contestacao: { ler: 'nunca', recusar: 'nunca' },
      desempenho_da_turma: { ler: 'nunca' },
      tutor: { enviar_mensagem: 'proprio', ler_conversa: 'proprio', ler_memoria: 'proprio' },
```

```mutacao
arquivo: packages/core/src/error/domain.exception.ts
teste: packages/core/src/error/domain.exception.test.ts › correcao-e-atencao 1.0
-   JA_CONTESTADA: 409,
+   JA_CONTESTADA: 422,
```

```mutacao
arquivo: packages/core/src/error/domain.exception.ts
teste: packages/core/src/error/domain.exception.test.ts › correcao-e-atencao 1.0
-   CONTESTACAO_JA_DECIDIDA: 409,
+   CONTESTACAO_JA_DECIDIDA: 422,
```

```mutacao
arquivo: packages/core/src/error/domain.exception.ts
teste: packages/core/src/error/domain.exception.test.ts › correcao-e-atencao 1.0
-   GABARITO_JA_E_ESTE: 409,
+   GABARITO_JA_E_ESTE: 422,
```

Termos e linhas sem bloco, com o motivo (a crase é o termo que o `--faltando` lista):

- `tabela !== 'correcao'` e `!('situacao' in linha)` (`semNulosDaCorrecao`, `leitura-do-titular.ts`): termos que já existiam; a linha só ganhou o operando `substituida_por_nova_correcao`, que tem bloco. Os dois são guardas que se cobrem: só a leitura da `correcao` devolve a chave `situacao`, então tirar um deles não muda resultado nenhum (mutante equivalente), e o caso `o lote pendente ou rejeitado sai só como estado` prova a função inteira.
- `"contestacao_de_questao"."justificativa" is null or`, primeiro termo do check `contestacao_de_questao_justificativa_preenchida` (e o mesmo termo no schema): um check que dá `NULL` passa no Postgres, e `char_length(NULL) between 8 and 500` dá `NULL`, então o termo é redundante e tirá-lo não muda resultado (mutante equivalente). Fica porque é o texto da §3 e o do schema.
- As duas FKs simples `*_escola_id_escola_id_fk` (`gabarito_corrigido` e `contestacao_de_questao`): são as que o `drizzle-kit` gera para toda coluna `references(() => escola.id)`; as FKs compostas já exigem a escola, e o Postgres não distingue qual FK reporta primeiro.
- A `UNIQUE("escola_id","ano_letivo_id","id")` de `gabarito_corrigido`: é o alvo da FK `contestacao_de_questao_gabarito_corrigido_fk`; sem ela a migration nem cria a FK (erro de carga, não vermelho de caso).
- `SET LOCAL lock_timeout = '5s'`, a ordem `NOT VALID` e `VALIDATE`, e `DROP CONSTRAINT "entrega_estado_valido"`: convenção da 0068, conferida pelo `infra-guardian` pelo texto; o `VALIDATE` tem bloco (os três) e tirar o `DROP` faz a migration não carregar (a constraint com o mesmo nome já existe), que é erro de carga. O `NOT VALID` não tem bloco porque o `VALIDATE` seguinte o desfaz: o estado final do banco é o mesmo.
- `t.escola_id = ${escolaId}` nas duas leituras novas do titular (`contestacao_de_questao`, `gabarito_corrigido`): o titular é um uuid de uma escola só, então o resultado é o mesmo sem o termo; é a cláusula de escopo da regra 10, conferida pelo `tenancy-guardian` e igual à das outras leituras do arquivo (a escola B com linhas do mesmo formato está nos casos de `arquivo-do-titular.int.test.ts` do aluno e do professor, que não deixam id de outra escola entrar).
- `substituida: resumoDoEstadoQueryOptions('substituida')` (`api/governanca.ts`) e a chave `substituida` dos três `Record<EstadoDeEntrega, …>` da web (`SELO_DA_ENTREGA`, `FAMILIA_DA_ENTREGA` têm bloco; `VAZIO_DO_FILTRO` também): quem garante a chave é o tipo (`satisfies Record<EstadoDeEntrega, unknown>`), e o `npm run typecheck` do portão fica vermelho sem ela; não há caso de execução que a alcance, porque a tela de filtro por estado não oferece "Substituída" nesta tarefa.
- `.default('aberta')` no schema do Drizzle (`contestacao-de-questao.ts`): o `insert` do Drizzle omite a coluna e o padrão que vale é o do banco, que tem bloco na migration (`DEFAULT 'aberta'`).
- Os campos novos dos contratos em `packages/shared` que são `optional()` (`gabaritoDesatualizado`, `recorrecao`, `explicacao`, `gabaritoCorrigidoEm`, `contestacao`, `quaseTodosAcertaram`): o `.optional()` é o que mantém a resposta de antes da F6d lendo-se, e tem caso nos dois lados (com e sem o campo) em `correcao-e-atencao.test.ts`; tirar o `.optional()` quebra o produtor existente, que o `npm run typecheck` do portão pega, e `quaseTodosAcertaram` e `explicacao` têm o caso de unidade dos dois lados.
- `classificacao.ts` e `leitura-do-titular.ts`: as linhas das duas tabelas novas têm bloco (a categoria, a ligação, o prazo, a lista `colunas` e `fora`); as leituras de `correcao` têm um bloco por coluna do `case`.
- Os cinco `gabaritoEfetivo`, `correcoesDoGabarito`, `gabaritoDesatualizado`, `contestacoesAbertas` e `recorrecao` de `ArtefatoResponse`, `AtividadeAplicada` e `CorrecaoDoLoteResponse`: ninguém os preenche nesta tarefa (4.0, 5.0, 8.0 e 9.0), e o contrato só diz o limite; os limites têm bloco (`artefato.ts`, `correcao.ts`, `atividade-aplicada.ts`).

A ordem da rodada 1 (`.processo/ordens/1_task-r1.md`), cláusula por cláusula:

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › o lote substituida só existe com o registro da validação
- PERFORM 1 FROM "entrega" e WHERE e."escola_id" = NEW."escola_id" AND e."id" = NEW."id" AND e."tipo" = 'lote_de_correcao' AND e."estado" in ('aprovada', 'substituida');
+ PERFORM 1 FROM "entrega" e WHERE e."escola_id" = NEW."escola_id" AND e."id" = NEW."id" AND e."tipo" = 'lote_de_correcao' AND e."estado" = 'aprovada';
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › o lote substituida só existe com o registro da validação
-   DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW."tipo" = 'lote_de_correcao' AND NEW."estado" in ('aprovada', 'substituida'))
+   DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW."tipo" = 'lote_de_correcao' AND NEW."estado" = 'aprovada')
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › o artefato é da escola e do ano da linha
- ALTER TABLE "gabarito_corrigido" ADD CONSTRAINT "gabarito_corrigido_artefato_do_ano_da_escola_fk" FOREIGN KEY ("escola_id","ano_letivo_id","artefato_id") REFERENCES "public"."artefato"("escola_id","ano_letivo_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
+ ALTER TABLE "gabarito_corrigido" ADD CONSTRAINT "gabarito_corrigido_artefato_do_ano_da_escola_fk" FOREIGN KEY ("escola_id","artefato_id") REFERENCES "public"."artefato"("escola_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › o lote substituído por uma correção nova é aprovado por um professor e marcado como substituído
falha: not.toMatch(/rejeitou/)
    case 'substituida':
-      return { estado: 'substituida', por: 'um professor', quando: item.decididaEm }
+      return { estado: 'rejeitada', por: 'Um professor', quando: item.decididaEm, motivo: '' }
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › o lote substituído por uma correção nova é aprovado por um professor e marcado como substituído
    case 'substituida':
-      return { estado: 'substituida', por: 'um professor', quando: item.decididaEm }
+      return { estado: 'aprovada', por: 'um professor', quando: item.decididaEm }
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › o lote substituído por uma correção nova diz quem aprovou
falha: not.toMatch(/rejeitou/)
    case 'substituida':
-      return { estado: 'substituida', por, quando: entrega.decididaEm }
+      return { estado: 'rejeitada', por, quando: entrega.decididaEm, motivo: entrega.justificativa ?? '' }
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › o lote substituído por uma correção nova diz quem aprovou
    case 'substituida':
-      return { estado: 'substituida', por, quando: entrega.decididaEm }
+      return { estado: 'aprovada', por, quando: entrega.decididaEm }
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › a aprovada e a rejeitada dizem "um professor" e a data, sem nome
    case 'aprovada':
-      return { estado: 'aprovada', por: 'um professor', quando: item.decididaEm }
+      return { estado: 'rejeitada', por: 'Um professor', quando: item.decididaEm, motivo: '' }
    case 'substituida':
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › a aprovada e a rejeitada dizem "um professor" e a data, sem nome
-      return { estado: 'rejeitada', por: 'Um professor', quando: item.decididaEm, motivo: '' }
+      return { estado: 'aprovada', por: 'um professor', quando: item.decididaEm }
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › aprovada diz quem aprovou e quando
    case 'aprovada':
-      return { estado: 'aprovada', por, quando: entrega.decididaEm }
+      return { estado: 'rejeitada', por, quando: entrega.decididaEm, motivo: '' }
    case 'substituida':
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › rejeitada diz quem rejeitou, quando e o motivo
-      return { estado: 'rejeitada', por, quando: entrega.decididaEm, motivo: entrega.justificativa ?? '' }
+      return { estado: 'aprovada', por, quando: entrega.decididaEm }
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › a aprovada e a rejeitada dizem "um professor" e a data, sem nome
      return { estado: 'substituida', por: 'um professor', quando: item.decididaEm }
-    case 'rejeitada':
      return { estado: 'rejeitada', por: 'Um professor', quando: item.decididaEm, motivo: '' }
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › rejeitada diz quem rejeitou, quando e o motivo
      return { estado: 'substituida', por, quando: entrega.decididaEm }
-    case 'rejeitada':
      return { estado: 'rejeitada', por, quando: entrega.decididaEm, motivo: entrega.justificativa ?? '' }
```

```mutacao
arquivo: apps/web/src/components/ui/ai/approval.ts
teste: apps/web/src/components/ui/ai/approval.test.ts › a substituída diz quem aprovou, quando, e que foi substituída
falha: not.toMatch(/rejeitou/)
    case 'substituida':
-      return `${verbo} ${aprovacao.por} · ${quando} · substituída por nova correção`
+      return `${aprovacao.por} rejeitou · ${quando}`
```

```mutacao
arquivo: apps/web/src/components/ui/ai/approval.ts
teste: apps/web/src/components/ui/ai/approval.test.ts › a substituída diz quem aprovou, quando, e que foi substituída
    case 'substituida':
-      return `${verbo} ${aprovacao.por} · ${quando} · substituída por nova correção`
+      return `${verbo} ${aprovacao.por} · ${quando}`
```

```mutacao
arquivo: apps/web/src/components/ui/ai/approval.ts
teste: apps/web/src/components/ui/ai/approval.test.ts › a aprovada diz quem aprovou e quando
    case 'aprovada':
-      return `${verbo} ${aprovacao.por} · ${quando}`
+      return `${aprovacao.por} rejeitou · ${quando}`
    case 'substituida':
```

```mutacao
arquivo: apps/web/src/components/ui/ai/approval.ts
teste: apps/web/src/components/ui/ai/approval.test.ts › a rejeitada diz quem rejeitou e quando
    case 'rejeitada':
-      return `${aprovacao.por} rejeitou · ${quando}`
+      return `${verbo} ${aprovacao.por} · ${quando}`
```

```mutacao
arquivo: apps/web/src/components/ui/ai/ApprovalLine.tsx
teste: apps/web/src/components/ui/ai/Message.test.tsx › a aprovação do lote substituído diz que foi substituída, em família `info`
-const FAMILIA_DA_DECIDIDA: Readonly<Record<Exclude<Aprovacao['estado'], 'pendente'>, StatusFamily>> = { aprovada: 'ok', rejeitada: 'erro', substituida: 'info' }
+const FAMILIA_DA_DECIDIDA: Readonly<Record<Exclude<Aprovacao['estado'], 'pendente'>, StatusFamily>> = { aprovada: 'ok', rejeitada: 'erro', substituida: 'erro' }
```

```mutacao
arquivo: apps/web/src/components/ui/ai/ApprovalLine.tsx
teste: apps/web/src/components/ui/ai/Message.test.tsx › cada situação da aprovação tem a sua família
-const FAMILIA_DA_DECIDIDA: Readonly<Record<Exclude<Aprovacao['estado'], 'pendente'>, StatusFamily>> = { aprovada: 'ok', rejeitada: 'erro', substituida: 'info' }
+const FAMILIA_DA_DECIDIDA: Readonly<Record<Exclude<Aprovacao['estado'], 'pendente'>, StatusFamily>> = { aprovada: 'info', rejeitada: 'erro', substituida: 'info' }
```

```mutacao
arquivo: apps/web/src/components/ui/ai/ApprovalLine.tsx
teste: apps/web/src/components/ui/ai/Message.test.tsx › cada situação da aprovação tem a sua família
-const FAMILIA_DA_DECIDIDA: Readonly<Record<Exclude<Aprovacao['estado'], 'pendente'>, StatusFamily>> = { aprovada: 'ok', rejeitada: 'erro', substituida: 'info' }
+const FAMILIA_DA_DECIDIDA: Readonly<Record<Exclude<Aprovacao['estado'], 'pendente'>, StatusFamily>> = { aprovada: 'ok', rejeitada: 'info', substituida: 'info' }
```

```mutacao
arquivo: apps/web/src/components/ui/ai/ApprovalLine.tsx
teste: apps/web/src/components/ui/ai/Message.test.tsx › cada situação da aprovação tem a sua família
-      {aprovacao.estado === 'pendente' ? <StatusBadge familia="pendente">{texto}</StatusBadge> : <StatusBadge familia={FAMILIA_DA_DECIDIDA[aprovacao.estado]}>{texto}</StatusBadge>}
+      {aprovacao.estado === 'pendente' ? <StatusBadge familia="info">{texto}</StatusBadge> : <StatusBadge familia={FAMILIA_DA_DECIDIDA[aprovacao.estado]}>{texto}</StatusBadge>}
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › o lote substituida só existe com o registro da validação
 DROP TRIGGER "entrega_lote_aprovado_com_validacao" ON "entrega";--> statement-breakpoint
- CREATE OR REPLACE FUNCTION "exigir_validacao_do_lote_aprovado"() RETURNS trigger LANGUAGE plpgsql AS $$
+ CREATE OR REPLACE FUNCTION "exigir_validacao_do_lote_aprovado_outra"() RETURNS trigger LANGUAGE plpgsql AS $$
```

```mutacao
arquivo: packages/core/drizzle/0073_gabarito_corrigido.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › o lote substituida só existe com o registro da validação
- CREATE CONSTRAINT TRIGGER "entrega_lote_aprovado_com_validacao" AFTER INSERT OR UPDATE OF "estado" ON "entrega"
+ CREATE CONSTRAINT TRIGGER "entrega_lote_aprovado_com_validacao" AFTER INSERT ON "entrega"
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › a rejeitada sem justificativa não inventa motivo
falha: toBeUndefined()
- return { estado: 'rejeitada', por, quando: entrega.decididaEm, motivo: entrega.justificativa ?? '' }
+ return { estado: 'rejeitada', por, quando: entrega.decididaEm, motivo: entrega.justificativa ?? 'sem motivo' }
```

- `DROP TRIGGER "entrega_lote_aprovado_com_validacao" ON "entrega";--> statement-breakpoint` da 0073: tirá-lo faz o `CREATE CONSTRAINT TRIGGER` seguinte falhar com "já existe", e a migration não carrega (erro de carga, não vermelho de caso); quem o prova é o `mvp-tables.int.test.ts` (o inventário dos gatilhos, `adiado: true`) e o caso `o lote substituida só existe com o registro da validação`, que roda sobre o banco que a migration construiu: o gatilho recriado é o que recusa o `substituida`.
- O `CREATE OR REPLACE FUNCTION` da 0073 repete da 0023 a escola e o tipo (`e."escola_id" = NEW."escola_id"`, `e."tipo" = 'lote_de_correcao'`), o `IF NOT FOUND` e a mensagem da exceção: o `substituida` do caso novo é recusado por esse mesmo corpo, e o caso `o lote por aplicação` e o `mvp-tables.int.test.ts` (o aprovado sem a validação, no commit) provam o corpo pelo lado do `aprovada`.
- Os casos "de outra escola" do banco (`o substitui_id aponta um lote da mesma escola…` e `o artefato é da escola e do ano da linha`) não isolam o `escola_id` da FK sozinho: o id é um UUID que nenhuma outra escola repete, e a linha que errasse só a escola não existe. A prova do isolamento por escola é a do `arquivo-do-titular.int.test.ts › a contestação vai nas duas versões`, que agora semeia a escola B com as contestações e o gabarito dela, e a do `tenancy-guardian`; o caso novo de outro ano da mesma escola é o que isola o `ano_letivo_id`.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` 1ª | repository de gabarito (6.0 e 4.0) tira a escola do contexto e teste por API com id da escola B dando 404 igual ao inexistente | tarefa 6.0 (`GET/POST …/gabarito`), que nasce com o repository; esta tarefa não cria rota |
| `privacy-guardian` 1ª | auditar as rotas novas com a troca de id, e a coordenação e o colega com a resposta do inexistente | tarefas 6.0 e 8.0, onde as rotas nascem |
| `privacy-guardian` 1ª | a correção do gabarito é alteração de nota e precisa de auditoria por alvo, só com ids e alternativas | tarefa 6.0 (a ação de auditoria nasce com a rota) |
| `privacy-guardian` 1ª | `aprovacaoDoItem` cai em "rejeitada" | já é o item 1 da ordem da rodada 1, aplicado |
| `infra-guardian` 1ª | `correcao-de-objetiva.repository.ts:148-149`: o comentário cita o índice `entrega_um_lote_por_aplicacao`, que sai na 0073 | tarefa 5.0, que reescreve a aprovação nesse repository; arquivo fora desta tarefa |
| `infra-guardian` 1ª | a escrita do gabarito na 4.0 trava o artefato (`select … for update`) e tem teste de concorrência | tarefa 4.0 |
| `infra-guardian` 1ª | índice parcial `(escola_id, substitui_id) where substitui_id is not null` se o expurgo um dia apagar `entrega` | `TODO.md`: nada apaga `entrega` hoje, e o índice vale só se isso mudar |
| `infra-guardian` 1ª | o deploy da 0073 sai fora do horário letivo, por causa da trava exclusiva em `entrega` | `docs/runbook.md` / nota de deploy da spec, na tarefa de fechamento da spec; não muda a migration |
| `revisor-geral` 1ª | `correcoesDoGabarito` com teto que deriva de versões, e `.max()` ausente em `correcoes`, `aplicacoes`, `abertasDeOutrasTurmas` | tarefas 4.0 e 6.0, que preenchem os campos: mudam o contrato, e esta tarefa só diz o limite |
| `revisor-geral` 1ª, `conformidade-reviewer` 1ª | `AtividadesDaTurma.tsx:40` e `Aprovar.tsx:341` caem em "rejeitada" em qualquer estado que não seja `pendente` ou `aprovada` | tarefa 2.0 (o `loteDaTela` torna `substituida` inalcançável nessas telas); arquivos que a 1.0 não toca |
| `frontend-reviewer` 1ª | `estadoDoEndereco` aceita `?estado=substituida` sem opção marcada, e `VAZIO_DO_FILTRO.substituida` sem alcance | tarefa 2.0, que decide se `substituida` entra no filtro |
| `test-engineer` 2ª | casos de concorrência com `Promise.all` (duplo clique em aprovar, dois POST de contestação, duas correções) | tarefas 4.0, 5.0 e 6.0, onde os serviços nascem; aqui só há restrição de banco |
| `test-engineer` 2ª | o banco aceita coordenação como `corrigido_por` e `decidida_por`, a matriz não | tarefas 4.0 e 6.0 provam na rota a resposta igual à do inexistente |
| `conformidade-reviewer` 1ª | `substitui_id` só aponta lote `aprovada` | tarefa 5.0 (`where estado = 'aprovada'` da Tech Spec) |
| `revisor-geral` 2ª | `textos-da-governanca.ts:71` (`estadoDoEndereco`) aceita `?estado=substituida` sem opção marcada | já na tabela da rodada 1: tarefa 2.0 |
| `revisor-geral` 2ª | o comentário "(regra 70, item 6)" repetido nas duas funções | só vale se o item 1 criar a variante em `approval.ts`: então o comentário vai para o tipo `Aprovacao` |
| `test-engineer` 3ª | `arquivo-do-titular.int.test.ts` (`a contestação vai nas duas versões`): o `not.toContain` da escola B não tem controle positivo | `TODO.md`: o caso não deixa passar vazamento, só não prova que a semente existe |
| `test-engineer` 3ª | a 0073 repete o corpo da função da 0023; se a 0023 mudar, a cópia diverge sem teste | `TODO.md`: a 0023 não é tocada pela spec |
| `test-engineer` 3ª | `Promise.all` nos casos de concorrência (contestação, aprovar o recorrigido, correção do gabarito) | tarefas 4.0, 5.0 e 6.0, como na rodada 1 |
| `tenancy-guardian` 2ª | o texto de `1_task.md:1269` diz que o caso do titular é a prova do isolamento por escola, e ele só prova o outro titular | o teste por API com id da escola B (404 igual ao inexistente) é da 6.0, já na tabela da rodada 1; o texto se acerta na revisão da 6.0 |
| `frontend-reviewer` 2ª | a coordenação não distingue a substituída da aprovada: selo próprio e item no filtro | Validador (decide); se o item 1 criar a variante, o selo nasce aqui e o filtro fica para a 2.0 |
| `conformidade-reviewer` 2ª, `privacy-guardian` 2ª | `AtividadesDaTurma.tsx:40` e `Aprovar.tsx:341` caem em "rejeitada" | tarefa 2.0 (`loteDaTela`), com teste igual ao desta tarefa |
| `infra-guardian` 2ª | nota de deploy da 0073 fora do horário letivo; teste de duplo clique do recorrigido na 5.0 | tarefa de fechamento da spec e tarefa 5.0, como na rodada 1 |
| `revisor-geral` 3ª, `test-engineer` 3ª e 4ª | o laço `cada situação da aprovação tem a sua família` em `Message.test.tsx` lista três estados e deixa o `substituida` de fora | recusada: o caso separado `a aprovação do lote substituído diz que foi substituída, em família info…` já prova a família `info`; é só organização |
| `test-engineer` 4ª | nenhum teste renderiza a `Governanca.tsx` com um item `substituida` | tarefas 4.0 e 5.0, quando passarem a gravar o estado: um caso de tela |
| `conformidade-reviewer` 3ª, `revisor-geral` 3ª | concordância na Governança: "Aprovado por um professor · … · substituída por nova correção" (masculino e feminino na mesma linha); o verbo muda de gênero entre as duas telas | `TODO.md`: o verbo é o de sempre de cada tela (`VERBO_DA_APROVACAO` e `VERBO_DA_ENTREGA`); a frase da substituída pede um acerto de texto que o Arquiteto decide junto de `docs/interface.md` |
| `conformidade-reviewer` 3ª, `privacy-guardian` 3ª, `frontend-reviewer` 3ª | a vitrine ganhar um lote `substituida` na escola cheia, para o selo `info` e o "um professor" aparecerem na foto | tarefa 5.0, que é quem grava `substituida` |
| `frontend-reviewer` 3ª | o filtro "Estado" da Governança não tem item para os substituídos | tarefa 2.0 decide (já na tabela da rodada 1) |
| `frontend-reviewer` 3ª, `infra-guardian` 3ª, `test-engineer` 4ª, `revisor-geral` 3ª | `AtividadesDaTurma.tsx:40` e `Aprovar.tsx:341` ainda tratam `substituida` como rejeitada | tarefa 2.0 (`loteDaTela`), com teste do `estadoDaAtividade`; já na tabela da rodada 1 |
| `tenancy-guardian` 3ª | o caso de `substituida` em `textos-da-governanca.test.ts` não tem `not.toMatch` do nome de quem decidiu | tarefa 2.0, que toca `textos-da-governanca.ts` e o seu teste; hoje a função devolve `por: 'um professor'` fixo |
| `test-engineer` 3ª | o `not.toContain` da escola B no arquivo do titular sem controle positivo; a cópia da função da 0023 na 0073 sem teste de divergência | `TODO.md` (já na tabela da rodada 2) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-01 14:57:47 | 2026-12-01 15:02:00 | `test-engineer` | 1 | SEM VEREDITO | a1ea32c7722adad80 |
| 2026-12-01 19:47:53 | 2026-12-01 19:49:07 | `tenancy-guardian` | 1 | APROVADO | a2c9065f33abadef0 |
| 2026-12-01 19:48:19 | 2026-12-01 19:49:10 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | a33192f7fd6dc74e5 |
| 2026-12-01 19:48:00 | 2026-12-01 19:49:33 | `privacy-guardian` | 1 | APROVADO | af172ad7b6c0b7444 |
| 2026-12-01 19:48:06 | 2026-12-01 19:49:39 | `infra-guardian` | 1 | APROVADO | a6258d610d4c2a062 |
| 2026-12-01 19:47:46 | 2026-12-01 19:49:40 | `revisor-geral` | 1 | REPROVADO | afd18a58e52ab20c0 |
| 2026-12-01 19:47:40 | 2026-12-01 19:50:16 | `test-engineer` | 2 | REPROVADO | ae2f70662231cbbda |
| 2026-12-01 19:48:13 | 2026-12-01 19:50:17 | `conformidade-reviewer` | 1 | REPROVADO | ab11f32b66d0ad5bb |
| 2026-12-01 20:23:26 | 2026-12-01 20:24:17 | `test-engineer` | 3 | APROVADO | a0a5c82f3d1cb2366 |
| 2026-12-01 20:24:01 | 2026-12-01 20:24:34 | `frontend-reviewer` | 2 | APROVADO | a9c2bfe5b4d66aeec |
| 2026-12-01 20:23:49 | 2026-12-01 20:24:35 | `conformidade-reviewer` | 2 | APROVADO | a197c64916296ede8 |
| 2026-12-01 20:24:11 | 2026-12-01 20:24:38 | `tenancy-guardian` | 2 | APROVADO | af18f6edcbdba1c73 |
| 2026-12-01 20:23:38 | 2026-12-01 20:24:42 | `revisor-geral` | 2 | REPROVADO | ad6c186e3dd7cfd6e |
| 2026-12-01 20:24:21 | 2026-12-01 20:24:58 | `privacy-guardian` | 2 | APROVADO | ab4762c327dcf2169 |
| 2026-12-01 20:24:31 | 2026-12-01 20:25:06 | `infra-guardian` | 2 | APROVADO | a2515bd5492f54d55 |
| 2026-12-01 20:57:57 | 2026-12-01 20:58:27 | `frontend-reviewer` | 3 | APROVADO | addc0a0c62c91f44c |
| 2026-12-01 20:57:47 | 2026-12-01 20:58:28 | `revisor-geral` | 3 | APROVADO | a02dd1b762da449e0 |
| 2026-12-01 20:58:07 | 2026-12-01 20:58:36 | `conformidade-reviewer` | 3 | APROVADO | a1452bb86ac4ec49e |
| 2026-12-01 20:58:28 | 2026-12-01 20:58:45 | `tenancy-guardian` | 3 | APROVADO | a2f5352fa0acf637a |
| 2026-12-01 20:58:18 | 2026-12-01 20:58:59 | `test-engineer` | 4 | APROVADO | abbd34f673b4e4860 |
| 2026-12-01 20:58:37 | 2026-12-01 20:59:01 | `privacy-guardian` | 3 | APROVADO | a95f7459ad12df725 |
| 2026-12-01 20:58:48 | 2026-12-01 20:59:02 | `infra-guardian` | 3 | APROVADO | a720834db69f29313 |
