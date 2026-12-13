# Tarefa 1.0 — Os contratos da F6f e o banco que recusa aprovar o papel com discursiva sem lançamento

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

Os contratos da Tech Spec §3 e §4 existem em `packages/shared`, os leitores de hoje aceitam o formato novo, e a 0077 faz o banco recusar validar um lote no papel com discursiva sem lançamento.

## Contexto necessário

- `techspec.md` §3 (menos a 0078), §4, §7c ("Migration e volta")
- `prd.md` RF1, RF2, RF3, RF5, §7
- `cenarios.md` §1 (as linhas de esquema; RF5, o insert em `validacao_do_lote`), §2 ("parâmetros da atividade"), §3 ("Gatilho × descarte")
- `.claude/rules/10`, `70` (itens 1 e 2a), `80`
- Código: `packages/core/drizzle/0075_discursiva_e_redacao.sql` (o gatilho, linhas 95–109); `packages/shared/src/permissao/matriz.ts` (o bloco da prova no papel)

## Subtarefas

- [ ] 1.1 — Os esquemas da §3: `citacao?`, `discursivas` e o peso, a união da proposta, `parametrosDaRubricaSchema`, `marcas: []`, todos estritos
- [ ] 1.2 — Os contratos da §4: o `GET` e o `PUT` do lançamento, `discursivas?` nas folhas, `texto` nulo no `meu-diagnostico`, `JULGAMENTO_DE_TEXTO_DE_ALUNO`
- [ ] 1.3 — A matriz: `discursivas.pdf` em `imprimir`, o `GET` do lançamento em `ver_folhas`, o `PUT` em `lancar`, a rota da rubrica
- [ ] 1.4 — Os leitores de hoje compilam e leem o dado novo (a proposta `rubrica`, a `citacao`), sem mudar o que mostram
- [ ] 1.5 — Migration `0077` e `docs/modelo-de-dados.md`
- [ ] 1.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/shared/src/assistente/conteudo.ts` | alterado |
| `packages/shared/src/assistente/conversa.ts` | alterado |
| `packages/shared/src/assistente/rubrica.ts` | novo |
| `packages/shared/src/assistente/assistente.test.ts` | alterado |
| `packages/shared/src/assistente/discursiva.test.ts` | alterado |
| `packages/shared/src/atividade/prova-no-papel.ts` | alterado |
| `packages/shared/src/atividade/prova.ts` | alterado |
| `packages/shared/src/errors/error-code.ts` | alterado |
| `packages/shared/src/errors/messages.ts` | alterado |
| `packages/shared/src/permissao/matriz.ts` | alterado |
| `packages/shared/src/permissao/matriz.expectativa.ts` | alterado |
| `packages/shared/src/index.ts` | alterado |
| `packages/core/drizzle/0077_discursiva_no_papel.sql` | novo |
| `packages/core/drizzle/meta/_journal.json` | alterado |
| `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts` | alterado |
| `docs/modelo-de-dados.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF1 "O peso" | unidade | `quantidade + 5 × discursivas ≤ 20`, o problema em `quantidade` | 5+3 passa, 6+3 recusa, 15+1 passa | |
| §1 RF1 "A `quantidade` ausente conta o padrão 5" | unidade | o padrão entra na conta; `discursivas` ausente vale 0 | `{ discursivas: 4 }`: `too_big` em `['discursivas']`, código e caminho afirmados | |
| §1 RF2 "Redação sem gênero…" | unidade | os `refine` da rubrica | discursiva sem gênero passa; 3 nomes e `niveis: 4` recusa | |
| §2 "parâmetros da atividade" | unidade | `escolaId` e `anoLetivoId` recusados nos três esquemas | sem o campo, passa | |
| a união da proposta | unidade | a `rubrica` leva só `turmaId` e `disciplinaId` | a `rubrica` com `enunciado` recusa; a geradora com `discursivas` passa | |
| os contratos | unidade | `texto: null` no `meu-diagnostico`; `niveis: null` no `PUT` | ausente difere de `null` | |
| §1 RF5 "Uma discursiva sem lançamento", no banco | integração, insert direto | o ramo `papel_foto` recusa a validação | mista q=3, d=2 com a **5** faltando; com ela lançada, passa | |
| borda: redação e quem faltou | integração | q=0, d=1 bloqueia; sem `correcao`, não bloqueia | a versão noutra aplicação não conta | |
| regressão do ramo online | integração | a 0075 segue recusando a pendência online | a mesma pendência no modo online | |
| §3 "Gatilho × descarte" | integração, `esperarNaTrava` | o `FOR SHARE` do ramo | o descarte espera e é recusado, as duas transações abertas | |
| matriz | unidade | as rotas novas só do professor da turma | coordenação, rede e aluno negados | |

Sem log novo nem saída de modelo.

## Como testar

- Esquemas: `packages/shared/src/assistente/assistente.test.ts` (o estrito, linha 112) e `discursiva.test.ts`.
- Gatilho: `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › … uma discursiva pendente…` (149), com a aplicação no papel montada por `apps/api/test/atividade.fixture.ts` e insert direto (o papel com discursiva só aplica na 5.0).
- Corrida: `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`), sem `for share` no padrão.
- Comando: `npx vitest run packages/shared/src/` e `npx vitest run --project integracao apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts`.
- Armadilha: valor novo na união muda quem decide por exclusão (`grep -rn "\.ferramenta ==="`).

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

As rotas e os comandos (2.0 a 10.0): aqui só os contratos e a matriz. A 0078 é da 3.0.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
