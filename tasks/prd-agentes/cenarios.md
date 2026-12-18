# Cenários — Agentes, a parte mínima do piloto (F11)

> Acompanha `techspec.md`. Cada linha diz o teste, a camada e a mutação que o derruba. Os nomes de arquivo são os
> prováveis, e a tarefa fixa o caminho. Precedentes: `packages/core/src/ia/llm-gateway.test.ts` (gateway com o falso,
> `InMemoryConsumo`, `precos` injetável); `packages/core/src/ia/teto-de-entrada.test.ts` (pior pedido,
> `SOBRA_MAXIMA_DO_TETO`); `packages/core/src/ia/tasks/tarefas.test.ts`; `apps/api/src/ia/orcamento-teto.int.test.ts` (a
> bancada `FilaDeIa`, `entregarDeNovo`, relógio); `apps/api/src/ia/execucao-interrompida.int.test.ts` (`modeloContado(fila,
> { segurar: true })`, local ao arquivo, l. 244: a tarefa não o copia, ver a 2.0 e o `modeloEmVoo`; entregas em paralelo, l. 380); `apps/api/src/material/classificacao.int.test.ts`;
> `apps/api/src/governanca/governanca.int.test.ts`; `apps/api/src/entrega/entrega.int.test.ts` ("listagem e suspensão");
> `apps/api/src/atividade/correcao/correcao.int.test.ts` ("com a função suspensa…"); `apps/api/test/painel-escrita.int.test.ts`,
> `painel-leitura.int.test.ts`, `operacao-isolamento.int.test.ts`, `incidente.int.test.ts`, `painel.fixture.ts`,
> `virada-do-ano.int.test.ts`, `contracts.test.ts`, `architecture.test.ts` (`LEITOR_DO_INCIDENTE`); `apps/api/test/write-block-trigger.ts`
> (`esperarNaTrava`); `e2e/operacao-uso.spec.ts`, `e2e/governanca.spec.ts`. Nenhum teste dorme nem chama provedor pago
> (regra 30, item 3); dados inventados (regra 20, item 17).

## 1. Limite por execução

| RF | Cenário | Camada e arquivo | Mutação que o derruba |
|---|---|---|---|
| RF1 | Toda tarefa de `TASK_CATALOG` tem `limiteDaExecucao` com `passos` inteiro ≥ 1 e `custoMicros` inteiro ≥ 1 | unidade, `tarefas.test.ts` | `passos: 0`; custo não inteiro |
| RF2 | Preços de teste em que a repetição por saída inválida estoura o custo: a primeira sai, a segunda não, `LIMITE_DA_EXECUCAO`, `adaptador.chamadas = 1`, soma das linhas ≤ limite | unidade, `llm-gateway.test.ts` | conferir depois da chamada |
| RF2 | Limite de passos 2, principal fora e reserva ligada: duas saem, a terceira não | unidade | contar só as do principal |
| RF2 | Limite de passos 2, 429 no principal e o menor com saída inválida: a repetição não sai, `LIMITE_DA_EXECUCAO`, `adaptador.chamadas = 2` | unidade | contar por `gasto.tentativas` |
| RF2 | 429 no principal e o menor recusado pelo custo (o menor mais caro na tabela de teste): o 429 deixa a linha, o menor não sai | unidade | conferir só no topo da volta |
| RF2 | Balde do principal cheio, o menor do balde é escolhido e recusado pelo custo | unidade | conferir antes de escolher o modelo |
| RF2 | A reserva mais cara corta onde o principal caberia | unidade | preço sempre do principal |
| RF2 | O preço muda entre duas chamadas (relógio): cada passo pelo preço vigente nele | unidade | ler o preço uma vez |
| RF2 | Modelo sem preço na tabela: vale o preço-teto, e a chamada acima dele não sai | unidade | preço ausente como zero |
| RF2 | O corte em cada saída (o principal, o menor do degrau do 429, o menor do balde cheio): nenhuma linha com tokens, custo ou provedor pelo passo cortado; a vaga do passo cortado volta ao balde (`acertar(0)`), e no degrau a do principal, cujo 429 saiu, fica; `errosDaChamada` não soma | unidade, limitador falso | corte registrado como chamada; vaga não devolvida; devolver a vaga do principal |
| RF2 | Primeira chamada já acima do custo: nenhuma sai; uma linha sem tokens, provedor nulo e `envio_externo` falso, com o código | unidade | não registrar a falha sem chamada |
| RF2 | No lote, o mesmo corte sem chamada: a linha é gravada e a execução termina `falhou`, sem adiar | integração, `limite-da-execucao.int.test.ts` (novo), `FilaDeIa` | marcar o erro como `semEnvio` |
| RF3 | `daExecucao` (`apps/api/src/ia/consumo.repository.int.test.ts`): execução de A com uma linha sem chamada (`tentativas = 0`) e duas com chamada de custos X e Y devolve `{ passos: 2, custoMicros: X + Y }` | integração do repository | `count(*)`; custo 0 |
| RF3 | `GastoDaExecucao` falso com o custo anterior a menos de um passo do limite: a primeira chamada não sai, `adaptador.chamadas = 0` | unidade | ignorar `anterior.custo` |
| RF2 | Limite de passos 3, 429 nas duas voltas do principal e o menor da primeira com saída inválida: o menor da segunda não sai, `adaptador.chamadas = 3` | unidade | `anterior + gasto.tentativas`, com ou sem o +1 |
| RF2 | Num pedido interativo, a leitura do gasto lança: `IA_INDISPONIVEL`, `adaptador.chamadas = 0` | unidade, `GastoDaExecucao` falso que lança | tratar a falha como gasto zero; ler o gasto só no lote |
| RF3 | Lote com a segunda chamada recusada depois de sair (5xx ou prazo, não `sem_vaga`; `IA_INDISPONIVEL` adiável): volta a `pendente`; `entregarDeNovo`; com limite de 3 passos (tarefa de teste com `limiteDaExecucao` próprio, injetada na bancada), só uma sai na segunda passada, e termina `falhou LIMITE_DA_EXECUCAO` | integração, `limite-da-execucao.int.test.ts` | não ler o gasto anterior |
| RF4 | Por tarefa: o pior caminho ao preço-teto ≤ `custoMicros` ≤ pior × 1,1; e, a cada preço de `PRECO_DOS_MODELOS` (até a F5c, cada vigência da tabela dentro do maior preço-teto entre os perfis: a 8.0, `techspec.md` §5), o pior caminho ≤ limite; `passos` = 6 nas tarefas que têm menor pelo catálogo, 4 nas outras | unidade, `limite-da-execucao.test.ts` (novo) | baixar um limite; preço acima do teto na tabela; `passos: 4` numa tarefa com degrau |
| RF4 | O pior caminho montado no falso (429 e menor nas duas voltas, depois a reserva) conclui, por tarefa | unidade, `limite-da-execucao.test.ts` (a 8.0); e, pelo processador e pelo banco, com a entrada de `piorEntradaDaTarefa`, os adaptadores gastando o pior caso e o menor ligado, em `limite-da-execucao.int.test.ts` (a 9.0), com o mesmo caminho e um passo a menos no limite cortado | limite de passos 5 |
| RF4 | Turno do Tutor com `assunto_delicado` no pior caminho conclui e grava `atencao_humana` | integração | limite abaixo do pior |
| RF5 | Cortada na terceira chamada (o 429 do principal vai à reserva, a reserva devolve saída inválida, e a repetição não cabe nos 2 passos): as duas linhas de `consumo_ia` existem, com custo, e entram no orçamento do mês; não há linha do corte quando já saiu chamada | integração | não registrar no caminho de falha |
| RF6 | `GET /v1/execucoes/:id` responde `falhou` com `LIMITE_DA_EXECUCAO` na ferramenta, na proposta, no Tutor e no Analista | integração | mapear para `ERRO_INTERNO` |
| RF6 | Depois do corte, um pedido novo (chave nova) gera outro `execucaoId` e conclui; a mesma chave devolve a cortada | integração | devolver a execução cortada |
| RF6 | O turno do Tutor cortado, pelas rotas: a resposta do `GET` não repete a pergunta, o professor vê a pergunta sem resposta em `GET /v1/tutor/uso` (`semRespostaHoje`, sem o texto), e o log do corte não leva o texto (o que as rodadas da 8.0 deixaram para a 9.0) | integração, `limite-da-execucao.int.test.ts` | repetir a pergunta na resposta; contar a cortada em `trocasHoje` |
| RF6 | Freio em 1: a pergunta cortada e uma nova; a nova é aceita. Pacote da turma no limite menos um: a cortada não o consome | integração | contar execução `falhou` |
| RF6 | Telas: a ferramenta e a conversa mostram a mensagem do limite; o Tutor, a de indisponível; o Analista, a dele | unidade de tela | trocar o texto |
| PRD §7 | Classificação cortada no limite: a seção fica sem classificação, `falhas_seguidas` + 1, e a contagem da Operação a mostra | integração, molde de `classificacao.int.test.ts` | não chamar `aoFalharDefinitivo` no corte |
| RF7 | Relógio fixo no dia 15 (o `agora` do `PainelService`), `hoje` no dia de São Paulo dele. Escola A: duas cortadas hoje, uma no começo deste mês, uma no mês passado; escola B: uma hoje. `GET /v1/operacao/uso`: A `hoje = 2, mes = 3`, B `hoje = 1`, e `porTarefa` certo | integração, `painel-leitura.int.test.ts` | `mes = hoje`; contar `falhou` de qualquer código; somar as escolas |
| RF7 | O dia vira no fuso de São Paulo: cortes às 23h50 e às 00h10 caem em dias diferentes | integração | dia em UTC |
| RF7 | Contador: duas entregas em paralelo (a primeira segura o modelo, a segunda encerra como interrompida e grava a linha estimada, que já é gasto da execução; a primeira solta e é cortada, e o `update` não devolve a linha): contador 0 e nenhuma linha de log; no corte que vence, 1 | integração, `MedidorDeTeste` | somar antes do `update` condicional |
| RF7 | O alerta tem entrada no runbook | `alerta-tem-runbook.test.ts` | — |
| RF7 | O alerta dispara no primeiro corte de uma série que acabou de nascer e no aumento de uma que já existia; a série zerada e a escola sem série não disparam; volta ao normal 15 min depois | integração, `infra/test/alerta-da-execucao-no-limite.int.test.ts` | só o `increase()`, que não conta o primeiro ponto da série |
| RF2 | A leitura do gasto se mede: uma duração por leitura (a que dá certo e a que lança), a falha contada por tarefa, a série em zero desde o início, e nada sem execução | unidade, `llm-gateway.test.ts` | não contar a falha; não gravar a duração |
| §7c | Carga `infra/k6/justica-entre-escolas.js`, `FASE=sala` e `FASE=reserva`: zero `LIMITE_DA_EXECUCAO` no banco e p95 do turno contra a base | carga, na tarefa do gateway | baixar o limite do Tutor |

## 2. Suspensão pela Turmma e adaptação

| RF | Cenário | Camada e arquivo | Mutação que o derruba |
|---|---|---|---|
| RF8 | A Turmma suspende `conversa_e_ferramentas` em A: o `POST` da ferramenta de A recusa `FUNCAO_SUSPENSA`; a execução `pendente` de A falha sem modelo; B segue | integração, `apps/api/test/operacao-funcoes.int.test.ts` (novo) | ler só a `suspensao_de_funcao` |
| RF8 | Em todas: A e B recusam | integração | ler só a linha da escola |
| RF8 | Classificação suspensa pela Turmma: o `POST` do `reclassificar` recusa, o comando `reclassificar-escola` recusa, a rotina das 19h não agenda, a extração do PDF não agenda; a mudança de recorte (`refazOsRecortes`, o `PATCH`) usa a mesma conferência e fica coberta por esses quatro | integração, nos testes de cada um | `funcaoEstaAtiva` ler só a `suspensao_de_funcao` |
| RF8 | `GET /v1/time` mostra a função suspensa pela Turmma | integração | manter o repository direto |
| RF8 | Tutor suspenso em todas com um turno rodando: a resposta do modelo fica em voo depois da conferência do gateway, a Turmma suspende, a resposta chega; o turno conclui, e a pergunta seguinte recebe `FUNCAO_SUSPENSA` | integração, `modeloEmVoo` (local ao `tutor.int.test.ts`; o `modeloContado` segura antes do gateway, que recusaria ao soltar) | conferir a suspensão a cada passo |
| RF8 | Motivo fora da lista: `ENTRADA_INVALIDA`; sem segundo fator, o guard recusa; o limite do painel estourado, 429 | integração | aceitar texto livre |
| RF8 | Escola que não existe (no `GET` e nos `POST`), chave fora do catálogo, retomar o que não está suspenso: o mesmo `NAO_ENCONTRADO`, igual ao da escola que existe sem suspensão | integração | deixar a FK virar 500 |
| RF9 | Escola criada pelo painel depois da suspensão em todas, com ano letivo e professor montados pela fixture: o pedido dela recusa; retomada, conclui | integração | gravar só por escola, sem a linha global |
| RF10 | As quatro combinações; a coordenação retoma a dela e a da Turmma segue; a Operação retoma a dela e a da coordenação segue; só com a da Turmma, a rota de retomar da coordenação responde `NAO_ENCONTRADO` | integração | a retomada de uma apagar a outra |
| RF11 | `GET /v1/governanca/funcoes`: `suspensaoPelaTurmma` com as duas (em todas e na escola), sem o apelido; tela: "Funcionando" só sem nenhuma, "Suspender" só sem a da coordenação, o selo sem botão, nas quatro combinações | integração e unidade de tela | "Funcionando" por `suspensao === null` |
| RF10 | Governança só com a da Turmma (2.0): `suspensa: true` e `suspensao: null`, e a rota de retomar da coordenação responde `NAO_ENCONTRADO`; com as duas, `suspensao` é só a da coordenação; retomada a dela, `suspensa` segue `true` e `suspensao` volta a nulo | integração, `governanca.int.test.ts` | `vigentes()` inteiro em `suspensao`; `suspensa` só da coordenação |
| RF12 | Os efeitos da coordenação (lote só se rejeita; encaminhamento e `atencao_humana` continuam; o aprovado fica) com `describe.each` sobre a origem (no lote da correção); no Tutor a coordenação é o caso de hoje e a Turmma, na escola e em todas, um caso próprio (`it.each`), porque o de hoje mistura o pacote esgotado e o 429 | integração, nos arquivos de cada efeito | `estaSuspensa` ler só a `suspensao_de_funcao` |
| RF13 | Suspender em A: uma `funcao.suspensa_pela_turmma` em A com `autor_operador`; em todas: uma por escola e a global; retomar audita só com a linha devolvida, e em todas, uma `funcao.retomada_pela_turmma` por escola e a global (mutação também: auditar só a global); `autorParaAEscola` devolve "Turmma", nunca o apelido | integração e unidade | auditar sem a linha; devolver o apelido |
| RF13 | Gatilho de teste faz o insert em `auditoria` lançar só na auditoria de `suspensao_pela_turmma` da escola B: retomar em todas deixa a função suspensa (`retomada_em` nulo) e zero `funcao.retomada_pela_turmma`; suspender em todas deixa zero linha vigente da função e zero `funcao.suspensa_pela_turmma` | integração | gravar fora da transação; auditar por escola noutra transação |
| RF13 | DTO da Operação e da Governança estritos: campo a mais não passa; nenhum leva `suspensa_por` da coordenação | `contracts.test.ts` | serializar a linha |
| RF11 | Guarda sobre `apps/web/src` (fora testes): nenhum texto casa `/coordenação (suspendeu\|pausou)\|[Ss]uspensa pela coordenação\|coordenação tiver suspendido/`; `avisoDaPausa('suspenso')` do aluno sem atribuição; os avisos dizem "suspensa nesta escola"; o RF12 roda também com a suspensão vinda da Turmma | guarda em `tools/guardas/` e unidade de tela | voltar o selo em `Time.tsx`; voltar a pausa do Tutor |
| RF11 | A guarda `ATRIBUICAO` (mais larga que o regex acima) acusa o contorno (maiúscula, plural, sem acento, soma, template, JSX em linhas, entidade, até três palavras no meio) e deixa passar a coordenação como destinatária ("Fale com a coordenação"); lê o texto e não o comentário; o aviso do Painel diz quem retoma (`quemRetoma`); o professor e o aluno leem o mesmo aviso com a suspensão vinda da coordenação e da Turmma | guarda em `tools/guardas/`, unidade de tela e e2e (`aluno-fluxo.spec.ts`, `professor-conversa.spec.ts`) | só o regex do `cenarios.md`; o Painel calar quem retoma |
| PRD §7 | Suspensa pela Turmma, vira o ano: segue suspensa e a Governança a mostra | integração, molde de `virada-do-ano.int.test.ts` | prender a suspensão ao ano |
| §4 | Escola sem ano letivo em curso: os `GET` e `POST` da Operação funcionam; a Governança mostra; o Uso traz `noLimite` com zeros, sem omitir a escola | integração | filtrar pelo ano |
| RF14 | Adaptação suspensa (pela coordenação; noutro caso, pela Turmma): aprovar recusa e nada grava; rejeitar grava; retomada, aprovar grava; a aprovada antes continua aplicável | integração, `entrega.int.test.ts` (o caso de hoje, reescrito) | não consultar no `decidir` |
| RF14 | Tela do professor: com a adaptação suspensa, Aprovar some, Rejeitar fica, e o aviso não diz quem suspendeu | unidade de tela e e2e (`chromebook`, `celular`) | manter `decideAqui` |
| RF15 | `EFEITO_DA_SUSPENSAO.adaptacao` diz que a pendente só se rejeita e que a obrigação de adaptar é da escola | `textos-da-governanca.test.ts` | voltar o texto |
| RF16 a RF18 | A guarda percorre as chaves com `altoRisco` pelo mapa chave → arquivo; cada uma tem a tabela com as linhas da coordenação, da Turmma e do incidente; prova aponta arquivo que existe ou "leitura do código" com motivo; "sem Falta:" só na adaptação e no `resumo_e_alerta`; os sinais do Tutor ficam **[pendente]** F9 | `tools/guardas/suspensao-nas-aias.test.ts` | tirar uma chave do mapa; apagar uma linha; apontar arquivo inexistente |

Agentes, 3.0 (resolvido na implementação): na escola, o `GET` responde `{ funcoes: [...] }`, os `POST` respondem `200` com a função, suspender duas vezes não audita a segunda, e retomar sem a linha da Turmma nesta escola é `NAO_ENCONTRADO` (a coordenação e a "em todas" não são alcançadas). O log de suspender e de retomar é só `operacao.funcao.suspensa` e `operacao.funcao.retomada` com os ids do contexto, sem apelido; a função e o motivo são da auditoria. A existência da escola do caminho é do `EscolaDoCaminhoRepository`, e `retomar` usa `greatest(now(), suspensa_em)`: o caso da suspensão com a data adiantada fecha sem violar o check.

Agentes, 4.0 (resolvido na implementação): em todas, o `GET /v1/operacao/funcoes` responde `{ funcoes: [...] }` e os `POST` respondem `200` com a função; suspender duas vezes não audita, não loga e não grava a segunda, e retomar sem a linha **em todas** é `NAO_ENCONTRADO` (a da escola e a da coordenação não são alcançadas). A auditoria é a global mais uma linha por escola existente, pela porta única (`AuditoriaRecorder.saveEmTodasAsEscolas`, `insertAuditoriaEmCadaEscola`), e falhar a de uma escola desfaz a suspensão e as outras. A volta (`volta-da-f11.int.test.ts`) lista a função e a escola que o código anterior reabriria.

Agentes, 5.0 (resolvido na implementação): a Governança traz `suspensaoPelaTurmma: [{ suspensaEm, motivo, emTodas }]`, até duas, sem o apelido, e as respostas do `POST` suspender e retomar da coordenação também a trazem; a tela decide "Funcionando" e "Suspender" pelos campos (`suspensao` e `suspensaoPelaTurmma`), diz no selo se a da Turmma é "nesta escola" ou "em todas as escolas", e a retomada da coordenação com a da Turmma vigente anuncia que a função segue suspensa pela Turmma. Os e2e suspendem pela Turmma só na escola; a "em todas" é da integração (`governanca.int.test.ts`, `virada-do-ano.int.test.ts`). O aviso do Painel conta por `suspensa`.

## 3. Isolamento e cercas

| Cenário | Mutação |
|---|---|
| A Turmma suspende só em B: A executa e a Governança de A não a mostra | tirar o predicado de escola inteiro |
| No contexto de A, `daExecucao(<execução de B, com consumo gravado em B>)` devolve `{ passos: 0, custoMicros: 0 }` | tirar `escola_id` da soma |
| A coordenação de A não alcança `/v1/operacao/*` | trocar o guard |
| `architecture.test.ts`: só `SuspensaoPelaTurmmaRepository` (operação) e `SuspensaoRepository` (escola: só lê, sem `@Unscoped`, métodos fixados) tocam a tabela nova; os `@Unscoped` do módulo `funcoes` listados, cada um com a justificativa; a `suspensao_de_funcao`, lida só pelo `SuspensaoRepository` e pela leitura do titular, e escrita só pelo `GovernancaRepository`; `docs/modelo-de-dados.md` nomeia a exceção | um terceiro arquivo que lê a tabela |
| Na 1.0 a cerca é só da tabela nova (o `SuspensaoRepository` lê e não escreve; o `SuspensaoPelaTurmmaRepository` é da 3.0); a da `suspensao_de_funcao` (só `SuspensaoRepository` e titular leem, só `GovernancaRepository` escreve) é a 2.4, com os leitores já pela porta | um terceiro arquivo que lê a tabela; na 2.4, um leitor direto da tabela antiga |

## 4. Corridas

| Trava | Ordem forçada | Mutação |
|---|---|---|
| Suspender × suspender em todas | a primeira segura a transação, a segunda fica bloqueada ou concluída (a asserção é a contagem, não o prazo); uma linha global e uma auditoria por escola | tirar `NULLS NOT DISTINCT` |
| Suspender × suspender na mesma escola | idem; uma linha, uma auditoria | tirar o índice parcial |
| Em todas e na escola | sequencial: as duas coexistem, e retomar uma não retoma a outra | chave só da função |
| Retomar × retomar | a primeira segura; uma retomada e uma auditoria; a segunda `NAO_ENCONTRADO` | auditar sem a linha devolvida |
| Aprovar a adaptação × suspender | uma terceira conexão segura `for update` na entrega; a aprovação espera (`esperarNaTrava`); a suspensão confirma; a trava solta; a aprovação recusa | ler a suspensão antes de travar |

## 5. Telas

| Tela | Teste | O que prova |
|---|---|---|
| Operação · Funções | `e2e/operacao-funcoes.spec.ts` (novo), `chromebook` e `celular` | sem confirmação não suspende; motivo da lista, em português; o efeito e o número de escolas na confirmação; retomar com confirmação; com escola escolhida, as três linhas e cada botão no que existe; anúncio e foco |
| Operação · Funções, a busca | unidade de tela, `Funcoes.test.tsx`, e e2e | a API não filtra por nome: a busca é no navegador sobre as escolas lidas, "Ler mais escolas" lê as 25 seguintes, e "Nenhuma escola lida tem esse nome" diz que a que falta pode estar na página seguinte; o "N escolas" da confirmação de "em todas" é o `total` da API |
| Operação · Funções, a caixa das achadas | unidade de tela, `Funcoes.test.tsx`, e e2e `chromebook` e `celular` | a partir de 768 px, o foco que sai da busca fecha a caixa, e o focado não fica coberto; "Ler mais" não a fecha; o Escape fecha, guarda o termo e devolve o foco ao campo; no `celular`, com o termo digitado, um toque em "Suspender nesta escola" abre o diálogo |
| Operação · Funções, escolas de mesmo nome | unidade de tela, `Funcoes.test.tsx` e `textos-das-funcoes.test.ts` | a rede distingue a achada, o título, a abrangência da confirmação e o anúncio |
| Operação · Uso | `e2e/operacao-uso.spec.ts` | "0 hoje · 0 no mês" na tabela e no cartão de 360 px; "Ver por tarefa" com o nome em português |
| Governança | `e2e/agentes.spec.ts` (os Agentes moram nele, e não em `governanca.spec.ts`) | o selo da Turmma com data, motivo e que só a Turmma retoma, sem botão e sem prometer aviso |
| Mensagens | unidade de tela | "Não deu para terminar este pedido. Tente de novo, com um pedido menor."; "Não deu para gerar o resumo agora. Tente de novo em instantes." |
| Corte, "Tentar de novo" | unidade de tela, `Analista.test.tsx` e `tutor.test.ts` | o Tutor e o Analista oferecem "Tentar de novo" com chave nova; a ferramenta e a conversa não (a mensagem manda fazer um pedido menor), e gerar de novo também sai com chave nova (`Ferramenta.test.tsx`) |
| Corte, pela rota | e2e, `professor-conversa.spec.ts` e `aluno-tutor.spec.ts` | a conversa mostra a mensagem do catálogo sem código; o Tutor, a de `IA_INDISPONIVEL`, sem "pedido menor" |
| Motivos | unidade, `packages/shared` | `NOME_DO_MOTIVO_DA_TURMMA` cobre cada chave, e nenhuma chave aparece na tela |

Medidas e textos finais entram em `docs/interface.md` pela tarefa de cada tela.
