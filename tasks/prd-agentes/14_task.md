# Tarefa 14.0 — "Suspensão numa escola" nas seis AIAs, com guarda, e o procedimento de incidente

**Funcionalidade:** agentes · **Depende de:** 4.0, 6.0, 13.0
**Subagentes obrigatórios:** `conformidade-reviewer`
**Porte:** grande

## Objetivo

A AIA de cada uma das seis funções de alto risco tem a seção "Suspensão numa escola" em tabela (situação, comportamento, prova),
com as linhas da coordenação, da Turmma e do incidente, e a guarda `tools/guardas/suspensao-nas-aias.test.ts` reprova a que falta;
`docs/aia/README.md` e `docs/agentes.md` dizem o estado novo, e o runbook tem o procedimento de incidente: suspender em todas e
retomar.

## Contexto necessário

- `prd.md` RF18, RF19, §6, §9 (a terceira métrica)
- `techspec.md` §10 (a guarda), §5 "Suspensão" itens 1 e 2
- `cenarios.md` §2 (RF16 a RF18)
- `.claude/rules/70` (itens 5, 6, 6a)
- Código: `packages/shared/src/time/funcoes.ts` (`FUNCOES`, `altoRisco`); `docs/aia/README.md` (o índice, que ganha o mapa chave →
  arquivo); a guarda que lê documento: `tools/guardas/alerta-tem-runbook.ts`
- As provas de cada linha são os testes da 1.0 a 6.0 (efeitos, endpoints, adaptação); da 13.0, as etapas novas

## Subtarefas

- [ ] 14.1 — A seção "Suspensão numa escola" nas seis funções (cinco arquivos): quem decide, em quanto tempo, o que acontece com o que a
  função produziu e como a escola sabe; os sinais do Tutor com **[pendente]** F9
- [ ] 14.2 — O mapa chave → arquivo no `docs/aia/README.md`, e o estado novo de cada AIA
- [ ] 14.3 — A guarda: as chaves com `altoRisco`, a tabela com as três linhas, a prova que aponta arquivo que existe ou "leitura do
  código" com o motivo, e "sem Falta:" só na adaptação e no `resumo_e_alerta`
- [ ] 14.4 — `docs/agentes.md`; `docs/runbook.md`, "Incidente: suspender uma função em todas as escolas", com o retomar
- [ ] 14.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `docs/aia/adaptacao.md` | alterado |
| `docs/aia/sinais-e-alertas.md` | alterado |
| `docs/aia/tutor.md` | alterado |
| `docs/aia/correcao-de-objetiva.md` | alterado |
| `docs/aia/diagnostico-por-habilidade.md` | alterado |
| `docs/aia/README.md` | alterado |
| `docs/agentes.md` | alterado |
| `docs/runbook.md` | alterado |
| `tools/guardas/suspensao-nas-aias.ts` | novo |
| `tools/guardas/suspensao-nas-aias.test.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| cada chave `altoRisco`, pelo mapa do `docs/aia/README.md` | guarda | tabela com coordenação, Turmma e incidente | chaves lidas de `FUNCOES` | |
| prova de cada linha | guarda | arquivo que existe, ou "leitura do código" com motivo | | |
| prova `arquivo › caso` | guarda | o caso existe no arquivo | caso inventado não passa | |
| "Falta:" nas seções | guarda | proibido na adaptação e no `resumo_e_alerta` | na do Tutor passa | |
| os sinais do Tutor | guarda | marcados **[pendente]** F9 | | |
| contorno: chave `altoRisco` fora do mapa | guarda | acusado | | |
| contorno: mapa aponta arquivo inexistente | guarda | acusado | | |
| contorno: tabela sem uma das três linhas | guarda | acusado | | |
| contorno: prova com arquivo inexistente | guarda | acusado | | |
| contorno: "leitura do código" sem motivo | guarda | acusado | | |
| contorno: outro título, tabela em bloco de código ou fora da seção | guarda | acusado | lê a seção pelo título | |
| sem mapa, sem chaves `altoRisco` ou sem `docs/aia/` | guarda | reprova: o alvo não existe | | |
| README, `agentes.md` e runbook do incidente (RF19) | leitura na revisão | o estado novo; nomes vindos da árvore | `grep` de cada nome citado | |
| não se aplicam | — | concorrência, tela, log | | |

## Como testar

- Guarda que lê documento: `tools/guardas/alerta-tem-runbook.test.ts › no repositório, cada arquivo… tem entrada correspondente…`, e
  os `reprova:` com o documento escrito no teste; o alvo que some: `› reprova: arquivo na pasta de alertas sem regra nenhuma`.
- Comando: `npx vitest run --project unidade tools/guardas/suspensao-nas-aias.test.ts`.
- Armadilha: a pasta `docs/aia/ouro-retido/` é do `conformidade-reviewer` e fica fora da varredura, pelo caminho a partir da raiz.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

As etapas 2 a 6 (13.0). As etapas 2 a 5 do Tutor e dos sinais (F9).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
