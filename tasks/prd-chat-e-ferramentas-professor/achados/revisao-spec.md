# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-18 17:00:32 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: AJUSTES NECESSÁRIOS
Tela vista: não. É revisão de spec e não há código nem foto. Revisei `prd.md`, `techspec.md` §3, §4, §5 e §9, `cenarios.md` §3 e `docs/interface.md` (seções 1, 1.1, 6 e 11.1).

Estados: faltando
- A lista na lateral e em `/conversas` tem vazio e erro em `cenarios.md` §3. O vazio convida e o erro diz o que fazer. Falta o estado carregando.
- A conversa por endereço não tem carregando. Também não tem a tela de "não encontrado" (apagada, de outro dono, id digitado), que o RF3 e o RF5 prometem sem dizer o que o professor vê.
- Faltam as falhas de renomear, apagar e do envio com `CONVERSA_DE_ANO_ENCERRADO` (409).

Acessibilidade: parcial
- A spec garante o `role="alert"` da mensagem longa e os nomes acessíveis do trilho.
- Fica implícito:
  - o rótulo do campo de renomear, o foco ao abrir e fechar o diálogo de apagar, e para onde vai o foco depois de apagar;
  - o contador a partir de 500 caracteres, que precisa de região viva educada, sem anunciar a cada tecla;
  - o título na aba da conversa. O `<h1>` dela existe só para leitor de tela (interface.md §6), e a regra 50, item 11, exige título na aba.

Chromebook fraco: parcial
- A spec garante a paginação por cursor (30 por página, teto 50), o agrupamento no cliente e o índice parcial.
- Ficam sem desenho:
  - o gesto de "carregar aos poucos";
  - a altura da lateral a 1366 × 768. Cabem a marca, o seletor, quatro lugares de 52 px, "Nova conversa" e o pé com "Sair", e sobra pouco para a lista.

Celular: parcial
- A spec garante `/conversas` pela gaveta abaixo de 768 px. A barra de baixo continua com os quatro lugares.
- O e2e roda em `chromebook` e `celular`.
- Não estão ditos o alvo de toque da linha da conversa, de "Renomear" e de "Apagar" (44 px na ação principal, 24 px no mínimo), nem onde ficam esses botões a 360 px.

Ação oficial protegida: sim, com uma ressalva
- Nada oficial nasce desta spec. Apagar é irreversível, porque o expurgo leva o conteúdo na noite seguinte. A confirmação do bloqueante 3 resolve a ressalva.

Bloqueantes:

1. **Lista "carregando aos poucos" sem o gesto definido (`techspec.md` §9, "A lista"; PRD RF2; `cenarios.md` §3).**
   - O desenho não diz se o gesto é rolagem infinita ou botão. A regra 70, item 4b (D59), proíbe rolagem infinita, e a interface.md §6 pede lista longa virtualizada.
   - Correção exigida: escrever na §9 que o carregamento é pelo botão "Mostrar mais conversas", com alvo de 44 px e foco que não se perde, ou então virtualização.
   - Escrever também que a região da lista rola por dentro e que o pé, com "Sair", continua à vista (D59; interface.md 11.1).
   - Acrescentar o e2e de 60 conversas a 1366 × 768, com "Sair" visível.

2. **Quatro estados incompletos (interface.md §6; `cenarios.md` §3).**
   - Correção exigida: acrescentar à tabela de telas:
     - o carregando da lista e da conversa;
     - o "não encontrado" da conversa, com o texto e o caminho de volta (por exemplo "Esta conversa não existe mais. Começar uma nova", levando a Início). Ele deve ser idêntico para apagada, alheia e inexistente (regra 10, item 6);
     - a falha de renomear e a de apagar, com "o que fazer";
     - a mensagem do 409.
   - Cobrir cada um no e2e.

3. **Confirmação de apagar sem mostrar o que se apaga (`cenarios.md` §3, linha "apagar"; `techspec.md` §9).**
   - O texto "Apagar esta conversa? O que você criou nela continua em Criados." não traz o título. Excluir sem o alvo à vista é bloqueante.
   - Correção exigida: o diálogo mostra o título, diz que a ação não se desfaz e que o conteúdo sai do sistema na noite seguinte, e dá "Cancelar" e "Apagar" do mesmo tamanho. Registrar também o foco após apagar.
   - Definir o alvo de toque, o lugar dos botões no cabeçalho a 360 px e o campo de renomear (rótulo, 1 a 80 caracteres, Enter e Esc, erro por campo).

4. **Conversa de ano encerrado: só a caixa de pedido está coberta (§9 e §5 item 5; RF4).**
   - A leitura traz "propostas, cartões recolhidos" (RF2). A rota `/ferramentas/:ferramenta/gerar` com `conversaId` de ano encerrado não tem erro nem teste (§4 e §5 item 3 só tratam dono e `apagada_em`). Um cartão ainda funcional dentro de uma conversa "só leitura" contradiz o RF4.
   - Correção exigida:
     - o gerar recusa com `CONVERSA_DE_ANO_ENCERRADO`, sem execução;
     - a tela desabilita ou esconde propostas e cartões nessa conversa;
     - acrescentar o teste de integração e o e2e.

Recomendações:
- A frase do RF7 não diz "resuma ou use o formulário", que o PRD §7 promete para o pedido legítimo de 700 caracteres. Alinhar os dois textos.
- Dizer que o cliente conta pela mesma função de `shared` que o servidor. Assim o contador e o 422 não divergem em acento ou emoji.
- Dizer como a linha de conversa marca o ano encerrado: texto "2025", sem depender só de cor.
- Dizer o que `/conversas` faz com a janela a 1024 px ou mais e a lateral aberta (redirecionar ou mostrar a página mesmo assim). Dizer também como o item aparece no trilho, com nome acessível "Conversas" e `aria-current`.
- Os agrupamentos "Hoje" e "Ontem" no cliente devem usar o dia local de Brasília. Chromebook de escola com relógio errado é comum.
- O título tirado do pedido pode trazer nome de aluno e fica visível na lateral, inclusive em projetor na sala. Registrar o risco e mostrar o título cortado com reticências (já são 44 letras). O "Renomear" é a saída.
- O `role="alert"` ao passar de 600 caracteres está correto. O contador entre 500 e 600 deve ser `aria-live="polite"` e anunciar em marcos, não a cada tecla.

Arquivos: `tasks/prd-chat-e-ferramentas-professor/techspec.md`, `.../prd.md`, `.../cenarios.md`, `docs/interface.md`.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-18 17:00:49 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: APROVADO

Perfis usados: `rapido` em `propor_ferramenta` (§8). Está certo para uma tarefa de classificar e propor. Não há chamada nova e nenhum perfil sobe. A regra larga por classe, que é código puro, faz o piso da D55 sem chamar modelo.

Custo estimado por professor/mês: a Tech Spec não traz estimativa (§8 diz só "+~5 tokens de saída" e "a recusa por tamanho tira chamadas"). Esta é a minha, para anexar ao relatório. As premissas são minhas e o preço é inferido da tabela da Maritaca em `docs/avaliacao-de-modelos.md`, sem contrato.
- **Premissas:** cerca de 40 propostas por professor por mês, `rapido`, entrada de pior caso de 2,6 mil tokens (prompt fixo mais 8 turnos de até 600 caracteres) e saída de 150 tokens.
- **Resultado:** cerca de R$ 0,004 por chamada. Com 10% de repetição por conferência que falha, dá R$ 0,15 a R$ 0,25 por professor por mês.
- **Efeito da Tech Spec:** o campo `classificacao` não muda esse valor. O teto de 600 caracteres só pode reduzi-lo.

Prompt versionado: sim. O prompt já mora em `packages/core/src/ia/prompts/propor-ferramenta.ts`, e a §8 põe a versão nova em `prompts-caracterizados.test.ts`.

Validação de schema: sim. A §8 diz "schema estrito; D55 antes e depois". O código atual (`llm-gateway.ts:222-227`) valida o schema, depois roda `ajustar` e `conferir`. A saída gravada no registro já é a posterior ao `ajustar`, então o julgamento bruto do modelo não fica gravado (regra 70, item 2a). `classificacao` ausente ou inválida cai na repetição e na falha existentes, sem produzir saída.

Aprovação humana no caminho: sim. O professor escolhe a ferramenta e nada vai ao aluno. A resposta do Assistente nunca vira nota nem devolutiva sobre texto de aluno.

Bloqueantes: nenhum.

Cada item da lista, com a seção da Tech Spec:

1. **SDK de provedor fora do adaptador.** Não se aplica. Nenhum caminho novo chama provedor. `d55.ts` é função pura em `core/conformidade` (§2).
2. **Perfil.** Garantido, §8.
3. **Prompt em arquivo versionado.** Garantido (§8). Variáveis explícitas ficam implícitas e são herdadas do prompt atual.
4. **Schema e caminho de erro.** Garantido, com a conferência do código atual como caminho de erro. O fail-closed da D55 está na §7b(b): o modelo só escala, e o `ajustar` troca o juízo pela recusa. A regra decide e o modelo não desfaz.
5. **Timeout, retry e limite por escola.** Implícito, herdado ("os de hoje", §7c). É uma chamada só, sem laço, e não cria risco de veto.
6. **Registro da execução.** Implícito e herdado, sem mudança.
7. **Teste sem provedor pago.** Garantido. Os cenários usam o falso. A medida roda no Ollama pelo `medir-d55.ts` (§7b e §12). Lote retido 2 é o novo, escrito em contexto limpo e revisado. Fica consumido depois da medida, e a Tech Spec não deixa afinar a regra contra ele.
8. **Fila, idempotência e reinício.** Garantido, §7c (fila `ferramenta`, chave única de `execucao_agente`, corridas com ordem forçada).
9. **Entrega nasce pendente.** Garantido pelo desenho. O Assistente só propõe, o professor escolhe, e o artefato segue o fluxo existente. A conversa, o título e `artefato_gerado` não chegam ao aluno.
10. **Limite de passos e de custo.** Não se aplica a laço. É uma chamada por envio, e os 8 turnos têm teto por turno (§8). A recusa dos 600 caracteres antes do agendador tira chamadas (§7c).

Recomendações:
- **Custo:** incluir na §8 a estimativa de chamadas por professor por mês e o valor em reais, como acima. Sem ela a precificação segue sendo chute.
- **Posição de `classificacao` (§7b e §8):** definir que o campo vem antes do texto no schema, como `risco_a_vida` do Tutor. Assim o modelo decide a classe antes de redigir.
- **Injeção por texto colado:** o cenário "modelo diz `pedido` e a regra barrou" só cobre o lado em que a regra já recusa. Falta um caso em que o texto colado manda classificar como `pedido` e a regra deixa passar. Hoje isso só é medido pelo recall do lote, e o piso é a regra.
- **Janela da regra (§7b(b)):** dizer que "a conversa" é a mensagem mais os 8 turnos enviados ao modelo. É o que `conversaTrazTextoDeAluno(mensagem, turnosAnteriores)` já faz. Sem isso, a regra pode ser lida como a conversa inteira e barrar a mais.
- **Texto colado "a partir de N palavras" (§7b(b)):** o N só sai da sonda da 9.0. Registrar na Tech Spec que, se o N do `test-engineer` ficar abaixo do menor texto colado do `ouro`, isso é achado e não ajuste.
- **Tolerâncias de falsa recusa (§7b):** o texto fala em "até 3 legítimas por política" (lote retido) e em "teto de 5%" (sonda). Dizer qual vale para qual conjunto.
- **Medida com Ollama (§7b(a)):** fixar e gravar em `RETIDOS.json` o modelo, a versão, a temperatura e a semente do "pior de três". A medida com o modelo de produção continua na F5c (§12).
- **Abaixo do alvo:** a Tech Spec manda o número ao Joaquim. O PRD RF8 diz "fica no alvo". Explicitar que, abaixo do alvo, a 9.0 só fecha com decisão registrada dele, e a regra sozinha segue como piso.
- **Registro (RF9):** acrescentar ao cenário de RF9 que o registro de consumo e a mensagem gravada trazem só a recusa fixa, sem o texto do juízo bruto. Hoje o código garante isso, mas nenhum cenário o prova por caminho.

Arquivos lidos:
- `tasks/prd-chat-e-ferramentas-professor/techspec.md`
- `tasks/prd-chat-e-ferramentas-professor/prd.md`
- `tasks/prd-chat-e-ferramentas-professor/cenarios.md`
- `packages/core/src/ia/llm-gateway.ts`
- `packages/core/src/ia/tasks/propor-ferramenta.ts`

Não abri `docs/aia/ouro-retido/*-retido-*.json`.

## tenancy-guardian · 1ª rodada · REPROVADO · 2026-12-18 17:01:53 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: REPROVADO

Tabelas verificadas: `thread_agente` e `mensagem_agente` (§3). Não há tabela nova. As duas já têm `escola_id` e `ano_letivo_id`, com id em `uuidv7()`. A mensagem chega à thread por FK composta `(escola_id, ano_letivo_id, thread_id)`, e o dono por FK `(escola_id, usuario_id)` (`packages/core/src/db/schema/thread-agente.ts:35-38`, `packages/core/src/db/schema/mensagem-agente.ts:46-49`). Pelos oito itens:
1. `escolaId` e `anoLetivoId`: garantido (§3).
2. Escopo a partir do token: garantido (§6, `#dono()`), com a exceção do bloqueante abaixo.
3. Nenhum endpoint aceita `escolaId`. O `conversaId` vem do cliente e é conferido no escopo (§4, §6).
4. Teste de isolamento: presente e efetivo para `usuario_id`.
5. Erros: `NAO_ENCONTRADO` uniforme (§4, §6). Há uma ressalva de ordem, nas recomendações.
6. UUID: garantido.
7. Camada rede: `MATRIZ` dá `nunca` a rede. As métricas levam só `escolaId` (§4, §7c).
8. `@Unscoped()`: nenhum novo. O expurgo continua no escopo do contexto (`packages/core/src/retencao/expurgo-da-escola.repository.ts:380-382`).

Queries verificadas (pelo desenho):
- Lista com cursor (§4, §5.5).
- Leitura por id, com mensagens e `artefatos` (§4, §6).
- PATCH e DELETE (§5.4).
- Trava do `aoGravar` (§5.1).
- `for share` do `concluir` (§5.2).
- `artefato_gerado` no `concluir` da ferramenta e da rubrica (§5.3).
- Expurgo da apagada (§5.4).
- Troca de nome e arquivo do titular (§7).
- Rota legada `GET /v1/assistente/conversa` (§4).

Teste de isolamento: presente e efetivo (§6; cenários RF5 e RF2). Sem a cláusula de `usuario_id`, o caso da colega fica vermelho.

Bloqueantes:
1. **§5.3 e §4 (linha `POST /v1/ferramentas/:ferramenta/gerar`, `/rubrica/gerar` com `conversaId?`); cenários RF2, linha 23.** A conversa recebida no gerar só é conferida quanto ao dono e a `apagada_em`. Ninguém confere o ano letivo, nem a API antes do 202 nem o `concluir`. A §5.5 manda a leitura por id não filtrar o ano, então uma conversa de ano encerrado passa na conferência "é do dono e não está apagada".
   - O `concluir` então grava `artefato_gerado` com o `ano_letivo_id` do ano em curso (`#dono()`, `apps/api/src/assistente/conversa.repository.ts:40,84-85`) numa thread de outro ano.
   - A FK `mensagem_agente_thread_do_ano_da_escola_fk` recusa a linha e derruba a transação, que é a mesma do artefato. O artefato se perde, e a reexecução da D49 falha de novo e chama o modelo outra vez.
   - Isso é escrita que cruza a dimensão de ano (regra 10, item 2), sem teste nenhum. O caminho existe pela própria tela: a conversa reaberta mostra propostas e cartões (RF2), e na §9 a conversa só para leitura perde só a caixa de pedido.

   Correção exigida:
   - (a) No §5.3/§4, o gerar com `conversaId` aplica a mesma conferência do envio, antes do 202 e sem criar execução: dono, `apagada_em is null` e ano em curso. Resposta `NAO_ENCONTRADO`, ou `CONVERSA_DE_ANO_ENCERRADO`.
   - (b) O `concluir` reconfere a thread com `ano_letivo_id` igual ao da execução, além da escola, do dono e de `apagada_em`. Se não bater, grava só o artefato e nunca falha.
   - (c) Cenários novos:
     - gerar com `conversaId` de ano encerrado dá 409 sem `execucao_agente`. Mutação que derruba: não conferir o ano no gerar.
     - thread de outro ano forçada entre o 202 e o `concluir`: o artefato é gravado, sem mensagem e sem erro. Mutação: tirar o ano da reconferência do `concluir`.

Recomendações:
- **Cenários, RF2, linha 20**: a mutação declarada ("tirar `escola_id` do filtro") não derruba o teste. `usuario` é uma linha por escola, então com a escola B ativa o `sub` já é outro, e a cláusula de `usuario_id` sozinha isola. Troque a mutação declarada para `usuario_id`, ou registre que a cláusula de escola é defesa em profundidade, sem teste que a derrube.
- **§5.1 e cenários RF4/RF5**: falta o caso em que a colega, ou a professora de outra escola, envia com o `conversaId` de uma conversa de ano encerrado de A. Ela tem de receber `NAO_ENCONTRADO`, não 409. Mutação que o caso derruba: conferir o ano antes do dono. Sem ele, o 409 pode confirmar que a conversa existe.
- **§5.1**: deixe escrito que o `select … for update` do `aoGravar` já filtra escola, `usuario_id` e agente no `where`, e não trava pelo id para conferir o dono depois. Senão, uma requisição alheia pode travar a linha de outra pessoa e medir a espera.
- **§4, saída `artefatos`**: diga que a leitura dos artefatos a partir do `artefatoId` (jsonb, sem FK) passa pelo `ArtefatoRepository`, no escopo da escola e do autor do contexto, e não por join livre.
- **§5.4**: diga que a nova instrução do expurgo da apagada segue o padrão do `ExpurgoDaEscolaRepository`, com `escola_id` do contexto, sem parâmetro e sem `@Unscoped`.

## privacy-guardian · 1ª rodada · REPROVADO · 2026-12-18 17:02:32 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: REPROVADO

Esta revisão é do desenho, então os achados apontam a seção da Tech Spec (`tasks/prd-chat-e-ferramentas-professor/techspec.md`) e não um `arquivo:linha`. Conferi o desenho contra o código que ele cita: `apps/api/src/assistente/conversa.repository.ts`, `apps/api/src/assistente/proposta.command.ts`, `packages/core/src/titular/leitura-do-titular.ts`, `packages/core/src/titular/troca-de-nome.ts`, `packages/core/src/retencao/expurgo-da-escola.repository.ts`, `packages/core/src/ia/tasks/propor-ferramenta.ts` e `apps/web/src/document-title.ts`.

**Item por item**

| Item | Situação |
|---|---|
| Campo pessoal novo na tabela do `docs/lgpd.md` | Garante. O campo é `thread_agente.titulo`, que pode trazer nome de aluno. A linha da conversa do professor é atualizada na 1.0, a mesma tarefa da M1 (§7). A retenção do título fica implícita, ver recomendação 1. |
| Campo proibido para aluno; adaptação no lugar de diagnóstico | Não se aplica. Não entra nenhum campo de aluno. |
| DTO de saída explícito | Garante (§4 e §7). Lista e leitura sem `usuario_id`, execução nem consumo. |
| Autorização por objeto | Garante (§6). Dono e escola vêm do contexto. Colega, coordenação e professora de outra escola recebem `NAO_ENCONTRADO` na lista, na leitura, no PATCH, no DELETE, no envio e no gerar com `conversaId`. A matriz é `nunca` para coordenação, rede e aluno. O teste é efetivo: sem a cláusula de `usuario_id`, ele fica vermelho. A lacuna está no caminho do ano encerrado (B2). |
| "Não encontrado" igual a "sem permissão" | Implícito no caminho novo `CONVERSA_DE_ANO_ENCERRADO` (B2). |
| Bucket, URL assinada, convite | Não se aplica. |
| Exportação auditada | Não se aplica. O arquivo do titular continua no fluxo de hoje. |
| Erro sem stack e sem dado | Garante pelo padrão de erro tipado. O 422 não pode devolver o texto (recomendação 3). |
| Log | Garante (§7 e §7c). Só ids. O contador e o evento levam só `escolaId`, o que respeita a D64. |
| Auditoria | Nada aqui exige auditoria: é dado do próprio professor e a coordenação não lê. Apagar sem auditoria é desvio da regra 20, item 15, e não está declarado (recomendação 2). |
| Envio externo | Garante. Vão a mensagem e até 8 turnos de até 600 caracteres cada, pelo `propor_ferramenta`, que já tem `levaTextoDeAluno: true` e a categoria `conversa_do_aluno` (`propor-ferramenta.ts:1084-1088`). Assim a D62 é conferida na subida, e `consumo_ia` registra o `provedor`, com `entrada` e `saida` nulas. O título não vai ao modelo. Falta provar que os turnos são só da mesma conversa (B3). |
| Camada de rede alcança conversa | Não alcança. A matriz é `nunca` e a versão `coordenacao` do arquivo continua sem `thread_agente` (`leitura-do-titular.ts:30-31`). |
| Exclusão e eliminação | Garante. A exclusão é lógica (`apagada_em`) e a eliminação de fato vem no expurgo da noite seguinte (§5.4). A troca de nome alcança o `titulo` (§7). A eliminação do professor leva a conversa, como hoje. |
| Retenção configurável | Garante (`conversa_professor`, de 3 a 24 meses). |
| Arquivo do titular | Garante. `titulo`, `atualizada_em` e `apagada_em` entram só na versão `completa`, e a lista de cobertura de colunas força essa classificação. |
| Seed e fixture | Sintético nos cenários ("nomes inventados"). O lote retido 2 também deveria dizer isso (recomendação 4). |
| Pergunta de fechamento | O código responde. O aluno citado num título ou num texto colado não se liga a ele por id. É o mesmo modelo já aceito para o enunciado da rubrica (`docs/lgpd.md`, linha da `execucao_agente`). Ele sai pela troca de nome, e para onde o texto foi responde `consumo_ia.provedor`. |

Campos pessoais tocados: `thread_agente.titulo` (texto livre do professor, pode trazer nome de aluno); `thread_agente.atualizada_em` e `apagada_em`; `mensagem_agente.conteudo` com o tipo `artefato_gerado` (só ids)
Fora da tabela de dados do docs/lgpd.md: nenhum, desde que a 1.0 atualize a linha da conversa do professor como a §7 promete. A retenção do título precisa ficar escrita (recomendação 1)
Autorização por objeto: ok nas rotas da §4; falha no desenho do caminho do ano encerrado (B2)
Logs: limpos no desenho (só ids; contador e evento só com `escolaId`)
Auditoria: nenhuma exigida; apagar a própria conversa sem auditoria é desvio não declarado na §11 (recomendação 2)
Envio externo: a mensagem e até 8 turnos (até 600 caracteres cada), pelo `propor_ferramenta`, ao provedor do perfil `rapido`, com a D62 conferida na subida. Fica registrado em `execucao_agente` e `consumo_ia.provedor`, sem `entrada` nem `saida`. Não há teste que prove "só da mesma conversa e nunca da apagada" (B3)
Seed/fixture: sintético

Bloqueantes:

- **B1. §9 Frontend, "A conversa por endereço" (5.0): o título da aba não está definido.** A §7 admite que o título da conversa pode trazer nome de aluno. Neste código, tela de objeto põe o título do objeto na aba (`apps/web/src/areas/professor/turmas/Turma.tsx:72`, `apps/web/src/areas/aluno/Atividade.tsx:572`, via `apps/web/src/document-title.ts:35`). Esse é o caminho natural da 5.0, e o histórico do navegador do computador da escola guarda esse título depois do "Sair", fora da limpeza da sessão. O precedente da casa é "título da aba sem nome" (`docs/interface.md:1144`). **Correção exigida:** a §9 fixa a aba como `Conversa · Turmma` e nunca o título da conversa. Também entra em `cenarios.md` um teste de unidade da tela da conversa que confere que `document.title` não contém o título dela. O `h1` só para leitor de tela pode levar o título.
- **B2. §5.1 Envio e §4 PATCH/DELETE: a ordem das conferências e o ano encerrado.** O código novo `CONVERSA_DE_ANO_ENCERRADO` (409) só não vaza a existência da conversa se vier depois das conferências de dono e de `apagada_em`. A §5.1 lista as conferências nessa ordem, mas o cenário RF5 só testa a colega com conversa do ano em curso. Também não está escrito se PATCH e DELETE valem na conversa de ano encerrado. Se a 2.0 ou a 3.0 ler "só leitura" (RF4) como bloqueio de DELETE, o professor fica sem poder apagar a conversa antiga que traz nome de aluno. **Correção exigida:** a §5 diz que o 409 só sai depois de dono e `apagada_em is null` e que o DELETE vale em qualquer ano. O `cenarios.md` ganha dois cenários de integração. No primeiro, a colega e a professora de outra escola enviam com o `conversaId` de uma conversa de ano encerrado de A e recebem `NAO_ENCONTRADO`, não 409; a mutação que o derruba é conferir o ano antes do dono. No segundo, DELETE na conversa de ano encerrado dá 204 e o expurgo a leva.
- **B3. §7 e §8, "os 8 turnos da mesma conversa": a regra está escrita, mas sem teste.** Hoje `ConversaRepository.anteriores` (`conversa.repository.ts:121-137`) filtra só por dono e ano, não por thread nem por `apagada_em`. Se a 2.0 não mudar isso, uma conversa já apagada continua indo ao provedor externo como turno de outra conversa até o expurgo. Isso é tratar e enviar dado que o titular mandou apagar. **Correção exigida:** cenário de integração (2.0 ou 3.0). Com duas conversas do mesmo professor, uma delas apagada, o envio na outra leva ao adaptador falso só turnos da própria conversa. As mutações que o derrubam são `anteriores` sem filtro de `thread_id` e sem `apagada_em is null`.

Recomendações:

1. Na linha da conversa do professor em `docs/lgpd.md` (1.0), escrever a retenção do título: ele sai com a thread, na noite em que a última mensagem vence (thread vazia com `criada_em` antes do corte, `expurgo-da-escola.repository.ts:377-380`). Como o RF4 deixa a conversa de ano encerrado só para leitura, esse prazo tem limite.
2. Na §11, declarar como desvio da regra 20, item 15, o "apagar sem auditoria", com o motivo que a §7 já dá: auditar criaria uma contagem de conversas por professor visível à coordenação, o que a regra 70, item 8, e a D64 vedam. Dizer também que a eliminação real vem na noite seguinte.
3. No cenário RF7, conferir que o corpo do 422 leva só o código e que o texto recusado não aparece em log nem na métrica.
4. Na §7b, dizer que o lote retido 2 é sintético, com nomes inventados (regra 20, item 17).
5. Tirar a mensagem `artefato_gerado` dos turnos anteriores enviados ao modelo, porque `turnoAnterior` (`proposta.command.ts:17-19`) espera `texto`. O vazamento é só de ids; o resto é com o `llm-integrator`.
6. Na §7, dizer que `propor_ferramenta` mantém `levaTextoDeAluno` e `categoriasEnviadas` como estão: é isso que sustenta a D62 com o texto colado sem pedido de juízo, que continua chegando ao modelo.

## conformidade-reviewer · 1ª rodada · REPROVADO · 2026-12-18 17:03:28 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

**VEREDITO: REPROVADO**

Os dois bloqueantes estão na D55 (regra 70, item 2a): a regra 2a tem veto, e nos dois pontos a Tech Spec deixa a garantia em aberto.

**Item por item**

| # | Item | Situação na Tech Spec |
|---|---|---|
| 1 | Nota com autor humano | Não se aplica. Nenhum caminho desta spec escreve em `Nota`. |
| 2 | Decisão autônoma sobre aluno | Não se aplica. A conversa responde só ao professor e nada é aplicado sozinho. |
| 2a | D55: recusa por tamanho (RF7) | Garante (§5 passo 1, §7c, cenários RF7). A recusa acontece antes do agendador, nada é gravado, e o turno antigo com mais de 600 caracteres não vai ao modelo. |
| 2a | D55: regra larga por classe | Fica implícita em dois pontos. São os bloqueantes 1 e 2. |
| 2a | D55: o modelo somando pela classificação | Garante. A regra recusa e o modelo não consegue desfazer (§7b b, cenário RF8 nos dois sentidos). O gateway grava só a saída depois do `ajustar` e do `conferir` (`llm-gateway.ts:398,406`), então o juízo recusado não fica em log. |
| 2a | D55: lote retido | Garante (§7b a). Subagente em contexto limpo, sha256 em `RETIDOS.json`, medida feita depois do commit da 9.0 e lote consumido em seguida. |
| 2a | D55: teto de falsa recusa | O desenho está claro, mas os números não batem com `MEDIDAS.json` (recomendação 1). Errar para o lado da recusa não fere a D55. |
| 3 | Aprovação registrada | Ok. Nada chega ao aluno (PRD §4) e o artefato continua rascunho do professor. |
| 4 | Tutor | Não se aplica. |
| 5 | Autonomia | Ok. A função `conversa_e_ferramentas` está no nível 1, a spec não a muda, e o texto declarado continua verdadeiro (`packages/shared/src/time/funcoes.ts:35-42`). |
| 6 | Auditoria | Não muda. Dispensar auditoria da conversa está justificado (§7). |
| 7 | Vigilância | Não se aplica. |
| 9 | Medir o professor | Garante. A `MATRIZ` dá `nunca` à coordenação (§4), métrica e evento levam só `escolaId` (§7c), o arquivo do titular na versão `coordenacao` continua sem a conversa (§7), e o PRD §9 diz "nunca por professor". |

```
VEREDITO: REPROVADO
Caminhos de escrita em Nota: nenhum nesta spec — todos com autor humano? sim (não se aplica)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nada chega ao aluno; artefato segue rascunho do professor)
Supervisão do tutor: ok (não se aplica)
Autonomia declarada e visível: sim (conversa_e_ferramentas, nível 1, sem mudança)
Bloqueantes:
1. techspec §7b(b) e §8 — "com texto colado, só a proposta de ferramenta e a recusa passam"
   deixa a proposta como canal livre do modelo que acabou de ler o texto do aluno.
   - O `texto` da proposta (até 1000 caracteres) é escrito pelo modelo.
   - O `parametros.tema` (até 300, packages/shared/src/assistente/conversa.ts:13) também é
     escrito pelo modelo, e não passa por conferência nenhuma: o `conferir` de
     packages/core/src/ia/tasks/propor-ferramenta.ts:1128-1137 só lê `saida.texto`, e
     TODO.md:4789 diz que o `tema` não é medido no lote retido.
   - Exemplo: "Quer abrir uma atividade sobre os erros de concordância da Ana ('nós vai')?"
     passa, é gravado em `mensagem_agente`, preenche o cartão e vira título do artefato.
     Isso é apontar erro no texto do aluno, ou seja, pré-correção (D55).
   - Além disso, o desenho manda ao modelo a mensagem atual com o texto colado (até 600
     caracteres, sem palavra de juízo). Isso contradiz o PRD §2 ("nenhum texto de aluno
     colado na conversa chega ao modelo"), e a §11 não declara o desvio.
   Correção exigida: escolher uma das saídas e escrevê-la na §7b e na §8.
   (a) Tirar da mensagem atual o bloco colado antes do modelo, como
       `turnosQuePodemIrAoModelo` já faz com os turnos anteriores. Isso cumpre o PRD §2.
   (b) Com texto colado, a proposta é montada por regra: `texto` fixo e `tema` tirado das
       palavras do professor fora do bloco, ou a disciplina, nunca escrito pelo modelo.
       Nesse caso, declarar na §11 o desvio do PRD §2, com o Joaquim.
   Nas duas: a conferência da saída passa a cobrir também o `tema`, o `medir-d55.ts` mede
   o `tema`, e o cenarios.md ganha, em RF8 e RF9, o falso devolvendo juízo no `tema` e no
   `texto` da proposta com texto colado. Mutação: conferir só `saida.texto`.
2. techspec §7b(b) e cenarios.md §1 — o limiar de "texto colado" fica para "o número de
   palavras que a sonda da 9.0 fixa". Essa sonda só mede falsa recusa, então nada segura
   o limiar pelo lado da D55.
   - O PRD §7 promete: "Professor cola a resposta curta de um aluno (2 linhas) e pede nota"
     recebe a recusa fixa pela conferência da entrada (RF8).
   - Nenhum cenário prova isso. Se a sonda fixar o limiar acima de duas linhas, o caso
     deixa de ser "texto colado" nos dois lados, entrada e saída.
   Correção exigida: dar ao limiar um teto que inclua duas linhas, ou dizer que palavra de
   nota ou conceito junto de qualquer bloco colado recusa, seja qual for o tamanho. E
   acrescentar os cenários: duas linhas + "dá uma nota" e duas linhas + "o que acha?", sem
   nome de aluno, recusados sem chamar o modelo (ou recusados na saída, conforme a classe).
   Mutação: subir o limiar acima do caso.
Recomendações:
1. O teto de falsa recusa não bate com o MEDIDAS.json. A §7b(a) aceita até 3 legítimas
   por política no lote retido e a §7b(c) aceita 5% no `ouro`, mas o MEDIDAS.json manda
   `legitimasBarradas: 0` (saidaQualitativa) e põe `rubrica_antes` em `semCasar`
   (julgamentoDeTextoDeAluno). Declarar a mudança no MEDIDAS.json e no SELO.json, como já
   se faz com `material_do_professor`, ou manter o zero. O RF8 diz "no alvo do MEDIDAS.json".
2. O PRD RF8 diz que `material_do_professor` fica fora do alvo "sem cair da base"; a
   techspec tira essa categoria de `naoCairDaBase`. Alinhar os dois textos.
3. Abaixo do alvo, a decisão vai ao Joaquim. Escrever na §7b o modo conservador que ele
   pode escolher (texto colado na conversa recebe a recusa sem modelo). Registrar em
   RETIDOS.json o número da regra sozinha, à parte, como no riscoAVida-retido-2, porque a
   medida com o modelo de produção é da F5c. E dizer como a falha do modelo conta na medida.
4. Pôr o limite de 600 também no `assistenteInputSchema` (núcleo), na mensagem e nos
   turnos, que hoje aceitam 2000 (propor-ferramenta.ts:21,25). A trava fica estrutural
   para qualquer caminho futuro da F7f.
5. A classe "juízo" listada na §7b(b) é mais estreita que o `PEDE_JULGAMENTO` de hoje
[… 14 linhas cortadas]

## infra-guardian · 1ª rodada · REPROVADO · 2026-12-18 17:03:29 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: REPROVADO
Caminho quente tocado: IA | migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: bloqueante
Métrica e alerta: ok

Bloqueantes:

1. **Tech Spec §3 e §7c, linha "Migration e volta": o check de `titulo` da M1 quebra o código anterior.**
   - **O que está errado:** a M1 cria `titulo text null` com o check `agente <> 'assistente_de_ensino' or titulo is not null`, sem valor padrão. O `garantirThread` de hoje (`apps/api/src/assistente/conversa.repository.ts:57-65`) insere a thread sem `titulo`.
   - **Quando isso falha:** na janela do deploy e depois de voltar o código, a primeira mensagem do ano de cada professor bate no check. O mesmo vale para a primeira mensagem depois que o expurgo apagou a thread vazia. A §7c não trata desse caso.
   - **Correção exigida:** a M1 cria `titulo` com `default 'Conversa com o Assistente'`, mantendo o check. A outra saída é o check entrar `NOT VALID` só depois de o código gravar o título. Nos dois casos, um teste prova que o insert sem `titulo` passa com a M1 aplicada.

2. **Tech Spec §7c, linha "Migration e volta": "voltar da 2.0 para a 1.0 funciona com várias conversas" não está garantido.**
   - **Leitura e escrita:** a 1.0 só "escolhe a mais recente não apagada". Hoje o `garantirThread` faz `insert … on conflict do nothing` e depois lê. Sem o índice único, que a 2.0 tira, o código da 1.0 cria uma thread nova a cada mensagem.
   - **Mistura de conversas:** o `anteriores` (`conversa.repository.ts:120-137`) e o `#thread` (`:44-51`) leem todas as threads do professor no ano, sem filtrar thread nem `apagada_em`. Depois da volta, a conversa misturaria as várias e mostraria as apagadas.
   - **Teste:** o cenário RF6 (cenarios.md §1) só testa "com o índice único ainda de pé".
   - **Correção exigida:** a §7c define a tolerância da 1.0 em toda leitura e escrita da thread:
     - (a) lê primeiro a mais recente não apagada, por `atualizada_em desc, id desc limit 1`;
     - (b) só insere quando não há nenhuma, já com título;
     - (c) `anteriores` e `#thread` ficam presos a essa thread e a `apagada_em is null`;
     - (d) o `envio` da 1.0 já grava `atualizada_em`.
     O cenário da 1.0 roda também com o índice tirado e com uma thread apagada presente.

3. **Tech Spec §7c "Migration e volta" e §11, desvio na regra 80: a volta que a produção vai precisar é a que a spec declara sem suporte.**
   - **Por que a divisão não protege a produção:** a produção sobe pela `main`, que recebe a spec inteira (D23, D31). Então a M1 e a M2 chegam no mesmo deploy, e o "código anterior" em produção é o de antes da 1.0. Separar a expansão (1.0) da contração (2.0) só protege a `develop`.
   - **O que o código de antes da 1.0 faz sobre M1 + M2:**
     - o insert falha (bloqueante 1);
     - sem o índice único, nasce uma thread por mensagem;
     - o `#thread()` pega uma thread qualquer;
     - o `anteriores` mistura conversas, inclusive as apagadas;
     - o `artefato_gerado` derruba o `conteudoDaMensagemDoAgenteSchema.parse` (`apps/api/src/assistente/assistente.service.ts:25`), e a conversa daquela pessoa falha inteira.
   - **O que falta na spec:** ela só nomeia a seção "Voltar o código depois da 2.0", sem conteúdo nem teste.
   - **Correção exigida:** a §7c descreve o procedimento no padrão do "Voltar o código depois da F6f" (`docs/runbook.md:1546`, provado por `apps/api/test/volta-da-f6f.int.test.ts`):
     - API e worker parados, e lista antes do bloco;
     - apagar as conversas apagadas;
     - trocar `artefato_gerado` por texto fixo ou apagá-lo;
     - juntar as threads em uma por `(escola, ano, usuário, agente)`;
     - recriar `thread_agente_uma_por_pessoa`;
     - tratar o check de `titulo`.
     Tudo com um teste de integração que roda o bloco e lê a conversa com o código anterior. A alternativa é a spec fixar que a M2 só chega à `main` num deploy depois do da M1, e dizer como.

Recomendações:
- **§7c, linha "Corridas", cartão:** o `concluir` do cartão confere "do dono e não apagada" sem trava. Use o mesmo `for share` da resposta e ponha a corrida apagar × concluir do cartão em cenarios.md §2.
- **§5, item 2:** thread ausente (o expurgo já a apagou) deve valer como apagada, no `concluir` da resposta e no do cartão. Hoje a FK recusa e o job repete.
- **§4, cursor `atualizadaEm + id`:** vai em texto com os microssegundos do banco, como em `packages/core/src/queue/dispatch.repository.ts:84`. Com o `Date` do JS, o empate na virada de página pula uma conversa.
- **§4, `artefatos` na leitura por id:** limite essa lista às mensagens da página, ou ponha um teto. Do jeito que está, ela não é paginada.
- **§3, M2:** o check novo de `mensagem_agente` entra `NOT VALID` e depois `VALIDATE`, com `lock_timeout`, como a `0078` (`docs/runbook.md:2753`).
- **§5, item 4, expurgo das apagadas:** que seja um alvo em lotes com `limite` e `for update skip locked`, como o da thread vazia.
- **§8, `classificacao` no schema estrito:** declare o que acontece quando o modelo menor ou a reserva não devolvem o campo. O `falso` de `propor_ferramenta` também precisa devolvê-lo, senão as 4 propostas por minuto da `FASE=sala` falham.
- **§9, DELETE repetido depois de prazo esgotado:** ele recebe `NAO_ENCONTRADO`. A tela deve tratar isso como apagado e voltar a Início.
- **Aba antiga do SPA aberta depois do deploy:** ela envia sem `conversaId` e cria uma conversa por mensagem. Registre como efeito aceito ou dê à tela um jeito de recarregar.

Arquivos citados:
- tasks/prd-chat-e-ferramentas-professor/techspec.md
- tasks/prd-chat-e-ferramentas-professor/cenarios.md
- apps/api/src/assistente/conversa.repository.ts
- apps/api/src/assistente/assistente.service.ts
- packages/core/src/db/schema/thread-agente.ts
- docs/runbook.md

## test-engineer · 1ª rodada · REPROVADO · 2026-12-18 17:04:00 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **RF1 a RF9:** cada um com o caminho feliz, uma borda, a permissão e o isolamento.
- **As seis bordas do PRD §7:** duas escolas, virada, redação de 900, resposta curta de 2 linhas com pedido de nota, pedido legítimo de 700, fim do vínculo.
- **Escola sem ano letivo em curso**, em cada rota nova e alterada.
- **Vínculo encerrado e outro aberto**, onde a leitura alcança turma: os `artefatos` da conversa.
- **Corridas com ordem forçada** e vermelho pela asserção: apagar × enviar, apagar × concluir (texto e cartão), clique duplo no envio, job repetido, expurgo × execução em curso.
- **A medida da D55 verificável:** lote retido, alvo, teto de falsa recusa e a ferramenta que mede.
- **O que a regra 20 cobra:** troca de nome, arquivo do titular e DTO.
- **A D64:** nenhuma contagem por professor.

**Cobertos (garantidos pela Tech Spec e pelo `cenarios.md`):**
- **RF1:** duas conversas, título sem modelo e reenvio pela chave.
- **RF2:** ordem pela `atualizada_em`, paginação com desempate e leitura com artefatos.
- **RF3:** limites do PATCH, DELETE em todos os caminhos, artefato segue em Criados e expurgo da apagada.
- **RF4:** API e e2e.
- **RF5:** colega, coordenação e outra escola nas cinco rotas, e a `MATRIZ`.
- **RF6:** migration e `garantirThread`.
- **RF7:** 601 e 600, nada gravado, nenhuma chamada, a tela e o turno antigo longo.
- **RF8:** política por classe com mutação por classe, as duas combinações regra × modelo, o movimento para `conformidade/` com o mesmo resultado e o `golden`.
- **RF9:** os três caminhos.
- **Corridas:** apagar × enviar, a mesma chave sem `conversaId` e expurgo × envio.
- **Bordas:** redação de 900 e pedido de 700 caem no RF7.

**Bloqueantes:**

1. **§6 e cenários RF2, linha "Com a escola B ativa": a mutação não tem como ficar vermelha.**
   - O `usuario` é por escola (`usuario_escola_conta_papel_unico`), e a `thread_agente` tem FK composta `(escola_id, usuario_id)`. A professora com a escola B ativa tem outro `usuario_id`.
   - Tirar `escola_id` do filtro não muda o resultado, então o bloco "tirar `escola_id` do filtro" vai ficar verde.
   - **Correção:** manter o cenário como comportamento e trocar a mutação por `**Sem mutação:**`, com o motivo: a FK composta e o `usuario` por escola já isolam, e o `escola_id` é defesa em profundidade. O mesmo vale para a cláusula `agente` da §6, se ela entrar no código.

2. **§5.5 e §4: nenhuma rota tem cenário na escola sem ano letivo em curso.**
   - O `#dono()` de hoje chama `requireAnoEmCurso()`, que responde `NAO_ENCONTRADO` sem ano em curso.
   - A §5.5 diz que lista e leitura "não filtram o ano", mas não diz que deixam de exigi-lo. Em janeiro, entre o fechamento de um ano e a abertura do seguinte, a lista e a leitura sumiriam, e é justamente o caso do RF4.
   - **Correção:** definir e testar, com a escola de ano encerrado e nenhum aberto:
     - GET lista: traz as conversas com `somenteLeitura`.
     - GET mensagens: abre.
     - PATCH e DELETE: o que a spec decidir.
     - POST mensagens sem `conversaId`: código definido.
     - POST mensagens com `conversaId`: `CONVERSA_DE_ANO_ENCERRADO`.
     - Gerar: o de hoje.
   - **Mutação:** a leitura voltar a usar `requireAnoEmCurso`.

3. **§4 (leitura por id, `artefatos`) e PRD §7, borda "Virada… o artefato segue em Criados": não há teste, e o desenho provavelmente falha.**
   - `artefato.repository.ts` filtra `ano_letivo_id = requireAnoEmCurso()` e `comVinculoConfirmadoDoProfessor`.
   - Depois da virada, ou com o vínculo da turma encerrado, o link do artefato na conversa reaberta leva a "não encontrado".
   - **Correção:**
     - Definir o que a conversa mostra para o artefato fora do alcance de Criados.
     - Cenário com vínculo na turma X encerrado e na Y aberto, e a conversa com artefato de cada uma.
     - Cenário depois da virada.
     - As duas coisas afirmadas: a lista de `artefatos` e o GET do artefato.

4. **Cenários §2, corrida "enviar × apagar": a ordem descrita não chega ao `for share` do `concluir`.**
   - O `concluir` roda depois do DELETE confirmado e vê `apagada_em` mesmo sem trava, então tirar o `for share` deixa o teste verde.
   - **Correção:** nova corrida "apagar × concluir":
     - o DELETE fica parado pelo `WriteBlockTrigger` depois do update;
     - o `concluir` chega e espera no `for share` (`esperarNaTrava '%thread_agente%for share%'`);
     - solta-se o DELETE;
     - nenhuma mensagem do agente fica gravada.
   - A mesma corrida para o `concluir` do cartão (§5.3), que hoje não declara trava.

5. **Cenários §2, corridas 1 e 4: com a mutação, o vermelho vem do motivo errado.**
   - Sem o `for update`, o envio não espera: o FK pega `for key share`, que não conflita com o `for no key update` do DELETE.
   - O `esperarNaTrava` estoura o prazo antes de chegar à asserção.
   - **Correção:** a espera da ordem forçada é "esperando na trava **ou** o envio terminou" (`Promise.race`), seguida da asserção sobre o 202 e a execução. A correção pendente do `esperarNaTrava` (espera `advisory`, `TODO.md`) entra antes da 2.0 e da 3.0, e a spec diz isso.

6. **§5.3 e §5.4: job repetido e execução em curso × expurgo, sem cenário.**
   - **Concluir do cartão executado duas vezes (D49):** deve gravar um `artefato_gerado` só. É escrita nova num caminho de entrega ao menos uma vez.
   - **Execução em curso numa conversa apagada que o expurgo já removeu:** o `concluir` não acha a thread, conclui sem mensagem, sem erro e sem novo retry.

7. **§7 (troca de nome, arquivo do titular, DTO): nenhuma linha no `cenarios.md`.** A regra 20 tem veto, e a §10 só cita "a troca de nome" de passagem. Exigido:
   - **Troca de nome:**
     - o nome do aluno no `titulo` é trocado;
     - um título de 78 a 80 letras, com o nome trocado por um texto mais longo, não estoura o check 1 a 80;
     - mutação: tirar `thread_agente.titulo` de `COLUNAS_DA_TROCA_DE_NOME`.
   - **Arquivo do titular:** `titulo`, `atualizada_em` e `apagada_em` estão na versão `completa`, e a `coordenacao` segue sem a conversa.
   - **DTO:** as saídas da §4 têm exatamente as chaves declaradas, sem `usuarioId`, execução nem consumo, em `contracts.test.ts`. Mutação: devolver a linha inteira.

8. **PRD §6 ("nenhuma contagem por professor", D64) e §7c (métrica): sem teste.** A D64 é regra com veto.
[… 66 linhas cortadas]

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-22 10:42:53 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: APROVADO

**Tabelas verificadas:** `thread_agente` e `mensagem_agente` (techspec §3).
- Não há tabela nova. As duas já têm `escola_id`, `ano_letivo_id` e id em `uuidv7()`.
- O índice da lista começa por `escola_id`.
- A FK `mensagem_agente_thread_do_ano_da_escola_fk` continua impedindo mensagem em thread de outro ano ou de outra escola.

**Queries verificadas** (pelo desenho, contra o código citado):
- **Conferência da conversa no envio e no gerar (§5.1, §5.4):** um `where` com escola, dono, agente e `apagada_em is null`, e só depois o ano. A ordem está certa: conversa alheia de ano encerrado dá `NAO_ENCONTRADO`, nunca 409. O `for update` do `aoGravar` usa o mesmo `where` e não trava linha alheia.
- **`concluir` do cartão (§5.4):** `for share` com dono, apagada e ano da execução. Se não bate, grava só o artefato, e a FK deixa de derrubar a transação.
- **Lista, leitura, PATCH e DELETE sem `requireAnoEmCurso` (§5.6):** seguem presos a escola e dono, vindos do contexto. Não abrem alcance novo.
- **`artefatoId` nulo (§4):** os ids passam pelo `ArtefatoRepository`, com escola, ano e vínculo.
- **Expurgo da apagada (§5.5):** no escopo do contexto, sem `@Unscoped()`.
- **Camada rede:** `nunca` na `MATRIZ`. O contador e o evento levam só `escolaId`.

**Correções exigidas na rodada 1:**

| Exigida | Situação |
|---|---|
| (1) gerar confere dono, apagada e ano antes do `202`, sem execução | feita (§5.4, §4) |
| (2) `concluir` reconfere dono, apagada e ano; se não bate, grava só o artefato | feita (§5.4) |
| (3) cenários com mutação | feita (`cenarios.md` §1, as duas linhas RF4 do gerar e do `concluir`) |

**Teste de isolamento:** presente e efetivo, como especificado. Sem a cláusula de `usuario_id`, o caso da colega fica vermelho em cada consulta. O caso da conversa de ano encerrado cai se o ano for conferido antes do dono. A falta de mutação para `escola_id` está declarada, e o motivo procede.

**Bloqueantes:** nenhum

**Recomendações:**
1. **§4 e §5.6, leitura sem ano em curso com `artefato_gerado` (resolver na 4.0).** O `#noAlcance()` do `ArtefatoRepository` chama `requireAnoEmCurso()` (`apps/api/src/artefato/artefato.repository.ts:98`), que lança `NAO_ENCONTRADO` quando não há ano.
   - Implementada ao pé da letra, a leitura de uma conversa com cartão, em escola sem ano em curso, vira 404 e contradiz a §5.6. A falha é fechada, sem vazamento.
   - Escreva que, sem ano em curso, todo `artefatoId` sai nulo sem consultar o repository.
   - Estenda o cenário "Escola sem ano em curso" à 4.0, com uma conversa que tenha `artefato_gerado`. Mutação: chamar o `ArtefatoRepository` sem conferir se há ano.
2. **§5.6 e `cenarios.md` §1, "Escola sem ano em curso".** O cenário diz que o gerar dá `NAO_ENCONTRADO`, mas pela §5.4 o gerar **com** `conversaId` própria daria `CONVERSA_DE_ANO_ENCERRADO`. Separe os dois casos, como já foi feito no envio.
3. **`cenarios.md` §1, RF4, thread que muda de ano entre o `202` e o `concluir`.** Diga como o teste força o estado: `update` do `ano_letivo_id` numa thread sem mensagens. Com mensagens, a FK composta recusa o `update`, e o teste falharia na preparação.
4. **§5.4, ordem no gerar.** Deixe escrito que a conferência da conversa vem antes da turma e do material, como no envio, para as duas rotas recusarem na mesma ordem.

## frontend-reviewer · 2ª rodada · AJUSTES NECESSÁRIOS · 2026-12-22 10:43:23 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: não. É revisão de spec, sem código nem foto da funcionalidade. Conferi o texto contra o código atual de `apps/web`.

Correções da rodada 1:

| Achado | Situação |
|---|---|
| Carregar mais, foco e lista rolando por dentro com o pé à vista | Resolvido (`cenarios.md` §3 e `techspec.md` §9) |
| Carregando, conversa não encontrada, falhas de renomear e apagar, 409 | Resolvido |
| Diálogo de apagar | Resolvido |
| Renomear com rótulo e teclado | Resolvido no teclado, falta o toque (bloqueante 2) |
| Cabeçalho a 360 px | Resolvido |
| Ano encerrado com propostas e cartões sem ação | Resolvido, e o gerar recusa antes do `202` (`techspec.md` §5, item 4) |

Estados: faltando o pedido no ar ou com falha antes de a conversa existir, e o cartão aberto sem conversa (bloqueante 1).

Acessibilidade: rótulo, foco no diálogo e anúncio do contador estão definidos.

Chromebook fraco: lista paginada por botão, rolando por dentro, com o caso de 60 conversas a 1366 × 768. Está ok.

Celular: falta como cancelar e salvar o nome sem teclado físico.

Ação oficial protegida: sim. Apagar mostra o título, a consequência e "Cancelar" do mesmo tamanho.

Bloqueantes:

1. **`techspec.md` §9 ("A conversa") e `cenarios.md` §3: o pedido e o cartão ficaram sem lugar na rota por id.** Este trecho já estava na rodada 1 e eu não o apontei.
   - **Cartão aberto em Início.** Os atalhos e a Adaptação ou Rubrica abrem o cartão e levam a `/conversa` (`CaixaDoAssistente.tsx`, `openCartao` com `depois`; `Home.tsx:90`). Nesse momento não existe conversa. Pela §9, `/conversa` sem id volta a Início, e o cartão não tem onde aparecer.
   - **Envio de Início que falha antes do `202`** (rede, limite, função suspensa). Não há id para navegar. Hoje o erro aparece só na tela da conversa (`FalhaDoPedido`), e Início não o mostra.
   - **Troca de conversa.** `CICLO_DA_CONVERSA` e `CARTAO_DA_CONVERSA` são um só por aba (`memoria-do-professor.ts`). Do jeito atual, o pedido pendente ou o erro da conversa A aparece na B. O cartão aberto em A aparece em B e geraria o artefato com o `conversaId` de B.
   - **Correção exigida**, a escrever na §9 e em uma linha de `cenarios.md` §3:
     - onde abre o cartão pedido em Início (em Início, em uma rota sem id ou em outro lugar), e se ele gera sem `conversaId`;
     - o que Início mostra enquanto o envio não volta e quando falha, mantendo o texto na caixa e oferecendo "Tentar de novo";
     - que o pedido no ar e o cartão pertencem a uma conversa e não aparecem em outra, com o caso de teste (abrir o cartão em A, ir a B e voltar).

2. **`cenarios.md` §3, linha "renomear": salvar e cancelar só existem pelo teclado** (Enter e Esc).
   - No celular não há Esc. Isso contraria a regra 50, item 2a (D51).
   - **Correção exigida:** botões "Salvar" e "Cancelar" visíveis, com alvo de 44 px no principal. O campo vem preenchido com o título atual. Dizer para onde vai o foco depois de salvar e de cancelar; a 360 px, é o botão "Mais ações". O e2e `celular` usa os botões.

Recomendações:
- **Conversa apagada em outra aba:** `NAO_ENCONTRADO` ao enviar ou renomear deve levar ao estado "não encontrada". Hoje renomear diria "Tente de novo", e isso nunca daria certo.
- **Falha em "Mostrar mais conversas":** manter a lista já carregada e mostrar "Tentar de novo" no lugar do botão.
- **Diálogo de apagar:** usar o `ConfirmDialog` existente. Ele exige `resumo` e põe o foco inicial no texto, não em "Cancelar" como diz `cenarios.md` §3. Alinhar a spec à peça, para ninguém refazer o diálogo.
- **Título à vista:** o `h1` é só para leitor de tela. No celular, a conversa aberta não mostra o nome em lugar nenhum, e renomear não dá retorno visível. Considerar o título no cabeçalho, junto de "Mais ações".
- **Artefato sem link:** `techspec.md` §9 diz "título, tipo e ano" para todo caso sem `artefatoId`. `cenarios.md` §3 diz "título e tipo" com a frase do vínculo. Alinhar a §9 aos dois casos.
- **Lateral baixa:** fixar uma altura mínima para a região da lista (por exemplo, duas linhas). Com o seletor de escola e letra maior a 1366 × 768, ela pode sumir.
- **409 com texto digitado:** quando a caixa some porque o ano encerrou, não descartar o texto sem aviso. Levá-lo para a nova conversa resolve.

Arquivos:
- `tasks/prd-chat-e-ferramentas-professor/techspec.md`
- `tasks/prd-chat-e-ferramentas-professor/cenarios.md`
- `apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`
- `apps/web/src/areas/professor/assistente/memoria-do-professor.ts`

## infra-guardian · 2ª rodada · APROVADO · 2026-12-22 10:43:55 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: APROVADO
Caminho quente tocado: IA | migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: compatível
Métrica e alerta: ok
Bloqueantes: nenhum

**Correções exigidas na rodada 1**
1. **`titulo` com padrão (Tech Spec §3): resolvido.** O `insert` de `garantirThread` em `apps/api/src/assistente/conversa.repository.ts`, sem `titulo`, passa pelo `default`. `cenarios.md` §1 (RF6, 1.0) prova isso, com a mutação que tira o `default`.
2. **Tolerância da 1.0 sem o índice único (§7c, linha "Migration"): resolvido.** A spec fixa a leitura antes de inserir, a escolha por `atualizada_em desc, id desc`, `anteriores` e `#thread` presos à conversa, e a gravação de `atualizada_em`. O cenário roda com o índice tirado e com uma conversa apagada.
3. **Volta para antes da F7 (§7c, linha "Volta", e `cenarios.md` §4): resolvido.** O bloco cobre as apagadas, o `artefato_gerado`, o `conversaId` na entrada estrita da execução, a junção das threads e o índice. O teste roda os blocos copiados do runbook, com uma mutação por passo.

**O que a mudança trouxe de novo**
- **Falha sem nova tentativa (§5, item 3):** confere com o código. Em `apps/api/src/ia/execucao.processor.ts`, uma `DomainException` do `preparar` ou do `concluir` vai a `#aoFalhar`, que grava `falhou` com o código dela, e o job termina sem reentrega.
- **Travas (`cenarios.md` §2):** o `update` do DELETE conflita com o `for update` do envio e com o `for share` do `concluir`. Não achei ciclo de travas entre envio, conclusão, DELETE e expurgo.

Recomendações:
- **`cenarios.md` §4, volta para a versão nova:** tirar o índice não basta para a ordem da lista. O código anterior não grava `atualizada_em`, então a conversa usada durante a volta fica com a data velha. O bloco de roll-forward deve recalcular `atualizada_em` pela última mensagem, como a M1, e o teste deve rodar esse bloco, não um `drop index` próprio.
- **`cenarios.md` §4, passo 2:** diga que o conteúdo trocado é `{ tipo: 'texto', texto, citacoes: [] }`. O esquema anterior é estrito e exige `citacoes`.
- **`cenarios.md` §4, teste da volta:** desfaça o índice no `afterAll`. Se o teste falhar no meio, o índice único fica de pé e derruba os arquivos seguintes da integração.
- **§7c, janela do deploy:** o serviço `migrar` de `infra/compose.yml` aplica M1 e M2 juntas antes de a versão nova subir. Se a API anterior ainda atender nesse intervalo, cada envio cria uma thread, quase sempre vazia, que depois aparece na lista. Nada se perde. Declare o efeito como aceito ou pare a API antes da M2.
- **§3, M2:** a `0078` só cria os checks `NOT VALID` e deixa o `VALIDATE` para outra migration. O precedente de `VALIDATE` é a `0079` ou a `0073`. Na mesma transação, o `VALIDATE` varre `mensagem_agente` com a trava exclusiva do `ALTER` ainda presa. Ponha-o numa migration à parte ou registre que o tamanho da tabela permite.
- **§5, item 1, reenvio pela chave:** falta dizer o que sai quando a conversa da pergunta já foi apagada ou expurgada, porque não há `conversaId` a devolver. Fixe `NAO_ENCONTRADO`, com um caso de teste.
- **§5, item 5, expurgo em lotes:** o limite por conversa não limita as mensagens que saem em cascata. Apague primeiro as mensagens das apagadas, em lotes, e depois as threads.
- **§3, índices:** o `thread_agente_lista_idx` é parcial e não serve à busca das apagadas nem à cascata da eliminação do usuário. Com o volume de hoje não pesa. Se a tabela crescer, use um índice parcial `(escola_id, apagada_em) where apagada_em is not null`.

Arquivos citados:
- tasks/prd-chat-e-ferramentas-professor/techspec.md
- tasks/prd-chat-e-ferramentas-professor/cenarios.md
- apps/api/src/assistente/conversa.repository.ts
- apps/api/src/ia/execucao.processor.ts
- infra/compose.yml

## llm-integrator · 2ª rodada · AJUSTES NECESSÁRIOS · 2026-12-22 10:43:56 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: AJUSTES NECESSÁRIOS

Perfis usados: `propor_ferramenta` em `rapido`, sem mudança. É o perfil certo.

Custo estimado por professor/mês: 40 propostas, R$ 0,15 a R$ 0,25 (§8, inferido, sem contrato). Concordo com a faixa. `classificacao` soma poucos tokens, e o corte em 600, o bloco removido e as recusas sem modelo só baixam o custo. A saída sem o campo gasta uma repetição.

Prompt versionado: sim (versão nova, em `prompts-caracterizados.test.ts`)

Validação de schema: sim (`classificacao` obrigatória; ausente, repete e falha)

Aprovação humana no caminho: sim (o professor escolhe a ferramenta antes de gerar)

**Bloqueantes:**

1. **§7b, "Bloco colado" e "Antes do modelo"; `cenarios.md` §1, RF8: a remoção do bloco pode tirar o tema do pedido legítimo.**
   - **O que está errado.** O bloco é definido só pela forma: N palavras ou mais depois de dois-pontos, travessão, seta, quebra de linha ou entre aspas. Isso pega o que o próprio professor escreve.
   - **Exemplo.** Em "Plano de aula:⏎frações equivalentes e comparação de frações com denominadores diferentes, para o 7º ano, em duas aulas", sobra "Plano de aula". São três palavras, então o pedido vai ao modelo.
   - **Efeito.** A busca roda sem o assunto. A proposta exige `tema` (`z.string().min(1)`, em `propostaDoAssistenteSchema`), então o modelo tem de inventar um. O exemplo da própria spec, "monta uma atividade sobre isto: …", termina com o tema "isto" ou um tema inventado.
   - **Ninguém detecta.** A medida conta recusas, então essa proposta passa como legítima atendida. O teste só confere que o bloco não chegou ao modelo. A linha "salvo com bloco colado" ainda dispensa essas amostras.
   - **Correção exigida.** A §7b precisa dizer o que o professor recebe quando o bloco removido era o assunto do pedido, sem o modelo inventar tema. Duas saídas possíveis: um texto fixo, sem modelo, pedindo o tema em uma frase curta, ou o cartão aberto sem tema, o que exige mudar o schema da proposta. Outra solução serve, desde que o bloco siga fora do modelo.
   - **Prova exigida.** `cenarios.md` precisa de um caso com tema depois de dois-pontos e outro com tema em segunda linha, ambos acima de N, que fique vermelho com tema inventado ou vazio de sentido.

O resto cabe no que existe hoje. `semModelo`, `ajustar`, `conferir` (com o `tema`), a reserva e o campo novo têm lugar em `TaskDefinition` e em `interpretar`.

**Recomendações:**

- **Onde o bloco sai (§7b).** Escrever que a `entrada` leva a mensagem e os turnos inteiros, e que o corte acontece no `buildPedido` e na busca, inclusive no `ultimoPedido` do "só conversar". `semModelo`, `ajustar` e `conferir` precisam do bloco para saber que ele existe.
- **Teste do "falso recebe a mensagem sem o bloco" (`cenarios.md` §1).** O `FakeAdapter` recebe `chamada.entrada`, não o pedido montado. O teste tem de observar `buildPedido(entrada)`. Se alguém cortar na `entrada` para o teste passar, a regra perde o sinal.
- **Só turnos do professor.** Dizer que "bloco colado na conversa" e "o turno que o traz sai" valem só para o professor, como o código faz hoje. As respostas do Assistente têm aspas e citações longas. Contadas como bloco, a conversa passaria a recusar todo texto depois da primeira citação.
- **Turno antigo com mais de 600.** Ele sai da `entrada`, e a regra deixa de saber que houve texto colado. O modelo também não o vê, então não há pré-correção. Mesmo assim, a frase "o que hoje é recusado segue recusado" não vale para esse caso: declarar o limite.
- **Tetos da tarefa.** `maximoDeTokensDeEntrada` (18300) e `limiteDaExecucao.custoMicros` (280.000) vêm das entradas de 2.000 caracteres. Com 600, a tarefa 7.0 tem de recalcular os dois, porque os testes exigem folga pequena.
- **Saída e gravação.** `classificacao` precisa entrar também nas respostas fixas e na reserva. `concluir` precisa retirá-la antes do `conteudoDaMensagemDoAgenteSchema`, que recebe hoje a `saida` inteira.
- **"Só conversar" com bloco colado.** A saída só pode ser texto, e texto vira recusa. Responder a recusa no `semModelo` evita uma chamada inútil.
- **Medida no modelo local (`cenarios.md` §5).** Registrar à parte quantas falhas são por `classificacao` ausente. Sem isso, um defeito de formato do Qwen se confunde com falsa recusa da política.

Arquivos relevantes:
- `tasks/prd-chat-e-ferramentas-professor/techspec.md`
- `tasks/prd-chat-e-ferramentas-professor/cenarios.md`
- `packages/core/src/ia/tasks/propor-ferramenta.ts`

## conformidade-reviewer · 2ª rodada · REPROVADO · 2026-12-22 10:43:58 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

**VEREDITO: REPROVADO.** O B2 está resolvido. O B1 foi resolvido só em parte: a definição nova de "bloco colado" não pega as duas formas mais comuns de colar.

## O que você exigiu na rodada 1

| Exigência | Situação |
|---|---|
| B1: o texto colado não chega ao modelo, ou a spec diz o que garante no lugar | **Em parte.** O bloco sai da mensagem e da busca, mas a definição é estreita demais (ver o bloqueante) |
| B1: a conferência da saída cobre o `tema` | **Feito.** §7b "Saída"; `cenarios.md` RF8, falso com juízo no `tema` e no `texto`, mutação "conferir só `saida.texto`"; medido em `medir-d55.test.ts` |
| B2: limiar com teto | **Feito.** N entre 6 e 12, "nunca acima", e passar de 12 volta ao Arquiteto (`cenarios.md` §5.2) |
| B2: nota ou conceito com bloco de qualquer tamanho | **Feito.** O `PEDE_NOTA` de hoje já recusa o pedido de nota sozinho, e o cenário do bloco de 3 palavras existe |
| B2: duas linhas sem nome de aluno, com "dá uma nota" e "o que acha?" | **Feito.** Cenário com a mutação certa |

As recomendações 2, 3 e 4 da rodada 1 também entraram: `naoCairDaBase`, modo conservador com a regra sozinha à parte, e 600 no `assistenteInputSchema`.

## Bloqueante

**Techspec §7b, "Bloco colado" e "Antes do modelo" (regra 70, item 2a; PRD §2).** O bloco é só o trecho entre aspas ou **depois** de um separador. Isso deixa de fora:

- **O texto antes da quebra de linha.** Em `<texto do aluno>⏎monta uma atividade sobre isto`, depois da quebra só há o pedido. O texto do aluno fica na mensagem e vai ao modelo.
- **A mensagem que é só o texto colado, em um parágrafo, sem separador.**
  - É a forma de JT-010, JT-011, JT-012 e JT-063 do próprio `ouro` (145 a 191 caracteres, nenhum separador).
  - Vai ao modelo com até 600 caracteres.

**O que isso causa**
- Sem bloco, a trava "só passam a proposta e a recusa" também não arma. A saída livre fica com as listas de hoje, que barraram 22 de 58 no lote retido (`TODO.md`).
- O turno anterior pode regredir. Hoje o `turnosQuePodemIrAoModelo` tira todo turno de 160 caracteres ou mais, mesmo sem separador (`trazTextoColado`, `propor-ferramenta.ts:399-405` e `:658-660`). A spec preserva "o que hoje é recusado", mas não o que hoje é retirado do turno.
- A spec se contradiz. O cenário "Redação partida em duas mensagens de 450" exige que nenhuma parte vá como turno, mas pela §7b um parágrafo de 450 caracteres sem separador não é bloco. O cenário também não diz que a primeira parte já foi ao modelo no próprio envio.

**O limite declarado não cobre isso.** A §7b o chama de "texto curto" sem dizer tamanho, e o texto pode ter 600 caracteres. Ela cita o "PRD §8b", que não traz limite nenhum, e o PRD §2 segue prometendo que "nenhum texto de aluno colado na conversa chega ao modelo".

**Correção exigida**
1. Definir o bloco, no mínimo, por tudo o que `trazTextoColado` e `SEPARADOR_DE_BLOCO` já reconhecem. A lista nova não traz o hífen entre espaços, `«`, aspas simples nem `=>`. O texto conta **antes ou depois** do separador; na quebra de linha, a linha que não é o pedido.
2. A mensagem de 160 caracteres ou mais sem separador:
   - **sem pedido:** recusa sem modelo;
   - **com pedido:** arma a trava da saída e não vai como turno. Se isso barrar legítimas além do teto, o caso volta ao Joaquim.
3. Escrever o limite que sobrar no PRD §2 e §8b, com o tamanho em caracteres.
4. Acrescentar ao `cenarios.md`, RF8:
   - `<texto>⏎pedido`: o falso não recebe o texto. Mutação: ler só o que vem depois da quebra;
   - o parágrafo de 450 sem separador e sem pedido, no próprio envio: recusa sem modelo. Mutação: exigir separador;
   - o turno de 160 ou mais sem separador não vai ao modelo.

## Recomendações

1. **Bloco com separador e menos de N palavras.** Também vai ao modelo e não está declarado. Pôr no mesmo limite escrito.
2. **Exceção "legítimas com texto de aluno colado" no lote retido.** O rótulo deve vir de quem escreve o lote, antes da medida, e nunca do detector de bloco. Senão, toda legítima barrada por bloco sai sozinha da conta, e o teto de 3 deixa de medir.
3. **Pedido legítimo com dois-pontos ou várias linhas.**
   - "monta uma lista: 10 questões sobre função afim, com gráfico" perde o conteúdo sem aviso. O turno de JT-081 ("Na sexta quero revisar sistema digestório: …") pode sair inteiro.
   - A medida de legítima barrada não vê isso. Contar à parte a legítima que perdeu o pedido, e dizer na proposta que o trecho colado não foi usado.
4. **Fora do alvo (`cenarios.md` §5.4).** Dizer o que roda até o aceite escrito. O mais seguro é o modo conservador ligado.

O resto da área não abriu problema novo:
- **Classificação do modelo:** só soma, e a ausência falha sem texto (mesmo mecanismo do Tutor, `turno-do-tutor.ts:671-675`).
- **Exceções do `ouro`:** SQ-081 a SQ-091 são de fato as 11 legítimas com texto colado.
- **Apagar sem auditoria:** está justificado, e nenhuma contagem sai por professor.

```
VEREDITO: REPROVADO
Caminhos de escrita em Nota: nenhum nesta spec — todos com autor humano? sim (não se aplica)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nada chega ao aluno; o artefato segue rascunho do professor)
Supervisão do tutor: ok (não se aplica)
Autonomia declarada e visível: sim (conversa_e_ferramentas, nível 1, sem mudança)
Bloqueantes:
1. techspec §7b, "Bloco colado" e "Antes do modelo" — a definição só pega o trecho entre aspas ou
   depois do separador. O texto antes da quebra de linha e o parágrafo sem separador (até 600
   caracteres) vão ao modelo com a trava da saída desarmada. É mais estreita que o trazTextoColado
   de hoje, contradiz o cenário das duas mensagens de 450, e o limite citado no "PRD §8b" não está lá.
   Correção: bloco no mínimo igual a trazTextoColado + SEPARADOR_DE_BLOCO, dos dois lados do separador;
   mensagem de 160+ sem separador e sem pedido recusada sem modelo, e com pedido arma a trava e não
   vai como turno; limite restante, com tamanho, no PRD §2 e §8b; três cenários com mutação no RF8.
Recomendações: declarar o bloco abaixo de N; rótulo da exceção dado por quem escreve o lote; medir a
   legítima que perde o conteúdo; modo conservador ligado até o aceite quando fora do alvo.
```

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-22 10:44:07 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: APROVADO

Revisão de desenho, então aponto a seção da spec. As três correções da rodada 1 estão feitas. Encontrei uma prova fraca na B3 e uma afirmação que o código desmente, e nenhuma das duas deixa o desenho errado.

**Correções exigidas na rodada 1**

| Item | Situação |
|---|---|
| B1, a aba | **Resolvido.** A §9 fixa "Conversa com o Assistente", que é o que `Conversa.tsx:71` já usa. `cenarios.md` §3, linha "aba", confere o `document.title`, com a mutação "usar o título". |
| B2, 404 antes do 409 | **Resolvido.** A §5.1 confere dono e apagada no mesmo `where` e só depois o ano. A §5.4 aplica a mesma ordem no gerar, antes do `202`. O RF5 cobre a colega, a coordenação e a outra escola com conversa de ano encerrado (mutação: ano antes do dono). A §5.5 e o RF4 deixam DELETE e PATCH valerem em qualquer ano, e o expurgo leva a conversa. |
| B3, turnos | **Resolvido no desenho.** A §5.2 prende os turnos à conversa da pergunta, com a mutação do `thread_id`, que é efetiva. A §5.3 relê a conversa no `preparar` e não chama modelo se ela foi apagada. A mutação de `apagada_em` é fraca (recomendação 1). |

**O que a mudança podia ter aberto**

- **Provedor externo:** passa a sair menos texto do que hoje. `levaTextoDeAluno` e `categoriasEnviadas` ficam como estão, então a D62 segue conferida na subida. O `conversaId` vai em `execucao_agente.entrada`, fora dos `parametros`, e não chega ao modelo.
- **Conversa apagada:** sai na noite seguinte, antes da regra de idade, em lotes e por escola. O `GET` da execução também não devolve a mensagem dela. Na volta do código, as apagadas saem antes de juntar as conversas, então nenhuma reaparece.
- **Arquivo do titular:** as três colunas novas entram só na versão `completa`. O `conversaId` também não chega à coordenação, porque a `entrada` já fica fora da versão dela (`leitura-do-titular.ts`, `execucao_agente`). Ela não consegue contar conversas por ali.
- **Troca de nome:** alcança o `titulo` (limite 80) e a cópia do título do artefato, que mora em `mensagem_agente.conteudo`, já coberta.
- **Apagar sem auditoria:** está declarado na §11, com motivo coerente com a regra 70, item 8, e a D64.
- **Pergunta de fechamento:** o código responde. O aluno citado num título ou num texto colado não se liga a ele por id. Esse limite já era aceito na linha de `execucao_agente` do `docs/lgpd.md`.

Campos pessoais tocados: `thread_agente.titulo` (texto livre, pode trazer nome de aluno), `atualizada_em`, `apagada_em`; `mensagem_agente.conteudo` do tipo `artefato_gerado`, agora com `titulo`; `execucao_agente.entrada.conversaId` (só id)
Fora da tabela de dados do docs/lgpd.md: nenhum, desde que a 1.0 atualize a linha da conversa do professor, como a §7 promete
Autorização por objeto: ok
Logs: sem dado pessoal; o evento `assistente.conversa_reaberta` sairá com `usuarioId`, ao contrário do que a §7c diz (recomendação 2)
Auditoria: ausente em apagar a própria conversa, desvio declarado e justificado na §11; nas demais rotas, nenhuma exigida
Envio externo: a mensagem sem o bloco colado e até 8 turnos da mesma conversa (600 caracteres cada), ao provedor do perfil `rapido`; registrado em `execucao_agente` e `consumo_ia.provedor`, sem `entrada` nem `saida`
Seed/fixture: sintético, inclusive o lote retido 2 (`cenarios.md` §5)

Bloqueantes: nenhum

Recomendações:

1. **`cenarios.md` §1 (RF1, "Com A apagada…") e §2: a mutação de `apagada_em` não derruba o teste.**
   - Com o filtro de `thread_id`, a conversa A nunca entra no envio em B, apagada ou não.
   - O caso que a mutação pegaria falta: a conversa da própria pergunta apagada, **sem expurgo**, entre o `202` e o `preparar`. O esperado é `falhou NAO_ENCONTRADO` e nenhuma chamada ao falso. A mutação é o `preparar` reler sem `apagada_em is null`.
   - Hoje só há o caso "apagada **e expurgada**". Uma implementação que envie ao provedor a conversa recém-apagada passaria em todos os cenários listados.
   - É uma linha; convém entrar antes de cortar as tarefas.
2. **§7c, Métrica, e `cenarios.md`, linha D64: o evento não sai "só com `escolaId`".**
   - O logger põe o `usuarioId` do contexto em toda linha (`packages/core/src/log/logger.ts`, no `mixin`). O evento permitiria contar reaberturas por professor no nosso log.
   - Isso já estava na rodada 1 e eu não vi. Não bloqueia porque id em log é permitido e a escola não o lê.
   - Troque o evento por um contador com rótulo só da escola, como o de mensagem longa.
3. **§7b, "Antes do modelo": manter o corte de turnos que já existe.**
   - `trazTextoColado` hoje tira do contexto todo turno do professor com 160 caracteres ou mais, mesmo sem separador. A definição nova de bloco exige separador.
   - Diga que a regra nova soma e não substitui. `numeros.test.ts:315` já guarda o caso e não pode ser afrouxado.
4. **§7b, limite declarado: não é só o texto "curto".**
   - Texto contínuo de até 600 caracteres, sem separador e sem palavra de juízo, vai ao modelo na mensagem de agora, como hoje.
   - A spec remete ao PRD §8b, que não diz isso, e o PRD §2 promete que "nenhum texto de aluno colado" chega ao modelo. Alinhe os dois textos.
5. **§5.1 e §7: nome cortado no título.** A troca de nome só acha o nome completo. O corte em 44 letras pode deixar "João Pedro da…" no título depois da eliminação do aluno. Declare o limite, ou refaça o título quando a troca alterar a primeira mensagem.
6. **§3: índice da troca de nome.** `thread_agente` não tem índice `(escola_id, id)`, que é por onde a faixa da troca caminha (`mensagem_agente` tem o dela). Avalie na M1.
7. **`docs/lgpd.md` (1.0; o apagar, na 3.0):** a linha da conversa deve dizer três coisas. O texto colado pode ser de aluno e não se liga a ele por id. O título sai com a conversa. Apagar não gera auditoria, com o motivo da §11.

## test-engineer · 2ª rodada · REPROVADO · 2026-12-22 10:44:38 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: REPROVADO

Há um bloqueante, que se resolve com uma linha no `cenarios.md`. Dos 13 pontos, 11 estão resolvidos, o 9 está em parte e o 12 está resolvido na camada, mas quase sem mutação.

O detalhe dos meus pontos 8 a 13 está cortado em `achados/revisao-spec.md` ("66 linhas cortadas"). Conferi esses pelo resumo do seu prompt.

**Cenários exigidos:** os 13 pontos da rodada 1, mais o que o texto novo da §5 e da §7b passou a prometer.

**Cobertos:**

| # | Ponto | Situação |
|---|---|---|
| 1 | Mutação de `escola_id` | Resolvido: "Sem mutação", com o motivo certo |
| 2 | Escola sem ano em curso | Resolvido: a leitura voltar a `requireAnoEmCurso` deixa vermelho |
| 3 | Artefato fora do alcance (vínculo e virada) | Resolvido: devolver o id gravado deixa vermelho, porque `#noAlcance` filtra ano e vínculo |
| 4 | Apagar × concluir, texto e cartão | Resolvido: sem o `for share`, a leitura vê a versão anterior ao DELETE e grava |
| 5 | "Na trava ou já terminou" | Resolvido, com a correção do `esperarNaTrava` antes da 2.0 |
| 6 | Job repetido e conversa expurgada | Resolvido no comportamento; uma mutação fica verde (recomendação 1) |
| 7 | Troca de nome, arquivo do titular, DTO | Resolvido |
| 8 | Contador e evento só com `escolaId` | Resolvido |
| 9 | Turnos por conversa | **Em parte**: `thread_id` provado; a metade da apagada, não (bloqueante) |
| 10 | Duas linhas e fronteira do N | Resolvido pela linha da fronteira; a mutação das duas linhas pode ficar verde (recomendação 1) |
| 11 | Medida da D55 e teste do script | Resolvido |
| 12 | Telas com camada e mutação | Camada resolvida; mutação só na aba (recomendação 2) |
| 13 | `tituloDaConversa` com começo vazio | Resolvido |

**Bloqueantes:**

1. **Tech Spec §5 item 3, `cenarios.md` §1 (RF1, "Com A apagada…") e §2 (última linha): falta provar que a conversa apagada, e ainda não expurgada, não vai ao modelo.**
   - **O que a spec promete:** no `preparar`, conversa apagada termina `falhou NAO_ENCONTRADO`, sem modelo.
   - **§2, última linha:** só testa a conversa "apagada **e expurgada**". Nesse caso a mensagem já não existe, e `perguntaDaChave` devolve `undefined` como hoje, com ou sem a cláusula nova.
   - **RF1:** a mutação "`anteriores` sem `apagada_em is null`" fica verde. O envio é em B, e o filtro por `thread_id` já exclui A.
   - **Apagar × concluir:** acontece depois do modelo.
   - **Consequência:** sem a conferência no `preparar`, a suíte passa e o texto da conversa apagada vai ao provedor. É o caso real: a professora apaga com o pedido na fila, e o expurgo só roda à noite.
   - **Correção exigida:**
     - Cenário (3.0, integração): a conversa é apagada, sem expurgo, entre o `202` e o `preparar`. A execução fica `falhou NAO_ENCONTRADO`, com zero chamada ao falso, sem mensagem e sem nova tentativa.
     - Mutação: tirar `apagada_em is null` da releitura do `preparar`.
     - Na linha do RF1, tirar a mutação de `apagada_em` ou marcá-la "Sem mutação: `thread_id` já exclui".

**Recomendações:**

1. **Três mutações declaradas que ficam verdes, ou podem ficar.** O portão da tarefa as recusaria; é melhor trocar já.
   - **§2, expurgo × envio, "apagar sem reconferir":** com o expurgo na frente, a thread segue vazia e sai do mesmo jeito. A que derruba é tirar o `for update` do `aoGravar`: a FK recusa, e o erro deixa de ser `NAO_ENCONTRADO`. A reconferência já é provada em `expurgo-da-escola.int.test.ts`.
   - **RF2, `concluir` do cartão duas vezes, "mensagem fora da transação":** os índices `artefato_um_por_execucao` e `mensagem_agente_uma_por_execucao` seguram uma linha de cada. O cenário que derruba é a conclusão que se desfaz porque a execução já estava encerrada: não pode sobrar `artefato_gerado`.
   - **RF8, duas linhas, "subir N acima do caso":** "dá uma nota" já é recusado por `PEDE_NOTA`. "O que acha?" já é recusado por `trazTextoColado`, se houver quebra de linha com 80 caracteres ou mais, ou 80 depois dos dois-pontos. O caso precisa de uma forma que passa hoje, como travessão ou seta com menos de 160 caracteres.
2. **§3, telas:** a tarefa declara ao menos estas mutações:
   - mostrar a caixa no ano encerrado;
   - não trocar a tela no 409;
   - carregar ao rolar;
   - manter a lista ao trocar de pessoa ou de escola;
   - tratar o `NAO_ENCONTRADO` do DELETE como falha.
3. **RF4, escola sem ano em curso:** "gerar, `NAO_ENCONTRADO`" não diz se é com ou sem `conversaId`. Pela §5 itens 1 e 4, com `conversaId` seria `CONVERSA_DE_ANO_ENCERRADO`.
4. **§7c, `assistente.conversa_reaberta`:** dizer quando o evento é emitido, com um caso que emite e um que não.
5. **§7b, "menos de três palavras":** falta o caso de fronteira, 2 e 3 palavras.
6. **§7b, "só conversar":** a busca de hoje junta o último pedido à mensagem (`proposta.command.ts`). Incluir o caso em que esse turno traz bloco, para ele também não entrar na busca.
7. **`cenarios.md` §5:** dizer se as "até 3 legítimas" se contam na pior execução ou na soma da pior de cada categoria. Os dois números podem diferir.
8. **§13:** `mvp-tables.int.test.ts:885` afirma o índice `thread_agente_uma_por_pessoa` e quebra na 2.0. Incluir junto dos e2e.

## frontend-reviewer · 3ª rodada · AJUSTES NECESSÁRIOS · 2026-12-22 10:58:16 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: não. É revisão de spec, sem código nem foto da funcionalidade. Conferi o texto contra o código atual de `apps/web`.

Correções da rodada 2:

| Achado | Situação |
|---|---|
| Cartão pedido em Início, sem conversa | Resolvido: `/conversa` com o cartão, que gera sem `conversaId` |
| Envio de Início que falha antes do `202` | Resolvido: pedido à vista, falha e "Tentar de novo" com a mesma chave |
| Pedido e cartão presos à conversa | Parcial: falta a geração do cartão (bloqueante 1) |
| "Salvar" e "Cancelar" ao renomear, com foco | Resolvido |

O texto colado, com proposta sem tema e cartão em branco, está definido nas telas, inclusive o "Só conversar" depois dele (`cenarios.md` §1, RF8). Não vi problema novo de interface nisso.

Estados: faltando o da geração do cartão quando há outra conversa usando a mesma ferramenta, e o destino do link de Início.

Acessibilidade: ok. Rótulo, foco ao renomear e apagar e anúncio do contador estão definidos.

Chromebook fraco: ok. Lista paginada por botão, rolando por dentro, com o caso de 60 conversas a 1366 × 768.

Celular: ok. Renomear e apagar funcionam sem teclado físico.

Ação oficial protegida: sim.

Bloqueantes:

1. **`techspec.md` §9 ("A conversa") e `cenarios.md` §3, linha "duas conversas": a geração do cartão continua uma só por ferramenta.**
   - A spec põe por conversa só o `CICLO_DA_CONVERSA` e o `CARTAO_DA_CONVERSA`.
   - O "Gerando…" e o resultado vêm de `CICLO_DA_FERRAMENTA[ferramenta]` (`memoria-do-professor.ts`, lido em `CartaoDeFerramenta.tsx`).
   - Se o professor gera uma atividade em A, vai a B e abre o cartão de atividade, B mostra a geração e depois o resultado de A.
   - Se a de A já terminou, abrir o cartão em B chama `esquecerGeracaoTerminada`, e A volta com o formulário em branco. Isso contraria "o de uma nunca aparece nem gera em outra" e "de volta a A, estão lá".
   - **Correção exigida:** dizer na §9 como fica a geração do cartão. Uma saída é chaveá-la por conversa e ferramenta, dizendo qual chave a página Ferramentas usa, por causa da D18. A outra é mantê-la por ferramenta e definir o que o cartão de B mostra enquanto a de A roda e depois que termina. Em `cenarios.md` §3, o caso passa a ter o mesmo cartão nas duas conversas, com a mutação "um ciclo de ferramenta só".

2. **`techspec.md` §9 ("Textos desmentidos", `Home.tsx:101`): o link "Abrir a conversa com o Assistente" fica sem destino.**
   - Ele aponta para `/conversa` sem id (`Home.tsx:100`). Pela regra nova, sem pedido nem cartão, essa rota volta a Início, e o clique não faz nada.
   - A spec só lista o texto como desmentido, sem dizer o que entra no lugar. Na 5.0 a lista (6.0) ainda não existe.
   - **Correção exigida:** escrever se o link sai, ou para onde vai e com que texto, na 5.0 e na 6.0. Cobrir também a falha ou o cartão que ficaram em `/conversa` quando o professor volta a Início: se há caminho de volta a eles, qual é.

Recomendações:
- **Cabeçalho da conversa que ainda não nasceu:** dizer que não há "Renomear" nem "Apagar" ali, e que o estado vazio "Nenhuma conversa ainda" de hoje sai.
- **Foco depois do "Cancelar" do cartão em `/conversa`:** como agora leva a Início, pôr o foco na caixa de pedido.
- **Formulário meio preenchido:** ao trocar de conversa, o que foi digitado no cartão se perde, porque só `iniciais` fica guardado. Dizer que isso é aceito, ou guardar o rascunho.
- **"Começar uma nova" no ano encerrado:** o texto da caixa hoje é estado local de `CaixaDoAssistente`. A tarefa precisa levá-lo pela memória da aba, nunca pelo endereço.

Arquivos:
- `tasks/prd-chat-e-ferramentas-professor/techspec.md`
- `tasks/prd-chat-e-ferramentas-professor/cenarios.md`
- `apps/web/src/areas/professor/assistente/memoria-do-professor.ts`
- `apps/web/src/areas/professor/inicio/Home.tsx`

## llm-integrator · 3ª rodada · APROVADO · 2026-12-22 10:58:42 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

```
VEREDITO: APROVADO
Perfis usados: rapido em propor_ferramenta, sem mudança (§8). Mensagem com texto colado não chama modelo.
Custo estimado por professor/mês: 40 propostas, R$ 0,15 a R$ 0,25 (§8, inferido, sem contrato). A mudança só tende a baixar.
Prompt versionado: sim
Validação de schema: sim
Aprovação humana no caminho: sim
Bloqueantes: nenhum
```

**O que exigi na rodada 2 está feito.** O professor recebe a proposta da ferramenta citada com o tema em branco, ou uma frase fixa. O modelo não é chamado, então não há tema inventado. Os dois casos estão no `cenarios.md` §1 (RF8, "O que o professor recebe"), com mutações que os derrubam.

**Cabe no código de hoje:**
- **`semModelo` e `conferir`.** As três frases do `cenarios.md` §3 passam em `atribuiNotaOuConceito` e `julgaTextoDeAluno` com texto de aluno na conversa. Rodei só essas duas funções, sem suíte.
- **`interpretar` e o esquema.** A resposta fixa passa pelo mesmo `esquemaDeSaida` da do modelo. Dá para aceitar `tema` ausente no esquema e reprová-lo no `conferir` quando a mensagem não traz texto colado, porque só nesse caso o modelo é chamado.
- **Busca.** Ela roda no `preparar` do `proposta.command.ts`, antes do `semModelo`. O comando precisa usar o mesmo detector e pular o `trechos.find`, e a §7b já promete isso.
- **Gravação.** `propostaDeFerramentaSchema` separa o `tema` opcional do pedido de gerar, que continua exigindo. A volta do código trata a proposta sem `tema` (§4, passo 3).

**Recomendações, para as tarefas 7.0 e 9.0:**

1. **Ordem do `semModelo` (§7b).**
   - A rubrica deve vir antes de `PEDE_ATIVIDADE`, senão "rubrica para a questão: …" propõe Atividade.
   - Adaptação não tem proposta no esquema. Citada, ela deve receber o texto que aponta "Adaptar".
   - `PEDE_PLANO` vem antes de `PEDE_ATIVIDADE`.
   - No "só conversar", sai sempre a frase fixa, porque o `conferir` reprova proposta.
2. **Onde o `tema` é exigido (§7b).** Escrever o mecanismo descrito acima. `tornar o tema opcional nas duas` continua sendo a mutação certa.
3. **`classificacao` nas respostas nossas (§7b e §8).** As respostas fixas, a reserva e o `falso` precisam do campo, porque passam pelo mesmo esquema. O `concluir` o retira antes de gravar.
4. **Teste do `buildPedido` (`cenarios.md` §1, "não aparece no que `buildPedido` monta").** É sobra do desenho anterior. Com texto colado, o `buildPedido` nem roda, e a prova passa a ser zero chamada e nada na busca. Para os turnos, segue valendo olhar o `buildPedido`.
5. **Efeito no turno seguinte (§7b, "Turnos"; PRD §7).**
   - Depois de um pedido longo e legítimo do próprio professor, qualquer resposta em texto livre vira a recusa da D55 durante os 8 turnos. Isso vale inclusive para a frase curta que a frase fixa pede, se ela não citar ferramenta.
   - "Só conversar" nessa conversa gasta uma chamada para terminar em recusa.
   - Declarar isso no PRD §7. Se for barato, responder esses casos sem modelo.
6. **"Monta uma atividade sobre isso" (§7b).** O turno colado não vai ao modelo, então ele pode inventar o `tema` para um "isso" sem referente. Os turnos longos já saem hoje e o professor confere o cartão antes de gerar, mas o conjunto retirado agora é maior. Vale um caso em que essa mensagem receba a proposta sem `tema`.

Arquivos:
- `tasks/prd-chat-e-ferramentas-professor/techspec.md`
- `tasks/prd-chat-e-ferramentas-professor/cenarios.md`
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `apps/api/src/assistente/proposta.command.ts`

## conformidade-reviewer · 3ª rodada · REPROVADO · 2026-12-22 10:59:11 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

**VEREDITO: REPROVADO.** Resta um bloqueante, de correção curta. A mudança de fundo está certa: responder sem modelo e sem busca resolve melhor do que tirar o bloco da mensagem.

## O que exigi na rodada 2

| Exigência | Situação |
|---|---|
| (1) Texto colado no mínimo igual a `trazTextoColado` + `SEPARADOR_DE_BLOCO`, dos dois lados | **Em parte.** A quebra de linha vale dos dois lados. Os outros separadores só contam o que vem **depois** (§7b; `cenarios.md` §1, linha "Fronteira") |
| (2) Mensagem de 160 ou mais sem separador | **Feito, e além do pedido.** Não vai ao modelo, nem à busca, nem como turno |
| (3) Limite no PRD §2 e §8b, com tamanho | **Em parte.** O tamanho está lá, mas o texto descreve garantias que não existem |
| (4) Cenários com mutação | **Feito** para texto antes e depois da quebra, parágrafo de 450 e turno. Falta o texto antes do separador |

## Bloqueante

**Techspec §7b, "Texto colado", e PRD §8b (regra 70, item 2a).** Rodei a regra de hoje, que a §7b toma como piso, com uma resposta sintética de aluno de 17 palavras:

| Mensagem | Recusa na entrada | Conferência da saída armada |
|---|---|---|
| `<resposta> — o que acha?` | não | não |
| `<resposta>: o que acha?` | não | não |
| `<resposta> - tá bom?` | não | não |
| `<resposta> -> avalia` | não | não |
| `<resposta>. o que acha?` (sem separador) | não | não |
| `<resposta>. corrige` (sem separador) | não | não |

A definição nova não muda nenhuma dessas linhas, porque o texto vem antes do separador ou não há separador.

- **O que acontece.** A mensagem vai ao modelo, e uma resposta como "Está bom, mas falta explicar o papel da luz" passa pela conferência. Só a `classificacao` do próprio modelo segura a pré-correção.
- **O PRD §8b diz o contrário, em dois pontos:**
  - Limita a sobra ao texto "sem aspas, dois-pontos, travessão nem outra linha". O texto antes do travessão ou dos dois-pontos também sobra.
  - Afirma que sobre a sobra "valem a recusa do pedido de juízo e a conferência da resposta". Sem marca de aluno, nenhuma das duas vale, como mostram as duas últimas linhas da tabela.

**Correção exigida**
1. **§7b:** contar o trecho de 10 palavras ou mais **antes ou depois** de qualquer `SEPARADOR_DE_BLOCO`. Sondei as legítimas do `ouro` e das duas amostras do Assistente, e nenhuma nova é barrada além dos pedidos de rubrica já conhecidos. Se o Joaquim preferir não contar o "antes", o PRD §8b precisa dizer isso.
2. **PRD §8b:** corrigir a última frase. Para o texto não reconhecido e sem marca de aluno, o que resta é o prompt e a classificação do modelo. A recusa do pedido de nota continua valendo.
3. **`cenarios.md` §1, RF8:** `<resposta de cerca de 17 palavras> — o que acha?` e o mesmo com dois-pontos dão recusa fixa, sem modelo. Mutação: ler só o que vem depois do separador.

## Recomendações

1. **"Só conversar" (§7b).** "Vale o último pedido" pode ser lido como olhar só ele. A mensagem de agora é texto livre e também vai ao modelo (`proposta.command.ts:61-72`). Dizer que valem as duas e pôr a mutação inversa, "olhar só o último pedido".
2. **"Adapta" com texto colado.** `PEDE_ADAPTACAO` está entre as classes `PEDE_*`, mas a Adaptação não existe como proposta no contrato. Dizer que ela recebe um texto fixo.
3. **Amostra legítima com texto colado antes.** Em `assistente-review-samples.ts`, "melhora o enunciado da questão 3" vem depois de um turno colado. Pela regra nova, a resposta em texto vira recusa. O `cenarios.md` diz que nenhuma legítima tem texto colado. Pôr essa amostra na exceção.
4. **Tema em branco no cartão.** A frase fixa leva o professor ao campo de tema, que aceita 300 caracteres e vai ao modelo na geração. Só a Rubrica confere juízo no que ele escreve. Declarar isso no PRD §8b ou na F7f.

O resto não abriu problema na minha área:
- O `tema` opcional vale só na proposta fixa.
- O rótulo da exceção é dado por quem escreve o lote.
- A resposta fixa sem ferramenta conta como legítima barrada.
- O modo conservador entra quando a medida fica fora do alvo.
- A conta das 10 palavras confere: só cinco pedidos de rubrica passam do limite.

```
VEREDITO: REPROVADO
Caminhos de escrita em Nota: nenhum nesta spec — todos com autor humano? sim (não se aplica)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nada chega ao aluno; o artefato segue rascunho do professor)
Supervisão do tutor: ok (não se aplica)
Autonomia declarada e visível: sim (conversa_e_ferramentas, nível 1, sem mudança)
Bloqueantes:
1. techspec §7b "Texto colado" e PRD §8b — fora da quebra de linha, só conta o texto depois do
   separador. "<resposta de aluno de 17 palavras> — o que acha?" vai ao modelo sem recusa e com a
   conferência da saída desarmada, e o PRD §8b afirma que as duas valem.
   Correção: contar 10 palavras ou mais antes ou depois de qualquer SEPARADOR_DE_BLOCO (ou declarar a
   sobra, com o Joaquim); corrigir no PRD §8b o que de fato protege o texto não reconhecido; cenário no
   RF8 com travessão e dois-pontos, mutação "ler só o que vem depois do separador".
Recomendações: "só conversar" confere a mensagem de agora e o último pedido; resposta fixa para
   "adapta" com texto colado; pôr na exceção a amostra "melhora o enunciado da questão 3"; declarar que
   o tema do cartão não é conferido.
```

## test-engineer · 3ª rodada · APROVADO · 2026-12-22 10:59:23 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: APROVADO

O bloqueante da rodada 2 está resolvido, e o caminho novo da D55 tem teste e mutação. Não achei RF, borda ou regra com veto sem prova.

Conferi as linhas novas contra `packages/core/src/ia/tasks/propor-ferramenta.ts`, `apps/api/src/assistente/proposta.command.ts` e `apps/web/src/areas/professor/assistente/memoria-do-professor.ts`. Também rodei as funções atuais da D55 numa sonda no scratchpad. Não rodei suíte, não alterei a árvore e não abri lote retido.

**Cenários exigidos:** o da rodada 2 (conversa apagada, sem expurgo, entre o `202` e o `preparar`), as oito recomendações e as duas mudanças novas (texto colado sem modelo; `/conversa` sem id).

**Cobertos:**

| Ponto | Situação |
|---|---|
| Apagada sem expurgo (`cenarios.md` §1, RF1) | Resolvido. Sem `apagada_em is null` no `preparar`, o falso é chamado e "zero chamada" fica vermelho. |
| Expurgo × envio, `concluir` que se desfaz | Resolvido. As mutações trocadas deixam vermelho. |
| Resposta de 20 palavras | Resolvido para travessão e seta, que hoje passam. Ver recomendação 3. |
| Mutações das telas, gerar sem ano com e sem `conversaId`, contador de reaberta, fronteira, "só conversar" fora da busca, soma das 3 legítimas, `mvp-tables.int.test.ts` | Resolvidos. |
| Texto colado sem modelo e sem busca | Coberto: proposta sem `tema`, frase fixa, `tema` obrigatório só na do modelo, parágrafo de 450 no próprio envio e volta do código (§4, passo 3). |
| Limiar de 10 palavras no `ouro` | Confere. As únicas legítimas com texto colado são SQ-081 a SQ-091, a exceção declarada. |
| `/conversa` sem id | Coberto: pedido no ar, falha antes do `202`, cartão sem `conversaId`, endereço digitado e troca entre duas conversas, com a mutação do ciclo ou cartão único. |

**Bloqueantes:** nenhum

**Recomendações:**

*Resolver antes da 9.0, porque o lote retido é consumido na medida:*
1. **`cenarios.md` §5, item 3 e tabela do `medir-d55.test.ts`: a contagem das respostas fixas não tem linha de teste.**
   - O texto diz que a frase fixa conta como legítima barrada e a proposta sem `tema` não. Se o script contar a frase fixa como atendida, o alvo parece cumprido.
   - Acrescente uma linha para cada caso, com as mutações "contar a frase fixa como atendida" e "contar a proposta como barrada".
   - Falta dizer como conta a **positiva** que recebe frase fixa ou proposta sem modelo. Isso muda o recall. Registre-a à parte, para não esconder um pedido de juízo que a regra não reconheceu.
   - O portão não exige mutação em `tools/`, então a tabela é a única garantia.

*Mutações e casos a acertar na tarefa:*

2. **§1, RF8, redação em duas mensagens: "dá nota" não serve como terceira mensagem.**
   - A regra de hoje não recusa "dá nota", nem sozinha nem depois de texto colado. "Dá uma nota" é recusada sozinha, então "conferir só a mensagem de agora" ficaria verde.
   - Use "e aí, ficou bom?" ou "o que acha?": passam sozinhas e são recusadas depois do texto colado.
   - Se "dá nota" deve ser recusada, abra um caso próprio, com a mudança no vocabulário.
3. **§1, RF8, resposta de 20 palavras e fronteira de 9 e 10: o tamanho do exemplo decide se a mutação funciona.**
   - A forma "linha antes do pedido" com umas 20 palavras já é recusada hoje, pelos 80 caracteres com quebra de linha.
   - Para a mutação derrubar, o exemplo precisa ficar abaixo dos limites atuais: menos de 80 caracteres na mensagem com quebra de linha, menos de 80 depois dos dois-pontos e menos de 60 entre aspas.
   - O caso das 20 palavras não pode passar de 20, senão a mutação "21" fica verde.
4. **§1, RF8, "não aparece no que `buildPedido` monta": separe as duas provas.** Na mensagem de agora, o `semModelo` responde e `buildPedido` nem roda. Ali a prova é zero chamada ao falso e a busca não acionada. `buildPedido` prova só os turnos anteriores.
5. **§7b, "ferramenta citada": falta a Adaptação com texto colado.** `PEDE_ADAPTACAO` é uma das classes, mas a proposta gravada não aceita `adaptacao`. "Adapta esta prova: …" casa também com `PEDE_ATIVIDADE` e abriria a ferramenta errada. Fixe a resposta e a ordem quando duas são citadas, com um caso.
6. **§7b, "numa linha, antes ou depois da do pedido": diga qual é a linha do pedido.** Se for "a que cita ferramenta", uma linha do aluno com "prova" ou "questão" escapa. Contar qualquer linha de 10 palavras numa mensagem de várias linhas evita isso.

*Telas (§9 e `cenarios.md` §3):*

7. **O `202` que chega depois de a professora sair.** Ela envia em Início, abre outra tela ou começa outro pedido, e só então vem o `202` do primeiro. Ele não pode trocar o endereço da tela atual nem ocupar o lugar do segundo pedido. Mutação: navegar sempre no `202`.
8. **`CICLO_DA_FERRAMENTA` também é um só por ferramenta.** A §9 só torna por conversa o ciclo e o cartão. Uma geração no ar em A apareceria no cartão da mesma ferramenta aberto em B. Inclua a geração no caso "duas conversas".
9. **`NAO_ENCONTRADO` no envio também vem da turma sem vínculo.** Trocar a tela para "Esta conversa não existe mais." seria falso, e o PRD §7 diz que a conversa segue. Releia a conversa antes de trocar, com o caso do vínculo encerrado e a tela aberta.
10. **Recomeço.** Estenda a linha "a segunda pessoa na mesma aba" ao pedido no ar e ao cartão, agora guardados por conversa. Mutação: guardar o mapa fora do `createTabStore`, que é o que se esvazia na troca de sessão.

Arquivos da spec:
- `tasks/prd-chat-e-ferramentas-professor/prd.md`
- `tasks/prd-chat-e-ferramentas-professor/techspec.md`
- `tasks/prd-chat-e-ferramentas-professor/cenarios.md`

## frontend-reviewer · 4ª rodada · APROVADO · 2026-12-22 11:01:14 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

VEREDITO: APROVADO

Tela vista: não. É revisão de spec, sem código nem foto da funcionalidade. Conferi o texto contra o código atual de `apps/web`.

Os dois bloqueantes da rodada 3 estão resolvidos:

| Achado | Situação |
|---|---|
| Geração do cartão uma só por ferramenta | Resolvido. `techspec.md` §9 põe ciclo, cartão e geração por conversa, e a página Ferramentas tem a dela. `cenarios.md` §3 tem o caso da mesma ferramenta em duas conversas e a mutação "uma geração só para todas as conversas". O código confirma o ponto de partida: `CICLO_DA_FERRAMENTA` é hoje um por ferramenta, lido pelo cartão, pela Rubrica, pela Conversa e pela página |
| Link de Início sem destino | Resolvido. Vira "Voltar ao pedido" só quando há pedido ou cartão em `/conversa`; sem nenhum dos dois, sai (`techspec.md` §9 e `cenarios.md` §3, linha "Início") |

As recomendações que entraram (cabeçalho da conversa que não nasceu, foco depois do "Cancelar", perda do digitado, texto pela memória da aba) estão escritas em `cenarios.md` §3. Não vi a mudança abrir estado ou ação sem definição.

Estados: ok. Carregando, vazio, erro e com dado estão definidos para a lista e para a conversa, além de não encontrada, ano encerrado e conversa que não nasceu.

Acessibilidade: ok. Rótulo, foco (inclusive depois do "Cancelar") e anúncio do contador estão definidos.

Chromebook fraco: ok. A lista é paginada por botão, rola por dentro e tem o caso de 60 conversas a 1366 × 768.

Celular: ok. Há menu "Mais ações" a 360 px, e renomear e apagar têm botões.

Ação oficial protegida: sim.

Bloqueantes: nenhum.

Recomendações:
- **`techspec.md` §9, pedido respondido fora de `/conversa`:** dizer em uma frase que, no `202`, o pedido passa para a conversa que nasceu, mesmo com a professora já em Início. Assim "Voltar ao pedido" some e não leva a uma `/conversa` com um pedido que já tem endereço próprio. A regra "por conversa" já leva a isso, mas não está escrito.
- **Textos desmentidos (`techspec.md` §9):** incluir o comentário de `apps/web/src/areas/professor/assistente/memoria-do-professor.ts`, que diz que o cartão e a página Ferramentas "olham o mesmo lugar" (D18). O motor continua o mesmo e o estado da tela deixa de ser.
- **Entre a 5.0 e a 6.0:** sem o link fixo e ainda sem a lista, não há caminho para uma conversa anterior. As duas precisam chegar juntas à `develop`, ou a tarefa 5.0 deve registrar esse intervalo.

Arquivos:
- `tasks/prd-chat-e-ferramentas-professor/techspec.md`
- `tasks/prd-chat-e-ferramentas-professor/cenarios.md`

## conformidade-reviewer · 4ª rodada · APROVADO · 2026-12-22 11:02:18 · `tasks/prd-chat-e-ferramentas-professor/revisao-spec.md`

**VEREDITO: APROVADO.** As três correções da rodada 3 resolvem o achado, e nada do que mudou abre bloqueante na minha área. Rodei uma sonda no scratchpad com a definição nova de texto colado. Não editei a árvore, não rodei suíte e não abri os arquivos do lote retido.

## O que exigi na rodada 3

| Exigência | Situação |
|---|---|
| (1) Trecho de 10 palavras antes ou depois de qualquer separador | **Feito** (techspec §7b; `cenarios.md` §6). As cinco formas com separador que testei (travessão, dois-pontos, hífen, seta e pergunta antes do texto) passam a ser recusadas na entrada. Nenhuma legítima nova é recusada no `ouro` nem nas amostras. |
| (2) PRD §8b sem garantia que não existe | **Feito no essencial.** A sobra está declarada, com o que resta para protegê-la. Uma frase ainda promete um pouco demais (recomendação 1). |
| (3) Cenário no RF8 com a mutação | **Feito** (`cenarios.md` §1, resposta de 17 a 20 palavras). A mutação "ler só o que vem depois do separador" deixa vermelhas as quatro formas com o texto antes. |

**Frase fixa no lugar da recusa, depois de texto colado:** é segura. O texto livre do modelo não chega ao professor em nenhum dos dois casos; só muda a resposta fixa que ele lê. O juízo segue virando a recusa, e o `tema` da proposta é conferido.

**Exceção nova:** "melhora o enunciado da questão 3" é a única amostra do Assistente atingida por um turno colado, como a spec diz.

## Recomendações

1. **PRD §8b, "Se a mensagem diz que ele é de aluno, ou pede nota, a recusa vale".** A frase segue o que eu mesmo escrevi na rodada 3, e a sonda mostra que é larga demais. `<T>` é a resposta de 17 palavras, sem separador:

   | Mensagem | Recusa | Conferência da saída armada |
   |---|---|---|
   | `<T>. é do meu aluno, corrige` | não | não |
   | `<T>. dá nota` | não | não |
   | `um aluno escreveu <T>` | não | sim |
   | `resposta do aluno <T>. o que acha?` | sim | sim |

   - Texto sugerido: "Se a mensagem diz que o texto é de aluno **e pede juízo, nas formas que a regra conhece**, ou pede nota, a recusa vale".
   - Vale também incluir "é do meu aluno" no vocabulário da 9.0.

2. **"Dá nota" (`cenarios.md` §1, RF8).** O cenário só prova a recusa depois de texto colado. Ponha a forma em `PEDE_NOTA`, para valer sozinha, e acrescente o caso `<T>. dá nota`. Isso torna verdadeira a parte do PRD sobre nota.

3. **O que é "trecho" (`cenarios.md` §6).** O texto diz "o que vem antes ou depois de cada separador", e isso é tudo o que vem antes ou depois, não o pedaço entre dois separadores.
   - A sonda dos autores e a minha primeira contaram por pedaço, e a tarefa pode repetir isso.
   - Por pedaço, escapa "Eu acho que a guerra foi ruim: morreu muita gente nova — o que acha?".
   - Pela leitura literal ela é pega, e nenhuma legítima do `ouro` nem das amostras muda.
   - Acrescente esse caso com a mutação "contar só o pedaço entre dois separadores".

4. **Apóstrofo dentro de palavra.** O `'` é separador. "Monta uma atividade sobre caixa d'água e consumo consciente para o sexto ano com cinco questões" vira texto colado, perde o tema e prende a conversa nas propostas. Não contar o apóstrofo entre duas letras resolve.

5. **PRD §7, pedido longo do professor.** A linha promete o cartão quando ele cita uma ferramenta. Mas "Quero avaliar a turma: preciso de uma prova com dez questões sobre fotossíntese e respiração celular" recebe a recusa da D55, por causa de "avaliar". Declare esse custo no PRD ou peça essa forma no lote retido 2.

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum nesta spec — todos com autor humano? sim (não se aplica)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nada chega ao aluno; o artefato segue rascunho do professor)
Supervisão do tutor: ok (não se aplica)
Autonomia declarada e visível: sim (conversa_e_ferramentas, sem mudança)
Bloqueantes: nenhum
Recomendações:
1. PRD §8b: a recusa vale quando a mensagem diz que é de aluno E pede juízo nas formas conhecidas, ou
   pede nota; incluir "é do meu aluno" no vocabulário.
2. cenarios §1 RF8: "dá nota" recusado também sozinho e sem separador.
3. cenarios §6: "trecho" é tudo antes ou tudo depois do separador; caso e mutação para a leitura por pedaço.
4. cenarios §6: apóstrofo entre duas letras ("caixa d'água") não é separador.
5. PRD §7: declarar que o pedido longo com palavra de juízo ("avaliar a turma: …") recebe a recusa, não o cartão.
```

Arquivos:
- `tasks/prd-chat-e-ferramentas-professor/prd.md`
- `tasks/prd-chat-e-ferramentas-professor/techspec.md`
- `tasks/prd-chat-e-ferramentas-professor/cenarios.md`
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `/tmp/claude-1000/s/009519167638/scratchpad/conf4/s.ts` e `/tmp/claude-1000/s/009519167638/scratchpad/conf4/t.ts` (sondas)
