# Tarefa 1.0 — A regra da D88, o piso de 3 e a permissão, em código puro

**Funcionalidade:** atencao-na-turma · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Os contratos das três rotas, a regra da D88 (`abaixoDaMetade`, `atividadesDevidas`), o piso de 3 (`pisoDeTres`) e o
recurso `atencao_na_turma` na matriz passam a existir, testados, para a API e a tela usarem.

## Contexto necessário

- `techspec.md` §1 (a atividade como unidade), §2, §4 (contratos, contagem projetada), §5 passos 2 e 3, §7b
- `prd.md` RF1, RF4, RF5 e §7 (bordas 1 e 4)
- `cenarios.md` §1 (as linhas de unidade), §2 (a matriz)
- `.claude/rules/10` (item 8), `20` (item 4), `70` (itens 2 e 7), `60` (item 11)
- `packages/shared/src/atividade/desempenho.ts`: o contrato vizinho, para o estilo (`strict`, contagens)
- `packages/shared/src/permissao/matriz.ts`: `desempenho_da_turma` (linha ~185 e os blocos por papel)

## Subtarefas

- [ ] 1.1 — `packages/shared/src/atividade/atencao.ts`: `MINIMO_DE_ATIVIDADES_NA_HABILIDADE` (2),
  `MINIMO_DE_QUESTOES_NA_HABILIDADE` (4), `PISO_DA_TELA_PROJETADA` (3); `pisoDeTres(n)` (0 → 0; 1 e 2 → `'menos_de_3'`;
  ≥ 3 → n); `contagemProjetadaSchema`; os schemas das três rotas da §4, `.strict()`, com `truncada`. Exportar no
  `packages/shared/src/index.ts`
- [ ] 1.2 — `matriz.ts`: recurso `atencao_na_turma`, ações `ler`, `ler_ficha`, `ler_evolucao`; professor
  `turma_vinculada`; coordenador, rede e aluno `nunca`
- [ ] 1.3 — `packages/core/src/atividade/atencao.ts`: `abaixoDaMetade` (§5.2: por aluno e habilidade **com código**,
  `atividades ≥ 2`, `total ≥ 4`, `acertos × 2 < total`) e `atividadesDevidas` (§5.3: a atividade é devida quando alguma
  aplicação dela **fora das segundas chamadas** foi aplicada em ou depois de `desde` e nenhuma delas está aberta).
  Recebem dados, não leem banco. Exportar no `packages/core/src/index.ts`
- [ ] 1.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/shared/src/atividade/atencao.ts` | novo |
| `packages/shared/src/atividade/atencao.test.ts` | novo |
| `packages/shared/src/index.ts` | alterado |
| `packages/shared/src/permissao/matriz.ts` | alterado |
| `packages/shared/src/permissao/matriz.test.ts` | alterado |
| `packages/core/src/atividade/atencao.ts` | novo |
| `packages/core/src/atividade/atencao.test.ts` | novo |
| `packages/core/src/index.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `abaixoDaMetade`: 3 de 8 em 2 atividades | unidade | entra | 2 atividades, não 1 | |
| 3 de 8 em **1** atividade | unidade | não entra | mata `atividades ≥ 1` | |
| 1 de 3 em 2 (3 questões) | unidade | não entra | mata `total ≥ 3` | |
| 2 de 4 em 2 | unidade | não entra (exatamente a metade) | mata `<=` | |
| 1 de 4 em 2 | unidade | entra | o lado de dentro da fronteira | |
| 0 de 6 em 3, código nulo | unidade | não vira motivo | mata tirar o filtro do nulo | |
| `atividadesDevidas`: aplicada no mesmo instante de `desde` | unidade | devida (borda 4) | mata `>` no lugar de `>=` | |
| aplicada antes de `desde` | unidade | não devida | | |
| original encerrada e adaptada aberta | unidade | não devida | mata ignorar a adaptada aberta | |
| original encerrada e segunda chamada aberta | unidade | devida (borda 1) | mata contar a segunda chamada como aberta | |
| segunda chamada aplicada depois de `desde`, original antes | unidade | não devida | mata contar a data da segunda chamada | |
| `pisoDeTres` 0, 1, 2, 3 | unidade | 0, `menos_de_3`, `menos_de_3`, 3 | mata `< 2` | |
| `contagemProjetadaSchema` com 1 e com 2 | unidade | recusa | mata `z.number()` sem piso | |
| schema de `/evolucao` com `alunoId` ou `nome` | unidade | recusa (`strict`) | mata tirar o `.strict()` | |
| schema da ficha com `media` | unidade | recusa | | |
| schema de `/atencao` com `posicao`, `media` ou `cor` | unidade | recusa | | |
| matriz: as nove células `nunca` (coordenador, rede, aluno × três ações) e as três `turma_vinculada` | unidade | a permissão | mata `nominal_auditado` à coordenação ou `agregado` à rede | |

## Como testar

- Função pura: copie `packages/core/src/atividade/situacao-da-contestacao.test.ts` (casos em tabela).
- Matriz: `packages/shared/src/permissao/matriz.test.ts`, os casos de `desempenho_da_turma`; acrescente as nove células,
  uma asserção por célula.
- Comando: `npx vitest run --project unidade packages/core/src/atividade/atencao.test.ts packages/shared/src/atividade/atencao.test.ts packages/shared/src/permissao/matriz.test.ts`.
- Armadilha (retro da F6d, causa 1): o `estado` da aplicação é uma união; decida por `switch` sem `default`, não por
  `!== 'aberta'`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

Banco e rotas (3.0 a 7.0); `envioDaTentativa` (2.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
