# Achados das revisões — `tasks/correcoes/2026-12-23-apagar-rele-a-conversa.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-23 10:56:42 · `tasks/correcoes/2026-12-23-apagar-rele-a-conversa.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova. A tarefa só muda `apps/web` (tela, memória da aba e teste), sem diff em `apps/api`, `apps/worker` ou `packages`. A tabela por trás da rota é `thread_agente`, que já tem `escolaId` e `anoLetivoId`.

**Queries verificadas:**
- **Servidor (sem mudança):** em `apps/api/src/assistente/conversa.repository.ts`, `delete`, `renomear`, `resumo`, `propria` e `lista` passam por `#daDona()`. O filtro usa `escolaId` e `usuarioId` do contexto autenticado. A tarefa não cria endpoint nem parâmetro, e o cliente continua mandando só o id da conversa.
- **Cache e memória da aba:** `esquecerConversa(id)` só apaga entradas daquela conversa e não toca as de outra. Os `createTabStore` seguem esvaziados na troca de sessão.
- **Resposta do apagar que chega com a tela já desmontada:** só remove a consulta daquele id e invalida a lista, que é relida com a sessão vigente. O `202` atrasado não regrava a conversa apagada nem escreve na sessão seguinte.
- **`@Unscoped()`:** nenhum uso novo.

**Teste de isolamento:** presente e efetivo.
- **Onde está:** o que já existia cobre esta rota, em `apps/api/src/assistente/assistente.int.test.ts:1236-1254`, e não precisa de um novo. Eu o li, não o executei.
- **O que prova:** colega, coordenação, aluno e professora da escola B recebem o mesmo "não encontrado" no PATCH e no DELETE. O caso da escola B com o usuário da dona quebraria sem a cláusula de `escolaId`.
- **O que rodei:** os 11 casos de "apagar a conversa" em `Conversa.test.tsx`, todos verdes.

**Bloqueantes:** nenhum

**Recomendações:**
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx`: acrescentar o caso da troca de escola com o apagar ainda no ar, conferindo que a memória da sessão nova fica intacta. Hoje a troca de sessão é testada com o `202` do pedido atrasado (linha 1029) e com o texto por entregar (linha 1668), mas não achei caso para o `204` do apagar. Pela leitura do código, o comportamento está correto.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-23 10:56:45 · `tasks/correcoes/2026-12-23-apagar-rele-a-conversa.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo e nenhuma migration, rota ou DTO alterado. A mudança só trata de onde ficam, na memória da aba e no cache de consultas, dados da conversa do professor que já existem: texto do pedido, cartão, tema da geração de cada ferramenta e título.

**Fora da tabela de dados do docs/lgpd.md:** nada. A conversa do professor (linha 70) e a entrada e saída das chamadas de IA (linha 109) já estão no mapa.

**Autorização por objeto:** ok, sem alteração no servidor.
- Voltar ao endereço da apagada pergunta de novo à API.
- Apagada, alheia e inexistente caem na mesma tela (`Conversa.tsx`, `naoExiste`).

**Logs:** limpos, nenhum log novo.

**Auditoria:** não se aplica a este diff, que é só de tela. O `DELETE` da 10.0 não mudou.

**Envio externo:** nenhum novo.

**Seed/fixture:** sintético. Os testes usam ids fictícios e temas de Química, e as fotos mostram "Professora Sintética" e "Colégio sintético da vitrine".

**O que conferi**
- **Limpeza completa:** `esquecerConversa` (`apps/web/src/areas/professor/assistente/memoria-do-professor.ts:133`) limpa os três lugares por conversa: o ciclo, o cartão e a geração de todas as `FERRAMENTAS`. O que resta em `ESCOLHAS_DAS_PROPOSTAS` é id de mensagem e opção, sem conteúdo, como a correção declara.
- **`202` atrasado da mensagem:** a chave sai de `ENVIOS_DA_SESSAO`, então `guardarNaConversa` retorna sem regravar o texto. O pedido do Início que ainda está no ar não é afetado.
- **Resposta atrasada de uma ferramenta:** também não regrava. `aceitarEnvio` e `recusarEnvio` devolvem `undefined` quando o lugar está vazio (`apps/web/src/api/ciclo-de-execucao.ts`).
- **Saída da tela antes da resposta:** `TelaDaConversa` remonta por `key`, `naTela` fica falso e o `onSuccess` da mutação faz a limpeza. Os dois caminhos estão cobertos.
- **Armazenamento:** tudo continua só em memória e é esvaziado na troca de sessão (`tab-store.ts`). Nada vai para `localStorage`, `sessionStorage` ou URL.
- **Testes:** rodei os casos de "apagar a conversa" em `Conversa.test.tsx` e os 11 passaram. Não reexecutei as mutações listadas na correção.
- **Fotos:** li as 11.
  - Depois de apagar, o Início mostra só "Conversa apagada.", sem o título nem o texto da conversa.
  - O diálogo mostra o título apenas à própria professora.
  - Não aparece nome nem matrícula de aluno em nenhuma.

**Pergunta de fechamento:** este diff não muda o que o servidor guarda nem para onde envia, então a resposta sobre um aluno continua a mesma de antes.

**Bloqueantes:** nenhum

**Recomendações:**
- Em `apps/web/src/areas/professor/assistente/Conversa.test.tsx`, acrescentar um caso para o `202` de uma **ferramenta** (cartão gerando) que chega depois de apagar. O código já protege, mas o teste novo de `202` atrasado só cobre a mensagem ao Assistente. Uma mudança futura em `aceitarEnvio` poderia devolver o tema à memória sem nenhum teste desta tela acusar.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-23 10:57:16 · `tasks/correcoes/2026-12-23-apagar-rele-a-conversa.md`

VEREDITO: APROVADO
Tela vista: sim (11 fotos lidas, cheia e vazia)
Estados: ok. A correção não muda o que se desenha.
- Carregando: depois de apagar, "Carregando a conversa…" não pisca mais antes do Início. O teste prova que a conversa é lida uma vez só.
- Erro: se o apagar falha, `forget` não roda. A professora continua na conversa, com "Não foi possível apagar. Tente de novo." no diálogo (conferido pelo código, não aparece nas fotos).
- Com dado e vazio: o Início depois de apagar mostra "Conversa apagada." nos dois tamanhos.

Acessibilidade: sem mudança. Depois de apagar, o foco vai para a caixa de pedido, e o contorno aparece nas fotos do computador e do celular.
Chromebook fraco: melhora, com uma leitura a menos depois de apagar. Sem dependência nem imagem nova. Não testei com throttling de rede e CPU.
Celular: o diálogo e o Início cabem em 360 px sem rolagem horizontal. "Apagar" e "Cancelar" do diálogo têm pelo menos 44 px.
Ação oficial protegida: sim. O diálogo mostra o nome da conversa, que não dá para desfazer, quando as mensagens saem e o que continua em Criados.
Bloqueantes: nenhum.

Recomendações:
- Fora deste diff: em `.processo/vitrine/professora--conversa-aberta--celular.png`, as opções "Usar a ferramenta" e "Só conversar" aparecem cobertas pela caixa de pedido. Vale conferir em `apps/web/src/areas/professor/assistente/Conversa.tsx:195` se a rolagem até o fim deixa as duas à vista a 360 px. Não confirmei se o defeito é real ou só a posição de rolagem da foto. Se for real, merece uma correção própria.

Rodei os testes de "apagar" em `apps/web/src/areas/professor/assistente/Conversa.test.tsx`: 13 passaram. Não editei nada na árvore.

## test-engineer · 1ª rodada · APROVADO · 2026-12-23 10:58:45 · `tasks/correcoes/2026-12-23-apagar-rele-a-conversa.md`

VEREDITO: APROVADO

**Cenários exigidos**
1. Apagar com pedido, cartão e gerações na memória: nada da apagada fica, e a conversa não é lida de novo.
2. O que é de outra conversa não é apagado junto.
3. A resposta do apagar chega com a professora já em outra conversa.
4. O `202` de um pedido ainda no ar chega depois de apagar, e outro pedido no ar segue valendo.
5. A apagada sai do cache, e as outras são relidas.
6. Clique duplo em apagar.
7. Falha do `DELETE`, e `DELETE` que responde `NAO_ENCONTRADO` (conversa já apagada, alheia ou inexistente: o caso de permissão que toca esta tela).
8. Troca de sessão ou de escola na mesma aba, que é o isolamento possível aqui. A correção não toca API nem banco.

**Cobertos:** os oito, com asserção de resultado (memória, número de leituras, endereço), em `apps/web/src/areas/professor/assistente/Conversa.test.tsx`:
- **1 e 2:** "o último pedido, o cartão e as gerações da apagada…", que confere as gerações de todas as `FERRAMENTAS` e que a da conversa B fica.
- **3:** "a resposta do apagar que chega com ela já em outra conversa…" e "a resposta que chega depois de ela abrir outra conversa não a tira de lá".
- **4:** "o 202 que chega depois de apagar…", com dois pedidos presos ao mesmo tempo e liberados fora de ordem.
- **5 a 8:** casos da 10.0 que continuam verdes, entre eles "o clique duplo manda um pedido só…", com o `DELETE` preso.

**O que rodei**
- **Arquivo inteiro:** 96 de 96 verdes. Não há `.skip`, teste comentado nem provedor pago. Só a rede é falsa.
- **Mutações:** `--faltando` devolve 0 linhas. Os dois blocos sem `falha:` ficam vermelhos pelo motivo certo, conferido em memória, sem alterar a árvore:
  - sem `removeQueries`, a leitura de C dá 3 em vez de 2;
  - sem `invalidateQueries`, a leitura de B dá 1 em vez de 2.
- **Ordem dentro do `forget`:** `invalidateQueries` antes do `removeQueries` também fica vermelho (a apagada é relida).
- **Três sondas minhas, todas verdes:**
  - sair de C e voltar a ela com o apagar no ar: a memória fica limpa e a tela diz "Esta conversa não existe mais.";
  - o `202` da geração do cartão que chega depois de apagar não regrava nada;
  - com o Início carregado sob demanda, como na rota real, a conversa segue com uma leitura só.

**Bloqueantes:** nenhum.

**Recomendações**
1. **Caso para o `202` da geração:** hoje, na tela, só o `202` do pedido ao Assistente é provado depois de apagar. O da geração depende de `aceitarEnvio(undefined, …)`, coberto só na unidade (`apps/web/src/api/ciclo-de-execucao.test.ts:73`). Um caso com `gerar` preso fecharia a afirmação de que "a conversa apagada não deixa nada na aba".
2. **Caso para "saiu de C e voltou a C com o apagar no ar":** o comportamento está certo, mas nenhum teste o segura. É o único caminho em que `forget` roda com uma tela da apagada montada.
3. **Texto da causa e comentário em `GerirConversa.tsx:158`:** trocar `navegar` e `forget(id)` de lugar (linhas 188 e 189) deixa os 11 casos de apagar verdes. O que evita a releitura é o `forget` estar no `onSuccess` do `mutate`, na mesma passada da navegação, e não vir depois dela. Vale ajustar "só depois de a tela dela sair" para ninguém confiar numa ordem que nenhum teste prova.
4. **`falha:` nos dois blocos que não têm** (`removeQueries` e `invalidateQueries`): por exemplo, `leiturasDe(rede, C)).toBe(2)` e `leiturasDe(rede, B)).toBe(2)`. Assim o portão confere o motivo, e não só o vermelho.

Minha configuração de sonda está em `/tmp/claude-1000/s/729359410665/scratchpad/test-engineer-r1/sonda.config.mjs`.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-23 10:59:20 · `tasks/correcoes/2026-12-23-apagar-rele-a-conversa.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (só apps/web; sem mudança em API, fila, IA ou migration)
Rate limit: ok (não alterado pelo diff)
Fila e prioridade: ok (não alterado pelo diff)
Concorrência: protegida (clique duplo travado por `noAr` e coberto por teste; segundo DELETE que recebe NAO_ENCONTRADO vale como apagada; 202 atrasado não regrava o pedido da apagada)
Índice e paginação: ok (nenhuma query nova; o apagar passa a fazer uma leitura da conversa a menos, 1 em vez de 2)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum código novo de servidor)
Bloqueantes: nenhum
Recomendações:
- apps/web/src/areas/professor/assistente/GerirConversa.tsx:169 — caso sem teste: a professora confirma o apagar, sai da conversa e volta a ela antes de o DELETE responder. O `forget` da tela antiga roda com a tela nova da mesma conversa montada. Sem nada na memória da aba que force o redesenho, a apagada pode continuar visível até a próxima leitura. Vi isso só na leitura do código, não reproduzi. O `removeQueries` com essa tela montada já existia antes da correção, e o efeito é só de tela. Um caso em Conversa.test.tsx decide se precisa de ajuste.
```

Conferi o achado que era meu na 10.0, a releitura da conversa recém-apagada, e ele está corrigido. O teste "o último pedido, o cartão e as gerações da apagada saem da memória da aba, sem a conversa ser lida de novo" cobra uma leitura só. Rodei os testes de unidade de `apps/web/src/areas/professor` a partir da raiz: 91 arquivos e 1783 testes, todos passaram. Não rodei as mutações da tarefa nem o e2e.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-23 11:36:45 · `tasks/correcoes/2026-12-23-apagar-rele-a-conversa.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo. O diff só muda a tela (`apps/web`), sem migration, rota nem DTO. Ele trata da conversa da própria professora no cache e na memória da aba.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok, sem mudança no servidor. Voltar ao endereço da apagada pergunta de novo à API, e a tela diz "Esta conversa não existe mais."

**Logs:** limpos, nenhum log novo.

**Auditoria:** não se aplica a este diff. O `DELETE` não mudou.

**Envio externo:** nenhum novo.

**Seed/fixture:** sintético.

**Conferido desde a 1ª rodada**
- **Correções exigidas:** não havia bloqueante. Minha recomendação, o `202` da geração do cartão que chega depois de apagar, virou teste.
- **Sair e voltar com o apagar no ar:** antes, a apagada podia continuar na tela. Agora `resetQueries` (`GerirConversa.tsx`, `onSuccess` da mutação) esvazia o dado e avisa a tela nova, que lê de novo e recebe o 404.
- **Tela do pedido ainda montada:** `removeQueries` e `forget` rodam na mesma passada da navegação. Os dois caminhos limpam o cache e a memória da aba.
- **Troca de escola com o apagar no ar:** a resposta atrasada só age sobre o id da apagada. O teste novo prova que o pedido, o cartão e a geração da sessão nova ficam intactos, sem "Conversa apagada." para a pessoa seguinte.
- **Execução:** rodei os casos de "apagar a conversa" em `Conversa.test.tsx` e os 14 passaram. `apps/` está igual ao commit `13a807ac`. Não reexecutei as mutações listadas na correção.
- **Fotos:** li as 11, e nenhuma mostra nome, matrícula ou conteúdo de aluno. Depois de apagar, o Início traz só "Conversa apagada.", sem título nem texto da conversa.

**Pergunta de fechamento:** o diff não muda o que o servidor guarda nem para onde envia. A resposta sobre um aluno continua a mesma de antes.

**Bloqueantes:** nenhum

**Recomendações:**
- **Refazer duas fotos do Início da escola cheia.** `professora--professor-nova-conversa--computador.png` e `professora--professor-nova-conversa--celular.png`, em `.processo/vitrine/`, não mostram o Início. Mostram "Não foi possível carregar esta parte do Turmma" (texto em `apps/web/src/routes.tsx:66`).
  - Não há vazamento: a tela de erro é curta e sem dado.
  - Parece falha passageira da captura. As fotos são de 11:34:58, 19 segundos depois da última gravação em `memoria-do-professor.ts`, e o mesmo Início aparece normal às 11:35:01 (escola vazia) e às 11:35:15 (depois de apagar). Não confirmei a causa.
  - Se o erro se repetir na nova captura, é defeito a investigar.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-23 11:36:55 · `tasks/correcoes/2026-12-23-apagar-rele-a-conversa.md`

VEREDITO: **APROVADO**

**Caminhos de escrita em Nota:** nenhum neste diff. A mudança fica só em `apps/web`, sem tocar API, worker, seed, importação ou webhook. Todos com autor humano? Não se aplica: a tarefa não cria nem altera caminho de escrita, e não reauditei os que já existem.
**Decisão autônoma sobre aluno:** ausente. Nenhum dado de aluno entra na mudança.
**Aprovação registrada:** ok, sem alteração. Apagar a conversa não aprova nem publica nada, e o diálogo avisa: "O que você criou nela continua em Criados."
**Supervisão do tutor:** ok, não tocada. A conversa apagada é a da professora com o Assistente de ensino, não a de um aluno com o Tutor.
**Autonomia declarada e visível:** sim, sem alteração.

**Bloqueantes:** nenhum.

**Recomendações:**
- **Refazer duas fotos antes da validação.** `.processo/vitrine/professora--professor-nova-conversa--computador.png` e a `--celular.png` não mostram o Início da escola cheia. Mostram "Não foi possível carregar esta parte do Turmma", texto que vem de `apps/web/src/routes.tsx:65`.
  - Não parece defeito desta correção: 17 segundos depois, o Início da mesma escola aparece inteiro em `professora--conversa-depois-de-apagar--computador.png` e na `--celular.png`.
  - Foram as primeiras fotos da rodada, 19 segundos depois da última gravação em `memoria-do-professor.ts`. A causa provável é o servidor de desenvolvimento ainda recarregando, mas não confirmei.

**O que conferi nesta rodada**
- **Correções exigidas:** não havia nenhuma da 1ª rodada. O código em `apps` é o mesmo do diff que recebi.
- **Sair e voltar com o apagar no ar:** a tela nova lê de novo e diz que a conversa não existe mais. A professora não fica vendo como viva uma conversa que já apagou.
- **Troca de escola com o apagar no ar:** a resposta atrasada não mexe na memória da sessão nova, e há teste para isso.
- **Testes:** rodei os casos de "apagar" em `Conversa.test.tsx` e os 16 passaram. Não rodei as mutações nem o e2e.
- **Fotos:** li as 11. Nas 9 que mostram a tela esperada:
  - O Assistente aparece com nome de função e selo "IA" no Início e na resposta da conversa aberta.
  - O aviso "O Assistente é uma IA e pode errar · Nada chega à turma sem você aprovar" está no Início e na conversa. Na foto do celular depois de apagar, a barra de baixo cobre a segunda linha dele.
  - Não há nota, conceito nem sugestão de nota.
  - "Cancelar" e "Apagar" têm o mesmo tamanho, e nada dificulta sair ou induz uso.

## test-engineer · 2ª rodada · APROVADO · 2026-12-23 11:37:30 · `tasks/correcoes/2026-12-23-apagar-rele-a-conversa.md`

VEREDITO: APROVADO

Auditei o diff desde a 1ª rodada e o que ele afeta. `Conversa.test.tsx` passou inteiro (99 de 99). Não apliquei mutação nenhuma: conferi os blocos do documento pela leitura.

**Cenários exigidos:**
1. Apagar com a tela montada: a apagada sai do cache e da memória da aba, sem ser lida de novo.
2. A resposta do apagar chega com a professora já em outra conversa.
3. Ela sai e volta à mesma conversa com o apagar no ar (achado do `infra-guardian` na 1ª rodada).
4. O `202` atrasado do pedido e o da geração do cartão chegam depois do apagar.
5. O pedido do Início, ainda no ar, segue para a conversa que nasceu.
6. Isolamento: troca de escola com o apagar no ar.
7. Permissão: `DELETE` de conversa que não é dela ou não existe mais.
8. Clique duplo em apagar, e falha do apagar.

**Cobertos:** todos, em "apagar a conversa (10.0)".
- **1:** "o último pedido, o cartão e as gerações da apagada saem…" cobra uma leitura só e que a geração da conversa B fique. "a apagada sai do cache…" cobra a releitura das outras.
- **2:** "a resposta do apagar que chega com ela já em outra conversa…" agora deixa a segunda leitura presa. Com isso, "PERGUNTA ANTIGA" na tela só poderia vir do cache.
- **3:** "sair da conversa e voltar a ela com o apagar no ar…" cobra a frase "Esta conversa não existe mais." e exatamente duas leituras no total.
- **4 e 5:** "o 202 que chega depois de apagar…" e "o 202 da geração do cartão…". O segundo falha se a limpeza da geração sair, porque o ciclo passaria a `esperando`.
- **6:** "a troca de escola com o apagar no ar…" cobra que o pedido, o cartão e a geração da sessão nova fiquem, sem aviso nem foco.
- **7:** na tela, "o `DELETE` que responde `NAO_ENCONTRADO` vale como apagada". A autorização é da API, que este diff não toca.
- **8:** "o clique duplo manda um pedido só…", com dois cliques sem espera entre eles, e "a falha deixa o diálogo aberto…".

**Mutações:** os 15 blocos correspondem ao `git diff`, e não achei cláusula nova sem bloco. Os blocos novos cobrem trocar `resetQueries` por `removeQueries`, tirá-lo e inverter a ordem com o `forget`. A asserção que cada um cita é a que a cláusula sustenta. O documento declara que a ordem entre `navegar` e `removeQueries` não é cobrada por teste, e isso é aceitável porque ele afirma que o resultado não muda.

**Outras checagens:** não há `.skip`, `.only` nem teste comentado. A rede é falsa, e o cliente de consultas, a memória da aba e o roteador são os reais. Nenhum provedor pago é chamado. As fotos do diálogo e do Início depois de apagar batem com o que os testes afirmam.

**Bloqueantes:** nenhum.

**Recomendações:**
- `Conversa.test.tsx:1677`: o caso de sair e voltar só roda sem nada guardado na aba. Repeti-lo com `guardarDaApagada()` provaria que continua sendo uma leitura só quando a limpeza da memória também redesenha a tela. A causa descrita no documento cita esse caminho.
- `Conversa.test.tsx:1695`: a troca de escola não cobre um pedido da sessão nova ainda no ar (`etapa: 'enviando'`). Seria a prova direta de que `esquecerConversa` não derruba o envio dela em `ENVIOS_DA_SESSAO`. Hoje isso só é provado dentro da mesma sessão, pelo caso do `202` do Início.

Arquivos relevantes:
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx`
- `apps/web/src/areas/professor/assistente/GerirConversa.tsx`
- `apps/web/src/areas/professor/assistente/memoria-do-professor.ts`
- `tasks/correcoes/2026-12-23-apagar-rele-a-conversa.md`

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-23 11:37:31 · `tasks/correcoes/2026-12-23-apagar-rele-a-conversa.md`

VEREDITO: APROVADO
Tela vista: sim (13 fotos lidas: as 11 indicadas, cheia e vazia, mais 2 que refiz do Início cheio)

As duas primeiras fotos do Início na escola cheia (`professora--professor-nova-conversa--*`) mostravam "Não foi possível carregar esta parte do Turmma". Fotografei de novo e a tela carregou normalmente nas duas larguras. O diff não toca rota nem carregamento, então tratei como falha pontual e não como defeito.

Estados: ok. No caso que esta rodada muda (sair, voltar e o apagar responder depois), a tela passa por "Carregando a conversa…" e termina em "Esta conversa não existe mais.", com "Começar uma nova". Carregando e erro foram conferidos pelo código e pelo teste. `Conversa.test.tsx` passou, 99 de 99.

Acessibilidade: ok. Quando a tela nova não encontra a conversa, o foco vai para "Começar uma nova", pelo efeito que já existia. Nas fotos, depois de apagar pelo caminho normal, o foco está na caixa de pedido e o aviso "Conversa apagada." aparece.

Chromebook fraco: ok. O caminho alterado faz uma única releitura da conversa apagada (o teste cobra duas leituras no total) e não acrescenta dependência nem lista. Não testei com throttling.

Celular: ok para este diff. A 360 px não há rolagem horizontal, e o diálogo mostra o título da conversa, a consequência e os botões empilhados e grandes.

Ação oficial protegida: sim. Apagar pede confirmação, mostra qual conversa é, avisa que não dá para desfazer e diz o que continua em Criados.

Bloqueantes: nenhum.

Recomendações:
- A 360 px, a caixa de pedido ainda cobre "Usar a ferramenta" e "Só conversar" em `professora--conversa-aberta--celular.png`. Está fora deste diff e já está registrado no `TODO.md`, com dono. Pelo código, a caixa fica num `StickyFooter` (`apps/web/src/areas/professor/assistente/Conversa.tsx`, por volta da linha 354). Não confirmei se a rolagem mostra as duas opções.
