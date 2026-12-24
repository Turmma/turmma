# Correção — a eliminação trava num nome comum, o homônimo não vê espaço repetido e a busca de titulares não casa NFC com NFD

**Origem:** `TODO.md`, "Da chat-e-ferramentas-professor, tarefa 7.0, fora dela", as três linhas PRIORIDADE deixadas pela correção
`2026-12-23-nome-nfc-nfd-na-eliminacao`.
**Subagentes obrigatórios:** `privacy-guardian`, `tenancy-guardian`, `test-engineer`, `revisor-geral`, `conformidade-reviewer`, `infra-guardian`
<!-- Os quatro primeiros vieram no PEDIDO do Orquestrador; os outros dois, do `portao-local.ts revisores`, pelos arquivos alterados. -->

## Sintoma

1. O titular "Nelson Silva" com o texto `Alunos:`, quebra de linha, `Elson Silva` num documento: a troca vira `\[nome removido]`, o `::jsonb`
   falha com `22P02` e o job da eliminação falha em toda tentativa. Igual para "Taline"/"Aline" depois de tabulação e "Ñato Lima" depois de
   quebra de linha com til solto.
2. "Ana  Souza" (espaço duplo) e "Ana Souza" não eram homônimos, e a troca casava os dois: a eliminação de um apagava o nome do outro.
3. Quem está cadastrado com o acento à parte (NFD) não era achado pela busca da coordenação, e sem ser achado não tem o pedido registrado.

## Fora desta correção

Nada.

## Causa

As três são do F3 (tarefas 11.0 e 15.0).

1. A troca procura o nome no `::text` do `jsonb`, onde a quebra de linha é barra e `n`. A fronteira `(?<!palavra)` aceitava começar nessa
   `n`, porque antes dela há uma barra.
2. `padraoDoNome` lê uma sequência de espaços do nome como `[[:space:]]+`, e o homônimo comparava o nome sem juntar espaços. Cada um tinha
   a sua regra de "mesmo nome".
3. `nomeComparavel` da busca era `lower(btrim())`, ponto a ponto.

**Mesmo padrão** (conferido por `grep` de `lower(`, `normalize(` e `[[:space:]]` em `apps/*/src` e `packages/*/src`): a comparação de nome
de pessoa no banco está só no homônimo e na busca, e as duas passam a usar `nomeComparavel`. Os `lower(nome)` de turma e disciplina não
são nome de pessoa. Os `normalize` de importação e de tela são comparação de cabeçalho ou filtro local, e já tiram o acento. O mesmo
padrão do item 2 alcançava o **espaço sem quebra** (U+00A0, U+2007, U+202F, U+FEFF), que o `\s` do JavaScript lê no nome e o
`[[:space:]]` do Postgres não casa, e o **espaço repetido na busca**: os dois entram aqui.

**Fica de fora** (linha nova no `TODO.md`): o nome partido por uma quebra de linha **dentro de um documento** (`jsonb`) não é casado; no
texto solto é. Já era assim, e esta correção não mudou o que casa nesse ponto.

## Teste que reproduz

`apps/worker/test/eliminar-titular.int.test.ts`: "a letra do escape do JSON não é lida como a primeira letra de …", "o nome que começa pela
letra de um escape não trava a eliminação…", "o homônimo é visto com o espaço …" e "o espaço sem quebra não esconde o nome…".
`apps/api/test/pedido-titular.int.test.ts`: "a busca acha o titular com …" e "as três letras do termo são contadas com o acento na letra…".

Antes da correção, 18 vermelhos e 74 verdes nos dois arquivos. Os casos de `\r`, `\b`, `\f` e da barra escrita antes de `n` entraram
depois, para as mutações.

## Correção

- **Escape do JSON** (`troca-de-nome.ts`, `trocaDoNome`): antes de casar, cada escape do `::text` (`\\`, `\n`, `\t`, `\r`, `\b`, `\f`) vira um
  caractere de controle, que o texto do JSON não tem cru; depois da troca, volta. A fronteira do nome é a mesma no texto e no documento.
  `padraoDoNome` deixa de ser exportado: a instrução do `update` e o teste usam `trocaDoNome`.
- **Comparação única** (`nome-comparavel.ts`): NFC, espaços seguidos como um, sem pontas e sem caixa. Usada pelo homônimo e pela busca;
  `ESPACO_DO_NOME` também pela expressão da troca.
- **Busca:** o termo vai para NFC antes da conta das três letras (`buscaDeTitularesSchema`).
- `techspec.md` e `cenarios.md` do F3.

**Por que não um lookbehind.** A primeira forma punha a condição das barras na fronteira. O Postgres refaz o lookbehind do começo do texto a
cada ocorrência, e o pior caso foi de 1,3 s para 2,1 a 3,3 s, acima do `statement_timeout` de 2 s. Com as marcas sobra um lookbehind só, um
a menos que no HEAD. `update` em `jsonb` de cerca de 4 MB, máquina com carga de 16:

| Caso | Antes | Agora |
|---|---|---|
| Nome uma vez por linha | 613 ms | 154 ms |
| Nome 90 vezes por linha | 1.336 ms | 709 ms |
| Só escapes, sem o nome | 316 ms | 68 ms |
| Uma linha grande (2.000 ocorrências) | 602 ms | 12 ms |
| Nome de 200 caracteres que não aparece | 1.121 a 1.273 ms | 55 a 70 ms |

O pior caso ainda passa de 2 s com nome muito longo e repetido por linha (`infra-guardian`, 1ª): cerca de 200 letras, 12 a 19 vezes, de 3,7 a
4,1 s, como antes. Está no comentário de `ORCAMENTO_DA_FAIXA_EM_BYTES` e no `TODO.md`.

## Mutações

--faltando: 0 linhas (25 blocos, 0 motivos)

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome que começa pela letra de um escape é trocado quando é ele mesmo
-  ['\\\\', '\u0001'],
+  
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a letra do escape do JSON não é lida como a primeira letra de Nelson Silva
-  ['\\n', '\u0002'],
+  
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a letra do escape do JSON não é lida como a primeira letra de Taline Rocha
-  ['\\t', '\u0003'],
+  
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a letra do escape do JSON não é lida como a primeira letra de Rita Lopes
-  ['\\r', '\u0004'],
+  
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a letra do escape do JSON não é lida como a primeira letra de Bruno Dias
-  ['\\b', '\u0005'],
+  
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a letra do escape do JSON não é lida como a primeira letra de Fabio Reis
-  ['\\f', '\u0006'],
+  
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › nome com aspas, barra invertida
-  const emJson = (): string => JSON.stringify(composto).slice(1, -1).replace(/\\[\\ntrbf]/g, (escape) => MARCA_DO_ESCAPE.get(escape) ?? escape)
+  const emJson = (): string => JSON.stringify(composto).slice(1, -1)
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome que começa pela letra de um escape não trava a eliminação
-  return { casa: sql`${lido} ~ ${padrao}`, trocado }
+  return { casa: sql`${campo}::text ~ ${padrao}`, trocado }
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a letra do escape do JSON não é lida como a primeira letra de Nelson Silva
-  const lido = tipo === 'jsonb' ? ESCAPES_DO_JSON.reduce((texto, [escape, marca]) => sql`replace(${texto}, ${escape}, ${marca})`, sql`${campo}::text`) : campo
+  const lido = tipo === 'nunca' ? ESCAPES_DO_JSON.reduce((texto, [escape, marca]) => sql`replace(${texto}, ${escape}, ${marca})`, sql`${campo}::text`) : campo
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome que começa pela letra de um escape é trocado quando é ele mesmo
-  const trocado = tipo === 'jsonb' ? sql`${ESCAPES_DO_JSON.reduce((texto, [escape, marca]) => sql`replace(${texto}, ${marca}, ${escape})`, semNome)}::jsonb` : semNome
+  const trocado = tipo === 'jsonb' ? sql`${ESCAPES_DO_JSON.reduce((texto, [escape, marca]) => texto, semNome)}::jsonb` : semNome
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o espaço sem quebra não esconde o nome
-      corpo += `${ESPACO_DO_NOME}+`
+      corpo += `[[:space:]]+`
```

```mutacao
arquivo: packages/core/src/titular/nome-comparavel.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o espaço sem quebra não esconde o nome
-export const ESPACO_DO_NOME = '[[:space:]\u00a0\u2007\u202f\ufeff]'
+export const ESPACO_DO_NOME = '[[:space:]]'
```

```mutacao
arquivo: packages/core/src/titular/nome-comparavel.ts
teste: apps/api/test/pedido-titular.int.test.ts › a busca acha o titular com cadastro com o acento à parte
-export const nomeComparavel = (nome: SQL | AnyColumn): SQL<string> => sql<string>`lower(btrim(regexp_replace(normalize(${nome}, NFC), ${`${ESPACO_DO_NOME}+`}, ' ', 'g')))`
+export const nomeComparavel = (nome: SQL | AnyColumn): SQL<string> => sql<string>`lower(btrim(regexp_replace(${nome}, ${`${ESPACO_DO_NOME}+`}, ' ', 'g')))`
```

```mutacao
arquivo: packages/core/src/titular/nome-comparavel.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o homônimo é visto com o espaço repetido no titular
-export const nomeComparavel = (nome: SQL | AnyColumn): SQL<string> => sql<string>`lower(btrim(regexp_replace(normalize(${nome}, NFC), ${`${ESPACO_DO_NOME}+`}, ' ', 'g')))`
+export const nomeComparavel = (nome: SQL | AnyColumn): SQL<string> => sql<string>`lower(btrim(regexp_replace(normalize(${nome}, NFC), ${'nunca'}, ' ', 'g')))`
```

```mutacao
arquivo: packages/core/src/titular/nome-comparavel.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o homônimo ativo, ou o mesmo nome livre na lista
-export const nomeComparavel = (nome: SQL | AnyColumn): SQL<string> => sql<string>`lower(btrim(regexp_replace(normalize(${nome}, NFC), ${`${ESPACO_DO_NOME}+`}, ' ', 'g')))`
+export const nomeComparavel = (nome: SQL | AnyColumn): SQL<string> => sql<string>`lower((regexp_replace(normalize(${nome}, NFC), ${`${ESPACO_DO_NOME}+`}, ' ', 'g')))`
```

```mutacao
arquivo: packages/core/src/titular/nome-comparavel.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o homônimo ativo, ou o mesmo nome livre na lista
-export const nomeComparavel = (nome: SQL | AnyColumn): SQL<string> => sql<string>`lower(btrim(regexp_replace(normalize(${nome}, NFC), ${`${ESPACO_DO_NOME}+`}, ' ', 'g')))`
+export const nomeComparavel = (nome: SQL | AnyColumn): SQL<string> => sql<string>`(btrim(regexp_replace(normalize(${nome}, NFC), ${`${ESPACO_DO_NOME}+`}, ' ', 'g')))`
```

```mutacao
arquivo: packages/core/src/titular/homonimo.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o homônimo é visto com o espaço repetido no titular
-          and ${nomeComparavel(sql`u.nome`)} = ${nomeComparavel(sql`t.nome`)}
+          and lower(btrim(u.nome)) = lower(btrim(t.nome))
```

```mutacao
arquivo: packages/core/src/titular/homonimo.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o homônimo é visto com o espaço repetido no titular
-        join lista_nome l on l.escola_id = t.escola_id and l.estado = 'livre' and ${nomeComparavel(sql`l.nome`)} = ${nomeComparavel(sql`t.nome`)}
+        join lista_nome l on l.escola_id = t.escola_id and l.estado = 'livre' and lower(btrim(l.nome)) = lower(btrim(t.nome))
```

```mutacao
arquivo: apps/api/src/privacidade/titulares.repository.ts
teste: apps/api/test/pedido-titular.int.test.ts › a busca acha o titular com espaço repetido no termo
-    const procurado = nomeComparavel(sql`${termo}::text`)
+    const procurado = sql`${termo.toLowerCase()}::text`
```

```mutacao
arquivo: apps/api/src/privacidade/titulares.repository.ts
teste: apps/api/test/pedido-titular.int.test.ts › a busca acha o titular com cadastro com o acento à parte
-      .where(and(eq(usuario.escolaId, escolaId), inArray(usuario.papel, [...PAPEIS_QUE_PODEM_SER_TITULAR]), sql`position(${procurado} in ${nomeComparavel(usuario.nome)}) > 0`))
+      .where(and(eq(usuario.escolaId, escolaId), inArray(usuario.papel, [...PAPEIS_QUE_PODEM_SER_TITULAR]), sql`position(${procurado} in lower(${usuario.nome})) > 0`))
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/api/test/pedido-titular.int.test.ts › as três letras do termo são contadas com o acento na letra
-export const buscaDeTitularesSchema = z.strictObject({ termo: z.string().trim().normalize('NFC').min(MINIMO_DE_LETRAS_DO_TERMO).max(MAXIMO_DO_NOME_DO_TITULAR) })
+export const buscaDeTitularesSchema = z.strictObject({ termo: z.string().trim().min(MINIMO_DE_LETRAS_DO_TERMO).max(MAXIMO_DO_NOME_DO_TITULAR) })
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › nome com aspas, barra invertida
-  const alvo = (tipo === 'jsonb' ? emJson() : composto).replace(/\s+/gu, ' ')
+  const alvo = (tipo === 'nunca' ? emJson() : composto).replace(/\s+/gu, ' ')
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a chave do documento que é o nome fica
-  return `${ANTES_DO_NOME}${corpo}${tipo === 'jsonb' ? DEPOIS_DO_NOME_EM_JSON : DEPOIS_DO_NOME_EM_TEXTO}`
+  return `${ANTES_DO_NOME}${corpo}${tipo === 'nunca' ? DEPOIS_DO_NOME_EM_JSON : DEPOIS_DO_NOME_EM_TEXTO}`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome sai de cada coluna de texto livre
-      where escola_id = ${escolaId} and id = any(${lista}::uuid[]) and ${casa}
+      where escola_id = ${escolaId} and id = any(${lista}::uuid[]) and true
```

```mutacao
arquivo: packages/core/src/titular/nome-comparavel.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o homônimo é visto com o espaço repetido depois da segunda palavra
-export const nomeComparavel = (nome: SQL | AnyColumn): SQL<string> => sql<string>`lower(btrim(regexp_replace(normalize(${nome}, NFC), ${`${ESPACO_DO_NOME}+`}, ' ', 'g')))`
+export const nomeComparavel = (nome: SQL | AnyColumn): SQL<string> => sql<string>`lower(btrim(regexp_replace(normalize(${nome}, NFC), ${`${ESPACO_DO_NOME}+`}, ' ')))`
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral e test-engineer (1ª) | Nome cadastrado com tabulação (ou outro controle) no meio não sai do `jsonb`: juntar os `\s+` do nome antes do `JSON.stringify`, ou recusar controle no `correcaoDeNomeSchema` | `TODO.md`, linha nova. Anterior a esta correção e muda o que a troca casa |
| privacy-guardian (1ª) | A barra e a letra `n` (`t`, `r`, `b`, `f`) escritas literalmente antes do nome deixaram de casar no `jsonb`; aceitar o começo do nome depois de `\u0001` seguida dessas letras | `TODO.md`, linha nova. Muda comportamento que um caso afirma hoje |
| revisor-geral (1ª) | A tela da busca não passa o termo para NFC antes de contar as três letras (`termoDaBusca`) | `TODO.md`, linha nova. Arquivo de tela fora desta correção, e muda comportamento |
| revisor-geral (2ª) | A barra e a letra `n` escritas literalmente antes do nome deixaram de casar no `jsonb`: falta uma linha no RF15 do `cenarios.md` e meia frase na etapa 2 da eliminação da `techspec.md` | `TODO.md`, na linha já aberta da barra e da letra `n` |
| revisor-geral (2ª) | A seção "Fora desta correção" diz "Nada.", e o documento lista o que ficou de fora em outros lugares | Recusada: essa seção lista os arquivos de uma tarefa em curso que não contam na correção, e não há nenhum |
| revisor-geral (2ª) | O comentário de `ORCAMENTO_DA_FAIXA_EM_BYTES` tem medida demais: bastam a regra e a referência ao `TODO.md` | `TODO.md`, na linha "Medir a faixa da troca de nome na VPS": quem medir reescreve o comentário |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-23 20:46:35 | 2026-12-23 20:47:54 | `tenancy-guardian` | 1 | APROVADO | a8a1f5f1257cfffe9 |
| 2026-12-23 20:46:40 | 2026-12-23 20:47:58 | `revisor-geral` | 1 | APROVADO | a51419e723b84b3c1 |
| 2026-12-23 20:46:42 | 2026-12-23 20:48:05 | `conformidade-reviewer` | 1 | APROVADO | a9c88bfd359db859a |
| 2026-12-23 20:46:33 | 2026-12-23 20:48:30 | `privacy-guardian` | 1 | APROVADO | a169a08b5214e0992 |
| 2026-12-23 20:46:37 | 2026-12-23 20:49:18 | `test-engineer` | 1 | REPROVADO | a6fe2c723eca53a15 |
| 2026-12-23 20:46:44 | 2026-12-23 20:50:51 | `infra-guardian` | 1 | APROVADO | a97cfcd86c650b860 |
| 2026-12-23 21:06:26 | 2026-12-23 21:07:09 | `test-engineer` | 2 | APROVADO | a53aa948cee140fe6 |
| 2026-12-23 21:06:29 | 2026-12-23 21:07:10 | `revisor-geral` | 2 | APROVADO | ac8c14e121b4ecd3f |
