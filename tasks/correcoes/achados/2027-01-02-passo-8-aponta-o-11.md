# Achados das revisões — `tasks/correcoes/2027-01-02-passo-8-aponta-o-11.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## test-engineer · 1ª rodada · APROVADO · 2027-01-02 08:25:30 · `tasks/correcoes/2027-01-02-passo-8-aponta-o-11.md`

VEREDITO: APROVADO

Rodei `npx vitest run tools/processo/harness/seguir.test.ts` uma vez: 167 de 167 passam. Não reexecutei as mutações, só conferi os blocos contra o diff.

**Cenários exigidos:** a correção só muda texto de processo. Não há dado de escola, permissão, IA nem concorrência, então isolamento, permissão e casos do domínio escolar não se aplicam.
1. Com a outra spec construindo, o item 1 de "A retro" manda não abrir andar.
2. O item 1 aponta o `passos/11-duas-specs.md`.
3. A frase fica no item 1, e não solta em outro ponto do passo.
4. O teste fica vermelho sem a frase.

**Cobertos:** os quatro.
- **1, 2 e 3:** o termo novo está em `tools/processo/harness/seguir.test.ts:237`, lido por `as duas specs no texto` › `o repositório de hoje passa` (linha 675). O termo começa em `1.`, o que segura a posição. O teste lê o arquivo real do repositório, sem mock.
- **4:** o `it.each` da linha 680 tira o termo e exige a mensagem de falta. O `estragar` garante que a amostra mudou de fato.
- **Mutações:** os dois blocos cobrem as duas cláusulas novas, a condição e o apontamento. Pela leitura, cada um quebra o termo e chega à asserção `textoDasDuasSpecs(hoje)).toEqual([])`, o motivo declarado.
- **Coerência:** a seção citada existe em `passos/11-duas-specs.md:25`. Ela manda rodar os itens 2 e 3 do passo 8 sem abrir andar, o que combina com pular o item 1.
- **Mesmo padrão:** a busca em `.claude/skills/seguir`, `.claude/skills/retro` e `.claude/agents` não achou outro texto que mande abrir o andar da próxima spec sem a condição.
- Não há `.skip` nem teste comentado no diff.

**Bloqueantes:** nenhum.

**Recomendações:**
- **Título da seção fora do teste** (`seguir.test.ts:237`): o termo para no nome do arquivo. Se a seção "A retro e as tarefas pendentes" for renomeada no passo 11, o apontamento fica quebrado com o teste verde. Dá para estender o termo até o título e exigir o cabeçalho `### A retro e as tarefas pendentes` no `PASSO_11`.
- **O "Senão" fora do teste** (`8-validacao-e-pouso.md:111`): apagar "Senão, abra a próxima spec" deixa o teste verde. É o comportamento que já existia, por isso não bloqueia. Incluir `Senão, abra a próxima spec` no termo fecharia o outro ramo.

## revisor-geral · 1ª rodada · APROVADO · 2027-01-02 08:25:31 · `tasks/correcoes/2027-01-02-passo-8-aponta-o-11.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (o apontamento é o que a parte E do cenarios.md, linha 285, pedia; a linha 303 foi atualizada)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Recomendações:**
1. **Seguinte aberta e ainda em documentos.** Em `.claude/skills/seguir/passos/8-validacao-e-pouso.md:110`, a condição é "com a outra spec construindo". Se a atual pousa com a seguinte já aberta, mas em PRD ou Tech Spec, a letra do item cai no "Senão, abra a próxima spec" e manda abrir mais um andar. O motivo que o passo 11 dá é "a seguinte já está aberta". "Com a outra spec já aberta" cobriria os dois casos, e a troca teria de ser feita no passo 8, no passo 11 e no termo do teste. Não bloqueia: o texto repete a condição do passo 11, e foi isso que a validação pediu.
2. **Itens 2 e 5 da mesma seção.** Pulado o item 1, o item 2 ainda começa por "Com o andar criado", e o item 5 supõe "as linhas paradas, antes da primeira tarefa da spec", o que não acontece com a outra construindo. O passo 11 só manda seguir os itens 2 e 3. Dizer no item 1 "pule este item e siga pelos itens 2 e 3" evitaria a dúvida sobre o 4 e o 5.
3. **Largura da linha.** A linha 112 do passo 8 ficou com cerca de 125 colunas, acima das 120 que o texto das skills usa. Basta requebrar o parágrafo.

## test-engineer · 2ª rodada · APROVADO · 2027-01-02 08:34:07 · `tasks/correcoes/2027-01-02-passo-8-aponta-o-11.md`

VEREDITO: APROVADO

Auditei o diff desde a 1ª rodada e rodei `npx vitest run tools/processo/harness/seguir.test.ts`: 168 de 168 passam. Não reexecutei as mutações, só conferi os blocos contra o diff.

**Cenários exigidos:** a correção só muda texto de processo. Isolamento, permissão, concorrência, IA e casos do domínio escolar não se aplicam.
1. Com a outra spec construindo, o item 1 de "A retro" manda não abrir andar.
2. O item 1 aponta o passo 11 e a seção certa.
3. A seção apontada existe no passo 11 com aquele título.
4. Sem a outra spec construindo, o item 1 continua mandando abrir a próxima spec.

**Cobertos:** os quatro, em `as duas specs no texto` › `o repositório de hoje passa`.
- **1, 2 e 4:** o termo em `tools/processo/harness/seguir.test.ts:237` agora vai da condição até "Senão, abra a próxima spec". Ele começa em `1.`, o que segura a frase no item 1.
- **3:** o termo novo da linha 238 exige o cabeçalho `### A retro e as tarefas pendentes` no passo 11.
- **Mutações:** são quatro blocos: condição, apontamento, ramo "Senão" e título da seção. Pela leitura, cada um quebra um termo exigido e chega à asserção declarada, `textoDasDuasSpecs(hoje)).toEqual([])`. Nenhuma cláusula nova ficou sem bloco.
- **Recomendações da 1ª rodada:** as duas minhas foram aplicadas. No passo 8, o resto do diff só requebra linha, sem mudar o sentido.
- Não há `.skip`, teste comentado nem mock no diff.

**Bloqueantes:** nenhum

**Recomendações:** nenhuma nova. As duas do `revisor-geral` que mudam comportamento (a seguinte ainda em documentos; os itens 2 e 5 depois de pular o item 1) estão no `TODO.md`, com dono. Quando forem feitas, o termo da linha 237 e os blocos de mutação mudam junto.

## revisor-geral · 2ª rodada · APROVADO · 2027-01-02 08:34:12 · `tasks/correcoes/2027-01-02-passo-8-aponta-o-11.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (o passo 8 aponta o passo 11, como a parte E do cenarios.md pede; a última linha dessa parte foi atualizada)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações: uma, de texto (abaixo)
```

A rodada 1 não exigiu correções. Auditei o diff desde ela e o que ele afeta, e não reexecutei as mutações.

**Destino das recomendações da rodada 1:**
- **Aplicadas:** o parágrafo do passo 8 foi requebrado. O termo do teste agora vai até "Senão, abra a próxima spec", e o título `### A retro e as tarefas pendentes` é exigido no passo 11. Cada uma das duas exigências novas do teste tem bloco de mutação.
- **Adiadas:** a condição "já aberta" em vez de "construindo" e os itens 2 e 5 de "A retro" estão no `TODO.md`, com dono. O motivo está no documento da correção, e o adiamento é aceitável. O texto atual repete a condição do passo 11, que já manda seguir os itens 2 e 3.

**Recomendação:**
- **Linha longa:** em `tasks/correcoes/2027-01-02-passo-8-aponta-o-11.md:37`, a frase acrescentada passou muito da largura do resto do documento. Basta requebrar o parágrafo.
