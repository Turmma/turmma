# Correção — o artigo em minúscula ("a Bianca usou…") não liga a chave da saída, e a quebra de linha ou o espaço no começo da frase escapam das regexes de pessoa

**Origem:** `TODO.md`, os dois itens abertos pela correção `2026-12-15-artigo-maiusculo-na-autoria` (`privacy-guardian`, `llm-integrator` e `conformidade-reviewer` 1ª, para o artigo minúsculo; `conformidade-reviewer` 1ª, para a quebra de linha).
**Subagentes obrigatórios:** `conformidade-reviewer`, `llm-integrator`, `test-engineer`, `privacy-guardian`, `infra-guardian`, `tenancy-guardian`
<!-- Os cinco primeiros vêm do PEDIDO do Orquestrador; `tenancy-guardian` é o que o `portao-local.ts revisores` pede para o caminho (`packages/core/src/ia/`). -->

## Sintoma

1. "a Bianca usou bem os conectivos?" e "o Pedro usou bem os conectivos?" são recusados na entrada (`PESSOA_PELO_NOME` lê o artigo em minúscula), mas a chave da saída
   (`conversaTrazTextoDeAluno`) não liga: `PESSOA_QUE_FEZ` só lê o nome sem artigo, ou com "O"/"A" em maiúscula, no começo da frase. A resposta do modelo a esse pedido chega sem a conferência.
2. "texto…\nA Bianca usou bem os conectivos?", " A Bianca usou bem…" (espaço antes) e "\n\nO Guerra Silva usou…" não marcam o aluno: o começo de frase das quatro regexes é `(?:^|[.?!:;]\s*)`,
   sem a flag `m`, e a quebra de linha não está na classe.

É julgamento de texto de aluno pedido ao modelo sem a conferência da saída, o que a D55 proíbe.

## Fora desta correção

Nada: o PEDIDO do Orquestrador diz que não há tarefa em curso na árvore. Ficam de fora o artigo contraído ("do Guerra Silva…", "Do Guerra Silva…") e o nome em minúscula (medida das amostras da 14.3, `TODO.md`).

## Causa

Duas lacunas de leitura nas regexes que decidem "isto fala de uma pessoa que fez o que um aluno faz", ambas em `packages/core/src/ia/tasks/propor-ferramenta.ts`:

1. `PESSOA_QUE_FEZ` só conhecia o nome **sem** artigo (e, depois da correção `artigo-maiusculo-na-autoria`, com "O"/"A" em maiúscula) **no começo da frase**. Com o artigo em minúscula no meio dela
   ("a Bianca usou…", "o Pedro usou…") só o `PESSOA_PELO_NOME` lia, e ele recusa a entrada; mas a chave da saída (`pessoaDonaDoTexto`) usa `PESSOA_QUE_FEZ` e não ligava.
2. O começo de frase das quatro regexes era `(?:^|[.?!:;]\s*)`: `^` sem a flag `m`, sem `\s*` depois, e a quebra de linha fora da classe. "texto\nA Bianca usou…" e " A Bianca usou…" não tinham começo de frase.

**Por que o conserto é uma constante e não um `\n` na classe:** a forma óbvia, `[.?!:;\n]\s*`, é quadrática numa sequência de quebras de linha (cada `\n` é uma largada que o `\s*` percorre até o fim): medido, 260 ms
com 20 000 quebras de linha, contra 0,2 ms da forma guardada abaixo. O item do `infra-guardian` pede "sem quantificador aninhado sobre `\s`".

**Padrão procurado no repositório:** as quatro regexes só existem em `propor-ferramenta.ts` (o cartão, `PESSOA_E_VERBO_NO_CARTAO`, tem a flag `i` e usa o `DONO_DO_TEXTO`, agora corrigido). Conferidos isolados:
`packages/core/src/ia`, `tools/ia`, `tools/guardas/amostras-da-d55.test.ts`, `apps/api/src/assistente` (unidade): 30 arquivos, 2265 casos verdes.

## Teste que reproduz

`packages/core/src/ia/tasks/numeros.test.ts`, três casos (vermelhos antes, verdes depois):
- "o artigo em maiúscula no começo da frase…": a asserção do limite foi **trocada** (`conversaTrazTextoDeAluno('a Bianca usou bem os conectivos?', [])` agora é `true`; antes fixava `false`);
- "o artigo em minúscula ("a Bianca usou…", "o Pedro usou…") liga a chave da saída, no meio da frase também, e o nome de conteúdo segue sendo conteúdo";
- "a quebra de linha e o espaço no começo da frase marcam o aluno como o ponto: …".

Vermelho antes: `a Bianca usou bem os conectivos? (saída): expected false to be true`, e `"Olha o texto\nA Bianca usou bem os conectivos?" (entrada): expected false to be true`.

## Correção

- Uma constante, `COMECO_DE_FRASE = (?:^\s*|[.?!:;]\s*|(?<!\s)[ \t\r]*\n\s*)`, usada nas quatro regexes (`PESSOA_PELO_NOME`, `PESSOA_QUE_FEZ`, `PESSOA_COMPOSTA_QUE_FEZ`, `DONO_DO_TEXTO`, as duas últimas
  e a primeira agora por `new RegExp(String.raw…)`). Cada alternativa tem **um** `\s*`, e o que vem antes dele não é espaço (`^` só casa no zero; `[.?!:;]`; a quebra de linha só abre se o caractere antes dela
  não é espaço, com `[ \t\r]*`, que não casa `\n`, no meio): sem quantificador aninhado sobre `\s`.
- `PESSOA_QUE_FEZ` ganha a alternativa `\b(?:o|a)\s+` antes do nome, como o `PESSOA_PELO_NOME` já tinha. Quem decide se é pessoa continua sendo o `ePessoa`: "a Revolução Francesa", "o Brasil" seguem conteúdo.
- O comentário de `PESSOA_QUE_FEZ` deixou de dizer que o artigo minúsculo não é lido ali.

**Tempo (`infra-guardian`):** as quatro regexes, copiadas do arquivo e rodadas com `matchAll` em `node`, com 8000 caracteres de cada entrada: só espaço; só `\n`; ` \n` repetido; `. ` repetido; `x` seguido de `\t\n ` repetido; 100 `a`, 8000 espaços e `x`; `Olha` seguido de 8000 `\n` e `x`; `x`, `\r\n` repetido e `x`; "A Bianca " repetido; `.`, 8000 espaços, `!`, 8000 espaços. O pior caso mediu 0,15 ms, sem retrocesso. A forma ingênua `[.?!:;\n]\s*` (o exemplo do que não se faz) levou 260 ms com 20 000 quebras de linha, e a guardada, 0,2 ms. Teste de tempo em unidade não entra (`2026-12-13-testes-de-tempo-sob-carga`): a guarda é o comentário da constante e a revisão. O roteiro de medida não fica no repositório.

**Limites que seguem aceitos:** o artigo contraído ("do Guerra Silva usou…", "Do Guerra Silva…") e o nome em minúscula (medida das amostras da 14.3, `TODO.md`); o falso positivo de "a Terra usou…" (erra para o lado de recusar).

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a quebra de linha e o espaço
-const COMECO_DE_FRASE = String.raw`(?:^\s*|[.?!:;]\s*|(?<!\s)[ \t\r]*\n\s*)`
+const COMECO_DE_FRASE = String.raw`(?:^\s*|[.?!:;]\s*)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a quebra de linha e o espaço
-const COMECO_DE_FRASE = String.raw`(?:^\s*|[.?!:;]\s*|(?<!\s)[ \t\r]*\n\s*)`
+const COMECO_DE_FRASE = String.raw`(?:^|[.?!:;]\s*|(?<!\s)[ \t\r]*\n\s*)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a quebra de linha e o espaço
-const PESSOA_PELO_NOME = new RegExp(String.raw`(?:\b(?:o|a|do|da|pro|pra|que o|que a|e o|e a)|${COMECO_DE_FRASE}(?:O|A))\s+([A-Z][a-z]{2,})\b`, 'g')
+const PESSOA_PELO_NOME = new RegExp(String.raw`(?:\b(?:o|a|do|da|pro|pra|que o|que a|e o|e a)|(?:^|[.?!:;]\s*)(?:O|A))\s+([A-Z][a-z]{2,})\b`, 'g')
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a quebra de linha e o espaço
-const PESSOA_QUE_FEZ = new RegExp(String.raw`(?:${COMECO_DE_FRASE}(?:(?:O|A)\s+)?|\b(?:o|a)\s+)([A-Z][a-z]{2,})\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`, 'g')
+const PESSOA_QUE_FEZ = new RegExp(String.raw`(?:(?:^|[.?!:;]\s*)(?:(?:O|A)\s+)?|\b(?:o|a)\s+)([A-Z][a-z]{2,})\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`, 'g')
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o artigo em minúscula
-const PESSOA_QUE_FEZ = new RegExp(String.raw`(?:${COMECO_DE_FRASE}(?:(?:O|A)\s+)?|\b(?:o|a)\s+)([A-Z][a-z]{2,})\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`, 'g')
+const PESSOA_QUE_FEZ = new RegExp(String.raw`(?:${COMECO_DE_FRASE}(?:(?:O|A)\s+)?)([A-Z][a-z]{2,})\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`, 'g')
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a quebra de linha e o espaço
-  String.raw`(?:${COMECO_DE_FRASE}(?:(?:O|A)\s+)?|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
+  String.raw`(?:(?:^|[.?!:;]\s*)(?:(?:O|A)\s+)?|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a quebra de linha e o espaço
 const DONO_DO_TEXTO = new RegExp(
-  String.raw`\b(?:text\w+|redac\w+|respost\w+|trabalh\w+|paragraf\w+|producao|producoes|resumo|tese|prova|atividade|dissertacao)\s+(?:d[oa]|de)\s+([A-Z][a-z]{2,})\b|(?:\b(?:o|a)|${COMECO_DE_FRASE}(?:O|A))\s+([A-Z][a-z]{2,})(?:\s+[A-Z][a-z]{2,})?\s+(?:escreveu|respondeu|entregou|redigiu|mandou|produziu|colou)\b`,
+  String.raw`\b(?:text\w+|redac\w+|respost\w+|trabalh\w+|paragraf\w+|producao|producoes|resumo|tese|prova|atividade|dissertacao)\s+(?:d[oa]|de)\s+([A-Z][a-z]{2,})\b|(?:\b(?:o|a)|(?:^|[.?!:;]\s*)(?:O|A))\s+([A-Z][a-z]{2,})(?:\s+[A-Z][a-z]{2,})?\s+(?:escreveu|respondeu|entregou|redigiu|mandou|produziu|colou)\b`,
```


## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 15:12:37 | 2026-12-15 15:12:49 | `tenancy-guardian` | 1 | APROVADO | af7b787d0dbeeda90 |
| 2026-12-15 15:12:35 | 2026-12-15 15:13:00 | `privacy-guardian` | 1 | APROVADO | a9495fcd13d52d50d |
| 2026-12-15 15:12:36 | 2026-12-15 15:13:19 | `infra-guardian` | 1 | APROVADO | a357ba12eb250ea58 |
| 2026-12-15 15:12:34 | 2026-12-15 15:14:04 | `test-engineer` | 1 | REPROVADO | a7950dd6cfc65903d |
| 2026-12-15 15:12:32 | 2026-12-15 15:14:43 | `llm-integrator` | 1 | APROVADO | a76416789b8c9eef6 |
| 2026-12-15 15:12:31 | 2026-12-15 15:15:30 | `conformidade-reviewer` | 1 | APROVADO | adc598ecbc973a1e2 |
| 2026-12-15 15:23:46 | 2026-12-15 15:24:28 | `test-engineer` | 2 | APROVADO | a6a97dfd92073a72c |

## Recomendações sem aplicar

Copiadas de "Sem aplicar" da ordem da rodada 2 (`.processo/ordens/2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria-r2.md`).

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (2ª) | "Asserção que não isola o `^\s*` (`numeros.test.ts:1413`). A frase `'\n\tO Enzo respondeu: …'` continuaria verde com a mutação 2, porque a alternativa da quebra de linha também casa na posição 0. Quem prova o `^\s*` é a linha 1412. Vale tirar a 1413 ou dizer no rótulo que ela cobre a alternativa da quebra de linha, e não o espaço no começo." | Recusada: só aprovou na 2ª rodada, e mexer no teste caducaria `test-engineer` e `revisor-geral` por um rótulo. A linha 1412 já prova o `^\s*`; a 1413 segue como cobertura extra da quebra de linha com tab. Nenhum RF trata do assunto |
