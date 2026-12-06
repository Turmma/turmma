# Achados das revisões — `tasks/prd-discursiva-e-redacao/11_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-06 03:57:25 · `tasks/prd-discursiva-e-redacao/11_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. A tarefa só mexe na tela. Ela usa as rotas `POST /v1/artefatos/a-mao`, `PUT /v1/artefatos/:id/discursivas` e `POST /v1/atividades-aplicadas`, que vieram da 2.0 e já foram auditadas. Os pedidos levam só o que a professora escreve (enunciado, gênero, texto motivador, limite, código da habilidade, rubrica) mais `turmaId`, `disciplinaId`, `titulo` e `chaveEnvio`. Os dois interruptores novos, `mostrarRubrica` e `correcaoCega`, são booleanos da aplicação. Nenhum dado de aluno entra nos pedidos.

Fora da tabela de dados do docs/lgpd.md: nada. Nenhuma migration, e nenhum campo de pessoa novo no contrato.

Autorização por objeto: ok, porque nada mudou no servidor. A autorização das rotas continua na API da 2.0 e da 5.0. O mock do e2e (`e2e/support/assistente.ts`) repete o `NAO_ENCONTRADO` e o `CONFLITO` da API. A tela trata `NAO_ENCONTRADO` com a frase do catálogo (`editor-de-discursivas.ts:58`), sem resposta própria que confirme se o registro existe.

Logs: limpos. Não há `console`, `localStorage`, `sessionStorage` nem telemetria em `EscreverAMao.tsx`, `EditorDeDiscursivas.tsx`, `editor-de-discursivas.ts` e `AplicacaoDoArtefato.tsx`. O rascunho fica só no estado do componente. Na URL entra apenas o UUID do artefato (`habilidadesDoArtefatoQueryOptions`).

Auditoria: nenhuma ação nova da tela exige auditoria pela regra 20, item 10. Criar e editar o próprio artefato e aplicar já ficam registrados no servidor.

Envio externo: nenhum. A criação à mão e o editor não passam por modelo, e nenhum campo vem preenchido pelo Assistente (D55). A tela diz isso em `EscreverAMao.tsx:194`.

Seed/fixture: sintético. As fotos mostram "Colégio sintético da vitrine", "Professora Sintética Helena f8cfbc5a", turmas com sufixo de hash e "Enunciado sintético". Os testes e o e2e usam rubrica e enunciado inventados ("Argumento", "Explique a conservação da massa.").

O que as fotos mostram:
- Criados e o diálogo "Escrever à mão", na escola cheia e na vazia, no computador e no celular: só turma e disciplina da professora, com o título vazio. Nenhum dado de aluno.
- O artefato, abas Conteúdo e "Na turma": a contagem agregada "2 de 4 alunos enviaram", que já existia. Nenhum nome nem matrícula.
- O artefato escrito à mão mostra "Escrita por você." no lugar do `AgentSignature`. É coerente com a regra 70, item 4a, e com o §7b(d).
- O resumo de aplicar diz "Com o nome do aluno" ou "Às cegas", sem nome nenhum (`AplicacaoDoArtefato.tsx:725`).

Bloqueantes: nenhum.

Recomendações:
1. O aviso para não pôr nome de aluno no enunciado, no tema ou no texto motivador continua sem entrar. A tarefa já registra isso em "Recomendações sem aplicar" e no TODO.md (`privacy-guardian`, 3.0). Com a escrita livre em vários campos que viram PDF e vão para a turma, a frase de ajuda no campo do editor ficou mais urgente (`EditorDeDiscursivas.tsx`, nos campos de enunciado e texto motivador; `EscreverAMao.tsx:194`). A decisão é do produto.
2. No pedido de criar, a assinatura da chave (`EscreverAMao.tsx:59`) é o corpo inteiro serializado e fica guardada num `ref` enquanto o diálogo está aberto. Não há risco porque nada é persistido, mas quem mexer depois não deve levar essa assinatura para armazenamento nem para log.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-06 03:57:32 · `tasks/prd-discursiva-e-redacao/11_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma. A tarefa 11.0 só muda frontend, e2e e docs, sem migration nem schema em `apps/api` ou `packages/`.
Queries verificadas: nenhuma no servidor. As chamadas novas do cliente em `apps/web/src/areas/professor/artefatos/api/artefatos.ts` são `POST /v1/artefatos/a-mao` e `PUT /v1/artefatos/:id/discursivas`. A chamada alterada em `AplicacaoDoArtefato.tsx` é `POST /v1/atividades-aplicadas`, que agora leva `mostrarRubrica` e `correcaoCega`. Nenhuma das três manda `escolaId` nem `anoLetivoId`. O pedido de criar passa por `escreverArtefatoRequestSchema`, que recusa `escolaId` no corpo (prova em `packages/shared/src/assistente/discursiva.test.ts:153`). A escola vem do token, e o escopo no servidor é das rotas de tarefas anteriores, já auditadas. O cache sai por id: `setQueryData` e `invalidateQueries` usam o id do artefato e a chave da lista, sem chave por escola montada pelo cliente.
Teste de isolamento: presente e efetivo, na camada desta tarefa. `e2e/professor-discursiva-editor.spec.ts:252` cria duas escolas reais. A professora da segunda abre o artefato da primeira na mesma aba, depois de sair da conta. O teste exige a resposta neutra "Este artefato não está disponível", nenhum título no corpo da página, nenhum botão de editar e nenhum título no cache de consultas. Se o servidor deixasse de filtrar pela escola, ou se o cache sobrevivesse à troca de conta, o teste quebraria. Ids no teste são UUID (`randomUUID`).
Bloqueantes: nenhum
Recomendações:
- `e2e/support/assistente.ts` (rota `escreverDiscursivas`): o mock responde 404 só para artefato que não existe. Cobrir também o `PUT` num artefato de outra turma ou de outra escola, com a mesma resposta, deixaria o mock fiel ao contrato da regra 6. O e2e real já cobre a leitura, mas não a escrita.
- Na tela, o `PUT /discursivas` sobre artefato de outra escola não tem caso e2e com API real. O isolamento depende do teste de integração da rota (tarefa 2.0). Vale citar o caso exato dele na tabela "Testes que provam a regra" de `tasks/prd-discursiva-e-redacao/11_task.md`.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-06 03:57:50 · `tasks/prd-discursiva-e-redacao/11_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança é a tela de autoria da professora e o diálogo de aplicar. Ela não mexe no backend, na fila, na IA, em migration nem no modo sala.
Rate limit: ok. As duas rotas novas que a tela chama, `POST /v1/artefatos/a-mao` e `PUT /v1/artefatos/:id/discursivas`, passam pela trava global de excesso de pedidos (`RateLimitGuard`). Ela conta pelo usuário e pela escola do token, não pelo IP (`apps/api/src/app.module.ts:185-191`).
Fila e prioridade: ok, não se aplica. Nada novo vai para a fila. Criar e editar fazem uma gravação curta, sem modelo e sem PDF.
Concorrência: protegida.
- Na criação, um clique duplo ou um reenvio repete a mesma `chaveEnvio` com o mesmo corpo. Uma trava no cliente segura o segundo envio (`EscreverAMao.tsx`, `reservarEnvio`), e o backend grava uma vez só (`createComChave`, depois `porChaveDeEnvio`).
- No salvar, o `PUT` troca a lista inteira, então mandar duas vezes dá o mesmo resultado. O backend trava o artefato (`lockParaTrocar`, `for update`) antes de ver se ele já foi aplicado ou adaptado. A tela trata o `CONFLITO` relendo o artefato e fechando o editor.
Índice e paginação: ok. A tela não traz query nova.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. Não há código novo no caminho quente. As rotas usam o `UsageInterceptor` global.
Bloqueantes: nenhum

Recomendações:
- `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx:549`: o salvar só se protege do clique duplo pelo `salvar.isPending`, que depende do estado da tela já atualizado. Dois envios no mesmo instante podem mandar dois `PUT`. Não faz estrago, porque a troca da lista inteira dá o mesmo resultado. Mesmo assim, vale usar a trava em `ref` do `EscreverAMao` para manter o mesmo padrão.
- Edição em duas abas: o `PUT` não confere a versão do que foi lido, então a última aba a salvar apaga a edição da outra sem aviso. O risco é baixo, porque é a mesma professora no próprio rascunho. Um `atualizadoEm` ou uma versão no pedido, com `CONFLITO` quando não bater, fecharia o caso. Isso fica para o Arquiteto, no contrato da 2.0.
- `e2e/support/assistente.ts:338`: o mock conta `questoes` somando objetivas e discursivas. Vale confirmar que o `AtividadeAplicada.questoes` da API real conta do mesmo jeito, para o mock não ficar diferente da API.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-06 03:58:13 · `tasks/prd-discursiva-e-redacao/11_task.md`

VEREDITO: APROVADO
Tela vista: sim (14 fotos lidas, escola cheia e vazia). A vitrine não tem atividade com discursiva. O editor aberto, o artefato só leitura e o Aplicar com discursiva ficaram sem foto e foram revistos pelo código, pelo teste de unidade e pelo e2e.
Estados: ok. Criados e o artefato já tinham os quatro estados, e o botão novo não os muda (`Criados.test.tsx`). O vazio de Criados na foto convida a agir ("Nada gerado ainda… IR PARA FERRAMENTAS"). O diálogo tem carregando ("Carregando as suas turmas…"), vazio ("Você ainda não tem turma confirmada…", com "Criar" desligado) e erro, que diz o que fazer ("Não foi possível criar a atividade. Tente de novo em instantes.") e deixa o que foi escrito.
Acessibilidade: ok, com ressalvas nas recomendações.
- Todo campo tem rótulo. Cada critério e cada item são um `fieldset` com `legend`.
- O erro fica ao lado do campo.
- O aviso de limite está em `role="status"`.
- O foco entra no título do editor e volta ao botão que o abriu.
- Os dois interruptores têm a dica ligada por `aria-describedby`.
- `seriousViolations` do e2e roda sobre o diálogo e o editor.
Chromebook fraco: ok. As listas têm no máximo 20 itens, então não pedem virtualização. Não há upload de imagem e o diálogo é leve. Não rodei o throttling de CPU e de rede, e o e2e não o declara para esta tela.
Celular: ok.
- As fotos a 360 px não mostram rolagem de lado nem corte. O diálogo "Escrever à mão" rola por dentro.
- Os botões compactos têm 44 px no celular e 36 px a partir de `md` (`button-variants.ts:76`). Os interruptores têm 44 px.
- A ação principal ("Criar", "Salvar") tem 44 px.
- Nada depende de hover. `conferirATela` confere alvo de 24 px, `horizontalOverflow` e `paginaNaoRola` nos projetos `chromebook` e `celular`.
- Nada exige o celular.
Ação oficial protegida: sim. "Aplicar à turma" é `ConfirmDialog` de família oficial. O resumo mostra Atividade, Turma, Questões ("3 objetivas e 2 discursivas" ou "1 redação"), Rubrica e Correção, e o efeito diz que a correção das discursivas é da professora. Os dois interruptores abrem ligados e o pedido os leva. "No papel" fica desligado com a frase do porquê.
Rastro de IA e D55: o documento escrito à mão diz "Escrita por você." e não leva `AgentSignature` nem selo. Nenhum campo vem preenchido, e o e2e confere que `VOCABULARIO_DE_NOTA` não aparece. Rodei os dois testes de unidade: 78 passaram em `EditorDeDiscursivas.test.tsx` e `AplicacaoDoArtefato.test.tsx`. O e2e não foi rodado.
Bloqueantes: nenhum. A página não rola a 1366 × 768 (a linha `Rolam` diz nenhuma). Não encontrei texto em inglês, id ou chave de tradução nas telas, nem cor ou fonte fora da paleta.

Recomendações:
- `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx`, linha do botão "Acrescentar nível": o `aria-label` "Acrescentar um nível ao critério N" não contém o texto visível "Acrescentar nível" (WCAG 2.5.3, rótulo no nome). Quem usa comando de voz não consegue chamar o botão pelo que lê. Os outros botões do editor estão corretos. Sugestão: "Acrescentar nível ao critério N".
- `docs/interface.md` §1.10 diz que a falha de salvar fica em `role="status"`, mas `EditorDeDiscursivas.tsx` (`FormularioDoEditor`) usa `role="alert"`. O código está certo para um erro, então é o texto do doc que deve mudar.
- `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx:193` e `:207`: `idDoPapelFechado` está no parágrafo "só se aplica no computador" mas nada o referencia. A frase aparece na tela, mas o leitor de tela não a liga ao cartão "No papel" desligado. Ligue-a por `aria-describedby` (o `OptionCard` hoje não aceita) ou tire o `useId`.
- O vazio de Criados ("Nada gerado ainda…") só aponta para Ferramentas. A professora que quer escrever à mão acha o botão no cabeçalho, mas a frase podia citá-lo.
- O `<h3>` do editor ("Editando. Nada muda para a turma enquanto você não salvar.") é uma frase, não um título, e entra na lista de títulos do leitor de tela. Um `<p tabIndex={-1}>` com foco programático serve igual.
- As três recomendações da própria tarefa continuam abertas e dependem de decisão de produto: o selo da IA item a item na atividade gerada que ganhou discursiva à mão, o aviso para não pôr nome de aluno no enunciado, e a frase de que o PDF leva a rubrica sempre.
- Falta foto do editor aberto, do artefato só leitura e do Aplicar com discursiva. A validação deve fotografá-los com um seed que tenha discursiva.

Arquivos principais:
- apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
- apps/web/src/areas/professor/artefatos/EscreverAMao.tsx
- apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-06 03:58:45 · `tasks/prd-discursiva-e-redacao/11_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. As três divergências (o diálogo em arquivo próprio, a criação sem habilidade, o aviso das adaptações de linguagem na página da versão adaptada) estão na `techspec.md` §9 e no `cenarios.md` §6, com a seção 1.10 nova no `docs/interface.md`.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes:
- `apps/web/src/areas/professor/artefatos/EscreverAMao.tsx:195-197`. O diálogo "Escrever à mão" faz uma leitura própria (`useInfiniteQuery(meusVinculosQueryOptions)`) e não tem o estado de erro. A tela só distingue `isPending` de `turmas.length === 0`. Se a leitura dos vínculos falha, ela mostra o texto de vazio, `TEXTO_SEM_TURMA` ("Você ainda não tem turma confirmada. Confirme o seu vínculo…"). Isso diz algo falso à professora, manda confirmar um vínculo que já existe e não oferece "Tentar de novo". "Criar" também fica desligado sem motivo, pela linha 213. O caso acontece de verdade: `Criados.tsx:157` mostra a lista mesmo com os vínculos em erro, então a professora consegue abrir o diálogo nesse estado. Isso viola a regra 50, itens 5 (os quatro estados) e 12 (o erro diz o que fazer).
  Correção exigida: tratar `vinculos.isError` com o estado de erro do projeto (o `ErrorState`, ou a frase de erro com "Tentar de novo" chamando `refetch`). Mostrar `TEXTO_SEM_TURMA` só com a leitura terminada sem erro e a lista vazia. Cobrir com um caso em `EditorDeDiscursivas.test.tsx`: vínculos em erro mostram a falha e o botão de tentar de novo, e não mostram o texto de vazio. Acrescentar o bloco de mutação dessa condição em "Mutações".

Recomendações:
- `AplicacaoDoArtefato.tsx:193` e `:206-209`: `idDoPapelFechado` é gerado e posto no `<p>`, mas nada aponta para ele. O "No papel" desligado não fica ligado ao seu porquê por `aria-describedby`. Ligar os dois, ou tirar o `useId` que não serve para nada.
- `editor-de-discursivas.ts:56-60`, usado em `EscreverAMao.tsx:213`: `textoDaFalhaDoEditor` responde ao `CONFLITO` com `TEXTO_DO_EDITOR_FECHADO` ("…depois que a atividade vai à turma…"). Esse texto não faz sentido na criação. Hoje o `a-mao` não responde `CONFLITO`, então não é bug, mas o texto padrão da criação devia cobrir esse caso também.
- `EditorDeDiscursivas.tsx` tem 589 linhas. A divergência da 11.0 justificou o arquivo novo do diálogo dizendo que `Criados.tsx` passaria de 300 linhas. Pelo mesmo critério, a leitura (`LeituraDaDiscursiva`, `LeituraDasDiscursivas`) e o `FormularioDeDiscursivas` cabem em arquivos próprios.
- Fotos `professora--professor-artefatos-01a249cc-…--computador.png` e `…--Na-turma--computador.png`: a vitrine mostra "Prova de frações", com objetivas, gabarito e fonte "material da escola", como "Atividade escrita à mão · escrito em" e "Escrita por você.". O código está certo: `artefato.repository.ts:75` marca como escrito à mão todo artefato sem `execucaoId`. A causa é o fixture da vitrine, que grava artefato gerado sem execução. A foto passa uma ideia errada da regra 70, item 4a. Gravar a execução no fixture, ou usar um artefato à mão de verdade (só discursivas), para a vitrine mostrar o caso que a tela distingue.
- A vitrine não tem atividade com discursiva. O editor aberto, o só leitura e o Aplicar com os dois interruptores não aparecem em nenhuma foto, só no e2e. Pôr uma atividade com discursiva na vitrine cobriria isso nas próximas tarefas (12.0 a 14.0).

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-06 03:59:14 · `tasks/prd-discursiva-e-redacao/11_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A 11.0 é só de tela. As duas rotas novas que a tela chama, `POST /v1/artefatos/a-mao` e `PUT /v1/artefatos/:id/discursivas`, gravam artefato e não `Nota`. O Aplicar só manda `mostrarRubrica` e `correcaoCega`. Todos com autor humano? Sim, porque nenhum caminho novo grava `Nota`.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok.
- A atividade gerada segue com a assinatura do agente e com a entrega pendente, como antes.
- A versão adaptada de uma atividade escrita à mão nasce com entrega pendente e não passa pelo modelo (`apps/api/src/artefato/adaptacao.command.ts:20-21,46,68`). Por isso a tela não põe nela a assinatura da IA (`Artefato.tsx:216`).
- A exceção do tutor (D47) não aparece fora do tutor.

Supervisão do tutor: ok. A tarefa não toca o tutor.

Autonomia declarada e visível: sim. A tarefa não muda nenhum agente.

D55 (discursiva e redação): ok.
- Nenhum campo, tela ou texto sugere nota, nível ou conceito.
- O diálogo "Escrever à mão" (fotos `professora--professor-criados--Escrever-à-mão--computador.png` e `--celular.png`, e as da escola vazia) abre sem nenhum campo preenchido e diz "Nenhum campo vem preenchido pelo Assistente" (`EscreverAMao.tsx:194`).
- O Aplicar e o editor dizem "o Assistente não corrige nem sugere nível" (`aprovar.ts`, `EFEITO_DE_APLICAR_COM_DISCURSIVA`; `editor-de-discursivas.ts:342`).
- A leitura da rubrica não mostra soma, total nem gabarito (`EditorDeDiscursivas.tsx:67-110`).
- O vocabulário de nota está proibido no e2e (`e2e/professor-discursiva-editor.spec.ts:72,91,148,293`).

Rótulo de IA: o documento escrito à mão sai sem a assinatura nem o selo "IA", e o gerado mantém os dois. Os testes cobrem os dois lados (`EditorDeDiscursivas.test.tsx:392-418`; `e2e/professor-discursiva-editor.spec.ts:89-90,146-147`).

Supervisão não é vigilância e medida do professor (itens 7 e 8): a tarefa não cria métrica nem indicador, nem de aluno nem de professor.

Bloqueantes: nenhum.

Recomendações:
1. **A vitrine mostra um conteúdo com cara de IA como "Escrita por você."** Nas fotos `professora--professor-artefatos-01a249cc-...--computador.png`, `--Na-turma--computador.png` e `--celular-3.png`, a "Prova de frações" aparece como "Atividade escrita à mão · escrito em …" e "Escrita por você.". Ela tem objetivas com explicação, fontes do material da escola e o texto "Gere a atividade de novo".
   - A causa é que a marca de "escrito à mão" vem só da falta de execução (`apps/api/src/artefato/artefato.repository.ts:75`), e as sementes do e2e que a vitrine usa gravam atividade objetiva sem execução: `e2e/support/atencao-db.ts:140`, `e2e/support/governanca.ts:155` e `:309`, `e2e/support/professor/criados.ts:49`, `e2e/support/atividade-db.ts:96`.
   - Em produção isso não acontece. A rota de escrever à mão só aceita discursivas, o adaptador sempre grava a execução, e a limpeza por prazo só anonimiza a execução, sem apagá-la nem desligá-la do artefato.
   - Mesmo assim, a escola de teste passa a mostrar ao revisor o contrário da regra 4a. A versão adaptada pendente de "Estequiometria", que é uma entrega de IA, também sai sem a assinatura.
   - Correção sugerida: as sementes gravam uma `execucao_agente` para a atividade objetiva sintética, e um teste prova que a atividade semeada mostra a assinatura da IA.
2. **A discursiva escrita à mão dentro de uma atividade gerada fica sob a assinatura da IA.** A assinatura do Assistente cobre o documento inteiro, inclusive a discursiva e a rubrica que a professora escreveu (`Artefato.tsx:216`). Isso não viola a regra, porque rotula a mais e não a menos, mas pode levar a escola a achar que a IA fez a rubrica. Já está no `TODO.md`, com o Arquiteto como dono.
3. **O PDF sempre traz a rubrica.** O diálogo de aplicar diz se o aluno lê a rubrica (`aprovar.ts:273`), mas não avisa que o PDF exportado a traz de qualquer jeito. Já está no `TODO.md` e depende de produto.
4. **Na versão adaptada de uma atividade escrita à mão, a linha da assinatura fica vazia** (`Artefato.tsx:216`, o ramo `!adaptada`): não aparece nem a assinatura da IA nem "Escrita por você.". Dizer de quem é o conteúdo, por exemplo "Escrita por você; adaptada na formatação", deixaria claro para a professora quem escreveu o que ela vai aprovar.

Arquivos relevantes:
- apps/web/src/areas/professor/artefatos/Artefato.tsx
- apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
- apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
- apps/web/src/areas/professor/artefatos/EscreverAMao.tsx
- apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
- apps/web/src/areas/professor/atividades/aprovar.ts
- apps/api/src/artefato/artefato.repository.ts
- e2e/support/atencao-db.ts
- e2e/support/governanca.ts

## test-engineer · 1ª rodada · REPROVADO · 2026-12-06 03:59:59 · `tasks/prd-discursiva-e-redacao/11_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:** cada linha da tabela da 11.0 e as linhas novas de `cenarios.md` §6. São estas:
- a rubrica 5 × 6;
- o 7º nível, o 7º critério e o mínimo de 1 critério e de 2 níveis;
- os tetos do enunciado e do limite;
- o editor fechado depois de aplicar, de adaptar e na versão adaptada;
- o `CONFLITO` quando outra aba aplica;
- a assinatura da IA nos dois sentidos;
- os dois interruptores, só com discursiva;
- "No papel" desligado com o porquê;
- os quatro estados de Criados, do diálogo e do artefato;
- os recomeços (1) a (4);
- 1366 × 768 e 360 px;
- o vocabulário de nota.

Também entram:
- **Permissão:** a professora sem vínculo confirmado não cria.
- **Isolamento:** a segunda professora na mesma aba, de outra escola.
- **Concorrência:** clique duplo em "Criar" (a mesma chave de envio) e a edição contra a aplicação.

**Cobertos:** rodei `EditorDeDiscursivas.test.tsx` e `AplicacaoDoArtefato.test.tsx`: 78 testes, todos passaram. Os testes de unidade cobrem:
- a rubrica, os limites de critério e de nível, o editor fechado (aplicado, com versão adaptada, versão adaptada) e o `CONFLITO`;
- a assinatura nos dois sentidos, o aviso das adaptações de linguagem e o "Gabarito" só com objetiva;
- a chave de envio (repete com o mesmo corpo, muda com o conteúdo) e "Criar" desligado sem turma;
- os interruptores (ligados por padrão, no pedido, no resumo, só com discursiva), "No papel" e o resumo das questões.

Os 27 blocos de mutação chegam à cláusula pelo motivo certo. A concorrência de verdade, com duas chamadas em `Promise.all`, já está na API: `apps/api/src/artefato/discursiva-a-mao.int.test.ts:190` (a mesma chave) e `:445` e `:463` (edição contra aplicação). O isolamento usa a API de verdade no recomeço (1). A permissão está em "sem vínculo confirmado…". Não há `.skip`, e nenhum teste chama provedor de IA.

**Bloqueantes:**

1. **Recomeço (3) não testa nada.** `e2e/professor-discursiva-editor.spec.ts:234-250`
   - **O que está errado:** a trava (`api.trocar('artefato', …)` com `gate`) entra depois de a leitura do primeiro artefato já ter terminado (linha 230). Ao navegar para `outro`, nenhum pedido do primeiro fica no ar, então `segura.abrir()` não solta resposta nenhuma. A ausência de "Explique…" passaria mesmo sem nenhuma proteção.
   - **Correção exigida:**
     - armar a trava antes da leitura do primeiro (antes do `goto` ou da navegação para `id`);
     - navegar para `outro` com essa leitura presa;
     - provar com `expect.poll` que o pedido de `id` chegou e ficou preso;
     - só então soltar e conferir que nada dele aparece.
   - Vale também dar ao caso um nome próprio, `recomeço (3)`, como a tabela cita.

2. **Recomeço (4) não provoca a releitura da lista.** `e2e/professor-discursiva-editor.spec.ts:103-105`
   - **O que está errado:** `window.dispatchEvent(new Event('focus'))` não dispara refetch no `@tanstack/react-query` 5.102.8. O `focusManager` só escuta `visibilitychange` (`node_modules/@tanstack/query-core/build/modern/focusManager.js:12`). A leitura que falha nunca acontece, e o teste passa sem que o diálogo enfrente releitura nenhuma.
   - **Correção exigida:** provocar a releitura de verdade, por `visibilitychange` ou pela invalidação que a tela já faz. Contar as leituras de `artefatos` no handler trocado e exigir, com `expect.poll`, que a leitura que falha ocorreu antes de conferir o título.

3. **O diálogo "Escrever à mão" não tem o estado de erro, e o erro aparece como vazio.** `apps/web/src/areas/professor/artefatos/EscreverAMao.tsx:195-196`
   - **O que está errado:** se `meusVinculosQueryOptions` falha, `isPending` fica falso e `turmas` vazio. A tela então diz "Você ainda não tem turma confirmada…", uma frase falsa (regra 50, item 5; a própria tabela pede "o vazio só com a leitura terminada"). A linha 9 da tabela cita só o `Criados.test.tsx` que já existia, que não abre o diálogo.
   - **Correção exigida:**
     - tratar `vinculos.isError` com a frase do que fazer e "Tentar de novo";
     - em `EditorDeDiscursivas.test.tsx`, um caso com os vínculos respondendo 500 que exige a frase de erro, a ausência de `TEXTO_SEM_TURMA` e "Criar" desligado;
     - um caso do carregando ("Carregando as suas turmas…").

4. **Cláusulas de regra novas sem bloco de mutação.** Os testes que as prendem já existem; falta declarar os blocos:
   - `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx:561`: `vista.motivo !== undefined` é o que tira "Editar" da tela depois de aplicar ou adaptar. Bloco: `editando || vista.motivo !== undefined` → `editando`. Teste: › o artefato aplicado é só leitura.
   - `apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts:278` (total vazio) e `:279` (> 20 questões): os limites da §3. Blocos: `=== 0` → `=== -1`, e `>` → `>=`. Teste: › sem nenhuma questão no total… (o "com 19, uma" pega o segundo).
   - `editor-de-discursivas.ts:207`: o intervalo do limite (100 a 1.500, 500 a 5.000). Blocos: `>=` → `>` (pego por `redacao('500')`) e `<=` → `<` (pego por `redacao('5000')` e pelo 1500 da discursiva).
   - `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx:439`: `comDiscursiva ? EFEITO_DE_APLICAR_COM_DISCURSIVA`, a frase da D55 na confirmação ("o Assistente não corrige nem sugere nível"; regra 50, item 8). Bloco: `comDiscursiva ?` → `false ?`. Teste: › com discursiva, os dois interruptores abrem ligados….

**Recomendações:**
- **Nomes que prometem mais do que o teste faz:**
  - "o limite… 1.500 e 100 passam" (`EditorDeDiscursivas.test.tsx:276`): o 100 nunca é enviado. Falta incluí-lo, ou acertar o nome.
  - "mudar a turma ou uma discursiva…" (`:610`): só muda o tema. A turma não muda, porque há um vínculo só.
  - O e2e "o diálogo traz os dois interruptores… a tela diz que as adaptações de linguagem não alcançam a discursiva" (`e2e/professor-discursiva-editor.spec.ts:279`) não confere a frase.
  - O recomeço (1) diz "nem o texto da discursiva no cache", mas `criarArtefatoDoVinculo` grava a atividade sem discursiva. O seed deveria levar uma discursiva, e o teste deveria conferir o enunciado fora do corpo da página e do cache. Ali, `expect(editar(page)).toHaveCount(0)` passa sempre.
- **Clique duplo em "Criar" no cliente:** `EscreverAMao.tsx:82` (`enviando.current`) não tem bloco nem teste. Falta um caso com dois `fireEvent.click` seguidos que exija um único POST, ou dois com a mesma `chaveEnvio`. A API já deduplica a chave repetida.
- `EditorDeDiscursivas.tsx:531` (`&& vista.motivo === undefined`): nenhum teste fecha o editor aberto quando a leitura relida volta aplicada. Hoje só o `CONFLITO` cobre isso.
- **Bloco opcional** para o gênero obrigatório da redação (`editor-de-discursivas.ts:232`) e para o gênero e o texto motivador só na redação (`:256-257`). Os dois já têm teste.
- **O 44 px:** o e2e confere 24 px nos interruptores e no rodapé. A 11.4 promete 44 px na ação principal ("Criar", "Salvar", "Aplicar à turma"); falta conferir esses botões com `toBeGreaterThanOrEqual(44)`.
- **A frase da habilidade depois:** `cenarios.md` §6, "Escrever à mão", pede a frase de que a habilidade se escolhe depois (`TEXTO_DA_HABILIDADE_DEPOIS`), e nenhum teste a confere.
- **"Escrita por você." na versão adaptada:** `Artefato.tsx:216` (`!adaptada`). Nenhum teste confere que a versão adaptada de um artefato à mão não diz "Escrita por você.".

Arquivos citados:
- e2e/professor-discursiva-editor.spec.ts
- apps/web/src/areas/professor/artefatos/EscreverAMao.tsx
- apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
- apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
- apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx
- apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
- tasks/prd-discursiva-e-redacao/11_task.md

## revisor-geral · 2ª rodada · APROVADO · 2026-12-06 04:55:38 · `tasks/prd-discursiva-e-redacao/11_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

A correção que exigi na rodada 1 foi feita:
- **O erro dos vínculos tem estado próprio.** Em `apps/web/src/areas/professor/artefatos/EscreverAMao.tsx:95-99`, o `EstadoDasTurmas` mostra o carregando, depois o `ErrorState` do projeto com "Tentar de novo" (chama `refetch`), e só então `TEXTO_SEM_TURMA`. O texto de vazio aparece só com a leitura terminada sem erro e a lista vazia. "Criar" continua desligado durante o erro, e a tela agora diz o motivo.
- **Há teste do erro e do carregando.** Em `EditorDeDiscursivas.test.tsx`, o caso do erro exige a falha, o "Tentar de novo", a ausência do texto de vazio e "Criar" desligado. Depois de tentar de novo, exige o seletor de turma e "Criar" ligado. O caso do carregando também existe.
- **Os blocos de mutação estão no documento.** Em "Mutações" de `11_task.md` há um bloco para a condição do erro e outro para a do carregando.

Os outros itens da ordem também estão aplicados:
- **Itens 2 e 3 (e2e).** O recomeço (3) arma a trava antes da primeira leitura, confere com `expect.poll` que o pedido ficou preso e que foi solto. Conferi que a navegação por `irPara` é feita dentro da página, sem recarregar, então a resposta atrasada chega de fato à página nova. O recomeço (4) agora provoca a releitura de verdade, conta as leituras que falharam e exige ao menos uma.
- **Item 4.** Os 14 blocos novos de mutação estão em "Mutações".
- **Itens 5 a 7.**
  - O `aria-label` do botão passou a ser "Acrescentar nível ao critério N", que contém o texto visível.
  - A `docs/interface.md` §1.10 diz `role="alert"`, como o código.
  - O "No papel" desligado ficou ligado ao seu porquê: o `aria-describedby` está no `fieldset` e só existe quando o parágrafo existe.
- **Item 10.** O mock conta `questoes` só pelas objetivas, como a API.
- **Documento da tarefa.** A tabela "Testes que provam a regra" cita o teste de integração da 2.0 para o isolamento. A linha de subagentes traz os sete revisores. A tabela "Sem aplicar" foi copiada para "Recomendações sem aplicar".

Nas fotos de Criados e do diálogo, na escola cheia e na vazia, não vi nada novo nem fora do escopo. O estado de erro do diálogo não aparece na vitrine; conferi pelo código e pelo teste.

Recomendações:
- **Comentário colado no fim de uma linha.** Em `e2e/professor-discursiva-editor.spec.ts:210`, o comentário "// Aplicar com discursiva: …" está no fim da linha do `toBeVisible`, depois de quatro espaços. Deveria ir para a linha seguinte.
- **Um caso e2e cobre dois assuntos.** O antigo `describe('aplicar a atividade com discursiva')` foi fundido no caso "o erro de um campo…", que agora testa o editor e o aplicar. Se a parte do editor falhar, o aplicar não chega a rodar e ninguém fica sabendo dele. Um caso próprio para o aplicar isola as falhas.
- **O auxiliar de invalidar depende do React por dentro.** `invalidarConsultas`, em `e2e/support/query-cache.ts:564-587`, percorre a árvore interna do React (`__reactContainer$`). É o mesmo caminho que o `queryCache` já usava, então não é um segundo jeito de fazer a coisa. Mas quebra se o React mudar por dentro. Vale um comentário dizendo de qual versão ele depende.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-06 04:55:43 · `tasks/prd-discursiva-e-redacao/11_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration neste diff. O seed `criarArtefatoDoVinculo` (`e2e/support/professor/criados.ts`) grava em `artefato` com `escola_id` e `ano_letivo_id`. Ele lê o vínculo pelo par `id` e `escola_id`, então não monta o documento numa escola errada.

Queries verificadas: nenhum repository, endpoint ou query da API mudou desde a 1ª rodada. Na tela, só a leitura dos vínculos (`EscreverAMao.tsx`) ganhou os estados de carregando e de erro. O pedido continua o mesmo `meusVinculosQueryOptions`, com escopo dado pelo token, e o corpo não leva `escolaId` nenhum. `invalidarConsultas` (`e2e/support/query-cache.ts`) serve só ao teste e roda no cliente. A troca de `questoes` no mock (`e2e/support/assistente.ts`) não mexe em escopo.

Teste de isolamento: presente e efetivo. O recomeço (1) em `e2e/professor-discursiva-editor.spec.ts` faz assim:
- **Controle positivo:** a professora da escola A vê o título e o enunciado da discursiva gravados pelo seed.
- **Outra escola:** a professora da escola B, que vem de `criarEquipeComSenha`, entra na mesma aba e abre o mesmo id. Recebe "Este artefato não está disponível", e nem a página nem o cache, já sem os `acessos`, contêm o título ou o enunciado.

Se a cláusula `escolaId` sumisse da leitura do artefato, a API devolveria o documento à escola B e o caso quebraria nas quatro asserções de ausência. A resposta também é a mesma do id inexistente, como pede a regra 10, item 6. O isolamento do `PUT /discursivas` e do `POST /a-mao` continua no teste de integração da 2.0 (`apps/api/src/artefato/discursiva-a-mao.int.test.ts`), que a tabela de cenários agora cita.

Correções exigidas na rodada anterior: nenhuma, então não havia o que conferir.

Bloqueantes: nenhum.

Recomendações:
- `e2e/support/professor/criados.ts:24`: o parâmetro `discursivas: readonly object[]` aceita qualquer objeto. Tipá-lo com o contrato da discursiva em `@educa/shared` faz o seed quebrar na compilação se o formato mudar. Isso evita que o conteúdo fique ilegível e a ausência do enunciado passe por isolamento sem o ser. O controle positivo da linha 322 já segura esse caso hoje, então isso não bloqueia.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-06 04:55:47 · `tasks/prd-discursiva-e-redacao/11_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Não havia correção exigida na 1ª. Li o diff inteiro (`.processo/ordens/11_task-r2.diff`) e conferi que os arquivos não versionados da árvore de trabalho são idênticos aos do commit `bd110083`.

Campos pessoais tocados: nenhum novo. O diff muda tela, testes e textos; não mexe em contrato, migration nem coluna. O diálogo "Escrever à mão" lê só os vínculos da própria professora (`/v1/meus-vinculos`), que ele já lia na 1ª rodada.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. A tela não mudou nenhuma rota. O isolamento do `PUT /discursivas` e do `POST /a-mao` continua provado em `apps/api/src/artefato/discursiva-a-mao.int.test.ts`, como diz a tabela da tarefa. O recomeço (1) ficou mais forte: `e2e/professor-discursiva-editor.spec.ts` agora grava um enunciado marcado no artefato da primeira professora e confere que esse texto não aparece na tela nem no cache de consultas da segunda, que entra na mesma aba.

Logs: limpos. Não há `console` nem `logger` em `EscreverAMao.tsx`, `EditorDeDiscursivas.tsx` nem `e2e/support/query-cache.ts`.

Erro sem dado: ok. O novo estado de erro em `apps/web/src/areas/professor/artefatos/EscreverAMao.tsx:97` usa `ErrorState`. Esse componente tira a mensagem do catálogo pelo código do erro e nunca mostra status HTTP nem corpo (`apps/web/src/components/states/ErrorState.tsx:5,32`). O erro também não diz que a professora não tem turma, porque o vazio só aparece quando a leitura termina sem erro.

Auditoria: nada de novo que a exija. Não há leitura por coordenação ou rede, exportação, nota nem permissão neste diff.

Envio externo: nenhum. Esta rodada não tem chamada de IA nem integração.

Seed/fixture: sintético.
- `e2e/support/professor/criados.ts` ganhou o parâmetro `discursivas`, preenchido com `DISCURSIVA` e com o texto `Enunciado reservado <uuid>`.
- `e2e/support/query-cache.ts` (`invalidarConsultas`) só manda a página reler o que mostra; não extrai nem envia dado.

Bloqueantes: nenhum.

Recomendações:
- Os seeds de e2e de atividade gerada gravam sem `execucao_agente`. Já está em `TODO.md`, e o registro em `ExecucaoAgente` é o que responde à pergunta de fechamento ("para onde isso já foi enviado"), então convém que o dono não deixe isso cair.
- Continua de pé o aviso para não pôr nome de aluno no enunciado, no tema ou no texto motivador, porque o PDF leva esse texto inteiro. Já está em `TODO.md` como texto de produto.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-06 04:55:51 · `tasks/prd-discursiva-e-redacao/11_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff só muda tela, testes, e2e e documentos, e não toca `Nota`, repository nem job. Todos com autor humano? sim (nenhum caminho novo).
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. Nenhum fluxo de saída de IA mudou. O "Escrever à mão" continua sem modelo e sem campo preenchido pelo Assistente (`apps/web/src/areas/professor/artefatos/EscreverAMao.tsx:206`).
Supervisão do tutor: ok. Esta rodada não toca o tutor.
Autonomia declarada e visível: sim. Esta rodada não muda a governança.
Bloqueantes: nenhum

**O que conferi no diff da 2ª rodada**
- **Estado de erro das turmas.** O `EstadoDasTurmas` (`EscreverAMao.tsx:89-99`) mostra três estados: carregando, erro com "Tentar de novo", e o vazio só quando a leitura termina sem erro. Nenhum deles traz nota, conceito ou texto da IA. O botão "Criar" fica desligado no carregando e no erro, e os testes novos provam isso.
- **Versão adaptada de atividade escrita à mão.** O caso novo prova que ela não diz "Escrita por você." (`Artefato.tsx:216`). Isso evita atribuir à professora um texto que veio da adaptação. A linha da assinatura vazia ficou como recomendação da 1ª rodada, já registrada em `TODO.md`.
- **Editor que fecha na releitura.** Se a atividade já foi aplicada quando a tela relê, o editor aberto fecha e o texto não salvo some da tela. Isso protege a regra de que as discursivas e a rubrica não mudam depois da aplicação.
- **Aplicar com discursiva (e2e movido).** Os dois interruptores continuam ligados por padrão. "No papel" fica desligado e diz o porquê. O e2e confere que o diálogo não tem `VOCABULARIO_DE_NOTA`.
- **Recomeço (1).** Agora prova também que o enunciado da discursiva da professora anterior não aparece na tela nem fica no cache.
- **Correções exigidas na 1ª rodada:** nenhuma. As recomendações da 1ª rodada estão registradas em `TODO.md` e na tabela da tarefa.
- O que está no disco é igual ao que foi auditado (`bd110083`), nos arquivos novos e nos alterados.

**Fotos** (`.processo/vitrine/`)
- **Diálogo "Escrever à mão"**, nas quatro fotos de Criados (escola cheia e vazia, computador e celular): diz "a correção é sempre sua. Nenhum campo vem preenchido pelo Assistente" e que a habilidade da BNCC se escolhe depois. Não há campo, rótulo nem sugestão de nota ou conceito, e nada que induza uso. O texto vem de `EscreverAMao.tsx:206`.
- **Artefato `01a249cc-...`:** a foto mostra "Escrita por você." numa atividade objetiva que cita o material da escola com página, o que tem cara de atividade gerada. A causa é a semente da vitrine, gravada sem `execucao_agente`, e não o código da tarefa. Já está em `TODO.md` como recomendação da 1ª rodada. Não há discursiva na vitrine, então a regra D55 na leitura e no editor não pôde ser vista em foto.

Recomendações:
- As fotos do editor aberto, do só leitura e do "Aplicar" com discursiva continuam faltando, e para isso a vitrine precisa de uma atividade com discursiva. Já está em `TODO.md`.
- A semente das atividades geradas precisa de `execucao_agente`, para a vitrine não mostrar "Escrita por você." em conteúdo de aparência gerada (`professora--professor-artefatos-01a249cc-c262-73e6-85ff-9e3ac22307e3--computador.png`). Já está em `TODO.md`.
- A versão adaptada de uma atividade escrita à mão deveria dizer quem a gerou, em vez de deixar a linha da assinatura vazia. É texto de produto e já está em `TODO.md`.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-06 04:55:52 · `tasks/prd-discursiva-e-redacao/11_task.md`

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
- A da 1ª rodada continua aberta e já está em `TODO.md`: pôr versão no `PUT /v1/artefatos/:id/discursivas` e responder `CONFLITO` quando a versão não bater. Hoje vale a última escrita. O dono é o Arquiteto.
- Em `e2e/professor-discursiva-editor.spec.ts`, por volta da linha 210 do arquivo novo (a linha 363 do diff), o comentário "Aplicar com discursiva…" está colado depois do `toBeVisible(...)` na mesma linha. Funciona, mas atrapalha a leitura. Basta quebrar a linha.

O diff desde a 1ª rodada (`.processo/ordens/11_task-r2.diff`) mexe só na tela, nos testes e na documentação. Não há rota, query, job, migration nem chamada de modelo nova. O que mudou e importa para carga:

- **"Tentar de novo" dos vínculos** (`apps/web/src/areas/professor/artefatos/EscreverAMao.tsx:248`): repete a mesma consulta paginada de `meusVinculosQueryOptions` com `cancelRefetch: false`. Clicar várias vezes não dispara leituras em paralelo.
- **Duplo envio no "Escrever à mão"**: a trava por `ref` já existia junto com a chave de idempotência. Agora há teste que prova que dois envios do formulário mandam um só `POST`, e uma mutação do arquivo da tarefa confere a trava.
- **Mock do e2e** (`e2e/support/assistente.ts:338`): passou a contar só as objetivas, como a API. Nenhum teste chama provedor pago.

Os arquivos novos ainda não commitados são iguais aos do commit `bd110083`, então o código auditado é o que está no worktree. A 1ª rodada não exigiu correções.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-06 04:56:12 · `tasks/prd-discursiva-e-redacao/11_task.md`

VEREDITO: APROVADO
Tela vista: sim (14 fotos lidas: Criados e o diálogo "Escrever à mão", na escola cheia e na vazia, a 1366 e a 360 px; o artefato nos dois tamanhos, com 3 pedaços no celular; e a aba "Na turma"). A vitrine não tem atividade com discursiva. O editor aberto, o só leitura, o Aplicar com discursiva e o estado de erro do diálogo ficaram só pelo código e pelo e2e.
Estados: ok.
- O diálogo "Escrever à mão" tem carregando ("Carregando as suas turmas…", em `role="status"`) e erro. O erro usa o `ErrorState` do catálogo: mensagem por código, "Tentar de novo" e "Tentando de novo…" (`EscreverAMao.tsx:246-250`).
- O vazio ("ainda não tem turma confirmada") só aparece com a leitura terminada sem erro, e o erro não diz que não há turma.
- Com carregando, erro ou vazio, "Criar" fica desligado (`semTurma`).
- O "Tentar de novo" vem de `Button`, que por padrão é `type="button"` (`Button.tsx:25`). Por isso não envia o formulário.
- Criados vazio convida: "Nada gerado ainda", com "Ir para Ferramentas".
- Os testes novos cobrem carregando, erro com nova tentativa e envio duplicado.

Acessibilidade: ok.
- O `aria-label` "Acrescentar nível ao critério N" agora contém o texto visível "Acrescentar nível" (rótulo no nome acessível), o que corrige a palavra "um" que ficava no meio.
- O fieldset "Onde a turma faz a prova" aponta por `aria-describedby` para o texto do porquê de "No papel" estar desligado, só com discursiva (`AplicacaoDoArtefato.tsx:197,207`). O id existe e o elemento é renderizado nesse caso.
- O alerta do rodapé continua vazio até a falha vir (`empty:hidden`).
- O e2e confere o alvo do interruptor (24 px ou mais) e checa violações sérias de acessibilidade.

Chromebook fraco: ok. O carregando é texto parado, sem animação. O envio duplicado é segurado por `ref` antes de o botão desligar. "Rolam a 1366 × 768: nenhuma", e o e2e mantém `paginaNaoRola`. A tela não tem lista longa nem imagem.

Celular: ok.
- Nas fotos a 360 px, nem Criados, nem o diálogo, nem o artefato têm rolagem horizontal ou texto cortado. Os botões e as opções têm altura de toque confortável.
- A barra de baixo que aparece no meio das fotos compridas do artefato é efeito da captura de página inteira, não defeito.
- O e2e novo mede 44 px na ação principal ("Criar", "Salvar", "Aplicar à turma") nos projetos `chromebook` e `celular`.
- Nada depende de hover ou atalho, e nenhum fluxo exige o celular.

Ação oficial protegida: sim. Nada nesta rodada cria nota. "Aplicar à turma" mostra a frase da D55 e os dois interruptores antes de confirmar. O e2e prova que o pedido leva as escolhas.

Bloqueantes: nenhum. Nenhuma das fotos mostra rolagem horizontal, texto cortado, alvo pequeno, termo técnico ou tela vazia em branco. As correções da rodada anterior (nenhuma exigida) seguem de pé. O diff novo, incluindo o estado de erro do diálogo, é coerente com `docs/interface.md`.

Recomendações (nenhuma bloqueia):
1. `EscreverAMao.tsx:246-250`: se a releitura dos vínculos falhar depois de já haver turmas, `isError` fica verdadeiro com dado na mão. A tela mostraria o `ErrorState` acima de um formulário que continua usável. Convém exibir o erro só quando não há `data` (`isError && turmas.length === 0`).
2. Foto `professora--professor-artefatos-01a249cc-…--computador.png`: "Prova de frações" aparece com "Atividade escrita à mão" e "Escrita por você.", mas tem fontes do material, gabarito e explicação, ou seja, cara de gerada. A causa é o seed sem `execucao_agente`. O código decide `escritoAMao` por `execucaoId is null` (`artefato.repository.ts:75`), e na produção toda atividade gerada tem execução. O código vale sobre a foto. O item já está em `TODO.md`.
3. `e2e/professor-discursiva-editor.spec.ts`, em torno da linha 210 do diff (a que termina em `Enunciado salvo devagar.`): o comentário "// Aplicar com discursiva…" ficou na mesma linha do `expect` anterior. Quebrar a linha.
4. A versão adaptada de atividade à mão fica sem assinatura nenhuma (nem "Escrita por você." nem selo do Assistente). Já está em `TODO.md`, e o texto é de produto.
5. O vazio de Criados poderia citar "Escrever à mão" como segundo caminho, e o `<h3>` "Editando. Nada muda até você salvar." poderia virar parágrafo com foco. Os dois já estão em `TODO.md`.

Arquivos principais: `apps/web/src/areas/professor/artefatos/EscreverAMao.tsx`, `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx`, `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx`, `e2e/professor-discursiva-editor.spec.ts`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-06 04:56:17 · `tasks/prd-discursiva-e-redacao/11_task.md`

**VEREDITO: APROVADO**

As quatro correções exigidas na 1ª rodada estão feitas. Rodei `EditorDeDiscursivas.test.tsx` e `AplicacaoDoArtefato.test.tsx`: 83 casos, todos verdes. O e2e eu não rodei; li o código e o diff.

**Cenários exigidos:**
1. Recomeço (3), com a trava armada antes da primeira leitura.
2. Recomeço (4), com a releitura de verdade e contada.
3. O diálogo "Escrever à mão" com os vínculos carregando e em erro, com "Tentar de novo", sem o texto de vazio e com "Criar" desligado.
4. Um bloco de mutação para cada cláusula nova: `vista.motivo` na tela e com o editor aberto, total 0 e mais de 20, limite de 100 a 1.500 e de 500 a 5.000, `comDiscursiva ? EFEITO_DE_APLICAR_COM_DISCURSIVA`, e mais `isPending`, `isError`, `enviando.current`, `!adaptada`, gênero.
5. Os da tabela da 11.0, incluindo as linhas novas: isolamento do `PUT` e do `POST`, 44 px, envio duplo.

**Cobertos:**
- **Recomeço (3)** (`e2e/professor-discursiva-editor.spec.ts:273-306`) virou um caso com nome próprio.
  - A trava entra no `antes` de `entrarEmCriados`, antes de qualquer leitura.
  - `irPara` (`e2e/support/professor/scenario.ts:39`) navega por `pushState` dentro da página, sem recarregar. A resposta atrasada chega mesmo ao app vivo.
  - O caso prova `presas === 1` antes de navegar para `outro`, solta só depois de "Enunciado da outra." aparecer, confere `soltas === 1` e então a ausência do texto do anterior.
- **Recomeço (4)** (`:103-117`): `invalidarConsultas` chama o `invalidateQueries` do próprio `QueryClient`. O `expect.poll` sobre `leiturasQueFalharam` exige a leitura que falha antes de conferir o título.
- **Estados do diálogo:**
  - `EscreverAMao.tsx` tem agora `EstadoDasTurmas`, com o carregando, o `ErrorState` e o vazio só sem erro.
  - Dois casos novos cobrem isso: `EditorDeDiscursivas.test.tsx:705` (carregando: sem vazio, sem alerta com texto, "Criar" desligado) e `:718` (erro 500: um alerta com texto, sem `TEXTO_SEM_TURMA`, "Criar" desligado; "Tentar de novo" relê, volta a turma e "Criar" liga).
  - Os dois blocos `if (false)` caem por motivo certo. Sem `isPending`, aparece o vazio. Sem `isError`, aparece o vazio e falta "Tentar de novo".
- **Mutações:** 14 blocos novos, um por cláusula exigida, mais os opcionais. Os testes citados existem e chegam à cláusula:
  - `editando = rascunhos !== undefined`: preso por `:384`, o editor aberto que a releitura traz já aplicado.
  - `> 20` → `>=`: preso pelo caso das 19 objetivas mais uma discursiva.
  - Mínimo e máximo do limite: presos pelo caso de 500 e 5.000. O 100 agora é salvo de verdade, em `:294-299`.
- **Envio duplo** (`:661`): dois `fireEvent.submit` antes da resposta, com a rede segurada. São chamadas em paralelo de verdade, e a contagem final de `POST` é feita depois que o diálogo fecha.
- **Tabela da 11.0:** confiram as contagens de casos (4, 6 e 4). A linha do isolamento cita casos reais de `apps/api/src/artefato/discursiva-a-mao.int.test.ts`: `:536` e `:560`.
- **44 px** em "Criar", "Salvar" e "Aplicar à turma".
- **Recomeço (1):** o seed agora leva a discursiva, e o enunciado é conferido fora do corpo da página e fora do cache.
- **"Escrita por você."** fora da versão adaptada: `:435`, com o bloco do `!adaptada`.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `11_task.md`, a linha do diálogo "Escrever à mão" junta "a habilidade se escolhe depois" a outros itens, mas não cita o caso que confere a frase. A asserção existe, só que no caso "a redação escrita vai com a turma, a disciplina, o título e a rubrica…" (`EditorDeDiscursivas.test.tsx:589`). Basta acrescentar esse nome à linha.
2. `EditorDeDiscursivas.test.tsx:718`: o caso exige "um alerta com texto", e não a frase do erro. Conferir o texto que o `ErrorState` mostra para o 500 fecharia o que a ordem pede ("exige a frase de erro").
3. `e2e/professor-discursiva-editor.spec.ts:210`: o comentário "// Aplicar com discursiva…" ficou na mesma linha de um `expect`, depois de um bloco de espaços. Falta a quebra de linha.
4. `AplicacaoDoArtefato.tsx`: o novo `aria-describedby` do fieldset, que liga "No papel" desligado ao seu porquê, não tem asserção. Um `getAttribute('aria-describedby')` que aponte para a frase "só se aplica no computador" o prenderia.
5. `e2e/support/query-cache.ts`, `invalidarConsultas`: depende da estrutura interna do React (`__reactContainer$`, fibra, `memoizedProps.client`). Se a estrutura mudar, ele falha com erro claro, não passa calado, então não esconde nada. Mesmo assim, expor o `QueryClient` só no build de teste seria menos frágil.

Arquivos auditados:
- e2e/professor-discursiva-editor.spec.ts
- apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx
- apps/web/src/areas/professor/artefatos/EscreverAMao.tsx
- e2e/support/query-cache.ts
- tasks/prd-discursiva-e-redacao/11_task.md
