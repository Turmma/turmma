# Achados das revisões — `tasks/correcoes/2026-12-04-faltando-arrow-e-references.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 13:28:38 · `tasks/correcoes/2026-12-04-faltando-arrow-e-references.md`

VEREDITO: APROVADO

A mudança só ensina a ferramenta de processo `--faltando` a reconhecer duas formas de código. Nenhuma passa por dado pessoal, banco, API, log, storage ou IA.

Campos pessoais tocados: nenhum. Não há migration, schema, DTO nem endpoint no diff. A ferramenta continua lendo linhas de código do diff e imprimindo `arquivo:linha` e condição, como já fazia.

Fora da tabela de dados do docs/lgpd.md: nada. Nenhum campo novo foi criado.

Autorização por objeto: não se aplica. Não há rota nem consulta nova.

Logs: limpos. O `tools/processo/mutacoes.ts` ganhou `COMPARACAO_ENTRE_ESPACOS`, `corpoDaArrow`, `arrowComComparacao` e o operador `REFERENCES` da migration. São funções puras sobre texto de código, sem saída nova.

Auditoria: não se aplica. Nenhuma das ações que a regra 20, item 10, manda auditar foi tocada.

Envio externo: nenhum.

Seed/fixture: sintético. Os casos novos em `tools/processo/mutacoes.test.ts` (linhas 2609-2660, 2686-2687, 2703-2708 e 2731-2736) são trechos de código e de DDL:
- a FK `gabarito_corrigido_artefato_do_ano_da_escola_fk`;
- `escola_id uuid not null references escola(id)`;
- `correcoes.findLast((correcao) => …)`.

Não há nome, matrícula, resposta, nota nem conversa de aluno. "Escola" e "aluno" aparecem só como nome de tabela ou de coluna.

Pergunta de fechamento: não muda. A mudança não acrescenta nada que o sistema guarde sobre o aluno nem lugar para onde isso seja enviado. O arquivo do titular e o registro em `ExecucaoAgente` continuam como estavam.

Bloqueantes: nenhum.

Recomendações:
- O operador `REFERENCES` vai fazer toda FK nova pedir bloco ou motivo. Isso é bom para a regra 10, porque o escopo composto de escola e ano se prende no banco por FK. Vale o `tenancy-guardian` confirmar que a FK composta com `escola_id` passa a ser exigida em teste de isolamento e não vira só motivo escrito.
- Nos arquivos da tarefa, o comentário HTML diz que a correção "não toca banco nem dado de pessoa". Está correto e pode ficar como registro para a retro.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 13:28:51 · `tasks/correcoes/2026-12-04-faltando-arrow-e-references.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A tarefa é uma correção de ferramenta de processo e não toca nenhuma seção da Tech Spec. A correção faz exatamente o que pede o item (F6d, retro, M1) do `TODO.md`: o operador `arrow-cmp` e o `REFERENCES` na migration `.sql`.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum
Recomendações:
- O padrão da comparação agora existe duas vezes em `tools/processo/mutacoes.ts`: na constante nova `COMPARACAO_ENTRE_ESPACOS` (linha 978) e escrito à mão dentro do `return-cmp` (linha 1016, `/\breturn\b[^;]*\s(?:<=?|>=?|===|!==)\s/`). O `return-cmp` deve montar a expressão a partir da constante. Assim, quem acrescentar um operador numa delas não deixa a outra para trás.
- Em `corpoDaArrow` (linhas 984-996), `abertos` já conta as chaves junto com os parênteses e os colchetes, e `chaves` conta as chaves de novo, só para decidir o que entra no corpo. O código funciona, e há casos de teste e blocos de mutação para cada contador. Um comentário de uma linha sobre o papel de cada contador tornaria a função mais fácil de ler.
- O limite conhecido está escrito no comentário: o corpo que continua na linha de baixo do `=>` não é visto. O `TODO.md` não traz esse limite. Ele merece uma linha na próxima retro, para não ser redescoberto por uma linha que escape.

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 13:30:31 · `tasks/correcoes/2026-12-04-faltando-arrow-e-references.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz, arrow:** a linha real da 9.0 da F6d (`correcoes.findLast((correcao) => correcao.questao === indice + 1)`) aparece como `arrow-cmp`.
- **Caminho feliz, SQL:** a FK real `gabarito_corrigido_artefato_do_ano_da_escola_fk` da `0073` aparece como `REFERENCES`.
- **Borda, operadores:** cada um dos seis (`<`, `<=`, `>`, `>=`, `===`, `!==`) é achado sozinho.
- **Borda, onde o corpo acaba:** na vírgula, no ponto e vírgula e no fecho que não abriu no corpo, como em `.filter(...).length > 0`, `[...]`, o argumento seguinte e o atributo de JSX ao lado.
- **Borda, o que fica dentro do corpo:** parênteses, chamada, índice e objeto. A arrow aninhada e a segunda arrow da linha também.
- **Falsos positivos da arrow:** genérico, genérico seguido de espaço, JSX, corpo com chaves, tipo de função, comparação só no texto, comparação no comentário, comparação sem espaço, comparação sem arrow, comparação antes do `=>`.
- **Borda do SQL:** `references` em minúsculas na coluna. Não podem disparar: comentário, texto entre aspas, coluna chamada `"references"`, `REFERENCING` do gatilho, `preferences`, `references_antigas`.
- **Fluxo completo:** a linha sem bloco aparece no `linhasSemBloco`, e o bloco que a cita a tira, nos dois casos (9.0 e 0073).
- **Fora de alcance:** permissão, isolamento, concorrência e IA. É ferramenta de processo que só lê texto, sem banco, sem dado de pessoa e sem provedor.

**Cobertos:** todos os cenários acima, em `tools/processo/mutacoes.test.ts`, linhas 2609 a 2661 (arrow) e 2686 a 2736 (SQL). Os três testes citados em "Teste que reproduz" existem com esses nomes.
- `npx vitest run tools/processo/mutacoes.test.ts` passou: 476 testes.
- `npx vitest run tools/processo` passou: 27 arquivos, 1938 testes.
- `node tools/processo/mutacoes.ts --faltando` sobre o documento não deixou nenhuma linha sem bloco.

Conferi os 30 blocos da seção "Mutações" contra o `git diff` de `tools/processo/mutacoes.ts`. Toda linha nova com condição tem bloco, e cada bloco cai pela asserção certa:
- **Regex da comparação:** cada operador tem um caso positivo, e os dois `\s` têm um caso negativo cada (genérico seguido de espaço, JSX).
- **Os sete caracteres de parada do corpo:** cada um tem um caso negativo próprio.
- **Abertura e fecho de `(`, `[`, `{`:** cada um tem caso positivo e negativo.
- **As linhas das chaves:** tanto `chaves += saldoDeChaves(c)` quanto `if (chaves === 0)` são pegas pelo atributo de JSX do elemento.
- **O `.some`:** um bloco tira o `corpoDaArrow`, outro corta a lista na primeira arrow (`.slice(0, 1)`), outro troca por `.every`.
- **O `\b` da `REFERENCES`:** um caso para cada lado, e outro para a caixa.

Nenhum `.skip`, nenhum mock e nenhum teste comentado.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `tasks/correcoes/2026-12-04-faltando-arrow-e-references.md:24`: a contagem do vermelho ("18 casos caindo, 451 passando") soma 469 testes, e a suíte hoje tem 476. Os 7 a mais devem ser os casos negativos que entraram depois, para matar mutantes. Vale registrar que a contagem é a de antes desses 7, ou atualizá-la.
2. O limite escrito no comentário (o corpo que continua na linha de baixo do `=>` não é visto) não tem teste que o fixe. Um caso que afirme que a linha `    x.questao === n`, sem `=>`, não sai como `arrow-cmp` deixaria o limite explícito para a próxima retro.
3. Uma linha como `return lista.some((x) => x > 1)` agora sai como `return-cmp` e também como `arrow-cmp`. Um teste que fixe se o `--faltando` pede um item ou dois nesse caso evitaria surpresa na próxima tarefa.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 13:40:12 · `tasks/correcoes/2026-12-04-faltando-arrow-e-references.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção de ferramenta de processo e não toca nenhuma seção da Tech Spec.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

As três recomendações da 1ª rodada foram feitas:
- **Constante duplicada:** o `return-cmp` agora monta `COMPARACAO_NO_RETURN` a partir de `COMPARACAO_ENTRE_ESPACOS` (`tools/processo/mutacoes.ts:980`). Duas mutações cobrem a parte nova da expressão, e os casos que elas citam existem: "comparação sem return não é" e "a anisotropia da 14.0 é achada".
- **Contadores de `corpoDaArrow`:** um comentário diz o papel de cada um (`mutacoes.ts:987`).
- **Limite do corpo na linha de baixo:** está no `TODO.md`, com um caso em `mutacoes.test.ts` que o fixa.

O caso do `return` com arrow também entrou: ele fixa que a linha sai como um item só, com `['return-cmp', 'arrow-cmp']`. As recomendações do `test-engineer` (contagem do vermelho e o mesmo item só) também foram feitas. O `--faltando` sobre o documento não deixa nenhuma linha sem bloco.

Recomendações:
- O caso "o corpo que continua na linha de baixo do =>, que é o limite" (`tools/processo/mutacoes.test.ts:2651`) usa uma linha sem `=>`, então nenhuma mutação do `arrow-cmp` o deixaria vermelho. Ele serve de registro do limite, não de prova, e o nome poderia dizer isso.

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 13:40:31 · `tasks/correcoes/2026-12-04-faltando-arrow-e-references.md`

VEREDITO: APROVADO

**Cenários exigidos** (os da 1ª rodada valem, porque o comportamento não mudou). O que a 2ª rodada acrescenta:
- O `return-cmp` passa a montar a expressão a partir de `COMPARACAO_ENTRE_ESPACOS` e precisa achar o que achava antes. Também não pode passar a achar comparação sem `return`.
- O limite do corpo que continua na linha de baixo do `=>` fica fixado por um caso.
- A linha que tem `return` e uma arrow que compara sai como um item só, com as duas condições.

**Cobertos:**
- **`COMPARACAO_NO_RETURN`:** a linha é nova e tem dois blocos na seção "Mutações". Os dois caem pela asserção certa:
  - Tirar o `\breturn\b[^;]*` faz cair "comparação sem return não é" (`tools/processo/mutacoes.test.ts:2549`, `const ok = a <= b`).
  - Tirar o `[^;]*` faz cair "a anisotropia da 14.0 é achada" (`tools/processo/mutacoes.test.ts:2532`).
  - Os outros casos do `describe` do `return-cmp` (linhas 2530 a 2561) seguem cobrindo cada operador e os falsos positivos (texto, modelo de texto, comparação antes do `return`, sem espaço).
- **O limite:** o caso "o corpo que continua na linha de baixo do =>, que é o limite" está em `tools/processo/mutacoes.test.ts:2651`. O mesmo limite está no `TODO.md` para a retro.
- **Um item com duas condições:** `tools/processo/mutacoes.test.ts:2663`. O `toEqual` é exato, com `condicoes: ['return-cmp', 'arrow-cmp']`. Fixa um item só, as duas condições e a ordem delas.
- **Recomendações da 1ª rodada:** as três foram atendidas.
  - A contagem do vermelho agora diz de quando é: 469, antes dos casos novos.
  - O caso que fixa o limite entrou.
  - O caso do `return` com arrow entrou.
- **O que rodei:**
  - `npx vitest run tools/processo/mutacoes.test.ts`: 478 testes passam.
  - `node tools/processo/mutacoes.ts --faltando` sobre o documento: nenhuma linha nova com condição fica sem bloco. Foram 32 blocos para 9 linhas, como o documento declara.
- **Mudanças que não pedem bloco:** a linha alterada do `return-cmp` (o corpo da arrow não compara) e o comentário em `corpoDaArrow` não têm condição. O `--faltando` confirma.
- Não há `.skip`, teste comentado, mock nem chamada a provedor.

**Bloqueantes:** nenhum.

**Recomendações:**
- O caso do limite (`tools/processo/mutacoes.test.ts:2651`) passaria com qualquer implementação, porque a linha não tem `=>`. Ele registra o limite, mas não o prova. Se a retro decidir ler o corpo na linha seguinte, esse caso deve virar positivo e deixar de ser "não é".
