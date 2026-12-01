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

- [ ] 13.1 — Etapa 2: o dado e o modelo (o gabarito do modelo, o gabarito corrigido, o histórico)
- [ ] 13.2 — Etapa 3: os riscos (gabarito errado, comparação com colegas, explicação que contradiz, contestação sem
  resposta)
- [ ] 13.3 — Etapa 4: as mitigações, cada uma com o arquivo ou o teste que a prova
- [ ] 13.4 — Etapa 5: a equidade, e a premissa do `blur` resolvida
- [ ] 13.5 — Etapa 6: o monitoramento (gabaritos corrigidos e contestações aceitas por escola e artefato) e a suspensão
- [ ] 13.6 — Cada frase que diz o que o sistema faz conferida contra o código, com `grep`; os nomes de métrica e de ação de
  auditoria vêm da árvore

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `docs/aia/correcao-de-objetiva.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| etapas 2 a 6 | revisão | preenchidas ou marcadas "depende de advogado" | `conformidade-reviewer` | |
| cada afirmação | revisão | aponta o arquivo ou o caso que a prova | — | |
| a etapa 5 | revisão | o `blur` resolvido | — | |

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

**Sem mutação:** a tarefa só altera documento.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
