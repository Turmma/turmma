# Achados das revisões — `tasks/correcoes/2026-12-18-fala-das-discursivas-corrigidas.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-18 10:35:33 · `tasks/correcoes/2026-12-18-fala-das-discursivas-corrigidas.md`

VEREDITO: APROVADO

A correção muda só o texto de uma frase na tela. Nenhum dado pessoal novo é coletado, enviado, gravado em log ou mostrado.

Campos pessoais tocados: nenhum. A frase usa os mesmos dois campos de antes: o título da atividade (`entrega.titulo`) e o nome da turma (`nomeDaTurma`). Nenhum dos dois é dado de aluno, e a frase não traz nome, matrícula, número de aluno nem conteúdo de resposta.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: não se aplica. Nenhuma rota, repositório ou DTO mudou. A entrega chega à tela pelo mesmo contrato de antes, e `falaDaEntrega` recebe só `tipo`, `titulo` e `discursivas`.

Logs: limpos. A frase só é usada para aparecer na tela, em `apps/web/src/areas/professor/assistente/Time.tsx:359`, e não vai para nenhum log nem para `console`.

Auditoria: não se aplica. Não há leitura de dado por coordenação ou rede, exportação, mudança de nota ou de permissão, nem aprovação nova.

Envio externo: nenhum. Nada vai a provedor de IA.

Seed/fixture: sintético. O caso novo do teste usa "Redação sobre mobilidade" e "7ºA". As fotos mostram "Colégio sintético da vitrine", "Professora Sintética Helena 12e0ca16" e turmas com sufixo aleatório.

Fotos da tela, conferidas:
- `.processo/vitrine/professora--professor-time-assistente--celular-2.png` mostra a frase nova ("Você corrigiu as discursivas de "Prova de estequiometria no papel" da turma 2ºB 12e0ca16…"), gerada por `apps/web/src/areas/professor/artefatos/entregas.ts:62`. O balão traz título e turma, sem nome de aluno, contagem por aluno ou trecho de resposta.
- O selo "Aprovada por <professora>" é o nome da própria professora logada. Já estava na tela e não veio desta correção.
- As fotos da escola vazia (`vazia--professora--professor-time-assistente--computador.png` e `--celular.png`) só mostram o texto de apresentação, sem dado pessoal.

Pergunta de fechamento: a correção não muda o que o sistema guarda sobre um aluno nem para onde isso é enviado. O arquivo do titular e o registro em `ExecucaoAgente` continuam como estavam.

Bloqueantes: nenhum.

Recomendações: nenhuma da regra 20. Continua aberto o caso da redação **rejeitada** com discursiva ainda sem correção: a frase afirma que a professora corrigiu o que não corrigiu. É um problema de texto e de conformidade (D55, Tech Spec §4), não de privacidade, e já está registrado no `TODO.md` com o Arquiteto como dono.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-18 10:35:38 · `tasks/correcoes/2026-12-18-fala-das-discursivas-corrigidas.md`

**VEREDITO: APROVADO**

A frase nova no balão com o selo IA diz quem corrigiu: foi a professora, não o Assistente. Isso resolve a ambiguidade com a D55 que eu tinha apontado nas tarefas 6.0 e 7.0. Não há bloqueante.

- **Caminhos de escrita em Nota:** nenhum no diff. A mudança é só de texto na web, em `falaDaEntrega`, e não grava nada. Todos com autor humano? sim, nenhum caminho novo.
- **Decisão autônoma sobre aluno:** ausente.
- **Aprovação registrada:** ok. A frase mantém "Nada chega aos alunos antes da sua aprovação". Na foto `.processo/vitrine/professora--professor-time-assistente--celular-2.png`, o balão vem seguido da linha "Aprovada por … · 18/12, 10h32".
- **Supervisão do tutor:** não muda nesta tarefa.
- **Autonomia declarada e visível:** sim. A escola vazia (`vazia--professora--professor-time-assistente--computador.png` e `--celular.png`) mostra "O que cada função faz sozinha". Lá a correção de objetiva diz que na discursiva e na redação "só conta e confere se a resposta ficou em branco, sem julgar o conteúdo: quem corrige é o professor". A fala nova bate com esse texto.

**D55 na tela.** Em `celular-2.png`, o balão do "Assistente · correção de objetiva", com o selo IA, diz agora "Você corrigiu as discursivas de "Prova de estequiometria no papel" da turma 2ºB … Nada chega aos alunos antes da sua aprovação." Quem produz é `apps/web/src/areas/professor/artefatos/entregas.ts:62`. A frase não traz nota, conceito nem sugestão de nota, e não deixa ler que a IA corrigiu. As outras falas do Assistente na tela continuam dizendo "Corrigi" só para objetiva, que a D56 permite.

**Teste.** `apps/web/src/areas/professor/artefatos/entregas.test.ts:90-95` prende a frase inteira e proíbe "estão corrigidas". A linha 110 atualiza o caso antigo. As duas mutações do arquivo da tarefa (voltar à voz passiva, e o Assistente dizer "Corrigi") quebram esse caso. Não consegui rodar o teste nesta worktree: o `@educa/shared` não está compilado aqui, e não compilei para não escrever arquivo. Fiquei com o "19 de 19" que o implementador declarou e com a leitura do código. Não há outra fala passiva de correção nos textos da web. O que sobra em `Corrigir.test.tsx:183` é título de caso de teste.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Redação rejeitada.** Com discursiva ainda sem correção, a API manda `pendentes: 0` e a fala afirma "Você corrigiu …", o que não é verdade. Não fere a D55, porque não atribui nada à IA, mas a frase continua falsa nesse caso. Já está no `TODO.md` (discursiva-e-redacao 14.0, dono Arquiteto), atualizado nesta tarefa. Mantenho a recomendação.
2. **Rótulo "Assistente · correção de objetiva".** Ele aparece por cima de lote só de redação ou discursiva. Junto com o selo IA, o nome da função pode sugerir que houve correção automática onde não há objetiva. O problema é anterior a esta tarefa e fica fora do diff. Vale avaliar um rótulo que diga a função sem sugerir correção da discursiva, ou confirmar que a explicação de autonomia basta.

Arquivos auditados:
- apps/web/src/areas/professor/artefatos/entregas.ts
- apps/web/src/areas/professor/artefatos/entregas.test.ts
- TODO.md
- tasks/correcoes/2026-12-18-fala-das-discursivas-corrigidas.md

## test-engineer · 1ª rodada · APROVADO · 2026-12-18 10:35:41 · `tasks/correcoes/2026-12-18-fala-das-discursivas-corrigidas.md`

VEREDITO: APROVADO

Cenários exigidos:
- Caminho feliz: uma redação sem objetiva, com todas as discursivas corrigidas, mostra a frase com o autor humano ("Você corrigiu as discursivas de …").
- Borda 1: a voz passiva ("estão corrigidas") não pode voltar a aparecer no balão da IA.
- Borda 2: o Assistente não pode passar a dizer que foi ele quem corrigiu ("Corrigi as discursivas…").
- Borda 3: as falas vizinhas não podem mudar. São a redação com discursivas esperando correção, a atividade mista e o lote só de objetivas.
- Permissão e isolamento: não se aplicam. `falaDaEntrega` só monta texto a partir de um objeto já recebido; não lê dado nem tem rota.
- Concorrência: não se aplica, porque nada é escrito.

Cobertos:
- O caminho feliz e as bordas 1 e 2 estão em `apps/web/src/areas/professor/artefatos/entregas.test.ts:90`. O caso testa que a frase não contém "estão corrigidas" e prende a frase inteira com a turma.
- O mesmo teste, linha 110, atualizado para a frase nova, também ficaria vermelho com qualquer uma das duas mutações.
- A borda 3 continua coberta pelas linhas 109, 111 e seguintes, sem mudança.
- Os dois blocos de mutação batem com o `git diff`: a cláusula alterada é uma só, `entregas.ts:62`. Cada bloco fica vermelho pelo motivo certo:
  - a voz passiva quebra no `not.toContain('estão corrigidas')`;
  - "Corrigi…" passa pelo `not.toContain` e quebra no `toBe`.
- Rodei o arquivo pela configuração da raiz: 19 de 19 verdes. Não há `.skip` nem mock; a função é pura e não chama IA.

Bloqueantes: nenhum.

Recomendações:
- `tasks/prd-discursiva-e-redacao/techspec.md:113` ainda manda escrever "As discursivas de "<título>" da turma 7ºA estão corrigidas.". Agora o código e a Tech Spec dizem coisas diferentes. O documento da correção não atualiza a Tech Spec nem registra essa diferença; o que fica no `TODO.md` é a linha da 14.0 sobre a redação rejeitada. Vale corrigir a Tech Spec ou registrar a diferença, com o mesmo dono daquela linha (Arquiteto).
- Nenhum caso testa esse mesmo ramo sem turma (`nomeDaTurma` `undefined`). Uma linha a mais em `entregas.test.ts` prenderia a frase sem " da turma …".
- O caso que continua aberto, a redação rejeitada com discursiva sem correção, que agora diz "Você corrigiu…" sem que a professora tenha corrigido, continua sem nenhum teste que prenda o comportamento de hoje. Quando a Tech Spec ganhar o texto novo, a tarefa que o implementar precisa de um caso com `pendentes: 0` em entrega rejeitada.

Arquivos lidos:
- tasks/correcoes/2026-12-18-fala-das-discursivas-corrigidas.md
- apps/web/src/areas/professor/artefatos/entregas.ts
- apps/web/src/areas/professor/artefatos/entregas.test.ts
- tasks/prd-discursiva-e-redacao/techspec.md

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-18 10:35:42 · `tasks/correcoes/2026-12-18-fala-das-discursivas-corrigidas.md`

VEREDITO: APROVADO

Tela vista: sim (5 fotos lidas, cheia e vazia). A frase nova aparece inteira em `professora--professor-time-assistente--celular-2.png`, sem corte nem rolagem horizontal a 360 px. No computador ela fica abaixo da dobra do miolo rolável e não aparece na foto. Nenhuma tela está na lista `Rolam`.

Estados: ok. Carregando, erro, vazio e com dado continuam em `Time.tsx`, que o diff não toca. O vazio convida, com "Pedir ao Assistente" e "Ver as ferramentas".

Acessibilidade: sem mudança, porque o diff altera só o texto do balão.

Chromebook fraco: sem impacto. Não há requisição, lista nem pacote novo, e não medi com throttling por ser troca de texto.

Celular: ok. A frase quebra em linhas dentro do balão, e nenhum alvo de toque mudou.

Ação oficial protegida: sim. O fluxo de aprovar e rejeitar não mudou.

Bloqueantes: nenhum.

Recomendações (nenhuma é defeito introduzido por este diff, salvo o limite da primeira):
1. **"Você corrigiu" quando quem corrigiu foi outra pessoa.** O código está em `apps/web/src/areas/professor/artefatos/entregas.ts:62`. A entrega é lida pelo vínculo com a turma e a disciplina, e `corrigidasPor` admite mais de uma pessoa. Um professor substituto leria "Você corrigiu" sobre a correção do colega. `Aprovar.tsx` já usa a mesma forma (`QUEM_CORRIGIU_SEM_OBJETIVA`), então não reprovo. Vale levar ao Arquiteto junto da linha do `TODO.md` sobre a redação rejeitada.
2. **Tech Spec desatualizada.** `tasks/prd-discursiva-e-redacao/techspec.md:113` ainda manda escrever "As discursivas de … estão corrigidas".
3. **Assinatura de IA na redação.** O balão continua com "Assistente · correção de objetiva" e o selo IA, mesmo sem objetiva (foto `celular-2`). Em `docs/interface.md:837`, a tela do lote sem objetiva não leva assinatura nem selo. Essa regra fala só daquela tela, mas vale decidir se o balão deve segui-la.
4. **Entrega já aprovada.** O balão diz "Nada chega aos alunos antes da sua aprovação" logo acima de "Aprovada por …" (mesma foto). Já está registrado no `TODO.md`, na linha da discursiva-e-redacao 14.0.

Não rodei os testes nem editei arquivo.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-18 10:35:44 · `tasks/correcoes/2026-12-18-fala-das-discursivas-corrigidas.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em `tasks/prd-discursiva-e-redacao/techspec.md:113` (§4, "Como a contagem chega à fala e à fila")
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes:
- `tasks/prd-discursiva-e-redacao/techspec.md:113`: a Tech Spec ainda manda a frase antiga, palavra por palavra: "e sem pendentes `As discursivas de "<título>" da turma 7ºA estão corrigidas. Nada chega aos alunos antes da sua aprovação.`". O código agora diz outra coisa (`apps/web/src/areas/professor/artefatos/entregas.ts:62`). O comentário de `falaDaEntrega` (linha 53) continua citando a "Tech Spec §4" como fonte, e essa fonte contradiz a frase nova. O documento da correção não registra a mudança na Tech Spec, então é uma divergência feita em silêncio. A próxima tarefa que seguir a §4 ao pé da letra traz a voz passiva de volta, e o teste novo ficaria vermelho sem que o documento explicasse o motivo. A troca da frase está certa e o Joaquim autorizou (`tasks/prd-agentes/estado.md`, "Respondida 18/12: abre a correção da D55"). As correções anteriores já atualizaram a `techspec.md` da spec quando mudaram texto que ela fixava (por exemplo `2026-12-05-acertos-com-estatistica-velha` e `2026-12-13-meus-dados-celular-fica-no-eu`). **Correção exigida:** na §4 da `techspec.md` da discursiva-e-redacao, troque a frase "sem pendentes" por `Você corrigiu as discursivas de "<título>" da turma 7ºA. Nada chega aos alunos antes da sua aprovação.` e marque a origem com "(correção 2026-12-18-fala-das-discursivas-corrigidas, D55)". Na seção "Correção" do documento da correção, registre que a Tech Spec foi atualizada. O `cenarios.md` da spec não fixa a frase (RF11, linha 53, só pede "redação sem 'Corrigi'"), então não precisa mudar.

Recomendações:
- `apps/web/src/areas/professor/artefatos/entregas.test.ts:93`: o `not.toContain('estão corrigidas')` repete o que o `toBe` da linha 94 já garante. Só serve para dar a linha `falha:` do primeiro bloco de mutação. Daria para apontar esse bloco direto para o `toBe` e tirar a asserção a mais.
- A foto `.processo/vitrine/professora--professor-time-assistente--celular-2.png` confirma a frase nova no balão com o selo IA. Ela também mostra o problema que já está no `TODO.md:5755`: numa entrega já "Aprovada por Professora…", a fala ainda diz "Nada chega aos alunos antes da sua aprovação". O registro está certo e o caso é do Arquiteto; vale levá-lo junto quando a §4 for reescrita para a entrega já decidida.

## test-engineer · 2ª rodada · APROVADO · 2026-12-18 10:45:23 · `tasks/correcoes/2026-12-18-fala-das-discursivas-corrigidas.md`

VEREDITO: APROVADO

Cenários exigidos (só o que esta rodada mudou):
- A recomendação da 1ª rodada: a frase de "tudo corrigido", na redação sem objetiva, sem o nome da turma (`nomeDaTurma` `undefined`).
- O código não mudou desde a 1ª rodada: `entregas.ts` tem o mesmo diff, que já foi auditado. Por isso continuam valendo os cenários de lá. São eles: o caminho feliz, a voz passiva proibida, o Assistente não dizer "Corrigi" e as falas vizinhas que não podem mudar.
- Permissão, isolamento e concorrência continuam fora: `falaDaEntrega` é uma função pura de texto, sem rota, sem leitura de dado e sem escrita.

Cobertos:
- `apps/web/src/areas/professor/artefatos/entregas.test.ts`, no mesmo caso da linha 90: a linha nova prende a frase inteira sem " da turma …" (`falaDaEntrega(redacao, undefined)`). Ela fica vermelha se o ramo de `entregas.ts:62` deixar de usar `daTurma` (`entregas.ts:40-42`), por exemplo com a turma escrita direto no texto ou com "da turma undefined". Também fica vermelha com as duas mutações do documento, porque o `toBe` exige "Você corrigiu".
- As duas mutações do documento seguem iguais e batem com o `git diff`. A cláusula alterada continua sendo só `entregas.ts:62`, e nenhuma cláusula nova entrou nesta rodada.
- A Tech Spec §4 (`tasks/prd-discursiva-e-redacao/techspec.md:113`) agora traz a frase nova e diz de onde ela veio, o que resolve a diferença que eu tinha recomendado registrar.
- Rodei `npx vitest run apps/web/src/areas/professor/artefatos/entregas.test.ts` e passaram 19 de 19. Não há `.skip`, mock nem chamada de IA.

Bloqueantes: nenhum.

Recomendações:
- Continua aberta a redação rejeitada com discursiva sem correção, que hoje recebe `pendentes: 0` e mostra "Você corrigiu…". Nenhum teste prende esse comportamento. O caso está registrado no `TODO.md`, na linha da discursiva-e-redacao 14.0 sobre `falaDaEntrega`, como a 1ª rodada pediu, e o dono é o Arquiteto. A tarefa que escrever o texto novo precisa de um caso com `pendentes: 0` em entrega rejeitada.

Arquivos lidos:
- apps/web/src/areas/professor/artefatos/entregas.ts
- apps/web/src/areas/professor/artefatos/entregas.test.ts
- tasks/prd-discursiva-e-redacao/techspec.md
- tasks/correcoes/2026-12-18-fala-das-discursivas-corrigidas.md
- /tmp/claude-1000/s/458999769817/scratchpad/diff-r1-r2.patch

## revisor-geral · 2ª rodada · APROVADO · 2026-12-18 10:45:30 · `tasks/correcoes/2026-12-18-fala-das-discursivas-corrigidas.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**A correção exigida na 1ª rodada foi feita:**
- `tasks/prd-discursiva-e-redacao/techspec.md:113`: a §4 agora usa a frase nova, `Você corrigiu as discursivas de "<título>" da turma 7ºA. Nada chega aos alunos antes da sua aprovação.`, com a origem marcada como "(correção 2026-12-18-fala-das-discursivas-corrigidas, D55)". A frase é a mesma de `apps/web/src/areas/professor/artefatos/entregas.ts:62`. O comentário de `falaDaEntrega` (linha 53), que cita a §4, agora aponta para um texto que concorda com o código.
- `tasks/correcoes/2026-12-18-fala-das-discursivas-corrigidas.md`: a seção "Correção" registra que a Tech Spec foi atualizada e que o `cenarios.md` não fixa a frase.
- A frase antiga, "estão corrigidas", só aparece ainda em registros históricos da 14.0 (`14_task.md:368-369`, que é um bloco de mutação, e em `achados/14_task.md:166`) e no `not.toContain` do teste. Nenhum documento normativo a manda mais.

**O que mais mudou desde a 1ª rodada, e está em ordem:**
- `entregas.test.ts:95` ganhou o caso sem turma (`nomeDaTurma` como `undefined`), que o `test-engineer` tinha recomendado.
- A tabela "Recomendações sem aplicar" dá um destino a cada recomendação da 1ª rodada. A minha, sobre o `not.toContain` redundante, foi recusada com motivo aceitável: a asserção é a linha `falha:` do primeiro bloco de mutação.
- No `TODO.md`, a linha da 14.0 ganhou os dois pontos que ainda dependem do Arquiteto: o caso com `pendentes: 0` em entrega rejeitada, e quem é o "Você" quando quem corrigiu foi outra pessoa. Também ganhou uma seção nova para o rótulo "Assistente · correção de objetiva" no lote só de redação. As duas mudanças ficam fora do escopo desta correção, registradas e com dono.

**Foto:** em `.processo/vitrine/professora--professor-time-assistente--celular-2.png` aparece a frase nova, produzida por `entregas.ts:62`. Ela bate com a §4 atualizada.

Recomendações:
- A mesma foto ainda mostra "Nada chega aos alunos antes da sua aprovação" logo acima de "Aprovada por …". O caso já está no `TODO.md`, na linha da 14.0, com o Arquiteto como dono. Vale tratá-lo junto com a redação rejeitada quando a §4 ganhar uma fala própria para entrega já decidida.
