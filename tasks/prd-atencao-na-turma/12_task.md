# Tarefa 12.0 — As AIAs e o mapa de dados com o que a F6e construiu

**Funcionalidade:** atencao-na-turma · **Depende de:** 7.0, 10.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`
**Porte:** pequeno

## Objetivo

A AIA do diagnóstico por habilidade ganha as etapas 2 a 6 com o que a F6, a F6d e a F6e construíram, a de sinais e alertas
é revista pela D88, e o `docs/lgpd.md` diz que "Precisa de atenção" é calculado na leitura (RF6).

## Contexto necessário

- `techspec.md` §7b (alto risco, suspensão, as revisões das AIAs), §7, §5 passo 3 (a entrega)
- `prd.md` RF6, §8, §8b, §9, §10 (pergunta 1)
- `revisao-spec.md`, as recomendações das rodadas 1, 2 e 9 (o piso vale por leitura; a entrega com a correção suspensa nos
  dois casos; a métrica do PRD §9 só agregada, D64; **[advogado]** onde depende de advogado)
- `.claude/rules/70` (itens 6a e 7), `20` (itens 1 e 10a)
- `docs/conformidade-mec.md` seção 7 (as seis etapas) e `docs/aia/README.md`
- `docs/aia/diagnostico-por-habilidade.md` (etapas 2 a 6, linhas ~359-390, hoje vazias) e
  `docs/aia/sinais-e-alertas.md` (1.4 item 6, 1.6, 1.7 ponto 3, e a nota do topo, linha ~9)
- `docs/lgpd.md`: as linhas da resposta e da tentativa (~48), da contestação (~65) e a da lista de nomes (~94)
- O código da 3.0 a 7.0 (`apps/api/src/atividade/atencao/`) e da 9.0 e 10.0, para cada frase ter o arquivo ou o caso que a
  prova

## Subtarefas

- [ ] 12.1 — Diagnóstico, etapas 2 a 6: o dado (só correção aprovada, sem Tutor nem saída da aba), os riscos (perfil
  acadêmico individual; o piso por leitura não resiste a comparar leituras de dias diferentes), a mitigação (regra fixa,
  sem IA; só o professor da turma; contestação da F6d; ficha que diz de onde vem cada número), equidade (a adaptada e a
  segunda chamada contam como a mesma atividade), monitoramento e suspensão (sem chave: suspender `correcao_de_objetiva`
  congela o motivo de habilidade; o "Não enviou" segue, contando como entrega quem começou a prova encerrada e, na aberta,
  a de limite efetivo vencido). O que depende de advogado, **[advogado]**
- [ ] 12.2 — Sinais e alertas: 1.4 item 6 sem "e de onde o aluno travou"; 1.6 diz que não há marcação gravada; 1.7 ponto
  3 fechado com a decisão 1 (sem chave); a nota do topo e o item 9 de "O que está em aberto" alinhados
- [ ] 12.3 — `docs/lgpd.md`: "Precisa de atenção" calculado na leitura, nunca gravado, sem campo novo; a lista de nomes
  alinhada ao "Saiu da turma"
- [ ] 12.4 — Busca do texto antigo: `grep -rn 'onde o aluno travou\|aluno que precisa de atenção' docs/`, cada ocorrência
  trocada ou justificada

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `docs/aia/diagnostico-por-habilidade.md` | alterado |
| `docs/aia/sinais-e-alertas.md` | alterado |
| `docs/lgpd.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| etapas 2 a 6 preenchidas ou **[advogado]** | leitura (`conformidade-reviewer`) | RF6 | cada frase com o arquivo ou o caso que a prova | |
| a suspensão descrita como o código faz | leitura | os dois casos da entrega | `atencao.int.test.ts`, o caso da correção suspensa | |
| sinais e alertas sem o Tutor como fonte da atenção | leitura | a D88 | | |
| `docs/lgpd.md` sem campo novo | leitura (`privacy-guardian`) | "calculado na leitura" | | |
| os testes de documento verdes | unidade | os que leem `docs/aia/` e `docs/lgpd.md` | rode os que existem | |

## Como testar

- Testes que leem os documentos: `grep -rln 'docs/aia\|lgpd.md' tools/ apps/ packages/ --include=*.test.ts` e rode cada um
  (`npx vitest run --project unidade <arquivo>`).
- Autoconferência 7: cada nome de arquivo, função e caso citado vem da árvore (`grep`), nunca de memória.
- Armadilha (retro da F6d, causa 4): AIA que diz o contrário do código não vai ao `TODO.md`; vai em "Para o Joaquim:".
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

Código. A métrica do PRD §9 não é medida nesta fase.

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
