# Achados das revisões — `tasks/correcoes/2026-12-16-linhas-da-conta-em-eu-descem.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-16 23:54:46 · `tasks/correcoes/2026-12-16-linhas-da-conta-em-eu-descem.md`

VEREDITO: APROVADO
Tela vista: sim (4 fotos lidas: `/aluno/eu` no computador e no celular, escola cheia e escola vazia). A lista `Rolam a 1366 × 768` veio vazia, então Eu cabe na janela e nenhum RF de altura foi violado.
Estados: ok. Carregando ("Carregando a sua turma…" em região de status), vazio ("Nada corrigido ainda", que diz o próximo passo), erro (com "Tentar de novo") e com dado. Carregando e erro foram conferidos pelo código e por `Eu.test.tsx`, que passa com 22 testes. Não os vi em foto.
Acessibilidade: ok. A linha de apoio vazia no erro e no aluno sem turma fica com `aria-hidden` e quem fala é o aviso abaixo das linhas. O corte em reticências é só visual, porque o texto inteiro continua no DOM. As linhas são links e botões nativos, com foco pelo teclado.
Chromebook fraco: sem impacto. A mudança é só de ordem e de classes CSS, sem leitura nova nem lista nova. A 1366 × 768 a tela cabe sem rolagem.
Celular: ok. A 360 px não há rolagem horizontal. As quatro linhas têm cerca de 66 px de altura, bem acima dos 44 px da ação principal, e a "Conta da escola" tem botão de 44 px. Nada depende de hover. O "Sair" da linha funciona com a leitura presa, o que cumpre a D59. A 360 × 640, "Como estou indo" começa abaixo das quatro linhas e o título dele ainda aparece na primeira dobra. A barra de baixo cobrindo parte do cartão vazio na foto do celular é efeito da captura de página inteira.
Ação oficial protegida: não se aplica, porque Eu não tem ação oficial. O "Sair" é reversível e continua a um toque.
Bloqueantes: nenhum.

Recomendações:
- `apps/web/src/areas/aluno/Eu.tsx` (`linhaDaTurma`): a altura presa corta o texto com reticências. Com nome de escola muito longo, ou com o tamanho da letra aumentado em Ajustes, o nome da escola perde o fim na tela. O texto inteiro segue no DOM para o leitor de tela. A barra do alto no celular também corta o nome da escola. Vale um dia pôr o nome completo da escola em algum lugar que quebre linha, como Privacidade ou Ajustes. Hoje não bloqueia: a turma e a série, que são o que o aluno usa, vêm primeiro e ficam visíveis.
- Na foto do celular, "Como estou indo" ficou abaixo da dobra, depois das linhas e da Conta da escola. A correção e o `docs/interface.md` já registram isso como custo aceito, e a regra "o que tem altura fixa vem antes" justifica a ordem. Fica para a validação medir se o aluno acha o conteúdo.

Arquivos principais: `apps/web/src/areas/aluno/Eu.tsx` e `docs/interface.md`.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-16 23:54:58 · `tasks/correcoes/2026-12-16-linhas-da-conta-em-eu-descem.md`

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

A correção só mexe na tela de Eu do aluno e nos testes de navegador. Em `apps/web/src/areas/aluno/Eu.tsx` mudam a ordem dos blocos e a altura fixa da linha que mostra a turma. Nenhum pedido ao servidor foi criado, a tela não passou a buscar dados de novo sozinha e não houve rota, fila, migration nem chamada de modelo novas. O erro da turma continua com "Tentar de novo", então queda de rede ainda não desloga ninguém (regra 80, item 6). Os testes novos em `e2e/aluno-eu.spec.ts` só interceptam as chamadas da turma, de "Como estou indo" e da Conta da escola, ou usam a API local. Nenhum chama provedor pago.

Recomendações:
- Medi pelo código, não rodei a tela: o "Sair" agora fica no alto e responde antes de os dados chegarem, sem depender da turma nem de "Como estou indo". Isso alivia a manhã de segunda, porque o aluno sai sem ficar esperando uma leitura lenta. Vale citar no cenário de carga do fim da aula, quando muitos alunos saem ao mesmo tempo, como prova de que a saída não depende de nenhuma leitura.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-16 23:55:03 · `tasks/correcoes/2026-12-16-linhas-da-conta-em-eu-descem.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum novo. A tarefa só muda a ordem dos blocos de Eu do aluno e a altura da linha de apoio do título (turma, série e escola do próprio aluno, que já eram lidas por `GET /v1/minha-turma`). Não mexe em API, DTO, migration nem repository.

Fora da tabela de dados do `docs/lgpd.md`: nada.

Autorização por objeto: ok. Nenhuma rota foi criada nem alterada. Nas quatro fotos o aluno só vê a própria turma e as próprias tarefas corrigidas: nenhum colega, nenhum professor, nenhuma matrícula no conteúdo da tela.

Logs: limpos. O diff não adiciona `console` nem `logger`.

Auditoria: não se aplica. O aluno lê o próprio dado, e a tarefa não tem exportação nem alteração de nota ou de permissão.

Envio externo: nenhum.

Seed/fixture: sintético. Os e2e usam `criarAlunoComMatricula`, domínios `.test` e `escola-a.educa-sintetica.test`, o tenant `aaaaaaaa-…-00000000000a` e a escola "Escola sintética". O ajudante `renomearEscolaNoBanco` já existia em `e2e/support/seed.ts:266`. As fotos mostram "Colégio sintético da vitrine cheia/vazia" e "Aluno Sintético Caio/Téo".

O que conferi para a regra 20:
- A linha de apoio no erro e no aluno sem turma fica vazia e `aria-hidden` (`apps/web/src/areas/aluno/Eu.tsx`, `linhaDaTurma`). O estado de erro não expõe dado nenhum.
- O corte em reticências só muda o que aparece. O texto inteiro fica no DOM, e é dado do próprio aluno, então não há o que vazar.
- A "Conta da escola", que agora fica logo abaixo das linhas, só mostra o botão de ligar o provedor. Não aparece e-mail nem foto da conta Google ou Microsoft, o que respeita o item 2 da regra.
- Os 503 simulados no e2e trazem só código e `requisicaoId`, sem stack trace e sem dado no corpo.
- D59: o caso 4 do e2e prova que o "Sair" da linha funciona com as três leituras presas. Sair continua sem depender de leitura.

Pergunta de fechamento: a tarefa não muda o que o sistema guarda nem para onde envia, então a resposta à secretaria fica como estava.

Bloqueantes: nenhum.

Recomendações:
- `e2e/aluno-eu.spec.ts`, `ESCOLA_DE_NOME_LONGO`: o nome inventado cita uma pessoa de forma plausível ("Professora Maria das Graças Albuquerque de Souza…"). Não é dado real, mas foge da convenção "sintético" dos outros nomes de fixture. Prefira um nome longo com "sintética" no texto, para ninguém confundir com uma homenagem a uma pessoa real.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-16 23:55:06 · `tasks/correcoes/2026-12-16-linhas-da-conta-em-eu-descem.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A tarefa só muda a ordem da tela Eu do aluno, a linha abaixo do título, testes e documentos. Não toca schema, API, job, seed de Nota nem webhook. Todos com autor humano? Sim: nenhum caminho foi criado ou alterado.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. "Como estou indo" segue mostrando só correção de objetiva já aprovada, e a tela vazia diz "Depois que quem dá a aula aprovar a primeira correção, ela aparece aqui." Não há saída nova de IA.
Supervisão do tutor: ok. Nada do Tutor foi alterado.
Autonomia declarada e visível: sim. O ponto não foi tocado e não regrediu.

Bloqueantes: nenhum.

O que conferi da regra 70:

- **Item 4b, sair nunca é mais difícil que entrar.** A correção resolve a pendência que eu tinha recomendado na 1ª rodada da correção `2026-12-15-sair-de-eu-cai-em-bem-vindo`.
  - Agora as quatro linhas (Privacidade, Ajustes, Rever a introdução, Sair) vêm logo abaixo do título, em `apps/web/src/areas/aluno/Eu.tsx:247`. Acima delas só fica a linha abaixo do título, com altura fixa, em `Eu.tsx:237`. Essa linha continua ocupando o espaço também quando a turma dá erro ou o aluno está sem turma, para as linhas não subirem.
  - O teste `e2e/aluno-eu.spec.ts`, no caso "com as três leituras presas…", prova que o toque em "Sair" sai na hora, mesmo com as três leituras da tela ainda carregando. Isso é o contrário dos dois casos que saíram de `minha-turma.spec.ts` e `tamanho-da-letra.spec.ts`, que exigiam esperar o carregamento terminar. A troca é correta: a regra passa a ser da tela, e não de um ajudante de teste.
- **Privacidade** continua na primeira linha, à vista nas quatro fotos. Isso atende ao pedido do `privacy-guardian` de não descer o caminho do titular aos próprios direitos.
- **Fotos** (`.processo/vitrine/aluno--aluno-eu--computador.png`, `aluno--aluno-eu--celular.png`, `vazia--aluno--aluno-eu--computador.png`, `vazia--aluno--aluno-eu--celular.png`):
  - Não há saída de IA sem rótulo.
  - Não há nota, conceito nem sugestão de nota de discursiva ou redação. "1 de 4 certas" é resultado de objetiva aprovada, produzido fora desta tarefa.
  - Não há nada que induza uso. "Sair" aparece na primeira dobra nos dois tamanhos, na lateral ou no topo, e também na linha.
  - Não há inferência sobre o jeito do aluno nem ranking.
- **Itens 7, 8 e 9** não foram tocados.

Recomendações:

- A 360 px, "Como estou indo" agora começa abaixo das quatro linhas e da Conta da escola. A tarefa registra esse custo. Quando o F9 trouxer "o que o Tutor lembra" para Eu (D66, regra 70, item 4d), vale conferir se o caminho do aluno para ver e contestar o que o Tutor sabe continua fácil de achar no celular, e não só lá embaixo.
- O teste de unidade da altura fixa (`apps/web/src/areas/aluno/Eu.test.tsx`, caso "a linha de apoio tem altura presa…") só confere nomes de classe. A garantia real fica com o e2e. Não bloqueia, porque a tarefa diz que medir altura é papel do e2e.

Arquivos relevantes:
- apps/web/src/areas/aluno/Eu.tsx
- e2e/aluno-eu.spec.ts
- e2e/support/casca.ts
- tasks/correcoes/2026-12-16-linhas-da-conta-em-eu-descem.md

## revisor-geral · 1ª rodada · APROVADO · 2026-12-16 23:55:23 · `tasks/correcoes/2026-12-16-linhas-da-conta-em-eu-descem.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido
Bloqueantes: nenhum
Recomendações:
- **Teste que só relê as classes.** O caso de `Eu.test.tsx` que prova a altura presa da linha de apoio confere o texto das classes (`h-[2lh]`, `line-clamp-2`, `lg:h-[1lh]`, `lg:line-clamp-1`), ou seja, repete o código em vez de provar a regra. Quem prova a altura é o caso 1 de `e2e/aluno-eu.spec.ts`, com a escola de nome longo. Na unidade, basta conferir que o texto inteiro fica no DOM.
- **Seletor frágil.** Em `Eu.test.tsx`, os casos do erro e do sem turma acham a linha de apoio por `closest('header')?.querySelector('p > span')`, o que depende de como a `Page` monta a descrição por dentro. Um `data-testid` ou a busca pelo papel seria menos frágil.
- **Frase repetida.** Em `Eu.tsx`, o JSDoc de `Eu` diz duas vezes que as linhas existem em todo estado e que o "Sair" não depende de leitura: no parágrafo novo e no antigo, sobre 1366 × 768. Dá para tirar a repetição do parágrafo antigo.
- **Erro engolido no e2e.** Em `e2e/aluno-eu.spec.ts`, os `.catch(() => undefined)` das rotas presas engolem qualquer erro de `continue` ou `fulfill`, e não só o da página que já fechou no teardown. Se a intenção é só esse caso, um comentário de uma linha bastaria.
- **O que vi nas fotos.** As quatro fotos batem com o desenho do Arquiteto (`.processo/ordens/desenho-de-eu.md` no checkout do térreo): o título com a linha de apoio, as quatro linhas, a Conta da escola e "Como estou indo", na mesma ordem no computador e no celular. A 360 px a linha de apoio ocupa as duas linhas reservadas. A barra inferior aparecendo no meio de `aluno--aluno-eu--celular.png` parece efeito da captura da página inteira com a barra fixa, e não do código desta tarefa. A qualidade visual é do `frontend-reviewer`.

Arquivos auditados:
- `apps/web/src/areas/aluno/Eu.tsx`
- `apps/web/src/areas/aluno/Eu.test.tsx`
- `e2e/aluno-eu.spec.ts`
- `e2e/support/casca.ts`
- `e2e/meus-dados.spec.ts`
- `e2e/minha-turma.spec.ts`
- `e2e/tamanho-da-letra.spec.ts`
- `docs/interface.md`
- `TODO.md`
- `tasks/correcoes/2026-12-16-linhas-da-conta-em-eu-descem.md`

## test-engineer · 1ª rodada · APROVADO · 2026-12-16 23:55:59 · `tasks/correcoes/2026-12-16-linhas-da-conta-em-eu-descem.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz.** A turma, "Como estou indo" e a Conta da escola com os dois provedores chegam por último, e o `y` e a altura das quatro linhas não mudam depois de cada leitura.
- **Borda: turma, série e escola de nome comprido.** Mais de duas linhas a 360 px e mais de uma a 1366 px.
- **Borda: as duas leituras falham.** Turma e memória com 503: os dois "Tentar de novo" aparecem e as linhas não sobem.
- **Borda: aluno sem turma no ano.** O 404 vem da API de verdade.
- **Borda: rede lenta.** As três leituras presas e soltas, cada uma na sua vez.
- **D59 e regra 70, 4b: sair nunca depende de leitura.** O "Sair" da linha leva a `/entrar` com as três leituras presas.
- **Ordem no DOM e linha de apoio.** A linha de apoio está presente em todo estado: vazia e `aria-hidden` no erro e no sem turma, com altura presa.
- **Fora do escopo.** Não há cenário de permissão, de isolamento nem de concorrência: a tarefa só muda a ordem da tela. Não há escrita, nem dado novo, nem operação que possa acontecer duas vezes.

**Cobertos:**
- **Os quatro casos de `e2e/aluno-eu.spec.ts`**, nos projetos `chromebook` e `celular`:
  - "com a turma, "Como estou indo" e a Conta da escola chegando por último…"
  - "com a leitura da turma e a de "Como estou indo" falhando…"
  - "o aluno sem turma no ano: o aviso chega…"
  - "com as três leituras presas e "Carregando…" na tela, o toque no "Sair"…"
- **A unidade em `apps/web/src/areas/aluno/Eu.test.tsx`** (22 de 22 verdes, rodei agora):
  - a ordem título → linhas → "Como estou indo";
  - a Conta da escola entre as linhas e "Como estou indo";
  - o aviso de sem turma e o alerta de erro depois das linhas;
  - a linha de apoio vazia e `aria-hidden` no erro e no sem turma;
  - as classes de altura presa.
- **Mutações.** Os 9 blocos cobrem as três trocas de ordem, a classe antiga (`max-md:min-h-[2lh]`), o `return undefined` no erro, o `aria-hidden`, os dois ramos do texto e a espera antiga em `sairPelaLinhaDeEu`. O `--faltando` deu 0.
- **Sem `.skip` nem teste comentado.** Nenhum mock esconde a regra: as leituras são presas com `page.route` e soltas pela API de verdade, ou com uma resposta fixa só onde o caso precisa (memória e 503). Não há chamada a provedor de IA.
- **Os dois casos removidos** de `e2e/minha-turma.spec.ts` e `e2e/tamanho-da-letra.spec.ts` provavam o ajudante e afirmavam o contrário da regra nova. Sair é correto: o caso 4 é o inverso deles e prende as mesmas leituras. Conferi os imports desses arquivos e nenhum ficou sem uso.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Nome de teste desatualizado.** Em `apps/web/src/areas/aluno/Eu.test.tsx:121` o caso ainda se chama "com dado: … "Como estou indo" antes das linhas", mas agora afirma o contrário. Renomear para "as linhas antes de "Como estou indo"".
2. **Comentário desatualizado.** Em `e2e/aluno-eu.spec.ts:216` o comentário ainda diz "o título com a turma, "Como estou indo", as linhas". Trocar pela ordem nova.
3. **Largura de tablet sem e2e.** Entre 768 e 1023 px a linha de apoio passou a reservar duas linhas, e não há e2e nessa largura. Na largura `lg`, só a classe protege o `lg:h-[1lh]`: tirada ela, a linha fica em 2lh no Chromebook e as linhas continuam paradas, então o e2e não pega. Hoje quem pega é o caso de unidade que lê `className`. Se a tela crescer, vale um caso de e2e num viewport de 800 px ou uma mutação explícita só da parte `lg:`.
4. **Pedido do `infra-guardian` fechado sem dizer.** O item do `TODO.md` que fecha trazia "o caso de rede lenta no teste de carga da tela do aluno, não ficar só no e2e" (`tasks/correcoes/achados/2026-12-13-meus-dados-celular-fica-no-eu.md:22`). O texto novo do `TODO.md` e o documento da correção não dizem por que isso deixou de valer. Com a ordem nova, a posição não depende da rede, e o motivo é razoável, mas falta uma linha que diga isso, para a validação não reabrir o pedido.

Arquivos relevantes:
- tasks/correcoes/2026-12-16-linhas-da-conta-em-eu-descem.md
- apps/web/src/areas/aluno/Eu.tsx
- apps/web/src/areas/aluno/Eu.test.tsx
- e2e/aluno-eu.spec.ts
- e2e/support/casca.ts

## test-engineer · 2ª rodada · APROVADO · 2026-12-17 00:43:43 · `tasks/correcoes/2026-12-16-linhas-da-conta-em-eu-descem.md`

VEREDITO: APROVADO

Cenários exigidos (os da 1ª rodada, sem mudança de escopo):
- caminho feliz: as três leituras chegam uma de cada vez, e o `y` e a altura das quatro linhas da conta não mudam;
- borda: o nome da escola passa de duas linhas a 360 px e de uma a 1366 px;
- borda: a leitura da turma e a de "Como estou indo" falham (503);
- borda: o aluno está sem turma no ano;
- D59: o "Sair" funciona com as três leituras presas;
- a ordem no DOM, na unidade;
- nos dois projetos (chromebook e celular).

Não há caso de permissão nem de isolamento: a correção mexe só na ordem da tela, sem tocar dado de escola.

Cobertos: todos, como na 1ª rodada. O diff desta rodada muda o nome de um teste de unidade, o nome da fixture, dois comentários (um no e2e, um no JSDoc de `Eu.tsx`) e o `TODO.md`. Nenhuma asserção mudou.

- **O caso 1 ainda mede o que diz?** Sim.
  - O nome novo tem cerca de 170 caracteres; o antigo tinha cerca de 147. Na linha de apoio ele vem depois da turma e da série por extenso, o que dá uns 210 caracteres.
  - A 360 px a linha de apoio é `text-sm` (14 px) em cerca de 328 px, uns 45 a 50 caracteres por linha. São quatro ou cinco linhas, bem acima das duas que o nome tem de passar.
  - A 1366 px, a largura "conversa" da `Page` vai até 768 px (`apps/web/src/components/ui/Page.tsx:8`, `:84`), uns 105 a 115 caracteres por linha. São duas linhas, então passa de uma.
  - A 4ª mutação (só no celular, troca `line-clamp-2 h-[2lh] lg:…` por `max-md:min-h-[2lh]`) só fica vermelha se o texto final passar de duas linhas a 360 px. O nome ficou mais comprido, então a folga aumentou. Ela continua chegando à cláusula pelo motivo certo.
  - O caso continua prendendo as três leituras e conferindo `lugarDasLinhas` depois de cada uma (`e2e/aluno-eu.spec.ts:114-131`). Ele também confere `toContainText(ESCOLA_DE_NOME_LONGO)` no header (`:129`), o que prova que o nome que mede é o que está na tela.
- **O nome novo do teste confere com o corpo?** Sim. As asserções em `apps/web/src/areas/aluno/Eu.test.tsx:139-140` dizem turma, depois "Sair", depois "Como estou indo", que é exatamente "as linhas antes de 'Como estou indo'". O nome antigo dizia o contrário do que o teste prova. O comentário corrigido em `e2e/aluno-eu.spec.ts:217` agora também bate com a ordem nova.
- **O comentário novo do `.catch`** (`e2e/aluno-eu.spec.ts:96`) explica a rota presa sem desligar nada. Não esconde asserção.
- **O nome da fixture** agora se declara sintético ("Escola Sintética…"). O antigo parecia nome de pessoa real, então isso melhora a regra 20, item 17.
- **`TODO.md`:** a minha recomendação da 1ª rodada (falta e2e entre 768 e 1023 px) está registrada, com dono e momento. A justificativa de o "caso de rede lenta no teste de carga" não virar teste de carga está correta: o caso 1 prende e solta as leituras uma a uma, e o caso 4 prova a saída com tudo preso.
- Não há `.skip`, teste comentado, mock da regra nem chamada a provedor de IA. Não há operação concorrente nova.

Bloqueantes: nenhum.

Recomendações:
- A 4ª mutação foi provada pelo portão com a fixture antiga. Pelas contas acima ela segue vermelha, mas a prova formal com o nome novo é a do portão antes do commit. Basta confirmar que o carimbo é do tree atual.
- Continua válida a da 1ª rodada, já registrada no `TODO.md`: nenhum e2e entre 768 e 1023 px, e nada no e2e do chromebook pega a retirada só do `lg:h-[1lh]` (quem pega é o caso de unidade que lê `className`).
