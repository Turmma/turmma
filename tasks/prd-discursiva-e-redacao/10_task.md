# Tarefa 10.0 — O texto do aluno só chega ao professor e ao titular

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 8.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `llm-integrator`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

Nenhum código de IA alcança as tabelas da discursiva (guarda), e uma frase sentinela escrita pelo aluno não aparece em nenhuma
entrada de modelo, log, `apresentado` ou relatório; o Tutor não recebe a discursiva nem o lote de `total = 0`; a governança não o
conta como gerado por IA; e o arquivo do titular traz o texto e as correções aprovadas, sem o autor.

## Contexto necessário

- `techspec.md` §7 ("Arquivo do titular"), §7b (a) a (e)
- **A leitura das duas tabelas no arquivo e o caso de `arquivo-do-titular.int.test.ts` entram na 1.0** (`techspec.md` §7,
  "Arquivo do titular", divergência da 1.0 de 05/12): a 10.4 não as reescreve; confere que o arquivo segue certo com as versões
  gravadas pelas rotas da 9.0 e completa o que faltar
- `prd.md` RF10, §6 (as duas primeiras regras), §8, §9
- `cenarios.md` §1 (RF10 a linha do `turno.command`; RF17/D66; §7b(d) a parte da governança), §4 inteira, §5 (arquivo do titular)
- `revisao-spec.md`, rodada 5, a primeira recomendação (o nome da ação de auditoria passa; `from correcao_discursiva` falha); rodada
  2: o import pelo barril `@educa/core`; o arquivo do professor só com o ato
- `.claude/rules/20` (itens 9, 12, 19; D85), `30`, `70` (itens 2a, 4d, 5, 6)
- Código: `tools/guardas/envio-da-tentativa-unico.ts` (o modelo de guarda que lê a árvore e falha quando o alvo some);
  `apps/api/src/tutor/turno.command.ts` (`questaoSemGabarito`, `memoriaDoTrabalho:89`); `packages/shared/src/time/funcoes.ts:48`
  (`fazSozinha` da correção); `docs/aia/correcao-de-objetiva.md` (N5); `packages/core/src/titular/leitura-do-titular.ts:395`
  (`resposta_atividade`, o modelo da entrada)

## Subtarefas

- [x] 10.1 — `tools/guardas/discursiva-fora-da-ia.ts`, que o teste dela roda sobre a árvore real, como `envio-da-tentativa-unico`: recebe a lista de arquivos e
  falha se um arquivo fora dos permitidos (§7b(a)) importa as tabelas ou `atividade/discursiva/`, também pelo barril, ou escreve
  `resposta_discursiva` ou `correcao_discursiva` em SQL; um caso por pasta proibida, e os processadores de IA de
  `apps/worker/src/processors/` listados pelo que importam de `packages/core/src/ia/`
- [x] 10.2 — `turno.command`: o número de uma discursiva não vira questão do Tutor; a memória (D66) não traz o lote de `total = 0`
  nem o total 0; o mesmo no histórico do destaque que a API devolve
- [x] 10.3 — Governança e dossiê: o lote de `total = 0` não conta como gerado por IA; o `fazSozinha` da correção e a AIA N5 dizem
  que, na discursiva, a função só conta e confere o vazio, sem julgar o conteúdo
- [x] 10.4 — Arquivo do titular: as duas tabelas no do aluno e no da coordenação (toda versão aprovada, a substituída também; a
  pendente como "em validação pelo professor", sem conteúdo; sem `corrigida_por`); no do professor, só o ato
- [x] 10.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `tools/guardas/discursiva-fora-da-ia.ts` | novo |
| `tools/guardas/discursiva-fora-da-ia.test.ts` | novo |
| `tools/guardas/__fixtures__/discursiva-fora-da-ia/` | novo |
| `apps/api/src/tutor/turno.command.ts` | não muda (`questaoSemGabarito` já lê só `questoes`); o caso novo está em `turno.command.test.ts` |
| `apps/api/src/tutor/turno.command.test.ts` | alterado |
| `apps/api/src/tutor/tutor.repository.ts` | alterado (a memória, `total > 0`) |
| `packages/core/src/atividade/correcao-de-objetiva.repository.ts` | alterado (o histórico do destaque, `total > 0`) |
| `packages/shared/src/governanca/governanca.test.ts` | alterado |
| `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts` | alterado (o caso do histórico do destaque) |
| `apps/api/test/discursiva.fixture.ts` | novo (a redação e a mista aprovadas pelas rotas, para os testes de outros módulos) |
| `apps/api/src/tutor/tutor.int.test.ts` | alterado |
| `apps/api/src/governanca/governanca.int.test.ts` | alterado |
| `apps/api/src/governanca/governanca.repository.ts` | alterado |
| `packages/shared/src/time/funcoes.ts` | alterado |
| `packages/core/src/titular/leitura-do-titular.ts` | não muda (a leitura das duas tabelas é da 1.0) |
| `apps/api/test/arquivo-do-titular.int.test.ts` | alterado |
| `apps/api/src/atividade/discursiva/sentinela.int.test.ts` | novo |
| `TODO.md`, `techspec.md`, `cenarios.md` | alterados (a divergência e a recomendação) |
| `.claude/rules/70-conformidade-cne.md`, `docs/guia-do-desenvolvedor.md` | alterados (a guarda e a sentinela entram nas checagens, ordem da rodada 1) |
| `docs/aia/correcao-de-objetiva.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| guarda, cada pasta proibida: o import da tabela (direto e pelo barril), o de `atividade/discursiva/`, o SQL cru | unidade | falha | o permitido com os três passa | `tools/guardas/discursiva-fora-da-ia.test.ts` › cada pasta da IA, por forma de alcançar o texto, e › os permitidos passam com as três formas |
| guarda: `'correcao_discursiva.reaberta'` como texto | unidade | passa | `from correcao_discursiva` no mesmo arquivo falha | `tools/guardas/discursiva-fora-da-ia.test.ts` › o nome da ação de auditoria não é SQL |
| guarda: o alvo some (tabela renomeada, pasta movida) | unidade | falha, não se cala | | `tools/guardas/discursiva-fora-da-ia.test.ts` › o alvo some |
| sentinela de ponta a ponta: encerrar, corrigir, aprovar, Tutor numa objetiva, Assistente, relatório da correção, Analista | integração | fora de `execucao_agente.entrada`, do log, do `apresentado` e do relatório | a sentinela está no banco antes | `apps/api/src/atividade/discursiva/sentinela.int.test.ts` (o arquivo todo; o pedido ao modelo vem do `FakeModel`, porque `execucao_agente.entrada` guarda só `{ tarefa }`) |
| `?questao=6` (a discursiva da mista, depois das cinco objetivas) e `?questao=7` (a que não existe) | integração | o Tutor não recebe questão: `404` igual, sem gravar mensagem, sinal nem job | `?questao=5` (a última objetiva da mesma atividade) passa | `apps/api/src/tutor/tutor.int.test.ts › o número de uma discursiva não é questão para o Tutor…` e `turno.command.test.ts › a discursiva não é questão para o Tutor` |
| memória do aluno com a redação aprovada | integração | a entrada do turno sem esse lote nem total 0 | o lote da objetiva entra | `apps/api/src/tutor/tutor.int.test.ts › a redação aprovada (lote de total 0) não é resultado…` |
| histórico do destaque com a redação aprovada | integração | sem o lote de `total = 0` | o lote da objetiva aparece | `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › o lote de `total = 0` fora do histórico do destaque` |
| governança com um lote de `total = 0` aprovado | integração | não conta como gerado por IA | o lote misto conta | `apps/api/src/governanca/governanca.int.test.ts › discursiva-e-redacao 10.0: o lote de `total = 0`…` e `packages/shared/src/governanca/governanca.test.ts › o que a coordenação lê sobre cada função…` (o `fazSozinha`) |
| arquivo do aluno e da coordenação | integração | texto, aprovada, substituída; a pendente sem conteúdo; sem `corrigida_por` | as versões semeadas no banco (a 9.0 corre ao lado) | `apps/api/test/arquivo-do-titular.int.test.ts › a discursiva e a redação gravadas pelas rotas › a redação que a rota de aprovação marcou entra no arquivo do aluno…` (e os da 1.0, com as versões semeadas) |
| arquivo do professor | integração | só o ato, sem aluno, nível nem devolutiva | | `apps/api/test/arquivo-do-titular.int.test.ts › a discursiva e a redação gravadas pelas rotas › o professor que corrigiu a redação leva só o ato…` |

## Como testar

- Guarda: `tools/guardas/envio-da-tentativa-unico.test.ts › importar, chamar, reexportar… não é cópia` (46) e `› com a função no
  core…` (69), `› o arquivo da função apagado reprova, sem lançar` (74) e `› a tela do aluno apagada reprova…` (102); fixtures na forma mais provável do repositório (pergunta 3).
- Tutor: `apps/api/src/tutor/tutor.int.test.ts › o lote aprovado pela rota da professora entra na memória…` (684);
  `turno.command.test.ts` (`questaoSemGabarito`).
- Governança: `apps/api/src/governanca/governanca.int.test.ts › correcao-e-atencao 2.0: o lote substituído conta…` (162).
- Titular: `apps/api/test/arquivo-do-titular.int.test.ts › o aluno: cada tabela que ele tem aparece…` (518) e `› o ato do professor
  sobre outro aluno entra sem o dado do aluno…` (740).
- Sentinela: `SENTINELA-<uuid>` única por teste; o log capturado como em `apps/api/test/error.int.test.ts`.
- Comando: `npx vitest run tools/guardas/discursiva-fora-da-ia.test.ts` e `npx vitest run --project integracao
  apps/api/src/atividade/discursiva/sentinela.int.test.ts apps/api/test/arquivo-do-titular.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

1. **Mutação de cada cláusula:** um bloco por termo do diff de produção (seção "Mutações"): o `gt(correcao.total, 0)` da memória do Tutor e o do histórico do destaque, o `not exists (… total = 0)` da governança e as duas frases do `fazSozinha`. A guarda de `tools/` tem as suas mutações pelas fixtures (um caso por pasta, por forma e por permitido), e o resto dela está em "Sem bloco".
2. **O texto na tela:** nenhum; a tarefa não tem tela (as telas são da 14.0 e da 15.0). O `fazSozinha` é o texto que a coordenação lê na tela de governança, e tem o `toMatch` do teste.
3. **O que distingue está no teste:** a redação (`total = 0`) e a objetiva (`total > 0`) do mesmo aluno no mesmo teste, na memória, no histórico e na governança; o lote misto conta como gerado pela IA e a redação não; a pasta proibida × o permitido × o vizinho legítimo (o nome de ação de auditoria em texto, o nome numa propriedade), na guarda.
4. **Checagem anterior que responde antes:** o número da discursiva cai no mesmo `404` do número que não existe (o `alcance` do turno), sem gravar mensagem nem execução; o caso confere as duas tabelas.
5. **Asserção olha o resultado:** o pedido que o modelo de mentira recebeu (a sentinela), as linhas das tabelas da IA, do log e da auditoria, a `entrada.memoria` do `comando.preparar`, o histórico devolvido pelo destaque, os números da governança e as linhas do documento do arquivo.
6. **Guarda nova:** `tools/guardas/discursiva-fora-da-ia.ts`, rodada pelo `.test.ts` sobre a árvore real (apps e packages). Falha se o schema, a pasta da discursiva ou o barril somem. Fora do alcance dela, a revisão (`conformidade-reviewer`) garante que o serviço de um módulo permitido não repassa o texto à IA; o que cobre isso é a sentinela.
7. **Comentário que afirma o que o código não faz:** os comentários do `leftJoin` da memória, do histórico e do `numeros` dizem o que cada um exclui, e cada um tem o caso e o bloco que o tira. O texto da AIA (N5) e o `fazSozinha` dizem o que a função faz na discursiva (conta e confere o vazio), e é o que o código faz: não há leitura do texto em `correcao/` (`escritasDaAplicacao` devolve só aluno e número).
8. **Divergência:** a conta do lote de `total = 0` mora no repository (e não no comando do Tutor), e o `turno.command.ts` não muda; a Tech Spec §7b(d) e o `cenarios.md` §1 ganham a divergência com as mesmas palavras (tabela abaixo).
9. **Peça que já existe:** `envio-da-tentativa-unico.ts` (o modelo da guarda), `FakeModel` e `FilaDeIa` (o modelo de mentira e a fila), `montarEscolaComAssistente`, `rotasDaAtividade`, `aprovarOLote`, a leitura das duas tabelas do arquivo (1.0) e o `corrigirDiscursiva` da 7.0, reunidos em `apps/api/test/discursiva.fixture.ts` para os testes de outros módulos.
10. **Duas ao mesmo tempo:** nenhuma: as contas são de leitura, e a aprovação concorrente é da 8.0.
11. **Linha da tabela → caso:** a coluna "Caso" acima.
12. **Expressão nova de SQL que o runbook roda:** a subconsulta `not exists` da governança (`numeros`) é SQL nova, de uma agregação do ano letivo, e entra pelo único índice de `correcao` que serve a ela, `correcao_uma_por_aluno_no_lote (escola_id, entrega_id, aluno_id)`; `docs/runbook.md` não muda. O `gt(correcao.total, 0)` é filtro sobre linhas que o índice já devolve.
13. **Documento que descreve a regra antiga:** `docs/aia/correcao-de-objetiva.md` (N5, "no MVP, não existe item discursivo") e o `fazSozinha` mudam nesta tarefa; `grep -rn "não existe item discursivo" docs` não acha mais nada.

## Fora do escopo desta tarefa

O que a tela mostra do lote de `total = 0` (14.0, 15.0); "Como estou indo" na tela (15.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A conta do lote de `total = 0` fica nas consultas (`TutorDoAlunoRepository.trabalhos`, `CorrecaoDeObjetivaRepository.historicoAprovado` e `GovernancaRepository.numeros`), e o `turno.command.ts` não muda | um lugar só serve ao comando e à rota `GET /v1/tutor/memoria`, e ao cálculo do lote e ao histórico do destaque; no comando, a rota e o turno teriam duas contas | `techspec.md` §7b(d), `cenarios.md` §4 (a nota da 10.0, no fim da seção) |
| A sentinela confere o pedido que o modelo de mentira recebeu, e não `execucao_agente.entrada` | a entrada gravada guarda só `{ tarefa }`: nada ali poderia conter o texto | `cenarios.md` §4 (a mesma nota) |
| `apps/api/src/atividade/atividade.module.ts` e o barril do core entram nos permitidos da guarda | a fiação dos controllers da discursiva importa a pasta; sem isso a guarda acusaria a própria arquitetura | `techspec.md` §7b(a), `cenarios.md: não descreve` (a fiação do módulo é de desenho) |
| O artefato escrito à mão segue contado como gerado por IA | a Tech Spec manda tirar só o lote de `total = 0`; o resto vai a `TODO.md` | `TODO.md` (tarefa 10.0), `cenarios.md: não descreve` (a conta da governança sobre o artefato à mão é decisão em aberto) |

## Mutações

Sete blocos, um por termo do diff de produção que tem condição, cada um aplicado com o caso citado isolado e todos vermelhos (rodados à mão antes do portão): o `gt(correcao.total, 0)`, o `entregaId` e o `alunoId` do `leftJoin` da memória (o do `alunoId` é do caso dos dois alunos no mesmo lote, que a tarefa acrescentou) e o `gt` do histórico do destaque, o `total = 0` e o `entrega_id` da subconsulta `not exists` da governança, e a frase nova do `fazSozinha`.

## Sem bloco

`--faltando: 85 itens`: 2 são os termos de escola e de ano do `leftJoin` da memória (abaixo), e 83 são termos da guarda `tools/guardas/discursiva-fora-da-ia.ts` (abaixo; código de `tools/`). Nenhum é de `apps/*/src` ou `packages/*/src` fora dos que o primeiro item explica.

- `eq(correcao.escolaId, entrega.escolaId)` e `eq(correcao.anoLetivoId, entrega.anoLetivoId)` no `leftJoin` da memória: com `entregaId` e `alunoId` o join já aponta a correção do mesmo lote e do mesmo aluno, e tirar qualquer dos dois não muda o resultado (rodado: os casos seguem verdes). O escopo do repository vem do contexto (regra 10) e o teste de isolamento do módulo roda sobre ele.
- `correcao_do_lote.escola_id = entrega.escola_id` e `correcao_do_lote.ano_letivo_id = entrega.ano_letivo_id`, na subconsulta da governança: com `entrega_id = entrega.id` (UUID, único no banco) a subconsulta já aponta a correção do mesmo lote, e tirar qualquer dos dois termos não muda o resultado (rodado: o caso segue verde). Ficam por escrito para a regra 10 (todo acesso a tabela de domínio leva a escola e o ano), e a guarda `tools/guardas/repositories-com-escopo.test.ts` roda sobre o arquivo.
- `tools/guardas/discursiva-fora-da-ia.ts`: código de `tools/`, fora da exigência de bloco (RF17 vale para `apps/*/src` e `packages/*/src`). O teste dela tem um caso por pasta proibida, por forma de alcançar o texto, por permitido e por alvo que some, e o `--faltando` lista a guarda por termo; cada termo é um `if` da árvore do TypeScript com caso próprio nas fixtures (`tools/guardas/__fixtures__/discursiva-fora-da-ia/`).
- A leitura do `leftJoin` com `gt(...)` no `historicoAprovado` e na memória conta em um bloco cada, e o `numeros` conta em dois: a linha de SQL é uma só, e o `--faltando` a lista pelos termos que o bloco altera.

```mutacao
arquivo: apps/api/src/tutor/tutor.repository.ts
teste: apps/api/src/tutor/tutor.int.test.ts › a redação aprovada
-.leftJoin(correcao, and(eq(correcao.escolaId, entrega.escolaId), eq(correcao.anoLetivoId, entrega.anoLetivoId), eq(correcao.entregaId, entrega.id), eq(correcao.alunoId, tentativaAtividade.alunoId), gt(correcao.total, 0)))
+.leftJoin(correcao, and(eq(correcao.escolaId, entrega.escolaId), eq(correcao.anoLetivoId, entrega.anoLetivoId), eq(correcao.entregaId, entrega.id), eq(correcao.alunoId, tentativaAtividade.alunoId)))
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › o destaque aberto depois de uma redação aprovada traz o lote da objetiva no histórico
-gt(correcao.total, 0),
```

```mutacao
arquivo: apps/api/src/governanca/governanca.repository.ts
teste: apps/api/src/governanca/governanca.int.test.ts › discursiva-e-redacao 10.0
-where correcao_do_lote.escola_id = entrega.escola_id and correcao_do_lote.ano_letivo_id = entrega.ano_letivo_id and correcao_do_lote.entrega_id = entrega.id and correcao_do_lote.total = 0
+where correcao_do_lote.escola_id = entrega.escola_id and correcao_do_lote.ano_letivo_id = entrega.ano_letivo_id and correcao_do_lote.entrega_id = entrega.id and correcao_do_lote.total < 0
```

```mutacao
arquivo: apps/api/src/governanca/governanca.repository.ts
teste: apps/api/src/governanca/governanca.int.test.ts › discursiva-e-redacao 10.0
-where correcao_do_lote.escola_id = entrega.escola_id and correcao_do_lote.ano_letivo_id = entrega.ano_letivo_id and correcao_do_lote.entrega_id = entrega.id and correcao_do_lote.total = 0
+where correcao_do_lote.escola_id = entrega.escola_id and correcao_do_lote.ano_letivo_id = entrega.ano_letivo_id  and correcao_do_lote.total = 0
```

```mutacao
arquivo: packages/shared/src/time/funcoes.ts
teste: packages/shared/src/governanca/governanca.test.ts › o que a coordenação lê sobre cada função está em português comum
-fazSozinha: 'Corrige as questões objetivas, monta o diagnóstico por habilidade e o relatório por questão, e avisa o professor. Na discursiva e na redação só conta e confere se a resposta ficou em branco, sem julgar o conteúdo: quem corrige é o professor.',
+fazSozinha: 'Corrige as questões objetivas, monta o diagnóstico por habilidade e o relatório por questão, e avisa o professor.',
```

```mutacao
arquivo: apps/api/src/tutor/tutor.repository.ts
teste: apps/api/src/tutor/tutor.int.test.ts › só o lote aprovado entra
-.leftJoin(correcao, and(eq(correcao.escolaId, entrega.escolaId), eq(correcao.anoLetivoId, entrega.anoLetivoId), eq(correcao.entregaId, entrega.id), eq(correcao.alunoId, tentativaAtividade.alunoId), gt(correcao.total, 0)))
+.leftJoin(correcao, and(eq(correcao.escolaId, entrega.escolaId), eq(correcao.anoLetivoId, entrega.anoLetivoId), eq(correcao.alunoId, tentativaAtividade.alunoId), gt(correcao.total, 0)))
```

```mutacao
arquivo: apps/api/src/tutor/tutor.repository.ts
teste: apps/api/src/tutor/tutor.int.test.ts › dois alunos no mesmo lote
-.leftJoin(correcao, and(eq(correcao.escolaId, entrega.escolaId), eq(correcao.anoLetivoId, entrega.anoLetivoId), eq(correcao.entregaId, entrega.id), eq(correcao.alunoId, tentativaAtividade.alunoId), gt(correcao.total, 0)))
+.leftJoin(correcao, and(eq(correcao.escolaId, entrega.escolaId), eq(correcao.anoLetivoId, entrega.anoLetivoId), eq(correcao.entregaId, entrega.id), gt(correcao.total, 0)))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian 1ª | No lote com objetivas o `not exists` lê todas as correções do lote a cada `numeros()`; guardar um `EXPLAIN (ANALYZE, BUFFERS)` com um ano inteiro (cerca de 1.500 lotes) ou trocar por um `exists` com `limit 1` que já testa `total = 0` | `TODO.md`: muda a consulta, e o custo hoje é aceitável numa tela de coordenação fora do pico; reabrir se a tela passar a ser consultada com frequência |
| tenancy-guardian 1ª | O `innerJoin(entrega, …)` de `consultaDoHistorico` (`correcao-de-objetiva.repository.ts:174`) prende só escola e id, sem `anoLetivoId`; já era assim e não vaza | `TODO.md`: pré-existente, o revisor mesmo manda para tarefa futura |
| privacy-guardian 1ª, test-engineer 1ª | No arquivo do titular, a versão pendente e a substituída são criadas por `insert` direto: trocar pela rota de reabrir quando a 9.0 entrar | Tarefa 9.0 (a que entrega a rota), com item no `TODO.md` e dono; a divergência já está declarada ("a 9.0 corre ao lado") |
| privacy-guardian 1ª, llm-integrator 1ª | A guarda não pega o acesso por apelido computado (`core['respostaDiscursiva' + '']`); o limite precisa continuar escrito no cabeçalho | Nada a fazer: o limite já está declarado no cabeçalho do arquivo, e a sentinela cobre esse caminho em execução |
| privacy-guardian 1ª | Item do `TODO.md` do artefato à mão é de conformidade, só contexto | Sem ação: contexto para o `conformidade-reviewer`, que o recebeu |
| llm-integrator 1ª, conformidade-reviewer 1ª | A lista da governança (`entregas`) ainda mostra o lote de `total = 0` como `correcao_de_objetiva`, e o artefato escrito à mão soma em "gerado pela IA": decidir antes de a tela da 14.0 ou o dossiê (D61) exibirem | Item já aberto no `TODO.md` (dono: Arquiteto), mais a 14.0 e a 15.0 para a lista; é decisão de produto, e a Tech Spec §7b(e) manda só tirar o lote |
| llm-integrator 1ª | Um turno do Tutor numa atividade mista, perguntando por uma objetiva depois de a discursiva ter texto, cobriria melhor um serviço que repasse o texto sem importar a tabela | `TODO.md`: caso novo de integração com o modelo falso, maior que poucas linhas; hoje a guarda e a sentinela do turno objetivo cobrem |
| conformidade-reviewer 1ª | `docs/agentes.md:151` diz que, em discursiva e redação, "a memória guarda a devolutiva do professor", o oposto do RF10 | `TODO.md` (dono: Arquiteto): alinhar o documento ou registrar como decisão da F9 é escolha de produto, e o código já é o mais restritivo |
| revisor-geral 1ª | `analista.repository.ts` (`recortesComLotes` e `lotesAprovadosDaTurma`) conta o lote de `total = 0` como lote aprovado | `TODO.md`, junto do item do artefato à mão (dono: Arquiteto): a Tech Spec não manda tirá-lo dali |
| llm-integrator 1ª | O bloco de mutação do `fazSozinha` testa só a frase nova | Sem ação: o revisor mesmo conclui "Está correto como está" |
| privacy-guardian 2ª | `tools/guardas/discursiva-fora-da-ia.ts:169` e `:103-104` diferenciam maiúscula de minúscula: `INSERT INTO RESPOSTA_DISCURSIVA` passa; usar a flag `i` e um caso com a tabela em maiúsculas | `TODO.md`: já existia antes desta rodada, muda a guarda e o teste dela, e a sentinela cobre o caminho em execução |
| privacy-guardian 2ª, conformidade-reviewer 2ª, llm-integrator 2ª, revisor-geral 2ª, test-engineer 2ª, tenancy-guardian 2ª | O item 4d da regra 70 ainda não cita `sentinela.int.test.ts` na "Checagem" | `TODO.md`: a próxima tarefa que tocar `.claude/rules/70-conformidade-cne.md`; não coube agora porque a base fixa de contexto passou de 40000 B |
| conformidade-reviewer 2ª | `governanca.int.test.ts:205`: a asserção `daOutra.geradoPorIa - antesDaOutra.geradoPorIa === 1` repete o comportamento a rever do artefato à mão; o comentário da linha 199 deveria cobrir as duas asserções | `TODO.md`, junto do item do artefato à mão (dono: Arquiteto): muda junto com a decisão |
| tenancy-guardian 2ª, revisor-geral 2ª, test-engineer 2ª | O caso da escola B prova o escopo da consulta de fora de `numeros`, e não o `escola_id` da subconsulta `not exists`; ajustar o comentário da linha 197 para dizer o que o caso prova | `TODO.md`: só comentário, sem risco |
| test-engineer 2ª | `aprovar-com-discursiva.int.test.ts:577-580`: o caso depende de a ordem por `correcao.id` (v7) seguir a ordem de criação; comentar isso | `TODO.md`: hoje é seguro, e só muda se os lotes passarem a ser gravados numa transação só |
| llm-integrator 2ª | Resolver os itens que dependem do Arquiteto (artefato à mão, lote de `total = 0` no Analista e na lista da governança, `docs/agentes.md:151`) antes de a 14.0 ou o dossiê (D61) exibirem os números | Já em `TODO.md`, com dono (Arquiteto) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-06 10:57:58 | 2026-12-06 10:58:32 | `tenancy-guardian` | 1 | APROVADO | a40389aa61b3b6b05 |
| 2026-12-06 10:58:01 | 2026-12-06 10:58:41 | `infra-guardian` | 1 | APROVADO | a9f2e1e4eaa3d7bc3 |
| 2026-12-06 10:57:43 | 2026-12-06 10:58:43 | `privacy-guardian` | 1 | APROVADO | a126d0e3aed83d90b |
| 2026-12-06 10:57:49 | 2026-12-06 10:58:43 | `llm-integrator` | 1 | APROVADO | a215bdebdcc50b36f |
| 2026-12-06 10:57:46 | 2026-12-06 10:59:19 | `conformidade-reviewer` | 1 | APROVADO | aef7d5600fc6d5378 |
| 2026-12-06 10:57:55 | 2026-12-06 10:59:45 | `revisor-geral` | 1 | APROVADO | a9ea0f0511b0755f0 |
| 2026-12-06 10:57:52 | 2026-12-06 10:59:49 | `test-engineer` | 1 | APROVADO | a110610029b937ebe |
| 2026-12-06 11:31:28 | 2026-12-06 11:31:52 | `llm-integrator` | 2 | APROVADO | aa7f4440e3a43b291 |
| 2026-12-06 11:31:16 | 2026-12-06 11:31:57 | `privacy-guardian` | 2 | APROVADO | a65b797b908fd976d |
| 2026-12-06 11:31:22 | 2026-12-06 11:31:57 | `conformidade-reviewer` | 2 | APROVADO | a97947ba1ab8c6e17 |
| 2026-12-06 11:31:46 | 2026-12-06 11:32:09 | `tenancy-guardian` | 2 | APROVADO | aa3fbbcd118df1681 |
| 2026-12-06 11:31:52 | 2026-12-06 11:32:12 | `infra-guardian` | 2 | APROVADO | aa87bdbb652425d62 |
| 2026-12-06 11:31:40 | 2026-12-06 11:32:25 | `revisor-geral` | 2 | APROVADO | a46058234f9955e13 |
| 2026-12-06 11:31:34 | 2026-12-06 11:32:51 | `test-engineer` | 2 | APROVADO | a5d1b0f1aaf91a33d |
