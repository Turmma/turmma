# Achados das revisões — `tasks/correcoes/2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 15:13:00 · `tasks/correcoes/2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria.md`

VEREDITO: APROVADO

A mudança só aperta a trava da D55, a que impede o modelo de julgar texto de aluno em discursiva e redação. Ela não cria campo, saída, log, envio nem exportação. `numeros.test.ts` passou inteiro: 182 casos.

Campos pessoais tocados: nenhum. A mudança mexe em quatro regexes de `packages/core/src/ia/tasks/propor-ferramenta.ts` (215 a 251): `PESSOA_PELO_NOME`, `PESSOA_QUE_FEZ`, `PESSOA_COMPOSTA_QUE_FEZ` e `DONO_DO_TEXTO`. Elas decidem se uma mensagem fala de um aluno, e só respondem sim ou não.
- O nome capturado nunca é gravado nem devolvido. Ele só entra em `ePessoa`/`isPessoa` (linhas 238, 261, 262, 513).
- Os grupos de captura continuam com os mesmos índices, porque `COMECO_DE_FRASE` não captura nada (`(?:…)`).

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: não se aplica. A mudança não cria nem altera rota, repository ou consulta.

Logs: limpos. O arquivo alterado não tem `logger` nem `console`, e o texto da mensagem e o nome capturado não vão para rastro nenhum.

Auditoria: não se aplica. Nenhuma ação que a regra 20.10 exige foi criada ou alterada.

Envio externo: não muda o que vai ao provedor. O efeito é o contrário: dois casos que antes iam ao modelo sem a conferência da saída agora a recebem, e mais pedidos são recusados na entrada.
- "a Bianca usou…", com artigo minúsculo no meio da frase, agora liga a chave da saída.
- "texto\nA Bianca usou…" e " A Bianca usou…" (quebra de linha ou espaço antes) agora são lidos como aluno.

O falso positivo aceito ("a Terra usou…") erra para o lado de recusar, que é o lado seguro para dado de menor.

Seed/fixture: sintético. Os testes usam nomes inventados e frases montadas (Bianca, Pedro, Davi, Bia, Guerra Silva) e nenhum dado real.

Bloqueantes: nenhum.

Recomendações:
- O documento da tarefa (`tasks/correcoes/2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria.md`, seção "Tempo") aponta um roteiro de medida em `/tmp/claude-1000/s/882430979212/scratchpad/tempo.mjs`. Esse arquivo é de outra sessão, pode ser apagado e ninguém mais consegue rodá-lo. Não contém dado pessoal. Basta escrever no documento as entradas e os números medidos, que já estão lá em resumo, em vez de apontar o arquivo.
- A trava agora reconhece mais formas de começo de frase, mas a medida das amostras da 14.3 (item que segue aberto no `TODO.md`) continua sendo o que diz quanto ela pega de verdade. Há duas lacunas conhecidas que ainda deixam a pergunta chegar ao modelo: o artigo contraído ("do Guerra Silva…") e o nome em minúscula. Elas ficaram fora desta correção e devem entrar nessa medida.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-15 15:13:19 · `tasks/correcoes/2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (a classificação síncrona da mensagem do professor, antes da chamada de modelo do Assistente)
Rate limit: ok (a tarefa não mexe em limite)
Fila e prioridade: ok (não se aplica, nenhum job novo)
Concorrência: protegida (só funções puras sobre a mensagem, sem estado e sem escrita)
Índice e paginação: ok (não se aplica, nenhuma query)
Degradação de IA: não se aplica (o gateway, o timeout e o limitador não mudaram)
Migration: não se aplica
Métrica e alerta: ok (nada novo a medir; é uma regex pura dentro de um caminho que já é medido)
Bloqueantes: nenhum

O único risco de carga aqui era a regex travar com uma mensagem montada de propósito: cada mensagem passa pelas quatro regexes dentro do request. Medi eu mesmo e não há esse problema:

- **Tempo.** Rodei `COMECO_DE_FRASE` aplicado em `PESSOA_PELO_NOME`, `PESSOA_QUE_FEZ`, `PESSOA_COMPOSTA_QUE_FEZ` e `DONO_DO_TEXTO` contra entradas de 20 000 caracteres, montadas para forçar retrocesso. Usei sequências de espaço, `\n`, ` \n`, `\r\n`, `. `, `.\n`, `A `, `\nA `, espaço e tabulação misturados, `A Bianca nao nao ` repetido e nome longo depois de quebra de linha. Nenhum caso passou de 5 ms.
- **Por que fica linear.** O `(?<!\s)` antes de `[ \t\r]*\n\s*` só deixa a busca começar uma vez por trecho de espaços, e não uma vez por posição. Não há quantificador aninhado sobre `\s`, que era o pedido do item do `infra-guardian` no `TODO.md`.
- **Testes.** `packages/core/src/ia/tasks/numeros.test.ts` passa inteiro, 182 casos. Nenhum teste chama provedor pago.

Recomendações:
- O documento da correção cita como prova de tempo um roteiro que ficou fora do repositório, em `/tmp/claude-1000/s/882430979212/scratchpad/tempo.mjs`, num scratchpad que a sessão perde. Quem alterar essas regexes depois fica sem o mesmo roteiro para medir. Vale guardar o roteiro, não como teste de unidade, por exemplo em `tools/` ou dentro do texto da correção, ou então tirar a referência.
- O item do `TODO.md` "sem quantificador aninhado sobre `\s`" continua aberto, e deve continuar. Vale somar a ele a forma que esta correção mediu como quadrática, `[.?!:;\n]\s*`, como o exemplo do que não se faz.

Arquivos auditados:
- packages/core/src/ia/tasks/propor-ferramenta.ts
- packages/core/src/ia/tasks/numeros.test.ts
- tasks/correcoes/2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria.md
- TODO.md

## test-engineer · 1ª rodada · REPROVADO · 2026-12-15 15:14:04 · `tasks/correcoes/2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria.md`

VEREDITO: REPROVADO

Cenários exigidos:
- **Caminho feliz, artigo em minúscula.** "a Bianca usou bem os conectivos?" e "o Pedro usou…" ligam a chave da saída, também no meio da frase ("Olha, a Bianca…", "Será que o Davi…", "e a Bia…").
- **Caminho feliz, começo de frase.** O começo de frase vem com quebra de linha (`\n`, `\n\n`, ` \r\n`, `\n   `) ou com espaço no começo da mensagem, nas quatro regexes (`PESSOA_PELO_NOME`, `PESSOA_QUE_FEZ`, `PESSOA_COMPOSTA_QUE_FEZ`, `DONO_DO_TEXTO`).
- **Borda: nome de conteúdo.** O nome de conteúdo com artigo minúsculo e verbo continua sendo conteúdo ("a Revolução Francesa usou…", "o Brasil usou…", "a Matemática…").
- **Borda: verbo sem parte de texto.** O verbo sem parte de texto não liga a chave ("o Lavoisier usou uma balança").
- **Borda: sobrenome composto.** O sobrenome composto depois de quebra de linha ("\n\nO Guerra Silva usou…").
- **Borda: dono do texto.** O dono do texto depois de quebra de linha ("…\nA Bia escreveu: …").
- **Borda: limite invertido.** O limite antigo foi invertido: a saída agora é `true`, e não mais `false`.
- **Permissão, isolamento e concorrência: não se aplicam.** São funções puras de texto, sem dado de escola, sem rota e sem gravação.

Cobertos: todos os cenários acima estão em `numeros.test.ts`, nos testes das linhas 1338 (asserção invertida), 1380 e 1391. Os três casos citados no documento existem com esses nomes. `npx vitest run packages/core/src/ia/tasks/numeros.test.ts` passa: 182 testes, sem `.skip` e sem mock. Conferi seis dos sete blocos de mutação raciocinando sobre o código, e cada um fica vermelho pelo motivo certo:
- os dois blocos de `COMECO_DE_FRASE` caem em "texto\nA Bianca…" e em " A Bianca…";
- o de `PESSOA_PELO_NOME` só cai em "Olha isso\nA Bianca ficou boa?", porque o `PESSOA_QUE_FEZ` não lê esse caso;
- o de `PESSOA_QUE_FEZ` cai em "texto\nBianca usou…";
- o de `PESSOA_COMPOSTA_QUE_FEZ` cai em "\n\nO Guerra Silva…", porque o `ePessoa` toma "Guerra Silva" por conteúdo;
- o de `DONO_DO_TEXTO` cai em "…\nA Bia escreveu: a internet…", porque sem parte de texto o `PESSOA_QUE_FEZ` não liga a chave.

Bloqueantes:
1. **`tasks/correcoes/2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria.md:88-93` (o quinto bloco, linha `+` na 92): o bloco fica vermelho pelo motivo errado.** A mutação escrita é `(?:${COMECO_DE_FRASE}(?:(?:O|A)\s+)?|)`. Ela não tira a alternativa do artigo minúsculo: troca essa alternativa por uma vazia, e a regex passa a casar o nome com verbo em qualquer ponto da frase. Medi com a regex isolada no `node`:
   - Com a mutação do bloco, "a Bianca usou bem os conectivos?" ainda casa `Bianca` e "o Pedro usou…" ainda casa `Pedro`. As asserções positivas das linhas 1338 e 1380 continuam verdes.
   - O vermelho vem só de "a Revolução Francesa usou bem os conectivos?", que passa a casar `Francesa`. O `ePessoa` toma "Francesa" por pessoa e o laço de conteúdo falha.
   - O bloco prova que a regex não pode ficar mais larga. Não prova a cláusula nova.

   Para remover a cláusula de verdade, a alternativa sai inteira: `(?:${COMECO_DE_FRASE}(?:(?:O|A)\s+)?)([A-Z][a-z]{2,})\s+…`. Medido com essa forma, "a Bianca usou…" e "o Pedro usou…" não casam nada, e o teste da linha 1380 cai pelo motivo certo, "a Bianca usou bem os conectivos? (saída)".

   **Correção exigida:** reescrever a linha `+` do bloco sem o `|` final, sem deixar alternativa vazia, e rodar de novo o portão de mutações para esse bloco.

Recomendações:
- Acrescentar um caso de `DONO_DO_TEXTO` com espaço no começo da mensagem (" A Bia escreveu: …"). Hoje o espaço inicial só é exercitado pelo `PESSOA_QUE_FEZ` e pelo `PESSOA_PELO_NOME`.
- O comentário "Uma pessoa pelo nome: …" (`propor-ferramenta.ts:205`) ficou separado da constante que descreve: agora está antes do JSDoc de `COMECO_DE_FRASE`. Mover o comentário para logo acima de `PESSOA_PELO_NOME` (linha 216).
- O item do `infra-guardian` no `TODO.md` ("sem quantificador aninhado sobre `\s`") segue aberto, e é certo que fique. O comentário de `COMECO_DE_FRASE` já registra a restrição no lugar onde ela vale.

Arquivos auditados:
- `tasks/correcoes/2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria.md`
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/numeros.test.ts`

## llm-integrator · 1ª rodada · APROVADO · 2026-12-15 15:14:43 · `tasks/correcoes/2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria.md`

VEREDITO: APROVADO
Perfis usados: nenhum. A correção só mexe em regexes de guarda da D55 (`PESSOA_PELO_NOME`, `PESSOA_QUE_FEZ`, `PESSOA_COMPOSTA_QUE_FEZ`, `DONO_DO_TEXTO`) em `packages/core/src/ia/tasks/propor-ferramenta.ts`. Ela não adiciona chamada de modelo, não toca adaptador e não troca perfil.
Custo estimado por professor/mês: zero chamadas novas. As regexes rodam em memória, em microssegundos. Elas só podem recusar o pedido antes do modelo, o que economiza chamadas, ou ligar a conferência da saída, que já existia.
Prompt versionado: não se aplica (nenhum prompt foi tocado).
Validação de schema: não se aplica. A mudança é a guarda determinística de entrada e saída, e a chave da saída (`conversaTrazTextoDeAluno`) agora liga em mais casos que a D55 exige.
Aprovação humana no caminho: não se aplica. A mudança reforça a regra 2a (a IA não julga texto de aluno em redação nem em discursiva) e não cria entrega nova.

Verificação feita:
- `numeros.test.ts`: 182 casos verdes.
- Suíte `packages/core/src/ia`, `amostras-da-d55.test.ts` e `discursiva-fora-da-ia.test.ts`: 1999 casos verdes em 27 arquivos. Nas amostras ouro, 0 de 41 respostas legítimas foram barradas.
- Medi o tempo de `COMECO_DE_FRASE` em duas das regexes (`PESSOA_PELO_NOME` e `PESSOA_QUE_FEZ`) com 20 000 caracteres de espaço, `\n`, ` \n`, `. `, `\r\n`, `\t \n` e `A Bia ` repetidos, com e sem caractere final que não casa. Nenhum caso passou de 5 ms, então não há retrocesso.
- A constante tem um só `\s*` por alternativa e a quebra de linha usa `(?<!\s)[ \t\r]*`. Isso atende o item do `infra-guardian`.
- O `ePessoa` usa `achado.index` e `lastIndexOf(nome)`. O começo de frase agora pode incluir espaços à esquerda, mas isso só desloca o índice e o fim do nome continua certo. Nomes de conteúdo ("a Revolução Francesa", "o Brasil") seguem como conteúdo, com caso em teste, inclusive depois de quebra de linha.
- As asserções do limite antigo foram invertidas em `numeros.test.ts` (`toBe(true)`). Os blocos de mutação cobrem a constante, as quatro regexes e a alternativa `\b(?:o|a)\s+`.
- A mudança não tem log, dado pessoal novo, tenant, banco nem armazenamento. A regra 10 não é afetada.

Bloqueantes: nenhum.

Recomendações:
- O limite do artigo contraído ("do Guerra Silva usou…", "Do Guerra Silva…") e o do nome em minúscula seguem abertos para a medida das amostras da 14.3. Mantenha-os no `TODO.md`.
- Falso positivo aceito: "a Terra usou…" e "a Guerra Fria fez…" com pedido de juízo são lidos como aluno. O erro vai para o lado de recusar, que é o seguro. Vale incluir esses casos na medida da 14.3, para ver a taxa real de legítimas barradas.
- Como a guarda de tempo é só revisão (o `TODO.md` já registra isso, junto das mutações), vale reler o item do `infra-guardian` em toda alteração futura de `COMECO_DE_FRASE`.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-15 15:15:30 · `tasks/correcoes/2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A mudança fica restrita às regexes que classificam o pedido ao Assistente, em `propor-ferramenta.ts`, e ao teste delas. Todos com autor humano? Não se aplica, porque nenhum caminho é tocado.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Nenhum fluxo de aprovação foi alterado, e a exceção do tutor (D47) não aparece aqui.

Supervisão do tutor: ok. O tutor não é tocado.

Autonomia declarada e visível: sim, sem alteração. Não há tela nesta tarefa.

Bloqueantes: nenhum.

O que conferi para a D55 e a regra 70, item 2a:
- **A correção só amplia o que já se detectava.** `COMECO_DE_FRASE` contém tudo o que o começo de frase antigo aceitava: `^\s*` inclui `^`, e `[.?!:;]\s*` continua lá. `PESSOA_QUE_FEZ` ganhou a alternativa `\b(?:o|a)\s+`. Nos `matchAll`, quem decide se o nome é pessoa é o `ePessoa`, a partir do nome e da posição dele, e não de onde a regex começa a casar. Por isso nenhum pedido que antes era recusado, ou que antes ligava a chave da saída, deixa de ser. O erro possível vai para o lado de recusar.
- **Os dois furos que ficaram na correção anterior agora estão cobertos por casos que falham sem o conserto.** O primeiro é "a Bianca usou…" / "o Pedro usou…", que antes não ligava a chave da saída. O segundo é a quebra de linha ou o espaço antes do artigo ou do nome. A asserção que fixava o furo antes (`toBe(false)`) foi trocada por `toBe(true)` em `packages/core/src/ia/tasks/numeros.test.ts`. Os blocos de mutação cobrem a constante, as quatro regexes e a alternativa nova.
- **Os nomes de conteúdo continuam como conteúdo.** "a Revolução Francesa", "o Brasil" e "a Matemática" não ligam a chave da saída, nem depois de quebra de linha, e há teste para isso.
- **Os limites que continuam abertos estão registrados.** O artigo contraído ("do/Do Guerra Silva…") e o nome em minúscula seguem no `TODO.md`, linha 5939, com dono.
- **Os testes passam.** Rodei `packages/core/src/ia`, `tools/guardas/amostras-da-d55.test.ts` e `tools/guardas/discursiva-fora-da-ia.test.ts`: 27 arquivos e 1999 testes passaram. O conjunto de referência `saidaQualitativa` barrou 0 de 41 pedidos legítimos. Nenhum arquivo de `apps/web` ou `packages/shared` importa `propor-ferramenta`, então o lookbehind `(?<!\s)` só roda no Node.

Recomendações (nenhuma bloqueia):
1. Em `packages/core/src/ia/tasks/propor-ferramenta.ts:205`, o comentário "Uma pessoa pelo nome…" ficou solto antes do comentário de `COMECO_DE_FRASE` e não documenta mais `PESSOA_PELO_NOME`, na linha 216. Vale descer o comentário para logo acima da linha 216.
2. No mesmo arquivo, o comentário de `PESSOA_QUE_FEZ`, na linha 217, está em cima de `ADVERBIOS_DE_QUEM_FEZ`, e não da regex que ele descreve, na linha 220. Isso já vinha da correção anterior. Vale mover quando alguém mexer no trecho de novo.
3. O roteiro de tempo citado no documento da correção está em `/tmp`, fora do repositório. A proteção contra retrocesso fica a cargo da revisão e do comentário da constante, como diz o item do `infra-guardian` no `TODO.md`. Isso é assunto do `infra-guardian`; registro só para constar.

## test-engineer · 2ª rodada · APROVADO · 2026-12-15 15:24:28 · `tasks/correcoes/2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria.md`

**VEREDITO: APROVADO**

A única correção exigida na rodada 1 foi feita. O quinto bloco de mutação (`tasks/correcoes/2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria.md:91-92`) agora tira a alternativa `\b(?:o|a)\s+` de vez. Não ficou `|` sobrando nem alternativa vazia, e o começo da regex é só `(?:${COMECO_DE_FRASE}(?:(?:O|A)\s+)?)`.

Conferi o motivo do vermelho lendo o código. Com a mutação, "a Bianca usou…", "Olha, a Bianca usou…", "Será que o Davi acertou…" e "e a Bia usou…" não encontram começo de frase antes do nome. O `^\s*` para no "a" minúsculo, e não há pontuação nem quebra de linha antes do nome. Então `conversaTrazTextoDeAluno` devolve `false`, e o caso "o artigo em minúscula" (`numeros.test.ts:1380`) fica vermelho pela cláusula certa. O caso de `:1338` também cai, por causa da asserção `'a Bianca usou bem os conectivos?'` → `true`.

O resto do diff está certo:
- **`propor-ferramenta.ts`:** só os comentários mudaram de lugar. As regexes estão iguais.
- **Teste novo de `DONO_DO_TEXTO` com espaço antes (`numeros.test.ts:1412`):** prova o `^\s*`. Com a mutação 2, `' A Bia escreveu: …'` não casa nenhuma alternativa, porque o `\b(?:o|a)` não tem a flag `i`.
- **Testes:** `npx vitest run packages/core/src/ia/tasks/numeros.test.ts` deu 182 passando. Não há `.skip` nem teste comentado, e nenhum provedor de IA entra.

**Cenários exigidos:**
- artigo minúsculo no começo e no meio da frase;
- artigo maiúsculo no começo da frase;
- quebra de linha, `\r\n`, linha em branco e espaço ou tab no começo da mensagem;
- nome de conteúdo com artigo, que continua sendo conteúdo;
- `DONO_DO_TEXTO` depois de uma quebra de linha e com espaço antes;
- `PESSOA_PELO_NOME` sem o verbo de quem escreve.

Permissão e isolamento não se aplicam: é uma função pura, sem dado de escola.

**Cobertos:** todos, em `numeros.test.ts:1338`, `:1380` e `:1391`. Cada uma das sete mutações aponta para um caso que chega à cláusula dela.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Parágrafo "Tempo" mal editado (`tasks/correcoes/2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria.md:52`).** A Mesa mandou aplicar essa troca, mas ela ficou pela metade. A linha 52 ainda diz `(roteiro em /tmp/claude-1000/s/882430979212/scratchpad/tempo.mjs, fora do repositório)` e repete a frase "Teste de tempo em unidade não entra (…)". Isso contradiz a linha 51 ("O roteiro de medida não fica no repositório"). É preciso apagar a linha 52 inteira. Não reprovo porque é só texto, mas é o item que a validação vai cobrar.
2. **Asserção que não isola o `^\s*` (`numeros.test.ts:1413`).** A frase `'\n\tO Enzo respondeu: …'` continuaria verde com a mutação 2, porque a alternativa da quebra de linha (`(?<!\s)[ \t\r]*\n\s*`) também casa na posição 0. Quem prova o `^\s*` é a linha 1412. Vale tirar a 1413 ou dizer no rótulo que ela cobre a alternativa da quebra de linha, e não o espaço no começo.
