# Tarefa 9.0 — Segunda chamada no papel: só quem ficou sem folha, com versões novas e folhas só dos convocados

**Funcionalidade:** prova-no-papel · **Depende de:** 7.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

`POST /segunda-chamada` numa prova no papel encerrada convoca só quem não tem tentativa, sorteia versões novas, cria folha
só para os convocados, e as rotas do papel recusam o não convocado; o lote aprovado não muda.

## Contexto necessário

- `techspec.md` §2 (segunda chamada), §5.1, §6 (o convocado), §7c
- `prd.md` RF18; casos de borda "Aluno faltou", "Folha esquecida depois do lote aprovado"
- `cenarios.md` §1 RF18; §2, a linha da segunda chamada
- `apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts`: `quemEnviou`
- 2.0 (`distribuicao.ts`) e 3.0 (`folhas.repository.ts`, o alcance)
- `techspec.md` §5 passo 1 (Arquiteto, 29/11): as versões novas saem distintas entre si e com o mesmo teto de ordens
  possíveis (`ordensPossiveis`, em `packages/shared/src/atividade/atividade-aplicada.ts`, §5 passo 1); a segunda chamada é outra aplicação, e o gatilho `atividade_aplicada_modo_imutavel` não a toca
- 8.0 (`tutor.repository.ts`, `#quemTrava`): o Tutor da turma já pausa entre `abre_em` e `fecha_em` da prova original, também
  para o aluno que ficou sem folha e espera a segunda chamada. É o esperado, não falha do convocado; na segunda chamada a trava
  pega só o convocado (`convocadoDaSegundaChamada`), e esta tarefa não mexe na consulta
- `techspec.md` §4 e §9 "Leitura" (Arquiteto, 29/11, na 15.0): `GET /papel/folhas` traz `questoes`, as linhas da folha, que a
  15.0 acrescenta em `folhas.repository.ts` e no service; o teste da lista dos convocados confere também `questoes` da aplicação da segunda chamada

## Subtarefas

- [ ] 9.1 — `quemEnviou` conta `envio = 'papel'`; a segunda chamada no papel copia `modo` e `versoes`, sorteia de novo e
  cria as folhas dos convocados na mesma transação
- [ ] 9.2 — O alcance da §6 com `segunda_chamada_de`: só os convocados, em todas as rotas do papel
- [ ] 9.3 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/folhas.repository.ts`, `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts` | alterados |
| `apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| só quem não tem tentativa é convocado | integração | `papel` conta como enviou | um lido, um manual, um ausente | |
| versões sorteadas de novo | integração | `versao_da_prova` nova | a ordem da original não se reaproveita | |
| com o lote aprovado, ele não muda | integração | — | o registro da validação antes e depois | |
| só os convocados têm folha | integração | — | turma de 5, 2 convocados | |
| o PDF sem `alunoId` | integração | só os convocados | — | |
| `GET /papel/folhas` | integração | só os convocados | — | |
| não convocado em `reimpressao` | integração | `404`, nada gravado | aluno da turma, com folha na original | |
| não convocado no `PUT` de respostas | integração | `404` | idem | |
| não convocado no `DELETE` de respostas | integração | `404` | idem | |
| não convocado em `cadernos.pdf?alunoId=` | integração | `404` | idem | |

## Como testar

- Copie `apps/api/src/atividade/segunda-chamada.int.test.ts › a original aberta é ENTRADA_INVALIDA…` para o papel
- O lote antes e depois: `aprovarOLote` (`apps/api/test/atividade.fixture.ts`)
- A original lida pela rota da 5.0 e lançada pela da 6.0
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts`

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 3: a turma tem lido, lançado e ausente, senão
`quemEnviou` sem `papel` passa.

## Fora do escopo desta tarefa

A tela da segunda chamada no papel: a de hoje (`SegundaChamada.tsx`) serve, e a impressão dos convocados vem do painel
(12.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
