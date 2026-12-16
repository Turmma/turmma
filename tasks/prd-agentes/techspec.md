# Tech Spec — Agentes, a parte mínima do piloto (F11)

**PRD:** `tasks/prd-agentes/prd.md` · **Status:** rascunho · Testes e telas: `cenarios.md`

Joaquim, 16/12: o limite de custo é o pior caminho de hoje ao **preço-teto por perfil** (rápido R$ 2 e R$ 8 por milhão de
tokens de entrada e saída; padrão, complexo e visão R$ 10 e R$ 40), revisto na F5c; a escola sabe da suspensão pela
Turmma só pela Governança, e a Operação a procura pelo canal do runbook.

## 1. Resumo

O limite é campo da `TaskDefinition`, conferido pelo gateway antes de cada chamada contra o gasto da execução. A suspensão da
Turmma é tabela da operação, lida pela mesma porta `SuspensaoDeFuncao`: quem já confere a suspensão passa a ver as duas. As
AIAs são documento, com uma guarda sobre a seção de suspensão.

## 2. Módulos

- `packages/core`: `ia/task.ts` e `tasks/*` (`limiteDaExecucao: { passos, custoMicros }`, obrigatório); `ia/limite-da-execucao.ts`
  (novo: `PRECO_TETO_POR_PERFIL`, `piorCaminhoDaTarefa`, a conferência); `ia/llm-gateway.ts`, `errors.ts`, `consumo.ts` (a
  conferência, `LIMITE_DA_EXECUCAO`, a porta `GastoDaExecucao`); `ia/suspensao.repository.ts`; `db/schema/suspensao-pela-turmma.ts`; `0079`
- `apps/api`: `ia/` (`consumo.repository.ts`, `execucao.processor.ts`, `metricas-da-execucao.ts`); `operacao/funcoes/` (novo);
  `operacao/painel/`; `governanca/`; `entrega/entrega.service.ts`
- `packages/shared`: `ErrorCode.LIMITE_DA_EXECUCAO` e a mensagem, `MOTIVOS_DA_TURMMA`, os esquemas da Operação e da Governança
- `apps/web`: `operacao/` (aba Funções, coluna no Uso); `areas/coordenacao/governanca/`
- `infra/grafana/alertas/execucao-no-limite.yaml`, `docs/runbook.md`, `docs/aia/*`, `docs/agentes.md`, `docs/interface.md`,
  `docs/modelo-de-dados.md`, `docs/lgpd.md`; `tools/guardas/suspensao-nas-aias.test.ts` (novo)

## 3. Modelo de dados

```
SuspensaoPelaTurmma  suspensao_pela_turmma
  id uuid v7 · escola_id uuid null → escola (null = todas as escolas) · funcao text (check do catálogo)
  motivo text not null (check: MOTIVOS_DA_TURMMA) · suspensa_por text (apelido, formato de FORMATO_OPERADOR)
  suspensa_em timestamptz · retomada_por text null · retomada_em timestamptz null
  único parcial (funcao, escola_id) NULLS NOT DISTINCT where retomada_em is null
  checks: retomada registrada (os dois juntos), retomada depois
```

- **Exceção da regra 10, item 1, declarada** em `docs/modelo-de-dados.md`, como `incidente`: a linha é da operação e a
  linha sem escola vale para todas. A cerca: só o `SuspensaoPelaTurmmaRepository` (`apps/api/src/operacao/funcoes/`)
  escreve; a escola só lê pelo `SuspensaoRepository` e pelo `GovernancaRepository`, sempre com
  `escola_id = <contexto> or escola_id is null`. O `architecture.test.ts` procura outro uso, como faz com o incidente.
- Sem ano letivo: atravessa a virada, como a `suspensao_de_funcao`.
- `MOTIVOS_DA_TURMMA`: `incidente`, `erro_recorrente`, `troca_de_modelo_ou_prompt`, `revisao_da_aia`, `a_pedido_da_escola`.
- `auditoria`: o check `auditoria_escola_ou_operacao_global` passa a aceitar `entidade = 'funcao'` sem escola (a linha da
  suspensão em todas). Ações: as que já existem, `funcao.suspensa` e `funcao.retomada`, com `autor_operador`.
- `execucao_agente`: índice parcial `(escola_id, concluida_em) where erro = 'LIMITE_DA_EXECUCAO'`.
- `0079`, só expansão. Voltar o código deixa a suspensão da Turmma sem efeito até ele voltar (runbook, seção nova).

## 4. API

| Método | Rota | Papel | Entrada | Saída |
|---|---|---|---|---|
| GET | `/v1/operacao/funcoes` | operador | `?escolaId=` opcional | as 7 funções, cada uma com a suspensão em todas e, com `escolaId`, a da escola |
| POST | `/v1/operacao/funcoes/:chave/suspender` | operador | `{ escolaId?: uuid, motivo }` | a função, como no `GET` |
| POST | `/v1/operacao/funcoes/:chave/retomar` | operador | `{ escolaId?: uuid }` | idem |
| GET | `/v1/operacao/uso` | operador | o de hoje | cada escola ganha `noLimite: { hoje, mes, porTarefa }` |
| GET | `/v1/governanca/funcoes` | coordenação | — | cada função ganha `suspensaoPelaTurmma: { suspensaEm, motivo, emTodas } \| null` |

Suspender a suspensa devolve a vigente, sem segunda linha nem auditoria (como o `GovernancaService`); retomar a que não está
suspensa, ou com `escolaId` que não existe, `NAO_ENCONTRADO`. Guard, segundo fator e limite de taxa: os do painel.

## 5. Fluxo

**Limite (RF1 a RF6).**

1. `TaskDefinition.limiteDaExecucao` é escrito à mão. `passos` é 4 em toda tarefa de hoje (`CHAMADAS_MAXIMAS_POR_DESTINO`
   × 2). `custoMicros` é o pior caminho ao preço-teto: duas chamadas por destino, a segunda com a correção no limite (o pior
   pedido do `teto-de-entrada.ts` mais o teto de saída da resposta recusada), cada uma com o teto de saída. O teste
   confere `pior ≤ limite ≤ pior × (1 + SOBRA_MAXIMA_DO_TETO)`, como o teto de entrada, e que o pior caminho a cada preço
   de `PRECO_DOS_MODELOS` que atende o perfil cabe no limite (RF4). Fica em cerca de R$ 0,22 no turno do Tutor e R$ 26,77 no
   resumo do Analista.
2. O gateway, depois do orçamento e antes da primeira chamada, lê pela porta `GastoDaExecucao.daExecucao(execucaoId)`
   `{ passos, custoMicros }`: soma de `tentativas` e de `custo_micros` em `consumo_ia` da execução, pelo
   `consumo_ia_execucao_idx`. Sem `execucaoId` (as bancadas de avaliação), zero.
3. A cada volta de `chamarAteValer`, antes de reservar a vaga de tokens: `anterior.passos + gasto.tentativas + 1 ≤
   passos` e `anterior.custo + Σ gasto.chamadas.custoMicros + custo(tokensDoPedido + teto de saída, preço do destino da
   volta) ≤ custoMicros`. Se não couber, `LLMError('LIMITE_DA_EXECUCAO')`, `semEnvio`. O caminho de falha que já existe grava
   as linhas das chamadas que saíram (RF5). O preço é o vigente no instante da conferência.
4. O processador grava `falhou LIMITE_DA_EXECUCAO`. No lote, é falha definitiva (não adia), e o `aoFalharDefinitivo` da
   classificação soma `falhas_seguidas`. O contador `ia.execucao.no_limite` soma, por escola e tarefa, só quando o
   `update` devolve a linha.
5. A reentrega de uma execução `rodando` continua terminando `EXECUCAO_INTERROMPIDA`, sem modelo. A execução do lote que
   voltou a `pendente` (provedor fora) e roda de novo lê o gasto anterior no passo 2: é ela que o RF3 prova.
6. A pergunta cortada não conta no freio: só conta a troca de execução que não falhou (`apps/api/src/ia/orcamento.repository.ts:45`).

**Suspensão pela Turmma (RF8 a RF13).**

1. `POST …/suspender`: numa transação, insere com `on conflict do nothing` sobre o índice parcial, relê a vigente e, só se
   a linha nasceu agora, audita. Com `escolaId`: uma linha na `auditoria` daquela escola. Sem `escolaId`: uma linha global
   (`entidade = 'funcao'`, sem escola) e um `insert … select` com uma linha por escola existente.
2. `SuspensaoRepository.estaSuspensa` faz uma consulta com os dois `exists`: o da `suspensao_de_funcao` (como hoje) e o
   da `suspensao_pela_turmma` (`escola_id = $1 or escola_id is null`, `retomada_em is null`). Todo leitor de hoje passa a ver as
   duas sem mudar de chamada: daí o RF9, o RF10 e o RF12.
3. A Governança lê as duas; "Retomar" só aparece sobre a suspensão da coordenação.
4. Na entrega, `decidir` com `aprovar` numa entrega de `adaptacao` chama `FuncaoSuspensionCheck.exigirAtiva('adaptacao')`
   dentro da transação, depois de travar a entrega (a ordem do `aprovarLote`). Suspensa, responde `FUNCAO_SUSPENSA` e não
   grava. Rejeitar não consulta.

## 6. Isolamento

- A suspensão da Turmma é escrita fora do contexto de escola, só pela operação; a escola nunca escreve nem lê a linha de
  outra. Teste efetivo: a suspensão da escola B, só dela, não suspende a escola A (sem a cláusula `escola_id`, a A ficaria
  suspensa e o teste quebraria). Outro: a coordenação de A não vê na Governança a suspensão da Turmma que é só de B.
- O gasto anterior é lido com `escola_id` do contexto mais `execucao_id`: o teste semeia consumo da mesma execução em
  outra escola (pela FK composta, num id igual de outra escola) e prova que ele não conta.

## 7. Dado pessoal

| Item | Resposta |
|---|---|
| Campos novos | o apelido do operador em `suspensa_por` e `retomada_por` (finalidade: quem desligou a função; retenção: vigência + 5 anos, como a auditoria da operação): uma linha em `docs/lgpd.md`. Na `auditoria`, `autor_operador`, como no convite e na MFA |
| Log | ids, tarefa, função e código: `ia.execucao.no_limite`, `operacao.funcao.suspensa` |
| Auditoria | `funcao.suspensa` e `funcao.retomada` na escola, com `autor_operador`; a leitura da escola (Registros e dossiê) mostra "Turmma", nunca o apelido |
| Provedor externo e retenção | nada novo; a linha fica como histórico, como a `suspensao_de_funcao` |
| Arquivo do titular | não entra: não há titular da escola |
| Autorização e DTO | guard da operação; permissão `governanca` de hoje; esquemas em `packages/shared`, sem `suspensa_por` na Governança |

## 7b. Conformidade CNE

A classificação não muda (PRD, 8b). O D36 continua: o encaminhamento do Tutor é `semModelo`, e o aviso de atenção humana não
passa pela suspensão, como hoje.

## 7c. Carga e falha

| Item | Resposta |
|---|---|
| Caminho quente | IA: toda execução. Tutor: uma leitura indexada a mais por turno (o gasto anterior) e um `exists` a mais na suspensão |
| Manhã de segunda | o pico do Tutor (`docs/infra.md` §3) ganha duas leituras de índice por turno, quase sempre de zero linhas; o `rajada` mede |
| Fila e limite por escola | os de hoje; o corte é falha definitiva em todas |
| Rate limit | rotas da operação: o contador do painel do operador, com o teste do 429 |
| Corridas | suspender duas vezes, ao mesmo tempo, pela Turmma: o índice parcial decide, o segundo relê a vigente e não audita (cenário com a trava segura; sem o índice nascem duas linhas). Aprovar a adaptação × suspender: a aprovação lê a suspensão depois de travar a entrega, e a suspensão confirmada depois dessa leitura não alcança aquele pedido, como no lote (AIA da correção, 6.5) |
| Índices | o parcial de `execucao_agente`; o único parcial da tabela nova |
| Migration e volta | só expansão (seção 3) |
| Dependências que caem | o banco fora na leitura do gasto: `IA_INDISPONIVEL`, como a falha da leitura da suspensão (fecha a porta) |
| Erro que não diz se gravou | `LIMITE_DA_EXECUCAO` vem do worker, depois de gravar o consumo, e a tela o lê no `GET /v1/execucoes/:id`: não há dúvida. `FUNCAO_SUSPENSA` no `decidir` vem antes de gravar |
| Métrica e alerta | `ia.execucao.no_limite{escola,tarefa}`; alerta "Execução de IA parou no limite" quando o aumento em 15 min passa de zero, com a entrada no runbook |

## 8. Uso de IA

Nenhuma chamada nova.

## 9. Frontend

- **Operação, aba Funções** (`/operacao/funcoes`): as 7 funções, cada uma "ativa" ou "suspensa desde …, motivo" em
  todas as escolas, com "Suspender em todas" ou "Retomar em todas" (confirmação com o efeito de `EFEITO_DA_SUSPENSAO` e o
  motivo); o seletor de escola mostra e age só nela. No celular, um cartão por função.
- **Operação, Uso**: a coluna "Paradas no limite (hoje, mês)", de `noLimite`, e "Ver por tarefa" no diálogo dos meses.
- **Governança**: na função suspensa pela Turmma, o selo "Suspensa pela Turmma em <data>: <motivo>", sem botão; com as duas
  suspensões, as duas linhas. O texto da adaptação ganha a frase do RF15.
- **Mensagem do limite** em `messages.ts`: "Não deu para terminar este pedido. Tente de novo, com um pedido menor." O
  Tutor mostra a que mostra para `IA_INDISPONIVEL`, e o resumo do Analista diz "Não deu para gerar o resumo agora.".
- **Textos que a mudança desmente**, na tarefa da adaptação: os docblocks de `suspensao.repository.ts` e `entrega.service.ts`,
  o `packages/core/src/ia/README.md` e o `EFEITO_DA_SUSPENSAO` da adaptação.
- Medidas e estados em `docs/interface.md` (Operação e Governança).

## 10. Testes

Por RF, com a camada, a ordem forçada das corridas e a mutação que derruba cada um: `cenarios.md`. A guarda nova,
`tools/guardas/suspensao-nas-aias.test.ts`, confere nas seis AIAs a seção "Suspensão numa escola" com a tabela de três
colunas, e que cada prova aponta arquivo que existe ou diz "leitura do código".

## 11. Conformidade com as regras

Dois desvios, com o motivo: **regra 10, item 1**, `suspensao_pela_turmma` com `escola_id` nulo, exceção declarada e cercada
como o `incidente`; **regra 30, item 8**, o limite é constante por tarefa e não configuração por escola, porque protege contra
defeito, e o orçamento segue configurável (PRD, seção 6). O resto segue as regras sem desvio: 10 (seção 6), 20 (seção 7),
70 (itens 3 e 6a), 80 (seção 7c).

## 12. Premissas não verificadas

`⚠️ NÃO VERIFICADO` — os preços-teto não vêm de provedor: são o que aceitamos pagar. A F5c traz os preços reais, e o teste
do RF4 reprova o que passar do teto.

## 13. Riscos

- **Pior caminho abaixo do real** corta execução legítima: o teste do RF4 monta a correção no limite, com o gerador do teto.
- **Suspender em todas com muitas escolas**: acima de mil, a auditoria por escola vira lote; a recusa já vale pela linha global.
