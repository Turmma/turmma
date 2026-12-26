# Correção — a eliminação concluía com `nomeTrocado = true` e o nome ainda no texto

**Origem:** `TODO.md`, "Da chat-e-ferramentas-professor, tarefa 7.0, fora dela", os quatro itens deixados pela correção
`2026-12-23-eliminacao-escape-homonimo-e-busca`, e o da letra com dois acentos, da correção `2026-12-23-nome-nfc-nfd-na-eliminacao`.
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `infra-guardian`
<!-- Os quatro primeiros vieram no PEDIDO do Orquestrador; os outros dois, do `portao-local.ts revisores`, pelos arquivos alterados. -->

## Sintoma

O pedido de eliminação concluía com `nomeTrocado = true`, que a coordenação repassa à família, e o nome continuava no texto quando:

1. o nome era partido por uma quebra de linha ou tabulação dentro de um documento `jsonb`, ou vinha depois de um controle que o
   `jsonb` escreve como `\u00XX` (a tabulação vertical do Word), ou era partido por ele;
2. o nome do cadastro tinha tabulação ou outro controle no meio;
3. antes do nome havia a barra e a letra `n`, `t`, `r`, `b` ou `f` escritas no texto (regressão da correção anterior);
4. a letra de dois acentos estava com um deles à parte ("ê" + til).

E a tela da busca contava três letras em "Jé" com o acento à parte, que a API recusava.

Achados aqui, do mesmo tipo: a barra e a letra **entre** as palavras do nome, o apóstrofo tipográfico que o editor de texto põe
no lugar do reto ("d’Ávila") e o hífen em outra grafia. Os dois últimos valiam também para o homônimo e a busca.

## Fora desta correção

O que está em "Fica de fora", na seção "Causa".

## Causa

Do F3 (tarefas 11.0 e 15.0), salvo o item 3, que é da correção `2026-12-23-eliminacao-escape-homonimo-e-busca`.

1. A procura era no `::text` do `jsonb` com seis escapes marcados por caracteres que não eram espaço: a quebra de linha não separava
   as palavras, e o `\u000b` ficava como texto, com o `b` contando como letra antes do nome.
2. O nome ia para o padrão por `JSON.stringify`, e a tabulação virava um escape que o texto com espaço não tem.
3. A barra escrita virou uma marca, e a letra depois dela passou a contar como parte da palavra.
4. Cada letra entrava só composta (NFC) ou toda separada (NFD).
5. `termoDaBusca` contava as letras sem NFC, e a API conta com.
6. O que separa as palavras do nome estava escrito em três lugares, com três respostas (rodada 2): a classe do Postgres, a expressão do
   nome do cadastro e o `trim()` da busca. A rodada 1 pôs os controles só no primeiro, e um termo só de controles passou a listar a escola.

**Mesmo padrão** (`grep` de `trim()` antes de conta de tamanho e de `regexp_replace`): a procura de nome em texto livre está só em
`troca-de-nome.ts`, e a comparação de nome no banco só em `nome-comparavel.ts`.

**Fica de fora** (linhas no `TODO.md`): caractere invisível no meio do nome (hífen opcional U+00AD, espaço de largura zero U+200B);
travessão e sinal de menos no lugar do hífen; `\u000b` escrito como texto antes do nome; a barra antes de uma palavra
do meio que começa por `n`, `t`, `r`, `b` ou `f`; e, na letra de dois acentos, os dois soltos na ordem trocada.

## Teste que reproduz

`apps/worker/test/eliminar-titular.int.test.ts`: os casos da barra e da letra, do nome partido, do controle, do cadastro com
tabulação, da letra com dois acentos, do apóstrofo e do hífen, o do job com os dois tipos de coluna e os dois do homônimo.
`apps/api/test/pedido-titular.int.test.ts`: os três casos de apóstrofo e hífen da busca, os dois com controle e os termos só de controles recusados.
`apps/web/src/areas/coordenacao/privacidade/textos-dos-pedidos.test.ts`: "conta as letras com o acento na letra, como a API" e
"o controle não conta como letra, como a API".

Os casos "o hífen não some na comparação" e "separadores seguidos no nome do cadastro contam como um só" entraram depois, para as
mutações: sem o segundo, a lista sem o `+` passava verde.

Antes da correção: 37 vermelhos e 102 verdes nos dois arquivos de integração, e 1 vermelho e 18 verdes no da tela.

## Correção

- **O `jsonb` é lido como o texto solto** (`troca-de-nome.ts`): cada um dos 31 controles volta a ser o caractere, e depois da troca
  volta a ser o escape. A barra escrita no texto vira um não caractere (U+FDD0). Os `replace` dos 26 `\u00XX` só rodam no documento
  que tem algum.
- **Uma lista só do que separa as palavras** (`SEPARADORES_DO_NOME`, em `packages/shared`): os espaços de todo tipo e os controles de
  U+0001 a U+001F e de U+007F a U+009F. A troca, o nome do cadastro, o homônimo, a busca e a conta das três letras leem dela. É escrita,
  e não `\s` nem `[[:space:]]`, que não leem os mesmos caracteres.
- **As três letras da busca** são contadas depois de `comEspacosSimples`, na API e na tela: termo só de controles é recusado.
- **Barra escrita:** separa as palavras, sozinha ou com a letra. A letra vira outro não caractere (U+FDD1 a U+FDD5), no `jsonb` e
  no texto. No homônimo a barra não separa (só alcança um cadastro com barra no nome).
- **Nome do cadastro:** os espaços e os controles viram um espaço antes de qualquer escape, e os das pontas saem. Nome só de
  controle não é procurado.
- **Acento:** `formasDaLetra` inclui a letra com um dos dois acentos à parte.
- **Apóstrofo e hífen:** as grafias são uma só na troca, no homônimo e na busca (`nome-comparavel.ts`).
- **Tela:** `termoDaBusca` passa o termo para NFC.
- `cenarios.md` do F3 (RF15). `techspec.md` do F3, seções 4, 5 e 13 (Arquiteto, item 3 da r1).

**Fica como estava, com caso que fixa a escolha:** com o titular "Nelson Silva", a barra escrita seguida de "Elson Silva" é lida
como o nome depois de uma barra, e sai.

**Muda o que um caso afirmava:** "a barra seguida de `n` escrita no texto não é quebra de linha" passou a afirmar o contrário.

**Custo.** `update` em `jsonb` de cerca de 4 MB (1.000 linhas), antes e depois, na mesma corrida, mediana de três (carga de 6):

| Caso | Antes | Agora |
|---|---|---|
| Nome uma vez por linha | 123 ms | 190 ms |
| Nome 90 vezes por linha | 248 ms | 304 ms |
| Só escapes, sem o nome | 54 ms | 78 ms |
| Nome de 55 letras, 68 vezes | 1.130 ms | 1.184 ms |
| Nome de 200 letras ausente | 55 ms | 83 ms |
| Nome que começa por `n`, 90 vezes | 284 ms | 366 ms |
| Documento com `\u000b`, nome uma vez (o ramo raro; antes não trocava) | 51 ms | 347 ms |
| Documento com `\u000b`, 55 letras, 68 vezes | 1.082 ms | 1.269 ms |
| Nome com apóstrofo e hífen, 90 vezes | 359 ms | 447 ms |
| Nome de 52 letras com apóstrofo e hífen, 68 vezes | 1.092 ms | 1.255 ms |

A primeira forma tinha um grupo de captura e um segundo ramo nos espaços, e levou o caso de 55 letras de 1,13 para 2,13 s, acima do
`statement_timeout` de 2 s. Por isso a marca é posta na leitura, e a expressão segue com um lookbehind e sem grupo.

**Custo da lista única** (rodada 2, `update` de 1.000 linhas, duas corridas alternadas com a forma da rodada 1, carga de 11): 55 letras,
68 vezes, de 1.178 e 1.201 ms para 1.431 e 1.241 ms; os outros casos, dentro da variação entre corridas.

## Mutações

--faltando: 0 linhas (59 blocos, 0 motivos)

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › separadores seguidos no nome do cadastro contam como um só
-const SEPARADORES_SEGUIDOS = new RegExp(`[${SEPARADORES_DO_NOME}]+`, 'gu')
+const SEPARADORES_SEGUIDOS = new RegExp(`[${SEPARADORES_DO_NOME}]`, 'gu')
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome que começa pela letra de um escape é trocado quando é ele mesmo
-  ['\\\\', MARCA_DA_BARRA],
+  
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome logo depois de qualquer caractere de controle é trocado
-  ...Array.from({ length: 31 }, (_, indice) => {
+  ...Array.from({ length: 30 }, (_, indice) => {
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome partido por tabulação vertical dentro do documento é trocado
-    return [ESCAPES_CURTOS.get(codigo) ?? `\\u${codigo.toString(16).padStart(4, '0')}`, String.fromCharCode(codigo)] as const
+    return [ESCAPES_CURTOS.get(codigo) ?? `\\x${codigo}`, String.fromCharCode(codigo)] as const
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a barra e a letra `n` escritas no texto antes do nome não o escondem
-  ['n', '\ufdd1'],
+  
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a barra e a letra `t` escritas no texto antes do nome não o escondem
-  ['t', '\ufdd2'],
+  
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a barra e a letra `r` escritas no texto antes do nome não o escondem
-  ['r', '\ufdd3'],
+  
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a barra e a letra `b` escritas no texto antes do nome não o escondem
-  ['b', '\ufdd4'],
+  
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a barra e a letra `f` escritas no texto antes do nome não o escondem
-  ['f', '\ufdd5'],
+  
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › no texto solto, o nome que começa pela letra depois da barra
-const barraLida = (tipo: 'jsonb' | 'text'): string => (tipo === 'jsonb' ? MARCA_DA_BARRA : '\\')
+const barraLida = (tipo: 'jsonb' | 'text'): string => (tipo === 'jsonb' ? MARCA_DA_BARRA : 'nunca')
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › nome com aspas, barra invertida
-  const comoNoDocumento = (): string => composto.replaceAll('\\', MARCA_DA_BARRA).replaceAll('"', '\\"')
+  const comoNoDocumento = (): string => composto.replaceAll('"', '\\"')
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › nome com aspas, barra invertida
-  const comoNoDocumento = (): string => composto.replaceAll('\\', MARCA_DA_BARRA).replaceAll('"', '\\"')
+  const comoNoDocumento = (): string => composto.replaceAll('\\', MARCA_DA_BARRA)
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome que começa pela letra de um escape é trocado quando é ele mesmo
-  if (marcaDoComeco !== undefined) partes[0] = `(?:${String(partes[0])}|${marcaDoComeco})`
+  if (marcaDoComeco === 'nunca') partes[0] = `(?:${String(partes[0])}|${marcaDoComeco})`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a chave do documento que é o nome fica
-  return `${ANTES_DO_NOME}${partes.join('')}${tipo === 'jsonb' ? DEPOIS_DO_NOME_EM_JSON : DEPOIS_DO_NOME_EM_TEXTO}`
+  return `${ANTES_DO_NOME}${partes.join('')}${tipo === 'nunca' ? DEPOIS_DO_NOME_EM_JSON : DEPOIS_DO_NOME_EM_TEXTO}`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a letra com dois acentos escrita com um deles à parte
-  return [letra, separada, ...pelaMetade.filter((forma) => forma.normalize('NFC') === letra.normalize('NFC'))]
+  return [letra, separada, ]
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o apóstrofo escrito como
-  if (grafias !== undefined) return `[${grafias}]`
+  if (grafias === 'nunca') return `[${grafias}]`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome cadastrado em NFC sai do texto escrito em NFD
-  if (formas.some((forma) => [...forma].length > 1)) return `(?:${formas.join('|')})`
+  if (formas.some((forma) => [...forma].length > 9)) return `(?:${formas.join('|')})`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a chave do documento que é o nome fica
-  if (formas.length > 1) return `[${formas.join('')}]`
+  if (formas.length > 9) return `[${formas.join('')}]`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › nome com aspas, barra invertida
-  return ESPECIAIS_DO_REGEX.has(letra) ? `\\${letra}` : letra
+  return letra === 'nunca' ? `\\${letra}` : letra
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome partido por tabulação vertical dentro do documento é trocado
-  const trocas: readonly Troca[] = [...(tipo === 'jsonb' ? ESCAPES_DO_JSON : []), ...marcasDasLetras(tipo)]
+  const trocas: readonly Troca[] = [...([]), ...marcasDasLetras(tipo)]
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome partido por quebra de linha dentro do documento é trocado
-  const semRaros = trocas.filter(([escrito]) => !escrito.startsWith('\\u'))
+  const semRaros = trocas.filter(([escrito]) => escrito.startsWith('\\u'))
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome partido por tabulação vertical dentro do documento é trocado
-    tipo === 'jsonb' ? sql`case when strpos(${texto}, ${'\\u00'}) > 0 then ${montar(trocas)} else ${montar(semRaros)} end` : montar(trocas)
+    tipo === 'jsonb' ? sql`case when strpos(${texto}, ${'\\u00'}) < 0 then ${montar(trocas)} else ${montar(semRaros)} end` : montar(trocas)
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome logo depois de qualquer caractere de controle é trocado
-  const devolvido = conformeODocumento((lista) => lista.reduceRight((valor, [escrito, marca]) => sql`replace(${valor}, ${marca}, ${escrito})`, semNome))
+  const devolvido = conformeODocumento((lista) => lista.reduceRight((valor, [escrito, marca]) => valor, semNome))
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a letra do escape do JSON não é lida como a primeira letra de Nelson Silva
-  const texto = tipo === 'jsonb' ? sql`${campo}::text` : campo
+  const texto = tipo === 'nunca' ? sql`${campo}::text` : campo
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome sai de cada coluna de texto livre
-  return { casa: sql`${lido} ~ ${padrao}`, trocado: tipo === 'jsonb' ? sql`${devolvido}::jsonb` : devolvido }
+  return { casa: sql`true`, trocado: tipo === 'jsonb' ? sql`${devolvido}::jsonb` : devolvido }
```

```mutacao
arquivo: packages/core/src/titular/nome-comparavel.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o hífen não some na comparação
-const GRAFIAS_IGUALADAS = `${"'".repeat(APOSTROFOS_DO_NOME.length)}${'-'.repeat(HIFENS_DO_NOME.length)}`
+const GRAFIAS_IGUALADAS = `${"'".repeat(APOSTROFOS_DO_NOME.length)}`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a letra com dois acentos escrita com um deles à parte
-  const pelaMetade = acentos.map((acento, i) => `${(base + acento).normalize('NFC')}${acentos.filter((_, j) => j !== i).join('')}`)
+  const pelaMetade = acentos.map((acento, i) => `${(base + acento).normalize('NFC')}${acentos.filter((_, j) => j === i).join('')}`)
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a letra cuja maiúscula são duas letras
-  const caixas = [letra, letra.toLowerCase(), letra.toUpperCase()].filter((caixa) => [...caixa].length === 1)
+  const caixas = [letra, letra.toLowerCase(), letra.toUpperCase()].filter((caixa) => [...caixa].length > 0)
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome partido por quebra de linha dentro do documento é trocado
-  const partes = [...alvo].map((letra) => (letra === ' ' ? `${separador}+` : pedacoDaLetra(letra)))
+  const partes = [...alvo].map((letra) => (letra === 'nunca' ? `${separador}+` : pedacoDaLetra(letra)))
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome cadastrado com a barra e a letra dentro dele
-  const alvo = marcasDasLetras(tipo).reduce((texto, [escrito, marca]) => texto.replaceAll(escrito, marca), escritoNaColuna)
+  const alvo = marcasDasLetras(tipo).reduce((texto, [escrito, marca]) => texto, escritoNaColuna)
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › nome com aspas, barra invertida
-  const escritoNaColuna = tipo === 'jsonb' ? comoNoDocumento() : composto
+  const escritoNaColuna = tipo === 'nunca' ? comoNoDocumento() : composto
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a letra de dois acentos que o Unicode lê como outra não casa
-  return [letra, separada, ...pelaMetade.filter((forma) => forma.normalize('NFC') === letra.normalize('NFC'))]
+  return [letra, separada, ...pelaMetade]
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › todo espaço e todo controle separa as palavras do nome
-export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
+export const SEPARADORES_DO_NOME = '\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › todo espaço e todo controle separa as palavras do nome
-export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
+export const SEPARADORES_DO_NOME = '\u0001-\u001f\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › todo espaço e todo controle separa as palavras do nome
-export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
+export const SEPARADORES_DO_NOME = '\u0001-\u0020\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › todo espaço e todo controle separa as palavras do nome
-export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
+export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u009f\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › todo espaço e todo controle separa as palavras do nome
-export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
+export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › todo espaço e todo controle separa as palavras do nome
-export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
+export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2028\u2029\u202f\u205f\u3000\ufeff'
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › todo espaço e todo controle separa as palavras do nome
-export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
+export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2029\u202f\u205f\u3000\ufeff'
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › todo espaço e todo controle separa as palavras do nome
-export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
+export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u202f\u205f\u3000\ufeff'
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › todo espaço e todo controle separa as palavras do nome
-export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
+export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u205f\u3000\ufeff'
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › todo espaço e todo controle separa as palavras do nome
-export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
+export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u3000\ufeff'
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › todo espaço e todo controle separa as palavras do nome
-export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
+export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\ufeff'
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › todo espaço e todo controle separa as palavras do nome
-export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
+export const SEPARADORES_DO_NOME = '\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000'
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/web/src/areas/coordenacao/privacidade/textos-dos-pedidos.test.ts › conta as letras com o acento na letra
-export const comEspacosSimples = (nome: string): string => nome.normalize('NFC').replace(SEPARADORES_SEGUIDOS, ' ').trim()
+export const comEspacosSimples = (nome: string): string => nome.replace(SEPARADORES_SEGUIDOS, ' ').trim()
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome cadastrado com tabulação no meio sai do documento
-export const comEspacosSimples = (nome: string): string => nome.normalize('NFC').replace(SEPARADORES_SEGUIDOS, ' ').trim()
+export const comEspacosSimples = (nome: string): string => nome.normalize('NFC').trim()
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o controle na ponta do nome do cadastro não é exigido no texto
-export const comEspacosSimples = (nome: string): string => nome.normalize('NFC').replace(SEPARADORES_SEGUIDOS, ' ').trim()
+export const comEspacosSimples = (nome: string): string => nome.normalize('NFC').replace(SEPARADORES_SEGUIDOS, ' ')
```

```mutacao
arquivo: packages/shared/src/privacidade/titular.ts
teste: apps/api/test/pedido-titular.int.test.ts › chegouEm no futuro, nome vazio
-export const buscaDeTitularesSchema = z.strictObject({ termo: z.string().overwrite(comEspacosSimples).min(MINIMO_DE_LETRAS_DO_TERMO).max(MAXIMO_DO_NOME_DO_TITULAR) })
+export const buscaDeTitularesSchema = z.strictObject({ termo: z.string().trim().normalize('NFC').min(MINIMO_DE_LETRAS_DO_TERMO).max(MAXIMO_DO_NOME_DO_TITULAR) })
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/privacidade/textos-dos-pedidos.ts
teste: apps/web/src/areas/coordenacao/privacidade/textos-dos-pedidos.test.ts › o controle não conta como letra
-  const termo = comEspacosSimples(digitado)
+  const termo = digitado.trim().normalize('NFC')
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a barra e a letra `n` escritas no texto entre as palavras do nome
-  const separador = `[${SEPARADORES_DO_NOME}${tipo === 'jsonb' ? MARCA_DA_BARRA : '\\\\'}${[...LETRAS_DEPOIS_DA_BARRA.values()].join('')}]`
+  const separador = `[${SEPARADORES_DO_NOME}${[...LETRAS_DEPOIS_DA_BARRA.values()].join('')}]`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome partido por tabulação dentro do documento é trocado
-  const separador = `[${SEPARADORES_DO_NOME}${tipo === 'jsonb' ? MARCA_DA_BARRA : '\\\\'}${[...LETRAS_DEPOIS_DA_BARRA.values()].join('')}]`
+  const separador = `[ ${tipo === 'jsonb' ? MARCA_DA_BARRA : '\\\\'}${[...LETRAS_DEPOIS_DA_BARRA.values()].join('')}]`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › no texto solto, a barra e a letra escritas também separam
-  const separador = `[${SEPARADORES_DO_NOME}${tipo === 'jsonb' ? MARCA_DA_BARRA : '\\\\'}${[...LETRAS_DEPOIS_DA_BARRA.values()].join('')}]`
+  const separador = `[${SEPARADORES_DO_NOME}${tipo !== 'nunca' ? MARCA_DA_BARRA : '\\\\'}${[...LETRAS_DEPOIS_DA_BARRA.values()].join('')}]`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a barra e a letra `n` escritas no texto entre as palavras do nome
-  const separador = `[${SEPARADORES_DO_NOME}${tipo === 'jsonb' ? MARCA_DA_BARRA : '\\\\'}${[...LETRAS_DEPOIS_DA_BARRA.values()].join('')}]`
+  const separador = `[${SEPARADORES_DO_NOME}${tipo === 'jsonb' ? MARCA_DA_BARRA : '\\\\'}]`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › nome em branco não troca nada
-    if (comEspacosSimples(nome) === '') return { concluida: true, linhas: 0 }
+    if (nome.trim() === '') return { concluida: true, linhas: 0 }
```

```mutacao
arquivo: packages/core/src/titular/nome-comparavel.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o homônimo é visto com o apóstrofo tipográfico no outro
-  sql<string>`lower(btrim(regexp_replace(translate(normalize(${nome}, NFC), ${GRAFIAS}, ${GRAFIAS_IGUALADAS}), ${`[${SEPARADORES_DO_NOME}]+`}, ' ', 'g')))`
+  sql<string>`lower(btrim(regexp_replace(normalize(${nome}, NFC), ${`[${SEPARADORES_DO_NOME}]+`}, ' ', 'g')))`
```

```mutacao
arquivo: packages/core/src/titular/nome-comparavel.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o homônimo é visto com o titular em
-  sql<string>`lower(btrim(regexp_replace(translate(normalize(${nome}, NFC), ${GRAFIAS}, ${GRAFIAS_IGUALADAS}), ${`[${SEPARADORES_DO_NOME}]+`}, ' ', 'g')))`
+  sql<string>`lower(btrim(regexp_replace(translate(${nome}, ${GRAFIAS}, ${GRAFIAS_IGUALADAS}), ${`[${SEPARADORES_DO_NOME}]+`}, ' ', 'g')))`
```

```mutacao
arquivo: packages/core/src/titular/nome-comparavel.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o homônimo é visto com o espaço repetido no titular
-  sql<string>`lower(btrim(regexp_replace(translate(normalize(${nome}, NFC), ${GRAFIAS}, ${GRAFIAS_IGUALADAS}), ${`[${SEPARADORES_DO_NOME}]+`}, ' ', 'g')))`
+  sql<string>`lower(btrim(regexp_replace(translate(normalize(${nome}, NFC), ${GRAFIAS}, ${GRAFIAS_IGUALADAS}), ${'nunca'}, ' ', 'g')))`
```

```mutacao
arquivo: packages/core/src/titular/nome-comparavel.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o homônimo é visto com um controle do segundo bloco
-  sql<string>`lower(btrim(regexp_replace(translate(normalize(${nome}, NFC), ${GRAFIAS}, ${GRAFIAS_IGUALADAS}), ${`[${SEPARADORES_DO_NOME}]+`}, ' ', 'g')))`
+  sql<string>`lower(btrim(regexp_replace(translate(normalize(${nome}, NFC), ${GRAFIAS}, ${GRAFIAS_IGUALADAS}), ${'[[:space:]]+'}, ' ', 'g')))`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › todo espaço e todo controle separa as palavras do nome
-    tipo === 'jsonb' ? sql`case when strpos(${texto}, ${'\\u00'}) > 0 then ${montar(trocas)} else ${montar(semRaros)} end` : montar(trocas)
+    tipo === 'jsonb' ? sql`case when strpos(${texto}, ${'\\u000'}) > 0 then ${montar(trocas)} else ${montar(semRaros)} end` : montar(trocas)
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer 1ª | A frase de `textos-do-pedido.ts` ("o nome foi trocado nos textos livres") é mais forte que a garantia | `TODO.md`, linha nova: muda texto de tela ou o que `nomeTrocado` significa, em arquivo fora da correção; já era assim antes |
| privacy-guardian 1ª | Travessão (U+2014) e sinal de menos (U+2212) no lugar do hífen ainda escondem o nome | `TODO.md`, linha nova: muda o que a troca, o homônimo e a busca casam |
| test-engineer 1ª | `\u000b` escrito como texto antes do nome ainda o esconde | `TODO.md`, linha nova: cobrir muda o que a troca casa |
| test-engineer 1ª | A barra antes de palavra do meio que começa por `n`, `t`, `r`, `b` ou `f` (`ana\nunes` escrito) não casa "Ana Nunes" | `TODO.md`, linha nova: cobrir muda o que a troca casa |
| revisor-geral 1ª | Na letra de dois acentos, os dois soltos na ordem trocada não casam | `TODO.md`, linha nova, e o comentário de `padraoDoNome` restrito |
| conformidade-reviewer 2ª, privacy-guardian 2ª | A frase `TEXTO_DO_NOME_TROCADO` é mais forte que a garantia; resolver antes do piloto | `TODO.md`, a linha que já existia, agora com "antes do piloto" |
| revisor-geral 2ª | O comentário de `padraoDoNome` ficou longo; pode ficar com o essencial e a referência à seção 5 da Tech Spec | `TODO.md`, linha nova: recomendação de quem aprovou |
| infra-guardian 2ª | Medir a troca de nome na VPS antes do piloto | `TODO.md`, a linha que já existe ("Medir a faixa da troca de nome na VPS") |
| conformidade-reviewer e privacy-guardian 3ª | Frase `TEXTO_DO_NOME_TROCADO` e caractere invisível no meio do nome: resolver antes do piloto | Linhas que já existem no `TODO.md` |
| conformidade-reviewer e privacy-guardian 3ª | Com o nome só de controles, a troca não procura nada e o pedido conclui com `nomeTrocado = true`; fazer junto com a frase | A linha do `TODO.md` sobre `correcaoDeNomeSchema` |
| test-engineer 3ª | Quando o nome só de controles for resolvido, incluir o caso de API que o recusa | A mesma linha do `TODO.md` |
| revisor-geral e tenancy-guardian 3ª | U+0000 no termo da busca passa no schema; a busca deve responder 500 em vez de `ENTRADA_INVALIDA` (deduzido, não testado pela API) | Linha nova no `TODO.md`, ou junto da que já registra o mesmo na discursiva |
| revisor-geral 3ª | O cenário dos controles no `cenarios.md` (RF15) não diz que o controle também não esconde o homônimo nem o titular na busca | Linha nova no `TODO.md`: recomendação de quem aprovou |
| test-engineer 3ª | O `it.each` de "não é separador" não tem U+200B | Junto da linha do `TODO.md` sobre caractere invisível |
| conformidade-reviewer, privacy-guardian e test-engineer 3ª | No documento, "`termoDaBusca` passa o termo para NFC" descreve a forma anterior; "37 vermelhos e 102 verdes" é a contagem da 1ª rodada | Não aplicada: texto do registro da correção, de quem aprovou; a forma atual está na `techspec.md` |
| revisor-geral 3ª | Linhas editadas de `nome-comparavel.ts` e da `techspec.md` passaram da largura do parágrafo | Recusada: só formatação, e mexer no código caducaria aprovação |
| infra-guardian 3ª | Medir a faixa da troca de nome na VPS antes do piloto | Linha que já existe no `TODO.md` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-24 00:07:16 | 2026-12-24 00:08:03 | `tenancy-guardian` | 1 | APROVADO | a90f1ed024d67268b |
| 2026-12-24 00:07:09 | 2026-12-24 00:08:32 | `conformidade-reviewer` | 1 | APROVADO | a032367b93de9beb2 |
| 2026-12-24 00:07:07 | 2026-12-24 00:09:13 | `privacy-guardian` | 1 | APROVADO | a1014c7072c7034df |
| 2026-12-24 00:07:13 | 2026-12-24 00:09:27 | `revisor-geral` | 1 | REPROVADO | a2116577f88613ae2 |
| 2026-12-24 00:07:11 | 2026-12-24 00:09:36 | `test-engineer` | 1 | REPROVADO | a3ef068e53d37b094 |
| 2026-12-24 00:07:18 | 2026-12-24 00:10:54 | `infra-guardian` | 1 | APROVADO | abe8548e114e27e15 |
| conformidade-reviewer 1ª | A frase de `textos-do-pedido.ts` ("o nome foi trocado nos textos livres") é mais forte que a garantia | `TODO.md`, linha nova: muda texto de tela ou o que `nomeTrocado` significa, em arquivo fora da correção; já era assim antes |
| privacy-guardian 1ª | Travessão (U+2014) e sinal de menos (U+2212) no lugar do hífen ainda escondem o nome | `TODO.md`, linha nova: muda o que a troca, o homônimo e a busca casam |
| test-engineer 1ª | `\u000b` escrito como texto antes do nome ainda o esconde | `TODO.md`, linha nova: cobrir muda o que a troca casa |
| test-engineer 1ª | A barra antes de palavra do meio que começa por `n`, `t`, `r`, `b` ou `f` (`ana\nunes` escrito) não casa "Ana Nunes" | `TODO.md`, linha nova: cobrir muda o que a troca casa |
| revisor-geral 1ª | Na letra de dois acentos, os dois soltos na ordem trocada não casam | `TODO.md`, linha nova, e o comentário de `padraoDoNome` restrito |
| 2026-12-24 00:47:06 | 2026-12-24 00:47:29 | `conformidade-reviewer` | 2 | APROVADO | af20869556a4abfb3 |
| 2026-12-24 00:47:20 | 2026-12-24 00:48:06 | `revisor-geral` | 2 | APROVADO | a4ee2aaa635324560 |
| 2026-12-24 00:47:23 | 2026-12-24 00:48:16 | `tenancy-guardian` | 2 | REPROVADO | ac4d5c4ddcd6a8834 |
| 2026-12-24 00:47:13 | 2026-12-24 00:48:37 | `test-engineer` | 2 | REPROVADO | a5ed9c4780542d604 |
| 2026-12-24 00:47:02 | 2026-12-24 00:48:47 | `privacy-guardian` | 2 | APROVADO | aa43e8c5a2f735e99 |
| 2026-12-24 00:47:27 | 2026-12-24 00:49:07 | `infra-guardian` | 2 | APROVADO | a81872f00bcb228d5 |
| 2026-12-24 01:42:10 | 2026-12-24 01:43:08 | `conformidade-reviewer` | 3 | APROVADO | a21422d4f7544310c |
| 2026-12-24 01:42:21 | 2026-12-24 01:43:12 | `revisor-geral` | 3 | APROVADO | a53f8c63a1632734b |
| 2026-12-24 01:42:05 | 2026-12-24 01:43:15 | `privacy-guardian` | 3 | APROVADO | adcfb8a553e906e31 |
| 2026-12-24 01:42:17 | 2026-12-24 01:43:26 | `test-engineer` | 3 | APROVADO | a0ea93b76bad405f4 |
| 2026-12-24 01:42:28 | 2026-12-24 01:44:07 | `tenancy-guardian` | 3 | APROVADO | a3960d73bfc0373a5 |
| 2026-12-24 01:42:32 | 2026-12-24 01:44:48 | `infra-guardian` | 3 | APROVADO | a8a5a711da7925624 |
