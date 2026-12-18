# Tech Spec — Discursiva e redação (F6c)

**PRD:** `tasks/prd-discursiva-e-redacao/prd.md` (RF1, RF2, RF3a, RF4, RF7 a RF17; o resto é da F6f)
**Status:** implementada em 12/12/2026 (revisada, aprovada na rodada 5) · **Teto:** 2.600 palavras (Joaquim, 05/12/2026: as correções da rodada 1 da revisão, exigidas por escrito pelos revisores)

Decidido pelo Joaquim (05/12/2026): o corte em F6c e F6f; a volta do código sem pouso separado, com runbook.

## 1. Resumo da abordagem

A discursiva entra num campo novo do conteúdo (`discursivas`), **ao lado** de `questoes`: os leitores do gabarito seguem
lendo uma lista só objetiva. Resposta e correção da discursiva moram em duas tabelas novas, presas à
aplicação e não ao lote; `resposta_atividade` e `correcao` seguem sem texto (guarda da D55). Nenhum código de IA alcança as
tabelas novas (guarda e teste de ponta a ponta). O sistema só organiza; o lote é o da objetiva, e aprovar exige as
discursivas corrigidas.

## 2. Módulos afetados

| Módulo | O quê |
|---|---|
| `packages/shared` (`assistente/conteudo.ts`, `atividade/`, `errors/messages.ts`) | contratos da §3 e da §4; `questoes` com `min(0)`; frases dos erros novos |
| `packages/core` (schema, `0075`, `atividade/encerramento.ts`, `correcao-de-objetiva.ts`) | §3; `total = 0`; em branco com discursiva |
| `apps/api/src/artefato/` | escrever à mão; trava; adaptação, PDF e conferência com discursivas |
| `apps/api/src/entrega/entrega.service.ts` | a rejeição do lote trava e apaga as pendentes (§5.6) |
| `apps/api/src/atividade/discursiva/` (novo), `minha-atividade/`, `atividade-aplicada/`, `correcao/` | resposta, correção, reabertura; prova, aplicar, aprovação, resultado |
| `apps/api/src/tutor/turno.command.ts` | número de discursiva não é questão para o Tutor |
| titular, `classificacao.ts`, `tools/guardas/discursiva-fora-da-ia.ts` (novo) | §7 e §7b |
| `infra/k6/prova-online.js`, `infra/grafana/alertas/prova-put-p95.yaml`, `docs/runbook.md` | §7c |
| `apps/web` (professor: Criados, Artefato, Aplicar, Aprovar, Corrigir; aluno: Atividade, ProvaEmFoco, ComoEstouIndo; `api/espelho-da-fila.ts`) | §9 |

## 3. Modelo de dados

**Conteúdo (`artefato.conteudo`, `tipo` continua `atividade_objetiva`, §11).**

```
discursivas?  [1..20]  { formato 'discursiva' | 'redacao', enunciado ≤1200 (o tema, na redação ≤600),
                         genero? ≤80, textoMotivador? ≤3000 (só redação), habilidade nullable,
                         limiteDeCaracteres (100..1500; redação 500..5000), rubrica }
rubrica       { criterios [1..6] { nome ≤80, niveis [2..6] { nome ≤40, descricao ≤400 } } }
```

`questoes` aceita 0 itens; o total vai de 1 a 20, conferido também na rota das discursivas; a `redacao` vem sozinha. O
número é `questoes.length + índice + 1`, e "embaralhar questões" embaralha só as objetivas. Os níveis valem na ordem escrita.
A habilidade aparece ao lado do enunciado e não entra em conta nenhuma (PRD §6).

Na redação o `genero` é obrigatório (RF2: a redação tem tema e gênero); na discursiva comum é opcional (divergência da 2.0, 05/12).

O texto do aluno e a devolutiva se contam por **pontos de código** (`countCaracteres`, o que o `char_length` do banco conta): um emoji conta 1, e o acento escrito à parte ("e" seguido do combinante) conta 2, porque o texto não é
normalizado; a API (5.0) e o web (12.0) contam pela mesma função. Os tetos do que o professor escreve no conteúdo (enunciado, gênero, texto motivador, rubrica) são os do contrato como nos demais textos do artefato, por unidade
UTF-16 (`.length`): o emoji conta 2, para o lado seguro, e não há coluna no banco que os conte.

**Tabelas novas** (`id` `uuidv7()`; FK composta para `tentativa_atividade`, `on delete cascade`, como `resposta_atividade`):

```
resposta_discursiva   escolaId*, anoLetivoId*, atividadeAplicadaId*, alunoId*, numero smallint (1..20),
                      texto text (check char_length ≤ 5000), sequencia bigint, respondidaEm
                      unique (escola, ano, aplicação, aluno, numero)
correcao_discursiva   escolaId*, anoLetivoId*, atividadeAplicadaId*, alunoId*, numero, versao smallint,
                      niveis smallint[] null (um índice por critério; nulo = em branco),
                      devolutiva text null (≤ 3000), cega boolean, corrigidaPor uuid NOT NULL (sem FK, como
                      destaque_aberto_por), corrigidaEm, aprovadaEm null, validacaoId null
                      FK (escola, validacao, aplicação) → validacao_do_lote (escola, id, aplicação), com o
                      índice único novo nela
                      unique (escola, aplicação, aluno, numero, versao)
                      unique parcial (escola, aplicação, aluno, numero) where aprovada_em is null
atividade_aplicada    + mostrar_rubrica, + correcao_cega (boolean not null default true),
                      + semente_da_cega uuid: `ADD` sem default e, em comando à parte, `SET DEFAULT gen_random_uuid()`
                      (não reescreve; o insert antigo herda); `UPDATE` preenche as antigas; check not null `NOT VALID`
                      e `VALIDATE`; nunca sai da API
correcao              check de contagem aceita total = 0 (NOT VALID e depois VALIDATE)
```

`cega` grava `correcao_cega` da aplicação **e** o nome ainda não revelado, no momento de salvar. Gatilhos:
`correcao_discursiva_corrigida_por_da_equipe` (como `correcao_destaque_aberto_por_da_equipe`);
`correcao_discursiva_aprovada_imutavel` (`update` e `delete`; o `delete` passa sem a tentativa, a cascata do expurgo e da
eliminação); `validacao_do_lote_discursivas_corrigidas` (toda resposta não vazia do lote
corrigida). Leem por `escola_id` e id, como os da `0023`. Migration `0075`, aditiva. No gatilho da validação, "do lote" é o
aluno com `correcao` naquela entrega, e vazia é a resposta sem nenhum caractere além de espaço, tabulação e quebra de linha
(`texto ~ '\S'`): o que o serviço tratar como em branco (§5.5) não pode ser mais largo que isso (1.0, 05/12). Como a versão aprovada aponta
para a validação e não se apaga, a validação não sai antes da tentativa: a limpeza de teste (`sessao.fixture.ts`) a apaga depois dela. `respostaDiscursiva` e `correcaoDiscursiva`
entram em `tools/guardas/tabelas-do-nucleo.mjs`.

## 4. API

| Método | Rota | Papel | Entrada | Saída |
|---|---|---|---|---|
| POST | `/v1/artefatos/a-mao` | professor | `chaveEnvio`, turma, disciplina, título, `discursivas` | o artefato; a chave repetida pela mesma pessoa responde o já gravado, e a de outra, o 404 do inexistente |
| PUT | `/v1/artefatos/:id/discursivas` | professor | a lista inteira de `discursivas` | o artefato; `CONFLITO` se aplicado ou adaptado |
| POST | `/v1/atividades-aplicadas` (existe) | professor | + `mostrarRubrica`, `correcaoCega` (padrão: os dois ligados) | como hoje |
| GET | `/v1/atividades-aplicadas/:id/prova` (existe) | aluno | — | + `discursivas` (sem rubrica se `mostrarRubrica` falso) e o texto salvo |
| PUT | `/v1/atividades-aplicadas/:id/discursivas/:numero` | aluno | `texto`, `sequencia` | `{ sequencia }`; `TEXTO_ACIMA_DO_LIMITE`, `TEMPO_ESGOTADO`, `ATIVIDADE_ENCERRADA` |
| GET | `/v1/atividades-aplicadas/:id/discursivas/:numero/respostas` | professor | — | `{ cega, revelada, questao, respostas[{ ref, ordem, texto, emBranco, correcao?, aluno? }] }` |
| PUT | `/v1/atividades-aplicadas/:id/discursivas/:numero/respostas/:ref` | professor | `niveis`, `devolutiva`, `reabrir?` | a correção, sem aluno se cega; `NIVEL_INVALIDO`, `CONFLITO` |
| POST | `/v1/entregas/:id/aprovar-lote` (existe) | professor | como hoje | + `DISCURSIVAS_PENDENTES` |
| GET | `/v1/atividades-aplicadas/:id/meu-diagnostico` (existe) | aluno | — | + `discursivas` da última versão aprovada |

As duas rotas de escrita do professor (`a-mao` e `:id/discursivas`) leem corpo de até 1 MB, como a planilha: as demais rotas fora dela param em 100 KB, e 20 discursivas com a rubrica no teto da §3 passam disso
(divergência da 2.0, 05/12). A `chaveEnvio` do `a-mao` (UUID que a tela sorteia a cada artefato novo) é gravada em
`artefato.chave_envio`, coluna anulável da migration `0076`, só de expansão, com índice único parcial `(escola_id, chave_envio) where chave_envio is not null`; o insert é `on conflict do nothing`, e o clique duplo grava um artefato
(regra 80, item 7; ordem da revisão da 2.0). O artefato responde `escritoAMao`: verdadeiro no gravado sem execução e na versão adaptada de um assim; é o que a tela e o PDF leem (§7b(d)).

`ref` = `md5(semente_da_cega || aluno_id)`: estável e opaco; a ordem é a dele, e `ordem` ("7") é só da tela. O `PUT` acha o aluno recalculando o `ref` sob a trava da aplicação: tentativa apagada no meio dá 404. As rotas do
professor só respondem com a aplicação **encerrada**; antes, o 404 de id inexistente (regra 70, item 7). `aluno` só vem sem
cega ou `revelada` (toda resposta não vazia do lote corrigida). `numero` fora das discursivas: 404. O `GET` traz a turma
inteira. `GET :id/correcao` ganha `discursivasPendentes` por número, numa consulta agregada.
Como a 7.0 fechou as duas rotas (divergência da 7.0, 06/12): `revelada` é **por lote**, e não por questão (nenhuma resposta escrita da aplicação, em nenhuma discursiva, sem correção em qualquer versão); a aplicação cega em que ninguém escreveu nasce revelada, por vacuidade, e o nome vem ao lado das respostas em branco, e o `cega` que o `PUT` grava é
`correcaoCega` e o lote ainda ter resposta sem correção; a `ref` malformada tem um pipe que responde o mesmo 404 de quem não acha ninguém; a devolutiva acima do teto do formato (1.500 na discursiva, 3.000 na redação) é `ENTRADA_INVALIDA`, e o
`CONFLITO` depois da aprovação é o de existir o registro da validação do lote (`validacao_do_lote`), que nunca se apaga; as duas rotas respondem `Cache-Control: no-store`.

A questão que a tela Corrigir mostra vem no próprio `GET …/respostas` (divergência da 13.0, 06/12): `questao = { formato, enunciado, genero?, textoMotivador?, limiteDeCaracteres, rubrica }`, lida do `conteudo` da aplicação que o `read` já carrega para achar o `numero` (nenhuma consulta nova), com a rubrica **sempre**, porque `mostrarRubrica` é só do aluno; sem `habilidade` e sem `texto`/`sequencia` (não é `discursivaDaProvaSchema`). O teto da devolutiva a tela tira de `MAXIMO_DA_DEVOLUTIVA[formato]`. Assim a Corrigir não depende do artefato, do lote nem da entrega (com `correcao_de_objetiva` suspensa não há nenhum dos dois), e a rota fica `/corrigir/:atividadeAplicadaId/:numero`, sem `?artefato=`. O bloco é conteúdo do professor, sem dado de aluno: não muda o que a cega esconde.

`discursivasPendentes` traz uma entrada por discursiva da atividade, com 0 onde nada espera, e só a atividade com discursiva o traz. Com `correcao_de_objetiva` suspensa não nasce lote e `GET :id/correcao` responde o 404 de sempre; a contagem é a de `CorrecaoRepository.discursivasPendentes`, que a lista da correção (7.0) e a fala da entrega e a fila do início (14.0) leem (divergência da 6.0, 06/12).

Como a contagem chega à fala e à fila (divergência da 14.0, 06/12): pela própria lista de entregas, e não por uma leitura de `GET :id/correcao` por entrega (o sino lê uma página, regra 80). `entregaSchema` ganha `discursivas?: { objetivas, pendentes }`, inteiros não negativos, **só** no `lote_de_correcao` cuja atividade tem discursiva; a versão adaptada e o lote só de objetivas não o trazem, e nenhum outro campo muda. `objetivas` é o número de questões objetivas do conteúdo da aplicação (`jsonb_array_length` no `artefatoDoLote` que a lista já junta; 0 na redação); `pendentes` é a soma de `consultaDasPendentes` da aplicação na entrega `pendente` (a em branco não conta) e 0 nas decididas. O `EntregaService.list` preenche depois de paginar, com **duas** leituras de uma tabela cada, novas no `CorrecaoRepository` (`pendentesPorAplicacao(ids)`: as respostas escritas das aplicações da página, pelo índice `(escola, ano, aplicação)`, e as respostas já corrigidas, pelo `(escola, aplicação)`, cruzadas em memória; a mesma regra de `consultaDasPendentes`, escola e ano do contexto, lista vazia não lê nada; **sem junção por resposta**, porque a junção amarrada à linha de fora, com a escola nova fora da estatística, varria as correções da escola inteira por resposta, medido na 14.0). Só número sai: nenhum aluno, texto ou correção. A fala (`falaDaEntrega`): sem `discursivas`, a de hoje; com `objetivas > 0`, `Corrigi as questões objetivas de "<título>" da turma 7ºA.`, e com pendentes, ` <N> discursivas esperam a sua correção. O diagnóstico só chega aos alunos depois que você corrigir as discursivas, revisar os destaques e aprovar.` (sem pendentes, o fim de hoje); com `objetivas = 0` o Assistente não diz que corrigiu (D55, a regra da 14.3): `"<título>" da turma 7ºA encerrou. <N> discursivas esperam a sua correção. Nada chega aos alunos antes da sua aprovação.`, e sem pendentes `Você corrigiu as discursivas de "<título>" da turma 7ºA. Nada chega aos alunos antes da sua aprovação.` (correção 2026-12-18-fala-das-discursivas-corrigidas, D55). Singular: `1 discursiva espera a sua correção`. Na fila, o item "Correção para revisar" com pendentes leva no `detalhe` o título e ` · <N> discursivas esperam a sua correção`, **sem** `contador`: o cartão da turma (`esperaNaTurma`) segue contando 1 por entrega.

Como a 8.0 fechou `aprovar-lote` e `meu-diagnostico` (divergência da 8.0, 06/12): `aprovar-lote` confere as discursivas pendentes **depois** das duas travas (a aplicação em `for key share` e o lote em `for update`) e responde `DISCURSIVAS_PENDENTES` sem gravar nada; o `podeAprovar` do `GET :id/correcao` só é
verdadeiro com toda contagem de `discursivasPendentes` em zero. O `GET` ganha `discursivas { corrigidas, emBranco, cega, corrigidasPor[{ id, nome }] }`, com `nome` nulo se a pessoa foi eliminada (quem só encerrou o vínculo segue com a conta e com o nome), e o que a validação guarda em `apresentado.discursivas` é **a mesma conta**, com `corrigidasPor` só pelos ids (nenhum nome, nível,
devolutiva, texto nem aluno): `corrigidas` são as respostas escritas dos alunos do lote que têm correção, na versão mais nova (aprovada ou pendente); `emBranco`, os alunos do lote vezes as discursivas menos as escritas deles (a sem linha e a só de espaço, tabulação e quebra de linha entram); `cega`, verdadeiro só com ao menos uma correção e todas feitas às
cegas, e `corrigidasPor`, cada pessoa que corrigiu, uma vez, em ordem de id: os dois leem **a aplicação inteira**, inclusive a correção só com devolutiva de uma resposta em branco, e não só as respostas escritas do lote, que é o alcance de `corrigidas` e de `emBranco`. O alcance é o mesmo hoje, porque escrever depois do encerramento é recusado (RF8); quem o mudar revê as duas contas. `meu-diagnostico` lê o nome de quem corrigiu numa consulta à parte, por `(escola, id)`. A marca de leitura cobre o que o `GET` mostrou, as discursivas também: a correção que chega entre a leitura e a aprovação muda o que foi lido, e a aprovação responde `CONFLITO`; lida de novo, aprova. As versões pendentes ganham `aprovada_em` e `validacao_id` na transação da aprovação, com
`where aprovada_em is null`: a versão aprovada de um lote anterior mantém a `validacao_id` dela. `meu-diagnostico` traz, por número, a versão aprovada mais nova (a pendente, e a de lote rejeitado que nunca foi aprovada, não são do aluno), o texto dele, a rubrica, os níveis, a devolutiva e o nome de quem corrigiu, sem total, soma, média nem percentual nas `discursivas`. Na atividade de `total = 0` (a redação, só discursiva) a resposta traz `acertos: 0` e `total: 0`, porque o esquema da 2.0 os exige (o `total` é o número de objetivas), e nenhuma questão nem habilidade; o "0 de 0" e a assinatura da correção por IA não aparecem porque a tela (14.0 e 15.0) os esconde, e não porque a API os omita.

## 5. Fluxo

1. **Escrever.** À mão (redação ou discursivas), ou acrescentando discursivas a uma atividade gerada, até a primeira aplicação
   ou adaptação, por quem o `trocarHabilidade` deixa (`lockParaTrocar`). O `PUT`, o `aplicar` e o `concluir` da adaptação travam
   o artefato `for update`; a adaptação copia as discursivas do artefato relido sob a trava, sem o modelo. A atividade à mão
   aplica sem entrega; a adaptada segue exigindo a aprovada.

   A atividade sem objetiva (só discursivas, ou a redação) ganha a versão adaptada **sem chamar o modelo**, porque não há o que mandar a ele: a versão copia as discursivas do artefato relido sob a trava, leva o título com
   "(versão adaptada)" e a adaptação pedida, e nasce com a entrega pendente; não há linha de consumo (divergência da 2.0, 05/12).

2. **Aplicar.** Online. Papel com discursiva: `MODO_INVALIDO` até a F6f. A segunda chamada herda `mostrar_rubrica` e
   `correcao_cega` da original, com semente própria.
3. **Responder.** O web grava a cada pausa de 3 s e, digitando sem parar, a cada 10 s (até 6 por minuto); no último minuto
   da janela, pelo relógio do servidor, a cada 5 s; e na hora ao sair do item, ao enviar, no `pagehide` e no
   `visibilitychange`. Fora do servidor fica no máximo o texto de 10 s (5 s no fim); o espelho (§7) recebe o texto a cada
   segundo de pausa. O `PUT` segue `MinhaAtividadeService.responder`: aplicação em `for share`, tentativa em `for update`
   (é ela que ordena duas abas), recusa enviada, encerrada (`ATIVIDADE_ENCERRADA`) e limite vencido sob a trava, e grava com
   `on conflict … where excluded.sequencia > sequencia`. O encerramento trava a aplicação `for update`: o texto entra antes ou
   é recusado.
4. **Encerrar.** `corrigirLote` como hoje; a atividade só discursiva tem `correcao` com `total = 0`. `em_branco` (D33) é a prova
   inteira em branco, objetivas e discursivas. Com `correcao_de_objetiva` suspensa não nasce lote (como hoje): o professor
   corrige as discursivas, e aprovar espera o lote.
5. **Corrigir.** Questão por questão. O `PUT` trava a aplicação `for update` antes de ler a versão; salvar faz upsert na
   pendente. Depois da primeira aprovação, resposta sem pendente (aprovada, ou em branco sem correção) só muda com `reabrir`;
   sem ele, `CONFLITO`. Discursiva sem linha ou só com espaços é em branco: sem nível, devolutiva opcional.
6. **Aprovar.** O diálogo mostra o que vai a `apresentado.discursivas = { corrigidas, emBranco, cega, corrigidasPor[] }`, e o
   service grava o que montou para o diálogo. `aprovarLote` trava a aplicação `for key share` e o lote `for update`
   (`lockLote`, sem subir a trava), confere pendentes e marca `aprovada_em` e `validacao_id` nas pendentes, na mesma
   transação. **Rejeitar** um lote de correção (`EntregaService.decidir`) segue o `lockLote`: aplicação `for key share`, lote
   `for update`, no substituto as pendentes apagadas (em `packages/core/src/atividade/`), a decisão. O primeiro lote
   rejeitado deixa as pendentes para o próximo. O substituto rejeitado descarta as versões pendentes
   (apaga, com auditoria `correcao_discursiva.descartada`): o aluno segue na aprovada, e nada rejeitado lhe chega.
7. **Reabrir (RF16).** Com a aplicação `for update`, `reabrir: true` cria a versão seguinte (ou a 1, na em branco), pendente. Se já há
   lote pendente (outra reabertura, ou o gabarito corrigido da F6d), ela só se junta a ele; senão nasce um lote pendente que
   substitui o aprovado (`createLote` com `substituiId`), com as objetivas recorrigidas iguais. O aluno lê a última aprovada até
   lá. Auditoria `correcao_discursiva.reaberta`, por alvo, sem texto.

   Como a 9.0 fechou a reabertura e a rejeição (divergências da 9.0, 06/12): `reabrir` só tem efeito onde há o que reabrir, a resposta sem versão pendente (aprovada, ou em branco sem correção) de uma aplicação que já tem a validação do lote; com versão pendente, ou sem lote nunca aprovado, o `PUT` grava no lugar e o `reabrir` não faz nada. O lote substituto nasce de `substituirOAprovado` (`encerramento.ts`): as objetivas recorrigidas no gabarito efetivo, com o corte do histórico no instante do lote novo, e não uma cópia do aprovado. Com `correcao_de_objetiva` suspensa, a reabertura que precisaria criar o lote responde `FUNCAO_SUSPENSA` e não grava nada, porque a versão pendente ficaria sem lote e, retomada a função, o lote vigente já estaria no gabarito e nada o escreveria; a que só se junta a um lote pendente não consulta a suspensão. A auditoria `correcao_discursiva.reaberta` e a `correcao_discursiva.descartada` são da atividade aplicada, uma por versão, com `{ alunoId, numero, versao, entregaId }` (o lote em que a versão espera, ou o rejeitado que a apagou): nunca nível, devolutiva nem texto.

## 6. Isolamento

Escopo pelo contexto, no repository, como `MinhaAtividadeRepository`: escola e ano do token; turma **e** disciplina de vínculo
confirmado (professor); a própria tentativa (aluno). Nenhum `@Unscoped()` novo. Casos e papéis no `cenarios.md` §2: 404 igual a
id inexistente.

## 7. Dado pessoal

| Item | Resposta |
|---|---|
| Campos novos (`docs/lgpd.md`, na 1.0) | o texto; nível e devolutiva com autor e hora; "Resposta de avaliação" deixa de dizer "sem texto" |
| Log | só ids, também nos recusados |
| Auditoria | reabertura; aprovação já audita |
| Provedor externo | nenhum (§7b) |
| Retenção | `trabalho_do_aluno` (`classificacao.ts`), em cascata com a tentativa no expurgo e na eliminação |
| Arquivo do titular | as duas tabelas; toda versão aprovada (a substituída também), a pendente como "em validação pelo professor", sem conteúdo; sem `corrigida_por` (D85), que entra no arquivo do professor. **Entra na 1.0, com a migration** (divergência da 1.0, 05/12): `architecture.test.ts` reprova tabela com `entra: true` sem leitura, e a classificação entra na tarefa que cria a tabela, como nas 1.0 da `0068`, `0070` e `0073`. Molde: `correcao` em `leitura-do-titular.ts` (duas ligações, `situacao` derivada, `case` por estado). `resposta_discursiva`: ligação `aluno_id`; nas duas versões; fora `escola_id` e `aluno_id`. `correcao_discursiva`: ligações `aluno_id` e `corrigida_por`; pelo aluno, nas duas versões (a devolutiva é texto do professor ao aluno, exceção declarada como a `justificativa` da contestação), `situacao` derivada (`aprovada_pelo_professor` com `aprovada_em` preenchido, `em_validacao_pelo_professor` sem ele, cada estado nomeado, sem `else`), `id`, `ano_letivo_id`, `atividade_aplicada_id`, `numero` e `versao` sempre, e `niveis`, `devolutiva`, `cega`, `corrigida_em`, `aprovada_em` só na aprovada, nem no `select` da pendente; pelo `corrigida_por`, só o ato (`id`, `atividade_aplicada_id`, `corrigida_em`), sem aluno, nível nem devolutiva; fora `escola_id`, `aluno_id`, `corrigida_por` (`OUTRA_PESSOA`) e `validacao_id` (registro interno da validação do lote). `atividade_aplicada`: `mostrar_rubrica` e `correcao_cega` entram no arquivo de quem aplicou, como `embaralhar_*`; `semente_da_cega` vai em `fora` (nunca sai da API). A 10.4 passa a conferir que o arquivo segue certo com as versões gravadas pelas rotas da 9.0 |
| Autorização por objeto | §6; as rotas novas na `matriz.test.ts` |
| DTO de saída | os da §4; nunca `semente_da_cega`, nem aluno na correção cega |

**O espelho do navegador passa a guardar texto** (revê a linha "Escolha pendente da prova no navegador" do `docs/lgpd.md`, o
cabeçalho de `espelho-da-fila.ts` e o `espelhoDaFilaSchema`, na 12.0), pela regra 80, item 6: sem ele, o texto digitado com a
rede fora some no F5. Só o texto **não confirmado**, até 5.000 caracteres, sob o mesmo `dono`; some como a alternativa (ao
confirmar, na recusa definitiva, no "Sair", na suspensão, com outra pessoa); fica com a sessão vencida do mesmo aluno. **Recusa definitiva** é `ATIVIDADE_ENCERRADA`, ou `TEMPO_ESGOTADO` com o limite já vencido pelo relógio do servidor (12.0): a API manda o mesmo `TEMPO_ESGOTADO` quando o prazo do banco estoura, e então ainda sobra tempo: o texto fica no espelho e a tela repete, dizendo que vale o último texto salvo. **A extensão do limite desfaz a recusa definitiva por tempo** (o limite lido anda para a frente): o campo volta a aceitar texto, o texto volta ao espelho e sobe na hora, como a escolha da fila (12.0). O texto recusado por `NAO_ENCONTRADO`, `ENTRADA_INVALIDA` ou `TEXTO_ACIMA_DO_LIMITE` fica no espelho até a próxima edição. Nunca
em `localStorage`, URL ou log.

## 7b. Conformidade CNE

Proibido à IA (D55). Garantias:

- (a) `tools/guardas/discursiva-fora-da-ia.ts` recebe a lista de arquivos e falha se um arquivo fora dos permitidos
  (`apps/api/src/atividade/discursiva/`, o `atividade.module.ts` que a liga, `correcao/`, `minha-atividade/`, `packages/core/src/atividade/`, titular, retenção,
  ciclo de vida, schema, o barril do core, a classificação de privacidade, o processador do worker que não importa a IA e testes) importar as tabelas ou `atividade/discursiva/`, ou escrever `resposta_discursiva` ou
  `correcao_discursiva` em SQL (não o nome da ação de auditoria). Nos proibidos (`packages/core/src/ia/`, `apps/api/src/ia/`, `tutor/`, `assistente/`,
  `governanca/`, os processadores de IA do worker), cada um com um caso.
- (b) Ponta a ponta com o adaptador falso e uma frase sentinela (casos no `cenarios.md` §4): a sentinela não está em
  `execucao_agente`, no log, no `apresentado` nem no relatório.
- (c) `corrigida_por NOT NULL` com o gatilho da equipe: não há linha sem pessoa. O `mvp-tables.int.test.ts` aceita a coluna
  `devolutiva` só em `correcao_discursiva`, pelo nome, e `mostrar_rubrica` só em `atividade_aplicada`, pelo nome e conferindo
  que é `boolean` (a aplicação mostra ou não a rubrica ao aluno: não é juízo sobre texto; uma coluna com esse nome de outro tipo, ou
  noutra tabela, reprova); o resto da expressão proibida fica igual (divergência da 1.0, 05/12).
- (d) **Nenhuma tela mostra o que a IA não fez:** com `total = 0` não há resumo de acerto, "0 de 0", nem a assinatura ou o texto
  da correção por IA (resultado do aluno, Aprovar, histórico do destaque, "Como estou indo"), e esse lote sai do histórico e da
  memória; a parte discursiva leva só a assinatura do professor; o artefato à mão não leva `AgentSignature`. No PDF, o artefato com
  `escritoAMao` sai sem linha de aviso de IA, também na versão adaptada ainda pendente, que leva só a marca de rascunho em toda
  página; a atividade sem objetiva não tem página de gabarito, e a versão adaptada dela põe os tipos de adaptação numa página à
  parte, "Para o professor" (divergência da 3.0, 05/12).
- (e) A AIA da correção de objetiva (N5) e o `fazSozinha` de `correcao_de_objetiva` dizem que, na discursiva, a função só conta e
  confere se ficou vazio, sem julgar o conteúdo. Na governança e no dossiê, o lote de `total = 0` não conta
  como gerado por IA.

**A conta do lote de `total = 0` mora no repository** (divergência da 10.0, 06/12/2026), e não no comando do Tutor nem no serviço: `TutorDoAlunoRepository.trabalhos` junta a `correcao` só com `total > 0`, e a memória do turno e `GET /v1/tutor/memoria` leem essa mesma consulta (a redação segue na lista do que o aluno fez, sem resultado); `CorrecaoDeObjetivaRepository.historicoAprovado` filtra `total > 0`, e o cálculo do lote e o histórico do destaque aberto leem a mesma consulta (a redação não gasta uma das vagas do histórico). `GovernancaRepository.numeros` não conta como gerado por IA o lote em que alguma correção tem `total = 0` (o `total` é o mesmo em todas as do lote); o artefato escrito à mão segue contado como artefato (`TODO.md`). `execucao_agente.entrada` guarda só `{ tarefa }`: o que o modelo recebe se prova no pedido que o modelo de mentira guarda (`sentinela.int.test.ts`) e em `comando.preparar` (`tutor.int.test.ts`). O número de uma discursiva já não é questão para o Tutor sem mudar o `turno.command.ts` (`questaoSemGabarito` lê só `questoes`; o `404` vem do `alcance`).

A aprovação humana é a do lote (D56).

## 7c. Carga e falha

| Item | Resposta |
|---|---|
| Manhã de segunda | pior caso: os 2.100 alunos do `prova-online.js` em redação, até 6 gravações por minuto cada (cerca de 210 req/s; 420 no último minuto), corpo ≤ 20 KB; abaixo de `LIMITE_REQ_USUARIO_MIN`, de `LIMITE_REQ_ESCOLA_MIN` e do corpo global (1 MB, sem mudar) |
| Fila e rate limit | caminho quente da prova; sem fila; o limite global por usuário e escola; a reabertura recorrige no request |
| Corridas | `cenarios.md` §3, com ordem forçada e mutação; a trava de cada uma está na §5 |
| Índices | os únicos começam pela escola; `correcao_discursiva (escola, aplicação, numero)` para a correção; e, para o arquivo do titular, `resposta_discursiva (escola, aluno)`, `correcao_discursiva (escola, aluno)` e `(escola, corrigida_por)` (regra 80, item 8; 1.0, 05/12) |
| Migration e volta | nada reescreve a tabela; o preenchimento da semente roda no `migrar`, fora do horário, como a `0049`; o insert antigo funciona. O código anterior não lê `discursivas` nem `total = 0`; sem pouso (Joaquim): o runbook ganha "Voltar o código depois da F6c" (apagar antes as atividades com discursiva). **Só com dado sintético:** antes da primeira escola real, tolerância ou pouso (`TODO.md`) |
| Erro que não diz se gravou | "pode ter gravado"; o texto fica no espelho e a tela repete com recuo (`sequencia` e upsert) |
| Métrica e alerta | a rota do texto entra no `prova-put-p95.yaml` e no parágrafo "Salvamento de resposta de prova lento" do runbook |
| Cenário de carga | o grupo em redação no `prova-online.js` (texto crescendo até o limite, o último minuto com todos juntos, a API fora por 90 s): p95 ≤ 500 ms fora da volta, `LIMITE_DA_VOLTA_S`, zero texto perdido contra `resposta_discursiva`, WAL por minuto. Não passando, a cadência muda |
| PDF | o do artefato é gerado na requisição **enquanto couber**: acima de 2 s por PDF ou de 100 ms de atraso do event loop, vira job (`docs/arquitetura.md`). Medido em 05/12/2026 com 20 discursivas, rubricas 6 × 6, textos no teto e fonte ampliada: de 330 a 340 ms no total e maior trecho sem ceder de 34 a 42 ms (sem ceder eram de 307 a 315 ms num bloco só). O gerador cede com `setImmediate` antes de cada discursiva. Todo PDF de artefato passa por limite de 2 por instância, 1 por usuário e 3 por escola, em vagas próprias (`rl:pdfa:u` e `rl:pdfa:e`, validade de 60 s), nesta ordem; recusado, `429 PDF_OCUPADO` com o motivo e `Retry-After` (instância 10 s, usuário 5 s, escola 15 s). Métricas `artefato.pdf.duracao` e `artefato.pdf.atraso_event_loop`, só por `escola_id`, com painel; a recusa vai ao log `artefato.pdf_recusado` (3.0) |

O cenário de carga em redação (5.0, 06/12) é uma corrida própria, `npm run carga:prova -- --redacao`: os 2.100 alunos em redação de 5.000 caracteres, o texto inteiro a cada 10 s e, dos 360 aos 420 s, a cada 5 s. Além dos critérios da tabela, reprova o WAL do minuto mais pesado acima de `max_wal_size` ÷ minutos do `checkpoint_timeout`, o autovacuum que não passa pela `resposta_discursiva` e pela TOAST dela, e os multixacts consumidos, vezes 1.000, acima de `autovacuum_multixact_freeze_max_age`.

## 8. Uso de IA

Nenhum: a F6c não chama modelo (o Assistente é da F6f).

## 9. Frontend

O `docs/interface.md` ganha "Discursiva e redação" (medidas, textos, 44 px, `role="status"`, `fieldset` por critério).

- **Escrever à mão** (Criados) e o **editor** no artefato: enunciado, habilidade, limite, rubrica; aplicado, só leitura com o porquê.
- **Aplicar**: os dois interruptores só com discursiva; papel desligado com o porquê.
- **Escrever à mão, na tela (11.0):** o diálogo "Escrever à mão" nasce com a primeira questão e **sem habilidade** (`POST /v1/artefatos/a-mao` aceita o código, mas as candidatas da troca são lidas do artefato já criado, `GET /v1/habilidades-bncc?artefatoId=`): a habilidade se escolhe no documento criado. A `chaveEnvio` é sorteada por conteúdo: repetida só com o mesmo corpo.
- **Aviso das adaptações de linguagem (11.0; decisão (a) do Joaquim):** `linguagem_direta`, `enunciado_simplificado` e `leitura_de_apoio` não alcançam a discursiva nem a redação; a página da versão adaptada diz isso antes da aprovação (o diálogo de decisão, em `Time.tsx`, não conhece os tipos).
- **Aluno**: contador ("faltam N caracteres"), "Resposta salva" só com a confirmação, rubrica recolhível, redação com tema,
  gênero e texto motivador, sem "Pedir ajuda ao Tutor" (RF10). O acompanhamento do professor segue só com a situação.
- **Corrigir** (rota nova, a partir de Aprovar; tela de trabalho, R10): a 1366 × 768 a página não rola, o texto e a rubrica
  rolam por dentro e "Salvar e ir para a próxima" fica preso embaixo; a 360 px, só rolagem vertical. Abre na primeira
  pendente; devolutiva vazia com nível avisa, sem travar. Estados e textos no `cenarios.md` §6.
- **Aprovar**: "Faltam N discursivas" junto do botão travado; o diálogo mostra turma, avaliação, corrigidas, em branco, cega
  e quem corrigiu. "Rever correção" (não "Corrigir de novo", que é a da objetiva) confirma antes (aluno, questão, a versão
  anterior segue, o lote volta a esperar).
- **Resultado do aluno**: o texto, a rubrica com o nível marcado e a devolutiva, assinada pelo professor; sem total. Em branco:
  "Você não respondeu esta questão.", sem rubrica vazia, com a devolutiva se houver.
  **Divergência da 15.0 (06/12/2026):** o resultado mora em `aluno/discursiva/ResultadoDaDiscursiva.tsx` (novo; a pasta `aluno/` já está no teto de 25 arquivos de produção) e os casos dele em `ResultadoDaDiscursiva.test.tsx`, ao lado, que renderiza a `Atividade` inteira (a mista só se prova com o bloco da IA ao lado); `Atividade.test.tsx` não muda. "Como estou indo" (`ComoEstouIndo.tsx`, `como-estou-indo.test.ts`) não muda de código, só o docblock de `como-estou-indo.ts`: o lote de `total = 0` já não chega à tela (a API o tira, ver a conta do lote na §7b, e o contrato o recusa), e o caso "sem o lote, e o da mista entra" é de `Eu.test.tsx`. O `VOCABULARIO_DE_NOTA` do e2e (`e2e/support/professor/scenario.ts`) passa a recusar "N pontos" (recomendação da 12.0). Na mista a medida é uma região só (`Objetivas e discursivas`), e não duas listas rolando por dentro (340 px a mais que a janela a 1366 × 768).

Textos que a mudança desmente, trocados pela tarefa que toca o arquivo: `AtividadesDaTurma.tsx:146`,
`aprovar.ts:269`, `falaDaEntrega`, os de §7b(d); e o Tutor pausado em `aprovar.ts:141,151` (`TODO.md`).

## 10. Testes

No `cenarios.md`.

## 11. Conformidade com as regras

| Regra | Como é atendida | Desvio e justificativa | Onde |
|---|---|---|---|
| 60.1 | vocabulário do glossário | o `tipo` segue `atividade_objetiva` com discursivas: renomear muda dois checks e cerca de vinte leitores; recusado o `tipo` novo | aqui |
| 20 (espelho) | texto não confirmado no `sessionStorage` | revê a linha do `docs/lgpd.md`, pela regra 80, item 6 | §7 |

## 12. Premissas não verificadas

Nenhuma.

## 13. Riscos técnicos

Aba esquecida em Chromebook compartilhado guarda o texto não confirmado. Cega de segunda chamada com poucos alunos é
quase transparente.
