# Tarefa 4.0 — Aplicar com rubrica e correção cega, e a prova traz as discursivas

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 2.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** pequeno

## Objetivo

O professor aplica online uma atividade com discursiva escolhendo se o aluno lê a rubrica e se a correção é cega (os dois
ligados por padrão); a segunda chamada herda as duas escolhas, com semente própria; o papel com discursiva é recusado; e
`GET :id/prova` traz as discursivas, sem a rubrica quando escondida, com o texto já salvo.

## Contexto necessário

- `techspec.md` §3 (`atividade_aplicada`: as colunas e "nunca sai da API"), §4 (linhas do `POST /v1/atividades-aplicadas` e do
  `GET …/prova`), §5.2, §7 ("DTO de saída")
- `prd.md` RF7, RF13 (o padrão), RF10 (a prova não oferece o Tutor na discursiva: a resposta não marca a discursiva como
  questão do Tutor)
- `cenarios.md` §1 (RF7 nas três linhas, a segunda chamada, a linha RF13 "`semente_da_cega` não aparece"), §2 (`prova`)
- `.claude/rules/10`, `20` (item 4)
- Código: `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts` (o `aplicar`, 94–121, e o ramo do papel);
  `segunda-chamada.service.ts` (o que a segunda chamada copia da original); `minha-atividade.service.ts:182` (`prova`)

## Subtarefas

- [x] 4.1 — `aplicar` grava `mostrar_rubrica` e `correcao_cega` (padrão `true` no contrato da 2.0); sem discursiva, os dois ficam
  no padrão e não mudam nada
- [x] 4.2 — `modo = 'papel_foto'` com discursiva: `MODO_INVALIDO`, sem nada gravado (até a F6f)
- [x] 4.3 — A segunda chamada copia `mostrar_rubrica` e `correcao_cega` da original; a semente nasce do default (outra)
- [x] 4.4 — `GET :id/prova`: `discursivas` com número, formato, enunciado, gênero, motivador, limite, a rubrica só com
  `mostrar_rubrica`, e o `texto` e a `sequencia` salvos do aluno da sessão; a habilidade não sai (como na objetiva); nunca a
  semente
- [x] 4.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts` | alterado |
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts` | alterado |
| `apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts` | alterado |
| `apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `mostrarRubrica` falso | integração | `prova` sem `rubrica` | verdadeiro traz | `discursiva/aplicar-com-discursiva.int.test.ts › com a rubrica escondida a prova traz as discursivas sem a rubrica…` |
| aplicar sem as duas chaves | integração | os dois `true`: a prova traz a rubrica, a coluna `correcao_cega` é `true` | `.default(false)` deixa vermelho | `discursiva/aplicar-com-discursiva.int.test.ts › sem as duas chaves no corpo, a rubrica fica à vista…`; o outro lado em `› na atividade sem discursiva o pedido não muda as duas escolhas…` |
| segunda chamada de uma aplicação com a rubrica escondida e sem cega | integração | herda os dois | a semente é outra (lida no banco) | `discursiva/aplicar-com-discursiva.int.test.ts › a segunda chamada herda a rubrica escondida e a correção sem cega, e nasce com outra semente` |
| papel com discursiva | integração | `MODO_INVALIDO`, sem aplicação nem folha | papel só com objetiva aplica | `discursiva/aplicar-com-discursiva.int.test.ts › no papel, a atividade com discursiva é MODO_INVALIDO sem aplicação, versão, folha nem auditoria; a só com objetiva se aplica no papel` |
| texto salvo (inserido no banco) | integração | `prova` devolve texto e `sequencia` do aluno da sessão | o do colega da mesma aplicação não vem | `discursiva/aplicar-com-discursiva.int.test.ts › o texto salvo volta com a sequência para o aluno da sessão, na leitura e na retomada…` |
| redação | integração | tema, gênero, motivador, limite de 5.000 | | `discursiva/aplicar-com-discursiva.int.test.ts › a redação vem com o tema, o gênero, o texto motivador e o limite de 5.000…` |
| numeração: 3 objetivas e 2 discursivas, com "embaralhar questões" | integração | as objetivas trocam de ordem, as discursivas seguem 4 e 5 | embaralhar as discursivas junto deixa vermelho | `discursiva/aplicar-com-discursiva.int.test.ts › com 3 objetivas e 2 discursivas e as questões embaralhadas…` |
| a semente | integração | não está no corpo de `prova`, do `aplicar` nem da listagem | | `discursiva/aplicar-com-discursiva.int.test.ts › a semente da correção cega não está no corpo do aplicar, da listagem nem da prova` |
| a habilidade da discursiva | integração | não sai na prova | | `discursiva/aplicar-com-discursiva.int.test.ts › a habilidade da discursiva não sai na prova` |
| isolamento de `prova` (§2): escola B, ano anterior, outra turma, sem ano em curso, id malformado | integração | 404 igual | | `discursiva/aplicar-com-discursiva.int.test.ts › a escola B, o aluno de outra turma, a aplicação do ano anterior e o id malformado respondem o 404 do inexistente`; `› a escola sem ano letivo em curso responde o mesmo 404`; `› o repository, sozinho: o texto salvo de outra escola e o do ano anterior não voltam…` |
| plano da leitura do texto salvo (regra 80, item 8; autoconferência 5) | integração | o `EXPLAIN` do `.toSQL()` do repository entra pela chave única | volume de 200 aplicações da turma, na transação desfeita | `discursiva/aplicar-com-discursiva.int.test.ts › o `EXPLAIN` da consulta do repository entra pela chave única da resposta…` |

## Como testar

- Aplicar e a prova: `apps/api/src/atividade/atividade.int.test.ts › a prova traz número, enunciado, alternativas… e nada do
  gabarito…` (139) e `› só atividade objetiva se aplica…` (92).
- Segunda chamada: `apps/api/src/atividade/segunda-chamada.int.test.ts › com o lote da original aprovado, a segunda chamada…`
  (314), e o `beforeAll` dele para montar a original encerrada.
- Numeração: `apps/api/src/atividade/embaralhamento.int.test.ts › sorteio fixo, dois alunos…` (127).
- Papel: `apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões…` (138), para o corpo do pedido.
- Isolamento: `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › escola sem ano letivo em curso…`
  (138).
- Montagem: `apps/api/test/atividade.fixture.ts` (`aplicarAtividade` com o `prova` extra, `alunosComSessao`).
- Comando: `npx vitest run --project integracao apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

Gravar o texto (5.0; o teste de ida e volta é de lá); os interruptores na tela (11.0); a prova do aluno na tela (12.0).

## Divergências resolvidas nesta tarefa

nenhuma

## Mutações

--faltando: 0 linhas (33 blocos, 3 motivos)

Sem bloco próprio, com o motivo:

- `conteudo.discursivas === undefined` (`textosDasDiscursivas`): só poupa uma ida ao banco na prova sem discursiva; sem a condição a consulta volta vazia e a resposta é a mesma. O bloco que troca o ramo inteiro por `[]` prova a leitura.
- `jsonb_array_length(... -> 'discursivas')` (`artefatoParaAplicar`): é o valor que o bloco do `discursivas: 0` zera.
- A habilidade e a semente não têm cláusula: a discursiva é copiada campo a campo, o `discursivaDaProvaSchema` é estrito, e `semente_da_cega` não é lida por nenhuma consulta desta tarefa.

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › no papel, a atividade com discursiva é MODO_INVALIDO
-    return linha === undefined ? undefined : { id: linha.id, tipo: linha.tipo, disciplinaId: linha.disciplinaId, versaoAdaptada: linha.origemId !== null, entregaEstado: linha.entregaEstado, questoes: linha.questoes ?? 0, discursivas: linha.discursivas ?? 0 }
+    return linha === undefined ? undefined : { id: linha.id, tipo: linha.tipo, disciplinaId: linha.disciplinaId, versaoAdaptada: linha.origemId !== null, entregaEstado: linha.entregaEstado, questoes: linha.questoes ?? 0, discursivas: 0 }
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › no papel, a atividade com discursiva é MODO_INVALIDO
-      if (comDiscursiva && pedido.modo === 'papel_foto') throw new DomainException(ErrorCode.MODO_INVALIDO)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › no papel, a atividade com discursiva é MODO_INVALIDO
-      if (comDiscursiva && pedido.modo === 'papel_foto') throw new DomainException(ErrorCode.MODO_INVALIDO)
+      if (pedido.modo === 'papel_foto') throw new DomainException(ErrorCode.MODO_INVALIDO)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › sem as duas chaves no corpo, a rubrica fica à vista
-      if (comDiscursiva && pedido.modo === 'papel_foto') throw new DomainException(ErrorCode.MODO_INVALIDO)
+      if (comDiscursiva) throw new DomainException(ErrorCode.MODO_INVALIDO)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › no papel, a atividade com discursiva é MODO_INVALIDO
-      const comDiscursiva = alvo.discursivas > 0
+      const comDiscursiva = alvo.discursivas > 1
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › no papel, a atividade com discursiva é MODO_INVALIDO
-      if (comDiscursiva && pedido.modo === 'papel_foto') throw new DomainException(ErrorCode.MODO_INVALIDO)
       // No papel, versões são cadernos diferentes: mais versões que ordens distintas (n! só com as questões embaralhadas) é a mesma prova repetida, e o pedido não passa (Tech Spec §4 e §5, passo 1). É a conferência compartilhada da tela, agora com as questões do artefato lido com escopo (nunca as do corpo); sem campo, porque a conta depende delas. Fora do papel a chamada repete a do contrato (o `superRefine` do corpo) e não recusa nada a mais: não tire uma das duas, ou a conta da tela e a da API divergem.
       if (camposInvalidosDaProva({ ...pedido, questoes: alvo.questoes }).length > 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+      if (comDiscursiva && pedido.modo === 'papel_foto') throw new DomainException(ErrorCode.MODO_INVALIDO)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › na atividade sem discursiva o pedido não muda as duas escolhas
-      const escolhas = comDiscursiva ? { mostrarRubrica: pedido.mostrarRubrica, correcaoCega: pedido.correcaoCega } : {}
+      const escolhas = { mostrarRubrica: pedido.mostrarRubrica, correcaoCega: pedido.correcaoCega }
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › com a rubrica escondida a prova traz as discursivas sem a rubrica
-      const escolhas = comDiscursiva ? { mostrarRubrica: pedido.mostrarRubrica, correcaoCega: pedido.correcaoCega } : {}
+      const escolhas = {}
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › com a rubrica escondida a prova traz as discursivas sem a rubrica
-        mostrarRubrica: nova.mostrarRubrica,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › com a rubrica escondida a prova traz as discursivas sem a rubrica
-        correcaoCega: nova.correcaoCega,
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › sem as duas chaves no corpo, a rubrica fica à vista
-    mostrarRubrica: z.boolean().default(true),
+    mostrarRubrica: z.boolean().default(false),
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › sem as duas chaves no corpo, a rubrica fica à vista
-    correcaoCega: z.boolean().default(true),
+    correcaoCega: z.boolean().default(false),
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › a segunda chamada herda a rubrica escondida e a correção sem cega
-        mostrarRubrica: atividadeAplicada.mostrarRubrica,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › a segunda chamada herda a rubrica escondida e a correção sem cega
-        correcaoCega: atividadeAplicada.correcaoCega,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › a segunda chamada herda a rubrica escondida e a correção sem cega
-        mostrarRubrica: original.mostrarRubrica,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › a segunda chamada herda a rubrica escondida e a correção sem cega
-        correcaoCega: original.correcaoCega,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › com a rubrica escondida a prova traz as discursivas sem a rubrica
-        mostrarRubrica: atividadeAplicada.mostrarRubrica,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › o texto salvo volta com a sequência para o aluno da sessão
-      .where(this.#minha(respostaDiscursiva, atividadeAplicadaId))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › o repository, sozinho: o texto salvo de outra escola e o do ano anterior não voltam
falha: contexto(a.escolaId, b.anoLetivoId, alunoDaB)
-    return and(eq(tabela.escolaId, requireEscolaId()), eq(tabela.anoLetivoId, requireAnoEmCurso()), eq(tabela.atividadeAplicadaId, atividadeAplicadaId), eq(tabela.alunoId, requestSessao().usuarioId))
+    return and(eq(tabela.anoLetivoId, requireAnoEmCurso()), eq(tabela.atividadeAplicadaId, atividadeAplicadaId), eq(tabela.alunoId, requestSessao().usuarioId))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › o repository, sozinho: o texto salvo de outra escola e o do ano anterior não voltam
falha: contexto(escola.escolaId, escola.anoLetivoId, aluno)
-    return and(eq(tabela.escolaId, requireEscolaId()), eq(tabela.anoLetivoId, requireAnoEmCurso()), eq(tabela.atividadeAplicadaId, atividadeAplicadaId), eq(tabela.alunoId, requestSessao().usuarioId))
+    return and(eq(tabela.escolaId, requireEscolaId()), eq(tabela.atividadeAplicadaId, atividadeAplicadaId), eq(tabela.alunoId, requestSessao().usuarioId))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › o texto salvo volta com a sequência para o aluno da sessão
-    return and(eq(tabela.escolaId, requireEscolaId()), eq(tabela.anoLetivoId, requireAnoEmCurso()), eq(tabela.atividadeAplicadaId, atividadeAplicadaId), eq(tabela.alunoId, requestSessao().usuarioId))
+    return and(eq(tabela.escolaId, requireEscolaId()), eq(tabela.anoLetivoId, requireAnoEmCurso()), eq(tabela.alunoId, requestSessao().usuarioId))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › o texto salvo volta com a sequência para o aluno da sessão
-    return and(eq(tabela.escolaId, requireEscolaId()), eq(tabela.anoLetivoId, requireAnoEmCurso()), eq(tabela.atividadeAplicadaId, atividadeAplicadaId), eq(tabela.alunoId, requestSessao().usuarioId))
+    return and(eq(tabela.escolaId, requireEscolaId()), eq(tabela.anoLetivoId, requireAnoEmCurso()), eq(tabela.atividadeAplicadaId, atividadeAplicadaId))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › o texto salvo volta com a sequência para o aluno da sessão
-  return conteudo.discursivas === undefined ? [] : atividades.respostasDiscursivas(atividadeAplicadaId)
+  return []
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › com 3 objetivas e 2 discursivas e as questões embaralhadas
-    const numero = conteudo.questoes.length + indice + 1
+    const numero = indice + 1
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › a redação vem com o tema
-      genero: discursiva.genero,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › a redação vem com o tema
-      textoMotivador: discursiva.textoMotivador,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › com a rubrica escondida a prova traz as discursivas sem a rubrica
falha: not.toContain(SENTINELA_DA_RUBRICA)
-      rubrica: mostrarRubrica ? discursiva.rubrica : undefined,
+      rubrica: discursiva.rubrica,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › sem as duas chaves no corpo, a rubrica fica à vista
-      rubrica: mostrarRubrica ? discursiva.rubrica : undefined,
+      rubrica: undefined,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › o texto salvo volta com a sequência para o aluno da sessão
-      texto: salvo?.texto ?? '',
+      texto: '',
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › o texto salvo volta com a sequência para o aluno da sessão
-      sequencia: salvo?.sequencia ?? null,
+      sequencia: salvo?.sequencia || null,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › com a rubrica escondida a prova traz as discursivas sem a rubrica
falha: not.toContain(SENTINELA_DA_RUBRICA)
-      discursivas: discursivasDaProva(conteudo, prova.mostrarRubrica, textos),
+      discursivas: discursivasDaProva(conteudo, true, textos),
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › o texto salvo volta com a sequência para o aluno da sessão
       const conteudo = conteudoDeAtividadeSchema.parse(prova.conteudo)
-      const textos = await textosDasDiscursivas(atividades, id, conteudo)
+      const textos: TextoDaDiscursivaLido[] = []
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts › o texto salvo volta com a sequência para o aluno da sessão
       const respostas = await atividades.respostas(id)
-      const textos = await textosDasDiscursivas(atividades, id, conteudo)
+      const textos: TextoDaDiscursivaLido[] = []
```

## Recomendações sem aplicar

Da ordem `.processo/ordens/4_task-r1.md`.

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `conformidade-reviewer` (1ª) 1; `revisor-geral` (1ª) 1; `test-engineer` (1ª) 3 | A auditoria `atividade.aplicada` (e a `atividade.segunda_chamada_aplicada`, citada pelo `conformidade-reviewer`) não guarda `mostrarRubrica` nem `correcaoCega` | `TODO.md` (dono: tarefa 9.0 da discursiva-e-redacao, como o `revisor-geral` sugere). Muda o registro de auditoria; a Tech Spec §7, linha "Auditoria", lista "reabertura; aprovação já audita" |
| `privacy-guardian` (1ª) 1; `infra-guardian` (1ª) 2; `revisor-geral` (1ª) 4 | Trava (lint ou teste de arquitetura), ou caminho só de teste, para o método de repository público só para o `EXPLAIN`; o padrão tem precedente em `contestacao.repository.ts:109` e `gabarito.repository.ts:126` | `TODO.md`: é trava nova, que alcança repositories fora desta tarefa |
| `privacy-guardian` (1ª) 2 | Teste que prove que o texto do aluno não aparece no `depois` de nenhuma auditoria nem no corpo de erro | Corpo de erro: tarefa 5.0 (subtarefa 5.3 e linha "log dos três recusados"). A parte do `depois` da auditoria: `TODO.md` (dono: tarefa 5.0) |
| `infra-guardian` (1ª) 1 | Pular a leitura dos textos quando a tentativa foi criada no mesmo pedido, em `comecar` | `TODO.md` (dono: tarefa 5.0, que grava o texto e corre a carga). O ganho é de consultas vazias pelo índice ("O custo é baixo", nas palavras do revisor), e a resposta da rota não muda |
| `infra-guardian` (1ª) 3 | O cenário `prova-online.js` e o alerta `prova-put-p95` ficam para a 5.0; a validação confirma | Tarefa 5.0 (subtarefas 5.4 e 5.5 e a linha "carga [C]") |
| `revisor-geral` (1ª) 2 | A linha "Subagentes obrigatórios" mudou na própria implementação; o cabeçalho deveria mudar pelo Orquestrador | Recusada: os dois acrescentados já são cobrados pelo caminho (`tools/processo/guardioes-por-caminho.ts` pede os quatro guardiões para arquivo de `apps/`), e a linha não deixou de pedir ninguém |
| `revisor-geral` (1ª) 3 | Escrever a condição de `textosDasDiscursivas` no ponto da chamada | Recusada: "A versão atual também é legível, então isto é só gosto", nas palavras do revisor |
| `test-engineer` (1ª) 1 | A §2 do `cenarios.md` pede para `prova` também turma sem vínculo, vínculo encerrado e vínculo pendente ou contestado; confirmar que `discursiva-isolamento.int.test.ts` cobre | `TODO.md` (dono: tarefa 5.0, que cria o arquivo). Nas tabelas de teste da 5.0, 7.0 e 8.0 a Mesa não achou linha que ponha `prova` nessas variantes (a da 5.0 é "isolamento do `PUT`") |
| `test-engineer` (1ª) 2 | Bloco de mutação específico para cada termo, se o `#minha` um dia for separado | Recusada: é condicional, e o `#minha` não foi separado |
| `test-engineer` (1ª) 4 | A semente também procurada no corpo de `GET :id/correcao` | Tarefa 7.0 (linha "a semente": "ausente de toda rota sobre a aplicação") |

Da ordem `.processo/ordens/4_task-r2.md` (aprovação final).

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `test-engineer` (2ª) 1 | "A linha 122 não prova sozinha o escopo de `artefatoParaAplicar` [...] A linha prova a ordem das conferências, e não o escopo do artefato. Se a ideia é que ela prove também o escopo, falta um bloco de mutação que tire o `escolaId` de `artefatoParaAplicar` com um cenário em que a segunda conferência não segure o pedido. Do contrário, basta dizer no comentário da linha que ela guarda a ordem." | `TODO.md` (dono: Implementador, na próxima tarefa que tocar `aplicar-com-discursiva.int.test.ts`) |
| `test-engineer` (2ª) 2 | "As contagens de \"sem aplicação, versão, folha nem auditoria\" (linhas 114-118) rodam antes da chamada da escola B, então não alcançam um efeito dela. [...] Uma contagem depois da linha 122 fecharia isso." | `TODO.md`, na mesma entrada da linha acima |
| `test-engineer` (2ª) 3 | O vínculo encerrado, pendente ou contestado no `prova` "ficou com a 5.0, e a validação confirma lá" | Já registrado no `TODO.md` pela 1ª rodada (dono: tarefa 5.0) |
| `revisor-geral` (2ª) | A trava para método de repository público só para o `EXPLAIN` ficou para a retro; "o `@internal` é só convenção" | Já registrado no `TODO.md` pela 1ª rodada (dono: retro da discursiva-e-redacao) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 22:48:37 | 2026-12-05 22:49:12 | `tenancy-guardian` | 1 | APROVADO | ab84cfe520dea5d27 |
| 2026-12-05 22:48:41 | 2026-12-05 22:49:13 | `conformidade-reviewer` | 1 | APROVADO | adecf0c21823fd8d3 |
| 2026-12-05 22:48:39 | 2026-12-05 22:49:28 | `privacy-guardian` | 1 | APROVADO | ab25c43f21e4af341 |
| 2026-12-05 22:48:43 | 2026-12-05 22:49:34 | `infra-guardian` | 1 | APROVADO | ac4a92a6872bd70ed |
| 2026-12-05 22:48:47 | 2026-12-05 22:50:00 | `revisor-geral` | 1 | APROVADO | a6f5e6ea769416f44 |
| 2026-12-05 22:48:45 | 2026-12-05 22:50:26 | `test-engineer` | 1 | APROVADO | a47d1c9cb52f549ce |
| 2026-12-05 23:03:47 | 2026-12-05 23:04:03 | `revisor-geral` | 2 | APROVADO | a1ff7aba65ee5ab74 |
| 2026-12-05 23:03:39 | 2026-12-05 23:04:20 | `test-engineer` | 2 | APROVADO | a66c645082808d8ba |
