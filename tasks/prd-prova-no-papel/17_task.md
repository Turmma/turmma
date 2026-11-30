# Tarefa 17.0 — Encerrar no painel, e o lote com a origem e as anuladas

**Funcionalidade:** prova-no-papel · **Depende de:** 7.0, 13.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

"Encerrar e corrigir" diz quantos ficam sem folha antes de encerrar; no lote, cada aluno mostra como a resposta entrou
(lida, conferida em quais questões, lançada à mão), e cada questão quantas anuladas.

## Contexto necessário

- `techspec.md` §9 "Painel no papel" (encerrar), "Lote"
- `prd.md` RF15 (a confirmação), RF16
- `cenarios.md` §5 "Painel" (a confirmação), "Lote"; §6
- O que a 7.0 deixou no contrato (`packages/shared/src/atividade/correcao.ts`): por aluno, `origem: { leitura, conferidas, manual }`
  (`conferidas` são as questões, na numeração original, que o professor resolveu **na tela**: o texto não pode dizer que ele
  abriu a foto, D56 e AIA 1.10); `anuladas` na linha da questão só quando há uma (a chave não existe sem anulada);
  `origemDasRespostas: { lidas, conferidas, manuais }` no registro; na abertura do destaque a questão anulada vem `anulada: true`,
  com `alternativa` nula, e não é "em branco"
- O destaque `padrao_de_erro` dispara também quando a prova é toda anulada e a turma acertou: nesse caso ele aponta uma decisão da
  própria professora, e o texto do motivo (`NOME_DO_MOTIVO_DE_DESTAQUE`, em `packages/shared/src/atividade/correcao.ts`, e o que a tela mostra dele) deve deixar isso claro, sem tom de suspeita
  sobre o aluno (regra 70, item 7)
- Carga (regra 80): com "Encerrar e corrigir" na tela, o encerrar do papel entra no cenário de carga, com uma turma de 40 alunos e
  20 questões, e o p95 de `duracaoHttp` se confere
- `docs/interface.md` 1.6 (o lote) e 1.9 (12.0)
- `apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx`, `Aprovar.tsx`, `aprovar.ts`

## Subtarefas

- [x] 17.1 — "Encerrar e corrigir" no painel, com "<n> alunos ficam sem folha. Eles entram na segunda chamada, se você abrir."
- [x] 17.2 — `Aprovar.tsx`: "lida", "conferida nas questões 3 e 7", "lançada à mão"; "<n> anuladas" por questão
- [x] 17.3 — `docs/interface.md` 1.6 e 1.9
- [x] 17.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx`, `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx` | alterados |
| `apps/web/src/areas/professor/atividades/Aprovar.tsx`, `apps/web/src/areas/professor/atividades/Aprovar.test.tsx`, `apps/web/src/areas/professor/atividades/aprovar.ts` | alterados |
| `e2e/professor-painel-no-papel.spec.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| a confirmação diz quantos ficam sem folha | e2e | o n de `contagens` | n ≠ 0 e ≠ total | `e2e/professor-painel-no-papel.spec.ts › o botão tem 44 px e a confirmação diz quantos ficam sem folha…` (2 de 4: Caio por ler, Dora sem folha); na unidade, `EncerramentoDaAtividade.test.tsx › a confirmação diz a atividade, a turma…` e `› só quem falta ler conta…` |
| duplo clique em confirmar | e2e | um POST | — | o mesmo caso (`dblclick` em "Encerrar e corrigir" da confirmação; `pedidos` com um só) |
| "Encerrar e corrigir" | e2e | 44 px | — | o mesmo caso (`ALVO_DE_TOQUE_PRINCIPAL_PX`), e o do painel de 45 alunos, `› com 45 alunos, o painel cabe…` |
| lote: "lida" | unidade (tela) | — | — | `Aprovar.test.tsx › na aba Outras, a coluna "Como entrou" diz "lida"…`; `e2e/professor-painel-no-papel.spec.ts › cada aluno diz "lida"…` |
| lote: "conferida nas questões 3 e 7" | unidade (tela) | na numeração original | — | `Aprovar.test.tsx › na aba Destaques, a origem vem na linha de cada destaque…`; `aprovar.test.ts › a origem diz "lida", "conferida nas questões 3 e 7"…`; de ponta a ponta, `e2e/professor-painel-no-papel.spec.ts › cada aluno diz "lida"…` (caderno sem embaralhar: Caio resolveu as posições 1 e 3, "conferida nas questões 1 e 3", e Dora a 1, "conferida na questão 1") |
| lote: "lançada à mão" | unidade (tela) | — | — | `Aprovar.test.tsx › na aba Outras, a coluna "Como entrou"…`; a mão antes da conferida, quem prova é `aprovar.test.ts › a origem diz "lida"…` (`conferidas: [3], manual: true`) |
| lote: "<n> anuladas" por questão | unidade (tela) | — | — | `Aprovar.test.tsx › o resumo por questão ganha a coluna "Anuladas"…`; `aprovar.test.ts › "<n> anuladas" por questão…` |
| a prova online não mostra origem | unidade (tela) | a coluna só no papel | um lote online | `Aprovar.test.tsx › a prova online não mostra origem nem anuladas…`, e `› a prova no papel não mostra "Saiu da aba"…` (a avaliativa online continua mostrando) |
| vocabulário no lote | e2e | `VOCABULARIO_DE_NOTA` | — | `e2e/professor-painel-no-papel.spec.ts › cada aluno diz "lida"…` (aba de alunos e resumo) e a confirmação, no primeiro caso |
| cabe a 1366 × 768: o painel e o lote | e2e | `soOPainelDaAbaRola`; no lote, o de `e2e/professor-aprovar.spec.ts` | 45 alunos | `e2e/professor-painel-no-papel.spec.ts › com 45 alunos, o painel cabe…` (12.0, com o 44 px do "Encerrar e corrigir") e `› com 45 alunos o lote não rola de lado…` (como em `professor-aprovar.spec.ts`, o lote é uma página que rola: sem rolagem lateral e com a barra de aprovar dentro da janela, no topo e no fim da rolagem) |
| 360 px sem rolagem horizontal | e2e (`celular`) | idem | — | os mesmos casos, no projeto `celular` (`horizontalOverflow`; no painel, `paginaNaoRola`) |
| `seriousViolations`; foco visível | e2e | — | — | `› o botão tem 44 px e a confirmação diz quantos…` (foco e axe no diálogo) e os dois casos do lote (axe) |
| recomeço: lista recarregada com a confirmação aberta | e2e | o n é o atual | — | `e2e/professor-painel-no-papel.spec.ts › a lista relida com a confirmação aberta troca o n…` (2 → 1, relógio da página); na unidade, `EncerramentoDaAtividade.test.tsx › a lista relida quando a confirmação abre vale mais…` |
| recomeço: falha do encerrar com o diálogo aberto | e2e | o erro sai ao reabrir | — | `e2e/professor-painel-no-papel.spec.ts › a falha de encerrar com o diálogo aberto fica nele…` (503 uma vez, `page.route`) |
| recomeço: segunda pessoa e a mesma entrada | e2e | o lote de outra prova não aparece | — | `e2e/professor-painel-no-papel.spec.ts › a segunda pessoa na mesma aba, com o mesmo endereço do lote…` (a mesma entrada: o recomeço do painel da 12.0, `› a mesma entrada: fechar o painel e abrir de novo…`) |

## Como testar

- Confirmação: `apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx › a confirmação diz a atividade, a
  turma, quantos já enviaram…`
- Lote: `Aprovar.test.tsx › carregando, com o título…`; e2e `e2e/professor-prova.spec.ts › o lote da prova traz "1" na coluna
  "Saiu da aba"…` (uma coluna nova no lote)
- `node tools/ci/e2e.ts --manter-ambiente e2e/professor-painel-no-papel.spec.ts`
- Telas: `professora`, o painel no papel, "Encerrar e corrigir"; depois, `/professor/aprovar/:atividadeAplicadaId`

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 2: "lida" e "anuladas" procurados em `e2e/` antes.

## Fora do escopo desta tarefa

A tela do aluno (18.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| O "Encerrar e corrigir" não foi feito no `PainelNoPapel.tsx`: é o `EncerramentoDaAtividade.tsx` (o mesmo do rodapé do painel da online) que troca o texto pelo `modo`; `PainelNoPapel.tsx` e o `.test.tsx` dele não mudaram | O rodapé do painel ao lado já monta o `EncerramentoDaAtividade`; um segundo botão no painel do papel seria dois "encerrar" na mesma folha. Arquivos fora de "Arquivos previstos": `EncerramentoDaAtividade.tsx`, `AtividadesDaTurma.tsx` (o `oQueFazer`, observação do aviso 2 da 12.0), `painel-no-papel.ts`, `aprovar.ts` e os testes deles, `e2e/support/atividade-db.ts` | `techspec.md` §9, "Encerrar e corrigir e o lote do papel, como construídos na 17.0", itens (a) e (g) |
| O n da confirmação soma `faltam` e `semFolha` | O PRD diz "quantos ficam sem folha"; quem tem folha por ler e quem entrou depois e nunca teve folha são os dois que não têm tentativa, que é o que a segunda chamada convoca (RF18). Só `faltam` esconderia o aluno que entrou na turma depois de aplicar | `techspec.md` §9, item (b) |
| O lote do papel não traz "Saiu da aba": `correcao.service.ts` (arquivo fora de "Arquivos previstos") manda `saidasDaAba` e grava `saidaDaAbaMostrada` só na avaliativa **online** (`mostraASaidaDaAba`) | A prova no papel é sempre avaliativa, e o lote avaliativo levava a coluna (D70) e o registro dizia que ela foi mostrada; sem aba de prova no papel, a tela a esconderia enquanto o registro afirmava o contrário (D56). Caminho (a) da ordem de correção da rodada 1; a tela voltou a mostrar a coluna só quando o lote a traz | `techspec.md` §9, item (e); `cenarios.md` (RF17 e a linha "Lote"); `docs/interface.md` 1.6 |
| O encerrar do papel **não entrou no cenário de carga k6** (`infra/k6/prova-online.js`, `infra/scripts/carga-prova.ts`); a medida foi feita à parte e fica registrada aqui. **O Arquiteto decidiu a divergência da ordem r1 (item 1) pelo caminho (b): a fase no k6 não é da 17.0** | O cenário de carga é infra (as dez escolas, a queda das APIs, o veredito de `conferir-carga-prova.ts`), não está em "Arquivos previstos" e se valida só com o `npm run carga:prova`. Medida (spec temporário, removido, ambiente do e2e, turma de 40 alunos com as 20 respostas lançadas à mão, 20 questões, `POST …/encerrar` cronometrado pelo cliente, dez provas em sequência): **23 a 41 ms, p95 = 41 ms**, bem abaixo dos 2 s da regra 00, item 4; o `duracaoHttp` do servidor não foi lido (a medida inclui a rede local). Sem concorrência entre escolas: a fase no k6, com as dez escolas encerrando ao mesmo tempo, é da F16 e tem dono e momento no `TODO.md` | `techspec.md` §7c, linha "Encerrar no papel"; `cenarios.md` (a linha da medida, em "Carga"); `TODO.md`, a linha nova "Encerrar no papel e online no k6" (a da 7.0, "Na 17.0", fechada) |

## Mutações

--faltando: 0 linhas (39 blocos, 1 motivo)

Termo pré-existente e equivalente: `aplicada.estado === 'aberta'` (linha do `acompanhamento` em `EncerramentoDaAtividade.tsx`) já estava nessa linha antes da 17.0 e é redundante com `aberto`, que só é verdadeiro com a confirmação aberta, e o botão que a abre só existe com a prova aberta; sem ele nenhum caso alcança a diferença.

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx
-{origem !== undefined && <p className="text-sm break-words text-sutil">Como entrou: {textoDaOrigem(origem)}.</p>}
+{<p className="text-sm break-words text-sutil">Como entrou: {textoDaOrigem(origem)}.</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx
-{origem !== undefined && <p className="text-sm break-words text-sutil">Como entrou: {textoDaOrigem(origem)}.</p>}
+{origem !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx
-...(comOrigem ? [{ chave: 'origem', titulo: 'Como entrou', celula: (aluno: CorrecaoDeAluno) => (aluno.origem === undefined ? '' : textoDaOrigem(aluno.origem)) }] : []),
+...(false ? [{ chave: 'origem', titulo: 'Como entrou', celula: (aluno: CorrecaoDeAluno) => (aluno.origem === undefined ? '' : textoDaOrigem(aluno.origem)) }] : []),
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx
-...(comOrigem ? [{ chave: 'origem', titulo: 'Como entrou', celula: (aluno: CorrecaoDeAluno) => (aluno.origem === undefined ? '' : textoDaOrigem(aluno.origem)) }] : []),
+...(comOrigem ? [{ chave: 'origem', titulo: 'Como entrou', celula: (aluno: CorrecaoDeAluno) => (aluno.origem === undefined ? 'sem origem' : textoDaOrigem(aluno.origem)) }] : []),
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx
-...(comAnulada ? [{ chave: 'anuladas', titulo: 'Anuladas', celula: (questao: (typeof resumo.porQuestao)[number]) => textoDasAnuladas(questao.anuladas) }] : []),
+...(false ? [{ chave: 'anuladas', titulo: 'Anuladas', celula: (questao: (typeof resumo.porQuestao)[number]) => textoDasAnuladas(questao.anuladas) }] : []),
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx
-{(comOrigem ? numerosDoLoteNoPapel(dados) : numerosDoLote(dados)).map((numero) => (
+{(numerosDoLote(dados)).map((numero) => (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx
-<p className="text-sm break-words text-apoio">{comAnulada ? explicacoesDoDestaqueComAnulada(aberto.destaque) : explicacoesDoDestaque(aberto.destaque)}</p>
+<p className="text-sm break-words text-apoio">{explicacoesDoDestaque(aberto.destaque)}</p>
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx
-if (estado === 'aberta' && aplicada.modo === 'papel_foto') return TEXTO_DA_PROVA_NO_PAPEL_ABERTA
+if (aplicada.modo === 'papel_foto') return TEXTO_DA_PROVA_NO_PAPEL_ABERTA
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx
-if (estado === 'aberta' && aplicada.modo === 'papel_foto') return TEXTO_DA_PROVA_NO_PAPEL_ABERTA
+if (estado === 'aberta') return TEXTO_DA_PROVA_NO_PAPEL_ABERTA
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx
teste: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx
-const acompanhamento = useQuery({ ...acompanhamentoQueryOptions(aplicada.id), staleTime: 0, enabled: aberto && aplicada.estado === 'aberta' && !noPapel && hasAcompanhamento(aplicada) })
+const acompanhamento = useQuery({ ...acompanhamentoQueryOptions(aplicada.id), staleTime: 0, enabled: aplicada.estado === 'aberta' && !noPapel && hasAcompanhamento(aplicada) })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx
teste: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx
falha: chamada.caminho === LEITURA)).toBe(false)
-const acompanhamento = useQuery({ ...acompanhamentoQueryOptions(aplicada.id), staleTime: 0, enabled: aberto && aplicada.estado === 'aberta' && !noPapel && hasAcompanhamento(aplicada) })
+const acompanhamento = useQuery({ ...acompanhamentoQueryOptions(aplicada.id), staleTime: 0, enabled: aberto && aplicada.estado === 'aberta' && hasAcompanhamento(aplicada) })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx
teste: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx
-const acompanhamento = useQuery({ ...acompanhamentoQueryOptions(aplicada.id), staleTime: 0, enabled: aberto && aplicada.estado === 'aberta' && !noPapel && hasAcompanhamento(aplicada) })
+const acompanhamento = useQuery({ ...acompanhamentoQueryOptions(aplicada.id), staleTime: 0, enabled: aberto && aplicada.estado === 'aberta' && !noPapel })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx
teste: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx
-const folhas = useQuery({ ...folhasQueryOptions(aplicada.id), staleTime: 0, enabled: aberto && aplicada.modo === 'papel_foto' })
+const folhas = useQuery({ ...folhasQueryOptions(aplicada.id), staleTime: 0, enabled: aplicada.modo === 'papel_foto' })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx
teste: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx
falha: chamada.caminho === FOLHAS)).toBe(false)
-const folhas = useQuery({ ...folhasQueryOptions(aplicada.id), staleTime: 0, enabled: aberto && aplicada.modo === 'papel_foto' })
+const folhas = useQuery({ ...folhasQueryOptions(aplicada.id), staleTime: 0, enabled: aberto })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx
teste: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx
-return folhas.data === undefined ? undefined : textoDosSemFolha(folhas.data.contagens)
+return textoDosSemFolha(folhas.data?.contagens ?? { faltam: 3, semFolha: 0 })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx
teste: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx
-const textos = noPapel ? TEXTOS_DO_PAPEL : TEXTOS_DA_ONLINE
+const textos = TEXTOS_DA_ONLINE
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx
teste: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx
-const aviso = noPapel ? avisoDoPapel : avisoDaOnline
+const aviso = avisoDaOnline
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-if (destaque.motivos.includes('padrao_de_erro')) frases.push(EXPLICACAO_DO_PADRAO_COM_ANULADA)
+frases.push(EXPLICACAO_DO_PADRAO_COM_ANULADA)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-if (destaque.origem !== undefined) partes.push(textoDaOrigem(destaque.origem))
+// removida
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-if (lote.comAnulada && destaque.motivos.includes('padrao_de_erro')) partes.push(PISTA_DO_PADRAO_COM_ANULADA)
+if (destaque.motivos.includes('padrao_de_erro')) partes.push(PISTA_DO_PADRAO_COM_ANULADA)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-if (lote.comAnulada && destaque.motivos.includes('padrao_de_erro')) partes.push(PISTA_DO_PADRAO_COM_ANULADA)
+if (lote.comAnulada) partes.push(PISTA_DO_PADRAO_COM_ANULADA)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-if (lote.comSaidas) partes.push(`${ROTULO_DA_SAIDA_DA_ABA}: ${textoDasSaidas(destaque)}`)
+partes.push(`${ROTULO_DA_SAIDA_DA_ABA}: ${textoDasSaidas(destaque)}`)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-return `${String(anuladas)} ${anuladas === 1 ? 'anulada' : 'anuladas'}`
+return `${String(anuladas)} ${'anuladas'}`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-return `conferida ${questoes.length === 1 ? 'na questão' : 'nas questões'} ${listaDeQuestoes.format(questoes)}`
+return `conferida ${'nas questões'} ${listaDeQuestoes.format(questoes)}`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-if (anuladas === undefined || anuladas === 0) return 'Nenhuma'
+if (anuladas === 0) return 'Nenhuma'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-if (anuladas === undefined || anuladas === 0) return 'Nenhuma'
+if (anuladas === undefined) return 'Nenhuma'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-if (resposta.anulada === true) return 'Anulada (conta como erro)'
+// removida
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-return resposta.alternativa === null ? 'Em branco' : letraDaAlternativa(resposta.alternativa)
+return 'Em branco'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-if (resposta.correta) return 'Acertou'
+// removida
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-return resposta.alternativa === null && resposta.anulada !== true ? 'Não respondeu' : 'Errou'
+return resposta.alternativa === null ? 'Não respondeu' : 'Errou'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-return resposta.alternativa === null && resposta.anulada !== true ? 'Não respondeu' : 'Errou'
+return resposta.anulada !== true ? 'Não respondeu' : 'Errou'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-if (origem.manual) return 'lançada à mão'
+// removida
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
-if (origem.conferidas.length === 0) return 'lida'
+// removida
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts
-const quantos = faltam + semFolha
+const quantos = faltam
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts
-if (quantos === 0) return undefined
+// removida
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts
-return quantos === 1 ? '1 aluno fica sem folha. Ele entra na segunda chamada, se você abrir.' : `${String(quantos)} alunos ficam sem folha. Eles entram na segunda chamada, se você abrir.`
+return `${String(quantos)} alunos ficam sem folha. Eles entram na segunda chamada, se você abrir.`
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts
-const mostraASaidaDaAba = (lote: Pick<LoteLido, 'avaliativa' | 'modo'>): boolean => lote.avaliativa && lote.modo !== 'papel_foto'
+const mostraASaidaDaAba = (lote: Pick<LoteLido, 'avaliativa' | 'modo'>): boolean => lote.avaliativa
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/saida-da-aba.int.test.ts
-const mostraASaidaDaAba = (lote: Pick<LoteLido, 'avaliativa' | 'modo'>): boolean => lote.avaliativa && lote.modo !== 'papel_foto'
+const mostraASaidaDaAba = (lote: Pick<LoteLido, 'avaliativa' | 'modo'>): boolean => lote.modo !== 'papel_foto'
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts
-apresentado: loteApresentado({ questoes, alunosDaTurma: lote.alunosDaTurma, correcoes: doLote, respostas, saidaDaAbaMostrada: mostraASaidaDaAba(lote), ...(origens === undefined ? {} : { origens }) }),
+apresentado: loteApresentado({ questoes, alunosDaTurma: lote.alunosDaTurma, correcoes: doLote, respostas, saidaDaAbaMostrada: mostraASaidaDaAba(lote),  }),
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | Confirmar que `PUT …/papel/alunos/:alunoId/respostas` com `alunoId` de outra escola tem teste de integração | Já existe: `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts` (6.0 e 5.0); nada a fazer na 17.0 |
| frontend-reviewer (1ª) | Desligar "Encerrar e corrigir" enquanto `folhas.isFetching` na abertura | Muda comportamento e contrato do diálogo; `TODO.md`, dono Arquiteto (decide se o n precisa estar fresco para confirmar) |
| frontend-reviewer (1ª) | Encurtar `TEXTO_DA_PROVA_NO_PAPEL_ABERTA` (quatro frases) | Preferência de texto, sem RF; `TODO.md` (revisão de textos da 12.0/17.0) |
| frontend-reviewer (1ª) | Fotografar o painel com a confirmação aberta e `/professor/aprovar/:id` a 360 px | Validador (a vitrine não tem prova no papel aplicada) |
| privacy-guardian (1ª) | Na 18.0 e em telas futuras da coordenação, a origem e as conferidas não aparecem fora do lote do professor da turma | Tarefa 18.0 e a validação |
| conformidade-reviewer (1ª) | O lote do papel segue com selo de IA e "Corrigi pelo gabarito…" na voz do Assistente, a confirmação não | Código anterior a esta tarefa e já anotado pelo Orquestrador para relatório; `TODO.md`, dono Arquiteto (decidir uma vez se a correção por gabarito no papel é saída do Assistente) |
| revisor-geral (1ª) | `hasOrigem` descobre o lote do papel pela `origem` dos alunos; lote do papel sem aluno corrigido volta ao jeito da online | Muda o contrato (sinal do lote); `TODO.md`, dono Arquiteto |
| test-engineer (1ª) | `condicoesDaLinha` de `tools/processo/mutacoes.ts` não vê ternário dentro de `${}` | Retrospectiva da funcionalidade |
| revisor-geral, test-engineer, conformidade-reviewer (2ª) | `e2e/professor-painel-no-papel.spec.ts:415`: o comentário diz "que a API ainda manda em todo lote avaliativo"; no papel ela já não manda | Só comentário, mas mexer em arquivo de teste agora caduca `test-engineer` e `revisor-geral`; `TODO.md`, corrigir no próximo toque desse spec (a 18.0 o altera) |
| revisor-geral (2ª) | `Aprovar.tsx`: a importação de `detalheDoDestaque` está fora da ordem alfabética | Só forma, e o lint passou; corrigir no próximo toque do arquivo |
| revisor-geral (2ª) | A pista "Há questão anulada: pode ser a sua decisão" é texto novo de tela | Revisão de textos da 12.0 e da 17.0, já no `TODO.md` |
| revisor-geral, conformidade-reviewer (2ª) | Selo de IA e "Corrigi pelo gabarito…" no lote do papel; `hasOrigem` reconhece o lote do papel pela origem dos alunos | Já no `TODO.md`, dono Arquiteto (ordem da rodada 1) |
| test-engineer (2ª) | Duas linhas novas na tabela "Testes que provam a regra": o lote do papel sem `saidasDaAba` e o registro sem `saidaDaAbaMostrada` (`encerrar-no-papel.int.test.ts › o lote do papel não traz "Saiu da aba"…`); a pista da anulada (`Aprovar.test.tsx › na lista, só o padrão de erro…`, `aprovar.test.ts › o detalhe do destaque na lista…`) | O comportamento já está provado e descrito no `cenarios.md` (RF17) e na `techspec.md` §9 (e). Destino: Validador, que confere RF a RF |
| test-engineer (2ª) | Dizer, no nome ou num comentário de `Aprovar.test.tsx › a prova no papel não mostra "Saiu da aba"…`, que a parte do papel é provada pelo caso de integração | Arquivo de teste; `TODO.md`, próximo toque de `Aprovar.test.tsx` |
| test-engineer (2ª) | O caso da pista na lista conta uma ocorrência; os outros motivos ficam sem a pista na unidade | Nada a fazer, ele mesmo diz |
| frontend-reviewer (2ª) | Fotografar na validação, a 1366 e a 360 px, a linha fechada do padrão de erro com a pista (pode ocupar três linhas) | Validador |
| frontend-reviewer (2ª) | Desligar o confirmar enquanto `folhas.isFetching`; encurtar `TEXTO_DA_PROVA_NO_PAPEL_ABERTA` | Já no `TODO.md` (rodada 1) |
| infra-guardian (2ª) | Citar a fase do encerrar em `docs/infra.md` §10 ou na entrada da F16 do `ROADMAP.md`; ler o p95 em `duracaoHttp` no servidor na fase da F16 | Arquiteto da F16, junto da linha do `TODO.md` |
| tenancy-guardian (2ª) | Confirmar que o lote da online segue trazendo `saidasDaAba` e gravando `saidaDaAbaMostrada` | Já provado: `saida-da-aba.int.test.ts:300` (conformidade e test-engineer conferiram) |
| privacy-guardian (2ª) | Na 18.0 e na coordenação, "como entrou" e a pista só no lote do professor da turma | Tarefa 18.0 e validação (já na tabela do `17_task.md`) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 08:49:49 | 2026-11-30 08:50:08 | `tenancy-guardian` | 1 | APROVADO | a7f8be257c10ac543 |
| 2026-11-30 08:49:42 | 2026-11-30 08:50:14 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | ac172d9f9a6bd3620 |
| 2026-11-30 08:49:51 | 2026-11-30 08:50:25 | `privacy-guardian` | 1 | APROVADO | a653c4f07240f5f9e |
| 2026-11-30 08:49:39 | 2026-11-30 08:50:32 | `conformidade-reviewer` | 1 | APROVADO | aa88fba73c922b023 |
| 2026-11-30 08:49:54 | 2026-11-30 08:50:49 | `infra-guardian` | 1 | REPROVADO | ace058825edf841b9 |
| 2026-11-30 08:49:46 | 2026-11-30 08:50:58 | `revisor-geral` | 1 | REPROVADO | a380c555819daf4f6 |
| 2026-11-30 08:49:44 | 2026-11-30 08:51:40 | `test-engineer` | 1 | REPROVADO | a88e2a5bb215f08e9 |
| 2026-11-30 09:22:22 | 2026-11-30 09:22:58 | `infra-guardian` | 2 | APROVADO | a3b63a6a6af3d8e43 |
| 2026-11-30 09:22:30 | 2026-11-30 09:23:05 | `revisor-geral` | 2 | APROVADO | a226080f45d558607 |
| 2026-11-30 09:22:45 | 2026-11-30 09:23:09 | `frontend-reviewer` | 2 | APROVADO | aab31e645dcf01a65 |
| 2026-11-30 09:22:56 | 2026-11-30 09:23:11 | `tenancy-guardian` | 2 | APROVADO | a230891da10aa7107 |
| 2026-11-30 09:23:01 | 2026-11-30 09:23:26 | `privacy-guardian` | 2 | APROVADO | a3c754fe62fb3b004 |
| 2026-11-30 09:22:51 | 2026-11-30 09:23:31 | `conformidade-reviewer` | 2 | APROVADO | a5f470ded91f23cba |
| 2026-11-30 09:22:37 | 2026-11-30 09:24:10 | `test-engineer` | 2 | APROVADO | a149387a915476afb |
