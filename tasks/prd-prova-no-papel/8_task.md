# Tarefa 8.0 — O Tutor da turma trava só no dia e no horário da prova no papel

**Funcionalidade:** prova-no-papel · **Depende de:** 2.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `infra-guardian`
**Porte:** pequeno

## Objetivo

Com a prova no papel aberta, o Tutor da turma pausa entre `abre_em` e `fecha_em`, e volta a responder depois do
`fecha_em`, mesmo com a prova ainda aberta e com tentativa lida (que não tem `limite_base_em`).

## Contexto necessário

- `techspec.md` §7c, linha "Tutor"
- `prd.md` §6 ("O dia e o horário da prova travam o Tutor da turma só durante a prova")
- `cenarios.md` §1, a linha "Tutor"
- `apps/api/src/tutor/tutor.repository.ts`: `#quemTrava`, que hoje usa `limiteDaTentativa` por aluno

## Subtarefas

- [ ] 8.1 — `#quemTrava` com a prova no papel: a janela da aplicação, sem ler o limite da tentativa
- [ ] 8.2 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/tutor/tutor.repository.ts` | alterado |
| `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| prova no papel aberta, dentro da janela | integração | `TUTOR_PAUSADO_EM_AVALIACAO` | — | |
| depois do `fecha_em`, aberta, com tentativa lida | integração | o Tutor responde | tentativa `papel` sem `limite_base_em`; `encerrada_em` nulo | |
| prova no papel de amanhã | integração | responde | — | |
| só a turma da prova trava | integração | o aluno de outra turma da escola segue livre | duas turmas | |

## Como testar

- Copie `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts › depois do fim efetivo, destrava, mesmo com a aplicação ainda
  aberta…` e `› dentro da janela trava a turma, e só ela…`, aplicando com `modo: 'papel_foto'` pela rota da 2.0
- A tentativa lida por SQL (`envio = 'papel'`, iniciada e enviada), como os checks da 1.0 exigem
- `npx vitest run --project integracao apps/api/src/tutor/tutor-trava-da-prova.int.test.ts`

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 4: sem a tentativa lida, o caso depois do
`fecha_em` passa pelo motivo errado.

## Fora do escopo desta tarefa

Qualquer mudança na prova online: os casos de hoje do arquivo seguem verdes.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
