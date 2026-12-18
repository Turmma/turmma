# Tech Spec — Agentes, a parte mínima do piloto (F11)

**PRD:** `tasks/prd-agentes/prd.md` · **Status:** implementada em 18/12/2026 (revisada em 16/12, rodada 4) · Testes e telas: `cenarios.md`

Joaquim, 16/12: limite de custo = pior caminho ao **preço-teto por perfil** (rápido R$ 2 e R$ 8 por milhão de tokens de
entrada e saída; os outros R$ 10 e R$ 40), revisto na F5c; a escola sabe da suspensão pela Turmma pela Governança.

## 1. Resumo

O limite é campo da `TaskDefinition`, conferido onde a chamada sai. A suspensão da Turmma é tabela da operação, lida só pela
porta `SuspensaoDeFuncao`. As AIAs têm uma guarda por função.

## 2. Módulos

`packages/core` (`ia/`, `material/agendamento-da-classificacao.repository.ts`, `auditoria/`, o schema, `0079`); `apps/api`
(`ia/`, `operacao/funcoes/` novo, `operacao/painel/`, `governanca/`, `entrega/`, e sai `assistente/suspensoes-da-escola.repository.ts`);
`packages/shared`; `apps/web` (`operacao/`, `areas/coordenacao/governanca/`, `areas/professor/artefatos/`); o alerta em
`infra/grafana/alertas/`; `docs/` (runbook, AIAs, agentes, interface, modelo de dados, lgpd); a guarda nova; `TODO.md`.

## 3. Modelo de dados

```
suspensao_pela_turmma
  id uuid v7 · escola_id uuid null → escola (null = todas) · funcao text (check do catálogo)
  motivo text not null (check MOTIVOS_DA_TURMMA) · suspensa_por text (apelido, FORMATO_OPERADOR) · suspensa_em
  retomada_por text null · retomada_em null
  único parcial (funcao, escola_id) NULLS NOT DISTINCT where retomada_em is null; checks de retomada
```

- **Exceção da regra 10, item 1**, declarada em `docs/modelo-de-dados.md`. Diferente do `incidente`, que usa duas tabelas, é
  uma só: a linha global não tem o que guardar por escola. Cerca no `architecture.test.ts`, como a do incidente:
  tocam a tabela só o `SuspensaoPelaTurmmaRepository` (operação) e o `SuspensaoRepository` (escola: só lê, `escola_id =
  <contexto> or escola_id is null`, sem `@Unscoped`).
  A `suspensao_de_funcao` passa a ser lida só pelo `SuspensaoRepository` e escrita só pelo `GovernancaRepository` (fora a
  leitura do titular, que já existe).
- Sem ano letivo; privacidade `fixo('registro_de_decisao', …)`: as duas como a `suspensao_de_funcao`.
- **Ao implementar a 1.0:** (a) a cerca da `suspensao_de_funcao` (lida só pelo `SuspensaoRepository` e pelo titular, escrita só pelo `GovernancaRepository`) é da 2.0, subtarefa 2.4, porque a Governança e o Assistente ainda a leem direto até a 2.1 e a 2.2; a 1.0 cerca só a tabela nova. (b) A tabela nova **não entra** em `mvp/tables.ts` (`mvpTables` são as dezessete do MVP, todas com `escola_id` NOT NULL): sai por `packages/core/src/index.ts`, como a `correcaoDiscursiva`. (c) Entram também a linha da tabela em `CLASSIFICACAO_DAS_TABELAS` e o nome dela em `tools/guardas/tabelas-do-nucleo.mjs`, o `0079_snapshot.json` e, com a interface ganhando `vigentes()`, os stubs de `SuspensaoDeFuncao` dos testes do gateway e do `funcao-suspension-check`; a migration sobre dado de antes e a trava são provadas num banco descartável (`migracao-agentes.int.test.ts`, §7c). (d) A ordem das vigentes é uma só, `porFuncaoEData` (função e data), nas duas implementações da porta.
- `MOTIVOS_DA_TURMMA`: `incidente`, `erro_recorrente`, `troca_de_modelo_ou_prompt`, `revisao_da_aia`, `a_pedido_da_escola`.
  O nome em português sai de `NOME_DO_MOTIVO_DA_TURMMA`, e a chave nunca chega à tela.
- `auditoria`: ações próprias, `funcao.suspensa_pela_turmma` e `funcao.retomada_pela_turmma` (entidade `suspensao_pela_turmma`,
  `autor_operador`); as da coordenação ficam. O check
  `auditoria_escola_ou_operacao_global` e `ENTIDADES_DE_AUDITORIA_SEM_ESCOLA` aceitam essa entidade sem escola (a linha global).
- `execucao_agente`: índice parcial `(escola_id, concluida_em) where erro = 'LIMITE_DA_EXECUCAO'`.
- `0079`, só expansão, com a trava dos precedentes (0052, 0058, 0062) e o check por `NOT VALID` e `VALIDATE`.

## 4. API

| Método | Rota | Papel | Entrada | Saída |
|---|---|---|---|---|
| GET | `/v1/operacao/funcoes` | operador | — | 7 funções: `{ chave, nome, emTodas: Turmma \| null }` |
| GET | `/v1/operacao/escolas/:id/funcoes` | operador | — | 7 funções: `{ chave, nome, emTodas, naEscola: Turmma \| null, pelaCoordenacao: { suspensaEm, motivo } \| null }` |
| POST | `/v1/operacao/funcoes/:chave/suspender` · `…/retomar` | operador | `{ motivo }` · — | a função, como no `GET` |
| POST | `/v1/operacao/escolas/:id/funcoes/:chave/suspender` · `…/retomar` | operador | `{ motivo }` · — | idem |
| GET | `/v1/operacao/uso` | operador | o de hoje | cada escola ganha `noLimite: { hoje, mes, porTarefa: [{ tarefa, hoje, mes }] }` |
| GET | `/v1/governanca/funcoes` | coordenação | — | cada função ganha `suspensaoPelaTurmma: [{ suspensaEm, motivo, emTodas }]`, até duas |

`Turmma` é `{ suspensaEm, motivo, suspensaPor }` (o apelido só na Operação). Esquemas estritos em `packages/shared`, no
`contracts.test.ts`; nenhum leva `suspensa_por` da coordenação. Escola que não existe, chave fora do catálogo e retomar o que
não está suspenso respondem o mesmo `NAO_ENCONTRADO` (regra 10, item 6). Guard, segundo fator e taxa: os do painel.

Agentes, 3.0 (resolvido na implementação): `GET …/escolas/:id/funcoes` responde `{ funcoes: [...] }` (`funcoesDaEscolaNaOperacaoResponseSchema`), como as outras listas da Operação (`itens`, `meses`), e os dois `POST` respondem `200` com a função, como no `GET` (`funcaoDaEscolaNaOperacaoResponseSchema`). Suspender o que a Turmma já suspendeu na escola devolve a função como está, sem segunda linha e sem segunda auditoria; retomar sem linha vigente da Turmma **nesta escola** é `NAO_ENCONTRADO`, também quando só há a da coordenação ou só a "em todas" (a "em todas" é da 4.0). A escola que não existe é conferida por `EscolaDoCaminhoRepository` (`existe`), uma classe própria, porque a cerca do `PainelRepository` é de três métodos. O log leva só `operacao.funcao.suspensa` e `operacao.funcao.retomada` com os ids do contexto, porque o logger do Nest só emite o nome do evento: a função e o motivo estão na auditoria. `retomar` grava `retomada_em` como `greatest(now(), suspensa_em)`, para o relógio de uma transação que começou antes de a suspensão confirmar não violar o check. `autorDaSessao` e `naEscola` passaram do `painel.service.ts` para `escrita-do-operador.ts`, onde `noContextoDaEscola` roda o trabalho no contexto da escola do caminho.

## 5. Fluxo

**Limite.**

1. `limiteDaExecucao = { passos, custoMicros }`, à mão. Pior caminho: duas voltas de principal recusado por 429 (ao preço
   dele) e menor, a segunda com a correção no teto de `teto-de-entrada.ts`; depois duas na reserva.
   **6 passos** nas tarefas com degrau, **4** no Tutor e na classificação (sem menor). O retry interno do adaptador no 429 não é
   passo (não cobra). Teste: RF4.
   R$ 0,22 no Tutor, R$ 3,42 na atividade, R$ 40,04 no Analista (ao implementar a 8.0, ver abaixo).
2. Antes da primeira chamada, o gateway lê `GastoDaExecucao.daExecucao(execucaoId)`: soma de `tentativas` (a linha sem chamada vale 0) e de
   `custo_micros` de `consumo_ia` da execução, na escola do contexto (`consumo_ia_execucao_idx`). Lê em toda execução (a F9 roda várias tarefas
   numa). Banco fora: `IA_INDISPONIVEL`, `ia.gasto.leitura_falhou`.
3. `conferirPasso` roda em `chamarComDegrau`, antes de cada `chamarContando` e fora do `try` dele: a chamada do modelo da vaga
   (o principal ou o menor do balde cheio) e a do menor no degrau do 429. Confere `anterior.passos + gasto.chamadas.length + 1 ≤
   passos` e `anterior.custo + Σ gasto.chamadas.custoMicros + custo(pedido + teto de saída, preço do modelo que recebe) ≤
   custoMicros`; preço ausente vale o preço-teto. Não cabe: devolve a vaga (`acertar(0)`) e lança `LLMError('LIMITE_DA_EXECUCAO')`
   **sem** `motivo`. O corte não vira `chamadaSemUso` nem erro de chamada do provedor, e não é `semEnvio`: sem chamada, o lote grava
   a linha (sem tokens, sem provedor) e não adia.
4. O processador grava `falhou LIMITE_DA_EXECUCAO`, definitivo também no lote; a classificação soma `falhas_seguidas`. O
   contador `ia.execucao.no_limite{escola,tarefa}` soma só quando o `update` devolve a linha.
5. A reentrega de `rodando` segue `EXECUCAO_INTERROMPIDA`. O lote que voltou a `pendente` (provedor fora) e roda de novo lê o
   gasto do passo 2: é o RF3.
6. A pergunta cortada não conta no freio nem no pacote (`trocas`, `orcamento.repository.ts`, exclui `falhou`). Tentar de
   novo é pedido novo, com `chaveEnvio` nova.

**Ao implementar a 8.0:** (a) o custo da correção do pior caminho é o que `buildMensagens` monta (a resposta anterior no teto de saída da tarefa, `maximoDeTokensDeSaida × 4` caracteres, e oito problemas de 300 caracteres), e não `maximoDeTokensDeSaida` tokens de correção: dá R$ 0,22 no Tutor, **R$ 3,42** na atividade e **R$ 40,04** no Analista (e não R$ 3,54 e R$ 40,16); o `custoMicros` de cada tarefa fica entre o pior caminho e esse valor mais 10%. (b) O corte **não soma em `tentativas`** (`conferirPasso` vem antes de `gasto.tentativas += 1`) e o degrau `modelo_menor` **fica contado** mesmo quando o limite corta o menor (decisão da rodada 4 da revisão da spec, escrita no docblock de `conferirPasso`). (c) "A cada preço de `PRECO_DOS_MODELOS` do perfil" é, até a F5c, cada vigência da tabela dentro do **maior** preço-teto entre os perfis: o mapa do modelo ao perfil só existe com preços reais (`TODO.md`). (d) `GastoDaExecucao` é opcional em `LLMGatewayDependencies`, como a `soberania`: sem ele vale só o gasto da volta, e a fiação de produção é provada nos dois lugares que montam o gateway com o banco (a bancada `FilaDeIa`, que o `ia.module.ts` só nomeia com o símbolo `GASTO_DA_EXECUCAO`, e o provedor do `IaDoWorkerModule`), com o gasto gravado no banco cortando o passo; o Tutor roda pelo mesmo gateway da bancada, e o caso dele prova o limite de 4 passos. (e) O método da leitura chama-se `readGastoAnterior` (a guarda `verbo-de-mercado`, D81). (f) O custo anterior acima do limite corta mesmo quando o passo do adaptador falso custa zero. (g) Os tipos `LimiteDaExecucao`, `GastoAnterior` e `GastoDaExecucao` e a constante `SEM_GASTO_ANTERIOR` moram em `packages/core/src/ia/gasto-da-execucao.ts`, sem importação: em `limite-da-execucao.ts` fechariam um ciclo com `task.ts` e `consumo.ts` (guarda de camadas). O pior caminho montado no falso, por tarefa, é teste de unidade em `limite-da-execucao.test.ts`; a integração com o processador é da 9.0. (h) A supervisão do professor conta o corte do limite como pergunta sem resposta (regra 70, item 4; D8, D47): `SEM_RESPOSTA_DO_TUTOR = [...PASSAGEIROS, LIMITE_DA_EXECUCAO]`, em `packages/shared/src/tutor/passageiros.ts`, é o critério de `#semResposta` em `supervisao.repository.ts` (`semRespostaHoje` e o filtro de `ultimasTrocas`). `LIMITE_DA_EXECUCAO` não entra em `PASSAGEIROS`: repetir o mesmo pedido dá o mesmo corte, e a ferramenta e a conversa não oferecem "Tentar de novo" (elas mostram a mensagem do catálogo, na 11.0; o Tutor e o Analista oferecem, com chave nova); o freio diário e o pacote seguem sem contar a pergunta (RF6). (i) O que impede duas passadas simultâneas da mesma execução não é o limite (que é "verifica e depois age"), e sim a reentrega de `rodando` terminar `EXECUCAO_INTERROMPIDA` sem chamar o modelo (item 5); a corrida com duas entregas em paralelo é o RF7 da 9.0.

**Ao implementar a 9.0:** (a) O processador **já** tratava o corte como definitivo no lote: `codigoDaFalha` vem do `DomainException` (o `LLMError` é um), e `adiavelNoLote` só adia `IA_INDISPONIVEL`. A 9.0 não mudou essa decisão; ela a **prova** (o corte antes da primeira chamada, o job que termina sem `JobAdiadoError`, e o contraste com `IA_INDISPONIVEL`, que adia) e a prende por mutação. O que mudou no código foi o contador `ia.execucao.no_limite{escola_id,tarefa}`, que soma **depois** de o `update` condicional devolver a linha (a execução que perdeu a corrida para a entrega duplicada não soma), o log do corte (só o evento, a execução, a escola, a tarefa e o código) e o gancho da classificação, que soma `falhas_seguidas` também no corte. (b) A métrica é `METRICS.execucaoNoLimite`, com o nome no Prometheus `ia_execucao_no_limite_total` e a escola nos rótulos permitidos; a guarda "toda métrica do código tem painel" (`infra/test/painel.test.ts`) pede um painel agora, e por isso `fundacao.json` ganha o "Execuções de IA cortadas no limite da tarefa" (id 76, na linha nova de y=203, com os painéis de baixo empurrados em 8). **O alerta e a contagem da Operação seguem sendo da 10.0**, e dois cuidados ficam com ela: o `increase` do Prometheus não conta o primeiro ponto de uma série nova (o primeiro corte de uma escola e tarefa nasce a 1 e não é visto), e o contador zera na troca de worker. (c) A linha do consumo é **uma só** quando a chamada saiu e o corte veio depois (a da chamada, com o código dela, `IA_SAIDA_INVALIDA` na saída inválida); a linha sem chamada, sem token e sem provedor, com `LIMITE_DA_EXECUCAO`, só existe quando **nada** saiu na passada. (d) A linha estimada que a segunda entrega da execução interrompida grava já é gasto da execução: a primeira, ao ser solta, é cortada na primeira chamada que lhe resta, e o RF7 prova o contador a zero nessa corrida. (e) As quatro superfícies são provadas pelas **rotas e pelo worker de verdade**, com o gasto da execução semeado em `consumo_ia` até o limite do catálogo (uma linha por passo): o gateway real o lê e corta antes da primeira chamada; é o único jeito de cortar o turno do Tutor e o resumo do Analista sem inventar tarefa. O pior caminho de cada tarefa roda pelo **processador** com a entrada de `piorEntradaDaTarefa`, os dois adaptadores gastando o pior caso (`gastandoOPior`) e o degrau do menor ligado (`comMenor`), e **um passo a menos no limite** corta o mesmo caminho. (f) A bancada `FilaDeIa` ganhou, em `GatewayDaBancada`, `precos`, `comMenor` e `gastandoOPior`, e exporta `tarefaComLimite`: o limite de teste é o da cópia da tarefa que o comando de teste entrega ao gateway (`pedido.tarefa`), e a linha da execução segue com o nome da tarefa do catálogo. (g) A volta tem **dois tamanhos**, e o runbook os separa: voltar só a 9.0 (o código da 8.0, que já tem o código no esquema do `GET` e em `SEM_RESPOSTA_DO_TUTOR`) não esconde nada do professor nem faz o `GET` falhar; voltar também a 8.0 faz dois estragos, um `GET` com erro interno para quem pediu a execução cortada (`limite-da-execucao.int.test.ts`, `a volta do código (rollback)…`) **e a pergunta do Tutor cortada sair da supervisão do professor**, porque o código de antes da 8.0 só conta os `PASSAGEIROS` como "sem resposta" (`passageiros.test.ts`, `a volta do código para antes da 8.0…`; regra 70, item 4). Não há bloco de SQL que reescreva o `erro` (apagaria a contagem do que foi cortado); há um bloco de **leitura**, `volta-da-9.0`, que lista por escola quantas perguntas do Tutor foram cortadas, só com ids e contagens (`apps/api/test/volta-da-9-0.int.test.ts`), e, com escola na lista, a volta é só até o código da 8.0: a volta além dela sobe ao Joaquim, porque suspender o Tutor impede pergunta nova e não devolve ao professor a já cortada (regra 70, item 4; D36). A imagem anterior de um deploy que trouxe a agentes inteira já é a volta além da 8.0. (h) A carga: `infra/scripts/carga.ts` ganhou o critério `execucoes_no_limite` na sala e `no_limite_<janela>` na reserva, lidos do **banco** (o k6 só dá a segunda leitura, `execucoes_no_limite`, com `count==0`), e o corte saiu das "outras falhas"; a guarda de complexidade do ESLint mandou a leitura das falhas da sala para `reprovacoesDasFalhasDaSala`.

**Ao implementar a 10.0:** (a) a contagem é uma junção lateral a mais em `usoDaPaginaSql`, agrupada por tarefa, pelo `execucao_agente_no_limite_idx` (o código vai escrito na consulta, para o plano provar o predicado do índice), e o total de hoje e do mês é a soma das tarefas; `porTarefa` só traz a tarefa com parada no mês, da que mais parou para a que menos, com o nome do catálogo (o nome em português é da web). (b) A série do contador nasce no primeiro corte de cada escola e tarefa, e o `increase()` não conta o primeiro ponto: a regra soma `increase(…[15m]) > 0` com `… unless … offset 15m` (a série que não existia há 15 min). O que ainda escapa é o `worker-ia` que reinicia antes de exportar o ponto: a aba Uso lê do banco e o conta, e o runbook diz. O disparo é provado no Grafana com séries por OTLP, e a volta ao normal no `promtool` da própria imagem, com a expressão lida do arquivo da regra (`infra/test/alerta-da-execucao-no-limite.int.test.ts`). (c) O corte na classificação e a saída inválida do modelo somam `falhas_seguidas` do mesmo jeito; o alerta conta só `LIMITE_DA_EXECUCAO`, e o runbook separa os dois pelo `erro` da execução e diz que o capítulo que esgotou as três só volta com "Reclassificar". (d) A leitura do gasto da execução (8.0) ganhou o histograma `ia.gasto.leitura_duracao` (a que deu certo e a que falhou) e o contador `ia.gasto.leitura_falhas{tarefa}`, com painéis e sem alerta: a falha já termina o pedido em `IA_INDISPONIVEL`. (e) "Ver por tarefa" abre dentro da própria célula (e do cartão), e não numa linha a mais da tabela: com a tabela rolada de lado, o que abriu fica à vista.

Agentes, 4.0 (resolvido na implementação): as três rotas em todas respondem como as da escola: o `GET /v1/operacao/funcoes` devolve `{ funcoes: [...] }` (`funcoesDaOperacaoResponseSchema`) e os dois `POST` respondem `200` com a função (`funcaoDaOperacaoResponseSchema`), com `no-store`. Suspender o que já está suspenso em todas devolve a função como está, sem segunda linha, sem segunda auditoria e sem segundo log; retomar sem linha vigente **em todas** (só a da escola, ou só a da coordenação) é `NAO_ENCONTRADO`. A auditoria em todas passa pela porta única da auditoria, e o `insert … select` não está no `PainelRepository`, que não escreve: `AuditoriaRecorder.saveEmTodasAsEscolas` grava a global (sem escola, no contexto do operador) e `insertAuditoriaEmCadaEscola` grava, numa instrução só (`insert into auditoria … select … from escola`), uma linha por escola existente, com o mesmo `entidade_id`, a mesma requisição e o autor do operador; só a suspensão e a retomada pela Turmma (`ACOES_EM_TODAS_AS_ESCOLAS`) valem para todas as escolas: outra ação é recusada (`acao_desconhecida`), e contexto com escola também (`sem_escola`). O runbook ganhou "Voltar o código depois da agentes 4.0 (rollback)", com a lista `volta-da-f11: lista` e as duas saídas (retomar pelas rotas, ou a coordenação suspender na Governança); não há bloco que suspenda pela coordenação, porque `suspensao_de_funcao.suspensa_por` é uma pessoa da escola. O log leva só `operacao.funcao.suspensa` e `operacao.funcao.retomada` com os ids do contexto, sem `escolaId`.

**Suspensão.**

1. Suspender: numa transação, `insert … on conflict do nothing` sobre o índice parcial, relê a vigente e, só se nasceu agora,
   audita: uma linha na escola, ou, em todas, a global e uma por escola existente (`insert … select`). A escola criada depois
   tem a global como registro: o dossiê (F12) a filtra por `entidade`.
2. Retomar: numa transação, `update … where retomada_em is null returning`; só com a linha devolvida audita, como no item 1 (em
   todas: a global e uma por escola).
3. A porta ganha `vigentes()`: por função, a da coordenação e as da Turmma da escola (`emTodas` e a da escola), numa consulta.
   `estaSuspensa` é qualquer uma vigente. Passam a usá-la a Governança (sai o `suspensoesVigentes()`), o `GET /v1/time` (sai o
   `suspensoes-da-escola.repository.ts`) e o `funcaoEstaAtiva` da classificação.
4. Aprovar entrega de `adaptacao`: `select … for update` da entrega, depois `exigirFuncaoAtiva(new SuspensaoRepository(tx),
   'adaptacao')` na mesma conexão. Suspensa, `FUNCAO_SUSPENSA`, nada gravado. Rejeitar não consulta.
5. `autorParaAEscola` (`packages/core/src/auditoria/`): `autor_operador` vira "Turmma", sem o apelido. Toda leitura da
   auditoria pela escola e o dossiê da F12 passam por ela (linha no `TODO.md`). `docs/lgpd.md` reescreve a linha do operador.

**Ao implementar a 6.0:** (a) `EntregaRepository.lock(id)` é o `select … for update` da entrega, no alcance de quem decide (escola, ano e vínculo na disciplina da entrega), e devolve o estado dela **agora**: a decidida entre a primeira leitura e a trava responde `ENTREGA_JA_DECIDIDA`, e não `FUNCAO_SUSPENSA`, como em `CorrecaoService.aprovarLote`. (b) `decidir` só consulta a suspensão quando a decisão é `aprovar`: o lote já saiu antes com `ENTRADA_INVALIDA`, e só a versão adaptada chega ali. (c) Na tela, `canAprovarAqui(entrega, funcaoSuspensa)` esconde o Aprovar, e `decideAqui` segue mostrando o Rejeitar; o aviso da adaptação é `AVISO_DA_ADAPTACAO_SUSPENSA` ("Esta função está suspensa nesta escola: a versão adaptada só pode ser rejeitada."). (d) A suspensão que chega com a tela aberta volta como `FUNCAO_SUSPENSA`: o diálogo fecha depois de a tela reler o time, a linha de aviso do alto diz "A função foi suspensa enquanto você decidia, e nada foi aprovado." e a falha não aparece dentro do diálogo. (e) O texto da correção (que ainda diz "a coordenação suspendeu"), o selo "Suspensa pela coordenação" da lista de funções do time e o `EFEITO_DA_SUSPENSAO` da Governança seguem como estão: são da 7.0 e da 5.0.

**Ao implementar a 7.0:** (a) A guarda `tools/guardas/suspensao-sem-autor.ts` (`ATRIBUICAO`) é mais larga que o regex do `cenarios.md`: lê, pela árvore do TypeScript, o texto de cada literal, soma, template, parêntese e elemento de JSX de `apps/web/src` (fora os testes, pelo caminho a partir da raiz), e acusa "a coordenação" como sujeito de suspender ou pausar com até três palavras no meio, e "suspensa pela coordenação" com até duas, com maiúscula, plural, sem acento, quebra de linha no JSX e entidade. Não lê comentário (docblock não é tela), e a frase montada por variável ou por `join` fica fora: o limite está declarado e testado. (b) `ehTeste` é exportado de `discursiva-fora-da-ia.ts` e reusado. (c) O aviso do Painel da coordenação diz quem retoma (`quemRetoma`: a escola, a dela; a Turmma, a da Turmma), por recomendação da 5.0; o `falhaDoResumo` fica com a correção `2026-12-17-retomada-da-turmma-sem-aviso`. (d) Os docblocks de `errors.ts`, `ciclo-de-execucao.ts`, `CaixaDoAssistente.tsx`, `ferramentas.ts`, `api/time.ts` e a AIA do Tutor também foram corrigidos; `suspensao.ts` e `suspensao.repository.ts` já diziam as duas origens. (e) O e2e das duas origens está em `aluno-fluxo.spec.ts` e em `professor-conversa.spec.ts`, com a API de verdade. (f) A pausa do Tutor do aluno usa uma palavra só: o título é "O Tutor está suspenso." e o texto, "Ele está suspenso nesta escola por enquanto…" (o título antigo dizia "pausado"); e os docblocks que diziam "suspensa pela escola" (`avisos.tsx`, `llm-gateway.ts`, `tutor.service.ts` e outros) dizem "na escola, pela coordenação ou pela Turmma".

**Ao implementar a 11.0:** (a) `Analista.tsx` (fora dos "Arquivos previstos") muda: `falhaDoResumo(LIMITE_DA_EXECUCAO)` devolve `{ repetivel: true, texto: TEXTO_DO_LIMITE_DO_RESUMO }`, e a tela, quando o resumo é repetível **e tem texto**, desenha o texto com "Tentar de novo" (`data-falha-do-resumo`), porque o `QueueAlert` não recebe texto; `repetivel` com texto vazio continua no `QueueAlert`. (b) Na ferramenta e na conversa `LIMITE_DA_EXECUCAO` segue `explicada` em `aparenciaDaFalha` (fora de `PASSAGEIROS`, 8.0 (h)): a mensagem do catálogo em `role="alert"`, **sem "Tentar de novo"**, e "pedido novo" é gerar ou enviar de novo, de chave nova; o "Tentar de novo" do corte, com chave nova (`retry` depois de `falhou` com `execucaoId`), é o do Tutor e o do Analista. (c) No Tutor, `falhaDaPergunta` trata o corte antes de `aparenciaDaFalha`, como `tentar` com `TEXTO_DA_FALHA_DO_TUTOR`, e `pausaDoErro` não o conhece. (d) Os dois e2e (`e2e/professor-conversa.spec.ts`, `e2e/aluno-tutor.spec.ts`) estão fora dos "Arquivos previstos", como a tabela de testes da tarefa pede ("erro servido pela rota"); o corte entra nos dois casos que já eram `test.slow()` (os quatro estados da conversa, e a função suspensa com a falha do modelo no Tutor), porque um caso novo com a entrada da professora ou do aluno passa dos 15 s que o portão mede (13,5 a 17 s).

**Ao implementar a 5.0:** (a) `suspensaoPelaTurmma` é `[{ suspensaEm, motivo, emTodas }]` (`suspensaoPelaTurmmaNaGovernancaSchema`, estrito, até duas, na ordem em que foram feitas, a da porta), campo obrigatório de `funcaoDaGovernancaSchema`, e por isso também das respostas do `POST` suspender e retomar da coordenação, que são a função; sem o apelido (`suspensaPor`), que a porta nem devolve. (b) `MOTIVOS_DA_TURMMA`, `NOME_DO_MOTIVO_DA_TURMMA` e `MotivoDaTurmma` moram em `packages/shared/src/operacao/motivos-da-turmma.ts`, sem importação, e `operacao/funcoes.ts` os reexporta: a Governança precisa da lista e a Operação já lê `MOTIVOS_DE_SUSPENSAO` da Governança, e a lista em `funcoes.ts` fecharia um ciclo de importação. (c) O selo da Turmma diz "Suspensa pela Turmma nesta escola desde …" ou "… em todas as escolas desde …" (o `emTodas` do contrato), e a linha de baixo "Motivo: <nome>. A Turmma retoma e avisa a escola.", dentro de `[data-suspensao-da-turmma]`, sem botão nem link; a da coordenação continua "Suspensa nesta escola desde …". (d) A coordenação que retoma a dela com a da Turmma vigente anuncia "A suspensão da escola na função "<nome>" foi retomada, mas a função segue suspensa pela Turmma. A Turmma retoma e avisa a escola." (a tela decide por `suspensaoPelaTurmma.length` da resposta do `POST`), nunca "voltou a funcionar". (e) `falhaDoResumo` com `FUNCAO_SUSPENSA` não manda retomar: a tela não sabe de quem é a suspensão, e diz que em Agentes a escola vê se é dela, que pode retomá-la, ou da Turmma, que retoma e avisa a escola. (f) O aviso do `Painel.tsx` ("Uma função de IA está suspensa nesta escola") conta por `suspensa`, que vale com qualquer origem (a linha do `TODO.md` da 2.0). (g) Os e2e usam só a suspensão da Turmma **na escola** (`suspenderFuncaoPelaTurmma`, em `e2e/support/governanca.ts`): a "em todas" alcançaria as escolas dos outros specs, que rodam no mesmo banco ao mesmo tempo, e é provada na integração.
**Ao implementar a 5.0:** (a) `suspensaoPelaTurmma` é `[{ suspensaEm, motivo, emTodas }]` (`suspensaoPelaTurmmaNaGovernancaSchema`, estrito, até duas, na ordem em que foram feitas, a da porta), campo obrigatório de `funcaoDaGovernancaSchema`, e por isso também das respostas do `POST` suspender e retomar da coordenação, que são a função; sem o apelido (`suspensaPor`), que a porta nem devolve. (b) `MOTIVOS_DA_TURMMA`, `NOME_DO_MOTIVO_DA_TURMMA` e `MotivoDaTurmma` moram em `packages/shared/src/operacao/motivos-da-turmma.ts`, sem importação, e `operacao/funcoes.ts` os reexporta: a Governança precisa da lista e a Operação já lê `MOTIVOS_DE_SUSPENSAO` da Governança, e a lista em `funcoes.ts` fecharia um ciclo de importação. (c) O selo da Turmma diz "Suspensa pela Turmma nesta escola desde …" ou "… em todas as escolas desde …" (o `emTodas` do contrato), e a linha de baixo "Motivo: <nome>. Só a Turmma retoma esta suspensão, e este selo sai desta página quando ela retomar.", dentro de `[data-suspensao-da-turmma]`, sem botão nem link; a da coordenação continua "Suspensa nesta escola desde …". (d) A coordenação que retoma a dela com a da Turmma vigente anuncia "A suspensão da escola na função "<nome>" foi retomada, mas a função segue suspensa pela Turmma, e só ela retoma essa suspensão." (a tela decide por `suspensaoPelaTurmma.length` da resposta do `POST`), nunca "voltou a funcionar". (e) `falhaDoResumo` com `FUNCAO_SUSPENSA` não manda retomar: a tela não sabe de quem é a suspensão, e diz que em Agentes a escola vê se é dela, que pode retomá-la, ou da Turmma, que é quem a retoma. (f) O aviso do `Painel.tsx` ("Uma função de IA está suspensa nesta escola") conta por `suspensa`, que vale com qualquer origem (a linha do `TODO.md` da 2.0). (g) Os e2e usam só a suspensão da Turmma **na escola** (`suspenderFuncaoPelaTurmma`, em `e2e/support/governanca.ts`): a "em todas" alcançaria as escolas dos outros specs, que rodam no mesmo banco ao mesmo tempo, e é provada na integração. A frase "A Turmma retoma e avisa a escola" saiu: nada avisa, e o canal está a definir (runbook, "Como avisar as escolas").

**Ao implementar a 2.0:** (a) na Governança, `suspensa` vale com qualquer suspensão vigente (a da coordenação, a da Turmma na escola ou em todas), como no `GET /v1/time`, e `suspensao` é **só a da coordenação**, a que a tela retoma; a da Turmma entra na 5.0, em `suspensaoPelaTurmma`. (b) A cerca da `suspensao_de_funcao` fecha com três arquivos: a porta e a leitura do titular só leem, e só o `GovernancaRepository` escreve. (c) "A que já roda termina" (RF8) se prova com a chamada do modelo **em voo**: o gateway confere a suspensão e responde, e a resposta só chega ao turno depois de a Turmma suspender (`modeloEmVoo`, local ao `tutor.int.test.ts`). O `modeloContado` de `execucao-interrompida.int.test.ts` segura **antes** do gateway, que conferiria a suspensão ao soltar e recusaria o turno.

## 6. Isolamento

Suspensão só em B não alcança A, nem a Governança de A (mutação: tirar o predicado de escola inteiro). No contexto de A,
`daExecucao(<execução de B>)` devolve zero (mutação: tirar `escola_id` da soma). A coordenação não alcança `/v1/operacao/*`.
As rotas da operação recebem a escola no caminho, como o painel; os métodos `@Unscoped` do módulo `funcoes` têm a
justificativa "painel do operador", como o `PainelRepository`. O módulo passa de dois métodos `@Unscoped` (regra 10, item 9: "se aparecer uma terceira dessas no mesmo módulo, tem algo errado no desenho") para sete (seis no `SuspensaoPelaTurmmaRepository`, três da escola e três em todas, e um no `EscolaDoCaminhoRepository`): **o painel do operador é a exceção declarada a essa contagem**, porque cada rota dele escreve ou lê a Operação, nunca a escola, e cada método tem a justificativa e a lista exata em `apps/api/test/architecture.test.ts`; o que a contagem protege (a rota da escola ler escopo de outra) é o que o teste de isolamento do módulo prova.

## 7. Dado pessoal

| Item | Resposta |
|---|---|
| Campos novos | o apelido em `suspensa_por` e `retomada_por` (finalidade: quem desligou a função; retenção: vigência + 5 anos, como a auditoria da operação). Linha nova em `docs/lgpd.md`, e a do operador na auditoria (`:114`) passa a dizer que o apelido não sai para a escola (feito na 1.0: a retenção da linha global é a mesma, vigência + 5 anos contados da retomada, e a linha do operador passou a dizer que a escola lê "Turmma") |
| Log | ids, tarefa, código: `ia.execucao.no_limite`, `ia.gasto.leitura_falhou`, `operacao.funcao.suspensa`, `operacao.funcao.retomada` (só o evento e os ids do contexto; a função e o motivo estão na auditoria) |
| Auditoria | `funcao.suspensa_pela_turmma`, `funcao.retomada_pela_turmma`, com `autor_operador`; a escola lê "Turmma" (§5, Suspensão, 5) |
| Titular, autorização e DTO | não entra no arquivo do titular; guard da operação, permissão `governanca`, §4 |

## 7b. Conformidade CNE

A classificação não muda (PRD, 8b). O D36 segue: o encaminhamento é `semModelo` e passa antes da suspensão, e o aviso
`atencao_humana` é gravado antes da conferência de `sinais_para_o_professor`; o pior caminho do Tutor cabe no limite, com o
turno `assunto_delicado`. A adaptação que já rodava pode criar pendente depois da suspensão: só se rejeita (AIA, RF16).

## 7c. Carga e falha

| Item | Resposta |
|---|---|
| Caminho quente | IA e Tutor: por execução, uma leitura indexada do gasto; a suspensão continua uma consulta |
| Manhã de segunda | `infra/k6/justica-entre-escolas.js`, `FASE=sala` e `FASE=reserva`, na tarefa do gateway: zero `LIMITE_DA_EXECUCAO` no banco e o p95 do turno contra a base |
| Fila, limite, rate limit | os de hoje e o do painel do operador; o corte é definitivo |
| Corridas | suspender × suspender (mesma abrangência) e retomar × retomar: o índice parcial e o `returning` decidem; aprovar a adaptação × suspender: a trava da entrega. Ordem forçada e mutações em `cenarios.md` §4 |
| Migration e volta | expansão. Voltar o código de antes da 4.0: a suspensão da Turmma deixa de valer; o runbook manda retomar as da Turmma ou suspendê-las pela coordenação antes de voltar ("Voltar o código depois da agentes 4.0"). Voltar depois da 9.0 tem dois tamanhos ("Voltar o código depois da agentes 9.0"; §5, "Ao implementar a 9.0", (g)): só a 9.0 não esconde nada; além da 8.0, o `GET` da cortada responde erro interno a quem a pediu e a pergunta do Tutor cortada sai da supervisão. O bloco de leitura `volta-da-9.0` lista as cortadas por escola, e com escola na lista a volta além da 8.0 sobe ao Joaquim |
| Erro que não diz se gravou | `LIMITE_DA_EXECUCAO` vem do worker, lido no `GET /v1/execucoes/:id`; `FUNCAO_SUSPENSA` no `decidir` vem antes de gravar |
| Métrica e alerta | `ia.execucao.no_limite`; o alerta dispara no aumento acima de zero em 15 min. O runbook: ver o Uso por tarefa; concentrado numa tarefa, suspender pela aba Funções; conferir troca de modelo, prompt ou preço |

## 8. Uso de IA

Nenhuma chamada nova.

## 9. Frontend

- **Operação, aba Funções** (`/operacao/funcoes`; item na casca, rota, título): as 7 funções com o estado em todas; com uma
  escola escolhida (a lista de `GET /v1/operacao/escolas`, com busca por nome), três linhas por função: em todas, nesta escola,
  pela coordenação (só leitura). Cada ação age só no que existe. Suspender e retomar abrem confirmação com a função, a
  abrangência (com quantas escolas, em todas), o efeito de `EFEITO_DA_SUSPENSAO` ou o que volta a funcionar, e o motivo.
  Anúncio, foco e 429 como em `Agentes.tsx` e no Orçamento. No celular, cartões.
  **Ao implementar a 12.0:** (a) a busca por nome é **no navegador**: `GET /v1/operacao/escolas` é estrito (só `pagina` e `ordem`, 25 por
  página) e não filtra por nome; a tela lê as páginas que a pessoa pede ("Ler mais escolas") e filtra as já lidas, diz "Lidas N de M" e,
  sem achar, "Nenhuma escola lida tem esse nome"; o "N escolas" da confirmação de "em todas" é o `total` da primeira página, e o botão
  de "em todas" fica desligado até ele chegar. (b) Fora dos "Arquivos previstos": `operacao/textos-das-funcoes.ts` (os textos, com
  teste), `efeito-da-suspensao.ts` (o `EFEITO_DA_SUSPENSAO` num módulo sem área: `chunk-names.test.ts` proíbe o chunk da operação de
  importar de `areas/coordenacao/`, e `textos-da-governanca.ts` o reexporta), `ConfirmDialog.tsx` (nova propriedade `rodape`, com
  teste, e a linha do catálogo em `docs/interface.md`), `DialogoDaOperacao.tsx` (o gancho `useRegistrarDialogoDaOperacao`), `textos.ts` (o nome `textoDoErroDaOperacao` para o texto de falha comum, porque o `restos` de `tools/renomear` recusa o nome antigo em arquivo novo),
  `api/funcoes.test.ts`, `e2e/operacao.spec.ts` (o caso da barra de cima passa a percorrer as três abas). A confirmação usa o
  `ConfirmDialog` porque a guarda `perigo-cheio` proíbe um botão cheio de perigo fora dele. `document-title.ts` não muda: o gancho
  `useOperacaoPageTitle` já recebe o nome da aba. (c) No A e depois B o TanStack aborta a leitura de A quando a tela deixa de a
  observar; o isolamento está na chave (`['operacao','funcoes','escola', id]`), a unidade o prova com a leitura de A segurada, e o
  e2e afirma a ausência depois de o pedido de A terminar (chegando ou abortado). (d) No e2e nenhum caso grava a suspensão em todas: no servidor ela vale para todas as escolas do banco do e2e, que todos os specs usam em paralelo, e muda telas de outros specs (o aviso do Painel da coordenação, o selo do Hoje do professor, o sinal do turno do Tutor). Onde a tela precisa dela, a escrita e o `emTodas` da leitura são trocados na rota, com o contrato de `packages/shared` (`funcaoDaOperacaoResponseSchema`);
  a rota em todas está provada na integração (`operacao-funcoes-em-todas.int.test.ts`). A escrita numa escola é real, na escola do próprio caso. (e) A caixa das
  achadas, a partir de 768 px, é um popup sobre a lista: abre ao digitar, fecha quando o foco sai do bloco da busca e no Escape (que devolve o foco ao campo e
  guarda o termo) e reabre quando o foco volta de fora (regra 50, item 11). O "Ler mais" e o "Tentar de novo" de dentro dela se desligam
  ao serem acionados, e o navegador tira o foco deles sem destino: a caixa segue aberta e recebe o foco. Abaixo de 768 px ela está no
  fluxo da página e não fecha (fechar é só a classe `md:hidden`): se saísse, o que vem depois subiria antes do clique, e o primeiro toque
  num botão de função se perderia. (f) O anúncio de uma ação numa
  escola diz o nome dela e o da rede, porque o nome se repete entre redes.
- **Operação, Uso**: "Paradas no limite", "0 hoje · 0 no mês", na tabela e no cartão; "Ver por tarefa" expande a linha com
  o nome da tarefa em português.
- **Governança**: "Funcionando" só sem nenhuma suspensão; "Suspender" só sem a da coordenação; o selo da Turmma é texto, diz a
  data, o motivo e que só a Turmma retoma, sem botão; com as duas, as duas. Texto da adaptação: RF15.
- **Professor**: com a adaptação suspensa, o aviso diz "Esta função está suspensa nesta escola: a versão adaptada só pode ser
  rejeitada", sem dizer quem suspendeu; Aprovar some, Rejeitar fica (`entregas.ts`, `Time.tsx`).
- **Limite**: "Não deu para terminar este pedido. Tente de novo, com um pedido menor."; o Tutor, a de `IA_INDISPONIVEL`;
  o Analista, "Não deu para gerar o resumo agora. Tente de novo em instantes."
- **Textos desmentidos**: docblocks que atribuem a suspensão à coordenação (`suspensao.repository.ts`, `entrega.service.ts`,
  `ia/README.md`, `apps/web`, `packages/shared`), `EFEITO_DA_SUSPENSAO`, e o texto ao professor e ao aluno
  que diz quem suspendeu (avisos, selo, pausa do Tutor) passa a "suspensa nesta escola".
  Guarda em `apps/web/src`.
- Medidas em `docs/interface.md` (a Operação passa a ter três abas).

## 10. Testes

Por RF, com camada, ordem forçada e mutação: `cenarios.md`. A guarda `tools/guardas/suspensao-nas-aias.test.ts` percorre as
chaves de `FUNCOES` com `altoRisco` por um mapa chave → arquivo (`docs/aia/README.md`) e exige, por chave, a tabela
"Suspensão numa escola" com as linhas da coordenação, da Turmma e do incidente, cada prova apontando arquivo que existe ou
"leitura do código" com o motivo; "sem Falta:" vale só nas seções da adaptação e do `resumo_e_alerta`.

## 11. Conformidade com as regras

Desvios: **regra 10, item 1**, a tabela com `escola_id` nulo, cercada (§3); **regra 30, item 8**, o limite é constante por
tarefa, porque protege contra defeito, e o orçamento segue configurável.

## 12. Premissas não verificadas

`⚠️ NÃO VERIFICADO` — os preços-teto não são de provedor; o RF4 só prova de fato com a F5c.

## 13. Riscos

- Se gravar as linhas falha, o RF3 conta menos do que saiu. Aceito.
- Acima de mil escolas, a auditoria do "em todas" vira lote.
- A aprovação que já passou da leitura da suspensão conclui (janela residual, como na AIA da correção, 6.5).
