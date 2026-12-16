# Achados das revisões — `tasks/prd-agentes/revisao-spec.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-16 12:23:38 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: não. É revisão de spec, sem código nem foto desta funcionalidade. Li o PRD, a Tech Spec (§3, §4, §5, §9), os cenários (§4), `docs/interface.md` §5a e §11.4, `apps/web/src/operacao/routes.tsx`, `components/CascaDaOperacao.tsx` e `api/painel.ts`, e `areas/coordenacao/governanca/Agentes.tsx`. A tela será vista na validação, nos projetos `chromebook` e `celular`.

**Estados:**
- Aba Funções: a Tech Spec garante carregando, erro e lista, por referência à aba Uso (cenários §4). O vazio fica implícito. As 7 funções são fixas, mas o seletor de escola pode não ter nenhuma escola. Falta o texto de vazio e de "escola não encontrada" para `GET ?escolaId=` com id que não existe. A §4 só define `NAO_ENCONTRADO` para suspender e retomar.
- Coluna no Uso: a "web antiga com a API nova" é coberta pelo padrão da aba Uso, que já tem o estado "Atualize a página". A Tech Spec não menciona e deveria dizer que `noLimite` entra obrigatório no esquema de `packages/shared`.
- Governança: o estado "suspensa pela Turmma" está definido (cenários §4). Os estados vizinhos não estão (B1).

**Acessibilidade:** a Tech Spec deixa implícito.
- Falta dizer que o diálogo de confirmação reaproveita o `ConfirmDialog` e o `useSingleSubmit` do `Agentes.tsx`, que já têm foco, anúncio e envio único.
- O selo "Suspensa pela Turmma" precisa ser texto, não só cor. Pelo padrão do `StatusBadge`, será.
- "Retomar em todas" precisa de nome acessível que diga a função, como o `aria-label` da Governança de hoje.

**Chromebook fraco:** não se aplica de forma relevante. São 7 linhas fixas, sem lista longa e sem upload. O risco é a tabela do Uso, que ganha mais uma coluna (ver Celular).

**Celular:**
- A aba Funções diz "um cartão por função". Está garantido.
- A coluna "Paradas no limite" só fala de tabela. O cartão do celular por escola, sem rolagem a 360 px, que o `docs/interface.md` §5a exige, fica implícito.
- A tabela do Uso já tem 9 colunas de IA e passa da largura. Mais uma coluna precisa de texto curto ("0 hoje · 0 no mês") e do mesmo bloco empilhado no cartão.
- A guarda "projetos `chromebook` e `celular` em toda tela" está nos cenários §4. Os alvos de 24 px e 44 px não aparecem em nenhuma linha da Tech Spec.

**Ação oficial protegida:** em parte.
- Suspender mostra o efeito (`EFEITO_DA_SUSPENSAO`), o motivo em lista e o escopo. Está garantido.
- Retomar não está protegido (B2).

**Dados e ações contra a §4:**

| Dado ou ação | Rota na §4 |
|---|---|
| Lista das 7 funções | `GET /v1/operacao/funcoes` |
| Suspender e retomar | os dois `POST` |
| Coluna no Uso | `GET /v1/operacao/uso`, com `noLimite` |
| Selo na Governança | `GET /v1/governanca/funcoes` |
| Lista de escolas do seletor | sem rota listada; a `GET /v1/operacao/escolas` paginada existe, e a Tech Spec não diz que o seletor a usa |
| "Ver por tarefa" no diálogo dos meses | sem rota nem dado (B3) |

Também faltam, na aba nova, o item em `CascaDaOperacao.tsx:16-17` (hoje só Escolas e Uso), a rota em `routes.tsx`, o título do documento em `document-title.ts` e o texto "duas abas" em `docs/interface.md` §5a e §11.4. A Tech Spec cita o `interface.md` em geral, mas não essas peças.

**Bloqueantes**

- **B1. Governança, estado com suspensão só da Turmma (§9, cenários §4).**
  - `Agentes.tsx:210-212` mostra "Funcionando" quando `funcao.suspensao === null`, e `:228-235` mostra o botão "Suspender esta função".
  - Com a suspensão da Turmma vindo em campo separado (`suspensaoPelaTurmma`), a tela diria "Funcionando" para uma função parada. É informação falsa para a coordenação.
  - A Tech Spec só descreve o selo "sem botão". Não diz o que acontece com a insígnia "Funcionando" nem com o "Suspender".
  - Correção exigida: escrever, para as quatro combinações do RF10, a insígnia mostrada, os botões disponíveis e as linhas de texto. "Funcionando" só aparece quando as duas origens estão livres. O selo diz o que a escola faz ("A Turmma retoma e avisa a escola"), e não só a data e o motivo. Hoje o texto é "Suspensa pela Turmma em 16/12/2026: incidente.", sem próximo passo. O teste de tela cobre as quatro combinações.

- **B2. Aba Funções, escola escolhida e retomar (§9, §4).**
  - Com o seletor em uma escola A e a função suspensa em todas, a tela "age só nela". "Retomar em A" cairia em `NAO_ENCONTRADO` (§4), porque a linha vigente é a global. "Suspender em A" criaria uma segunda linha que não muda nada na prática.
  - Retomar não tem diálogo definido. A §9 e os cenários só descrevem a confirmação de suspender. Retomar uma função de alto risco, parada por incidente, em todas as escolas, num clique, vai contra "ação oficial explícita".
  - Correção exigida:
    - Com escola escolhida, a linha mostra as duas situações ("Suspensa em todas as escolas" e "Suspensa nesta escola"), e o botão de cada uma age só no que existe.
    - "Retomar" abre confirmação com função, escopo ("todas as escolas" ou o nome da escola), motivo da suspensão vigente, desde quando e o que volta a funcionar.
    - Cenário e teste para os dois casos.

- **B3. "Ver por tarefa" no diálogo dos meses sem dado (§9, §4).**
  - O diálogo dos meses lê `GET /v1/operacao/escolas/:id/uso-ia`, que traz os 12 meses anteriores pelo retrato (`painel.ts:105`). O `porTarefa` da §4 só cobre hoje e o mês corrente, em `/uso`.
  - Os 12 meses anteriores com detalhe por tarefa exigiriam retrato novo. A Tech Spec só cria o índice parcial de `execucao_agente`.
  - Correção exigida: escolher uma das duas. (a) O detalhe por tarefa vira expansão da linha ou do cartão do Uso, ao lado de `noLimite` (hoje e mês). (b) A rota `uso-ia` e o retrato ganham o campo, com a migration e o teste. Na (a), tirar "no diálogo dos meses" de §9 e dos cenários. O nome da tarefa na tela vai em português, não a chave interna.

- **B4. Mensagem do limite no resumo do Analista (§9, regra 8 do revisor).**
  - "Não deu para gerar o resumo agora." não diz o que fazer.
  - Correção exigida: "Não deu para gerar o resumo agora. Tente de novo em instantes." O teste de tela do cenário RF6 confere o texto novo. Os outros dois textos (ferramenta e Tutor) dizem o que fazer e estão bons.

**Recomendações**
- Os motivos da Turmma (`MOTIVOS_DA_TURMMA`: `troca_de_modelo_ou_prompt`, `erro_recorrente` e outros) aparecem na tela da coordenação. A §3 os define como chaves, e os cenários §4 adiam "os textos exatos" para o `interface.md`.
  - Pedir já um `NOME_DO_MOTIVO_DA_TURMMA` em `packages/shared`, em português corrente, como existe para `MOTIVOS_DE_SUSPENSAO`. "Prompt" não pode chegar à coordenação.
  - Pedir um teste de que nenhuma chave cai na tela.
- `FUNCAO_SUSPENSA` (`messages.ts:27`) manda "falar com a coordenação". Com a suspensão da Turmma, a coordenação só vê o selo na Governança e não pode retomar. A mensagem continua válida, mas o selo precisa responder à pergunta que ela vai fazer (B1).
- O seletor de escola da aba Funções pode ficar longo. Dizer se é busca por nome ou lista paginada, e que usa a `GET /v1/operacao/escolas`. Hoje a §9 diz só "o seletor de escola".
- "Suspender em todas" não mostra quantas escolas serão alcançadas. Acrescentar o número na confirmação, pelo mesmo motivo do B2.
- Dizer que, depois de suspender ou retomar, a tela anuncia o resultado e devolve o foco ao botão, como faz o `Agentes.tsx` (`definirAnuncio` e `focoDeReserva`).
- A tela de Funções guarda o segundo fator e o limite de taxa do painel. Na aba, tratar o 429 como o diálogo do Orçamento trata ("tente de novo em N minutos").

Arquivos relevantes:
- `tasks/prd-agentes/techspec.md`
- `tasks/prd-agentes/cenarios.md`
- `apps/web/src/areas/coordenacao/governanca/Agentes.tsx`
- `apps/web/src/operacao/components/CascaDaOperacao.tsx`
- `apps/web/src/operacao/api/painel.ts`

## llm-integrator · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-16 12:23:45 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: AJUSTES NECESSÁRIOS

Perfis usados: nenhum novo. A Tech Spec §8 diz "nenhuma chamada nova". O limite é calculado ao preço-teto por perfil: rápido R$ 2 e R$ 8 por milhão de tokens de entrada e saída; padrão, complexo e visão R$ 10 e R$ 40. Os perfis de hoje não mudam.

Custo estimado por professor/mês: não há chamada nova, então não há custo novo. A spec só fixa o teto por execução, com o pior caminho em cerca de R$ 0,22 no turno do Tutor e R$ 26,77 no resumo do Analista (§5, item 1). Falta a estimativa de chamadas por professor por mês e a tabela por tarefa. Não bloqueia, porque nada é adicionado. Veja as recomendações.

Prompt versionado: não se aplica. Nenhum prompt novo.

Validação de schema: não se aplica. A saída dos modelos não muda e `interpretar` continua com o caminho de erro.

Aprovação humana no caminho: sim. A entrega nasce pendente e a adaptação suspensa só se rejeita (RF14). O Tutor continua na exceção da regra 70, item 3.

### Itens da lista, por seção da Tech Spec

| Item | Situação |
|---|---|
| 1. SDK só no adaptador | Não se aplica. A spec não toca em adaptador. |
| 2. Perfil mais barato | Não se aplica. Os perfis não mudam. |
| 3. Prompt em arquivo | Não se aplica. |
| 4. Saída validada | Não se aplica. |
| 5. Timeout, retry e limite de custo por escola | Garantido por §5.1 a §5.3 e §6 do PRD. Os dois pontos que furam estão nos bloqueantes. |
| 6. Registro completo | Garantido por RF5 e §5.3. O caminho de falha grava as chamadas que saíram. Ver bloqueante 2 sobre o lote. |
| 7. Teste com adaptador falso | Garantido. Os cenários usam o falso, `InMemoryConsumo` e uma tabela de preços injetada. |
| 8. Fila, idempotência e reinício | Garantido por §5.4 e §5.5 e pelo RF3. O gasto anterior é lido de `consumo_ia` pela execução. |
| 9. Entrega nasce `pendente` | Garantido, e fecha a lacuna da adaptação (§5 da suspensão, item 4). |
| 10. Limite de passos e de custo | Declarado e testado na spec (RF1 a RF4), mas com dois furos no desenho (bloqueantes 1 e 2). |

### Bloqueantes

1. **A conferência não cobre toda chamada que sai, e `passos` contado por `gasto.tentativas` subconta.** Seções §5.1 e §5.3, contra `packages/core/src/ia/llm-gateway.ts:487` e `:625`.
   - Dentro de uma volta de `chamarAteValer`, `gasto.tentativas` sobe uma vez (linha 487). Mas `chamarComDegrau` pode sair duas vezes na mesma volta. A primeira é o principal que devolve 429 e deixa uma linha `chamadaSemUso` em `gasto.chamadas`. A segunda é a chamada ao modelo menor, aberta em `descerPorLimite` (linha 625).
   - A §5.3 confere uma única vez, no começo da volta, com o preço "do destino da volta". A chamada ao menor, com outro preço, sai sem conferência. Isso contraria o RF2 ("antes de cada passo") e a definição do RF1 ("cada chamada que sai").
   - A conta de passos mistura duas fontes. O gasto anterior vem da soma das linhas de `consumo_ia`, que valem 1 cada. O gasto da volta vem de `gasto.tentativas`, que conta 1 mesmo quando saíram duas chamadas.
   - O pior caminho "duas chamadas por destino" (§5.1) também fica abaixo do real. Com a degradação para o menor, uma execução legítima chega a quatro ou mais linhas por destino. Numa segunda de manhã, com 429 em rajada, isso corta execução legítima ou deixa passar passo sem conta.
   - Correção exigida:
     - (a) Contar passos por `gasto.chamadas.length`, mais o gasto anterior.
     - (b) Mover a conferência para o ponto único em que a chamada sai, `chamarContando`/`chamarModelo`, ou repeti-la antes da chamada ao menor, com o preço do menor.
     - (c) Refazer o pior caminho do RF4 incluindo o 429 seguido do menor, e o `passos` das tarefas que podem descer.
     - (d) Acrescentar o cenário "429 no principal, menor recusado pelo custo".
   - Hoje o cenário de RF2 "contar só as chamadas do principal" cobre a reserva, mas não o menor.

2. **`semEnvio` no `LIMITE_DA_EXECUCAO` contradiz o registro e a decisão de adiar.** Seção §5.3, contra `llm-gateway.ts:380` e `errors.ts:62`.
   - A spec diz que o erro é `semEnvio`. O getter `semEnvio` hoje depende só de `motivo` (`sem_vaga` ou `disjuntor`). Se o limite passar a valer `semEnvio`, duas coisas acontecem no lote:
     - Com `gasto.chamadas.length === 0`, o gateway não grava linha de consumo (linha 380). Isso contradiz o cenário "primeira chamada já acima do custo: uma linha de consumo sem tokens e com o código".
     - Qualquer código que trate `semEnvio` como "adie e tente de novo" pode adiar o corte, e a spec diz que é falha definitiva (§5.4). Na janela entre voltas, `devolverAVaga` também leria `semEnvio`.
   - Correção exigida: dizer na spec que `LIMITE_DA_EXECUCAO` não é `semEnvio` ou, se for, qual condição de `semEnvio` ele usa. O getter e `adiavelNoLote` precisam excluí-lo. Acrescentar teste do lote com `chamadas.length === 0` que prove a linha gravada e a falha definitiva.

3. **A suspensão da Turmma não chega a quem lê a tabela direto, sem passar pela porta.** Seção §5, suspensão, item 2: "todo leitor de hoje passa a ver as duas sem mudar de chamada". Isso é falso para estes leitores:
   - `apps/api/src/assistente/suspensoes-da-escola.repository.ts:14-16`, que alimenta o time do Assistente (`time.service.ts`).
   - `packages/core/src/material/agendamento-da-classificacao.repository.ts:79-81`, a guarda do agendamento noturno da classificação.
   - O gateway ainda recusa a execução em `exigirFuncaoAtiva`, mas a suspensão da Turmma não aparece no time do Assistente, e o agendador noturno segue enfileirando. Cada execução falha e soma `falhas_seguidas`.
   - Isso viola os RF8 e RF12, e a classificação noturna é o caso que o PRD cita (§7).
   - Correção exigida:
     - (a) Listar esses dois leitores nos módulos da spec.
     - (b) Mandá-los pela mesma consulta de duas tabelas da porta, ou por um repositório comum.
     - (c) Acrescentar cenário por leitor, com a mutação "ler só `suspensao_de_funcao`".
     - (d) Fazer o `architecture.test.ts` falhar quando a tabela `suspensao_de_funcao` for lida fora do repositório da porta e do da Governança.

### Recomendações

- **Preço desconhecido vira custo zero.** Hoje `custoDaChamada(…, undefined)` devolve 0 (`consumo.ts`), e `PRECO_DOS_MODELOS` só tem modelos falsos a preço zero. Os testes do RF4 sobre "cada preço da tabela" passam sem provar nada até a F5c. Na conferência do limite, trate preço ausente como o preço-teto do perfil, para falhar fechado. Registre também que o RF4 só prova de verdade depois da F5c.
- **Retry interno do `ResilientAdapter`.** O 429 repetido uma vez dentro do adaptador não cobra e não vira linha. Diga na §5.1 que ele não conta como passo, para a definição do RF1 ficar fechada.
- **Teto do Analista.** R$ 26,77 por resumo sobre o piso de R$ 5 por aluno por mês (D39) deixa o limite longe de proteger a escola pequena. O número vale como "pior legítimo", mas o orçamento do mês continua sendo a proteção real. Deixe isso escrito.
- **Estimativa de custo.** Anexe uma tabela de chamadas por professor por mês, por tarefa e perfil, com o custo pelo preço-teto. Sem isso a precificação segue sendo chute.
- **Suspensão em execução longa.** A suspensão é lida uma vez no começo, e o RF8 aceita que "a que já roda termina". Com a F9 (busca) a execução fica longa, então vale conferir de novo entre passos. Registre como pendência da F9.
- **Mensagem do limite no Tutor.** O Tutor mostra a mensagem de `IA_INDISPONIVEL` (§9). Confirme na revisão de interface que o texto não sugere "tente de novo" em loop. A pergunta cortada não conta no freio, então o aluno pode repetir sem custo de freio.

### Arquivos lidos

- `tasks/prd-agentes/techspec.md`
- `tasks/prd-agentes/prd.md`
- `tasks/prd-agentes/cenarios.md`
- `packages/core/src/ia/llm-gateway.ts`
- `packages/core/src/ia/errors.ts`
- `packages/core/src/ia/consumo.ts`
- `packages/core/src/ia/suspensao.ts`
- `packages/core/src/ia/suspensao.repository.ts`
- `apps/api/src/assistente/suspensoes-da-escola.repository.ts`
- `packages/core/src/material/agendamento-da-classificacao.repository.ts`

## privacy-guardian · 1ª rodada · REPROVADO · 2026-12-16 12:24:38 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: REPROVADO

Campos pessoais tocados: o apelido do operador Turmma em `suspensao_pela_turmma.suspensa_por` e `retomada_por` (é novo), e o `auditoria.autor_operador` em `funcao.suspensa` e `funcao.retomada`. Esse campo já existe, mas passa a ser gravado também na auditoria da escola e numa linha global. Nenhum campo novo de aluno, professor ou coordenação. Sem campo proibido para aluno, e não há adaptação nem diagnóstico novo.

Fora da tabela de dados do docs/lgpd.md: a seção 7 da Tech Spec manda criar a linha do apelido em `suspensao_pela_turmma`, com finalidade e retenção (vigência + 5 anos), e isso está certo. Mas a linha que já existe, "Identificador do operador Turmma na auditoria" (`docs/lgpd.md:114`), dá como finalidade "prestação de contas à escola" e não diz que o apelido nunca chega à escola. Isso contradiz o RF13 e a seção 7. Ver o bloqueante 1.

Autorização por objeto: ok nas rotas da escola. A leitura `escola_id = <contexto> or escola_id is null` está nas seções 3 e 6, com teste efetivo (B suspensa só nela não alcança A). As rotas `/v1/operacao/funcoes` ficam atrás do guard da operação: a credencial de escola recebe a mesma resposta de rota inexistente (C46, que já existe). Um `escolaId` que não existe na retomada responde `NAO_ENCONTRADO`. A linha global (`escola_id` nulo) fica de fora do `listDaEscola` de hoje, porque ele filtra por igualdade.

Logs: limpos no desenho (seção 7): `ia.execucao.no_limite` e `operacao.funcao.suspensa` levam só ids, tarefa, função e código, sem apelido nem motivo livre. É o padrão de `painel.service.ts`.

Auditoria: presente em suspender e retomar (seções 5 e 7). Tem uma linha por escola e a global, e o segundo clique não audita, coberto pelo cenário de corrida. Falta a leitura que deve mostrar "Turmma" no lugar do apelido, que é o bloqueante 1.

Envio externo: nada novo (seção 8). Quando o corte vem antes do envio, a linha de `consumo_ia` não tem tokens nem `provedor`. O que saiu antes do corte fica em `consumo_ia` com o `provedor`. A lista de compartilhamento do titular continua certa.

Seed/fixture: sintético (`cenarios.md`, cabeçalho: "dados inventados").

Pergunta de fechamento: nada aqui tira resposta da secretaria. O que foi enviado antes do corte continua em `consumo_ia` com o destino, e os atos `funcao.*` não são dado do aluno. Passaria se não fossem os bloqueantes.

Bloqueantes:

1. **A promessa "a escola vê Turmma, nunca o apelido" não tem leitor nem teste.**
   - **O que está errado:** a seção 7 da Tech Spec (Auditoria) diz que "a leitura da escola (Registros e dossiê) mostra 'Turmma', nunca o apelido". O RF13 em `cenarios.md` diz que "a leitura da escola mostra 'Turmma'". Só que hoje nenhuma leitura da auditoria chega à escola. O único leitor, `AuditoriaRepository.listDaEscola` (`packages/core/src/auditoria/auditoria.repository.ts:58`), devolve `autorOperador` cru e "serve ao teste e ao F3". Registros, Auditoria e o dossiê são do trio da F12, que pela D84 vem depois desta spec. Assim, o desenho grava o apelido na auditoria da escola (o PRD, no RF13, pede "sem o operador") e confia a máscara a uma tela que ainda não existe, sem nada que obrigue a F12 a aplicá-la. Some-se a isso o `docs/lgpd.md:114`, que diz o contrário ("prestação de contas à escola"). Fica uma regra de exposição sem teste que a prove.
   - **Correção exigida na Tech Spec, seção 7:**
     - (a) Fixar agora onde a regra mora: uma função ou esquema único em `packages/core/src/auditoria/` (ou no esquema compartilhado do registro lido pela escola) que traduz `autor_operador` para o autor "Turmma", sem o apelido. Toda leitura de auditoria pela escola, e todo export do dossiê, passa por ela. Vem com teste de unidade e com um cenário no RF13 que prove a tradução.
     - (b) Reescrever a linha 114 do `docs/lgpd.md` dizendo que o apelido não sai para a escola, nem na leitura, nem no dossiê, nem na exportação, como já diz a linha do suboperador (`docs/lgpd.md:116`).
     - (c) Registrar no `TODO.md`, para a F12 (Auditoria e Conformidade), que a leitura e o export usam essa tradução.
     - Se a decisão for deixar a máscara inteira para a F12, o RF13 precisa dizer isso, e o cenário tem que provar só a linha gravada, e não "a leitura da escola".
   - Sobre o arquivo do titular: a seção 7 diz "não entra", e confere. A leitura por autor usa `autor_usuario_id` e a por alvo tem lista fechada sem `funcao.*` (`packages/core/src/titular/leitura-do-titular.ts:575-605`). Então o apelido não chega a arquivo de titular nenhum. Esse ponto está ok.

2. **O DTO de `GET /v1/operacao/funcoes` (e do suspender e retomar) não está definido.**
   - **O que está errado:** a seção 4 da Tech Spec dá como saída "cada uma com a suspensão em todas e, com `escolaId`, a da escola". Não diz se "a da escola" inclui a suspensão da coordenação, que é `suspensao_de_funcao`, e cujo `suspensa_por` e `retomada_por` são o uuid do coordenador. Também não diz quais campos saem. A seção 7 só exclui `suspensa_por` da Governança. A D76 proíbe que o painel devolva dado de pessoa da escola, e a regra 20, item 4, exige DTO explícito. Do jeito que está, fica implícito numa regra com veto.
   - **Correção exigida:** escrever na seção 4 o esquema estrito da Operação em `packages/shared`. Por exemplo: da Turmma, `suspensaEm`, `motivo`, `emTodas` e, se a equipe precisar, o apelido de quem suspendeu e retomou; da coordenação, no máximo `{ suspensaEm, motivo }`, nunca `suspensa_por` nem `retomada_por`. Acrescentar o caso a `apps/api/test/contracts.test.ts` ("campo a mais não passa"), como já existe para `/v1/operacao/uso`.

Recomendações:
- **Classificação da tabela nova:** dizer na seção 3 qual entrada `suspensao_pela_turmma` recebe em `packages/shared/src/privacidade/classificacao.ts`. Os precedentes são `SEM_PESSOA`, como `suboperador` e `retencao_escola`, ou `fixo('registro_de_decisao', …)`, como `suspensao_de_funcao`. A escolha precisa bater com a retenção declarada (vigência + 5 anos) e com o que acontece com as linhas da escola no fim de contrato. O `architecture.test.ts` já obriga a classificar, mas a escolha deve vir da spec.
- **Recorder:** a seção 3 muda o check `auditoria_escola_ou_operacao_global`. Citar também `ENTIDADES_DE_AUDITORIA_SEM_ESCOLA` em `auditoria-recorder.ts`, senão o recorder recusa `sem_escola` antes do banco.
- **Escola criada depois da suspensão em todas (RF9):** a Governança mostra a suspensão, mas a auditoria dessa escola não tem a linha. Vale decidir se a criação da escola audita a suspensão vigente, ou se o dossiê lê a global. É rastro de conformidade (regra 70, item 6), e não exposição.
- **PRD, seção 8:** fala em "id do operador", e a Tech Spec grava o apelido (`FORMATO_OPERADOR`). Alinhar o texto do PRD.

## tenancy-guardian · 1ª rodada · REPROVADO · 2026-12-16 12:24:50 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: REPROVADO

Tabelas verificadas:
- `suspensao_pela_turmma` (Tech Spec §3). Id é UUID v7. Tem `escola_id` anulável, e a linha nula vale para todas as escolas. Não tem `ano_letivo_id`, o que está certo: a suspensão atravessa a virada como a `suspensao_de_funcao`. A exceção da regra 10, item 1, está declarada e cercada: só o `SuspensaoPelaTurmmaRepository` escreve, e só o `SuspensaoRepository` e o `GovernancaRepository` leem, com `escola_id = <contexto> or escola_id is null`. Isso está garantido na §3.
- `auditoria`. O check `auditoria_escola_ou_operacao_global` passa a aceitar `entidade = 'funcao'` sem escola. Nenhum leitor de escola lê linha de `auditoria` com `escola_id` nulo hoje (confirmado no código), então está garantido.
- `execucao_agente`. Ganha só um índice parcial que começa por `escola_id`. Não se aplica nenhuma regra nova.
- `consumo_ia`. Só leitura nova.

Queries verificadas:
- `SuspensaoRepository.estaSuspensa` (§5, Suspensão, passo 2). A escola vem de `requireEscolaId()`, como hoje. Garantido.
- A leitura da Governança (§4 e §5, passo 3). A saída `{ suspensaEm, motivo, emTodas }` não traz o id da linha nem o apelido do operador. `emTodas` não diz nada sobre outra escola em particular. Garantido.
- `GastoDaExecucao.daExecucao(execucaoId)` (§5, Limite, passo 2, e §6). Filtra por `escola_id` do contexto mais `execucao_id`, pelo `consumo_ia_execucao_idx (escola_id, execucao_id)`. A query está garantida, mas o teste dela não, como explico no bloqueante.
- As rotas `/v1/operacao/funcoes*` (§4). Ficam acima do tenant, atrás do guard e do segundo fator do painel. O `escolaId` dessas rotas é o objeto sobre o qual o operador age, não o escopo de quem chama. Não há escalada: nenhuma rota de escola aceita `escolaId`, e o cenário §2 (linha 3) prova que a coordenação não alcança essas rotas.
- `GET /v1/operacao/uso` com `noLimite`. Devolve só números por escola e tarefa, ao operador. Não se aplica nenhuma regra nova.
- Camada de rede: não se aplica, porque não há rota nova de rede.

Teste de isolamento: presente e efetivo para a suspensão; presente mas inútil para o gasto anterior.
- Suspensão (cenários §2, linha 1): se a Turmma suspende só na escola B, a escola A continua executando e a Governança de A não mostra a suspensão. Sem o predicado de escola, A fica suspensa e o teste quebra. É efetivo.

Bloqueantes:
1. Tech Spec §6, segundo item, e `cenarios.md` §1 (RF3, linha 25) e §2 (linha 52). O teste de isolamento do gasto anterior não tem como ser montado como está descrito, e por isso não prova nada.
   - O desenho manda "semear consumo da mesma execução em outra escola, pela FK composta, num id igual de outra escola". Isso é impossível no banco. O `execucao_agente.id` é chave primária global (`packages/core/src/db/schema/execucao-agente.ts:59`). A FK `consumo_ia_execucao_da_escola_fk (escola_id, execucao_id) → execucao_agente (escola_id, id)` (`packages/core/src/db/schema/consumo-ia.ts`) recusa qualquer linha de consumo da execução X com escola diferente da escola de X.
   - Sem o seed, a soma lida dá zero com ou sem a cláusula `escola_id`. A mutação "tirar `escola_id` da soma" não fica vermelha. Ou então o teste quebra no seed, por violação de FK, e não por causa do escopo.
   - Correção exigida: reescrever o cenário assim. Criar uma execução na escola B, com consumo gravado em B. No contexto da escola A, chamar `daExecucao(<id da execução de B>)` e esperar `{ passos: 0, custoMicros: 0 }`. A mutação declarada é tirar `eq(consumoIa.escolaId, requireEscolaId())` da leitura: aí a soma de B aparece em A e o teste fica vermelho. Atualizar a §6 da Tech Spec e as duas linhas de `cenarios.md`.

Recomendações:
- **A exceção está declarada, mas nenhum teste a confere.** O teste da regra 10, item 1 (`apps/api/test/architecture.test.ts:989-1040`) só procura tabela sem a coluna `escola_id`. Como `suspensao_pela_turmma` tem a coluna, ainda que anulável, o teste não exige que `docs/modelo-de-dados.md` a declare. A cerca da §3 ("o `architecture.test.ts` procura outro uso") é a única trava, e ela não aparece em `cenarios.md`. Vale incluir uma linha com:
  - os três arquivos permitidos (com caminho);
  - o escritor só com `.insert` e `.update`;
  - os leitores sem escrita e sem método `@Unscoped`;
  - a conferência de que o item 1 do `docs/modelo-de-dados.md` nomeia `` `SuspensaoPelaTurmma` ``;
  - a mutação, por exemplo um terceiro arquivo que lê a tabela.
- **O desenho se afasta do precedente.** O incidente e o suboperador usam duas tabelas: a global, sem `escola_id`, e a da escola, com `escola_id not null`. Aqui é uma tabela só, com `escola_id` nulo. Vale registrar essa diferença na §3, em vez de dizer "como o `incidente`".
- **`@Unscoped` não aparece na spec.** Vale nomear os métodos e as justificativas:
  - no `SuspensaoPelaTurmmaRepository`: a listagem, o suspender (inclusive o `insert … select` na `auditoria` de toda escola) e o retomar;
  - no método `uso` do `PainelRepository`: ajustar a justificativa, que hoje fala em "último dia fechado", e o `noLimite` passa a contar "hoje".
  - São três ou mais no módulo `funcoes`, o que a regra 10, item 9, trata como sinal de desenho errado. Basta justificar como módulo da operação, a exemplo do painel, que tem 4.
- **`escolaId` no corpo e na query.** O padrão do painel é o id na rota (`/v1/operacao/escolas/:id/...`). Prefira `/v1/operacao/escolas/:id/funcoes/:chave/suspender` mais uma rota "em todas" separada, para que nenhuma rota do repositório receba `escolaId` no corpo.
- **Suspender, ou fazer o `GET`, com um `escolaId` que não existe:** dizer na spec que a violação da FK vira `NAO_ENCONTRADO`, e não `ERRO_INTERNO`. Hoje a §4 só diz isso do retomar.
- **Mutação ambígua em `cenarios.md` §2, linha 1.** "Tirar `escola_id = $1`" deve dizer "tirar o predicado de escola inteiro". Se a mutação deixar só `escola_id is null`, este teste continua verde: quem pega esse caso é o RF8 da escola A.
- **Governança com duas suspensões da Turmma vigentes** (a de todas e a da escola, que a §3 de corridas diz que coexistem): `suspensaoPelaTurmma` é um objeto só ou `null`. Falta definir qual das duas aparece, ou trocar por uma lista.

Arquivos lidos:
- tasks/prd-agentes/techspec.md
- tasks/prd-agentes/cenarios.md
- packages/core/src/db/schema/consumo-ia.ts
- packages/core/src/db/schema/execucao-agente.ts
- apps/api/test/architecture.test.ts

## test-engineer · 1ª rodada · REPROVADO · 2026-12-16 12:24:56 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Caminho feliz.** Cada tarefa declara limite de passos e de custo (RF1). O pior caminho legítimo conclui (RF4). A Turmma suspende e retoma numa escola e em todas (RF8 a RF10).
- **Casos de borda do PRD (§7):**
  - a classificação do material parada no limite;
  - o turno do Tutor cortado no meio da aula;
  - o Tutor suspenso em todas as escolas com turmas usando;
  - a correção suspensa com lote pendente;
  - a virada do ano letivo com a função suspensa;
  - o preço que muda no meio do mês.
- **Outros casos de borda:**
  - a entrega repetida da fila (RF3);
  - o gasto de outra escola na mesma execução;
  - a escola criada depois da suspensão em todas (RF9);
  - as duas suspensões ao mesmo tempo (RF10);
  - a falha na leitura do gasto.
- **Permissão.** A coordenação não alcança as rotas da Operação. A coordenação não retoma a suspensão da Turmma. O professor não aprova adaptação com a função suspensa. Recusa sem segundo fator e 429.
- **Isolamento.** A suspensão só na escola B não alcança a A. O gasto da escola B não conta na A.
- **Concorrência:**
  - suspender duas vezes, numa escola e em todas;
  - retomar duas vezes;
  - aprovar a adaptação enquanto alguém suspende;
  - a mesma execução entregue em dobro, para o contador.
- **Escola sem ano letivo,** em cada rota nova.

**Cobertos:**
- **RF1, RF2, RF4, RF5, RF14 e RF15.** Têm cenário com mutação. Os cinco casos do RF2 incluem o preço vigente no instante do passo e o preço do destino da reserva.
- **RF3.** Coberto, com o caso de isolamento do gasto.
- **RF8.** Coberto o pedido novo e a execução pendente na fila, nas duas abrangências, mais o motivo de lista fechada, o segundo fator e o 429.
- **RF9 a RF13.** Cobertos. O RF12 usa `describe.each` sobre a origem da suspensão.
- **RF16 a RF18.** Cobertos pela guarda nova. O RF19 é conferido na leitura.
- **Casos de borda do PRD.** Têm teste o do Tutor cortado no meio da aula (RF6), o da correção suspensa (RF12 e RF11) e o do preço que muda no meio do mês (RF2).
- **Isolamento.** A suspensão só na B, o gasto de outra escola e o guard da Operação.
- **Corrida aprovar × suspender.** A mutação dela derruba o teste.
- **Precedentes.** Todos os arquivos citados existem: `llm-gateway.test.ts` (com `InMemoryConsumo` e `precos` injetável), `teto-de-entrada.test.ts`, `tarefas.test.ts`, `orcamento-teto.int.test.ts` (`FilaDeIa`, `entregarDeNovo`), `execucao-interrompida.int.test.ts`, `governanca.int.test.ts`, `entrega.int.test.ts` ("listagem e suspensão", l. 382), `correcao.int.test.ts` (l. 401 e 439), `painel-escrita`, `painel-leitura`, `operacao-isolamento`, `incidente`, `painel.fixture.ts`, `write-block-trigger.ts` (`esperarNaTrava`), `e2e/operacao-uso.spec.ts`, `e2e/governanca.spec.ts`, `alerta-tem-runbook.test.ts` e `textos-da-governanca.test.ts`. O `MedidorDeTeste` também existe.

**Bloqueantes:**

1. **Classificação parada no limite (PRD §7, linha 1; Tech Spec §5, passo 4).** Nenhum cenário confere que a seção fica sem classificação e que `falhas_seguidas` sobe um. A mutação de não chamar `aoFalharDefinitivo` para `LIMITE_DA_EXECUCAO` passa verde.
   - **Correção:** um caso de integração no molde de `apps/api/src/material/classificacao.int.test.ts`. A classificação é cortada no limite, a seção segue sem classificação, `falhas_seguidas` sobe um e a contagem da Operação a mostra.

2. **Tutor suspenso em todas, com execução rodando (PRD §7, linha 3; RF8, "a que já roda termina no prazo dela").** O cenário do RF8 só prova o pedido novo e a execução pendente, e só para `conversa_e_ferramentas`. A mutação de conferir a suspensão a cada passo do gateway corta a execução em curso e passa verde.
   - **Correção:** um caso com o Tutor e a suspensão em todas as escolas. O modelo fica segurado (`modeloContado(fila, { segurar: true })`, como em `execucao-interrompida.int.test.ts:380`), a Turmma suspende, o modelo é liberado. Então a execução em curso conclui e a pergunta seguinte do aluno recebe `FUNCAO_SUSPENSA`.

3. **Virada do ano letivo com a função suspensa (PRD §7, linha 5; Tech Spec §3, "Sem ano letivo").** Não há cenário.
   - **Correção:** suspender pela Turmma, virar o ano e conferir que a função segue suspensa e que a Governança ainda mostra a suspensão.

4. **Escola sem ano letivo nas rotas novas (Tech Spec §4).** Nenhuma das cinco rotas tem esse cenário. O RF9 cria uma escola pelo painel, e ela nasce sem ano letivo (`painel-escrita.int.test.ts:488`). Mas o cenário não diz como essa escola chega a pedir a função. Assim o "retomada, volta" responde por falta de ano letivo, e não pela suspensão.
   - **Correção:** um cenário por rota.
     - `GET` e `POST …/suspender` e `…/retomar` funcionam numa escola sem ano.
     - `GET /v1/governanca/funcoes` mostra `suspensaoPelaTurmma`.
     - `GET /v1/operacao/uso` traz `noLimite` com zeros, sem erro e sem omitir a escola.
     - O RF9 diz como a escola nova exercita a função.

5. **RF6 com duas cláusulas sem teste.** A primeira: "Tentar de novo cria execução nova". Se a chave de idempotência do pedido (D49) devolver a execução cortada, o "tentar de novo" falha para sempre, e nenhum cenário veria. A segunda: "não conta [...] nem no pacote". O cenário prova só o freio.
   - **Correção:** depois do corte, um pedido novo gera outro `execucaoId` e conclui, também quando o cliente reenvia. Também um caso com o pacote do mês da turma no limite, em que a pergunta cortada não consome o pacote.

6. **Contador do RF7 na entrega duplicada (cenários §1, segunda linha do RF7).** Na entrega em sequência, a segunda lê `falhou` e sai por `ja_tratada` (`execucao.processor.ts:226`). Ela nunca chega ao contador, e a mutação "somar antes do `update` condicional" não fica vermelha.
   - **Correção:** duas entregas em paralelo e em ordem forçada, como em `execucao-interrompida.int.test.ts:380-389`. A primeira segura o modelo, a segunda a encerra, a primeira então bate no limite, e o `update` dela não devolve a linha. O cenário precisa dizer o valor esperado do contador (zero no corte que perdeu para o encerramento).

7. **RF7: o cenário não distingue hoje de mês.** Com "duas hoje, uma no mês passado: hoje = 2, mes = 2", a mutação `mes = hoje` passa verde. Também falta o "por escola".
   - **Correção:** acrescentar uma execução cortada no começo deste mês, para dar `hoje = 2, mes = 3`. Acrescentar o corte de outra escola, que não soma na A.

8. **Corridas (cenários §3, segunda linha).** O "idem" não funciona. `(f, null)` e `(f, A)` são chaves distintas, então a segunda transação não espera. O `esperarNaTrava(…, 2)` vence o prazo, e o teste fica vermelho com o código correto. O caso que de fato precisa de ordem forçada não existe: duas suspensões em todas ao mesmo tempo. Sem `NULLS NOT DISTINCT`, nascem duas linhas globais e duas auditorias por escola (o `insert … select`).
   - **Correção:** a segunda linha passa a ser sequencial, ou paralela sem trava. Entra uma corrida nova, "suspender em todas × suspender em todas", com `esperarNaTrava` e a mutação "tirar `NULLS NOT DISTINCT`": uma linha global e uma auditoria por escola.

9. **Retomar duas vezes ao mesmo tempo (Tech Spec §4 e §7c).** O desenho não diz que a retomada audita só quando o `update … where retomada_em is null` devolve a linha. Não há cenário, nem em paralelo nem em sequência.
   - **Correção:** escrever isso na §5 (suspensão, passo 1). Acrescentar a corrida de duas retomadas em ordem forçada: uma retomada, uma auditoria, e a segunda responde `NAO_ENCONTRADO`.

10. **Respostas da §4 sem cenário.** Faltam três casos:
    - retomar uma função que não está suspensa;
    - `escolaId` que não existe, no suspender e no retomar (no suspender, a FK estoura como erro 500 se nada a trata);
    - `:chave` fora do catálogo.
    - **Correção:** um cenário para cada um, todos com `NAO_ENCONTRADO` igual, conforme a regra 10, item 6. Para o `escolaId` inexistente, a resposta tem de ser idêntica à do id de escola que existe mas não está suspensa.

11. **Banco fora na leitura do gasto (Tech Spec §7c, "Dependências que caem").** A regra "fecha a porta" com `IA_INDISPONIVEL` não tem cenário. Tratar a falha da leitura como gasto zero (abrir a porta) passa verde.
    - **Correção:** em `llm-gateway.test.ts`, um `GastoDaExecucao` que lança. Esperado: `IA_INDISPONIVEL` e `adaptador.chamadas = 0`.

12. **A cerca da exceção da regra 10 (Tech Spec §3).** "O `architecture.test.ts` procura outro uso" não está nos cenários.
[… 19 linhas cortadas]

## conformidade-reviewer · 1ª rodada · REPROVADO · 2026-12-16 12:26:36 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum é novo. A spec não escreve em `Nota` nem em lote. A retomada da função não reprocessa nem aprova nada sozinha (PRD, seção 6; RF12). Todos com autor humano? sim, nada mudou nesse ponto.

Decisão autônoma sobre aluno: ausente. O corte por limite e a suspensão só recusam ou encerram uma execução. Nenhum dos dois aprova, reprova ou encaminha aluno.

Aprovação registrada: falta no fluxo da adaptação suspensa, do lado da tela. No servidor está garantida: na seção 5 (passo 4 da suspensão), o `decidir` com `aprovar` confere a suspensão e responde `FUNCAO_SUSPENSA`. O que o professor vê antes de aprovar contradiz isso (bloqueante 2). A exceção do tutor (D47) não aparece em nenhum outro agente.

Supervisão do tutor: ok para o escopo desta spec. O D36 continua. Pelos gatilhos, o encaminhamento roda antes da suspensão e sem modelo (`apps/api/src/tutor/tutor.service.ts:105`). O aviso `atencao_humana` é gravado em transação própria, antes da checagem de `sinais_para_o_professor` (`apps/api/src/tutor/turno.command.ts:259` e `:285`). Como a suspensão da Turmma passa pela mesma porta, nada disso para. O RF12 repete os testes com `describe.each` sobre quem suspendeu. Segue aberto, e está declarado fora de escopo (PRD, seção 3): o Tutor ligado com os sinais suspensos (ponto 1 da seção 1.7 de `docs/aia/sinais-e-alertas.md`). Com a suspensão "em todas as escolas", esse caso agora pode acontecer em toda a base de uma vez.

Autonomia declarada e visível: na Governança, sim (seção 4 e RF11). No `GET /v1/time`, que alimenta a tela do professor e é "a mesma resposta para o professor e para a coordenação", não (bloqueante 1).

Bloqueantes:

1. **Seção 5, passo 2 da suspensão ("Todo leitor de hoje passa a ver as duas sem mudar de chamada"): a afirmação é falsa.** Dois leitores leem `suspensao_de_funcao` direto, sem passar pelo `SuspensaoRepository`:
   - `apps/api/src/assistente/suspensoes-da-escola.repository.ts:13-17`. É o `GET /v1/time`, de que dependem `Time.tsx:317`, `Home.tsx:53`, `Ferramentas.tsx` e `Aprovar.tsx:364`.
   - `packages/core/src/material/agendamento-da-classificacao.repository.ts:77-83` (`funcaoEstaAtiva`). É chamado por `apps/api/src/material/material.service.ts:618`, `apps/api/src/ops/reclassificar-escola.ts:92`, `apps/worker/src/processors/agendar-classificacao.ts:112,164` e `apps/worker/src/processors/extrair-pdf.ts:67`.

   Com a função suspensa pela Turmma:
   - O "reclassificar" responde 202 em vez de `FUNCAO_SUSPENSA`, o que contradiz o RF8.
   - A rotina das 19h e a extração continuam agendando execuções, que o worker derruba toda noite.
   - O procedimento de suspensão da AIA (`docs/aia/diagnostico-por-habilidade.md`, seção 1.10, item 6: "a rotina das 19h não agenda e 'reclassificar' é recusado") deixa de valer. Isso contradiz o RF12.
   - O professor vê a função como ativa.

   **Correção exigida:** listar os dois leitores nas seções 2 e 5 e fazê-los ler as duas tabelas, de preferência por um método da própria porta (por exemplo `vigentes()` em `SuspensaoDeFuncao`). Nos cenários, acrescentar ao RF8 e ao RF12 casos para o reclassificar, a rotina das 19h, a extração do PDF e o `GET /v1/time`. E criar uma guarda que permita ler `suspensao_de_funcao` e `suspensao_pela_turmma` só no repository da porta e no da Governança.

2. **Seção 9 e cenários do RF14: a tela do professor contradiz o RF14 e a seção 1.7 da AIA da adaptação.**
   - `apps/web/src/areas/professor/artefatos/entregas.ts:76-80` diz, para a adaptação pendente com a função suspensa, "A coordenação suspendeu… Esta entrega continua esperando a sua decisão".
   - `Time.tsx` continua mostrando o botão de aprovar (`decideAqui`).
   - Com a suspensão da Turmma, o texto ainda atribui a suspensão à coordenação.

   A seção 9 ("Textos que a mudança desmente") não lista esse texto, e o RF14 só tem prova na API. Ou seja: a tela convida a aprovar o que o servidor recusa.

   **Correção exigida:**
   - Incluir `avisoDaFuncaoSuspensa` e a ação de aprovar a versão adaptada na seção 9.
   - O aviso diz que a pendente só se rejeita, sem dizer quem suspendeu (por exemplo "está suspensa nesta escola").
   - Aprovar fica oculto ou desligado com a função suspensa, e Rejeitar continua disponível.
   - Teste de tela no Vitest e e2e nos projetos `chromebook` e `celular`.
   - Depende do bloqueante 1, para o `GET /v1/time` enxergar as duas suspensões.

3. **Seção 10, cenários do RF16 ao RF18 e o próprio RF18: a guarda das AIAs não prova o procedimento por função (D60 revista, regra 70, item 6a).**
   - A Tech Spec diz "nas seis AIAs", mas existem cinco arquivos (`docs/aia/`). São seis as funções com `altoRisco: true` em `packages/shared/src/time/funcoes.ts`.
   - `classificacao_do_material` vive dentro de `diagnostico-por-habilidade.md` (seção 1.10).
   - `sinais-e-alertas.md` cobre duas chaves que se suspendem separadamente.
   - O cenário exige "etapas 2 a 6 sem 'Falta:'" em `sinais-e-alertas.md`, mas o PRD (seção 3) deixa de fora as etapas 2 a 5 dos sinais do Tutor. Ou a guarda falha, ou alguém apaga a marca de pendência para ela passar.
   - Uma guarda que percorre arquivos passa mesmo sem a linha de uma das funções.

   **Correção exigida:**
   - A guarda percorre as chaves de `FUNCOES` com `altoRisco`, a partir de um mapa explícito de chave para arquivo (no `docs/aia/README.md` ou numa constante).
   - Para cada chave, exige a tabela "Suspensão numa escola" identificada pela chave, com linhas para a suspensão da coordenação, a da Turmma e o incidente.
   - O "sem 'Falta:'" vale só nas seções do `resumo_e_alerta`. A parte dos sinais do Tutor fica marcada **[pendente]** (F9), com dono.
   - Corrigir "seis AIAs" para "seis funções" no PRD, na Tech Spec e nos cenários.

Recomendações:
- Seção 5, passo 4 da suspensão: ler a suspensão com `new SuspensaoRepository(tx)`, como faz `correcao.service.ts:313`. E dizer que a entrega `versao_adaptada` passa a ser travada com `for update`: hoje o `decidir` não trava (`entrega.service.ts:96-104`), e o cenário de corrida da seção 3 depende dessa trava.
- A execução de adaptação que já rodava termina e cria uma pendente depois da suspensão. A seção 1.7 da AIA diz "entrega de função suspensa não nasce". A etapa 6 reescrita (RF16) deve trazer essa linha, junto com o PDF de rascunho da pendente durante a suspensão.
- Seção 7b: dizer que o encaminhamento do D36 classificado pelo modelo está coberto pelo RF4, e acrescentar o cenário "turno `assunto_delicado` no pior caminho conclui e grava `atencao_humana`".
- RF9: a escola criada depois da suspensão em todas não ganha linha na própria auditoria. Gravar essa linha na criação da escola, ou declarar que a Governança basta para o dossiê (D61).
- A guarda também deveria conferir o nome do caso de teste citado, o "e por quê" de cada "leitura do código" e as subseções da etapa 6 (indicadores, revisão, contestação, descontinuidade) nas AIAs que dizem tê-la completa.
- A mensagem de `FUNCAO_SUSPENSA` ("Fale com a coordenação…") vale também para a suspensão da Turmma. Confirmar que a coordenação tem o que responder, com o motivo legível na Governança.
- Em `docs/aia/sinais-e-alertas.md`, a linha "sinais suspensos pela Turmma em todas as escolas, com o Tutor ligado" fica **[Joaquim]** e bloqueia o primeiro aluno real.

Arquivos citados:
- `tasks/prd-agentes/techspec.md`
- `tasks/prd-agentes/cenarios.md`
- `tasks/prd-agentes/prd.md`
- `apps/api/src/assistente/suspensoes-da-escola.repository.ts`
- `packages/core/src/material/agendamento-da-classificacao.repository.ts`
- `apps/web/src/areas/professor/artefatos/entregas.ts`
- `apps/api/src/entrega/entrega.service.ts`
- `docs/aia/README.md`

## infra-guardian · 1ª rodada · REPROVADO · 2026-12-16 12:26:42 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: REPROVADO
Caminho quente tocado: tutor | IA | fila | migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: corrida em techspec §5 "Suspensão pela Turmma", passo 4 (segunda conexão com a entrega travada), e no retomar, que a spec não descreve
Índice e paginação: ok
Degradação de IA: ok na mensagem ao aluno, sem erro cru. O corte no degrau do modelo menor está no bloqueante 1
Migration: compatível
Métrica e alerta: ok

Bloqueantes:

1. **techspec §5 "Limite", passos 1 e 3, e o RF4: a conferência não pega toda chamada que sai.**
   - **Onde a chamada escapa:** a spec confere uma vez por volta de `chamarAteValer`, antes da vaga, e conta passos por `gasto.tentativas`. Só que, dentro de uma mesma volta, `chamarComDegrau` faz uma segunda chamada quando o principal devolve 429: desce ao modelo menor (`packages/core/src/ia/llm-gateway.ts:624-635`). A chamada do 429 já entrou em `gasto.chamadas`, com custo estimado no teto (`:670`), e a do menor sai sem nenhuma conferência.
   - **Unidades misturadas:** `gasto.tentativas` sobe uma vez por volta (`:487`). O gasto anterior lido de `consumo_ia` soma uma por chamada (`tentativas: 1` por linha em `linhasDeConsumo`). Os dois números não medem a mesma coisa.
   - **O pior caminho não é 4:** nas tarefas que têm modelo menor (todas menos o Tutor e a classificação), o caminho legítimo mais longo hoje tem 6 chamadas: duas voltas de 429 mais menor, e depois duas na reserva. "4 = `CHAMADAS_MAXIMAS_POR_DESTINO` × 2" está errado.
   - **Efeito:** contando por volta, a regra do PRD §6 ("nenhum passo sai se o pior caso dele passa do limite") é falsa. Contando por chamada com `passos = 4`, o corte derruba execução legítima justamente na manhã em que o provedor devolve 429.
   - **Correção exigida:**
     - Conferir antes de cada chamada que sai, inclusive a do menor em `chamarComDegrau`, com passos = `anterior + gasto.chamadas.length + 1`.
     - Usar o preço do modelo que de fato recebe o pedido: o menor quando o degrau desce, incluindo o menor do balde cheio em `reservarVaga` (`:726`), que hoje é escolhido depois da conferência.
     - Recalcular o pior caminho do §5.1 e do RF4 com o degrau 429→menor (6 chamadas, a do 429 no teto e ao preço do principal).
     - Acrescentar em `cenarios.md` o caso RF2 do degrau do menor, com a mutação "conferir só no topo da volta".

2. **techspec §5 "Suspensão pela Turmma", passo 4: a leitura da suspensão pede outra conexão com a entrega travada.**
   - `FuncaoSuspensionCheck` lê pela `SuspensaoRepository(banco)` do pool (`apps/api/src/ia/ia.module.ts:38`). Chamá-la dentro da transação pede uma segunda conexão enquanto a entrega está travada.
   - Com o pool esgotado e várias decisões ao mesmo tempo, isso trava o pool. É exatamente o que o `aprovarLote` evita (`apps/api/src/atividade/correcao/correcao.service.ts:312`, `new SuspensaoRepository(tx)`), então "a ordem do aprovarLote" não descreve o que a spec manda fazer.
   - O `decidir` de hoje também não trava a entrega antes do `update` condicional, e a spec supõe essa trava sem dizer como ela acontece.
   - **Correção exigida:** usar `exigirFuncaoAtiva(new SuspensaoRepository(tx), 'adaptacao')`, depois de um `select … for update` explícito da entrega `adaptacao`, e escrever esse `for update` no §5.

3. **techspec §5 e §7c "Corridas": o retomar fica implícito.**
   - Só o suspender tem o mecanismo descrito. O retomar, na escola e em todas, pode ser disparado duas vezes ao mesmo tempo e audita uma linha por escola. Como está, permite "busca, verifica, grava", e `cenarios.md` §3 não tem o caso.
   - **Correção exigida:**
     - Retomar com `update … where retomada_em is null returning`, como o `GovernancaRepository.retomar`.
     - Gravar a auditoria (por escola, ou a global mais o `insert … select`) só com a linha devolvida, na mesma transação.
     - Acrescentar o cenário de dois retomar com `esperarNaTrava`, com a mutação "auditar sem a linha devolvida".

4. **techspec §7c "Manhã de segunda" (item 11): a spec aponta o cenário de carga errado e não o atualiza.**
   - "o `rajada` mede" aponta para a rajada de login e sessão. Quem leva o turno do Tutor e a ferramenta pelo worker e pelo gateway, com o adaptador falso, é `infra/k6/justica-entre-escolas.js`, `FASE=sala`. O corte fica no caminho da reserva, que é o `FASE=reserva`.
   - **Correção exigida:**
     - Nomear essas duas fases.
     - Incluir no veredito de cada uma "zero execução `falhou LIMITE_DA_EXECUCAO`", lido do banco: a degradação legítima não pode ser cortada.
     - Incluir o p95 do turno comparado com a base.
     - Rodar as duas na tarefa que mexe no gateway.

Recomendações:
- **Leitura do gasto fora do lote:** a leitura do gasto anterior só tem efeito no lote. A interativa e a ferramenta nunca rodam de novo (a reentrega termina `EXECUCAO_INTERROMPIDA`), e há um só `generate` por execução (`apps/api/src/ia/execucao-command.ts:106`). Pular a leitura fora do lote, ou dizer na spec por que fica em todas.
- **`semEnvio` no corte:** §5.3 marca `LIMITE_DA_EXECUCAO` como `semEnvio`, mas `semEnvio` sai do motivo (`sem_vaga` e `disjuntor`, `packages/core/src/ia/errors.ts:62`). No lote sem nenhuma chamada, `adiavelSemEnvio` (`llm-gateway.ts:380`) deixa de gravar a linha, o que contradiz o cenário RF2 ("uma linha sem tokens e com o código"). Decidir qual vale e alinhar os dois.
- **Linhas perdidas no caminho de falha:** esse caminho engole a falha ao gravar as linhas (`llm-gateway.ts:382`). No lote que volta a `pendente`, isso faz o RF3 contar menos do que saiu. Declarar.
- **Trava da 0079:** escrever no cabeçalho a trava como nos precedentes da casa (0052, 0058, 0062): `migrar` numa transação só, `lock_timeout` de 5 s, deploy fora do horário letivo, o check da `auditoria` trocado com `NOT VALID` e `VALIDATE`, e o índice em `execucao_agente` sem `concurrently`.
- **Volta do código:** o `execucaoResponseSchema` do código anterior (`packages/shared/src/time/execucao.ts:154`, `z.enum(ErrorCode)`) quebra com `erro = 'LIMITE_DA_EXECUCAO'`, e o `GET` da execução cortada vira erro 500. A seção nova do runbook deve tratar disso e do que fazer com a suspensão da Turmma ainda vigente antes de voltar o código.
- **Runbook do alerta:** a spec não diz o que o parágrafo do alerta "Execução de IA parou no limite" manda fazer. Por exemplo: ver o Uso por tarefa; se as paradas se concentram numa tarefa, suspender pela aba Funções; conferir troca de modelo, prompt ou preço.
- **Banco fora na leitura do gasto:** o `IA_INDISPONIVEL` causado por essa leitura deveria ter evento ou motivo próprio, para a Operação distinguir do provedor fora.
- **Auditoria do "suspender em todas":** a escola criada durante ou depois do "suspender em todas" fica sem linha `funcao.suspensa` na própria auditoria. Declarar que a linha global é o registro dela.

Arquivos auditados:
- tasks/prd-agentes/techspec.md
- tasks/prd-agentes/cenarios.md
- packages/core/src/ia/llm-gateway.ts
- apps/api/src/ia/execucao.processor.ts
- apps/api/src/ia/ia.module.ts
- apps/api/src/atividade/correcao/correcao.service.ts
- infra/k6/justica-entre-escolas.js

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-16 12:31:53 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: APROVADO
Tela vista: não (revisão de spec, não existe código nem foto). Li techspec.md §4 e §9 e cenarios.md §2 e §5.
Estados: ok na spec. A aba Funções e o Uso não dizem os estados carregando, vazio e erro (recomendação 1).
Acessibilidade: ok. Há anúncio, foco, confirmação e texto no lugar de cor ou chave. Falta nomear o estado expandido de "Ver por tarefa" (recomendação 3).
Chromebook fraco: sem peso novo. São 7 funções e uma lista de escolas com busca.
Celular: ok. A Funções vira cartões, o Uso tem cartão de 360 px no e2e, e o projeto `celular` entra em cenarios.md §5 e §2 RF14.
Ação oficial protegida: sim. Suspender e retomar abrem confirmação com a função, a abrangência, o efeito e o motivo. Aprovar adaptação some na tela do professor.

Os quatro bloqueantes da rodada 1 estão resolvidos:
- **B1, Governança nas quatro combinações** (techspec §9 "Governança" e §4, última linha da tabela; cenarios §2 RF10 e RF11, §5 "Governança"):
  - "Funcionando" aparece só sem nenhuma suspensão.
  - "Suspender" aparece só sem a da coordenação.
  - O selo da Turmma é só texto, com data, motivo e "A Turmma retoma e avisa a escola", sem botão.
  - Com as duas suspensões, as duas aparecem.
  - A API traz até duas suspensões (`suspensaoPelaTurmma`) e o teste cobre as quatro combinações.
- **B2, aba Funções** (§9 "Operação, aba Funções"; §4 rotas por escola; cenarios §5): a escola escolhida mostra três linhas por função: em todas, nesta escola e pela coordenação (só leitura). Cada ação age só no que existe. Suspender e retomar abrem confirmação, e o e2e prova que retomar também confirma.
- **B3, "Ver por tarefa"** (§4 `noLimite.porTarefa [{tarefa, hoje, mes}]`; §9 Uso; cenarios §5 "Operação · Uso"): o dado agora vem da API e tem teste. O nome da tarefa aparece em português, em hoje e no mês, na tabela e no cartão.
- **B4, mensagem do Analista** (§9 "Limite"; cenarios §5 "Mensagens"): o texto é "Não deu para gerar o resumo agora. Tente de novo em instantes.". O texto do pedido grande diz "Tente de novo, com um pedido menor." Os dois dizem o que fazer e têm teste.

A tela do professor com a adaptação suspensa não abriu nada novo (§9 "Professor"; cenarios §2 RF14):
- O aviso não diz quem suspendeu, o que serve às duas origens.
- Aprovar some e Rejeitar fica.
- O teste de tela e o e2e cobrem `chromebook` e `celular`.
- A integração cobre as duas origens da suspensão.

Bloqueantes: nenhum.

Recomendações:
1. §9 e cenarios §5: nomear os estados carregando, vazio e erro da aba Funções, da lista de escolas (busca sem resultado: convidar a limpar o filtro) e do detalhe por tarefa. Hoje só "como em `Agentes.tsx`" cobre isso.
2. §9 "Professor": o aviso "só pode ser rejeitada" não diz o próximo passo. Sugestão: acrescentar "Fale com a coordenação da escola", sem citar a Turmma.
3. cenarios §5 "Operação · Uso": pedir que o e2e confira o gatilho de "Ver por tarefa" por teclado, com `aria-expanded` e alvo de 44 px no celular.
4. §9: o "(com quantas escolas, em todas)" da confirmação depende de um número que a API não devolve em `GET /v1/operacao/funcoes`. Confirme de onde sai, por exemplo da lista de escolas já carregada.

Arquivos: tasks/prd-agentes/techspec.md e tasks/prd-agentes/cenarios.md

## llm-integrator · 2ª rodada · APROVADO · 2026-12-16 12:32:15 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: APROVADO

Perfis usados: nenhum novo. A feature não adiciona chamada de modelo. Ela limita as existentes, e o limite é constante por tarefa (TechSpec §11, regra 30 item 8). O pior caminho da conferência é rápido para o Tutor e a classificação, e complexo para o resumo do Analista (§5, Limite, 1).

Custo estimado por professor/mês: zero de custo novo. O teto por execução é cerca de R$ 0,22 no turno do Tutor, R$ 3,54 na geração de atividade e R$ 40,16 no resumo do Analista (TechSpec §5, Limite, 1). Isso é teto, não consumo esperado. Esses números usam preços-teto que não são de provedor (§12), então valem como proteção contra defeito e só ficam provados de fato com a F5c.

Prompt versionado: não se aplica. A spec não cria nem altera prompt.

Validação de schema: sim. Os esquemas da API são estritos, em `packages/shared` e no `contracts.test.ts` (TechSpec §4). O código novo `LIMITE_DA_EXECUCAO` entra no `execucaoResponseSchema`.

Aprovação humana no caminho: sim. Aprovar a adaptação suspensa é recusado, e rejeitar continua possível (§5, Suspensão, 4). O limite e a suspensão não criam saída oficial.

Bloqueantes: nenhum. Os três da rodada 1 foram resolvidos:

1. **Conferência do menor e contagem de passos (resolvido).**
   - TechSpec §5, Limite, 3 confere em `chamarModelo`, o ponto único de saída. Isso inclui o menor no degrau do 429 e o menor do balde cheio, ao preço do modelo que recebe.
   - A fórmula agora é `anterior.passos + gasto.chamadas.length + 1`, em vez de `gasto.tentativas`.
   - A aritmética do §5, Limite, 1 fecha: 6 passos com degrau (2 voltas × [principal 429 + menor] + 2 da reserva) e 4 sem menor.
   - O PRD §1 e o RF4 foram alinhados.
   - `cenarios.md` §1 cobre as chamadas do 429, do balde e da reserva, o preço que muda, o preço ausente e a leitura do gasto falhando.
   - O RF4 testa o pior caminho a cada preço de `PRECO_DOS_MODELOS`.
2. **`semEnvio` no `LIMITE_DA_EXECUCAO` (resolvido).**
   - Conferi no código: `errors.ts:62` define `semEnvio` só por `motivo` igual a `sem_vaga` ou `disjuntor`. O `llm-gateway.ts:670` grava a linha quando o erro não é `semEnvio`.
   - A spec usa `LLMError` sem `motivo` (§5.3). Por isso a linha é gravada e o lote não adia (§5.4, definitivo).
   - `cenarios.md` §1, linha 29, tem a mutação "marcar o erro como `semEnvio`".
3. **Leitores diretos da suspensão (resolvido).**
   - Conferi com `grep`: `suspensoes-da-escola.repository.ts`, `agendamento-da-classificacao.repository.ts` e `governanca.repository.ts` são os leitores diretos. A leitura do titular continua como exceção.
   - TechSpec §5, Suspensão, 3 passa os dois primeiros e a Governança pela porta `vigentes()`.
   - A cerca do §3 e do `architecture.test.ts` (cenários §3) exige leitura só pelo `SuspensaoRepository`.
   - Os testes de RF8 cobrem o `reclassificar`, a rotina das 19h, a extração do PDF, o `POST` do material e o `GET /v1/time`.

As demais correções exigidas também estão na spec:
- A trava do `select … for update` com `exigirFuncaoAtiva(new SuspensaoRepository(tx))`. O construtor aceita transação (`suspensao.repository.ts`).
- A retomada por `update … returning`.
- O `autorParaAEscola`.
- O isolamento da leitura do gasto.
- A guarda das AIAs por chave de `FUNCOES`.
- A carga em k6.
- A tela de Governança nas quatro combinações.

As mudanças não abriram nada bloqueante.

Recomendações (não bloqueiam):
- **TechSpec §5, Suspensão, 1 e 2:** "retomar em todas" não diz se audita uma linha por escola, como o suspender. A tarefa deve fixar a simetria, e o RF13 deve testar a retomada em todas.
- **TechSpec §5, Limite, 3:** a linha sem tokens que o corte grava aparece como passo na leitura de `anterior.passos`. Hoje isso é inofensivo, porque o corte encerra a execução. Com a F9 (mais de uma tarefa por execução), vale um teste ou uma nota de que a linha de corte encerra a execução.
- **TechSpec §5, Suspensão, 4:** aprovar × suspender simultâneos, com a aprovação já dentro da trava, aprova uma única vez depois da suspensão. É aceitável e coerente com o PRD, que mantém o aprovado e cobre só a adaptação que já rodava. Registre isso em uma linha no §13.
- **TechSpec §12:** o RF4 só prova de fato com a F5c, e o preço ausente vale o preço-teto. Deixe um item no `TODO.md` para revisar os tetos quando houver tabela de provedor real.

Arquivos relevantes:
- `tasks/prd-agentes/techspec.md`
- `tasks/prd-agentes/cenarios.md`
- `tasks/prd-agentes/prd.md`

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-16 12:32:51 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: APROVADO

O bloqueante da rodada 1 está resolvido, e as quatro mudanças não abriram bloqueante novo.

**Tabelas verificadas:**
- **`suspensao_pela_turmma` (techspec §3, l. 25-33):** tem `escola_id` nulo, e a exceção à regra 10, item 1, está declarada e cercada. Não tem ano letivo, de propósito, porque atravessa a virada como a `suspensao_de_funcao`, e o cenário de virada do ano prova isso. O id é UUID v7.
- **`auditoria` (§3, l. 38-39):** aceita a entidade `suspensao_pela_turmma` sem escola, com `autor_operador`. A escola continua sem ler linha de auditoria com escola nula, porque toda leitura dela é feita pela escola do contexto.
- **`execucao_agente`:** ganha só um índice, que começa pela escola.
- **`consumo_ia`:** não muda. A FK composta `consumo_ia_execucao_da_escola_fk` está em `packages/core/src/db/schema/consumo-ia.ts:79`, e o índice `consumo_ia_execucao_idx`, que começa pela escola, na l. 87.

**Queries verificadas:**
- **Gasto anterior (§5, Limite, 2):** `GastoDaExecucao.daExecucao` filtra pela execução e pela escola do contexto.
- **Leitura das suspensões (§5, Suspensão, 3):** `SuspensaoRepository.vigentes()` e `estaSuspensa` leem pela escola do contexto (`requireEscolaId()`), com `escola_id = <contexto> or escola_id is null`. Governança, `GET /v1/time` e classificação passam a usar essa porta, e sai `suspensoes-da-escola.repository.ts`.
- **Suspender e retomar (§5, Suspensão, 1 e 2):** suspender é `on conflict` seguido de releitura; retomar é `update … where retomada_em is null returning`. Os dois ficam no `SuspensaoPelaTurmmaRepository`, marcado `@Unscoped` com a justificativa "painel do operador".
- **Rotas da operação (§4, l. 47-50):** a escola vem no caminho, e só o operador as usa, como no painel (`painel.controller.ts:71`). Nenhuma rota de escola recebe `escolaId` do corpo nem da query. Escola que não existe, chave fora do catálogo e retomar o que não está suspenso respondem o mesmo `NAO_ENCONTRADO`.
- **`noLimite` no `GET /v1/operacao/uso`:** é contagem agregada da operação e não chega a dado individual.

**Teste de isolamento: presente e efetivo.**
- **Gasto anterior (correção exigida na rodada 1):** o teste do cenário §3, l. 75, grava consumo da execução de B na própria escola B, o que a FK composta permite, e lê essa execução no contexto de A. Sem `escola_id` na soma, o resultado deixa de ser zero e o teste quebra.
- **Suspensão só em B:** com A rodando e a Governança de A sem mostrar a suspensão, a mutação passou a ser tirar o predicado de escola inteiro. Na rodada 1, tirar só `escola_id = $1` deixava o `is null` e o teste não quebrava. Agora quebra.
- **`or` mal agrupado:** uma linha global já retomada continuaria valendo. O RF9 ("retomada, volta") pega isso.
- **Coordenação contra `/v1/operacao/*`:** o teste está presente.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **A cerca está contraditória (cenarios.md:77, techspec §3 l. 31-33).** O texto diz que só o `SuspensaoRepository` lê `suspensao_pela_turmma`. Mas o `SuspensaoPelaTurmmaRepository` também precisa ler: na releitura depois do `on conflict` e no `GET /v1/operacao/funcoes` "em todas", que não tem escola no contexto, onde `requireEscolaId()` lança. Sugestão: escrever a cerca como a do incidente (`QUEM_PODE_TOCAR = [escritor da operação, leitor da escola]`). E acrescentar no `architecture.test.ts` que o `SuspensaoRepository` não escreve nada e não tem nenhum método `@Unscoped`, com a lista de métodos fixada, como em `architecture.test.ts:578-588`.
2. **Dizer como o `GET /v1/operacao/escolas/:id/funcoes` obtém `pelaCoordenacao` e `naEscola` (§4 l. 48).** O caminho seria chamar `vigentes()` dentro de `runInContext({ escolaId: <caminho> })`, como `painel.service.ts:189`. Dizer também que `vigentes()` não devolve o `suspensa_por` da coordenação, para que o DTO estrito não seja a única barreira.
3. **Fixar no `architecture.test.ts` a lista dos métodos `@Unscoped` do módulo `operacao/funcoes`, cada um com a justificativa (§6 l. 103).** A regra 10, item 9, trata a terceira exceção no mesmo módulo como sinal de desenho errado. Aqui devem ser quatro ou mais (suspender e retomar, por escola e em todas, e as listagens), e a justificativa precisa ficar escrita por método.
4. **Linha global como registro da escola criada depois (§5, Suspensão, 1; F12).** Quando o dossiê ler auditoria com escola nula, deve filtrar por `entidade = 'suspensao_pela_turmma'`, nunca por `escola_id is null` sozinho. Sem esse filtro, o dossiê de uma escola traz também o que a operação registrou sobre rede, suboperador e job. Vale escrever isso na linha do `TODO.md` da F12.

A rodada 2 é só de spec e ainda não existe código. Este veredito vale para o texto atual de `tasks/prd-agentes/techspec.md` (§3 a §6) e de `tasks/prd-agentes/cenarios.md` (§3).

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-16 12:32:51 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: APROVADO

Os dois bloqueantes da rodada 1 foram resolvidos na spec, e as mudanças não abriram exposição nova.

**Bloqueante 1, a escola vê "Turmma" e nunca o apelido: resolvido.** Seções:
- Tech Spec §5, Suspensão, item 5: a regra fica numa função só, `autorParaAEscola`, em `packages/core/src/auditoria/`. Ela troca `autor_operador` por "Turmma". Toda leitura da auditoria pela escola e o dossiê da F12 passam por ela, e a obrigação vai para o `TODO.md`.
- `cenarios.md` §2, RF13 (l. 61): há teste de unidade de que ela devolve "Turmma" e nunca o apelido.
- Tech Spec §7, linha "Campos novos", e PRD §8: a linha `docs/lgpd.md:114` passa a dizer que o apelido não sai para a escola. O texto do arquivo ainda é o antigo ("prestação de contas à escola"). Isso é aceitável, porque a regra 20, item 1, põe essa mudança na mesma tarefa que cria a tabela.
- Hoje nenhuma rota lê `AuditoriaRepository.listDaEscola`. Conferi em `packages/core/src/auditoria/auditoria.repository.ts:50-68`. O arquivo do titular já deixa `autor_operador` de fora (`packages/core/src/titular/leitura-do-titular.ts:581`). Então nada chega à escola antes da F12.

**Bloqueante 2, o DTO da Operação: resolvido.** Seção: Tech Spec §4.
- `Turmma` devolve `{ suspensaEm, motivo, suspensaPor }`, e o apelido sai só na Operação.
- `pelaCoordenacao` devolve `{ suspensaEm, motivo }`, sem `suspensa_por` nem `retomada_por`. O motivo da coordenação é de lista fechada (`docs/lgpd.md`, linha de `suspensao_de_funcao`).
- A Governança devolve `{ suspensaEm, motivo, emTodas }`, sem o apelido.
- Os esquemas são estritos em `packages/shared`, e o `contracts.test.ts` está coberto em `cenarios.md` §2, l. 62 ("campo a mais não passa", "nenhum leva `suspensa_por`").

**O que as mudanças tocaram e continua ok:**
- `GET /v1/time` segue só com o booleano `suspensa` (`packages/shared/src/time/time.ts:21`).
- O aviso do professor não diz quem suspendeu (Tech Spec §9; `cenarios.md`, RF14).
- `noLimite` é só contagem.
- A classificação da tabela nova foi declarada (Tech Spec §3).
- `ENTIDADES_DE_AUDITORIA_SEM_ESCOLA` agora é citada (Tech Spec §3).

```
VEREDITO: APROVADO
Campos pessoais tocados: o apelido do operador Turmma em suspensao_pela_turmma.suspensa_por e retomada_por (novo); auditoria.autor_operador em funcao.suspensa e funcao.retomada (já existe, agora também na auditoria da escola e numa linha global). Nenhum campo novo de aluno, professor ou coordenação
Fora da tabela de dados do docs/lgpd.md: nenhum, se a tarefa cumprir a Tech Spec §7 (linha nova de suspensao_pela_turmma e reescrita da :114). O arquivo ainda tem o texto antigo; a regra 20, item 1, põe a atualização na mesma tarefa
Autorização por objeto: ok. A leitura é escola_id = contexto ou nulo, com mutação (Tech Spec §6; cenarios §3). /v1/operacao/* fica atrás do guard e do segundo fator do painel. Escola inexistente, chave fora do catálogo e retomar o que não está suspenso respondem o mesmo NAO_ENCONTRADO (§4; cenarios RF8, l. 56)
Logs: limpos no desenho. ia.execucao.no_limite, ia.gasto.leitura_falhou e operacao.funcao.suspensa levam só ids, tarefa, função e código (Tech Spec §7)
Auditoria: presente em suspender e retomar, uma linha por escola mais a global, só com a linha que nasceu ou foi devolvida (§5, Suspensão, 1 e 2). A leitura pela escola passa por autorParaAEscola
Envio externo: nada novo. O que saiu antes do corte fica em consumo_ia com provedor (RF5). O corte sem chamada grava a linha sem envio
Seed/fixture: sintético ("dados inventados", cabeçalho do cenarios.md)
Bloqueantes: nenhum
Recomendações:
- Tech Spec §5, Suspensão, 5: fazer o listDaEscola devolver já pela autorParaAEscola (ou trocar RegistroAuditado.autorOperador por autor), em vez de depender só do TODO da F12. Outra saída é uma cerca no architecture.test.ts: quem expõe auditoria à escola importa a função
- docs/lgpd.md:115 (retencao_escola.alterada_por) também diz "prestação de contas à escola sobre quem mudou o prazo". Alinhar na mesma reescrita da :114, porque autorParaAEscola vale para todo autor_operador, inclusive retencao.ajustada
- Tech Spec §3: a tabela nova "como a suspensao_de_funcao" herda fixo('registro_de_decisao', FIM_DE_CONTRATO, 'suspensa_por', 'retomada_por'). Lá essas colunas são uuid de usuário, aqui são apelido. Dizer quem expurga a linha global (escola_id nulo), que não tem fim de contrato, e o que "vigência + 5 anos" quer dizer para ela
- cenarios §1, RF2 (l. 28-29): afirmar que a linha do corte sem chamada tem provedor nulo e envio_externo falso, para a lista de compartilhamento não citar um destino que não recebeu nada
```

Arquivos citados:
- tasks/prd-agentes/techspec.md
- tasks/prd-agentes/cenarios.md
- tasks/prd-agentes/prd.md
- docs/lgpd.md
- packages/core/src/auditoria/auditoria.repository.ts

## conformidade-reviewer · 2ª rodada · REPROVADO · 2026-12-16 12:33:45 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: **REPROVADO**

Os três bloqueantes da rodada 1 foram resolvidos. A rodada 2 abre um bloqueante novo, da mesma família do bloqueante 2: a fala ao professor ainda diz que a coordenação suspendeu a função quando quem suspendeu foi a Turmma.

**Os três bloqueantes da rodada 1**

1. **Leitores diretos de `suspensao_de_funcao`: resolvido.**
   - A Tech Spec §2 tira `assistente/suspensoes-da-escola.repository.ts` e inclui `material/agendamento-da-classificacao.repository.ts`.
   - Pela §5, passo 3 da Suspensão, a porta ganha `vigentes()` e passa a servir a Governança, o `GET /v1/time`, o `funcaoEstaAtiva`, o reclassificar, a rotina das 19h, a extração do PDF e o `POST` do material.
   - A §3 cerca a tabela no `architecture.test.ts`.
   - Os cenários cobrem cada leitor (§2, RF8, linhas 52 e 53) e a cerca (§3, linha 77).
   - No código, todos os outros consumidores (`exigirFuncaoAtiva`, `estaSuspensa`, `new SuspensaoRepository`) já passam pela porta.
2. **Tela do professor contra o RF14: resolvido para a adaptação.**
   - Pela Tech Spec §9 (Professor), o aviso não diz quem suspendeu, Aprovar some e Rejeitar fica.
   - `avisoDaFuncaoSuspensa` entrou em "Textos desmentidos".
   - A §5, passo 4 da Suspensão, trava a entrega com `for update` e consulta a suspensão com `SuspensaoRepository(tx)`.
   - Os cenários §2 (RF14, linhas 65 e 66) trazem o teste de tela e o e2e nos projetos `chromebook` e `celular`. A corrida está nos cenários §4, linha 87.
3. **Guarda das AIAs por função: resolvido.**
   - A Tech Spec §10 percorre as chaves de `FUNCOES` com `altoRisco` por um mapa de chave para arquivo.
   - Exige por chave as três linhas (coordenação, Turmma e incidente).
   - O "sem Falta:" vale só na adaptação e no `resumo_e_alerta`, e os sinais do Tutor ficam **[pendente]** F9.
   - A mutação "tirar uma chave do mapa" está nos cenários §2, linha 68.
   - Sobrou "seis AIAs" em dois pontos do PRD (ver recomendações).

```
Caminhos de escrita em Nota: nenhum novo. A spec não escreve em Nota, e a retomada não reprocessa nem aprova nada sozinha (PRD §6, RF12). Todos com autor humano? sim
Decisão autônoma sobre aluno: ausente. O corte por limite e a suspensão só recusam ou encerram uma execução.
Aprovação registrada: ok. A adaptação suspensa só se rejeita no servidor (§5 Suspensão, 4) e na tela (§9). A exceção do D47 não aparece em outro agente.
Supervisão do tutor: ok. O D36 segue (§7b), e há cenário do turno `assunto_delicado` no pior caminho (cenários §1, RF4, linha 34).
Autonomia declarada e visível: sim. A suspensão da Turmma aparece na Governança (§9, RF11, nas quatro combinações) e no `GET /v1/time` (cenários §2, RF8, linha 53).
Bloqueantes:
  1. Tech Spec §9 ("Textos desmentidos" e "Professor") e cenários §2 (RF12 e RF14, tela): a fala ao professor continua dizendo que a coordenação suspendeu quando quem suspendeu foi a Turmma.
     - Correção exigida: ver abaixo.
Recomendações: ver abaixo.
```

**Bloqueante 1: o professor lê que a coordenação suspendeu**

A §9 só neutraliza o aviso da adaptação. Os outros textos da tela do professor seguem nomeando a coordenação como autora da suspensão:
- `apps/web/src/areas/professor/comum/avisos.tsx:14-15` (`TEXTO_DA_SUSPENSAO` da conversa e das ferramentas, e da adaptação): "A coordenação suspendeu…".
- `apps/web/src/areas/professor/artefatos/entregas.ts:79`: o começo do aviso vale para toda função, inclusive a correção de objetiva.
- `apps/web/src/areas/professor/atividades/aprovar.ts:195` (`AVISO_DO_LOTE_SUSPENSO`).
- `apps/web/src/areas/professor/atividades/aprovar.ts:415` (`correcao_suspensa`).
- `apps/web/src/areas/professor/atividades/corrigir-de-novo.ts:7`.

**O que acontece:** com uma suspensão "em todas as escolas", todo professor da base lê que a coordenação dele tomou uma decisão que ela não tomou. É um bug desta funcionalidade, sem teste que o pegue. Ele contraria a regra 70, item 6 (quem decidiu o quê). Contraria também o "como a escola sabe" que o RF18 exige em cada AIA.

**Correção exigida:**
- Listar esses textos em "Textos desmentidos" (§9).
- Reescrevê-los sem nomear quem suspendeu, por exemplo "está suspensa nesta escola", como já foi feito na adaptação.
- Acrescentar aos cenários um teste de unidade sobre esses textos: nenhum diz "A coordenação suspendeu", com `describe.each` sobre a função. Outra saída aceita é estender o RF12 à tela, com a suspensão vindo da Turmma.

**Recomendações**
- O PRD ainda diz "seis AIAs" na linha 81 (RF18, coluna "Como se prova") e na linha 123 (§9, Métricas). Trocar por "seis funções".
- A Tech Spec perdeu a seção "8. Uso de IA": a numeração salta de 7c para 9. Repor a seção com "Nenhuma chamada nova".
- A cerca do `architecture.test.ts` só vê arquivo; ela não distingue leitura de escrita dentro do `GovernancaRepository`. Vale dizer na §5 que o `suspensoesVigentes()` (`governanca.repository.ts:246-251`) sai, e que quem prova isso é o teste do RF11.
- `apps/web/src/areas/professor/inicio/fila-do-professor.ts:123` mostra "Versão adaptada para decidir" com a função suspensa. Vale dizer que ela só se rejeita, como o aviso.
- Continua de pé a recomendação da rodada 1 sobre `docs/aia/sinais-e-alertas.md`: a linha "sinais suspensos pela Turmma em todas as escolas, com o Tutor ligado" fica **[Joaquim]** e bloqueia o primeiro aluno real.

Arquivos:
- tasks/prd-agentes/techspec.md
- tasks/prd-agentes/cenarios.md
- tasks/prd-agentes/prd.md
- apps/web/src/areas/professor/comum/avisos.tsx
- apps/web/src/areas/professor/artefatos/entregas.ts
- apps/web/src/areas/professor/atividades/aprovar.ts
- apps/web/src/areas/professor/atividades/corrigir-de-novo.ts

## infra-guardian · 2ª rodada · REPROVADO · 2026-12-16 12:33:48 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: REPROVADO
Caminho quente tocado: tutor | IA | fila | migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: corrida em `tasks/prd-agentes/techspec.md:89` (retomar com a auditoria fora da transação e sem o "em todas")
Índice e paginação: ok (`consumo_ia_execucao_idx` começa por `escola_id`; o índice parcial de `execucao_agente` também)
Degradação de IA: ok
Migration: compatível
Métrica e alerta: ok

**Os quatro bloqueantes da rodada 1**
- (1) Resolvido. A conferência foi para o ponto único em que a chamada sai, e os passos passaram a ser `anterior + gasto.chamadas.length + 1`. O preço é o do modelo que recebe, e preço ausente vale o teto. Conferi no gateway que o pior caminho é de 6 chamadas com o degrau ao menor e de 4 no Tutor e na classificação. O cenário do 429 com o menor recusado está em `cenarios.md` §1. Mas o lugar escolhido abriu o bloqueante 1 abaixo.
- (2) Resolvido em §5 Suspensão, item 4: `select … for update` e depois `exigirFuncaoAtiva(new SuspensaoRepository(tx))`. O cenário de ordem forçada está em `cenarios.md` §4.
- (3) Resolvido em parte. O `update … returning` decide a corrida, mas a correção exigida não foi feita inteira (bloqueante 2).
- (4) Resolvido em §7c: `justica-entre-escolas.js` com `FASE=sala` e `FASE=reserva`, zero `LIMITE_DA_EXECUCAO` e o p95 do turno contra a base.

Bloqueantes:

1. **`tasks/prd-agentes/techspec.md:72` (§5 Limite, passo 3): o corte vira chamada fantasma.**
   - **O problema:** a spec põe `conferirPasso` em `chamarModelo` e diz que `LIMITE_DA_EXECUCAO` não é `semEnvio`. Só que `chamarModelo` só é chamado de dentro do `try` de `chamarContando` (`packages/core/src/ia/llm-gateway.ts:667`). O `catch` desse `try` (`:670`) registra em `gasto.chamadas` uma `chamadaSemUso` para todo erro que não seja `semEnvio`.
   - **O efeito:** o passo cortado, que não saiu, ganha linha em `consumo_ia` como se tivesse saído:
     - custo estimado no teto, que conta no orçamento do mês;
     - `envio externo` com o provedor gravado, o que falseia o registro da regra 30, item 4, e a resposta "para onde foi enviado" da regra 20;
     - a soma das linhas passa do limite. Isso contradiz os cenários de `cenarios.md:21` ("soma das linhas ≤ limite") e `:28` ("uma linha sem tokens").
   - **Também segura a vaga:** a vaga reservada (a do principal, a do menor do degrau ou a do menor do balde) não volta ao balde, porque `devolverAVaga` (`:553`) só devolve com `semEnvio`. A estimativa fica presa por até um minuto no balde `provedor:modelo`, que todas as escolas dividem.
   - **E suja a métrica do provedor:** se a conferência ficar dentro do `try` de `chamarModelo`, o corte entra em `errosDaChamada` e `duracaoDaChamada` como erro do provedor.
   - **Correção exigida:**
     - A conferência roda antes do `try` de `chamarContando`, ou o `catch` exclui explicitamente `LIMITE_DA_EXECUCAO`. O corte não gera `chamadaSemUso` nem mede erro de chamada.
     - A vaga do passo cortado volta ao balde (`acertar(0)`), sem tornar o erro `semEnvio`.
     - Um cenário por saída, com a mutação "corte registrado como chamada": o principal, o menor do degrau 429 e o menor do balde. Cada um prova que não há linha com tokens nem custo e que a vaga foi devolvida.

2. **`tasks/prd-agentes/techspec.md:89` (§5 Suspensão, item 2) e `cenarios.md:61`: o retomar ficou pela metade.**
   - **O que falta:** a correção exigida pedia a auditoria só com a linha devolvida, **na mesma transação**, e, no "em todas", a linha global mais o `insert … select` por escola. A spec só diz "audita só com a linha devolvida".
   - **Transação:** sem ela, o `update` confirma e a auditoria pode se perder. O cenário `cenarios.md:86` ("a primeira segura") supõe uma transação que a spec não escreve.
   - **"Em todas":** sem as linhas por escola, a auditoria de cada escola fica com `funcao.suspensa` e sem `funcao.retomada`.
   - **Correção exigida:**
     - O item 2 diz "numa transação" e repete o desenho do item 1 para o "em todas" (a global e uma por escola existente).
     - O RF13 ganha o caso "retomar em todas: uma `funcao.retomada` por escola e a global".

Recomendações:
- `techspec.md:69`: o gasto anterior deve somar `tentativas`, e não contar linhas. A linha sem chamada (`linhasDeConsumo` com `chamadas.length === 0`, `llm-gateway.ts:834`, `tentativas: 0`) e a da regra fixa contariam como passo. Na F9, com mais de uma tarefa por execução, isso corta antes da hora.
- `techspec.md:128`: voltar a frase que aceita a janela residual. A trava da entrega serializa aprovar × aprovar e aprovar × rejeitar, mas a suspensão confirmada depois da leitura não alcança aquela aprovação (AIA da correção, 6.5).
- `techspec.md:128` aponta "`cenarios.md` §3" para as corridas; elas estão no §4.

Arquivos auditados:
- tasks/prd-agentes/techspec.md
- tasks/prd-agentes/cenarios.md
- packages/core/src/ia/llm-gateway.ts
- packages/core/src/ia/errors.ts
- packages/core/src/db/schema/consumo-ia.ts
- apps/api/src/governanca/governanca.repository.ts
- infra/k6/justica-entre-escolas.js

## test-engineer · 2ª rodada · REPROVADO · 2026-12-16 12:34:17 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Caminho feliz:** o limite declarado por tarefa (RF1), o pior caminho que conclui (RF4) e a suspensão e retomada numa escola e em todas (RF8 a RF10).
- **Casos de borda do PRD §7:** classificação no limite, Tutor cortado em aula, Tutor suspenso em todas com turno rodando, correção com lote pendente, virada do ano, preço que muda no mês.
- **Outros casos de borda:** reentrega da fila, gasto de outra escola, escola criada depois de "em todas", as duas suspensões juntas, banco fora na leitura do gasto, escola sem ano letivo, as respostas `NAO_ENCONTRADO` da §4.
- **Permissão:** a coordenação fora de `/v1/operacao/*`; a coordenação não retoma a suspensão da Turmma; o professor não aprova adaptação suspensa; segundo fator e 429.
- **Isolamento:** suspensão só em B, e gasto de B lido no contexto de A.
- **Concorrência:** suspender × suspender (em todas e na escola), retomar × retomar, aprovar × suspender, contador na entrega em paralelo.

**Cobertos:** os 13 bloqueantes da rodada 1 estão resolvidos.

| # | Onde ficou |
|---|---|
| 1 | cenarios §1, linha "PRD §7": `falhas_seguidas` + 1 e a contagem da Operação |
| 2 | §2, RF8: Tutor em todas com `segurar`, mutação "conferir a suspensão a cada passo" |
| 3 | §2, linha "PRD §7", no molde de `virada-do-ano.int.test.ts` |
| 4 | §2, linha "§4"; o RF9 agora monta ano letivo e professor pela fixture |
| 5 | §1, RF6: chave nova gera outro `execucaoId`; pacote no limite menos um. O cliente já sorteia chave nova quando a falha tem `execucaoId` (`apps/web/src/api/ciclo-de-execucao.ts:42`) |
| 6 | §1, RF7: duas entregas em paralelo, contador 0 na que perde e 1 na que vence |
| 7 | §1, RF7: `hoje = 2, mes = 3`, escola B à parte, e o fuso de São Paulo |
| 8 | §4: "em todas × em todas" com a mutação `NULLS NOT DISTINCT`; "em todas e na escola" passou a sequencial |
| 9 | Tech Spec §5, Suspensão, 2, e §4 "retomar × retomar" |
| 10 | §2, RF8: o mesmo `NAO_ENCONTRADO` em todos os casos, com a mutação "FK virar 500" |
| 11 | §1, RF2: `GastoDaExecucao` que lança |
| 12 | §3, quarta linha: `architecture.test.ts` sobre as duas tabelas |
| 13 | §5 Telas, mais o RF14 da tela do professor |

As correções dos outros revisores também têm bloco, cada um com mutação que derruba pelo motivo certo:
- conferência em `chamarModelo` (o menor do 429 e o do balde cheio);
- preço ausente vale o preço-teto;
- `LIMITE_DA_EXECUCAO` sem ser `semEnvio` no lote;
- `vigentes()`: classificação, `GET /v1/time` e RF12 com `describe.each`;
- retomar pelo `returning`;
- `for update` da entrega mais `exigirFuncaoAtiva(tx)`, e rejeitar sem consultar a suspensão;
- `autorParaAEscola`;
- DTO estrito;
- guarda das AIAs por chave de `FUNCOES`.

**Bloqueantes:**

1. **Tech Spec §5, Limite, 3, e cenarios §1, RF2: a contagem de passos por `gasto.chamadas.length` não tem cenário que a prove.** É cláusula nova, exigida pelo `llm-integrator`: `passos` contado por `gasto.tentativas` conta de menos.
   - No gateway de hoje (`packages/core/src/ia/llm-gateway.ts:486-487` e `:670`), `tentativas` sobe uma vez por volta do laço. Já `chamadas` ganha também a linha do principal recusado por 429 e a chamada do menor dentro de `chamarComDegrau`. As duas contagens só divergem quando há degrau.
   - Nenhum cenário de passos tem degrau:
     - "limite de passos 2, principal fora e reserva" dá o mesmo número nas duas contagens;
     - "429 no principal e o menor recusado" corta pelo custo, não pelos passos;
     - o pior caminho do RF4 com limite 6 conclui também com a contagem por `tentativas`, porque contar de menos só deixa passar mais.
   - Logo, a mutação "contar por `gasto.tentativas`" passa verde.
   - **Correção:** um caso de unidade em `llm-gateway.test.ts`. Limite de passos 2, 429 no principal, e o menor responde saída inválida. Esperado: a repetição não sai, `LIMITE_DA_EXECUCAO`, `adaptador.chamadas` igual a 2. Mutação: contar por `gasto.tentativas`.

**Recomendações:**
- **RF3 (§1):** "com limite de 3 passos" pede uma tarefa de teste com limite próprio na bancada `FilaDeIa`. Hoje ela aceita `registro` e `precos`, mas nenhum limite por tarefa: o cenário deve dizer como o limite chega lá.
- **Contador em paralelo (§1, RF7):** dizer o que faz a primeira entrega bater no limite depois de soltar o modelo (preço de teste, ou saída inválida que força a repetição).
- **RF7, hoje e mês:** fixar o relógio. O `PainelService` aceita `agora`. Sem isso, "o começo deste mês" cai em "hoje" no dia 1 e o teste fica vermelho. Dizer também se `noLimite.hoje` é o dia de São Paulo de `agora` ou o dia de referência do Uso, que hoje é outro (`painel-leitura.int.test.ts:425-427`).
- **Leitura do gasto em toda execução (Tech Spec §5, Limite, 2):** o caso "a leitura lança" deveria usar um pedido interativo. Assim a mutação "ler o gasto só no lote" cai.
- **RF4 (unidade):** derivar "tarefa com degrau" do catálogo (tem modelo menor), e não de uma lista escrita no teste.
- **Corridas "suspender × suspender":** fazer a espera aceitar "bloqueada ou concluída". Assim a mutação `NULLS NOT DISTINCT` cai na asserção da contagem, e não no prazo do `esperarNaTrava`.
- **Carga (§7c):** levar para `cenarios.md` a linha do `justica-entre-escolas.js` (`FASE=sala` e `FASE=reserva`, zero `LIMITE_DA_EXECUCAO`). Hoje ela só existe na Tech Spec.
- **`AuditoriaRepository.listDaEscola`:** já existe e devolve a linha crua. Ou passa por `autorParaAEscola` com teste agora, ou fica marcado no `TODO.md` junto com a F12.
- **`GET /v1/operacao/escolas/:id/funcoes`:** dizer o que responde com uma escola que não existe. O esperado é `NAO_ENCONTRADO`, como nos `POST`.

Arquivos lidos:
- tasks/prd-agentes/techspec.md
- tasks/prd-agentes/cenarios.md
- tasks/prd-agentes/prd.md
- packages/core/src/ia/llm-gateway.ts
- apps/api/test/fila-de-ia.fixture.ts

## conformidade-reviewer · 3ª rodada · REPROVADO · 2026-12-16 12:36:32 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum caminho novo. A suspensão pela Turmma deixa o lote pendente só para rejeitar e não grava nota. A retomada não reprocessa nada sozinha (PRD §6, techspec §5 Suspensão e RF12). Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok. Com a adaptação suspensa, a entrega só se rejeita, sob `for update`, com rejeição e corrida testadas (techspec §5 Suspensão 4, cenarios.md §2 RF14 e §4). A exceção do Tutor não aparece em nenhum outro agente.

Supervisão do tutor: ok. Nada mudou na supervisão, e o D36 continua valendo antes da suspensão e do limite (techspec §7b).

Autonomia declarada e visível: sim. A Governança mostra a suspensão da Turmma com data e motivo em português, sem botão (techspec §9 Governança). A auditoria da escola mostra "Turmma" como autor (techspec §5 Suspensão 5, RF13). §8 confirma que não há chamada nova de IA. As "seis funções" do PRD batem com as 6 `altoRisco: true` de `packages/shared/src/time/funcoes.ts`.

**Sobre o bloqueante da rodada 2:** os quatro arquivos que eu apontei foram corrigidos. A techspec §9 ("Professor" e "Textos desmentidos") troca o texto deles por "está suspensa nesta escola", sem dizer quem suspendeu, e cenarios.md §2 (RF11, textos) os testa. Mas o defeito existe em outros textos que a correção não alcançou. Eu também não os listei na rodada 2. A §5 Suspensão 3 faz o `GET /v1/time` e o `FUNCAO_SUSPENSA` refletirem a suspensão da Turmma, então esses textos passam a atribuir à coordenação uma decisão da Turmma.

Bloqueantes:
- **techspec.md §9 ("Textos desmentidos") e cenarios.md §2 (RF11, textos):** a lista para em quatro arquivos e deixa de fora:
  - `apps/web/src/areas/professor/assistente/Time.tsx:211`, `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:242` e `apps/web/src/areas/professor/ferramentas/Ferramentas.tsx:50`: o selo "Suspensa pela coordenação" lê `funcao.suspensa`, que pela §5 Suspensão 3 passa a ser verdadeiro também quando quem suspendeu foi a Turmma.
  - `apps/web/src/areas/professor/ferramentas/Ferramentas.tsx:110`: "Se a coordenação tiver suspendido uma ferramenta…".
  - `apps/web/src/areas/aluno/tutor.ts:77`, que é texto do aluno: "A coordenação pausou o Tutor por enquanto." Ele aparece no `FUNCAO_SUSPENSA`, que é exatamente o que o aluno recebe no caso do PRD §7 ("A Turmma suspende o Tutor em todas as escolas às 10h") e em cenarios.md §2, RF8, o caso do Tutor com um turno rodando.

  O professor e o aluno ficam com uma informação falsa sobre quem desligou a função de IA. Isso desmente a Governança ("A Turmma retoma e avisa a escola") e a coluna "como a escola sabe" das AIAs (RF18).

  **Correção exigida:**
  1. Incluir esses textos na §9 com a mesma regra: dizer que está suspensa ou pausada na escola, sem dizer quem.
  2. Trocar o teste da cenarios.md §2 (RF11, textos), hoje um `describe.each` sobre quatro arquivos, por uma guarda que percorre todo o `apps/web/src` (fora testes) e recusa "coordenação suspendeu", "coordenação pausou" e "Suspensa pela coordenação". Mutação: voltar o selo em `Time.tsx`.
  3. Acrescentar um teste de tela de `avisoDaPausa('suspenso')` sem atribuição.

Recomendações:
- Incluir nos "Textos desmentidos" da §9 os docblocks que viram mentira com a mudança: `apps/web/src/areas/aluno/tutor.ts:47`, `apps/web/src/areas/professor/assistente/api/time.ts:8`, `apps/web/src/areas/professor/ferramentas/Ferramentas.tsx:73`, `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:31`, `packages/shared/src/atividade/gabarito.ts:19`, `packages/shared/src/errors/error-code.ts:65` e `packages/core/src/auditoria/acoes.ts:960`. Este último diz "A coordenação suspendeu", e a ação `funcao.suspensa` passa a ser gravada também com `autor_operador`.
- O "Fale com a coordenação para saber quando volta" dos avisos do professor pode ficar: com a Governança mostrando a suspensão da Turmma, a coordenação sabe responder. Convém confirmar isso no texto final de `docs/interface.md`.

Arquivos relevantes:
- tasks/prd-agentes/techspec.md
- tasks/prd-agentes/cenarios.md
- apps/web/src/areas/aluno/tutor.ts
- apps/web/src/areas/professor/assistente/Time.tsx
- apps/web/src/areas/professor/turmas/TurmaHoje.tsx
- apps/web/src/areas/professor/ferramentas/Ferramentas.tsx

## infra-guardian · 3ª rodada · APROVADO · 2026-12-16 12:37:29 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: APROVADO
Caminho quente tocado: IA, tutor, fila, migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: compatível
Métrica e alerta: ok
Bloqueantes: nenhum. As duas correções da rodada 2 foram feitas, e a mudança na soma do gasto anterior não abriu bloqueante novo.

- **Rodada 2, bloqueante 1, resolvido** (techspec.md §5 Limite 3, cenarios.md §1 RF2, linhas 23, 29, 30 e 31).
  - `conferirPasso` roda antes de `chamarContando`, fora do `try` dele. Assim o corte não passa por `chamadaSemUso` (`packages/core/src/ia/llm-gateway.ts:670`) nem por `errosDaChamada` (`:686`).
  - O corte devolve a vaga (`acertar(0)`) e sai sem `motivo` e sem `semEnvio`. Por isso `reservaParaOErro` (`:526`) não desvia para a reserva, e o lote grava a linha e não adia (`:380-383`).
  - Os cenários cobrem as três saídas.
- **Rodada 2, bloqueante 2, resolvido** (techspec.md §5 Suspensão 2, cenarios.md §2 RF13 e §4 "Retomar × retomar").
  - A retomada roda numa transação, com `update … where retomada_em is null returning`. Só audita quando o `update` devolve a linha.
  - "Em todas" audita a linha global e uma por escola.
- **Gasto anterior somando `tentativas`** (techspec.md §5 Limite 2).
  - A soma bate com o código. Cada linha com chamada grava `tentativas: 1` (`llm-gateway.ts:847`). A linha sem chamada grava 0 (`:834`). A linha da execução interrompida grava 1 (`packages/core/src/ia/consumo.ts:135`).
  - Do lado da memória, a conta usa `gasto.chamadas.length`, que é a mesma unidade da soma. O cenário da linha 23 derruba a troca por `gasto.tentativas`, que conta voltas e não chamadas.
  - No Tutor, a leitura é uma busca indexada por turno (`consumo_ia_execucao_idx`), quase sempre sem linha. Com o banco fora, o Tutor recebe `IA_INDISPONIVEL`, sem erro cru.

Recomendações:
- **§5 Limite 3, vaga a devolver no degrau do 429.** O texto deveria dizer qual vaga volta: a do menor. A do principal fica com a estimativa, porque o 429 dele saiu. No cenarios.md §1, linha 29, falta a mutação "devolver a vaga do principal".
- **Contadores que sobem antes do corte.**
  - `chamadas[dono] += 1` e `gasto.tentativas += 1` (`llm-gateway.ts:486-487`) sobem antes de `chamarComDegrau`. No corte, o log `ia.geracao.falhou` conta uma tentativa a mais do que saiu.
  - `descer('modelo_menor')` (`:748`) conta a descida mesmo quando o menor é cortado.
  - A tarefa deveria decidir se acerta esses números ou se só os documenta.
- **Teste da linha sem chamada** (§5 Limite 2 e cenarios.md §3). Falta um cenário de `daExecucao` com uma linha `tentativas = 0` (regra fixa) ao lado de linhas com chamada, com a mutação `count(*)`. Hoje nenhuma reexecução produz essa linha, mas a F9 (várias tarefas numa execução) vai produzir.
- **§13, F9.** Com várias tarefas numa execução, a soma de todas é comparada com o limite de uma tarefa só. Isso pode cortar o pior caminho da segunda tarefa. Vale registrar como risco a decidir na F9.
- **§5 Suspensão 2, escola criada no meio.** Na retomada em todas, a escola criada entre a suspensão e a retomada recebe uma `funcao.retomada` sem a `funcao.suspensa` correspondente. O dossiê da F12 precisa ler a linha global para fechar o par. Vale registrar isso junto do item do `TODO.md`.

Arquivos: `tasks/prd-agentes/techspec.md`, `tasks/prd-agentes/cenarios.md`, `packages/core/src/ia/llm-gateway.ts`, `packages/core/src/ia/consumo.ts`

## test-engineer · 3ª rodada · REPROVADO · 2026-12-16 12:38:50 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: REPROVADO

O bloqueante da rodada 2 foi resolvido, mas três cláusulas que entraram com as correções ainda não têm um cenário cuja mutação as derrube.

**Cenários exigidos:**
- **Limite (techspec.md §5 Limite):** contagem de passos com degrau; corte fora do `try` de `chamarContando` em cada saída; vaga devolvida; corte sem chamada no lote; gasto anterior somando `tentativas` e `custo_micros`; reentrega.
- **Suspensão (§5 Suspensão):** retomar numa transação, auditando, em todas, a global e uma por escola.
- **Telas (§9):** nenhum texto do professor diz quem suspendeu.
- Isolamento do gasto, corridas e contador em paralelo.

**Cobertos:**
- **O bloqueante da rodada 2 (`gasto.tentativas`)**, por `cenarios.md:22` e `:23` juntas. Conferi no `packages/core/src/ia/llm-gateway.ts`, onde `tentativas` sobe na linha 487, antes de `chamarComDegrau`. Há duas formas de contar por `tentativas`:
  - Sem o +1: o menor do degrau fica de fora, e a repetição sai como 3ª chamada. A `:23` fica vermelha pelo motivo certo.
  - Com o +1: a `:23` continua verde, porque no ponto que decide as duas contas dão 3. Quem derruba é a `:22`: a mutação conta a tentativa corrente antes de ela sair e corta a reserva, de modo que só uma chamada sai em vez de duas.
- **Corte fora do `try`:** `:29` derruba "corte registrado como chamada" (o `chamadaSemUso` gravaria tokens e custo). A vaga volta com `acertar(0)` e o limitador falso vê isso. `errosDaChamada` não soma. `:30` derruba o envio externo que hoje sairia de `tentativas > 0` (`llm-gateway.ts:794`).
- **Outras linhas:** o lote sem chamada está em `:31`, o degrau e o menor do balde em `:24` e `:25`, a leitura que lança em `:32`. O contador com duas entregas em paralelo de verdade está em `:45`. A cerca está em §3 e as corridas em §4. As recomendações aplicadas estão em `:32`, `:33`, `:43` e `:47`.

**Bloqueantes:**

1. **O gasto anterior lido do banco não tem cenário que o prove.** `techspec.md:68-70` manda somar `tentativas` (a linha sem chamada vale 0) e `custo_micros`.
   - **O que falta:** a `cenarios.md:33` só prova passos. A `:79` só prova o zero de outra escola. Por isso sobrevivem duas mutações em `GastoDaExecucao.daExecucao`:
     - `count(*)` no lugar de `sum(tentativas)`. Ela conta a linha sem chamada, que `llm-gateway.ts:834` grava com `tentativas: 0`.
     - `custoMicros` sempre 0, com a conferência de custo do gateway ignorando o anterior. O RF3 do PRD diz "o que ela já gastou continua contando".
   - **Correção exigida:**
     - Uma linha de integração do repository: execução de A com uma linha sem chamada e duas com chamada de custos X e Y; `daExecucao` devolve `{ passos: 2, custoMicros: X+Y }`. Mutações: `count(*)` e custo 0.
     - Uma linha de unidade no gateway: `GastoDaExecucao` falso com o custo anterior a menos de um passo do limite; a primeira chamada não sai e `adaptador.chamadas = 0`. Mutação: ignorar `anterior.custo`.

2. **"Retomar numa transação" não tem cenário** (`techspec.md:89-90`, correção exigida ao `infra-guardian` 2). O mesmo vale para "suspender numa transação" (`:86-87`).
   - **Por que as linhas atuais não bastam:**
     - `cenarios.md:64` e `:90` (retomar × retomar) passam sem transação. O `update … returning` grava sozinho, a segunda chamada recebe `NAO_ENCONTRADO`, e fica uma auditoria só.
     - Nenhuma linha força a falha da auditoria depois do `update`.
   - **Correção exigida:** um cenário para cada operação. Um gatilho de teste faz o insert em `auditoria` lançar, só para a entidade `suspensao_pela_turmma`. Ao retomar, a função segue suspensa (`retomada_em` nulo) e não há `funcao.retomada`. Ao suspender em todas, não nasce a linha global sem auditoria. Mutação: gravar fora da transação.

3. **Os textos do professor (correção exigida ao `conformidade-reviewer` 1) estão numa lista fechada que deixa textos de fora.** `techspec.md:153-154` e a `cenarios.md:66` enumeram `avisos.tsx`, `entregas.ts`, `aprovar.ts` e `corrigir-de-novo.ts`.
   - **O que fica de fora:** com a suspensão da Turmma, que o `GET /v1/time` passa a mostrar (`:56`), estes textos continuam atribuindo a suspensão à coordenação, e a mutação "voltar 'A coordenação…'" sobrevive neles:
     - `apps/web/src/areas/professor/assistente/Time.tsx:211`, "Suspensa pela coordenação"
     - `apps/web/src/areas/professor/ferramentas/Ferramentas.tsx:50`, "Suspensa pela coordenação"
     - `apps/web/src/areas/professor/ferramentas/Ferramentas.tsx:110`, "Se a coordenação tiver suspendido uma ferramenta"
     - `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:242`, "Suspensa pela coordenação"
     - O aluno, no Tutor suspenso em todas: `apps/web/src/areas/aluno/tutor.ts:77`, "A coordenação pausou o Tutor".
   - **Correção exigida:** incluir esses textos na §9 e trocar a `:66` por uma guarda que varre `apps/web/src/areas/professor` e `apps/web/src/areas/aluno`, fora os testes, atrás de `/coordenação (suspendeu|pausou)|[Ss]uspensa pela coordenação|coordenação tiver suspendido/`. A mutação é voltar qualquer um deles.

**Recomendações:**
- `cenarios.md:23`: escrever a mutação por extenso, "`anterior + gasto.tentativas`, que ignora o menor do degrau". Somar a linha "limite 3, 429 nas duas voltas do principal, o menor da primeira com saída inválida: o menor da segunda não sai, `adaptador.chamadas = 3`", que sozinha derruba as duas formas.
- `cenarios.md:33`: dizer que a recusa da segunda chamada sai ao provedor e deixa linha (5xx ou prazo), e não `sem_vaga`. Com `semEnvio` o anterior vale 1, e "só uma sai" não fecha a conta.
- `cenarios.md:64`: pôr na coluna de mutações "auditar só a global ao retomar em todas".
- `cenarios.md:66`: afirmar também o texto positivo, "está suspensa nesta escola".

Arquivos: `tasks/prd-agentes/techspec.md`, `tasks/prd-agentes/cenarios.md`, `packages/core/src/ia/llm-gateway.ts`

## test-engineer · 4ª rodada · APROVADO · 2026-12-16 12:40:35 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Limite (techspec §5, Limite 1 a 6):**
  - a contagem de passos, com o degrau do 429 e o menor do balde cheio;
  - o corte fora do `try`, em cada saída, com a vaga devolvida;
  - o corte sem chamada no lote;
  - o gasto anterior lido do banco: a soma de `tentativas`, em que a linha sem chamada vale 0, e a de `custo_micros`;
  - a reentrega, o pedido novo, o freio e o pacote;
  - o contador com duas entregas em paralelo;
  - hoje e mês no fuso de São Paulo.
- **Suspensão (techspec §5, Suspensão 1 a 5):**
  - suspender e retomar numa transação, com a auditoria da global e de uma linha por escola;
  - a porta `vigentes()`;
  - a adaptação sob `for update`;
  - o autor "Turmma" na leitura da escola.
- **Telas (techspec §9):** nenhum texto ao professor ou ao aluno diz quem suspendeu.
- **Isolamento e cercas:** a suspensão em B não alcança A; o gasto de B lido no contexto de A dá zero.
- **Corridas:** suspender × suspender; retomar × retomar; aprovar a adaptação × suspender.

**Cobertos:** os três bloqueantes da rodada 3.

1. **Gasto anterior lido do banco: resolvido.** Está em techspec §5 Limite 2 e em cenarios.md §1, linhas 32 e 33 (RF3).
   - A linha 32 é a integração do repository: uma linha com `tentativas = 0` e duas com chamada, de custos X e Y, devolvem `{ passos: 2, custoMicros: X + Y }`.
     - A mutação `count(*)` daria 3, e a linha a derruba.
     - A mutação "custo 0" daria 0, e a linha também a derruba.
     - Conferi no código: a linha com chamada grava `tentativas: 1` (`packages/core/src/ia/llm-gateway.ts:847`), e a linha sem chamada grava 0 (`:834`).
   - A linha 33 usa um `GastoDaExecucao` falso com o custo a menos de um passo do limite e espera `adaptador.chamadas = 0`. Ela derruba a mutação "ignorar `anterior.custo`".
2. **Suspender e retomar numa transação: resolvido.** Está em techspec §5 Suspensão 1 e 2, e em cenarios.md §2, RF13, linha 68.
   - Um gatilho faz o insert em `auditoria` lançar.
   - Ao retomar, a função fica suspensa (`retomada_em` nulo) e não nasce `funcao.retomada`.
   - Ao suspender em todas, não sobra a linha global sem auditoria.
   - A mutação "gravar fora da transação" deixa a linha gravada e sem auditoria, e o cenário a derruba.
3. **Textos fora da lista fechada: resolvido.** Está em techspec §9 ("Professor" e "Textos desmentidos") e em cenarios.md §2, RF11, linha 70.
   - A guarda varre todo o `apps/web/src`, fora os testes, com `/coordenação (suspendeu|pausou)|[Ss]uspensa pela coordenação|coordenação tiver suspendido/`.
   - Conferi com grep. A expressão casa todas as ocorrências de hoje fora dos testes:
     - `Time.tsx:211`, `TurmaHoje.tsx:242` e `Ferramentas.tsx:50` ("Suspensa pela coordenação");
     - `Ferramentas.tsx:110` ("Se a coordenação tiver suspendido");
     - `aluno/tutor.ts:77` ("A coordenação pausou");
     - `avisos.tsx:14-15`, `entregas.ts:79`, `aprovar.ts:195` e `:415`, `corrigir-de-novo.ts:7`;
     - os docblocks `tutor.ts:47`, `api/time.ts:8`, `Ferramentas.tsx:73` e `AtividadesDaTurma.tsx:31`.
   - A expressão não casa nenhum texto legítimo da coordenação: "Corrigida pela coordenação" não casa.
   - A linha também traz o texto positivo ("suspensa nesta escola") e `avisoDaPausa('suspenso')` sem atribuição.

As recomendações da rodada 3 foram aplicadas:
- O caso "limite 3, 429 nas duas voltas" está na linha 34.
- A linha 36 traz "5xx ou prazo, não `sem_vaga`".
- A linha 67 tem a mutação "auditar só a global".
- A linha 70 traz o texto positivo.

**Bloqueantes:** nenhum.

**Recomendações:**
- **cenarios.md:68.** O gatilho lança para toda a entidade `suspensao_pela_turmma`, então quebra já no primeiro insert de auditoria. Com isso sobrevive um commit partido: a suspensão e a auditoria da global numa transação, e as auditorias por escola em outra, depois. Se o gatilho lançar só na auditoria da escola B, fica provado o "tudo ou nada" da suspensão em todas e da retomada em todas.
- **cenarios.md:68.** Escrever a asserção do "suspender em todas" como resultado: nenhuma linha vigente em `suspensao_pela_turmma` para a função, e zero `funcao.suspensa`.
- **techspec.md §9 e cenarios.md:70.** A guarda não cobre `packages/shared/src`. Ficam fora dela dois docblocks que também viram mentira: `packages/shared/src/time/time.ts:13` ("se a coordenação a desligou") e `packages/shared/src/atividade/gabarito.ts:19` ("suspensa pela coordenação"). O caminho é estender a guarda aos docblocks ou listá-los em "Textos desmentidos". Não há texto de tela em `packages/shared` que atribua a suspensão: `messages.ts:27` está correto.
- **cenarios.md:32.** Dar nome ao arquivo da "integração do repository", como as outras linhas fazem.
- **cenarios.md:34.** A linha é RF2 e está no meio das RF3. Movê-la para junto da linha 23.
- **Do `infra-guardian`, rodada 3, que convém conferir na tarefa:**
  - os contadores `chamadas[dono]` e `gasto.tentativas` sobem antes do corte (`llm-gateway.ts:486-487`);
  - `descer('modelo_menor')` é contado mesmo quando o menor é cortado;
  - na F9, a soma de várias tarefas numa execução é comparada com o limite de uma tarefa só.

Arquivos:
- tasks/prd-agentes/techspec.md
- tasks/prd-agentes/cenarios.md
- packages/core/src/ia/llm-gateway.ts

## conformidade-reviewer · 4ª rodada · APROVADO · 2026-12-16 12:40:38 · `tasks/prd-agentes/revisao-spec.md`

VEREDITO: APROVADO

O bloqueante da rodada 3 foi resolvido, e a correção não abriu bloqueante novo.

**Bloqueante da rodada 3: resolvido.**
- **Item 1, os textos (techspec.md §9, linhas 152 a 155, "Textos desmentidos").** A lista não para mais em quatro arquivos. Ela pega todo `apps/web` e o texto ao professor e ao aluno: avisos, selo e pausa do Tutor. A regra é "suspensa nesta escola", sem dizer quem suspendeu. O item "Professor" (§9, linha 148) segue a mesma regra.
- **Item 2, a guarda (cenarios.md §2, RF11, linha 70).** O `describe.each` sobre quatro arquivos virou uma guarda sobre todo `apps/web/src`, fora os testes. As mutações são as que exigi: voltar o selo em `Time.tsx` e voltar a pausa do Tutor.
  - Rodei o grep contra o código de hoje. A expressão `/coordenação (suspendeu|pausou)|[Ss]uspensa pela coordenação|coordenação tiver suspendido/` pega todos os textos que atribuem a suspensão à coordenação:
    - `Time.tsx:211`, `TurmaHoje.tsx:242`, `Ferramentas.tsx:50`, `Ferramentas.tsx:110`
    - `aluno/tutor.ts:77` e o docblock `:47`
    - `entregas.ts:79`, `avisos.tsx:14-15`, `aprovar.ts:195,415`, `corrigir-de-novo.ts:7`
    - os docblocks de `time.ts:8`, `Ferramentas.tsx:73` e `AtividadesDaTurma.tsx:31`
  - Nenhum texto que chega à pessoa escapa da guarda.
- **Item 3, o teste da pausa.** O teste de tela de `avisoDaPausa('suspenso')` sem atribuição está no mesmo cenário. O RF12 também roda com a suspensão vinda da Turmma.

**O que a correção poderia ter aberto, e não abriu.** O "Fale com a coordenação para saber quando volta" fica, e isso está certo: a Governança mostra a suspensão da Turmma, então a coordenação sabe responder. O texto ao aluno continua sem culpa e sem dizer quem pausou. `EFEITO_DA_SUSPENSAO` e `FUNCAO_SUSPENSA` (`packages/shared/src/errors/messages.ts:27`) não atribuem a ninguém.

Caminhos de escrita em Nota: nenhum caminho novo. A suspensão pela Turmma deixa o lote só para rejeitar e não grava nota (PRD §6, techspec §5 Suspensão, cenarios §2 RF12). Todos com autor humano? sim.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. A adaptação suspensa só se rejeita, sob `for update` (techspec §5 Suspensão 4, cenarios §2 RF14, §4). A exceção do Tutor não se estende a outro agente.
Supervisão do tutor: ok. O D36 segue antes da suspensão e do limite (techspec §7b).
Autonomia declarada e visível: sim. A Governança mostra o selo da Turmma com data, motivo e "A Turmma retoma e avisa a escola", sem botão. A auditoria da escola mostra "Turmma" como autor (`autorParaAEscola`).

Bloqueantes: nenhum.

Recomendações:
- **Docblocks fora da guarda.** Três textos falam da suspensão como se fosse sempre da coordenação e ficam fora tanto da guarda quanto da lista da §9:
  - `packages/shared/src/time/time.ts:13`: "`suspensa` diz se a coordenação a desligou"
  - `packages/shared/src/atividade/gabarito.ts:19`: "(suspensa pela coordenação)"
  - `apps/web/src/areas/professor/comum/avisos.tsx:9`: "que foi a coordenação". Este está dentro de `apps/web/src`, mas a expressão não o pega.

  Convém nomeá-los na §9 ou abrir a guarda para `packages/shared/src` nos comentários.
- **A expressão numa célula de tabela (cenarios.md:70).** As barras verticais da expressão não estão escapadas e quebram a coluna no Markdown. Quem implementa pode copiar a expressão errada. Escape com `\|` ou mova a expressão para fora da tabela.
- **Ações e entidade na auditoria (techspec §3).** A spec diz que `funcao.suspensa` e `funcao.retomada` passam a ter entidade `suspensao_pela_turmma`. Mas o catálogo `packages/core/src/auditoria/acoes.ts:77-79` (`DefinicaoDeAcao.entidade: string`) prende uma só entidade por ação, e essas duas hoje são da `suspensao_de_funcao` (`:963`, `:970`). Há um precedente para separar: o par `escola.*`/`rede.*`. Vale a spec dizer se cria ações próprias da Turmma ou se muda o catálogo, para que a pergunta "quem suspendeu, quando" (regra 70, item 6) e o filtro do dossiê por `entidade` não fiquem decididos só na hora da tarefa.

Arquivos relevantes:
- tasks/prd-agentes/techspec.md
- tasks/prd-agentes/cenarios.md
- packages/core/src/auditoria/acoes.ts
- apps/web/src/areas/professor/comum/avisos.tsx
