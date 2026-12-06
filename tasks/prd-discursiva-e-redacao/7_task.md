# Tarefa 7.0 — O professor lê e corrige as respostas, às cegas

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 6.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Encerrada a aplicação, o professor lê as respostas de uma questão em ordem embaralhada e estável, sem o nome na cega, e salva
um nível por critério e a devolutiva, com autor e hora.

## Contexto necessário

- `techspec.md` §4 (as duas rotas do professor, o `ref` e o 404), §5.5, §6, §7 ("DTO de saída", "Log")
- `prd.md` RF11, RF12, RF13, RF14, §7 (o aluno que escreve o nome no texto)
- `cenarios.md` §1 (RF11 "o aluno que abriu e não tocou", RF12, RF13, RF14), §2 (as duas rotas), §3 ("Duas correções da mesma
  resposta")
- `revisao-spec.md`, rodada 2 e 4: `ref` malformado dá o mesmo 404; o teto do corpo do `GET …/respostas`
- `.claude/rules/10`, `20` (itens 4, 5, 6, 9), `70` (itens 1 e 2a)
- Código: `apps/api/src/atividade/correcao/correcao.service.ts` e `correcao.repository.ts` (o alcance do professor e o
  `lockLote`); a rota da 5.0 em `apps/api/src/atividade/discursiva/`

## Subtarefas

- [x] 7.1 — `GET …/discursivas/:numero/respostas`, só com a aplicação encerrada: quem abriu a prova (a em branco sem linha
  também), o `ref` e a ordem da §4, `aluno` só sem cega ou `revelada`
- [x] 7.2 — `PUT …/respostas/:ref`, na ordem da §5.5: trava, `ref` recalculado, níveis (`NIVEL_INVALIDO`), os tetos da
  devolutiva, upsert com `corrigida_por` e `cega`; sem pendente depois da aprovação, `CONFLITO`
- [x] 7.3 — Nenhuma resposta, erro ou log leva aluno, tentativa ou semente na cega; log só com ids
- [x] 7.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/discursiva/correcao-discursiva.controller.ts` | novo |
| `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts` | novo |
| `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts` | novo |
| `apps/api/src/atividade/atividade.module.ts` | alterado |
| `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts` | novo |
| `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| salvar com nível e devolutiva; salvar de novo | integração | `corrigida_por` da sessão; a mesma linha, versão 1 | |  salvar a correção › grava um nível por critério e a devolutiva com a professora… |
| índice 6 num critério de 6; número de níveis errado; nível negativo | integração | `NIVEL_INVALIDO` | o 5 passa |  salvar a correção › o nível fora da rubrica, o número de níveis diferente… |
| devolutiva de 1.501 na discursiva e de 3.001 na redação | integração | os dois tetos | 1.500 e 3.000 passam |  salvar a correção › a devolutiva de 1.501 caracteres na discursiva… |
| aplicação aberta | integração | o `GET` e o `PUT` dão o 404 do inexistente | o corpo sem a sentinela |  só com a aplicação encerrada › com a aplicação aberta… |
| cega: o `GET` | integração | sem `aluno`, id, nome nem tentativa | a busca pelo id e pelo nome no corpo inteiro |  a correção cega › as respostas do `GET`, do `PUT` e dos erros dele não levam aluno… |
| cega: o `PUT` | integração | idem | |  a correção cega › as respostas do `GET`, do `PUT` e dos erros dele não levam aluno… |
| cega: `CONFLITO` e `NIVEL_INVALIDO` | integração | o erro não ecoa o aluno, o nome, a tentativa nem a devolutiva | | a correção cega › as respostas do `GET`, do `PUT` e dos erros dele não levam aluno… (o `NIVEL_INVALIDO`); depois da aprovação do lote › a versão aprovada e a em branco sem correção… (o `CONFLITO`) |
| aluno que escreveu o próprio nome | integração | o texto volta idêntico | fora da busca pelo nome |  a correção cega › o aluno que escreveu o próprio nome no texto… |
| a ordem em 30 alunos | integração | igual em duas leituras | diferente da de nome, id, criação e envio |  a correção cega › a ordem é a mesma em duas leituras… |
| `ref` de tentativa apagada entre o `GET` e o `PUT` | integração | 404, nenhuma correção em outro aluno | |  a `ref` e a trava › a `ref` de uma tentativa apagada entre o `GET` e o `PUT`… |
| a semente | integração | ausente de toda rota sobre a aplicação | |  a correção cega › depois do encerramento e da correção, a semente não aparece em rota nenhuma… |
| `cega` gravado | integração | verdadeiro antes de revelar; falso depois | |  a correção cega › `cega` grava verdadeiro antes de revelar… |
| `revelada` | integração | falso com uma faltando; verdadeiro com `aluno` depois da última | por lote, não por questão |  a correção cega › o nome só volta com todas as discursivas do lote corrigidas… |
| `correcaoCega` falso | integração | `aluno` desde o começo, `cega = false` | |  a correção cega › com a cega desligada, o aluno vem desde o começo… |
| versão aprovada semeada no banco, `PUT` sem `reabrir` | integração | `CONFLITO`, nada muda | a pendente da mesma aplicação se edita |  depois da aprovação do lote › a versão aprovada e a em branco sem correção…; antes de qualquer aprovação… |
| aluno que abriu e não tocou na 5 (sem linha) | integração | em `…/respostas` com `ref`, em branco; aceita devolutiva | o que não abriu fica fora da lista |  quem aparece na lista › quem abriu a prova entra…; o aluno que abriu e não tocou na questão 5… |
| em branco (vazia e só espaços) | integração | devolutiva com `niveis` nulo passa; com níveis, `NIVEL_INVALIDO` | sem `btrim`, vermelho |  quem aparece na lista › em branco, vazia ou só de espaços…; salvar a correção › a devolutiva só de espaços grava nula |
| duas correções da mesma resposta, a primeira na trava | integração | uma pendente, a devolutiva da segunda | |  a `ref` e a trava › duas correções da mesma resposta, a primeira na trava… |
| 45 redações de 5.000 | integração | o corpo do `GET` abaixo do teto declarado no teste | |  o transferido e o volume › 45 redações de 5.000 caracteres… |
| transferido | integração | o professor da turma nova não alcança a tentativa | o da turma de origem a lê |  o transferido e o volume › o aluno transferido depois de escrever… |
| log das duas rotas e dos recusados | integração | sem texto nem devolutiva | |  o que não deve sair › o `GET` e o `PUT`, aceitos e recusados, não escrevem texto… |
| isolamento (§2), `ref` de outra aplicação, `numero` de objetiva, `ref` malformado; o aluno dono e a coordenação | integração | 404 igual | |  `discursiva-isolamento.int.test.ts` › as rotas do professor que corrigem (7.0) › a escola B, a outra turma, a outra disciplina…; as rotas do professor: a escola sem ano… |
| repository no contexto da escola A com os ids da B; o ano anterior | integração | nada | tirar o `eq(escolaId)` ou o `eq(anoLetivoId)` deixa vermelho |  `discursiva-isolamento.int.test.ts` › as rotas do professor que corrigem (7.0) › no repository, o contexto da escola B com o ano e a professora da A… |
| corpo fora do contrato; os dois cabeçalhos | integração | `ENTRADA_INVALIDA`, nada grava; `Cache-Control: no-store` nas duas | o corpo com campo a mais | o corpo e o cabeçalho › o corpo que não é o do contrato… |
| `save` no contexto trocado | integração | a escola B ou o ano da B com a aplicação da A: recusado, nada nasce; o contexto certo grava | | `discursiva-isolamento.int.test.ts` › no repository, o contexto da escola B com o ano e a professora da A… |
| professor com Química e Física na mesma turma | integração | alcança a aplicação de Química; o vínculo `contestado` e o `pendente` não | | `discursiva-isolamento.int.test.ts` › a escola B, a outra turma, a outra disciplina… |
| todas as respostas em branco, cega | integração | `revelada` verdadeiro desde o começo, com o nome ao lado das em branco (por vacuidade, intencional) | | a correção cega › com todas as respostas em branco, a cega já nasce revelada… |
| o plano da consulta das respostas | integração | `tentativa_atividade` e `resposta_discursiva` por índice com a escola (a tentativa também com o ano e a aplicação), `atividade_aplicada` (a semente) e `usuario` por índice com a escola ou a chave na condição, nunca por índice sem condição, com 20.000 linhas de outras escolas e a escola nova fora da estatística | tirar a escola, o ano ou a aplicação da condição | o transferido e o volume › o `EXPLAIN` das três leituras das respostas entra por índice com a escola… |
| a fronteira de entrada | integração | as duas rotas na lista de `input-boundary-late-modules.int.test.ts` (id malformado, corpo a mais, corpo ausente) | | `input-boundary-late-modules.int.test.ts` › as duas linhas novas |

## Como testar

- Isolamento: `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › sem vínculo na turma; com vínculo
  encerrado…` (106) e `apps/api/src/atividade/contestacao/recusa.int.test.ts › o professor de outra escola, o de vínculo
  encerrado…` (436); id malformado: `apps/api/test/input-boundary-late-modules.int.test.ts`.
- Transferido: `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts:406`.
- Ordem embaralhada contra a de nome: `apps/api/src/atividade/embaralhamento.int.test.ts › sorteio fixo, dois alunos…` (127).
- Corrida: `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`), casando pela consulta da aplicação, sem `for update` no padrão (pergunta 10, item d).
- Montagem: `apps/api/test/atividade.fixture.ts` (`alunosComSessao` com 30 nomes, `encerrarAtividade`); o texto pela rota da 5.0.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

1. **Mutação de cada cláusula:** um bloco por cláusula e por termo do diff (seção "Mutações"): no repository, o escopo (escola, ano, aplicação, vínculo confirmado e disciplina) de cada uma das três leituras das respostas (as tentativas, os textos e os nomes), a `ref` e a semente que sai de uma subconsulta, a chave de junção do artefato (com motivo), o `for update`, as versões
   (`versao desc`, o `max(versao) + 1` e os cinco filtros dele (a aplicação, o aluno e o número com bloco; a escola e o ano na lista "Sem bloco próprio", com o motivo)), o `onConflictDoUpdate` (`targetWhere` e cada campo do `set`); no service, o 404 da aberta e do `numero` que não é discursiva, o `revelada`, o `comNome`, a numeração depois das objetivas,
   cada termo da conferência dos níveis, os dois tetos da devolutiva, o `CONFLITO` (os dois termos e a consulta da validação), o `cega` gravado e o nome na resposta; no controller, `@RequirePermissao`, o `IdPipe`, o pipe do `numero`, o da `ref` e o do corpo e o `Cache-Control`;
   no módulo, o provider e o `inject: [DB]`. Cada argumento que a fiação passa adiante troca pelo vazio.
2. **O texto na tela:** nenhum; a tarefa não tem tela (`grep -rln` em `e2e/` não tem o que procurar).
3. **O que distingue está no teste:** o aluno que abriu e não escreveu (sem linha), o em branco só de espaços, o transferido, 30 alunos com a ordem diferente da de nome, de id, de criação e de envio, o segundo professor na mesma pendente, o aluno de outra aplicação da mesma
   escola, a `ref` de outra aplicação, o ano anterior e a escola B; o nível 5 de 6 passa e o 6 não, a devolutiva de 1.500 e a de 3.000 passam, a de 1.501 e a de 3.001 não.
4. **Checagem anterior que responde antes:** o 404 da aplicação aberta, o do `numero` e o do `ref` respondem antes da conferência dos níveis, e o `NIVEL_INVALIDO` antes do `CONFLITO`: cada caso planta o que o antecede (aplicação encerrada, `ref` certa, escrita em
   branco ou não, versão aprovada por SQL antes do lote aprovado). O escopo do repository se prova no repository com o contexto trocado, e não só pela rota, porque a rota cai antes no vínculo.
5. **Asserção olha o resultado:** o corpo da resposta, as linhas de `correcao_discursiva` (versão, `corrigida_por`, `cega`, `aprovada_em`) e, na cega, a busca do id, do nome e da semente no corpo inteiro; o log capturado confere que não há texto nem devolutiva; o `EXPLAIN` (`consultaDasTentativas`, `consultaDosTextos` e `consultaDosNomes`) lê o plano com 20.000 linhas de outras escolas em cada tabela que cresce e a escola da A inserida depois do `analyze`.
6. **Guarda nova:** nenhuma. `tools/guardas/discursiva-fora-da-ia.ts` é a subtarefa 10.1 e ainda não existe: até a 10.0 entrar, só a revisão garante (`conformidade-reviewer`) que a pasta `discursiva/` não chama a porta de IA (D55; regra 70, item 2a), e este arquivo não importa nada de `ia`.
7. **Comentário que afirma o que o código não faz:** os do repository e do service descrevem a trava, a `ref` e o `CONFLITO`, e cada um tem o caso que o roda; o que diz que o nome "nem chega ao código" na cega é conferido pelo `nome: null` da leitura, com o bloco que o tira.
8. **Divergência:** as da seção "Divergências"; vão à `techspec.md` §4 e ao `cenarios.md` §1 antes dos revisores.
9. **Peça que já existe:** `CorrecaoRepository.consultaDasPendentes` (a contagem sem correção), `comVinculoConfirmadoDoProfessor` e `disciplinaDoArtefato` (o alcance), `discursivaEscrita` (a escrita), `MAXIMO_DA_DEVOLUTIVA`, `countCaracteres` e os esquemas da API em `packages/shared`;
   `vincularProfessor`, `encerrarAtividade` e `semearLote` das fixtures.
10. **Duas ao mesmo tempo:** duas correções da mesma resposta, a primeira presa na trava da aplicação: uma linha pendente, a devolutiva da segunda (o `for update` e o índice parcial `correcao_discursiva_uma_pendente`); a aprovação (`for key share`) é da 8.0.
11. **Linha da tabela → caso:** a coluna "Caso" acima.
12. **Expressão nova de SQL que o runbook roda:** nenhuma.
13. **Documento que descreve a regra antiga:** nenhum descreve rota de correção anterior (`grep -rn "discursivas/:numero/respostas" docs` não acha nada: a rota só está na Tech Spec); a Tech Spec §4 e o `cenarios.md` ganham a divergência desta tarefa.

## Fora do escopo desta tarefa

Aprovar (8.0); `reabrir` (9.0: aqui, sem pendente depois da aprovação, só o `CONFLITO`); a tela (13.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| `revelada` é por lote (nenhuma resposta escrita da aplicação sem correção, em qualquer discursiva; a aplicação cega em que ninguém escreveu nasce revelada, por vacuidade, e o nome vem ao lado das respostas em branco); `cega` no `PUT` é `correcaoCega` e o lote ainda ter resposta sem correção; a `ref` malformada passa por um pipe que responde o 404 de quem não acha ninguém (o lint pede pipe em todo parâmetro de caminho); a devolutiva acima do teto do formato é `ENTRADA_INVALIDA`; o `CONFLITO` é o de haver `validacao_do_lote`; as duas rotas respondem `Cache-Control: no-store` | a Tech Spec dizia só "toda resposta não vazia do lote corrigida" e "`CONFLITO`" sem dizer por quê; a `ref` malformada responde o mesmo 404 da de outra aplicação, para o erro não distinguir "malformada" de "de outro"; o código de erro do teto não estava escrito | `techspec.md` §4 (o parágrafo da `ref`, depois da tabela), `cenarios.md` §1 (RF12, RF13, a linha "A devolutiva acima do teto") |
| A consulta das respostas é de três leituras de uma tabela só (as tentativas com a `ref`, os textos e os nomes), juntadas no repository, e não uma junção de quatro tabelas | o `EXPLAIN` da junção, com a escola fora da estatística, entrava em cada tabela só pela escola e filtrava o ano e a aplicação depois (regra 80, item 8); a semente da `ref` sai de uma subconsulta pela chave da aplicação, e nunca chega ao código | `cenarios.md: não descreve` (a decisão é como a consulta é escrita; a regra é a 80, item 8, e o `EXPLAIN` está na tabela de testes) |
| `input-boundary-late-modules.int.test.ts` (as duas rotas na lista da fronteira de entrada), arquivo fora da lista | a lista é onde a fronteira de entrada das rotas do professor se prova (id malformado, corpo a mais, corpo ausente), como a 5.0 fez com a do aluno | `cenarios.md: não descreve` (a decisão é onde o teste mora) |

## Mutações

`--faltando`: lista vazia. 130 blocos, cada um aplicado com o caso citado isolado, e todos ficam vermelhos. O `@RequirePermissao` não sai: troca pela permissão que o professor não tem (`governanca`, `ler_resumo`), porque sem o decorador a API nem sobe (erro de carga, e o portão recusa); o `for('update')`, o `inject: []` e os argumentos que a fiação passa adiante trocam pelo vazio. O que o diff não toca fica como estava.

Sem bloco próprio, com o motivo (as que o `--faltando` lista e que nenhuma mutação distingue):

- `eq(artefato.escolaId, atividadeAplicada.escolaId)` e `eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId)` (a `artefatoDaAplicacao`): chaves de junção redundantes com a FK composta que prende o artefato à mesma escola e ao mesmo ano da aplicação; o escopo que decide quem alcança é o do `where` (`escolaId` e `anoLetivoId` do contexto, o `id` e o vínculo), com bloco próprio em cada termo. A subconsulta da semente em `#ref` leva a escola e o ano do contexto junto do `id`, que é a chave primária: tirar a escola ou o ano deixa a mesma linha, e só o `id` tem bloco.
- `refDaRespostaSchema` no `@Param('ref', …)`: o pipe existe porque o lint exige pipe em todo parâmetro de caminho (D81), e não por comportamento: a `ref` malformada não acharia ninguém no `alunoDaRef` e cairia no mesmo 404, e nenhum teste distingue um do outro. O bloco que troca o esquema pelo do `numero` prova só que o pipe está ligado à `ref` (toda `ref` válida passa a dar 404).
- `v.escola_id = ${escolaId}` e `v.ano_letivo_id = ${anoLetivoId}` na subconsulta da `versao` do `save`: a mutação é equivalente. O `v.atividade_aplicada_id`, que tem bloco, já prende a linha a uma aplicação, e a aplicação tem uma escola e um ano só (a FK composta de `correcao_discursiva` para `tentativa_atividade`, por escola, ano, aplicação e aluno, em `packages/core/src/db/schema/discursiva.ts`). Tirar a escola ou o ano não muda o `max`, e nenhum teste distingue um do outro. Os dois filtros estão ali para a subconsulta seguir o escopo das outras consultas e entrar no índice que começa por ele (regra 10, itens 2 e 3; recomendação do `tenancy-guardian` na rodada 1). O `save` com o contexto trocado (`discursiva-isolamento.int.test.ts` › no repository, o contexto da escola B…) prova o escopo do `insert`, não o desta subconsulta.

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a devolutiva só de espaços grava nula
-if (texto !== null && countCaracteres(texto) > MAXIMO_DA_DEVOLUTIVA[formato]) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+if (true && countCaracteres(texto) > MAXIMO_DA_DEVOLUTIVA[formato]) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › as respostas do `GET`, do `PUT` e dos erros dele não levam aluno
-return respostaCorrigidaResponseSchema.parse({ ref, correcao: correcaoDaTela(salva), ...(nome === undefined ? {} : { aluno: { id: alunoId, nome } }) })
+return respostaCorrigidaResponseSchema.parse({ ref, correcao: correcaoDaTela(salva), ...{ aluno: { id: alunoId, nome } } })
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › a escola B, a outra turma, a outra disciplina, sem vínculo
-if (alunoId === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-eq(atividadeAplicada.id, id),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › a escola B, a outra turma, a outra disciplina, sem vínculo
-comVinculoConfirmadoDoProfessor(this.banco, atividadeAplicada, disciplinaDoArtefato(this.banco, atividadeAplicada)),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(this.#noAlcance(id))
+.where(undefined)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › duas correções da mesma resposta, a primeira na trava
-const [linha] = await this.#aplicacao(id).for('update', { of: atividadeAplicada })
+const [linha] = await this.#aplicacao(id)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-eq(tentativaAtividade.escolaId, requireEscolaId()),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › quem abriu a prova entra, com ou sem linha de texto
-eq(tentativaAtividade.atividadeAplicadaId, id),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › quem abriu a prova entra, com ou sem linha de texto
-.where(this.#daAplicacao(id))
+.where(undefined)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › quem abriu a prova entra, com ou sem linha de texto
-.select({ alunoId: respostaDiscursiva.alunoId, texto: respostaDiscursiva.texto, escrita: sql<boolean>`${discursivaEscrita}` })
+.select({ alunoId: respostaDiscursiva.alunoId, texto: respostaDiscursiva.texto, escrita: sql<boolean>`true` })
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-const artefatoDaAplicacao = and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId))
+const artefatoDaAplicacao = and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), undefined)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(usuario.escolaId, requireEscolaId()), eq(usuario.id, alunoId)))
+.where(and(undefined, eq(usuario.id, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(usuario.escolaId, requireEscolaId()), eq(usuario.id, alunoId)))
+.where(and(eq(usuario.escolaId, requireEscolaId()), undefined))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.alunoId, alunoId), eq(respostaDiscursiva.numero, numero)))
+.where(and(undefined, eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.alunoId, alunoId), eq(respostaDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.alunoId, alunoId), eq(respostaDiscursiva.numero, numero)))
+.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), undefined, eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.alunoId, alunoId), eq(respostaDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.alunoId, alunoId), eq(respostaDiscursiva.numero, numero)))
+.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), undefined, eq(respostaDiscursiva.alunoId, alunoId), eq(respostaDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.alunoId, alunoId), eq(respostaDiscursiva.numero, numero)))
+.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), undefined, eq(respostaDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.alunoId, alunoId), eq(respostaDiscursiva.numero, numero)))
+.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.alunoId, alunoId), undefined))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o aluno que abriu e não tocou na questão 5 aceita a devolutiva
-return linha?.escrita === true
+return linha?.escrita !== false
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.numero, numero)))
+.where(and(undefined, eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.numero, numero)))
+.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), undefined, eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.numero, numero)))
+.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), undefined, eq(correcaoDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.numero, numero)))
+.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), undefined))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.orderBy(asc(correcaoDiscursiva.alunoId), sql`${correcaoDiscursiva.versao} desc`)
+.orderBy(asc(correcaoDiscursiva.alunoId), sql`${correcaoDiscursiva.versao} asc`)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.alunoId, alunoId), eq(correcaoDiscursiva.numero, numero)))
+.where(and(undefined, eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.alunoId, alunoId), eq(correcaoDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.alunoId, alunoId), eq(correcaoDiscursiva.numero, numero)))
+.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), undefined, eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.alunoId, alunoId), eq(correcaoDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.alunoId, alunoId), eq(correcaoDiscursiva.numero, numero)))
+.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), undefined, eq(correcaoDiscursiva.alunoId, alunoId), eq(correcaoDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.alunoId, alunoId), eq(correcaoDiscursiva.numero, numero)))
+.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), undefined, eq(correcaoDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.alunoId, alunoId), eq(correcaoDiscursiva.numero, numero)))
+.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.alunoId, alunoId), undefined))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.orderBy(sql`${correcaoDiscursiva.versao} desc`)
+.orderBy(sql`${correcaoDiscursiva.versao} asc`)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(validacaoDoLote.escolaId, requireEscolaId()), eq(validacaoDoLote.anoLetivoId, requireAnoEmCurso()), eq(validacaoDoLote.atividadeAplicadaId, id)))
+.where(and(undefined, eq(validacaoDoLote.anoLetivoId, requireAnoEmCurso()), eq(validacaoDoLote.atividadeAplicadaId, id)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(validacaoDoLote.escolaId, requireEscolaId()), eq(validacaoDoLote.anoLetivoId, requireAnoEmCurso()), eq(validacaoDoLote.atividadeAplicadaId, id)))
+.where(and(eq(validacaoDoLote.escolaId, requireEscolaId()), undefined, eq(validacaoDoLote.atividadeAplicadaId, id)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(validacaoDoLote.escolaId, requireEscolaId()), eq(validacaoDoLote.anoLetivoId, requireAnoEmCurso()), eq(validacaoDoLote.atividadeAplicadaId, id)))
+.where(and(eq(validacaoDoLote.escolaId, requireEscolaId()), eq(validacaoDoLote.anoLetivoId, requireAnoEmCurso()), undefined))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › antes de qualquer aprovação, a em branco sem correção aceita a devolutiva
-return linhas.length > 0
+return linhas.length >= 0
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
-versao: sql`coalesce((select max(v.versao) from ${correcaoDiscursiva} v where v.escola_id = ${escolaId} and v.ano_letivo_id = ${anoLetivoId} and v.atividade_aplicada_id = ${correcao.atividadeAplicadaId} and v.aluno_id = ${correcao.alunoId} and v.numero = ${correcao.numero}), 0) + 1`,
+versao: sql`coalesce((select max(v.versao) from ${correcaoDiscursiva} v where v.escola_id = ${escolaId} and v.ano_letivo_id = ${anoLetivoId} and v.atividade_aplicada_id = ${correcao.atividadeAplicadaId} and v.aluno_id = ${correcao.alunoId} and v.numero = ${correcao.numero}), 0) + 2`,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
-versao: sql`coalesce((select max(v.versao) from ${correcaoDiscursiva} v where v.escola_id = ${escolaId} and v.ano_letivo_id = ${anoLetivoId} and v.atividade_aplicada_id = ${correcao.atividadeAplicadaId} and v.aluno_id = ${correcao.alunoId} and v.numero = ${correcao.numero}), 0) + 1`,
+versao: sql`coalesce((select max(v.versao) from ${correcaoDiscursiva} v where v.escola_id = ${escolaId} and v.ano_letivo_id = ${anoLetivoId} and v.aluno_id = ${correcao.alunoId} and v.numero = ${correcao.numero}), 0) + 1`,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o nome só volta com todas as discursivas do lote corrigidas
-versao: sql`coalesce((select max(v.versao) from ${correcaoDiscursiva} v where v.escola_id = ${escolaId} and v.ano_letivo_id = ${anoLetivoId} and v.atividade_aplicada_id = ${correcao.atividadeAplicadaId} and v.aluno_id = ${correcao.alunoId} and v.numero = ${correcao.numero}), 0) + 1`,
+versao: sql`coalesce((select max(v.versao) from ${correcaoDiscursiva} v where v.escola_id = ${escolaId} and v.ano_letivo_id = ${anoLetivoId} and v.atividade_aplicada_id = ${correcao.atividadeAplicadaId} and v.numero = ${correcao.numero}), 0) + 1`,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o nome só volta com todas as discursivas do lote corrigidas
-versao: sql`coalesce((select max(v.versao) from ${correcaoDiscursiva} v where v.escola_id = ${escolaId} and v.ano_letivo_id = ${anoLetivoId} and v.atividade_aplicada_id = ${correcao.atividadeAplicadaId} and v.aluno_id = ${correcao.alunoId} and v.numero = ${correcao.numero}), 0) + 1`,
+versao: sql`coalesce((select max(v.versao) from ${correcaoDiscursiva} v where v.escola_id = ${escolaId} and v.ano_letivo_id = ${anoLetivoId} and v.atividade_aplicada_id = ${correcao.atividadeAplicadaId} and v.aluno_id = ${correcao.alunoId}), 0) + 1`,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
-targetWhere: sql`${correcaoDiscursiva.aprovadaEm} is null`,
+targetWhere: sql`${correcaoDiscursiva.aprovadaEm} is not null`,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
-set: { niveis: correcao.niveis, devolutiva: correcao.devolutiva, cega: correcao.cega, corrigidaPor: requestSessao().usuarioId, corrigidaEm: sql`now()` },
+set: { devolutiva: correcao.devolutiva, cega: correcao.cega, corrigidaPor: requestSessao().usuarioId, corrigidaEm: sql`now()` },
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
-set: { niveis: correcao.niveis, devolutiva: correcao.devolutiva, cega: correcao.cega, corrigidaPor: requestSessao().usuarioId, corrigidaEm: sql`now()` },
+set: { niveis: correcao.niveis, cega: correcao.cega, corrigidaPor: requestSessao().usuarioId, corrigidaEm: sql`now()` },
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
-set: { niveis: correcao.niveis, devolutiva: correcao.devolutiva, cega: correcao.cega, corrigidaPor: requestSessao().usuarioId, corrigidaEm: sql`now()` },
+set: { niveis: correcao.niveis, devolutiva: correcao.devolutiva, corrigidaPor: requestSessao().usuarioId, corrigidaEm: sql`now()` },
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
-set: { niveis: correcao.niveis, devolutiva: correcao.devolutiva, cega: correcao.cega, corrigidaPor: requestSessao().usuarioId, corrigidaEm: sql`now()` },
+set: { niveis: correcao.niveis, devolutiva: correcao.devolutiva, cega: correcao.cega, corrigidaEm: sql`now()` },
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
-set: { niveis: correcao.niveis, devolutiva: correcao.devolutiva, cega: correcao.cega, corrigidaPor: requestSessao().usuarioId, corrigidaEm: sql`now()` },
+set: { niveis: correcao.niveis, devolutiva: correcao.devolutiva, cega: correcao.cega, corrigidaPor: requestSessao().usuarioId },
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
-niveis: correcao.niveis,
+niveis: null,
 devolutiva: correcao.devolutiva,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
 niveis: correcao.niveis,
-devolutiva: correcao.devolutiva,
+devolutiva: null,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
 devolutiva: correcao.devolutiva,
-cega: correcao.cega,
+cega: false,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
 cega: correcao.cega,
-corrigidaPor: requestSessao().usuarioId,
+corrigidaPor: correcao.alunoId,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › com a aplicação aberta, o `GET` e o `PUT` respondem o 404 do inexistente
-if (aplicacao === undefined || aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+if (false || aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
 if (discursivaDoNumero(aplicacao.conteudo, numero) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › com a aplicação aberta, o `GET` e o `PUT` respondem o 404 do inexistente
-if (aplicacao === undefined || aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+if (aplicacao === undefined || false) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
 if (discursivaDoNumero(aplicacao.conteudo, numero) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › com a aplicação aberta, o `GET` e o `PUT` respondem o 404 do inexistente
-if (aplicacao === undefined || aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+if (false || aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
 const discursiva = discursivaDoNumero(aplicacao.conteudo, numero)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › com a aplicação aberta, o `GET` e o `PUT` respondem o 404 do inexistente
-if (aplicacao === undefined || aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+if (aplicacao === undefined || false) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
 const discursiva = discursivaDoNumero(aplicacao.conteudo, numero)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › a escola B, a outra turma, a outra disciplina, sem vínculo
-if (discursivaDoNumero(aplicacao.conteudo, numero) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › a escola B, a outra turma, a outra disciplina, sem vínculo
-if (discursiva === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o nome só volta com todas as discursivas do lote corrigidas
-const revelada = (await this.#semCorrecao(tx, id)) === 0
+const revelada = (await this.#semCorrecao(tx, id)) !== 0
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › com a cega desligada, o aluno vem desde o começo
-const comNome = !aplicacao.correcaoCega || revelada
+const comNome = false || revelada
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o nome só volta com todas as discursivas do lote corrigidas
-const comNome = !aplicacao.correcaoCega || revelada
+const comNome = !aplicacao.correcaoCega || false
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › as respostas do `GET`, do `PUT` e dos erros dele não levam aluno
-repositorio.respostas(id, numero, comNome)
+repositorio.respostas(id, numero, true)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › quem abriu a prova entra, com ou sem linha de texto
-cega: aplicacao.correcaoCega,
+cega: false,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o nome só volta com todas as discursivas do lote corrigidas
 cega: aplicacao.correcaoCega,
-revelada,
+revelada: false,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › quem abriu a prova entra, com ou sem linha de texto
-ordem: indice + 1,
+ordem: indice,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › quem abriu a prova entra, com ou sem linha de texto
-texto: texto ?? '',
+texto: texto ?? 'x',
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › quem abriu a prova entra, com ou sem linha de texto
-emBranco: !escrita,
+emBranco: escrita,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
-...(correcao === undefined ? {} : { correcao: correcaoDaTela(correcao) }),
+...{},
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › as respostas do `GET`, do `PUT` e dos erros dele não levam aluno
-...(nome === null ? {} : { aluno: { id: alunoId, nome } }),
+...{ aluno: { id: alunoId, nome } },
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › com a cega desligada, o aluno vem desde o começo
-...(nome === null ? {} : { aluno: { id: alunoId, nome } }),
+...{},
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a versão aprovada e a em branco sem correção, sem `reabrir`, respondem CONFLITO
-return { niveis, devolutiva, corrigidaEm: corrigidaEm.toISOString(), aprovada: aprovadaEm !== null }
+return { niveis, devolutiva, corrigidaEm: corrigidaEm.toISOString(), aprovada: false }
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o nome só volta com todas as discursivas do lote corrigidas
-return discursivas?.[numero - questoes.length - 1]
+return discursivas?.[numero - questoes.length]
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o nome só volta com todas as discursivas do lote corrigidas
-return contagens.reduce((soma, { quantas }) => soma + quantas, 0)
+return contagens.reduce((soma, { quantas }) => soma + 0 * quantas, 0)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o nível fora da rubrica, o número de níveis diferente
-return nivel >= 0 && nivel < criterio.niveis.length
+return true && nivel < criterio.niveis.length
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o nível fora da rubrica, o número de níveis diferente
 const nivel = niveis[indice] ?? -1
-return nivel >= 0 && nivel < criterio.niveis.length
+return nivel >= 0 && true
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o nível fora da rubrica, o número de níveis diferente
-const texto = devolutiva === null || devolutiva.trim() === '' ? null : devolutiva
+const texto = false || devolutiva.trim() === '' ? null : devolutiva
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a devolutiva só de espaços grava nula
-const texto = devolutiva === null || devolutiva.trim() === '' ? null : devolutiva
+const texto = devolutiva === null || false ? null : devolutiva
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a devolutiva de 1.501 caracteres na discursiva
-if (texto !== null && countCaracteres(texto) > MAXIMO_DA_DEVOLUTIVA[formato]) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+if (texto !== null && countCaracteres(texto) >= MAXIMO_DA_DEVOLUTIVA[formato]) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a devolutiva de 1.501 caracteres na discursiva
-if (texto !== null && countCaracteres(texto) > MAXIMO_DA_DEVOLUTIVA[formato]) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+if (texto !== null && countCaracteres(texto) > MAXIMO_DA_DEVOLUTIVA.redacao) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a devolutiva de 1.501 caracteres na discursiva
-if (texto !== null && countCaracteres(texto) > MAXIMO_DA_DEVOLUTIVA[formato]) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+if (texto !== null && countCaracteres(texto) > MAXIMO_DA_DEVOLUTIVA.discursiva) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a versão aprovada e a em branco sem correção, sem `reabrir`, respondem CONFLITO
-if ((ultima === undefined || ultima.aprovadaEm !== null) && (await repositorio.loteJaAprovado(id))) throw new DomainException(ErrorCode.CONFLITO)
+if ((false || ultima.aprovadaEm !== null) && (await repositorio.loteJaAprovado(id))) throw new DomainException(ErrorCode.CONFLITO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a versão aprovada e a em branco sem correção, sem `reabrir`, respondem CONFLITO
-if ((ultima === undefined || ultima.aprovadaEm !== null) && (await repositorio.loteJaAprovado(id))) throw new DomainException(ErrorCode.CONFLITO)
+if ((ultima === undefined || false) && (await repositorio.loteJaAprovado(id))) throw new DomainException(ErrorCode.CONFLITO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a versão aprovada e a em branco sem correção, sem `reabrir`, respondem CONFLITO
-if ((ultima === undefined || ultima.aprovadaEm !== null) && (await repositorio.loteJaAprovado(id))) throw new DomainException(ErrorCode.CONFLITO)
+if (true && (await repositorio.loteJaAprovado(id))) throw new DomainException(ErrorCode.CONFLITO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › antes de qualquer aprovação, a em branco sem correção aceita a devolutiva
-if ((ultima === undefined || ultima.aprovadaEm !== null) && (await repositorio.loteJaAprovado(id))) throw new DomainException(ErrorCode.CONFLITO)
+if ((ultima === undefined || ultima.aprovadaEm !== null) && true) throw new DomainException(ErrorCode.CONFLITO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › com a cega desligada, o aluno vem desde o começo
-const cega = aplicacao.correcaoCega && (await this.#semCorrecao(tx, id)) > 0
+const cega = true && (await this.#semCorrecao(tx, id)) > 0
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › `cega` grava verdadeiro antes de revelar
-const cega = aplicacao.correcaoCega && (await this.#semCorrecao(tx, id)) > 0
+const cega = aplicacao.correcaoCega && true
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › as respostas do `GET`, do `PUT` e dos erros dele não levam aluno
-const nome = cega ? undefined : await repositorio.nomeDoAluno(alunoId)
+const nome = await repositorio.nomeDoAluno(alunoId)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › com a cega desligada, o aluno vem desde o começo
-const nome = cega ? undefined : await repositorio.nomeDoAluno(alunoId)
+const nome = undefined
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › com a cega desligada, o aluno vem desde o começo
-...(nome === undefined ? {} : { aluno: { id: alunoId, nome } })
+...{}
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › `cega` grava verdadeiro antes de revelar
-const salva = await repositorio.save({ atividadeAplicadaId: id, alunoId, numero, niveis, devolutiva: texto, cega })
+const salva = await repositorio.save({ atividadeAplicadaId: id, alunoId, numero, niveis, devolutiva: texto, cega: false })
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a devolutiva só de espaços grava nula
-const salva = await repositorio.save({ atividadeAplicadaId: id, alunoId, numero, niveis, devolutiva: texto, cega })
+const salva = await repositorio.save({ atividadeAplicadaId: id, alunoId, numero, niveis, devolutiva, cega })
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
-const salva = await repositorio.save({ atividadeAplicadaId: id, alunoId, numero, niveis, devolutiva: texto, cega })
+const salva = await repositorio.save({ atividadeAplicadaId: id, alunoId, numero, niveis: [0, 0], devolutiva: texto, cega })
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.controller.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › a escola B, a outra turma, a outra disciplina, sem vínculo
-@RequirePermissao('correcao', 'ler_discursivas')
+@RequirePermissao('governanca', 'ler_resumo')
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.controller.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › a escola B, a outra turma, a outra disciplina, sem vínculo
-@RequirePermissao('correcao', 'corrigir_discursiva')
+@RequirePermissao('governanca', 'ler_resumo')
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.controller.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o corpo que não é o do contrato é ENTRADA_INVALIDA
 @RequirePermissao('correcao', 'ler_discursivas')
-@Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.controller.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o corpo que não é o do contrato é ENTRADA_INVALIDA
 @RequirePermissao('correcao', 'corrigir_discursiva')
-@Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.controller.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › a escola B, a outra turma, a outra disciplina, sem vínculo
-@Param('id', IdPipe) id: string,
+@Param('id') id: string,
 @Param('numero', new ZodValidationPipe(questaoDoCaminhoSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) numero: number,
 ): Promise<RespostasDiscursivasResponse> {
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.controller.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › a escola B, a outra turma, a outra disciplina, sem vínculo
-@Param('id', IdPipe) id: string,
+@Param('id') id: string,
 @Param('numero', new ZodValidationPipe(questaoDoCaminhoSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) numero: number,
 @Param('ref', new ZodValidationPipe(refDaRespostaSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) ref: string,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.controller.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › a escola B, a outra turma, a outra disciplina, sem vínculo
 @Param('id', IdPipe) id: string,
-@Param('numero', new ZodValidationPipe(questaoDoCaminhoSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) numero: number,
+@Param('numero') numero: number,
 ): Promise<RespostasDiscursivasResponse> {
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.controller.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › a escola B, a outra turma, a outra disciplina, sem vínculo
 @Param('id', IdPipe) id: string,
-@Param('numero', new ZodValidationPipe(questaoDoCaminhoSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) numero: number,
+@Param('numero') numero: number,
 @Param('ref', new ZodValidationPipe(refDaRespostaSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) ref: string,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.controller.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o corpo que não é o do contrato é ENTRADA_INVALIDA
-@Body(new ZodValidationPipe(corrigirRespostaDiscursivaRequestSchema)) pedido: CorrigirRespostaDiscursivaRequest,
+@Body() pedido: CorrigirRespostaDiscursivaRequest,
```

```mutacao
arquivo: apps/api/src/atividade/atividade.module.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › quem abriu a prova entra, com ou sem linha de texto
-controllers: [AtividadeAplicadaController, MinhaAtividadeController, LoteController, DesempenhoController, AtencaoController, CorrecaoDoGabaritoController, ContestacaoController, RecusaDaContestacaoController, RespostaDiscursivaController, CorrecaoDiscursivaController],
+controllers: [AtividadeAplicadaController, MinhaAtividadeController, LoteController, DesempenhoController, AtencaoController, CorrecaoDoGabaritoController, ContestacaoController, RecusaDaContestacaoController, RespostaDiscursivaController],
```

```mutacao
arquivo: apps/api/src/atividade/atividade.module.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › quem abriu a prova entra, com ou sem linha de texto
-{ provide: CorrecaoDiscursivaService, useFactory: (banco: Database) => new CorrecaoDiscursivaService(banco), inject: [DB] },
+{ provide: CorrecaoDiscursivaService, useFactory: (banco: Database) => new CorrecaoDiscursivaService(banco), inject: [] },
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
 if (gravada === undefined) throw new InvariantException('correção da discursiva não gravada')
-return gravada
+return { ...gravada, devolutiva: null }
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › em branco, vazia ou só de espaços
-if (!escrita) return niveis === null
+if (!escrita) return true
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › em branco, vazia ou só de espaços
-if (!escrita) return niveis === null
+if (false) return niveis === null
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › em branco, vazia ou só de espaços
-if (niveis === null || niveis.length !== criterios.length) return false
+if (false || niveis.length !== criterios.length) return false
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o nível fora da rubrica, o número de níveis diferente
-if (niveis === null || niveis.length !== criterios.length) return false
+if (niveis === null || false) return false
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o nível fora da rubrica, o número de níveis diferente
-if (!niveisConferem(niveis, discursiva.rubrica.criterios, escrita)) throw new DomainException(ErrorCode.NIVEL_INVALIDO)
+if (false) throw new DomainException(ErrorCode.NIVEL_INVALIDO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.controller.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
-@Param('ref', new ZodValidationPipe(refDaRespostaSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) ref: string,
+@Param('ref', new ZodValidationPipe(questaoDoCaminhoSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) ref: string,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o `EXPLAIN` das três leituras das respostas
-eq(tentativaAtividade.escolaId, requireEscolaId()),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o `EXPLAIN` das três leituras das respostas
-eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o `EXPLAIN` das três leituras das respostas
-eq(tentativaAtividade.atividadeAplicadaId, id),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
 return and(
-eq(atividadeAplicada.escolaId, requireEscolaId()),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
 eq(atividadeAplicada.escolaId, requireEscolaId()),
-eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › grava um nível por critério e a devolutiva com a professora
-const semente = sql<string>`(select ${atividadeAplicada.sementeDaCega}::text from ${atividadeAplicada} where ${and(eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()), eq(atividadeAplicada.id, id))})`
+const semente = sql<string>`(select ${atividadeAplicada.sementeDaCega}::text from ${atividadeAplicada} where ${and(eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()))})`
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a ordem é a mesma em duas leituras
-return this.banco.select({ ref, alunoId: tentativaAtividade.alunoId }).from(tentativaAtividade).where(this.#daAplicacao(id)).orderBy(sql`${ref} collate "C"`)
+return this.banco.select({ ref, alunoId: tentativaAtividade.alunoId }).from(tentativaAtividade).where(this.#daAplicacao(id)).orderBy(tentativaAtividade.alunoId)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › quem abriu a prova entra, com ou sem linha de texto
-return this.banco.select({ ref, alunoId: tentativaAtividade.alunoId }).from(tentativaAtividade).where(this.#daAplicacao(id)).orderBy(sql`${ref} collate "C"`)
+return this.banco.select({ ref, alunoId: tentativaAtividade.alunoId }).from(tentativaAtividade).where(undefined).orderBy(sql`${ref} collate "C"`)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › as respostas do `GET`, do `PUT` e dos erros dele não levam aluno
-const nomes = comNome ? await this.consultaDosNomes(tentativas.map(({ alunoId }) => alunoId)) : []
+const nomes = true ? await this.consultaDosNomes(tentativas.map(({ alunoId }) => alunoId)) : []
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › com a cega desligada, o aluno vem desde o começo
-const nomes = comNome ? await this.consultaDosNomes(tentativas.map(({ alunoId }) => alunoId)) : []
+const nomes = false ? await this.consultaDosNomes(tentativas.map(({ alunoId }) => alunoId)) : []
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › quem abriu a prova entra, com ou sem linha de texto
-return tentativas.map(({ ref, alunoId }) => ({ ref, alunoId, texto: textoDe.get(alunoId)?.texto ?? null, escrita: textoDe.get(alunoId)?.escrita ?? false, nome: nomeDe.get(alunoId) ?? null }))
+return tentativas.map(({ ref, alunoId }) => ({ ref, alunoId, texto: textoDe.get(alunoId)?.texto ?? 'x', escrita: textoDe.get(alunoId)?.escrita ?? false, nome: nomeDe.get(alunoId) ?? null }))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › quem abriu a prova entra, com ou sem linha de texto
-return tentativas.map(({ ref, alunoId }) => ({ ref, alunoId, texto: textoDe.get(alunoId)?.texto ?? null, escrita: textoDe.get(alunoId)?.escrita ?? false, nome: nomeDe.get(alunoId) ?? null }))
+return tentativas.map(({ ref, alunoId }) => ({ ref, alunoId, texto: textoDe.get(alunoId)?.texto ?? null, escrita: textoDe.get(alunoId)?.escrita ?? true, nome: nomeDe.get(alunoId) ?? null }))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › as respostas do `GET`, do `PUT` e dos erros dele não levam aluno
-return tentativas.map(({ ref, alunoId }) => ({ ref, alunoId, texto: textoDe.get(alunoId)?.texto ?? null, escrita: textoDe.get(alunoId)?.escrita ?? false, nome: nomeDe.get(alunoId) ?? null }))
+return tentativas.map(({ ref, alunoId }) => ({ ref, alunoId, texto: textoDe.get(alunoId)?.texto ?? null, escrita: textoDe.get(alunoId)?.escrita ?? false, nome: nomeDe.get(alunoId) ?? 'x' }))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.numero, numero)))
+.where(and(undefined, eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.numero, numero)))
+.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), undefined, eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.numero, numero)))
+.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), undefined, eq(respostaDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.numero, numero)))
+.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), undefined))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › o `EXPLAIN` das três leituras das respostas
-.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.numero, numero)))
+.where(and(eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.numero, numero)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(usuario.escolaId, requireEscolaId()), inArray(usuario.id, [...alunoIds])))
+.where(and(undefined, inArray(usuario.id, [...alunoIds])))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola B com o ano e a professora da A
-.where(and(eq(usuario.escolaId, requireEscolaId()), inArray(usuario.id, [...alunoIds])))
+.where(and(eq(usuario.escolaId, requireEscolaId()), undefined))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a `ref` de uma tentativa apagada entre o `GET` e o `PUT`
-.where(and(this.#daAplicacao(id), sql`${this.#ref(id)} = ${ref}`))
+.where(and(this.#daAplicacao(id)))
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › a `ref` de uma tentativa apagada entre o `GET` e o `PUT`
-.where(and(this.#daAplicacao(id), sql`${this.#ref(id)} = ${ref}`))
+.where(and(sql`${this.#ref(id)} = ${ref}`))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | Aplicar o `#noAlcance` nas consultas do repository, ou fazer os métodos receberem a aplicação já conferida | Recusada: muda o desenho da Tech Spec §5.5 (o service trava e confere o alcance antes de ler), que o `revisor-geral` confirmou como cumprido; o comentário em cada método diz que o alcance vem antes |
| privacy-guardian (1ª) | O `GET …/respostas` traz a turma inteira, sem paginação | Recusada: a Tech Spec §4 decide a lista inteira, o teste das 45 redações prova o corpo abaixo do teto, e o `infra-guardian` não reprovou por isso |
| conformidade-reviewer (1ª) | Confirmar que "quem corrigiu" é o último que editou e que basta para o registro da validação (D56) | Tarefa 8.0 (`tasks.md`, "Aprovar exige as discursivas corrigidas e as registra") |
| infra-guardian (1ª) | Índice em `validacao_do_lote` que comece por `(escola_id, atividade_aplicada_id)` | Tarefa 8.0 ou 9.0, as que mexem na tabela |
| infra-guardian (1ª) | `save`: a tentativa apagada ao mesmo tempo dá a violação de FK 23503 e pode virar 500 em vez do 404 | `TODO.md`: raro, e as saídas (`for key share` em `alunoDaRef` ou mapear o 23503) mudam comportamento |
| infra-guardian (1ª) | `service.ts:105`: travar a aplicação só depois de conferir que está encerrada | `TODO.md`: muda a ordem da §5.5, e o próprio revisor diz "inofensivo hoje" |
| test-engineer (1ª) | O vermelho da mutação do `for('update')` vem do tempo esgotado, não de um estado final diferente | Tarefa 8.0: o efeito observável (correção × aprovação) é o `cenarios.md` §3 |
| tenancy-guardian, privacy-guardian, conformidade-reviewer, revisor-geral (2ª) | `consultaDasTentativas`, `consultaDosTextos` e `consultaDosNomes` públicos só para o `EXPLAIN` (`@internal`), sem conferir o alcance: um teste de arquitetura ou de lint que impeça outro módulo de chamá-los; privacy sugere ainda prender `consultaDosNomes` às tentativas da aplicação | `TODO.md`; a guarda da subtarefa 10.1 (a pasta `discursiva/`) pode cobri-los |
| privacy-guardian (2ª) | Confirmar que o comentário "na mesma transação" de `respostas` vale | Conferido: o `revisor-geral` e o `infra-guardian` leram o service e as leituras rodam na transação que achou a aplicação; sem ação |
| revisor-geral (2ª) | A linha da tabela de divergências sobre a consulta em três leituras aponta só para "`cenarios.md`: não descreve"; ou sai da tabela ou ganha uma frase na `techspec.md` §5.5/§6 | `TODO.md` (a retro da funcionalidade) |
| revisor-geral (2ª) | O comentário de `respostas` sobre a ordem `collate "C"` da `ref` | `TODO.md` |
| infra-guardian (2ª) | O comentário do `EXPLAIN` diz que a escola da A "não tem linha", mas as tentativas dela entram no `analyze` | `TODO.md` |
| infra-guardian (2ª) | Na primeira fase do `EXPLAIN`, as linhas de `resposta_discursiva` da A não são inseridas depois do `analyze`, só as de `tentativa_atividade` | `TODO.md` |
| conformidade-reviewer (2ª) | A guarda 10.1 cobrir também os três `consulta*` | Tarefa 10.0, subtarefa 10.1 |
| privacy-guardian e infra-guardian (3ª) | `correcao-discursiva.service.ts:82` ainda chama `repositorio.respostas(...)` e `repositorio.correcoes(...)` com `Promise.all` sobre o mesmo `tx`; só funciona porque o `pg` 8.23.0 enfileira | `TODO.md`: deixar as duas chamadas em sequência antes de subir para o `pg` 9 |
| tenancy-guardian e revisor-geral (3ª) | O comentário de `respostas` (`repository.ts:123`) cita só o `pg` 9; descrever a restrição pelo que é (uma conexão só na transação) e dizer que o `pg` 8 já avisa | `TODO.md` |
| tenancy-guardian e test-engineer (3ª) | `escola_id\|id` em `atividade_aplicada` e `usuario` faz o plano medir desempenho, e não escopo; dizer isso num comentário do `conferir`, com o bloco de isolamento (`7_task.md`, "no repository, o contexto da escola B…") como a prova do escopo | `TODO.md` |
| test-engineer (3ª) | A troca de `Promise.all` por leituras em sequência não tem teste dedicado; uma linha na Autoconferência ou um comentário no caso | `TODO.md` |
| test-engineer (3ª) | Os testes não rodaram no subagente (SIGABRT na inicialização do Nest, antes de qualquer caso); confirmar o verde no portão | Sem ação: o carimbo do portão é válido (revisor-geral, 3ª) e o infra-guardian rodou as duas suítes verdes (34 testes em 2 arquivos) |
| revisor-geral (3ª) | A coluna entra sem escape em `new RegExp(\`\\b(?:${coluna})\\b\`)`; um auxiliar que receba a lista de alternativas | `TODO.md` |
| infra-guardian (3ª) | Levar os comentários do que o `EXPLAIN` não prova (planejador com leitura sequencial e bitmap ligados) para a medida do cenário de carga | `TODO.md` |
| conformidade-reviewer e privacy-guardian (3ª) | A guarda da subtarefa 10.1 cobrir também os três `consulta*` públicos (`@internal`); prender `consultaDosNomes` às tentativas da aplicação | Tarefa 10.0, subtarefa 10.1 (já na tabela da rodada 2) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-06 04:43:27 | 2026-12-06 04:44:05 | `tenancy-guardian` | 1 | APROVADO | abd3ce1534b545a7e |
| 2026-12-06 04:43:28 | 2026-12-06 04:44:30 | `privacy-guardian` | 1 | APROVADO | a37a7cb9810657c6b |
| 2026-12-06 04:43:30 | 2026-12-06 04:44:35 | `conformidade-reviewer` | 1 | APROVADO | ac0e4e7a5926b6a38 |
| 2026-12-06 04:43:34 | 2026-12-06 04:44:48 | `revisor-geral` | 1 | APROVADO | ad4581a8d20109423 |
| 2026-12-06 04:43:36 | 2026-12-06 04:45:18 | `infra-guardian` | 1 | REPROVADO | a2489b82c1d6d17ff |
| 2026-12-06 04:43:32 | 2026-12-06 04:46:53 | `test-engineer` | 1 | REPROVADO | a81e521facdaabd8e |
| 2026-12-06 05:59:41 | 2026-12-06 06:00:11 | `tenancy-guardian` | 2 | APROVADO | a462456399bab4a0b |
| 2026-12-06 05:59:49 | 2026-12-06 06:00:18 | `conformidade-reviewer` | 2 | APROVADO | a61b47300f017c503 |
| 2026-12-06 05:59:45 | 2026-12-06 06:00:19 | `privacy-guardian` | 2 | APROVADO | a728e54d9f7b708c8 |
| 2026-12-06 05:59:53 | 2026-12-06 06:00:51 | `revisor-geral` | 2 | APROVADO | a4c59373cbeff0498 |
| 2026-12-06 06:00:00 | 2026-12-06 06:01:09 | `infra-guardian` | 2 | APROVADO | a62a6bb7bd5e59464 |
| 2026-12-06 06:00:08 | 2026-12-06 06:01:58 | `test-engineer` | 2 | REPROVADO | afdf5c57da59d44b4 |
| 2026-12-06 06:34:12 | 2026-12-06 06:34:34 | `tenancy-guardian` | 3 | APROVADO | a643d0fa3d40f1fa6 |
| 2026-12-06 06:34:20 | 2026-12-06 06:34:39 | `conformidade-reviewer` | 3 | APROVADO | a2531f618f5c38549 |
| 2026-12-06 06:34:16 | 2026-12-06 06:34:40 | `privacy-guardian` | 3 | APROVADO | a92c2ee56d60fc328 |
| 2026-12-06 06:34:24 | 2026-12-06 06:34:56 | `revisor-geral` | 3 | APROVADO | a99e325f6cdb9b716 |
| 2026-12-06 06:34:28 | 2026-12-06 06:35:38 | `infra-guardian` | 3 | APROVADO | a3bdd51b5cf42d7a5 |
| 2026-12-06 06:34:35 | 2026-12-06 06:35:44 | `test-engineer` | 3 | APROVADO | a7bfa9f6e8dbb4732 |
