# Correção — a troca de nome da eliminação não casa o acento na letra (NFC) com o acento à parte (NFD)

**Origem:** `TODO.md`, "Da chat-e-ferramentas-professor, tarefa 7.0, fora dela" (`privacy-guardian`, 2ª rodada da 7.0).
**Subagentes obrigatórios:** `privacy-guardian`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- Os três primeiros vieram no PEDIDO do Orquestrador; os outros três, do `portao-local.ts revisores`, pelos arquivos alterados. -->

## Sintoma

O titular cadastrado com o acento à parte (NFD) não é achado no texto escrito com o acento na letra (NFC), e o contrário: a eliminação
conclui, e o nome dele continua nos textos livres da escola. A conversa do professor é gravada em NFC desde a 7.0. É direito do titular
(regra 20, itens 15 e 19).

## Fora desta correção

Nada.

## Causa

Do F3, tarefa 15.0, anterior à 7.0. `padraoDoNome` (`troca-de-nome.ts`) montava a expressão com os pontos de código do nome como estavam no
cadastro, e o Postgres compara ponto a ponto: `é` (U+00E9) não é `e` + U+0301. Dois efeitos do mesmo defeito:

- A fronteira de palavra era `[[:alnum:]_]`, e o sinal solto do NFD não é `alnum`: em texto NFD, "Ana Jose" casava dentro de "Ana José", que é
  outra pessoa.
- `haHomonimoDoTitular` (`homonimo.ts`) comparava `lower(btrim())`, e o mesmo nome nas duas formas não era visto como homônimo. Sozinho isso
  passava, porque a troca também não casava a outra forma; com a troca casando as duas, apagaria o nome do outro aluno. Os dois mudam juntos.

O texto **não é reescrito para NFC**: a expressão casa as duas formas, e o que não é o nome fica byte a byte. Normalizar o `jsonb::text` antes
de trocar também juntaria o `n` de um `\n` com um til solto depois dele, e o documento deixaria de ser JSON.

**A variante de JSON inválido que a correção abre:** a fronteira aceita começar depois de `\n`, e por isso a letra do escape pode ser lida como a
primeira letra do nome. Isso já existia (titular "Nelson Silva" e texto com quebra de linha seguida de "elson Silva"). Casando o NFD, passa a
valer também para "Ñato Lima" e um texto com quebra de linha, um til solto e "ato Lima": o HEAD não casava, e agora a troca gera JSON inválido e
o job falha. A entrada é degenerada, e a correção do escape, que vai para o `TODO.md` com prioridade, resolve as duas.

**Mesmo padrão:** `lower(btrim(nome))` de pessoa existe também na busca de titulares (`titulares.repository.ts`, `find`), que não apaga nada e
vai para o `TODO.md`. Os `lower(nome)` de turma e disciplina não são nome de pessoa.

**O que se perde:** o nome com dois acentos na mesma letra escrito pela metade (nem NFC nem NFD), que o português não tem, deixa de casar. "Nguyễn"
gravado como `ê` + til no cadastro e no texto casava no HEAD e agora não casa, e o pedido conclui com `nomeTrocado = true`. Vai para o `TODO.md`.

## Teste que reproduz

`apps/worker/test/eliminar-titular.int.test.ts`, em "a troca do nome completo", cinco vermelhos antes da correção (o do `ß`, em "a expressão do nome",
não é do defeito: cobre a linha das caixas, reescrita aqui):

- "o nome cadastrado em NFC sai do texto escrito em NFD…" e "o nome cadastrado em NFD sai do texto escrito em NFC…"
- "o nome sem acento não casa o de outra pessoa que só difere pelo acento, com o texto em NFD…" (o caso em NFC já passava)
- "o homônimo é visto com o titular em NFC e o outro em NFD…" e o contrário

Da 1ª rodada, verde desde que entrou: "o nome com as duas formas misturadas, uma letra em NFC e outra em NFD…".

**Caso instável, anterior a esta correção** (`test-engineer`, 1ª rodada): o despachante do caso "montado no worker de lote" usava o log do arquivo
e só parava no `afterAll`, e o que ele registrasse caía no meio de "o log leva só o evento e o resultado". O caso ganhou um log só dele. Depois
da mudança, o arquivo rodou sozinho dez vezes seguidas: 10 de 10, com 47 casos em cada uma.

## Correção

- `troca-de-nome.ts`: o nome vai para NFC e cada letra casa as duas caixas nas duas formas (`(?:é|É|é|É)` quando há acento; a classe `[aA]`
  quando não há). A fronteira de palavra (`DA_PALAVRA`) passa a incluir o sinal solto (U+0300 a U+036F), nas quatro constantes.
- `homonimo.ts`: `lower(normalize(btrim(), NFC))` nos dois lados das duas comparações.
- `techspec.md` do F3, o bloco "como ficou no código" da 15.0: as duas mudanças.
- Custo, medido pelo `infra-guardian` na 1ª rodada (`update` em `jsonb` de cerca de 4 MB por faixa, máquina com carga de 15 a 19):

  | Caso | Padrão antigo | Padrão novo |
  |---|---|---|
  | Nome acentuado uma vez por linha, texto em NFC | 470 a 499 ms | 504 a 550 ms |
  | Nome acentuado uma vez por linha, texto em NFD | 410 a 430 ms (não casava) | 494 a 520 ms |
  | Nome 90 vezes por linha, texto em NFC | 1.391 a 1.415 ms | 1.510 a 1.533 ms |
  | Nome 90 vezes por linha, texto em NFD | 411 a 422 ms (não casava) | 1.533 a 1.564 ms |
  | Nome de 200 caracteres que não aparece | 1.013 a 1.102 ms | 1.234 a 1.474 ms |

  O pior caso dentro do orçamento da faixa, 1,56 s, fica abaixo do `statement_timeout` de 2 s. O comentário de `ORCAMENTO_DA_FAIXA_EM_BYTES` diz o mesmo.

## Mutações

--faltando: 0 linhas (15 blocos, 0 motivos)

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome cadastrado em NFD sai do texto escrito em NFC
-  const composto = nome.trim().normalize('NFC')
+  const composto = nome.trim()
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › nome com aspas, barra invertida
-  const alvo = (tipo === 'jsonb' ? JSON.stringify(composto).slice(1, -1) : composto).replace(/\s+/gu, ' ')
+  const alvo = composto.replace(/\s+/gu, ' ')
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › a letra cuja maiúscula são duas letras
-    const caixas = [letra, letra.toLowerCase(), letra.toUpperCase()].filter((caixa) => [...caixa].length === 1)
+    const caixas = [letra, letra.toLowerCase(), letra.toUpperCase()]
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome cadastrado em NFC sai do texto escrito em NFD
-    const formas = [...new Set(caixas.flatMap((caixa) => [caixa, caixa.normalize('NFD')]))]
+    const formas = [...new Set(caixas.flatMap((caixa) => [caixa]))]
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome cadastrado em NFC sai do texto escrito em NFD
-    if (formas.some((forma) => [...forma].length > 1)) corpo += `(?:${formas.join('|')})`
+    if (formas.some((forma) => [...forma].length > 9)) corpo += `(?:${formas.join('|')})`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome sai de cada coluna de texto livre
-    else if (formas.length > 1) corpo += `[${formas.join('')}]`
+    else if (formas.length > 9) corpo += `[${formas.join('')}]`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome sem acento não casa o de outra pessoa que só difere pelo acento, com o texto em NFD
-const DA_PALAVRA = '[[:alnum:]_\u0300-\u036f]'
+const DA_PALAVRA = '[[:alnum:]_]'
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome sem acento não casa o de outra pessoa que só difere pelo acento, com o texto em NFD
-const ANTES_DO_NOME_EM_TEXTO = `(?<!${DA_PALAVRA})`
+const ANTES_DO_NOME_EM_TEXTO = `(?<![[:alnum:]_])`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome sem acento não casa o de outra pessoa que só difere pelo acento, com o texto em NFD
-const ANTES_DO_NOME_EM_JSON = `(?:(?<!${DA_PALAVRA})|(?<=\\\\[nrtbf]))`
+const ANTES_DO_NOME_EM_JSON = `(?:(?<![[:alnum:]_])|(?<=\\\\[nrtbf]))`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome sem acento não casa o de outra pessoa que só difere pelo acento, com o texto em NFD
-const DEPOIS_DO_NOME_EM_TEXTO = `(?!${DA_PALAVRA})`
+const DEPOIS_DO_NOME_EM_TEXTO = `(?![[:alnum:]_])`
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome sem acento não casa o de outra pessoa que só difere pelo acento, com o texto em NFD
-const DEPOIS_DO_NOME_EM_JSON = `(?!${DA_PALAVRA})(?!"[[:space:]]*:)`
+const DEPOIS_DO_NOME_EM_JSON = `(?![[:alnum:]_])(?!"[[:space:]]*:)`
```

```mutacao
arquivo: packages/core/src/titular/homonimo.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o homônimo é visto com o titular em NFC e o outro em NFD
-          and lower(normalize(btrim(u.nome), NFC)) = lower(normalize(btrim(t.nome), NFC))
+          and lower(btrim(u.nome)) = lower(normalize(btrim(t.nome), NFC))
```

```mutacao
arquivo: packages/core/src/titular/homonimo.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o homônimo é visto com o titular em NFD e o outro em NFC
-          and lower(normalize(btrim(u.nome), NFC)) = lower(normalize(btrim(t.nome), NFC))
+          and lower(normalize(btrim(u.nome), NFC)) = lower(btrim(t.nome))
```

```mutacao
arquivo: packages/core/src/titular/homonimo.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o homônimo é visto com o titular em NFC e o outro em NFD
-        join lista_nome l on l.escola_id = t.escola_id and l.estado = 'livre' and lower(normalize(btrim(l.nome), NFC)) = lower(normalize(btrim(t.nome), NFC))
+        join lista_nome l on l.escola_id = t.escola_id and l.estado = 'livre' and lower(btrim(l.nome)) = lower(normalize(btrim(t.nome), NFC))
```

```mutacao
arquivo: packages/core/src/titular/homonimo.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o homônimo é visto com o titular em NFD e o outro em NFC
-        join lista_nome l on l.escola_id = t.escola_id and l.estado = 'livre' and lower(normalize(btrim(l.nome), NFC)) = lower(normalize(btrim(t.nome), NFC))
+        join lista_nome l on l.escola_id = t.escola_id and l.estado = 'livre' and lower(normalize(btrim(l.nome), NFC)) = lower(btrim(t.nome))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | **Um nome comum pode travar a eliminação** (`troca-de-nome.ts`, `ANTES_DO_NOME_EM_JSON`): a letra do escape JSON é lida como a primeira letra do nome. Titular "Nelson Silva" e texto `Alunos:\nElson Silva` viram `\[nome removido]`, o `::jsonb` falha com `22P02` e o job falha em toda tentativa. Vale também para "Taline"/"Aline" depois de tabulação, e para a variante "Ñato Lima". Correção sugerida: a fronteira não aceitar começo logo depois de uma barra que abre escape, preservando a barra literal (`\\`), com teste Nelson/Elson | `TODO.md`, linha nova, com prioridade (dono: Implementador, em `/corrigir` próprio). Anterior a esta correção (o revisor reproduziu no HEAD); muda comportamento |
| conformidade-reviewer, revisor-geral, privacy-guardian, test-engineer (1ª) | **O homônimo não vê espaço interno repetido** (`homonimo.ts`, as duas comparações): "Ana  Souza" e "Ana Souza" não são homônimos, a troca casa os dois e apagaria o nome do outro. `correcaoDeNomeSchema` e `nomeDigitadoSchema` aceitam o espaço duplo | `TODO.md`, linha nova, com teste (dono: Implementador, em `/corrigir`). Anterior a esta correção; muda comportamento |
| privacy-guardian (1ª) | Casar também as formas intermediárias da letra com dois acentos, ou ao menos a grafia original do cadastro ("Nguyễn" como `ê` + til casava no HEAD) | `TODO.md`, linha nova (dono: Implementador, em `/corrigir`). Muda o que o padrão casa; a perda está registrada em "Causa" |
| privacy-guardian, revisor-geral, conformidade-reviewer (1ª) | Priorizar a busca de titulares (`titulares.repository.ts`, `find`): quem não é achado não tem o pedido registrado | `TODO.md`, a linha que já existe, com a marca de prioridade e os três revisores |
| revisor-geral (1ª) | O `cenarios.md` do F3 (RF15, troca de nome) não tem: cadastro e texto em formas diferentes; nome que só difere pelo acento, em NFD; homônimo entre as duas formas | `TODO.md`, na linha do escape JSON: quem corrigir a troca de nome acrescenta os três. Arquivo que esta correção não toca |
| infra-guardian (1ª) | "Se a VPS for mais lenta que a máquina de teste, baixar o orçamento da faixa: a faixa que passa de 2 s falha o job, e a repetição tende a falhar no mesmo ponto" | `TODO.md`, linha nova: medir a faixa na VPS (dono: Implementador, em `/corrigir`). Depende de medida que não temos, e muda comportamento |
| conformidade-reviewer, revisor-geral (1ª) | Citar a busca de titulares na seção "Fora desta correção", que diz "Nada" | Recusada: essa seção lista os arquivos de uma tarefa em curso (`revisar-tarefa`, passo 1.2), e não há. A busca já está em "Mesmo padrão", com destino `TODO.md` |
| revisor-geral (2ª) | "O `TODO.md` esconde uma tarefa dentro de outra. Os três casos do `cenarios.md` (RF15) ficaram dentro da linha do escape JSON (`ANTES_DO_NOME_EM_JSON`). Eles descrevem comportamento que já está no código desta correção e não dependem do escape. Uma linha própria evita que sumam quando a outra for fechada." | `TODO.md`, linha própria para os três casos (dono: Implementador, em `/corrigir`) |
| revisor-geral (2ª) | "Corrija o homônimo com espaço duplo junto com o escape JSON. A linha do `TODO.md` está sem a marca de prioridade. O defeito é anterior a esta correção, mas a eliminação de um aluno pode apagar o nome de outro nos textos, sem erro visível." | `TODO.md`, na linha que já existe: marca de prioridade e a nota de corrigir junto com o escape JSON (dono: Implementador, em `/corrigir`). Anterior a esta correção; muda comportamento |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-23 14:35:07 | 2026-12-23 14:36:12 | `conformidade-reviewer` | 1 | APROVADO | ad9a0b0406dca9213 |
| 2026-12-23 14:35:04 | 2026-12-23 14:36:20 | `revisor-geral` | 1 | APROVADO | a7423099f3bfb19f1 |
| 2026-12-23 14:35:06 | 2026-12-23 14:36:23 | `tenancy-guardian` | 1 | APROVADO | ae9183122a0c31af3 |
| 2026-12-23 14:35:00 | 2026-12-23 14:36:31 | `privacy-guardian` | 1 | APROVADO | a5a24fab901509723 |
| 2026-12-23 14:35:02 | 2026-12-23 14:37:39 | `test-engineer` | 1 | APROVADO | a9c6ee50f625af79e |
| 2026-12-23 14:35:09 | 2026-12-23 14:38:52 | `infra-guardian` | 1 | APROVADO | a8ae26d610112af9e |
| 2026-12-23 15:11:09 | 2026-12-23 15:11:30 | `revisor-geral` | 2 | APROVADO | ad50bdb9f600cef38 |
| 2026-12-23 15:11:06 | 2026-12-23 15:11:46 | `test-engineer` | 2 | APROVADO | a6b57333489d2a01a |
