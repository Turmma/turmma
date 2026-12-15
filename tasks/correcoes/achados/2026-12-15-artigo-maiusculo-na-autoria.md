# Achados das revisões — `tasks/correcoes/2026-12-15-artigo-maiusculo-na-autoria.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-15 14:27:57 · `tasks/correcoes/2026-12-15-artigo-maiusculo-na-autoria.md`

```
VEREDITO: APROVADO
Tabelas verificadas: nenhuma. Não há migration nem schema no diff.
Queries verificadas: nenhuma. O diff mexe em quatro regexes, todas em packages/core/src/ia/tasks/propor-ferramenta.ts (PESSOA_PELO_NOME, PESSOA_QUE_FEZ, PESSOA_COMPOSTA_QUE_FEZ, DONO_DO_TEXTO). São funções puras de texto: não importam banco, repository nem contexto de tenant, e não usam escolaId nem @Unscoped(). Também não há endpoint, parâmetro vindo do cliente, id novo, consulta da camada rede ou mensagem de erro nova.
Teste de isolamento: não se aplica. A correção não cria módulo, repository, query nem endpoint, então não há cláusula de escopo para tirar mentalmente e ver se o teste quebra.
Bloqueantes: nenhum
Recomendações: nenhuma no isolamento entre escolas.
```

Arquivos auditados:
- packages/core/src/ia/tasks/propor-ferramenta.ts
- packages/core/src/ia/tasks/numeros.test.ts
- TODO.md
- tasks/correcoes/2026-12-15-artigo-maiusculo-na-autoria.md

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 14:28:07 · `tasks/correcoes/2026-12-15-artigo-maiusculo-na-autoria.md`

VEREDITO: APROVADO

A correção só amplia o que o sistema reconhece como texto de aluno. Mais pedidos são recusados ou passam pela conferência da saída. Nada novo é guardado, registrado em log ou enviado. Rodei `numeros.test.ts`: 180 de 180 casos passaram.

Campos pessoais tocados: nenhum. A tarefa muda quatro regexes em `packages/core/src/ia/tasks/propor-ferramenta.ts` (linhas 206, 210, 222-224 e 238-239). Não há migration, schema, DTO nem rota.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Nenhuma rota ou repository foi tocado.

Logs: limpos. Não há `logger` nem `console` em `propor-ferramenta.ts`, e o nome lido pela regex só serve para um teste verdadeiro ou falso: não é guardado nem devolvido.

Auditoria: presente onde a regra exige. A tarefa não cria leitura, exportação, nota, permissão nem aprovação de saída de IA.

Envio externo: a mudança só faz o envio ao modelo ser recusado ou conferido em mais casos. O artigo em maiúscula no começo da mensagem ou depois de `.?!:;` agora marca o aluno, e antes o pedido ia ao modelo com o texto do aluno sem a conferência da saída. As quatro regexes só ganharam alternativas, nenhuma alternativa antiga saiu, então nenhum pedido que antes era marcado como texto de aluno deixa de ser. `PESSOA_COMPOSTA_QUE_FEZ` não tem a flag `g`, então usar `.test()` não guarda estado entre chamadas. O registro em `ExecucaoAgente` e o provedor usado não mudaram.

Seed/fixture: sintético. Os nomes do teste (Bianca, Pedro, Guerra Silva, Mata Souza, Bia, Enzo) e o texto colado ("a internet ajuda muito as pessoas") são inventados.

Pergunta de fechamento: a correção não mexe no que se guarda sobre um aluno nem no registro do que foi enviado. Continua valendo a resposta que existia antes.

Bloqueantes: nenhum.

Recomendações:
- O limite que ainda resta é "a Bianca usou bem os conectivos?" (artigo em minúscula, nome de uma palavra): a entrada recusa, mas a chave da saída não liga, então a resposta do modelo a esse pedido chega sem a conferência. Ficou registrado no `TODO.md` e preso numa asserção do teste, com a correção já descrita (aceitar `\b(?:o|a)\s+` em `PESSOA_QUE_FEZ`). Como a entrada recusa e o furo já existia, não bloqueia. Vale fechar antes da medida das amostras da 14.3, porque é o mesmo tipo de pedido que esta tarefa corrigiu.
- O artigo contraído em maiúscula ("Do Guerra Silva…") continua sem cobertura e está no `TODO.md`. Convém medir junto com as amostras.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-15 14:28:18 · `tasks/correcoes/2026-12-15-artigo-maiusculo-na-autoria.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (só o filtro da entrada e da saída do Assistente, em `packages/core/src/ia/tasks/propor-ferramenta.ts`. A correção mexe apenas no texto de quatro regexes e não traz I/O, fila, estado, query nem chamada nova ao modelo.)
Rate limit: ok (não foi alterado)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida. As regexes com `g` são usadas só por `matchAll`, que clona a regex, então o `lastIndex` não vaza entre requests. `PESSOA_COMPOSTA_QUE_FEZ` é usada com `.test` e não tem `g`.
Índice e paginação: ok (não se aplica)
Degradação de IA: não se aplica. O gateway, o timeout e o caminho de degradação não mudaram. A recusa na entrada evita a chamada ao modelo, o que só reduz a carga.
Migration: não se aplica
Métrica e alerta: ok. A função continua pura e síncrona, sem latência nova que precise de medida própria.
Bloqueantes: nenhum
Recomendações:
- Medi as três regexes alteradas em entradas montadas para forçar retrocesso, com 8000 caracteres (quatro vezes o `TAMANHO_MAXIMO_DO_PEDIDO = 2000`): pontuação seguida de muito espaço, "O" repetido e advérbios repetidos. Todas ficaram abaixo de 0,1 ms, sem retrocesso catastrófico. Toda alteração futura nessas regexes (o item novo do `TODO.md` vai pôr `\b(?:o|a)\s+` em `PESSOA_QUE_FEZ`) deve continuar sem quantificador aninhado sobre `\s`. Vale um caso de tempo no `numeros.test.ts` com uma entrada desse tipo no tamanho máximo.
- Rodei `numeros.test.ts`: 180 casos passaram.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-15 14:29:03 · `tasks/correcoes/2026-12-15-artigo-maiusculo-na-autoria.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Caminho feliz, mensagem que abre com "O" ou "A" maiúsculo:** "A Bianca usou bem os conectivos?" e "O Guerra Silva usou bem os conectivos?" precisam ser recusados na entrada e ligar a chave da saída.
- **Borda, artigo depois de ponto:** "Olha isso. A Bianca…" tem de ser tratado como o começo da mensagem, nas quatro regexes.
- **Borda, texto do aluno colado na mesma mensagem.**
- **Borda, dono do texto com verbo de produção:** "A Bia escreveu: …", "O Enzo respondeu: …", também depois de ponto.
- **Borda, nome de conteúdo e disciplina com artigo maiúsculo:** "A Revolução Francesa", "A Guerra Fria terminou", "O Brasil", "A Matemática" continuam sendo conteúdo.
- **Borda, dois alunos com o mesmo sobrenome:** sobrenome composto com palavra de `TAMBEM_NOME_DE_GENTE` ("O Guerra Silva", "A Mata Souza").
- **Permissão, isolamento e concorrência:** não se aplicam. São funções puras de classificação de texto, sem dado de escola, sem quem chama e sem escrita.
- **IA:** nenhuma chamada a provedor. O teste é de regex, sem adaptador.

**Cobertos:** o teste em `numeros.test.ts` "o artigo em maiúscula no começo da frase…" passa (180/180). Ele cobre:
- a entrada e a saída no começo da mensagem;
- o artigo depois de ponto para `PESSOA_PELO_NOME`, `PESSOA_QUE_FEZ` e `PESSOA_COMPOSTA_QUE_FEZ`;
- o texto colado;
- o dono do texto no começo da mensagem ("A Bia / O Enzo / O Guerra Silva escreveu|respondeu: …");
- os quatro casos de conteúdo, na entrada e na saída;
- o limite do artigo minúsculo e o cartão.

Conferi os cinco blocos de mutação contra o código, e cada um fica vermelho pelo motivo certo:
1. `PESSOA_PELO_NOME` sem a nova alternativa: "A Bianca ficou boa?" só é recusado por ela.
2. Só `^`: "Olha isso. A Bianca ficou boa?" deixa de ser recusado.
3. `PESSOA_QUE_FEZ` sem o artigo: a saída de "A Bianca usou bem os conectivos?" desliga, porque "usou" não está em `DONO_DO_TEXTO`.
4. `PESSOA_COMPOSTA_QUE_FEZ` sem o artigo: "O Guerra Silva usou…" cai, porque o `ePessoa` toma "Silva" por complemento de nome de conteúdo.
5. `DONO_DO_TEXTO` sem o maiúsculo: o laço de "escreveu/respondeu" cai, porque sem `PARTE_DE_TEXTO` não há outro caminho.

**Bloqueantes:**
1. `packages/core/src/ia/tasks/propor-ferramenta.ts:239` (`DONO_DO_TEXTO`): a cláusula nova `[.?!:;]\s*` antes do `(?:O|A)` não tem bloco de mutação nem caso de teste. É uma cláusula nova sem bloco.
   - Os três casos do dono do texto em `numeros.test.ts` (o laço logo depois do laço `pedidos`, por volta da linha 1360) começam todos no início da mensagem. Procurei em `packages/core/src/ia`, `tools` e `apps/api/src/assistente` e não há nenhuma amostra com artigo maiúsculo depois de pontuação seguido de verbo de `DONO_DO_TEXTO`.
   - A mutação `(?:^|[.?!:;]\s*)(?:O|A)` → `(?:^)(?:O|A)` em `DONO_DO_TEXTO` deixaria o teste verde.
   - O efeito é real e é um furo da D55. "Olha isso. A Bia escreveu: a internet ajuda muito as pessoas" só liga a chave da saída por essa cláusula: sem `PARTE_DE_TEXTO`, `PESSOA_QUE_FEZ` não entra, e o `\b(?:o|a)` minúsculo não casa.
   - Correção exigida: acrescentar ao laço do dono do texto um caso depois de ponto (por exemplo `'Olha isso. A Bia escreveu: a internet ajuda muito as pessoas'`, saída `true`). E acrescentar ao documento `tasks/correcoes/2026-12-15-artigo-maiusculo-na-autoria.md` o bloco de mutação que troca `(?:^|[.?!:;]\s*)(?:O|A)` por `(?:^)(?:O|A)` em `DONO_DO_TEXTO`, como já foi feito para `PESSOA_PELO_NOME` no segundo bloco.

**Recomendações:**
- **Limite do artigo minúsculo:** a asserção `conversaTrazTextoDeAluno('a Bianca usou bem os conectivos?', []) === false` fixa um furo conhecido da D55. Está documentada e tem item no `TODO.md`, então serve como sinal de que o limite mudou. Vale marcar no próprio comentário que essa asserção deve ser invertida quando o item do `TODO.md` for fechado, para ninguém a ler como comportamento desejado.
- **Entrada do dono do texto:** os casos "A Bia escreveu: …" só afirmam a saída. Um `pedeJulgamentoDeTextoDeAluno` com juízo pedido ("A Bia escreveu: … ficou bom?") fecharia a entrada para essa marca.
- **Falso positivo aceito:** o artigo maiúsculo amplia o falso positivo que o documento já aceita ("A Terra usou…"). Palavras de começo de frase fora de `NAO_E_PESSOA`, como "A Arte" ou "A Língua Portuguesa", passam a ser lidas como aluno quando há juízo pedido. Erra para o lado de recusar; fica para a medida das amostras.

Arquivos auditados:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/numeros.test.ts`
- `tasks/correcoes/2026-12-15-artigo-maiusculo-na-autoria.md`

## llm-integrator · 1ª rodada · APROVADO · 2026-12-15 14:30:01 · `tasks/correcoes/2026-12-15-artigo-maiusculo-na-autoria.md`

VEREDITO: APROVADO

Perfis usados: nenhum. A correção só mexe em regex determinística de guarda (D55) em `propor-ferramenta.ts`. Não adiciona chamada de modelo, prompt nem saída estruturada.

Custo estimado por professor/mês: zero chamadas novas e R$ 0 de custo adicional. A guarda roda antes do modelo e só pode barrar mais pedidos, então o custo tende a cair um pouco.

Prompt versionado: não se aplica.

Validação de schema: não se aplica.

Aprovação humana no caminho: não se aplica. A mudança fecha um furo da D55 (regra 70, item 2a): julgamento de texto de aluno pedido ao modelo.

Bloqueantes: nenhum.

O que conferi:
- **As quatro regexes** (`propor-ferramenta.ts:206`, `210`, `223`, `239`): o "O" ou "A" maiúsculo só vale no começo da mensagem ou depois de `.?!:;`. Nenhum grupo de captura mudou de posição, então `achado[1]` e `achado[2]` continuam apontando para o nome, e `ePessoa` e o `lastIndexOf` seguem corretos.
- **Falso positivo**: "A" ou "O" sozinhos não viram nome, porque o nome exige três letras ou mais. Disciplinas e siglas (`NAO_E_PESSOA`) e nomes de conteúdo ("A Revolução Francesa", "A Guerra Fria", "O Brasil", "A Matemática") seguem como conteúdo, e o teste afirma isso para entrada e saída.
- **Mutações**: os 5 blocos batem com as regexes alteradas. Pelo que o teste afirma, cada um quebra por um caso próprio, mas não rodei as mutações porque isso exigiria editar o arquivo:
  - "A Bianca ficou boa?" mata o bloco 1, e a versão com "Olha isso." mata o 2. "ficou" não está na lista de verbos, então só `PESSOA_PELO_NOME` pega.
  - A asserção de saída do "A Bianca usou bem os conectivos?" mata o bloco 3.
  - "O Guerra Silva usou…" mata o bloco 4.
  - "A Bia escreveu: …" mata o bloco 5.
- **Testes**: rodei `packages/core/src/ia` e `tools/guardas/amostras-da-d55.test.ts` e deu 26 arquivos e 1904 casos verdes. As amostras do `ouro` não pioraram: `julgamentoDeTextoDeAluno` com precisão 1 e `saidaQualitativa` com 0 de 41 legítimas barradas.
- **Testes sem provedor pago**: nenhum teste chama provedor pago.
- **Sem estado novo, log, campo de pessoa ou tabela**: nada de LGPD, tenant ou infra a mais.

Recomendações:
1. O limite do artigo minúsculo com nome de uma palavra só ("a Bianca usou bem os conectivos?") segue sem ligar a chave da saída, embora a entrada recuse. Já existia antes desta correção, está registrado no `TODO.md` e fixado em asserção no teste. É um furo da D55 na conferência da saída, e o conserto é pequeno: aceitar `\b(?:o|a)\s+` em `PESSOA_QUE_FEZ`. Vale tratar logo, na próxima tarefa que tocar o arquivo, e não esperar a medida das amostras.
2. "A Guerra Fria fez a economia mudar", com pedido de juízo, passa a ser lida como aluno também com o artigo maiúsculo. É o mesmo limite já aceito para o artigo minúsculo (o erro vai para o lado de recusar), e o documento da correção o declara.
3. O comentário de `PESSOA_QUE_FEZ` (`propor-ferramenta.ts:207`) ainda diz "no começo da frase" sem citar o artigo opcional. Os itens de comentário do `TODO.md` podem incluir esse ajuste.

Arquivos: `packages/core/src/ia/tasks/propor-ferramenta.ts`, `packages/core/src/ia/tasks/numeros.test.ts`, `tasks/correcoes/2026-12-15-artigo-maiusculo-na-autoria.md`.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-15 14:30:39 · `tasks/correcoes/2026-12-15-artigo-maiusculo-na-autoria.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A tarefa só muda as regexes de leitura do pedido do professor e da conferência da saída, em `packages/core/src/ia/tasks/propor-ferramenta.ts`, e não toca schema, repository, job, seed nem importação. Autor humano: não se aplica (nada novo grava Nota).

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Nenhum fluxo de entrega ou aprovação mudou.

Supervisão do tutor: ok. O tutor não foi tocado.

Autonomia declarada e visível: sim. Nada mudou na governança.

**O que a correção faz pela D55.** Antes, "O Guerra Silva usou bem os conectivos? <texto>" e "A Bianca usou bem os conectivos?" iam ao modelo sem recusa na entrada e sem a conferência da saída. Agora a mudança só soma ramos às quatro regexes:
- `PESSOA_PELO_NOME` (linha 206)
- `PESSOA_QUE_FEZ` (linha 210)
- `PESSOA_COMPOSTA_QUE_FEZ` (linha 223)
- `DONO_DO_TEXTO` (linha 239)

Somar ramos só faz a regex casar mais. Por isso nenhum caso que antes era recusado passa a ir ao modelo, e o erro possível é recusar demais, que é o lado que a regra 70 item 2a pede. O mesmo vale para `saidaCitaPessoa` (linha 694): ela passa a barrar mais saídas, nunca menos. A precisão de `julgamentoDeTextoDeAluno` no ouro segue 1, e o ouro de `saidaQualitativa` segue com 0 de 41 legítimas barradas.

**Testes rodados.** `packages/core/src/ia`, `tools/guardas/amostras-da-d55.test.ts` e `tools/guardas/discursiva-fora-da-ia.test.ts`: 27 arquivos e 1997 casos, todos verdes.

Bloqueantes: nenhum.

Recomendações:
1. **Mesmo ponto em que o `test-engineer` reprovou nesta rodada.** O ramo novo de `DONO_DO_TEXTO` que aceita o artigo maiúsculo depois de `[.?!:;]` (`propor-ferramenta.ts:239`) não tem caso de teste nem bloco de mutação. Procurei e nenhum teste usa "Olha isso. A Bia escreveu: …". Esse ramo existe para ligar a chave da saída quando a mensagem não fala de uma parte de texto. A entrada continua coberta por `PESSOA_PELO_NOME`, por isso aqui não bloqueia. Quando o `test-engineer` cobrar a correção, o caso entra em `numeros.test.ts`, junto do laço "A Bia escreveu".
2. **Limites que não estão no documento da correção.** A posição de começo de frase não aceita a quebra de linha (`^` sem a flag `m`, e `\n` fora de `[.?!:;]`) nem espaço no começo da mensagem. Assim, "Segue:\nA Bianca usou…" casa pelo `:`, mas "texto\nA Bianca usou…" e " A Bianca usou…" (com espaço antes) não. Vale escrever isso entre os limites aceitos ou somar `\n` à classe, com caso e bloco de mutação, na próxima tarefa que tocar estas regexes.
3. **Item novo do `TODO.md`.** "a Bianca usou bem os conectivos?" é recusado na entrada mas não liga a chave da saída. O documento diz isso com franqueza e há asserção fixando o comportamento. Mesmo assim é o furo mais provável que sobra na chave da saída, e convém tratá-lo antes da medida das amostras da 14.3, não depois.

Arquivos auditados:
- packages/core/src/ia/tasks/propor-ferramenta.ts
- packages/core/src/ia/tasks/numeros.test.ts
- tasks/correcoes/2026-12-15-artigo-maiusculo-na-autoria.md
- TODO.md

## test-engineer · 2ª rodada · APROVADO · 2026-12-15 14:45:36 · `tasks/correcoes/2026-12-15-artigo-maiusculo-na-autoria.md`

VEREDITO: APROVADO

Cenários exigidos:
- Correção 1 da 1ª rodada: um caso de `DONO_DO_TEXTO` com o artigo maiúsculo depois de pontuação, que liga a chave da saída só pela cláusula `[.?!:;]\s*`.
- Correção 1 da 1ª rodada: o bloco de mutação que troca `(?:^|[.?!:;]\s*)(?:O|A)` por `(?:^)(?:O|A)` em `DONO_DO_TEXTO`.
- O diff novo: o laço de entrada (`pedeJulgamentoDeTextoDeAluno`) com a marca "escreveu" e o juízo pedido, no começo da mensagem e depois de ponto.
- O diff novo: o comentário que diz que o `toBe(false)` do artigo minúsculo fixa um furo conhecido.

Cobertos:
- **Caso novo da saída.** `'Olha isso. A Bia escreveu: a internet ajuda muito as pessoas'` está no laço do dono do texto, em `packages/core/src/ia/tasks/numeros.test.ts:1361`, com `toBe(true)`. A frase não tem palavra de `TEXTO` nem de `PARTE_DE_TEXTO`. Então `PESSOA_QUE_FEZ` não entra (`propor-ferramenta.ts:250`), e o `\b(?:o|a)` minúsculo não casa com "A". Só o ramo `[.?!:;]\s*` de `DONO_DO_TEXTO` (`propor-ferramenta.ts:249`) liga a chave, e o caso chega à cláusula pelo motivo certo.
- **Sexto bloco de mutação.** Está em `tasks/correcoes/2026-12-15-artigo-maiusculo-na-autoria.md:109-114`. O `.processo/portao.json` registra `"total": 6` para este documento, então o portão aplicou os seis e exigiu vermelho em cada um.
- **Laço novo da entrada.** Está em `numeros.test.ts:1365-1367`. São casos a mais com asserção sobre o resultado (`toBe(true)`), sem mock e sem `.skip`.
- **Comentário do limite.** Está em `numeros.test.ts:1375`. Diz com franqueza que a asserção fixa um furo da D55 e quando ela se inverte, e o item correspondente está no `TODO.md`.
- **Teste rodado isolado.** `npx vitest run packages/core/src/ia/tasks/numeros.test.ts -t "o artigo em maiúscula no começo da frase"` passou verde.
- **IA:** usa só funções puras, sem provedor, nem pago nem local.
- **Concorrência e isolamento:** não se aplicam, porque a correção muda só regex de classificação, sem estado e sem dado de escola.

Bloqueantes: nenhum.

Recomendações:
1. O 6º bloco de mutação ficou depois da tabela da seção "## Revisões" (`2026-12-15-artigo-maiusculo-na-autoria.md:109`), e não dentro de "## Mutações". O `lerMutacoes` lê o documento inteiro, então o portão o contou. Mas a linha `--faltando: … (6 blocos …)` da seção mostra só cinco blocos. Além disso, essa seção é escrita pelo hook ("Não edite à mão"), e quem lê o documento procura as mutações na seção delas. A correção sugerida é mover o bloco para o fim de "## Mutações" e rodar o portão de novo, já que a impressão das mutações não muda.
2. A recomendação da 1ª rodada continua valendo: fechar o artigo minúsculo com nome de uma palavra na chave da saída ("a Bianca usou bem os conectivos?") antes da medida das amostras da 14.3. Já tem destino no `TODO.md`.
