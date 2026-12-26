# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/10_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-23 09:32:25 · `tasks/prd-chat-e-ferramentas-professor/10_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo. A tarefa só mexe na web e passa a editar e apagar dados que já existiam: o título da conversa do professor (`thread_agente.titulo`), as mensagens dela e o pedido recusado pelo ano encerrado. Esse pedido fica só na memória da aba.

**Fora da tabela de dados do docs/lgpd.md:** nenhum. A linha 70 já cobre:
- o título e o risco de ele trazer nome parcial ou apelido de aluno;
- o renomear e o apagar, com a saída na noite seguinte;
- a conversa de ano encerrado só para leitura;
- o artefato, que fica em Criados com retenção própria.

**Autorização por objeto:** ok.
- `PATCH` e `DELETE /v1/assistente/conversas/:id` passam por `#daDona()` (escola, usuário da sessão, agente e não apagada) em `apps/api/src/assistente/conversa.repository.ts`. Trocar o id na URL dá `NAO_ENCONTRADO`.
- Na tela, conversa alheia, apagada e inexistente caem na mesma frase, "Esta conversa não existe mais.". Conferi nas fotos da escola vazia.
- O `NAO_ENCONTRADO` do `DELETE`, tratado como apagada, não revela se o id existe.

**Exposição na tela:**
- A resposta do `PATCH` é validada por contrato (`renomearConversaResponseSchema`).
- O título aparece só para a dona, no `h1` e no diálogo. Não vai para a aba do navegador nem para o endereço.
- O texto levado ao Início usa `createTabStore`, que é só memória e se esvazia na troca de sessão. O Início o consome na chegada.
- A conversa apagada sai do cache. O `PATCH` atrasado não recria cache depois da troca de pessoa, porque o `setQueryData` só altera o que ainda está lá. O e2e de recomeço cobre `PATCH` e `DELETE` atrasados.
- As fotos não mostram nome, matrícula nem conteúdo de aluno.

**Logs:** limpos. O diff não tem log, `localStorage` nem `sessionStorage` com conteúdo.

**Auditoria:** nenhuma ação desta tarefa a exige. Apagar conversa não gera registro de propósito, para não contar à coordenação quantas conversas o professor tem. O desvio está declarado no `docs/lgpd.md` e na Tech Spec (§11).

**Envio externo:** nenhum novo. Renomear e apagar não chamam modelo. O texto levado ao Início só sai se a professora enviar de novo, pelo caminho que já existia.

**Seed/fixture:** sintético (títulos inventados, professoras "Sintética", escola "sintética da vitrine").

**Pergunta de fechamento:** a tarefa não cria dado, cópia nem destino novo, então não muda o que o sistema responde sobre um aluno. O limite conhecido continua sendo o nome parcial digitado no título, já declarado no `docs/lgpd.md`.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Aviso na caixa de pedido.** O título nasce do texto do pedido, e a frase "Não escreva nome nem condição de aluno." só aparece ao renomear. O `TODO.md` já registra o ponto, com o Joaquim como dono. Vale decidir antes do piloto, porque a caixa é a entrada principal desse texto.
2. **Promessa de prazo no diálogo de apagar** (`apps/web/src/areas/professor/assistente/GerirConversa.tsx:214`). A tela diz que as mensagens saem "na próxima noite", e o `docs/lgpd.md` admite que a saída pode passar para a noite posterior. O texto segue o `cenarios.md` §3. Se for revisto, "nas próximas noites" seria mais exato.
3. **Memória da aba ao apagar** (`GerirConversa.tsx:144`). O apagar limpa o cache de consultas, mas não o ciclo nem o cartão daquela conversa (`cicloDaConversa`, `cartaoDaConversa`). O último pedido pode ficar em memória até a sessão acabar. Só a própria professora o alcança, e limpar junto deixaria o apagar completo.

Auditei por leitura do código, dos testes e de todas as fotos. Não executei as suítes.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-23 09:32:46 · `tasks/prd-chat-e-ferramentas-professor/10_task.md`

VEREDITO: **APROVADO**

**Tabelas verificadas:** nenhuma tabela nova. O diff só toca `apps/web`, `e2e`, `docs` e `tasks`; `apps/api`, `packages` e migrations não mudaram. A tarefa usa `thread_agente` e `mensagem_agente`, que já filtram por `escola_id` e pelo dono, com id UUID.

**Queries verificadas** (rotas que a tela nova passa a chamar):
- **`PATCH` e `DELETE /v1/assistente/conversas/:id`:** `ConversaRepository.renomear` e `delete` filtram por `#daDona()`, com escola e usuário vindos da sessão. O contrato é estrito: `escolaId` no corpo dá 400.
- **`GET /v1/assistente/conversas/:id/mensagens`** (`resumo` e `anteriores`): mesmo escopo. O ano fica de fora de propósito (RF4), com justificativa escrita.
- **409 `CONVERSA_DE_ANO_ENCERRADO`:** `exigirDoAnoEmCurso` confere o dono antes do ano. Conversa alheia de ano encerrado responde `NAO_ENCONTRADO`, então a tela nova não revela que ela existe.
- **Web:** nenhuma chamada manda `escolaId` ou `usuarioId`. A tela é a mesma para conversa apagada, alheia e inexistente.
- **Memória no navegador:**
  - `CONVERSA_APAGADA` e `TEXTO_PARA_O_INICIO` usam `createTabStore`, esvaziado em toda troca de sessão ou de escola.
  - A resposta atrasada do `PATCH` não recria o cache esvaziado (`lido && ...`).
  - O efeito de tela do `DELETE` não roda com a tela desmontada.
- **`@Unscoped()` e camada de rede:** não se aplicam a este diff.

**Teste de isolamento:** presente e efetivo. Conferi por leitura, sem executar as suítes.
- **API, da tarefa 3.0** (`apps/api/src/assistente/assistente.int.test.ts`): o caso "o PATCH e o DELETE da conversa %s de outra pessoa são NAO_ENCONTRADO…" cobre colega, coordenação, aluno e escola B, no ano em curso e no encerrado. Ele também chama o repository no contexto da escola B com o usuário da dona. Sem a cláusula de escola ou a de usuário, esse caso quebra.
- **Gerar pelo cartão** (`apps/api/src/artefato/cartao-na-conversa.int.test.ts:323` e `:337`): cobre conversa alheia, inclusive de ano encerrado.
- **Web:** o e2e de recomeço prova que o nome digitado e o `PATCH` e o `DELETE` atrasados da primeira professora não chegam à segunda.

**Bloqueantes:** nenhum.

**Recomendações:**
- O recomeço em `e2e/professor-conversa-gerir.spec.ts` só troca de pessoa dentro da mesma escola. Vale um caso de unidade com a mesma conta trocando de escola, com `TEXTO_PARA_O_INICIO` e `CONVERSA_APAGADA` preenchidos, provando que o Início da escola B abre com a caixa vazia e sem o aviso. Hoje isso é garantido pelo `createTabStore`, sem caso próprio.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-23 09:32:49 · `tasks/prd-chat-e-ferramentas-professor/10_task.md`

VEREDITO: **APROVADO**

A tarefa 10.0 só muda a web, os e2e e os documentos. Não há mudança em `apps/api`, `apps/worker` nem `packages/`. Rodei `Conversa.test.tsx` e os 89 casos passaram; os e2e eu li, mas não rodei. Vi as 19 fotos.

**Caminhos de escrita em Nota:** nenhum nesta tarefa. A tabela `nota` não existe, e `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts:1260` prova isso.
- O que existe é a correção discursiva do professor. Ela é escrita em `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:258` e em `apps/api/src/atividade/correcao/correcao.repository.ts:400`.
- **Todos com autor humano? Sim.** `corrigida_por` é obrigatório em `packages/core/src/db/schema/discursiva.ts:87`, e o gatilho da migration 0075 está descrito no mesmo arquivo.

**Decisão autônoma sobre aluno:** ausente. O fluxo não toca trajetória de aluno.

**Aprovação registrada:** ok.
- Nada passa a chegar ao aluno. O artefato segue como rascunho em Criados, e apagar a conversa não o apaga (`apps/api/src/assistente/assistente.int.test.ts:1200`).
- O texto recusado pelo ano só preenche a caixa do Início. Quem envia é a professora.
- A exceção da D47 não foi estendida a outro agente.

**Supervisão do tutor:** ok. A tarefa não toca o Tutor.

**Autonomia declarada e visível:** sim, sem mudança. Com a função suspensa, só continuam valendo renomear e apagar, que não chamam IA.

**Outros pontos da regra 70:**
- **IA identificada (item 4a):** o selo "IA" e o nome da função aparecem em toda fala do Assistente nas fotos, também na conversa de ano encerrado.
- **Nota proposta (D55):** nenhuma tela mostra nota, conceito ou sugestão de nota. `conferirATela` confere esse vocabulário com o campo de renomear aberto, no diálogo de apagar e no ano encerrado.
- **Sair não é mais difícil (D59):**
  - Apagar pede uma confirmação só.
  - "Cancelar" e "Apagar" têm o mesmo tamanho, medido no e2e.
  - O foco começa no texto.
  - O diálogo não tenta convencer a professora a ficar.
- **Texto do apagar:** é verdadeiro. A conversa apagada sai no expurgo da noite, sem olhar idade nem ano (`packages/core/src/retencao/expurgo-da-escola.repository.ts:183`).
- **Professor não vigiado (D45, D64):** apagar não gera auditoria, de propósito, para não contar conversas por professor à coordenação (`apps/api/src/assistente/assistente.service.ts:137`). O título também não vai para a aba do navegador.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Manter o aviso de IA na conversa de ano encerrado.** O `AvisoDeIA` ("O Assistente é uma IA e pode errar · Nada chega à turma sem você aprovar") só é desenhado junto da caixa. Por isso ele some nesse estado, embora as respostas continuem ali para ler. O selo "IA" cobre a exigência, então não bloqueia.
   - Código: `apps/web/src/areas/professor/assistente/Conversa.tsx:331` e `:356`
   - Fotos: `/tmp/claude-1000/s/349819229625/scratchpad/mesa/fotos/ano-encerrado--computador.png` e `/tmp/claude-1000/s/349819229625/scratchpad/mesa/fotos/ano-encerrado--celular.png`
2. **Dizer que a linha do artefato de ano encerrado é algo criado.** Nesse estado ela perde "Criado em Criados" e "É um rascunho", e sobram título, ferramenta e ano. Um "Criado nesta conversa" evitaria que o título solto pareça uma fala do Assistente. O `cenarios.md` §3 pede só título, tipo e ano, então mudar passa pela spec.
   - Código: `apps/web/src/areas/professor/assistente/ArtefatoNaConversa.tsx:23`

## infra-guardian · 1ª rodada · APROVADO · 2026-12-23 09:33:03 · `tasks/prd-chat-e-ferramentas-professor/10_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (só web; chama `PATCH` e `DELETE /v1/assistente/conversas/:id`, entregues na 3.0. `apps/api`, `packages/core` e a fila não mudaram)
Rate limit: ok (vale o balde global por usuário e por escola; nada novo só por IP)
Fila e prioridade: ok (nenhum job novo)
Concorrência: protegida
- No servidor, `renomear` e `delete` são um `UPDATE` único com escola, dono e `apagada_em is null`. O segundo `DELETE` responde `NAO_ENCONTRADO`, que a tela trata como apagada.
- Na tela, a trava `noAr` segura Enter repetido e clique duplo, com teste de unidade para os dois.
- A resposta atrasada não atinge outra conversa (teste de unidade) nem outra pessoa (teste e2e). Rodei `Conversa.test.tsx`: 89 de 89 passam. Não rodei os e2e.

Índice e paginação: ok (nenhuma consulta nova; a releitura usa a rota paginada que já existe)
Degradação de IA: ok (a recusa do envio ou do gerar vira estado da tela, sem erro cru; a releitura sai uma vez por recusa, sem laço)
Migration: não se aplica
Métrica e alerta: ok (nenhuma rota nova)
Bloqueantes: nenhum

Recomendações:
- `apps/web/src/areas/professor/assistente/GerirConversa.tsx`, `useRenomear`, `onSuccess`: o título novo já é gravado no cache, mas o `invalidateQueries` pelo prefixo relê em seguida todas as páginas abertas da conversa, uma a uma. Numa conversa longa, trocar o nome custa várias leituras. Basta marcar a conversa aberta como velha sem reler (`refetchType: 'none'`) e reler só a lista, quando ela existir (6.0).
- Mesmo arquivo, `close()`: "Cancelar" libera `noAr` com o `PATCH` ainda no ar. Reabrir e salvar outro nome deixa dois `PATCH` simultâneos, e vale o último que o banco gravar, que pode ser o nome desistido. É raro e a releitura mostra o que ficou gravado. Abortar o primeiro pedido ao cancelar reduz a janela.
- `infra/k6/justica-entre-escolas.js`: continua sem ler a conversa por id. Já está no `TODO.md` (linha 6297), e esta tarefa acrescenta releituras dessa rota.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-23 09:33:26 · `tasks/prd-chat-e-ferramentas-professor/10_task.md`

VEREDITO: APROVADO
Tela vista: sim (17 fotos, cheia e vazia; a vazia só cobre `/professor/nova-conversa` e a conversa inexistente). As fotos da vitrine que conferi por horário são posteriores à última edição do código.

Estados: ok
- Carregando (`Carregando a conversa…`) e erro com "tentar de novo" seguem em `Conversa.tsx`. Conferi os dois pelo código.
- Conversa inexistente mostra um convite, com "Começar uma nova".
- Ano encerrado, apagada e com dado estão corretos nas fotos.

Acessibilidade: o campo tem rótulo e aviso, Enter e Esc funcionam e o foco volta ao botão. O diálogo começa com o foco no texto e o menu é operável por teclado. O foco vai para a ação que sobra quando o ano encerra ou a conversa some.

Chromebook fraco: sem dependência nova de peso, sem lista nova e sem upload. Não rodei o e2e nem throttling; a revisão é por foto e código.

Celular: ok a 360 px.
- Não vi rolagem horizontal nem corte lateral.
- "Mais ações", "Salvar", "Cancelar", os itens do menu e os botões do diálogo têm cerca de 44 px.
- Nada depende de hover.
- Na foto da conversa apagada, o fim do aviso de IA fica atrás da barra de baixo na primeira dobra. A página rola, então não é corte.

Ação oficial protegida: sim. O apagar mostra o nome da conversa, o que se perde e o que fica, e "Cancelar" e "Apagar" têm o mesmo tamanho.

Bloqueantes: nenhum.

Recomendações (os arquivos estão em `apps/web/src/areas/professor/assistente/`):

1. **Frase minúscula no diálogo** (`GerirConversa.tsx:214`). Nas fotos de "Apagar", a segunda linha do quadro começa em "as mensagens saem…" e parece texto quebrado. Escreva "As mensagens saem do sistema na próxima noite.", sem mudar palavra.
2. **"Cancelar" não cancela o pedido no ar** (`GerirConversa.tsx:64-69` e `:211-222`).
   - Em rede lenta, a professora aperta "Apagar", vê "Apagando…", aperta "Cancelar", e a conversa é apagada mesmo assim. Depois a tela a leva ao Início.
   - O renomear faz o mesmo: o nome é gravado depois do "Cancelar".
   - O `ConfirmDialog` já se comporta assim no produto. Vale desligar o "Cancelar" enquanto o pedido está no ar, ou dizer que ele já foi enviado.
3. **Texto recusado pelo ano encerrado** (`Conversa.tsx:137` e `:185-187`).
   - O pedido some da tela e só é levado se ela apertar "Começar uma nova". Se sair pelo "Início" da lateral, perde o texto.
   - Ele também se perde se ela não tiver turma confirmada no ano novo e sair do Início para "Turmas".
   - A frase poderia avisar que o que ela escreveu vai junto.
4. **"Salvando…" não é anunciado** (`GerirConversa.tsx:64-66`). A troca do rótulo do botão não chega ao leitor de tela. Um `role="status"` `sr-only`, como o do `ConfirmDialog`, resolve.
5. **Espaço no celular** (`Conversa.tsx:298`). "Mais ações" ocupa uma linha inteira entre o título e as mensagens, numa área de leitura que já é curta. Ao lado do título sobraria mais conversa.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-23 09:33:27 · `tasks/prd-chat-e-ferramentas-professor/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado. As subtarefas 10.1 a 10.7 estão feitas e nada da lista (6.0) entrou. O gerar recusado pelo cartão era pendência que o `TODO.md` dava à 10.0.
Aderência à Tech Spec: ok. As quatro divergências do `10_task.md` estão no `cenarios.md` §3, e as de comportamento também na `techspec.md` §9.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Nas fotos, os textos e os nomes batem com o RF3, o RF4 e o §3. Não vi nada na tela que a tarefa não tenha pedido.

Recomendações (vistas na leitura do código, não reproduzidas):

1. **O rascunho some se o ano encerra por releitura, sem 409.**
   - Onde: `apps/web/src/areas/professor/assistente/Conversa.tsx:123`, `:186` e `:242`.
   - O que acontece: quando `somenteLeitura` chega por releitura (depois de renomear, por exemplo), a caixa desmonta. O que ela digitava e não enviou se perde, e o foco não vai a "Começar uma nova", porque o efeito só olha `recusadoPeloAno`.
   - A justificativa da divergência no `10_task.md` ("é o único texto dela que se perderia") não vale nesse caso. Sugiro levar também o rascunho, ou corrigir a frase.

2. **O texto levado ao Início se perde se ela ainda não tem turma confirmada no ano novo.**
   - Onde: `apps/web/src/areas/professor/inicio/Home.tsx:53`.
   - O que acontece: a memória é limpa na chegada. Sem turma, a tela mostra "Falta uma turma confirmada", sem caixa, e o texto não volta depois que ela confirma. Isso é plausível logo após a virada do ano. Sugiro limpar só quando a caixa receber o texto.

3. **A trava de envio do renomear pode soltar antes da hora.**
   - Onde: `useRenomear`, em `apps/web/src/areas/professor/assistente/GerirConversa.tsx`.
   - O que acontece: se ela desiste com o primeiro `PATCH` no ar e salva de novo, o fim do primeiro zera `noAr` com o segundo ainda pendente, e um Enter a mais manda um terceiro. O efeito é pequeno, porque a releitura acerta o título.

4. **"Só conversar" recusado pelo ano continua marcado como escolhido.**
   - Onde: `Conversa.tsx:232` e `:288`.
   - O que acontece: a proposta mostra "Você escolheu: Só conversar", embora a API tenha recusado o pedido. Não há botão, então o RF4 está cumprido.

5. **O texto do diálogo de apagar ficou quebrado ao ser repartido.**
   - Onde: `GerirConversa.tsx`, no `resumo` do `ConfirmDialog`; foto `.processo/vitrine/professora--professor-conversa-01a2a2e0-c6ba-7a6a-b89c-a57442290589--button-name-Apagar--computador.png`.
   - O que acontece: "Não dá para desfazer" vira rótulo sem dois-pontos, e a linha seguinte começa em minúscula ("as mensagens saem…"). Sugiro "As mensagens saem do sistema na próxima noite."

## test-engineer · 1ª rodada · REPROVADO · 2026-12-23 09:34:06 · `tasks/prd-chat-e-ferramentas-professor/10_task.md`

VEREDITO: REPROVADO

O bloqueio é um só, em um caso de e2e. O código de produção não tem problema apontado por mim.

**O que rodei e o que não rodei**
- `Conversa.test.tsx` rodou por mim: 89 de 89 verdes.
- Não rodei os e2e nem reapliquei as mutações. O que digo do e2e vem da leitura do código.

**Cenários exigidos:** as 28 linhas da tabela do `10_task.md` e o `cenarios.md` §3 ("não encontrada", "renomear", "apagar", "cabeçalho a 360 px", "ano encerrado", "recomeço").

**Cobertos:** 27 das 28 linhas, cada uma com caso citado pelo nome e asserção sobre o resultado.
- **Caminho feliz:** renomear e apagar no `chromebook` e no `celular`.
- **Bordas:**
  - 80 e 81 letras no nome.
  - Conversa apagada em outra aba, com releitura que a acha e que não a acha.
  - Virada do ano com a tela aberta, pelo envio e pelo gerar (atividade e rubrica).
- **Concorrência:** segundo Enter e clique duplo com a resposta presa, sem esperar a primeira. Na API, "dois DELETE ao mesmo tempo", "renomear × apagar" e "apagar × enviar" já existem em `assistente.int.test.ts`.
- **Permissão e isolamento:** a tarefa é só web, e quem garante é a API (3.0). A tela trata `NAO_ENCONTRADO` igual para conversa alheia e inexistente.
- **Mutações:** as cláusulas novas têm bloco. As 10 linhas de `--faltando` são estreitamento de tipo, elemento desenhado ou linha que só mudou de lugar. Não achei `.skip`, teste comentado nem provedor pago.

**Bloqueantes:**

1. **`e2e/professor-conversa-gerir.spec.ts:160-173`: a linha "Recomeço" não prova a parte do `DELETE` atrasado.** O nome do caso diz que ele "não chega à segunda", mas o teste passaria mesmo se chegasse.
   - A segunda professora está em `/professor/nova-conversa` quando a resposta é solta. É o mesmo endereço para onde o `onSuccess` do apagar navega, então `toHaveURL` (164) não distingue nada.
   - `Conversa apagada.` com `toHaveCount(0)` (165) também é vazio. O Início só lê `CONVERSA_APAGADA` ao montar (`Home.tsx:48`), e ele já estava montado. A segunda não volta mais ao Início no teste.
   - Além disso, as duas asserções passam na hora, sem esperar a tela processar a resposta.
   - Se o `onSuccess` de `GerirConversa.tsx:163` fosse para as opções do `useMutation`, a segunda pessoa seria tirada da tela dela e veria o aviso da primeira. Este e2e seguiria verde.
   - O caso de unidade "a resposta que chega depois de ela abrir outra conversa não a tira de lá" pegaria essa mudança, mas só para a mesma pessoa. O `cenarios.md` §3 ("recomeço") pede a segunda, com a resposta atrasada segurada.
   - **Correção exigida**, nesta ordem:
     1. Antes de `resposta.abrir()`, levar a segunda a outra tela, por exemplo uma conversa dela com outro id.
     2. Depois das duas respostas, esperar um sinal positivo ou um intervalo e afirmar que ela continua nesse endereço.
     3. Ir ao Início, esperar a caixa e só então afirmar que `Conversa apagada.` não aparece.

**Recomendações:**
- **`10_task.md:132-133`:** o texto diz que os casos existentes provam as linhas que só mudaram de lugar. Para `vinculos.isError` (`Conversa.tsx:342`) não achei caso na `Conversa.test.tsx` nem nos `professor-conversa*.spec.ts`. Escreva o caso ou corrija a frase.
- **`GerirConversa.tsx:104-106`:** o `onSettled` de um `PATCH` abandonado por "Cancelar" zera `noAr` com o segundo ainda no ar, e um Enter a mais mandaria um terceiro. O dano é pequeno, porque renomear é idempotente. Os dois pedidos do teste são soltos juntos, então ele não vê isso.
- **Voltar a uma conversa que recebeu o 409:** o ciclo `falhou` continua na memória. Ao remontar, a tela relê, puxa o foco para "Começar uma nova" e leva o mesmo texto ao Início outra vez. O caso "voltar a uma de ano encerrado já lida" cobre só `somenteLeitura`. Decida o comportamento e escreva o caso.
- **`Home.tsx:49-55`:** nenhum teste prova que a região `role="status"` existe antes de o texto do aviso entrar, que é o motivo do `setTimeout`.
- **Função suspensa em conversa do ano em curso:** o caso de unidade combina suspensão com ano encerrado. Uma variação só com a suspensão deixaria a linha 68 mais clara.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-23 10:06:48 · `tasks/prd-chat-e-ferramentas-professor/10_task.md`

VEREDITO: APROVADO

Rodada 2: auditei o diff desde a 1ª rodada e o que ele afeta. A árvore de trabalho é a mesma do commit auditado. Não rodei testes; esta é leitura de código e de fotos.

**Campos pessoais tocados:** nenhum novo. O diff mexe com o título da conversa do professor, o último pedido e o cartão dela (só na memória da aba) e o texto levado ao Início.

**Fora da tabela de dados do docs/lgpd.md:** nada. A linha 70 já cobre o título, o renomear, o apagar com a saída na noite seguinte e a conversa de ano encerrado.

**Autorização por objeto:** ok. O diff não toca a API, e o `PATCH` e o `DELETE` seguem com o escopo conferido na 1ª rodada. Nas fotos da escola vazia, o id que não existe mostra só "Esta conversa não existe mais.".

**Exposição na tela, no que mudou:**
- **Apagar limpa mais:** o último pedido e o cartão da conversa saem da memória da aba, além do cache (`GerirConversa.tsx`, `useApagar`). Há caso de unidade para isso.
- **`DELETE` atrasado de outra sessão:** só mexe na chave da conversa apagada. Não grava aviso nem muda a tela da pessoa seguinte.
- **Troca de escola pela mesma conta:** o texto e o aviso por entregar não passam, com caso novo. O e2e de recomeço agora espera as respostas atrasadas numa conversa da segunda pessoa, o que torna a prova mais forte.
- **`PATCH` abandonado:** o fim dele não destrava o seguinte, e o `setQueryData` só altera o que ainda está no cache.
- **Fotos:** nenhuma mostra nome, matrícula ou conteúdo de aluno. Aparecem só a professora sintética e a conversa dela. O campo do nome traz "Não escreva nome nem condição de aluno.".

**Logs:** limpos. Não há log, `localStorage` nem `sessionStorage` nas telas alteradas.

**Auditoria:** presente onde a regra exige. A falta de auditoria no apagar da conversa é o desvio já declarado no `docs/lgpd.md`, linha 70, e na Tech Spec §11.

**Envio externo:** nenhum novo.

**Seed/fixture:** sintético.

**Bloqueantes:** nenhum.

**Recomendações:**
- **Geração do cartão na conversa apagada:** `useApagar` limpa o ciclo e o cartão, mas não `geracaoDaFerramenta(ferramenta, id)`, que guarda os parâmetros digitados no cartão, como o tema. Nenhuma tela alcança esse dado depois de apagar, e ele some na troca de sessão. Vale limpar junto, em `apps/web/src/areas/professor/assistente/GerirConversa.tsx`.
- **"Na próxima noite" no diálogo de apagar:** continua valendo a recomendação da 1ª rodada, já no `TODO.md` com dono. O `docs/lgpd.md` admite que a saída pode passar para a noite posterior.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-23 10:06:59 · `tasks/prd-chat-e-ferramentas-professor/10_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum nesta tarefa — todos com autor humano? sim (o diff é só web e testes; as duas escritas novas são o PATCH do nome e o DELETE da conversa, ambas por clique ou Enter do professor)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (o diff não muda geração nem aprovação; fora do ano encerrado, a linha do artefato segue dizendo "É um rascunho: revise antes de usar com a turma.")
Supervisão do tutor: ok (não tocada; a conversa é do professor com o Assistente, e nada no diff a abre à coordenação)
Autonomia declarada e visível: sim (não tocada; a função suspensa segue avisada e desligada na conversa)
Bloqueantes: nenhum
Recomendações: nenhuma nova
```

**O que conferi no diff da rodada**
- **Aviso de IA no ano encerrado** (minha recomendação da 1ª rodada): feito em `apps/web/src/areas/professor/assistente/Conversa.tsx:340`. O caso "só se lê…" cobra a frase, e há bloco de mutação para ela.
  - Na foto `ano-encerrado--computador.png` a frase aparece inteira.
  - Em `ano-encerrado--celular.png` ela não aparece. Pela posição, deve estar sob a barra inferior fixa, com sobra de página para rolar. É inferência pela foto, não medi no navegador.
- **"Criado nesta conversa" no artefato de ano encerrado** (minha outra recomendação): recusada, com motivo e dono no `TODO.md`. O motivo procede: `prd.md` e `cenarios.md` §3 pedem só título, tipo e ano. O item continua sob a assinatura e o selo "IA".
- **Apagar limpa o pedido e o cartão da memória da aba** (`GerirConversa.tsx:156-157`): não apaga o que foi criado, e o diálogo continua dizendo que isso fica em Criados.
- **Conversa com a função suspensa:** renomear e apagar valem também no ano em curso, agora com teste. Suspender a IA não prende o professor (D59).

**O que conferi nas fotos** (todas as listadas)
- A resposta da IA aparece assinada, com o selo "IA" e a fonte com página.
- Não há nota, conceito nem sugestão de nota em nenhuma tela.
- "Cancelar" e "Apagar" têm o mesmo tamanho, e o diálogo diz o que sai e o que fica antes de confirmar.
- "Salvar" e "Cancelar" têm o mesmo peso visual.
- Nada induz uso nem dificulta sair.

Rodei `Conversa.test.tsx`: 94 de 94 passaram. Não rodei os e2e nem as mutações. O código auditado é o mesmo do diff da rodada.

## test-engineer · 2ª rodada · APROVADO · 2026-12-23 10:07:25 · `tasks/prd-chat-e-ferramentas-professor/10_task.md`

VEREDITO: APROVADO

**Correção exigida na 1ª rodada: feita.** Em `e2e/professor-conversa-gerir.spec.ts:165-179`:
1. **Outra tela antes de soltar a resposta.** A segunda professora vai a uma conversa dela, com outro id, e o teste espera o `h1` "Conversa da segunda". Esse endereço não é o destino do apagar, então `toHaveURL` agora distingue.
2. **Espera antes de afirmar.** O teste espera as duas respostas terminarem (`finished()`) e mais dois quadros antes de conferir o endereço.
3. **O aviso.** Ela volta ao Início, que remonta e lê `CONVERSA_APAGADA`. O teste espera a caixa e dois quadros antes de afirmar que `Conversa apagada.` não aparece. O `irPara` usa `pushState`, sem recarregar a página, então a memória da aba continua lá e a ausência vale como prova.

**Cenários exigidos (nesta rodada):**
- o recomeço com a segunda pessoa
- o fim do pedido abandonado, que não destrava o seguinte
- "Salvando…" anunciado ao leitor de tela
- a memória da conversa apagada, que sai da aba
- a região do aviso, vazia antes do texto
- a leitura das turmas que falha
- o aviso de IA no ano encerrado
- a função suspensa, no ano em curso e no encerrado
- a troca de escola com texto e aviso por entregar

**Cobertos:** todos, cada um com caso citado pelo nome no documento, inclusive os cinco itens juntados na linha "Da 1ª rodada".
- **Concorrência:** é testada com a resposta presa. O fim do primeiro `PATCH` chega com o segundo ainda no ar, e o terceiro Enter não manda outro pedido.
- **Mutações:** as cláusulas novas da rodada (`noAr.current === pedido`, a região "Salvando…", a limpeza do ciclo e do cartão, `AvisoDeIA`, `vinculos.isError`, `avisar`) têm bloco, e o caso citado chega a cada uma.
- **Proibidos:** não há `.skip` nem `.only` na `Conversa.test.tsx` nem no spec novo, e nenhum teste chama provedor pago.
- **Permissão e isolamento:** a tarefa é só web e o escopo é da API (3.0). Do lado da tela, a troca de pessoa e a de escola têm caso.

**O que rodei:** `Conversa.test.tsx`, com 94 de 94 verdes. O e2e eu auditei por leitura, sem rodar. O resultado dele, inclusive a queda com o defeito plantado no `chromebook` e no `celular`, é o que o `10_task.md` registra.

**Bloqueantes:** nenhum

**Recomendações:**
- `e2e/professor-conversa-gerir.spec.ts:177`: `caixa(page)` também existe na tela da conversa, então a espera não prova sozinha que o Início montou. Hoje a troca de rota e os dois quadros de `desenhar` bastam. Um `toHaveURL(/nova-conversa$/)` ou a saudação do Início antes da ausência deixaria o sinal explícito.
- `10_task.md:113-114`: o registro diz que o defeito plantado cai no endereço, o que não exercita a asserção do aviso, que vem depois. Vale conferir uma vez só com `CONVERSA_APAGADA.guardar(true)` movido para as opções da mutação, sem o `navegar`, e anotar o resultado.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-23 10:07:41 · `tasks/prd-chat-e-ferramentas-professor/10_task.md`

VEREDITO: APROVADO

Tela vista: sim (17 fotos lidas, cheia e vazia). As fotos são posteriores à última edição do código. Medi também a conversa de ano encerrado a 360 × 800, 360 × 640 e 1366 × 768, trocando só `somenteLeitura` na resposta. Não rodei os testes nem o e2e.

Estados: ok
- **Carregando e erro:** conferi pelo código. A falha da leitura das turmas agora tem caso de unidade.
- **Vazio e com dado:** ok nas fotos.

Acessibilidade: ok
- "Salvando…" passou a ser anunciado por uma região `role="status"` que existe antes do envio (`GerirConversa.tsx`).
- O foco, o rótulo do campo e o menu seguem como na 1ª rodada.

Chromebook fraco: sem dependência, lista ou upload novos. A 1366 × 768 nenhuma tela rola.

Celular: ok a 360 px
- Não há rolagem horizontal. "Mais ações", os itens do menu e os botões do diálogo têm o alvo esperado.
- Na conversa de ano encerrado, o aviso de IA que voltou fica atrás da barra de baixo na primeira dobra. Rolando até o fim, ele aparece inteiro: termina em 688 px e a barra começa em 732 px (em 640 px de altura, 528 e 572).

Ação oficial protegida: sim. O diálogo de apagar mostra o nome da conversa, o que se perde e o que fica. A segunda linha do quadro agora começa em maiúscula.

Bloqueantes: nenhum

A 1ª rodada não exigiu correções. O diff desde ela não traz regressão visível.

Recomendações:
- **Aviso de IA desalinhado no computador** (`apps/web/src/areas/professor/assistente/Conversa.tsx:340`). Na conversa de ano encerrado, o texto começa 8 px à direita da frase e do botão. O `AvisoDeIA` tem `px-2`, e o bloco `items-start` o encolhe à largura do texto. Um invólucro com `-mx-2` alinha. A foto é `/tmp/claude-1000/s/349819229625/scratchpad/mesa/fotos-r2/ano-encerrado--computador.png`.
- As demais recomendações da 1ª rodada que ficaram de fora estão registradas no `TODO.md`, e não as repito.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-23 10:07:58 · `tasks/prd-chat-e-ferramentas-professor/10_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações: três, abaixo
```

**O que conferi nesta rodada**
- Auditei o diff desde a 1ª rodada e o que ele afeta. A 1ª rodada não deixou correção exigida para mim.
- **Divergências:** as cinco do `10_task.md` estão no `cenarios.md` §3. A nova, do aviso de IA no ano encerrado, só está lá. Isso basta, porque a `techspec.md` §9 remete estados e textos ao §3.
- **Minhas recomendações da 1ª rodada:**
  - A trava do renomear e a frase em minúscula do diálogo foram corrigidas.
  - A justificativa do rascunho perdido foi reescrita.
  - O texto levado sem turma confirmada, o rascunho na releitura e o "Só conversar" marcado estão no `TODO.md`, com dono.
- **Fotos:** nos arquivos que abri, os textos batem com o RF3, o RF4 e o §3, e não há nada que a tarefa não pediu. Não abri as fotos de `/professor/nova-conversa`, nem a versão celular da conversa e da que não existe.
- **Testes:** não rodei os e2e nem as mutações. Rodei só casos escolhidos da `Conversa.test.tsx`, numa cópia temporária já apagada.

**Recomendações**

1. **Apagar passou a reler a conversa recém-apagada.**
   - **Onde:** `apps/web/src/areas/professor/assistente/GerirConversa.tsx:155-157`.
   - **Causa:** `removeQueries` roda primeiro. Limpar o ciclo e o cartão redesenha a tela ainda montada, que recria a consulta e pede `GET …/mensagens` da apagada. A tela passa por "Carregando a conversa…" antes do Início.
   - **Medido:** com ciclo e cartão guardados, as leituras vão de 1 para 2. Sem as duas linhas novas, ficam em 1.
   - **Efeito:** pequeno, um pedido a mais que a API deve responder com `NAO_ENCONTRADO`; pelo código, a navegação vem em seguida.
   - **Sugestão:** limpar a memória da aba e o cache depois da navegação, ou antes do `removeQueries`, e cobrar no caso "o último pedido e o cartão da apagada…" que não há leitura nova.

2. **A geração do cartão continua na memória da aba depois de apagar.**
   - **Onde:** as mesmas linhas. `geracaoDaFerramenta(ferramenta, id)` guarda o que ela digitou no cartão e não é limpa.
   - **Efeito:** nenhuma tela alcança esse dado, e ele some na troca de sessão. O `privacy-guardian` apontou o mesmo.

3. **Linha longa no documento.** Em `docs/interface.md:194`, o trecho novo do aviso de IA passou da largura do parágrafo. Basta quebrar a linha.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-23 10:07:59 · `tasks/prd-chat-e-ferramentas-professor/10_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. O diff só mexe em web, teste e documento; API, fila, IA e banco não mudaram.
Rate limit: ok (nada novo, e nenhum limite só por IP)
Fila e prioridade: ok (nenhum job novo)
Concorrência: protegida
- **Renomear:** a trava `noAr` guarda o pedido, e não mais um booleano. O fim de um `PATCH` abandonado já não destrava o seguinte, e o teste "o segundo Enter com o pedido preso…" prova isso.
- **Apagar:** a trava não mudou. O segundo `DELETE` recebe `NAO_ENCONTRADO`, que a tela trata como apagada.
- **Memória da aba:** o último pedido e o cartão da conversa apagada saem no sucesso, com teste.

Índice e paginação: ok (nenhuma consulta nova)
Degradação de IA: não se aplica (este diff não chama IA)
Migration: não se aplica
Métrica e alerta: ok (nenhuma rota nova)

Rodei `Conversa.test.tsx`: 94 de 94 passam. Não rodei os e2e nem abri as fotos.

A 1ª rodada não exigiu correção. A recomendação de abortar o `PATCH` ao cancelar está no `TODO.md`, com dono.

Bloqueantes: nenhum

Recomendações:
- **Leitura a mais da conversa apagada:** `apps/web/src/areas/professor/assistente/GerirConversa.tsx`, `onSuccess` da mutação em `useApagar`.
  - **Causa provável:** `cicloDaConversa(id).guardar(undefined)` e `cartaoDaConversa(id).guardar(undefined)` rodam depois do `removeQueries`, com a tela ainda montada. Ela redesenha, recria a consulta e pede de novo a conversa que acabou de apagar.
  - **Medida:** com um pedido que falhou e um cartão aberto na memória, as leituras da conversa vão de 1 para 2. Sem nada na memória, ficam em 1.
  - **Efeito:** um `GET` extra por exclusão, que na API real deve responder `NAO_ENCONTRADO`. Não há laço, e a ida ao Início funciona.
  - **Sugestão:** limpar a memória e o cache depois da navegação, e conferir `leiturasDe(rede, C)` no caso "o último pedido e o cartão da apagada…".
