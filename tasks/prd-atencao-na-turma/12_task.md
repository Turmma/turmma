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

- [x] 12.1 — Diagnóstico, etapas 2 a 6: o dado (só correção aprovada, sem Tutor nem saída da aba), os riscos (perfil
  acadêmico individual; o piso por leitura não resiste a comparar leituras de dias diferentes), a mitigação (regra fixa,
  sem IA; só o professor da turma; contestação da F6d; ficha que diz de onde vem cada número), equidade (a adaptada e a
  segunda chamada contam como a mesma atividade), monitoramento e suspensão (sem chave: suspender `correcao_de_objetiva`
  congela o motivo de habilidade; o "Não enviou" segue, contando como entrega quem começou a prova encerrada e, na aberta,
  a de limite efetivo vencido). O que depende de advogado, **[advogado]**
- [x] 12.2 — Sinais e alertas: 1.4 item 6 sem "e de onde o aluno travou"; 1.6 diz que não há marcação gravada; 1.7 ponto
  3 fechado com a decisão 1 (sem chave); a nota do topo e o item 9 de "O que está em aberto" alinhados
- [x] 12.3 — `docs/lgpd.md`: "Precisa de atenção" calculado na leitura, nunca gravado, sem campo novo; a lista de nomes
  alinhada ao "Saiu da turma"
- [x] 12.4 — Busca do texto antigo: `grep -rn 'onde o aluno travou\|aluno que precisa de atenção' docs/`, cada ocorrência
  trocada ou justificada

**12.4, o que a busca ainda acha em 05/12/2026, e por que fica:**

| Onde | Por que fica |
|---|---|
| `docs/decisoes.md:862` | é a memória do Tutor (D66), não "Precisam de atenção" |
| `docs/aia/diagnostico-por-habilidade.md:661` | retrato do MVP de 05/10/2026; a nota no alto da seção diz que a F6, a F6d e a F6e vieram depois |
| `docs/aia/sinais-e-alertas.md:403` | o mesmo retrato; a nota no alto da seção diz que "Precisam de atenção" foi construído na F6e |
| `docs/aia/sinais-e-alertas.md:342` | registro datado do que o Joaquim não decidiu em 05/10/2026 (1.9, item 3), com a nota de que o ponto 3 foi decidido em 04/12/2026 |

Fora do padrão da busca, a D69 (`docs/decisoes.md:928-929`) ainda diz "onde travou": texto de decisão não se edita nesta
tarefa, e vai em "Para o Joaquim:".

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `docs/aia/diagnostico-por-habilidade.md` | alterado |
| `docs/aia/sinais-e-alertas.md` | alterado |
| `docs/lgpd.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| etapas 2 a 6 preenchidas ou **[advogado]** | leitura (`conformidade-reviewer`) | RF6 | cada frase com o arquivo ou o caso que a prova | `docs/aia/diagnostico-por-habilidade.md`, etapas 2 a 6; o que falta, marcado e junto em 6.8 |
| a suspensão descrita como o código faz | leitura | os dois casos da entrega | `atencao.int.test.ts`, o caso da correção suspensa | AIA 6.4. Encerrada: `atencao.int.test.ts`, "encerrada com o aluno no tempo e a correção de objetiva suspensa, sem lote: é entrega do mesmo jeito", e `ficha.int.test.ts`, "encerrada com o aluno no tempo e a correção de objetiva suspensa, sem lote: enviou sem hora e sem correção". Aberta: leitura de `envio-da-tentativa.ts` (não consulta suspensão) e `atencao.int.test.ts`, "sem extensão, o limite base vencido e o pulso fresco: a tentativa sem envio é entrega, e quem não começou segue com nao_enviou" |
| sinais e alertas sem o Tutor como fonte da atenção | leitura | a D88 | | `docs/aia/sinais-e-alertas.md`, 1.4 item 6, 1.6 e 1.7 ponto 3; `atencao.int.test.ts`, "o sinal travou do Tutor e as saídas da aba não são motivo: quem está acima da metade fica fora" |
| `docs/lgpd.md` sem campo novo | leitura (`privacy-guardian`) | "calculado na leitura" | | `docs/lgpd.md`, o parágrafo "Atenção na turma" (nenhuma linha nova na tabela, nenhuma migration no diff); `atencao.int.test.ts`, `ficha.int.test.ts` e `evolucao.int.test.ts`, "os fatos são lidos numa transação repeatable read, read only"; `atencao.int.test.ts`, "a leitura não grava nada: nenhuma linha de auditoria nasce dela" |
| os testes de documento verdes | unidade | os que leem `docs/aia/` e `docs/lgpd.md` | rode os que existem | 05/12/2026, 14 arquivos e 1451 casos verdes: `lotes-retidos.test.ts`, `avaliar-modelos.test.ts`, `divergencias.test.ts`, `estado.test.ts`, `mutacoes.test.ts`, `revisoes.test.ts`, `checagens.test.ts`, `guardioes.test.ts`, `ids-retidos-sem-texto.test.ts`, `aplicar.test.ts`, `restos.test.ts`, `golden-seal.test.ts`, `golden.test.ts` e `modelos-aprovados.test.ts`. Os de integração que a busca acha só citam o documento em comentário |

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

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| `docs/aia/README.md` não está em "Arquivos previstos" e passaria a dizer que as etapas 2 a 6 do diagnóstico estão pendentes, com o nome antigo na linha dos sinais | as duas linhas e a frase do estado foram atualizadas | `techspec.md` §7b, "Fixado na 12.0"; `cenarios.md` §1, "Na leitura do RF6 (12.0)" |
| Fora dos pontos que a 12.1 e a 12.2 citam, as duas AIAs tinham frases que diriam o contrário do texto novo: no diagnóstico, o estado no alto, 1.2, 1.4 item 4, N12, N15, 1.8 item 3 e 1.10 item 4 (a taxa "ainda não medida"); nos sinais, N7, 1.6 "Entra", 1.8 itens 2 e 6, a nota em 1.9 item 3, as etapas 2 e 6 e o retrato do MVP | alinhadas | `techspec.md` §7b, "Fixado na 12.0"; `cenarios.md` §1, "Na leitura do RF6 (12.0)" |

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

Nenhuma: tarefa só de documento, sem linha de código.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian 1ª | "Por aluno" pode mostrar o transferido com "Saiu da turma", sem número e com nome; "fica registrado para a validação, caso a tela passe a ser projetada" | `TODO.md` (anotar na seção da 12.0), para a validação e para quando a tela passar a ser projetada |
| privacy-guardian 1ª | R5 e R6 da AIA do diagnóstico precisam ser resolvidos antes do primeiro aluno real | já com destino: AIA 6.8 (**[Joaquim]**) e `TODO.md`, itens da 12.0 e da 7.0 (`privacy-guardian`, R5) |
| conformidade-reviewer 1ª | priorizar, antes do primeiro aluno real, o aluno não ver que aparece em "Precisam de atenção" (4.2) e "Não enviou" sem contestação (4.3) | `TODO.md`, item da 12.0, que aponta a AIA 6.8, onde 4.2 e 4.3 estão; para a validação e a retro |
| conformidade-reviewer 1ª | a D69 (`docs/decisoes.md:928-929`) ainda diz "onde travou" | recusada nesta tarefa: texto de decisão não se edita aqui; vai ao Joaquim em "Para o Joaquim:", como a 12.4 do documento já registra |
| test-engineer 1ª | um caso em `atencao.int.test.ts` com a segunda chamada aberta, o limite vencido e `correcao_de_objetiva` suspensa, para provar a linha "aplicação aberta" de 6.4 | `TODO.md` (anotar), para a próxima tarefa que mexer em `atencao.int.test.ts`; esta tarefa não tem código |
| test-engineer 1ª | a guarda `atencao.int.test.ts:611` não lista `evolucao.service.ts` | `TODO.md` (anotar), para a próxima tarefa que mexer em `atencao.int.test.ts`; esta tarefa não tem código |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 07:16:35 | 2026-12-05 07:17:34 | `privacy-guardian` | 1 | APROVADO | a275148bb31fead9e |
| 2026-12-05 07:16:34 | 2026-12-05 07:17:40 | `conformidade-reviewer` | 1 | APROVADO | a6561a8a4f4514ed1 |
| 2026-12-05 07:16:38 | 2026-12-05 07:17:56 | `revisor-geral` | 1 | APROVADO | a366b49ca25d6394e |
| 2026-12-05 07:16:37 | 2026-12-05 07:19:41 | `test-engineer` | 1 | APROVADO | a2beb05e935394ca3 |
