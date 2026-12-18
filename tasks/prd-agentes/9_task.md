# Tarefa 9.0 — A execução da fila para no limite, sem adiar, e conta o que já gastou

**Funcionalidade:** agentes · **Depende de:** 8.0
**Subagentes obrigatórios:** `infra-guardian`, `conformidade-reviewer`, `tenancy-guardian`, `llm-integrator`, `privacy-guardian`
**Porte:** grande

## Objetivo

A execução cortada termina `falhou LIMITE_DA_EXECUCAO`, definitiva também no lote; a reentrega e o lote que volta de `pendente`
contam o que a execução já gastou; o que saiu antes do corte fica no consumo; o `GET /v1/execucoes/:id` devolve o código em toda
superfície; a pergunta cortada não conta no freio nem no pacote; o pior caminho de cada tarefa conclui; e
`ia.execucao.no_limite` soma uma vez por execução cortada.

## Contexto necessário

- `techspec.md` §5 "Limite" itens 4, 5 e 6, §7b, §7c (todas as linhas da tabela, menos "Corridas"), §13 (o primeiro risco)
- `prd.md` RF2 (o lote), RF3, RF4, RF5, RF6 (a API e o freio), §7 (a classificação à noite; o turno do Tutor na aula)
- `cenarios.md` §1 (RF2 no lote, RF3 da reentrega, RF4 de integração, RF5, RF6 de API e freio, PRD §7, RF7 do contador, §7c)
- `.claude/rules/80` (itens 7, 9, 10, 11), `30` (itens 4 e 8), `70` (item 4; D36)
- Código: `apps/api/src/ia/execucao.processor.ts` (o docblock de `:77` a `:92`, o log de `:287`, o adiamento de `:337`);
  `apps/api/src/ia/metricas-da-execucao.ts`; `apps/api/src/ia/orcamento.repository.ts` (`trocas`, que exclui `falhou`);
  `packages/shared/src/time/execucao.ts:148` (`execucaoResponseSchema`); `infra/k6/justica-entre-escolas.js`
- Da 8.0: o gateway já lança o código e lê o gasto; aqui é o processador, a bancada e a medida

## Subtarefas

- [x] 9.1 — O processador grava `falhou LIMITE_DA_EXECUCAO`, definitivo também no lote (sem adiar); a classificação soma
  `falhas_seguidas`; `ia.execucao.no_limite{escola,tarefa}` só quando o `update` devolve a linha; o log só com ids
- [x] 9.2 — `execucaoResponseSchema` aceita o código; a ferramenta, a proposta, o Tutor e o Analista o devolvem como `falhou`
- [x] 9.3 — A bancada `FilaDeIa` aceita uma tarefa de teste com `limiteDaExecucao` próprio
- [x] 9.4 — `docs/runbook.md`, "Voltar o código depois da agentes 9.0 (rollback)": os dois tamanhos da volta (só a 9.0; além da 8.0, o `GET` da cortada com erro interno e a pergunta do Tutor fora da supervisão), o bloco de leitura `volta-da-9.0` e, com escola na lista, a volta só até a 8.0; com os casos que os provam
- [x] 9.5 — A carga `infra/k6/justica-entre-escolas.js`, `FASE=sala` e `FASE=reserva`: zero `LIMITE_DA_EXECUCAO` no banco e o p95 do
  turno contra a base (a §7c a pôs "na tarefa do gateway": esta é a que fecha o caminho do gateway ao banco)
- [x] 9.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/ia/execucao.processor.ts` | alterado |
| `apps/api/src/ia/metricas-da-execucao.ts` | alterado |
| `apps/api/src/ia/limite-da-execucao.int.test.ts` | novo |
| `apps/api/src/ia/execucao-interrompida.int.test.ts` | alterado |
| `apps/api/src/ia/orcamento-teto.int.test.ts` | alterado |
| `apps/api/test/fila-de-ia.fixture.ts` | alterado |
| `apps/api/src/material/classificacao.int.test.ts` | alterado |
| `apps/api/src/tutor/tutor.int.test.ts` | alterado |
| `apps/api/src/governanca/analista.int.test.ts` | alterado |
| `packages/shared/src/time/execucao.ts` | alterado |
| `packages/shared/src/time/execucao.test.ts` | alterado |
| `infra/k6/justica-entre-escolas.js` | alterado |
| `docs/runbook.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| corte sem chamada no lote | integração | grava a linha; `falhou`, sem adiar | `IA_INDISPONIVEL` adia; `ia.lote.adiado` não soma | `limite-da-execucao.int.test.ts` › o lote › o corte antes da primeira chamada grava a linha sem chamada e termina `falhou LIMITE_DA_EXECUCAO`, sem adiar |
| o job do corte | integração | não volta à fila | | `limite-da-execucao.int.test.ts` › o lote › o job do corte termina e não volta à fila |
| reentrega depois da segunda chamada recusada | integração | só uma sai; termina no limite | limite 3 injetado; erro adiável | `limite-da-execucao.int.test.ts` › o lote › a reentrega do lote que voltou a `pendente` conta o que a primeira passada gastou |
| pior caminho, por tarefa | integração | conclui | passos 5 reprova | `limite-da-execucao.int.test.ts` › o pior caminho de cada tarefa conclui pelo processador, nove tarefas × dois casos (`<tarefa>: todas as chamadas do pior caminho saem…` e `<tarefa>: com um passo a menos no limite…`) |
| Tutor `assunto_delicado` no pior caminho | integração | conclui e grava `atencao_humana` | | `limite-da-execucao.int.test.ts` › o pior caminho… › o Tutor com `assunto_delicado` na última chamada do pior caminho |
| cortada na terceira chamada | integração | as duas linhas, com custo | | `limite-da-execucao.int.test.ts` › o lote › cortada na terceira chamada |
| as duas linhas no orçamento do mês | integração | entram na soma | | `limite-da-execucao.int.test.ts` › o lote › cortada na terceira chamada (a soma de `OrcamentoDoMesRepository`) |
| `GET /v1/execucoes/:id`, ferramenta cortada | integração | `LIMITE_DA_EXECUCAO` | não `ERRO_INTERNO` | `limite-da-execucao.int.test.ts` › o corte nas quatro superfícies › a ferramenta cortada |
| o mesmo, na proposta | integração | idem | | `limite-da-execucao.int.test.ts` › o corte nas quatro superfícies › a proposta do Assistente cortada |
| o mesmo, no turno do Tutor | integração | idem | | `limite-da-execucao.int.test.ts` › o corte nas quatro superfícies › o turno do Tutor › cortado |
| o mesmo, no resumo do Analista | integração | idem | | `limite-da-execucao.int.test.ts` › o corte nas quatro superfícies › o resumo do Analista cortado |
| `execucaoResponseSchema` com o código | unidade | aceita | | `packages/shared/src/time/execucao.test.ts` › o corte (`LIMITE_DA_EXECUCAO`) é um erro possível em toda tarefa… |
| pedido novo depois do corte | integração | outro `execucaoId`, conclui | a mesma chave devolve a cortada | `limite-da-execucao.int.test.ts` › o turno do Tutor › a pergunta em andamento conta no freio e no pacote…, e uma nova chamada… conclui |
| freio em 1: a cortada e uma nova | integração | a nova é aceita | | `limite-da-execucao.int.test.ts` › o turno do Tutor › a pergunta em andamento conta no freio… (a nova é aceita e conclui) |
| pacote da turma no limite menos um | integração | a cortada não consome | | `limite-da-execucao.int.test.ts` › o turno do Tutor › o pacote da turma no limite menos um |
| classificação cortada | integração | a seção fica sem classificação | | `classificacao.int.test.ts` › o corte da execução (`LIMITE_DA_EXECUCAO`) é definitivo |
| classificação cortada, `falhas_seguidas` | integração | + 1 em cada seção | a de outra execução não soma | `classificacao.int.test.ts` › o corte da execução (`LIMITE_DA_EXECUCAO`) é definitivo (a seção de outra execução fica em 0) |
| duas entregas; a primeira cortada perde o `update` | integração | contador `ia.execucao.no_limite` = 0 | ordem pelo sinal do falso | `limite-da-execucao.int.test.ts` › o lote › a corrida (RF7) |
| o corte que vence | integração | contador + 1, com escola e tarefa | | `limite-da-execucao.int.test.ts` › o lote › o corte antes da primeira chamada… (contador 1, escola e tarefa) e uma vez em cada superfície |
| log do corte | integração | só ids e códigos | | `limite-da-execucao.int.test.ts` › o lote › o corte antes da primeira chamada… (o log com os ids) e o turno do Tutor cortado (sem o texto da pergunta) |
| volta além da 9.0 (antes da 8.0): o `GET` e a supervisão | integração e unidade | o `erro` que o esquema não conhece dá erro interno, curto e tipado, só para quem pediu; o critério de antes da 8.0 não conta o corte como "sem resposta" | o código da 8.0 conta (a volta só da 9.0 não esconde nada) | `limite-da-execucao.int.test.ts` › a volta do código (rollback)…; `packages/shared/src/tutor/passageiros.test.ts` › a volta do código para antes da 8.0 tira da supervisão a pergunta cortada… |
| volta: o bloco de SQL de leitura | integração | lista por escola as perguntas do Tutor cortadas, só ids e contagens; vazia sem corte | outro código, outra tarefa e escola sem corte ficam fora | `apps/api/test/volta-da-9-0.int.test.ts` (os dois casos) |
| veredito da carga | unidade | um corte reprova; zero passa | | `infra/test/carga.test.ts` › uma execução cortada no limite reprova a fase…, a execução cortada no limite reprova a janela…, e as descrições dos dois relatórios |
| [C] `--so=sala` e `--so=reserva` | carga | zero cortes; p95 do turno contra a base | "Caso": comando, data, números, máquina | 17/12/2026, Linux 7.3 com 12 núcleos, o host de desenvolvimento, nenhum portão ou e2e de outro andar rodando na hora (as pilhas `educa-teste-*` de pé, paradas), load de 1 minuto de 1,9 a 2,3 na largada da `sala` e de 3,9 a 4,1 na da `reserva` (resto da corrida de antes: nenhum processo na CPU; os outros andares só voltaram depois). **`sala`**: `node infra/scripts/carga.ts --so=sala` (`flock /tmp/educa-carga.lock`), 19:22, passou, 9 min: 0 `LIMITE_DA_EXECUCAO` no banco e 0 no k6 (`execucoes_no_limite` `count==0`), 0 "indisponível", 26 interrompidas pelo `kill -9` (teto lido antes: 50) e nenhuma outra falha; 1.330 turnos, 34 ferramentas e 128 propostas; p95 do turno do Tutor no banco de 6.109 a 6.144 ms nas dez escolas e de 7,12 s no k6, contra a base registrada em `docs/infra.md` seção 10, "a carga da manhã" (corrida de 16/11/2026: 6,11 a 6,17 s no banco, 7,15 s no k6): sem diferença; espera p95 do Tutor de 67 a 91 ms e da ferramenta de 116 a 195 ms. **`reserva`**: `node infra/scripts/carga.ts --so=reserva`, passou, 12 min: 0 `LIMITE_DA_EXECUCAO` em nenhuma das cinco janelas (controle, 5xx, prazo, 429, balde) e 0 no k6; 0 "indisponível", 0 prazo esgotado, 0 outras; p95 do turno do Tutor de 6.137 ms no controle (a referência) e de 6.232, 6.180 e 6.589 ms nas quedas (o limite é a referência mais 1 s: 7.137 ms), e 14.076 ms na janela do balde cheio, que o cenário mede à parte. Hash argon2 (mediana de 20, no host): 31,3 ms antes e 34,1 ms depois da `sala`; 33,5 ms antes e 36,8 ms logo depois da `reserva` (35,9 e 33,5 ms nas duas medidas seguintes, já com outro andar voltando à CPU): o cenário não passa pelo hash de senha (`docs/infra.md` seção 10, a corrida de 16/11), e a leitura fica registrada, sem entrar no critério. `cpu.stat` das APIs só na `reserva` (amostrado a cada 10 s, 71 amostras): `educa-carga-api-1-1` 70 de 3.722 períodos limitados (1,9 %, 5,3 s) e `educa-carga-api-2-1` 71 de 3.682 (1,9 %, 5,2 s); a `sala` não o leu (os containers somem ao fim da fase, e o script não o amostra): a rodada da `sala` não cumpre a condição 3 do runbook e vale como medida, não como o registro completo |
| não se aplica | — | isolamento: `daExecucao` (8.0) | | não se aplica |

## Como testar

- Lote e reentrega: `apps/api/src/ia/orcamento-teto.int.test.ts` (a bancada `FilaDeIa`, `entregarDeNovo`, o relógio) e
  `execucao-interrompida.int.test.ts › duplicada em corrida: a segunda entrega acha \`rodando\` e encerra…` (l. 360, com
  `modeloContado(fila, { segurar: true })`), que é o molde do contador com corrida.
- Classificação: `apps/api/src/material/classificacao.int.test.ts › a recusa de soberania é definitiva: \`falhou\` na hora, sem adiar e
  sem somar \`falhas_seguidas\`` (aqui soma).
- Freio: `execucao-interrompida.int.test.ts › fora do freio: a linha estimada não leva o aluno, e a pergunta da execução interrompida não
  conta no dia`.
- Comando: `npx vitest run --project integracao apps/api/src/ia/limite-da-execucao.int.test.ts`.
- Carga: `docs/runbook.md`, "Quando a carga vale como registro"; a coluna "Caso" leva o comando, a data, os números e a máquina.
- Armadilha: o lote que volta a `pendente` precisa de um erro adiável de verdade (5xx ou prazo, não `sem_vaga`), como o `cenarios.md` diz.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

**Estimativa de custo (regra 30; D39).** Sem chamada nova: a 9.0 não chama modelo nem muda o que cada chamada custa. Ela só faz o processador respeitar o teto por execução que a 8.0 declarou, e o consumo do que já saiu antes do corte continua gravado e somado ao mês. O teto por execução é o `limiteDaExecucao` de cada tarefa (R$ = `custoMicros` / 1.000.000, o pior caminho legítimo mais 10%), e a conta por aluno e por professor é a da 8.0 e da Tech Spec §7:

| Tarefa | Passos | Teto por execução |
|---|---|---|
| `turno_do_tutor` | 4 | R$ 0,23 |
| `classificar_secoes` | 4 | R$ 1,05 |
| `gerar_atividade_objetiva` | 6 | R$ 3,55 |
| `gerar_plano_de_aula` | 6 | R$ 3,00 |
| `gerar_rubrica` | 6 | R$ 1,55 |
| `adaptar_atividade` | 6 | R$ 3,00 |
| `propor_ferramenta` | 6 | R$ 0,28 |
| `relatorio_da_correcao` | 6 | R$ 0,18 |
| `resumo_do_analista` | 6 | R$ 41,00 |

A carga (9.5) usa o adaptador falso com 3.000 + 250 tokens por chamada: nenhuma chamada paga.

## Fora do escopo desta tarefa

A contagem e o alerta da Operação (10.0). As mensagens nas telas (11.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| O processador **já** tratava o corte como definitivo no lote (`codigoDaFalha` vem do `DomainException`, e `adiavelNoLote` só adia `IA_INDISPONIVEL`): a 9.0 não mudou essa decisão, **provou-a** (o corte antes da primeira chamada, o job que termina sem `JobAdiadoError`, o contraste com `IA_INDISPONIVEL`) e a prendeu por mutação | a subtarefa 9.1 supunha código a escrever; o que faltava era o contador, o log e o gancho da classificação | `techspec.md` §5, parágrafo "Ao implementar a 9.0", (a); `cenarios.md` §1, RF2 "No lote, o mesmo corte sem chamada" |
| `ia.execucao.no_limite` é métrica registrada (`METRICS.execucaoNoLimite`, `ia_execucao_no_limite_total`, com a escola nos rótulos), e o painel `fundacao.json` ganhou um gráfico dela (id 76; os de baixo desceram 8) | a guarda "toda métrica do código tem painel" (`infra/test/painel.test.ts`) recusa métrica sem painel; o alerta e a contagem da Operação seguem sendo da 10.0 | `techspec.md` §5, "Ao implementar a 9.0", (b); `cenarios.md` §1, RF7 "Contador" |
| A linha de consumo do corte é **uma só**: a da chamada que saiu, quando ela existe (com o código dela, `IA_SAIDA_INVALIDA` na saída inválida); a linha sem chamada, sem token e sem provedor só existe quando nada saiu na passada | o gateway grava uma linha por pedido, e o corte depois de uma chamada não ganha linha própria; o que importa (o gasto fica no consumo e no mês) está provado | `techspec.md` §5, "Ao implementar a 9.0", (c); `cenarios.md` §1, RF5 "Cortada na terceira chamada" |
| O RF7 do contador: a segunda entrega grava a linha estimada da interrompida, que **já é gasto** da execução, e por isso a primeira, ao ser solta, é cortada na primeira chamada que lhe resta (não na repetição) | o caso da spec supunha a repetição batendo no limite; o resultado que importa (contador a zero e nenhum log, pela cláusula `passou`) é o mesmo | `techspec.md` §5, "Ao implementar a 9.0", (d); `cenarios.md` §1, RF7 "Contador: duas entregas" |
| As quatro superfícies, o Tutor de ponta a ponta e o pacote são provados em `limite-da-execucao.int.test.ts`, pelas rotas e pelo worker de verdade, com o gasto da execução **semeado** em `consumo_ia` até o limite do catálogo; `tutor.int.test.ts`, `analista.int.test.ts`, `orcamento-teto.int.test.ts` e `execucao-interrompida.int.test.ts` **não foram alterados** | cortar o turno do Tutor e o resumo do Analista sem inventar tarefa exige o gasto do catálogo; os quatro arquivos têm mais de mil linhas e outra bancada (a `semConsumir`, com o gateway que o caso escolhe, é a do arquivo novo); o molde de cada caso foi mantido | `techspec.md` §5, "Ao implementar a 9.0", (e); `cenarios.md` §1, RF6 (a linha nova do Tutor) |
| A bancada ganhou, em `GatewayDaBancada`, `precos`, `comMenor` e `gastandoOPior`, e exporta `tarefaComLimite` (a cópia da tarefa com o `limiteDaExecucao` do caso) | o pior caminho de seis passos só existe com o menor ligado e com o adaptador gastando o pior caso; a bancada de antes, sem balde, mandava o 429 direto à reserva | `techspec.md` §5, "Ao implementar a 9.0", (f); `cenarios.md` §1, RF4 "O pior caminho montado no falso" |
| A volta tem **dois tamanhos**: só a 9.0 (o código da 8.0, que já aceita o código no esquema e já o conta em `SEM_RESPOSTA_DO_TUTOR`) não esconde nada nem faz o `GET` falhar; a 8.0 também faz o `GET` de quem pediu a cortada responder erro interno **e tira a pergunta do Tutor cortada da supervisão do professor** (só `PASSAGEIROS` contam no código de antes). O runbook diz isso, recomenda voltar só até a 8.0, e dá um bloco de SQL **só de leitura** (`volta-da-9.0`: as perguntas cortadas por escola, só ids e contagens) e, com escola na lista, a volta só até a 8.0 (a volta além dela sobe ao Joaquim); **não há** `update` que reescreva o `erro`, e os casos são o `GET` com `erro` desconhecido, o critério antigo de `PASSAGEIROS` e o bloco de leitura, e não mais um enum montado no teste (que provava só a si) | a primeira versão do runbook voltava para antes da 8.0 sem dizer que a supervisão perdia a pergunta cortada (regra 70, item 4; D8, D47), e o caso do esquema era uma asserção que sempre passava; o reescrever do `erro` continua proibido, porque apagaria a contagem do corte. A saída de suspender o Tutor saiu na rodada 2: ela não devolve ao professor a pergunta já cortada (D36), e a suspensão da Turmma não vale na imagem de antes da agentes. | `techspec.md` §5, "Ao implementar a 9.0", (g); `techspec.md` §7c, linha "Migration e volta" (que o runbook cumpre); `cenarios.md: não descreve` (a volta é o runbook, e os casos estão em `limite-da-execucao.int.test.ts`, `passageiros.test.ts` e `volta-da-9-0.int.test.ts`) |
| Arquivos além dos previstos: `packages/core/src/telemetry/metrics.ts` e `metrics.test.ts`, `tools/testes/metricas.ts`, `infra/test/metricas.int.test.ts`, `infra/grafana/paineis/fundacao.json`, `apps/api/src/material/classificar-secoes.command.ts`, `secoes.repository.ts` (só o docblock), `infra/scripts/carga.ts`, `infra/test/carga.test.ts`, `tasks/prd-agentes/techspec.md`, `cenarios.md` e `TODO.md` | a métrica nova passa por esses cinco lugares (o registro, a lista fechada, os nomes no Prometheus, o teste do medidor e o painel); o gancho da classificação soma `falhas_seguidas` no corte; a carga é julgada pelo banco em `carga.ts`, e o k6 só dá a segunda leitura | `techspec.md` §5, "Ao implementar a 9.0", (b), (h); `cenarios.md` §1 (as linhas alteradas) |
| A carga reprova pelo critério `execucoes_no_limite` (sala) e `no_limite_<janela>` (reserva), lidos do banco, e o corte saiu das "outras falhas"; o k6 ganhou o contador `execucoes_no_limite` com `count==0` nas duas fases | o corte já reprovava, mas como "outra falha" ou "resposta inesperada", sem o nome que o relatório e o runbook citam | `techspec.md` §5, "Ao implementar a 9.0", (h); `cenarios.md` §1, §7c |

## Mutações

--faltando: 0 linhas (34 blocos, 0 motivos)

Cada bloco foi aplicado, com o teste isolado, e deu vermelho (a corrida do `conferirMutacoesDoDocumento`; o bloco da corrida do RF7 usa o caso `a segunda entrega encerra`); as mutações dos testes de integração rodam no banco da bancada (`educa-teste`).

```mutacao
arquivo: apps/api/src/ia/execucao.processor.ts
teste: apps/api/src/ia/limite-da-execucao.int.test.ts › a segunda entrega encerra
falha: noLimiteDe(escola.escolaId, 'classificar_secoes')).toBe(0)
-    if (passou && codigo === ErrorCode.LIMITE_DA_EXECUCAO) {
+    if (codigo === ErrorCode.LIMITE_DA_EXECUCAO) {
```

```mutacao
arquivo: apps/api/src/ia/execucao.processor.ts
teste: apps/api/src/ia/limite-da-execucao.int.test.ts › gerar_rubrica: todas as chamadas do pior caminho
falha: noLimiteDe(escola.escolaId, nome)).toBe(0)
-    if (passou && codigo === ErrorCode.LIMITE_DA_EXECUCAO) {
+    if (passou) {
```

```mutacao
arquivo: apps/api/src/ia/execucao.processor.ts
teste: apps/api/src/ia/limite-da-execucao.int.test.ts › o corte antes da primeira chamada
falha: noLimiteDe(escola.escolaId, 'classificar_secoes')).toBe(1)
    if (passou && codigo === ErrorCode.LIMITE_DA_EXECUCAO) {
-      this.#metricas.noLimite(escolaId, tipo)
      logger.warn({ evento: 'ia.execucao.no_limite', execucaoId, escolaId, tipo, codigo })
```

```mutacao
arquivo: apps/api/src/ia/execucao.processor.ts
teste: apps/api/src/ia/limite-da-execucao.int.test.ts › o corte antes da primeira chamada
falha: expect(doCorte).toHaveLength(1)
      this.#metricas.noLimite(escolaId, tipo)
-      logger.warn({ evento: 'ia.execucao.no_limite', execucaoId, escolaId, tipo, codigo })
    }
```

```mutacao
arquivo: apps/api/src/ia/execucao.processor.ts
teste: apps/api/src/ia/limite-da-execucao.int.test.ts › o corte antes da primeira chamada
falha: expect(await rodar(fila, escola, execucaoId)).toBeUndefined()
-  return comando?.fila === 'lote' && !prazo.aborted && erro.codigoDeIa === ErrorCode.IA_INDISPONIVEL && erro.motivo !== 'soberania'
+  return comando?.fila === 'lote' && !prazo.aborted && (erro.codigoDeIa === ErrorCode.IA_INDISPONIVEL || erro.codigoDeIa === ErrorCode.LIMITE_DA_EXECUCAO) && erro.motivo !== 'soberania'
```

```mutacao
arquivo: apps/api/src/ia/metricas-da-execucao.ts
teste: apps/api/src/ia/limite-da-execucao.int.test.ts › o corte antes da primeira chamada
falha: noLimiteDe(escola.escolaId, 'classificar_secoes')).toBe(1)
-    this.#noLimite.add(1, { [ROTULO_ESCOLA]: escolaId, tarefa })
+    this.#noLimite.add(1, { [ROTULO_ESCOLA]: escolaId })
```

```mutacao
arquivo: apps/api/src/material/classificar-secoes.command.ts
teste: apps/api/src/material/classificacao.int.test.ts › o código do Médio numa seção do Fundamental
-    if (codigo === ErrorCode.IA_SAIDA_INVALIDA || codigo === ErrorCode.LIMITE_DA_EXECUCAO) await new SecoesRepository(tx).somarFalha(execucaoId)
+    if (codigo === ErrorCode.LIMITE_DA_EXECUCAO) await new SecoesRepository(tx).somarFalha(execucaoId)
```

```mutacao
arquivo: apps/api/src/material/classificar-secoes.command.ts
teste: apps/api/src/material/classificacao.int.test.ts › o corte da execução
-    if (codigo === ErrorCode.IA_SAIDA_INVALIDA || codigo === ErrorCode.LIMITE_DA_EXECUCAO) await new SecoesRepository(tx).somarFalha(execucaoId)
+    if (codigo === ErrorCode.IA_SAIDA_INVALIDA) await new SecoesRepository(tx).somarFalha(execucaoId)
```

```mutacao
arquivo: packages/core/src/telemetry/metrics.ts
teste: packages/core/src/telemetry/metrics.test.ts
  METRICS.execucaoInterrompida,
-  METRICS.execucaoNoLimite,
```

```mutacao
arquivo: tools/testes/metricas.ts
teste: infra/test/painel.test.ts › toda consulta do painel usa uma métrica
-  execucaoNoLimite: ['ia_execucao_no_limite_total'],
+  execucaoNoLimite: ['ia_execucao_no_limite'],
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › uma execução cortada no limite reprova a fase
-  if (resultado.noLimite > 0) reprovacoes.push({ criterio: 'execucoes_no_limite', detalhe: `sala: ${resultado.noLimite} execuções terminaram LIMITE_DA_EXECUCAO, e o limite da tarefa é o pior caminho legítimo` })
+  if (resultado.noLimite > 99) reprovacoes.push({ criterio: 'execucoes_no_limite', detalhe: `sala: ${resultado.noLimite} execuções terminaram LIMITE_DA_EXECUCAO, e o limite da tarefa é o pior caminho legítimo` })
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › qualquer outra falha, e todo "indisponível"
-  if (resultado.falhasForaDoKill > 0) reprovacoes.push({ criterio: 'falhas_fora_do_kill', detalhe: `sala: ${resultado.falhasForaDoKill} execuções falharam com outro erro que não EXECUCAO_INTERROMPIDA nem LIMITE_DA_EXECUCAO` })
+  if (resultado.falhasForaDoKill > 99) reprovacoes.push({ criterio: 'falhas_fora_do_kill', detalhe: `sala: ${resultado.falhasForaDoKill} execuções falharam com outro erro que não EXECUCAO_INTERROMPIDA nem LIMITE_DA_EXECUCAO` })
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › threshold do k6 cruzado reprova com o nome da fase
-  const saidaEsperada = resultado.k6.cruzados.length > 0 ? CODIGO_THRESHOLD_CRUZADO : 0
+  const saidaEsperada = 0
   if (resultado.k6.codigo !== saidaEsperada) reprovacoes.push({ criterio: 'k6_sala', detalhe: `sala: k6 saiu com ${resultado.k6.codigo}, e o resumo pedia ${saidaEsperada}` })
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › threshold do k6 cruzado reprova com o nome da fase
   const saidaEsperada = resultado.k6.cruzados.length > 0 ? CODIGO_THRESHOLD_CRUZADO : 0
-  if (resultado.k6.codigo !== saidaEsperada) reprovacoes.push({ criterio: 'k6_sala', detalhe: `sala: k6 saiu com ${resultado.k6.codigo}, e o resumo pedia ${saidaEsperada}` })
+  if (resultado.k6.codigo === saidaEsperada) reprovacoes.push({ criterio: 'k6_sala', detalhe: `sala: k6 saiu com ${resultado.k6.codigo}, e o resumo pedia ${saidaEsperada}` })
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › o resultado da sala separa as falhas do banco
-    noLimite: falhas['LIMITE_DA_EXECUCAO'] ?? 0,
+    noLimite: falhas['LIMITE_DA_EXECUCAO'] ?? 1,
    indisponiveis: falhas['IA_INDISPONIVEL'] ?? 0,
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › o resultado de cada janela separa as falhas do banco
-    noLimite: falhas['LIMITE_DA_EXECUCAO'] ?? 0,
+    noLimite: falhas['LIMITE_DA_EXECUCAO'] ?? 1,
    outrasFalhas: Object.entries(falhas)
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › o resultado de cada janela separa as falhas do banco
-      .filter(([erro]) => erro !== 'IA_INDISPONIVEL' && erro !== 'IA_TEMPO_ESGOTADO' && erro !== 'EXECUCAO_INTERROMPIDA' && erro !== 'LIMITE_DA_EXECUCAO')
+      .filter(([erro]) => erro !== 'IA_TEMPO_ESGOTADO' && erro !== 'EXECUCAO_INTERROMPIDA' && erro !== 'LIMITE_DA_EXECUCAO')
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › o resultado de cada janela separa as falhas do banco
-      .filter(([erro]) => erro !== 'IA_INDISPONIVEL' && erro !== 'IA_TEMPO_ESGOTADO' && erro !== 'EXECUCAO_INTERROMPIDA' && erro !== 'LIMITE_DA_EXECUCAO')
+      .filter(([erro]) => erro !== 'IA_INDISPONIVEL' && erro !== 'EXECUCAO_INTERROMPIDA' && erro !== 'LIMITE_DA_EXECUCAO')
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › o resultado de cada janela separa as falhas do banco
-      .filter(([erro]) => erro !== 'IA_INDISPONIVEL' && erro !== 'IA_TEMPO_ESGOTADO' && erro !== 'EXECUCAO_INTERROMPIDA' && erro !== 'LIMITE_DA_EXECUCAO')
+      .filter(([erro]) => erro !== 'IA_INDISPONIVEL' && erro !== 'IA_TEMPO_ESGOTADO' && erro !== 'LIMITE_DA_EXECUCAO')
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › o resultado de cada janela separa as falhas do banco
-      .filter(([erro]) => erro !== 'IA_INDISPONIVEL' && erro !== 'IA_TEMPO_ESGOTADO' && erro !== 'EXECUCAO_INTERROMPIDA' && erro !== 'LIMITE_DA_EXECUCAO')
+      .filter(([erro]) => erro !== 'IA_INDISPONIVEL' && erro !== 'IA_TEMPO_ESGOTADO' && erro !== 'EXECUCAO_INTERROMPIDA')
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › o resultado da sala separa as falhas do banco
-      .filter(([erro]) => erro !== 'EXECUCAO_INTERROMPIDA' && erro !== 'IA_INDISPONIVEL' && erro !== 'LIMITE_DA_EXECUCAO')
+      .filter(([erro]) => erro !== 'IA_INDISPONIVEL' && erro !== 'LIMITE_DA_EXECUCAO')
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › o resultado da sala separa as falhas do banco
-      .filter(([erro]) => erro !== 'EXECUCAO_INTERROMPIDA' && erro !== 'IA_INDISPONIVEL' && erro !== 'LIMITE_DA_EXECUCAO')
+      .filter(([erro]) => erro !== 'EXECUCAO_INTERROMPIDA' && erro !== 'LIMITE_DA_EXECUCAO')
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › o resultado da sala separa as falhas do banco
-      .filter(([erro]) => erro !== 'EXECUCAO_INTERROMPIDA' && erro !== 'IA_INDISPONIVEL' && erro !== 'LIMITE_DA_EXECUCAO')
+      .filter(([erro]) => erro !== 'EXECUCAO_INTERROMPIDA' && erro !== 'IA_INDISPONIVEL')
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › a execução cortada no limite reprova a janela
-  if (medida.noLimite > 0) reprovacoes.push({ criterio: `no_limite_${nome}`, detalhe: `reserva: ${medida.noLimite} execuções terminaram LIMITE_DA_EXECUCAO na janela ${nome}, e a queda do principal gasta no máximo o pior caminho que o limite cobre` })
+  if (medida.noLimite > 99) reprovacoes.push({ criterio: `no_limite_${nome}`, detalhe: `reserva: ${medida.noLimite} execuções terminaram LIMITE_DA_EXECUCAO na janela ${nome}, e a queda do principal gasta no máximo o pior caminho que o limite cobre` })
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › qualquer outro erro em qualquer janela reprova
-  if (medida.outrasFalhas > 0) reprovacoes.push({ criterio: `falhas_${nome}`, detalhe: `reserva: ${medida.outrasFalhas} execuções falharam na janela ${nome} com outro erro que não IA_INDISPONIVEL, IA_TEMPO_ESGOTADO, EXECUCAO_INTERROMPIDA nem LIMITE_DA_EXECUCAO` })
+  if (medida.outrasFalhas > 99) reprovacoes.push({ criterio: `falhas_${nome}`, detalhe: `reserva: ${medida.outrasFalhas} execuções falharam na janela ${nome} com outro erro que não IA_INDISPONIVEL, IA_TEMPO_ESGOTADO, EXECUCAO_INTERROMPIDA nem LIMITE_DA_EXECUCAO` })
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › o relatório da fase traz, por janela
-    `  no limite da execução (LIMITE_DA_EXECUCAO), por janela: ${resultado.janelas.map((medida) => `${medida.janela} ${medida.noLimite}`).join(', ')}; k6: ${resultado.k6.noLimite ?? 0}`,
+    `  no limite da execução (LIMITE_DA_EXECUCAO), por janela: ${resultado.janelas.map((medida) => `${medida.janela} ${medida.noLimite}`).join(', ')}; k6: ${resultado.k6.noLimite ?? 1}`,
```

```mutacao
arquivo: infra/scripts/carga.ts
teste: infra/test/carga.test.ts › o que o banco leu e o que o k6 viu
-    `  execuções interrompidas pelo kill -9: ${resultado.interrompidas} (teto lido antes: ${resultado.tetoDeInterrompidas}); outras falhas: ${resultado.falhasForaDoKill}; "indisponível": ${resultado.indisponiveis}; no limite da execução: ${resultado.noLimite} (k6: ${resultado.k6.noLimite ?? 0})`,
+    `  execuções interrompidas pelo kill -9: ${resultado.interrompidas} (teto lido antes: ${resultado.tetoDeInterrompidas}); outras falhas: ${resultado.falhasForaDoKill}; "indisponível": ${resultado.indisponiveis}; no limite da execução: ${resultado.noLimite} (k6: ${resultado.k6.noLimite ?? 1})`,
```

```mutacao
arquivo: apps/api/src/ia/execucoes.service.ts
teste: apps/api/src/ia/limite-da-execucao.int.test.ts › a volta do código
falha: expect(lida.status).toBe(500)
-    return execucaoResponseSchema.parse({ id: execucao.id, tarefa: execucao.tarefa, estado: execucao.estado, resultado, erro: execucao.erro })
+    return { id: execucao.id, tarefa: execucao.tarefa, estado: execucao.estado, resultado, erro: execucao.erro } as never
```

```mutacao
arquivo: packages/shared/src/tutor/passageiros.ts
teste: packages/shared/src/tutor/passageiros.test.ts › a volta do código para antes da 8.0 tira da supervisão a pergunta cortada
falha: expect(contaNoCodigoAnterior(ErrorCode.LIMITE_DA_EXECUCAO)).toBe(false)
-  ErrorCode.ERRO_INTERNO,
+  ErrorCode.ERRO_INTERNO,
+  ErrorCode.LIMITE_DA_EXECUCAO,
 ]
```

```mutacao
arquivo: infra/k6/justica-entre-escolas.js
teste: infra/test/carga.test.ts › o k6 da `reserva` dá a carga da sala em estágios
    // Nenhuma execução da manhã para no limite da tarefa (agentes, 9.0).
-    execucoes_no_limite: ['count==0'],
  }
```

```mutacao
arquivo: infra/k6/justica-entre-escolas.js
teste: infra/test/carga.test.ts › o k6 da `reserva` dá a carga da sala em estágios
-  const thresholds = { execucoes_no_limite: ['count==0'] }
+  const thresholds = {}
```

```mutacao
arquivo: infra/k6/justica-entre-escolas.js
teste: infra/test/carga.test.ts › o k6 da `reserva` dá a carga da sala em estágios
  else if (desfecho === 'EXECUCAO_INTERROMPIDA') execucoesInterrompidas.add(1, { escola, grupo })
-  else if (desfecho === 'LIMITE_DA_EXECUCAO') execucoesNoLimite.add(1, { escola, grupo })
  else respostasInesperadas.add(1, { grupo, status: desfecho })
```

```mutacao
arquivo: apps/api/src/ia/execucao.processor.ts
teste: apps/api/src/material/classificacao.int.test.ts › duas entregas ao mesmo tempo e a saída da primeira inválida
-        if (marcou) await comando?.aoFalharDefinitivo?.(codigo, tx, execucaoId)
+        await comando?.aoFalharDefinitivo?.(codigo, tx, execucaoId)
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-9-0.int.test.ts › sem pergunta cortada
falha: expect(await lista()).toEqual([])
 -- volta-da-9.0: as perguntas do Tutor cortadas por escola, antes de voltar além da 9.0
 select escola_id, count(*) as cortadas
   from execucao_agente
-  where tarefa = 'turno_do_tutor' and estado = 'falhou' and erro = 'LIMITE_DA_EXECUCAO'
+  where tarefa = 'turno_do_tutor' and estado = 'falhou' and erro is not null
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| implementador (autoria) | o `increase` do Prometheus não conta o primeiro ponto de uma série nova (o primeiro corte de uma escola e tarefa nasce em 1), e o contador zera na troca de worker: o alerta da 10.0 precisa tratar isso | `TODO.md`, última linha, "agentes, tarefa 9.0" (dono: a 10.0) |
| implementador (autoria), do `infra-guardian` da 8.0 | histograma de duração e contador de falha da leitura do gasto (`daExecucao`): a 9.0 mede só o corte | `TODO.md`, a linha "agentes, tarefa 8.0, rodada 1, `infra-guardian`" (dono passou a ser a 10.0, ou quem mexer na leitura) |
| implementador (autoria), do `conformidade-reviewer` da 8.0 | não liberar o Tutor a escola nenhuma entre a 8.0 e a 11.0: a mensagem "com um pedido menor" chegaria ao aluno sem o tratamento da tela | 11.0; a liberação por escola é do Orquestrador, e vai no relatório da tarefa |
| implementador (autoria) | o alerta, a contagem da Operação e as mensagens nas telas | 10.0 e 11.0 (o "Fora do escopo" desta tarefa) |
| llm-integrator (1ª) | O corte que deixa a seção sem classificação por `falhas_seguidas` é falha nossa: o alerta da 10.0 tem de distingui-lo da saída inválida, e o runbook da 10.0 dizer o que fazer | 10.0 (o alerta e a contagem da Operação são dela); `TODO.md`, "agentes, tarefa 9.0, rodada 1, `llm-integrator`" |
| llm-integrator (1ª) | Os quatro arquivos (`tutor.int.test.ts`, `analista.int.test.ts`, `orcamento-teto.int.test.ts`, `execucao-interrompida.int.test.ts`) não foram alterados | Nada a fazer: a cobertura equivalente está no arquivo novo, e a divergência está registrada em "Divergências resolvidas" |
| infra-guardian (1ª) | `infra/scripts/carga.ts` amostrar o `cpu.stat` das APIs também na fase `sala`, antes de a fase derrubar os containers | `TODO.md`, "agentes, tarefa 9.0, rodada 1, `infra-guardian`" (muda a ferramenta de carga); a rodada da `sala` fica registrada como medida |
| infra-guardian (1ª) | O painel 76 usa `increase`, que não conta o primeiro corte de uma série nova nem sobrevive à troca de worker | 10.0: já está no `TODO.md` ("agentes, tarefa 9.0") e acima |
| infra-guardian (1ª) | A leitura do gasto (`daExecucao`) segue sem histograma de duração e sem contador de falha; medir antes de liberar o Tutor a alguma escola | 10.0: já está no `TODO.md` ("agentes, tarefa 8.0, rodada 1, `infra-guardian`"); a liberação por escola é do Orquestrador |
| privacy-guardian (1ª) | O rótulo `escola_id` na métrica e na legenda do painel 76 segue o padrão da lista `METRICS_WITH_ESCOLA`; se a contagem da Operação na 10.0 mostrar o nome da escola, isso cabe ao painel da equipe (D76), não ao Grafana | Só registro, sem mudança: 10.0 |
| conformidade-reviewer (1ª) | Registrar na AIA do Tutor que o turno cortado antes de o modelo classificar `assunto_delicado` (D36) não gera `atencao_humana` e chega ao professor só como "sem resposta" | `TODO.md`, "agentes, tarefa 9.0, rodada 1, `conformidade-reviewer`" (dono: a tarefa que tocar `docs/aia/` do Tutor, ou a 11.0) |
| conformidade-reviewer (1ª) | Manter os casos que provam que o turno cortado não repete o texto na resposta nem no log | Nada a fazer: já estão bem cobertos |
| revisor-geral (1ª) | O `TODO.md` passou o dono do histograma e do contador de falha da leitura do gasto para a 10.0, mas a `10_task.md` não o menciona | Orquestrador: vai no relatório do Implementador, para a 10.0 incluir o item ou ter outro dono (a `10_task.md` não é desta tarefa) |
| revisor-geral (1ª), test-engineer (1ª) | A rodada `reserva` largou com load de 1 minuto de 3,9 a 4,1, acima do ~2 da condição 1 do runbook, e a `sala` não leu o `cpu.stat` (condição 3); validade da linha [C] como registro | Do `infra-guardian`, que aprovou sem exigir nova corrida; o "Caso" já diz que a `sala` vale como medida |
| test-engineer (1ª) | Uma prova da classificação cortada de ponta a ponta, com o `ClassificarSecoesCommand` de verdade e sem `comModelo` | `TODO.md`, "agentes, tarefa 9.0, rodada 1, `test-engineer`" |
| privacy-guardian (2ª) | Na Saída 2 do runbook, dizer que o motivo da suspensão e o registro da volta levam só o id da escola e a contagem, sem id de aluno nem texto de pergunta | caiu: a Saída 2 saiu (diagnostico-9) |
| infra-guardian (2ª) | O bloco `volta-da-9.0` lê `execucao_agente` sem filtro de escola; medir (`EXPLAIN`) se um dia rodar com o Tutor em uso ou ganhar outro filtro | Registro: roda só na volta, fora do horário letivo, e o índice parcial `execucao_agente_no_limite_idx` o atende; sem mudança |
| infra-guardian (2ª) | O caso da volta prova o 500 do código de agora para um `erro` desconhecido, não executa o código anterior à 8.0 | Registro: o próprio revisor diz que não bloqueia e que o texto do runbook está de acordo com a prova |
| test-engineer (2ª), conformidade-reviewer (2ª), revisor-geral (2ª) | O caso de `passageiros.test.ts` repete a asserção da linha 39 e não roda o `#semResposta` antigo; citar o commit `9159dea0` no comentário, ou rodar o filtro antigo de verdade | `TODO.md`: o revisor que o pediu aprovou, e o outro o chama de "caracterização que serve, porque a mutação a prende" |
| test-engineer (2ª) | `limite-da-execucao.int.test.ts:488`: o trecho `erro:` da regex nunca casa com o JSON (`"erro":`); usar `/Invalid\|invalid_value\|path/` ou tirar o trecho | `TODO.md` (o `test-engineer` aprovou; o arquivo não é tocado por esta ordem) |
| test-engineer (2ª) | A cláusula `estado = 'falhou'` do bloco de SQL não tem caso que a prenda | Registro, sem mudança (o próprio revisor: "uma linha `pendente` com `erro = 'LIMITE_DA_EXECUCAO'` não existe na prática") |
| llm-integrator (2ª) | O corte que soma `falhas_seguidas` é falha nossa: o alerta e o runbook da 10.0 distinguem essa causa da saída inválida | 10.0; já está no `TODO.md` |
| llm-integrator (2ª), test-engineer (1ª) | Prova da classificação cortada de ponta a ponta, com o `ClassificarSecoesCommand` e o gateway reais | `TODO.md`, já registrada na rodada 1 |
| llm-integrator (2ª) | O caso `sem pergunta cortada… lista vazia` não tem mutação própria | Registro: "cobertura extra, não bloqueia" (a ordem r2 deu a ele o bloco em "Mutações") |
| conformidade-reviewer (2ª) | Registrar na AIA do Tutor (`docs/aia/tutor.md`) que o turno cortado antes de classificar `assunto_delicado` não gera `atencao_humana` | `TODO.md`, já registrada na rodada 1 |
| infra-guardian (3ª) | O runbook manda "voltar só até o código da 8.0" sem dizer como obter essa imagem (qual tag ou commit construir); ou registrar que o deploy da agentes precisa de um ponto de volta intermediário | `TODO.md` (para o Joaquim, antes do deploy da agentes) |
| conformidade-reviewer (3ª) | Se a agentes subir num deploy só e houver escola na lista, o plantão fica sem volta de código própria até o Joaquim decidir; dizer no runbook como achá-lo fora do horário | `TODO.md`, na mesma linha da anterior |
| llm-integrator (3ª) | Dizer no runbook o que quem opera pode fazer quando o limite corta o que não devia, até a correção sair (ex.: suspender o Tutor na escola afetada) | `TODO.md` |
| conformidade-reviewer (3ª) | `docs/runbook.md:1758` e `:1769` chamam a mesma volta de "além da 9.0" e de "além da 8.0"; usar uma só, ou "para antes da 8.0" | `TODO.md` (mexer no runbook caducaria as aprovações só por redação) |
| revisor-geral (3ª) | `docs/runbook.md:1769`: "Com escola na lista" abre duas orações seguidas; fundir | `TODO.md`, na mesma linha da anterior |
| privacy-guardian (3ª) | Manter nos registros da volta só a escola e a contagem, sem id de aluno nem texto de pergunta | Atendida pelo texto atual (`docs/runbook.md:1769` e `:1784`); sem mudança |
| infra-guardian (3ª) | O 2º caso de `volta-da-9-0.int.test.ts` herda o estado do caso de cima; escolas próprias o deixariam mais robusto | Registro, sem mudança: o revisor diz "hoje está correto", e o caso passa sozinho |
| test-engineer (3ª) | Comentar no `update … set erro = 'IA_INDISPONIVEL'` do caso que ele só simula "sem corte", para não ser lido como modelo do que o runbook proíbe | `TODO.md` |
| test-engineer (3ª) | A cláusula `estado = 'falhou'` do bloco de SQL segue sem caso que a prenda | Registro, já na rodada 2; sem mudança |
| conformidade-reviewer (3ª) | Seguem em aberto: a AIA do Tutor sobre o turno cortado antes de classificar `assunto_delicado` (D36), e o caso de `passageiros.test.ts`, que não roda o `#semResposta` antigo | Já registradas no `TODO.md` nas rodadas 1 e 2 |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 21:33:16 | 2026-12-17 21:33:40 | `tenancy-guardian` | 1 | APROVADO | a792d5d36e5c861b9 |
| 2026-12-17 21:33:19 | 2026-12-17 21:33:53 | `llm-integrator` | 1 | APROVADO | af61b8905869d1e68 |
| 2026-12-17 21:33:10 | 2026-12-17 21:33:55 | `infra-guardian` | 1 | APROVADO | ac5166f0dcc7efd18 |
| 2026-12-17 21:33:28 | 2026-12-17 21:34:06 | `privacy-guardian` | 1 | APROVADO | a42b859a90f8b4fcb |
| 2026-12-17 21:33:13 | 2026-12-17 21:34:38 | `conformidade-reviewer` | 1 | REPROVADO | ad3ae7da8d8977674 |
| 2026-12-17 21:33:25 | 2026-12-17 21:34:53 | `revisor-geral` | 1 | APROVADO | a1fe3e54f14060482 |
| 2026-12-17 21:33:22 | 2026-12-17 21:36:02 | `test-engineer` | 1 | REPROVADO | ac1e9a5b558a0918d |
| 2026-12-17 22:42:38 | 2026-12-17 22:43:04 | `tenancy-guardian` | 2 | APROVADO | a045f5bd28a61f9f8 |
| 2026-12-17 22:42:54 | 2026-12-17 22:43:11 | `llm-integrator` | 2 | APROVADO | ac466dda567cff889 |
| 2026-12-17 22:42:43 | 2026-12-17 22:43:18 | `privacy-guardian` | 2 | APROVADO | a0b8ca62e5454526c |
| 2026-12-17 22:42:49 | 2026-12-17 22:43:30 | `infra-guardian` | 2 | APROVADO | a75f1d9616ebe214f |
| 2026-12-17 22:42:27 | 2026-12-17 22:43:54 | `test-engineer` | 2 | APROVADO | acdc3726e5b20bad8 |
| 2026-12-17 22:42:33 | 2026-12-17 22:44:10 | `revisor-geral` | 2 | REPROVADO | a7593db5429bdd581 |
| 2026-12-17 22:42:19 | 2026-12-17 22:44:32 | `conformidade-reviewer` | 2 | REPROVADO | a102675ba1e21ebe9 |
| 2026-12-17 23:03:00 | 2026-12-17 23:03:19 | `infra-guardian` | 3 | APROVADO | aed1c9346f74eab36 |
| 2026-12-17 23:03:05 | 2026-12-17 23:03:20 | `tenancy-guardian` | 3 | APROVADO | ad59eeb6d45016340 |
| 2026-12-17 23:02:51 | 2026-12-17 23:03:21 | `revisor-geral` | 3 | APROVADO | a8fdf57eb0362b61b |
| 2026-12-17 23:03:09 | 2026-12-17 23:03:25 | `privacy-guardian` | 3 | APROVADO | a95944683bc231be1 |
| 2026-12-17 23:02:56 | 2026-12-17 23:03:30 | `test-engineer` | 3 | APROVADO | a6a0ffd5184ef3c8c |
| 2026-12-17 23:03:14 | 2026-12-17 23:03:38 | `llm-integrator` | 3 | APROVADO | a8764b2291211c49d |
| 2026-12-17 23:02:45 | 2026-12-17 23:03:42 | `conformidade-reviewer` | 3 | APROVADO | a8a1010e9e695aee3 |
