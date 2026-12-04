# Tarefa 13.0 — A AIA da correção de objetiva tem as etapas 2 a 6

**Funcionalidade:** correcao-e-atencao · **Depende de:** 11.0
**Subagentes obrigatórios:** `conformidade-reviewer`
**Porte:** pequeno

## Objetivo

`docs/aia/correcao-de-objetiva.md` tem as etapas 2 a 6 escritas com o que a F6, a F6b e a F6d construíram, e o que depende
de advogado fica marcado.

## Contexto necessário

- `prd.md` RF5, §8b
- `techspec.md` §7b (o escopo de um professor corrigir a atividade aplicada na turma de outro; a premissa do `blur` no
  ChromeOS, F6, `tasks/prd-avaliacao-e-correcao/validacao.md` §6)
- `docs/conformidade-mec.md` seção 7 (o roteiro das seis etapas) e `docs/aia/README.md`
- `docs/aia/correcao-de-objetiva.md` (a etapa 1, e as seções 2 a 6 ainda vazias)
- Recomendações da revisão da spec: a etapa 6 registra que a mudança do resultado não é empurrada ao aluno
  (`pedagogia-reviewer`); as métricas do PRD §9 só por escola e artefato (`conformidade-reviewer`)

## Subtarefas

- [x] 13.1 — Etapa 2: o dado e o modelo (o gabarito do modelo, o gabarito corrigido, o histórico)
- [x] 13.2 — Etapa 3: os riscos (gabarito errado, comparação com colegas, explicação que contradiz, contestação sem
  resposta)
- [x] 13.3 — Etapa 4: as mitigações, cada uma com o arquivo ou o teste que a prova
- [x] 13.4 — Etapa 5: a equidade, e a premissa do `blur` resolvida
- [x] 13.5 — Etapa 6: o monitoramento (gabaritos corrigidos e contestações aceitas por escola e artefato) e a suspensão
- [x] 13.6 — Cada frase que diz o que o sistema faz conferida contra o código, com `grep`; os nomes de métrica e de ação de
  auditoria vêm da árvore

Prova da 13.6: arquivos e casos citados nas etapas 2 a 6 conferidos na árvore; `gabarito.corrigido` e
`contestacao.recusada` em `packages/core/src/auditoria/acoes.ts`, `correcao.gabarito.duracao` e
`correcao.gabarito.recorrigidas` em `packages/core/src/telemetry/metrics.ts`. A conferência achou duas frases da etapa 1 que
o código não sustenta (o pendente durante a suspensão, 1.7 e 1.9; a marca leve no papel, 1.10): a etapa 1 não foi editada, e
as etapas 5 e 6 descrevem o código, com a linha no `TODO.md`.

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `docs/aia/correcao-de-objetiva.md` | alterado: etapas 2 a 6; também os itens do `TODO.md` da 6.0 (a janela da suspensão, em 6.5; a trava da aplicação, em 6.6) |
| `docs/aia/README.md` | alterado: a linha da AIA no índice acompanha as etapas 2 a 6 |
| `docs/lgpd.md` | alterado: itens do `TODO.md` da 6.0 (rodada 1, conformidade e privacidade) e da 7.0, nas linhas da contestação e do gabarito corrigido |
| `tasks/prd-correcao-e-atencao/cenarios.md` | alterado: item do `TODO.md` da 8.0, a linha de RF4 do aluno transferido |
| `TODO.md` | alterado: marcados os cinco itens acima (6.0, três; 7.0; 8.0) e aberta a seção "Da correcao-e-atencao, tarefa 13.0, fora dela" |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| etapas 2 a 6 | revisão | preenchidas ou marcadas "depende de advogado" | `conformidade-reviewer` | `docs/aia/correcao-de-objetiva.md`, etapas 2 a 6; marcas **[advogado]**, reunidas em 6.8 |
| cada afirmação | revisão | aponta o arquivo ou o caso que a prova | — | as etapas 2 a 6, no próprio parágrafo ou na coluna "Prova" (6.5) |
| a etapa 5 | revisão | o `blur` resolvido | — | seção 5.3 |

## Como testar

- Nenhuma AIA tem as etapas 2 a 6 escritas: o modelo é o `docs/aia/README.md` e a forma da etapa 1 do próprio arquivo
  (1.4, 1.5, 1.10), com o arquivo citado em cada afirmação
- Os nomes: `grep -rn "gabarito.corrigido\|contestacao.recusada\|correcao.gabarito.duracao" apps packages`
- **Sem mutação:** documento

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

A AIA do diagnóstico por habilidade (F6e).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|

## Mutações

`--faltando`: 0 linhas (0 blocos, 0 motivos)

**Sem mutação:** a tarefa só altera documento.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (1ª), 3 | Corrigir "Foi o que o MVP implementou", em 1.9, e a frase das outras AIAs | Depende de o Joaquim decidir a contradição; o próprio revisor diz "quando o Joaquim decidir". Já está no `TODO.md`, seção da 13.0, primeira linha (dono: Joaquim) |
| revisor-geral (1ª), 4 | Dizer que, até o Joaquim decidir, vale para quem implementa o código e o `EFEITO_DA_SUSPENSAO`, e não 1.7 | Recusada: 1.7 e 1.9 são decisão do Joaquim, e escrever qual fonte prevalece é decidir a contradição antes dele. A 6.5 já descreve o código e deixa a escolha com ele, com a linha no `TODO.md` |
| test-engineer (1ª), 1, a parte do teste | Escrever o caso que contesta e recusa com a função já suspensa | `TODO.md`, seção da 13.0, para a retro (o revisor: "Fica para a retro"); a tarefa só altera documento. A marca na coluna "Prova" foi aplicada (item 4 da ordem) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 06:37:44 | 2026-12-04 06:38:43 | `conformidade-reviewer` | 1 | APROVADO | a1750055449737d15 |
| 2026-12-04 06:37:47 | 2026-12-04 06:38:46 | `revisor-geral` | 1 | APROVADO | a7df63d22d68f47ce |
| 2026-12-04 06:37:45 | 2026-12-04 06:39:06 | `test-engineer` | 1 | APROVADO | a0de9e83429d01cb1 |
