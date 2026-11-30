# Tarefa 9.0 — Segunda chamada no papel: só quem ficou sem folha, com versões novas e folhas só dos convocados

**Funcionalidade:** prova-no-papel · **Depende de:** 7.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

`POST /segunda-chamada` numa prova no papel encerrada convoca só quem não tem tentativa, sorteia versões novas, cria folha
só para os convocados, e as rotas do papel recusam o não convocado; o lote aprovado não muda.

## Contexto necessário

- `techspec.md` §2 (segunda chamada), §5.1, §6 (o convocado), §7c
- `prd.md` RF18; casos de borda "Aluno faltou", "Folha esquecida depois do lote aprovado"
- `cenarios.md` §1 RF18; §2, a linha da segunda chamada
- `apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts`: `quemEnviou`
- 2.0 (`distribuicao.ts`) e 3.0 (`folhas.repository.ts`, o alcance)
- `techspec.md` §5 passo 1 (Arquiteto, 29/11): as versões novas saem distintas entre si e com o mesmo teto de ordens
  possíveis (`ordensPossiveis`, em `packages/shared/src/atividade/atividade-aplicada.ts`, §5 passo 1); a segunda chamada é outra aplicação, e o gatilho `atividade_aplicada_modo_imutavel` não a toca
- 8.0 (`tutor.repository.ts`, `#quemTrava`): o Tutor da turma já pausa entre `abre_em` e `fecha_em` da prova original, também
  para o aluno que ficou sem folha e espera a segunda chamada. É o esperado, não falha do convocado; na segunda chamada a trava
  pega só o convocado (`convocadoDaSegundaChamada`), e esta tarefa não mexe na consulta
- `techspec.md` §4 e §9 "Leitura" (Arquiteto, 29/11, na 15.0): `GET /papel/folhas` traz `questoes`, as linhas da folha, que a
  15.0 acrescenta em `folhas.repository.ts` e no service; o teste da lista dos convocados confere também `questoes` da aplicação da segunda chamada

## Subtarefas

- [x] 9.1 — `quemEnviou` conta `envio = 'papel'` (já conta, pelo `enviada_em` que o check do banco exige: sem código novo, só o
  caso e o comentário; divergência abaixo); a segunda chamada no papel copia `modo` e `versoes`, sorteia de novo e
  cria as folhas dos convocados na mesma transação
- [x] 9.2 — O alcance da §6 com `segunda_chamada_de`: só os convocados, em todas as rotas do papel
- [x] 9.3 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/folhas.repository.ts`, `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts` | alterados |
| `apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts` | novo |
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts` | alterado (a original traz `modo` e `versoes`; o comentário do `quemEnviou`) |
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts` | alterado (`prepararOPapel`, exportada: o aplicar e a segunda chamada a usam, em vez de copiar as três linhas) |
| `apps/api/src/atividade/atividade.module.ts` | alterado (o sorteador do módulo vai à segunda chamada) |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| só quem não tem tentativa é convocado | integração | `papel` conta como enviou | um lido, um manual, um ausente (e o par convocado + lido, que derruba o pedido inteiro) | ``segunda-chamada-no-papel.int.test.ts › só quem não tem tentativa: a folha lida e o lançamento à mão contam como enviados, e o pedido com um deles é `ENTRADA_INVALIDA` sem gravar nada; quem faltou é convocado, no papel e com as versões da original`` |
| quem leu a segunda chamada não volta numa terceira | integração | a tentativa do papel da própria segunda chamada conta | o convocado que leu a folha dela | ``segunda-chamada-no-papel.int.test.ts › quem tem tentativa na original e leu a folha da segunda chamada não é convocado de uma terceira: o `papel` da segunda chamada também conta`` |
| sem duração nem tempo adicional no papel | integração | `ENTRADA_INVALIDA`, nada nasce | duração sozinha e duração com tempo adicional | ``segunda-chamada-no-papel.int.test.ts › no papel não há duração nem tempo adicional: o pedido que os traz é `ENTRADA_INVALIDA`, e nada nasce`` |
| versões sorteadas de novo | integração | `versao_da_prova` nova | a ordem da original não se reaproveita; o sorteio é o injetado; a ordem tem as 5 questões | ``segunda-chamada-no-papel.int.test.ts › as versões saem sorteadas de novo: mesmo número de versões, ordens distintas entre si e diferentes das da original`` |
| com o lote aprovado, ele não muda | integração | — | o registro da validação, as entregas, as correções e as tentativas da original antes e depois, com a segunda chamada aberta, lida e encerrada | ``segunda-chamada-no-papel.int.test.ts › com o lote aprovado, a segunda chamada aberta, lida e encerrada, com o lote dela, não muda o registro da validação nem a correção da original`` |
| só os convocados têm folha | integração | — | turma de mais de 5 alunos, 2 convocados | ``segunda-chamada-no-papel.int.test.ts › só os convocados têm folha: de uma turma com mais de cinco alunos, dois convocados, dois códigos novos e nenhum da original; quem tem folha na original não ganha outra`` |
| o PDF sem `alunoId` | integração | só os convocados | — | ``segunda-chamada-no-papel.int.test.ts › o PDF sem `alunoId` traz só os convocados`` |
| `GET /papel/folhas` | integração | só os convocados | os alunos da turma sem folha não aparecem | ``segunda-chamada-no-papel.int.test.ts › `GET /papel/folhas` traz só os convocados, cada um com o código e a situação `falta`: o aluno da turma que não foi convocado não aparece como sem folha`` |
| o convocado sem folha ganha a primeira | integração | a convocação vale como a turma na primeira chamada | a folha apagada por SQL | ``segunda-chamada-no-papel.int.test.ts › o convocado que ficou sem folha ganha a primeira na reimpressão: a convocação vale como a turma na primeira chamada`` |
| não convocado em `reimpressao` | integração | `404`, nada gravado | aluno da turma, com folha na original, convocado de outra segunda chamada | ``segunda-chamada-no-papel.int.test.ts › `reimpressao`: `404`, e nenhuma folha nasce para ele`` |
| não convocado no `PUT` de respostas | integração | `404` | idem | ``segunda-chamada-no-papel.int.test.ts › `PUT` das respostas: `404`, e nenhuma tentativa nem resposta`` |
| não convocado no `DELETE` de respostas | integração | `404` | idem | ``segunda-chamada-no-papel.int.test.ts › `DELETE` das respostas: `404`, e nada é auditado`` |
| não convocado em `cadernos.pdf?alunoId=` | integração | `404` | idem | ``segunda-chamada-no-papel.int.test.ts › `cadernos.pdf?alunoId=`: `404`, e o gerador nem é chamado`` |
| a convocação no contexto de outra escola ou de outro ano | integração | `false` na primeira chamada e na segunda | a escola trocada e o ano trocado, cada um sozinho | ``segunda-chamada-no-papel.int.test.ts › o repository só reconhece a convocação no contexto da dona: na primeira chamada qualquer aluno, na segunda só o convocado, e a escola ou o ano trocados respondem `false` nas duas`` |
| a segunda chamada aprovada registra só a origem do convocado | integração | o `modo` herdado chega ao registro da validação (D56) | a segunda chamada de Caio (lida) e Dani (faltou) dá `{ lidas: 1, conferidas: 0, manuais: 0 }`, sem a Ana e a Bia da original | ``segunda-chamada-no-papel.int.test.ts › o lote da segunda chamada aprovado registra a origem só do convocado: o `modo` herdado chega ao registro da validação`` |
| dois pedidos de segunda chamada ao mesmo tempo | integração | um `201`, um `CONFLITO`, sem `500` | uma segunda chamada, 2 versões, 1 folha e 1 convocado; a segunda espera na trava do artefato | ``segunda-chamada-no-papel.int.test.ts › dois `POST /segunda-chamada` sobre a original no papel: um `201` e um `CONFLITO`, e uma segunda chamada só, com um conjunto de versões e de folhas`` |
| não convocado em `PUT /papel/leituras/:codigo` | integração | `404`, nenhuma tentativa nem resposta | o código da folha da original de Caio, lido na segunda chamada | ``segunda-chamada-no-papel.int.test.ts › `PUT /papel/leituras/:codigo` na segunda chamada com o código da folha da original de quem não foi convocado: `404`, e nenhuma tentativa`` |
| o código da segunda chamada lido na original encerrada | integração | `404`, nenhuma tentativa de quem faltou | o código da folha de Dani, lido na original | ``segunda-chamada-no-papel.int.test.ts › o código da folha da segunda chamada lido na original encerrada: `404`, e nenhuma tentativa de quem faltou`` |

## Como testar

- Copie `apps/api/src/atividade/segunda-chamada.int.test.ts › a original aberta é ENTRADA_INVALIDA…` para o papel
- O lote antes e depois: `aprovarOLote` (`apps/api/test/atividade.fixture.ts`)
- A original lida pela rota da 5.0 e lançada pela da 6.0
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts`

## Autoconferência

As doze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas antes de codar e conferidas no fim. O plano: a original traz `modo` e `versoes`; a segunda chamada no papel as copia, confere o pedido pela conferência do aplicar (com o modo da original), cria a aplicação, grava os convocados e chama `prepararOPapel` (a conta do aplicar, agora exportada) só com os convocados; a primeira folha, na lista e na reimpressão, passa por uma conta só (`canTerAPrimeiraFolha`) que vale a turma na primeira chamada e o convocado na segunda.

1. **Mutação de cada cláusula:** um bloco por linha nova do `--faltando` (zerado) e por termo que ele não vê: os quatro termos de cada metade da conta SQL do alcance (escola, ano, aplicação e `segunda_chamada_de` na primeira; escola, ano, aplicação e aluno na segunda), a leitura `=== true`, as duas metades do `||` da reimpressão, o `modo` e as `versoes` no `select` da original e na criação, o `modo` na conferência, o `if` do preparo do papel e cada argumento dele (os convocados, as questões, o embaralhamento, o sorteador) e a fiação do módulo. Dois argumentos da conferência ficam sem bloco, por serem equivalentes: o `tempoAdicional` (o schema do corpo recusa tempo adicional sem `duracaoMin`, e com `duracaoMin` quem recusa é a própria duração) e o `questoes` (a original aplicada já tem `versoes` dentro das ordens possíveis, então a conferência nunca recusa por ele). O `quemEnviou` não tem cláusula nova (a divergência 1): a mutação dele tira a tentativa do papel da conta, e o primeiro bloco a faz.
2. **Texto na tela:** a tarefa não tem tela.
3. **O que distingue está no teste:** a turma tem lido, lançado e ausente (e o aluno de teste da escola, que também faltou: mais de cinco alunos, dois convocados); o não convocado é convocado de **outra** segunda chamada, para a conta olhar a aplicação e não só o aluno; o convocado sem folha (a folha apagada por SQL) prova o ramo `exists` da conta; o contexto de outra escola e de outro ano é trocado um de cada vez, com a primeira chamada e com a segunda.
4. **Checagem anterior que responde antes:** a aplicação do papel no alcance responde antes de tudo; os casos do não convocado têm a segunda chamada aberta e o aluno com folha na original, então o `404` só vem da convocação (o `PUT` e o `DELETE` caem na falta de folha, como o `cenarios.md` §2 diz, e o teste prova o resultado: nada gravado). O pedido da segunda chamada válida chega até o fim (201) nos casos de herança.
5. **A asserção olha o resultado:** versões, folhas, tentativas, correções e registro da validação lidos por SQL; o PDF, pelo que o gerador recebeu; a lista, pelo corpo. O "ele não muda" compara `to_jsonb` de cada linha da original antes e depois, com a segunda chamada já encerrada e com o lote dela, não só "o estado continua aprovado".
6. **Guarda nova:** nenhuma.
7. **Comentário que afirma o que o código não faz:** conferi o docblock do `SegundaChamadaService` (a conferência, o sorteio, o `quemEnviou` sem cláusula) e o do `quemEnviou` contra o check `tentativa_atividade_envio_valido` e a criação da tentativa do papel (`createTentativa`, com `enviadaEm: now()`); o `canTerAPrimeiraFolha` e o `canGanharAPrimeiraFolha` dizem o que a SQL faz. Procurei o termo antigo (`quemEnviou` com `papel`) em `techspec.md` e `cenarios.md`, e os dois mudaram nesta tarefa.
8. **Divergência registrada:** três, na tabela abaixo, cada uma com a linha na `techspec.md` (§2 e §5, passo 7) e no `cenarios.md` (§1, RF18). Nenhuma baixa critério de aceite.
9. **Peça que já existe:** o preparo do papel (versões e folhas) era um método privado do aplicar; virou `prepararOPapel`, exportada, em vez de copiada (a regra 00, item 6 vale para a conta). A conferência é a `camposInvalidosDaProva`; o convocado, `saveConvocados`; o alcance da primeira folha reaproveita `alunosDaTurmaEntre`.
10. **Corrida:** a segunda chamada aberta duas vezes ao mesmo tempo é o índice único da online (`CONFLITO`), provado em `segunda-chamada.int.test.ts` para a online e, para o papel, em `segunda-chamada-no-papel.int.test.ts` › "dois `POST /segunda-chamada` sobre a original no papel" (a ordem de correção da 1ª rodada, item 9): um `201`, um `CONFLITO`, e uma segunda chamada só, com um conjunto de versões e de folhas; as travas das rotas do papel não mudam (a aplicação em `for share`, a folha em `for update`), e o convocado não ganha caminho novo de escrita.
11. **Isolamento:** o repository tem o seu caso (a escola trocada, o ano trocado e os dois trocados, na primeira chamada e na segunda: `false`), e cada termo da conta SQL tem o bloco. O isolamento das rotas do papel segue em `prova-no-papel-isolamento.int.test.ts`, e a segunda chamada herda a aplicação no alcance (`NAO_ENCONTRADO`).
12. **Guardiões:** `tenancy-guardian` (a conta com escola e ano nas duas metades, o `404` igual); `privacy-guardian` (o PDF e a lista só com os convocados; nenhum campo novo de pessoa: `convocado_da_segunda_chamada` já existia); `conformidade-reviewer` (a IA não participa; a correção do convocado é a do lote, com aprovação humana e a origem de cada resposta); `infra-guardian` (as folhas dos convocados saem num `INSERT` só, na transação da segunda chamada, como no aplicar; a conta do alcance é uma consulta por pedido, pelo índice da aplicação e do aluno, sem consulta por aluno na lista).

## Fora do escopo desta tarefa

A tela da segunda chamada no papel: a de hoje (`SegundaChamada.tsx`) serve, e a impressão dos convocados vem do painel
(12.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| `quemEnviou` não ganha cláusula `envio = 'papel'` | A tentativa do papel nasce com `enviada_em` (o check `tentativa_atividade_envio_valido` o exige para todo `envio`), e `quemEnviou` já conta quem tem `enviada_em`: a cláusula seria redundante e nenhum teste a distinguiria. O caso de "lido e lançado não são convocados" prova que a conta vale para o papel, e a mutação é tirar a tentativa do papel da conta | `techspec.md` §2 e §5, passo 7; `cenarios.md` §1, RF18 (primeira linha) |
| Na segunda chamada no papel, o pedido com `duracaoMin` ou `tempoAdicional` é `ENTRADA_INVALIDA` | O corpo da segunda chamada serve à online e aceita os dois campos; no papel o banco recusa a duração (`atividade_aplicada_papel_foto`), e o `500` não é resposta. A conferência é a do aplicar (`camposInvalidosDaProva`, com o modo da original) | `techspec.md` §5, passo 7; `cenarios.md` §1, RF18 (linha nova) |
| O preparo do papel (versões e folhas) é `prepararOPapel`, exportada de `atividade-aplicada.service.ts`, e o `SegundaChamadaService` recebe o sorteador do módulo | A Tech Spec diz "o mesmo sorteio" (§5, passo 1); copiar as três linhas dividiria a conta, e o teste precisa injetar a sequência. Três arquivos fora dos previstos: `atividade-aplicada.service.ts`, `atividade-aplicada.repository.ts` e `atividade.module.ts` | `techspec.md` §5, passo 7 (`prepararOPapel`); `cenarios.md` §1, RF18 (linha nova) |

## Mutações

--faltando: 0 linhas (28 blocos, 0 motivos)

Cada bloco roda o caso que o nome diz, na integração. Os nomes de caso não têm parênteses nem outro caractere de expressão regular: o `-t` do Vitest é um padrão, e o nome com `(…)` não casa e roda zero casos. Os blocos da conta SQL do alcance tiram um termo cada; os do aplicar (`atividade-aplicada.service.ts`) rodam os casos de `aplicar-no-papel.int.test.ts` que já existiam, e o da reimpressão sem o `alunosDaTurmaEntre` roda o `folhas.int.test.ts` inteiro (o nome do caso que o prova tem parênteses). O bloco do `quemEnviou` põe de volta o que o banco já garante: sem a tentativa do papel na conta, o lido e o lançado voltam a ser convocáveis.

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › só quem não tem tentativa: a folha lida e o lançamento à mão contam como enviados, e o pedido com um deles é `ENTRADA_INVALIDA` sem gravar nada; quem faltou é convocado, no papel e com as versões da original
 inArray(tentativaAtividade.alunoId, [...alunoIds]),
-isNotNull(tentativaAtividade.enviadaEm),
+isNotNull(tentativaAtividade.enviadaEm),
+sql`${tentativaAtividade.envio} is distinct from 'papel'`,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › só quem não tem tentativa: a folha lida e o lançamento à mão contam como enviados, e o pedido com um deles é `ENTRADA_INVALIDA` sem gravar nada; quem faltou é convocado, no papel e com as versões da original
-return { ...resto, versoes: versoes ?? undefined, embaralhar: { questoes: embaralharQuestoes, alternativas: embaralharAlternativas } }
+return { ...resto, versoes: undefined, embaralhar: { questoes: embaralharQuestoes, alternativas: embaralharAlternativas } }
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › só quem não tem tentativa: a folha lida e o lançamento à mão contam como enviados, e o pedido com um deles é `ENTRADA_INVALIDA` sem gravar nada; quem faltou é convocado, no papel e com as versões da original
 embaralharAlternativas: atividadeAplicada.embaralharAlternativas,
-modo: atividadeAplicada.modo,
 versoes: atividadeAplicada.versoes,
 })
 .from(atividadeAplicada)
 .where(and(this.#noAlcance(), eq(atividadeAplicada.id, id)))
 if (linha === undefined) return undefined
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › só quem não tem tentativa: a folha lida e o lançamento à mão contam como enviados, e o pedido com um deles é `ENTRADA_INVALIDA` sem gravar nada; quem faltou é convocado, no papel e com as versões da original
 segundaChamadaDe: original.id,
-modo: original.modo,
 versoes: original.versoes,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › só quem não tem tentativa: a folha lida e o lançamento à mão contam como enviados, e o pedido com um deles é `ENTRADA_INVALIDA` sem gravar nada; quem faltou é convocado, no papel e com as versões da original
 modo: original.modo,
-versoes: original.versoes,
 })
 await aplicacoes.saveConvocados(id, convocados)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › no papel não há duração nem tempo adicional: o pedido que os traz é `ENTRADA_INVALIDA`, e nada nasce
-if (camposInvalidosDaProva(prova).length > 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+if (camposInvalidosDaProva(prova).length > 99) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › só quem não tem tentativa: a folha lida e o lançamento à mão contam como enviados, e o pedido com um deles é `ENTRADA_INVALIDA` sem gravar nada; quem faltou é convocado, no papel e com as versões da original
 tempoAdicional: pedido.tempoAdicional,
-modo: original.modo,
 versoes: original.versoes,
 questoes: alvo.questoes,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › só os convocados têm folha: de uma turma com mais de cinco alunos, dois convocados, dois códigos novos e nenhum da original; quem tem folha na original não ganha outra
-if (original.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: convocados, questoes: alvo.questoes, versoes: versoesDoPapel(original.versoes), embaralhar: original.embaralhar }, this.sortear)
+if (false) await prepararOPapel(aplicacoes, { id, alunoIds: convocados, questoes: alvo.questoes, versoes: versoesDoPapel(original.versoes), embaralhar: original.embaralhar }, this.sortear)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › só os convocados têm folha: de uma turma com mais de cinco alunos, dois convocados, dois códigos novos e nenhum da original; quem tem folha na original não ganha outra
-if (original.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: convocados, questoes: alvo.questoes, versoes: versoesDoPapel(original.versoes), embaralhar: original.embaralhar }, this.sortear)
+if (original.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: [], questoes: alvo.questoes, versoes: versoesDoPapel(original.versoes), embaralhar: original.embaralhar }, this.sortear)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › as versões saem sorteadas de novo: mesmo número de versões, ordens distintas entre si e diferentes das da original
-if (original.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: convocados, questoes: alvo.questoes, versoes: versoesDoPapel(original.versoes), embaralhar: original.embaralhar }, this.sortear)
+if (original.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: convocados, questoes: alvo.questoes, versoes: versoesDoPapel(original.versoes), embaralhar: { questoes: false, alternativas: false } }, this.sortear)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › as versões saem sorteadas de novo: mesmo número de versões, ordens distintas entre si e diferentes das da original
-if (original.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: convocados, questoes: alvo.questoes, versoes: versoesDoPapel(original.versoes), embaralhar: original.embaralhar }, this.sortear)
+if (original.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: convocados, questoes: 1, versoes: versoesDoPapel(original.versoes), embaralhar: original.embaralhar }, this.sortear)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › as versões saem sorteadas de novo: mesmo número de versões, ordens distintas entre si e diferentes das da original
-if (original.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: convocados, questoes: alvo.questoes, versoes: versoesDoPapel(original.versoes), embaralhar: original.embaralhar }, this.sortear)
+if (original.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: convocados, questoes: alvo.questoes, versoes: versoesDoPapel(original.versoes), embaralhar: original.embaralhar }, sorteadorDeProducao)
```

```mutacao
arquivo: apps/api/src/atividade/atividade.module.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › as versões saem sorteadas de novo: mesmo número de versões, ordens distintas entre si e diferentes das da original
-new SegundaChamadaService(banco, sorteador)
+new SegundaChamadaService(banco)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões: a aplicação nasce no papel, e há três versões e uma folha por aluno ativo, com código opaco e versão de 1 a 3; ficam de fora o que saiu da turma, o pendente, o desativado e o de outra turma
-if (pedido.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: await aplicacoes.alunosAtivosDaTurma(turmaId), questoes: alvo.questoes, versoes: versoesDoPapel(pedido.versoes), embaralhar: pedido.embaralhar }, this.sortear)
+if (false) await prepararOPapel(aplicacoes, { id, alunoIds: await aplicacoes.alunosAtivosDaTurma(turmaId), questoes: alvo.questoes, versoes: versoesDoPapel(pedido.versoes), embaralhar: pedido.embaralhar }, this.sortear)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões: a aplicação nasce no papel, e há três versões e uma folha por aluno ativo, com código opaco e versão de 1 a 3; ficam de fora o que saiu da turma, o pendente, o desativado e o de outra turma
-if (pedido.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: await aplicacoes.alunosAtivosDaTurma(turmaId), questoes: alvo.questoes, versoes: versoesDoPapel(pedido.versoes), embaralhar: pedido.embaralhar }, this.sortear)
+if (pedido.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: [], questoes: alvo.questoes, versoes: versoesDoPapel(pedido.versoes), embaralhar: pedido.embaralhar }, this.sortear)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › duas versões com embaralhar: ordens diferentes, de questão e de alternativa, as sorteadas pela sequência dada
-if (pedido.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: await aplicacoes.alunosAtivosDaTurma(turmaId), questoes: alvo.questoes, versoes: versoesDoPapel(pedido.versoes), embaralhar: pedido.embaralhar }, this.sortear)
+if (pedido.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: await aplicacoes.alunosAtivosDaTurma(turmaId), questoes: alvo.questoes, versoes: versoesDoPapel(pedido.versoes), embaralhar: pedido.embaralhar }, sorteadorDeProducao)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › `GET /papel/folhas` traz só os convocados, cada um com o código e a situação `falta`: o aluno da turma que não foi convocado não aparece como sem folha
-canTerAPrimeiraFolha(aplicacaoId, vinculo.usuarioId),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › o repository só reconhece a convocação no contexto da dona: na primeira chamada qualquer aluno, na segunda só o convocado, e a escola ou o ano trocados respondem `false` nas duas
-${atividadeAplicada.escolaId} = ${escolaId} and ${atividadeAplicada.anoLetivoId} = ${anoLetivoId} and ${atividadeAplicada.id} = ${aplicacaoId} and ${atividadeAplicada.segundaChamadaDe} is null)
+${atividadeAplicada.anoLetivoId} = ${anoLetivoId} and ${atividadeAplicada.id} = ${aplicacaoId} and ${atividadeAplicada.segundaChamadaDe} is null)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › o repository só reconhece a convocação no contexto da dona: na primeira chamada qualquer aluno, na segunda só o convocado, e a escola ou o ano trocados respondem `false` nas duas
-${atividadeAplicada.escolaId} = ${escolaId} and ${atividadeAplicada.anoLetivoId} = ${anoLetivoId} and ${atividadeAplicada.id} = ${aplicacaoId} and ${atividadeAplicada.segundaChamadaDe} is null)
+${atividadeAplicada.escolaId} = ${escolaId} and ${atividadeAplicada.id} = ${aplicacaoId} and ${atividadeAplicada.segundaChamadaDe} is null)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › `reimpressao`: `404`, e nenhuma folha nasce para ele
-${atividadeAplicada.escolaId} = ${escolaId} and ${atividadeAplicada.anoLetivoId} = ${anoLetivoId} and ${atividadeAplicada.id} = ${aplicacaoId} and ${atividadeAplicada.segundaChamadaDe} is null)
+${atividadeAplicada.escolaId} = ${escolaId} and ${atividadeAplicada.anoLetivoId} = ${anoLetivoId} and ${atividadeAplicada.segundaChamadaDe} is null)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › `reimpressao`: `404`, e nenhuma folha nasce para ele
-${atividadeAplicada.escolaId} = ${escolaId} and ${atividadeAplicada.anoLetivoId} = ${anoLetivoId} and ${atividadeAplicada.id} = ${aplicacaoId} and ${atividadeAplicada.segundaChamadaDe} is null)
+${atividadeAplicada.escolaId} = ${escolaId} and ${atividadeAplicada.anoLetivoId} = ${anoLetivoId} and ${atividadeAplicada.id} = ${aplicacaoId})
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › o repository só reconhece a convocação no contexto da dona: na primeira chamada qualquer aluno, na segunda só o convocado, e a escola ou o ano trocados respondem `false` nas duas
-${convocadoDaSegundaChamada.escolaId} = ${escolaId} and ${convocadoDaSegundaChamada.anoLetivoId} = ${anoLetivoId} and ${convocadoDaSegundaChamada.atividadeAplicadaId} = ${aplicacaoId} and ${convocadoDaSegundaChamada.alunoId} = ${aluno}))
+${convocadoDaSegundaChamada.anoLetivoId} = ${anoLetivoId} and ${convocadoDaSegundaChamada.atividadeAplicadaId} = ${aplicacaoId} and ${convocadoDaSegundaChamada.alunoId} = ${aluno}))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › o repository só reconhece a convocação no contexto da dona: na primeira chamada qualquer aluno, na segunda só o convocado, e a escola ou o ano trocados respondem `false` nas duas
-${convocadoDaSegundaChamada.escolaId} = ${escolaId} and ${convocadoDaSegundaChamada.anoLetivoId} = ${anoLetivoId} and ${convocadoDaSegundaChamada.atividadeAplicadaId} = ${aplicacaoId} and ${convocadoDaSegundaChamada.alunoId} = ${aluno}))
+${convocadoDaSegundaChamada.escolaId} = ${escolaId} and ${convocadoDaSegundaChamada.atividadeAplicadaId} = ${aplicacaoId} and ${convocadoDaSegundaChamada.alunoId} = ${aluno}))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › `reimpressao`: `404`, e nenhuma folha nasce para ele
-${convocadoDaSegundaChamada.escolaId} = ${escolaId} and ${convocadoDaSegundaChamada.anoLetivoId} = ${anoLetivoId} and ${convocadoDaSegundaChamada.atividadeAplicadaId} = ${aplicacaoId} and ${convocadoDaSegundaChamada.alunoId} = ${aluno}))
+${convocadoDaSegundaChamada.escolaId} = ${escolaId} and ${convocadoDaSegundaChamada.anoLetivoId} = ${anoLetivoId} and ${convocadoDaSegundaChamada.alunoId} = ${aluno}))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › `reimpressao`: `404`, e nenhuma folha nasce para ele
-${convocadoDaSegundaChamada.escolaId} = ${escolaId} and ${convocadoDaSegundaChamada.anoLetivoId} = ${anoLetivoId} and ${convocadoDaSegundaChamada.atividadeAplicadaId} = ${aplicacaoId} and ${convocadoDaSegundaChamada.alunoId} = ${aluno}))
+${convocadoDaSegundaChamada.escolaId} = ${escolaId} and ${convocadoDaSegundaChamada.anoLetivoId} = ${anoLetivoId} and ${convocadoDaSegundaChamada.atividadeAplicadaId} = ${aplicacaoId}))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › `reimpressao`: `404`, e nenhuma folha nasce para ele
-return rows[0]?.pode === true
+return rows[0] !== undefined
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
-if (!daTurma || !convocado) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
+if (!convocado) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › `reimpressao`: `404`, e nenhuma folha nasce para ele
-if (!daTurma || !convocado) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
+if (!daTurma) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | Caso novo: o professor da escola B, com o id da original no papel da escola A, recebe `NAO_ENCONTRADO` em `POST /segunda-chamada`, e `segundasDe(original) === 0` depois | Recusada: o próprio revisor escreve que "o caminho de leitura da original é o mesmo da online e já está coberto em `apps/api/src/atividade/segunda-chamada.int.test.ts`"; a original sai de `#noAlcance` antes de o código olhar o `modo`, então um caso no papel não passa por cláusula diferente |
| privacy-guardian (1ª) | Na reimpressão (`prova-no-papel.service.ts:110`), juntar `alunosDaTurmaEntre` e `canGanharAPrimeiraFolha` numa consulta só | Recusada: o revisor diz que é "organização e desempenho, não privacidade, e fica com o `infra-guardian`", e o `infra-guardian` aprovou sem levantá-la; a reimpressão é pedido manual de um aluno, e juntar as duas contas mudaria o desenho de `AtividadeAplicadaRepository` fora desta tarefa. A legibilidade do mesmo `if` entrou na ordem de correção (item 5) |
| privacy-guardian (1ª) | Teste que chame `prepararOPapel` com um aluno de fora da turma, para um novo chamador não pular a conferência | Recusada: o docblock de `prepararOPapel` já diz que a conferência é de quem chama, e cada chamador a tem provada (o aplicar em `aplicar-no-papel.int.test.ts`; a segunda chamada em `segunda-chamada-no-papel.int.test.ts`, no pedido misto). Um teste de que o preparo não confere fixaria a ausência, e não uma regra |
| infra-guardian (1ª) | `folhas.repository.ts:507-512`: teste com `EXPLAIN` do `GET /papel/folhas`, para fixar o uso do índice `convocado_da_segunda_chamada_um_por_aluno` | `TODO.md`: teste de plano é frágil à versão do Postgres e ao tamanho da massa; o tamanho da turma limita a lista, e o revisor reconhece que "por leitura está certo". A tarefa que mexer na lista de novo o revê |
| revisor-geral (2ª), test-engineer (2ª) | `9_task.md`, Autoconferência, item 10: "Não há corrida nova a forçar" contradiz o teste novo dos dois `POST /segunda-chamada` em paralelo no papel | Aplicada antes do commit: o item 10 agora cita o teste |
| tenancy-guardian (2ª), infra-guardian (2ª) | `segunda-chamada-no-papel.int.test.ts:185`: o `quando` do `WriteBlockTrigger` monta o id da original direto na SQL; passá-lo como parâmetro, se o helper aceitar | `TODO.md`, numa linha só junto das três abaixo: o id é um UUID gerado pelo próprio teste, só aparece em teste, e o ganho é o padrão não ser copiado |
| infra-guardian (2ª), revisor-geral (2ª), test-engineer (2ª) | `segunda-chamada-no-papel.int.test.ts` (teste de concorrência, linhas 204-207): usar a constante `dela` nas asserções que repetem o filtro por extenso | `TODO.md`, na mesma linha |
| test-engineer (2ª) | Caso "o código da folha da segunda chamada lido na original encerrada": um comentário dizendo que o `404` vem da recusa da prova encerrada (`prova-no-papel.service.ts:141`) e não da busca por código, e que o escopo do código por aplicação é provado pelo caso anterior | `TODO.md`, na mesma linha: o nome do caso é honesto, como o próprio revisor diz |
| revisor-geral (2ª) | `folhas.repository.ts:64` e `:212`: `canTerAPrimeiraFolha` (o trecho de SQL) e `canGanharAPrimeiraFolha` (o método) têm nomes quase iguais | `TODO.md`: a rodada 1 já pediu a troca do nome antigo e ele foi trocado; um segundo nome pede escolha de quem implementa, e os dois docblocks já dizem qual é o trecho de SQL e qual é a pergunta ao banco |
| revisor-geral (2ª) | `segunda-chamada.service.ts:32`: o comentário diz que, sem a conferência, o banco recusa com `500`; citar o teste que prova isso, ou ficar só a afirmação | `TODO.md`: a recusa de duração no papel pelo banco (`atividade_aplicada_papel_foto`) está nas divergências da tarefa, e o caso `no papel não há duração nem tempo adicional` prova a resposta `ENTRADA_INVALIDA`; a citação do teste no comentário é de acabamento |
| test-engineer (1ª) | Convocado transferido depois da convocação: sai da lista, e a reimpressão dá `404` | `TODO.md`: o próprio revisor diz que "as cláusulas são as da primeira chamada, já testadas lá". O caso fecha a borda "aluno transferido" do lado do convocado e pode vir com o painel (12.0) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 01:08:18 | 2026-11-30 01:09:05 | `tenancy-guardian` | 1 | APROVADO | ae54958886b8b8f98 |
| 2026-11-30 01:08:20 | 2026-11-30 01:09:11 | `privacy-guardian` | 1 | APROVADO | ae428c5c381a01bd4 |
| 2026-11-30 01:08:22 | 2026-11-30 01:09:16 | `conformidade-reviewer` | 1 | APROVADO | ad5e77989dbaede0a |
| 2026-11-30 01:08:28 | 2026-11-30 01:09:28 | `revisor-geral` | 1 | APROVADO | a0c7a57f7bcf8ba6f |
| 2026-11-30 01:08:24 | 2026-11-30 01:09:53 | `infra-guardian` | 1 | APROVADO | a56a7ce4333d553cc |
| 2026-11-30 01:08:26 | 2026-11-30 01:10:52 | `test-engineer` | 1 | APROVADO | aa2356882b036d750 |
| 2026-11-30 01:30:08 | 2026-11-30 01:30:31 | `tenancy-guardian` | 2 | APROVADO | a5abc55ef62e07f0b |
| 2026-11-30 01:30:13 | 2026-11-30 01:30:39 | `privacy-guardian` | 2 | APROVADO | ac6b2201be4201ffa |
| 2026-11-30 01:30:18 | 2026-11-30 01:30:40 | `conformidade-reviewer` | 2 | APROVADO | a0946843e6d2727b4 |
| 2026-11-30 01:30:22 | 2026-11-30 01:30:46 | `infra-guardian` | 2 | APROVADO | a63ff04bf55a5fb38 |
| 2026-11-30 01:30:32 | 2026-11-30 01:30:59 | `revisor-geral` | 2 | APROVADO | a367209a8a0bdea77 |
| 2026-11-30 01:30:27 | 2026-11-30 01:31:39 | `test-engineer` | 2 | APROVADO | a568c3fd71f03deeb |
