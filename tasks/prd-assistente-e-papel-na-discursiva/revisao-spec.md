# Revisão de spec — assistente-e-papel-na-discursiva

**Subagentes obrigatórios:** `test-engineer`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`, `llm-integrator`, `pedagogia-reviewer`, `frontend-reviewer`

## Rodada 1 — 12/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `llm-integrator` | APROVADO | 0 |
| `frontend-reviewer` | APROVADO | 0 |
| `pedagogia-reviewer` | APROVADO | 0 |
| `tenancy-guardian` | APROVADO | 0 |
| `privacy-guardian` | REPROVADO | 1 |
| `test-engineer` | REPROVADO | 8 |
| `conformidade-reviewer` | REPROVADO | 1 |
| `infra-guardian` | REPROVADO | 3 |

### Correções exigidas na Tech Spec
- §7, §3 (`0077`): o enunciado do cartão fica em `execucao_agente.entrada`; as linhas 107 e 109 do `docs/lgpd.md` o cobrem, o check `consumo_ia_sem_conversa_de_pessoa` passa a valer para `gerar_rubrica`, e um teste prova `consumo_ia.entrada/saida` nulas (`privacy-guardian`)
- §7b, §8: com a segunda chave armada pelo enunciado, a saída de `gerar_rubrica` (e a rubrica da atividade) é reprovada quando nível, pontuação ou conceito se liga a um texto concreto ("o texto acima", "seu texto", uma pessoa), mesmo em rubrica inteira; "120 pontos" em geral passa; cenário com a mutação "o atalho de `isRubricaInteira` encobre a razão `nivel`" (`conformidade-reviewer`)
- §7c, §5.4: o caderno com discursivas no request não cabe (≈15 s para 45 alunos no teto); decidir na spec o desenho, não na tarefa (`infra-guardian`) — **parada do Joaquim**
- §8: a saída de 12.000 tokens sem a conta do prazo (140 s) e do balde da `ferramenta`; caber no prazo e no balde de hoje (`infra-guardian`) — **parada do Joaquim** (muda o teto que ele decidiu)
- §3 (`0077`): o ramo do papel segue o laço da 0075, um `PERFORM … FOR SHARE` por aluno e número, sem junção, com o cenário do `FOR SHARE` (`infra-guardian`)
- `cenarios.md` §2: escola sem ano letivo em curso e vínculo encerrado com outro aberto nas três rotas novas; vínculo encerrado depois do `202`; aluno transferido (`test-engineer`)
- `cenarios.md` §3: clique duplo no cartão em paralelo, com um artefato só, e a chave de outra pessoa (`test-engineer`)
- §4 e `cenarios.md` §1: caminho feliz e contrato do `GET …/discursivas` do aluno; a versão mostrada depois do `reabrir` (`test-engineer`)
- `cenarios.md` §1: `FUNCAO_SUSPENSA` (é a `correcao_de_objetiva`, como na F6c) no lançamento, com mutação que fica vermelha (`test-engineer`)
- `cenarios.md` §1: o aluno escrevendo a discursiva da mista no papel recebe 404 (mutação: tirar o `recusarNoPapel`) (`test-engineer`)
- `cenarios.md` §1: limite fora da faixa e cópia de trecho longo na discursiva gerada; quais conferências valem para a rubrica da atividade (`test-engineer`)
- `cenarios.md` §1: folha de prova mista no conjunto da leitura (`test-engineer`)
- `cenarios.md`: amostra fixa, taxa mínima e tarefa que mede a parte probabilística, no Ollama local (`test-engineer`)

### Recomendações
- A lista fechada de juízo sem "comportamento" e "atenção", com o caso "comportamento do gás" passando (`pedagogia-reviewer`)
- O `fazSozinha` sem "sempre com a página citada" para a rubrica, e o `esperaAprovacao` (`conformidade-reviewer`)
- O cartão diz que a IA não corrige nem dá nota; o artefato gerado leva o selo de IA (`conformidade-reviewer`, `frontend-reviewer`)
- Carregando, vazio, erro de carga e o texto de cada código de erro nas telas novas; 360 px e 44 px nas telas alteradas (`frontend-reviewer`)
- Recusa `422` sem o enunciado no log; `no-store` no `PUT`; autor da presença sem objetiva declarado no `docs/lgpd.md` (`privacy-guardian`)
- Corpo com `escolaId` recusado pelo esquema estrito; a busca do cartão no escopo da escola, com o caso do material da escola B (`tenancy-guardian`)
- Variáveis do prompt de `gerar_rubrica`; chamada única sem laço; custo por tipo (`llm-integrator`)
- Presença dupla em paralelo; job duplicado do `gerar_rubrica`; `EXPLAIN` das pendentes no `cenarios.md`; `meu-diagnostico` sem o lançamento não aprovado; dois alunos de mesmo nome no lançamento (`test-engineer`)
- O runbook da volta lista as aplicações `papel_foto` com discursiva; `429` por item no lançamento (`infra-guardian`)

## Rodada 2 — 13/12/2026

Com as respostas do Joaquim às duas paradas (13/12): a parte discursiva do papel sai num PDF à parte, uma vez por
aplicação; a geração fica no teto de saída de 6.000, com o peso 5 por discursiva. Chamados os que reprovaram, mais o
`tenancy-guardian` (rota nova `discursivas.pdf`) e o `llm-integrator` (tetos de saída).

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `llm-integrator` | APROVADO | 0 |
| `tenancy-guardian` | APROVADO | 0 |
| `conformidade-reviewer` | APROVADO | 0 |
| `infra-guardian` | APROVADO | 0 |
| `test-engineer` | REPROVADO | 2 |
| `privacy-guardian` | REPROVADO | 1 |

### Correções exigidas na Tech Spec
- §3 e `cenarios.md` §1: a `quantidade` ausente conta o padrão 5 no peso; o teto 3 de `discursivas` provado pelo código e
  pelo caminho do erro, porque o peso o encobre (`test-engineer`)
- §8 e `cenarios.md` §1: mais discursivas devolvidas que as pedidas é inválida, com cenário e mutação (`test-engineer`)
- §7b: a chave armada pelo tema dizia que o tema da atividade traz texto de aluno, com a tarefa sem as marcas da D62
  (`privacy-guardian`). Aplicado: na rubrica da atividade, `atribuiNotaOuConceito` segue rodando, como em toda saída de
  hoje (os níveis são do modelo; o nível numérico é pedido do professor e sai do cartão), e a spec deixa de armar a chave
  pelo tema: o envio da atividade não muda

### Recomendações aplicadas
- O check de `gerar_rubrica` vira um check novo, `NOT VALID`, sem varrer a `consumo_ia` (0077), e o gatilho vai à 0078,
  uma migration por tarefa (`infra-guardian`); duas buscas por chave no gatilho; o `EXPLAIN` com a entrega na leitura de
  `correcao`; métrica do `discursivas.pdf`; o runbook lista primeiro as com correção aprovada (`infra-guardian`)
- "Só dado sintético" de volta na volta do código, e com dado real pelo ciclo de vida; linha 62 do `docs/lgpd.md`; sem
  nome de professor nos metadados do PDF (`privacy-guardian`)
- Prompt com descritor impessoal; `fazSozinha` dizendo que não corrige nem dá nota a texto de aluno; a amostra mede o texto curto sem chave e a reprovação indevida (`conformidade-reviewer`)
- `discursivas.pdf` sem query; aluno com tentativa no caso do `recusarNoPapel`; medida fora da CI; busca sem recorte de
  série; contagem por amostra × execução (`tenancy-guardian`, `test-engineer`)

### Recomendações para as tarefas
- A conta do pior caso de tokens (15 objetivas e 1 discursiva, ~5.900) na tarefa da atividade; base de preço por perfil
  (`llm-integrator`)
- `matriz.test.ts` reaproveita `atividade_aplicada.imprimir` (`tenancy-guardian`)
- Armar a chave também pelos outros campos do
  cartão (`conformidade-reviewer`)
- Dois alunos de mesmo nome no "Lançar" (`test-engineer`)

## Rodada 3 — 13/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | APROVADO | 0 |
| `privacy-guardian` | APROVADO | 0 |
| `conformidade-reviewer` | APROVADO | 0 |
| `infra-guardian` | REPROVADO | 1 |

### Correções exigidas na Tech Spec
- §3 e §7c: `gerar_rubrica` não está na lista fechada de `execucao_agente` (`execucao_agente_tarefa_valida` e
  `execucao_agente_tarefa_da_funcao`, 0062); a 0077 troca os dois, `NOT VALID`, com `TAREFAS_DE_IA`,
  `FUNCAO_DA_TAREFA_DE_IA`, o parágrafo "Se a 0077 falhar no deploy" e a volta do código contando as execuções da tarefa;
  cenário do insert direto (`infra-guardian`)

### Recomendações aplicadas
- `lock_timeout` escrito nas duas migrations; o artefato lido por escola e id no gatilho (`infra-guardian`)
- "passa a rodar" (a conferência de nota não roda hoje na atividade); o `corrigir` saiu do cenário; o tema da atividade
  declarado como resto (`conformidade-reviewer`)
- A atividade "como hoje" escrita na §7 (`privacy-guardian`)
- Sem a mutação "ausente contando 0"; o caso da query no `discursivas.pdf`; o teto e a truncada de `gerar_rubrica`; o
  texto apontado sem nível reprovado (`test-engineer`)

### Recomendações para as tarefas
- O schema Drizzle de `consumo_ia` muda junto com o check, e os `VALIDATE` no `TODO.md` com dono (`privacy-guardian`)
- Armar a chave também pelos outros campos do cartão (`conformidade-reviewer`)
- Dois alunos de mesmo nome no "Lançar": o `GET` e a tela distinguem pelo id, com um desempate (`test-engineer`)

## Rodada 4 — 13/12/2026

**Veredito: APROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `infra-guardian` | APROVADO | 0 |

Os demais aprovaram na rodada 3 (`test-engineer`, `privacy-guardian`, `conformidade-reviewer`) ou na 2 (`llm-integrator`,
`tenancy-guardian`); `pedagogia-reviewer` e `frontend-reviewer` aprovaram a rodada 1.

### Recomendações para as tarefas
- O runbook da volta esvazia os jobs de `gerar_rubrica` da fila `ferramenta` antes de apagar as execuções (D49)
- O schema Drizzle dos dois checks de `execucao_agente` e do de `consumo_ia` muda junto com a 0077; os `VALIDATE` no
  `TODO.md` ao lado dos da 0068 e da 0070, com dono e a condição (staging, migration própria, fora do horário letivo)

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-12 21:41:08 | 2026-12-12 21:41:35 | `llm-integrator` | 1 | APROVADO | a252c03a5b7414deb |
| 2026-12-12 21:41:13 | 2026-12-12 21:41:46 | `frontend-reviewer` | 1 | APROVADO | a0ff8a9225844a205 |
| 2026-12-12 21:41:11 | 2026-12-12 21:41:51 | `pedagogia-reviewer` | 1 | APROVADO | a5c9615e9d1c099c8 |
| 2026-12-12 21:40:58 | 2026-12-12 21:42:02 | `tenancy-guardian` | 1 | APROVADO | a469fc64c4144e1d0 |
| 2026-12-12 21:41:01 | 2026-12-12 21:43:21 | `privacy-guardian` | 1 | REPROVADO | a604ee87ba7014e1c |
| 2026-12-12 21:40:56 | 2026-12-12 21:43:28 | `test-engineer` | 1 | REPROVADO | a42394aa80ea1c0ff |
| 2026-12-12 21:41:03 | 2026-12-12 21:43:35 | `conformidade-reviewer` | 1 | REPROVADO | a2794d40f89ffca91 |
| 2026-12-12 21:41:06 | 2026-12-12 21:44:54 | `infra-guardian` | 1 | REPROVADO | a75a91903011d0066 |
| 2026-12-13 01:11:04 | 2026-12-13 01:11:24 | `llm-integrator` | 2 | APROVADO | a48e17ec0d6e1cf7e |
| 2026-12-13 01:10:59 | 2026-12-13 01:11:33 | `tenancy-guardian` | 2 | APROVADO | a5277a6a0ddb2982c |
| 2026-12-13 01:10:48 | 2026-12-13 01:12:28 | `conformidade-reviewer` | 2 | APROVADO | abcf2cdf4d22375f1 |
| 2026-12-13 01:10:36 | 2026-12-13 01:13:00 | `test-engineer` | 2 | REPROVADO | a8d92fce821fd2853 |
| 2026-12-13 01:10:55 | 2026-12-13 01:13:15 | `infra-guardian` | 2 | APROVADO | ab4593de3086dcc0c |
| 2026-12-13 01:10:42 | 2026-12-13 01:13:16 | `privacy-guardian` | 2 | REPROVADO | a096e4d73d81fe65d |
| 2026-12-13 01:15:51 | 2026-12-13 01:17:09 | `privacy-guardian` | 3 | APROVADO | a84169a322b739ee0 |
| 2026-12-13 01:15:56 | 2026-12-13 01:17:12 | `conformidade-reviewer` | 3 | APROVADO | a50578e6574dafdc0 |
| 2026-12-13 01:15:44 | 2026-12-13 01:17:37 | `test-engineer` | 3 | APROVADO | aa8bad0f4c237de27 |
| 2026-12-13 01:16:02 | 2026-12-13 01:17:48 | `infra-guardian` | 3 | REPROVADO | afece8afdbb68f1c4 |
| 2026-12-13 01:19:01 | 2026-12-13 01:19:48 | `infra-guardian` | 4 | APROVADO | a316c7c838eed4d12 |
