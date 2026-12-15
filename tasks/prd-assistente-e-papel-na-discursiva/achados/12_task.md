# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-15 03:25:22 · `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova, nenhuma migration. As tabelas que esta tarefa lê (`entrega` e `atividade_aplicada`, pelo lote) já existiam e não mudaram.

Queries verificadas:
- `apps/api/src/atividade/correcao/correcao.service.ts:251`: o campo novo `modo` sai do objeto `lote` que `correcoes.loteDaAplicacao(atividadeAplicadaId)` já devolvia (linha 238). Essa consulta continua passando por `#lotes`, com escola e ano tirados do contexto autenticado. Nenhuma consulta nova, nenhum parâmetro vindo do cliente, nenhum `@Unscoped()`.
- `apps/web/src/areas/professor/prova-no-papel/api.ts`: o `GET` e o `PUT` de `…/papel/alunos/:alunoId/discursivas[/:numero]` são endpoints da tarefa 8.0 que já existiam. Nenhum deles manda `escolaId` no corpo nem na query string. A rota nova `/lancar-discursivas/:atividadeAplicadaId` (em `apps/web/src/paths.ts`) leva só o id da aplicação, que é UUID.
- `e2e/support/atividade-db.ts`: o seed busca turma e disciplina filtrando por `escola_id`, e os métodos novos da classe de teste chamam a API com o token da professora.
- `packages/shared/src/atividade/correcao.ts`: `modo` entrou como enum opcional na resposta. Diz onde a prova foi feita e não revela nada de outra escola.

Teste de isolamento: presente e efetivo. Nada novo de repository ou de endpoint pedia teste próprio. O isolamento continua sendo o do `GET …/correcao` e o das rotas de lançamento da 8.0, que já têm teste. A asserção nova em `apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts:184` confere `papel_foto` contra `online_objetiva`, o que prova que o `modo` vem do lote certo.

Bloqueantes: nenhum

Recomendações:
- `apps/web/src/areas/professor/routes.tsx:72`: o comentário "A `key` pela aplicação e pela questão…" ficou em cima da rota nova `LancarDiscursivas` em vez da rota `Corrigir`. Basta subir a rota nova para antes do comentário, ou dar a ela um comentário próprio.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-15 03:25:27 · `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. A tarefa só mexe na tela e acrescenta o campo de leitura `modo` ao `GET …/correcao`. O lançamento grava o nível por critério que a professora marca, pelo `PUT …/papel/alunos/:alunoId/discursivas/:numero` da tarefa 8.0. Nota continua nascendo só pela aprovação do lote. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Nesta tarefa nenhuma saída de IA chega ao aluno. A devolutiva é escrita pela professora, nenhum nível vem marcado pelo sistema, e o lote continua dependendo de "Aprovar N correções", com o diálogo mostrando corrigidas, em branco, "Sem correção cega" e quem corrigiu. "Rever correção" é uma ação oficial com diálogo de confirmação e guarda a versão anterior (`LancarDiscursivas.tsx:420-433`).

Supervisão do tutor: ok. A tarefa não toca no tutor.

Autonomia declarada e visível: sim. Não mudou nesta tarefa.

Bloqueantes: nenhum.

O que conferi:
- **Discursiva e redação sem nota proposta (D55, regra 70, item 2a).**
  - Na tela nova não há texto do aluno, nada vem preenchido e nenhuma chamada vai à IA (`lancar-discursivas.ts:45-51`: rascunho vazio ou o que a própria professora já lançou).
  - No Aprovar do papel, a assinatura e o selo de IA não aparecem e o texto diz "O Assistente não corrige nem sugere nível" (`aprovar.ts`, `APOIO_DAS_DISCURSIVAS_NO_PAPEL`).
- **Fotos da tela.** Nenhuma mostra nota, conceito, pontuação nem sugestão.
  - `professora--professor-lancar-discursivas-…--computador.png` mostra só rubrica, "Em branco" e devolutiva vazia.
  - `professora--professor-aprovar-…--computador.png` e `--celular.png` mostram o "Faltam 2 discursivas" como link para o lançamento.
  - `professora--professor-turmas-…--computador.png` mostra o botão "Lançar as discursivas".
  - A escola vazia (`vazia--…`) mostra "Este lançamento não está disponível" sem confirmar que o registro existe.
- **Teste que prova.** O e2e `e2e/professor-lancar-discursivas.spec.ts:221` confere a tela inteira contra `VOCABULARIO_DE_NOTA`, com a rubrica 6 × 6. O teste de unidade `LancarDiscursivas.test.tsx:157` confere a mesma ausência.
- **Supervisão e medição do professor (regra 70, itens 7, 8 e 9).** Nada de indicador de professor, de comportamento ou de navegação do aluno.

Recomendações:
1. O caso "na prova sem objetiva, o topo e o porquê" em `Aprovar.test.tsx` pode conferir o texto do lote do papel contra `VOCABULARIO_DE_NOTA`, como já faz o spec da tela nova. Hoje a ausência de nota no Aprovar do papel está provada pela foto, mas não por um teste dedicado.
2. A pendência que já está no `TODO.md` (a rota online `/professor/corrigir/:id/:numero` abre para uma prova do papel) não é falha da regra 70, porque não há IA nesse caminho. Vale fechá-la antes do piloto, para a professora não ver uma tela de "correção resposta por resposta" com todos em branco, que contradiz o texto do Aprovar no papel.

Arquivos relevantes:
- apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
- apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
- apps/web/src/areas/professor/atividades/Aprovar.tsx
- apps/web/src/areas/professor/atividades/aprovar.ts
- e2e/professor-lancar-discursivas.spec.ts

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 03:25:40 · `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

VEREDITO: APROVADO

O backend ganhou um campo só: `modo` na resposta do `GET …/correcao`, que é um enum e não é dado de pessoa. O resto é tela, que usa o `GET` e o `PUT` por aluno da 8.0, sem mudança. A autorização por objeto e o "não encontrado" igual para tudo ficam onde já estavam.

Campos pessoais tocados: nenhum campo novo. A tela nova mostra o nome do aluno, que já existia (`DiscursivasDoAlunoNoPapelResponse.aluno.nome`), só para a professora da turma. Mostra também os níveis e a devolutiva que a própria professora escreveu. Não há texto do aluno nem nada gerado por IA.

Fora da tabela de dados do docs/lgpd.md: nada. `modo` é atributo da aplicação, não da pessoa.

Autorização por objeto: ok.
- `apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts:25-28` e `:43` respondem o mesmo `NAO_ENCONTRADO` para prova online, aluno que faltou, aluno de outra aplicação ou escola, id inexistente e aplicação ainda aberta. Trocando o `alunoId` ou o `atividadeAplicadaId`, ninguém de fora passa.
- O `modo` que o `GET …/correcao` ganhou vem do próprio lote (`apps/api/src/atividade/correcao/correcao.service.ts:251`), dentro do escopo que já existia.
- As fotos da escola vazia (`vazia--professora--professor-lancar-discursivas-…--computador.png`, `vazia--professora--professor-aprovar-…--celular.png`) mostram a aplicação de outra escola com o mesmo estado neutro. O texto não confirma que ela existe (`apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx:78-79`).

Logs: limpos.
- Não há `console`, `logger`, `localStorage` nem `sessionStorage` nos arquivos novos ou alterados.
- O endereço leva só o id da aplicação (`apps/web/src/paths.ts:33`), sem nome nem id de aluno.
- O rascunho fica só em memória (`apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx:106`) e se esvazia quando a escola ou a pessoa muda (`apps/web/src/areas/professor/atividades/vida-da-tela.ts`).
- A leitura do aluno tem `gcTime: 0` (`apps/web/src/areas/professor/prova-no-papel/api.ts:95`).
- O erro do salvar mostra texto, nunca o código (`apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts`, `textoDaFalhaDoLancamento`).

Auditoria: presente. A tarefa não cria ação nova que a exija. A reabertura ("Rever correção") manda o `reabrir` pelo mesmo `PUT` da 8.0, que passa por `corrigirDiscursiva`, onde já estão a versão e o registro. A tela confirma antes de mandar (`apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx:420-434`).

Envio externo: nenhum. Não há IA nesta tarefa, e nenhum campo chega preenchido pelo sistema (D55).

Seed/fixture: sintético.
- `e2e/support/atividade-db.ts` gera a rubrica e o enunciado sintéticos.
- O spec cria alunos fictícios ("Ana Souza", "Bia Lima", "Caio Rocha").
- As fotos mostram "Colégio sintético da vitrine", "Aluno Sintético Caio 26d7a9ef" e "Professora Sintética Helena".
- Nenhuma foto mostra matrícula, e-mail ou outro dado de aluno além do nome, que é para a professora da turma.

Pergunta de fechamento: a tarefa não muda a resposta. O lançamento continua nas tabelas de correção da 8.0, que o arquivo do titular já cobre, e não há envio novo para lugar nenhum.

Bloqueantes: nenhum.

Recomendações:
1. `TODO.md` (seção 12.0): as rotas online `…/discursivas/:numero/respostas` não filtram por `modo`. Pela URL direta `/professor/corrigir/:id/:numero`, uma prova do papel abre a tela de correção online. Não vaza nada, porque é a mesma professora autorizada e no papel não há texto de aluno. Mesmo assim, a correção já registrada (a rota responder `NAO_ENCONTRADO` para `papel_foto`) deixa a superfície menor e deve ser feita.
2. `folhasQueryOptions` (lista com o nome dos alunos, anterior à tarefa) não tem `gcTime: 0`, ao contrário da leitura por aluno. Avaliar a mesma higiene de cache para a lista, que agora também abre esta tela.
3. Nos specs, prefixar os nomes de aluno com "Sintético", como a vitrine já faz, para não deixar dúvida de que são fictícios.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-15 03:25:52 · `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova (só a tela do professor depois de a prova encerrar; a rota de API e as tabelas não mudaram)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx:225-228`: cada "Salvar e ir para o próximo aluno" faz a tela reler `GET …/papel/folhas`, a lista inteira da turma, e marca a correção do lote como desatualizada. Com uma professora por prova, a carga é pequena. Se a tela ganhar mais pontos de releitura, vale juntar as releituras ou atualizar o `setQueryData` só da contagem do aluno salvo, em vez de reler a lista inteira.
- Mesmo arquivo, linhas 216-219: quando o salvamento falha sem se saber se gravou (`isSalvamentoIncerto`), o salvar principal não relê a leitura do aluno; só relê no `CONFLITO`. O `PUT` é idempotente antes da aprovação, então salvar de novo não duplica nada. Mesmo assim, para ficar igual ao `useReverNoPapel` (linha 456), a leitura também poderia ser relida nesse caso, para mostrar o que o servidor gravou.
- O backend só ganhou `modo: lote.modo` na resposta (`apps/api/src/atividade/correcao/correcao.service.ts:251`). O campo é opcional em `packages/shared/src/atividade/correcao.ts`, então o cliente antigo continua lendo a resposta. O `lote.modo` já estava sendo lido, então não há consulta nova.
- O `PUT` e o `GET` do lançamento passam pelo `RateLimitGuard` global, por usuário e por escola. A corrida do lançamento duplo já tem teste em `apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts:315-344`, e o duplo clique no cliente está coberto em `LancarDiscursivas.test.tsx:437` e `:650`.
- O cenário de carga (`infra/k6/`) não precisa mudar, porque a tarefa não mexe no caminho do aluno durante a prova.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-15 03:25:57 · `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

VEREDITO: APROVADO
Tela vista: sim (14 fotos lidas: a nova tela "Lançar as discursivas" no computador e nos 3 pedaços do celular, e a "Prova no papel" encerrada no computador e no celular. Também li o Aprovar no computador e no celular, e as duas telas no estado vazio, nos dois tamanhos). Fotografei de novo o Aprovar e o resultado bate com o das fotos recebidas. Não fotografei o diálogo de aprovar, porque o botão estava desligado com "Faltam 2 discursivas". Conferi esse diálogo pelo código (`aprovar.ts:255-306`) e pelo e2e.

Estados: ok
- Carregando: `LoadingState` na lista (`LancarDiscursivas.tsx:77`) e em cada aluno (`:264`).
- Erro: `ErrorState` com "Tentar de novo" na lista (`:81`) e no aluno (`:262`). A falha de um aluno não prende a professora nele, porque a barra continua existindo (`:284`).
- Vazio: "Nenhum aluno para lançar" (`:120`) diz o porquê e o caminho. "Este lançamento não está disponível" está nas fotos vazias.
- Com dado: nas fotos da escola cheia.

Acessibilidade: ok.
- Há um `fieldset` e uma `legend` por critério, e a "Em branco" e a devolutiva têm rótulo.
- O foco vai ao nome do próximo aluno depois de salvar (`:97-100`). A rubrica mostra o foco com `focus-within:outline-foco`, e o miolo que rola é alcançável por Tab (`tabIndex={0}` com rótulo, `:259`).
- A hierarquia de títulos é h1, h2 (aluno) e h3 (questão).
- O erro usa `role="alert"` e o botão desligado tem `aria-describedby` com o porquê.
- O e2e inclui `seriousViolations`.

Chromebook fraco:
- Não há lista longa: a tela mostra um aluno por vez.
- Não há imagem nem upload.
- A página não rola a 1366 × 768 (a vitrine confirma, e o e2e 6 × 6 mede o botão com `toBeInViewport({ ratio: 1 })`). O miolo rola por dentro.
- Não rodei throttling de CPU nem de rede nesta rodada; o e2e roda nos dois projetos.

Celular:
- Sem rolagem lateral e sem corte nas fotos de 360 px.
- Os alvos têm 44 px: níveis da rubrica, "Em branco", links e botões da barra. O e2e mede isso.
- Não há hover nem atalho.
- O fluxo não exige celular.
- Nas fotos de celular da nova tela e do Aprovar, o rodapé grudado (`sticky`) aparece no meio da imagem e esconde "Questão 2" e o cartão "Discursivas corrigidas". Isso é efeito da captura da página inteira, não corte de conteúdo. O desktop mostra as duas linhas e o cartão, e o código só tem `overflow-hidden` com cantos arredondados na lista (`Aprovar.tsx:~471`). Vale o código.

Ação oficial protegida: sim.
- "Rever correção" abre um `ConfirmDialog` `oficial` que diz o aluno e a questão antes de reabrir (`LancarDiscursivas.tsx:420-433`).
- O Aprovar continua com o diálogo de resumo. No papel, "Correção às cegas" passa a dizer "Sem correção cega: no papel você lança pelo nome" (`aprovar.ts:255`).
- O botão fica desligado enquanto faltam discursivas e a API é quem libera.
- O salvar do lançamento é rascunho, não ato oficial: a aprovação continua no Aprovar.

Conformidade com a D55:
- Nenhum campo vem preenchido pelo sistema.
- Não há selo de IA, porque a IA não participa.
- O texto "O Assistente não corrige nem sugere nível" está visível.
- O e2e confere a ausência do vocabulário de nota.

Bloqueantes: nenhum.

Recomendações (não bloqueiam):
1. `apps/web/src/areas/professor/routes.tsx:70-73`. O comentário "A `key` pela aplicação e pela questão…" é da `Corrigir` e ficou acima da rota nova. Mova a rota nova para antes do comentário, ou escreva um comentário próprio.
2. `LancarDiscursivas.tsx:79` (foto `vazia--…lancar-discursivas…`). O "Este lançamento não está disponível" explica, mas não leva a nenhum passo dentro do cartão. O "Voltar para a correção" está só no cabeçalho. Considere pôr `acao` com o link no próprio `EmptyState`, como pede a regra de que o vazio convide.
3. A 360 px a barra presa ocupa cerca de 185 px, com o texto do porquê e dois botões empilhados, mais a barra de baixo da casca. Sobra uma janela curta para a rubrica. Funciona, mas vale medir com uma rubrica 6 × 6 no celular e, se ficar apertado, deixar o texto do porquê numa linha só ou recolhido.
4. As fotos de página inteira no celular, com rodapé `sticky`, saem distorcidas. A Mesa deve saber disso para não repetir a leitura errada em outra rodada.
5. A tela Aprovar rola 816 px a 1366 × 768. Isso é o que `docs/interface.md` já diz ("rola, como documento de leitura"), e nenhum RF do `prd.md` exige o contrário (não há `1366` nele). Não é achado.

Arquivos relevantes:
- `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx`
- `apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts`
- `apps/web/src/areas/professor/atividades/Aprovar.tsx`
- `apps/web/src/areas/professor/routes.tsx`

## revisor-geral · 1ª rodada · APROVADO · 2026-12-15 03:26:21 · `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**Escopo.** As subtarefas 12.1 a 12.5 estão feitas e nada da 13.0 (o resultado do aluno) entrou. Dois arquivos previstos não foram tocados, `e2e/professor-aprovar.spec.ts` e `e2e/roteiro-da-demonstracao.spec.ts`. A tarefa diz por quê na tabela "Arquivos além dos previstos", e o motivo confere com o código.

**Aderência à Tech Spec.** As duas divergências estão escritas nos três lugares: `techspec.md` §4 ("O que o Aprovar faz no papel (12.0)"), `cenarios.md` §6 ("O Aprovar no papel (tarefa 12.0)") e `docs/interface.md` §1.10 Parte D. São elas: o `GET …/correcao` passa a devolver `modo`, e no papel o Aprovar não mostra o "Corrigir" por questão nem o "Rever correção" por resposta. O servidor lê `modo` do próprio lote da aplicação, e `aprovar-no-papel.int.test.ts` confere `papel_foto` e `online_objetiva`.

Recomendações:
1. `apps/web/src/areas/professor/routes.tsx:72`: a rota nova entrou entre o comentário "A `key` pela aplicação e pela questão…" e a rota `corrigir`. O comentário agora parece falar da `LancarDiscursivas`, cuja `key` é só a aplicação. A rota nova deve ir para antes do comentário.
2. `e2e/support/atividade-db.ts`, `marcarPresenteNoPapel`: é código morto. Nenhum spec o chama, e o spec novo usa `lancarAMaoDe(…, [])`, que faz o mesmo `PUT`. Usar um ou outro e apagar o que sobrar.
3. No mesmo arquivo, `lancarDiscursivaDe`, `lancarAMaoDe` e `marcarPresenteNoPapel` repetem a mesma busca do `alunoId` pelo nome. Vale um helper privado só para isso.
4. `tasks/prd-assistente-e-papel-na-discursiva/cenarios.md:162`: a linha "Lançar as discursivas (nova)" ainda dá como e2e o `professor-prova-no-papel.spec.ts`, mas a tarefa usa `e2e/professor-lancar-discursivas.spec.ts`. Trocar o nome do arquivo na célula.
5. Depois de um `CONFLITO` e da reabertura, a tela volta ao rascunho antigo da professora (`rascunhos[chave]`), e não à versão que o servidor reabriu. O teste afirma isso ("o que ela tinha marcado continua e é o que se salva"), mas a Parte D do `docs/interface.md` não diz. Acrescentar uma frase ali, para a validação não ler como defeito.
6. `apps/web/src/areas/professor/atividades/Aprovar.tsx` agora importa `TITULO_DO_LANCAMENTO` de `prova-no-papel/lancar-discursivas`, que por sua vez importa `atividades/corrigir` e `atividades/prova-online`. Isso cruza as pastas nos dois sentidos, sem ciclo hoje. Se a pasta `atividades` não deve depender de `prova-no-papel`, o rótulo pode morar em `paths.ts` ou em `aprovar.ts`.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-15 03:28:02 · `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

VEREDITO: REPROVADO

Cenários exigidos:
- **Caminho feliz:** a professora lança aluno por aluno, a partir da Prova no papel encerrada e do "Faltam N" do Aprovar, e depois aprova com o resumo do papel.
- **Bordas:**
  - Aluno que faltou não entra no lote.
  - Dois alunos com o mesmo nome.
  - Discursiva em branco.
  - Devolutiva só de espaços.
  - Teto da devolutiva.
  - Último aluno e lote vazio.
  - Lançamento alterado depois de aprovado (reabrir).
  - CONFLITO quando a aprovação chega no meio do lançamento.
  - NIVEL_INVALIDO na segunda de duas discursivas.
  - Salvar ou reabrir sem saber se gravou (queda de rede).
  - FUNCAO_SUSPENSA ao reabrir.
  - Rubrica 6 × 6 a 1366 × 768 e a 360 px.
- **Carga e concorrência:**
  - Clique duplo em "Salvar" e em "Reabrir a correção".
  - Leitura do aluno anterior que chega atrasada.
  - Resposta que chega depois de a escola mudar ou de a professora sair da tela.
- **Permissão:** o 404 vira "lançamento não disponível".
- **Isolamento:** o do GET e do PUT da 8.0; o `modo` sai do próprio lote (`aprovar-no-papel.int.test.ts`).

Cobertos:
- Cada linha da tabela de testes tem o seu caso, citado pelo nome, em `LancarDiscursivas.test.tsx`, `Aprovar.test.tsx`, `aprovar.test.ts` e `e2e/professor-lancar-discursivas.spec.ts`.
- Os dois cliques duplos são concorrência de verdade: dois `fireEvent.click` no mesmo `act`, e a asserção é de um `PUT` só.
- O que chega fora de ordem tem a ordem forçada com pedido preso (`segurada()` e `gate()`).
- Não há `.skip`, `.only` nem teste comentado. O único mock (`aoTrocarDeSessao`) só dispara a troca de sessão e não esconde regra.
- Os 233 casos das cinco suítes de unidade estão verdes.
- `--faltando` responde 0 linhas, mas a ferramenta não enxerga predicado com `!` sozinho nem `===` atribuído a variável ou passado como propriedade. A leitura à mão achou as linhas abaixo.

Bloqueantes:
1. **`apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts:80`**, `discursivas.filter((discursiva) => !isAprovada(discursiva))` em `estadoDoAluno`.
   - É cláusula nova sem bloco, e nenhum teste falha sem ela. A mutação `.filter(() => true)` sobrevive.
   - No caso "`CONFLITO`: a frase da aprovação no meio", depois do conflito a discursiva relida vem aprovada com `[0,0]`, mas o rascunho `[2,1]` continua guardado. Sem o filtro, ela entra em `aSalvar`, o botão passa a dizer "Salvar e ir para o próximo aluno" e um clique manda outro `PUT`, que leva CONFLITO de novo.
   - O caso não confere o botão entre o conflito e a reabertura.
   - **Correção exigida:**
     - Nesse caso, antes de "Rever correção", afirmar que o botão diz "Ir para o próximo aluno" e que nenhum `PUT` novo sai.
     - Acrescentar o bloco `- ... !isAprovada(discursiva))` / `+ ... true)` citando esse caso.
2. **Cláusulas novas sem bloco que os testes atuais já matariam.** Falta só o bloco no documento:
   - `lancar-discursivas.ts:49`, `emBranco: correcao?.niveis === null`. Matado por "a em branco já lançada abre marcada".
   - `lancar-discursivas.ts:87`, `abertas.some(({ rascunho }) => !isCompleta(rascunho))`. Matado por "o botão fica desligado enquanto falta um critério".
   - `LancarDiscursivas.tsx:126`, `const ultimo = posicao === alunos.length - 1`. Matado por "no último aluno:".
   - `LancarDiscursivas.tsx:174`, `primeiro={posicao === 0}`. Matado por "no primeiro aluno, "Anterior" fica desligado". O bloco que já existe tira a propriedade `primeiro`, mas não muda esta comparação.
   - **Correção exigida:** um bloco para cada uma, com o caso acima.
3. **`lancar-discursivas.ts:83`**, `.filter(({ rascunho }) => isCompleta(rascunho))`. É cláusula nova sem bloco nem justificativa.
   - Pela minha leitura é mutação equivalente: quando há discursiva incompleta, `faltaMarcar` já desliga o botão e o rótulo não muda.
   - **Correção exigida:** pôr o termo na lista "ficam sem bloco", com esse motivo, ou ter um bloco cujo caso falhe.

Recomendações:
- A coluna "O que distingue" da primeira linha diz "devolutiva de espaços sobre devolutiva escrita", mas "devolutiva só de espaços vai nula" digita espaços num campo vazio. Falta o caso do lançamento com "Bom trabalho." trocado por espaços, que deve mandar `devolutiva: null`.
- Na tabela, "a rubrica 2 × 2" não confere com a `RUBRICA` do teste, que tem 3 níveis e 2.
- O e2e "o "Faltam N discursivas" do Aprovar leva à tela" só confere os rótulos do diálogo. Afirmar também os valores (2 corrigidas, 1 em branco) prova as contas da API de ponta a ponta.
- `LancarDiscursivas.tsx:452`, `recarregarDepoisDoLote` depois de reabrir, não tem caso que prove que o Aprovar, as entregas e o sino releem.
- `LancarDiscursivas.tsx:227`, que invalida `correcaoDoLote`, é redundante com o `gcTime: 0` daquela consulta. Pode sair, ou ficar com um comentário.

Arquivos:
- apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
- apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
- apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx
- e2e/professor-lancar-discursivas.spec.ts
- tasks/prd-assistente-e-papel-na-discursiva/12_task.md

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-15 03:55:31 · `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

VEREDITO: APROVADO
Tela vista: sim (12 fotos lidas: lançamento, Aprovar e painel da prova no papel, no computador e no celular, na escola cheia e na vazia, com as 3 partes do lançamento no celular)
Estados: ok. Carregando e erro não aparecem na vitrine. Confiro-os pelo código e pelos testes que o diff acrescentou, e os mantive como na rodada 1. O vazio convida a continuar: "Este lançamento não está disponível" e "Esta correção não está disponível" dizem o porquê e trazem o link de volta.
Acessibilidade: ok. Cada critério é um `fieldset` com legenda, "Em branco" e a devolutiva têm rótulo, o foco é visível nas fotos e o contraste está dentro do padrão da pele. O diff desta rodada não mexe em nenhuma dessas peças.
Chromebook fraco: ok. O lançamento a 1366 × 768 não rola a página, só a lista de discursivas por dentro. A tela não carrega imagem, porque o lançamento é pela folha. O diff só acrescenta testes, o e2e e o movimento de um comentário.
Celular: ok. As fotos de 360 px não têm rolagem horizontal nem texto cortado. A rubrica vira coluna, e o botão principal e os da barra têm 44 px. Nada depende de hover. A cobertura de celular continua no e2e `professor-lancar-discursivas.spec.ts`.
Ação oficial protegida: sim.
- Aprovar abre o diálogo com as contas do servidor (corrigidas, em branco e "Sem correção cega").
- O e2e agora afirma as contagens 1 e 1.
- Com "Faltam 2 discursivas", "Aprovar 0 correções" fica desabilitado e o motivo está escrito ao lado.
- Reabrir a correção passa por confirmação, que diz o aluno e a questão.
- O D55 está respeitado: nenhuma frase da tela do papel fala em nota, conceito ou pontuação, e o teste novo em `Aprovar.test.tsx` prova isso com o vocabulário do e2e. Nenhuma saída de IA aparece nessas telas.

Bloqueantes: nenhum.
- `/professor/aprovar/…` rola a 816 px, e isso não bloqueia. O PRD (linha 837) e o `docs/interface.md` dizem que o Aprovar rola como documento de leitura, com a barra presa e o botão à vista. Só a tela Corrigir tem de caber, e ela não está na lista `Rolam`.
- No celular, as fotos do Aprovar e do lançamento mostram a barra presa no meio da imagem, cobrindo a "Questão 2" e o cartão "Discursivas corrigidas". Isso é efeito da captura, como o prompt avisou. A foto do computador mostra a lista completa, e `Aprovar.tsx:469-486` renderiza todas as questões.
- As correções exigidas da rodada 1 eram nenhuma, e a ordem das rotas em `routes.tsx` foi aplicada. A rota do lançamento agora vem antes do comentário da `Corrigir`, e cada rota tem o comentário da própria `key`.

Recomendações:
- No painel da atividade, a foto de 1366 mostra "Discursivas: 0 de 2 lançadas" cortada na borda da área que rola por dentro. Reservar um respiro no fim dessa área evitaria que pareça corte.
- No celular, o rótulo "FERRAMEN…" na barra de baixo aparece truncado. Isso vem do menu geral e é anterior a esta tarefa.
- No celular, os botões "Abrir a atividade", "Revisar a correção" e "Segunda chamada" ficam desalinhados entre si no painel. É gosto, não bloqueia.
- Os três itens novos do `TODO.md` (`gcTime` da lista de folhas, releitura a cada salvar, releitura no salvamento incerto) estão bem registrados. Nenhum afeta a tela vista.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-15 03:55:35 · `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

VEREDITO: APROVADO

Esta é a rodada 2. Auditei só o diff entre as árvores `f1b2de76` e `eedbb3ae`, que confere com o arquivo salvo de 207 linhas. A rodada 1 não exigiu nenhuma correção, então não havia nada a conferir. As três recomendações dela estão agora em `TODO.md`, e a dos nomes "Sintético" foi recusada com motivo no documento da tarefa.

Campos pessoais tocados: nenhum. O diff só muda testes, um comentário em `routes.tsx` e texto de documentação. Nenhuma migration, DTO, service ou `.tsx` de tela mudou fora do `routes.tsx`, e ali só mudou a ordem da rota e do comentário.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok, sem mudança desde a rodada 1. A rota online `/professor/corrigir/:id/:numero` ainda não filtra por `modo`. Essa pendência já estava registrada em `TODO.md` e não expõe dado de outro dono: o professor só alcança a própria aplicação.

Logs: limpos. O diff não adiciona nenhum log.

Auditoria: presente, sem mudança. O diff não mexe em aprovação, nota, permissão nem exportação.

Envio externo: nenhum. O diff não tem chamada de IA nem integração.

Seed/fixture: sintético. O e2e usa nomes fictícios, Ana e Bia, como o resto da suíte. O helper novo `#alunoDasFolhas` em `e2e/support/atividade-db.ts` acha o id do aluno pelo nome só dentro do teste, e o pedido à API leva o id, não o nome. O `marcarPresenteNoPapel` foi apagado e nada mais o chama.

O que o diff reforça a favor da regra:
- O caso novo em `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx` prova que uma devolutiva trocada por espaços chega à API como `devolutiva: null`. Assim nenhum texto vazio fica guardado sobre o aluno.
- Outro caso no mesmo arquivo prova que, depois de reabrir a correção, a tela relê o Aprovar, as entregas, a Semana e o desempenho. Nenhuma dessas telas fica com informação antiga em cache.
- O teste novo em `apps/web/src/areas/professor/atividades/Aprovar.test.tsx` usa `VOCABULARIO_DE_NOTA` para verificar que a tela do papel não fala em nota, conceito nem pontuação. Isso cobre a regra 70 (D55), não a 20, mas não cria nenhum risco de privacidade.

Pergunta de fechamento: a resposta é a mesma da rodada 1. O diff não cria dado novo nem envio novo, então o arquivo do titular continua cobrindo o que o sistema guarda sobre o aluno.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. As da rodada 1 já estão em `TODO.md`, como `folhasQueryOptions` sem `gcTime: 0`.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-15 03:55:40 · `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum caminho novo nesta rodada. Na rodada 1 foram auditados o lançamento por aluno (`PUT …/papel/alunos/:alunoId/discursivas/:numero`) e a aprovação em lote pelo Aprovar. Todos têm autor humano? Sim. O helper de e2e `lancarDiscursivaDe` (`e2e/support/atividade-db.ts:279`) chama a mesma API autenticada como professora. O `marcarPresenteNoPapel` saiu, e nada passou a escrever em Nota.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. O caso novo em `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx:701` prova que reabrir uma correção aprovada faz o Aprovar, as entregas, a Semana e o desempenho buscarem os dados de novo. A versão reaberta volta a esperar a aprovação e não fica velha na tela. O caso em `LancarDiscursivas.test.tsx:555` prova que a discursiva aprovada não é regravada pelo "Ir para o próximo aluno".

Supervisão do tutor: ok. A tarefa não mexe no Tutor.

Autonomia declarada e visível: sim. O que foi declarado na rodada 1 não mudou.

Bloqueantes: nenhum.

O que conferi nesta rodada:
- **Correções exigidas:** a rodada 1 não exigiu nenhuma. A recomendação aceita foi feita: `apps/web/src/areas/professor/atividades/Aprovar.test.tsx:133` define `VOCABULARIO_DE_NOTA`, e `Aprovar.test.tsx:1565` confere que o texto da tela do Aprovar do papel não fala em nota, conceito ou pontuação. Isso põe a D55 sob teste nessa tela.
- **Outras mudanças:** `apps/web/src/areas/professor/routes.tsx` só trocou um comentário de lugar. A comparação entre as duas árvores mostra que nenhuma outra tela mudou.
- **e2e:** `e2e/professor-lancar-discursivas.spec.ts:147-148` agora confere que o diálogo mostra 1 discursiva corrigida e 1 em branco, números que vêm da API. Isso prova que a professora vê o resumo antes de confirmar.
- **Texto acrescentado:** `docs/interface.md:851`, `cenarios.md:162`, `TODO.md` e o documento da tarefa não trazem vocabulário de nota, nem decisão automática, nem nada que meça o professor.

Nas fotos da tela, nada da regra 70:
- `professora--professor-lancar-discursivas-…--computador.png` e `--celular-2.png`: só a rubrica com níveis, "Em branco" e a "Devolutiva para o aluno" em branco, escrita pela professora. Não há nota, conceito, sugestão nem texto gerado por IA.
- `professora--professor-aprovar-…--computador.png` e `--celular.png`: a tela diz "O Assistente não corrige nem sugere nível" e "Nada chega aos alunos antes da sua aprovação". A aprovação está travada ("Aprovar 0 correções") enquanto "Faltam 2 discursivas", e "Rejeitar a correção" está à mão.
- `professora--professor-turmas-…--computador.png`: diz "A correção das discursivas é sua. Aprove antes de os alunos verem o resultado."
- `vazia--professora--professor-lancar-discursivas-…--computador.png`: mostra só "não encontrada", sem confirmar se a prova existe.

Recomendações:
- O item do `TODO.md` sobre as rotas online `…/discursivas/:numero/respostas` que não filtram por `modo` continua aberto, e precisa ser fechado antes de o papel ir ao piloto. Hoje não viola a regra 70, porque o `NIVEL_INVALIDO` impede gravar. Mas a URL direta `/professor/corrigir/:id/:numero` abre a correção online numa prova do papel.
- A regex `VOCABULARIO_DE_NOTA` está copiada do e2e para a unidade (`Aprovar.test.tsx:133`). Vale levá-la para um módulo de teste comum aos dois, para elas não divergirem.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-15 03:55:55 · `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. O diff entre as árvores `f1b2de76` e `eedbb3ae` não toca `apps/api` nem `packages`, e não traz migration. Na 1ª rodada não ficou nenhuma pendência de tabela.

Queries verificadas: nenhuma query nem repository mudou. `e2e/support/atividade-db.ts` só ganhou o auxiliar privado `#alunoDasFolhas`. Ele acha o aluno pela lista `GET …/papel/folhas`, que vem da API com o token da professora. Os endpoints chamados depois (`PUT …/papel/alunos/:alunoId/respostas` e `PUT …/papel/alunos/:alunoId/discursivas/:numero`) são os mesmos da 1ª rodada. Nenhum lê dado direto do banco e nenhum manda `escolaId`. O `marcarPresenteNoPapel` saiu e nada no `e2e/` usa mais esse nome.

Teste de isolamento: presente e efetivo. É o mesmo da 1ª rodada; nada no escopo do servidor mudou depois dela. Os testes novos são todos do front e não mudam essa conclusão:
- um caso de devolutiva só com espaços, que vai como `null`;
- a aprovada que não é salva de novo pelo botão;
- o que a tela relê depois de reabrir a correção;
- o vocabulário de nota proibido pela D55;
- a contagem do diálogo de aprovação no e2e.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. A correção que a 1ª rodada recomendou foi feita: o comentário de `apps/web/src/areas/professor/routes.tsx` (linhas 72 e 74) agora fica em cima da rota certa. Continua em aberto no `TODO.md` a pendência de as rotas online `GET`/`PUT …/discursivas/:numero/respostas` recusarem uma aplicação `papel_foto`. Não é vazamento entre escolas: a aplicação é da mesma escola e da mesma turma.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-15 03:55:58 · `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Recomendações:
- Na rodada 1 eu aprovei sem exigir correção. A Mesa mandou aplicar quatro recomendações e recusar uma. Conferi cada uma no código:
  - **`routes.tsx`:** feita. Cada rota tem agora o comentário certo. A do `LancarDiscursivas` explica a `key` pela aplicação, e o comentário da `key` pela aplicação e pela questão voltou a ficar com o `Corrigir`.
  - **`e2e/support/atividade-db.ts`:** feita. O `marcarPresenteNoPapel` saiu e o grep não acha mais quem o use. A busca do aluno pelo nome virou o helper privado `#alunoDasFolhas`, usado por `lancarAMaoDe` e `lancarDiscursivaDe`.
  - **`cenarios.md`:** feita. A linha "Lançar as discursivas" aponta agora para `e2e/professor-lancar-discursivas.spec.ts`.
  - **`docs/interface.md`, Parte D:** feita. Ganhou o comportamento do `CONFLITO`: a tela mostra a discursiva aprovada e, depois de reaberta, volta o que a professora tinha marcado.
  - **`TITULO_DO_LANCAMENTO`:** a recusa está registrada, com o motivo, em "Recomendações sem aplicar".
- O que a rodada acrescentou não muda o comportamento da tela. São casos de teste novos:
  - devolutiva lançada trocada por espaços, que manda `null`;
  - a aprovada que guarda rascunho não faz `PUT` pelo botão principal;
  - o `invalidateQueries` espiado nas quatro chaves quando a correção é reaberta;
  - o `VOCABULARIO_DE_NOTA` no Aprovar do papel;
  - o e2e afirmando 1 corrigida e 1 em branco.
  
  Há ainda cinco blocos de mutação novos.
- **Equivalência a confirmar (fica com o `test-engineer`):** o documento da tarefa declara equivalente a mutação de `.filter(({ rascunho }) => isCompleta(rascunho))` em `estadoDoAluno`. O argumento é que, com `faltaMarcar` verdadeiro, o botão fica desligado. Ele só vale enquanto o rótulo do botão não depender de `aSalvar` quando há discursiva incompleta. Eu não refiz a conta.
- **`VOCABULARIO_DE_NOTA` copiado à mão:** a expressão foi copiada de `e2e/support/professor/scenario.ts` para `Aprovar.test.tsx:133`, e o comentário admite. Se as duas cópias divergirem, a guarda da tela do papel enfraquece sem ninguém ver. Vale mover a constante para um módulo que a unidade e o e2e importem.

Arquivos auditados:
- apps/web/src/areas/professor/routes.tsx
- e2e/support/atividade-db.ts
- e2e/professor-lancar-discursivas.spec.ts
- apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx
- apps/web/src/areas/professor/atividades/Aprovar.test.tsx
- docs/interface.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md
- tasks/prd-assistente-e-papel-na-discursiva/12_task.md
- TODO.md

## infra-guardian · 2ª rodada · APROVADO · 2026-12-15 03:56:03 · `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- Os três itens que já estão no `TODO.md` continuam valendo, sem mudança de severidade:
  - cada salvamento relê `GET …/papel/folhas` inteiro;
  - `useSalvarLancamento` não relê o aluno quando o salvamento fica incerto;
  - `folhasQueryOptions` não tem `gcTime: 0`.

Nesta rodada li o diff entre as árvores `f1b2de76` e `eedbb3ae`, sem os achados. Confirmei que nada mudou em `apps/api`, em `packages` nem em `LancarDiscursivas.tsx`. O diff mexe em:
- `routes.tsx`, só na ordem e no comentário;
- testes de unidade, que não chamam provedor pago;
- `e2e/professor-lancar-discursivas.spec.ts`, cujas asserções ficaram mais estritas;
- a refatoração de `e2e/support/atividade-db.ts`, de onde `marcarPresenteNoPapel` saiu sem que nenhum arquivo continue a chamá-lo;
- documentos.

Nenhuma dessas mudanças cria request novo, job, query, estado em memória ou migration. A rodada 1 não exigiu correção.

## test-engineer · 2ª rodada · APROVADO · 2026-12-15 03:56:46 · `tasks/prd-assistente-e-papel-na-discursiva/12_task.md`

VEREDITO: APROVADO

Cenários exigidos: os mesmos da 1ª rodada. Caminho feliz: lançar aluno por aluno a partir da "Prova no papel" encerrada e do "Faltam N" do Aprovar, e aprovar com o resumo do papel. Bordas: o aluno que faltou, homônimos, em branco, devolutiva só de espaços (num campo vazio e no lugar de uma devolutiva escrita), o teto da devolutiva, o último aluno, o lote vazio, reabrir, `CONFLITO`, `NIVEL_INVALIDO` na segunda discursiva, salvamento incerto, `FUNCAO_SUSPENSA` e a rubrica 6 × 6. Concorrência: clique duplo em "Salvar" e em "Reabrir", leitura atrasada, resposta depois de trocar de escola ou de sair da tela. Permissão: o 404 aparece como "lançamento não disponível". Isolamento: o da 8.0, e o `modo` sai do próprio lote.

Cobertos (desta rodada):
- **Correção 1.** O caso "`CONFLITO`: a frase da aprovação no meio" (`LancarDiscursivas.test.tsx:556-558`) agora afirma "Ir para o próximo aluno", o botão ligado e um `PUT` só antes de "Rever correção". O bloco `!isAprovada(discursiva))` / `() => true)` confere com `lancar-discursivas.ts:80`. Pela leitura, com a mutação, `rascunhoDe` devolve o rascunho guardado [2, 1] com devolutiva vazia. Ele difere da correção gravada ([0, 0], "Aprovada antes."), então entra em `aSalvar`, o rótulo vira "Salvar e ir para o próximo aluno" e a linha 556 falha. É vermelho de asserção, pelo motivo certo.
- **Correção 2.** Conferi os quatro blocos contra o código e contra o caso que cada um cita:
  - `emBranco: false` (`lancar-discursivas.ts:49`): o caso "a em branco já lançada abre marcada" afirma `emBrancoDe(secao).checked === true` na linha 330, que falha.
  - `faltaMarcar: false` (`:87`): o caso "o botão fica desligado enquanto falta um critério" afirma `disabled === true` na linha 248. Com a mutação o botão liga (`LancarDiscursivas.tsx:314`), e a linha falha.
  - `const ultimo = false` (`LancarDiscursivas.tsx:126`): o caso "no último aluno:" afirma que "Deixar para depois" não aparece (linha 428). Com a mutação ele aparece, pelo `!ultimo` em `:309`.
  - `primeiro={false}` (`:174`): o caso "no primeiro aluno" afirma "Anterior" desligado (linha 446). Com a mutação o botão liga, porque `disabled={salvando || primeiro}` em `:306`.
- **Correção 3.** `.filter(({ rascunho }) => isCompleta(rascunho))` entrou na lista "ficam sem bloco" com o motivo. Conferi que a mutação é equivalente:
  - Com `faltaMarcar` falso, todas as discursivas abertas estão completas e o filtro não tira nenhuma.
  - Com `faltaMarcar` verdadeiro, o botão fica desligado (`:314`). O rótulo já recebe `vaiSalvar` verdadeiro por `faltaMarcar` (`:316`). E `aSalvar` só é lido dentro do `aoSalvar` (`:137`, `:141`), que não roda com o botão desligado.
- **O portão rodou com os blocos novos.** O `.processo/portao.json` foi gravado às 06:37Z, depois da 1ª rodada, para `12_task.md`, com 157 mutações (o total que o documento declara).
- **Recomendações aplicadas.** Todas foram feitas:
  - O caso "trocar a devolutiva lançada por espaços" (`:296`) troca "Bom trabalho." por espaços e manda `devolutiva: null`.
  - A tabela agora diz "2 critérios (3 e 2 níveis)".
  - No e2e, o diálogo afirma `corrigidas` 1 e `emBranco` 1. A minha recomendação dizia 2 corrigidas, mas com `discursivas: 1` a Ana é a única corrigida, então 1 está certo.
  - O caso "reaberta, o Aprovar, as entregas…" (`:701`) zera o espião antes de "Reabrir" e exige as quatro chaves de `recarregarDepoisDoLote`. Fora de `recarregarDepoisDoLote`, nada na reabertura invalida essas chaves, então o caso falha se ela sair.
  - O caso "na prova sem objetiva" agora confere `VOCABULARIO_DE_NOTA`.
- Rodei `LancarDiscursivas.test.tsx` e `Aprovar.test.tsx`: 133 de 133 passaram. Não há `.skip` nem teste comentado, e nenhum mock esconde regra.

Bloqueantes: nenhum.

Recomendações:
- `LancarDiscursivas.test.tsx:94-103`: o `vi.spyOn(QueryClient.prototype, 'invalidateQueries')` só é restaurado na última linha do caso. Se o caso falhar antes dela, o espião vaza para os casos seguintes. Pôr o `mockRestore` num `try/finally` ou num `afterEach`.
- O caso do `CONFLITO` prova "nenhum `PUT` novo" pelo rótulo e pela contagem, mas sem clicar. Um clique em "Ir para o próximo aluno" seguido de `puts()` ainda com 1 deixaria o "nada sai" explícito, e não só inferido do rótulo.

Arquivos relevantes:
- tasks/prd-assistente-e-papel-na-discursiva/12_task.md
- apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
- apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
- apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx
- e2e/professor-lancar-discursivas.spec.ts
