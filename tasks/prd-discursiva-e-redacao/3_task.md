# Tarefa 3.0 — O PDF leva as discursivas e a rubrica, sem o aviso de IA no que foi escrito à mão

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 2.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`
**Porte:** pequeno

## Objetivo

O "Exportar em PDF" do artefato leva cada discursiva com enunciado, habilidade, limite e rubrica, e a redação com tema, gênero e
texto motivador; o artefato escrito à mão sai sem o aviso "gerado por inteligência artificial", e o PDF do pior caso fica
dentro do tempo da requisição.

## Contexto necessário

- `techspec.md` §3 (conteúdo e numeração), §7b(d), §7c (linha "PDF"), §9 ("Escrever à mão" e o editor, para o que o professor vê)
- `prd.md` RF1, RF2, RF4
- `cenarios.md` §1 (a linha "§7b(d)", o lado do PDF)
- `.claude/rules/70` (4a: o aviso de IA vale para o que a IA gerou), `80` (item 4: nada demorado em request)
- Código: `apps/api/src/artefato/pdf-do-artefato.ts` — `AVISO_DE_IA_NO_PDF` (22), `AVISO_DE_IA_NO_RASCUNHO` e `escreverAtividade` (208); como
  o artefato à mão é marcado na resposta da 2.0 (é o mesmo sinal que decide o aviso aqui)

## Subtarefas

- [x] 3.1 — `escreverAtividade` escreve as discursivas depois das objetivas, com o número da §3 (`questoes.length + índice + 1`);
  a rubrica como tabela de critérios e níveis; a redação com tema, gênero e texto motivador; nunca espaço de resposta com nota
- [x] 3.2 — O aviso de IA: o artefato à mão sai sem ele; o gerado com discursivas acrescentadas segue com o de hoje; o rascunho
  da adaptada segue com o dele
- [x] 3.3 — A medida: 20 discursivas com rubricas 6 × 6 e os textos no teto, com o tempo do caso de 20 objetivas
- [x] 3.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/artefato/pdf-do-artefato.ts` | alterado |
| `apps/api/src/artefato/pdf-do-artefato.test.ts` | alterado |
| `apps/api/src/artefato/artefato.service.ts` | alterado (passa o `escritoAMao` ao PDF; o PDF sai por `ExportacaoDoPdf`) |
| `apps/api/src/artefato/discursiva-a-mao.int.test.ts` | alterado (os casos da rota do PDF) |
| `apps/api/src/artefato/exportacao-do-pdf.ts` | novo (ordem r1, item 1: os limites e as medidas do PDF do artefato) |
| `apps/api/src/artefato/exportacao-do-pdf.int.test.ts` | novo (ordem r1, item 1) |
| `apps/api/src/artefato/artefato.module.ts`, `apps/api/src/app.module.ts` | alterados (a montagem do limite; o teste injeta o teto e o gerador) |
| `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts`, `limite-do-pdf.ts`, `prova-no-papel.service.ts` | alterados (a função de ceder e a espera do `PDF_OCUPADO` passam a ser usadas pelos dois PDFs) |
| `apps/api/src/artefato/artefato.int.test.ts`, `apps/api/test/troca-de-habilidade.int.test.ts` | alterados (o service ganhou um argumento) |
| `packages/core/src/rate-limit/keys.ts`, `packages/core/src/index.ts`, `packages/core/src/telemetry/metrics.ts`, `metrics.test.ts` | alterados (as chaves das vagas e as duas métricas) |
| `packages/shared/src/errors/error-code.ts` | alterado (só o comentário do `PDF_OCUPADO`) |
| `tools/testes/metricas.ts`, `infra/test/metricas.int.test.ts`, `infra/grafana/paineis/fundacao.json` | alterados (os nomes no Prometheus e os dois painéis) |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| mista de 3 objetivas e 2 discursivas | unidade | as discursivas saem como 4 e 5, com a rubrica | o texto extraído do PDF, não a chamada |`pdf-do-artefato.test.ts` › a mista de 3 objetivas e 2 discursivas: as discursivas saem como 4 e 5; › a fonte ampliada da versão adaptada alcança a rubrica; › a fonte ampliada da versão adaptada alcança as discursivas; › o critério não fica sozinho no pé da página; › a descrição com muitas quebras de linha vira um parágrafo na célula |
| redação à mão com texto motivador | unidade | tema, gênero, motivador e rubrica | a redação sem motivador não escreve a linha |`pdf-do-artefato.test.ts` › a redação sai com o tema, o gênero, o texto motivador e a rubrica, e sem página de gabarito |
| artefato à mão | unidade | sem `AVISO_DE_IA_NO_PDF` em página nenhuma | o gerado com discursiva acrescentada tem o aviso |`pdf-do-artefato.test.ts` › o escrito à mão sai sem aviso de IA em página nenhuma; › a versão adaptada do escrito à mão; `discursiva-a-mao.int.test.ts` › o escrito à mão sai com o tema e a rubrica, e sem o aviso de IA; › a versão adaptada do escrito à mão, ainda pendente; › a atividade gerada que ganhou discursiva sai com o aviso de IA (a rota) |
| rubrica com nível "120" | unidade | o nome numérico sai como texto, sem soma | |`pdf-do-artefato.test.ts` › o nível com nome de número sai como texto |
| 20 discursivas, rubricas 6 × 6, textos no teto | unidade | abaixo do teto do caso de 20 objetivas, com o maior trecho sem ceder abaixo de 100 ms | as constantes finais; o fim da última descrição de cada critério |`pdf-do-artefato.test.ts` › o pior caso aceito (20 discursivas, rubricas 6 × 6, os textos no teto, fonte ampliada) |
| o PDF cede o event loop (ordem r1, item 1) | unidade | cede antes de cada discursiva, com o `setImmediate` de produção, e devolve o maior trecho | objetivas e plano não cedem; a espera não entra no trecho |`pdf-do-artefato.test.ts` › cede o event loop antes de cada discursiva; › sem a função injetada, o que cede é o event loop de verdade; › o maior trecho sem ceder é o mais longo entre duas cedências |
| os três limites do PDF do artefato (ordem r1, item 1) | integração | um por usuário, três por escola, dois por instância; `429` com motivo e `Retry-After`; a vaga volta em toda saída | outra escola passa; quem não alcança recebe `404`; as chaves não são as dos cadernos |`exportacao-do-pdf.int.test.ts` › um por usuário; › três por escola; › dois por instância; › o gerador que falha devolve as vagas |
| as medidas do PDF do artefato (ordem r1, item 1) | integração | duração e maior trecho só com `escola_id`; a recusa no log só com ids | o valor injetado, em segundos; a duração do que falhou |`exportacao-do-pdf.int.test.ts` › a duração e o maior trecho sem ceder saem só com `escola_id` |
| a adaptada da outra escola (ordem r1, item 2) | integração | o PDF responde como o inexistente | a dona exporta o mesmo id |`discursiva-a-mao.int.test.ts` › a versão adaptada de um artefato escrito à mão da outra escola responde ao PDF como o inexistente |
| sem dado de pessoa | unidade | os metadados seguem sem autor | |`pdf-do-artefato.test.ts` › a atividade com discursivas não tem de onde tirar autor |

## Como testar

- Copie `apps/api/src/artefato/pdf-do-artefato.test.ts › a atividade de 20 questões sai bem abaixo de dois segundos…` (59) para a
  medida, e `› não tem de onde tirar nome de pessoa…` (116) para os metadados. O texto do PDF é lido como nesses casos.
- Conteúdo de teste: `conteudoDeTeste` em `apps/api/test/atividade.fixture.ts` (29), com `discursivas` acrescentadas.
- Comando: `npx vitest run apps/api/src/artefato/pdf-do-artefato.test.ts`.
- A medida fica no teste (pergunta 13 da autoconferência), não no plano.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

A rota do PDF e a autorização (já existem); o botão na tela (11.0 não muda o "Exportar em PDF").

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A versão adaptada do artefato à mão, ainda pendente, sai sem o aviso de IA do rascunho e só com a marca de rascunho em toda página; o rascunho da adaptada de uma atividade gerada segue com o aviso dele (3.2) | o `escritoAMao` cobre a versão adaptada, e nenhum modelo a escreveu: o aviso diria o contrário (§7b(d); achado do `llm-integrator` na 2.0) | `techspec.md` §7b(d); `cenarios.md` §1, linha "§7b(d)" "No PDF, a versão adaptada do artefato à mão, ainda pendente" |
| A atividade sem objetiva não tem página de gabarito; a versão adaptada dela põe os tipos de adaptação numa página à parte, "Para o professor" | sem objetiva não há gabarito, e os tipos não vão na folha do aluno (D35) | `techspec.md` §7b(d); `cenarios.md` §1, linha "RF2, §7b(d)" "O PDF da atividade sem objetiva não tem página de gabarito" |
| O PDF do artefato, de qualquer tipo, passa a ceder o event loop e entra atrás de um limite (2 por instância, 1 por usuário, 3 por escola, em vagas próprias), com duas métricas por escola; a rota e a autorização não mudam ("Fora do escopo") | ordem r1, item 1: sem ceder, o pior caso segurava o event loop por 307 a 315 ms, acima dos 100 ms de `docs/arquitetura.md` (regra 00, item 4; regra 80, item 3) | `techspec.md` §7c, linha "PDF"; `cenarios.md` §1, linhas "§7c" |

## Mutações

--faltando: 3 linhas (59 blocos, 2 motivos)

Sem bloco próprio, três linhas de `apps/api/src/artefato/pdf-do-artefato.ts` (`Folha.tabela`), com o motivo:

- linhas 205 e 214, `estilo.recuo ?? 0` (a largura da tabela e a posição dela): é geometria, o recuo da rubrica sob o enunciado; o texto extraído do PDF não muda. Visto nas páginas desenhadas (`pdftoppm`) de uma mista e de uma redação.
- linha 220, `this.documento.y += estilo.depois ?? 0`: é o espaço abaixo da tabela, só geometria.

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/artefato.int.test.ts › pendente, sai como rascunho
-     return { nome: nomeDoArquivoDoPdf(rascunho ? `rascunho ${conteudo.titulo}` : conteudo.titulo), bytes }
+     return { nome: nomeDoArquivoDoPdf(conteudo.titulo), bytes }
```

```mutacao
arquivo: apps/api/src/app.module.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › a duração e o maior trecho sem ceder saem só com
-         ArtefatoModule.forRoot({ instancias: config.limite.instancias, logger: opcoes.logger ?? createLogger({ servico: 'api' }), medidor: opcoes.medidor, pdf: opcoes.pdfDoArtefato }),
+         ArtefatoModule.forRoot({ instancias: config.limite.instancias, logger: createLogger({ servico: 'api' }), medidor: opcoes.medidor, pdf: opcoes.pdfDoArtefato }),
```

```mutacao
arquivo: apps/api/src/artefato/artefato.module.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › três por escola
-     const pdf = opcoes.pdf ?? {}
+     const pdf: PdfDoArtefatoOptions = {}
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a redação sai com o tema, o gênero, o texto motivador e a rubrica
-   if (conteudo.tipo === 'atividade_objetiva') {
+   if (conteudo.tipo === 'atividade_objetiva' && conteudo.questoes.length > 0) {
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a versão adaptada do escrito à mão
-   if (rascunho) {
+   if (false) {
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o rascunho leva a marca em toda página
-   if (rascunho) {
+   if (true) {
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › o escrito à mão sai com o tema e a rubrica, e sem o aviso de IA
falha: expect(original).not.toMatch
-       return [conteudo, new Map(fontes.map((fonte) => [fonte.materialId, fonte])), { rascunho, escritoAMao: lido.escritoAMao, ...(gabarito === undefined ? {} : { gabaritoEfetivo: gabarito.efetivo }) }]
+       return [conteudo, new Map(fontes.map((fonte) => [fonte.materialId, fonte])), { rascunho, ...(gabarito === undefined ? {} : { gabaritoEfetivo: gabarito.efetivo }) }]
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a mista de 3 objetivas e 2 discursivas
-   await escreverDiscursivas(folha, conteudo, estilos, ceder)
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a fonte ampliada da versão adaptada alcança as discursivas
-   await escreverDiscursivas(folha, conteudo, estilos, ceder)
+   await escreverDiscursivas(folha, conteudo, estilosDoPdf(false), ceder)
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a fonte ampliada da versão adaptada alcança a rubrica
-       folha.tabela(`Rubrica — ${criterio.nome}`, criterio.niveis.map((nivel) => [nivel.nome, nivel.descricao] as const), { ...estilos.item, depois: 12 })
+       folha.tabela(`Rubrica — ${criterio.nome}`, criterio.niveis.map((nivel) => [nivel.nome, nivel.descricao] as const), { ...estilosDoPdf(false).item, depois: 12 })
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › cede o event loop antes de cada discursiva
  for (const [indice, discursiva] of (conteudo.discursivas ?? []).entries()) {
-   await ceder()
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o pior caso aceito
falha: expect(maiorTrechoMs).toBeLessThan(100)
  for (const [indice, discursiva] of (conteudo.discursivas ?? []).entries()) {
-   await ceder()
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › sem a função injetada, o que cede é o event loop de verdade
- export const cederOEventLoop: Ceder = () => new Promise((resolver) => setImmediate(resolver))
+ export const cederOEventLoop: Ceder = () => Promise.resolve()
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o maior trecho sem ceder é o mais longo entre duas cedências
-     maiorTrechoMs = Math.max(maiorTrechoMs, performance.now() - inicio)
+     maiorTrechoMs = performance.now() - inicio
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o maior trecho sem ceder é o mais longo entre duas cedências
    await ceder()
-   inicio = performance.now()
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o maior trecho sem ceder é o mais longo entre duas cedências
  documento.end()
-   closeTrecho()
```

```mutacao
arquivo: apps/api/src/artefato/exportacao-do-pdf.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › um por usuário
-     if ('motivo' in tentativa) {
+     if ('motivo' in tentativa && tentativa.motivo !== 'usuario') {
```

```mutacao
arquivo: apps/api/src/artefato/exportacao-do-pdf.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › três por escola
-       throw new DomainException(ErrorCode.PDF_OCUPADO, undefined, ESPERA_DO_PDF_OCUPADO_SEGUNDOS[tipo], tipo)
+       throw new DomainException(ErrorCode.PDF_OCUPADO, undefined, undefined, tipo)
```

```mutacao
arquivo: apps/api/src/artefato/exportacao-do-pdf.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › três por escola
-       throw new DomainException(ErrorCode.PDF_OCUPADO, undefined, ESPERA_DO_PDF_OCUPADO_SEGUNDOS[tipo], tipo)
+       throw new DomainException(ErrorCode.PDF_OCUPADO, undefined, ESPERA_DO_PDF_OCUPADO_SEGUNDOS[tipo])
```

```mutacao
arquivo: apps/api/src/artefato/exportacao-do-pdf.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › a duração e o maior trecho sem ceder saem só com
-       this.opcoes.logger.warn({ evento: 'artefato.pdf_recusado', escolaId, artefatoId, tipo })
```

```mutacao
arquivo: apps/api/src/artefato/exportacao-do-pdf.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › um por usuário
-       const gerar = this.opcoes.gerador ?? generatePdfDoArtefato
+       const gerar = generatePdfDoArtefato
```

```mutacao
arquivo: apps/api/src/artefato/exportacao-do-pdf.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › a duração e o maior trecho sem ceder saem só com
-       this.#atraso.record(maiorTrechoMs / 1_000, { [ROTULO_ESCOLA]: escolaId })
+       this.#atraso.record(maiorTrechoMs, { [ROTULO_ESCOLA]: escolaId })
```

```mutacao
arquivo: apps/api/src/artefato/exportacao-do-pdf.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › a duração e o maior trecho sem ceder saem só com
-       this.#atraso.record(maiorTrechoMs / 1_000, { [ROTULO_ESCOLA]: escolaId })
+       this.#atraso.record(maiorTrechoMs / 1_000, { [ROTULO_ESCOLA]: escolaId, artefato_id: artefatoId })
```

```mutacao
arquivo: apps/api/src/artefato/exportacao-do-pdf.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › o gerador que falha devolve as vagas
-       this.#duracao.record((performance.now() - inicio) / 1_000, { [ROTULO_ESCOLA]: escolaId })
```

```mutacao
arquivo: apps/api/src/artefato/exportacao-do-pdf.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › o gerador que falha devolve as vagas
-       await tentativa.vagas.release()
```

```mutacao
arquivo: apps/api/src/artefato/artefato.module.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › três por escola
-                 porInstancia: pdf.porInstancia ?? PDFS_POR_INSTANCIA,
+                 porInstancia: PDFS_POR_INSTANCIA,
```

```mutacao
arquivo: apps/api/src/artefato/artefato.module.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › dois por instância
-                 porInstancia: pdf.porInstancia ?? PDFS_POR_INSTANCIA,
+                 porInstancia: pdf.porInstancia ?? 100,
```

```mutacao
arquivo: apps/api/src/artefato/artefato.module.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › um por usuário
-                 porUsuario: new SchoolSemaphore(cliente, { prefixo: PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_USUARIO, maximo: PDFS_POR_USUARIO, validadeMs: VALIDADE_DA_VAGA_DO_PDF_MS, instancias: opcoes.instancias }),
+                 porUsuario: new SchoolSemaphore(cliente, { prefixo: PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_USUARIO, maximo: 2, validadeMs: VALIDADE_DA_VAGA_DO_PDF_MS, instancias: opcoes.instancias }),
```

```mutacao
arquivo: apps/api/src/artefato/artefato.module.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › três por escola
-                 porEscola: new SchoolSemaphore(cliente, { prefixo: PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_ESCOLA, maximo: PDFS_POR_ESCOLA, validadeMs: VALIDADE_DA_VAGA_DO_PDF_MS, instancias: opcoes.instancias }),
+                 porEscola: new SchoolSemaphore(cliente, { prefixo: PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_ESCOLA, maximo: 4, validadeMs: VALIDADE_DA_VAGA_DO_PDF_MS, instancias: opcoes.instancias }),
```

```mutacao
arquivo: apps/api/src/artefato/artefato.module.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › a duração e o maior trecho sem ceder saem só com
-               medidor: opcoes.medidor ?? globalMeter(),
+               medidor: globalMeter(),
```

```mutacao
arquivo: packages/core/src/rate-limit/keys.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › um por usuário
- export const PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_USUARIO = 'rl:pdfa:u'
+ export const PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_USUARIO = 'rl:pdf:u'
```

```mutacao
arquivo: packages/core/src/rate-limit/keys.ts
teste: apps/api/src/artefato/exportacao-do-pdf.int.test.ts › um por usuário
- export const PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_ESCOLA = 'rl:pdfa:e'
+ export const PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_ESCOLA = 'rl:pdf:e'
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a mista de 3 objetivas e 2 discursivas
-     const numero = String(conteudo.questoes.length + indice + 1)
+     const numero = String(indice + 1)
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a redação sai com o tema, o gênero, o texto motivador e a rubrica
-       [`${numero}. ${discursiva.formato === 'redacao' ? 'Redação — tema: ' : ''}${discursiva.enunciado}`, { ...estilos.corpo, depois: 8 }],
+       [`${numero}. ${''}${discursiva.enunciado}`, { ...estilos.corpo, depois: 8 }],
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a mista de 3 objetivas e 2 discursivas
-       [`${numero}. ${discursiva.formato === 'redacao' ? 'Redação — tema: ' : ''}${discursiva.enunciado}`, { ...estilos.corpo, depois: 8 }],
+       [`${numero}. ${'Redação — tema: '}${discursiva.enunciado}`, { ...estilos.corpo, depois: 8 }],
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a redação sai com o tema, o gênero, o texto motivador e a rubrica
-       ...(discursiva.genero === undefined ? [] : [[`Gênero: ${discursiva.genero}`, estilos.item] as const]),
+       ...([]),
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a mista de 3 objetivas e 2 discursivas
falha: expect(aQuarta).not.toContain('Gênero')
-       ...(discursiva.genero === undefined ? [] : [[`Gênero: ${discursiva.genero}`, estilos.item] as const]),
+       ...([[`Gênero: ${discursiva.genero}`, estilos.item] as const]),
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a redação sai com o tema, o gênero, o texto motivador e a rubrica
-       ...(discursiva.textoMotivador === undefined ? [] : [[`Texto motivador: ${discursiva.textoMotivador}`, estilos.item] as const]),
+       ...([]),
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a redação sai com o tema, o gênero, o texto motivador e a rubrica
falha: expect(semMotivador).not.toContain('Texto motivador')
-       ...(discursiva.textoMotivador === undefined ? [] : [[`Texto motivador: ${discursiva.textoMotivador}`, estilos.item] as const]),
+       ...([[`Texto motivador: ${discursiva.textoMotivador}`, estilos.item] as const]),
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a mista de 3 objetivas e 2 discursivas
-       [`Resposta de até ${discursiva.limiteDeCaracteres.toLocaleString('pt-BR')} caracteres.`, estilos.item],
+       [`Resposta de até ${String(discursiva.limiteDeCaracteres)} caracteres.`, estilos.item],
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a mista de 3 objetivas e 2 discursivas
-       [habilidade === null ? ROTULO_SEM_HABILIDADE : `Habilidade: ${habilidade.codigo} — ${habilidade.descricao}`, { ...estilos.fonteCitada, depois: 8 }],
+       [ROTULO_SEM_HABILIDADE, { ...estilos.fonteCitada, depois: 8 }],
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a mista de 3 objetivas e 2 discursivas
-       [habilidade === null ? ROTULO_SEM_HABILIDADE : `Habilidade: ${habilidade.codigo} — ${habilidade.descricao}`, { ...estilos.fonteCitada, depois: 8 }],
+       [`Habilidade: ${habilidade?.codigo} — ${habilidade?.descricao}`, { ...estilos.fonteCitada, depois: 8 }],
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a descrição com muitas quebras de linha vira um parágrafo
-     const paragrafo = (texto: string): string => textoParaAFontePadrao(texto).replace(/\s+/gu, ' ')
+     const paragrafo = (texto: string): string => textoParaAFontePadrao(texto)
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o critério não fica sozinho no pé da página
-     if (this.documento.y + comeco >= this.documento.page.height - MARGEM) this.documento.addPage()
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o critério não fica sozinho no pé da página
-       .slice(0, 1)
+       .slice(0, 0)
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o escrito à mão sai sem aviso de IA em página nenhuma
falha: not.toContain('undefined')
-     if (aviso !== undefined) folha.escrever(aviso, estilo)
+     folha.escrever(String(aviso), estilo)
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o escrito à mão sai sem aviso de IA em página nenhuma
-     if (aviso !== undefined) folha.escrever(aviso, estilo)
+     void estilo
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o escrito à mão sai sem aviso de IA em página nenhuma
-   escreverAviso(estilos.aviso)
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o escrito à mão sai sem aviso de IA em página nenhuma
-   escreverAviso(doProfessor.aviso)
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a redação sai com o tema, o gênero, o texto motivador e a rubrica
-   if (semGabarito && conteudo.adaptacao === undefined) return
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a mista de 3 objetivas e 2 discursivas
-   if (semGabarito && conteudo.adaptacao === undefined) return
+   if (conteudo.adaptacao === undefined) return
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a versão adaptada do escrito à mão
-   if (semGabarito && conteudo.adaptacao === undefined) return
+   if (semGabarito) return
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a versão adaptada do escrito à mão
-   folha.escrever(`${semGabarito ? 'Para o professor' : 'Gabarito'} — ${conteudo.titulo}`, doProfessor.titulo)
+   folha.escrever(`${'Gabarito'} — ${conteudo.titulo}`, doProfessor.titulo)
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a mista de 3 objetivas e 2 discursivas
-   folha.escrever(`${semGabarito ? 'Para o professor' : 'Gabarito'} — ${conteudo.titulo}`, doProfessor.titulo)
+   folha.escrever(`${'Para o professor'} — ${conteudo.titulo}`, doProfessor.titulo)
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o rascunho leva a marca em toda página
-     const aviso = escritoAMao ? undefined : rascunho ? AVISO_DE_IA_NO_RASCUNHO : AVISO_DE_IA_NO_PDF
+     const aviso = escritoAMao ? undefined : AVISO_DE_IA_NO_PDF
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a atividade de 20 questões sai bem abaixo de dois segundos
-     const aviso = escritoAMao ? undefined : rascunho ? AVISO_DE_IA_NO_RASCUNHO : AVISO_DE_IA_NO_PDF
+     const aviso = escritoAMao ? undefined : AVISO_DE_IA_NO_RASCUNHO
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › o escrito à mão sai sem aviso de IA em página nenhuma
falha: for (const pagina of aMao) expect(pagina).not.toMatch(AVISO_DE_IA)
-     const aviso = escritoAMao ? undefined : rascunho ? AVISO_DE_IA_NO_RASCUNHO : AVISO_DE_IA_NO_PDF
+     const aviso = rascunho ? AVISO_DE_IA_NO_RASCUNHO : AVISO_DE_IA_NO_PDF
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a atividade de 20 questões sai bem abaixo de dois segundos
-     const aviso = escritoAMao ? undefined : rascunho ? AVISO_DE_IA_NO_RASCUNHO : AVISO_DE_IA_NO_PDF
+     const aviso = undefined
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a atividade de 20 questões sai bem abaixo de dois segundos
- export async function generatePdfDoArtefato(conteudo: ConteudoDoArtefato, fontes: FontesDoPdf, { rascunho = false, escritoAMao = false, gabaritoEfetivo }: PdfOptions = {}, ceder: Ceder = cederOEventLoop): Promise<PdfGerado> {
+ export async function generatePdfDoArtefato(conteudo: ConteudoDoArtefato, fontes: FontesDoPdf, { rascunho = false, escritoAMao = true, gabaritoEfetivo }: PdfOptions = {}, ceder: Ceder = cederOEventLoop): Promise<PdfGerado> {
```

## Recomendações sem aplicar

Da rodada 2 (`.processo/ordens/3_task-r2.md`); ela repete as linhas da rodada 1 que ficaram sem aplicar.

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `revisor-geral` (2ª) | Em `pdf-do-artefato.ts`, a promessa `terminou` é criada antes dos `await ceder()` e só ganha tratador no `return`: se o documento emitir `error` durante uma cedência, a rejeição fica sem tratador e pode derrubar o processo. `cadernos-em-pdf.ts` trata o mesmo caso com `terminou.catch(() => undefined)` e `documento.end()` no `catch` | `TODO.md` (dono: a correção ou tarefa que tocar `pdf-do-artefato.ts`): muda o tratamento de erro do gerador e pede teste próprio; o revisor aprovou |
| `revisor-geral` (2ª) | `cadernos-em-pdf.ts` reexporta `cederOEventLoop` e `Ceder`, e `prova-no-papel.service.ts` ainda importa por ele: dois caminhos para a mesma função. Importar direto de `pdf-do-artefato.ts` e tirar a reexportação | `TODO.md`: `cadernos.int.test.ts` também importa pela reexportação, e o arquivo é da 4.0 do PDF dos cadernos, fora desta tarefa |
| `revisor-geral` (2ª) | `artefato.module.ts` e `exportacao-do-pdf.ts` importam `LimiteDoPdf` e `ESPERA_DO_PDF_OCUPADO_SEGUNDOS` de `atividade/prova-no-papel/`, e `cadernos-em-pdf.ts` importa de `artefato/`: mover o limite e a função de ceder para um lugar comum | `TODO.md`: refatoração entre dois módulos, que mexe em arquivos da prova no papel |
| `revisor-geral` (2ª) | `closeTrecho`, em `generatePdfDoArtefato`, mistura inglês num corpo em português: `fecharTrecho` | `TODO.md`: renomear exige refazer os blocos de "Mutações" que citam a linha; o nome não muda comportamento |
| `revisor-geral` (2ª) e `infra-guardian` (2ª) | Os tetos "2 por instância" dos cadernos e do artefato não se somam (até 4 PDFs ao mesmo tempo por instância); registrar isso na §7c, ou ter um teto único | `TODO.md` (dono: Arquiteto): é decisão de dimensionamento; a §7c já diz "vagas próprias" |
| `infra-guardian` (2ª) | Contar a recusa por `escola_id` e `motivo`, como `prova_papel.pdf.recusa`, e escrever em `docs/runbook.md` um parágrafo "PDF do artefato recusado ou lento", no molde do dos cadernos | `TODO.md` (dono: Arquiteto): métrica nova e texto de runbook, fora do que a ordem r1 exigiu; hoje a recusa está no log `artefato.pdf_recusado` |
| `tenancy-guardian` (2ª) | Registrar na §7c que a vaga por usuário é por pessoa (`usuarioId`), e não por vínculo, para ninguém "corrigir" a chave | `TODO.md` (dono: Arquiteto): é texto de spec |
| `test-engineer` (2ª) | O `expect(maiorTrechoMs).toBeLessThan(100)` do pior caso mede tempo real, com folga de cerca de 2,5 vezes (34 a 42 ms medidos). Se cair sob carga, imprimir a medida e deixar o teto para o portão de carga, sem afrouxar o número | `TODO.md`, como gatilho: só vale se o teste cair; o relógio falso já prova a lógica do trecho |
| `test-engineer` (2ª) | Na atividade de 20 objetivas, o teste descarta o `maiorTrechoMs`; conferir também ali que é menor que 100 | `TODO.md`: objetivas nunca cedem e medem 27 a 36 ms; o `infra-guardian` (2ª) mediu os mesmos valores |
| `test-engineer` (2ª) | A afirmação "`ler` roda já sob as vagas: o recusado não faz as leituras" não tem teste: o gerador segura o primeiro PDF e um `ler` que conta chamadas não é chamado no segundo pedido | `TODO.md`: é eficiência, e não regra; o revisor aprovou |
| `test-engineer` (2ª) | Os testes não rodaram na árvore dele: `packages/shared/dist` velho (19:01, contra o código das 22:07) faz 15 casos de `pdf-do-artefato.test.ts` caírem em `ZodError` | Recusada como pendência: o portão da tarefa reconstrói o `dist` antes e passou (carimbo válido, segundo o `revisor-geral`) |
| `privacy-guardian` (1ª) | Manter o padrão "sem `escritoAMao`, o aviso de IA sai" se o campo virar obrigatório no contrato | `TODO.md`, item do `escritoAMao` opcional no contrato (dono: tarefa 11.0), já registrado na 2.0 |
| `privacy-guardian` (1ª) | Se o editor passar a avisar para não pôr nome de aluno no enunciado, o mesmo aviso cobre o PDF | `TODO.md` (dono: tarefa 11.0, o editor): texto de tela |
| `conformidade-reviewer` (1ª) | Regra no banco para que `execucao_id is null` só exista com `origem_id is null` e zero objetivas | `TODO.md`, item já registrado na 2.0 (dono: Arquiteto): restrição nova no banco |
| `conformidade-reviewer` (1ª) | No rascunho da versão adaptada à mão, o aviso de IA traz "Ainda não foi aprovado: não entregue aos alunos"; avaliar um texto de rascunho sem menção a IA que a mantenha | `TODO.md` (dono: Arquiteto): muda o texto do PDF e a `techspec.md` §7b(d) |
| `conformidade-reviewer` (1ª) | O PDF sempre põe a rubrica na folha do aluno, sem olhar `mostrarRubrica`; a 4.0 ou a 11.0 deveriam deixar claro ao professor que o PDF leva a rubrica | `TODO.md` (dono: tarefa 11.0, a tela): texto de tela |
| `test-engineer` (1ª) | Misturar no pior caso redações com o texto motivador no teto | Recusada: o schema não aceita (`packages/shared/src/assistente/conteudo.ts:176`, "a redação vem sozinha"); a medida da redação sozinha no teto existe (16 a 20 ms, medida do `infra-guardian` 2ª) |
| `test-engineer` (1ª) | Registrar a duração do pior caso no `MedidorDeTeste`, para a retro ver se a folga encolhe | Recusada: o `MedidorDeTeste` (`tools/testes/metricas.ts`) é um leitor em memória e nada dele fica gravado; a duração em produção é a métrica `artefato.pdf.duracao` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 22:34:47 | 2026-12-05 22:35:17 | `tenancy-guardian` | 1 | APROVADO | a7bc03ef7300efb54 |
| 2026-12-05 22:34:48 | 2026-12-05 22:35:29 | `privacy-guardian` | 1 | APROVADO | acfec977d26614868 |
| 2026-12-05 22:34:55 | 2026-12-05 22:35:31 | `revisor-geral` | 1 | APROVADO | a768b7418505e3ad4 |
| 2026-12-05 22:34:50 | 2026-12-05 22:36:24 | `conformidade-reviewer` | 1 | APROVADO | a1042b401130f99ab |
| 2026-12-05 22:34:52 | 2026-12-05 22:36:43 | `infra-guardian` | 1 | REPROVADO | a4d427c882b48be6d |
| 2026-12-05 22:34:54 | 2026-12-05 22:37:16 | `test-engineer` | 1 | APROVADO | a2f296a3afade3c75 |
| 2026-12-06 00:26:31 | 2026-12-06 00:27:04 | `tenancy-guardian` | 2 | APROVADO | ae1deff6852dc9bc7 |
| 2026-12-06 00:26:38 | 2026-12-06 00:27:14 | `privacy-guardian` | 2 | APROVADO | a36e464f08fa0c7a6 |
| 2026-12-06 00:26:44 | 2026-12-06 00:27:19 | `conformidade-reviewer` | 2 | APROVADO | a58454b908d528c4a |
| 2026-12-06 00:27:08 | 2026-12-06 00:28:32 | `revisor-geral` | 2 | APROVADO | a87ae465ff662090c |
| 2026-12-06 00:26:53 | 2026-12-06 00:29:28 | `infra-guardian` | 2 | APROVADO | a9e33e3d9d5ac921b |
| 2026-12-06 00:27:00 | 2026-12-06 00:29:33 | `test-engineer` | 2 | APROVADO | afba506774db7f5f3 |
