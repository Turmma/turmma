# Correção — o `--faltando` não vê a comparação no corpo de uma arrow nem o `REFERENCES` da migration

**Origem:** `TODO.md`, item (F6d, retro, M1), na seção "Da retrospectiva da F6d (correcao-e-atencao, 04/12/2026)"; `tasks/prd-correcao-e-atencao/retro.md`, causa 3 e confirmação M1.
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`
<!-- Os dois primeiros vieram no PEDIDO do Orquestrador (a correção mexe em `tools/processo/`). Os dois últimos são os que `portao-local.ts revisores` pediu pelo que o diff cita (o teste copia a FK de uma migration, com escola e aluno no texto); a correção não toca banco nem dado de pessoa: lê só texto de código de processo. -->

## Sintoma

Duas linhas novas da F6d escaparam do `node tools/processo/mutacoes.ts --faltando` e só caíram no `test-engineer`, com uma rodada cada:

1. (1.0, 2ª rodada) a FK `gabarito_corrigido_artefato_do_ano_da_escola_fk` da `0073_gabarito_corrigido.sql` não tinha caso de outro ano da mesma escola, e o mutante sem o `ano_letivo_id` sobrevivia: na `.sql` a ferramenta lê `CHECK (`, `TRIGGER` e `WHEN (`, e não `REFERENCES`.
2. (9.0, 1ª rodada) o `correcao.questao === indice + 1` dentro do `findLast((correcao) => …)` de `ConteudoDoArtefato.tsx` não tinha bloco: o `return-cmp` olha o `return`, e não o corpo de uma arrow sem chaves.

## Fora desta correção

Nada: a árvore estava limpa.

## Causa

A lista de operadores do `--faltando` (`tools/processo/mutacoes.ts`) só tinha as formas que as retros anteriores tinham visto. A comparação só era condição depois de um `return` (`return-cmp`, M2 da retro da F6b), e a arrow sem chaves devolve sem ele. A lista da migration `.sql` tinha `CHECK (`, `TRIGGER` e `WHEN (`, e a FK composta, que é onde o escopo de escola e de ano se prende no banco, ficava de fora. As duas linhas que escaparam são da F6d (1.0 e 9.0).

## Teste que reproduz

`tools/processo/mutacoes.test.ts`, vermelho antes da correção (18 casos caindo, 451 passando, dos 469 de então; a conta é de antes dos casos que entraram depois, para matar mutantes e pela ordem da 1ª rodada):

- "a arrow sem chaves cujo corpo é comparação (M1 da retro da F6d, a)", com o `correcoes.findLast((correcao) => correcao.questao === indice + 1)` da 9.0;
- no descritivo da migration `.sql`, "a FK composta com o ano da 0073 (1.0 da F6d)" (a `gabarito_corrigido_artefato_do_ano_da_escola_fk`), o `references` em minúsculas e "a FK da 0073 sem bloco é listada pela linha".

## Correção

- `tools/processo/mutacoes.ts`: operador novo `arrow-cmp`, ao lado do `return-cmp`: a arrow cujo corpo, sem chaves, tem `<`, `<=`, `>`, `>=`, `===` ou `!==` entre espaços. O corpo acaba na vírgula, no ponto e vírgula ou no fecho que não abriu nele, para o `.filter((x) => x.ativo).length > 0` e o atributo de JSX ao lado não entrarem; o que está entre chaves (corpo com chaves, objeto, atributo de JSX) fica de fora. Como no `return-cmp`, a comparação entre parênteses ou no argumento de uma chamada do corpo também é listada.
- Na migration `.sql`, `REFERENCES` entra nos operadores, em qualquer caixa. Toda linha de FK passa a pedir bloco ou motivo.
- Limite escrito no comentário: o corpo que continua na linha de baixo do `=>` não é visto. Um caso o fixa, e ele está no `TODO.md` para a retro.
- Depois da 1ª rodada (só recomendações): o `return-cmp` monta a expressão a partir de `COMPARACAO_ENTRE_ESPACOS`; um comentário diz o papel dos dois contadores de `corpoDaArrow`; um caso fixa que a linha com `return` e arrow sai como um item só, com as duas condições.
- `.claude/skills/executar-task/SKILL.md`: a frase do que o `--faltando` lê ganha as duas formas.
- `TODO.md`: o item marcado feito.

## Mutações

--faltando: 9 linhas (32 blocos, 0 motivos)

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › menor é achada
falha: expect(condicoesDaLinha(linha)).toContain('arrow-cmp')
-const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=?|>=?|===|!==)\s/
+const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=|>=?|===|!==)\s/
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › menor ou igual é achada
falha: expect(condicoesDaLinha(linha)).toContain('arrow-cmp')
-const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=?|>=?|===|!==)\s/
+const COMPARACAO_ENTRE_ESPACOS = /\s(?:<|>=?|===|!==)\s/
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › maior é achada
falha: expect(condicoesDaLinha(linha)).toContain('arrow-cmp')
-const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=?|>=?|===|!==)\s/
+const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=?|>=|===|!==)\s/
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › maior ou igual é achada
falha: expect(condicoesDaLinha(linha)).toContain('arrow-cmp')
-const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=?|>=?|===|!==)\s/
+const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=?|>|===|!==)\s/
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o findLast da 9.0 da F6d é achada
falha: expect(condicoesDaLinha(linha)).toContain('arrow-cmp')
-const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=?|>=?|===|!==)\s/
+const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=?|>=?|!==)\s/
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › diferente estrito é achada
falha: expect(condicoesDaLinha(linha)).toContain('arrow-cmp')
-const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=?|>=?|===|!==)\s/
+const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=?|>=?|===)\s/
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o genérico seguido de espaço não é
falha: expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
-const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=?|>=?|===|!==)\s/
+const COMPARACAO_ENTRE_ESPACOS = /(?:<=?|>=?|===|!==)\s/
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o JSX no corpo não é
falha: expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
-const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=?|>=?|===|!==)\s/
+const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=?|>=?|===|!==)/
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a comparação entre parênteses é achada
falha: expect(condicoesDaLinha(linha)).toContain('arrow-cmp')
-if (abertos === 0 && ',;)]}'.includes(c)) break
+if (',;)]}'.includes(c)) break
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a comparação no argumento seguinte
falha: expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
-if (abertos === 0 && ',;)]}'.includes(c)) break
+if (abertos === 0 && ';)]}'.includes(c)) break
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a comparação depois do ponto e vírgula
falha: expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
-if (abertos === 0 && ',;)]}'.includes(c)) break
+if (abertos === 0 && ',)]}'.includes(c)) break
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a comparação depois do fecho da cham
falha: expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
-if (abertos === 0 && ',;)]}'.includes(c)) break
+if (abertos === 0 && ',;]}'.includes(c)) break
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a comparação depois do fecho do índi
falha: expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
-if (abertos === 0 && ',;)]}'.includes(c)) break
+if (abertos === 0 && ',;)}'.includes(c)) break
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o atributo de JSX depois da arrow
falha: expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
-if (abertos === 0 && ',;)]}'.includes(c)) break
+if (abertos === 0 && ',;)]'.includes(c)) break
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a comparação depois de uma vírgula d
falha: expect(condicoesDaLinha(linha)).toContain('arrow-cmp')
-if ('([{'.includes(c)) abertos += 1
+if ('[{'.includes(c)) abertos += 1
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o índice no corpo antes de comparar
falha: expect(condicoesDaLinha(linha)).toContain('arrow-cmp')
-if ('([{'.includes(c)) abertos += 1
+if ('({'.includes(c)) abertos += 1
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a comparação depois de um objeto no
falha: expect(condicoesDaLinha(linha)).toContain('arrow-cmp')
-if ('([{'.includes(c)) abertos += 1
+if ('(['.includes(c)) abertos += 1
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o fecho depois de uma chamada no corpo
falha: expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
-else if (')]}'.includes(c)) abertos -= 1
+else if (']}'.includes(c)) abertos -= 1
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o fecho depois de um índice no corpo
falha: expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
-else if (')]}'.includes(c)) abertos -= 1
+else if (')}'.includes(c)) abertos -= 1
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o argumento depois de um objeto no
falha: expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
-else if (')]}'.includes(c)) abertos -= 1
+else if (')]'.includes(c)) abertos -= 1
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o atributo de JSX do elemento
falha: expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
     else if (')]}'.includes(c)) abertos -= 1
-    chaves += saldoDeChaves(c)
     if (chaves === 0) corpo += c
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o atributo de JSX do elemento
falha: expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
-if (chaves === 0) corpo += c
+corpo += c
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a comparação depois do fecho da cham
falha: expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
-return [...codigo.matchAll(/=>/g)].some((arrow) => COMPARACAO_ENTRE_ESPACOS.test(corpoDaArrow(codigo.slice(arrow.index + 2))))
+return [...codigo.matchAll(/=>/g)].some((arrow) => COMPARACAO_ENTRE_ESPACOS.test(codigo.slice(arrow.index + 2)))
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a segunda arrow da linha
falha: expect(condicoesDaLinha(linha)).toContain('arrow-cmp')
-return [...codigo.matchAll(/=>/g)].some((arrow) => COMPARACAO_ENTRE_ESPACOS.test(corpoDaArrow(codigo.slice(arrow.index + 2))))
+return [...codigo.matchAll(/=>/g)].slice(0, 1).some((arrow) => COMPARACAO_ENTRE_ESPACOS.test(corpoDaArrow(codigo.slice(arrow.index + 2))))
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a comparação sem arrow não é
falha: expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
-return [...codigo.matchAll(/=>/g)].some((arrow) => COMPARACAO_ENTRE_ESPACOS.test(corpoDaArrow(codigo.slice(arrow.index + 2))))
+return [...codigo.matchAll(/=>/g)].every((arrow) => COMPARACAO_ENTRE_ESPACOS.test(corpoDaArrow(codigo.slice(arrow.index + 2))))
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › comparação sem return não é
falha: expect(condicoesDaLinha(linha)).not.toContain('return-cmp')
-const COMPARACAO_NO_RETURN = new RegExp(`\\breturn\\b[^;]*${COMPARACAO_ENTRE_ESPACOS.source}`)
+const COMPARACAO_NO_RETURN = new RegExp(`${COMPARACAO_ENTRE_ESPACOS.source}`)
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a anisotropia da 14.0 é achada
falha: expect(condicoesDaLinha(linha)).toContain('return-cmp')
-const COMPARACAO_NO_RETURN = new RegExp(`\\breturn\\b[^;]*${COMPARACAO_ENTRE_ESPACOS.source}`)
+const COMPARACAO_NO_RETURN = new RegExp(`\\breturn\\b${COMPARACAO_ENTRE_ESPACOS.source}`)
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a linha da 9.0 sem bloco é listada
falha: toEqual([['arrow-cmp']])
-{ nome: 'arrow-cmp', acha: arrowComComparacao },
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a FK composta com o ano da 0073
falha: expect(condicoesDaLinha(linha, MIGRATION)).toContain(condicao)
-{ nome: 'REFERENCES', acha: /\bREFERENCES\b/i },
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o references em minúsculas
falha: expect(condicoesDaLinha(linha, MIGRATION)).toContain(condicao)
-{ nome: 'REFERENCES', acha: /\bREFERENCES\b/i },
+{ nome: 'REFERENCES', acha: /\bREFERENCES\b/ },
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a coluna preferences não é
falha: expect(condicoesDaLinha(linha, MIGRATION)).toEqual([])
-{ nome: 'REFERENCES', acha: /\bREFERENCES\b/i },
+{ nome: 'REFERENCES', acha: /REFERENCES\b/i },
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a coluna que só começa por references
falha: expect(condicoesDaLinha(linha, MIGRATION)).toEqual([])
-{ nome: 'REFERENCES', acha: /\bREFERENCES\b/i },
+{ nome: 'REFERENCES', acha: /\bREFERENCES/i },
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | "O operador `REFERENCES` vai fazer toda FK nova pedir bloco ou motivo. Isso é bom para a regra 10, porque o escopo composto de escola e ano se prende no banco por FK. Vale o `tenancy-guardian` confirmar que a FK composta com `escola_id` passa a ser exigida em teste de isolamento e não vira só motivo escrito." | Recusada: não pede mudança em arquivo da correção, e exigir teste no lugar de motivo mudaria o comportamento do `--faltando`, que aceita bloco ou motivo em toda linha listada. O `tenancy-guardian` aprovou as duas rodadas sem recomendação. |
| privacy-guardian (1ª) | "Nos arquivos da tarefa, o comentário HTML diz que a correção \"não toca banco nem dado de pessoa\". Está correto e pode ficar como registro para a retro." | Nada a aplicar: confirma o que está escrito, e o comentário fica no documento. |
| revisor-geral (2ª) | "O caso \"o corpo que continua na linha de baixo do =>, que é o limite\" (`tools/processo/mutacoes.test.ts:2651`) usa uma linha sem `=>`, então nenhuma mutação do `arrow-cmp` o deixaria vermelho. Ele serve de registro do limite, não de prova, e o nome poderia dizer isso." | Destino: a linha do limite no `TODO.md` ("O `arrow-cmp` não vê o corpo que continua na linha de baixo do `=>`", retro); quem a atender toca este caso. O nome de hoje já termina em "que é o limite". |
| test-engineer (2ª) | "O caso do limite (`tools/processo/mutacoes.test.ts:2651`) passaria com qualquer implementação, porque a linha não tem `=>`. Ele registra o limite, mas não o prova. Se a retro decidir ler o corpo na linha seguinte, esse caso deve virar positivo e deixar de ser \"não é\"." | Destino: a mesma linha do limite no `TODO.md` (retro); se ela mandar ler a linha seguinte, o caso vira positivo. |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 13:28:24 | 2026-12-04 13:28:38 | `privacy-guardian` | 1 | APROVADO | a8597a7a4ae59eb3b |
| 2026-12-04 13:28:22 | 2026-12-04 13:28:51 | `revisor-geral` | 1 | APROVADO | a0fc44be7e29096cf |
| 2026-12-04 13:28:23 | 2026-12-04 13:29:04 | `tenancy-guardian` | 1 | APROVADO | a65e8365ec603fecb |
| 2026-12-04 13:28:20 | 2026-12-04 13:30:31 | `test-engineer` | 1 | APROVADO | abfb09cd1668aba75 |
| 2026-12-04 13:39:52 | 2026-12-04 13:40:00 | `tenancy-guardian` | 2 | APROVADO | a6505433fe17381a8 |
| 2026-12-04 13:39:55 | 2026-12-04 13:40:10 | `privacy-guardian` | 2 | APROVADO | a62d368d2041d7112 |
| 2026-12-04 13:39:50 | 2026-12-04 13:40:12 | `revisor-geral` | 2 | APROVADO | ac6e5a2aca0e26554 |
| 2026-12-04 13:39:37 | 2026-12-04 13:40:31 | `test-engineer` | 2 | APROVADO | a7a9cc267b30dfa60 |
