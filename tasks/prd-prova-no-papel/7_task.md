# Tarefa 7.0 — Encerrar corrige cada aluno pelo gabarito da versão dele, e o lote diz como cada resposta entrou

**Funcionalidade:** prova-no-papel · **Depende de:** 6.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`, `privacy-guardian`
**Porte:** grande

## Objetivo

`POST /encerrar` na prova no papel encerra com o `set_config`, corrige pela ordem original, conta a anulada como erro e gera
o lote da prova online com a origem por aluno e as contagens no registro da validação.

## Contexto necessário

- `techspec.md` §4 (`/encerrar`, `/correcao`), §5.6, §7b, §7c (ordem das travas)
- `prd.md` RF15, RF16; caso de borda "Função de correção suspensa"
- `cenarios.md` §1 RF15, RF16, c:24 (correção), c:29 (lote), c:37 (correção), c:68, c:74, c:82 (`encerrarProva`);
  §4 "leitura, manual e desfazer × encerrar", "encerrar × leitura"
- `packages/core/src/atividade/encerramento.ts` e `encerramento.repository.ts`; `correcao-de-objetiva.ts`
- `apps/api/src/atividade/correcao/`: `lote.ts`, `correcao.service.ts`

## Subtarefas

- [x] 7.1 — O encerrar do papel: `FOR UPDATE` na aplicação, o `set_config` na transação, sem quem não tem tentativa
- [x] 7.2 — `correcao-de-objetiva`: anulada conta respondida e errada; só anuladas não é `em_branco`; fora de "mesma
  alternativa em todas"; `anuladas` por questão
- [x] 7.3 — `GET /correcao` com `origem: { leitura, conferidas, manual }` na numeração original; `loteApresentado` com
  `{ lidas, conferidas, manuais }`
- [x] 7.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/atividade/encerramento.ts`, `packages/core/src/atividade/encerramento.repository.ts` | alterados (o `encerramento.test.ts` não muda: a marca do gatilho se prova no banco, em `encerrar-no-papel.int.test.ts`) |
| `packages/core/src/atividade/correcao-de-objetiva.ts`, `packages/core/src/atividade/correcao-de-objetiva.repository.ts`, `packages/core/src/atividade/correcao-de-objetiva.test.ts`, `packages/core/src/index.ts` | alterados |
| `apps/api/src/atividade/correcao/lote.ts`, `apps/api/src/atividade/correcao/correcao.service.ts`, `apps/api/src/atividade/correcao/correcao.repository.ts`, `apps/api/src/atividade/correcao/lote.test.ts` | alterados |
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts` | alterado (o `lock` lê o `modo`; o `atividade-aplicada.service.ts` não muda: ele já chama o `encerrarProva` do `core`) |
| `packages/shared/src/atividade/correcao.ts`, `packages/shared/src/index.ts` | alterados (a origem, a anulada e as três contagens no contrato) |
| `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts` | novo |
| `apps/api/test/contracts.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `encerrarProva` do código novo | integração | encerra com o `set_config` | sem ele, o gatilho da 1.0 recusa | ``encerrar-no-papel.int.test.ts › encerra com a marca do gatilho e gera o lote só de quem tem tentativa: o aluno sem folha lida fica fora e não é corrigido como em branco`` |
| encerrar gera o lote | integração | `loteApresentado` com quem tem tentativa | um aluno sem tentativa fica fora | ``encerrar-no-papel.int.test.ts › encerra com a marca do gatilho e gera o lote só de quem tem tentativa: o aluno sem folha lida fica fora e não é corrigido como em branco`` |
| versões 1 e 2, mesma resposta lógica | integração | mesmos `acertos` e `por_habilidade` | questão **e** alternativa em posições diferentes | ``encerrar-no-papel.int.test.ts › a mesma resposta lógica em duas versões, com a questão e a alternativa em posições diferentes: as mesmas respostas, os mesmos `acertos` e o mesmo `por_habilidade``` |
| lido e manual, mesmas letras | integração | correção idêntica | — | ``encerrar-no-papel.int.test.ts › uma folha lida e outra lançada à mão, na mesma versão e com as mesmas letras: a correção é a mesma`` |
| 18 certas, 1 anulada, 1 branco | integração | 18 acertos | — | ``encerrar-no-papel.int.test.ts › 18 certas, 1 anulada e 1 em branco: 18 acertos, 1 em branco, não 2, e `anuladas` 1 na questão anulada`` |
| idem | integração | 1 em branco, não 2 | — | ``encerrar-no-papel.int.test.ts › 18 certas, 1 anulada e 1 em branco: 18 acertos, 1 em branco, não 2, e `anuladas` 1 na questão anulada`` |
| idem | integração | `anuladas` = 1 na questão | — | ``encerrar-no-papel.int.test.ts › 18 certas, 1 anulada e 1 em branco: 18 acertos, 1 em branco, não 2, e `anuladas` 1 na questão anulada`` |
| linha toda vazia | integração | o destaque "em branco" | — | ``encerrar-no-papel.int.test.ts › a linha toda vazia sai em branco sem conferência e vira o destaque "em branco"; toda anulada, não: a anulada é resposta`` |
| só anuladas | unidade | não é `em_branco` | — | ``correcao-de-objetiva.test.ts › só anuladas não é em branco: a prova sem uma letra marcada, mas toda anulada, não ganha o destaque "em branco"``; ``encerrar-no-papel.int.test.ts › a linha toda vazia sai em branco sem conferência e vira o destaque "em branco"; toda anulada, não: a anulada é resposta`` |
| anulada em "mesma alternativa em todas" | unidade | fica fora | todas iguais e uma anulada | ``correcao-de-objetiva.test.ts › a anulada fica fora de "mesma alternativa em todas": quatro letras iguais e uma anulada ainda são o padrão, e a anulada não faz de si o padrão``; ``encerrar-no-papel.int.test.ts › a anulada fora de "mesma alternativa em todas" e aberta no destaque: o padrão de erro dispara com a anulada no meio, a questão diz `anulada: true` e conta como errada, e a origem vem na abertura`` |
| `apresentado` com as três contagens | integração | `{ lidas, conferidas, manuais }` | valores diferentes entre si | ``encerrar-no-papel.int.test.ts › o registro da validação guarda as três contagens, como foram mostradas: três lidas, duas conferidas e uma lançada à mão, valores diferentes entre si, e a anulada contada``; ``lote.test.ts › as três contagens da origem não se sobrepõem, valem para cada aluno corrigido, saem com valores diferentes entre si e passam no schema estrito do contrato`` |
| origem no `GET /correcao` | integração | `conferidas` na numeração original | posições ≠ original | ``encerrar-no-papel.int.test.ts › `GET /correcao` traz a origem de cada aluno, com as conferidas na numeração original e não na posição do caderno`` |
| nenhuma soma de origem entre provas | integração | a correção de uma não traz a origem de outra | duas provas do mesmo aluno | ``encerrar-no-papel.int.test.ts › a origem é a daquela prova: o mesmo aluno em duas provas tem a origem de cada uma, e uma não traz a da outra`` |
| `GET /correcao` sem `versao`, `ordem`, `gabarito`, `explicacao` | integração | DTO | — | ``encerrar-no-papel.int.test.ts › `GET /correcao` e a abertura do destaque não trazem versão, ordem, explicação nem autor; o gabarito só vem na linha da questão`` |
| função suspensa: ler grava | integração | — | — | ``encerrar-no-papel.int.test.ts › ler e lançar gravam, encerrar encerra e não cria lote, como na online; retomada a função, encerrar de novo corrige`` |
| função suspensa: lançar grava | integração | — | — | ``encerrar-no-papel.int.test.ts › ler e lançar gravam, encerrar encerra e não cria lote, como na online; retomada a função, encerrar de novo corrige`` |
| função suspensa: encerrar não cria lote | integração | como online | — | ``encerrar-no-papel.int.test.ts › ler e lançar gravam, encerrar encerra e não cria lote, como na online; retomada a função, encerrar de novo corrige`` |
| leitura × encerrar (o encerrar segura) | integração | `404`; o lote não muda | `WriteBlockTrigger` no UPDATE da aplicação | ``encerrar-no-papel.int.test.ts › leitura × encerrar, o encerrar primeiro: a leitura espera e responde `404`; o aluno dela fica fora do lote, sem tentativa`` |
| manual × encerrar | integração | idem | idem | ``encerrar-no-papel.int.test.ts › lançamento × encerrar, o encerrar primeiro: o lançamento espera e responde `404`; o aluno dele fica fora do lote``; ``encerrar-no-papel.int.test.ts › lançamento por cima × encerrar, o encerrar primeiro: o lançamento espera e responde `404`, e a correção da aluna é a das respostas de antes`` |
| desfazer × encerrar | integração | idem | idem | ``encerrar-no-papel.int.test.ts › desfazer × encerrar, o encerrar primeiro: o desfazer espera e responde `404`; as respostas ficam e o lote as corrigiu`` |
| reimpressão × encerrar | integração | `404` | a §7c vale para toda escrita | ``encerrar-no-papel.int.test.ts › reimpressão × encerrar, o encerrar primeiro: a reimpressão espera e responde `404`, e a folha segue com o mesmo código`` |
| encerrar × leitura (a leitura segura o `FOR SHARE`) | integração | o encerrar espera; o aluno entra no lote | a leitura parada no INSERT | ``encerrar-no-papel.int.test.ts › encerrar × leitura, a leitura primeiro: o encerrar espera a trava `for update`, e o aluno da leitura entra no lote`` |
| encerrar da B, e sem vínculo | integração | `404`, os casos de hoje verdes | — | ``encerrar-no-papel.int.test.ts › a professora da escola B, a de A sem vínculo na turma, a da mesma turma em outra disciplina, a coordenação, o aluno e o id inexistente recebem o mesmo `404`; a prova continua aberta e nada é corrigido``; ``encerrar-no-papel.int.test.ts › no repository, a origem do aluno só se acha no contexto da dona: a escola trocada, o ano letivo trocado e outro aluno não acham nada`` |
| a anulada aberta no destaque | integração | `anulada: true` na questão, `alternativa` nula e errada; a origem na abertura | o padrão de erro só dispara se a anulada estiver fora | ``encerrar-no-papel.int.test.ts › a anulada fora de "mesma alternativa em todas" e aberta no destaque: o padrão de erro dispara com a anulada no meio, a questão diz `anulada: true` e conta como errada, e a origem vem na abertura`` |
| a anulada só entra conferida | integração | `400`, nada gravado, nada corrigido | — | ``encerrar-no-papel.int.test.ts › a anulada só entra conferida: a leitura com `anulada` e sem conferência é `400`, e nada é gravado nem corrigido`` |
| o aluno não lê o diagnóstico antes da aprovação (rec. da 5.0) | integração | resposta de erro sem acerto, habilidade, gabarito nem explicação | — | ``encerrar-no-papel.int.test.ts › antes de o lote ser aprovado, o aluno não alcança o diagnóstico nem a correção dele: a resposta é a de quem não tem o que ver`` |
| encerrar de novo e dois cliques | integração | `200`, um lote só, as mesmas correções | dois encerrar ao mesmo tempo | ``encerrar-no-papel.int.test.ts › encerrar de novo não corrige de novo: `200`, um lote só e as mesmas correções``; ``encerrar-no-papel.int.test.ts › dois cliques em "Encerrar" ao mesmo tempo, da mesma professora e de duas: `200` nos dois e um lote só`` |
| ninguém leu a folha | integração | encerra, sem lote e sem correção | — | ``encerrar-no-papel.int.test.ts › ninguém leu a folha: encerra, e o lote não nasce (quem nunca abriu não tem correção)`` |
| ler e lançar não geram correção | integração | a correção só nasce no encerrar, pendente | — | ``encerrar-no-papel.int.test.ts › ler e lançar não geram correção nem lote: a correção só nasce no encerrar, e pendente (D33)`` |
| a origem no repository, no contexto errado | integração | escola trocada, ano trocado e outro aluno não acham nada; a resposta online não tem origem | o aluno só de uma prova | ``encerrar-no-papel.int.test.ts › no repository, a origem do aluno só se acha no contexto da dona: a escola trocada, o ano letivo trocado e outro aluno não acham nada``; ``encerrar-no-papel.int.test.ts › a prova online não traz origem: nem por aluno nem no registro`` |

## Como testar

- Lote: `apps/api/src/atividade/correcao/correcao.int.test.ts › traz o lote com o resumo, a distribuição…`
- Suspensa: `e2e/professor-aplicacao.spec.ts › com a correção suspensa pela escola…` (a regra; aqui em integração)
- Destaques: `packages/core/src/atividade/correcao-de-objetiva.test.ts`
- `encerrarAtividade` e `aprovarOLote` (`apps/api/test/atividade.fixture.ts`)
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts`
- Armadilha: o `EXPLAIN` de `semana-itens.int.test.ts` e do encerrar segue verde (autoconferência 5)

## Autoconferência

As doze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas antes de codar e conferidas no fim. O plano: a anulada entra no mapa de respostas como o valor `ANULADA` (assim ela é "respondida", fora do branco, e nunca igual ao gabarito, que é o erro), e só `mesmaAlternativaEmTodas` a filtra; o `encerrarProva` do `core` põe a marca do gatilho (`set_config`) quando a aplicação é `papel_foto`, e o `lock` da aplicação (`FOR UPDATE`) passa a ler o `modo`; o lote lê a origem de cada aluno só quando a aplicação é do papel; o registro da validação ganha `origemDasRespostas`, e a leitura do lote e a abertura do destaque ganham a `origem` por aluno.

1. **Mutação de cada cláusula:** um bloco por linha nova do `--faltando` (zerado), mais os que ele não vê: o `.for('update')` do `lock` (caso `encerrar × leitura`, com o padrão da espera no começo do `select`, porque o `pg_stat_activity` corta a consulta em 1 kB e o `for update` fica no fim), o `set_config`, o `modo` no `select` do `lock` e na consulta do lote, e um bloco por termo do `where` da `origemPorAluno` (escola, ano, aplicação, `isNotNull(origem)` e aluno), mais o `where` inteiro.
2. **Texto na tela:** a tarefa não tem tela; nada a procurar em `e2e/`.
3. **O que distingue está no teste:** duas versões de ordens diferentes (questão e alternativa em posições diferentes) com a resposta lógica escrita por extenso; seis alunos com origens diferentes entre si, para as três contagens saírem com valores diferentes (3, 2 e 1); duas provas do mesmo aluno, para a origem não somar entre provas; a prova de 20 questões, com a anulada e o branco na mesma linha; o padrão de erro só dispara se a anulada ficar fora (a anulada no meio de dezenove letras iguais).
4. **Checagem anterior que responde antes:** o alcance da aplicação e a guarda da matriz respondem antes de tudo (`404`): os casos de isolamento têm a aplicação aberta e a folha lida, e o controle final prova que quem tem o vínculo encerra. A corrida em que o encerrar vai primeiro prende o `UPDATE` com o `WriteBlockTrigger` e confere a espera `for share` da escrita; a em que a leitura vai primeiro espera o `select` do `lock` (um `select` só espera com o `for update`).
5. **A asserção olha o resultado:** as respostas, as correções e o lote saem do banco por SQL, o lote e o destaque aberto, da rota; a marca do gatilho se prova pelo `UPDATE` direto recusado e pelo encerrar que passa; a `anulada` se prova na questão aberta, com o objeto inteiro (`toEqual`), e o registro gravado, relido do banco e igual ao que a professora viu. O `EXPLAIN` do encerrar e o da semana seguem verdes (`semana-itens.int.test.ts` roda no portão da esteira; esta tarefa não acrescenta consulta ao caminho quente da semana).
6. **Guarda nova:** nenhuma. O `contracts.test.ts` ganhou o caso da 7.0 (a origem só na `correcao` e no destaque, as três contagens sem id, nenhuma versão, ordem, explicação nem autor, e o gabarito só na linha da questão).
7. **Comentário que afirma o que o código não faz:** conferi os docblocks de `ANULADA`, `origemPorAluno`, `autorizarEncerramentoDoPapel`, `origemDasRespostas` e do schema `origemDasRespostas` contra o código; o do schema diz que `conferidas` é a letra escolhida na tela, e não a abertura do recorte (a pendência da 1.0 no `TODO.md`).
8. **A divergência registrada:** quatro, na tabela abaixo, cada uma com a linha na `techspec.md` e no `cenarios.md`. Nenhuma baixa critério de aceite.
9. **Peça que já existe:** o miolo é o `encerrarProva` do `core`, que a rotina das vencidas já usa; o lote é o `correcao.service`/`lote.ts` da online, sem cópia; as travas, o `FolhasRepository` e o `WriteBlockTrigger` já existiam. A única peça nova é a `origemPorAluno`, ao lado da `respostasPorAluno`.
10. **Corrida:** cada direção é um caso (leitura, lançamento, lançamento por cima, desfazer e reimpressão com o encerrar primeiro; o encerrar com a leitura primeiro), mais o clique duplo em "Encerrar" com `Promise.all`, que só fecha pelo efeito (um lote, uma correção por aluno).
11. **Isolamento:** a professora de B, a de A sem vínculo, a de Física na mesma turma, a coordenação, o aluno e o id inexistente recebem o mesmo `404` e a prova segue aberta; o repository tem o seu, com a escola trocada, o ano trocado e outro aluno. Tirar o `escolaId`, o `anoLetivoId`, a aplicação ou o aluno do `where` da `origemPorAluno` deixa um caso vermelho (os blocos).
12. **Guardiões:** `tenancy-guardian` (o `where` da `origemPorAluno`, a trava da aplicação, o `404` igual); `conformidade-reviewer` (a IA não participa; a anulada e o branco só entram por pessoa, a validação leva as três contagens, `conferidas` não diz que o professor viu o recorte; D56); `infra-guardian` (a ordem das travas, a correção na mesma transação do encerrar, nenhuma consulta nova por aluno: `origemPorAluno` é uma consulta por lote). O `achados/indice.md` não tem rodada anterior que toque o encerrar do papel.

## Fora do escopo desta tarefa

A tela do lote e "Encerrar e corrigir" (17.0); segunda chamada (9.0); o aluno (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| `anuladas` por questão só aparece na linha que tem anulada | O lote online e o registro gravado antes da F6b continuam byte a byte como eram (os casos de hoje comparam `toEqual` exato em `porQuestao`); `anuladas: 0` em toda questão os quebraria e não diz nada | `techspec.md` §4 (`GET /correcao`) e `cenarios.md` §1, primeira linha RF16 nova |
| A origem por aluno e as três contagens: `leitura` é "tem resposta lida", `manual` é "tem resposta lançada à mão"; as contagens não se sobrepõem (manual, depois conferida, depois lida) e somam os corrigidos | A Tech Spec diz só `{ lidas, conferidas, manuais }`; sem a partição, o aluno com letra conferida e lançada à mão contaria duas vezes, e a soma não fecharia com os corrigidos | `techspec.md` §4 e §5, passo 6; `cenarios.md` §1, mesma linha |
| A abertura do destaque devolve `anulada: true` na questão anulada (`alternativa` nula, `correta: false`) e a origem do aluno | A Tech Spec só trata o `GET /correcao`; sem o campo, a anulada apareceria como "em branco" quando a professora abre o destaque, e a abertura é parte do que ela vê antes de aprovar | `techspec.md` §4 (linha da abertura do destaque); `cenarios.md` §1, segunda linha RF16 nova |
| "`GET /correcao` sem `gabarito`": vale para o gabarito **do aluno** | O gabarito de cada questão já está no resumo por questão e na abertura do destaque da prova online (`resumo.porQuestao[].gabarito`), é o que a professora vê e o que a validação grava; tirá-lo muda a prova online. O que não sai é versão, ordem, explicação e autor | `techspec.md` §4, a frase "Nenhuma resposta ao professor traz…"; `cenarios.md` §1, a linha do contrato (§4: `GET /correcao` e a abertura do destaque) |

## Mutações

--faltando: 0 linhas (34 blocos, 0 motivos)

Cada bloco sai de `correcao.service.ts`, `lote.ts`, `correcao-de-objetiva.ts`, do repository do `core`, do `encerramento` ou do `lock` da aplicação, e roda o caso que o nome diz (integração, na API e no banco de teste, ou a unidade de `lote.test.ts` e de `correcao-de-objetiva.test.ts`). O `.for('update')` do `lock` não aparece no `--faltando` e tem o bloco à mão. O `where` da `origemPorAluno` tem um bloco por termo (escola, ano, aplicação, `isNotNull(origem)` e aluno) e um que tira todos de uma vez. O `?? 0` de `porAlternativa[questao.gabarito]` (`lote.ts`) é a guarda do índice (`noUncheckedIndexedAccess`) e só valeria com o gabarito fora das quatro alternativas, que o schema da atividade não aceita: o bloco da linha inteira troca o `anuladas > 0` que a mesma linha traz, e o `??` não tem bloco próprio.

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/correcao.int.test.ts › traz o lote com o resumo, a distribuição, o acerto por habilidade e por questão, os destaques e as outras correções, sem nota em campo nenhum
-...(comSaidas ? { saidasDaAba: lida.saidasDaAba } : {}),
+...{ saidasDaAba: lida.saidasDaAba },
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › `GET /correcao` traz a origem de cada aluno, com as conferidas na numeração original e não na posição do caderno
-...(origem === undefined ? {} : { origem }),
+...{},
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › a prova online não traz origem: nem por aluno nem no registro
-...(origem === undefined ? {} : { origem }),
+...(origem === undefined ? { origem: { leitura: false, conferidas: [], manual: false } } : { origem }),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/correcao.int.test.ts › traz o lote com o resumo, a distribuição, o acerto por habilidade e por questão, os destaques e as outras correções, sem nota em campo nenhum
-abertoEm: lida.destaqueAbertoEm?.toISOString() ?? null,
+abertoEm: lida.destaqueAbertoEm?.toISOString() ?? '',
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › a anulada fora de "mesma alternativa em todas" e aberta no destaque: o padrão de erro dispara com a anulada no meio, a questão diz `anulada: true` e conta como errada, e a origem vem na abertura
-if (marcada === ANULADA) return { questao: indice + 1, alternativa: null, gabarito: questao.gabarito, correta: false, anulada: true as const }
+if (marcada === ANULADA) return { questao: indice + 1, alternativa: null, gabarito: questao.gabarito, correta: false }
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/correcao.int.test.ts › registra quem abriu e quando, uma vez só, com auditoria, e devolve as respostas do aluno com o gabarito; abrir de novo devolve o mesmo
-const alternativa = marcada ?? null
+const alternativa = marcada ?? 0
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › a prova online não traz origem: nem por aluno nem no registro
falha: origemDasRespostas).toBeUndefined()
-const origens = lote.modo === 'papel_foto' ? await objetivas.origemPorAluno(lote.atividadeAplicadaId) : undefined
+const origens = await objetivas.origemPorAluno(lote.atividadeAplicadaId)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › `GET /correcao` traz a origem de cada aluno, com as conferidas na numeração original e não na posição do caderno
-const origens = lote.modo === 'papel_foto' ? await objetivas.origemPorAluno(lote.atividadeAplicadaId) : undefined
+const origens = undefined as Map<string, OrigemDaCorrecao> | undefined
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › a prova online não traz origem: nem por aluno nem no registro
falha: origemDasRespostas).toBeUndefined()
-apresentado: loteApresentado({ questoes, alunosDaTurma: lote.alunosDaTurma, correcoes: doLote, respostas, saidaDaAbaMostrada: lote.avaliativa, ...(origens === undefined ? {} : { origens }) }),
+apresentado: loteApresentado({ questoes, alunosDaTurma: lote.alunosDaTurma, correcoes: doLote, respostas, saidaDaAbaMostrada: lote.avaliativa, ...(origens === undefined ? { origens: new Map<string, OrigemDaCorrecao>() } : { origens }) }),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › a anulada fora de "mesma alternativa em todas" e aberta no destaque: o padrão de erro dispara com a anulada no meio, a questão diz `anulada: true` e conta como errada, e a origem vem na abertura
-const origens = lote.modo === 'papel_foto' ? await objetivas.origemPorAluno(lote.atividadeAplicadaId, alunoId) : undefined
+const origens = undefined as Map<string, OrigemDaCorrecao> | undefined
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › 18 certas, 1 anulada e 1 em branco: 18 acertos, 1 em branco, não 2, e `anuladas` 1 na questão anulada
-else if (marcada === ANULADA) anuladas += 1
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › por questão: quantos marcaram cada alternativa, quantos acertaram e quantos deixaram em branco
-return { numero: indice + 1, habilidade: questao.habilidade, gabarito: questao.gabarito, acertos: porAlternativa[questao.gabarito] ?? 0, porAlternativa, emBranco, ...(anuladas > 0 ? { anuladas } : {}) }
+return { numero: indice + 1, habilidade: questao.habilidade, gabarito: questao.gabarito, acertos: porAlternativa[questao.gabarito] ?? 0, porAlternativa, emBranco, ...{ anuladas } }
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › o aluno corrigido sem origem não entra em contagem nenhuma
-if (origem === undefined) continue
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › a conferida na questão que o aluno também lançou à mão conta uma vez só, como lançada à mão
-if (origem.manual) contagens.manuais += 1
+if (origem.manual && origem.conferidas.length === 0) contagens.manuais += 1
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › as três contagens da origem não se sobrepõem, valem para cada aluno corrigido, saem com valores diferentes entre si e passam no schema estrito do contrato
-else if (origem.conferidas.length > 0) contagens.conferidas += 1
+else if (origem.leitura) contagens.conferidas += 1
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › o lote online não leva a origem, e o que a validação anterior à F6b gravou, sem ela, continua válido; a marca muda quando a contagem muda
-...(dados.origens === undefined ? {} : { origemDasRespostas: origemDasRespostas(dados.correcoes, dados.origens) }),
+...{ origemDasRespostas: origemDasRespostas(dados.correcoes, dados.origens ?? new Map()) },
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.ts
teste: packages/core/src/atividade/correcao-de-objetiva.test.ts › a anulada fica fora de "mesma alternativa em todas": quatro letras iguais e uma anulada ainda são o padrão, e a anulada não faz de si o padrão
-return typeof resposta === 'number' ? [resposta] : []
+return [resposta as number]
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › 18 certas, 1 anulada e 1 em branco: 18 acertos, 1 em branco, não 2, e `anuladas` 1 na questão anulada
-if (resposta.anulada) porAluno.get(resposta.alunoId)?.set(resposta.questao, ANULADA)
+if (resposta.anulada) porAluno.get(resposta.alunoId)?.delete(resposta.questao)
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › 18 certas, 1 anulada e 1 em branco: 18 acertos, 1 em branco, não 2, e `anuladas` 1 na questão anulada
-else if (resposta.alternativa !== null) porAluno.get(resposta.alunoId)?.set(resposta.questao, resposta.alternativa)
+else porAluno.get(resposta.alunoId)?.set(resposta.questao, resposta.alternativa as number)
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › no repository, a origem do aluno só se acha no contexto da dona: a escola trocada, o ano letivo trocado e outro aluno não acham nada
falha: (await origem(b.escolaId, a.anoLetivoId)).size).toBe(0)
 and(
-eq(respostaAtividade.escolaId, requireEscolaId()),
 eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › no repository, a origem do aluno só se acha no contexto da dona: a escola trocada, o ano letivo trocado e outro aluno não acham nada
falha: (await origem(a.escolaId, randomUUID())).size).toBe(0)
 eq(respostaAtividade.escolaId, requireEscolaId()),
-eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()),
 eq(respostaAtividade.atividadeAplicadaId, atividadeAplicadaId),
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › a origem é a daquela prova: o mesmo aluno em duas provas tem a origem de cada uma, e uma não traz a da outra
 eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()),
-eq(respostaAtividade.atividadeAplicadaId, atividadeAplicadaId),
 isNotNull(respostaAtividade.origem),
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › a prova online não traz origem: nem por aluno nem no registro
falha: origemPorAluno(id)))]).toEqual([])
 eq(respostaAtividade.atividadeAplicadaId, atividadeAplicadaId),
-isNotNull(respostaAtividade.origem),
 alunoId === undefined ? undefined : eq(respostaAtividade.alunoId, alunoId),
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › no repository, a origem do aluno só se acha no contexto da dona: a escola trocada, o ano letivo trocado e outro aluno não acham nada
falha: (await origem(a.escolaId, a.anoLetivoId, bia.usuarioId)).size).toBe(0)
 isNotNull(respostaAtividade.origem),
-alunoId === undefined ? undefined : eq(respostaAtividade.alunoId, alunoId),
 ),
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › `GET /correcao` traz a origem de cada aluno, com as conferidas na numeração original e não na posição do caderno
-const origemDoAluno = porAluno.get(aluno) ?? { leitura: false, conferidas: [], manual: false }
+const origemDoAluno = porAluno.get(aluno) ?? { leitura: true, conferidas: [], manual: false }
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › `GET /correcao` traz a origem de cada aluno, com as conferidas na numeração original e não na posição do caderno
-if (origem === 'manual') origemDoAluno.manual = true
+if (origem === 'conferida') origemDoAluno.manual = true
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › `GET /correcao` traz a origem de cada aluno, com as conferidas na numeração original e não na posição do caderno
-if (origem === 'conferida') origemDoAluno.conferidas.push(questao)
+if (origem !== 'manual') origemDoAluno.conferidas.push(questao)
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › encerra com a marca do gatilho e gera o lote só de quem tem tentativa: o aluno sem folha lida fica fora e não é corrigido como em branco
-if (aplicacao.modo === 'papel_foto') await encerramentos.autorizarEncerramentoDoPapel()
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › encerra com a marca do gatilho e gera o lote só de quem tem tentativa: o aluno sem folha lida fica fora e não é corrigido como em branco
-await this.tx.execute(sql`select set_config('educa.encerra_papel', 'sim', true)`)
+await this.tx.execute(sql`select set_config('educa.encerra_papel', 'nao', true)`)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › encerra com a marca do gatilho e gera o lote só de quem tem tentativa: o aluno sem folha lida fica fora e não é corrigido como em branco
-.select({ id: atividadeAplicada.id, turmaId: atividadeAplicada.turmaId, estado: atividadeAplicada.estado, disciplinaId: artefato.disciplinaId, conteudo: artefato.conteudo, modo: atividadeAplicada.modo })
+.select({ id: atividadeAplicada.id, turmaId: atividadeAplicada.turmaId, estado: atividadeAplicada.estado, disciplinaId: artefato.disciplinaId, conteudo: artefato.conteudo })
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › encerrar × leitura, a leitura primeiro: o encerrar espera a trava `for update`, e o aluno da leitura entra no lote
 .innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId)))
 .where(and(this.#noAlcance(), eq(atividadeAplicada.id, id)))
-.for('update', { of: atividadeAplicada })
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › `GET /correcao` traz a origem de cada aluno, com as conferidas na numeração original e não na posição do caderno
-modo: atividadeAplicada.modo,
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › no repository, a origem do aluno só se acha no contexto da dona: a escola trocada, o ano letivo trocado e outro aluno não acham nada
falha: (await origem(b.escolaId, a.anoLetivoId)).size).toBe(0)
-.where(
-and(
-eq(respostaAtividade.escolaId, requireEscolaId()),
-eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()),
-eq(respostaAtividade.atividadeAplicadaId, atividadeAplicadaId),
-isNotNull(respostaAtividade.origem),
-alunoId === undefined ? undefined : eq(respostaAtividade.alunoId, alunoId),
-),
-)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › a anulada fora de "mesma alternativa em todas" e aberta no destaque: o padrão de erro dispara com a anulada no meio, a questão diz `anulada: true` e conta como errada, e a origem vem na abertura
-const respostas = (await objetivas.respostasPorAluno(lote.atividadeAplicadaId, alunoId)).get(alunoId) ?? new Map<number, RespostaDaQuestao>()
+const respostas = new Map<number, RespostaDaQuestao>()
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | Gravar o id da aplicação na marca `educa.encerra_papel` e fazer o gatilho conferir esse id | Muda o gatilho da migration 0070 e o contrato da marca. Hoje só uma aplicação é encerrada por transação e a rotina das vencidas não pega prova no papel. `TODO.md` (o Implementador acrescenta a linha), para a tarefa que um dia encerrar mais de uma prova na mesma transação |
| privacy-guardian (1ª) | O texto da 17.0 repetir que `conferidas` não prova que o professor abriu o recorte | Já está na 17.0: `17_task.md`, "O que a 7.0 deixou no contrato" (`conferidas` são as questões que o professor resolveu na tela; o texto não pode dizer que ele abriu a foto, D56 e AIA 1.10). O frontend-reviewer da 17.0 confere o texto |
| privacy-guardian (1ª) | `origemPorAluno` filtra pelo ano em curso: lote do ano anterior aberto depois da virada sairia sem origem | Falha fechada, nada vaza. `TODO.md` (o Implementador acrescenta a linha), para a virada do ano letivo |
| infra-guardian (1ª) | Uma leitura só: `origem` no `select` de `respostasPorAluno`, em vez de duas consultas sobre as mesmas linhas | Muda o formato de retorno de `respostasPorAluno` (contrato do `core` usado também pela prova online). Uma consulta por lote, no mesmo índice, não pesa. `TODO.md` (o Implementador acrescenta a linha) |
| revisor-geral (1ª) e test-engineer (1ª) | `requireEscolaId()` em `autorizarEncerramentoDoPapel` só como guarda (sem bloco de mutação) | Recusada: a guarda é a trava de contexto da regra 10 (a marca só se põe no contexto de uma escola) e o comentário de uma linha acima dela diz por quê; tirá-la muda comportamento do `core`, e não é regra de negócio que peça bloco |
| test-engineer (1ª) | Aluno que saiu da turma depois de ter a folha lida e antes do encerrar: entra no lote? | Decisão de spec, fora do PRD e da Tech Spec desta tarefa. `TODO.md` (o Implementador acrescenta a linha), para o Arquiteto decidir |
| revisor-geral (2ª) | `correcao-de-objetiva.repository.ts:82`: o docblock de `origemPorAluno` ficou com um período longo demais; a parte "a aplicação ser da turma de quem pede é conferida por quem chama" leria melhor numa linha própria | `TODO.md`, para quem tocar o `correcao-de-objetiva.repository.ts` de novo; só a forma de um comentário |
| test-engineer (2ª) | `encerrar-no-papel.int.test.ts:446`: o comentário diz que na abertura do destaque "a anulada não é em branco", mas o destaque aberto agora é o do Davi, sem anulada; a anulada aberta já está no caso das linhas 455-469 | `TODO.md`, para quem tocar o `encerrar-no-papel.int.test.ts` de novo; só um comentário |
| test-engineer (2ª) | `encerrar-no-papel.int.test.ts:447`: o `toEqual` exato dos destaques depende de nenhum caso anterior aprovar um lote em que Ana ou Bia acertem muito (`fora_do_historico`, distância 0,4); um comentário de uma linha avisaria | `TODO.md`, junto da anterior |
| conformidade-reviewer (2ª) | `correcao.service.ts:46`: sai o comentário que dizia que `origem` vale só na prova no papel; quem chega ao spread condicional já não vê por que ele existe | Recusada: o comentário saiu por ordem da 1ª rodada (revisor-geral: repetia o docblock do schema `origem`, "um dos dois basta"), e o docblock ficou. Os dois pedidos se contradizem; vale o que já foi aplicado |
| tenancy-guardian, infra-guardian, privacy-guardian (2ª) | Nenhuma nova | As abertas da 1ª rodada já estão no `TODO.md` (marca do gatilho com o id da aplicação; uma leitura só em `respostasPorAluno`; virada do ano letivo) e no `17_task.md` (texto da anulada, carga do encerrar) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 23:36:59 | 2026-11-29 23:37:39 | `tenancy-guardian` | 1 | APROVADO | aa3b15776cbce4d71 |
| 2026-11-29 23:37:02 | 2026-11-29 23:38:11 | `conformidade-reviewer` | 1 | APROVADO | ad33bd7ccfd771c5c |
| 2026-11-29 23:37:07 | 2026-11-29 23:38:19 | `privacy-guardian` | 1 | APROVADO | a47ee6deb5ba930d7 |
| 2026-11-29 23:37:13 | 2026-11-29 23:38:22 | `revisor-geral` | 1 | REPROVADO | ab488603dd422f327 |
| 2026-11-29 23:37:05 | 2026-11-29 23:38:32 | `infra-guardian` | 1 | APROVADO | ac1367f682efc613b |
| 2026-11-29 23:37:10 | 2026-11-29 23:39:22 | `test-engineer` | 1 | REPROVADO | a29a386844cb43ee7 |
| 2026-11-30 00:17:40 | 2026-11-30 00:18:02 | `tenancy-guardian` | 2 | APROVADO | aa7a0668100bf2a99 |
| 2026-11-30 00:17:45 | 2026-11-30 00:18:08 | `conformidade-reviewer` | 2 | APROVADO | a27eb224056624dac |
| 2026-11-30 00:17:50 | 2026-11-30 00:18:08 | `infra-guardian` | 2 | APROVADO | ab9f17d037d7ef710 |
| 2026-11-30 00:17:56 | 2026-11-30 00:18:25 | `privacy-guardian` | 2 | APROVADO | a3f1e20a759b5e1a4 |
| 2026-11-30 00:18:11 | 2026-11-30 00:18:32 | `revisor-geral` | 2 | APROVADO | a77906e52b9a715ab |
| 2026-11-30 00:18:03 | 2026-11-30 00:20:15 | `test-engineer` | 2 | APROVADO | a33ba033ad05b7929 |
