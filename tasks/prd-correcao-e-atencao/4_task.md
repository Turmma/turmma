# Tarefa 4.0 — "Corrigir de novo" recorrige o lote pelo gabarito efetivo

**Funcionalidade:** correcao-e-atencao · **Depende de:** 2.0, 3.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

Com um `gabarito_corrigido` na questão, o `encerrar` ("Corrigir de novo") recalcula o pendente no lugar, ou dá ao aprovado
um pendente com `substitui_id`; o aluno lê o aprovado, pelo gabarito gravado nele.

## Contexto necessário

- `techspec.md` §1, §5.2, §5.4, §5.7 (`gabaritoDoLote`, `gabaritoEfetivo`), §7c
- `prd.md` RF2, §7
- `packages/core/src/atividade/encerramento.ts` (`corrigirLote`; `:119`, o histórico) e
  `correcao-de-objetiva.repository.ts:114` (`historicoAprovado`)
- `apps/api/src/atividade/correcao/correcao.service.ts:182` (o histórico na abertura do destaque)
- `minha-atividade.service.ts` (lê o gabarito do artefato)
- O efetivo é por questão do artefato original: a adaptada lê o do `origem_id`

## Subtarefas

- [ ] 4.1 — `gabaritoEfetivo` e `gabaritoDoLote` (nulo, o do artefato); todo lote novo grava o `gabarito`
- [ ] 4.2 — `corrigirLote` pela §5.2: vigente no efetivo, nada; função suspensa, nada; pendente desatualizado travado,
  recalculado no lugar (aberturas perdidas, `substitui_id` mantido); aprovado desatualizado sem pendente ganha o
  substituto; o papel corrige pela numeração original
- [ ] 4.3 — `historicoAprovado` com `excetoAplicacao` e o corte do instante, no cálculo e na abertura do destaque
- [ ] 4.4 — `gabaritoDesatualizado` no `GET …/correcao` e na lista da turma; `meu-diagnostico` pelo `gabaritoDoLote`
- [ ] 4.5 — Testes; por SQL o `gabarito_corrigido` (rota na 6.0) e, no histórico, o `substituida` com o substituto `aprovada`

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/atividade/encerramento.ts`, `packages/core/src/atividade/encerramento.repository.ts` | alterado |
| `packages/core/src/atividade/correcao-de-objetiva.repository.ts` | alterado |
| `packages/core/src/atividade/gabarito.ts`, `packages/core/src/atividade/gabarito.repository.ts`, `packages/core/src/atividade/gabarito.test.ts` | novo |
| `packages/core/src/index.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.service.ts`, `apps/api/src/atividade/correcao/correcao.repository.ts` | alterado |
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` | alterado |
| `apps/api/src/atividade/correcao/recorrecao.int.test.ts`, `apps/api/test/atividade.fixture.ts` | novo, alterado |

## Testes que provam a regra

`cenarios.md` §1 RF2 (as linhas "Lote aprovado…", "Lote pendente…", "Prova no papel…", "O encerrar repetido…",
"Rejeitar o recorrigido…", "O histórico…", "Lote de antes da F6d…", a parte "retomada" de "Função suspensa…"); §3
"Correção × aprovar", "Rejeitar × corrigir de novo".

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| aprovado desatualizado | integração | nasce um pendente com `substitui_id`; o aluno e o desempenho leem o aprovado | o lote em B, o efetivo em C, o pendente presente | |
| pendente desatualizado | integração | o mesmo lote recalculado; a leitura anterior não aprova (`CONFLITO`) | um aluno cujo acerto muda; a coluna `gabarito` conferida | |
| papel com 2 versões | integração | pelo gatilho `encerrar_papel`, quem marcou a nova na versão 2 passa a acertar | a versão 2 com a ordem trocada | |
| encerrar repetido no efetivo | integração | nada é escrito | o lote já no efetivo e o artefato com outro gabarito | |
| rejeitado | integração | o aprovado vale; `gabaritoDesatualizado` verdadeiro, também na lista; o `encerrar` cria outro recorrigido | o artefato em B e o lote em C | |
| histórico: cálculo e abertura | integração | mesmo número; sem a própria aplicação | os quatro casos da linha "O histórico…" | |
| lote de antes da F6d | integração | lê o gabarito do artefato | `gabarito` nulo e um efetivo diferente | |
| suspensa, depois retomada | integração | suspensa, nada; retomada, `encerrar` recorrige | o efetivo difere nas duas | |
| unidade do efetivo | unidade | o último registro por questão; a adaptada lê o do original | dois registros da mesma questão | |
| isolamento do `gabarito.repository` | integração | ids da B: vazio | escola e ano trocados, cada um | |
| correção × aprovar | integração | as duas ordens da §3 | `esperarNaTrava` no `lockLote` | |
| rejeitar × corrigir de novo | integração | outro recorrigido sobre o aprovado; o rejeitado fica | a rejeição segura o pendente | |
| sem ano em curso no `encerrar` | integração | `NAO_ENCONTRADO`, nada gravado | o efetivo difere | |

## Como testar

- Base: `correcao.int.test.ts › destaque pelo histórico do próprio aluno`
- Fixture nova `corrigirGabaritoNoBanco(escola, artefatoId, questao, alternativa)` em `atividade.fixture.ts`
- Travas: `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`)
- Papel: `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts`
- Sem ano: `segunda-chamada.int.test.ts:415`
- `npx vitest run --project integracao apps/api/src/atividade/correcao/recorrecao.int.test.ts`

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

Aprovar o recorrigido e o "depois de reaprovar" (5.0); a rota do gabarito (6.0); a explicação (9.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|

## Mutações

Preenchida por quem implementa.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
