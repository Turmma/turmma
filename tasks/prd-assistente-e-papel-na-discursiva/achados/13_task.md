# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/13_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-15 04:46:09 · `tasks/prd-assistente-e-papel-na-discursiva/13_task.md`

VEREDITO: APROVADO
Tela vista: sim (4 fotos lidas, as do Implementador, que a Mesa confirmou duas a duas). Só a escola cheia: a tela não existe sem prova aprovada, então não há foto da vazia.
Estados: ok. Carregando ("Procurando o resultado…"), aguardando a aprovação (o 404 vira a espera, sem botão) e erro (o 429 mostra a mensagem em português e "Tentar de novo", sem código na tela) estão no teste `carregando, aguardando a aprovação e erro` (`ResultadoDaDiscursiva.test.tsx:474`). O estado com dado está nas fotos. O vazio é a espera pela aprovação e diz o próximo passo ("O resultado aparece aqui depois que ela aprovar.").
Acessibilidade: ok pelo código.
- A seção ganha nome ("Sua resposta") e título h5.
- O nível marcado vem em texto ("Nível marcado") e em borda escura, nunca só em cor.
- A lista que rola por dentro a partir de 1024 px é um grupo com nome e `tabIndex=0`.
- O e2e roda `seriousViolations`.
- O contraste do `text-sutil` e do `text-apoio` é o já testado em `contraste.test.ts`.

Chromebook fraco: ok.
- A 1366 a página não rola; o e2e mede com `paginaNaoRola` na rubrica 6 × 6, a maior que a tela aceita.
- A lista das discursivas rola por dentro. A foto mostra o corte da rubrica na borda do cartão, que é essa região rolável e não conteúdo perdido.
- O diff não traz imagem nem upload, e a tela só lê e mostra.
- A contagem foi para o título do cartão, e não para uma linha nova, justamente porque a linha extra fazia a página rolar 32 px.

Celular: ok.
- As fotos a 360 px (rubrica de 2 e de 6 critérios) não mostram rolagem lateral nem texto cortado.
- O texto quebra com `min-w-0 break-words`.
- O e2e confere `horizontalOverflow === 0`, "Voltar para Tarefas" com 44 px e todo link ou botão com pelo menos 24 px.
- Nada depende de hover nem de atalho, e o fluxo não exige o celular.
- A barra de baixo no meio das fotos longas é efeito da captura de página inteira com a barra fixa. Não é defeito.

Ação oficial protegida: sim. A tela é só de leitura (nenhuma aprovação nasce nela). Mostra a correção já aprovada pela professora, com "Corrigida por <nome>". Não há selo, assinatura de IA nem texto gerado por IA na seção (D55), e o e2e confirma que nenhum `comecar` sai.

Bloqueantes: nenhum.

Verifiquei o texto nas fotos e no código:
- "Sua resposta está na folha que você entregou." aparece só quando `texto` é nulo, em `ResultadoDaDiscursiva.tsx:77-83`, sem bloco de texto vazio.
- Em branco: "Você não respondeu esta questão.", sem rubrica e sem a frase da folha.
- O título do cartão (`atividade.ts`, `tituloDoCartaoDoPapel`) mostra "Prova no papel · 15/12 · 2 discursivas". Nunca aparece "0 de 0", "Você respondeu" ou "Enviada em", e o e2e checa isso.
- Nenhum vocabulário de nota (`VOCABULARIO_DE_NOTA`) e nenhuma soma. Os níveis aparecem como texto, na ordem escrita.
- O contrato do `texto` nulo está em `packages/shared/src/atividade/discursiva.ts`, e o `docs/interface.md` foi atualizado de forma consistente com a tela.
- A divergência do cartão (a contagem no título) está registrada no `techspec.md` §9 e no `cenarios.md` §6.

Recomendações:
- "Corrigida por Professora sintética 1e5c8600" é nome de dado sintético do e2e. Em produção sai o nome real, ou "quem dava aula para a turma". Não é defeito.
- As fotos são do e2e do Implementador, e a Mesa não as refez. O código na árvore bate com o que elas mostram. A vitrine ainda não tem prova no papel aprovada com discursivas, então vale incluir uma na vitrine para a validação poder refotografar.
- Carregando e erro não aparecem em foto. Conferi pelo teste de unidade, mas ficou sem e2e visual. Isso não bloqueia.
- Não rodei throttling de CPU nem de rede nesta rodada (a tela é leitura sem imagem). A 360 px, a rubrica de 6 critérios gera uma página muito longa (cerca de 8.000 px na foto), mas é rolagem vertical normal e só ocorre no teto da rubrica.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 04:46:09 · `tasks/prd-assistente-e-papel-na-discursiva/13_task.md`

VEREDITO: APROVADO

A tarefa só muda a tela do aluno: não cria campo, endpoint, log, auditoria nem envio externo. O que o aluno vê vem do `meu-diagnostico` da 8.0, que não foi alterado.

Campos pessoais tocados: nenhum novo. A tela mostra o que o DTO do `meu-diagnostico` já manda: `texto` (nulo no papel), `emBranco`, os níveis, a devolutiva e `corrigidaPor.nome`. "Corrigida por <nome>" já existia desde a 15.0 e mostra o nome do professor ao próprio aluno.

Fora da tabela de dados do docs/lgpd.md: nada. A prova no papel diminui o dado guardado, porque o texto do aluno não entra no sistema. A tela trata o `texto` nulo dizendo onde a resposta está ("Sua resposta está na folha que você entregou."), sem pedir nem guardar texto (`apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx`, `RespostaDoAluno`).

Autorização por objeto: ok. Não há rota nova, e o acesso ao `meu-diagnostico` continua com o escopo da 8.0. A tela não mostra versão pendente nem reaberta, só o que a API manda; o caso `a versão que a API não manda` prova isso. O e2e `recomeço: a leitura do resultado da Ana` prova o que mais importa aqui: com o segundo aluno no mesmo computador e sem recarregar, a resposta atrasada da Ana não aparece na tela da Bia. A chave do cache em `apps/web/src/api/atividades-do-aluno.ts:237` não inclui o aluno, mas esse teste cobre a troca de conta.

Logs: limpos. A única saída nova é a anotação do e2e (`recebida`), que só registra se a página recebeu a resposta, sem dado de pessoa.

Auditoria: não se aplica. É a leitura do próprio aluno, sem acesso de coordenação ou rede, sem exportação e sem mudança de nota ou de permissão.

Envio externo: nenhum. Não há IA nesta tarefa. A seção não leva assinatura nem selo de IA, e os testes conferem `VOCABULARIO_DE_NOTA`.

Seed/fixture: sintético. As fixtures de unidade usam "Camila Souza sintética" e respostas montadas. O e2e usa "Ana Souza" e "Bia Lima", nomes que outros e2e já usam, com matrícula gerada a partir de `Date.now()` e escola criada pelo teste.

Erro: o caso do `429` mostra `MENSAGENS_DE_ERRO.LIMITE_EXCEDIDO` sem código nem status no texto (`not.toMatch(/429|LIMITE_EXCEDIDO/)`).

Pergunta de fechamento: a tarefa não muda o que o sistema guarda sobre um aluno nem para onde envia, e na prova no papel o texto nem entra. A resposta à secretaria continua a mesma da 8.0 e da 12.0.

Bloqueantes: nenhum.

Recomendações:
- `apps/web/src/api/atividades-do-aluno.ts:237`: a chave do `meuDiagnosticoQueryOptions` não traz o aluno, e o isolamento entre alunos na mesma aba depende de o cache ser limpo na troca de conta. Hoje o e2e de recomeço garante isso. Vale anotar para a retro se a limpeza do cache no logout é garantida por teste de unidade, e não só pelo e2e.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-15 04:46:10 · `tasks/prd-assistente-e-papel-na-discursiva/13_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma. A tarefa não cria migration nem altera schema. O diff mexe só em `apps/web`, `e2e/` e `docs`/`tasks`, e não há arquivo novo sem rastreio.

Queries verificadas: nenhuma query, repository ou endpoint novo. A tela lê `GET /v1/atividades-aplicadas/:id/meu-diagnostico`, que é da 8.0 e não mudou aqui. O escopo da escola e do aluno vem do token, e o frontend não manda `escolaId`: `escolaId` não aparece em `apps/web/src/areas/aluno/atividade.ts`, `apps/web/src/areas/aluno/Atividade.tsx` nem em `apps/web/src/areas/aluno/discursiva/`. O helper de e2e `lancarDiscursivaDe` (`e2e/support/atividade-db.ts:279`) ganhou só o campo `devolutiva` no corpo, sem nenhum campo de escopo. Não há `@Unscoped()` novo, não há id novo (os que aparecem são os UUIDs que já existiam) e nada toca a camada de rede.

Teste de isolamento: não se aplica a esta tarefa, porque ela não tem módulo, repository nem endpoint novo. O isolamento do `meu-diagnostico` continua coberto pelos testes de integração da 8.0, em `apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts` e `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts`. Não os reauditei porque não mudaram. Há um teste novo que toca isolamento entre sessões na mesma aba: o caso de recomeço em `e2e/aluno-prova-no-papel.spec.ts:445`. Ele prende a resposta da Ana e só a solta depois que a Bia está na tela, e as devolutivas das duas são diferentes. Se a tela mostrasse a resposta atrasada da Ana, o teste falharia, então ele funciona.

Bloqueantes: nenhum.

Recomendações:
- O caso de recomeço só prova isolamento entre alunos da mesma escola, que é o que a tarefa pede. Se outra tarefa mexer no cache do TanStack Query na troca de sessão, vale ter um caso equivalente com alunos de escolas diferentes.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-15 04:46:18 · `tasks/prd-assistente-e-papel-na-discursiva/13_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A mudança fica só na tela do aluno: ela lê o `meu-diagnostico` e não grava nada. O lançamento continua passando pelo `PUT …/papel/alunos/:alunoId/discursivas/:numero`, feito pela professora (tarefas 12.0 e 8.0), e esta tarefa não mexe nele. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok.
- A tela só mostra o que o servidor manda. No servidor, `correcoesAprovadasDasDiscursivas` filtra por `isNotNull(correcaoDiscursiva.aprovadaEm)` (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:461`). O diagnóstico só existe com o lote `aprovada` (`minha-atividade.repository.ts:563`).
- O que o aluno lê é o nível e a devolutiva lançados pela professora, depois de o lote ser aprovado. A IA não entra nesse caminho.
- O caso da correção pendente ou reaberta (`correcao: null`) tem teste: a tela mostra só a frase da folha, sem rubrica, sem devolutiva e sem "Corrigida por" (`ResultadoDaDiscursiva.test.tsx`, caso "a versão que a API não manda").

Supervisão do tutor: não se aplica. Esta tarefa não toca o Tutor.

Autonomia declarada e visível: não se aplica. Nenhum agente foi alterado e a governança ficou como estava.

Conferências específicas da regra 70 neste diff:
- **D55 / item 2a (discursiva e redação).** A IA não produz nada sobre o texto do aluno.
  - `RespostaDoAluno` (`apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx:56-84`) escolhe entre três textos fixos: a frase da folha, a frase da questão em branco e o texto do próprio aluno, só na prova online.
  - A seção não leva assinatura de função nem selo de IA. O teste afirma `[data-assinatura]` nulo e `VOCABULARIO_DE_NOTA` ausente, tanto na unidade quanto na e2e contra a API real (`e2e/aluno-prova-no-papel.spec.ts`, primeiro caso do describe novo).
- **Nada é somado.** O sufixo do título ("· 2 discursivas", "· 1 redação") é a contagem de questões, não pontuação (`apps/web/src/areas/aluno/atividade.ts:330-335`). O teste confirma que não aparece "N de M", "Você acertou" nem "Você respondeu" em prova só de discursivas.
- **Supervisão não é vigilância.** A frase da folha e a da questão em branco dizem fatos sobre a resposta. Não há nenhuma inferência sobre o aluno.
- **Item 9 e D45.** Nada aqui alcança o professor ou a coordenação.
- O prompt não trouxe fotos da tela, então não houve leitura de imagem.

Bloqueantes: nenhum.

Recomendações:
1. No e2e contra a API real, também afirmar que a seção "Questões discursivas" não tem `[data-assinatura]` nem o selo "IA". Hoje isso só é provado na unidade, com rede falsa.
2. Na prova com redação e outra discursiva, o título "· 2 discursivas" esconde a redação. Isso não fere a regra 70. É texto, e fica para o `frontend-reviewer` ou para produto decidir se vira "1 redação e 1 discursiva".

## revisor-geral · 1ª rodada · APROVADO · 2026-12-15 04:46:20 · `tasks/prd-assistente-e-papel-na-discursiva/13_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A tarefa diverge da spec num ponto: a contagem das discursivas foi para o título do cartão ("Prova no papel · 24/11 · 2 discursivas") e o dia continua lá. Essa mudança está escrita no `techspec.md` §9 (Aluno), nas duas linhas do `cenarios.md` §6 e no `docs/interface.md` seção 2, e não contradiz o RF5 do PRD.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

O que conferi:
- **Contrato:** no `discursivaDoDiagnosticoSchema` (`packages/shared/src/atividade/discursiva.ts:152`) o `texto` é `z.string().nullable()`. Por isso o `item.texto === null` em `RespostaDoAluno` separa direito a prova no papel da online com `texto: ''`.
- **Ordem dos casos:** `emBranco` é testado antes de `naFolha`. A resposta em branco no papel, que também vem com `texto` nulo, mostra "Você não respondeu esta questão." e não diz "na folha".
- **Nada chega ao aluno sem aprovação:** a tela não monta a versão pendente. Com `correcao: null` aparece só a frase da folha, sem nível, sem devolutiva e sem "Corrigida por".
- **Funções de apoio do e2e:** `TamanhoDaRubrica`, o parâmetro `rubrica` de `criarAtividadeNoBanco`, `encerrar`, `aprovar` e `lancarAMaoDe` já existem em `e2e/support/atividade-db.ts`. A devolutiva nova em `lancarDiscursivaDe` é opcional, e quem já chama a função continua funcionando.

Recomendações:
- `e2e/aluno-prova-no-papel.spec.ts:439`: `montarCenaDeDiscursivas` repete quase linha a linha o `montarCena` da linha 43. Só mudam o número de objetivas e discursivas, a rubrica e as versões. Vale juntar as duas num `montarCena` com parâmetros.
- `docs/interface.md:371`: o mesmo parágrafo diz "a 13.0 constrói a Parte B" (a tarefa da F6c) e logo depois "a 13.0 dela acrescenta…" (a desta spec). Quem lê pode confundir as duas. Melhor escrever "a tarefa 13.0 da assistente-e-papel-na-discursiva".
- `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx:139`: há uma linha em branco duplicada antes do bloco novo.
- `apps/web/src/areas/aluno/Atividade.tsx:480`: a linha do `Card` ficou com dois ternários encadeados mais o `?? []`. Tirar o título para uma constante, por exemplo `const titulo = …`, deixa a linha legível.

## test-engineer · 1ª rodada · APROVADO · 2026-12-15 04:47:27 · `tasks/prd-assistente-e-papel-na-discursiva/13_task.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Caminho feliz:** prova no papel com `texto` nulo. A tela mostra "Sua resposta está na folha que você entregou.", o nível marcado, a devolutiva e "Corrigida por".
- **Borda: nulo contra vazio.** O `texto: ""` da prova online não pode ganhar a frase da folha.
- **Borda: aluno que perdeu a avaliação.** A em branco no papel também tem `texto` nulo, e só o `emBranco` a separa da respondida. Ela diz "Você não respondeu esta questão.", sem rubrica e sem a frase da folha.
- **Borda: nível sem devolutiva.** Mostra só o nível, sem devolutiva inventada.
- **Borda: nota reaberta depois de lançada.** Com `correcao: null` (pendente ou reaberta) aparece só a frase da folha.
- **Borda: título do cartão do fim.** Prova sem objetiva (total zero), prova sem o campo `discursivas`, redação sozinha, redação junto de outra discursiva, singular e plural. Nunca "0 de 0".
- **Permissão e isolamento:** o segundo aluno no mesmo computador não pode ver o resultado do primeiro (recomeço, com a resposta da Ana presa). O isolamento entre escolas do `meu-diagnostico` é da 8.0; esta tarefa não cria repository nem endpoint.
- **Estados:** carregando, espera da aprovação (`404`) e erro (`429`) com "Tentar de novo".
- **Medidas:** 1366 × 768 sem a página rolar, 360 px sem rolagem lateral, alvo de 44 px e `VOCABULARIO_DE_NOTA`.
- **Concorrência:** não se aplica além do recomeço. A tela só lê, não grava nada.

Cobertos:
- **Tabela de testes:** cada linha tem o seu caso, citado pelo nome, e todos existem:
  - `com o texto nulo`, `o texto vazio não é o nulo`, `e não a frase da folha` e `o nível sem devolutiva mostra só o nível`;
  - `a versão que a API não manda`, `só de discursivas, o diagnóstico tem total zero`, `uma redação só diz` e `a mista no papel`;
  - `carregando, aguardando a aprovação e erro` e `o título do cartão do fim conta as discursivas`;
  - no e2e: `"Sua resposta está na folha que você entregou."`, `com a rubrica no teto (6 × 6)` e `recomeço: a leitura do resultado da Ana`.
- **Mutações:** os 16 blocos cobrem toda linha de produção do diff:
  - `naFolha` nos dois sentidos;
  - o rótulo da seção, o título nos dois sentidos, a ordem do `emBranco` e o ramo e a frase da folha;
  - o `length === 0`, os dois termos do `soRedacao`, o ternário da redação e o singular;
  - o `?? []` nos dois sentidos.

  Conferi cada mutante contra o teste citado. Cada um cai numa asserção positiva da cena: o `toEqual` dos parágrafos da seção, o `getByRole` da região ou do heading, ou o título exato do cartão. Nenhum fica vermelho pelo motivo errado.
- **Asserções:** olham o resultado. "Sem bloco vazio" é o conteúdo exato dos `p` da seção, e cada ausência vem depois do positivo na mesma cena.
- **O que distingue cada caso:** está no próprio teste (nulo contra `""`, em branco contra respondida, `correcao: null` contra aprovada, prova sem o campo contra prova com duas, devolutiva da Ana contra a da Bia).
- **Recomeço:** a chave de `meuDiagnosticoQueryOptions` não leva o aluno (`apps/web/src/api/atividades-do-aluno.ts:237`). Mesmo assim o caso pegaria a regressão: sem a limpeza do cache na troca de aluno, a Bia ficaria presa na leitura em andamento da Ana e "Devolutiva da Bia" nunca apareceria antes da soltura.
- **360 px e 1366 × 768:** o e2e roda nos projetos `chromebook` e `celular`. O `paginaNaoRola` mede só depois do carregamento.
- **Sem desligar teste nem esconder a regra:** não há `.skip`, `.only`, teste comentado nem mock da regra. A rede falsa é a fronteira, e a tela e o TanStack Query são os de verdade. Nenhum teste chama IA.
- **Rodada:** `npx vitest run` dos três arquivos de unidade deu 113 casos verdes.

Bloqueantes: nenhum.

Recomendações:
1. `e2e/aluno-prova-no-papel.spec.ts:494`: no recomeço, confirmar que a tela da Ana ainda está em "Procurando o resultado…" antes de `trocarParaABia`. Hoje o caso só espera o título do cartão, que vem da `prova` e não do diagnóstico. Se a Ana fizesse uma segunda leitura (que passa pelo `rota.continue()`), o caso perderia a pré-condição "com a leitura no ar" e continuaria verde.
2. `e2e/aluno-prova-no-papel.spec.ts:459-462` e a linha "360 px, 1366 × 768…" da tabela (`13_task.md:46`): o texto diz "a rubrica 6 × 6 em duas discursivas", mas o caso abre a Ana, cuja segunda discursiva está em branco. Só uma rubrica 6 × 6 aparece na tela. Como a lista tem altura máxima a partir de 1024 px (`LISTA_QUE_ROLA`), o resultado da medida provavelmente não muda. Ainda assim, abra a Bia (duas rubricas) ou corrija o texto da coluna "O que distingue".
3. `e2e/aluno-prova-no-papel.spec.ts:433-457`: o caso principal contra a API real não confere "Corrigida por", que está na linha §6 da tabela. Ele só é provado na unidade. Uma asserção `toContainText('Corrigida por')` no primeiro item fecharia isso na tela real.
4. Mesmo caso: confirmar contra a API real que a seção "Questões discursivas" não tem `[data-assinatura]` nem selo de IA (hoje só a unidade prova). O `conformidade-reviewer` já anotou o mesmo.

Arquivos auditados:
- tasks/prd-assistente-e-papel-na-discursiva/13_task.md
- apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx
- apps/web/src/areas/aluno/atividade.test.ts
- apps/web/src/areas/aluno/Atividade.test.tsx
- e2e/aluno-prova-no-papel.spec.ts

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-15 05:07:47 · `tasks/prd-assistente-e-papel-na-discursiva/13_task.md`

VEREDITO: APROVADO

Tela vista: sim (4 fotos lidas, 1366 e 360 px, com rubrica de 2 e de 6 critérios). A vitrine da Mesa não tinha a tela, então as fotos são as do Implementador. O código da árvore bate com elas. A escola vazia não se aplica, porque a tela só existe com prova aprovada.

Estados: ok.
- Carregando é "Procurando o resultado…". O e2e novo da rodada passou a afirmar esse estado e a ausência de "Seu resultado" antes de a leitura chegar.
- Vazio é a espera da aprovação (404 do diagnóstico). Erro é o 429 com "Tentar de novo".
- Com dado é o resultado nas fotos.
- Não vi carregando e erro em foto. Conferi pelo código e pelo caso `carregando, aguardando a aprovação e erro`, o mesmo caminho da rodada 1.

Acessibilidade:
- A região "Seu resultado" e as regiões "Rubrica" têm nome.
- O nível marcado se distingue por ícone, rótulo "NÍVEL MARCADO" e borda, não só por cor.
- Os textos têm contraste bom nas fotos, e "Voltar para Tarefas" tem foco e sublinhado.

Chromebook fraco: tela de leitura, sem imagem, upload nem lista virtualizável. A 1366 × 768 a foto mostra o cartão cortado pela janela, com o miolo rolando por dentro. Isso é o desenho do `docs/interface.md`, e o e2e (`paginaNaoRola`) mede a página sem rolagem. Não houve throttling nesta rodada, e a tela não o exige.

Celular:
- A 360 px não há rolagem horizontal nem texto cortado nas duas fotos. Os níveis e o título "Prova no papel · 15/12 · 2 discursivas" quebram de linha sem esconder nada.
- A barra de abas aparece no meio da foto comprida, mas é o rodapé fixo da captura de página inteira, não um defeito.
- O e2e mede o "Voltar" com pelo menos 44 px e overflow horizontal zero.
- O caso do teto (6 × 6) agora usa a Bia, que abre as duas rubricas, e afirma duas regiões "Rubrica". Isso corrige a fraqueza que o caso tinha na rodada 1, em que a segunda discursiva da Ana estava em branco.
- Nada depende de hover.

Ação oficial protegida: sim. A tela é só leitura. O que a professora lançou e a aprovação do lote deixou valer aparece com o nome de quem corrigiu ("Corrigida por …"). O e2e afirma que não há `[data-assinatura]` nem `[data-selo-ia]`, o que é certo, porque a IA não escreveu nada ali (D55). Não há vocabulário de nota, nem "0 de 0".

Português do Brasil: ok. Não há termo técnico, id nem chave de tradução na tela. A data está no formato local ("15/12"), e "Sua resposta está na folha que você entregou." e "Você não respondeu esta questão." dizem o fato.

Diff da rodada 2:
- Em `apps/web/src/areas/aluno/Atividade.tsx:479` o título virou a constante `titulo`, sem mudança de comportamento. O `Card` na linha 481 a usa, e as mutações do `13_task.md` foram atualizadas para o novo trecho.
- No e2e, o caso do teto e o caso do recomeço ficaram mais fortes.
- As correções exigidas na rodada 1 eram nenhuma, e as recomendações foram aplicadas ou destinadas no `TODO.md`.

Bloqueantes: nenhum.

Recomendações:
- A vitrine ainda não semeia uma prova no papel aprovada com discursivas. O `TODO.md` já registra isso para antes da validação, e o Validador precisa refotografar `/aluno/atividades/:id` por conta própria.
- "Corrigida por Professora sintética 1e5c8600" é nome de dado sintético do seed. Em produção sai o nome real, então não é defeito.
- Com redação e outra discursiva, o título "· 2 discursivas" esconde a redação. Está fixado no `cenarios.md` §6, e o conformidade-reviewer já disse que não fere a regra 70. Só se produto quiser outro texto.
- A 360 px a rubrica de 6 critérios gera uma página longa, com rolagem vertical normal. Se a retro quiser, dá para recolher os níveis não marcados, mas isso não bloqueia.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-15 05:07:48 · `tasks/prd-assistente-e-papel-na-discursiva/13_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. O diff da 2ª rodada não mexe em schema, DTO, endpoint, log nem storage.
- Em `Atividade.tsx`, o título do cartão do fim passou para uma variável `titulo`. O comportamento não mudou e não entrou nenhum dado novo.
- O resto é teste e documentação: o e2e, a mutação no `13_task.md`, o `docs/interface.md` e o `TODO.md`.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Nenhuma rota nova nem rota alterada. O caso de recomeço continua provando que a leitura atrasada do resultado da Ana não aparece para a Bia. Ele ganhou agora uma pré-condição: a Ana ainda está em "Procurando o resultado…" e "Seu resultado" ainda não está na tela.

Logs: limpos. O diff não acrescenta nenhum log.

Auditoria: presente. O diff não traz ação nova que a exija; é leitura do próprio aluno sobre o próprio resultado.

Envio externo: nenhum. A tela é só leitura do que a professora lançou e a aprovação deixou valer. O novo teste em `e2e/aluno-prova-no-papel.spec.ts:288-290` prova que a parte da professora não leva assinatura de função nem selo da IA (D55).

Seed/fixture: sintético.
- Os alunos e2e são "Ana" e "Bia Lima", com matrícula gerada de `Date.now()` (`e2e/aluno-prova-no-papel.spec.ts:250-252`).
- Na tela, o nome da professora em "Corrigida por" vem do e2e ("Professora sintética …"). A frase já existia desde a tarefa 15.0 da F6c (`ResultadoDaDiscursiva.tsx:113`). Mostrar ao aluno quem corrigiu a prova dele não fere a regra 20.

Correções exigidas da rodada anterior: nenhuma. A recomendação de privacidade da 1ª rodada, sobre a chave de `meuDiagnosticoQueryOptions` e a limpeza do cache no logout, foi mandada para a retro em `13_task.md` e está justificada. O e2e de recomeço cobre a troca de conta.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. A pendência de semear na vitrine uma prova no papel aprovada, com discursivas, já está no `TODO.md:285-287`. É ela que vai deixar o Validador conferir pela foto que dado de pessoa aparece em `/aluno/atividades/:id`; nesta rodada não houve foto da Mesa para eu ver.

Pergunta de fechamento: o diff não cria dado novo nem destino novo, então o que o sistema já responde ao pedido da secretaria continua igual.

Arquivos:
- .processo/ordens/13_task-r2.diff
- apps/web/src/areas/aluno/Atividade.tsx
- e2e/aluno-prova-no-papel.spec.ts
- apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-15 05:07:50 · `tasks/prd-assistente-e-papel-na-discursiva/13_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum neste diff. As mudanças são uma extração de variável no cartão do fim, asserções de e2e, texto de documentação e entradas de TODO. Todos com autor humano? sim, porque não há caminho novo e nenhum existente foi tocado.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. O resultado que o aluno lê continua sendo o nível e a devolutiva que a professora lançou, e só aparece depois da aprovação do lote. O diff não muda isso.
Supervisão do tutor: ok (fora do escopo do diff)
Autonomia declarada e visível: sim (fora do escopo do diff)
Bloqueantes: nenhum

**Rodada 2**

- **Correções exigidas na 1ª rodada:** não havia nenhuma.
- **`apps/web/src/areas/aluno/Atividade.tsx:479-481`:** o título do cartão passou para uma `const titulo`. A lógica é a mesma, e o título continua vindo da prova, não do diagnóstico. Nenhum vocabulário de nota entrou.
- **`e2e/aluno-prova-no-papel.spec.ts:288-290`:** é um ganho para a D55 e para a regra 70, item 2a. O teste agora cobra que a parte da professora mostra "Corrigida por" e não leva assinatura nem selo de IA. Conferi que os seletores `[data-assinatura]` e `[data-selo-ia]` são os atributos reais que `apps/web/src/components/ui/ai/AgentSignature.tsx:15,49` desenha. Então a asserção negativa testa de fato o que promete.
- **`e2e/aluno-prova-no-papel.spec.ts:307-311`:** o caso da rubrica 6 × 6 abre o resultado da Bia, que tem as duas discursivas com rubrica. É o pior caso de verdade, e o teste confere duas regiões "Rubrica". Isso não toca a regra 70.
- **`e2e/aluno-prova-no-papel.spec.ts:342-344`:** o teste do recomeço agora confere antes que a leitura do resultado ainda está em andamento. Não muda nada de conformidade.
- **`docs/interface.md:741`, `13_task.md` e `TODO.md`:** mudaram só redação e o destino das recomendações. A frase de que nenhuma tela tem IA que escreve, corrige, avalia ou propõe sobre o texto do aluno continua lá. A recomendação de conformidade da 1ª rodada, sobre o título "· 2 discursivas" esconder a redação, foi recusada com motivo registrado (já fixada no `cenarios.md` §6 e no `techspec.md` §9). Aceito: não fere a regra 70.

Recomendações:
- A tela `/aluno/atividades/:id` da prova no papel com discursivas segue sem foto feita pela Mesa. O Validador precisa refotografá-la antes de fechar a spec, para conferir na imagem que a parte da professora não leva selo de IA e não traz nota nem conceito. Essa pendência já está no `TODO.md`, com o Orquestrador como dono.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-15 05:07:56 · `tasks/prd-assistente-e-papel-na-discursiva/13_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma nova nem alterada. O diff da 2ª rodada não traz migration nem mexe no schema.

Queries verificadas: nenhuma nova nem alterada. O diff não toca repository, endpoint, service nem query. Ele só mexe em:
- `apps/web/src/areas/aluno/Atividade.tsx`: o título do cartão do fim passou para a variável `titulo`, sem mudar comportamento.
- `ResultadoDaDiscursiva.test.tsx`: só uma linha em branco.
- `e2e/aluno-prova-no-papel.spec.ts`: novas checagens.
  - "Corrigida por", e nenhum `[data-assinatura]` nem `[data-selo-ia]` na tela.
  - O caso 6 × 6 abre com a Bia e exige duas rubricas.
  - O caso de recomeço só confere "Procurando o resultado…" antes de trocar para a Bia.
- `docs/interface.md`, `13_task.md` e `TODO.md`: só texto e o destino das recomendações.

Nada novo recebe `escolaId` do cliente. A leitura do resultado é a mesma já auditada na 1ª rodada.

Teste de isolamento: presente e efetivo. O isolamento entre escolas desta leitura é o da 8.0, aprovado na 1ª rodada. Esta rodada não muda escopo, então não precisa de teste novo. O e2e de recomeço continua provando a troca de aluno no mesmo computador, sem recarregar a página.

Bloqueantes: nenhum. A 1ª rodada não exigiu correção.

Recomendações:
- A recomendação da 1ª rodada, um caso de recomeço entre escolas diferentes, foi recusada e o motivo está em `tasks/prd-assistente-e-papel-na-discursiva/13_task.md`. O motivo vale: esta tarefa não mexe no cache. Ela continua valendo para a tarefa futura que mexer no cache da troca de sessão.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-15 05:08:06 · `tasks/prd-assistente-e-papel-na-discursiva/13_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade e alvo, conferidos sobre o código atual)
Bloqueantes: nenhum
Recomendações: nenhuma nova.

A 1ª rodada não exigiu correção. Nesta rodada conferi o diff e o que ele afeta, sem reauditar do zero.

- **`Atividade.tsx:479`**: o título do cartão foi para a variável `titulo`, sem mudar o comportamento. As duas mutações em `13_task.md` (linhas 140 a 152) foram atualizadas para essa linha nova e continuam valendo.
- **O e2e em `aluno-prova-no-papel.spec.ts`**:
  - A checagem de `[data-assinatura], [data-selo-ia]` com contagem zero dentro de "Seu resultado" é válida. A cena de `montarCenaDeDiscursivas` tem só discursivas, então não há bloco de objetiva com assinatura da IA que pudesse mascarar o caso. "Corrigida por" vem de `atividade.ts:247`.
  - O caso 6 × 6 passou a abrir pela Bia e confere as duas regiões "Rubrica". Isso conserta o que o caso dizia testar: a Ana tem a segunda discursiva em branco, sem rubrica, e não era o pior caso. A linha da tabela em `13_task.md` foi atualizada junto.
  - No recomeço, a pré-condição "Procurando o resultado…" (o texto vem de `Atividade.tsx:521`) agora prova que o título do cartão sai da prova com o resultado ainda carregando.
- **As recomendações da 1ª rodada** estão aplicadas ou têm destino escrito em "Recomendações sem aplicar" do `13_task.md`. As duas que pedem trabalho fora da tarefa foram para o `TODO.md` com dono: juntar o setup duplicado do e2e e semear na vitrine uma prova no papel aprovada.
- **`docs/interface.md` §1.10**: a mudança só esclarece qual das tarefas 13.0 é qual, a da F6c ou a da assistente-e-papel-na-discursiva.

Arquivos citados:
- apps/web/src/areas/aluno/Atividade.tsx
- e2e/aluno-prova-no-papel.spec.ts
- tasks/prd-assistente-e-papel-na-discursiva/13_task.md
- TODO.md

## test-engineer · 2ª rodada · APROVADO · 2026-12-15 05:08:18 · `tasks/prd-assistente-e-papel-na-discursiva/13_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** os da 1ª rodada não mudaram. Esta rodada auditou só o diff de 7cdad7ce para 3bc57842:
- No `Atividade.tsx`, o título do cartão do fim passou para uma constante `titulo`.
- Os dois blocos de mutação acompanharam essa mudança.
- O e2e ganhou asserções nos casos "Sua resposta está na folha…", 6 × 6 e recomeço.
- Mudaram também `docs/interface.md` e `TODO.md`, e a tabela de recomendações do `13_task.md` foi preenchida.

**Cobertos:**
- **A troca para `titulo` não muda comportamento.** Os dois blocos `mutacao` (`uma redação só diz` e `só de discursivas, o diagnóstico tem total zero`) agora apontam a linha nova `const titulo = …`, no mesmo formato "- " + linha dos blocos anteriores, e atacam a mesma cláusula (`prova.discursivas ?? []`). Nenhuma cláusula nova ficou sem bloco. Não apliquei mutação: o portão da tarefa já as provou.
- **e2e "Sua resposta está na folha…"** (`e2e/aluno-prova-no-papel.spec.ts:288-290`): ganhou "Corrigida por" e a ausência de `[data-assinatura], [data-selo-ia]` no resultado. Os seletores existem de verdade (`apps/web/src/components/ui/ai/AgentSignature.tsx:15` e `:49`), então a verificação de "toHaveCount(0)" não passa por engano. Se a parte da professora ganhar assinatura ou selo, o caso fica vermelho (D55).
- **e2e 6 × 6** (`:307-312`): o caso agora abre a Bia, que tem rubrica nas duas discursivas (`em(0)` e `em(1)`, em `:269-270`). Antes abria a Ana, cuja segunda discursiva está em branco e não mostra rubrica, então o teto não era testado. As novas asserções de duas regiões `Rubrica` (o `aria-label` existe em `ResultadoDaDiscursiva.tsx:15`) e de duas frases da folha garantem que o pior caso está mesmo na tela antes de medir rolagem, 44 px e acessibilidade.
- **e2e recomeço** (`:342-344`): agora confere que o caso chega à corrida. "Procurando o resultado…" aparece (`Atividade.tsx:521`) e "Seu resultado" não aparece enquanto a leitura da Ana está segura pela rota. Antes, o cartão visível vinha da prova e não provava que o diagnóstico ainda estava no ar. É determinístico: a rota só solta com `segurada.abrir()`, sem depender de relógio nem de folga da máquina.
- **Tabela de testes do `13_task.md`:** a linha "360 px, 1366 × 768…" agora descreve a cena da Bia, que é o que o teste faz.
- **Proibições:** nenhum `.skip`, nenhum teste comentado e nenhum mock que esconda a regra.
- **Unidade:** `npx vitest run` em `ResultadoDaDiscursiva.test.tsx` e `atividade.test.ts` passou, 113 de 113 (3 arquivos). Os e2e eu não rodei; a conferência deles foi de leitura.

**Bloqueantes:** nenhum.

**Recomendações:**
- Em `e2e/aluno-prova-no-papel.spec.ts:290`, a ausência de `[data-assinatura]` e `[data-selo-ia]` vale para o resultado inteiro. Isso só está certo porque a prova da cena não tem objetiva, e com objetiva o bloco da IA ali é legítimo. Se a cena ganhar objetiva um dia, o seletor precisa se restringir aos itens `[data-discursiva-corrigida]`. Um comentário no caso evitaria a surpresa.
- A refatoração de `montarCenaDeDiscursivas` com `montarCena` foi para o `TODO.md` com dono. Destino adequado.

**Arquivos auditados:**
- .processo/ordens/13_task-r2.diff
- e2e/aluno-prova-no-papel.spec.ts
- apps/web/src/areas/aluno/Atividade.tsx
- tasks/prd-assistente-e-papel-na-discursiva/13_task.md
