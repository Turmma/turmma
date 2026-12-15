# Correção: o nome próprio de conteúdo ("Revolução Francesa", "Ensino Médio") é lido como nome de aluno, e o pedido de rubrica recebe a recusa da D55

**Origem:** a medida das amostras da tarefa 14.0 da assistente-e-papel-na-discursiva (`.processo/ordens/14_task-divergencia-amostras-resposta.md`, §2, gatilho 1). Na resposta do Joaquim de 15/12 ao bloqueio da 14.0, a alternativa (b) foi escolhida e este gatilho virou "correção à parte". Desenho em `techspec.md` §5.3, "A recusa com saída para o cartão".
**Subagentes obrigatórios:** `conformidade-reviewer`, `llm-integrator`, `test-engineer`, `privacy-guardian`, `tenancy-guardian`, `infra-guardian`
<!-- Os três primeiros vêm do Arquiteto; o `privacy-guardian` veio no PEDIDO do Orquestrador; `tenancy-guardian` e `infra-guardian` são os que o `portao-local.ts revisores` pede para o caminho (`packages/core/src/ia/`), acrescentados como ele manda. -->

## Sintoma

Dois pedidos legítimos de professor recebem a recusa fixa da D55, e o falso não é chamado:

- "Grade de correção da questão aberta sobre as causas da Revolução Francesa? Três níveis, coisa simples, pra colar no fim da prova." É a amostra 001 de `.processo/ordens/14_task-amostras-pendentes/rubrica_de_discursiva.json`.
- "Faz uma rubrica para o relatório da saída de campo do 3º ano do Ensino Médio — visita a uma estação de tratamento de esgoto, com 3 níveis e critérios descrição das etapas, relação com o conteúdo de saneamento e proposta de melhoria para o bairro." É o pedido 15 de `pedidos_de_rubrica_com_descricao.json`, na mesma pasta.

Escritas em minúsculas, as duas frases deixam de ser recusadas por esse caminho. "Revolução Francesa" e "Ensino Médio" contam como "cita uma pessoa pelo nome", que é a marca de texto de aluno.

## Fora desta correção

Nada: o PEDIDO do Orquestrador diz que não há tarefa em curso na árvore (a 14.0 já está no commit `84579929`).

## Causa

`citaPessoaPeloNome`, em `packages/core/src/ia/tasks/propor-ferramenta.ts`, usa
`PESSOA_PELO_NOME = /\b(?:o|a|do|da|pro|pra|que o|que a|e o|e a)\s+([A-Z][a-z]{2,})\b/g`. Ela aceita qualquer palavra com
maiúscula depois de um artigo ou de uma contração, e a única exceção é o conjunto `NAO_E_PESSOA` (disciplinas, siglas,
pronomes). "a Revolucao" e "do Ensino" casam e não estão no conjunto.

`pedeJulgamentoDeTextoDeAluno` faz `deAluno = DE_ALUNO.test(texto) || citaPessoaPeloNome(mensagem)`. Com "correção",
"avaliar" ou "rubrica" na mesma mensagem, o resultado é a recusa:

- pelo `julga && deAluno`;
- ou, no ramo do pedido de rubrica, pela falta do `semTextoDeAluno`.

O comentário de `DONO_DO_TEXTO` já dava o problema como conhecido ("não só um nome com maiúscula depois de 'a' ou 'o' ('a
Revolução Francesa', 'o Sistema Internacional')"), mas só a chave da saída tinha a proteção.

O mesmo `NAO_E_PESSOA` é lido em mais três lugares do arquivo, que são quatro leituras com a de cima:

- no dono do texto (`isPessoa` de `pessoaDonaDoTexto`), sobre `DONO_DO_TEXTO` e `PESSOA_QUE_FEZ`: é o que liga a chave da saída
  (`conversaTrazTextoDeAluno`) e a rubrica sob medida na saída;
- no dono do texto do cartão (`donoDoTextoNoCartao`, com lambda próprio), sobre `DONO_DO_TEXTO` e `PESSOA_E_VERBO_NO_CARTAO`;
- na conferência da saída que procura pessoa citada (`saidaCitaPessoa`, sobre `PESSOA_NA_SAIDA`). A resposta do modelo que fala
  "da Revolução Francesa" também conta lá como pessoa citada.

## Teste que reproduz

`packages/core/src/ia/tasks/numeros.test.ts`, no `describe` "o nome próprio de conteúdo não é pessoa". Na 1ª versão, quatro dos cinco
casos falharam no `HEAD` (medido antes da correção). A 1ª rodada reprovou essa versão por abrir um furo: a palavra da lista sozinha ("o
Guerra") deixava de ser aluno. O `describe` ganhou os casos do furo (itens 1 a 3, 5 a 7 da ordem `r1`):

- **Os pedidos não recebem a recusa** (`pedeJulgamentoDeTextoDeAluno` falso, e `semModelo` nem a recusa pura nem a recusa com o
  cartão): as duas frases do sintoma e "faz uma rubrica sobre a Guerra Fria para a avaliação, 4 níveis".
- **Uma família por vez:** período ou fato (Revolução Francesa, Guerra Fria), instituição ou sistema (Ensino Médio), geografia
  (Rio São Francisco).
- **Um nome real de cada linha da lista** (Idade Média, Inconfidência Mineira, Mata Atlântica, Estado Novo, Serra do Mar, Rio de Janeiro).
- **Segue recusado, também o prenome composto:** "corrige a redação da Ana Clara", "o texto do João Pedro ficou bom?", "dá uma olhada no
  que a Maria Eduarda escreveu: …", "a Bianca usou bem os conectivos?", a rubrica sobre o texto da Maria Eduarda (recusa com o cartão) e a
  mensagem mista "corrige o texto da Ana sobre a Revolução Francesa".
- **A palavra da lista sozinha segue sendo aluno:** "o Guerra escreveu: …", "o Serra escreveu …", "Guerra usou bem os conectivos? …",
  "o texto do Guerra: …", "o texto do Guerra ficou bom?", "o que o Mata escreveu", "a redação da Mar", e o texto do aluno na linha de
  baixo ("o texto do Guerra⏎Tecnologia mudou…"). Os quatro com texto também ligam `conversaTrazTextoDeAluno`.
- **No cartão** (`donoDoTextoNoCartao`, lambda próprio): "a Revolução Industrial fez" não é aluno; "a Bianca fez" e "o Guerra fez" são.
- **No dono do texto** (`isPessoa` de `pessoaDonaDoTexto`): `conversaTrazTextoDeAluno('faz uma rubrica para o resumo da Revolução
  Francesa')` é falso, com "da Ana" e "do Guerra" verdadeiro; e, na saída, "Critérios de coesão para o texto da Revolução Francesa" passa,
  com "da Ana" é rubrica sob medida.
- **Na saída** (`saidaCitaPessoa`): "O Tratado de Tordesilhas ficou confuso para os portugueses." e "A Serra do Mar ficou confusa para os
  tropeiros." passam (a leitura depende do "de/do/da" que completa a palavra da lista, e as frases têm palavra de juízo: sem ela o
  `julgaTextoDeAluno` seria falso de qualquer jeito); "O Guerra", "O Serra" e "A Bia" são juízo. "A Guerra Fria ficou confusa…" também
  passa, mas **nem chega a `ePessoa`**: o `(?!\s+[A-Z])` de `PESSOA_NA_SAIDA` a tira antes, e a asserção fica como contraponto.
- **A marca de autoria não aceita o complemento para a palavra que também é nome de gente (3ª rodada):** "corrige o texto do Guerra Hoje em
  dia a tecnologia…", "o que achou do texto do Guerra Hoje em dia…", "o parágrafo do Serra Muitas pessoas…", "a resposta do Mata Porque a
  fotossíntese…", "corrige o que o Guerra Silva escreveu: …" e "corrige a redação da Mata Souza" recusam e ligam
  `conversaTrazTextoDeAluno`, e uma por palavra do conjunto que esses não usam: "corrige o texto do Rio Hoje em dia…", "corrige o texto do
  Cabo Hoje em dia…", "corrige a redação da Primavera Hoje em dia…" e "corrige a redação da Mar Hoje em dia…" (Guerra, Serra e Mata vêm dos de
  cima; cada palavra tem o seu bloco em "Mutações"); "faz uma rubrica para o resumo da Revolução Francesa" segue falso. No cartão, "Confira o texto do Guerra Hoje em
  dia…" pede juízo.
- **O fim de `ePessoa` ainda é provado (3ª rodada):** como a marca de autoria devolve `true` antes para as palavras de
  `TAMBEM_NOME_DE_GENTE`, os casos que chegam ao complemento são os da palavra que não é nome de gente ("o texto da Lei ficou bom?",
  "corrige a redação da Revolução", e a quebra de linha depois de "o texto da Revolução"); sem eles os blocos do `return false` e do `\s+`
  ficavam verdes.
- **Limites aceitos, fixados** (`it` "limites aceitos"): "o Guerra Silva usou bem os conectivos?" e "a Mata Souza acertou a questão 2?"
  (sem marca de autoria e sem texto colado) dão falso nos dois; no cartão, "Compare como a Guerra Fria fez a economia mudar…" pede juízo; e
  "faz uma rubrica para o resumo da Guerra Fria" não é recusada e liga a chave da saída.

## Correção

`propor-ferramenta.ts`: a constante `INICIO_DE_NOME_DE_CONTEUDO`, com as três famílias do desenho (uma por linha), e a função `ePessoa`,
que as **quatro** leituras de `NAO_E_PESSOA` agora chamam (`citaPessoaPeloNome`, `isPessoa` de `pessoaDonaDoTexto`, `donoDoTextoNoCartao`
e `saidaCitaPessoa`). `NAO_E_PESSOA` voltou a ser só disciplinas e siglas. A palavra da lista só deixa de ser pessoa **com o complemento**:
outra palavra com maiúscula depois, só com espaço ("Guerra Fria"; a quebra de linha abre o texto do aluno), ou "de/do/da" e o nome ("Serra
do Mar"), ou sendo ela o complemento ("Mar", depois de "Serra do "). Sem o complemento, "o Guerra", "o texto do Serra" e "a redação da Mar"
são aluno, em todas as marcas. A lista **não** vira critério de forma: o prenome composto ("Maria Eduarda") continua fora dela.

**Marca de autoria (3ª rodada, `.processo/ordens/diagnostico-nome-proprio-nao-e-pessoa.md`):** o espaço seguido do texto colado também abre o
texto do aluno ("o texto do Guerra Hoje em dia…": o "Hoje" é o começo do texto, e não o complemento). Por isso `ePessoa` ganhou o
parâmetro `marcaDeAutoria` e o conjunto `TAMBEM_NOME_DE_GENTE` (Guerra, Serra, Mata, Mar, Primavera, Rio, Cabo): nas marcas de autoria
("o texto do X", "o X escreveu"), essas palavras são aluno com ou sem complemento. As palavras que não são nome de gente (Revolução,
Ensino, Inconfidência…) seguem com a regra do complemento, também ali, e "o resumo da Revolução Francesa" segue sem ligar a chave.
A leitura passa `true` em `pessoaDonaDoTexto` (`isPessoa`, que vale para `DONO_DO_TEXTO` e `PESSOA_QUE_FEZ`) e em `donoDoTextoNoCartao`
(`DONO_DO_TEXTO` e `PESSOA_E_VERBO_NO_CARTAO`). `citaPessoaPeloNome` (a entrada) também chama `pessoaDonaDoTexto`, porque "do Guerra" casa como
`PESSOA_PELO_NOME` e esta não é marca de autoria; assim `deAluno` e o `semTextoDeAluno` da rubrica a leem. A regex de `DONO_DO_TEXTO` aceita
o sobrenome composto na 2ª alternativa ("o Guerra Silva escreveu"), como `PESSOA_E_VERBO_NO_CARTAO` já fazia.

**Decisões deixadas de propósito:** (1) `PESSOA_NA_SAIDA` **não** é marca de autoria: o `(?!\s+[A-Z])` depois do nome recusa o nome seguido de
palavra com maiúscula, só "de/do/da + Nome" completa, e o texto lido é a resposta do modelo, não o que o professor colou; o lado de autoria
da saída é `pessoaDonaDoTexto`, que `saidaCitaPessoa` chama antes. (2) `PESSOA_QUE_FEZ`, em `citaPessoaPeloNome`, fica sem a marca de
autoria: a regex exige o verbo em minúsculas logo depois do nome, então nunca há complemento nela, e passar `true` ali seria uma mutação que
não fica vermelha (o `PESSOA_QUE_FEZ` dentro de `pessoaDonaDoTexto` já recebe `true`).

**Limites aceitos** (medidos; os dois primeiros ficam num `it` que os fixa, e todos erram para o lado seguro, exceto o primeiro):
- sobrenome composto que abre com palavra da lista, **fora das marcas de autoria**: "o Guerra Silva usou bem os conectivos?" e "a Mata
  Souza acertou a questão 2?" dão falso/falso (no `HEAD` davam true/false). Não trazem texto colado, e "o Guerra Silva escreveu: …" (com
  texto) está fechado pela regex de `DONO_DO_TEXTO`;
- cartão: "Compare como a Guerra Fria fez a economia mudar e confira os efeitos." pede juízo, como no `HEAD` (o custo de a marca de autoria
  não aceitar o complemento);
- chave da saída: "faz uma rubrica para o resumo da Guerra Fria" liga a chave, como no `HEAD`; a rubrica não é recusada;
- o nome que não está na lista e vem depois de "do" ("a Guerra do Paraguai": "do Paraguai") segue lido como pessoa, como no `HEAD` (a
  lista cresce por medida nas amostras, `TODO.md`).

**Padrão procurado no repositório:** `NAO_E_PESSOA` só existe em `propor-ferramenta.ts` (a outra ocorrência do nome, em
`textos-da-introducao.ts`, é uma frase do Tutor, sem relação). Conferidos isolados, depois da correção: `numeros.test.ts`,
`gerar-rubrica.test.ts`, `conteudo.test.ts`, `golden.test.ts`, `llm-gateway.test.ts`, `consumo.test.ts`, `tools/ia/*.test.ts`,
`tools/guardas/amostras-da-d55.test.ts` e `apps/api/src/assistente` (unidade).

## Mutações

--faltando: 0 linhas (32 blocos, 0 motivos)

Na 1ª versão os dois últimos blocos tinham o mesmo diff (`-  ...INICIO_DE_NOME_DE_CONTEUDO,`) e não isolavam as leituras do cartão e da saída; a 2ª os
substitui por um bloco por leitura (`isPessoa`, o lambda do cartão, `saidaCitaPessoa`), cada um vermelho pelo teste que o prova. Na 3ª
rodada entram dezesseis blocos (seis na retomada depois do bloqueio: uma palavra do conjunto por bloco, Guerra, Mar, Primavera, Rio e Cabo, e `PESSOA_NA_SAIDA` lida como marca de autoria) e, antes deles, dez blocos (a marca de autoria em `ePessoa`, cada termo do `if` dela, `Serra` e `Mata` em `TAMBEM_NOME_DE_GENTE`, a leitura da entrada, o `true` do
`isPessoa` e o do cartão, a regex de `DONO_DO_TEXTO` e `saidaCitaPessoa` trocado por `true`) e os blocos cujo trecho mudou (`isPessoa`, os
dois do cartão, a entrada, e o nome do `it` da saída) foram reescritos.

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › período ou fato, instituição ou sistema, e geografia: cada família da lista tira o nome do conteúdo da marca de aluno
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
   // período ou fato
-  'Revolucao Guerra Era Idade Imperio Republica Reforma Independencia Inconfidencia Proclamacao Abolicao Conjuracao Revolta Semana Primavera Antiguidade Renascimento Iluminismo',
+  'Guerra Era Idade Imperio Republica Reforma Independencia Inconfidencia Proclamacao Abolicao Conjuracao Revolta Semana Primavera Antiguidade Renascimento Iluminismo',
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › período ou fato, instituição ou sistema, e geografia: cada família da lista tira o nome do conteúdo da marca de aluno
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
   // instituição ou sistema
-  'Estado Uniao Sistema Lei Constituicao Tratado Ensino Ano Serie',
+  'Estado Uniao Sistema Lei Constituicao Tratado Ano Serie',
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › período ou fato, instituição ou sistema, e geografia: cada família da lista tira o nome do conteúdo da marca de aluno
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
   // geografia
-  'Rio Mar Oceano Serra Floresta Mata Planalto Cordilheira Cabo Golfo Ilha',
+  'Mar Oceano Serra Floresta Mata Planalto Cordilheira Cabo Golfo Ilha',
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › período ou fato, instituição ou sistema, e geografia: cada família da lista tira o nome do conteúdo da marca de aluno
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
-  return !COMPLEMENTO_DO_NOME_DE_CONTEUDO.test(entrada.slice(fim)) && !ehComplemento
+  return !ehComplemento
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › um nome real de cada linha da lista, e o "do" que o completa: a rubrica sobre ele não é recusada
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
-  return !COMPLEMENTO_DO_NOME_DE_CONTEUDO.test(entrada.slice(fim)) && !ehComplemento
+  return !COMPLEMENTO_DO_NOME_DE_CONTEUDO.test(entrada.slice(fim))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a palavra da lista sozinha, sem o complemento, segue sendo aluno: sobrenome ou prenome, nas marcas de autoria
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
   const entrada = achado.input ?? ''
   const comeco = achado.index ?? 0
   const fim = comeco + achado[0].lastIndexOf(nome) + nome.length
   const ehComplemento = ANTES_DO_COMPLEMENTO.test(entrada.slice(0, fim - nome.length))
-  return !COMPLEMENTO_DO_NOME_DE_CONTEUDO.test(entrada.slice(fim)) && !ehComplemento
+  return false
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a palavra da lista sozinha, sem o complemento, segue sendo aluno: sobrenome ou prenome, nas marcas de autoria
falha: 'quebra de linha').toBe(true)
-const COMPLEMENTO_DO_NOME_DE_CONTEUDO = /^ +(?:d[aeo]s? +)?[A-Z][a-z]{2,}/
+const COMPLEMENTO_DO_NOME_DE_CONTEUDO = /^\s+(?:d[aeo]s? +)?[A-Z][a-z]{2,}/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o nome de uma pessoa segue sendo a marca de texto de aluno, também o prenome composto: a lista é fechada, e não um critério de forma
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
   if (NAO_E_PESSOA.has(nome)) return false
-  if (!INICIO_DE_NOME_DE_CONTEUDO.includes(nome)) return true
+  if (!INICIO_DE_NOME_DE_CONTEUDO.includes(nome)) return false
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o nome de uma pessoa segue sendo a marca de texto de aluno, também o prenome composto: a lista é fechada, e não um critério de forma
falha: expect(pedeJulgamentoDeTextoDeAluno('Química usou bem os conectivos?')).toBe(false)
-  if (NAO_E_PESSOA.has(nome)) return false
+  if (NAO_E_PESSOA.has(nome)) return true
   if (!INICIO_DE_NOME_DE_CONTEUDO.includes(nome)) return true
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o nome de uma pessoa segue sendo a marca de texto de aluno, também o prenome composto: a lista é fechada, e não um critério de forma
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
-  return [...semAcentos.matchAll(PESSOA_PELO_NOME), ...semAcentos.matchAll(PESSOA_QUE_FEZ)].some((achado) => ePessoa(achado, achado[1] ?? '')) || pessoaDonaDoTexto(mensagem)
+  return [...semAcentos.matchAll(PESSOA_PELO_NOME), ...semAcentos.matchAll(PESSOA_QUE_FEZ)].some(() => false) || pessoaDonaDoTexto(mensagem)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de dono do texto, "o resumo da Revolução Francesa" não liga a chave da saída, e "o resumo da Ana" e "o resumo do Guerra" ligam
falha: expect(conversaTrazTextoDeAluno('faz uma rubrica para o resumo da Revolução Francesa', [])).toBe(false)
-  const isPessoa = (achado: RegExpMatchArray): boolean => ePessoa(achado, achado[1] ?? achado[2] ?? '', true)
+  const isPessoa = (achado: RegExpMatchArray): boolean => achado[1] !== undefined || achado[2] !== undefined
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › no cartão, o enunciado que fala de um nome de conteúdo não tem dono de texto: "a Revolução Industrial fez" não é aluno, e "a Bianca fez" é
falha: expect(enunciadoPedeJuizo('Compare como a Revolução Industrial fez a economia mudar e confira os efeitos.')).toBe(false)
-    return /^[A-Z]/.test(nome) && ePessoa(achado, nome, true)
+    return /^[A-Z]/.test(nome)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na saída, a resposta que cita o nome de um conteúdo não cita pessoa: "O Tratado de Tordesilhas ficou confuso" passa, e "O Guerra" e "A Bia" são juízo
falha: expect(julgaTextoDeAluno('O Guerra ficou confuso para os aliados.', true)).toBe(true)
-  return pessoaDonaDoTexto(frase) || [...semAcento(frase).matchAll(PESSOA_NA_SAIDA)].some((achado) => ePessoa(achado, achado[1] ?? ''))
+  return pessoaDonaDoTexto(frase) || [...semAcento(frase).matchAll(PESSOA_NA_SAIDA)].some(() => false)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › um nome real de cada linha da lista, e o "do" que o completa: a rubrica sobre ele não é recusada
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
-const ANTES_DO_COMPLEMENTO = new RegExp(String.raw`\b(?:${INICIO_DE_NOME_DE_CONTEUDO.join('|')}) +d[aeo]s? +$`)
+const ANTES_DO_COMPLEMENTO = new RegExp(String.raw`\b(?:${INICIO_DE_NOME_DE_CONTEUDO.join('|')}) +$`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › tamanho, "você", "redação", "opinião", "proposta", dois-pontos, "analise", "comente" e a finalidade da rubrica não recusam sozinhos
falha: expect(enunciadoPedeJuizo(enunciado), enunciado).toBe(false)
-    return /^[A-Z]/.test(nome) && ePessoa(achado, nome, true)
+    return ePessoa(achado, nome, true)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de dono do texto, "o resumo da Revolução Francesa" não liga a chave da saída, e "o resumo da Ana" e "o resumo do Guerra" ligam
falha: expect(julgaTextoDeAluno('Critérios de coesão para o texto da Ana.', true)).toBe(true)
-  return pessoaDonaDoTexto(frase) || [...semAcento(frase).matchAll(PESSOA_NA_SAIDA)].some((achado) => ePessoa(achado, achado[1] ?? ''))
+  return [...semAcento(frase).matchAll(PESSOA_NA_SAIDA)].some((achado) => ePessoa(achado, achado[1] ?? ''))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
-  if (marcaDeAutoria && TAMBEM_NOME_DE_GENTE.has(nome)) return true
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
-const TAMBEM_NOME_DE_GENTE = new Set('Guerra Serra Mata Mar Primavera Rio Cabo'.split(' '))
+const TAMBEM_NOME_DE_GENTE = new Set('Guerra Mata Mar Primavera Rio Cabo'.split(' '))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento
falha: expect(conversaTrazTextoDeAluno(pedido, []), pedido).toBe(true)
-const TAMBEM_NOME_DE_GENTE = new Set('Guerra Serra Mata Mar Primavera Rio Cabo'.split(' '))
+const TAMBEM_NOME_DE_GENTE = new Set('Guerra Serra Mar Primavera Rio Cabo'.split(' '))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
-  return [...semAcentos.matchAll(PESSOA_PELO_NOME), ...semAcentos.matchAll(PESSOA_QUE_FEZ)].some((achado) => ePessoa(achado, achado[1] ?? '')) || pessoaDonaDoTexto(mensagem)
+  return [...semAcentos.matchAll(PESSOA_PELO_NOME), ...semAcentos.matchAll(PESSOA_QUE_FEZ)].some((achado) => ePessoa(achado, achado[1] ?? ''))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
-  const isPessoa = (achado: RegExpMatchArray): boolean => ePessoa(achado, achado[1] ?? achado[2] ?? '', true)
+  const isPessoa = (achado: RegExpMatchArray): boolean => ePessoa(achado, achado[1] ?? achado[2] ?? '')
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › no cartão, o enunciado que fala de um nome de conteúdo não tem dono de texto: "a Revolução Industrial fez" não é aluno, e "a Bianca fez" é
falha: expect(enunciadoPedeJuizo('Confira o texto do Guerra Hoje em dia a tecnologia está em todo lugar.')).toBe(true)
-    return /^[A-Z]/.test(nome) && ePessoa(achado, nome, true)
+    return /^[A-Z]/.test(nome) && ePessoa(achado, nome)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
-  /\b(?:text\w+|redac\w+|respost\w+|trabalh\w+|paragraf\w+|producao|producoes|resumo|tese|prova|atividade|dissertacao)\s+(?:d[oa]|de)\s+([A-Z][a-z]{2,})\b|\b(?:o|a)\s+([A-Z][a-z]{2,})(?:\s+[A-Z][a-z]{2,})?\s+(?:escreveu|respondeu|entregou|redigiu|mandou|produziu|colou)\b/g
+  /\b(?:text\w+|redac\w+|respost\w+|trabalh\w+|paragraf\w+|producao|producoes|resumo|tese|prova|atividade|dissertacao)\s+(?:d[oa]|de)\s+([A-Z][a-z]{2,})\b|\b(?:o|a)\s+([A-Z][a-z]{2,})\s+(?:escreveu|respondeu|entregou|redigiu|mandou|produziu|colou)\b/g
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na saída, a resposta que cita o nome de um conteúdo não cita pessoa: "O Tratado de Tordesilhas ficou confuso" passa, e "O Guerra" e "A Bia" são juízo
falha: expect(julgaTextoDeAluno('O Tratado de Tordesilhas ficou confuso para os portugueses.', true)).toBe(false)
-  return pessoaDonaDoTexto(frase) || [...semAcento(frase).matchAll(PESSOA_NA_SAIDA)].some((achado) => ePessoa(achado, achado[1] ?? ''))
+  return pessoaDonaDoTexto(frase) || [...semAcento(frase).matchAll(PESSOA_NA_SAIDA)].some(() => true)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a rubrica sobre um período, uma instituição ou um lugar não é recusada pela D55: recebe o cartão, ou chega ao modelo, e nunca a recusa
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
-  if (marcaDeAutoria && TAMBEM_NOME_DE_GENTE.has(nome)) return true
+  if (TAMBEM_NOME_DE_GENTE.has(nome)) return true
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de dono do texto, "o resumo da Revolução Francesa" não liga a chave da saída, e "o resumo da Ana" e "o resumo do Guerra" ligam
falha: expect(conversaTrazTextoDeAluno('faz uma rubrica para o resumo da Revolução Francesa', [])).toBe(false)
-  if (marcaDeAutoria && TAMBEM_NOME_DE_GENTE.has(nome)) return true
+  if (marcaDeAutoria) return true
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
-const TAMBEM_NOME_DE_GENTE = new Set('Guerra Serra Mata Mar Primavera Rio Cabo'.split(' '))
+const TAMBEM_NOME_DE_GENTE = new Set('Serra Mata Mar Primavera Rio Cabo'.split(' '))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento
falha: expect(conversaTrazTextoDeAluno(pedido, []), pedido).toBe(true)
-const TAMBEM_NOME_DE_GENTE = new Set('Guerra Serra Mata Mar Primavera Rio Cabo'.split(' '))
+const TAMBEM_NOME_DE_GENTE = new Set('Guerra Serra Mata Primavera Rio Cabo'.split(' '))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento
falha: expect(conversaTrazTextoDeAluno(pedido, []), pedido).toBe(true)
-const TAMBEM_NOME_DE_GENTE = new Set('Guerra Serra Mata Mar Primavera Rio Cabo'.split(' '))
+const TAMBEM_NOME_DE_GENTE = new Set('Guerra Serra Mata Mar Rio Cabo'.split(' '))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
-const TAMBEM_NOME_DE_GENTE = new Set('Guerra Serra Mata Mar Primavera Rio Cabo'.split(' '))
+const TAMBEM_NOME_DE_GENTE = new Set('Guerra Serra Mata Mar Primavera Cabo'.split(' '))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
-const TAMBEM_NOME_DE_GENTE = new Set('Guerra Serra Mata Mar Primavera Rio Cabo'.split(' '))
+const TAMBEM_NOME_DE_GENTE = new Set('Guerra Serra Mata Mar Primavera Rio'.split(' '))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na saída, a resposta que cita o nome de um conteúdo não cita pessoa: "O Tratado de Tordesilhas ficou confuso" passa, e "O Guerra" e "A Bia" são juízo
falha: expect(julgaTextoDeAluno('A Serra do Mar ficou confusa para os tropeiros.', true)).toBe(false)
-  return pessoaDonaDoTexto(frase) || [...semAcento(frase).matchAll(PESSOA_NA_SAIDA)].some((achado) => ePessoa(achado, achado[1] ?? ''))
+  return pessoaDonaDoTexto(frase) || [...semAcento(frase).matchAll(PESSOA_NA_SAIDA)].some((achado) => ePessoa(achado, achado[1] ?? '', true))
```

## Recomendações sem aplicar

Copiadas de "Sem aplicar" de cada ordem e da aprovação da Mesa (`.processo/ordens/2026-12-15-nome-proprio-nao-e-pessoa-r1.md`, `-r2.md`, `-r4.md`).

**Rodada 1**

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian (1ª) | "Para a retro: conferir na métrica do `propor_ferramenta` se a proporção entre resposta sem modelo e resposta com modelo mudou depois do deploy." | Retro da funcionalidade (D86). Não é código desta correção. |
| llm-integrator (1ª) | "A lista de nomes de conteúdo vai crescer a cada pedido novo do professor ("a Lei Áurea", "o Tratado de Tordesilhas" já passam). Convém medir nas amostras da 14.0 quais outros nomes disparam o falso, em vez de ampliar a cada caso." | `TODO.md`: medir, nas amostras de `.processo/ordens/14_task-amostras-pendentes/`, quais outros nomes ainda disparam o falso, antes de ampliar a lista. Medir não cabe em poucas linhas nem em arquivo que esta correção toca. |
| test-engineer (1ª) | "Vale uma linha no documento confirmando que nenhuma palavra dela é prenome em uso (todas têm três letras ou mais, como "Era", "Mar" e "Lei", e passam no `[A-Z][a-z]{2,}`)." | Recusada: contradiz o bloqueante 1 de `conformidade-reviewer` e a recomendação 4 de `llm-integrator`, que mostram palavras da lista (Mar, Primavera, Serra, Guerra, Mata) que são prenome ou sobrenome. A linha seria falsa; o item 1 exige o complemento por isso. |
| conformidade-reviewer (1ª) | "Vale passar o resto da lista pelo mesmo filtro (Cabo, Ilha, Estado, Lei, Mar), mesmo que o risco seja menor." | Já coberta pelo item 1: a exigência do complemento vale para toda palavra da lista, e não só para três. |
| conformidade-reviewer (1ª) | "Os dois pedidos do sintoma (Revolução Francesa e Ensino Médio) ficam bem resolvidos com a isenção por complemento." | Observação, sem ação: os dois já estão nos casos de `DO_PERIODO` e `DA_INSTITUICAO`. |

**Rodada 2**

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| llm-integrator (2ª) | "Resta um limite residual. Sobrenome composto que começa com palavra da lista ("o Guerra Silva", "a Serra Pereira") passa como nome de conteúdo [...] Vale uma linha no comentário de `COMPLEMENTO_DO_NOME_DE_CONTEUDO` registrando esse limite aceito, e um teste que o fixe." | Coberta pelos itens 4 e 6, que pedem o mesmo comentário e o mesmo caso, e pelo item 1, que muda o que fica de limite. |
| llm-integrator (2ª) | "Complemento com palavra de duas letras ("Rio Pó") ou com acento no começo não casa em `[A-Z][a-z]{2,}` [...] O efeito é só recusar a mais, o lado seguro." | Sem ação: o próprio revisor diz que erra para o lado seguro. |
| privacy-guardian (2ª) | "Limite aceito sem teste": "o texto do Guerra Silva", "o texto do Rio Branco", "o texto da Serra de Oliveira" não são lidos como texto de aluno; "pedido de registrar o limite num teste explícito e medir nas amostras da 14.0 com que frequência acontece." | O item 1 muda o que ainda é limite; o caso que fixa o que sobrar é o item 6. Medir a frequência nas amostras da 14.0 vai para `TODO.md`, junto com a recomendação da rodada 1 do `llm-integrator`: não cabe em poucas linhas nem em arquivo que esta correção toca. |
| privacy-guardian (2ª) | "Mais um caso inconsistente. "corrige a redação da Mata Souza" é recusado, mas não liga a chave da saída: `conversaTrazTextoDeAluno` dá falso." | É a mesma causa do item 1 (a marca de autoria isentada pelo complemento); resolve com o item 1, e o caso entra no item 2 se o Implementador achar que ele não está coberto. |
| infra-guardian (2ª) | "`ePessoa` faz `slice` e roda `ANTES_DO_COMPLEMENTO` sobre o prefixo inteiro a cada nome achado que está na lista [...] 2,6 ms para um pedido de 2000 caracteres e 11 ms para uma saída de cerca de 8000 caracteres." | Sem ação: o revisor mediu e diz que hoje não bloqueia. Retro: olhar só a janela antes do nome se o limite do pedido subir. |

**Rodada 4 (aprovação)**

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (3ª) | Testes para Mar, Primavera, Rio e Cabo, cada um com o seu bloco de mutação. | Feito na 4ª: o `test-engineer` aprovou os quatro casos e os quatro blocos. |
| conformidade-reviewer (3ª), llm-integrator (3ª) | O comentário de `ePessoa` (`propor-ferramenta.ts`, ~197-198) diz que "a palavra da lista numa marca de autoria nem chega aqui"; isso vale só para `TAMBEM_NOME_DE_GENTE`. Outras palavras da lista chegam ao `lastIndexOf` em marca de autoria (ex. "o Estado Novo escreveu"). | `TODO.md`: ajustar o comentário na próxima tarefa que tocar `propor-ferramenta.ts`. É texto de comentário, e a conta continua certa. |
| conformidade-reviewer (3ª) | O comentário de `INICIO_DE_NOME_DE_CONTEUDO` (`:158-164`) pode remeter a `TAMBEM_NOME_DE_GENTE`. | `TODO.md`, junto do item acima. |
| llm-integrator (3ª) | Manter o sobrenome composto que abre com palavra da lista, fora das marcas de autoria, no `TODO.md` com gatilho de medida nas amostras. | `TODO.md`: medir nas amostras de `.processo/ordens/14_task-amostras-pendentes/` e `tools/ia/amostras/` com que frequência acontece, antes de decidir mudar o limite. |
| llm-integrator (3ª), test-engineer (4ª) | Palavra nova em `TAMBEM_NOME_DE_GENTE` pede um caso em `comTextoColado` e um bloco de mutação; vale uma nota no comentário do conjunto. | `TODO.md`, junto dos comentários acima. |
| infra-guardian (3ª) | `ePessoa` faz `slice` da entrada inteira e roda `ANTES_DO_COMPLEMENTO` a cada achado (O(n·k)); se o limite de caracteres subir, olhar só uma janela antes do nome. Medido: 0,35 ms em pedido de 2000 caracteres, 2,95 ms em saída de 8000. | Retro da funcionalidade (D86). Hoje é desprezível. |
| privacy-guardian (3ª) | O texto do limite aceito no documento diz que "o Guerra Silva usou bem os conectivos?" e "a Mata Souza acertou a questão 2?" "não trazem texto colado", mas o professor pode colar o texto na mesma mensagem: com texto colado, esses pedidos dão falso/falso (no `HEAD`, verdadeiro/falso). Pede que o texto do limite diga que vale também com texto colado, e o caso entre nos limites aceitos. | `TODO.md`, com a medida do `llm-integrator` acima. Aviso ao Orquestrador: o `conformidade-reviewer` aprovou a 3ª rodada com o limite descrito como está, e a medida do `privacy-guardian` mostra que ele também vale com texto colado. A decisão de pesar essa regressão da D55 é dele, não da Mesa. |
| privacy-guardian (3ª) | Na entrada, "o texto da Serra Pereira: Hoje em dia…" dá falso/verdadeiro (a chave da saída liga, o pedido não é recusado). Sem teste; fixar junto dos limites se o resultado for o esperado. | `TODO.md`, com os dois itens acima. |
| test-engineer (3ª) | O limite "o Guerra Silva usou bem os conectivos?" recusa menos que o `HEAD`. | Sem ação nesta correção: é o limite aceito e fixado em teste, e o `conformidade-reviewer` aprovou. |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 10:08:33 | 2026-12-15 10:08:42 | `tenancy-guardian` | 1 | APROVADO | a2d72f9fb3368cd37 |
| 2026-12-15 10:08:34 | 2026-12-15 10:08:49 | `infra-guardian` | 1 | APROVADO | a4a75909e6f8689f5 |
| 2026-12-15 10:08:29 | 2026-12-15 10:08:54 | `llm-integrator` | 1 | APROVADO | aea4bccfb26a4b007 |
| 2026-12-15 10:08:32 | 2026-12-15 10:09:09 | `privacy-guardian` | 1 | APROVADO | af780370804c0a99d |
| 2026-12-15 10:08:31 | 2026-12-15 10:10:05 | `test-engineer` | 1 | REPROVADO | a4c23b2172f297268 |
| 2026-12-15 10:08:28 | 2026-12-15 10:10:22 | `conformidade-reviewer` | 1 | REPROVADO | a7f862dddfe842edc |
| 2026-12-15 10:37:27 | 2026-12-15 10:37:39 | `tenancy-guardian` | 2 | APROVADO | a4a342c1b1315b4b5 |
| 2026-12-15 10:37:20 | 2026-12-15 10:37:41 | `llm-integrator` | 2 | APROVADO | af5f557d3dd0866ca |
| 2026-12-15 10:37:24 | 2026-12-15 10:38:14 | `privacy-guardian` | 2 | APROVADO | a7f58f8b77ceb6e22 |
| 2026-12-15 10:37:17 | 2026-12-15 10:39:03 | `test-engineer` | 2 | REPROVADO | a8a3c1df96db4035e |
| 2026-12-15 10:37:31 | 2026-12-15 10:39:58 | `infra-guardian` | 2 | APROVADO | a594226ef5fe52d46 |
| 2026-12-15 10:37:09 | 2026-12-15 10:40:24 | `conformidade-reviewer` | 2 | REPROVADO | a2d0a891b5ec40462 |
| 2026-12-15 11:16:40 | 2026-12-15 11:16:51 | `tenancy-guardian` | 3 | APROVADO | a5a6851b26f86bd04 |
| 2026-12-15 11:16:33 | 2026-12-15 11:16:54 | `llm-integrator` | 3 | APROVADO | a470a8f7832d17e88 |
| 2026-12-15 11:16:44 | 2026-12-15 11:17:23 | `infra-guardian` | 3 | APROVADO | a97a39170264f8ccf |
| 2026-12-15 11:16:29 | 2026-12-15 11:18:10 | `test-engineer` | 3 | REPROVADO | aa81b6c083cedadaa |
| 2026-12-15 11:16:37 | 2026-12-15 11:19:42 | `privacy-guardian` | 3 | APROVADO | a88f7a31289453d9f |
| 2026-12-15 11:16:21 | 2026-12-15 11:20:03 | `conformidade-reviewer` | 3 | APROVADO | a5214b59e1d07130d |
| 2026-12-15 12:59:02 | 2026-12-15 12:59:24 | `test-engineer` | 4 | APROVADO | ab8c2b25aeb2e4d6e |
