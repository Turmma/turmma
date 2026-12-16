# Tarefa 13.0 — As AIAs da adaptação e do resumo e alerta do Analista, etapas 2 a 6

**Funcionalidade:** agentes · **Depende de:** 6.0
**Subagentes obrigatórios:** `conformidade-reviewer`
**Porte:** pequeno

## Objetivo

`docs/aia/adaptacao.md` e `docs/aia/sinais-e-alertas.md` (a parte do resumo e alerta do Analista) ganham as etapas 2 a 6, no formato
das AIAs da correção e do diagnóstico: cada risco com mitigação e prova, e o que falta antes do primeiro aluno real, por dono.

## Contexto necessário

- `prd.md` RF16, RF17, §3 (os sinais do Tutor ficam para a F9), §8b
- `techspec.md` §7b
- `docs/conformidade-mec.md` seção 7 (as seis etapas); `.claude/rules/70` (itens 3, 6a, 7), `20` (item 3)
- Molde: `docs/aia/correcao-de-objetiva.md` e `docs/aia/diagnostico-por-habilidade.md`, etapas 2 a 6, e os marcadores **[Gabriel]**,
  **[advogado]**, **[Joaquim]**, **[pendente]**
- Hoje: `docs/aia/adaptacao.md` 1.7 (suspensão) e 1.9; `docs/aia/sinais-e-alertas.md` 1.7 (o ponto 1 é da F9)
- Da 6.0: a pendente com a adaptação suspensa só se rejeita (`apps/api/src/entrega/entrega.int.test.ts`)

## Subtarefas

- [ ] 13.1 — `docs/aia/adaptacao.md`, etapas 2 a 6; a 1.7 deixa de dizer que a pendente se aprova
- [ ] 13.2 — `docs/aia/sinais-e-alertas.md`, etapas 2 a 6 do resumo e alerta; os sinais do Tutor ficam **[pendente]** F9
- [ ] 13.3 — A seção "Suspensão numa escola" não é desta tarefa: fica o lugar dela, e a 14.0 a escreve

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `docs/aia/adaptacao.md` | alterado |
| `docs/aia/sinais-e-alertas.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| AIAs da adaptação e do resumo e alerta, etapas 2 a 6 | leitura do `conformidade-reviewer` | cada risco com mitigação, prova e dono | cada prova aberta: arquivo e caso existem | |

## Como testar

- Cada prova citada se confere abrindo o arquivo: `grep -rn '<nome do caso>' apps packages tools`.
- Comando: nenhum teste; a guarda das AIAs é da 14.0.
- Armadilha (autoconferência, pergunta 7): a AIA da X6 prometia supervisão que não existia; toda frase que diz o que o sistema faz
  aponta o caso.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

"Suspensão numa escola", o README e a guarda (14.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

**Sem mutação:** só documento.

## Recomendações sem aplicar

Por quem implementa.
