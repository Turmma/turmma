# Tarefa 5.0 — Aplicar no papel com discursiva e imprimir a folha das discursivas, à parte

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 1.0
**Subagentes obrigatórios:** `tenancy-guardian`, `infra-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

A atividade com discursiva aplica no papel, sem correção cega; as versões embaralham só as objetivas; o caderno por aluno leva só as objetivas e aponta a folha das discursivas; e `GET …/papel/discursivas.pdf` devolve uma cópia sem nome, nos limites do PDF.

## Contexto necessário

- `techspec.md` §4 (aplicar, `cadernos.pdf`, `discursivas.pdf`), §5.4 ("Imprimir"), §6, §7c (caminho quente)
- `prd.md` RF4, §7
- `cenarios.md` §1 RF4 (todas), §2 (`discursivas.pdf`)
- `revisao-spec.md`, rodada 3: a query desconhecida é `404` sem tomar vaga; as métricas com atributo próprio
- `.claude/rules/10`, `20` (item 7: o PDF sem pessoa), `80` (o PDF das 7h20)
- Código: `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts`, `.service.ts` (`cadernos`), `cadernos-em-pdf.ts`, `limite-do-pdf.ts`, `distribuicao.ts`; `apps/api/src/atividade/atividade-aplicada/` (o `MODO_INVALIDO` do papel com discursiva)
- Da 1.0: `correcaoCega` do `aplicarAtividadeRequestSchema` não tem mais padrão (chega `undefined` quando ausente; o banco grava `true`). No papel com discursiva, o serviço passa `false` e recusa o `true`

## Subtarefas

- [x] 5.1 — Aplicar: o papel com discursiva vale; `correcaoCega: true` no papel é `ENTRADA_INVALIDA`, ausente grava `false`; sem objetiva, `versoes = 1`
- [x] 5.2 — Versões e caderno só com objetivas, com a linha que aponta a folha; sem objetiva, `cadernos.pdf` é `404`
- [x] 5.3 — `discursivas.pdf`: o gerador (pautas, rubrica só com `mostrarRubrica`, `setImmediate`), `LimiteDoPdf`, `no-store`, a métrica com atributo próprio, o `404` sem discursiva ou com query
- [x] 5.4 — O conjunto da leitura ganha a folha da mista
- [x] 5.5 — A medida da §1 RF4 num caso de `discursivas-em-pdf.test.ts` que imprime os números sem afirmar tempo de parede (o modelo é o de 20 discursivas da F6c, em `pdf-do-artefato.test.ts`); os números neste documento
- [x] 5.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts` | alterado |
| `apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/distribuicao.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts` | novo |
| `apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts` | novo |
| `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF4 "Papel com discursiva aplica" | integração | `MODO_INVALIDO` cai; `correcaoCega: true` é `ENTRADA_INVALIDA`; ausente grava `false` | o default do banco é `true` | `aplicar-com-discursiva.int.test.ts › no papel, a atividade com discursiva se aplica…`; `› no papel, `correcaoCega: true` é ENTRADA_INVALIDA…`; `› quem não alcança a atividade não aprende…` |
| §1 RF4 "3 objetivas, 2 discursivas e 2 versões" | integração | só as objetivas embaralham; sem objetiva, `versoes: 2` recusa | as discursivas são 4 e 5 nas duas | `aplicar-no-papel.int.test.ts › com 3 objetivas, 2 discursivas e 2 versões…`; `› sem objetiva (a redação), duas versões são ENTRADA_INVALIDA…`; os números 4 e 5, em `cadernos.int.test.ts › o caderno de cada aluno só tem as objetivas…` |
| §1 RF4 caderno e folha de resposta | unidade e integração | só objetivas, com "As questões 4 e 5…"; sem objetiva, `404` |  | `cadernos-em-pdf.test.ts › o caderno aponta a folha com os números da prova…`; `› sem discursiva o caderno não fala em folha à parte`; `› a folha de respostas segue só com as objetivas…`; `cadernos.int.test.ts › o caderno de cada aluno só tem as objetivas…`; `› a prova só de redação tem a folha…` |
| §1 RF4 o conteúdo de `discursivas.pdf` | unidade e integração | sem nome no texto nem em `Title`/`Author`; `no-store`; pautas | 30 alunos e uma cópia; `mostrarRubrica` dos dois lados; limite fora do múltiplo da pauta | `discursivas-em-pdf.test.ts › o título, "Nome" e "Turma" em branco…`; `› os metadados levam o título…`; `› o limite de $limite caracteres…`; `› cada discursiva tem as linhas do limite dela…`; `› as linhas que passam de uma página…`; `› a rubrica sai com o critério…`; `cadernos.int.test.ts › `discursivas.pdf` é uma cópia só, para 30 alunos…`; `› a rubrica sai quando o professor deixou…`; `› o que um modelo escreveu…`; `› a versão adaptada de uma atividade escrita por modelo…` |
| borda: redação com motivador de 5.000 | unidade | tema, gênero e motivador impressos |  | `discursivas-em-pdf.test.ts › a redação de 5.000 caracteres sai com o tema…` (o contrato limita o motivador a 3.000; o limite da resposta é 5.000, e o caso usa os dois tetos) |
| §1 RF4 `?versao=1` | integração | `404`, sem tomar vaga |  | `cadernos.int.test.ts › com a vaga do usuário ocupada…` |
| §1 RF4 `429 PDF_OCUPADO` | integração | os três limites | a vaga presa pela primeira | `cadernos.int.test.ts › com a vaga do usuário ocupada…` (usuário); `› a escola com três PDFs em curso…` (escola e instância) |
| §1 RF4 a leitura da mista | unidade | a mesma taxa de leitura | a posição das bolhas com 2 versões | `leitor/conjunto-da-mista.test.ts › as três objetivas da versão da folha $codigo são lidas como marcadas…`; que as discursivas não entram na folha de respostas, `cadernos.int.test.ts › o caderno de cada aluno só tem as objetivas…` (`/papel/folhas` devolve `questoes` 3) e `cadernos-em-pdf.test.ts › a folha de respostas segue só com as objetivas…` |
| §1 RF4 a métrica | integração | duração, atraso e recusa com o atributo próprio; só ids |  | `cadernos.int.test.ts › a duração, o atraso e a recusa da folha das discursivas…` |
| §1 RF4 a medida | medida | os números neste documento | nenhum tempo de parede na CI | `discursivas-em-pdf.test.ts › uma cópia com 20 discursivas no teto…` |
| §2 `discursivas.pdf` | integração | `404` sem tomar vaga | vínculo encerrado nela e aberto noutra | `prova-no-papel-isolamento.int.test.ts › a aplicação da escola B, o colega sem vínculo…`; sem tomar vaga, `cadernos.int.test.ts › com a vaga do usuário ocupada…` |

## Como testar

- PDF: `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › o download não fica em cache…` (224) e `› o texto do PDF… não tem a explicação…` (175); a vaga, `› dois do mesmo usuário, com a instância em 2…` (309).
- Aplicar: `apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts` (o caso da linha 107 se inverte).
- Peças: `apps/api/test/atividade.fixture.ts`; o sorteio das versões injetado, nunca o `sorteadorDeProducao`.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/`.
- Armadilha: nenhum teste da CI afirma tempo de parede; a medida fica no repositório (pergunta 13), com o pior caso (20 discursivas no teto, a redação de 5.000, 45 cadernos).

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A presença (6.0). As telas (11.0). A linha 62 do `docs/lgpd.md` é da 8.0, para esta correr ao lado da 3.0 e da 4.0.

## A medida (13/12/2026)

`npx vitest run --project unidade apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts` imprime as linhas `[medida 5.0]`.

| Pior caso | Duração | Maior trecho sem ceder | Páginas |
|---|---|---|---|
| Uma cópia, 20 discursivas com rubrica 6 × 6 no teto | 308 ms | 30 ms | 140 |
| Uma cópia, redação de 5.000 com motivador de 3.000 e rubrica 6 × 6 | 16 ms | 15 ms | 11 |
| 45 cadernos da mista, 19 objetivas e 1 discursiva | 221 ms | 9 ms | 225 |

Os três ficam abaixo de 2 s e de 100 ms: o PDF segue síncrono.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| `CARACTERES_POR_PAUTA` é 70, com linhas de 8 mm (a spec nomeava a constante, sem o número) | É o que cabe escrito à mão na largura da folha; o limite de 800 vira 12 linhas | `techspec.md` §5, "A folha das discursivas, como a 5.0 a fez"; `cenarios.md` §1 RF4 (as linhas de cada discursiva) |
| A folha das discursivas leva o aviso de IA, salvo na atividade escrita à mão | Regra 70, item 4a: é saída de IA que chega ao aluno no papel, como no PDF do artefato e nos cadernos | `techspec.md` §5, o mesmo parágrafo; `cenarios.md` §1 RF4 (o aviso de IA na folha) |
| O atributo das três métricas chama-se `documento` (`cadernos` ou `discursivas`), inclusive nas dos cadernos, e o painel e o runbook passam a separá-los | A spec pedia um atributo próprio, sem o nome | `techspec.md` §5, o mesmo parágrafo; `cenarios.md` §1 RF4 (o atributo `documento`) |
| `distribuicao.ts`, previsto, não muda | Sem objetiva, `versoes: 2` já é recusada por `camposInvalidosDaProva` (0 questões têm uma ordem só) | `techspec.md` §5, o mesmo parágrafo; `cenarios.md` §1 RF4 ("sem objetiva, `versoes: 2`") |
| Fora da lista de arquivos: `artefato.repository.ts` (exporta a junção da origem e o `escritoAMao`), `folhas.repository.ts`, o comentário de `atividade-aplicada.repository.ts`, o esquema da query em `packages/shared`, o comentário do `MODO_INVALIDO` em `error-code.ts` (a API não o lança mais; o código, a mensagem e a tela são da 11.0), `metrics.ts`, o painel, o runbook, `arquitetura.md`, `pdf-lido.fixture.ts`, `atividade.fixture.ts` e `conjunto-da-mista.test.ts` | O aviso de IA usa a mesma regra do PDF do artefato; a query desconhecida precisa de esquema; a folha da mista tem caso próprio, ao lado do conjunto gerado | `cenarios.md: não descreve` |

## Mutações

`--faltando: 1 linha (36 blocos, 3 motivos)`

Sem bloco, com o motivo:

- `eq(artefatoDeOrigem.escolaId, artefato.escolaId)` e `eq(artefatoDeOrigem.anoLetivoId, artefato.anoLetivoId)`: a chave
  estrangeira do artefato para a origem leva a escola e o ano, e não existe linha que os distinga; as duas cláusulas só mudaram
  de lugar (estavam escritas dentro do `leftJoin` do artefato), e ficam para a leitura descer pelo índice do escopo.
- `prova === undefined`, em `discursivas`: o alcance foi conferido na leitura anterior; só a perda do vínculo entre as
  duas chegaria aqui. É a mesma linha dos cadernos.

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a atividade sem objetiva ganha a versão sem chamar o modelo
- export const naOrigemDoArtefato = and(eq(artefatoDeOrigem.escolaId, artefato.escolaId), eq(artefatoDeOrigem.anoLetivoId, artefato.anoLetivoId), eq(artefatoDeOrigem.id, artefato.origemId))
+ export const naOrigemDoArtefato = and(eq(artefatoDeOrigem.escolaId, artefato.escolaId), eq(artefatoDeOrigem.anoLetivoId, artefato.anoLetivoId), eq(artefatoDeOrigem.id, artefato.id))
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › é ENTRADA_INVALIDA, com ou sem discursiva
falha: expect(online.status).toBe(201)
- if (pedido.modo === 'papel_foto' && pedido.correcaoCega === true) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+ if (pedido.correcaoCega === true) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › a atividade com discursiva se aplica, com a folha de cada aluno e sem correção cega
- if (pedido.modo === 'papel_foto' && pedido.correcaoCega === true) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+ if (pedido.modo === 'papel_foto') throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › na atividade sem discursiva o pedido não muda as duas escolhas
- ...(comDiscursiva ? { mostrarRubrica: pedido.mostrarRubrica, correcaoCega: pedido.correcaoCega } : {}),
+ ...{ mostrarRubrica: pedido.mostrarRubrica, correcaoCega: pedido.correcaoCega },
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › a atividade com discursiva se aplica, com a folha de cada aluno e sem correção cega
- ...(noPapel ? { correcaoCega: false } : {}),
+ ...{},
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › o caderno aponta a folha com os números da prova: 1 discursiva
- return discursivas === 1 ? `A questão ${EM_LISTA.format(numeros)} está na folha das discursivas.` : `As questões ${EM_LISTA.format(numeros)} estão na folha das discursivas.`
+ return `As questões ${EM_LISTA.format(numeros)} estão na folha das discursivas.`
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts › sem discursiva o caderno não fala em folha à parte
falha: not.toContain('folha das discursivas')
- if (prova.discursivas > 0) folha.escrever(apontarAFolhaDasDiscursivas(prova.questoes.length, prova.discursivas), { ...estilos.corpo, fonte: 'Helvetica-Bold' })
+ folha.escrever(apontarAFolhaDasDiscursivas(prova.questoes.length, prova.discursivas), { ...estilos.corpo, fonte: 'Helvetica-Bold' })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts › copia só o que o aluno lê
- return (conteudo.discursivas ?? []).map((discursiva) => ({
+ return (conteudo.discursivas ?? [{ formato: 'discursiva' as const, enunciado: '', limiteDeCaracteres: 1, rubrica: { criterios: [] }, genero: undefined, textoMotivador: undefined }]).map((discursiva) => ({
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts › copia só o que o aluno lê
- rubrica: mostrarRubrica ? discursiva.rubrica : undefined,
+ rubrica: discursiva.rubrica,
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts › as linhas que passam de uma página seguem na seguinte
- if (documento.y + ALTURA_DA_PAUTA > documento.page.height - MARGEM) documento.addPage()
+ if (documento.y < 0) documento.addPage()
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts › e cada discursiva com o número dela na prova e o enunciado
falha: toContain('4. Explique o reagente limitante.')
- [`${String(numero)}. ${discursiva.formato === 'redacao' ? 'Redação — tema: ' : ''}${discursiva.enunciado}`, { ...estilos.corpo, depois: 8 }],
+ [`${String(numero)}. Redação — tema: ${discursiva.enunciado}`, { ...estilos.corpo, depois: 8 }],
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts › a redação de 5.000 caracteres sai com o tema
- [`${String(numero)}. ${discursiva.formato === 'redacao' ? 'Redação — tema: ' : ''}${discursiva.enunciado}`, { ...estilos.corpo, depois: 8 }],
+ [`${String(numero)}. ${discursiva.enunciado}`, { ...estilos.corpo, depois: 8 }],
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts › a redação de 5.000 caracteres sai com o tema
- ...(discursiva.genero === undefined ? [] : [[`Gênero: ${discursiva.genero}`, estilos.item] as const]),
+
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts › a redação de 5.000 caracteres sai com o tema
- ...(discursiva.textoMotivador === undefined ? [] : [[`Texto motivador: ${discursiva.textoMotivador}`, estilos.item] as const]),
+
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts › e não sai quando não vem
falha: not.toContain('Rubrica')
- for (const criterio of discursiva.rubrica?.criterios ?? []) {
+ for (const criterio of discursiva.rubrica?.criterios ?? [{ nome: 'x', niveis: [{ nome: 'a', descricao: 'b' }] }]) {
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts › sem discursiva é defeito de quem chamou
- if (prova.discursivas.length === 0) throw new InvariantException('folha das discursivas sem discursiva')
+
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts › o escrito à mão, não
falha: not.toContain('inteligência artificial')
- if (prova.comAvisoDeIa) folha.escrever(AVISO_DE_IA_NO_PDF, estilos.aviso)
+ folha.escrever(AVISO_DE_IA_NO_PDF, estilos.aviso)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts
teste: apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts › cede uma vez antes de cada discursiva
- await ceder()
+
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › quem não alcança a aplicação recebe
- if (aplicacao === undefined || aplicacao.questoes === 0) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+ if (aplicacao !== undefined && aplicacao.questoes === 0) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a prova só de redação tem a folha
- if (aplicacao === undefined || aplicacao.questoes === 0) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+ if (aplicacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › com a vaga do usuário ocupada: a sem discursiva
- if (aplicacao === undefined || aplicacao.discursivas === 0) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+ if (aplicacao !== undefined && aplicacao.discursivas === 0) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › com a vaga do usuário ocupada: a sem discursiva
- if (aplicacao === undefined || aplicacao.discursivas === 0) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+ if (aplicacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › com a vaga do usuário ocupada: a sem discursiva
- if ('motivo' in tentativa) {
+ if ('nunca' in tentativa) {
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a escola com três PDFs em curso
- await tentativa.vagas.release()
+
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a duração, o atraso e a recusa da folha das discursivas
- this.#recusas.add(1, { [ROTULO_ESCOLA]: escolaId, documento, motivo: tipo })
+ this.#recusas.add(1, { [ROTULO_ESCOLA]: escolaId, motivo: tipo })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a duração, o atraso e a recusa da folha das discursivas
- this.#atraso.record(maiorTrechoMs / 1_000, { [ROTULO_ESCOLA]: escolaId, documento })
+ this.#atraso.record(maiorTrechoMs / 1_000, { [ROTULO_ESCOLA]: escolaId })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a duração, o atraso e a recusa da folha das discursivas
- this.#duracao.record((performance.now() - inicio) / 1_000, { [ROTULO_ESCOLA]: escolaId, documento })
+ this.#duracao.record((performance.now() - inicio) / 1_000, { [ROTULO_ESCOLA]: escolaId })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › o caderno de cada aluno só tem as objetivas
- const gerado = await this.#gerador({ titulo: prova.titulo, turma: prova.turma, dia: DIA_DA_PROVA.format(prova.abreEm), questoes: questoesDaProva(conteudo), discursivas: aplicacao.discursivas }, alunos, cederOEventLoop)
+ const gerado = await this.#gerador({ titulo: prova.titulo, turma: prova.turma, dia: DIA_DA_PROVA.format(prova.abreEm), questoes: questoesDaProva(conteudo), discursivas: 0 }, alunos, cederOEventLoop)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › é uma cópia só, para 30 alunos
- const gerado = await generateDiscursivasEmPdf({ titulo: prova.titulo, primeiroNumero: conteudo.questoes.length + 1, discursivas: discursivasParaImprimir(conteudo, prova.mostrarRubrica), comAvisoDeIa: !prova.escritoAMao })
+ const gerado = await generateDiscursivasEmPdf({ titulo: prova.titulo, primeiroNumero: 1, discursivas: discursivasParaImprimir(conteudo, prova.mostrarRubrica), comAvisoDeIa: !prova.escritoAMao })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a rubrica sai quando o professor deixou o aluno
falha: not.toContain(SENTINELA_DA_RUBRICA)
- const gerado = await generateDiscursivasEmPdf({ titulo: prova.titulo, primeiroNumero: conteudo.questoes.length + 1, discursivas: discursivasParaImprimir(conteudo, prova.mostrarRubrica), comAvisoDeIa: !prova.escritoAMao })
+ const gerado = await generateDiscursivasEmPdf({ titulo: prova.titulo, primeiroNumero: conteudo.questoes.length + 1, discursivas: discursivasParaImprimir(conteudo, true), comAvisoDeIa: !prova.escritoAMao })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › o que um modelo escreveu sai com o aviso de IA
- const gerado = await generateDiscursivasEmPdf({ titulo: prova.titulo, primeiroNumero: conteudo.questoes.length + 1, discursivas: discursivasParaImprimir(conteudo, prova.mostrarRubrica), comAvisoDeIa: !prova.escritoAMao })
+ const gerado = await generateDiscursivasEmPdf({ titulo: prova.titulo, primeiroNumero: conteudo.questoes.length + 1, discursivas: discursivasParaImprimir(conteudo, prova.mostrarRubrica), comAvisoDeIa: false })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › com a vaga do usuário ocupada: a sem discursiva
- .select({ ...COLUNAS_DA_APLICACAO, questoes: sql<number>`jsonb_array_length(${artefato.conteudo} -> 'questoes')`, discursivas: sql<number>`coalesce(jsonb_array_length(${artefato.conteudo} -> 'discursivas'), 0)` })
+ .select({ ...COLUNAS_DA_APLICACAO, questoes: sql<number>`jsonb_array_length(${artefato.conteudo} -> 'questoes')`, discursivas: sql<number>`jsonb_array_length(${artefato.conteudo} -> 'discursivas')` })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › com a vaga do usuário ocupada: a sem discursiva
- @Query(new ZodValidationPipe(discursivasDoPapelQuerySchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) _consulta: DiscursivasDoPapelQuery,
+
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › é uma cópia só, para 30 alunos
  @Get('discursivas.pdf')
  @RequirePermissao('atividade_aplicada', 'imprimir')
- @Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › a versão adaptada de uma atividade escrita por modelo
- export const escritoAMao = sql<boolean>`case when ${artefato.origemId} is null then ${artefato.execucaoId} is null else ${artefatoDeOrigem.execucaoId} is null end`
+ export const escritoAMao = sql<boolean>`case when ${artefato.origemId} is null then ${artefato.execucaoId} is null else ${artefato.execucaoId} is null end`
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts › com a vaga do usuário ocupada: a sem discursiva
- export const discursivasDoPapelQuerySchema = z.strictObject({})
+ export const discursivasDoPapelQuerySchema = z.object({})
```

## Recomendações sem aplicar

Da rodada 1 (`.processo/ordens/5_task-r1.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` 1ª | O caso de isolamento da folha das discursivas não separa a cláusula `atividadeAplicada.escolaId` do filtro de vínculo; se o filtro não usar a escola do token, registrar para a retro como dependência das duas camadas | `TODO.md`. A condição vale: `comVinculoConfirmadoDoProfessor` amarra a escola à linha (`turma-do-professor.repository.ts`, `eq(vinculo.escolaId, colunas.escolaId)`), não ao token. A cláusula do repository não mudou nesta tarefa |
| `privacy-guardian` 1ª | A linha 62 do `docs/lgpd.md` registrar a folha das discursivas (cópia sem nome, rubrica só com `mostrarRubrica`, sem retenção nossa) | Tarefa 8.0, subtarefa 8.5 |
| `privacy-guardian` 1ª | Dizer no dossiê (D61) e na tela da 11.0 que no papel não há correção às cegas | Tela: já está na 11.1 ("sem 'Correção cega' (com o porquê)"). Dossiê: `TODO.md` |
| `privacy-guardian` 1ª | O log `prova_papel.pdf_recusado` levar `documento` | Recusada: `documento` não está em `CHAVES_OPERACIONAIS` (`tools/guardas/regras-log.mjs`), e entrar lá é mudar a guarda, arquivo que a tarefa não toca. A métrica já separa por `documento` |
| `conformidade-reviewer` 1ª | Aprovar o lote de uma prova mista no papel recebe a recusa do gatilho do banco, não um erro tipado; não chegar à `develop` sem a 8.0 | Tarefa 8.0, subtarefa 8.1 |
| `conformidade-reviewer` 1ª | `AVISO_DE_IA_NO_PDF` diz "que o exportou", e na folha quem fez o ato foi quem aplicou | Já está no `TODO.md` (prova-no-papel, 4.0, `conformidade-reviewer`) |
| `infra-guardian` 1ª | O PDF da prova no papel segue sem cenário no teste de carga (três professores imprimindo os dois PDFs às 7h20) | `TODO.md`. O revisor liga ao momento em que a X5 revisar a `rajada`; a X5 já fechou |
| `revisor-geral` 1ª | Na folha da mista: integração que leia `discursivas: 2` no `GET …/papel/folhas`, ou ligar o caso ao conjunto gerado | `questoes: 3` já é afirmado em `cadernos.int.test.ts`; o campo `discursivas` dessa resposta nasce na 8.0 (8.2). Ligar ao conjunto: recusada, mudaria a composição declarada de `conjunto-gerado.test.ts` (120 boas e 80 com dúvida); as duas folhas da mista são lidas sem conferência |
| `revisor-geral` 1ª | Levar `artefatoDeOrigem`, `naOrigemDoArtefato` e `escritoAMao` a um módulo neutro, se um terceiro módulo precisar | Recusada: a condição do revisor não aconteceu, não há terceiro módulo |
| `test-engineer` 1ª | Injetar o gerador das discursivas para provar a duração na falha com `documento: discursivas` | Recusada: pede mudar a ligação do serviço em produção, e o próprio revisor dá o risco como baixo (`#comVaga` é compartilhado) |

Da rodada 2 (`.processo/ordens/5_task-r2.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `test-engineer` 2ª | Falta o caso contrário do ramo `else` de `escritoAMao`: a versão adaptada de uma atividade escrita à mão sai sem o aviso de IA (a mutação `else false end` passaria) | `TODO.md`. A cláusula é anterior a esta tarefa |
| `test-engineer` 2ª | A medida dos 45 cadernos da mista ficou sem `esperadas`: prender as 225 páginas | `TODO.md` |
| `test-engineer` 2ª | O comentário de `escolhasDaDiscursiva` dizer que o pedido com `true` já foi recusado antes, em `aplicar` | `TODO.md`, na mesma linha do comentário da classe (abaixo) |
| `revisor-geral` 2ª | O comentário da classe `AtividadeAplicadaService` segue verdadeiro, mas a recusa agora é de `aplicar`; ajustar quando alguém mexer no arquivo | `TODO.md` |
| `revisor-geral` 2ª | Em `cadernos.int.test.ts`, o `geradaDaOrigem?.origem as string` só cala o compilador: afirmar antes, ou guardar o `artefatoDoModelo` no `describe` | `TODO.md` |
| `infra-guardian` 2ª | Cenário de carga dos dois PDFs do papel; a tela baixar um depois do outro | Já registrados: `TODO.md` e `11_task.md` |
| `conformidade-reviewer` 2ª | Não chegar à `develop` sem a 8.0; na 11.0, sem `correcaoCega: true` no papel e com o porquê | Já encaminhados: 8.1, 11.1 e `11_task.md` |
| `tenancy-guardian` 2ª | A dependência das duas camadas segue em aberto para a retro | Já está no `TODO.md` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-13 04:20:10 | 2026-12-13 04:20:53 | `tenancy-guardian` | 1 | APROVADO | aa7c9e42dcd7a339d |
| 2026-12-13 04:20:20 | 2026-12-13 04:21:06 | `privacy-guardian` | 1 | APROVADO | a68cd68480f0c50ad |
| 2026-12-13 04:20:24 | 2026-12-13 04:21:31 | `conformidade-reviewer` | 1 | APROVADO | a680febeb118905ec |
| 2026-12-13 04:20:15 | 2026-12-13 04:21:35 | `infra-guardian` | 1 | APROVADO | a88295c4ebe5ba700 |
| 2026-12-13 04:20:34 | 2026-12-13 04:21:38 | `revisor-geral` | 1 | APROVADO | a377b647b6dbf97e1 |
| 2026-12-13 04:20:29 | 2026-12-13 04:22:31 | `test-engineer` | 1 | APROVADO | ac0dcbc1b07ec8f7f |
| 2026-12-13 04:38:42 | 2026-12-13 04:38:59 | `tenancy-guardian` | 2 | APROVADO | a1cd83f055b511d16 |
| 2026-12-13 04:38:49 | 2026-12-13 04:39:08 | `infra-guardian` | 2 | APROVADO | acf5c66e3698c60d9 |
| 2026-12-13 04:38:55 | 2026-12-13 04:39:13 | `privacy-guardian` | 2 | APROVADO | a12aa6767a94a74e6 |
| 2026-12-13 04:39:02 | 2026-12-13 04:39:29 | `conformidade-reviewer` | 2 | APROVADO | ae72544a4ed685b44 |
| 2026-12-13 04:39:15 | 2026-12-13 04:39:41 | `revisor-geral` | 2 | APROVADO | acd8d362cda866ec8 |
| 2026-12-13 04:39:08 | 2026-12-13 04:40:24 | `test-engineer` | 2 | APROVADO | af49c854b3f3525bf |
