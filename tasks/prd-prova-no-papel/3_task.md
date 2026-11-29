# Tarefa 3.0 — Lista das folhas e reimpressão: o código antigo deixa de valer, e quem entrou depois ganha a primeira folha

**Funcionalidade:** prova-no-papel · **Depende de:** 2.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `conformidade-reviewer` (a lista traz a situação `manual`, que vem da resposta lançada por pessoa: nenhuma nota nasce aqui, e o revisor confere que nada vem de IA)
**Porte:** grande

## Objetivo

`GET /papel/folhas` traz quem tem folha, a situação e as contagens; a reimpressão troca o código na mesma versão, e o
aluno sem folha ganha a primeira na versão com menos folhas. Leva também as decisões do Arquiteto de 29/11 sobre o que a
1.0 e a 2.0 deixaram: a 0071, as versões distintas e a ordem das recusas da extensão.

## Contexto necessário

- `techspec.md` §4 (`folhas`, `reimpressao`), §5.2, §6 (o alcance: é desta tarefa), §7c (ordem das travas)
- `prd.md` RF4, RF14; casos de borda "Aluno entrou depois", "Transferido", "Mesmo nome"
- `cenarios.md` §1 RF4, c:17 (reimpressão), c:21, c:24, c:45, c:75 e c:85 (lista); §2; §4 "reimpressão × reimpressão",
  "primeira folha × primeira folha"
- `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts`: a conferência do vínculo de hoje
- 3.5: `techspec.md` §3 ("A 0071"), §4 (extensão), §5 passo 1; `TODO.md`, tarefa 2.0, o item de `acoes.ts`

## Subtarefas

- [x] 3.1 — Módulo `prova-no-papel` (controller, service, repository) registrado em `atividade.module.ts`
- [x] 3.2 — O alcance da §6, numa transação: folha ativa vale; primeira folha só para `alunosDaTurmaEntre`
- [x] 3.3 — `GET /papel/folhas` com `situacao` e `contagens`
- [x] 3.4 — `POST …/reimpressao`: `FOR SHARE` na aplicação, `FOR UPDATE` na folha, código novo; sem folha, `ON CONFLICT …
  DO NOTHING` e relê a ativa
- [x] 3.5 — Decisões de 29/11: a `0071` (envio do modo nos dois sentidos; `modo` e `versoes` imutáveis), com os comentários do
  schema, `docs/modelo-de-dados.md` e uma linha no runbook; versões distintas e `ordensPossiveis` (`distribuicao.ts`), o
  aplicar recusando acima delas; `versoes` em `acoes.ts`
- [x] 3.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.module.ts`, `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts` | novos |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`, `apps/api/src/atividade/prova-no-papel/folhas.repository.ts` | novos |
| `apps/api/src/atividade/atividade.module.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/folhas.int.test.ts`, `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts` | novos |
| `apps/api/test/contracts.test.ts` | alterado |
| `packages/core/drizzle/0071_*.sql` e `meta/` (à mão, como a 0070); `packages/core/src/db/schema/prova-no-papel.int.test.ts`, `mvp/mvp-tables.int.test.ts`, `tentativa-atividade.ts`, `atividade-aplicada.ts` | novo; alterados |
| `apps/api/src/atividade/prova-no-papel/distribuicao.ts` e `.test.ts`, `aplicar-no-papel.int.test.ts`; `atividade-aplicada/atividade-aplicada.service.ts`; `apps/api/src/atividade/extensao.int.test.ts` | alterados |
| `packages/core/src/auditoria/acoes.ts` e `acoes.test.ts`; `packages/core/src/db/schema/resposta-atividade.ts`; `docs/modelo-de-dados.md`, `docs/runbook.md` | alterados |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `GET /papel/folhas` | integração | um item por aluno com folha, com `codigo` e `situacao` | situações diferentes na lista | `apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › um item por aluno, com o código da folha ativa` |
| contagens batem com tentativas e folhas ativas | integração | `contagens` | lida e manual por SQL | `folhas.int.test.ts › as contagens batem com as tentativas` |
| a substituída conta uma vez | integração | idem | uma substituída e uma ativa | `folhas.int.test.ts › a folha substituída conta uma vez` |
| saída sem `versao`, `ordem`, `gabarito`, `explicacao` (folhas e reimpressão) | integração | DTO | as chaves procuradas no JSON inteiro | `folhas.int.test.ts › a saída não tem versão, ordem, gabarito nem explicação`; `apps/api/test/contracts.test.ts › prova-no-papel 3.0: \`GET …/papel/folhas\`` |
| duas "Ana Souza" | integração | cada uma com o seu `alunoId` | o mesmo nome | `folhas.int.test.ts › duas "Ana Souza" na turma` |
| reimprimir em sequência | integração | código novo a cada vez, mesma versão | aluno na versão 2 | `folhas.int.test.ts › em sequência, o código é novo a cada vez` |
| a antiga marcada `substituida_em` | integração | deixa de ser ativa | o `404` da leitura é da 5.0 | `folhas.int.test.ts › a folha antiga fica marcada \`substituida_em\`` |
| aluno sem folha, versões em 8, 8, 7, 7 | integração | `sem_folha` na lista; a reimpressão cria na versão 3 | a 3 e a 4 empatam; a versão fixa 1 erra | `folhas.int.test.ts › o aluno sem folha ganha a primeira na versão de menos folhas`; `folhas.int.test.ts › o empate é da versão de menor número, em todo par de versões` (com a aplicação isca); `folhas.int.test.ts › a folha substituída não conta para a versão de menos folhas` |
| reimpressão com tentativa gravada | integração | a tentativa fica | tentativa por SQL | `folhas.int.test.ts › com a tentativa já gravada` |
| transferido depois da prova | integração | a lista o traz com o código | vínculo encerrado, aberto noutra turma | `folhas.int.test.ts › o transferido depois da prova` |
| saiu antes do dia, com folha | integração | a lista o traz | — | `folhas.int.test.ts › o transferido depois da prova` (o mesmo caso traz o que saiu antes do dia) |
| reimpressão depois de encerrar | integração | `404`, nada gravado | encerrada por SQL com `set_config` | `folhas.int.test.ts › depois de encerrar a prova` |
| reimpressão × reimpressão | integração | o mesmo código nas duas; uma ativa, uma substituída | `WriteBlockTrigger` no UPDATE da folha | `folhas.int.test.ts › reimpressão × reimpressão` |
| primeira folha × primeira folha | integração | o mesmo código, uma folha, nenhum `23505` | `WriteBlockTrigger` no INSERT | `folhas.int.test.ts › primeira folha × primeira folha` |
| aplicação da B (nas duas rotas) | integração | `404` | ids da B no contexto da A | `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › a aplicação da escola B, com o aluno dela` |
| sem vínculo; vínculo encerrado nela e aberto noutra; noutra disciplina | integração | `404`, um caso cada, por rota | o vínculo aberto existe | `prova-no-papel-isolamento.int.test.ts › sem vínculo na turma; com vínculo encerrado nela e aberto noutra turma` |
| `alunoId` de outra turma da A | integração | `404 FOLHA_NAO_E_DESTA_PROVA`, nada gravado | o aluno é da escola | `prova-no-papel-isolamento.int.test.ts › o aluno de outra turma da A, o da escola B` |
| `alunoId` da B | integração | `404 FOLHA_NAO_E_DESTA_PROVA`, não `23503` | — | `prova-no-papel-isolamento.int.test.ts › o aluno de outra turma da A, o da escola B` (o `alunoId` da B é o segundo da lista) |
| escola sem ano em curso | integração | `404` | a aplicação é do ano anterior | `prova-no-papel-isolamento.int.test.ts › escola sem ano letivo em curso` |
| coordenação nas duas rotas | integração | `404`, o do inexistente (a guarda da matriz, `cenarios.md` §2) | a rota existe para o professor | `prova-no-papel-isolamento.int.test.ts › a coordenação, o aluno e a professora de outra escola` |
| quem não é aluno confirmado da turma de agora (vínculo pendente, vínculo encerrado, conta desativada) | integração | fora da lista e `404` na reimpressão, nada gravado; o confirmado ganha a primeira folha | os três estados, mais um aluno confirmado como controle | `folhas.int.test.ts › quem não é aluno confirmado da turma de agora` |
| duas aplicações da mesma turma | integração | a lista de uma traz os códigos e a situação dela, não os da outra; o código substituído não volta | a aplicação mais antiga lida depois da nova; a leitura de `ana` só na nova | `folhas.int.test.ts › a lista de uma aplicação mais antiga da mesma turma` |
| reimpressão × reimpressão do transferido | integração | a segunda devolve o código da primeira, não `404` | o aluno tem folha e já saiu da turma | `folhas.int.test.ts › reimpressão × reimpressão do aluno transferido` |
| `substituir` direto no repository | integração | marca só a folha dada, e uma vez só | duas folhas de alunos diferentes; a segunda chamada com o instante já gravado | `prova-no-papel-isolamento.int.test.ts › substituir marca só a folha dada` |
| 3.5: as cinco linhas do `cenarios.md` §1 (0071, extensão encerrada, versões distintas) | banco; unidade; integração | as decisões de 29/11 | as mutações da tabela de lá | `packages/core/src/db/schema/prova-no-papel.int.test.ts › na aplicação online não nasce tentativa com \`envio\` papel`; `… › o \`modo\` não muda depois do INSERT`; `distribuicao.test.ts › a ordem sorteada igual à da versão anterior`; `distribuicao.test.ts › 4 versões com 3 questões`; `aplicar-no-papel.int.test.ts › mais versões que ordens distintas`; `apps/api/src/atividade/extensao.int.test.ts › a prova no papel, aberta ou encerrada` |

## Como testar

- Isolamento: `apps/api/src/atividade/atividade-isolamento.int.test.ts` e `apps/api/test/calendario.int.test.ts:152`
  (todo id da B, lido no contexto da A)
- Corrida com `ON CONFLICT`: `apps/api/src/atividade/prova-online-aluno.int.test.ts › (a) começar × começar…`
- Contrato: o mecanismo de `apps/api/test/contracts.test.ts`
- Turma longa e alunos: `alunosComSessao` (`apps/api/test/atividade.fixture.ts`)
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/folhas.int.test.ts`
- Armadilha (item 10(b)): `esperarNaTrava` conta também quem segura a trava
- 3.5: `prova-no-papel.int.test.ts › a tentativa no papel › na aplicação do papel só nasce…` (`recusa()`, `tentativa(c, …)`),
  com aplicação online e `envio: 'papel'`; `extensao.int.test.ts › 0 e 121 minutos…`, com o papel encerrado por SQL e
  `set_config`. Armadilha: o sorteio que repete consome outros números; confira os casos de sequência fixa

## Autoconferência

As doze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas antes de codar e conferidas no fim.

1. **Mutação de cada cláusula:** a seção "Mutações" tem um bloco por termo do alcance (`#aplicacaoNoAlcance`, `aplicacao`, `aplicacaoTravada`), da lista, da folha ativa (travada e sem trava), do `substituir`, da versão de menos folhas, do `INSERT … ON CONFLICT`, do service, da 0071, de `ordensPossiveis`, das ordens distintas, do aplicar e do `acoes.ts`. O que não tem bloco tem o motivo escrito lá. **O desempate precisa das quatro contagens**: com as versões em 2, 2, 1, 1 a 3 e a 4 empatam e a primeira folha vai para a 3 (a versão fixa 1 ou o sorteio puro erram), e a seguinte, para a 4; o caso `o aluno sem folha ganha a primeira` monta essa distribuição por SQL.
2. **Texto na tela:** a tarefa não tem tela; nada novo para procurar em `e2e/`.
3. **O que distingue está no teste:** cada linha da tabela de testes diz o segundo dado: aluno de outra turma da A (`doC`) e da B (`daB`), vínculo encerrado na turma e aberto noutra, duas aplicações da mesma turma, o transferido com folha, o aluno pendente, encerrado e desativado, e o `substituir` sobre duas folhas.
4. **Checagem anterior que responde antes:** coordenação, aluno e outra escola recebem o `404` da guarda da matriz antes do repository (`cenarios.md` §2); por isso o repository tem o seu caso sozinho, com o contexto de outra escola, de outro ano e de cada um com o escopo do outro. A reimpressão depois de encerrar cai no `estado` lido sob `FOR SHARE`, e o caso encerra por SQL com `set_config`, como a 0070 exige. O teste cria o que precisa (folhas, alunos, vínculos), e nada vem de outro arquivo.
5. **A asserção olha o resultado:** as chaves proibidas são procuradas no JSON inteiro e há o controle positivo (`codigo` presente); as contagens são conferidas por SQL; a corrida compara o código devolvido às duas respostas e a folha ativa no banco; a corrida da primeira folha confere que não há `23505` e que fica uma folha só.
6. **Guarda nova:** nenhuma; as três existentes (`repositories-com-escopo`, verbo de mercado, camadas) rodaram e reprovaram o primeiro nome do método (`inserirSeNaoTemAtiva`, hoje `saveSeNaoTemAtiva`).
7. **Comentário que afirma o que o código não faz:** conferi os docblocks do repository, do service e da `distribuicao.ts` contra o código, a `0071` contra a função e o gatilho, e `docs/modelo-de-dados.md` e `docs/runbook.md` contra a migration e os casos de `prova-no-papel.int.test.ts`. O nome do gatilho e da função vem da migration (`grep`).
8. **A divergência registrada:** nenhuma. O `403` da coordenação, no plano, era erro do plano (a spec diz `404`), e o `alunoId` que não é desta prova responde `FOLHA_NAO_E_DESTA_PROVA`, o código que a Tech Spec §4 manda ("um só `404`, para código e `alunoId`"; o revisor-geral o exigiu na rodada 1): `grep -n "404\|403\|FOLHA_NAO_E_DESTA_PROVA" techspec.md cenarios.md` acha os dois em `techspec.md` §4 e `cenarios.md` §2, e o `prd.md` não diz o contrário.
9. **Peça que já existe:** a conferência do aluno é a de `AtividadeAplicadaRepository.alunosDaTurmaEntre`, importada (a cópia que escrevi primeiro foi apagada); o vínculo do professor e a disciplina são `comVinculoConfirmadoDoProfessor` e `disciplinaDoArtefato`; o código é `novoCodigoDaFolha`; os testes usam `WriteBlockTrigger`, `esperarNaTrava`, `alunosComSessao` e `rotasDaAtividade`. A lista tem a consulta dela dos alunos sem folha porque precisa do nome, que `alunosAtivosDaTurma` não devolve.
10. **Corrida:** quatro casos com a ordem forçada (`reimpressão × reimpressão`, a do transferido, `primeira folha × primeira folha` e `encerrar × reimpressão`), todos com `WriteBlockTrigger` ou com a transação do encerrar aberta, e `esperarNaTrava` com o padrão e a contagem certos: nas duas reimpressões o padrão é `%folha_resposta%` com 2 na trava (a primeira, parada no `UPDATE`, e a segunda), sem o `for update` que a mutação tira: sem a trava a segunda segue até o `UPDATE`, espera ali, e o vermelho é o `500` da regra, e não o `aguardar` que estoura; na primeira folha, `%insert into "folha_resposta"%` conta 2 porque o `INSERT` parado no gatilho também espera.
11. **Isolamento:** cada linha da tabela tem o caso, e o repository tem o seu, sozinho, nos três contextos (escola B com o ano dela, o ano da B com a escola A, a escola B com o ano da A); tirar o `escolaId` ou o `anoLetivoId` de qualquer leitura da folha deixa um deles vermelho.
12. **Guardiões:** `tenancy-guardian` (escola e ano em toda gravação e leitura; o aluno só vale por folha ativa ou por estar na turma de agora); `privacy-guardian` (`versao` nunca sai, nenhum log novo, o código não deriva de aluno); `infra-guardian` (`FOR SHARE` na aplicação e `FOR UPDATE` na folha, um `INSERT` só por folha, `lock_timeout` na 0071, que só troca um gatilho e cria outro).

## Fora do escopo desta tarefa

O PDF (4.0); o `404` do código antigo na leitura (5.0); o alcance dos convocados (9.0). O alcance da §6 nasce aqui: a 4.0,
a 5.0 e a 6.0 o reaproveitam.

## Divergências resolvidas nesta tarefa

Nenhuma. A tabela de testes do plano dizia `403` para a coordenação nas duas rotas; a Tech Spec já diz `404` (`techspec.md` §4, "Coordenação, rede e aluno nas rotas do papel recebem o `404` do inexistente … e não `403`") e o `cenarios.md` §2 também (linha "aluno, coordenação e rede"). O caso foi escrito com `404`, como a spec: o erro era da tabela do plano, e não da spec.

## Mutações

--faltando: 0 linhas (90 blocos, 4 motivos)

Cada bloco sai do repository (`folhas.repository.ts`), do service, do aplicar, de `distribuicao.ts`, de `acoes.ts` ou da `0071`, e roda o caso que o nome diz, ou o arquivo inteiro quando o caso não é um só. Os de `distribuicao.ts` rodam na unidade; os da `0071`, no banco descartável de `prova-no-papel.int.test.ts` (a mutação aplica a mudança numa cópia do `.sql`); o resto, na integração. Os termos do `where` da folha ativa, da travada e do `substituir` têm um bloco por termo, com o contexto das linhas de baixo (`.for('update')`, `return linha`) porque as duas leituras são iguais.

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
     eq(atividadeAplicada.escolaId, requireEscolaId()),
-    eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()),
     eq(atividadeAplicada.id, id),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
     eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()),
-    eq(atividadeAplicada.id, id),
     eq(atividadeAplicada.modo, 'papel_foto'),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › a prova encerrada ainda tem lista
     eq(atividadeAplicada.id, id),
-    eq(atividadeAplicada.modo, 'papel_foto'),
     comVinculoConfirmadoDoProfessor(this.banco, atividadeAplicada, disciplinaDoArtefato(this.banco, atividadeAplicada)),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
     eq(atividadeAplicada.modo, 'papel_foto'),
-    comVinculoConfirmadoDoProfessor(this.banco, atividadeAplicada, disciplinaDoArtefato(this.banco, atividadeAplicada)),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › encerrar × reimpressão
     .where(this.#aplicacaoNoAlcance(id))
-    .for('share', { of: atividadeAplicada })
     return linha
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-          eq(vinculo.escolaId, requireEscolaId()),
           eq(vinculo.anoLetivoId, requireAnoEmCurso()),
           eq(vinculo.turmaId, turmaId),
           eq(vinculo.papel, 'aluno'),
           eq(vinculo.estado, 'confirmado'),
           isNull(usuario.desativadoEm),
         ),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-          eq(vinculo.anoLetivoId, requireAnoEmCurso()),
           eq(vinculo.turmaId, turmaId),
           eq(vinculo.papel, 'aluno'),
           eq(vinculo.estado, 'confirmado'),
           isNull(usuario.desativadoEm),
         ),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-          eq(vinculo.turmaId, turmaId),
           eq(vinculo.papel, 'aluno'),
           eq(vinculo.estado, 'confirmado'),
           isNull(usuario.desativadoEm),
         ),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-          eq(vinculo.papel, 'aluno'),
           eq(vinculo.estado, 'confirmado'),
           isNull(usuario.desativadoEm),
         ),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › quem não é aluno confirmado
-          eq(vinculo.estado, 'confirmado'),
           isNull(usuario.desativadoEm),
         ),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › quem não é aluno confirmado
-          isNull(usuario.desativadoEm),
         ),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), isNull(folhaResposta.substituidaEm)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), isNull(folhaResposta.substituidaEm)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › a lista de uma aplicação mais antiga
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), isNull(folhaResposta.substituidaEm)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › um item por aluno
-      const situacao: SituacaoDaFolha = aluno.tentativaId === null ? 'falta' : aluno.manual ? 'manual' : 'lida'
+      const situacao: SituacaoDaFolha = aluno.tentativaId === null ? 'falta' : 'lida'
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › um item por aluno
-      const situacao: SituacaoDaFolha = aluno.tentativaId === null ? 'falta' : aluno.manual ? 'manual' : 'lida'
+      const situacao: SituacaoDaFolha = aluno.manual ? 'manual' : 'lida'
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › um item por aluno
-    return [...alunos.values()].sort(porNome)
+    return [...alunos.values()]
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › reimpressão × reimpressão
-      .for('update')
     return linha
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
       .for('update')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
       .for('update')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), isNull(folhaResposta.substituidaEm)))
       .for('update')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId)))
       .for('update')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.id, folhaId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.id, folhaId), isNull(folhaResposta.substituidaEm)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.id, folhaId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.id, folhaId), isNull(folhaResposta.substituidaEm)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.id, folhaId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), isNull(folhaResposta.substituidaEm)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › substituir marca só a folha dada
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.id, folhaId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.id, folhaId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › o aluno sem folha ganha a primeira
-      .orderBy(asc(total), asc(versaoDaProva.numero))
+      .orderBy(asc(versaoDaProva.numero))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › a folha substituída não conta
-          isNull(folhaResposta.substituidaEm),
         ),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › o aluno sem folha ganha a primeira
-          eq(folhaResposta.versao, versaoDaProva.numero),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › o empate é da versão de menor número
-          eq(folhaResposta.atividadeAplicadaId, versaoDaProva.atividadeAplicadaId),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      .where(and(eq(versaoDaProva.escolaId, requireEscolaId()), eq(versaoDaProva.anoLetivoId, requireAnoEmCurso()), eq(versaoDaProva.atividadeAplicadaId, aplicacaoId)))
+      .where(and(eq(versaoDaProva.anoLetivoId, requireAnoEmCurso()), eq(versaoDaProva.atividadeAplicadaId, aplicacaoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      .where(and(eq(versaoDaProva.escolaId, requireEscolaId()), eq(versaoDaProva.anoLetivoId, requireAnoEmCurso()), eq(versaoDaProva.atividadeAplicadaId, aplicacaoId)))
+      .where(and(eq(versaoDaProva.escolaId, requireEscolaId()), eq(versaoDaProva.atividadeAplicadaId, aplicacaoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › o empate é da versão de menor número
-      .where(and(eq(versaoDaProva.escolaId, requireEscolaId()), eq(versaoDaProva.anoLetivoId, requireAnoEmCurso()), eq(versaoDaProva.atividadeAplicadaId, aplicacaoId)))
+      .where(and(eq(versaoDaProva.escolaId, requireEscolaId()), eq(versaoDaProva.anoLetivoId, requireAnoEmCurso())))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-    if (linha === undefined) throw new InvariantException('prova no papel sem versões')
+    if (false) throw new InvariantException('prova no papel sem versões')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › primeira folha × primeira folha
-      .onConflictDoNothing({ target: [folhaResposta.escolaId, folhaResposta.atividadeAplicadaId, folhaResposta.alunoId], where: sql`substituida_em is null` })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-    if (aplicacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
     const alunos = await folhas.lista(aplicacaoId, aplicacao.turmaId)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › depois de encerrar a prova
-      if (aplicacao === undefined || aplicacao.estado !== 'aberta') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+      if (aplicacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      if (aplicacao === undefined || aplicacao.estado !== 'aberta') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+      if (aplicacao.estado !== 'aberta') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-        await folhas.substituir(ativa.id)
         const nova = await folhas.saveSeNaoTemAtiva(aplicacaoId, alunoId, { versao: ativa.versao, codigo: novoCodigoDaFolha() })
         if (nova === undefined) throw new InvariantException('folha nova não gravada')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-        const nova = await folhas.saveSeNaoTemAtiva(aplicacaoId, alunoId, { versao: ativa.versao, codigo: novoCodigoDaFolha() })
+        const nova = await folhas.saveSeNaoTemAtiva(aplicacaoId, alunoId, { versao: 1, codigo: novoCodigoDaFolha() })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › reimpressão × reimpressão do aluno transferido
-      if (daVez !== undefined) return daVez.codigo
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      if (!(await new AtividadeAplicadaRepository(tx).alunosDaTurmaEntre(aplicacao.turmaId, [alunoId])).has(alunoId)) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts › mais versões que ordens possíveis
-  if (versoes > ordensPossiveis(total, embaralhar)) throw new InvariantException('mais versões que ordens possíveis')
+  if (false) throw new InvariantException('mais versões que ordens possíveis')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts
-    for (let repeticao = 0; feitas.some((feita) => mesmaOrdem(feita.ordem, ordem)); repeticao += 1) {
+    for (let repeticao = 0; false; repeticao += 1) {
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts › a ordem que não sai diferente em 64
-      if (repeticao >= TENTATIVAS_DE_ORDEM_DISTINTA) throw new InvariantException('ordem da versão repetida')
+      if (repeticao >= 1) throw new InvariantException('ordem da versão repetida')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts
-      if (repeticao >= TENTATIVAS_DE_ORDEM_DISTINTA) throw new InvariantException('ordem da versão repetida')
+      if (repeticao >= 1) throw new InvariantException('ordem da versão repetida')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts
-  if (!embaralhar.questoes && !embaralhar.alternativas) return 1
+  if (embaralhar.questoes && !embaralhar.alternativas) return 1
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts
-  return (embaralhar.questoes ? fatorial(total) : 1) * (embaralhar.alternativas ? fatorial(ALTERNATIVAS_POR_QUESTAO) ** total : 1)
+  return (embaralhar.questoes ? fatorial(total) : 1)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts
-  return (embaralhar.questoes ? fatorial(total) : 1) * (embaralhar.alternativas ? fatorial(ALTERNATIVAS_POR_QUESTAO) ** total : 1)
+  return (embaralhar.questoes ? fatorial(total) : 1) * (embaralhar.alternativas ? ALTERNATIVAS_POR_QUESTAO ** total : 1)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts
-const fatorial = (n: number): number => (n <= 1 ? 1 : n * fatorial(n - 1))
+const fatorial = (n: number): number => (n <= 1 ? 1 : n + fatorial(n - 1))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts › a mesma ordem de questões
-const mesmaOrdem = (a: OrdemDaProva, b: OrdemDaProva): boolean => JSON.stringify(a) === JSON.stringify(b)
+const mesmaOrdem = (a: OrdemDaProva, b: OrdemDaProva): boolean => JSON.stringify(a.questoes) === JSON.stringify(b.questoes)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › mais versões que ordens distintas
-      if (pedido.modo === 'papel_foto' && versoesDoPapel(pedido.versoes) > ordensPossiveis(alvo.questoes, pedido.embaralhar)) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+      if (pedido.modo === 'papel_foto' && versoesDoPapel(pedido.versoes) >= ordensPossiveis(alvo.questoes, pedido.embaralhar)) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › mais versões que ordens distintas
-      if (pedido.modo === 'papel_foto' && versoesDoPapel(pedido.versoes) > ordensPossiveis(alvo.questoes, pedido.embaralhar)) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+      if (pedido.modo === 'papel_foto' && versoesDoPapel(pedido.versoes) > ordensPossiveis(alvo.questoes, { questoes: true, alternativas: true })) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts
-      if (pedido.modo === 'papel_foto' && versoesDoPapel(pedido.versoes) > ordensPossiveis(alvo.questoes, pedido.embaralhar)) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+      if (versoesDoPapel(pedido.versoes) > ordensPossiveis(alvo.questoes, pedido.embaralhar)) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: packages/core/src/auditoria/acoes.ts
teste: packages/core/src/auditoria/acoes.test.ts › atividade.aplicada: as versões vão de 1 a 4
-    }).refine((depois) => (depois.modo === 'papel_foto') === (depois.versoes !== null)),
+    }),
```

```mutacao
arquivo: packages/core/src/auditoria/acoes.ts
teste: packages/core/src/auditoria/acoes.test.ts › atividade.aplicada: as versões vão de 1 a 4
-      versoes: z.number().int().min(VERSOES_MINIMAS_DA_PROVA_NO_PAPEL).max(VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL).nullable(),
+      versoes: z.number().int().min(VERSOES_MINIMAS_DA_PROVA_NO_PAPEL).nullable(),
```

```mutacao
arquivo: packages/core/src/auditoria/acoes.ts
teste: packages/core/src/auditoria/acoes.test.ts › atividade.aplicada: as versões vão de 1 a 4
-      versoes: z.number().int().min(VERSOES_MINIMAS_DA_PROVA_NO_PAPEL).max(VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL).nullable(),
+      versoes: z.number().min(VERSOES_MINIMAS_DA_PROVA_NO_PAPEL).max(VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL).nullable(),
```

```mutacao
arquivo: packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › na aplicação online não nasce tentativa com `envio` papel
-  IF papel <> (NEW."envio" IS NOT DISTINCT FROM 'papel') THEN
+  IF papel AND (NEW."envio" IS DISTINCT FROM 'papel') THEN
```

```mutacao
arquivo: packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › na aplicação online não nasce tentativa com `envio` papel
-  IF NOT FOUND THEN
+  IF FOUND THEN
```

```mutacao
arquivo: packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › na aplicação online não nasce tentativa com `envio` papel
-CREATE TRIGGER "tentativa_atividade_envio_do_modo" BEFORE INSERT OR UPDATE OF "envio" ON "tentativa_atividade"
+CREATE TRIGGER "tentativa_atividade_envio_do_modo" BEFORE INSERT ON "tentativa_atividade"
```

```mutacao
arquivo: packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › na aplicação online não nasce tentativa com `envio` papel
-  SELECT "modo" = 'papel_foto' INTO papel FROM "atividade_aplicada" WHERE "escola_id" = NEW."escola_id" AND "id" = NEW."atividade_aplicada_id";
+  SELECT "modo" = 'papel_foto' INTO papel FROM "atividade_aplicada" WHERE "id" = NEW."atividade_aplicada_id";
```

```mutacao
arquivo: packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › o `modo` não muda depois do INSERT
-CREATE TRIGGER "atividade_aplicada_modo_imutavel" BEFORE UPDATE OF "modo", "versoes" ON "atividade_aplicada"
+CREATE TRIGGER "atividade_aplicada_modo_imutavel" BEFORE UPDATE OF "modo" ON "atividade_aplicada"
```

```mutacao
arquivo: packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › o `modo` não muda depois do INSERT
-  FOR EACH ROW WHEN (OLD."modo" IS DISTINCT FROM NEW."modo" OR OLD."versoes" IS DISTINCT FROM NEW."versoes")
+  FOR EACH ROW WHEN (OLD."versoes" IS DISTINCT FROM NEW."versoes")
```

```mutacao
arquivo: packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › o `modo` não muda depois do INSERT
-  FOR EACH ROW WHEN (OLD."modo" IS DISTINCT FROM NEW."modo" OR OLD."versoes" IS DISTINCT FROM NEW."versoes")
+  FOR EACH ROW WHEN (OLD."modo" IS DISTINCT FROM NEW."modo")
```

```mutacao
arquivo: packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › o `modo` não muda depois do INSERT
-  FOR EACH ROW WHEN (OLD."modo" IS DISTINCT FROM NEW."modo" OR OLD."versoes" IS DISTINCT FROM NEW."versoes")
+  FOR EACH ROW WHEN (OLD."modo" <> NEW."modo" OR OLD."versoes" <> NEW."versoes")
```

```mutacao
arquivo: packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql
teste: packages/core/src/db/schema/prova-no-papel.int.test.ts › o `modo` não muda depois do INSERT
-  FOR EACH ROW WHEN (OLD."modo" IS DISTINCT FROM NEW."modo" OR OLD."versoes" IS DISTINCT FROM NEW."versoes")
+  FOR EACH ROW
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
       .for('update')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
     return linha
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
     return linha
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
     return linha
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), isNull(folhaResposta.substituidaEm)))
     return linha
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId)))
     return linha
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › quem não é aluno confirmado
       .selectDistinct({ alunoId: vinculo.usuarioId, nome: usuario.nome })
       .from(vinculo)
-      .innerJoin(usuario, and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId)))
+      .innerJoin(usuario, eq(usuario.escolaId, vinculo.escolaId))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
       .selectDistinct({ alunoId: vinculo.usuarioId, nome: usuario.nome })
       .from(vinculo)
       .innerJoin(usuario, and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId)))
       .where(
         and(
-          eq(vinculo.escolaId, requireEscolaId()),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-          eq(tentativaAtividade.alunoId, folhaResposta.alunoId),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.id, folhaId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), isNull(folhaResposta.substituidaEm)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.id, folhaId), isNull(folhaResposta.substituidaEm)))
+      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.id, folhaId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts › ordensPossiveis
-  if (!embaralhar.questoes && !embaralhar.alternativas) return 1
+  if (!embaralhar.questoes) return 1
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts
-  const sorteada = (): OrdemDaProva => sortearOrdem(total, embaralhar, sortear) ?? ordemOriginal(total)
+  const sorteada = (): OrdemDaProva => sortearOrdem(total, embaralhar, sortear) ?? ordemOriginal(1)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-      .innerJoin(usuario, and(eq(usuario.escolaId, folhaResposta.escolaId), eq(usuario.id, folhaResposta.alunoId)))
+      .innerJoin(usuario, eq(usuario.escolaId, folhaResposta.escolaId))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › a lista de uma aplicação mais antiga
-          eq(tentativaAtividade.atividadeAplicadaId, folhaResposta.atividadeAplicadaId),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-      if (ativa !== undefined) {
+      if (false) {
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-      const criada = await folhas.saveSeNaoTemAtiva(aplicacaoId, alunoId, { versao: await folhas.versaoComMenosFolhas(aplicacaoId), codigo: novoCodigoDaFolha() })
+      const criada = await folhas.saveSeNaoTemAtiva(aplicacaoId, alunoId, { versao: 1, codigo: novoCodigoDaFolha() })
       if (criada !== undefined) return criada.codigo
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
       if (dele === undefined) throw new InvariantException('folha ativa sumiu depois do conflito')
-      return dele.codigo
+      return novoCodigoDaFolha()
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
       if (comFolhaAtiva.has(aluno.alunoId)) throw new InvariantException('duas folhas ativas do mesmo aluno')
       comFolhaAtiva.add(aluno.alunoId)
-      const situacao: SituacaoDaFolha = aluno.tentativaId === null ? 'falta' : aluno.manual ? 'manual' : 'lida'
+      const situacao: SituacaoDaFolha = aluno.tentativaId === null ? 'lida' : aluno.manual ? 'manual' : 'falta'
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
-      if (!(await new AtividadeAplicadaRepository(tx).alunosDaTurmaEntre(aplicacao.turmaId, [alunoId])).has(alunoId)) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
+      if (!(await new AtividadeAplicadaRepository(tx).alunosDaTurmaEntre(aplicacao.turmaId, [alunoId])).has(alunoId)) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › um item por aluno
-const porNome = (a: AlunoDaLista, b: AlunoDaLista): number => a.nome.localeCompare(b.nome, 'pt-BR') || a.alunoId.localeCompare(b.alunoId)
+const porNome = (a: AlunoDaLista, b: AlunoDaLista): number => b.nome.localeCompare(a.nome, 'pt-BR') || a.alunoId.localeCompare(b.alunoId)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › duas "Ana Souza"
-const porNome = (a: AlunoDaLista, b: AlunoDaLista): number => a.nome.localeCompare(b.nome, 'pt-BR') || a.alunoId.localeCompare(b.alunoId)
+const porNome = (a: AlunoDaLista, b: AlunoDaLista): number => a.nome.localeCompare(b.nome, 'pt-BR') || b.alunoId.localeCompare(a.alunoId)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › o empate é da versão de menor número
-      .orderBy(asc(total), asc(versaoDaProva.numero))
+      .orderBy(asc(total), sql`${versaoDaProva.numero} desc`)
```

Termos e linhas sem bloco, com o motivo (a crase é o termo que o `--faltando` lista):

- `eq(atividadeAplicada.escolaId, requireEscolaId())` (`#aplicacaoNoAlcance`): redundante com `comVinculoConfirmadoDoProfessor`, que prende o vínculo à escola do contexto, e com as FKs compostas da aplicação (mutante equivalente). Fica porque a regra 10 pede o escopo escrito no repository, e o `tenancy-guardian` o lê; o ano, o `id`, o modo e o vínculo têm bloco.
- `eq(usuario.escolaId, vinculo.escolaId)` e `eq(usuario.escolaId, folhaResposta.escolaId)` (as junções com `usuario`): `usuario.id` é a chave primária, então juntar só pelo id devolve as mesmas linhas (mutante equivalente); o outro termo da junção tem bloco.
- `eq(tentativaAtividade.escolaId, folhaResposta.escolaId)` e `eq(tentativaAtividade.anoLetivoId, folhaResposta.anoLetivoId)` (a junção com a tentativa): o termo seguinte, `atividadeAplicadaId`, tem bloco e já prende a tentativa à aplicação, que tem uma escola e um ano só (mutante equivalente).
- `eq(folhaResposta.escolaId, versaoDaProva.escolaId)` e `eq(folhaResposta.anoLetivoId, versaoDaProva.anoLetivoId)` (a contagem por versão): a junção também leva `atividadeAplicadaId` e `versao`, e a aplicação tem escola e ano únicos (mutante equivalente); o `where` da versão tem os três termos com bloco.

As guardas de defesa de `lista` (`comFolhaAtiva.has`) e de `reimprimir` (`nova === undefined`, `criada !== undefined`, `dele === undefined`) não têm mutação própria que mude o resultado: o `INSERT` depois do `substituir`, o `ON CONFLICT` e o índice parcial as deixam sem entrada. Entram nos blocos dos vizinhos que mudam o resultado (a versão da primeira folha, o código devolvido ao perdedor da corrida, a situação da lista, o `substituir`), citadas como contexto.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | "`lista(aplicacaoId, turmaId)` recebe a turma como argumento, separada da aplicação… Derivar a turma no próprio repository, pela aplicação, fecha isso por construção." | Tarefa 4.0, que é a primeira a reaproveitar o método: muda a assinatura do repository, e o service de hoje já passa a turma da aplicação lida no alcance. O docblock da `lista` avisa até lá. |
| tenancy-guardian (1ª), infra-guardian (1ª) | A lista não é paginada e ordena em memória. | `TODO.md`: a turma mais os transferidos fica sob `MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA`; registrar o teto se aparecer turma maior. Não muda comportamento agora. |
| infra-guardian (1ª) | "trocar o par `DROP` + `CREATE` por `CREATE OR REPLACE TRIGGER` (Postgres 14+)… vale conferir no Postgres de produção antes de trocar." | `TODO.md`, com a conferência no Postgres de produção: o próprio revisor diz que não bloqueia (`lock_timeout` de 5 s, deploy fora do horário letivo), e trocar a migration sem a conferência é arriscar o que está provado. |
| infra-guardian (1ª) | Dois alunos que entraram depois, reimpressos ao mesmo tempo, podem cair na mesma versão de menos folhas: "registrar como comportamento aceito no `cenarios.md`". | `TODO.md`, para o Arquiteto: o `cenarios.md` é documento da spec, e o Implementador não o edita. |
| revisor-geral (1ª) | "extrair o predicado do vínculo de aluno ativo e usar nos dois lugares" (`lista` e `alunosDaTurmaEntre`). | `TODO.md`: mexe em `atividade-aplicada.repository.ts`, que esta tarefa só importa, e caduca todos os revisores; os critérios hoje batem e os testes das duas rotas provam a mesma turma. |
| conformidade-reviewer (1ª) | "Na 5.0 e na 6.0 … este revisor precisa voltar a olhar a trilha até a aprovação do lote: o registro da validação (D56), `registrada_por` humano em toda `origem`, e a anulação nunca automática." | Tarefas 5.0 e 6.0: o `conformidade-reviewer` entra na linha "Subagentes obrigatórios" delas. Nada a fazer aqui. |
| privacy-guardian (1ª) | `prova-no-papel-isolamento.int.test.ts` testa coordenação, aluno e professora de outra escola, mas não o papel `rede`. | Não se aplica: `SessaoFixtures.sessoes` aceita só `PapelDeUsuario` (coordenador, professor e aluno), e não há sessão de `rede` nas fixtures de `apps/api/test`; a matriz e `matriz.test.ts` cobrem o `404` da rede. |
| tenancy-guardian (2ª) | `folhas.repository.ts:39`: "o comentário da classe ainda diz 'o mesmo `404` do inexistente' para o aluno fora das duas portas. Isso pode ser lido como `NAO_ENCONTRADO`. Escrever `FOLHA_NAO_E_DESTA_PROVA`, como já diz o comentário do service." | Tarefa 4.0, que volta a esse arquivo: é só texto de comentário, e o service já diz o certo. |
| test-engineer (2ª) | "A linha 'quem não é aluno confirmado da turma de agora' da tabela de testes do `3_task.md` ainda diz só `404` na reimpressão, mas o teste fixa `FOLHA_NAO_E_DESTA_PROVA`. Escrever o código ali." | Fica no `3_task.md` como está: é texto do documento, o teste e a spec já dizem o código, e mexer nele agora não muda o que se prova. |
| revisor-geral (2ª) | `3_task.md:101`: o item 8 da Autoconferência diz que o `grep` acha o código "em `techspec.md` §4 e `cenarios.md` §2", mas o `cenarios.md` só diz `404`. | Idem: texto do documento; o `grep` do item 8 não é o que o revisor audita. |
| revisor-geral, test-engineer, tenancy-guardian, privacy-guardian e infra-guardian (2ª) | O `alunoId` fora do formato de UUID responde `NAO_ENCONTRADO` (pelo `IdPipe`), e o válido que não é desta prova responde `FOLHA_NAO_E_DESTA_PROVA`; a Tech Spec §4 diz "um só `404`". Pedem ao Arquiteto deixar escrito na §4 que o id malformado é da validação da rota, e à 5.0 reaproveitar o mesmo `FOLHA_NAO_E_DESTA_PROVA` para o código de folha antigo, de outra aplicação e de outra escola, com corpo inteiro igual. | `TODO.md`, dono Arquiteto (a §4) e Implementador da 5.0 (o código da folha e o teste de isolamento com o código da escola B). |
| revisor-geral, test-engineer, infra-guardian e privacy-guardian (2ª) | O caso `a lista acima do teto` fixa um `500 ERRO_INTERNO` como esperado; anotar no item do `TODO.md` que a saída futura é paginar ou devolver erro tipado 4xx, e que quem fizer isso troca a asserção. Os 201 alunos pesam na suíte. | `TODO.md`, no item da lista sem paginação já registrado: dono, a tarefa que tratar o teto. |
| tenancy-guardian (2ª) | Na 5.0, o código antigo, o de outra aplicação e o de outra escola respondem o mesmo `FOLHA_NAO_E_DESTA_PROVA`, e o teste de isolamento dela inclui o código da escola B. | Tarefa 5.0 (a mesma linha acima). |
| conformidade-reviewer (2ª) | Na 5.0 e na 6.0, confirmar que a leitura da folha por foto chega a `Nota` só pela aprovação do lote com o registro da validação (D56). | Tarefas 5.0 e 6.0, com o `conformidade-reviewer` na linha "Subagentes obrigatórios" (já está em `5_task.md:4` e `6_task.md:4`). |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 12:49:27 | 2026-11-29 12:50:24 | `tenancy-guardian` | 1 | APROVADO | a233d7ecd56f4ae7b |
| 2026-11-29 12:49:46 | 2026-11-29 12:50:29 | `conformidade-reviewer` | 1 | APROVADO | ad7c40d56f6c2a0ad |
| 2026-11-29 12:49:30 | 2026-11-29 12:50:40 | `privacy-guardian` | 1 | APROVADO | a37fe84d49ef8e319 |
| 2026-11-29 12:49:34 | 2026-11-29 12:51:09 | `infra-guardian` | 1 | APROVADO | a90d00405c9ee7811 |
| 2026-11-29 12:49:42 | 2026-11-29 12:52:27 | `revisor-geral` | 1 | REPROVADO | a097dba97504d64d3 |
| 2026-11-29 12:49:38 | 2026-11-29 12:53:53 | `test-engineer` | 1 | APROVADO | a6b7fd787978cbd95 |
| 2026-11-29 13:45:37 | 2026-11-29 13:46:49 | `revisor-geral` | 2 | APROVADO | a56e8a391de2720b3 |
| 2026-11-29 13:46:08 | 2026-11-29 13:46:54 | `infra-guardian` | 2 | APROVADO | aed391f1f1e0a0e73 |
| 2026-11-29 13:46:16 | 2026-11-29 13:46:54 | `conformidade-reviewer` | 2 | APROVADO | a85bf3b9f7de0fbe7 |
| 2026-11-29 13:45:53 | 2026-11-29 13:46:56 | `tenancy-guardian` | 2 | APROVADO | abb5d8d0c076bc549 |
| 2026-11-29 13:46:00 | 2026-11-29 13:47:05 | `privacy-guardian` | 2 | APROVADO | a7102cbd08f392fd0 |
| 2026-11-29 13:45:45 | 2026-11-29 13:48:51 | `test-engineer` | 2 | APROVADO | a7e0cdc3712a381f3 |
