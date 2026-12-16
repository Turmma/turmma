# Revisão de spec — agentes

**Subagentes obrigatórios:** `test-engineer`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`, `llm-integrator`, `frontend-reviewer`

## Rodada 1 — 16/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `test-engineer` | REPROVADO | 13 |
| `tenancy-guardian` | REPROVADO | 1 |
| `privacy-guardian` | REPROVADO | 2 |
| `conformidade-reviewer` | REPROVADO | 3 |
| `infra-guardian` | REPROVADO | 4 |
| `llm-integrator` | AJUSTES NECESSÁRIOS | 3 |
| `frontend-reviewer` | AJUSTES NECESSÁRIOS | 4 |

### Correções exigidas na Tech Spec

- §5 Limite: conferir **antes de cada chamada que sai**, inclusive a do menor no degrau do 429 e o menor do balde cheio,
  com o preço do modelo que recebe; passos = gasto anterior + `gasto.chamadas.length` + 1; o pior caminho é de 6 chamadas
  nas tarefas com menor (`llm-integrator` 1, `infra-guardian` 1). O PRD (§1 e RF4) dizia "quatro chamadas": corrigido
  para o caminho real, sem mudar o critério
- §5 Limite: `LIMITE_DA_EXECUCAO` não é `semEnvio`; no lote sem chamada a linha é gravada e a falha é definitiva
  (`llm-integrator` 2)
- §2 e §5 Suspensão: os leitores diretos (`suspensoes-da-escola.repository.ts`, `agendamento-da-classificacao.repository.ts`)
  passam pela porta (`vigentes()`), com guarda de quem lê as duas tabelas (`llm-integrator` 3, `conformidade-reviewer` 1)
- §5 Suspensão, adaptação: `select … for update` da entrega e `exigirFuncaoAtiva(new SuspensaoRepository(tx))`
  (`infra-guardian` 2); a tela do professor esconde Aprovar e troca o aviso (`conformidade-reviewer` 2)
- §5 Suspensão: retomar por `update … where retomada_em is null returning`, auditando só com a linha (`infra-guardian` 3,
  `test-engineer` 9)
- §7: a tradução de `autor_operador` para "Turmma" mora numa função de `packages/core/src/auditoria/`, com teste, e a linha
  do operador em `docs/lgpd.md` é reescrita; F12 no `TODO.md` (`privacy-guardian` 1). DTO estrito da Operação, sem o
  `suspensa_por` da coordenação, em `contracts.test.ts` (`privacy-guardian` 2)
- §6 e cenários: isolamento do gasto lendo, no contexto de A, a execução de B (`tenancy-guardian` 1)
- §10 e guarda das AIAs: por chave de `FUNCOES` com alto risco, por mapa chave → arquivo; "seis funções", não "seis AIAs";
  sinais do Tutor marcados **[pendente]** F9 (`conformidade-reviewer` 3)
- §7c: carga em `justica-entre-escolas.js`, `FASE=sala` e `FASE=reserva`, com zero `LIMITE_DA_EXECUCAO` e o p95 do turno
  (`infra-guardian` 4)
- §9: Governança nas quatro combinações; aba Funções com as duas abrangências e confirmação de retomar; detalhe por tarefa
  no Uso (hoje e mês), não no diálogo dos meses; texto do Analista com o que fazer (`frontend-reviewer` 1 a 4)
- `cenarios.md`: os casos 1 a 13 do `test-engineer` (classificação no limite, Tutor rodando, virada do ano, escola sem ano,
  tentar de novo e pacote, contador em paralelo, hoje × mês, corridas, respostas da §4, banco fora, cerca, telas nomeadas)

### Recomendações

- Preço ausente vale o preço-teto na conferência; o RF4 só prova de fato com a F5c (`llm-integrator`)
- `MOTIVOS_DA_TURMMA` com nome em português e teste de que a chave não chega à tela (`frontend-reviewer`)
- Classificação de privacidade da tabela nova; `ENTIDADES_DE_AUDITORIA_SEM_ESCOLA` no recorder (`privacy-guardian`)
- Rotas com o id da escola no caminho, como o painel (`tenancy-guardian`)
- Cabeçalho da 0079 com a trava dos precedentes; a volta do código com o `execucaoResponseSchema` (`infra-guardian`)
- A escola criada depois da suspensão em todas: a linha global é o registro dela (`privacy-guardian`, `infra-guardian`)

## Rodada 2 — 16/12/2026

**Veredito: REPROVADA**

| Revisor | Veredito | Bloqueantes |
|---|---|---|
| `frontend-reviewer` | APROVADO | 0 |
| `llm-integrator` | APROVADO | 0 |
| `tenancy-guardian` | APROVADO | 0 |
| `privacy-guardian` | APROVADO | 0 |
| `conformidade-reviewer` | REPROVADO | 1 |
| `infra-guardian` | REPROVADO | 2 |
| `test-engineer` | REPROVADO | 1 |

### Correções exigidas na Tech Spec

- §5 Limite, 3: a conferência roda antes de `chamarContando`, fora do `try`; o corte devolve a vaga (`acertar(0)`) e não vira
  `chamadaSemUso` nem erro de chamada; o gasto anterior soma `tentativas` (`infra-guardian` 1)
- §5 Suspensão, 2: retomar numa transação, e em todas audita a global e uma por escola (`infra-guardian` 2)
- §9: os textos do professor que dizem "a coordenação suspendeu" passam a não dizer quem (`conformidade-reviewer` 1)
- `cenarios.md`: o caso de passos com degrau que derruba a contagem por `gasto.tentativas` (`test-engineer` 1); o corte em
  cada saída sem linha nem vaga presa; os textos do professor; a retomada em todas

### Recomendações aplicadas

A cerca da tabela nova como a do incidente, com o leitor da operação (`tenancy-guardian`); a seção 8; "seis funções" no PRD;
relógio fixo no RF7; a leitura do gasto num pedido interativo; o limite de teste injetado na bancada; a carga em
`cenarios.md`; a janela residual da aprovação em §13; o `NAO_ENCONTRADO` do `GET` por escola. Ficam para as tarefas: estados
de carregando, vazio e erro da aba Funções; o `listDaEscola` por `autorParaAEscola`; a linha `:115` de `docs/lgpd.md`; a
retenção da linha global; o item do `TODO.md` para rever os preços-teto com a F5c.

## Rodada 3 — 16/12/2026

**Veredito: REPROVADA** · `infra-guardian` APROVADO; `conformidade-reviewer` REPROVADO (1); `test-engineer` REPROVADO (3)

- §9: a lista fechada de textos deixava de fora o selo "Suspensa pela coordenação" (`Time.tsx`, `TurmaHoje.tsx`,
  `Ferramentas.tsx`) e a pausa do Tutor ao aluno; virou regra geral e guarda sobre `apps/web/src` (`conformidade-reviewer` 1,
  `test-engineer` 3)
- `cenarios.md`: o gasto anterior lido do banco (`count(*)`, custo 0, `anterior.custo` ignorado) e a transação de suspender
  e retomar ganharam cenário com mutação (`test-engineer` 1 e 2)
- Aplicadas do `infra-guardian`: no degrau, só a vaga do menor volta; a linha sem chamada não conta passo

## Rodada 4 — 16/12/2026

**Veredito: APROVADA** · `test-engineer` e `conformidade-reviewer` APROVADO; os outros cinco aprovaram nas rodadas 2 e 3

Aplicadas depois: o gatilho da transação lança só na escola B (tudo ou nada); ações de auditoria próprias da Turmma
(`funcao.suspensa_pela_turmma`, `funcao.retomada_pela_turmma`), já que o catálogo prende uma entidade por ação; a expressão da
guarda escapada; `packages/shared` nos textos desmentidos. Ficam para as tarefas: os contadores `tentativas` e
`descer('modelo_menor')` no corte; o limite com várias tarefas por execução (F9); o par suspensa/retomada da escola criada
no meio, no dossiê (F12).

Correções que mudam o desenho ou critério de aceite do PRD: nenhuma. No PRD, só fato: "seis chamadas", "apelido", "seis funções".

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-16 12:22:25 | 2026-12-16 12:23:38 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | a89042314a3f00884 |
| 2026-12-16 12:22:21 | 2026-12-16 12:23:45 | `llm-integrator` | 1 | AJUSTES NECESSÁRIOS | ab24b905fb2ce52f9 |
| 2026-12-16 12:22:10 | 2026-12-16 12:24:38 | `privacy-guardian` | 1 | REPROVADO | a5387fa4a68f445b9 |
| 2026-12-16 12:22:06 | 2026-12-16 12:24:50 | `tenancy-guardian` | 1 | REPROVADO | af37479fd0322f68c |
| 2026-12-16 12:22:02 | 2026-12-16 12:24:56 | `test-engineer` | 1 | REPROVADO | ac913d0b7ec172650 |
| 2026-12-16 12:22:14 | 2026-12-16 12:26:36 | `conformidade-reviewer` | 1 | REPROVADO | a7a46cbcf210e6729 |
| 2026-12-16 12:22:18 | 2026-12-16 12:26:42 | `infra-guardian` | 1 | REPROVADO | aa8dde56123c0d0d8 |
| 2026-12-16 12:31:33 | 2026-12-16 12:31:53 | `frontend-reviewer` | 2 | APROVADO | a5af7a4b29a59cdfb |
| 2026-12-16 12:31:30 | 2026-12-16 12:32:15 | `llm-integrator` | 2 | APROVADO | a3dc5ce92d294fc01 |
| 2026-12-16 12:31:17 | 2026-12-16 12:32:51 | `tenancy-guardian` | 2 | APROVADO | acb232ca9b33e6dd1 |
| 2026-12-16 12:31:20 | 2026-12-16 12:32:51 | `privacy-guardian` | 2 | APROVADO | abb439645f1217960 |
| 2026-12-16 12:31:23 | 2026-12-16 12:33:45 | `conformidade-reviewer` | 2 | REPROVADO | a17af7a644f842cc1 |
| 2026-12-16 12:31:27 | 2026-12-16 12:33:48 | `infra-guardian` | 2 | REPROVADO | ad8df60a05f6ff6bd |
| 2026-12-16 12:31:13 | 2026-12-16 12:34:17 | `test-engineer` | 2 | REPROVADO | a242597da9d220e56 |
| 2026-12-16 12:35:30 | 2026-12-16 12:36:32 | `conformidade-reviewer` | 3 | REPROVADO | a1de26a7528090026 |
| 2026-12-16 12:35:27 | 2026-12-16 12:37:29 | `infra-guardian` | 3 | APROVADO | a1ba18093c101f89a |
| 2026-12-16 12:35:33 | 2026-12-16 12:38:50 | `test-engineer` | 3 | REPROVADO | a779349e5ef9dca51 |
| 2026-12-16 12:39:05 | 2026-12-16 12:40:35 | `test-engineer` | 4 | APROVADO | aeef2b67652915967 |
| 2026-12-16 12:39:08 | 2026-12-16 12:40:38 | `conformidade-reviewer` | 4 | APROVADO | a75dd8c3d7d2edca7 |
