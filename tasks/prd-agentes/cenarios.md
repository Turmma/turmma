# Cenários — Agentes, a parte mínima do piloto (F11)

> Acompanha `techspec.md`. Cada linha diz o teste, a camada e a mutação que o derruba. Os nomes de arquivo são os
> prováveis, e a tarefa fixa o caminho. Precedentes: `packages/core/src/ia/llm-gateway.test.ts` (gateway com o falso,
> `InMemoryConsumo`, tabela de preços injetada); `packages/core/src/ia/teto-de-entrada.test.ts` (pior pedido e
> `SOBRA_MAXIMA_DO_TETO`); `packages/core/src/ia/tasks/tarefas.test.ts`; `apps/api/src/ia/orcamento-teto.int.test.ts` (a
> bancada `FilaDeIa`, `entregarDeNovo`, relógio); `apps/api/src/ia/execucao-interrompida.int.test.ts`;
> `apps/api/src/governanca/governanca.int.test.ts`; `apps/api/src/entrega/entrega.int.test.ts`, "listagem e suspensão";
> `apps/api/src/atividade/correcao/correcao.int.test.ts`, "com a função suspensa…"; `apps/api/test/painel-escrita.int.test.ts`,
> `painel-leitura.int.test.ts`, `operacao-isolamento.int.test.ts`, `incidente.int.test.ts`, `painel.fixture.ts`;
> `apps/api/test/write-block-trigger.ts` (`esperarNaTrava`); `e2e/operacao-uso.spec.ts`, `e2e/governanca.spec.ts`. Nenhum
> teste dorme, nem chama provedor pago (regra 30, item 3); dados inventados (regra 20, item 17).

## 1. Por RF

| RF | Cenário | Camada e arquivo | Mutação que o derruba |
|---|---|---|---|
| RF1 | Toda tarefa de `TASK_CATALOG` tem `limiteDaExecucao` com `passos` inteiro ≥ 1 e `custoMicros` inteiro ≥ 1 | unidade, `tarefas.test.ts` | tirar o campo de uma tarefa (o tipo também barra) |
| RF2 | Tabela de preços de teste em que a segunda chamada (a repetição por saída inválida) estoura o custo: a primeira sai, a segunda não sai, `LIMITE_DA_EXECUCAO`, `adaptador.chamadas` = 1, a soma de `custoMicros` das linhas ≤ limite | unidade, `llm-gateway.test.ts` | conferir o custo depois da chamada, e não antes |
| RF2 | Limite de passos 2 numa tarefa de teste, com o principal fora e a reserva ligada: duas chamadas saem, a terceira não, `LIMITE_DA_EXECUCAO` | unidade | contar só as chamadas do principal |
| RF2 | O pior caso do passo usa o preço do destino em que ele sairia: a reserva mais cara corta onde o principal caberia | unidade | usar sempre o preço do principal |
| RF2 | O preço muda entre duas chamadas (relógio): cada passo é conferido pelo preço vigente no instante dele | unidade | ler o preço uma vez no começo |
| RF2 | Primeira chamada já acima do custo (modelo caro configurado): nenhuma sai, uma linha de consumo sem tokens e com o código | unidade | não registrar a falha sem chamada |
| RF3 | Lote com o provedor recusando a segunda chamada (`IA_INDISPONIVEL`, adiável): volta a `pendente`; `entregarDeNovo` roda outra vez; com limite de 3 passos, só uma chamada sai na segunda passada, e a execução termina `falhou LIMITE_DA_EXECUCAO` | integração, `apps/api/src/ia/limite-da-execucao.int.test.ts` (novo), bancada `FilaDeIa` | o gateway não ler o gasto anterior |
| RF3 | O gasto anterior conta só a escola do contexto: consumo semeado na mesma `execucao_id` com outra `escola_id` não soma | integração | tirar `escola_id` da leitura |
| RF4 | Para cada tarefa: o pior caminho (duas chamadas por destino, a segunda com a correção no limite) ao preço-teto do perfil ≤ `custoMicros` ≤ pior × 1,1; e, para cada preço de `PRECO_DOS_MODELOS` que atende o perfil, o pior caminho ≤ limite | unidade, `packages/core/src/ia/limite-da-execucao.test.ts` (novo) | baixar um limite; somar um preço acima do teto na tabela |
| RF4 | O pior caminho de cada tarefa, montado pelo falso com a reserva e as duas repetições, conclui | integração, `limite-da-execucao.int.test.ts` | limite de passos 3 |
| RF5 | Execução cortada na terceira chamada: as duas linhas de `consumo_ia` existem, com custo, e entram no orçamento do mês (`OrcamentoRepository`) | integração | não registrar as linhas no caminho de falha |
| RF6 | `GET /v1/execucoes/:id` da execução cortada responde `falhou` com `LIMITE_DA_EXECUCAO`, na ferramenta, na proposta do Assistente, no Tutor e no resumo do Analista | integração | mapear o código para `ERRO_INTERNO` |
| RF6 | A pergunta do Tutor cortada não conta no freio: com o freio em 1, a pergunta cortada e depois uma nova, a nova é aceita | integração | contar a pergunta de execução que falhou |
| RF6 | A tela: a ferramenta e a conversa mostram a mensagem do limite; o Tutor, a de indisponível; o Analista, "Não deu para gerar o resumo agora." | unidade de tela (Vitest) | trocar o texto |
| RF7 | `GET /v1/operacao/uso` com duas execuções cortadas hoje e uma no mês passado: `noLimite.hoje = 2`, `mes = 2`, por tarefa | integração, `painel-leitura.int.test.ts` | contar `falhou` de qualquer código |
| RF7 | O contador `ia.execucao.no_limite` soma uma vez por execução, também na entrega duplicada | integração, com `MedidorDeTeste` | somar antes do `update` condicional |
| RF7 | O alerta tem a entrada no runbook | `tools/guardas/alerta-tem-runbook.test.ts` | — |
| RF8 | A Turmma suspende `conversa_e_ferramentas` na escola A: o `POST` da ferramenta de A responde `FUNCAO_SUSPENSA`; a execução `pendente` de A na fila falha sem chamar o modelo; B segue | integração, `apps/api/test/operacao-funcoes.int.test.ts` (novo) | ler só a `suspensao_de_funcao` |
| RF8 | Em todas: A e B recusam | integração | ler só a linha da escola |
| RF8 | Motivo fora da lista: `ENTRADA_INVALIDA`; sem segundo fator: o guard recusa; com o limite do painel estourado: 429 | integração | aceitar texto livre |
| RF9 | Escola criada depois da suspensão em todas nasce suspensa; retomada, volta | integração | gravar a suspensão por escola sem a linha global |
| RF10 | As quatro combinações (só coordenação, só Turmma, as duas, nenhuma); a coordenação retoma a dela e a da Turmma segue; o `POST …/retomar` da Operação não toca na da coordenação | integração | a retomada de uma apagar a outra |
| RF11 | `GET /v1/governanca/funcoes` traz `suspensaoPelaTurmma` com data, motivo e `emTodas`, sem o apelido; a tela mostra o selo sem botão e, com as duas, as duas linhas | integração e unidade de tela | serializar a linha inteira |
| RF12 | Os casos de efeito da suspensão da coordenação (o lote só se rejeita; o encaminhamento de assunto delicado e o aviso de atenção humana continuam; o aprovado fica) repetidos com a suspensão da Turmma | integração, nos arquivos de cada efeito, com `describe.each` sobre a origem | — (o teste roda nas duas origens) |
| RF13 | Suspender pela Turmma na escola A: uma linha `funcao.suspensa` em A com `autor_operador`; em todas: uma por escola e a global; a leitura da escola mostra "Turmma"; o segundo clique não audita | integração | auditar no `on conflict` |
| RF14 | Adaptação suspensa (pela coordenação e, noutro caso, pela Turmma): aprovar a pendente responde `FUNCAO_SUSPENSA` e nada grava; rejeitar grava; retomada, aprovar grava; a aprovada antes continua aplicável | integração, `entrega.int.test.ts` (o caso de hoje, reescrito) | não consultar a suspensão no `decidir` |
| RF15 | `EFEITO_DA_SUSPENSAO.adaptacao` diz que a pendente só se rejeita e que a obrigação de adaptar continua sendo da escola | unidade, `textos-da-governanca.test.ts` | voltar o texto |
| RF16 a RF18 | As seis AIAs têm a seção "Suspensão numa escola" com a tabela de três colunas, e cada célula de prova aponta arquivo que existe ou diz "leitura do código"; a da adaptação e a dos sinais e alertas têm as etapas 2 a 6 sem "Falta:" | guarda, `tools/guardas/suspensao-nas-aias.test.ts` | apagar uma linha da tabela; apontar arquivo que não existe |

## 2. Isolamento efetivo

| Cenário | Mutação |
|---|---|
| A Turmma suspende só na B: A continua executando e a Governança de A não mostra suspensão | tirar `escola_id = $1` da leitura (A fica suspensa) |
| O gasto anterior de outra escola na mesma execução não conta (RF3) | tirar `escola_id` da soma |
| Coordenação de A não alcança as rotas `/v1/operacao/funcoes` | trocar o guard da operação pelo de sessão |

## 3. Corridas

| Trava | Ordem forçada | Mutação que deixa vermelho |
|---|---|---|
| Duas suspensões da mesma função e escola pela Turmma | a primeira segura a transação (`esperarNaTrava`), a segunda chega e espera; ao fim, uma linha vigente e uma auditoria | tirar o índice parcial (nascem duas) |
| Suspensão em todas e na escola, ao mesmo tempo | idem; as duas linhas coexistem (abrangências diferentes), e retomar uma não retoma a outra | `NULLS NOT DISTINCT` trocado por chave só da função |
| Aprovar a adaptação × a coordenação suspender | a aprovação trava a entrega e lê a suspensão; a suspensão confirmada antes da leitura recusa | ler a suspensão antes de travar a entrega |

## 4. Telas

| Tela | Estado | Texto ou comportamento |
|---|---|---|
| Operação · Funções | carregando, erro, lista | os da aba Uso (`docs/interface.md`, Operação) |
| Operação · Funções | confirmar suspensão | o efeito de `EFEITO_DA_SUSPENSAO` da função, o motivo em lista, "Suspender em todas as escolas" ou "Suspender em <escola>" |
| Operação · Uso | coluna | "Paradas no limite": "0 hoje · 0 no mês"; o detalhe por tarefa no diálogo dos meses |
| Governança | suspensa pela Turmma | "Suspensa pela Turmma em 16/12/2026: incidente." sem botão; com a da coordenação, as duas linhas e o "Retomar" só na dela |
| Ferramenta, conversa | execução no limite | "Não deu para terminar este pedido. Tente de novo, com um pedido menor." |

Os textos exatos dos motivos e as medidas entram em `docs/interface.md` pela tarefa de cada tela. Projetos `chromebook` e
`celular` em toda tela (D51).
