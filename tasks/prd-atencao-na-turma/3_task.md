# Tarefa 3.0 — `GET /v1/turmas/:id/atencao`: quem precisa de atenção, com o motivo

**Funcionalidade:** atencao-na-turma · **Depende de:** 1.0, 2.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

A professora lê, pela API, quem cumpre a D88 nas disciplinas dela, em ordem de nome, com os motivos.

## Contexto necessário

- `techspec.md` §1, §4, §5 (alcance, passos 1 a 4), §6, §7, §7b
- `prd.md` RF1, RF5, §6 e §7 (bordas 1, 2, 4 e 5)
- `cenarios.md` §1 (RF1, RF5) e §2
- `.claude/rules/10`, `20`, `70` (itens 2 e 7), `80` (item 8)
- `apps/api/src/atividade/desempenho/desempenho.repository.ts`: `disciplinasDaProfessora` (o alcance, reaproveitado) e
  `acertosPorAlunoEHabilidade` (o fato (a))
- `envioDaTentativa` (2.0), **não** `quemEnviou`

## Subtarefas

- [x] 3.1 — `atencao.repository.ts`: os fatos (d), (b), (a), (c) da §5.1, nessa ordem; toda consulta e todo `join` com
  `requireEscolaId()` e `requireAnoEmCurso()`
- [x] 3.2 — `atencao.service.ts`: `alcanceDe(papel, 'atencao_na_turma', 'ler')`; alcance primeiro (lista vazia →
  `NAO_ENCONTRADO`); transação `repeatable read, read only`; `abaixoDaMetade`, `atividadesDevidas` e a entrega por
  `envioDaTentativa` **com limite `null`** (o limite efetivo é a 4.0); só vínculo `confirmado` e usuário ativo
- [x] 3.3 — `atencao.controller.ts` com `IdPipe` e `no-store`; teto de 200 cortado depois dos motivos, com `truncada`;
  registro em `atividade.module.ts`
- [x] 3.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atencao/atencao.repository.ts` | novo |
| `apps/api/src/atividade/atencao/atencao.service.ts` | novo |
| `apps/api/src/atividade/atencao/atencao.controller.ts` | novo |
| `apps/api/src/atividade/atencao/atencao.int.test.ts` | novo |
| `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` | novo |
| `apps/api/src/atividade/atividade.module.ts` | alterado |

## Testes que provam a regra

Linhas de `cenarios.md` §1 e §2, com a mutação de lá.

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| dois lotes aprovados em EF07MA01 | integração | motivo (1, 4, 2 atividades) | colega com 3 de 4 fora | `atencao.int.test.ts › dois lotes aprovados em EF07MA01 com 1 de 4` |
| um lote aprovado e um pendente | integração | só `aprovada` conta | 0 de 4 no pendente | `atencao.int.test.ts › um lote aprovado e outro pendente: só o aprovado conta` |
| encerrada sem tentativa | integração | `nao_enviou`, título, `encerradaEm` | | `atencao.int.test.ts › encerrada sem tentativa: nao_enviou com o título e o encerramento` |
| encerrada com o aluno no tempo | integração | sem `nao_enviou` | correção ativa e suspensa | `atencao.int.test.ts › encerrada pela professora com o aluno no tempo, sem envio`; `› encerrada com o aluno no tempo e a correção de objetiva suspensa` |
| segunda chamada aberta, no tempo | integração | segue `nao_enviou` | limite base adiante (com `null` nada muda) | `atencao.int.test.ts › segunda chamada aberta com a tentativa começada e no tempo` |
| idem, enviada pelo aluno | integração | sai | | o mesmo caso |
| papel: folha lançada; não lançada | integração | entrega; `nao_enviou` | | `atencao.int.test.ts › prova no papel: a folha lançada é entrega` |
| borda 1: convocado e não convocado | integração | os dois seguem | | `atencao.int.test.ts › borda 1: com a segunda chamada aberta` |
| só a adaptada enviada | integração | sem motivo | | `atencao.int.test.ts › só a versão adaptada enviada: sem nao_enviou`; `› o acerto na original e na adaptada é de uma atividade só` |
| adaptada aberta | integração | ninguém tem motivo | | `atencao.int.test.ts › original encerrada e adaptada aberta` |
| chegou depois; mesmo instante | integração | borda 4 | `>=` | `atencao.int.test.ts › borda 4: quem chegou depois`; `› o vínculo sem decidido_em vale desde a criação dele` |
| saiu e voltou à turma | integração | vale o `decidido_em` atual | atividade aplicada entre o primeiro vínculo e a volta, não devida | `atencao.int.test.ts › quem saiu e voltou à turma` |
| homônimos | integração | ordem pelos ids ordenados | | `atencao.int.test.ts › a ordem é a do nome e, no nome repetido, a dos ids`; os motivos: `› os motivos saem na ordem` |
| transferido; desativado | integração | fora | o transferido tem motivo na turma antiga | `atencao.int.test.ts › o transferido e o desativado ficam fora`; `› o acerto que o aluno teve em outra turma não entra na lista desta` |
| sinal `travou` e saídas da aba | integração | fora | aluno acima da metade | `atencao.int.test.ts › o sinal travou do Tutor e as saídas da aba não são motivo` |
| 201 alunos | integração | 200 e `truncada` | | `atencao.int.test.ts › o teto: 201 alunos com motivo saem 200` |
| recorrigido pendente | integração | vale o aprovado anterior | depois, o novo | `atencao.int.test.ts › o gabarito corrigido: com o recorrigido pendente` |
| RF5, professora só de Física | integração | nada de Matemática | um caso por fato; a das duas vê os quatro | `atencao.int.test.ts › o lote de Química aprovado abaixo da metade não aparece`; `› a atividade de Química encerrada sem envio não aparece`; `› a tentativa enviada em Química não é entrega de Física` (a contestação é da ficha, 6.0) |
| `no-store` | integração | o cabeçalho | | `atencao.int.test.ts › a resposta sai com Cache-Control: no-store` |
| §2 turma da escola B pelo token da A | integração | `NAO_ENCONTRADO` igual ao inexistente | | `atencao-isolamento.int.test.ts › a turma da escola B pelo token da A` |
| §2 vínculo da professora encerrado nesta, aberto em outra | integração | idem | | `atencao-isolamento.int.test.ts › o vínculo da professora encerrado nesta turma` |
| §2 vínculo `pendente`; `contestado` | integração | idem | | `atencao-isolamento.int.test.ts › o vínculo pendente e o contestado não dão a leitura` |
| §2 escola sem ano em curso | integração | idem | | `atencao-isolamento.int.test.ts › a escola sem ano em curso` |
| §2 `:id` malformado | integração | idem | | `atencao-isolamento.int.test.ts › o :id malformado responde como a inexistente` |
| §2 repository com escola ou ano trocados | integração | nada, método a método | | `atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B` |
| §2 coordenação, aluno, rede | integração | `NAO_ENCONTRADO` | | `atencao-isolamento.int.test.ts › a coordenação e o aluno não têm a rota`; `› chamado direto, o service recusa coordenação, aluno e rede` |
| o repository não lê `sinal_tutor`, `mensagem_tutor`, `saida_da_aba` | leitura | §5.1 | | `atencao.int.test.ts › o repository e o service da atenção não leem o sinal do Tutor` |
| a lista fecha num instante só | integração | `repeatable read, read only` (§5.1) | entrega gravada com a leitura parada no fato (c) | `atencao.int.test.ts › a lista fecha num instante só`; `› os fatos são lidos numa transação repeatable read, read only` |
| a leitura não grava nada; turma sem aplicação | integração | nenhuma linha de auditoria; sem consulta de tentativa | a mesma escola já tem auditoria; a turma com aplicação consulta uma vez | `atencao.int.test.ts › a leitura não grava nada`; `› a turma sem aplicação não consulta as tentativas` |

## Como testar

- Montagem: `apps/api/test/atividade.fixture.ts` (as funções do cabeçalho de `cenarios.md`).
- Correção suspensa: `atividade.int.test.ts:531`. Papel: `prova-no-papel/aplicar-no-papel.int.test.ts`.
- Isolamento: `atividade-isolamento.int.test.ts:161`; `segunda-chamada.int.test.ts:415` e `:425`.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/atencao/`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

**Plano.** `atencao.repository.ts` (quatro leituras: `alunos`, `aplicacoes`, `acertos`, `tentativas`), `atencao.service.ts`
(alcance, transação, `motivosDosAlunos`, que a ficha reaproveita), `atencao.controller.ts`, registro no módulo, os dois
arquivos de integração e a rota na lista fechada de `input-boundary-late-modules.int.test.ts`.

1. **Mutações:** um bloco por termo de escopo e de filtro de cada consulta; as junções que a chave composta já prende vão
   com o motivo. Entram também a transação (`repeatable read`, `read only`), o `no-store`, o `IdPipe`, a ordem e o teto.
2. **Texto na tela:** nenhum; a tarefa não tem tela.
3. **O que distingue:** o aluno em outra turma com acerto lá, o professor com vínculo na turma, a aplicação da segunda
   chamada encerrada depois, o encerramento mais tarde ora na adaptada, ora na original, os homônimos comparados pelos ids
   ordenados.
4. **Checagem anterior:** o alcance do service se prova com a sessão da própria professora e o papel trocado, que sem ele
   leria os dados; cada caso de ausência tem na mesma resposta um aluno que aparece.
5. **Resultado:** as asserções comparam o corpo da resposta inteiro (ids, ordem e motivos).
6. **Guarda nova:** nenhuma.
7. **Comentários:** conferidos contra o código antes da rodada; o limite efetivo é dito como da 4.0.
8. **Divergência:** `encerradaEm` com mais de uma aplicação, a ordem dos motivos e o `desde` sem `decidido_em`, que a
   Tech Spec não fixava (tabela abaixo).
9. **Peça que já existe:** `disciplinasDaProfessora`, `descricoesDasHabilidades`, `abaixoDaMetade`, `atividadesDevidas`,
   `envioDaTentativa`, `alcanceDe`, `IdPipe`.
10. **Concorrência:** a rota só lê. A corrida é a leitura contra uma entrega gravada no meio, com a ordem forçada por
    `lock table` e `esperarNaTrava`.
11. **Isolamento:** cada método novo com todo id da B no contexto da A, e com o ano trocado.
12. **Guardiões:** `tenancy`: escopo no repository, alcance antes, `NAO_ENCONTRADO` igual. `privacy`: DTO estrito,
    `no-store`, só id e nome, sem log, sem auditoria (regra 20, item 10: o professor da própria turma). `conformidade`:
    só correção aprovada e entrega; nada do Tutor, da saída da aba, de posição ou nota.
13. **Medida:** é a 4.3.

## Fora do escopo desta tarefa

O limite efetivo e a medida de tempo (4.0); a ficha (5.0, 6.0); `/evolucao` (7.0); a tela (9.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A ordem dos motivos: habilidades pelo código, depois `nao_enviou` na ordem de aplicação | a spec não fixava, e a resposta precisa ser a mesma a cada leitura | `techspec.md` §4, "Fixado na 3.0"; `cenarios.md` §1, "Na lista (3.0, …)" |
| `encerradaEm` do motivo com original e adaptada: o encerramento mais tarde entre as aplicações fora das segundas chamadas | a spec define a data e o título da atividade, não o encerramento | `techspec.md` §4, "Fixado na 3.0"; `cenarios.md` §1, "Na lista (3.0, …)" |
| O início do vínculo sem `decidido_em` é o `criado_em` | a coluna aceita nulo, e sem a reserva a rota cai nessa linha | `techspec.md` §4, "Fixado na 3.0"; `cenarios.md` §1, "Na lista (3.0, …)" |
| RF5 em `/atencao`: o fato (c) não tem filtro de disciplina próprio, e a contestação não sai nesta rota | o (c) lê as tentativas das aplicações do (b) (§5.1); a contestação é da ficha (6.0) | `techspec.md` §4, "Fixado na 3.0"; `cenarios.md` §1, RF5 e "Na lista (3.0, …)" |
| Caso a mais na tabela: a leitura num instante só, em `/atencao` | a transação é da subtarefa 3.2 e precisa de quem a prove nesta tarefa; a corrida da §3 é a da ficha | `cenarios.md` §1, "Na lista (3.0, …)"; `techspec.md` §5, passo 1 |

## Mutações

--faltando: 50 linhas (56 blocos, 4 motivos)

Sem bloco:

- `@RequirePermissao('atencao_na_turma', 'ler')`: sem ele a API não sobe (`PermissaoBootCheck`), e o vermelho seria de carga, que o portão recusa. A recusa por papel se repete no alcance do service, que tem bloco.
- Os termos de escola e de ano das junções (`eq(artefato.escolaId, atividadeAplicada.escolaId)`, `eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId)`, `eq(usuario.escolaId, vinculo.escolaId)`, `eq(original.escolaId, artefato.escolaId)`, `eq(original.anoLetivoId, artefato.anoLetivoId)`, `eq(atividadeAplicada.escolaId, entrega.escolaId)`, `eq(atividadeAplicada.anoLetivoId, entrega.anoLetivoId)`, `eq(correcao.escolaId, entrega.escolaId)`, `eq(correcao.anoLetivoId, entrega.anoLetivoId)`): o termo do id decide a linha (chave primária) e a chave estrangeira composta não deixa essa linha ser de outra escola nem de outro ano. Tirados, o resultado é o mesmo; quem recorta a leitura é o `where`, que tem os blocos.
- `encerradaEm === null`: estreita o tipo. A atividade com uma aplicação ainda aberta, fora das segundas chamadas, já não é devida (`atividadesDevidas`), e a entrada dela no mapa não chega à resposta.
- `encerradaEm: anterior !== undefined`: sem o termo, a primeira aplicação de toda atividade lê o campo de `undefined` e a rota cai. Os dois blocos da linha trocam a comparação inteira e a escolha, que é onde a regra está.

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A, nem com a escola ou o ano trocados; no contexto da B, acha
falha: .toEqual([])
-          eq(vinculo.escolaId, requireEscolaId()),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A, nem com a escola ou o ano trocados; no contexto da B, acha
falha: .toEqual([])
-          eq(vinculo.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o transferido e o desativado ficam fora, mesmo o transferido tendo motivo na turma antiga; o aluno de outra turma e o professor não entram
falha: .toEqual([fica, desativado, transferido]
-          eq(vinculo.turmaId, turmaId),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o transferido e o desativado ficam fora, mesmo o transferido tendo motivo na turma antiga; o aluno de outra turma e o professor não entram
falha: .toEqual([fica, desativado, transferido]
-          eq(vinculo.papel, 'aluno'),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o transferido e o desativado ficam fora, mesmo o transferido tendo motivo na turma antiga; o aluno de outra turma e o professor não entram
falha: toEqual(lista(await emAtencao(fica, [motivo])))
-          eq(vinculo.estado, 'confirmado'),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o transferido e o desativado ficam fora, mesmo o transferido tendo motivo na turma antiga; o aluno de outra turma e o professor não entram
falha: toEqual(lista(await emAtencao(fica, [motivo])))
-          isNull(usuario.desativadoEm),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o transferido e o desativado ficam fora, mesmo o transferido tendo motivo na turma antiga; o aluno de outra turma e o professor não entram
-      .innerJoin(usuario, and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId)))
+      .innerJoin(usuario, and(eq(usuario.escolaId, vinculo.escolaId)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o vínculo sem decidido_em vale desde a criação dele
falha: lista(await emAtencao(aluna
-      .select({ alunoId: usuario.id, nome: usuario.nome, desde: sql<Date>`coalesce(${vinculo.decididoEm}, ${vinculo.criadoEm})`.mapWith(vinculo.criadoEm) })
+      .select({ alunoId: usuario.id, nome: usuario.nome, desde: sql<Date>`coalesce(${vinculo.decididoEm}, now())`.mapWith(vinculo.criadoEm) })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › borda 4: quem chegou depois não deve o que foi aplicado antes; deve o aplicado no mesmo instante e depois
falha: lista(await emAtencao(antiga
-      .select({ alunoId: usuario.id, nome: usuario.nome, desde: sql<Date>`coalesce(${vinculo.decididoEm}, ${vinculo.criadoEm})`.mapWith(vinculo.criadoEm) })
+      .select({ alunoId: usuario.id, nome: usuario.nome, desde: sql<Date>`${vinculo.criadoEm}`.mapWith(vinculo.criadoEm) })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › a ordem é a do nome e, no nome repetido, a dos ids
falha: .toEqual([abel
-      .orderBy(asc(usuario.nome), asc(usuario.id))
+      .orderBy(asc(usuario.nome), sql`${usuario.id} desc`)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › dois lotes aprovados em EF07MA01 com 1 de 4: o motivo traz 1, 4 e 2 atividades, com a descrição oficial, e o colega com 3 de 4 fica fora
-const artefatoDaAplicacao = and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId))
+const artefatoDaAplicacao = and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › só a versão adaptada enviada: sem nao_enviou; quem não enviou nenhuma tem um motivo só, com o título e o id do original e o encerramento mais tarde
falha: motivo(await encerramentoDe(adaptada.id))
-      .innerJoin(original, and(eq(original.escolaId, artefato.escolaId), eq(original.anoLetivoId, artefato.anoLetivoId), eq(original.id, idDaAtividade)))
+      .innerJoin(original, and(eq(original.escolaId, artefato.escolaId), eq(original.anoLetivoId, artefato.anoLetivoId), eq(original.id, artefato.id)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › só a versão adaptada enviada: sem nao_enviou; quem não enviou nenhuma tem um motivo só, com o título e o id do original e o encerramento mais tarde
falha: motivo(await encerramentoDe(adaptada.id))
-const idDaAtividade = sql<string>`coalesce(${artefato.origemId}, ${artefato.id})`
+const idDaAtividade = sql<string>`${artefato.id}`
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › só a versão adaptada enviada: sem nao_enviou; quem não enviou nenhuma tem um motivo só, com o título e o id do original e o encerramento mais tarde
falha: motivo(await encerramentoDe(adaptada.id))
-        titulo: original.titulo,
+        titulo: artefato.titulo,
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A, nem com a escola ou o ano trocados; no contexto da B, acha
falha: .toEqual([])
-          eq(atividadeAplicada.escolaId, requireEscolaId()),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A, nem com a escola ou o ano trocados; no contexto da B, acha
falha: .toEqual([])
-          eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › encerrada sem tentativa: nao_enviou com o título e o encerramento; quem enviou fica fora, e a aberta e a de outra turma não contam
falha: lista(await emAtencao(faltou, [await naoEnviou(encerrada)]))
-          eq(atividadeAplicada.turmaId, turmaId),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › a atividade de Química encerrada sem envio não aparece para a professora só de Física; a das duas vê
falha: atencao(turma, a.deFisica)
           eq(atividadeAplicada.turmaId, turmaId),
-          inArray(artefato.disciplinaId, [...disciplinas]),
         ),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › dois lotes aprovados em EF07MA01 com 1 de 4: o motivo traz 1, 4 e 2 atividades, com a descrição oficial, e o colega com 3 de 4 fica fora
-      .innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, entrega.escolaId), eq(atividadeAplicada.anoLetivoId, entrega.anoLetivoId), eq(atividadeAplicada.id, entrega.atividadeAplicadaId)))
+      .innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, entrega.escolaId), eq(atividadeAplicada.anoLetivoId, entrega.anoLetivoId)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › dois lotes aprovados em EF07MA01 com 1 de 4: o motivo traz 1, 4 e 2 atividades, com a descrição oficial, e o colega com 3 de 4 fica fora
-      .innerJoin(correcao, and(eq(correcao.escolaId, entrega.escolaId), eq(correcao.anoLetivoId, entrega.anoLetivoId), eq(correcao.entregaId, entrega.id)))
+      .innerJoin(correcao, and(eq(correcao.escolaId, entrega.escolaId), eq(correcao.anoLetivoId, entrega.anoLetivoId)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A, nem com a escola ou o ano trocados; no contexto da B, acha
falha: .toEqual([])
-          eq(entrega.escolaId, requireEscolaId()),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A, nem com a escola ou o ano trocados; no contexto da B, acha
falha: .toEqual([])
-          eq(entrega.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o acerto que o aluno teve em outra turma não entra na lista desta
falha: lista(await emAtencao(mudou
-          eq(entrega.turmaId, turmaId),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › um lote aprovado e outro pendente: só o aprovado conta, e quem teria 0 de 4 com o pendente não tem o motivo
falha: lista(await emAtencao(ausente
-          eq(entrega.estado, 'aprovada'),
+          inArray(entrega.estado, ['aprovada', 'pendente']),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o gabarito corrigido: com o recorrigido pendente vale o lote aprovado anterior, e aprovado o novo vale o novo, uma vez
falha: 0, 4, 2
-          eq(entrega.estado, 'aprovada'),
+          inArray(entrega.estado, ['aprovada', 'substituida']),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o lote de Química aprovado abaixo da metade não aparece para a professora só de Física; a das duas vê
falha: atencao(turma, a.deFisica)
           eq(entrega.estado, 'aprovada'),
-          inArray(artefato.disciplinaId, [...disciplinas]),
         ),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o acerto na original e na adaptada é de uma atividade só: abaixo da metade nas duas não vira motivo
falha: lista(await emAtencao(faltou
-      .select({ alunoId: correcao.alunoId, codigo: sql<string | null>`habilidade.codigo`, atividadeId: idDaAtividade, acertos: sql<number>`sum(habilidade.acertos)::int`, total: sql<number>`sum(habilidade.total)::int` })
+      .select({ alunoId: correcao.alunoId, codigo: sql<string | null>`habilidade.codigo`, atividadeId: atividadeAplicada.id, acertos: sql<number>`sum(habilidade.acertos)::int`, total: sql<number>`sum(habilidade.total)::int` })
       .from(entrega)
       .innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, entrega.escolaId), eq(atividadeAplicada.anoLetivoId, entrega.anoLetivoId), eq(atividadeAplicada.id, entrega.atividadeAplicadaId)))
       .innerJoin(artefato, artefatoDaAplicacao)
       .innerJoin(correcao, and(eq(correcao.escolaId, entrega.escolaId), eq(correcao.anoLetivoId, entrega.anoLetivoId), eq(correcao.entregaId, entrega.id)))
       .crossJoinLateral(habilidade)
       .where(
         and(
           eq(entrega.escolaId, requireEscolaId()),
           eq(entrega.anoLetivoId, requireAnoEmCurso()),
           eq(entrega.turmaId, turmaId),
           eq(entrega.estado, 'aprovada'),
           inArray(artefato.disciplinaId, [...disciplinas]),
         ),
       )
-      .groupBy(correcao.alunoId, sql`habilidade.codigo`, idDaAtividade)
+      .groupBy(correcao.alunoId, sql`habilidade.codigo`, atividadeAplicada.id)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › os motivos saem na ordem: as habilidades pelo código, depois as atividades não enviadas na ordem em que foram aplicadas
falha: lista(await emAtencao(aluno, [abaixo(
-      .orderBy(sql`habilidade.codigo`)
+      .orderBy(sql`habilidade.codigo desc`)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › os motivos saem na ordem: as habilidades pelo código, depois as atividades não enviadas na ordem em que foram aplicadas
falha: lista(await emAtencao(aluno, [abaixo(
-      .orderBy(asc(atividadeAplicada.aplicadaEm), asc(atividadeAplicada.id))
+      .orderBy(sql`${atividadeAplicada.aplicadaEm} desc`, asc(atividadeAplicada.id))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A, nem com a escola ou o ano trocados; no contexto da B, acha
falha: .toEqual([])
-      .where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), inArray(tentativaAtividade.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), inArray(tentativaAtividade.atividadeAplicadaId, [...atividadeAplicadaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A, nem com a escola ou o ano trocados; no contexto da B, acha
falha: .toEqual([])
-      .where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), inArray(tentativaAtividade.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), inArray(tentativaAtividade.atividadeAplicadaId, [...atividadeAplicadaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A, nem com a escola ou o ano trocados; no contexto da B, acha
falha: .toEqual([])
-      .where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), inArray(tentativaAtividade.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso())))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o lote de Química aprovado abaixo da metade não aparece para a professora só de Física; a das duas vê
falha: [...deQuimica, await naoEnviou(fisica)]
-    else lidas.push(tentativa)
+    else lidas.splice(0, 1, tentativa)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o lote de Química aprovado abaixo da metade não aparece para a professora só de Física; a das duas vê
falha: [...deQuimica, await naoEnviou(fisica)]
-    if (lidas === undefined) daAplicacao.set(tentativa.atividadeAplicadaId, [tentativa])
+    if (lidas !== null) daAplicacao.set(tentativa.atividadeAplicadaId, [tentativa])
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › só a versão adaptada enviada: sem nao_enviou; quem não enviou nenhuma tem um motivo só, com o título e o id do original e o encerramento mais tarde
falha: motivo(await encerramentoDe(adaptada.id))
-      (daAplicacao.get(aplicacao.id) ?? []).filter((tentativa) => envioDaTentativa(tentativa, aplicacao.estado, null).envio !== null).map((tentativa) => entregaDe(tentativa.alunoId, aplicacao.atividadeId)),
+      (daAplicacao.get(aplicacao.id) ?? []).filter((tentativa) => envioDaTentativa(tentativa, aplicacao.estado, null).envio !== null).map((tentativa) => entregaDe(tentativa.alunoId, aplicacao.id)),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › a turma sem aplicação não consulta as tentativas
falha: .toEqual([])
-    if (atividadeAplicadaIds.length === 0) return Promise.resolve([])
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › encerrada sem tentativa: nao_enviou com o título e o encerramento; quem enviou fica fora, e a aberta e a de outra turma não contam
falha: status: 200, codigo: undefined
-      (daAplicacao.get(aplicacao.id) ?? []).filter((tentativa) => envioDaTentativa(tentativa, aplicacao.estado, null).envio !== null).map((tentativa) => entregaDe(tentativa.alunoId, aplicacao.atividadeId)),
+      (daAplicacao.get(aplicacao.id) as TentativaDaTurma[]).filter((tentativa) => envioDaTentativa(tentativa, aplicacao.estado, null).envio !== null).map((tentativa) => entregaDe(tentativa.alunoId, aplicacao.atividadeId)),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › segunda chamada aberta com a tentativa começada e no tempo: segue nao_enviou; enviada pelo aluno, sai
falha: [await naoEnviou(original)]
-      (daAplicacao.get(aplicacao.id) ?? []).filter((tentativa) => envioDaTentativa(tentativa, aplicacao.estado, null).envio !== null).map((tentativa) => entregaDe(tentativa.alunoId, aplicacao.atividadeId)),
+      (daAplicacao.get(aplicacao.id) ?? []).filter((tentativa) => tentativa !== undefined).map((tentativa) => entregaDe(tentativa.alunoId, aplicacao.atividadeId)),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › segunda chamada aberta com a tentativa começada e no tempo: segue nao_enviou; enviada pelo aluno, sai
falha: [await naoEnviou(original)]
-      (daAplicacao.get(aplicacao.id) ?? []).filter((tentativa) => envioDaTentativa(tentativa, aplicacao.estado, null).envio !== null).map((tentativa) => entregaDe(tentativa.alunoId, aplicacao.atividadeId)),
+      (daAplicacao.get(aplicacao.id) ?? []).filter((tentativa) => envioDaTentativa(tentativa, 'encerrada', null).envio !== null).map((tentativa) => entregaDe(tentativa.alunoId, aplicacao.atividadeId)),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › borda 1: com a segunda chamada aberta, o convocado e o não convocado seguem com nao_enviou, e o encerramento dela não muda o encerramento da atividade
falha: toEqual(osDois)
-    if (segundaChamadaDe !== null || encerradaEm === null) continue
+    if (encerradaEm === null) continue
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › só a versão adaptada enviada: sem nao_enviou; quem não enviou nenhuma tem um motivo só, com o título e o id do original e o encerramento mais tarde
falha: motivo(await encerramentoDe(original.id))
-    atividades.set(atividadeId, { titulo, encerradaEm: anterior !== undefined && anterior.encerradaEm > encerradaEm ? anterior.encerradaEm : encerradaEm })
+    atividades.set(atividadeId, { titulo, encerradaEm })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › só a versão adaptada enviada: sem nao_enviou; quem não enviou nenhuma tem um motivo só, com o título e o id do original e o encerramento mais tarde
falha: motivo(await encerramentoDe(adaptada.id))
-    atividades.set(atividadeId, { titulo, encerradaEm: anterior !== undefined && anterior.encerradaEm > encerradaEm ? anterior.encerradaEm : encerradaEm })
+    atividades.set(atividadeId, { titulo, encerradaEm: anterior !== undefined ? anterior.encerradaEm : encerradaEm })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › dois lotes aprovados em EF07MA01 com 1 de 4: o motivo traz 1, 4 e 2 atividades, com a descrição oficial, e o colega com 3 de 4 fica fora
falha: lista(await emAtencao(abaixoDela
-      .filter((habilidade) => habilidade.alunoId === alunoId)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › dois lotes aprovados em EF07MA01 com 1 de 4: o motivo traz 1, 4 e 2 atividades, com a descrição oficial, e o colega com 3 de 4 fica fora
falha: lista(await emAtencao(abaixoDela
-      .map(({ codigo, acertos: certas, total, atividades }) => ({ tipo: 'abaixo_da_metade', habilidade: { codigo, descricao: descricoes.get(codigo) ?? codigo }, acertos: certas, total, atividades }))
+      .map(({ codigo, acertos: certas, total, atividades }) => ({ tipo: 'abaixo_da_metade', habilidade: { codigo, descricao: codigo }, acertos: certas, total, atividades }))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › original encerrada e adaptada aberta: ninguém tem nao_enviou dela
falha: lista(await emAtencao(faltou, [await naoEnviou(outra)]))
-      .filter(([atividadeId]) => devidas.has(atividadeId) && !entregues.has(entregaDe(alunoId, atividadeId)))
+      .filter(([atividadeId]) => !entregues.has(entregaDe(alunoId, atividadeId)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › encerrada sem tentativa: nao_enviou com o título e o encerramento; quem enviou fica fora, e a aberta e a de outra turma não contam
falha: lista(await emAtencao(faltou, [await naoEnviou(encerrada)]))
-      .filter(([atividadeId]) => devidas.has(atividadeId) && !entregues.has(entregaDe(alunoId, atividadeId)))
+      .filter(([atividadeId]) => devidas.has(atividadeId))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › chamado direto, o service recusa coordenação, aluno e rede mesmo para quem tem o vínculo de professor na turma
falha: rejects.toEqual
-    if (alcanceDe(requestSessao().papel, 'atencao_na_turma', 'ler') !== 'turma_vinculada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › a turma da escola B pelo token da A, e a turma onde a professora não leciona, respondem como a inexistente
falha: toEqual(NAO_ENCONTRADO)
-        if (disciplinas.length === 0) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › encerrada sem tentativa: nao_enviou com o título e o encerramento; quem enviou fica fora, e a aberta e a de outra turma não contam
falha: status: 200, codigo: undefined
-        return motivosDosAlunos({ alunos, aplicacoes, acertos, tentativas, descricoes }).filter((aluno) => aluno.motivos.length > 0)
+        return motivosDosAlunos({ alunos, aplicacoes, acertos, tentativas, descricoes })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o teto: 201 alunos com motivo saem 200, os primeiros por nome, com truncada; quem não tem motivo não ocupa vaga; com 200, sem truncada
falha: status: 200, codigo: undefined
-    return atencaoDaTurmaResponseSchema.parse({ alunos: comMotivo.slice(0, MAXIMO_DE_ALUNOS_NA_ATENCAO), truncada: comMotivo.length > MAXIMO_DE_ALUNOS_NA_ATENCAO })
+    return atencaoDaTurmaResponseSchema.parse({ alunos: comMotivo, truncada: comMotivo.length > MAXIMO_DE_ALUNOS_NA_ATENCAO })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o teto: 201 alunos com motivo saem 200, os primeiros por nome, com truncada; quem não tem motivo não ocupa vaga; com 200, sem truncada
falha: noTeto.truncada
-    return atencaoDaTurmaResponseSchema.parse({ alunos: comMotivo.slice(0, MAXIMO_DE_ALUNOS_NA_ATENCAO), truncada: comMotivo.length > MAXIMO_DE_ALUNOS_NA_ATENCAO })
+    return atencaoDaTurmaResponseSchema.parse({ alunos: comMotivo.slice(0, MAXIMO_DE_ALUNOS_NA_ATENCAO), truncada: comMotivo.length >= MAXIMO_DE_ALUNOS_NA_ATENCAO })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o teto: 201 alunos com motivo saem 200, os primeiros por nome, com truncada; quem não tem motivo não ocupa vaga; com 200, sem truncada
falha: cheia.truncada
-      .orderBy(asc(usuario.nome), asc(usuario.id))
+      .orderBy(asc(usuario.nome), asc(usuario.id)).limit(200)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › a lista fecha num instante só: a entrega gravada com a leitura no meio não entra nela, e entra na seguinte
falha: expect(await pedido)
-      { isolationLevel: 'repeatable read', accessMode: 'read only' },
+      { accessMode: 'read only' },
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › os fatos são lidos numa transação repeatable read, read only
falha: begin isolation level
-      { isolationLevel: 'repeatable read', accessMode: 'read only' },
+      { isolationLevel: 'repeatable read' },
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.controller.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › a resposta sai com Cache-Control: no-store
falha: 'no-store'
-  @Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.controller.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › o :id malformado responde como a inexistente
falha: toEqual(NAO_ENCONTRADO)
-  read(@Param('id', IdPipe) turmaId: string): Promise<AtencaoDaTurmaResponse> {
+  read(@Param('id') turmaId: string): Promise<AtencaoDaTurmaResponse> {
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` (1ª) | vínculo da professora da A gravado com a turma da B, para mostrar o escopo de escola isolado | Recusada: as chaves compostas `vinculo_turma_do_ano_da_escola_fk` e `vinculo_usuario_da_escola_fk` (`packages/core/src/db/schema/vinculo.ts`) não deixam essa linha existir; o revisor a chama de cobertura extra, não de falta |
| `conformidade-reviewer` (1ª) | a frase de `abaixo_da_metade` na tela continua descrevendo um fato, sem rótulo nem conceito | Tarefa 9.0 |
| `privacy-guardian` (1ª) | `docs/lgpd.md` com "calculado na leitura, não gravado" e a linha de "Saiu da turma" | Tarefa 12.0 (12.3) |
| `privacy-guardian` (1ª) | o `titulo` do `nao_enviou` não entra em log do front nem em telemetria | Tarefa 9.0 |
| `privacy-guardian` (1ª), `test-engineer` (1ª) | trocar o cast `'rede' as unknown as PapelDeUsuario` por sessão real ou por tipo de papel da matriz exportado pelo `shared` | Recusada: não há sessão nem papel de usuário `rede` (comentário no teste) e `comoPessoa` recebe `PapelDeUsuario`; o tipo novo mexeria em `packages/shared`, fora dos arquivos previstos |
| `infra-guardian` (1ª) | medida 45 alunos × 40 atividades com `EXPLAIN`, olhando `acertos` e `tentativas`, antes da `release` | Tarefa 4.0 (4.3) |
| `revisor-geral` (1ª) | o fato (a) soma os lotes aprovados sem olhar o `desde`, e a §9 promete na ficha "desde que o aluno entrou na turma": fixar na Tech Spec se `/atencao` e a ficha usam o mesmo recorte | Tarefa 5.0 (RF2), antes de codar a ficha |
| `privacy-guardian` (2ª) | ao atualizar `docs/lgpd.md`, citar o teste `a leitura não grava nada` como prova de "calculado na leitura, não gravado" | Tarefa 12.0 (12.3) |
| `conformidade-reviewer` (2ª) | a lista de arquivos do teste que impede ler o Tutor e a saída da aba cresce se o service importar outro repository: comentário no teste, ou a lista lida dos imports do service | Tarefa 4.0, que altera `atencao.int.test.ts` e traz a leitura das quedas por `QuedasDaApiRepository` |
| `test-engineer` (2ª) | comentário em `deTentativas` dizendo que só `tentativas()` lê `tentativa_atividade` | Tarefa 4.0, que altera `atencao.int.test.ts` |
| `revisor-geral` (2ª), `test-engineer` (2ª) | `a leitura não grava nada` só conta `auditoria`: contar também outra tabela, ou dizer isso no nome do teste | Recusada: a transação é `read only` e o nome do caso já diz "nenhuma linha de auditoria nasce dela"; o `revisor-geral` o deixa registrado para a retro |
| `revisor-geral` (2ª) | dizer em uma linha por que saiu o bloco de mutação antigo do vínculo sem `decidido_em` | Recusada: a troca é a recomendação do `test-engineer` (1ª), registrada em `achados/3_task.md` e no item 5 de `.processo/ordens/3_task-r1.md` |
| `test-engineer` (2ª) | não rodou a suíte (`packages/shared` sem build): a validação confere que fica verde depois do build | Validação da funcionalidade |
| `infra-guardian` (2ª) | medida com `EXPLAIN`, 45 alunos × 40 atividades, antes da `release` | Tarefa 4.0 (4.3), já na tabela |
| `conformidade-reviewer` (2ª) | a frase de `abaixo_da_metade` na tela segue marcada | Tarefa 9.0, já na tabela |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 17:59:03 | 2026-12-04 17:59:38 | `tenancy-guardian` | 1 | APROVADO | a80c049d77557b97d |
| 2026-12-04 17:59:06 | 2026-12-04 17:59:55 | `conformidade-reviewer` | 1 | APROVADO | af289f23f3484ce93 |
| 2026-12-04 17:59:05 | 2026-12-04 17:59:59 | `privacy-guardian` | 1 | APROVADO | a49a47490024430ae |
| 2026-12-04 17:59:07 | 2026-12-04 18:00:09 | `infra-guardian` | 1 | APROVADO | ad40bec5a4e7ff3d9 |
| 2026-12-04 17:59:10 | 2026-12-04 18:00:49 | `revisor-geral` | 1 | APROVADO | a872fe1317906bab6 |
| 2026-12-04 17:59:09 | 2026-12-04 18:01:32 | `test-engineer` | 1 | APROVADO | a759620f99f941013 |
| 2026-12-04 18:48:40 | 2026-12-04 18:48:52 | `tenancy-guardian` | 2 | APROVADO | a671eb4d6a51972ca |
| 2026-12-04 18:48:43 | 2026-12-04 18:48:59 | `privacy-guardian` | 2 | APROVADO | ad649d058b4e03b2a |
| 2026-12-04 18:48:48 | 2026-12-04 18:49:02 | `infra-guardian` | 2 | APROVADO | ad025d715c7fa1ca6 |
| 2026-12-04 18:48:46 | 2026-12-04 18:49:10 | `conformidade-reviewer` | 2 | APROVADO | a483bb08b7a06a0f0 |
| 2026-12-04 18:48:53 | 2026-12-04 18:49:13 | `revisor-geral` | 2 | APROVADO | a3acca0f064bb2548 |
| 2026-12-04 18:48:51 | 2026-12-04 18:49:35 | `test-engineer` | 2 | APROVADO | ab05873a03a3c950a |
