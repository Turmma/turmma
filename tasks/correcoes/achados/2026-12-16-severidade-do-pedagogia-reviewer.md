# Achados das revisões — `tasks/correcoes/2026-12-16-severidade-do-pedagogia-reviewer.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-16 16:39:02 · `tasks/correcoes/2026-12-16-severidade-do-pedagogia-reviewer.md`

VEREDITO: APROVADO

Escopo: respeitado. A correção faz só o que o documento pede: tira o parágrafo de dentro de `## Severidade e rodada nova` e o põe numa seção própria do `pedagogia-reviewer`, e acrescenta um caso de teste. Os arquivos da outra correção ficaram de fora, como o documento declara.

Aderência à Tech Spec: ok. Não há Tech Spec envolvida, porque é uma correção de processo. O texto da retro A7 ficou igual; a única diferença é que o negrito do início saiu, porque a expressão agora é o título da seção. A seção de severidade do pedagogia volta a ser igual à do `llm-integrator` e à do `frontend-reviewer`. Ela é aberta pelo título exato `## Severidade e rodada nova`, o mesmo que `secao()` procura em `tools/processo/harness/revisores.test.ts:95`, e vai até o próximo `## `.

Portão local: carimbo válido. O `conferir` disse "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".

Bloqueantes: nenhum.

Recomendações:
- O registro da retro ficou desatualizado. `tasks/prd-assistente-e-papel-na-discursiva/retro.md:370` ainda diz que a A7 foi aplicada "depois de AJUSTES NECESSÁRIOS só com ao menos um bloqueante". Agora o parágrafo está na seção `## A fronteira que a Tech Spec fechou`. Vale registrar o novo lugar, por uma nota na retro ou no `estado.md`, para quem consultar a A7 depois não procurar o parágrafo no lugar errado.
- Há um caso em que o teste novo passa sem provar nada. Em `tools/processo/harness/revisores.test.ts:365`, o `?? ''` faz o `not.toContain` passar se a seção de severidade sumir. Hoje isso está coberto pelo caso RF21, que fica vermelho quando a seção some. Mesmo assim, um `expect(secao(...)).not.toBeNull()` antes deixaria o caso valer sozinho.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-16 16:39:05 · `tasks/correcoes/2026-12-16-severidade-do-pedagogia-reviewer.md`

VEREDITO: APROVADO

A correção só mexe em processo: tira um parágrafo de dentro de uma seção do `pedagogia-reviewer` e põe numa seção própria, e acrescenta um teste. Não toca nenhum caminho de nota, tutor, agente, auditoria ou indicador de professor.

Caminhos de escrita em Nota: nenhum neste diff. Todos com autor humano? Não se aplica, nada mudou nisso.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. Não há fluxo novo de saída de IA.
Supervisão do tutor: ok. Nada aqui toca o tutor.
Autonomia declarada e visível: sim. Nada mudou na declaração nem na tela de governança.

Bloqueantes: nenhum.
- `.claude/agents/pedagogia-reviewer.md:50-55`: comparei com o diff. O parágrafo sobre a fronteira da Tech Spec ficou com o mesmo texto da retro; muda só o lugar. Ele continua dizendo que o que o `pedagogia-reviewer` pedir contra o `conformidade-reviewer` (o caso "vale 120 pontos" na F6f) vai a BLOQUEIO. Assim, o veto da regra 70 continua acima do pedagogia.
- `tools/processo/harness/revisores.test.ts:360-366`: o teste novo prende o parágrafo na seção própria e confere que ele saiu da seção de severidade. Rodei `npx vitest run tools/processo/harness/revisores.test.ts` e passaram 69 de 69, inclusive o caso da RF21 que estava vermelho.

Recomendações:
- `.claude/agents/pedagogia-reviewer.md:19-20` é antigo e não entrou neste diff. O item 5 ("**Correção de discursiva.** A justificativa explica a nota de forma que o professor possa defender diante de um pai") pede ao `pedagogia-reviewer` que avalie a justificativa de uma nota de discursiva produzida pela IA. Isso contradiz a D55 e a regra 70, item 2a: em discursiva a IA não corrige, não dá nota e não pré-corrige. Hoje esse texto só pode induzir o revisor a pedir uma devolutiva com nota, o que o `conformidade-reviewer` barra depois. Fica para uma correção própria ou para a retro: trocar o item 5 por algo como "Rubrica e critérios de discursiva: claros e defensáveis antes da aplicação, sem nada gerado pela IA sobre o texto do aluno".

## test-engineer · 1ª rodada · APROVADO · 2026-12-16 16:39:13 · `tasks/correcoes/2026-12-16-severidade-do-pedagogia-reviewer.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** a seção de severidade do `pedagogia-reviewer` volta a ser igual, letra por letra, à do `llm-integrator` e à do `frontend-reviewer`. O teste RF21 dos revisores sem veto fica verde.
- **Borda 1:** a correção resolve o portão apagando o parágrafo da retro (A7). O texto precisa continuar no arquivo, numa seção própria.
- **Borda 2:** o parágrafo volta para dentro da `## Severidade e rodada nova`, que é o erro original.
- **Borda 3:** a seção própria existe, mas perdeu a frase que define o que é bloqueante.
- **Permissão, isolamento, concorrência e IA:** não se aplicam. A correção só muda a instrução de um revisor e um teste do harness, sem dado de escola, banco ou provedor.

**Cobertos:**
- **Caminho feliz:** o caso que já existia, `revisores.test.ts:331-336` ("a severidade de hoje é igual nos seis com veto e nos três sem veto"), estava vermelho antes e agora está verde. Rodei `npx vitest run tools/processo/harness/revisores.test.ts`: 69 de 69 passaram.
- **Bordas 1, 2 e 3:** o caso novo, `revisores.test.ts:360-366`, cobre as três. Ele exige a seção `## A fronteira que a Tech Spec fechou` com "não é bloqueante na tarefa" e "Bloqueante é a tarefa fazer diferente da spec", e exige que a seção de severidade não contenha "fronteira que a Tech Spec". O `.replace(/\s+/g, ' ')` faz o primeiro trecho ser achado mesmo partido entre duas linhas (`pedagogia-reviewer.md:52-53`).
- **As três mutações caem pelo motivo certo:**
  - A primeira troca o título da seção. A função `secao` devolve `null`, o texto vira `''` e o primeiro `toContain` falha.
  - A segunda tira a frase "Bloqueante é a tarefa fazer diferente da spec". O segundo `toContain` falha.
  - A terceira põe o termo na linha "Rodada nova", que fica dentro da seção de severidade. O `not.toContain` falha, e a RF21 também.
- **Mutações contra o diff:** a única cláusula nova é o próprio caso de teste, e o arquivo de `.claude/agents/` só mudou um parágrafo de lugar. Bate com o `--faltando: 0 linhas` do documento.
- **Tabela de testes do documento:** os dois testes citados em "Teste que reproduz" existem com os nomes citados.
- **Texto movido:** confere com `tasks/prd-assistente-e-papel-na-discursiva/retro.md:318`. Só saiu o negrito do início, que era marcador de item de lista. Nenhum outro arquivo cita o lugar antigo.
- Não há `.skip`, teste comentado nem mock.

**Bloqueantes:** nenhum.

**Recomendações:**
1. O caso novo (`tools/processo/harness/revisores.test.ts:363-364`) prende 2 das 5 frases do parágrafo. "A falsa recusa que a spec já aceita vai em recomendação, com o exemplo, para a medida das amostras" e os dois precedentes da F6f poderiam sair sem o teste ficar vermelho. O documento diz "palavra por palavra", então vale prender também a frase da falsa recusa, que é a regra que muda como o revisor classifica o achado.
2. O lugar "antes de `## Formato da resposta`", que o documento declara, não é conferido. Hoje é só organização, mas uma asserção barata sobre a ordem dos títulos fecharia isso.

Arquivos:
- .claude/agents/pedagogia-reviewer.md
- tools/processo/harness/revisores.test.ts
- tasks/correcoes/2026-12-16-severidade-do-pedagogia-reviewer.md

## test-engineer · 2ª rodada · APROVADO · 2026-12-16 18:44:55 · `tasks/correcoes/2026-12-16-severidade-do-pedagogia-reviewer.md`

VEREDITO: APROVADO

Cenários exigidos:
- Caminho feliz: o parágrafo da A7 está numa seção própria, `## A fronteira que a Tech Spec fechou`, e a severidade do pedagogia-reviewer volta a ser igual à dos outros dois revisores sem veto.
- Borda 1: a seção própria precisa vir no lugar certo, depois da severidade e antes de `## Formato da resposta`.
- Borda 2: o texto precisa continuar inteiro depois da mudança de lugar, sem perder frase para o portão ficar verde.
- Borda 3: a asserção negativa não pode passar sozinha quando a seção de severidade some (o caso do `?? ''`).
- Permissão e isolamento: não se aplicam. Não há dado de escola nem papel de usuário, só texto de revisor e harness.

Cobertos:
- A seção existe e prende as cinco frases. Há uma mutação por frase pedida na 1ª rodada (falsa recusa, F6f e 3.0 (r3)), além das de "Bloqueante é…" e "não é bloqueante".
- A ordem é conferida pelos índices dos títulos. As duas mutações dão vermelho pela cláusula certa:
  - renomear a seção própria leva o índice a -1 e quebra a ordem;
  - inserir o título antes da severidade faz o `indexOf` achar a primeira ocorrência, antes da severidade, e a ordem quebra.
- A severidade agora precisa existir (`not.toBeNull`). Na mutação que renomeia o título dela, o teste fica vermelho pela asserção nova, e não pela negativa.
- A asserção negativa tem mutação própria (o texto injetado no item "Rodada nova").
- Os 8 blocos de "Mutações" batem com o `git diff`: cada cláusula nova do caso tem o seu bloco, e cada bloco tem uma falha que o cenário alcança.
- Rodei `npx vitest run tools/processo/harness/revisores.test.ts` e os 69 testes passaram. O caso RF21 que estava vermelho agora passa.
- Não há `.skip`, mock, IA nem concorrência envolvidos.

Bloqueantes: nenhum.

Recomendações:
1. `tools/processo/harness/revisores.test.ts:368` e `:372`: o documento diz que o teste "prende as cinco frases", mas duas ficam presas só em parte. Da primeira frase, só "não é bloqueante na tarefa"; o parêntese "(a lista fechada, o resto declarado, a resposta do Joaquim que ela cita)" pode sumir sem o teste ficar vermelho. Da última, falta o fim, "e foi ao BLOQUEIO". Prender também esses trechos, ou ajustar o texto da seção "Correção" do documento para "trechos de cada frase".
2. `tools/processo/harness/revisores.test.ts:365`: quando um título falta ou fica fora de ordem, a mensagem mostra só os índices. Seria mais fácil de ler se mostrasse o título junto do índice. É só legibilidade.

Arquivos auditados:
- .claude/agents/pedagogia-reviewer.md
- tools/processo/harness/revisores.test.ts
- tasks/correcoes/2026-12-16-severidade-do-pedagogia-reviewer.md

## revisor-geral · 2ª rodada · APROVADO · 2026-12-16 18:44:59 · `tasks/correcoes/2026-12-16-severidade-do-pedagogia-reviewer.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção de processo, sem seção de Tech Spec. O parágrafo da A7 mudou de lugar com o texto idêntico, e a seção `## Severidade e rodada nova` do pedagogia ficou igual à dos outros dois revisores sem veto.
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

O que conferi desta rodada:
- A recomendação da 1ª rodada foi aplicada. O `expect(severidade).not.toBeNull()` vem antes da asserção negativa, em `tools/processo/harness/revisores.test.ts:362-363`, e o caso agora vale sozinho.
- A conferência da ordem dos títulos (linhas 364-366) usa `indexOf`. Um título que some vira -1 e quebra a ordenação. Um título duplicado antes da severidade também quebra, porque o `indexOf` pega a primeira ocorrência. As mutações 1, 4 e 5 do documento batem com isso.
- As cinco frases do parágrafo estão presas, e cada uma tem a sua mutação no documento (8 blocos, coerentes com as asserções).
- A recusa de mexer no `retro.md:370` está registrada, com motivo, em "Recomendações sem aplicar". Aceito.

Recomendações:
1. A recomendação do `conformidade-reviewer` sobre o item 5 do `.claude/agents/pedagogia-reviewer.md` (linhas 19-20) ainda não está no `TODO.md`. Esse item pede avaliar a justificativa de nota de discursiva da IA, o que contraria a D55. O documento manda registrá-la no commit à parte da outra correção. Hoje o `TODO.md` da árvore não tem a entrada, e ela não pode se perder nesse commit.
2. A linha 364 de `tools/processo/harness/revisores.test.ts` passa de 160 colunas. O lint passou, mas quebrar o `.map` deixaria a linha mais fácil de ler.
