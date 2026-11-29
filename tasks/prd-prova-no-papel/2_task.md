# Tarefa 2.0 — O professor aplica no papel com 1 a 4 versões, e cada aluno ativo recebe a folha

**Funcionalidade:** prova-no-papel · **Depende de:** 1.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `conformidade-reviewer` (o portão o exige: o diff toca `correcao.ts`, o lote da validação da nota)
**Porte:** grande

## Objetivo

Aplicar com `modo: 'papel_foto'` grava, numa transação, as versões, a distribuição equilibrada e uma folha com código
opaco por aluno ativo; o dia muda só sem tentativa. Os contratos de todas as rotas e a matriz saem daqui.

## Contexto necessário

- `techspec.md` §2, §3 (`codigo`), §4 (todas as rotas: os contratos são desta tarefa), §5.1, §6, §7c (ordem das travas)
- `prd.md` RF1; casos de borda "Feriado no dia"
- `cenarios.md` §1 RF1, c:72, c:73, c:83; §2; §4 "janela × leitura", "aplicar duas vezes"
- `apps/api/src/atividade/minha-atividade/ordem-da-prova.ts`: `sortearOrdem`, reaproveitado
- `apps/api/src/atividade/atividade-aplicada/`: o `aplicar` e o `PATCH /janela` de hoje

## Subtarefas

- [x] 2.1 — `packages/shared`: `modo`, `versoes`, `ENVIOS_DA_TENTATIVA` com `papel`, os schemas `strict` da §4 (o refinamento de
  `anulada` só com `conferida`), `anuladas` opcional no lote gravado, `folha.ts` (marcas de 8 mm, QR de 25 mm, até 20
  linhas) e as ações `imprimir`, `ler_folha`, `lancar`, `desfazer`, `ver_folhas` na matriz
- [x] 2.2 — Dependências, com versão fixa: `qrcode-generator` (api), `jsqr` 1.4.0 (web; dev na api), `pdf-parse` e `jpeg-js` (dev). **Não instaladas aqui**: o knip (`guarda:dependencias`) recusa dependência declarada sem uso e nada da 2.0 as importa; passaram para a 4.0 (api) e a 14.0 (web), que as usam (divergência abaixo; versões e comandos no "Contexto necessário" de cada uma)
- [x] 2.3 — `aplicar` no papel: as validações por campo; ordens, distribuição em rodízio e folhas na mesma transação; o
  código de 12 caracteres base32 de Crockford de `crypto.randomBytes`
- [x] 2.4 — `PATCH /janela` só sem tentativa, sob a trava; tempo adicional e extensão recusados no papel
- [x] 2.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/shared/src/atividade/prova-no-papel.ts`, `packages/shared/src/atividade/folha.ts`, `packages/shared/src/atividade/prova-no-papel.test.ts` | novos |
| `packages/shared/src/atividade/atividade-aplicada.ts`, `packages/shared/src/atividade/correcao.ts`, `packages/shared/src/index.ts` | alterados |
| `packages/shared/src/permissao/matriz.ts`, `packages/shared/src/permissao/matriz.expectativa.ts` | alterados |
| `apps/api/package.json`, `apps/web/package.json`, `package-lock.json` | previstos e **não alterados**: as dependências passaram para a 4.0 e a 14.0 (divergência abaixo) |
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts`, `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts`, `apps/api/src/atividade/atividade-aplicada/extensao.service.ts` | alterados |
| `apps/api/src/atividade/prova-no-papel/distribuicao.ts`, `apps/api/src/atividade/prova-no-papel/distribuicao.test.ts`, `apps/api/src/atividade/prova-no-papel/codigo-da-folha.ts` | novos |
| `apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts` | novo |
| `apps/api/test/atividade.fixture.ts` | previsto e **não alterado**: o teste novo monta a escola e a aplicação com o que a fixture já tem |
| `apps/api/src/atividade/prova-no-papel/codigo-da-folha.test.ts` | novo (o teste do gerador, que o plano não listava) |
| `apps/api/src/atividade/atividade-aplicada/acompanhamento.repository.ts`, `apps/api/src/atividade/atividade.module.ts` | alterados: o `modo` na leitura de `lockParaEstender`, e o sorteador injetado no `AtividadeAplicadaService` |
| `packages/core/src/db/schema/atividade-aplicada.ts` | alterado: o tipo `ModoDaAplicacao` passa a ser o do `shared` (o comentário dizia que ele entrava com a 2.0) |
| `apps/api/test/arquivo-do-titular.int.test.ts`, `apps/worker/test/expurgo-da-escola.int.test.ts` | alterados: o gerador do código da folha no lugar do `randomUUID` cortado (item do `TODO.md` com dono na 2.0) |
| `TODO.md` | alterado: o item acima marcado |
| `tasks/prd-prova-no-papel/techspec.md`, `tasks/prd-prova-no-papel/cenarios.md` | alterados: as duas divergências abaixo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| sorteio em turmas de 7, 30 e 45, com 1 a 4 versões | unidade | maior − menor ≤ 1 | as 12 combinações, sementes variadas | `apps/api/src/atividade/prova-no-papel/distribuicao.test.ts › em turmas de 7, 30 e 45, com 1 a 4 versões` |
| 4 versões e 30 alunos | unidade | 8, 8, 7, 7 | — | `distribuicao.test.ts › 4 versões e 30 alunos: 8, 8, 7, 7` |
| código | unidade | 12 caracteres de Crockford | 1.000 sem repetir, sem `I`, `L`, `O`, `U` | `apps/api/src/atividade/prova-no-papel/codigo-da-folha.test.ts › são 12 caracteres de Crockford` |
| aplicar com 3 versões | integração | três versões, uma folha por aluno ativo | folhas = alunos ativos | `apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões` (de fora: o que saiu da turma, o pendente, o desativado, o de outra turma) |
| falha na última folha | integração | nada fica gravado | gatilho de teste que lança no último INSERT | `aplicar-no-papel.int.test.ts › a falha na última folha desfaz tudo` |
| aluno com vínculo encerrado | integração | sem folha | ativo noutra turma da escola | `aplicar-no-papel.int.test.ts › o aluno com vínculo encerrado na turma` |
| `400` por campo: `duracaoMin`; sem janela; `avaliativa = false`; `versoes` 0; `versoes` 5; online com `versoes`; `versoes > 1` sem embaralhar; artefato não objetivo | integração | um caso por campo | o resto do corpo válido; 4 versões passa | `aplicar-no-papel.int.test.ts › um \`400\` por campo`; `aplicar-no-papel.int.test.ts › artefato que não é atividade objetiva`; e na unidade `packages/shared/src/atividade/prova-no-papel.test.ts › um campo por vez fecha o papel` |
| versão única, sem embaralhar | integração | a ordem original | questões fora da ordem do id | `aplicar-no-papel.int.test.ts › versão única, sem embaralhar` |
| duas versões com embaralhar | integração | ordens diferentes | questão **e** alternativa | `aplicar-no-papel.int.test.ts › duas versões com embaralhar`; `aplicar-no-papel.int.test.ts › só as questões, ou só as alternativas` |
| duas aplicações, versão única, mesmo aluno | integração | códigos diferentes | o código determinístico daria o mesmo | `aplicar-no-papel.int.test.ts › duas aplicações, versão única, o mesmo aluno` |
| feriado: `PATCH /janela` sem tentativa | integração | muda | — | `aplicar-no-papel.int.test.ts › o feriado` |
| `PATCH /janela` com tentativa do papel | integração | recusado | uma tentativa por SQL | `aplicar-no-papel.int.test.ts › com a tentativa de uma leitura` |
| janela × leitura | integração | o `PATCH` depois: recusado | a leitura por SQL segura o `FOR SHARE`; `WriteBlockTrigger` | `aplicar-no-papel.int.test.ts › janela × leitura` |
| aplicar duas vezes, em paralelo | integração | uma aplicação, um jogo de folhas | contar folhas, não só aplicações | `aplicar-no-papel.int.test.ts › o primeiro segura a aplicação já inserida` |
| tempo adicional; extensão no papel | integração | recusados, um caso cada | na online passam | `aplicar-no-papel.int.test.ts › tempo adicional e duração no \`PATCH /janela\``; `aplicar-no-papel.int.test.ts › a extensão de tempo no papel` |
| schemas: `imagem` no PUT; `envio: 'papel'`; validação sem `anuladas`; `anulada` com `conferida: false` | unidade | `strict`, enum, opcional, refinamento | o corpo válido passa | `packages/shared/src/atividade/prova-no-papel.test.ts › o PUT da leitura é estrito`; `› o envio \`papel\` entra em \`ENVIOS_DA_TENTATIVA\``; `› o registro da validação gravado antes da F6b`; `› \`anulada\` só com \`conferida\``; as saídas: `› as saídas são estritas e nunca trazem a versão` e `› a saída da aplicação diz o modo e as versões` |
| matriz: as cinco ações | unidade | professor `turma_vinculada`; aluno, coordenação e rede `nunca` | uma linha por ação | `packages/shared/src/permissao/matriz.test.ts › cada célula da matriz está na expectativa` (as 20 linhas novas de `matriz.expectativa.ts`, uma por papel e ação) |
| `folha.ts` | unidade | 20 linhas cabem em A4 com margem | 21 não cabe | `packages/shared/src/atividade/prova-no-papel.test.ts › as 20 linhas cabem em A4` |
| isolamento: artefato ou turma da B | integração | `404`, nada gravado | ids da B no contexto da A | `aplicar-no-papel.int.test.ts › o artefato da escola B, ou a turma da B`; `aplicar-no-papel.int.test.ts › o repository acha os alunos só da escola e do ano do contexto` |
| vínculo na turma, noutra disciplina | integração | `404` | o vínculo confirmado existe | `aplicar-no-papel.int.test.ts › o professor com vínculo na turma, mas noutra disciplina` |
| coordenação e aluno no POST | integração | `404`, o do inexistente | — | `aplicar-no-papel.int.test.ts › a coordenação e o aluno no \`POST\``; e a escola sem ano em curso: `aplicar-no-papel.int.test.ts › escola sem ano letivo em curso` |

## Como testar

- Aplicar: `apps/api/src/atividade/prova-online.int.test.ts › a avaliativa nova sem janela é ENTRADA_INVALIDA…`, com
  `aplicarAtividade` e `janelaAberta` (`apps/api/test/atividade.fixture.ts`)
- Embaralhar: `apps/api/src/atividade/embaralhamento.int.test.ts › sorteio fixo, dois alunos…` (o sorteador injetável)
- Isolamento: `prova-online.int.test.ts › aluno de outra turma, de outra escola, inexistente…`
- Corridas: `WriteBlockTrigger` (`apps/api/test/write-block-trigger.ts`)
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts`

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 10: o padrão de `esperarNaTrava` não leva o
`for share` que o bloco tira.

1. **Mutação de cada cláusula.** Um bloco por termo que o `--faltando` lista (cada operando do `&&`, cada `if`, cada termo do
   `and(` de `alunosAtivosDaTurma`, o `??` de `modo` e `versoes` no `create`, o argumento que a fiação passa: `modo` e `versoes`
   à conferência do `PATCH /janela`, o sorteador do `useFactory` do módulo, o `embaralhar` que o service passa a `ordensDasVersoes`),
   por campo de esquema zod novo (estrito, `min`, `max`, `int`, `optional`, `default`, o `enum`), por célula da matriz (as cinco do
   professor e a `ver_folhas` dos outros três papéis) e pela cópia da regra do papel em `extensao.service.ts`. As linhas sem bloco
   têm motivo na seção "Mutações".
2. **O texto na tela.** A tarefa não tem tela nem texto: `grep -rn "papel_foto\|prova no papel" e2e apps/web/src` não acha uso do
   que ela muda, e `modo` e `versoes` entram na saída da aplicação como campos opcionais que a web ainda não lê.
3. **O que distingue está no teste.** O aluno de cada estado de vínculo, conta e turma na mesma turma (um caso só: três folhas,
   quatro alunos de fora); versão única com o sorteador devolvendo outra coisa; duas aplicações do mesmo aluno; `4` e `1`
   versões passam e `0`, `5` e `1,5` não; a turma da A no contexto da B e no ano da B; a turma sem aluno (a escola B).
4. **Checagem anterior que responde antes.** A guarda `RequirePermissao` responde `404` a coordenação e ao aluno antes do
   service: o caso da regra do papel usa o professor, e o caso da permissão espera o `404` da guarda, não o `403` que a Tech
   Spec dizia (divergência abaixo). No `PATCH /janela` com tentativa, a tentativa é inserida por SQL na própria transação do
   teste, e a corrida força `FOR SHARE` na aplicação antes de o `PATCH` pedir o `FOR UPDATE`.
5. **A asserção olha o resultado.** Tudo compara o que o banco devolve (versões, folhas, códigos, ordens exatas pelo sorteador
   roteirizado, a contagem de linhas por escola) e o que a rota responde; nenhuma olha o texto do código. Sem `EXPLAIN`: a
   consulta nova é uma leitura por turma, uma vez por aplicação, e não está no caminho quente.
6. **Guarda nova.** Nenhuma regra de lint, teste estrutural ou trava de pasta. `architecture.test.ts` e `contracts.test.ts`
   rodaram isolados e passam.
7. **Comentário que afirma o que o código não faz.** Cada frase dos docblocks novos (`#prepararOPapel`, `distribuirEmRodizio`,
   `novoCodigoDaFolha`, `camposInvalidosDaProvaNoPapel`) tem o caso que a prova. O texto antigo da regra ("a prova online não
   tem modo") não está em `apps/web/src`, `packages/shared/src/errors/` nem em `docs/roteiro-da-demonstracao.md`.
8. **A divergência.** Duas linhas na tabela, cada uma com a palavra do código na `techspec.md` e no `cenarios.md` (conferido
   com `grep` abaixo). O `prd.md` não diz o contrário: RF1 só pede o aplicar e a folha por aluno, sem código de status.
9. **Peça que já existe.** `sortearOrdem` e `Sorteador` (`ordem-da-prova.ts`), `SORTEADOR_DA_PROVA` do módulo,
   `comVinculoConfirmadoDoProfessor`, `lockParaMudarAJanela`; o que é novo é só a distribuição e o código.
10. **Concorrência.** Aplicar duas vezes em paralelo e janela × leitura têm a ordem forçada (`WriteBlockTrigger` e
    `esperarNaTrava`), com o padrão `%artefato%for update%` (que não leva o `for share` que o bloco tira).
11. **Isolamento.** O artefato e a turma da B no contexto da A, a turma da A no contexto e no ano da B, e a escola sem ano
    em curso: cada um com o segundo dado que torna a cláusula observável.
12. **Guardiões.** `tenancy-guardian`: `escolaId` e `anoLetivoId` em toda gravação e na leitura de alunos, folha só de aluno da
    turma da aplicação. `privacy-guardian`: o código não deriva de aluno, versão nem aplicação; nenhum log novo; nada de
    `versao` na saída. `infra-guardian`: um `INSERT` só para as folhas, na transação do aplicar (até 45 alunos), ordem de
    travas da §7c. O `achados/indice.md` só traz as rodadas da spec e da 1.0, e as da 1.0 que tocam esta tarefa (o gerador do
    código nos testes do titular e do expurgo) estão feitas.

## Fora do escopo desta tarefa

Rotas de `/papel/*` (3.0 em diante); a tela de aplicar (11.0). O contrato da §4 é daqui: quem muda um depois registra a
divergência.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| Coordenação, rede e aluno no `POST /v1/atividades-aplicadas` recebem `404`, e não `403` | A guarda `RequirePermissao` da matriz responde `404` a toda ação `nunca` de `atividade_aplicada` (regra 10, item 6: o `403` confirmaria que a rota existe para o papel); os outros testes da rota já esperam `404` | `cenarios.md` §2, linha "aluno, coordenação e rede" (`404` pela matriz, o do inexistente); `techspec.md` §4, parágrafo depois de "Nenhuma resposta ao professor traz `versao`" |
| As dependências da 2.2 (`qrcode-generator`, `jsqr`, `pdf-parse`, `jpeg-js`) não entram na 2.0, e sim na 4.0 (api) e na 14.0 (web) | Instaladas, o `tools/guardas/knip.test.ts` (unidade, e `guarda:dependencias` do portão) reprova "dependência declarada sem uso": nenhum arquivo da 2.0 as importa, e a guarda não aceita `ignoreDependencies` fora da raiz | `techspec.md` §11, o parágrafo depois da tabela ("entram na tarefa que as importa pela primeira vez"); "Contexto necessário" e "Arquivos previstos" de `4_task.md` e `14_task.md` |
| A saída da aplicação (`POST`, `PATCH /janela` e a listagem) traz `modo` e `versoes`; extensão e tempo adicional no papel respondem `ENTRADA_INVALIDA` | A tela de aplicar (11.0) e a de acompanhar precisam saber que a aplicação é no papel e quantas versões tem, sem ler o banco; a extensão e o tempo adicional não existem no papel (o tempo é o da sala) | `techspec.md` §4, o mesmo parágrafo ("traz também `modo` e `versoes` … respondem `ENTRADA_INVALIDA`") |

## Mutações

--faltando: 42 linhas (115 blocos, 3 motivos)

Cada bloco sai do `shared` (o contrato de aplicar, os esquemas das rotas, `folha.ts`, a matriz), do repository, do service, da extensão ou do módulo, e roda o caso que o nome diz. Os blocos do `shared` rodam na unidade (`prova-no-papel.test.ts`, `matriz.test.ts`, `prova-online.test.ts`) e os da api, na integração (`aplicar-no-papel.int.test.ts`, `segunda-chamada.int.test.ts`) e na unidade (`distribuicao.test.ts`, `codigo-da-folha.test.ts`). Os termos de `alunosAtivosDaTurma` têm o contexto das linhas de cima porque `alunosDaTurmaEntre`, no mesmo arquivo, tem os mesmos.

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › um campo por vez fecha o papel
-if (prova.modo === 'papel_foto') return camposInvalidosDaProvaNoPapel(prova)
+if (prova.modo === 'online_objetiva') return camposInvalidosDaProvaNoPapel(prova)
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-online.test.ts
-const campos = prova.avaliativa ? camposInvalidosDaAvaliativa(prova) : camposDaProvaForaDeAvaliativa(prova)
+const campos = !prova.avaliativa ? camposInvalidosDaAvaliativa(prova) : camposDaProvaForaDeAvaliativa(prova)
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a prova online não tem versões
-if (prova.versoes !== undefined) campos.push('versoes')
+if (false) campos.push('versoes')
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › um campo por vez fecha o papel
-if (!prova.avaliativa) campos.push('modo')
+if (false) campos.push('modo')
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › um campo por vez fecha o papel
  if (!prova.avaliativa) campos.push('modo')
-if (prova.janela === undefined) campos.push('janela')
+if (false) campos.push('janela')
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › um campo por vez fecha o papel
  if (prova.janela === undefined) campos.push('janela')
-if (prova.duracaoMin !== undefined) campos.push('duracaoMin')
+if (false) campos.push('duracaoMin')
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › um campo por vez fecha o papel
  if (prova.duracaoMin !== undefined) campos.push('duracaoMin')
-if (prova.tempoAdicional.length > 0) campos.push('tempoAdicional')
+if (false) campos.push('tempoAdicional')
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › um campo por vez fecha o papel
-if (!versoesValidas(prova.versoes)) campos.push('versoes')
+if (false) campos.push('versoes')
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › o corpo do papel válido passa
-else if (prova.versoes > 1 && !prova.embaralhar.questoes && !prova.embaralhar.alternativas) campos.push('embaralhar')
+else if (true && !prova.embaralhar.questoes && !prova.embaralhar.alternativas) campos.push('embaralhar')
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › de 1 a 4 versões, inteiras
-else if (prova.versoes > 1 && !prova.embaralhar.questoes && !prova.embaralhar.alternativas) campos.push('embaralhar')
+else if (prova.versoes > 1 && true && !prova.embaralhar.alternativas) campos.push('embaralhar')
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › de 1 a 4 versões, inteiras
-else if (prova.versoes > 1 && !prova.embaralhar.questoes && !prova.embaralhar.alternativas) campos.push('embaralhar')
+else if (prova.versoes > 1 && !prova.embaralhar.questoes && true) campos.push('embaralhar')
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › de 1 a 4 versões, inteiras
-return versoes !== undefined && Number.isInteger(versoes) && versoes >= VERSOES_MINIMAS_DA_PROVA_NO_PAPEL && versoes <= VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL
+return versoes !== undefined && true && versoes >= VERSOES_MINIMAS_DA_PROVA_NO_PAPEL && versoes <= VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › de 1 a 4 versões, inteiras
-return versoes !== undefined && Number.isInteger(versoes) && versoes >= VERSOES_MINIMAS_DA_PROVA_NO_PAPEL && versoes <= VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL
+return versoes !== undefined && Number.isInteger(versoes) && true && versoes <= VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › de 1 a 4 versões, inteiras
-return versoes !== undefined && Number.isInteger(versoes) && versoes >= VERSOES_MINIMAS_DA_PROVA_NO_PAPEL && versoes <= VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL
+return versoes !== undefined && Number.isInteger(versoes) && versoes >= VERSOES_MINIMAS_DA_PROVA_NO_PAPEL && true
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › o corpo do papel válido passa
-modo: z.enum(MODOS_DA_APLICACAO).default('online_objetiva'),
+modo: z.enum(MODOS_DA_APLICACAO).default('papel_foto'),
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a saída da aplicação diz o modo
-modo: z.enum(MODOS_DA_APLICACAO).optional(),
+modo: z.string().optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a saída da aplicação diz o modo
-versoes: z.number().int().min(VERSOES_MINIMAS_DA_PROVA_NO_PAPEL).max(VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL).nullable().optional(),
+versoes: z.number().int().min(0).max(VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL).nullable().optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a saída da aplicação diz o modo
-versoes: z.number().int().min(VERSOES_MINIMAS_DA_PROVA_NO_PAPEL).max(VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL).nullable().optional(),
+versoes: z.number().int().min(VERSOES_MINIMAS_DA_PROVA_NO_PAPEL).max(5).nullable().optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a saída da aplicação diz o modo
-versoes: z.number().int().min(VERSOES_MINIMAS_DA_PROVA_NO_PAPEL).max(VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL).nullable().optional(),
+versoes: z.number().int().min(VERSOES_MINIMAS_DA_PROVA_NO_PAPEL).max(VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL).optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › o envio `papel`
-export const ENVIOS_DA_TENTATIVA = ['aluno', 'limite', 'encerramento', 'papel'] as const
+export const ENVIOS_DA_TENTATIVA = ['aluno', 'limite', 'encerramento'] as const
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › o corpo do papel válido passa
-export const MODOS_DA_APLICACAO = ['online_objetiva', 'papel_foto'] as const
+export const MODOS_DA_APLICACAO = ['online_objetiva'] as const
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › o registro da validação gravado antes da F6b
-anuladas: z.number().int().nonnegative().optional(),
+anuladas: z.number().int().optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › o registro da validação gravado antes da F6b
-anuladas: z.number().int().nonnegative().optional(),
+anuladas: z.number().int().nonnegative(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › o código da folha tem 12 caracteres
-export const codigoDaFolhaSchema = z.string().regex(/^[0-9A-HJKMNP-TV-Z]{12}$/)
+export const codigoDaFolhaSchema = z.string().regex(/^[0-9A-HJKMNP-TV-Z]{11}$/)
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › o código da folha tem 12 caracteres
-export const codigoDaFolhaSchema = z.string().regex(/^[0-9A-HJKMNP-TV-Z]{12}$/)
+export const codigoDaFolhaSchema = z.string().regex(/^[0-9A-Z]{12}$/)
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a posição vai de 1 a 20
-export const marcaDaFolhaSchema = z.enum(MARCAS_DA_FOLHA)
+export const marcaDaFolhaSchema = z.string()
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a posição vai de 1 a 20
-const posicaoNoCadernoSchema = z.number().int().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)
+const posicaoNoCadernoSchema = z.number().int().min(0).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a posição vai de 1 a 20
-const posicaoNoCadernoSchema = z.number().int().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)
+const posicaoNoCadernoSchema = z.number().int().min(1).max(21)
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a posição vai de 1 a 20
-const posicaoNoCadernoSchema = z.number().int().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)
+const posicaoNoCadernoSchema = z.number().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a posição vai de 1 a 20
-const semPosicaoRepetida = (marcas: readonly { readonly posicao: number }[]): boolean => new Set(marcas.map((marca) => marca.posicao)).size === marcas.length
+const semPosicaoRepetida = (marcas: readonly { readonly posicao: number }[]): boolean => true
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › `anulada` só com `conferida`
-.refine((lida) => lida.marca !== 'anulada' || lida.conferida)
+.refine((lida) => false || lida.conferida)
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › `anulada` só com `conferida`
-.refine((lida) => lida.marca !== 'anulada' || lida.conferida)
+.refine((lida) => lida.marca !== 'anulada' || true)
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › o PUT da leitura é estrito
-export const lerFolhaRequestSchema = z.strictObject({
+export const lerFolhaRequestSchema = z.object({
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a posição vai de 1 a 20
-marcas: z.array(marcaLidaSchema).min(1).refine(semPosicaoRepetida),
+marcas: z.array(marcaLidaSchema).min(1),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a posição vai de 1 a 20
-marcas: z.array(marcaLidaSchema).min(1).refine(semPosicaoRepetida),
+marcas: z.array(marcaLidaSchema).refine(semPosicaoRepetida),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a posição vai de 1 a 20
  .array(z.strictObject({ posicao: posicaoNoCadernoSchema, marca: marcaDaFolhaSchema }))
-.min(1)
  .refine(semPosicaoRepetida),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › o PUT da leitura é estrito
  marcas: z.array(marcaLidaSchema).min(1).refine(semPosicaoRepetida),
-substituir: z.boolean().default(false),
+substituir: z.boolean(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a posição vai de 1 a 20
  .min(1)
  .refine(semPosicaoRepetida),
-substituir: z.boolean().default(false),
+substituir: z.boolean(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-export const leituraResponseSchema = z.strictObject({ alunoId: z.uuid() })
+export const leituraResponseSchema = z.object({ alunoId: z.uuid() })
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a posição vai de 1 a 20
-export const lancarRespostasRequestSchema = z.strictObject({
+export const lancarRespostasRequestSchema = z.object({
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a posição vai de 1 a 20
-.array(z.strictObject({ posicao: posicaoNoCadernoSchema, marca: marcaDaFolhaSchema }))
+.array(z.object({ posicao: posicaoNoCadernoSchema, marca: marcaDaFolhaSchema }))
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-export const folhaNaListaSchema = z.strictObject({
+export const folhaNaListaSchema = z.object({
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-nome: z.string().min(1),
+nome: z.string(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-codigo: codigoDaFolhaSchema.optional(),
+codigo: codigoDaFolhaSchema,
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-situacao: z.enum(SITUACOES_DA_FOLHA),
+situacao: z.string(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-export const contagensDasFolhasSchema = z.strictObject({
+export const contagensDasFolhasSchema = z.object({
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-faltam: z.number().int().nonnegative(),
+faltam: z.number().int(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-export const folhasResponseSchema = z.strictObject({
+export const folhasResponseSchema = z.object({
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a query do PDF
-export const cadernosQuerySchema = z.strictObject({ alunoId: z.uuid().optional() })
+export const cadernosQuerySchema = z.object({ alunoId: z.uuid().optional() })
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a query do PDF
-export const cadernosQuerySchema = z.strictObject({ alunoId: z.uuid().optional() })
+export const cadernosQuerySchema = z.strictObject({ alunoId: z.string().optional() })
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-export const reimpressaoResponseSchema = z.strictObject({ codigo: codigoDaFolhaSchema })
+export const reimpressaoResponseSchema = z.object({ codigo: codigoDaFolhaSchema })
```

```mutacao
arquivo: packages/shared/src/atividade/folha.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as 20 linhas cabem em A4
-return Number.isInteger(linhas) && linhas >= 1 && fimDaFolhaEmMm(linhas) <= LIMITE_DE_BAIXO_MM
+return true && linhas >= 1 && fimDaFolhaEmMm(linhas) <= LIMITE_DE_BAIXO_MM
```

```mutacao
arquivo: packages/shared/src/atividade/folha.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as 20 linhas cabem em A4
-return Number.isInteger(linhas) && linhas >= 1 && fimDaFolhaEmMm(linhas) <= LIMITE_DE_BAIXO_MM
+return Number.isInteger(linhas) && true && fimDaFolhaEmMm(linhas) <= LIMITE_DE_BAIXO_MM
```

```mutacao
arquivo: packages/shared/src/atividade/folha.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as 20 linhas cabem em A4
-return Number.isInteger(linhas) && linhas >= 1 && fimDaFolhaEmMm(linhas) <= LIMITE_DE_BAIXO_MM
+return Number.isInteger(linhas) && linhas >= 1 && true
```

```mutacao
arquivo: packages/shared/src/atividade/folha.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as 20 linhas cabem em A4
-if (!cabeNaFolha(linhas)) throw new RangeError(`a folha não comporta ${String(linhas)} linhas`)
+if (false) throw new RangeError(`a folha não comporta ${String(linhas)} linhas`)
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › cada célula da matriz está na expectativa
-atividade_aplicada: { aplicar: 'turma_vinculada', listar: 'turma_vinculada', encerrar: 'turma_vinculada', janela: 'turma_vinculada', estender: 'turma_vinculada', acompanhar: 'turma_vinculada', segunda_chamada: 'turma_vinculada', imprimir: 'turma_vinculada', ler_folha: 'turma_vinculada', lancar: 'turma_vinculada', desfazer: 'turma_vinculada', ver_folhas: 'turma_vinculada' },
+atividade_aplicada: { aplicar: 'turma_vinculada', listar: 'turma_vinculada', encerrar: 'turma_vinculada', janela: 'turma_vinculada', estender: 'turma_vinculada', acompanhar: 'turma_vinculada', segunda_chamada: 'turma_vinculada', imprimir: 'nunca', ler_folha: 'turma_vinculada', lancar: 'turma_vinculada', desfazer: 'turma_vinculada', ver_folhas: 'turma_vinculada' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › cada célula da matriz está na expectativa
-atividade_aplicada: { aplicar: 'turma_vinculada', listar: 'turma_vinculada', encerrar: 'turma_vinculada', janela: 'turma_vinculada', estender: 'turma_vinculada', acompanhar: 'turma_vinculada', segunda_chamada: 'turma_vinculada', imprimir: 'turma_vinculada', ler_folha: 'turma_vinculada', lancar: 'turma_vinculada', desfazer: 'turma_vinculada', ver_folhas: 'turma_vinculada' },
+atividade_aplicada: { aplicar: 'turma_vinculada', listar: 'turma_vinculada', encerrar: 'turma_vinculada', janela: 'turma_vinculada', estender: 'turma_vinculada', acompanhar: 'turma_vinculada', segunda_chamada: 'turma_vinculada', imprimir: 'turma_vinculada', ler_folha: 'nunca', lancar: 'turma_vinculada', desfazer: 'turma_vinculada', ver_folhas: 'turma_vinculada' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › cada célula da matriz está na expectativa
-atividade_aplicada: { aplicar: 'turma_vinculada', listar: 'turma_vinculada', encerrar: 'turma_vinculada', janela: 'turma_vinculada', estender: 'turma_vinculada', acompanhar: 'turma_vinculada', segunda_chamada: 'turma_vinculada', imprimir: 'turma_vinculada', ler_folha: 'turma_vinculada', lancar: 'turma_vinculada', desfazer: 'turma_vinculada', ver_folhas: 'turma_vinculada' },
+atividade_aplicada: { aplicar: 'turma_vinculada', listar: 'turma_vinculada', encerrar: 'turma_vinculada', janela: 'turma_vinculada', estender: 'turma_vinculada', acompanhar: 'turma_vinculada', segunda_chamada: 'turma_vinculada', imprimir: 'turma_vinculada', ler_folha: 'turma_vinculada', lancar: 'nunca', desfazer: 'turma_vinculada', ver_folhas: 'turma_vinculada' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › cada célula da matriz está na expectativa
-atividade_aplicada: { aplicar: 'turma_vinculada', listar: 'turma_vinculada', encerrar: 'turma_vinculada', janela: 'turma_vinculada', estender: 'turma_vinculada', acompanhar: 'turma_vinculada', segunda_chamada: 'turma_vinculada', imprimir: 'turma_vinculada', ler_folha: 'turma_vinculada', lancar: 'turma_vinculada', desfazer: 'turma_vinculada', ver_folhas: 'turma_vinculada' },
+atividade_aplicada: { aplicar: 'turma_vinculada', listar: 'turma_vinculada', encerrar: 'turma_vinculada', janela: 'turma_vinculada', estender: 'turma_vinculada', acompanhar: 'turma_vinculada', segunda_chamada: 'turma_vinculada', imprimir: 'turma_vinculada', ler_folha: 'turma_vinculada', lancar: 'turma_vinculada', desfazer: 'nunca', ver_folhas: 'turma_vinculada' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › cada célula da matriz está na expectativa
-atividade_aplicada: { aplicar: 'turma_vinculada', listar: 'turma_vinculada', encerrar: 'turma_vinculada', janela: 'turma_vinculada', estender: 'turma_vinculada', acompanhar: 'turma_vinculada', segunda_chamada: 'turma_vinculada', imprimir: 'turma_vinculada', ler_folha: 'turma_vinculada', lancar: 'turma_vinculada', desfazer: 'turma_vinculada', ver_folhas: 'turma_vinculada' },
+atividade_aplicada: { aplicar: 'turma_vinculada', listar: 'turma_vinculada', encerrar: 'turma_vinculada', janela: 'turma_vinculada', estender: 'turma_vinculada', acompanhar: 'turma_vinculada', segunda_chamada: 'turma_vinculada', imprimir: 'turma_vinculada', ler_folha: 'turma_vinculada', lancar: 'turma_vinculada', desfazer: 'turma_vinculada', ver_folhas: 'nunca' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › cada célula da matriz está na expectativa
  execucao: { ler: 'nunca' },
  ferramenta: { gerar: 'nunca' },
  artefato: { listar: 'nunca', ler: 'nunca', renomear: 'nunca', exportar: 'nunca', adaptar: 'nunca', trocar_habilidade: 'nunca' },
  entrega: { listar: 'nunca', decidir: 'nunca', aprovar_lote: 'nunca' },
-atividade_aplicada: { aplicar: 'nunca', listar: 'nunca', encerrar: 'nunca', janela: 'nunca', estender: 'nunca', acompanhar: 'nunca', segunda_chamada: 'nunca', imprimir: 'nunca', ler_folha: 'nunca', lancar: 'nunca', desfazer: 'nunca', ver_folhas: 'nunca' },
+atividade_aplicada: { aplicar: 'nunca', listar: 'nunca', encerrar: 'nunca', janela: 'nunca', estender: 'nunca', acompanhar: 'nunca', segunda_chamada: 'nunca', imprimir: 'nunca', ler_folha: 'nunca', lancar: 'nunca', desfazer: 'nunca', ver_folhas: 'turma_vinculada' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › cada célula da matriz está na expectativa
  time: { ler: 'unidade' },
  assistente: { ler_conversa: 'nunca', enviar_mensagem: 'nunca' },
  execucao: { ler: 'proprio' },
  ferramenta: { gerar: 'nunca' },
  artefato: { listar: 'nunca', ler: 'nunca', renomear: 'nunca', exportar: 'nunca', adaptar: 'nunca', trocar_habilidade: 'nunca' },
  entrega: { listar: 'nunca', decidir: 'nunca', aprovar_lote: 'nunca' },
-atividade_aplicada: { aplicar: 'nunca', listar: 'nunca', encerrar: 'nunca', janela: 'nunca', estender: 'nunca', acompanhar: 'nunca', segunda_chamada: 'nunca', imprimir: 'nunca', ler_folha: 'nunca', lancar: 'nunca', desfazer: 'nunca', ver_folhas: 'nunca' },
+atividade_aplicada: { aplicar: 'nunca', listar: 'nunca', encerrar: 'nunca', janela: 'nunca', estender: 'nunca', acompanhar: 'nunca', segunda_chamada: 'nunca', imprimir: 'nunca', ler_folha: 'nunca', lancar: 'nunca', desfazer: 'nunca', ver_folhas: 'turma_vinculada' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › cada célula da matriz está na expectativa
  time: { ler: 'nunca' },
  assistente: { ler_conversa: 'nunca', enviar_mensagem: 'nunca' },
  execucao: { ler: 'proprio' },
  ferramenta: { gerar: 'nunca' },
  artefato: { listar: 'nunca', ler: 'nunca', renomear: 'nunca', exportar: 'nunca', adaptar: 'nunca', trocar_habilidade: 'nunca' },
  entrega: { listar: 'nunca', decidir: 'nunca', aprovar_lote: 'nunca' },
-atividade_aplicada: { aplicar: 'nunca', listar: 'nunca', encerrar: 'nunca', janela: 'nunca', estender: 'nunca', acompanhar: 'nunca', segunda_chamada: 'nunca', imprimir: 'nunca', ler_folha: 'nunca', lancar: 'nunca', desfazer: 'nunca', ver_folhas: 'nunca' },
+atividade_aplicada: { aplicar: 'nunca', listar: 'nunca', encerrar: 'nunca', janela: 'nunca', estender: 'nunca', acompanhar: 'nunca', segunda_chamada: 'nunca', imprimir: 'nunca', ler_folha: 'nunca', lancar: 'nunca', desfazer: 'nunca', ver_folhas: 'turma_vinculada' },
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › duas versões com embaralhar
-.select({ id: artefato.id, tipo: artefato.tipo, disciplinaId: artefato.disciplinaId, origemId: artefato.origemId, entregaEstado: entrega.estado, questoes: sql<number | null>`jsonb_array_length(${artefato.conteudo} -> 'questoes')` })
+.select({ id: artefato.id, tipo: artefato.tipo, disciplinaId: artefato.disciplinaId, origemId: artefato.origemId, entregaEstado: entrega.estado, questoes: sql<number | null>`jsonb_array_length(${artefato.conteudo} -> 'outras')` })
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões
-modo: nova.modo ?? 'online_objetiva',
+modo: 'online_objetiva',
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/segunda-chamada.int.test.ts
-modo: nova.modo ?? 'online_objetiva',
+modo: nova.modo ?? 'papel_foto',
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões
-versoes: nova.versoes ?? null,
+versoes: null,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › a listagem e a resposta da online dizem o modo
-versoes: nova.versoes ?? null,
+versoes: nova.versoes ?? 1,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › tempo adicional e duração no `PATCH /janela`
-versoes: linha.versoes ?? undefined,
+versoes: linha.versoes ?? 3,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões
  async alunosAtivosDaTurma(turmaId: string): Promise<string[]> {
  const linhas = await this.banco
  .selectDistinct({ id: vinculo.usuarioId })
  .from(vinculo)
-.innerJoin(usuario, and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId)))
+.innerJoin(usuario, and(eq(usuario.escolaId, vinculo.escolaId), sql`true`))
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › o repository acha os alunos só da escola
  async alunosAtivosDaTurma(turmaId: string): Promise<string[]> {
  const linhas = await this.banco
  .selectDistinct({ id: vinculo.usuarioId })
  .from(vinculo)
  .innerJoin(usuario, and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId)))
  .where(
  and(
-eq(vinculo.escolaId, requireEscolaId()),
+sql`true`,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › o repository acha os alunos só da escola
  async alunosAtivosDaTurma(turmaId: string): Promise<string[]> {
  const linhas = await this.banco
  .selectDistinct({ id: vinculo.usuarioId })
  .from(vinculo)
  .innerJoin(usuario, and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId)))
  .where(
  and(
  eq(vinculo.escolaId, requireEscolaId()),
-eq(vinculo.anoLetivoId, requireAnoEmCurso()),
+sql`true`,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões
  async alunosAtivosDaTurma(turmaId: string): Promise<string[]> {
  const linhas = await this.banco
  .selectDistinct({ id: vinculo.usuarioId })
  .from(vinculo)
  .innerJoin(usuario, and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId)))
  .where(
  and(
  eq(vinculo.escolaId, requireEscolaId()),
  eq(vinculo.anoLetivoId, requireAnoEmCurso()),
-eq(vinculo.turmaId, turmaId),
+sql`true`,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões
  async alunosAtivosDaTurma(turmaId: string): Promise<string[]> {
  const linhas = await this.banco
  .selectDistinct({ id: vinculo.usuarioId })
  .from(vinculo)
  .innerJoin(usuario, and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId)))
  .where(
  and(
  eq(vinculo.escolaId, requireEscolaId()),
  eq(vinculo.anoLetivoId, requireAnoEmCurso()),
  eq(vinculo.turmaId, turmaId),
-eq(vinculo.papel, 'aluno'),
+sql`true`,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › o aluno com vínculo encerrado
  async alunosAtivosDaTurma(turmaId: string): Promise<string[]> {
  const linhas = await this.banco
  .selectDistinct({ id: vinculo.usuarioId })
  .from(vinculo)
  .innerJoin(usuario, and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId)))
  .where(
  and(
  eq(vinculo.escolaId, requireEscolaId()),
  eq(vinculo.anoLetivoId, requireAnoEmCurso()),
  eq(vinculo.turmaId, turmaId),
  eq(vinculo.papel, 'aluno'),
-eq(vinculo.estado, 'confirmado'),
+sql`true`,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões
  async alunosAtivosDaTurma(turmaId: string): Promise<string[]> {
  const linhas = await this.banco
  .selectDistinct({ id: vinculo.usuarioId })
  .from(vinculo)
  .innerJoin(usuario, and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId)))
  .where(
  and(
  eq(vinculo.escolaId, requireEscolaId()),
  eq(vinculo.anoLetivoId, requireAnoEmCurso()),
  eq(vinculo.turmaId, turmaId),
  eq(vinculo.papel, 'aluno'),
  eq(vinculo.estado, 'confirmado'),
-sql`${usuario.desativadoEm} is null`,
+sql`true`,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › a turma sem aluno ativo
-if (folhas.length === 0) return
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões
-if (pedido.modo === 'papel_foto') await this.#prepararOPapel(aplicacoes, { id, turmaId, questoes: alvo.questoes, versoes: versoesDoPapel(pedido.versoes), embaralhar: pedido.embaralhar })
+if (false) await this.#prepararOPapel(aplicacoes, { id, turmaId, questoes: alvo.questoes, versoes: versoesDoPapel(pedido.versoes), embaralhar: pedido.embaralhar })
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › duas versões com embaralhar
-return linha === undefined ? undefined : { id: linha.id, tipo: linha.tipo, disciplinaId: linha.disciplinaId, versaoAdaptada: linha.origemId !== null, entregaEstado: linha.entregaEstado, questoes: linha.questoes ?? 0 }
+return linha === undefined ? undefined : { id: linha.id, tipo: linha.tipo, disciplinaId: linha.disciplinaId, versaoAdaptada: linha.origemId !== null, entregaEstado: linha.entregaEstado, questoes: 0 }
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts › a versão que falta no pedido do papel
-if (versoes === undefined) throw new InvariantException('prova no papel sem versões')
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › tempo adicional e duração no `PATCH /janela`
-if (camposInvalidosDaProva({ avaliativa: travada.avaliativa, janela, duracaoMin, embaralhar: travada.embaralhar, tempoAdicional, modo: travada.modo, versoes: travada.versoes }).length > 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+if (camposInvalidosDaProva({ avaliativa: travada.avaliativa, janela, duracaoMin, embaralhar: travada.embaralhar, tempoAdicional, modo: 'online_objetiva', versoes: undefined }).length > 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › só as questões, ou só as alternativas
-await aplicacoes.saveVersoes(aplicacao.id, ordensDasVersoes(aplicacao.versoes, aplicacao.questoes, aplicacao.embaralhar, this.sortear))
+await aplicacoes.saveVersoes(aplicacao.id, ordensDasVersoes(aplicacao.versoes, aplicacao.questoes, { questoes: true, alternativas: true }, this.sortear))
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › duas aplicações, versão única
-const folhas = distribuirEmRodizio(alunos, aplicacao.versoes, this.sortear).map((distribuido) => ({ ...distribuido, codigo: novoCodigoDaFolha() }))
+const folhas = distribuirEmRodizio(alunos, aplicacao.versoes, this.sortear).map((distribuido) => ({ ...distribuido, codigo: '0123456789AB' }))
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/extensao.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › a extensão de tempo no papel
-if (travada.modo === 'papel_foto') throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+if (false) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/atividade.module.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › duas versões com embaralhar
-{ provide: AtividadeAplicadaService, useFactory: (banco: Database, conferencia: FuncaoSuspensionCheck, sorteador: Sorteador) => new AtividadeAplicadaService(banco, conferencia, sorteador), inject: [DB, FuncaoSuspensionCheck, SORTEADOR_DA_PROVA] },
+{ provide: AtividadeAplicadaService, useFactory: (banco: Database, conferencia: FuncaoSuspensionCheck, sorteador: Sorteador) => new AtividadeAplicadaService(banco, conferencia), inject: [DB, FuncaoSuspensionCheck, SORTEADOR_DA_PROVA] },
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts › 4 versões e 30 alunos
-return embaralharLista(alunoIds, sortear).map((alunoId, posicao) => ({ alunoId, versao: (posicao % versoes) + 1 }))
+return embaralharLista(alunoIds, sortear).map((alunoId, posicao) => ({ alunoId, versao: (posicao % 2) + 1 }))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts › cada aluno aparece uma vez só
-return embaralharLista(alunoIds, sortear).map((alunoId, posicao) => ({ alunoId, versao: (posicao % versoes) + 1 }))
+return embaralharLista(alunoIds, sortear).map((alunoId, posicao) => ({ alunoId, versao: (posicao % versoes) }))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts › um sorteador que sempre devolve 0 gira a lista
-return embaralharLista(alunoIds, sortear).map((alunoId, posicao) => ({ alunoId, versao: (posicao % versoes) + 1 }))
+return [...alunoIds].map((alunoId, posicao) => ({ alunoId, versao: (posicao % versoes) + 1 }))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts › o sorteador pode devolver o último índice
-const outra = sortear(posicao + 1)
+const outra = sortear(posicao)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › versão única, sem embaralhar
-questoes: Array.from({ length: total }, (_, indice) => indice + 1),
+questoes: Array.from({ length: total }, (_, indice) => indice),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › versão única, sem embaralhar
-alternativas: Array.from({ length: total }, () => Array.from({ length: ALTERNATIVAS_POR_QUESTAO }, (_, indice) => indice)),
+alternativas: Array.from({ length: total }, () => Array.from({ length: ALTERNATIVAS_POR_QUESTAO }, (_, indice) => indice + 1)),
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts › sem embaralhar, toda versão é a ordem original
-return Array.from({ length: versoes }, (_, indice) => ({ numero: indice + 1, ordem: sortearOrdem(total, embaralhar, sortear) ?? ordemOriginal(total) }))
+return Array.from({ length: versoes }, (_, indice) => ({ numero: indice, ordem: sortearOrdem(total, embaralhar, sortear) ?? ordemOriginal(total) }))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts › só as questões
-return Array.from({ length: versoes }, (_, indice) => ({ numero: indice + 1, ordem: sortearOrdem(total, embaralhar, sortear) ?? ordemOriginal(total) }))
+return Array.from({ length: versoes }, (_, indice) => ({ numero: indice + 1, ordem: sortearOrdem(total, { questoes: true, alternativas: true }, sortear) ?? ordemOriginal(total) }))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts › sem embaralhar, toda versão é a ordem original
-return Array.from({ length: versoes }, (_, indice) => ({ numero: indice + 1, ordem: sortearOrdem(total, embaralhar, sortear) ?? ordemOriginal(total) }))
+return Array.from({ length: versoes }, (_, indice) => ({ numero: indice + 1, ordem: sortearOrdem(total, embaralhar, sortear) ?? { questoes: [], alternativas: [] } }))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/codigo-da-folha.ts
teste: apps/api/src/atividade/prova-no-papel/codigo-da-folha.test.ts › uma fonte que devolve menos bytes
-if (lidos.length !== BYTES_LIDOS) throw new RangeError('a fonte de bytes devolveu menos que o pedido')
+if (false) throw new RangeError('a fonte de bytes devolveu menos que o pedido')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/codigo-da-folha.ts
teste: apps/api/src/atividade/prova-no-papel/codigo-da-folha.test.ts › o alfabeto tem as 32 letras
-valor >>= BigInt(BITS_DESCARTADOS)
+valor >>= 0n
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/codigo-da-folha.ts
teste: apps/api/src/atividade/prova-no-papel/codigo-da-folha.test.ts › o alfabeto tem as 32 letras
-codigo += ALFABETO_DO_CODIGO_DA_FOLHA[Number((valor >> BigInt(posicao * BITS_POR_CARACTERE)) & 31n)]
+codigo += ALFABETO_DO_CODIGO_DA_FOLHA[Number((valor >> BigInt(posicao * BITS_POR_CARACTERE)) & 15n)]
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/codigo-da-folha.ts
teste: apps/api/src/atividade/prova-no-papel/codigo-da-folha.test.ts › não deriva de nada
-export function novoCodigoDaFolha(bytes: FonteDeBytes = randomBytes): string {
+export function novoCodigoDaFolha(bytes: FonteDeBytes = () => new Uint8Array(8)): string {
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › a listagem e a resposta da online dizem o modo
-modo: lida.modo,
+modo: 'online_objetiva',
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › a listagem e a resposta da online dizem o modo
-versoes: lida.versoes,
+versoes: null,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › a listagem e a resposta da online dizem o modo
  segundaChamadaDe: atividadeAplicada.segundaChamadaDe,
-modo: atividadeAplicada.modo,
+modo: sql<ModoDaAplicacao>`'online_objetiva'`,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › a listagem e a resposta da online dizem o modo
-versoes: atividadeAplicada.versoes,
+versoes: sql<number | null>`null`,
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-alunos: z.array(folhaNaListaSchema).max(MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA),
+alunos: z.array(folhaNaListaSchema),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-alunos: z.number().int().nonnegative(),
+alunos: z.number().int(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-lidas: z.number().int().nonnegative(),
+lidas: z.number().int(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-manuais: z.number().int().nonnegative(),
+manuais: z.number().int(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-semFolha: z.number().int().nonnegative(),
+semFolha: z.number().int(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-export const leituraResponseSchema = z.strictObject({ alunoId: z.uuid() })
+export const leituraResponseSchema = z.strictObject({ alunoId: z.string() })
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › as saídas são estritas
-alunoId: z.uuid(),
+alunoId: z.string(),
```

```mutacao
arquivo: packages/core/src/auditoria/acoes.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões
-modo: z.enum(MODOS_DA_APLICACAO),
```

```mutacao
arquivo: packages/core/src/auditoria/acoes.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões
-versoes: z.number().nullable(),
```

```mutacao
arquivo: packages/core/src/auditoria/acoes.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a professora aplica a atividade objetiva à turma dela
-versoes: z.number().nullable(),
+versoes: z.number(),
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões
-depois: { artefatoId, turmaId, avaliativa: pedido.avaliativa, versaoAdaptada: alvo.versaoAdaptada, comTempoAdicional: pedido.tempoAdicional.length, modo: pedido.modo, versoes: pedido.versoes ?? null },
+depois: { artefatoId, turmaId, avaliativa: pedido.avaliativa, versaoAdaptada: alvo.versaoAdaptada, comTempoAdicional: pedido.tempoAdicional.length, modo: 'online_objetiva', versoes: pedido.versoes ?? null },
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › com 3 versões
-depois: { artefatoId, turmaId, avaliativa: pedido.avaliativa, versaoAdaptada: alvo.versaoAdaptada, comTempoAdicional: pedido.tempoAdicional.length, modo: pedido.modo, versoes: pedido.versoes ?? null },
+depois: { artefatoId, turmaId, avaliativa: pedido.avaliativa, versaoAdaptada: alvo.versaoAdaptada, comTempoAdicional: pedido.tempoAdicional.length, modo: pedido.modo, versoes: null },
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a professora aplica a atividade objetiva à turma dela
-depois: { artefatoId, turmaId, avaliativa: pedido.avaliativa, versaoAdaptada: alvo.versaoAdaptada, comTempoAdicional: pedido.tempoAdicional.length, modo: pedido.modo, versoes: pedido.versoes ?? null },
+depois: { artefatoId, turmaId, avaliativa: pedido.avaliativa, versaoAdaptada: alvo.versaoAdaptada, comTempoAdicional: pedido.tempoAdicional.length, modo: pedido.modo, versoes: pedido.versoes ?? 1 },
```

Termos e linhas sem bloco, com o motivo (a crase é o termo que o `--faltando` lista):

- `eq(usuario.escolaId, vinculo.escolaId)` (a junção de `alunosAtivosDaTurma`): `usuario.id` é a chave primária, então juntar só pelo id devolve as mesmas linhas (mutante equivalente). Fica porque o par `(escola_id, id)` é o das FKs compostas, que o `tenancy-guardian` lê; o outro termo da junção, `eq(usuario.id, vinculo.usuarioId)`, tem bloco.
- `versoes !== undefined` (`versoesValidas`, `atividade-aplicada.ts`): `Number.isInteger(undefined)` já é falso, e tirar o termo não muda resultado (mutante equivalente); fica para o type guard `versoes is number`, de que o `else if` de `camposInvalidosDaProvaNoPapel` depende.
- As exportações de `packages/shared/src/index.ts`: reexportam nomes, sem condição; o que elas expõem tem bloco no arquivo de origem.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª, 2) | Na 3.0, `folhaNaListaSchema` devolve o `codigo`: provar que ele só sai ao professor da turma e da disciplina | `3_task.md`: acrescentar a linha em "Testes que provam a regra" |
| privacy-guardian (1ª, 3) | Os itens abertos da 1.0 no `TODO.md` (`modo` e `versoes` imutáveis; `registrada_por`) | Já estão no `TODO.md`, com dono na 3.0 em diante (o de `modo` e `versoes` na linha "imutáveis depois da criação da aplicação"); nada a fazer aqui |
| infra-guardian (1ª, 1) | Colisão de dois códigos de folha sai como `CONFLITO`; gerar um novo código uma vez | `TODO.md`: muda comportamento do aplicar (nova tentativa na transação), e a chance é desprezível com 60 bits |
| infra-guardian (1ª, 2) | `jsonb_array_length(conteudo -> 'questoes')` sem `jsonb_typeof` em `atividade-aplicada.repository.ts` | `TODO.md`: muda o comportamento com artefato de formato fora do esperado, e o artefato não objetivo já é recusado depois da leitura |
| infra-guardian (1ª, 3) | Teto de linhas em `saveFolhas`, com `InvariantException` | `TODO.md`: cria regra nova (um teto que a spec não declara); hoje o tamanho da turma limita |
| infra-guardian (1ª, 4) | Confirmar que `modo` e `versoes` imutáveis entram no `TODO.md` com dono na 3.0 | Já está no `TODO.md` (a linha "imutáveis depois da criação da aplicação", dono: Implementador da 3.0 em diante, com o Arquiteto) |
| tenancy-guardian (1ª, 2) | `saveFolhas` confia em quem chama para o aluno ser da turma; a reimpressão precisa reconferir o `alunoId` e responder `404` | `3_task.md`: acrescentar o caso na reimpressão |
| tenancy-guardian (1ª, 3) | A leitura por `:codigo` busca por (escola do contexto, código), com a aplicação no alcance do professor, e o código de outra escola responde como o inexistente | `5_task.md`: acrescentar o caso |
| tenancy-guardian (1ª, 4) | O `alunoId` opcional de `cadernosQuerySchema` precisa da mesma conferência antes do PDF | `4_task.md`: acrescentar o caso (o PDF é da 4.0; `tasks.md` 4.0) e, se a 3.0 expõe o `alunoId`, lá também |
| conformidade-reviewer (1ª, 2) | Na 7.0, a contagem de `anuladas` entra no registro da validação como foi mostrada, com teste de que a anulada só conta como erro depois de conferida | `7_task.md`: acrescentar o caso |
| conformidade-reviewer (1ª, 3) | Teste de integração de que ler ou lançar a folha não gera correção aprovada nem nota sem o lote pendente (D33) | `5_task.md` e `6_task.md` (leitura e lançamento à mão): acrescentar o caso; a 7.0 já corrige no encerrar |
| revisor-geral (1ª, 1) | `embaralharLista` e `ordemOriginal` em `distribuicao.ts` repetem `permutar` e `identidade` de `minha-atividade/ordem-da-prova.ts` | `TODO.md`: exportar os dois mexe em arquivo de outro módulo (`minha-atividade/`), fora dos "Arquivos previstos" desta tarefa |
| revisor-geral (1ª, 2) | Duas versões podem sair com a mesma ordem (quase certo com 1 ou 2 questões e só "embaralhar questões") | `TODO.md`, dono Arquiteto: decidir entre sortear de novo ou exigir um mínimo de questões muda o desenho da §5.1, e não cabe a quem implementa |
| revisor-geral (1ª, 3) e test-engineer (1ª) | A recusa do papel vem antes da do estado em `extensao.service.ts`: o papel já encerrado responde `ENTRADA_INVALIDA`, e não `ATIVIDADE_ENCERRADA`; decidir qual vale e cobrir com um caso | `techspec.md` §4 (linha 83) diz que "no papel, a extensão de tempo e o tempo adicional respondem `ENTRADA_INVALIDA`", sem condição de estado, e `cenarios.md` c:83 só pede o recusado. Mudar a ordem contradiz o texto: fica no `TODO.md`, dono Arquiteto |
| revisor-geral (1ª, 5) | Segunda chamada de uma aplicação no papel cria uma aplicação online, e o encerrar no papel depende do `set_config` | Já tem tarefa: `tasks.md` 9.0 (segunda chamada no papel) e 7.0 (encerrar); nada a fazer aqui |
| test-engineer (1ª) | `duas aplicações, versão única, o mesmo aluno`: o vermelho vem da restrição única, e não da asserção de códigos diferentes | Recusada: o próprio revisor diz que "é vermelho legítimo"; o teste fica como está |
| tenancy-guardian, privacy-guardian, infra-guardian, conformidade-reviewer, test-engineer e revisor-geral (2ª) | `packages/core/src/auditoria/acoes.ts`, `atividade.aplicada` › `depois`: `versoes: z.number().nullable()` aceita fração, zero e acima de 4; trocar por `z.number().int().min(VERSOES_MINIMAS_DA_PROVA_NO_PAPEL).max(VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL).nullable()` e, se der, amarrar `versoes` ao `modo` (nulo na online, preenchido no papel, por `z.discriminatedUnion`) | `TODO.md`, dono Implementador da 3.0, que já toca a aplicação do papel: o valor chega do pedido já validado e só o service o grava; cada limite novo pede bloco em "Mutações" |
| infra-guardian (2ª), revisor-geral (2ª) e test-engineer (2ª) | `packages/shared/src/atividade/prova-no-papel.ts`: devolver o `.max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)` às listas de marcas de `lerFolhaRequestSchema` e `lancarRespostasRequestSchema`, como corte barato antes do `refine` (um corpo de até 1 MB percorre o zod inteiro), ou deixar escrito no comentário o motivo de ele não existir | `TODO.md`, dono Implementador da 5.0, que escreve a rota de leitura: hoje a posição de 1 a 20 e o `semPosicaoRepetida` já limitam a lista, e o limite do corpo da requisição segura o resto; sem mutação que o distinga |
| test-engineer (2ª) | `aplicar-no-papel.int.test.ts:186`: a conta `200 - (ativos - 1)` depende do tamanho do roteiro; pôr o 200 numa constante com nome | `TODO.md`: é só legibilidade do teste, e o valor está na linha de cima do mesmo caso |
| privacy-guardian (2ª) | `prova-no-papel.test.ts:78`: o nome de chave `alunosEmexcesso` com grafia irregular (`alunosEmExcesso`) | Recusada: é só o nome de uma chave de caso de teste, e não muda o que ele prova |
| revisor-geral (2ª) | Conferir que o Arquiteto decide a ordem das recusas em `extensao.service.ts` antes da 3.0 (o `TODO.md` já registra o item) | Já está no `TODO.md`, dono Arquiteto; é o Orquestrador quem leva a decisão ao Arquiteto antes da 3.0 |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 07:37:26 | 2026-11-29 07:38:23 | `privacy-guardian` | 1 | APROVADO | a79f9e4003dcf1d92 |
| 2026-11-29 07:37:29 | 2026-11-29 07:38:32 | `infra-guardian` | 1 | APROVADO | a69bfa4f467ce9c28 |
| 2026-11-29 07:37:32 | 2026-11-29 07:38:33 | `conformidade-reviewer` | 1 | APROVADO | ac3559a3068944324 |
| 2026-11-29 07:37:22 | 2026-11-29 07:38:33 | `tenancy-guardian` | 1 | APROVADO | a2e3a54c87c5e9aa0 |
| 2026-11-29 07:37:39 | 2026-11-29 07:39:38 | `revisor-geral` | 1 | APROVADO | aa3809970193280ae |
| 2026-11-29 07:37:36 | 2026-11-29 07:40:46 | `test-engineer` | 1 | REPROVADO | a2f5f4de18e92439c |
| 2026-11-29 08:35:07 | 2026-11-29 08:35:33 | `tenancy-guardian` | 2 | APROVADO | aed07b42ed3c972b8 |
| 2026-11-29 08:35:14 | 2026-11-29 08:35:41 | `privacy-guardian` | 2 | APROVADO | ae0bbfc97466e3a35 |
| 2026-11-29 08:35:21 | 2026-11-29 08:35:54 | `infra-guardian` | 2 | APROVADO | ad608bb50a35d3807 |
| 2026-11-29 08:35:28 | 2026-11-29 08:35:58 | `conformidade-reviewer` | 2 | APROVADO | ab66983f380aeb42b |
| 2026-11-29 08:35:46 | 2026-11-29 08:36:32 | `revisor-geral` | 2 | APROVADO | afe6ca23a7ef83285 |
| 2026-11-29 08:35:39 | 2026-11-29 08:36:54 | `test-engineer` | 2 | APROVADO | aa15abd5080231872 |
