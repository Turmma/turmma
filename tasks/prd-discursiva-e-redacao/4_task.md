# Tarefa 4.0 — Aplicar com rubrica e correção cega, e a prova traz as discursivas

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 2.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`
**Porte:** pequeno

## Objetivo

O professor aplica online uma atividade com discursiva escolhendo se o aluno lê a rubrica e se a correção é cega (os dois
ligados por padrão); a segunda chamada herda as duas escolhas, com semente própria; o papel com discursiva é recusado; e
`GET :id/prova` traz as discursivas, sem a rubrica quando escondida, com o texto já salvo.

## Contexto necessário

- `techspec.md` §3 (`atividade_aplicada`: as colunas e "nunca sai da API"), §4 (linhas do `POST /v1/atividades-aplicadas` e do
  `GET …/prova`), §5.2, §7 ("DTO de saída")
- `prd.md` RF7, RF13 (o padrão), RF10 (a prova não oferece o Tutor na discursiva: a resposta não marca a discursiva como
  questão do Tutor)
- `cenarios.md` §1 (RF7 nas três linhas, a segunda chamada, a linha RF13 "`semente_da_cega` não aparece"), §2 (`prova`)
- `.claude/rules/10`, `20` (item 4)
- Código: `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts` (o `aplicar`, 94–121, e o ramo do papel);
  `segunda-chamada.service.ts` (o que a segunda chamada copia da original); `minha-atividade.service.ts:182` (`prova`)

## Subtarefas

- [ ] 4.1 — `aplicar` grava `mostrar_rubrica` e `correcao_cega` (padrão `true` no contrato da 2.0); sem discursiva, os dois ficam
  no padrão e não mudam nada
- [ ] 4.2 — `modo = 'papel_foto'` com discursiva: `MODO_INVALIDO`, sem nada gravado (até a F6f)
- [ ] 4.3 — A segunda chamada copia `mostrar_rubrica` e `correcao_cega` da original; a semente nasce do default (outra)
- [ ] 4.4 — `GET :id/prova`: `discursivas` com número, formato, enunciado, gênero, motivador, limite, a rubrica só com
  `mostrar_rubrica`, e o `texto` e a `sequencia` salvos do aluno da sessão; a habilidade não sai (como na objetiva); nunca a
  semente
- [ ] 4.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts` | alterado |
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts` | alterado |
| `apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts` | alterado |
| `apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `mostrarRubrica` falso | integração | `prova` sem `rubrica` | verdadeiro traz | |
| aplicar sem as duas chaves | integração | os dois `true`: a prova traz a rubrica, a coluna `correcao_cega` é `true` | `.default(false)` deixa vermelho | |
| segunda chamada de uma aplicação com a rubrica escondida e sem cega | integração | herda os dois | a semente é outra (lida no banco) | |
| papel com discursiva | integração | `MODO_INVALIDO`, sem aplicação nem folha | papel só com objetiva aplica | |
| texto salvo (inserido no banco) | integração | `prova` devolve texto e `sequencia` do aluno da sessão | o do colega da mesma aplicação não vem | |
| redação | integração | tema, gênero, motivador, limite de 5.000 | | |
| numeração: 3 objetivas e 2 discursivas, com "embaralhar questões" | integração | as objetivas trocam de ordem, as discursivas seguem 4 e 5 | embaralhar as discursivas junto deixa vermelho | |
| a semente | integração | não está no corpo de `prova`, do `aplicar` nem da listagem | | |
| a habilidade da discursiva | integração | não sai na prova | | |
| isolamento de `prova` (§2): escola B, ano anterior, outra turma, sem ano em curso, id malformado | integração | 404 igual | | |

## Como testar

- Aplicar e a prova: `apps/api/src/atividade/atividade.int.test.ts › a prova traz número, enunciado, alternativas… e nada do
  gabarito…` (139) e `› só atividade objetiva se aplica…` (92).
- Segunda chamada: `apps/api/src/atividade/segunda-chamada.int.test.ts › com o lote da original aprovado, a segunda chamada…`
  (314), e o `beforeAll` dele para montar a original encerrada.
- Numeração: `apps/api/src/atividade/embaralhamento.int.test.ts › sorteio fixo, dois alunos…` (127).
- Papel: `apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões…` (138), para o corpo do pedido.
- Isolamento: `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › escola sem ano letivo em curso…`
  (138).
- Montagem: `apps/api/test/atividade.fixture.ts` (`aplicarAtividade` com o `prova` extra, `alunosComSessao`).
- Comando: `npx vitest run --project integracao apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

Gravar o texto (5.0; o teste de ida e volta é de lá); os interruptores na tela (11.0); a prova do aluno na tela (12.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
