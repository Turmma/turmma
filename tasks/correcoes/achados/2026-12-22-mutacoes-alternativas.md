# Achados das revisões — `tasks/correcoes/2026-12-22-mutacoes-alternativas.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-22 12:27:44 · `tasks/correcoes/2026-12-22-mutacoes-alternativas.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (correção de processo, sem techspec; confere com a M1 da retro da F6f e com o item do TODO.md. A leitura de `split`, `flatMap` e `join`, além do `as const`, está declarada e justificada na seção "Correção")
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Recomendações:**

1. **Alargar conta como tirar** (`tools/processo/alternativas.ts:190-198`). A comparação é pelo texto do item, então um bloco que só o reescreve já o dá por provado. Dois casos rodados em sonda:
   - Com `/nota|b/` → `/notas?|b/`, `nota` sai da lista. O vermelho desse bloco prova que alargar quebra, não que `nota` é necessária.
   - Com `/a|b(c|d)/` → `/a|b(c)/`, `b(c|d)` sai da lista só porque `c` saiu.

   O cabeçalho (linhas 4-5) e o `executar-task` dizem que só conta o bloco que tira o item. Basta declarar isso em "Limites declarados" e avisar no `SKILL.md` que o bloco deve remover a alternativa, não reescrevê-la.

2. **Propriedade de classe fica sem nome** (`tools/processo/alternativas.ts:148`). `nomeDeclarado` não trata `PropertyDeclaration`: `class K { static P = /a|b/ }` sai como `(solta)`. Todas as listas soltas do arquivo dividem uma contagem, e o bloco que tira `a` de uma o dá por tirado nas outras. O limite declarado (linhas 11-12) fala só de listas "da mesma declaração". Incluir `ts.isPropertyDeclaration` resolve; não achei uso desse formato no repositório hoje.

3. **Outras formas de lista que não são lidas** (`tools/processo/alternativas.ts:11`). Os limites citam `new Set(['a', 'b'])` e chaves de objeto. A sonda mostrou mais três sem leitura:
   - `const A: readonly string[] = ['a', 'b']`
   - `(['a', 'b']) as const`
   - `.split(/ /)`

   O array tipado é o mais provável de aparecer numa guarda; vale citá-lo no cabeçalho.

4. **Pastas temporárias dos testes** (`tools/processo/mutacoes.test.ts:2848`). O `repositorio` novo cria um repositório git em `tmpdir()` por caso e não apaga. O mesmo arquivo já tem o padrão de limpeza com `afterEach` (linhas 2217 e 2756).

**Arquivos e sondas:**
- Sondas: `/tmp/claude-1000/s/939918644661/scratchpad/revisor-geral-r1/s.ts` e `/tmp/claude-1000/s/939918644661/scratchpad/revisor-geral-r1/t.ts`
- Módulo principal: `tools/processo/alternativas.ts`
- Testes: `tools/processo/mutacoes.test.ts`

## test-engineer · 1ª rodada · REPROVADO · 2026-12-22 12:29:03 · `tasks/correcoes/2026-12-22-mutacoes-alternativas.md`

VEREDITO: REPROVADO

**Cenários exigidos** (ferramenta de processo; os de escola, permissão, isolamento, IA e concorrência não se aplicam):
- Caminho feliz pelo comando, com saída 0.
- Só entra a lista que o diff tocou.
- Cada forma lida: regex literal, `RegExp`, `String.raw`, `join`, `as const`, `split` e `flatMap`.
- Cada peça do leitor de regex.
- Só conta o bloco que tira o item e deixa os outros.
- Bloco de outro arquivo, bloco que não se aplica, uso sem documento e documento inexistente.

**Cobertos:** todos, menos os dois bloqueantes abaixo.
- `mutacoes.test.ts` passa inteiro (510 casos), sem `.skip` nem mock que esconda a regra. As asserções são sobre o resultado.
- O documento tem 72 blocos. O `--faltando` lista 5 linhas, e as 5 têm motivo escrito. O `--alternativas` sobre o próprio documento não lista nada.
- Rodei 16 mutações extras numa cópia no scratchpad: 12 ficaram vermelhas e 4 verdes. Três das verdes são o bloqueante 2 e a quarta é a primeira recomendação.
- Não refiz os 72 blocos, que são do portão.

**Bloqueantes:**

1. **O bloco que só altera a alternativa conta como se a tirasse.** `tools/processo/alternativas.ts:191-198` (`tira`).
   - **O que está errado:** a função compara o texto do item, e qualquer mudança dentro dele o faz sumir. Reproduzi dois casos, e nos dois só `nota` continua listada:
     - `/(nota|conceito(s|zinho))/` com um bloco que deixa `/(nota|conceito(s))/`: `conceito(s|zinho)` sai da lista.
     - `/(nota|conceitos?)/` com um bloco que deixa `/(nota|conceito)/`: `conceitos?` sai da lista.
   - **Por que bloqueia:** a ferramenta diz que não falta nada quando nenhum bloco tirou a alternativa, que é o erro que ela existe para mostrar. Contradiz o documento ("tira deixando os outros") e o `SKILL.md` ("Só conta o bloco que tira aquela"). Não está nos limites declarados do cabeçalho. O `propor-ferramenta.ts`, alvo da ferramenta, tem alternativas assim (`conectivos?`, `virgulas?`).
   - **Correção exigida:** não contar o item que foi só alterado, com caso e bloco para os dois exemplos. Se a distinção não compensar, declarar o limite no cabeçalho de `alternativas.ts` e no `SKILL.md`, com um caso que fixe o comportamento.

2. **Três cláusulas do leitor não têm caso que fique vermelho sem elas.** Tirei cada uma na cópia, e os 32 casos de `--alternativas` seguiram verdes. O `--alternativas` não as mostra, porque só lista o nível de topo.
   - **`alternativas.ts:36`, escape dentro da classe** (`\[(?:\\.|[^\\\]])*\]`): o caso "a classe não é cortada" usa `[|(\]]x|y`, que dá o mesmo resultado sem o escape. Falta a barra depois do `\]`, como `[\]|]x|y`, que deve dar `[\]|]x` e `y`.
   - **`alternativas.ts:36`, chaves dentro da interpolação** (`\{[^{}]*\}`): falta um caso como `(${f({ a: b || c })}|d)`.
   - **`alternativas.ts:90`, `restante: expressoesDoModelo(alvo)`**: falta um elemento de `join` com expressão regular dentro do `${…}`, como ``[String.raw`x${/c|d/.source}`, 'e'].join('|')``, que deve listar também `c` e `d`.
   - **Correção exigida:** um caso e um bloco `mutacao` para cada uma.

**Recomendações:**
- **`mutacoes.ts:1893`:** trocar `CLAUDE_PROJECT_DIR ?? cwd` por só `cwd` deixa os casos de `--alternativas` verdes, porque eles usam a mesma pasta nos dois. A linha já existia; um caso com pastas diferentes a provaria.
- **`alternativas.ts:64`, `:226` e `:75`:** o fecho do fragmento aberto, o `new Set(itens)` e a barra dobrada têm caso que fica vermelho, mas não têm bloco. Vale acrescentar os três.
- **Arquivos fora da lista da tarefa:** no fim da rodada o `git status` mostrava `tasks/correcoes/achados/indice.md` alterado e `tasks/correcoes/achados/2026-12-22-mutacoes-alternativas.md` novo. Não são meus; confira se entram no commit.

As sondas estão em `/tmp/claude-1000/s/939918644661/scratchpad/test-engineer-r1/sonda.ts` (bloqueante 1) e `/tmp/claude-1000/s/939918644661/scratchpad/test-engineer-r1/mutar.mjs` (bloqueante 2). Não alterei nenhum arquivo da árvore.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-22 13:49:24 · `tasks/correcoes/2026-12-22-mutacoes-alternativas.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (correção de processo, sem techspec; confere com a M1 da retro da F6f e com o item do TODO.md)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Recomendações da 1ª rodada, conferidas no diff:**
- **Alargar conta como tirar:** resolvido. Na sonda, `/nota|b/` → `/notas?|b/` e `/a|b(c|d)/` → `/a|b(c)/` já não tiram item nenhum. O `SKILL.md` avisa que o bloco precisa remover a alternativa.
- **Formas de lista que não são lidas:** array tipado, parênteses antes do `as const` e `.split(/ /)` estão em "Limites declarados".
- **Pastas temporárias dos testes:** agora são apagadas no `afterEach`.
- **Propriedade de classe sem nome:** foi para o `TODO.md`, com motivo no documento.

**Recomendações novas:**

1. **Item de topo com o mesmo texto de um item de dentro** (`tools/processo/alternativas.ts:211-215`).
   - **O que acontece:** `tira` compara os esqueletos sem olhar a profundidade. Com `/a|x(a|b)/` → `/a|x(b)/`, o `a` de topo sai da lista, embora só o de dentro tenha sido removido.
   - **Limite incompleto:** o cabeçalho (linhas 13-14) fala só de "duas listas da mesma declaração", e aqui a expressão é uma só.
   - **Sugestão:** ampliar a frase do limite para "o mesmo texto em qualquer profundidade da declaração".

2. **Troca de flag passa despercebida** (mesmo arquivo, linha 95).
   - **O que acontece:** `padraoDe` descarta as flags. Um bloco que leva `/a|b/` a `/b/i` conta como se só tirasse `a`, e o vermelho pode vir da flag.
   - **Contradição:** o cabeçalho (linhas 4-5) diz "sem reescrever nem acrescentar nada".
   - **Sugestão:** declarar o limite ou incluir as flags na comparação.

A sonda está em `/tmp/claude-1000/s/939918644661/scratchpad/revisor-geral-r2/s.ts`. Não alterei nenhum arquivo da árvore.

## test-engineer · 2ª rodada · REPROVADO · 2026-12-22 13:49:53 · `tasks/correcoes/2026-12-22-mutacoes-alternativas.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- As duas correções da rodada 1: o bloco que só altera a alternativa, e as três cláusulas do leitor sem caso.
- O que a reescrita de `tira` afeta: comparação por esqueleto e `${…}` com lista dentro.
- Permissão, isolamento, carga e concorrência não se aplicam: é ferramenta local de processo, sem dado de escola.

**Cobertos:**
- **Correção 1, os dois exemplos:** feita. `conceito(s|zinho)` e `conceitos?` continuam na lista quando o bloco só os reescreve. Há seis casos em "o bloco que reescreve não tira" e bloco `mutacao`. O `SKILL.md` e o cabeçalho foram ajustados.
- **Correção 2:** feita. Escape dentro da classe, chaves dentro da interpolação e `restante` do elemento têm caso e bloco cada um.
- **Execução:** os 45 casos de `--alternativas` passam. O `--faltando` lista 4 linhas, as mesmas 4 com motivo no documento. O `--alternativas` sobre o próprio documento não lista nada.
- Não há `.skip`, mock que esconda a regra nem provedor pago nos casos novos.

**Bloqueantes:**

1. **O bloco que tira um item de dentro de um grupo conta como se tirasse o item de topo de mesmo texto.** `tools/processo/alternativas.ts:201-215` (`esqueletos`, `porDeclaracao`, `tira`).
   - **O que está errado:** os esqueletos de todos os níveis vão para uma lista só, sem dizer de qual ramo pai vieram. Tirar o `s` de dentro e tirar o `s` de topo deixam o mesmo resultado. Exemplo mínimo: `/(s|conceito(s|zinho))/` com um bloco que deixa `/(s|conceito(zinho))/`. O `s` de topo sai da lista, e ele continua na expressão.
   - **Acontece no módulo que a ferramenta vai conferir.** Apliquei um bloco por vez ao `packages/core/src/ia/tasks/propor-ferramenta.ts` real, em memória:

     | Expressão | Bloco | Sai da lista sem ter sido tirado |
     |---|---|---|
     | `PEDE_JULGAMENTO` | linha 131, `(erros?\|falhas?…` vira `(falhas?…` | `erros?`, da linha 132 |
     | `FALA_DO_CRITERIO` | linha 792, `(aplicar\|aplicacao)` vira `(aplicar)` | `aplicacao` |
     | `SO_A_NOTA` | linha 114, `qual (a \|o )?` vira `qual (o )?` | `a ` |

     Uma varredura do repositório achou a mesma repetição em `PEDE_CORRECAO_NO_CARTAO` (linha 485) e em `turno-do-tutor.ts` (`GATILHOS_DE_RISCO_A_VIDA`, `PEDIDOS_FATIADOS`).
   - **Por que bloqueia:** é o mesmo efeito do bloqueante 1 da rodada 1, a ferramenta dá por provada uma alternativa que nenhum bloco tirou, e aqui em listas da D55. O limite declarado no cabeçalho fala só de "duas listas da mesma declaração", e não de dois níveis da mesma lista. A falha já existia na primeira versão, e eu não a apontei na rodada 1.
   - **Correção exigida:** comparar pela posição na árvore, por exemplo com o esqueleto levando o caminho dos ramos pais, ou comparando a árvore de antes sem aquele ramo com a de depois. Incluir um caso e um bloco para `/(s|conceito(s|zinho))/`, nos dois sentidos: tirar o de dentro não tira o de topo, e tirar o de topo conta. Se não compensar, declarar o limite no cabeçalho e no `SKILL.md`, com um caso que fixe o comportamento.

**Recomendações:**

- **O elemento com lista dentro nunca sai da lista, mesmo com o bloco certo.** `alternativas.ts:116-118`.
  - `[f(/a|b/), 'c'].join('|')` com o bloco `['c'].join('|')` continua listando `f(/a|b/)`. O mesmo vale para `` String.raw`e|x${/c|d/.source}` `` com o bloco `` String.raw`e` ``.
  - O motivo é que `a` e `b` saem junto, e `tira` não os espera.
  - O erro é para o lado seguro (lista demais), e a varredura não achou esse formato como item de topo no repositório hoje. Vale declarar no cabeçalho ou resolver junto com o bloqueante.

Sondas usadas, fora da árvore:
- `/tmp/claude-1000/s/939918644661/scratchpad/test-engineer-r2/sonda.ts`: exemplos mínimos
- `/tmp/claude-1000/s/939918644661/scratchpad/test-engineer-r2/varre.ts`: varredura do repositório
- `/tmp/claude-1000/s/939918644661/scratchpad/test-engineer-r2/real.ts`: as três expressões reais

## revisor-geral · 3ª rodada · APROVADO · 2026-12-22 14:45:04 · `tasks/correcoes/2026-12-22-mutacoes-alternativas.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (é correção de processo, sem techspec; confere com a M1 da retro da F6f e com o item do `TODO.md`)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

A rodada 2 não me deixou correções exigidas. Auditei o diff desde então, que é a comparação pela `forma` do arquivo.

- **Arquivo real:** sondei a opção em `packages/core/src/ia/tasks/propor-ferramenta.ts`, que tem 127 listas e 1397 itens. Cada um dos quatro blocos que tiravam uma palavra derrubou exatamente um item. Isso vale também para `Rio` e `Primavera`, que estão em duas listas.
- **Tempo:** 60 blocos sobre esse arquivo levam menos de 1 s.
- **Próprio documento:** `--alternativas` não lista nada. O `--faltando` lista 4 linhas, e as 4 têm motivo escrito.

Recomendações:

- **O cabeçalho diz que comentário não conta, mas o JSDoc conta.** Isso está em `tools/processo/alternativas.ts:14` e no comentário de `forma` na linha 189.
  - **Causa:** na linha 215, `no.getChildren()` devolve também os nós de JSDoc, e o texto deles entra na `forma`.
  - **Sonda:** com `/** x */` acima de `const P = /a|b/`, o bloco que tira `a` e também muda o JSDoc não tira o item da lista.
  - **Efeito:** o erro é para o lado seguro, porque lista a mais e nunca dá por provado o que não foi. Um bloco raramente mexe em JSDoc.
  - **Ajuste:** filtrar o JSDoc dos filhos (`ts.isJSDoc`), com um caso no teste "espaço, comentário e vírgula do fim não são mudança", ou corrigir a frase do cabeçalho.
- **Linha fora da largura do parágrafo.** Em `.claude/skills/executar-task/SKILL.md:339`, a frase "O item repetido em dois lugares precisa" foi emendada sem requebrar o texto. É só formatação.

## test-engineer · 3ª rodada · APROVADO · 2026-12-22 14:45:19 · `tasks/correcoes/2026-12-22-mutacoes-alternativas.md`

VEREDITO: APROVADO

**Correção exigida na rodada 2: feita.** O módulo passou a comparar pela posição do item na árvore (`tools/processo/alternativas.ts:193-227` e `:255`), e não mais por uma lista única de esqueletos.
- **Caso mínimo:** `/(s|conceito(s|zinho))/` tem caso nos dois sentidos. Tirar o `s` de dentro deixa o de topo na lista, e tirar o de topo conta.
- **Módulo real:** repeti em memória os três blocos que apontei no `propor-ferramenta.ts` (`PEDE_JULGAMENTO` linha 131, `FALA_DO_CRITERIO` linha 792, `SO_A_NOTA` linha 114). Nenhum tira mais item da lista. O bloco igual na linha 484 também não.
- **Três níveis:** com `/(s|c(s|z(s|w)))/`, tirar o `s` de qualquer nível de dentro não tira o de topo.

**O que rodei:**
- `npx vitest run tools/processo/mutacoes.test.ts`: 532 de 532 passaram.
- `--faltando`: lista 4 linhas, e são as 4 que o documento justifica.
- `--alternativas` sobre o próprio documento: nada sem bloco.
- Não reapliquei as mutações, que são do portão.

**Cenários exigidos:**
1. O item de dentro e o de topo com o mesmo texto são dois.
2. O item repetido precisa de um bloco para cada lugar, na mesma expressão e em duas listas.
3. O bloco que reescreve a alternativa, ou muda mais alguma coisa, não conta.
4. O item com lista dentro sai inteiro com o bloco que o tira.
5. O comando sai 0, lê a árvore certa e não aplica bloco de outro arquivo.

Permissão, isolamento entre escolas e concorrência não se aplicam: a ferramenta só lê arquivos do repositório e imprime.

**Cobertos:** todos, com asserção sobre a lista devolvida. As cláusulas novas do diff têm bloco ou motivo escrito. Não há `.skip`, teste comentado, mock nem provedor de IA.

**Bloqueantes:** nenhum

**Recomendações:**
- **Comentário `/** … */` conta como mudança**, ao contrário do que diz o cabeçalho (`tools/processo/alternativas.ts:14`, "Espaço, comentário e vírgula de lista não contam").
  - **Causa:** `no.getChildren()` (linha 215) devolve também os nós de JSDoc.
  - **Exemplo:** se o bloco tira o `a` de `/a|b/` e muda o JSDoc da declaração, o `a` continua listado. Com `//` ele sai.
  - **Efeito:** o erro é para o lado seguro, porque a ferramenta pede um bloco a mais e nunca dá por provado o que não foi.
  - **Ajuste:** pular os nós de JSDoc, com um caso, ou corrigir a frase do cabeçalho.

Arquivos:
- `tools/processo/alternativas.ts`
- `tools/processo/mutacoes.test.ts`
- `tasks/correcoes/2026-12-22-mutacoes-alternativas.md`
- Sonda: `/tmp/claude-1000/s/939918644661/scratchpad/test-engineer-r3/sonda.ts`
