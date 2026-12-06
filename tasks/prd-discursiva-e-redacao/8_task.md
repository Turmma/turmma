# Tarefa 8.0 — Aprovar exige as discursivas corrigidas e as registra, e o aluno lê o resultado

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 7.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`, `test-engineer`, `revisor-geral`, `privacy-guardian`
**Porte:** grande

## Objetivo

O lote só aprova com toda discursiva não vazia corrigida; o registro da validação guarda corrigidas, em branco, cega e quem
corrigiu; as versões pendentes viram aprovadas na mesma transação; e o aluno lê o próprio texto, os níveis e a devolutiva, sem
total, a partir daí.

## Contexto necessário

- `techspec.md` §4 (`aprovar-lote` e `meu-diagnostico`), §5.6 (até "a decisão"; a rejeição do substituto é da 9.0), §7b(d)
- `prd.md` RF15, RF17, §6 (sem `Nota`; o gabarito corrigido muda só as objetivas)
- `cenarios.md` §1 (RF15, menos as linhas de tela; RF17 as linhas de integração e de contrato), §2 (`meu-diagnostico`), §3
  ("Correção × aprovação", "Aprovação × correção que falta", "Aprovar duas vezes")
- `.claude/rules/70` (itens 1, 3 e 6; D56), `80` (item 7), `20` (item 4)
- Código: `apps/api/src/atividade/correcao/correcao.service.ts:130-160` (`aprovarLote` e `loteApresentado`) e `:264-269` (a trava,
  `lockLote` em `correcao.repository.ts:152`); `minha-atividade.service.ts:349` (`meuDiagnostico`)

## Subtarefas

- [x] 8.1 — `aprovarLote`: aplicação `for key share` e lote `for update` (`lockLote`, sem subir a trava); conta as pendentes
  depois da trava; `DISCURSIVAS_PENDENTES` sem gravar; `apresentado.discursivas = { corrigidas, emBranco, cega, corrigidasPor }`,
  o mesmo que o `GET :id/correcao` monta para o diálogo; `aprovada_em` e `validacao_id` nas pendentes, `where aprovada_em is
  null`, na mesma transação
- [x] 8.2 — O primeiro lote rejeitado deixa as pendentes para o próximo; com a correção suspensa, as discursivas se corrigem e
  aprovar espera o lote; o gabarito corrigido (F6d) numa mista leva as aprovadas, sem `DISCURSIVAS_PENDENTES`
- [x] 8.3 — `meu-diagnostico`: `discursivas` da última versão aprovada de cada número (texto, rubrica, nível por critério,
  devolutiva, nome de quem corrigiu, ou sem nome se foi eliminada); nenhum total, soma, média nem percentual; o lote de
  `total = 0` sem resumo de acerto e sem a assinatura da correção por IA
- [x] 8.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/correcao/correcao.service.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.repository.ts` | alterado |
| `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts` | alterado |
| `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts` | novo |
| `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts` | alterado |
| `apps/api/test/contracts.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| mista inteira: aplicar, responder, encerrar, corrigir, aprovar | integração | RF1 de ponta a ponta na API | | `aprovar-com-discursiva.int.test.ts › aplicar, responder, encerrar, corrigir e aprovar` |
| uma discursiva pendente | integração | `DISCURSIVAS_PENDENTES`, nada grava | tirar a conferência do service: o gatilho da 1.0 segura | `aprovar-com-discursiva.int.test.ts › uma discursiva pendente` (sem a conferência, o gatilho da 1.0 recusa a validação e a resposta deixa de ser `DISCURSIVAS_PENDENTES`) |
| aprovado | integração | `apresentado.discursivas` com os quatro; dois professores em `corrigidasPor` | `aprovada_em` fora da transação deixa vermelho | `aprovar-com-discursiva.int.test.ts › aplicar, responder, encerrar, corrigir e aprovar` (as quatro contagens e as versões marcadas), `› dois professores no mesmo lote` (os dois em `corrigidasPor`, em ordem de id) e `› as versões marcadas e a validação saem na mesma transação, num sentido` (a entrega recusada no fim deixa as versões pendentes) e `› …, no outro sentido` (a marcação recusada não deixa validação, e a entrega segue pendente) |
| `apresentado.cega` | integração | verdadeiro com todas cegas | falso com uma corrigida com o nome à vista | `aprovar-com-discursiva.int.test.ts › `apresentado.cega`: verdadeiro com todas as correções às cegas, falso quando uma foi refeita com o nome à vista` e `› a aplicação com a correção às cegas desligada`; a conta, em `lote.test.ts › `cega` só é verdadeira` |
| o `GET :id/correcao` e o `apresentado` | integração | os mesmos números | | `aprovar-com-discursiva.int.test.ts › dois professores no mesmo lote` (o `GET` com os nomes e a validação com os ids, a mesma conta) e `› aplicar, responder, encerrar, corrigir e aprovar` (a validação devolvida na aprovação) |
| primeiro lote rejeitado | integração | as pendentes ficam; o lote do novo encerrar as leva; o aluno não lê nada | | `aprovar-com-discursiva.int.test.ts › o primeiro lote rejeitado deixa as pendentes; o lote do novo encerrar as leva; o aluno não lê nada antes` |
| correção suspensa | integração | sem lote o professor corrige; aprovar espera | | `aprovar-com-discursiva.int.test.ts › com a correção suspensa` |
| gabarito corrigido numa mista aprovada | integração | o recorrigido aprova sem `DISCURSIVAS_PENDENTES`; o aluno segue lendo a devolutiva; as contagens do `apresentado` | | `aprovar-com-discursiva.int.test.ts › o gabarito corrigido (F6d) numa mista aprovada` |
| `meu-diagnostico` aprovado | integração e contrato | texto, rubrica, níveis, devolutiva, quem corrigiu; nenhum campo de total | o professor eliminado, sem nome | `aprovar-com-discursiva.int.test.ts › `meu-diagnostico` aprovado traz o texto, a rubrica, o nível de cada critério, a devolutiva e quem corrigiu, sem nenhum total; o professor eliminado fica sem nome` e `apps/api/test/contracts.test.ts › discursiva-e-redacao 8.0: o que o aluno lê das discursivas` (nenhum campo de total, soma, média, percentual, nota nem conceito, e o contrato estrito) |
| redação só discursiva | contrato | `acertos: 0` e `total: 0` (o esquema da 2.0 os exige; a tela os esconde: divergência da 8.0), nenhuma questão nem habilidade, e nenhum total, soma, média ou percentual nas `discursivas`; sem a assinatura da IA | | `aprovar-com-discursiva.int.test.ts › a redação, só discursiva: o lote de `total = 0` aprova` (os zeros e a ausência de questão e habilidade) e `contracts.test.ts › discursiva-e-redacao 8.0` (as `discursivas` não têm campo de total, soma, média, percentual, nota nem conceito; o contrato é estrito); a atividade só objetiva não ganha `discursivas`: `› a atividade só objetiva` |
| correção × aprovação, nas duas ordens | integração | `CONFLITO`; ou a aprovação leva a editada | quem chega depois espera com `esperarNaTrava` na trava da aplicação; a correção em `for share` deixa vermelho | `aprovar-com-discursiva.int.test.ts › correção × aprovação, aprovação primeiro`, `› correção × aprovação, edição primeiro: a aprovação espera e leva a versão editada` e `› correção × aprovação, edição primeiro numa correção às cegas` (a edição que muda o `cega` lido: `CONFLITO`) |
| aprovação × correção que falta | integração | a aprovação espera e vê zero pendente | a correção segura a aplicação `for update`; a aprovação espera no `for key share` | `aprovar-com-discursiva.int.test.ts › aprovação × correção que falta` |
| dois cliques em aprovar | integração | uma validação, uma `validacao_id`; o segundo `ENTREGA_JA_DECIDIDA` | | `aprovar-com-discursiva.int.test.ts › dois cliques em aprovar, o primeiro parado depois de gravar a validação` |
| versão 1 aprovada e versão 2 pendente num lote substituto, semeados (`semearLote` com `substituiId`; a validação da 1 antes das respostas, ou com as respostas já corrigidas, pelo gatilho da 1.0) | integração | aprovar marca só a 2; a 1 mantém a `validacao_id` dela | tirar o `aprovada_em is null` deixa vermelho | `aprovar-com-discursiva.int.test.ts › a versão 1 aprovada e a 2 pendente num lote que substitui` |
| isolamento de `aprovar-lote` e `meu-diagnostico` (§2) | integração | 404 igual | o colega da mesma turma não lê | `discursiva-isolamento.int.test.ts › o professor da outra escola, o da outra turma e o aluno não aprovam o lote` e `› `meu-diagnostico`: o colega da mesma turma, o aluno da outra turma, o da escola B e o do ano anterior`; `aprovar-com-discursiva.int.test.ts › o professor de outra turma da mesma escola não aprova o lote` |
| a leitura das discursivas de `meu-diagnostico` no contexto da escola A com os ids da B; o ano anterior | integração | nada | tirar o `eq(escolaId)` ou o `eq(anoLetivoId)` deixa vermelho | `discursiva-isolamento.int.test.ts › no repository, a leitura das discursivas de `meu-diagnostico`` (a escola B, o ano anterior, o colega e outra aplicação, com o positivo da Ana nos dois anos) e `› no repository, as leituras do lote e a marca das versões` (as quatro leituras novas de `CorrecaoRepository`, com a Bia numa outra aplicação da mesma escola, e a marcação que não toca versão alheia) |

## Como testar

- Aprovar: `apps/api/src/atividade/correcao/substituicao.int.test.ts › dois cliques ao mesmo tempo gravam uma validação…` (200)
  e `› o anterior passa a substituida…` (113).
- Gabarito corrigido: `apps/api/src/atividade/gabarito/gabarito.int.test.ts › com 7A aprovada, 7B pendente e 7C aberta…` (93) e
  `corrigirGabaritoNoBanco` (`apps/api/test/atividade.fixture.ts:257`).
- Suspensa: `apps/api/src/atividade/atividade.int.test.ts:531`. Rejeitar: `apps/api/src/entrega/entrega.int.test.ts:271`.
- Contrato: `apps/api/test/contracts.test.ts › prova-no-papel 10.0: o que o aluno lê do papel…` (464).
- Montagem: `aprovarOLote`, `semearLote` (`apps/api/test/atividade.fixture.ts`).
- Comando: `npx vitest run --project integracao apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

1. **Mutação de cada cláusula:** um bloco por cláusula e por termo do diff (seção "Mutações"): no repository, o escopo (escola, ano, aplicação e `discursivaEscrita`) de cada uma das quatro leituras novas de `CorrecaoRepository` (`escritasDaAplicacao`, `ultimasCorrecoesDiscursivas`, `nomesDe` e `aprovarDiscursivas`) e o de `nomesDeQuemCorrigiu` e do texto e da correção do `MinhaAtividadeRepository`, o `versao desc`, o `isNull(aprovadaEm)`;
   no service, cada termo do `podeAprovar` e do `nenhumaDiscursivaPendente`, a conferência de `DISCURSIVAS_PENDENTES`, a chamada de `aprovarDiscursivas` (tirada, e movida para depois da transação, com `this.banco`), os alunos do lote (`doLote.map(...)`, trocado por `[]`) e o `nomesDe([])` (os argumentos que a fiação passa adiante), a soma das pendentes;
   no `lote.ts`, cada termo das contagens (`corrigidas`, `emBranco`, `cega`, o `sort`, o `Set`, o `?? null`) e o `discursivasApresentadas`; no `meu-diagnostico`, o escopo do texto e da correção, o `isNotNull(aprovadaEm)`, o `versao desc`, cada campo da discursiva e os ternários do `correcao`. As 7 que nenhuma mutação distingue estão em "Sem bloco", com o motivo.
2. **O texto na tela:** nenhum; a tarefa não tem tela (as telas são da 14.0 e da 15.0).
3. **O que distingue está no teste:** a Bia com texto só de espaço (em branco, e não escrita), a edição refeita com o nome à vista (`cega` falso), os dois professores, o professor eliminado (sem nome), a versão 1 cega e a 2 com o nome à vista (a contagem lê a mais nova), a escrita de quem não é do lote (a Dani, em `lote.test.ts › a escrita de quem não é do lote não conta em nenhuma`) e a outra aplicação da mesma escola (a Bia, no teste de isolamento do repository), a versão 1 aprovada e a 2 pendente (o aluno lê a 1, depois a 2), o colega da mesma turma, o aluno da outra turma, da escola B e do ano anterior.
4. **Checagem anterior que responde antes:** o `DISCURSIVAS_PENDENTES` vem antes da conferência da marca de leitura (o `CONFLITO`): o caso da corrida planta a correção que falta depois da leitura, e o `CONFLITO` só aparece com as pendentes já zeradas; o 404 da aplicação responde antes de qualquer contagem, e o escopo do repository se prova no repository com o contexto trocado, porque a rota cai antes no vínculo.
5. **Asserção olha o resultado:** as linhas de `correcao_discursiva` (`aprovada_em`, `validacao_id`, `versao`, `cega`), as linhas de `validacao_do_lote` (`apresentado`), o corpo de `meu-diagnostico` e a lista de campos do contrato; a atomicidade se prova nos dois sentidos, com um gatilho temporário: recusada a entrega aprovada, no fim, as versões voltam a pendentes e nenhuma validação fica (`› as versões marcadas e a validação saem na mesma transação, num sentido`); recusada a marcação das versões em `correcao_discursiva`, nenhuma validação fica e a entrega segue pendente (`› …, no outro sentido`, `aprovar-com-discursiva.int.test.ts:189`).
6. **Guarda nova:** nenhuma. `tools/guardas/discursiva-fora-da-ia.ts` é da 10.0; até lá, só a revisão garante (`conformidade-reviewer`) que a pasta `correcao/` não lê o texto das discursivas para julgá-lo (D55): `escritasDaAplicacao` devolve só aluno e número, e `ultimasCorrecoesDiscursivas`, só `cega` e quem corrigiu (nenhum nível, devolutiva nem texto).
7. **Comentário que afirma o que o código não faz:** os docblocks de `escritasDaAplicacao`, `ultimasCorrecoesDiscursivas`, `aprovarDiscursivas` e `discursivasDoLote` dizem o que cada um lê e o que não lê; cada um tem o caso que o roda e o bloco que tira a cláusula citada. A divergência da 8.0 está escrita na Tech Spec §4 e no `cenarios.md` com as mesmas palavras do código.
8. **Divergência:** a das contagens, da marca de leitura e do `CONFLITO` (tabela abaixo); vai à `techspec.md` §4 e ao `cenarios.md` §1 antes dos revisores. O `prd.md` não diz o contrário (RF15 e RF17 pedem as quatro contagens e a leitura da última versão aprovada, sem definir a conta).
9. **Peça que já existe:** `CorrecaoRepository.consultaDasPendentes` (a contagem de pendentes, a mesma da 7.0), `lockLote` e a trava da aplicação, `saveValidacao`, `marcaDoApresentado` e o `LoteReadMarker`, `discursivaEscrita`, `#minha` do `MinhaAtividadeRepository`, os esquemas de `packages/shared` (`DiscursivasDaTela`, `DiscursivasApresentadas`, `discursivaDoDiagnosticoSchema`) e `semearLote`, `corrigirGabaritoNoBanco`, `aprovarOLote` das fixtures. Nada foi copiado.
10. **Duas ao mesmo tempo:** a correção × a aprovação nas duas ordens (`esperarNaTrava` na trava da aplicação, com a edição presa pelo `WriteBlockTrigger`), a edição às cegas que muda o `cega` lido, a aprovação × a correção que falta, e o clique duplo com o primeiro parado depois de gravar a validação: uma validação, uma `validacao_id`, e o segundo responde `ENTREGA_JA_DECIDIDA`.
11. **Linha da tabela → caso:** a coluna "Caso" acima.
12. **Expressão nova de SQL que o runbook roda:** nenhuma; as consultas novas são de `drizzle`, com o escopo do contexto, e a tarefa não muda `docs/runbook.md`. **Índice de cada leitura nova** (a ordem da rodada 1, item 11; todas de uma tabela só, e nenhuma junta duas): `escritasDaAplicacao` e `textosDoDiagnostico`, em `resposta_discursiva`,
    entram por `resposta_discursiva_uma_por_numero` `(escola, ano, aplicação, aluno, número)`, pelo prefixo de três colunas na primeira e de quatro na segunda; `ultimasCorrecoesDiscursivas` e `correcoesAprovadasDasDiscursivas`, em `correcao_discursiva`, por `correcao_discursiva_uma_por_versao` `(escola, aplicação, aluno, número, versão)`, que também é a ordem do
    `distinct on` (`aluno, número, versão desc`; `número, versão desc` com o aluno fixo); `aprovarDiscursivas`, por `correcao_discursiva_uma_pendente` `(escola, aplicação, aluno, número) where aprovada_em is null`, o índice parcial que só tem as pendentes; `nomesDe` e `nomesDeQuemCorrigiu`, em `usuario`, por `usuario_escola_id_unico` `(escola, id)`. A leitura
    do aluno e a dos nomes não têm junção: o `leftJoin` com `usuario` saiu na rodada 1. Nenhuma tem `EXPLAIN` com a escola fora da estatística, porque nenhuma cruza tabelas: o prefixo do índice é o escopo.
13. **Documento que descreve a regra antiga:** `grep -rn "aprovar-lote" docs` não acha descrição de aprovar sem conferir discursiva; a Tech Spec §4 e o `cenarios.md` ganham a divergência desta tarefa. Dois testes de tarefas anteriores (`correcao-discursiva.int.test.ts` e `encerrar-com-discursiva.int.test.ts`) marcavam a aprovada por SQL depois do `aprovarOLote`: com a aprovação da 8.0 as versões já saem aprovadas, e o gatilho `correcao_discursiva_aprovada_imutavel` recusa a segunda marcação; os dois foram ajustados (ver "Divergências").

## Fora do escopo desta tarefa

`reabrir` e a rejeição do substituto (9.0); a memória do Tutor e a governança (10.0); as telas (14.0, 15.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| `corrigidas` (as respostas escritas dos alunos do lote com correção, na versão mais nova), `emBranco` (alunos do lote × discursivas − escritas), `cega` (ao menos uma correção e todas às cegas) e `corrigidasPor` (cada pessoa uma vez, em ordem de id) têm a conta escrita; o `GET :id/correcao` traz `corrigidasPor` com o nome (nulo se a pessoa foi eliminada) e a validação só com o id; a marca de leitura cobre as discursivas, e a correção que chega entre a leitura e a aprovação dá `CONFLITO` | a Tech Spec dizia só os quatro nomes; o diálogo e o registro precisam da mesma conta, e o registro de uma validação nunca leva nome, nível, devolutiva, texto nem aluno (regra 20; D55) | `techspec.md` §4 (o parágrafo "Como a 8.0 fechou…"), `cenarios.md` §1 (as duas linhas de RF15 sobre `apresentado.discursivas`) |
| A confirmação do `DISCURSIVAS_PENDENTES` vem depois das duas travas, e o `podeAprovar` do `GET` só libera com toda `discursivasPendentes` em zero | a Tech Spec dizia "conta as pendentes depois da trava"; sem o `podeAprovar` a tela deixaria a professora clicar num botão que o servidor recusa | `techspec.md` §4 (o mesmo parágrafo), `cenarios.md` §1 (RF15, "Uma discursiva pendente") |
| `correcao-discursiva.int.test.ts` e `encerrar-com-discursiva.int.test.ts`, de tarefas anteriores, marcavam a versão aprovada por SQL depois do `aprovarOLote`; os dois mudam (a versão da Bia volta a pendente por SQL sem gatilhos; a marcação some), e `lote.test.ts` ganha as contas novas | a aprovação da 8.0 marca as pendentes; a segunda marcação cai no gatilho de imutabilidade da 1.0 | `cenarios.md: não descreve` (a decisão é onde o teste mora e como ele monta o estado) |
| `correcao-discursiva.repository.ts`, previsto nos arquivos, não muda | as leituras novas são de `CorrecaoRepository` (do lote) e de `MinhaAtividadeRepository` (do aluno); o repository da correção da 7.0 não ganha nenhuma | `cenarios.md: não descreve` (a decisão é de onde a consulta mora) |
| Na atividade de `total = 0` (a redação, só discursiva), `meu-diagnostico` traz `acertos: 0` e `total: 0`, e nenhuma questão nem habilidade; a API não os omite, e a tela (14.0 e 15.0) esconde o "0 de 0" e a assinatura da correção por IA | o esquema da 2.0 exige os dois campos, e omiti-los muda o contrato de `packages/shared`; o RF17 do PRD ("sem total, sem nota, sem percentual no resultado") fala do que o aluno vê e da soma dos níveis, e o `total` da resposta é o número de objetivas; a escolha ficava em silêncio (rodada 1, item 4) | `techspec.md` §4 (o parágrafo "Como a 8.0 fechou…", o fim), `cenarios.md` §1 (RF17, a linha "Redação (só discursiva)") |
| A leitura das respostas escritas do lote é `escritasDaAplicacao` (uma tabela, pelo prefixo `(escola, ano, aplicação)` de `resposta_discursiva_uma_por_numero`), e quem é do lote o service decide em memória, com os alunos de `correcoesDoLote`; o nome de quem corrigiu, no `meu-diagnostico`, vem de `nomesDeQuemCorrigiu`, uma consulta à parte (sem `leftJoin`), e o professor eliminado fica sem nome (quem só encerrou o vínculo segue com o nome) | a regra 80 (item 8) manda medir o que cruza tabelas com a escola fora da estatística, e uma consulta de uma tabela só dispensa a medida; o texto falava de quem deixou a escola, e o código só trata a pessoa eliminada (rodada 1, itens 1, 2 e 8) | `techspec.md` §4 (o parágrafo "Como a 8.0 fechou…": o alcance e o nome), `cenarios.md` §1 (RF17, a linha "`meu-diagnostico` aprovado": quem fica sem nome) |
| `cega` e `corrigidasPor` leem a aplicação inteira (inclusive a correção só com devolutiva de uma resposta em branco), e `corrigidas` e `emBranco` leem só as respostas escritas dos alunos do lote | o alcance de cada conta era implícito na Tech Spec; a 14.0 lê estas contas e precisa saber o alcance (rodada 1, item 9) | `techspec.md` §4 (o mesmo parágrafo), `cenarios.md: não descreve` (o alcance das contas é de desenho; o cenário de aprovar só vê o resultado) |
| `docs/lgpd.md` (a linha do registro da validação e a da correção da discursiva) e `TODO.md` (dois itens da 2.0, um antecipado da 9.0) mudam | a regra 20 (item 1) manda a tabela de dados acompanhar o campo que a tarefa passa a gravar: os ids de quem corrigiu, que sobrevivem à eliminação, e quem vê o nome (rodada 1, itens 3 e 7) | `cenarios.md: não descreve` (a decisão é de dado pessoal; o texto está em `docs/lgpd.md`) |

## Mutações

56 blocos, cada um aplicado com o caso citado isolado, e todos ficam vermelhos (conferidos na rodada 2, depois da ordem da 1ª). A marcação das discursivas movida para depois da transação (`this.banco`) tem o bloco do caso "no outro sentido", que fica vermelho pela regra (a validação e a entrega aprovada ficam, e as versões não), e os argumentos que a fiação passa adiante (`nomesDe([])`, `nomesDeQuemCorrigiu([])`, os alunos do lote por `[]`) trocam pelo vazio. O `--faltando` lista 7 linhas, todas sem bloco, com o motivo (as que nenhuma mutação distingue):

- `if (usuarioIds.length === 0) return new Map()` (`nomesDe`, em `correcao.repository.ts`, e `nomesDeQuemCorrigiu`, em `minha-atividade.repository.ts`): só poupa a ida ao banco. Sem o `if`, o `inArray` do drizzle com lista vazia vira `sql\`false\`` (`node_modules/drizzle-orm/sql/expressions/conditions.js`, `inArray`), e a consulta devolve zero linhas, o mesmo `Map` vazio. A mutação é equivalente.
- `...(x === undefined ? {} : { discursivas: x })` em `lote.ts` (`loteApresentado`), em `correcao.service.ts` (a resposta do `GET`) e em `minha-atividade.service.ts` (`meuDiagnostico`), e os `genero` e `textoMotivador` do `#discursivas`: sem o ternário, a chave fica `undefined`, e o `undefined` não passa do `JSON.stringify` (a marca da leitura e o `jsonb` da validação), do `parse` do zod com campo opcional nem do corpo da resposta, que é o mesmo objeto. Quem tira o ternário e passa um valor que não é `undefined` quebra nos blocos da atividade só objetiva (`discursivasApresentadas(undefined)`, o `#discursivas` sem `discursivas`), que têm bloco próprio. A mutação do ternário sozinha é equivalente.
- Nenhuma outra: o `leftJoin` com `usuario` e a subconsulta `exists(doLote)` saíram na rodada 1, e a escola de cada leitura nova (`escritasDaAplicacao`, `nomesDeQuemCorrigiu` e as demais) tem o bloco que a tira.

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, as leituras do lote e a marca das versões
-.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, atividadeAplicadaId), discursivaEscrita))
+.where(and(eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, atividadeAplicadaId), discursivaEscrita))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, as leituras do lote e a marca das versões
-.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, atividadeAplicadaId), discursivaEscrita))
+.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.atividadeAplicadaId, atividadeAplicadaId), discursivaEscrita))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, as leituras do lote e a marca das versões
-.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, atividadeAplicadaId), discursivaEscrita))
+.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), discursivaEscrita))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › aplicar, responder, encerrar, corrigir e aprovar
-.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, atividadeAplicadaId), discursivaEscrita))
+.where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, atividadeAplicadaId)))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, as leituras do lote e a marca das versões
-.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, atividadeAplicadaId)))
+.where(and(eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, atividadeAplicadaId)))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, as leituras do lote e a marca das versões
-.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, atividadeAplicadaId)))
+.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.atividadeAplicadaId, atividadeAplicadaId)))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, as leituras do lote e a marca das versões
-.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, atividadeAplicadaId)))
+.where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso())))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › a versão 1 aprovada e a 2 pendente
-.orderBy(asc(correcaoDiscursiva.alunoId), asc(correcaoDiscursiva.numero), sql`${correcaoDiscursiva.versao} desc`)
+.orderBy(asc(correcaoDiscursiva.alunoId), asc(correcaoDiscursiva.numero), sql`${correcaoDiscursiva.versao} asc`)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, as leituras do lote e a marca das versões
-.where(and(eq(usuario.escolaId, requireEscolaId()), inArray(usuario.id, [...usuarioIds])))
+.where(and(inArray(usuario.id, [...usuarioIds])))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, as leituras do lote e a marca das versões
-.where(and(eq(usuario.escolaId, requireEscolaId()), inArray(usuario.id, [...usuarioIds])))
+.where(and(eq(usuario.escolaId, requireEscolaId())))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, as leituras do lote e a marca das versões
 .update(correcaoDiscursiva)
 .set({ aprovadaEm: sql`now()`, validacaoId })
 .where(
 and(
-eq(correcaoDiscursiva.escolaId, requireEscolaId()),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, as leituras do lote e a marca das versões
 .set({ aprovadaEm: sql`now()`, validacaoId })
 .where(
 and(
 eq(correcaoDiscursiva.escolaId, requireEscolaId()),
-eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, as leituras do lote e a marca das versões
 .set({ aprovadaEm: sql`now()`, validacaoId })
 .where(
 and(
 eq(correcaoDiscursiva.escolaId, requireEscolaId()),
 eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()),
-eq(correcaoDiscursiva.atividadeAplicadaId, atividadeAplicadaId),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › a versão 1 aprovada e a 2 pendente
-isNull(correcaoDiscursiva.aprovadaEm),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts
-const nenhumaDiscursivaPendente = (pendentes: DiscursivasPendentes | undefined): boolean => pendentes === undefined || Object.values(pendentes).every((quantas) => quantas === 0)
+const nenhumaDiscursivaPendente = (pendentes: DiscursivasPendentes | undefined): boolean => false || Object.values(pendentes).every((quantas) => quantas === 0)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › uma discursiva pendente
-const nenhumaDiscursivaPendente = (pendentes: DiscursivasPendentes | undefined): boolean => pendentes === undefined || Object.values(pendentes).every((quantas) => quantas === 0)
+const nenhumaDiscursivaPendente = (pendentes: DiscursivasPendentes | undefined): boolean => pendentes === undefined || true
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/correcao.int.test.ts
-podeAprovar: lote.estado === 'pendente' && destaquesAbertos === destaques.length && nenhumaDiscursivaPendente(discursivasPendentes),
+podeAprovar: destaquesAbertos === destaques.length && nenhumaDiscursivaPendente(discursivasPendentes),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/correcao.int.test.ts
-podeAprovar: lote.estado === 'pendente' && destaquesAbertos === destaques.length && nenhumaDiscursivaPendente(discursivasPendentes),
+podeAprovar: lote.estado === 'pendente' && nenhumaDiscursivaPendente(discursivasPendentes),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › uma discursiva pendente
-podeAprovar: lote.estado === 'pendente' && destaquesAbertos === destaques.length && nenhumaDiscursivaPendente(discursivasPendentes),
+podeAprovar: lote.estado === 'pendente' && destaquesAbertos === destaques.length && true,
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts
-...(discursivas === undefined ? {} : { discursivas: discursivasApresentadas(discursivas) }),
+...({ discursivas: discursivasApresentadas(discursivas) }),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts
-if (discursivas === undefined) return undefined
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts
-return discursivas === undefined ? undefined : correcoes.discursivasPendentes(lote.atividadeAplicadaId, discursivas.map((_, indice) => questoes.length + indice + 1))
+return correcoes.discursivasPendentes(lote.atividadeAplicadaId, discursivas.map((_, indice) => questoes.length + indice + 1))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › uma discursiva pendente
-if ((await this.#discursivasPendentes(correcoes, lote.atividadeAplicadaId)) > 0) throw new DomainException(ErrorCode.DISCURSIVAS_PENDENTES)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › aplicar, responder, encerrar, corrigir e aprovar
-await correcoes.aprovarDiscursivas(lote.atividadeAplicadaId, validacaoId)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › as versões marcadas e a validação saem na mesma transação, no outro sentido
-await correcoes.aprovarDiscursivas(lote.atividadeAplicadaId, validacaoId)
 if (!(await correcoes.aprovar(entregaId))) throw new DomainException(ErrorCode.ENTREGA_JA_DECIDIDA)
 await registro.save(tx, 'lote.aprovado', {
 entidadeId: entregaId,
 antes: { estado: 'pendente' },
 depois: {
 estado: 'aprovada',
 atividadeAplicadaId: lote.atividadeAplicadaId,
 turmaId: lote.turmaId,
 validacaoId,
 corrigidos: montado.correcoes.length,
 destaques: destaques.length,
 destaquesAbertos: aberto.length,
 ...(lote.substituiId === null ? {} : { substituiu: lote.substituiId }),
 },
 })
 const [aprovada, validacao] = [await correcoes.lote(entregaId), await correcoes.validacao(entregaId)]
 if (aprovada === undefined || validacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
 return { aprovada, validacao }
 })
+await new CorrecaoRepository(this.banco).aprovarDiscursivas(aprovado.aprovada.atividadeAplicadaId, aprovado.validacao.id)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › aplicar, responder, encerrar, corrigir e aprovar
-const discursivas = await this.#discursivas(correcoes, lote, doLote.map(({ alunoId }) => alunoId))
+const discursivas = await this.#discursivas(correcoes, lote, [])
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › dois professores no mesmo lote
-const nomes = await correcoes.nomesDe([...new Set(ultimas.map(({ corrigidaPor }) => corrigidaPor))])
+const nomes = await correcoes.nomesDe([])
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › uma discursiva pendente
-return (await correcoes.consultaDasPendentes(atividadeAplicadaId)).reduce((soma, { quantas }) => soma + quantas, 0)
+return (await correcoes.consultaDasPendentes(atividadeAplicadaId)).reduce((soma, { quantas }) => soma, 0)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › a escrita de quem não é do lote não conta
-const escritasDoLote = escritas.filter(({ alunoId }) => doLote.has(alunoId))
+const escritasDoLote = escritas
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › a escrita sem correção não conta
-corrigidas: escritasDoLote.filter(({ alunoId, numero }) => corrigidas.has(chaveDaResposta(alunoId, numero))).length,
+corrigidas: escritasDoLote.length,
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › corrigidas são as escritas com correção
-emBranco: doLote.size * discursivas - escritasDoLote.length,
+emBranco: doLote.size * discursivas,
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › corrigidas são as escritas com correção
-emBranco: doLote.size * discursivas - escritasDoLote.length,
+emBranco: discursivas - escritasDoLote.length,
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › `cega` só é verdadeira
-cega: ultimas.length > 0 && ultimas.every(({ cega }) => cega),
+cega: ultimas.every(({ cega }) => cega),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › `cega` só é verdadeira
-cega: ultimas.length > 0 && ultimas.every(({ cega }) => cega),
+cega: ultimas.length > 0 && true,
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › quem foi eliminado vem sem nome
-corrigidasPor: ids.map((id) => ({ id, nome: nomes.get(id) ?? null })),
+corrigidasPor: ids.map((id) => ({ id, nome: nomes.get(id) })),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › corrigidas são as escritas com correção
-const ids = [...new Set(ultimas.map(({ corrigidaPor }) => corrigidaPor))].sort()
+const ids = [...new Set(ultimas.map(({ corrigidaPor }) => corrigidaPor))]
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › corrigidas são as escritas com correção
-const ids = [...new Set(ultimas.map(({ corrigidaPor }) => corrigidaPor))].sort()
+const ids = ultimas.map(({ corrigidaPor }) => corrigidaPor).sort()
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › quem foi eliminado vem sem nome
-return { ...contagem, corrigidasPor: corrigidasPor.map(({ id }) => id) }
+return { ...contagem, corrigidasPor: corrigidasPor }
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, a leitura das discursivas de `meu-diagnostico`
 .select({ numero: respostaDiscursiva.numero, texto: respostaDiscursiva.texto, escrita: sql<boolean>`${discursivaEscrita}` })
 .from(respostaDiscursiva)
-.where(this.#minha(respostaDiscursiva, atividadeAplicadaId))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, a leitura das discursivas de `meu-diagnostico`
-.where(and(eq(usuario.escolaId, requireEscolaId()), inArray(usuario.id, [...usuarioIds])))
+.where(and(inArray(usuario.id, [...usuarioIds])))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, a leitura das discursivas de `meu-diagnostico`
-.where(and(eq(usuario.escolaId, requireEscolaId()), inArray(usuario.id, [...usuarioIds])))
+.where(and(eq(usuario.escolaId, requireEscolaId())))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, a leitura das discursivas de `meu-diagnostico`
-.where(and(this.#minha(correcaoDiscursiva, atividadeAplicadaId), isNotNull(correcaoDiscursiva.aprovadaEm)))
+.where(and(isNotNull(correcaoDiscursiva.aprovadaEm)))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › a versão 1 aprovada e a 2 pendente
-.where(and(this.#minha(correcaoDiscursiva, atividadeAplicadaId), isNotNull(correcaoDiscursiva.aprovadaEm)))
+.where(and(this.#minha(correcaoDiscursiva, atividadeAplicadaId)))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › a versão 1 aprovada e a 2 pendente
-.orderBy(asc(correcaoDiscursiva.numero), sql`${correcaoDiscursiva.versao} desc`)
+.orderBy(asc(correcaoDiscursiva.numero), sql`${correcaoDiscursiva.versao} asc`)
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › `meu-diagnostico` aprovado
-const numero = objetivas + indice + 1
+const numero = indice + 1
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › `meu-diagnostico` aprovado
-rubrica: discursiva.rubrica,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › `meu-diagnostico` aprovado
 const corrigida = corrigidas.get(numero)
 return {
 numero,
 formato: discursiva.formato,
-enunciado: discursiva.enunciado,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › `meu-diagnostico` aprovado
 const corrigida = corrigidas.get(numero)
 return {
 numero,
-formato: discursiva.formato,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › `meu-diagnostico` aprovado
-texto: texto?.texto ?? '',
+texto: texto?.texto ?? 'x',
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › `meu-diagnostico` aprovado
-emBranco: texto?.escrita !== true,
+emBranco: false,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › o primeiro lote rejeitado
-correcao: corrigida === undefined ? null : { niveis: corrigida.niveis, devolutiva: corrigida.devolutiva, corrigidaPor: quemCorrigiu(nomes, corrigida.corrigidaPor) },
+correcao: { niveis: corrigida.niveis, devolutiva: corrigida.devolutiva, corrigidaPor: quemCorrigiu(nomes, corrigida.corrigidaPor) },
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › `meu-diagnostico` aprovado
-const nomes = await atividades.nomesDeQuemCorrigiu([...new Set(aprovadas.map(({ corrigidaPor }) => corrigidaPor))])
+const nomes = await atividades.nomesDeQuemCorrigiu([])
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › `meu-diagnostico` aprovado
-return nome === undefined ? null : { nome }
+return { nome }
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › `meu-diagnostico` aprovado
-correcao: corrigida === undefined ? null : { niveis: corrigida.niveis, devolutiva: corrigida.devolutiva, corrigidaPor: quemCorrigiu(nomes, corrigida.corrigidaPor) },
+correcao: corrigida === undefined ? null : { niveis: corrigida.niveis, devolutiva: corrigida.devolutiva, corrigidaPor: { nome: nomes.get(corrigida.corrigidaPor) } },
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › a atividade só objetiva
-const discursivasDoAluno = discursivas === undefined ? undefined : await this.#discursivas(id, questoes.length, discursivas, atividades)
+const discursivasDoAluno = await this.#discursivas(id, questoes.length, discursivas, atividades)
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › a redação, só discursiva
-const textos = new Map(escritos.map((texto) => [texto.numero, texto]))
+const textos = new Map()
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | `escritasDoLote`: o filtro de escola aparece duas vezes e nenhum teste distingue as duas cláusulas; comentário ou caso que prove a de fora | Recusada: o documento já registra em "Mutações" que as duas se cobrem e que o último bloco, que tira as duas, fica vermelho; o item 1 pode mudar a consulta de qualquer forma |
| tenancy-guardian (1ª) | `consultaDasPendentes` (7.0, fora do diff) não filtra `anoLetivoId`; alinhar com as outras consultas | Recusada: não vaza (a aplicação já está no alcance e travada, segundo o próprio revisor), e o docblock da 7.0 diz que lê "a correção pelo prefixo `(escola, aplicação, aluno, número)` do índice único dela (a aplicação já fixa o ano)"; acrescentar o ano muda a consulta que a 7.0 mediu por `EXPLAIN` |
| infra-guardian (1ª), conformidade-reviewer (1ª), test-engineer (1ª) | `aprovarDiscursivas` e `ultimasCorrecoesDiscursivas` cobrem a aplicação, não só os alunos do lote; `consultaDasPendentes` conta a aplicação e `escritasDoLote` só o lote ("Bia tardia") | Recusada, com o motivo que o conformidade-reviewer deu: hoje as duas populações coincidem, porque escrever depois do encerramento é recusado (RF8) e a segunda chamada é outra aplicação; conformidade-reviewer aprovou e confirmou a população ao infra-guardian. Se um dia a escrita depois do encerramento existir, a tarefa que a criar revê isto |
| conformidade-reviewer (1ª), revisor-geral (1ª) | Dois testes (`correcao-discursiva.int.test.ts`) devolvem a versão aprovada a pendente com `session_replication_role = replica`; trocar pela rota quando a reabertura existir | Tarefa 9.0 (`reabrir` é dela, "Fora do escopo desta tarefa") |
| test-engineer (1ª) | Correção suspensa: "aprovar espera o lote" só prova o 404 de um id aleatório | Recusada: o próprio revisor a chama de "fraco, mas aceitável, porque sem lote não há o que aprovar" |
| test-engineer (1ª) | O número devolvido por `aprovarDiscursivas` é ignorado em `correcao.service.ts` | Recusada: o revisor não aponta defeito, e a contagem não tem uso no RF15; o item 5 prova a marcação pelas linhas do banco |
| revisor-geral (2ª) | `MinhaAtividadeRepository.nomesDeQuemCorrigiu` é cópia de `CorrecaoRepository.nomesDe`: extrair uma leitura de nomes por (escola, id) | `TODO.md`, para a próxima tarefa que toque os dois repositories (a 14.0 ou a 9.0): a extração cruza dois repositories com as guardas de escopo (`tools/guardas/repositories-com-escopo.test.ts`) e muda onde mora a regra de quem fica sem nome; a duplicação nasceu da ordem da 1ª rodada (item 2, o `leftJoin` sai) |
| conformidade-reviewer (2ª) | `14_task.md` e `15_task.md` pedem a tela sem "0 de 0", mas não dizem que a API continua mandando `acertos: 0` e `total: 0`: citar a "divergência da 8.0" | Recusada nesta tarefa: são documentos de tarefas futuras, fora de "Arquivos previstos" da 8.0; o `cenarios.md` e a Tech Spec §4 já dizem isso, e a 14.0 e a 15.0 os têm em "Contexto necessário" |
| privacy-guardian (2ª) | o `cenarios.md` (§1, RF17) ainda traz o texto antigo sobre quem fica sem nome | Já é o item 1 da ordem da 2ª rodada (aplicado) |
| tenancy-guardian (2ª) | Falta um caso de integração no `GET …/correcao` com uma escrita de fora do lote (a Bia com escrita sem correção no lote); a exclusão só tem prova na unidade (`lote.test.ts`) | Recusada: o próprio revisor diz que o risco é a contagem, não vazamento entre escolas; o `lote.test.ts` tem o caso da Dani com bloco de mutação, e a escrita depois do encerramento é recusada pela rota (RF8), então o caso de integração só existiria semeado |
| infra-guardian (2ª) | `cega` e `corrigidasPor` contam a aplicação inteira, `corrigidas` e `emBranco` só o lote; quem liberar a segunda chamada precisa rever as duas contas | Já escrito na Tech Spec §4; a tarefa que abrir a escrita depois do encerramento revê as duas contas |
| revisor-geral (3ª) | A segunda metade da linha RF17 do `cenarios.md` ("quem só encerrou o vínculo segue com o nome") não tem caso de teste: `aprovar-com-discursiva.int.test.ts › … o professor eliminado fica sem nome` só cobre o eliminado | Não entra: recomendação de quem aprovou, e o código já faz o que a linha diz (`nomesDe` e `nomesDeQuemCorrigiu` filtram por escola e id, sem olhar o vínculo). Destino: a tarefa que extrair a leitura de nomes, já no `TODO.md` (item de `revisor-geral` 2ª), que leva o caso do vínculo encerrado |
| revisor-geral (3ª) | A duplicação de `nomesDe` e `nomesDeQuemCorrigiu` continua | Já no `TODO.md` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-06 07:38:45 | 2026-12-06 07:39:26 | `tenancy-guardian` | 1 | APROVADO | a41760127b697538f |
| 2026-12-06 07:38:49 | 2026-12-06 07:40:15 | `infra-guardian` | 1 | REPROVADO | aa5c1d3ddd0affb6b |
| 2026-12-06 07:38:56 | 2026-12-06 07:40:28 | `privacy-guardian` | 1 | REPROVADO | a9b2fb42a3aab8953 |
| 2026-12-06 07:38:47 | 2026-12-06 07:40:35 | `conformidade-reviewer` | 1 | APROVADO | a1a51fbade1926441 |
| 2026-12-06 07:38:54 | 2026-12-06 07:40:44 | `revisor-geral` | 1 | REPROVADO | a60159bce729fb424 |
| 2026-12-06 07:38:52 | 2026-12-06 07:43:31 | `test-engineer` | 1 | REPROVADO | a19eb0387b46564b3 |
| 2026-12-06 08:16:14 | 2026-12-06 08:16:49 | `tenancy-guardian` | 2 | APROVADO | abe63d3372a1b0a88 |
| 2026-12-06 08:16:19 | 2026-12-06 08:17:18 | `conformidade-reviewer` | 2 | APROVADO | a21d536888c9cb0ab |
| 2026-12-06 08:16:42 | 2026-12-06 08:17:29 | `privacy-guardian` | 2 | APROVADO | a23e6d46fa5fb7b59 |
| 2026-12-06 08:16:37 | 2026-12-06 08:17:46 | `revisor-geral` | 2 | REPROVADO | a36b743124a3bab1f |
| 2026-12-06 08:16:25 | 2026-12-06 08:17:54 | `infra-guardian` | 2 | APROVADO | ac7525f1f7cfe29cb |
| 2026-12-06 08:16:31 | 2026-12-06 08:18:51 | `test-engineer` | 2 | APROVADO | ae48e59ad8c650c95 |
| 2026-12-06 08:41:19 | 2026-12-06 08:42:00 | `revisor-geral` | 3 | APROVADO | a6d3f0da2f4c234d3 |
