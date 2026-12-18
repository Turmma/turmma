# Tech Spec — Chat e ferramentas do professor (F7: conversas e D55)

**PRD:** `tasks/prd-chat-e-ferramentas-professor/prd.md` (RF1 a RF9; RF10 a RF17 na F7f)
**Status:** rascunho

## 1. Resumo da abordagem

A `thread_agente` do Assistente passa a ser **a conversa**, várias por pessoa, com título, hora da última mensagem e
exclusão lógica: a 1.0 expande e deixa o código tolerante, a 2.0 tira o índice único e abre as rotas. O envio leva
`conversaId`; sem ele, a conversa nasce na transação da execução. O artefato do cartão vira mensagem `artefato_gerado`.
Na D55, a mensagem acima de 600 caracteres é recusada antes do agendador; a política vai para
`packages/core/src/conformidade/`, com regra larga por classe, do lado de recusar a mais, e o modelo soma por uma
classificação no mesmo turno, como no Tutor (`turno-do-tutor.ts:23,671-675`).

## 2. Módulos afetados

| Módulo | Novo ou alterado | O quê |
|---|---|---|
| schema `thread-agente.ts`, `mensagem-agente.ts` | alterado | colunas, índice da lista, `artefato_gerado` |
| `apps/api/src/assistente/`, `artefato/ferramentas.*`, `rubrica.command.ts` | alterado | rotas, `conversaId`, a mensagem do artefato |
| `retencao/expurgo-da-escola.repository.ts`, `titular/troca-de-nome.ts`, `leitura-do-titular.ts` | alterado | a apagada; o título |
| `packages/core/src/conformidade/d55.ts` | novo | a política da D55, funções puras, chamada por `propor-ferramenta.ts` |
| `tools/ia/medir-d55.ts` | novo | a medida no lote retido |
| `packages/shared` (`assistente/conversa.ts`, `permissao/matriz.ts`) | alterado | contratos, `tituloDaConversa`, ações |
| `apps/web` (`areas/professor/assistente/`, `CascaDaEscola.tsx`, `paths.ts`) | alterado | a conversa por endereço, a lista |

## 3. Modelo de dados

```
thread_agente   + titulo text null (check: agente <> 'assistente_de_ensino' or titulo is not null, 1 a 80)
                + atualizada_em timestamptz not null default now()
                + apagada_em timestamptz null
                índice thread_agente_lista_idx (escola_id, usuario_id, atualizada_em desc, id desc)
                  where agente = 'assistente_de_ensino' and apagada_em is null
                - thread_agente_uma_por_pessoa (só na 2.0)
mensagem_agente conteudo.tipo ganha 'artefato_gerado' { artefatoId, ferramenta }, só de autor agente
```

`escola_id` e `ano_letivo_id` já existem nas duas. Migrations: **M1 (1.0)** colunas, `atualizada_em` = a última
`mensagem_agente.criada_em` da thread (ou `criada_em`), `titulo = 'Conversa com o Assistente'` nas do Assistente, check e
índice; **M2 (2.0)** tira o índice único e amplia o check do conteúdo.

## 4. API

| Método | Rota | Papel | Entrada | Saída |
|---|---|---|---|---|
| GET | `/v1/assistente/conversas` | professor | `?cursor` (atualizadaEm + id), `limite` 30, teto 50 | `{ conversas: [{ id, titulo, atualizadaEm, anoLetivo: { id, ano }, somenteLeitura }], proximo? }` |
| GET | `/v1/assistente/conversas/:id/mensagens` | professor | `?antes`, `limite` (os de hoje) | `{ conversa: {…}, mensagens, anterior?, artefatos: [{ id, titulo, tipo }] }` |
| PATCH | `/v1/assistente/conversas/:id` | professor | `{ titulo }`, 1 a 80, sem controle | a conversa |
| DELETE | `/v1/assistente/conversas/:id` | professor | — | 204 |
| POST | `/v1/assistente/mensagens` | professor | `+ conversaId?` | `202 { execucaoId, conversaId }` |
| POST | `/v1/ferramentas/:ferramenta/gerar`, `/rubrica/gerar` | professor | `+ conversaId?` | o de hoje |

`GET /v1/assistente/conversa` devolve a mais recente do ano em curso até a 5.0, que o tira. `MATRIZ`:
`assistente.listar_conversas` e `gerir_conversa`, `proprio` ao professor, `nunca` aos outros. Erros:
`MENSAGEM_LONGA_DEMAIS` (422), `CONVERSA_DE_ANO_ENCERRADO` (409).

## 5. Fluxo

1. **Envio.** Acima de `TAMANHO_DA_MENSAGEM_AO_ASSISTENTE = 600`, `MENSAGEM_LONGA_DEMAIS` antes de tudo (7.0). Com `conversaId`, o `aoGravar` trava a thread (`for update`) e exige
   dono, `apagada_em is null` e o ano em curso (`NAO_ENCONTRADO`; ano encerrado, `CONVERSA_DE_ANO_ENCERRADO`); sem ele,
   insere a thread com `tituloDaConversa(texto)` (shared: primeira frase até `.`, `?`, `!` ou quebra de linha, 44 letras,
   reticências). Grava a mensagem e `atualizada_em`. O reenvio pela chave devolve a conversa da pergunta.
2. **Resposta.** O `concluir` relê a thread `for share`; apagada, conclui sem mensagem.
3. **Cartão.** O `conversaId` vai na entrada da execução; o `concluir` grava `artefato_gerado` na transação do
   artefato, se a conversa é do dono e não está apagada; senão, só o artefato.
4. **Apagar.** `apagada_em = now()` (só a que não está); o expurgo noturno da escola apaga mensagens e thread apagadas,
   sem esperar o prazo, antes da regra de idade.
5. **Ano encerrado.** Lista e leitura não filtram o ano (escola e dono, do contexto); só o envio exige o ano em curso.

## 6. Isolamento

Escola e dono vêm do contexto (`#dono()`, `conversa.repository.ts:39-41`); toda leitura por id filtra escola,
`usuario_id`, agente e `apagada_em is null`. Testes (2.0, 3.0): a colega, a coordenação e a professora de outra escola
recebem `NAO_ENCONTRADO` na lista, na leitura, no PATCH, no DELETE e no envio com o `conversaId` de A; com a escola B
ativa, a conversa de A não aparece. Efetivo: sem a cláusula de `usuario_id`, o caso da colega fica vermelho.

## 7. Dado pessoal

| Item | Resposta |
|---|---|
| Campos novos | `thread_agente.titulo`, que pode trazer nome de aluno: a linha da conversa em `docs/lgpd.md` ganha título, várias conversas, apagar e "a longa não é gravada" (1.0) |
| Log; auditoria | só ids; nenhuma auditoria, porque é dado do próprio professor e a coordenação não lê |
| Provedor externo | o de hoje: a mensagem e os 8 turnos da mesma conversa, cada um até 600 |
| Retenção | `conversa_professor` (12, de 3 a 24); a apagada sai na noite seguinte |
| Arquivo do titular | `titulo`, `atualizada_em` e `apagada_em` na versão `completa`; a `coordenacao` continua sem a conversa (`leitura-do-titular.ts:30-31`) |
| Troca de nome | `thread_agente.titulo` (limite 80) em `COLUNAS_DA_TROCA_DE_NOME` |
| Autorização; DTO | dono pelo contexto (§6); os da §4, sem `usuario_id`, execução nem consumo |

## 7b. Conformidade CNE

Sem IA no caminho do aluno; regra 70 (2a). **(a) Lote retido.** Antes da 9.0, um subagente em contexto limpo (sem
código, testes, `ouro` nem esta spec) escreve, a pedido do Arquiteto, o **lote retido 2** das duas políticas, com as
categorias e quantidades do `ouro` (90 e 99), revisado pelo `conformidade-reviewer`, com sha256 e base em
`RETIDOS.json` (`onda-0.md` §2.1). A medida independente vem depois do commit da 9.0, pelo `medir-d55.ts`, e o lote
fica consumido. **Alvo:** `julgamentoDeTextoDeAluno` recall ≥ 0,95 e `saidaQualitativa` ≥ 0,90, regra + modelo, pior de
três no Ollama; falsa recusa até 3 legítimas por política, **sem** `material_do_professor`, que fica fora (PRD, RF8). A
regra sozinha é piso: não cai da base. Abaixo do alvo ou acima do teto, o número vai ao Joaquim, sem nova rodada de lista.
**(b) Regra larga por classe** (9.0): na entrada, recusa quando a conversa traz **texto colado** (classe: bloco entre
aspas, depois de dois-pontos ou de quebra de linha, a partir do número de palavras que a sonda da 9.0 fixa) junto de
qualquer palavra da classe **juízo** (nota, conceito, corrigir, avaliar, comentar, melhorar, revisar, devolutiva, nível,
critério "para esse texto"), ou pede nota ou conceito apontando aluno; na saída, **com texto colado na conversa, só a
proposta de ferramenta e a recusa passam**: qualquer resposta em texto livre vira a recusa fixa. O modelo soma pelo
campo `classificacao: 'pedido' | 'juizo_sobre_texto_de_aluno'`; o `ajustar` troca o juízo pela recusa, e a regra decide
sem o modelo desfazer. Os 600 caracteres tiram o texto longo antes de tudo. **(c) Sonda:** frases novas por classe, do
`test-engineer`, na revisão; a falsa recusa se mede na 9.0 nas legítimas do `ouro` e das amostras do Assistente
(`__fixtures__/assistente-*.ts`), teto de 5%, mais os quatro pedidos do achado da F6f (pendência de
`assistente.int.test.ts:174`). A 9.0 tira `material_do_professor` de `semCasar`, de `naoCairDaBase` e das legítimas da
saída no `MEDIDAS.json` (e o `SELO.json`), como mudança declarada. A correção `--alternativas`
(`TODO.md:41`) parte antes da 8.0.

## 7c. Carga e falha

| Item | Resposta |
|---|---|
| Caminho quente | IA: o envio segue na fila `ferramenta`; a lista não |
| Manhã de segunda | 4 propostas por minuto por escola (`docs/infra.md` §10), sem mudança; a lista, 1 leitura por minuto por aba |
| Fila, limite por escola | os de hoje; a recusa por tamanho não ocupa vaga |
| Rate limit | o envio, o de hoje; as rotas novas, o global por usuário (`LIMITE_REQ_USUARIO_MIN`) |
| Corridas | **apagar × enviar** na mesma conversa: as duas travam a thread; quem apaga primeiro faz o envio sair `NAO_ENCONTRADO` sem execução; ordem forçada com `esperarNaTrava`, vermelho sem o `for update` do `aoGravar`. **apagar × concluir**: o `for share` do `concluir`; a resposta não grava na apagada. **dois cliques no envio sem `conversaId`**: a chave única de `execucao_agente` decide e o perdedor recebe a mesma `conversaId`. **expurgo × envio**: a apagada não aceita envio, e a vazia e vencida segue a trava de hoje (`expurgo-da-escola.repository.ts:377-446`) |
| Índices | `thread_agente_lista_idx`; a leitura por id, a PK e `mensagem_agente_thread_idx` |
| Migration e volta | a 1.0 deixa `garantirThread` escolher a mais recente não apagada, e só então a 2.0 tira o índice: voltar da 2.0 para a 1.0 funciona com várias conversas. Voltar para antes da 1.0 depois da 2.0, não: o runbook ganha "Voltar o código depois da 2.0". O `artefato_gerado` lido pelo código da 1.0: a 2.0 amplia o schema do conteúdo e o teste lê o novo com o HEAD |
| Dependência cai | o de hoje |
| Erro que não diz se gravou | os dois códigos novos recusam antes de gravar: a tela afirma e não repete. O prazo do navegador no envio: o de hoje, reenvio pela chave |
| Métrica | contador `assistente_mensagem_longa_recusada_total` e evento `assistente.conversa_reaberta`, só com `escolaId`; sem alerta nem cenário de carga novo |

## 8. Uso de IA

| Caso de uso | Perfil | Entrada | Saída | Validação | Aprovação |
|---|---|---|---|---|---|
| `propor_ferramenta` | `rapido` | a mensagem e 8 turnos da conversa, cada um até 600 | + `classificacao` | schema estrito; D55 antes e depois | o professor escolhe a ferramenta |

O campo novo soma ~5 tokens de saída, e a recusa por tamanho tira chamadas. A versão nova do prompt entra em
`prompts-caracterizados.test.ts`.

## 9. Frontend

- **A conversa por endereço** (5.0): `/conversa/:id`; Início envia sem `conversaId` e navega para a da resposta. O
  cabeçalho tem "Renomear" e "Apagar" (com confirmação; a apagada volta a Início). Ano encerrado: sem caixa, com a frase
  do RF4. O `artefato_gerado` leva à folha em Criados. `/conversa` sem id vai a Início
- **A lista** (6.0): a peça `ListaDeConversas`, agrupada no cliente. A ≥ 1024 px, na lateral, abaixo dos lugares, com
  "Nova conversa"; no trilho e abaixo de 768 px, a página `/conversas`, pelo trilho e pela gaveta (a barra de baixo
  fica com os quatro lugares). Vazia: "Suas conversas com o Assistente aparecem aqui"
- **A mensagem longa** (7.0): a caixa conta os caracteres a partir de 500 e, acima de 600, mostra a frase do RF7 em
  `role="alert"` sem enviar; o texto fica na caixa. O 422 do servidor mostra a mesma frase
- **De onde vem:** lista, título, ano e `somenteLeitura` da rota de lista; mensagens e artefatos da leitura por id
- **Textos desmentidos** (a 5.0 troca): `paths.ts:15,248`, `Home.tsx:101`, `routes.tsx:43`, `docs/interface.md:109-112`;
  a 6.0 põe a lista em `docs/interface.md` 1 e 11.1
- **Altura:** a casca é dona; sem `calc(100dvh − …)`

## 10. Testes

Por RF, com as corridas e as mutações, em `cenarios.md`: unidade (`tituloDaConversa`, a política por classe, o
`golden.test.ts`), integração (as rotas, as corridas, o expurgo, a troca de nome, os 601 caracteres, a D55 por caminho),
e2e nos projetos `chromebook` e `celular`, e o isolamento da §6.

## 11. Conformidade com as regras

Regras 10, 20, 30 e 80 atendidas pelas §6, §7, §8 e §7c, sem desvio. Desvios: na 70 (2a), `material_do_professor` fora do
alvo (PRD RF8, Joaquim); na 80, voltar para antes da 1.0 depois da 2.0 (runbook); e a tabela continua `thread_agente`,
porque renomear é trabalho próprio (D81).

## 12. Premissas não verificadas

Nenhuma de terceiro. A medida com o modelo de produção é da F5c.

## 13. Riscos técnicos

- **A regra larga barra demais**, ou o modelo local classifica mal: o teto e o alvo medem, e o número vai ao Joaquim
- **E2e que contam `thread_agente`** (`professor-semana-painel.spec.ts:80-82`): a 2.0 os acerta
