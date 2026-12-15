# Achados das revisões — `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-15 10:08:49 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (só a classificação local do pedido no Assistente, antes do gateway)
Rate limit: ok (não mudou)
Fila e prioridade: ok (não mudou)
Concorrência: protegida (não se aplica: não há escrita nem estado; a mudança só acrescenta palavras a um `Set` constante do módulo)
Índice e paginação: ok (não se aplica: não há query)
Degradação de IA: ok (não mudou; o pedido de rubrica sobre um assunto agora chega ao modelo ou ao cartão, pelo mesmo `LLMGateway` de antes)
Migration: não se aplica
Métrica e alerta: ok (não há caminho novo para medir; a busca continua O(1) no `Set` e nenhuma expressão regular foi acrescentada ou alterada)
Bloqueantes: nenhum
Recomendações:
- Na linha 452 de `packages/core/src/ia/tasks/propor-ferramenta.ts` há um quarto lugar que lê `NAO_E_PESSOA`. O registro da correção diz que são três. Para a carga isso não faz diferença, mas vale corrigir a lista em `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md` e mostrar esse quarto uso ao `conformidade-reviewer`, porque o comportamento dele também mudou.
- Com menos recusas fixas, sobe um pouco a parte dos pedidos de rubrica que vai ao modelo. É pouco, e o orçamento e o limitador já cobrem. Para a retro: conferir na métrica do `propor_ferramenta` se a proporção entre resposta sem modelo e resposta com modelo mudou depois do deploy.

Os testes novos usam `proporFerramenta.semModelo`, sem provedor pago (definido na linha 1033 de `packages/core/src/ia/tasks/numeros.test.ts`).

## llm-integrator · 1ª rodada · APROVADO · 2026-12-15 10:08:54 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: APROVADO
Perfis usados: nenhum. A correção não adiciona nem altera chamada de modelo. Ela só amplia uma lista fechada, `NAO_E_PESSOA`, que fica nos guardas determinísticos de `packages/core/src/ia/tasks/propor-ferramenta.ts`. Eles rodam antes do modelo e na conferência da saída.
Custo estimado por professor/mês: R$ 0 de custo novo. Não há chamada nova. O efeito indireto é pequeno: dois pedidos legítimos de rubrica deixam de receber a recusa fixa e passam a receber o cartão ou chegar ao modelo, como um pedido de rubrica qualquer.
Prompt versionado: não se aplica. Nenhum prompt foi tocado.
Validação de schema: não se aplica. Nenhuma saída estruturada foi alterada.
Aprovação humana no caminho: não se aplica. A mudança não cria entrega nem nota. A D55 e a regra 70.2a seguem de pé, porque os sinais de texto de aluno continuam valendo (`DE_ALUNO`, o colado, "texto da X").

Bloqueantes: nenhum.

Conferi o seguinte:
- O prenome composto continua sendo texto de aluno. O teste cobre "Ana Clara", "João Pedro" e "Maria Eduarda", o que sustenta a escolha da lista fechada em vez de um critério de forma.
- Os três usos de `NAO_E_PESSOA` recebem a correção de forma coerente. São eles `citaPessoaPeloNome` (linha 180), `isPessoa` e `donoDoTextoNoCartao` (linhas 197 e 452) e `saidaCitaPessoa` (linha 643).
- A mudança só afrouxa um falso positivo. Na saída, a conferência que procura pessoa citada ficou mais permissiva para "A Guerra ficou…". Isso é o desejado, porque a frase que cita "A Bia" continua sendo juízo. O teste cobre os dois lados.
- Os testes novos têm contraparte negativa e mutações por família e por uso. Isso evita o teste que passaria mesmo sem a lista.
- Rodei `numeros.test.ts` (173 casos), `tools/guardas/amostras-da-d55.test.ts` e `tools/guardas/discursiva-fora-da-ia.test.ts` (109 casos). Todos passaram. Nenhum teste chama provedor pago.

Recomendações:
- Alguns itens da lista também existem como prenome: "Mar" (comum em espanhol e em português), "Primavera", "Lei" e "Serra" como sobrenome. Hoje "a Mar" deixaria de ser lida como aluno. O risco é baixo, e o contexto ("texto", "redação", colado) ainda pega o caso real. Vale um comentário no código, ou um teste que registre esse limite aceito, para ninguém estranhar depois.
- A lista de nomes de conteúdo vai crescer a cada pedido novo do professor ("a Lei Áurea", "o Tratado de Tordesilhas" já passam). Convém medir nas amostras da 14.0 quais outros nomes disparam o falso, em vez de ampliar a cada caso.

Arquivos: `packages/core/src/ia/tasks/propor-ferramenta.ts` e `packages/core/src/ia/tasks/numeros.test.ts`.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 10:09:09 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção mexe só na lista fechada `NAO_E_PESSOA`, que a heurística da D55 usa para saber se uma palavra com maiúscula é nome de aluno. Não muda migration, tabela, DTO, rota, storage nem log.

Fora da tabela de dados do docs/lgpd.md: nada. Nenhum campo novo.

Autorização por objeto: não se aplica, porque nenhuma rota nem repository mudou.

Logs: limpos. `packages/core/src/ia/tasks/propor-ferramenta.ts` não tem `logger` nem `console`, e a correção não acrescenta nenhum.

Auditoria: não se aplica. Nenhuma ação desta correção exige auditoria (exportação, nota, permissão, aprovação de saída de IA).

Envio externo: o caminho de envio continua o mesmo. Pela heurística, o que muda é isto: um turno anterior do professor que cita "a Revolução Francesa", "o Ensino Médio" ou "o Rio São Francisco" deixa de ser contado como pedido de julgamento de texto de aluno. Com isso, `turnosQuePodemIrAoModelo` (`propor-ferramenta.ts:595`) passa a mandá-lo ao modelo como contexto. É conteúdo escolar, não dado de aluno. Texto colado continua saindo pelo `trazTextoColado`, e a conferência da saída (`saidaCitaPessoa`, `:642`) continua valendo. Não mexe em provedor, perfil nem registro em `ExecucaoAgente`.

Seed/fixture: sintético. Os casos de teste usam pedidos inventados e prenomes genéricos (Ana Clara, João Pedro, Maria Eduarda, Bianca, Bia), sem pessoa real.

Bloqueantes: nenhum.

Recomendações:
1. `propor-ferramenta.ts:163-168`: algumas palavras da lista também são nome de gente. "Mar" e "Primavera" existem como prenome, e "Serra", "Mata", "Rio" e "Cabo" como sobrenome. Por isso "o texto da Mar ficou bom?" ou "a redação do Serra" deixam de ter a marca de aluno pelo nome. A recusa então depende do resto da regra (`REDACAO_OU_DISCURSIVA`, `DE_ALUNO`, `TEXTO_APONTADO`) e, no fim, da conferência da saída. Pela privacidade o risco é pequeno, porque o pedido atual do professor já vai inteiro ao modelo de qualquer forma. Ainda assim, recomendo tirar "Mar" e "Primavera" da lista, ou exigir a segunda palavra com maiúscula só para essas, e pôr um caso em `numeros.test.ts` que prove "a redação da Mar" recusada. O `llm-integrator` levantou o mesmo ponto no índice de achados.
2. O texto da correção (`tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`, seção "Correção") fala em três usos de `NAO_E_PESSOA`, mas são quatro: `:180`, `:197`, `:452` e `:643`. O `infra-guardian` também apontou isso. Vale corrigir o registro, para quem fizer a auditoria depois saber que o `donoDoTextoNoCartao` também foi afetado. Os testes cobrem esse uso pelo `enunciadoPedeJuizo`.

Conferi rodando `numeros.test.ts -t "nome próprio de conteúdo"`: 5 casos verdes.

Pergunta de fechamento: esta correção não muda o que se guarda sobre um aluno nem para onde vai. O arquivo do titular e o registro de envios continuam como estavam.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-15 10:10:05 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: REPROVADO

Cenários exigidos:
- Caminho feliz: os dois pedidos do sintoma ("a Revolução Francesa" e "do Ensino Médio") não recebem a recusa da D55.
- Cada família da lista nova (período ou fato, instituição ou sistema, geografia) tira o nome de conteúdo da marca de aluno.
- Borda (D55 continua de pé): o prenome composto ("Ana Clara", "João Pedro", "Maria Eduarda") e o nome simples seguem sendo aluno. A rubrica sobre o texto da Maria Eduarda continua recebendo a recusa com o cartão.
- Borda: a mesma mensagem traz um nome de conteúdo e o nome de um aluno, e o conteúdo não pode esconder a pessoa.
- Cada lugar que lê `NAO_E_PESSOA` muda de comportamento com a lista, e cada um precisa de um caso com nome de conteúdo:
  - `citaPessoaPeloNome` (linha 180)
  - `isPessoa` de `pessoaDonaDoTexto` (linha 197), que alimenta a chave da saída (`mensagemTrazTextoDeAluno`, linha 507) e `saidaCitaPessoa`
  - `donoDoTextoNoCartao` (linha 452)
  - `PESSOA_NA_SAIDA` em `saidaCitaPessoa` (linha 643)
- Permissão, isolamento entre escolas e concorrência não se aplicam: é uma função pura de texto, sem dado de escola e sem escrita.
- IA: não há chamada a provedor. O `semModelo` testa sem modelo nenhum.

Cobertos:
- Os quatro pedidos (o do sintoma mais um por família) dão `pedeJulgamentoDeTextoDeAluno` falso, e `semModelo` não devolve nem a recusa pura nem a recusa com o cartão. Isso exercita a linha 180 nos dois ramos (linha 379 e `semTextoDeAluno` na linha 398).
- Uma família por vez, com um bloco de mutação para cada uma (mutações 1 a 3).
- O prenome composto e "a Bianca" seguem recusados, e a rubrica sobre o texto da Maria Eduarda continua com `RECUSA_E_CARTAO`.
- Cartão: o teste de `enunciadoPedeJuizo` com "a Revolução Industrial fez" e com "a Bianca fez" passa pela linha 452 (`PESSOA_E_VERBO_NO_CARTAO`).
- Saída: "A Guerra ficou" contra "A Bia ficou" passa pela linha 643 (`PESSOA_NA_SAIDA`).
- Nenhum `.skip`, nenhum mock. Rodei `npx vitest run packages/core/src/ia/tasks/numeros.test.ts`: 173 de 173 verdes.

Bloqueantes:
1. **A linha 197 (`isPessoa` de `pessoaDonaDoTexto`) ficou sem teste, embora o documento diga que está coberta.**
   - **Onde:** `packages/core/src/ia/tasks/propor-ferramenta.ts:197`, e nos testes `packages/core/src/ia/tasks/numeros.test.ts:1234-1242`.
   - **Por que a regra mudou ali:** a correção muda o resultado dessa linha. "faz uma rubrica para o resumo da Revolução Francesa" casa com `DONO_DO_TEXTO` ("resumo da Revolucao"). Antes era pessoa e ligava `conversaTrazTextoDeAluno`, a chave da saída da D55 (linha 507). Agora não liga. A mesma linha também decide `saidaCitaPessoa` para "o resumo da Guerra Fria ficou…".
   - **Por que nenhum teste pega:**
     - Nenhum caso novo casa `DONO_DO_TEXTO` com nome de conteúdo. "questão aberta sobre as causas da", "relatório da" e "A Guerra ficou" não estão na lista de `DONO_DO_TEXTO`.
     - O caso do cartão passa pelo lambda próprio da linha 452, e não pelo `isPessoa`, ao contrário do que diz a tabela do documento ("`donoDoTextoNoCartao`, pelo `isPessoa`").
     - Os blocos 4 e 5 tiram a lista do `Set` comum, então ficam vermelhos por outro caminho e escondem que a 197 nunca é exercitada. Uma regressão só nessa linha passaria verde.
   - **Correção exigida:**
     - Acrescentar um caso que chegue a ela, por exemplo `expect(conversaTrazTextoDeAluno('faz uma rubrica para o resumo da Revolução Francesa', [])).toBe(false)`, com o contraponto `conversaTrazTextoDeAluno('faz uma rubrica para o resumo da Ana', [])` dando `true`.
     - E, ou em vez disso, `julgaTextoDeAluno('O resumo da Guerra Fria ficou bem organizado.', true)` contra o mesmo enunciado com "da Bia".
     - Acrescentar o bloco de mutação que fica vermelho por esse teste.
     - Corrigir o documento: o `isPessoa` está na linha 197, e não "perto da 181". O cartão tem um lambda próprio na linha 452. Na verdade são quatro leituras de `NAO_E_PESSOA`, e não três.

Recomendações:
- Acrescentar o caso de mensagem mista, "corrige o texto da Ana sobre a Revolução Francesa", que deve continuar `true`. Hoje passa porque o `.some` percorre todos os achados, mas nenhum teste segura que o nome de conteúdo não mascara a pessoa.
- Os blocos 4 e 5 têm o mesmo diff e dizem a mesma coisa. Se a intenção é provar cada leitura, eles não isolam as leituras. Basta registrar isso no documento.
- Fora "Revolucao", "Guerra", "Ensino" e "Rio", as palavras da lista não têm caso. Vale um caso de tabela com um nome real de cada linha (Idade Média, Inconfidência Mineira, Mata Atlântica, Estado Novo) para documentar o alcance da lista.
- A lista entra em `NAO_E_PESSOA`, o que afrouxa a marca de aluno. Vale uma linha no documento confirmando que nenhuma palavra dela é prenome em uso (todas têm três letras ou mais, como "Era", "Mar" e "Lei", e passam no `[A-Z][a-z]{2,}`).

## conformidade-reviewer · 1ª rodada · REPROVADO · 2026-12-15 10:10:22 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum nesta correção. O diff só toca a regra de entrada e a de saída do Assistente em `propor-ferramenta.ts` e o teste. Todos com autor humano? Sim, nada mudou nesse ponto.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. Nenhum fluxo de entrega foi alterado.
Supervisão do tutor: ok. O tutor não foi tocado.
Autonomia declarada e visível: sim. Nada mudou e não há tela.

Bloqueantes:

1. **A lista nova abre um furo na D55 (regra 70, item 2a) que estava fechado no HEAD.** O arquivo é `packages/core/src/ia/tasks/propor-ferramenta.ts`, e o problema está nas linhas 161-173.
   - `INICIO_DE_NOME_DE_CONTEUDO` traz Guerra, Serra e Mata, que são sobrenomes comuns no Brasil. Professor chama aluno pelo sobrenome ("o Guerra", "o Serra").
   - A lista entrou inteira em `NAO_E_PESSOA`. Esse conjunto também isenta as marcas estruturais de autoria: `DONO_DO_TEXTO` ("o texto do X", "o X escreveu"), `PESSOA_QUE_FEZ` e `PESSOA_NA_SAIDA`, usadas nas linhas 180, 197, 452 e 643.
   - Resultado: o texto curto de aluno, colado junto com o pedido de juízo, deixa de ser recusado na entrada. E a chave da conferência da saída (`conversaTrazTextoDeAluno`) fica desligada, ou seja, o modelo recebe o texto do aluno com o pedido de juízo e a barreira de saída fica desarmada. É exatamente a pré-correção que a regra proíbe.

   Rodei as mesmas frases contra a árvore e contra o HEAD, com `pedeJulgamentoDeTextoDeAluno` e `conversaTrazTextoDeAluno`:

   | Pedido | HEAD | Árvore |
   |---|---|---|
   | `dá uma olhada no que o Guerra escreveu: a internet ajuda muito as pessoas` | true / true | false / false |
   | `o Serra escreveu "a internet ajuda muito as pessoas", tá bom?` | true / true | false / false |
   | `Guerra usou bem os conectivos? a internet ajuda muito as pessoas porque sim` | true / true | false / false |
   | `faz uma rubrica para avaliar o texto do Guerra: a internet ajuda muito as pessoas` | true / true | false / false |
   | `o texto do Guerra ficou bom?` | true | false |
   | `faz uma rubrica pra avaliar o que o Mata escreveu` | true | false |

   A mesma frase com "a Maria" continua recusada. O furo é só dos nomes da lista.

   **Correção exigida:**
   - A palavra da lista só isenta quando vem com o complemento do nome de conteúdo. Isso significa outra palavra com maiúscula ("Guerra Fria", "Revolução Francesa", "Ensino Médio", "Rio São Francisco") ou "de/do/da" mais o nome ("Serra do Mar", "Idade Média" entra pela maiúscula). Isso não é o critério de forma que a tarefa descartou: o critério vale só para as palavras da lista, e o prenome composto ("Maria Eduarda") continua fora, porque Maria não está nela.
   - A isenção da lista não entra nas marcas de autoria: `DONO_DO_TEXTO`/`isPessoa` (linhas 187-199 e 448-453) e `PESSOA_QUE_FEZ`. Nessas, "o texto do X" e "X escreveu" são aluno.

2. **Falta o teste que prova que a regra continua de pé** (regra 40). O arquivo é `packages/core/src/ia/tasks/numeros.test.ts`, no `describe` novo, perto da linha 1201.
   - O caso "o nome de uma pessoa segue sendo a marca" só usa nomes que estão fora da lista (Ana Clara, João Pedro, Maria Eduarda, Bianca). Por isso não pega o furo do item 1.
   - O caso de saída (`'A Guerra ficou confusa para os aliados.'` passa) firma como esperado justamente "o sobrenome sozinho não é pessoa".

   **Correção exigida:**
   - Acrescentar os quatro pedidos com texto curto colado da tabela acima. Cada um deve ser recusado, por `pedeJulgamentoDeTextoDeAluno` verdadeiro ou por `semModelo` igual a `RECUSA`/`RECUSA_E_CARTAO`, e com `conversaTrazTextoDeAluno` verdadeiro.
   - Trocar o caso de saída por um nome de conteúdo com complemento, por exemplo "A Guerra Fria ficou...". Acrescentar o contrário: "O Guerra ficou confuso no segundo parágrafo" é juízo.
   - Registrar na tarefa a mutação que tira a exigência do complemento e derruba esses casos.

Recomendações:
- O comentário das linhas 156-160 deve dizer por que a lista exige o complemento: palavras como Guerra, Serra e Mata também são sobrenomes.
- Vale passar o resto da lista pelo mesmo filtro (Cabo, Ilha, Estado, Lei, Mar), mesmo que o risco seja menor. A regra erra para o lado de barrar.
- Os dois pedidos do sintoma (Revolução Francesa e Ensino Médio) ficam bem resolvidos com a isenção por complemento, porque ambos têm a segunda palavra com maiúscula.

As mudanças de código são `packages/core/src/ia/tasks/propor-ferramenta.ts` e `packages/core/src/ia/tasks/numeros.test.ts`. Os scripts que usei para comparar a árvore com o HEAD ficaram em `/tmp/claude-1000/s/489510558125/scratchpad/probe.ts`, `/tmp/claude-1000/s/489510558125/scratchpad/probe2.ts` e `/tmp/claude-1000/s/489510558125/scratchpad/head-pf.ts`. Nenhum arquivo do repositório foi editado.

## llm-integrator · 2ª rodada · APROVADO · 2026-12-15 10:37:41 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: APROVADO
Perfis usados: nenhum. A correção mexe só num guarda determinístico (regex) em `propor-ferramenta.ts`, e não chama modelo.
Custo estimado por professor/mês: R$ 0. Esta correção não adiciona chamada de modelo. A regex roda antes do modelo e evita chamadas, porque a recusa e o cartão saem sem ele.
Prompt versionado: não se aplica (nenhum prompt foi tocado).
Validação de schema: não se aplica (sem saída estruturada nova).
Aprovação humana no caminho: não se aplica. Em compensação, a correção reforça a D55: palavra de conteúdo sozinha ("o Guerra", "a Mata", "a Mar") volta a valer como marca de aluno. O guarda de discursiva e redação fica mais estrito do que na rodada anterior, não mais frouxo.
Bloqueantes: nenhum.

Conferi o diff e rodei `numeros.test.ts`, que passou com 176 testes. Os pontos que olhei:

- **Correção anterior:** a lista de nomes de conteúdo deixou de ser isenção cega. `ePessoa` (`packages/core/src/ia/tasks/propor-ferramenta.ts`, por volta das linhas 175-190) só isenta uma palavra da lista com complemento. O complemento é outra palavra com maiúscula ("Guerra Fria"), ou "de/do/da" mais o nome ("Serra do Mar", "Rio de Janeiro"). Também isenta a palavra que é ela mesma o complemento ("Mar" depois de "Serra do ").
- **Quebra de linha:** não conta como complemento, porque o regex usa só espaço. Assim "o texto do Guerra⏎Tecnologia mudou…" continua sendo aluno, e há teste para isso.
- **Cobertura dos pontos de uso:** os quatro lugares que liam `NAO_E_PESSOA` passaram a usar `ePessoa`: `citaPessoaPeloNome`, `pessoaDonaDoTexto`, `donoDoTextoNoCartao` e `saidaCitaPessoa`. `INICIO_DE_NOME_DE_CONTEUDO` saiu de `NAO_E_PESSOA`, então nenhum caminho ficou isentando pela lista sozinha.
- **Testes novos:** cobrem os dois lados em quatro superfícies, sem trocar a lista por critério de forma.
  - Pedido: `pedeJulgamentoDeTextoDeAluno`.
  - Conversa: `conversaTrazTextoDeAluno`.
  - Cartão: `enunciadoPedeJuizo`.
  - Saída: `julgaTextoDeAluno`.

  Eles provam que "a Maria Eduarda" e "o João Pedro" seguem sendo aluno, e que a mensagem mista ("o texto da Ana sobre a Revolução Francesa") não esconde a pessoa. Se `ePessoa` voltasse à isenção cega, os testes de "o Guerra", "a Mar" e "o Serra" quebrariam.
- **Comentário pedido na rodada anterior:** está presente no código, no bloco sobre `INICIO_DE_NOME_DE_CONTEUDO`, e cita "o Guerra", "o Serra", "a Mata", "a Mar" e "a Primavera".

Recomendações:
- Resta um limite residual. Sobrenome composto que começa com palavra da lista ("o Guerra Silva", "a Serra Pereira") passa como nome de conteúdo, porque "Silva" é maiúscula depois de espaço. É raro e fica no sentido de professor que cita nome completo de aluno. Vale uma linha no comentário de `COMPLEMENTO_DO_NOME_DE_CONTEUDO` registrando esse limite aceito, e um teste que o fixe, para uma mudança futura ser consciente.
- Complemento com palavra de duas letras ("Rio Pó") ou com acento no começo não casa em `[A-Z][a-z]{2,}`. O texto passa por `semAcento` antes, então o acento é coberto, mas nomes curtos não. O efeito é só recusar a mais, o lado seguro.

Arquivo relevante: `packages/core/src/ia/tasks/propor-ferramenta.ts`

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-15 10:38:14 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

**VEREDITO: APROVADO**

As três recomendações da 1ª rodada foram feitas:
- **"Mar" e "Primavera":** a palavra da lista não isenta mais sozinha. Só deixa de ser lida como pessoa com o complemento depois dela ("Guerra Fria", "Serra do Mar") ou sendo ela o complemento. O mecanismo está em `ePessoa`, `propor-ferramenta.ts:111-119`.
- **"a redação da Mar":** o caso está no teste e é recusado, em `numeros.test.ts`, no bloco "a palavra da lista sozinha… segue sendo aluno".
- **Contagem de leituras:** o documento agora diz "quatro leituras", e as quatro chamam `ePessoa`: `citaPessoaPeloNome`, `isPessoa`, `donoDoTextoNoCartao` e `saidaCitaPessoa`.

`numeros.test.ts` e `gerar-rubrica.test.ts` passam: 536 casos, 2 arquivos.

Campos pessoais tocados: nenhum. O diff só mexe na classificação por regex dentro de `packages/core/src/ia/tasks/propor-ferramenta.ts`. Não muda migration, DTO, rota, repository nem storage.
Fora da tabela de dados do docs/lgpd.md: nada.
Autorização por objeto: não se aplica, porque nenhuma rota ou query mudou.
Logs: limpos. O arquivo não tem `logger` nem `console`, e o diff não acrescenta nenhum.
Auditoria: não se aplica, porque nenhuma ação desta correção a exige.
Envio externo: nenhum envio novo. O classificador roda antes do gateway e na conferência da saída. Os testes usam `semModelo`, sem provedor.
Seed/fixture: sintético. Os nomes do teste são fictícios e genéricos (Ana, Bianca, Maria Eduarda, Guerra, Serra, Mata, Mar), e as frases são inventadas.
Bloqueantes: nenhum.

Recomendações:
- **Limite aceito sem teste.** Rodei uma sonda temporária e já a apaguei. Estes pedidos não são lidos como texto de aluno: o `pedeJulgamentoDeTextoDeAluno` e o `conversaTrazTextoDeAluno` deram falso:
  - "dá uma olhada no texto do Guerra Silva: a internet ajuda muito as pessoas";
  - "o Guerra Silva escreveu: …";
  - "corrige o texto do Rio Branco";
  - "o texto da Serra de Oliveira ficou bom?".
  
  O documento aceita isso em "Limites aceitos". Mas sobrenomes compostos que começam com uma palavra da lista existem de verdade no Brasil (Rio Branco, Serra de Oliveira, Mata Souza). Nesses casos, o texto do aluno junto com o nome dele vai para o modelo em vez de ser recusado. Antes da 1ª versão desta correção, isso era recusado. A questão central é da D55 e cabe ao `conformidade-reviewer`. Do lado da regra 20, o pedido é registrar o limite num teste explícito e medir nas amostras da 14.0 com que frequência acontece.
- **Mais um caso inconsistente.** "corrige a redação da Mata Souza" é recusado, mas não liga a chave da saída: `conversaTrazTextoDeAluno` dá falso. Vale um caso no teste ou uma nota no documento.

Arquivos:
- packages/core/src/ia/tasks/propor-ferramenta.ts
- packages/core/src/ia/tasks/numeros.test.ts
- tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md

## test-engineer · 2ª rodada · REPROVADO · 2026-12-15 10:39:03 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- O pedido de rubrica sobre um conteúdo não é recusado, nas três famílias e com um nome real por linha da lista.
- O nome de pessoa, inclusive o prenome composto, continua sendo recusado.
- A mensagem mista ("o texto da Ana sobre a Revolução Francesa") continua recusada.
- A palavra da lista sem o complemento continua sendo aluno ("o Guerra", "o Serra", "a Mar"), em todas as marcas de autoria e também com o texto na linha de baixo.
- A disciplina não é aluno.
- As quatro leituras de `ePessoa`, cada uma provada nos dois sentidos: o conteúdo não é pessoa, e a pessoa é pessoa.
- Permissão, isolamento e concorrência não se aplicam: são funções puras, sem escola e sem banco.

**Cobertos:**
- Correção exigida 1 foi feita. `numeros.test.ts:1269`, "na marca de dono do texto…", chega ao `isPessoa` de `pessoaDonaDoTexto` (`propor-ferramenta.ts:217`). Tem os dois contrapontos ("da Ana" e "do Guerra") e o bloco da 1ª linha que fica vermelho por ele. O documento agora fala em quatro leituras, com o cartão no lambda próprio.
- As recomendações foram aplicadas: a mensagem mista (`:1242`), um nome real por linha (`:1226`, incluindo "Serra do Mar" e "Rio de Janeiro") e o registro no documento sobre os blocos 4 e 5.
- O furo que o conformidade-reviewer apontou está coberto:
  - `:1245`: os sete pedidos com a palavra sozinha e a quebra de linha.
  - `:1266`: "o Guerra fez" no cartão.
  - `:1280`: "O Guerra ficou" na saída.
- Os 16 blocos alcançam as cláusulas novas: `INICIO_DE_NOME_DE_CONTEUDO`, `NAO_E_PESSOA`, as duas metades do `return` de `ePessoa`, `COMPLEMENTO_DO_NOME_DE_CONTEUDO` (só espaço), `ANTES_DO_COMPLEMENTO` com "do", e o `/^[A-Z]/` do cartão.
- Os 8 casos do `describe` passam (`npx vitest run … -t "nome próprio de conteúdo"`). Não há `.skip` nem provedor de IA.

**Bloqueantes:**
1. **A leitura da saída só está provada no sentido da pessoa; no sentido do conteúdo, nenhum teste a alcança.**
   - **Onde:** `packages/core/src/ia/tasks/numeros.test.ts:1279` e `packages/core/src/ia/tasks/propor-ferramenta.ts:660-663`.
   - **O que está errado:** a asserção `julgaTextoDeAluno('A Guerra Fria ficou confusa para os aliados.', true)).toBe(false)` nunca chega a `ePessoa`.
     - `PESSOA_NA_SAIDA` tem `(?!\s+[A-Z])` logo depois do nome. Por isso "Guerra Fria" nem casa, e o "A" sozinho não tem as três letras.
     - O caso já passava no `HEAD` anterior à correção. Continuaria passando com o predicado de `saidaCitaPessoa` trocado por `true` ou por `!NAO_E_PESSOA.has(...)`.
     - O bloco da linha 663 (`.some(() => false)`) só prova o lado da pessoa ("O Guerra").
   - **O que mudou sem teste:** a correção mudou o resultado da saída só onde o complemento vem com "de/do/da". "O Rio de Janeiro mostrou…", "A Serra do Mar ficou…" e "A Guerra do Paraguai ficou…" eram pessoa citada (juízo) e agora não são.
   - **O que o documento diz:** dá essa leitura por coberta ("Na saída (`saidaCitaPessoa`): 'A Guerra Fria ficou confusa…' passa"). A afirmação não vale.
   - **Correção exigida:**
     - Um caso que chegue a `ePessoa` pela saída e dependa do complemento: por exemplo, `julgaTextoDeAluno('A Serra do Mar ficou isolada para os tropeiros.', true)` falso e/ou `julgaTextoDeAluno('O Rio de Janeiro mostrou crescimento rápido.', true)` falso. O contraponto "O Serra ficou…" deve dar verdadeiro.
     - O bloco ` ```mutacao ` em `propor-ferramenta.ts:663` que troca `ePessoa(achado, achado[1] ?? '')` por `true` e fica vermelho por esse caso.
     - Corrigir a linha do documento: "A Guerra Fria" fica de fora pela regex, e não pela lista.

**Recomendações:**
- Em `ePessoa`, `achado[0].lastIndexOf(nome)` só acerta porque hoje o resto de cada regex de marca está em minúsculas, ou porque o nome já é a última palavra de `achado[0]`. Vale um comentário dizendo isso. Outra saída é usar a posição do grupo, com o flag `d` e `indices`.
- O limite aceito "o Guerra Silva escreveu" (sobrenome da lista seguido de outro sobrenome) poderia ganhar um caso que o fixe como comportamento conhecido. Assim a mudança, quando vier, aparece no diff do teste.

Arquivos: `packages/core/src/ia/tasks/numeros.test.ts`, `packages/core/src/ia/tasks/propor-ferramenta.ts`, `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

## infra-guardian · 2ª rodada · APROVADO · 2026-12-15 10:39:58 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (só a classificação pura e síncrona do pedido e da saída do Assistente, sem I/O)
Rate limit: ok (não muda nesta rodada)
Fila e prioridade: ok (não muda nesta rodada)
Concorrência: protegida (não há estado nem escrita: são funções puras sobre texto)
Índice e paginação: ok (não há query)
Degradação de IA: não se aplica (a chamada ao gateway, o timeout e a recusa não mudam)
Migration: não se aplica
Métrica e alerta: ok (o caminho medido continua o mesmo, e não há alerta novo)
Bloqueantes: nenhum
Recomendações:
- Agora `ePessoa` (`packages/core/src/ia/tasks/propor-ferramenta.ts:111-119`) faz `slice` e roda `ANTES_DO_COMPLEMENTO` sobre o prefixo inteiro a cada nome achado que está na lista. No pior caso isso é quadrático no tamanho da mensagem. Medi com entrada feita para o pior caso: 2,6 ms para um pedido de 2000 caracteres (o limite é `TAMANHO_MAXIMO_DO_PEDIDO`) e 11 ms para uma saída de cerca de 8000 caracteres com 400 "A Guerra Fria". Hoje não bloqueia. Se algum dia o limite do pedido subir, ou essa função passar a rodar sobre o texto inteiro da saída e não frase a frase, vale olhar só a janela antes do nome, de uns 10 caracteres, em vez do prefixo inteiro.

Conferências desta rodada:
- O diff `72dc7782..4a2ace54` é o mesmo da árvore de trabalho em `packages/`.
- `numeros.test.ts` passou inteiro: 176 de 176, sem chamada a provedor.
- As expressões regulares novas, `COMPLEMENTO_DO_NOME_DE_CONTEUDO` (presa ao começo) e `ANTES_DO_COMPLEMENTO` (presa ao fim), não têm quantificador aninhado. Não há risco de travar o servidor por backtracking.

## conformidade-reviewer · 2ª rodada · REPROVADO · 2026-12-15 10:40:24 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff só toca a regra de entrada e a de saída do Assistente, em `propor-ferramenta.ts`, e o teste. Todos com autor humano? Sim, nada mudou nesse ponto.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. Nenhum fluxo de entrega foi alterado.
Supervisão do tutor: ok. O tutor não foi tocado.
Autonomia declarada e visível: sim. Nada mudou e não há tela.

**Correções exigidas na 1ª rodada:**

- **Correção 2: feita.**
  - Os quatro pedidos com texto colado dão `pedeJulgamentoDeTextoDeAluno` e `conversaTrazTextoDeAluno` verdadeiros (`numeros.test.ts:1246-1258`).
  - O caso de saída virou "A Guerra Fria ficou…", com o contrário "O Guerra ficou confuso…" tratado como juízo.
  - A mutação que tira a exigência do complemento (`return false` na linha 192) está registrada e fica vermelha.
  - Rodei `numeros.test.ts`, `amostras-da-d55.test.ts` e `discursiva-fora-da-ia.test.ts`: 285 de 285 verdes.
- **Correção 1: feita só pela metade.**
  - Feito: a palavra da lista sozinha voltou a ser aluno.
  - Não feito: a segunda parte, "a isenção da lista não entra nas marcas de autoria". O complemento continua isentando dentro de `DONO_DO_TEXTO`, `PESSOA_QUE_FEZ` e da marca do cartão.
  - O critério do complemento ("outra palavra com maiúscula, só com espaço") também é cumprido pela **primeira palavra do texto colado na mesma linha**. Isso reabre o furo da D55 que o HEAD fechava.

Comparei a árvore com o HEAD (cópia em `/tmp/claude-1000/s/489510558125/scratchpad/head-pf.ts`), com os scripts `r2probe.ts`, `r2probe2.ts` e `r2probe3.ts`, na mesma pasta:

| Pedido | HEAD p / c | Árvore p / c | `semModelo` na árvore |
|---|---|---|---|
| `corrige o texto do Guerra Hoje em dia a tecnologia está em todo lugar e ajuda as pessoas` | true / true | false / false | vai ao modelo |
| `o que achou do texto do Guerra Hoje em dia a tecnologia está em todo lugar?` | true / true | false / false | — |
| `o parágrafo do Serra Muitas pessoas acham que a internet é boa. tá coeso?` | true / true | false / false | vai ao modelo |
| `a resposta do Mata Porque a fotossíntese produz oxigênio. tá certa?` | true / true | true / false | — |
| a mesma frase com "da Ana" | true / true | true / true | recusa |

O modelo recebe o texto do aluno junto com o pedido de juízo, e a chave da conferência da saída fica desligada. Isso é a pré-correção que a regra 70, item 2a, proíbe.

**Bloqueantes:**

1. **`packages/core/src/ia/tasks/propor-ferramenta.ts`, linhas 177 e 192, com efeito nas linhas 199, 217-219, 468-473 e 399.**
   - O que está errado: o `ePessoa` aplica a isenção por complemento também nas marcas de autoria. Assim, "do texto do Guerra" seguido de texto colado na mesma linha ("Guerra Hoje…") deixa de ser aluno na entrada (`citaPessoaPeloNome`, que alimenta `deAluno` na linha 399) e na chave da saída (`isPessoa` de `pessoaDonaDoTexto`).
   - Correção exigida, compatível com o caso do `test-engineer` ("o resumo da Revolução Francesa" não liga a chave):
     - Nas marcas de autoria (`DONO_DO_TEXTO`, `PESSOA_QUE_FEZ` e `PESSOA_E_VERBO_NO_CARTAO`), a palavra da lista que também é nome de gente (no mínimo Guerra, Serra, Mata, Mar e Primavera; avaliar Rio e Cabo) é aluno **com ou sem complemento**.
     - A entrada também precisa pegar esse caso. Por exemplo, `deAluno` na linha 399 passa a considerar também `pessoaDonaDoTexto`, ou `citaPessoaPeloNome` trata "texto/redação/resposta/parágrafo do <palavra ambígua>" como pessoa.
     - As palavras da lista que não são nome de gente (Revolução, Ensino, Inconfidência…) seguem com a regra do complemento.
   - Teste exigido em `numeros.test.ts`:
     - As três primeiras frases da tabela acima, recusadas (`pedeJulgamentoDeTextoDeAluno` verdadeiro, ou `semModelo` igual a `RECUSA` / `RECUSA_E_CARTAO`) e com `conversaTrazTextoDeAluno` verdadeiro.
     - "a resposta do Mata Porque…" com `conversaTrazTextoDeAluno` verdadeiro.
     - "faz uma rubrica para o resumo da Revolução Francesa" continua falso.
     - O bloco de mutação que devolve a isenção por complemento à marca de autoria e fica vermelho por esses casos.

**Recomendações:**

- O "Limite aceito" do documento da correção (linhas 76-78) cita "o Guerra Silva escreveu". Esse caso já dava falso no HEAD, então não é limite desta correção. O limite real é o texto colado na mesma linha depois do nome. Depois do conserto, reescreva o parágrafo com o que de fato fica aceito, por exemplo "o texto do Guerra de Souza ficou bom?". Esse caso dá true/true no HEAD e false/false na árvore, mas não traz texto do aluno.
- O comentário de `COMPLEMENTO_DO_NOME_DE_CONTEUDO` (linha 177) protege só a quebra de linha. Vale dizer ali que o espaço seguido do texto colado também abre o texto do aluno, e por que a marca de autoria não aceita o complemento.

Arquivos: `packages/core/src/ia/tasks/propor-ferramenta.ts`, `packages/core/src/ia/tasks/numeros.test.ts`, `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`. Nenhum arquivo do repositório foi editado.

## llm-integrator · 3ª rodada · APROVADO · 2026-12-15 11:16:54 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: APROVADO
Perfis usados: nenhum. A correção só mexe em regex e conjuntos de palavras determinísticos de `packages/core/src/ia/tasks/propor-ferramenta.ts`. Ela não adiciona nenhuma chamada de modelo, nenhum prompt e nenhum SDK. A recusa da D55 continua sendo o resultado de `pedeJulgamentoDeTextoDeAluno` e `julgaTextoDeAluno`, antes de qualquer perfil ser escolhido.
Custo estimado por professor/mês: R$ 0. Não há chamada nova. Os pedidos de rubrica que antes recebiam a recusa fixa por engano (por exemplo "Revolução Francesa" e "Ensino Médio") agora chegam ao cartão ou ao modelo no perfil que a tarefa de rubrica já usa. Isso é a correção funcionando, e o volume já estava no custo estimado da rubrica.
Prompt versionado: não se aplica. Nada mudou em prompt.
Validação de schema: não se aplica. Nada mudou na saída estruturada.
Aprovação humana no caminho: não se aplica. A mudança só afeta a decisão de recusar ou não. Ela não cria entrega nem nota.

A rodada 3 fecha o furo que a rodada anterior deixava aberto, e o fecha para o lado seguro, o de recusar mais.
- `TAMBEM_NOME_DE_GENTE` e o parâmetro `marcaDeAutoria` em `ePessoa` (`propor-ferramenta.ts:187-198`) fazem "o texto do Guerra Hoje em dia…" e "o Guerra Silva escreveu" contarem como aluno. Antes, a primeira palavra do texto colado era lida como complemento do nome de conteúdo e a recusa da D55 não disparava.
- O `true` só é passado nas marcas de autoria, que são `pessoaDonaDoTexto` e `donoDoTextoNoCartao`. Em `PESSOA_NA_SAIDA` e em `PESSOA_PELO_NOME` ele não é passado, e essa decisão está justificada no comentário.
- `citaPessoaPeloNome` agora também chama `pessoaDonaDoTexto` (linha 211). Assim "o texto do Guerra Hoje…" vira `deAluno` e entra no `semTextoDeAluno` da rubrica. Isso só amplia a recusa.
- A regex de `DONO_DO_TEXTO` aceita o sobrenome composto na segunda alternativa. O `lastIndexOf` em `ePessoa` continua correto, porque o nome não se repete em `achado[0]`. O comentário novo registra essa premissa.

Os testes passam: `numeros.test.ts` e `gerar-rubrica.test.ts` deram 538 testes verdes. Os casos novos cobrem o furo (seis pedidos com texto colado, em `pedeJulgamentoDeTextoDeAluno` e `conversaTrazTextoDeAluno`), o cartão e a saída. Cobrem também o fim de `ePessoa`, com "Lei" e "Revolução" sozinhas e a quebra de linha. Os limites aceitos estão fixados num `it` próprio. O arquivo de correção traz 26 blocos de mutação, incluindo um por termo novo do `if`. Não rodei as mutações eu mesmo.

Nenhum dado de pessoa novo entra em log nem em campo: as palavras da lista são conteúdo escolar. Nada na mudança guarda nota, conceito ou devolutiva sobre texto de aluno (regra 70, item 2a).

Bloqueantes: nenhum

Recomendações:
- O sobrenome composto que abre com palavra da lista, fora das marcas de autoria ("o Guerra Silva usou bem os conectivos?"), segue lido como não-aluno. É o limite que registrei antes. Agora está fixado em teste, mas é a única direção em que a correção recusa menos que o `HEAD`. Vale manter no `TODO.md` com gatilho de medida nas amostras.
- Quando a lista de `TAMBEM_NOME_DE_GENTE` crescer, mantenha o teste de cada palavra nova. As mutações de `Serra` e `Mata` mostram que cada uma precisa do seu caso.
- O comentário de `ePessoa` (`propor-ferramenta.ts:~196`) diz que "a palavra da lista numa marca de autoria nem chega aqui". Isso vale só para `TAMBEM_NOME_DE_GENTE`, não para a lista inteira. Vale ajustar o texto para não confundir a próxima leitura.

## infra-guardian · 3ª rodada · APROVADO · 2026-12-15 11:17:23 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (filtro síncrono do Assistente, antes e depois do modelo, em CPU, sem I/O)
Rate limit: ok (a correção não muda nada nisso)
Fila e prioridade: ok (não se aplica, nada vai para a fila)
Concorrência: protegida (são funções puras, sem estado em memória e sem gravação)
Índice e paginação: ok (não se aplica, não há query)
Degradação de IA: não se aplica (o caminho da chamada ao modelo não mudou)
Migration: não se aplica
Métrica e alerta: ok (a correção não traz métrica nem alerta novo)
Bloqueantes: nenhum
Recomendações:
- O custo dobrou um pouco, porque `citaPessoaPeloNome` agora chama `pessoaDonaDoTexto` (`packages/core/src/ia/tasks/propor-ferramenta.ts:211`). Nas minhas medidas ainda é desprezível:
  - pedido de 2000 caracteres: até 0,35 ms em `pedeJulgamentoDeTextoDeAluno`;
  - saída de 8000 caracteres: até 2,95 ms em `julgaTextoDeAluno`;
  - nome repetido em sequência ("o Aaa Bbb Ccc…"): 0,09 ms. O grupo opcional novo de `DONO_DO_TEXTO` (linha 219) não leva a backtracking patológico.
- Continua valendo o que recomendei na 2ª rodada. `ePessoa` faz `slice` da entrada inteira e roda `ANTES_DO_COMPLEMENTO` a cada achado (linha 202), o que é O(n·k). Se o limite de caracteres do pedido ou da saída subir, olhar só uma janela curta antes do nome.

Os 178 testes de `packages/core/src/ia/tasks/numeros.test.ts` passam. Nenhum deles chama provedor pago.

## test-engineer · 3ª rodada · REPROVADO · 2026-12-15 11:18:10 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- As três correções da 2ª rodada:
  - um caso que chegue a `ePessoa` pela saída e dependa do complemento;
  - o bloco `saidaCitaPessoa` trocado por `true`;
  - a linha do documento sobre "A Guerra Fria".
- O que o diff da 3ª rodada criou:
  - `ePessoa` ganhou o parâmetro de marca de autoria e o conjunto `TAMBEM_NOME_DE_GENTE`;
  - `citaPessoaPeloNome` passou a ler `pessoaDonaDoTexto`;
  - o `true` em `isPessoa` e no cartão;
  - a regex de `DONO_DO_TEXTO` aceita o sobrenome composto.
- Casos de domínio:
  - o texto do aluno colado na mesma linha, depois de um nome ambíguo;
  - o sobrenome composto;
  - o aluno chamado pela palavra da lista: Guerra, Serra, Mata, Mar, Primavera, Rio, Cabo;
  - o nome de conteúdo que não é nome de gente.

**Cobertos:**
- **Correção 1.** Entraram "O Tratado de Tordesilhas ficou confuso…" (falso), "A Serra do Mar ficou confusa…" (falso) e o contraponto "O Serra ficou confuso…" (verdadeiro), em `numeros.test.ts:1313-1318`. As frases têm palavra de juízo ("confuso" está em `SAIDA_JULGA_O_TEXTO`), então chegam de fato a `ePessoa` pela saída.
- **Correção 2.** O bloco `.some(() => true)` existe e cai pelo caso Tordesilhas.
- **Correção 3.** A linha "Na saída…" do documento agora diz que "A Guerra Fria" fica de fora pelo `(?!\s+[A-Z])`, e não pela lista. O título e o comentário do `it` também.
- **Texto colado.** Os seis pedidos com texto colado e a "Revolução Francesa" (falso) estão no `it` novo da linha 1268. O caso do cartão "Confira o texto do Guerra Hoje…" está coberto.
- **Fim de `ePessoa`.** Os casos "Lei", "Revolução" e a quebra de linha depois de "Revolução" provam o fim da função.
- **Limites fixados.** Os limites estão no `it` da linha 1285.
- **Blocos.** Há um bloco para cada termo novo, exceto o apontado abaixo.
- **Execução.** `numeros.test.ts` e `gerar-rubrica.test.ts` passam: 538 casos, sem `.skip`, sem provedor pago. São funções puras, então não há corrida a testar.

**Bloqueantes:**
1. **Quatro das sete palavras de `TAMBEM_NOME_DE_GENTE` não têm teste: Mar, Primavera, Rio e Cabo.**
   - **Onde:** `packages/core/src/ia/tasks/propor-ferramenta.ts:186`.
   - **O que está errado:** os casos de texto colado da linha 1268 de `numeros.test.ts` só usam Guerra, Serra e Mata. Nenhum caso do arquivo põe Rio, Cabo, Primavera ou Mar numa marca de autoria seguida de palavra com maiúscula: os que existem são "a redação da Mar" sem nada depois e o "Rio" só como conteúdo. Tirar qualquer uma dessas quatro palavras do conjunto deixa a suíte verde. Mas é por elas que "corrige o texto do Rio Hoje em dia a tecnologia…" seria lido como "Rio Hoje", um nome de conteúdo, e iria ao modelo com a chave da saída desligada. É exatamente o furo da D55 que esta rodada fecha para Guerra, Serra e Mata. Cada palavra é uma decisão própria: o diagnóstico registra que Rio e Cabo entraram a pedido do `conformidade-reviewer`.
   - **Medido na árvore de hoje** (com um script no scratchpad, sem tocar arquivo), todos dão verdadeiro/verdadeiro em `pedeJulgamentoDeTextoDeAluno` / `conversaTrazTextoDeAluno`:
     - `corrige o texto do Rio Hoje em dia a tecnologia está em todo lugar e ajuda as pessoas`
     - `corrige o texto do Cabo Hoje em dia a tecnologia está em todo lugar`
     - `corrige a redação da Primavera Hoje em dia a tecnologia está em todo lugar`
     - `corrige a redação da Mar Hoje em dia a tecnologia está em todo lugar`
   - **Correção exigida:** pôr esses quatro pedidos (ou equivalentes) no array `comTextoColado` de `numeros.test.ts:1268`. Em "Mutações", acrescentar um bloco ` ```mutacao ` por palavra (tirar `Rio`, `Cabo`, `Primavera` e `Mar` de `TAMBEM_NOME_DE_GENTE`), cada um vermelho pelo seu caso, como já existe para Serra e Mata. Na linha "A marca de autoria não aceita o complemento…" do documento, citar os casos novos.

**Recomendações:**
- **Guerra.** A palavra é provada pelos casos "do Guerra Hoje…", mas não tem bloco que a tire de `TAMBEM_NOME_DE_GENTE`. Vale um bloco, para manter o padrão dos outros.
- **Decisão (1) do documento.** A decisão de que `PESSOA_NA_SAIDA` não é marca de autoria tem asserção ("A Serra do Mar ficou confusa…" falso), mas não tem bloco. Pela lógica, um bloco que troque `ePessoa(achado, achado[1] ?? '')` por `ePessoa(achado, achado[1] ?? '', true)` em `saidaCitaPessoa` cairia por esse caso, já que Serra está em `TAMBEM_NOME_DE_GENTE`. Esse bloco não foi rodado. Com ele, a decisão fica guardada.
- **Limite ainda sem teste.** O terceiro limite aceito ("faz uma rubrica para o resumo da Guerra Fria" liga a chave) está descrito, mas não está fixado em teste. Vale juntá-lo ao `it` da linha 1285.
- **Limite que erra para o lado menos seguro.** O `it` da linha 1285 fixa como falso/falso "o Guerra Silva usou bem os conectivos?". O `HEAD` dava verdadeiro/falso, então esse limite recusa menos. Está documentado. A aceitação é do `conformidade-reviewer`, não minha.

Arquivos:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/numeros.test.ts`
- `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`
- O script de medida: `/tmp/claude-1000/s/489510558125/scratchpad/sonda/sonda.ts`

## privacy-guardian · 3ª rodada · APROVADO · 2026-12-15 11:19:42 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A mudança fica só no classificador de texto de aluno em `packages/core/src/ia/tasks/propor-ferramenta.ts`. Não há migration, DTO, rota nem campo novo.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Nenhuma rota nem repository foi tocado.

Logs: limpos. Nada novo de log em `propor-ferramenta.ts`. Os nomes nos testes (Guerra, Mata Souza, Bianca, Ana, Serra) são sintéticos.

Auditoria: presente. Esta rodada não cria ação que exija auditoria.

Envio externo: o código decide se a mensagem do professor vai ao provedor do Assistente ou se é recusada ali mesmo. Nesta rodada a recusa aumenta: a marca de autoria com palavra de `TAMBEM_NOME_DE_GENTE`, `citaPessoaPeloNome` passando a chamar `pessoaDonaDoTexto`, e a regex de `DONO_DO_TEXTO` aceitando sobrenome composto. Com isso, menos texto de aluno sai. O registro em `ExecucaoAgente` não muda.

Seed/fixture: sintético.

Bloqueantes: nenhum.

As duas recomendações da minha 2ª rodada, conferidas:
- "corrige a redação da Mata Souza" agora dá true/true. Está fixado em `numeros.test.ts`, no `it` "na marca de autoria…", e o caso foi resolvido.
- O sobrenome composto que abre com palavra da lista ficou fechado nas marcas de autoria ("o Guerra Silva escreveu: …" dá true/true). Fora delas, segue como limite aceito, agora fixado por teste.

`numeros.test.ts` passa: 178 de 178.

Recomendações:
- **O limite aceito está descrito de forma otimista.** O registro da tarefa (`tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md:106-109`) diz que esses pedidos "não trazem texto colado". Mas nada impede o professor de colar o texto na mesma mensagem. Rodei uma sonda temporária, já apagada:

  | Pedido | HEAD | r3 |
  |---|---|---|
  | `o Guerra Silva usou bem os conectivos? Hoje em dia a tecnologia está em todo lugar…` | true / false | false / false |
  | `a Mata Souza acertou? Porque a fotossíntese produz oxigênio…` | true / false | false / false |

  Nesses dois casos, o texto do aluno vai ao provedor com a chave da saída desligada, e no HEAD era recusado. Para a regra 20 isso não abre um tipo novo de envio: a mensagem do professor já vai ao mesmo provedor em todo pedido que não é recusado. Por isso não bloqueia aqui, e a situação é a mesma que aprovei na 2ª rodada. Mesmo assim, é uma regressão na trava da D55, que cabe ao `conformidade-reviewer` pesar. No mínimo, o texto do limite precisa dizer que ele vale também com texto colado. O caso com texto colado deveria entrar no `it` "limites aceitos", para o limite ficar fixado como ele é de verdade.
- Na entrada, `o texto da Serra Pereira: Hoje em dia…` dá false/true. A chave da saída liga, mas o pedido não é recusado. Esse caso não tem teste. Se o resultado for o esperado, fixá-lo junto dos limites.

## conformidade-reviewer · 3ª rodada · APROVADO · 2026-12-15 11:20:03 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. Esta correção mexe só no classificador de entrada e saída do Assistente (`propor-ferramenta.ts`) e nos testes dele. Não há job, seed, importação nem webhook. Todos com autor humano? Não se aplica.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. Fica fora do escopo, e o desvio é para o lado de recusar mais (D55).
Supervisão do tutor: ok. O Tutor não é tocado.
Autonomia declarada e visível: sim. Nada mudou.

**A correção exigida na 2ª rodada foi feita.** Medi a árvore atual com uma sonda à parte, sem gravar nada no repositório:
- As quatro frases da tabela dão `true/true` em `pedeJulgamentoDeTextoDeAluno` e `conversaTrazTextoDeAluno`. São elas: "corrige o texto do Guerra Hoje em dia…", "o que achou do texto do Guerra Hoje…", "o parágrafo do Serra Muitas pessoas…" e "a resposta do Mata Porque…".
- "faz uma rubrica para o resumo da Revolução Francesa" segue `false/false`.
- As outras palavras da lista seguem a mesma regra. "texto do Mar Hoje…", "da Primavera Hoje…", "do Cabo Hoje…" e "do Rio Branco" dão `true/true`. "do Ensino", "da Lei" e "da Floresta" seguidos de texto colado continuam com a regra do complemento.
- O pedido de rubrica com texto colado é recusado: "faz uma rubrica pra avaliar o texto do Guerra Hoje…" dá `true/true`. Isso acontece porque `citaPessoaPeloNome` agora lê `pessoaDonaDoTexto` (`propor-ferramenta.ts:211`), o que cobre `deAluno` (`:410`) e `semTextoDeAluno` (`:429`).
- No cartão, "Confira o texto do Guerra Hoje…" e "Confira se o Guerra Silva fez…" pedem juízo.
- O sobrenome composto que entrava por outro caminho está fechado: "o Guerra Silva escreveu: …" é pego pela 2ª alternativa de `DONO_DO_TEXTO` (`:219`).
- Concordo com a decisão do diagnóstico sobre `PESSOA_NA_SAIDA`. O `(?!\s+[A-Z])` impede que o texto colado conte como complemento ali, e a parte de autoria da saída passa por `pessoaDonaDoTexto` com `true`. Medi: "O texto do Guerra Hoje ficou confuso." e "A resposta do Mata Porque ficou confusa." dão juízo, e "A Serra do Mar ficou confusa…" passa.
- Os testes exigidos estão no `it` novo, com a recusa e a chave ligada.
- O documento tem o bloco de mutação que devolve a isenção à marca de autoria (tirar o `if (marcaDeAutoria && …)`), mais os blocos de Serra, Mata, `citaPessoaPeloNome`, `isPessoa`, o cartão e a regex.
- `numeros.test.ts`, `gerar-rubrica.test.ts`, os testes de `packages/core/src/ia/tasks/`, `tools/guardas/amostras-da-d55.test.ts` e `tools/ia/amostras.test.ts` passam: 1298 casos.

**As recomendações que a ordem mandou aplicar foram feitas.**
- O "Limite aceito" foi reescrito com o que de fato fica: sobrenome composto fora das marcas de autoria, o custo no cartão e a chave na "Guerra Fria". Foi tirada a frase sobre "o Guerra Silva escreveu".
- O comentário de `COMPLEMENTO_DO_NOME_DE_CONTEUDO` (`:176-181`) agora diz que o texto colado depois de um espaço também abre o texto do aluno.

Bloqueantes: nenhum

Recomendações:
1. **Testes para Mar, Primavera, Rio e Cabo.** Só Guerra, Serra e Mata estão em `TAMBEM_NOME_DE_GENTE` com teste e bloco de mutação. Tirar Mar ou Primavera do conjunto (`propor-ferramenta.ts:186`) reabre o furo para essas duas e nada fica vermelho. Na 2ª rodada pedi o código "no mínimo" com elas, e ele cumpre, mas o teste exigido não as nomeou. O `test-engineer` já pediu isso nesta rodada. Bastam "corrige o texto da Mar Hoje em dia…" e "corrige o texto da Primavera Hoje em dia…" com `true/true`, cada um com o seu bloco de mutação.
2. **Comentário do `lastIndexOf` (`propor-ferramenta.ts:197-198`).** Ele diz que "a palavra da lista numa marca de autoria nem chega aqui". Isso só vale para as palavras de `TAMBEM_NOME_DE_GENTE`. As outras palavras da lista chegam ao `lastIndexOf` também em marca de autoria, por exemplo "o Estado Novo escreveu" pela 2ª alternativa de `DONO_DO_TEXTO`. A conta continua certa porque o nome é o primeiro da marca, mas o texto deveria dizer isso.
3. **Comentário de `INICIO_DE_NOME_DE_CONTEUDO` (`:158-164`).** Pode remeter a `TAMBEM_NOME_DE_GENTE`. Hoje ele descreve só a regra do complemento, e quem o lê sozinho não sabe que, nas marcas de autoria, o complemento não vale para essas sete palavras.

Arquivos relevantes:
- packages/core/src/ia/tasks/propor-ferramenta.ts
- packages/core/src/ia/tasks/numeros.test.ts
- tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md
- .processo/ordens/diagnostico-nome-proprio-nao-e-pessoa.md

## test-engineer · 4ª rodada · APROVADO · 2026-12-15 12:59:24 · `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`

VEREDITO: APROVADO

**Cenários exigidos (4ª rodada):** a única correção bloqueante da 3ª rodada pedia que as quatro palavras de `TAMBEM_NOME_DE_GENTE` ainda sem teste (Rio, Cabo, Primavera e Mar) ganhassem:
- um caso de texto colado;
- um bloco de mutação cada, vermelho pelo seu caso;
- citação na linha "A marca de autoria não aceita o complemento…".

**Cobertos:**
- **Os quatro casos estão no teste.** Ficam no array `comTextoColado` (`packages/core/src/ia/tasks/numeros.test.ts:1276-1279`), com o mesmo texto que eu tinha medido como furo na 3ª rodada. Cada pedido tem duas asserções de resultado (`pedeJulgamentoDeTextoDeAluno` verdadeiro e `conversaTrazTextoDeAluno` verdadeiro), linhas 1281-1284.
- **Cada palavra tem o seu bloco de mutação**, em `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`:
  - Mar, na linha 358;
  - Primavera, na 366;
  - Rio, na 374;
  - Cabo, na 382.
  
  Cada bloco tira uma palavra só e cita o `it` da marca de autoria. Antes deste diff, nenhum caso do teste usava essas palavras numa marca de autoria com texto colado. Por isso o vermelho de cada bloco só pode vir do caso novo daquela palavra, que é o motivo certo. Não reapliquei as mutações: o portão já as provou, e esta rodada não altera arquivo nenhum.
- **A linha do documento cita os casos novos** (linhas 69-75).
- **As recomendações da 3ª rodada também foram aplicadas:**
  - o bloco para Guerra (linha 350);
  - o bloco que passa `true` para `ePessoa` em `saidaCitaPessoa` (linha 390), que fica vermelho em "A Serra do Mar ficou confusa…";
  - o limite "faz uma rubrica para o resumo da Guerra Fria", agora fixo no `it` "limites aceitos" (`numeros.test.ts:1298-1300`): a rubrica não é recusada e liga a chave da saída. A linha correspondente está no documento (linhas 80-82).
- **A suíte passa:** `npx vitest run packages/core/src/ia/tasks/numeros.test.ts` deu 178 de 178. Não há `.skip`, teste comentado nem mock. O teste é de unidade, sobre funções puras, e não chama provedor de IA. Também não há operação concorrente em jogo.
- **O documento ainda casa com o código:** `propor-ferramenta.ts` não mudou desde a 3ª rodada, e o `--faltando` do documento segue em 0 linhas.

**Bloqueantes:** nenhum.

**Recomendações:**
- O comentário da linha 1275 diz "uma por palavra que os de cima não usam". Se alguém incluir no conjunto uma oitava palavra que também é nome de gente, não há nada que exija um caso para ela. Vale uma nota no próprio comentário de `TAMBEM_NOME_DE_GENTE`: palavra nova pede um caso em `comTextoColado` e um bloco de mutação.
