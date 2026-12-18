# Achados das revisões — `tasks/correcoes/2026-12-17-material-pronto-some-na-esteira.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-17 23:53:52 · `tasks/correcoes/2026-12-17-material-pronto-some-na-esteira.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A tarefa só mexe em e2e e no `TODO.md`. `git diff --name-only -- apps packages` não devolve nada, então nenhum arquivo de `apps/*/src` nem de `packages/*/src` mudou, e não há migration, DTO, rota nem repository novos.

Fora da tabela de dados do docs/lgpd.md: nenhum. Não entrou campo novo.

Autorização por objeto: ok, porque nenhuma rota mudou.
- O caso novo em `e2e/material-painel.spec.ts` segura a primeira leitura de `/v1/disciplinas` com a sessão da própria coordenadora sintética. Não chama nada com id de outra escola.
- O guarda novo em `e2e/guardas.spec.ts` monta uma página HTML falsa na própria rota do teste e não toca a API.

Logs: limpos.
- A única saída nova é o aviso da esteira (`linhaDoAviso`). O texto dele vem de `descricaoDaTelaTravada` (`e2e/support/profiles.ts:154-156`), que grava só o caminho da URL, sem a parte depois do `?`, e o prazo em ms. Não grava id, nome nem nada do conteúdo da tela.
- `esperarAsLeiturasDaTela` (`e2e/support/coordenacao.ts:71-84`) não registra nada. Só confere o que a tela mostra.

Auditoria: não se aplica. A tarefa não cria leitura de dado de aluno, exportação, nota, permissão nem aprovação de saída de IA.

Envio externo: nenhum. Nenhum caminho de IA foi tocado.

Seed/fixture: sintético. Os cenários continuam saindo de `criarEquipeComSenha`, `montarEstruturaNoBanco` e `materialPronto`. Os textos novos são de laboratório ("Capítulo pronto", "Carregando o resumo…").

Fotos da tela (as 6 que abri das 12, as dois casos, as três abas e os dois tamanhos; as outras 6 não abri):
- Escola cheia, computador: `material-cheia-materiais`, `material-cheia-cobertura` e `material-cheia-licencas`, todas `--computador.png`.
- Escola cheia, celular: `material-cheia-materiais--celular.png`.
- Escola vazia: `material-vazia-materiais--computador.png` e `material-vazia-licencas--celular.png`.

Nelas aparecem só o nome sintético da escola, o nome sintético da própria coordenadora logada, títulos de material e contagens por disciplina e série. Não aparece nenhum aluno: nem nome, nem matrícula, nem nota, nem conteúdo. Como a tarefa não mudou código de produção, nenhum achado nas fotos vem desta correção.

Pergunta de fechamento: a correção não altera o que o sistema guarda nem para onde envia. O arquivo do titular e o registro em `ExecucaoAgente` continuam como estavam.

Bloqueantes: nenhum.

Recomendações:
- O item novo do `TODO.md` pede levar `esperarAsLeiturasDaTela` às outras telas, e algumas delas mostram aluno. Quando isso for feito, o conteúdo esperado tem de ser buscado pela função na página (`role`) ou pela região, nunca por nome ou matrícula de aluno sintético. Assim, se o aviso da esteira ou o `error-context.md` crescerem um dia, não passam a carregar texto de pessoa.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-17 23:53:57 · `tasks/correcoes/2026-12-17-material-pronto-some-na-esteira.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum. A tarefa só muda testes e2e e o `TODO.md`. Nenhum arquivo de `apps/*/src`, `packages/*/src` ou de migration mudou, e nenhum teste chama provedor de IA pago. Por isso não há como violar rate limit, fila, concorrência, índice, migration ou métrica.
Recomendações:
- A causa ficou só no teste, e é a correção certa para o teste. No produto, uma leitura que recebe o cabeçalho e nunca o corpo só é largada pelo prazo de 20 s do cliente (`PRAZOS_DA_CHAMADA_MS.leitura`), e depois o TanStack Query repete. Na rede lenta de uma escola às 10h, a coordenação esperaria uns 21 s para ver a tela Material. Vale saber se isso acontece em produção: medir no cliente quantas leituras são largadas pelo prazo e quanto tempo a tela leva para carregar de fato. Se o número for alto, um prazo menor ou a repetição mais cedo nas leituras desta tela passa a valer a pena. Fica para a validação e não bloqueia: a falha só foi vista no Chromium do e2e, sob a rede lenta simulada, e a causa dentro dele não está provada.
- A entrada no `TODO.md` só liga as outras telas que abrem por `abrirPelaApiSemMedirAPrimeiraCarga` "na primeira queda da esteira". A outra opção já está escrita lá: levar a espera para o `loadUnthrottled`. Isso corrigiria todas as telas de uma vez e evitaria esperar a próxima queda na esteira com a mesma assinatura.

Arquivos auditados:
- `e2e/support/coordenacao.ts`
- `e2e/material.spec.ts`
- `e2e/material-painel.spec.ts`
- `e2e/guardas.spec.ts`
- `tasks/correcoes/2026-12-17-material-pronto-some-na-esteira.md`

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-17 23:54:03 · `tasks/correcoes/2026-12-17-material-pronto-some-na-esteira.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A correção só mexe em e2e, `TODO.md` e na própria tarefa. `git status` não mostra nenhum arquivo alterado em `apps/`, `packages/`, `tools/`, `docs/` ou `.claude/`. As funções de abertura (`abrirMaterial`, `abrirMaterialPeloEndereco`, `abrirCobertura`, `abrirLicencas`) e o ajudante novo `esperarAsLeiturasDaTela` só esperam a tela carregar e seguram rotas de leitura (`/v1/disciplinas`, resumo). Nenhum deles grava `Nota` nem cria seed com nota. Todos com autor humano? Sim, porque não há nenhum caminho novo.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Nenhuma saída de IA que chegue ao aluno foi criada ou alterada.

Supervisão do tutor: ok. O Tutor não foi tocado.

Autonomia declarada e visível: sim. A governança dos agentes não mudou.

**Fotos da tela** (12 arquivos lidos em `.processo/vitrine/`, as três abas da tela Material da coordenação, escola cheia e vazia, computador e celular):
- Nenhuma nota, conceito, sugestão de nota ou dado de desempenho de aluno aparece. A tela mostra contagens de material por disciplina e série, situação de processamento e licenças.
- Na aba Cobertura (`material-cheia-cobertura--computador.png` e as outras três de cobertura), o texto diz: "Os capítulos são classificados pela IA, e a coordenação corrige a classificação em Material". A IA aparece marcada como autora, e a classificação é de material da escola pela BNCC, não de aluno. Esse texto já existia e a tarefa não o alterou.
- No estado vazio (`material-vazia-materiais--*.png`), o texto diz que o Assistente e o Tutor tiram atividades e explicações do material "sempre citando a página". Os agentes aparecem com nome de função, e nada sugere uso automático sem aprovação.
- Nenhum elemento induz uso. "Sair" está visível no computador e no celular.
- Nenhuma métrica, ranking ou lista nominal de professor.

Bloqueantes: nenhum.

Recomendações: nenhuma da regra 70. A correção não altera produto, e as asserções existentes dos specs de Material continuam como estavam. O caso novo em `e2e/material-painel.spec.ts` e os dois de `e2e/guardas.spec.ts` não envolvem nota, correção, Tutor, autonomia de agente nem indicador de professor.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-17 23:54:07 · `tasks/correcoes/2026-12-17-material-pronto-some-na-esteira.md`

VEREDITO: APROVADO
Tela vista: sim (12 fotos, das três abas de Material no computador e no celular, cheia e vazia). Na escola cheia, Licenças aparece sem nenhuma licença e Cobertura antes da escolha da série, então o estado com dado dessas duas abas não foi visto.
Estados: ok. Esta correção não toca `apps/web/src`, só e2e e `TODO.md`. Carregando e erro foram conferidos no código e nos specs, que não rodei. Os casos que seguram a leitura de propósito na abertura passam `leituraSegurada` (`e2e/material.spec.ts`, `e2e/material-resumo.spec.ts`) e continuam afirmando o "Carregando…". Não vi asserção removida nem afrouxada.
Acessibilidade: sem mudança de interface. As varreduras `seriousViolations` seguem nos specs, e nas fotos há rótulo no campo Série e a aba ativa marcada.
Chromebook fraco: a mudança é só no teste. A primeira carga agora termina as leituras antes de a rede do perfil voltar. O ajudante tira só o limite de rede (`loadUnthrottled`, em `e2e/support/profiles.ts`), e o limite de CPU continua. O que o caso faz depois segue na rede lenta.
Celular: nas fotos a 360 px não há rolagem horizontal nem ação escondida, e o vazio convida ao próximo passo. A barra inferior no meio de `material-cheia-materiais--celular.png` vem da captura de página inteira.
Ação oficial protegida: sim (nenhuma ação mudou)
Bloqueantes: nenhum
Recomendações (as duas já existiam antes desta correção e não a reprovam):
- Em `.processo/vitrine/material-cheia-materiais--celular.png`, o nome da escola no topo vira "Colég...", o que não permite reconhecer a escola.
- Na mesma tela, o aviso "Séries atribuídas na migração" usa "migração", termo pouco claro para a coordenação. Ele é desenhado em `apps/web/src/areas/coordenacao/material/ResumoDoMaterial.tsx`, e algo como "antes de a escola passar a informar a série" diria o mesmo.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-17 23:54:19 · `tasks/correcoes/2026-12-17-material-pronto-some-na-esteira.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A correção só muda e2e e o `TODO.md`. Nenhum arquivo de `apps/*/src` ou `packages/*/src` mudou, nada da arquitetura muda, e não há divergência a levar à `techspec.md` nem ao `cenarios.md`.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Recomendações:

1. **Caso "sem licença", `e2e/material.spec.ts:280-290`.** O `aguardar` próprio desse caso espera só "Nenhum material ainda" e não chama `esperarAsLeiturasDaTela`. Assim, o `main` pode ainda ter algum "Carregando…" (o resumo ou as séries) quando a rede do perfil volta. É a mesma família da queda, e as séries alimentam o formulário que o caso preenche. Por isso a afirmação do documento de que "as funções de abertura dos seis specs a chamam" não vale para esse caso. A correção é trocar o `aguardar` por `esperarAsLeiturasDaTela(page, lista(page).getByText('Nenhum material ainda'))`.

2. **Espera padrão de `abrirMaterialPeloEndereco`, `e2e/material.spec.ts:124`.** Quando o endereço abre o painel (`?material=`), o diálogo é modal (`showModal`) e o `main` fica inerte. Se o Playwright tirar o `main` da árvore de papéis nesse estado, `getByRole('main').getByRole('status')` conta 0 sempre, e a metade "nenhum Carregando…" da espera fica vazia. A leitura do próprio painel também não é esperada. Vale conferir esse ponto. A saída pode ser esperar o conteúdo do diálogo, ou procurar o `status` na página inteira quando o alvo é o diálogo.

3. **Prazo do caso novo, `e2e/material-painel.spec.ts:313` (`PRAZO_DA_ABERTURA_TRAVADA_MS = 5_000`).** A carga depois da recarga tem só 5 s, contra os perto de 2 s medidos na máquina local. Se o runner da esteira levar o dobro, como a regra 40 diz, a folga fica pequena e o caso pode cair na segunda espera. Se cair, convém subir o prazo da segunda espera, mantendo o da primeira curto.

4. **Escopo do ajudante, `e2e/support/coordenacao.ts:71-84`.** O "Carregando…" é procurado no `main` inteiro, não dentro do `conteudo`. Isso está certo para o que a correção quer, mas o nome do segundo caso em `e2e/guardas.spec.ts` ("espera o Carregando… de dentro dele sumir") sugere outra coisa. Seria melhor que o nome do caso dissesse "no `main`", para não induzir quem usar o ajudante em outra tela.

As fotos mostram a tela Material sem mudança. Esta correção não altera tela, e não vi nelas nada que contrarie o glossário ou a tarefa.

## test-engineer · 1ª rodada · APROVADO · 2026-12-17 23:54:46 · `tasks/correcoes/2026-12-17-material-pronto-some-na-esteira.md`

VEREDITO: APROVADO

Cenários exigidos:
- Caminho feliz: as seis funções que abrem a tela Material só devolvem depois que o conteúdo da tela aparece e nenhum "Carregando…" sobra no `main`.
- Borda 1: uma leitura trava na abertura (o cabeçalho chega e o corpo não, como no traço da esteira). A tela recarrega uma vez, registra a anotação e o aviso da esteira, e devolve com a lista já lida.
- Borda 2: o conteúdo ainda não montou e não há nenhum "Carregando…" na tela. A espera não pode devolver só porque falta o indicador.
- Borda 3: o conteúdo já montou, mas tem um "Carregando…" dentro dele (o resumo). A espera tem de aguardar esse indicador sumir.
- Borda 4: os casos que seguram uma leitura de propósito na abertura (`os estados sem dado…` e `o "Enviar material" não sai do lugar…`) continuam abrindo sem a espera, e as asserções deles ficam como estavam.
- Permissão e isolamento: não se aplicam. Nenhuma leitura nem escopo mudou, e os dois casos de "segunda pessoa" (material e licenças) seguram a leitura depois da abertura, por um caminho que a correção não toca.
- Concorrência: não se aplica.

Cobertos:
- Borda 1: `e2e/material-painel.spec.ts` › `a abertura recarrega uma vez, ainda sem a rede lenta, e devolve a tela com a lista lida`. O caso confere que a linha "Pronto · 12 páginas" aparece, que houve exatamente 2 leituras, que a anotação é igual a `descricaoDaTelaTravada(...)` e que saiu 1 aviso.
  - Mutação 1: sem a espera, a leitura segura só cai no prazo de 20 s do cliente, então o caso fica vermelho pelo motivo certo.
- Borda 2: `e2e/guardas.spec.ts` › `espera o conteúdo que ainda não montou…`.
  - Mutação 2: tirada a espera do conteúdo, a contagem de "Carregando…" já é zero na hora, o ajudante devolve cedo e a lista conta 0. Vermelho pelo motivo certo.
- Borda 3: `e2e/guardas.spec.ts` › `com o conteúdo montado, espera o Carregando… de dentro dele sumir`.
  - Mutação 3: tirada a espera do indicador, o status continua contando 1. Vermelho pelo motivo certo.
- Borda 4: `leituraSegurada: true` está em `e2e/material.spec.ts:543` e em `e2e/material-resumo.spec.ts:130`. O diff não tira nem muda nenhuma asserção, e nenhum caso ganhou prazo maior.
- A tabela de testes do documento (um caso de reprodução e dois guardas) tem cada linha com seu teste, citado pelo nome.
- Não há `.skip`, teste comentado nem mock que esconda a regra. A rota só simula a trava, que é o que se quer provar.
- Nenhum arquivo de `apps/*/src` nem de `packages/*/src` mudou, e o `--faltando` dá 0.

Bloqueantes: nenhum

Recomendações:
1. **O nome do caso promete mais do que ele prova.** Em `e2e/material-painel.spec.ts:323`, o "ainda sem a rede lenta" não é verificado por nada. Se a chamada de `esperarAsLeiturasDaTela` fosse levada para depois de `abrirPelaApiSemMedirAPrimeiraCarga`, já com a rede do perfil de volta, o caso continuaria verde. Hoje só a estrutura do código garante que a espera corre antes de a rede voltar. A saída é tirar essa parte do nome ou deixar escrito que ela não é afirmada.
2. **Há um caso que a correção não alcança, embora o documento diga que alcança todos.** Em `e2e/material.spec.ts:285-288`, o caso `sem licença, o diálogo diz "Envio recusado"…` passa o próprio `aguardar` e só espera "Nenhum material ainda". Assim, as leituras do resumo e das séries, as mesmas que travaram no traço, podem continuar saindo já com a rede lenta. Basta envolver a espera do caso com `esperarAsLeiturasDaTela(page, lista(page).getByText('Nenhum material ainda'))`.
3. **A asserção que fecha o caso de reprodução é mais frouxa que o comentário.** Em `e2e/material-painel.spec.ts:337`, o `toBeVisible()` sem prazo ainda espera os 5 s padrão do `expect`, e o comentário diz que a lista "já tem de estar na tela". Um `expect(await linhaDe(...).getByText('Pronto · 12 páginas').count()).toBe(1)` diria exatamente isso. Não chega a ser bloqueante: com a mutação 1 o caso fica vermelho de qualquer forma.
4. **As outras cinco chamadas não têm mutação** (`material`, `material-classificacao`, `material-cobertura`, `material-licencas` e `material-resumo`). Nenhum teste fica vermelho sem elas, porque elas só endurecem os casos contra a trava da rede. O mecanismo está provado pelos três blocos, e isso fica só como registro para a retro.

Não rodei os e2e nesta rodada, porque eles precisam da API e do web no ar. As três mutações já foram provadas pelo portão da tarefa.

Arquivos auditados:
- `tasks/correcoes/2026-12-17-material-pronto-some-na-esteira.md`
- `e2e/support/coordenacao.ts`
- `e2e/guardas.spec.ts`
- `e2e/material-painel.spec.ts`
- `e2e/material.spec.ts`
- `e2e/material-resumo.spec.ts`
- `e2e/material-licencas.spec.ts`
- `e2e/material-cobertura.spec.ts`
- `e2e/material-classificacao.spec.ts`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-18 00:08:20 · `tasks/correcoes/2026-12-17-material-pronto-some-na-esteira.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. Só mudaram e2e, o `TODO.md` e o documento da correção. Nenhum arquivo de `apps/*/src` nem de `packages/*/src` mudou, então não há divergência a levar à `techspec.md` nem ao `cenarios.md`.
Portão local: carimbo válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

As quatro recomendações que fiz na 1ª rodada foram tratadas:
1. **Caso "sem licença"** (`e2e/material.spec.ts:287`): a espera agora passa por `esperarAsLeiturasDaTela`. O conteúdo esperado é o mesmo, e a espera também exige que nenhum "Carregando…" sobre antes de a rede lenta voltar. O documento da correção registra isso.
2. **Endereço que abre o painel modal** (`e2e/material.spec.ts:124`): foi conferido e registrado na seção Correção do documento. Com o `<dialog>` dentro do `main`, a contagem do `status` dá 1, então a espera não fica vazia. O código não mudou, o que é coerente com o resultado.
3. **Prazo de 5 s do caso da abertura travada**: foi para o `TODO.md` e para a tabela "Recomendações sem aplicar", com a condição que eu tinha posto ("se cair").
4. **Nome do caso em `e2e/guardas.spec.ts:404`**: virou "espera o Carregando… do `main` sumir". O bloco de mutação no documento acompanha o nome novo.

Duas recomendações do test-engineer da 1ª rodada também entraram:
- **Nome do caso de reprodução**: perdeu o "ainda sem a rede lenta", e o documento agora diz que essa parte não é afirmada.
- **Asserção do caso de reprodução** (`e2e/material-painel.spec.ts:337`): passou de `toBeVisible()` para contagem sem espera, que diz o que o comentário diz. O bloco de mutação foi atualizado com a nova linha de falha.

As fotos mostram a tela Material igual à da 1ª rodada. Isso é esperado, porque nada de `apps/web` mudou.

Recomendações:
- No caso "sem licença", a espera deixou de usar `SIGN_IN_TIMEOUT_MS` (20 s) e passou a usar o prazo da espera da tela de `esperarATela`, que ainda recarrega a página. A frase "nenhum caso ganhou prazo maior" continua valendo, mas o documento poderia dizer que o prazo desse caso agora é o de `esperarATela`.
- `tasks/correcoes/2026-12-17-material-pronto-some-na-esteira.md:69`: a linha em branco no meio da lista de "Correção" separa os dois itens novos dos anteriores, o que é só cosmético.

## test-engineer · 2ª rodada · APROVADO · 2026-12-18 00:08:23 · `tasks/correcoes/2026-12-17-material-pronto-some-na-esteira.md`

VEREDITO: APROVADO

Cenários exigidos (os mesmos da 1ª rodada; a rodada 2 só mexe em nome, asserção e um `aguardar`):
- Caminho feliz: as funções de abertura dos seis `e2e/material*.spec.ts` só devolvem a tela quando o conteúdo dela aparece e não sobra nenhum "Carregando…" no `main`.
- Borda 1: a leitura trava na abertura (chega o cabeçalho e não chega o corpo). A tela recarrega uma vez, registra a anotação e o aviso da esteira, e devolve com a lista já lida.
- Borda 2: o conteúdo ainda não montou e não há "Carregando…" na tela. A espera não pode devolver antes da hora.
- Borda 3: o conteúdo já montou e ainda há um "Carregando…" no `main`. A espera aguarda esse aviso sumir.
- Borda 4: os casos que seguram a leitura de propósito (`leituraSegurada`) abrem sem a espera, e as asserções deles ficam como estavam.
- Borda 5, nova nesta rodada: o caso `sem licença…`, que tem `aguardar` próprio, agora também passa pelo ajudante e continua exigindo "Nenhum material ainda".
- Permissão, isolamento e concorrência: não se aplicam. Nenhuma rota, escopo ou código de `apps/*/src` ou `packages/*/src` mudou.

Cobertos:
- **Borda 1:** `e2e/material-painel.spec.ts:323` › `a abertura recarrega uma vez e devolve a tela com a lista lida`.
  - Atendi minhas recomendações 1 e 3 da 1ª rodada. O nome não promete mais o "ainda sem a rede lenta", e o documento diz com todas as letras que isso não é afirmado (linhas 48-50).
  - O `toBeVisible()`, que esperava o tempo padrão, virou `expect(await ….count()).toBe(1)` (linha 337). Agora a asserção diz exatamente que a lista já está na tela quando a abertura devolve, e o caso fica mais forte.
  - O bloco de mutação 1 foi atualizado: o nome e a marca de falha batem com o código.
  - Na mutação, o caso continua vermelho pelo motivo certo: sem a espera, a abertura devolve com a leitura das disciplinas ainda segura, e a contagem dá 0.
- **Borda 2:** `e2e/guardas.spec.ts` › `espera o conteúdo que ainda não montou…`, sem mudança.
- **Borda 3:** `e2e/guardas.spec.ts:404`. O caso mudou só de nome, para `com o conteúdo montado, espera o Carregando… do \`main\` sumir`, e o bloco 3 acompanhou. A asserção é a mesma.
- **Borda 5:** `e2e/material.spec.ts:287`. Atendi minha recomendação 2.
  - O texto "Nenhum material ainda" continua exigido, agora pelo `esperarAsLeiturasDaTela`, que também exige que não sobre nenhum "Carregando…".
  - Nenhuma asserção de regra ficou mais frouxa. O prazo do caso deixou de ser o `SIGN_IN_TIMEOUT_MS` e passou a ser o de `esperarATela`, que recarrega a tela quando ela trava. Esse é justamente o mecanismo da correção, não um prazo maior.
  - O `SIGN_IN_TIMEOUT_MS` continua importado e em uso no arquivo, então o lint não acusa.
- **Recomendação 4 da 1ª rodada** (as outras cinco chamadas sem mutação): foi recusada com o motivo na tabela de "Recomendações sem aplicar". É aceitável, porque eu mesmo a tinha deixado só como registro.
- **Árvore de trabalho:** confere com o commit `3beea645`. O `git diff` só acusa os dois documentos que ainda não foram commitados.
- **Itens proibidos:** não há `.skip`, teste comentado nem mock que esconda a regra. A rota só simula a leitura travada.
- **Tabela de testes:** cada uma das três linhas tem o seu teste, citado pelo nome. O `--faltando` dá 0.

Bloqueantes: nenhum.

Recomendações:
1. A conferência do painel modal (`abrirMaterialPeloEndereco` com `?material=`, um `<dialog>` aberto por `showModal` dentro do `main`) está escrita no documento, nas linhas 72-74, mas não virou teste. Se ninguém a guardar, uma mudança no `Sheet` ou no Playwright que tire o `main` da árvore de acessibilidade deixa calada a metade "nenhum Carregando…" da espera. Um terceiro caso em `e2e/guardas.spec.ts`, com a mesma página mínima, guardaria isso. Não bloqueia: não é cláusula nova desta correção.

Não rodei os e2e: eles precisam da API e do web no ar, e as três mutações, com os nomes novos, já passaram pelo portão da tarefa.

Arquivos auditados:
- .processo/ordens/2026-12-17-material-pronto-some-na-esteira-r2.diff
- tasks/correcoes/2026-12-17-material-pronto-some-na-esteira.md
- e2e/material-painel.spec.ts
- e2e/material.spec.ts
- e2e/support/coordenacao.ts
- e2e/guardas.spec.ts
