# Validação — correcao-e-atencao (F6d: a correção)

## Rodada 1 — 04/12/2026

**Escopo:** funcionalidade completa (tarefas 1.0 a 13.0)
**Commit validado:** `746c8dcf`
**Veredito: APROVADA COM RESSALVAS**

Fontes lidas: `docs/visao-produto.md`, `prd.md`, `techspec.md`, `cenarios.md`, `tasks.md` (critério de pronto),
`revisao-spec.md` (APROVADA na rodada 5), o bloco F6d do `ROADMAP.md`, as regras 00, 10, 20, 40, 60, 70 e 80, os 13
`N_task.md` com as seções "Revisões", e `achados/indice.md`. Código: os arquivos centrais de cada RF, lidos inteiros, e não
só o diff.

### 1. RF a RF

| RF | Situação | Código | Teste | Foto lida (`.processo/vitrine/`) |
|---|---|---|---|---|
| RF1 (destaques pela D88; "quase todos acertaram" por questão) | ATENDIDO | `packages/core/src/atividade/correcao-de-objetiva.ts:85` (`quaseTodosAcertaram`, 90% com pelo menos 5 corrigidos), `:129` (`destaquesDaTentativa`: em branco, fora do histórico, mesma alternativa; nada compara o aluno com a turma); `apps/api/src/atividade/correcao/lote.ts:95` (fato da questão, só no relatório) | `correcao-de-objetiva.test.ts`, `lote.test.ts`; `correcao.int.test.ts` › "o destaque não compara o aluno com a turma" (o aluno que erra só as questões que quase todos acertaram fica em `outras`) | `professora--professor-aprovar-…--computador-1/-2.png`, `…--celular-1..3.png`: aba Resumo, tabela "Por questão", aviso do gabarito errado. O lote da vitrine tem 1 aluno, então o rótulo "Quase todos acertaram" não aparece (é preciso ter 5 corrigidos): a regra está provada por teste, e a foto mostra a tabela que o recebe |
| RF2 (corrigir o gabarito → recorreção, volta a "para revisar", o anterior vale até reaprovar, dois registros, auditoria) | ATENDIDO | `apps/api/src/atividade/gabarito/gabarito.service.ts:55` (`corrigir`), `gabarito.repository.ts:70` (`aplicacaoNoAlcance`), `:102` (`lockArtefato`); `packages/core/src/atividade/encerramento.ts:108-117` (`corrigirLote`: `ja_no_gabarito`, `esperando_a_funcao`, pendente recalculado no lugar, aprovado ganha pendente com `substitui_id`); `apps/api/src/atividade/correcao/correcao.service.ts:258,282` (`#substituirOAprovado` antes de aprovar); `packages/core/src/atividade/lote-da-tela.ts:32`; `minha-atividade.service.ts:376-378` (o aluno lê `gabaritoDoLote`, nunca o efetivo) | `gabarito.int.test.ts` › "com 7A aprovada, 7B pendente e 7C aberta…", "pelo `:id` da versão adaptada…", "a auditoria `gabarito.corrigido` diz quem, o antes, o depois…"; `recorrecao.int.test.ts` › "o aprovado desatualizado ganha um pendente com `substitui_id`, e o aluno e o desempenho continuam lendo o aprovado…", "rejeitar o recorrigido deixa o aprovado valendo…"; `substituicao.int.test.ts` › "o anterior passa a `substituida` e o novo a `aprovada`, com duas validações e `substituiu` na auditoria…", "dois cliques ao mesmo tempo…"; `explicacao.int.test.ts` › "com o recorrigido ainda pendente nada muda para o aluno…"; `core/db/schema/correcao-e-atencao.int.test.ts` (o gatilho da D56 vale para `substituida`, e há um pendente e um aprovado por aplicação) | Antes: `professora--professor-aprovar-…--button-has-text-Corrigir-o-gabarito-nth-0--computador-1.png` e `…--celular-1.png` (diálogo com o gabarito de agora, o novo a escolher, as turmas atingidas e "o resultado anterior vale até a nova aprovação"). Depois, com a correção feita **pela tela** (questão 1, de A para B): `corrigido--computador-1.png`, `corrigido--celular-1.png` ("Esperando você", "Gabarito corrigido: questão 1, de A para B (Professora…, 04/12, 06h59)", "1 aluno mudou", "O resultado anterior vale até você aprovar", destaques "0 de 1, abra todos antes de aprovar"). No banco: o aprovado continua `aprovada`, e nasceu um `pendente` com `substitui_id` e `gabarito {1,1,2,3}`. O aluno continua vendo "A resposta é: A" (`contestou--computador.png`) |
| RF3 (o aluno contesta marcando a alternativa, sem texto livre, uma vez por questão, no ano da turma) | ATENDIDO | `apps/api/src/atividade/contestacao/contestacao.service.ts:48` (`contestar`), `:64` (`JA_CONTESTADA`); `contestacao.repository.ts:92` (`onConflictDoNothing` na chave escola, aplicação, aluno, questão); `packages/shared/src/atividade/contestacao.ts` (esquema estrito, só `questao` e `alternativa`); `apps/web/src/areas/aluno/contestacao/Contestar.tsx` (folha só com alternativas) | `contestacao.int.test.ts` › "contesta a questão 3 marcando a C… a segunda, marcando a D, é `JA_CONTESTADA`…", "a alternativa do gabarito, a alternativa fora de A a D… e a chave a mais: `ENTRADA_INVALIDA`", "com o lote pendente, rejeitado ou sem lote: `NAO_ENCONTRADO`", "a escola sem ano em curso: `NAO_ENCONTRADO`", "contestar duas vezes ao mesmo tempo: uma linha…", "quem está de fora…", "no repository, os ids da escola B no contexto da A…"; e2e `aluno-contestacao.spec.ts` (4 casos contra a API real) | `aluno--aluno-atividades-…--computador.png`, `…--celular-1/-2.png` ("Contestar esta questão" em cada questão); `aluno--…Contestar-esta-questão-nth-0--computador.png` e `…--celular-1.png` (folha "Qual você acha que é a resposta certa?", só B, C e D, **nenhum campo de texto**, "Quem dá a aula vai ver e responder aqui"). Enviada pela tela: `contestou--computador.png`, `contestou--celular-1.png` (a questão perde o botão e mostra a situação). Vazia: `vazia--aluno--aluno-atividades--computador.png` ("Nada para fazer agora", com o próximo passo) |
| RF4 (o professor vê as contestações na atividade e no lote; aceita levando ao RF2 ou recusa com justificativa que o aluno lê; corrigir aceita as abertas da alternativa nova) | ATENDIDO | `gabarito.repository.ts:171` (`aceitarAbertas`: questão **e** alternativa, nas aplicações da correção); `contestacao.service.ts:82` (`recusar`, com `where estado='aberta'`); `packages/core/src/atividade/situacao-da-contestacao.ts:15` (situação calculada na leitura); `apps/web/src/areas/aluno/contestacao/contestacao.ts` (frase por `situacao`) | `gabarito.int.test.ts` › "aceita as abertas da questão que marcaram a alternativa nova, nas duas turmas…; a de D, a de outra questão e a recusada não mudam"; `contestacao.int.test.ts` › "a que marca o gabarito que vale nasce `aceita`…", "contestar × corrigir…" (as duas ordens); `recusa.int.test.ts` › "lista as da aplicação… recusa com justificativa, e cada aluno lê só as dele…", "a justificativa vazia, de 7 ou de 501 caracteres é ENTRADA_INVALIDA…", "recusar a aceita ou a já recusada é CONTESTACAO_JA_DECIDIDA…", "duas recusas ao mesmo tempo…", "a aceita de C: pendente e rejeitado dão aceita_esperando…", "a recusada que marcou C… recusada_e_corrigida" | Contestação aberta criada pela tela do aluno (questão 2, marcando C): `recusar--computador-2.png`, `recusar--celular-2/-3.png` (diálogo "Recusar a contestação" com aluno, questão e alternativa à vista; "O aluno lê a sua justificativa…"; justificativa obrigatória, contador "0 de 500"; "Escreva sobre a questão, não sobre o aluno"; a seção "Contestações abertas" com "Aceitar" e "Recusar"). Sem contestação: `professora--professor-aprovar-…--computador-2.png` ("Nenhuma contestação nesta atividade. Quando um aluno contestar uma questão, ela aparece aqui."). Na atividade: `professora--professor-turmas-01a2407d-94a6-…--computador.png` e `…--celular.png` ("1 contestação aberta · Correção para revisar"); vazia: `vazia--professora--professor-turmas-01a2407d-95a7-…--celular.png`. A aceita pela correção: `contestou--computador.png` ("Aceita: o gabarito foi corrigido. O resultado muda quando quem dá a aula aprovar a nova correção."), e no banco `aceita`, ligada ao `gabarito_corrigido` |
| RF5 (etapas 2 a 6 da AIA da correção de objetiva; o que depende de advogado, marcado) | ATENDIDO | `docs/aia/correcao-de-objetiva.md`, etapas 2 a 6, com as marcas **[advogado]**, **[Joaquim]** e **[pendente]** reunidas em 6.8; a 6.5 descreve a suspensão como o código faz | Sem teste (é documento); `conformidade-reviewer` APROVADO na 13.0 | Sem tela |

**Telas que rolam a 1366 × 768 (saída da vitrine):** `/professor/aprovar/…?aba=resumo` mede 1971 px (2225 px com o quadro
do recorrigido, 2243 px com o diálogo da recusa), e `/aluno/atividades/…` mede 830 px. Nenhum RF da F6d diz que só o miolo
rola. A rolagem de `Aprovar` vem de antes da F6d e está no `TODO.md` com dono (triagem do Arquiteto na 10.0, R10 de
`docs/interface.md`). Os 830 px do resultado do aluno também estão no `TODO.md` (frontend-reviewer, 12.0). Não rebaixam RF.

**Defeitos da lista do frontend-reviewer nas fotos:** nenhum bloqueante.
- A 360 px não há rolagem horizontal nem texto sobreposto.
- Os alvos de toque têm o tamanho de botão do sistema.
- A ação oficial ("Corrigir o gabarito", "Recusar") mostra o que se decide: questão, alternativa de agora e nova, turmas,
  aluno.
- A saída de IA leva "Assistente · correção de objetiva" com o selo IA.
- Os estados vazios dizem o próximo passo.
- O título cortado com reticências em "Atividades da turma" a 360 px já está no `TODO.md` (10.0, rodada 2).

Provas de mutação (cada uma restaurada com `git checkout -- <arquivo>`; a árvore terminou limpa):

| RF | Cláusula removida | Teste que ficou vermelho |
|---|---|---|
| RF4 / regra 70 | `eq(contestacaoDeQuestao.alternativa, alternativa)` em `aceitarAbertas` (`gabarito.repository.ts:181`) | `gabarito.int.test.ts` › "aceita as abertas da questão que marcaram a alternativa nova…" (`expected 3 to be 2`) |
| Regra 10 (isolamento) | `comVinculoConfirmadoDoProfessor(...)` em `aplicacaoNoAlcance` (`gabarito.repository.ts`) | `gabarito.int.test.ts` › "com o vínculo encerrado naquela turma e aberto em outra…" (veio 409 no lugar de 404) |
| RF2 / regra 70 (nada novo ao aluno antes da reaprovação) | `gabaritoDoLote(...)` trocado pelo efetivo, `gabaritoEfetivo(... registrosDaAplicacao(id))`, em `minha-atividade.service.ts:378` | `explicacao.int.test.ts` › "com o recorrigido ainda pendente nada muda para o aluno…" e `recorrecao.int.test.ts` › "o aprovado desatualizado ganha um pendente…" |

### 2. Regras de negócio, casos de borda e critério de pronto

| Item | Situação | Evidência |
|---|---|---|
| Regra: sem `Nota`, aprova-se diagnóstico formativo (D46) | cumprida | Nenhuma escrita em `nota` no diff; o lote é `entrega` de `lote_de_correcao` |
| Regra: o lote aprovado não muda sem nova validação registrada (D56) | cumprida | gatilho adiado 0073 estendido a `substituida` (`correcao-e-atencao.int.test.ts`); `substituicao.int` › "duas validações"; mutação 3 |
| Regra: o gabarito vale em toda turma da atividade; a aplicação seguinte já usa o corrigido | cumprida | `gabarito.int` › "7A, 7B, 7C" e "pelo `:id` da versão adaptada"; `recorrecao.int` › "a versão adaptada aplicada lê o gabarito corrigido do original" |
| Regra: tudo por escola e ano, em turma e disciplina de vínculo confirmado | cumprida | `gabarito.int` › casos 373, 384, 404, 418, 433; `contestacao.int` › 289, 308, 319, 328; mutação 2. A exceção declarada à regra 10, item 4 (o `POST` recorrige turmas de outros professores) está na Tech Spec §5 e é provada em `gabarito.int` › "`GET …/gabarito` traz… das turmas sem vínculo as abertas só em contagem por turma" |
| Borda: gabarito corrigido com contestações abertas na questão | coberta | `gabarito.int` › "aceita as abertas… a de D… não mudam"; foto `contestou--*` |
| Borda: função de correção suspensa | coberta | `gabarito.int` › "com a função suspensa… `esperando_a_funcao`… nenhum lote muda"; `recorrecao.int` › "com a função suspensa… retomada a função, o `encerrar` recorrige" |
| Borda: atividade aplicada em turma de outro professor | coberta | `gabarito.int` › "7A, 7B, 7C" (lista e recorrige); diálogo mostra as turmas (foto `…Corrigir-o-gabarito-nth-0--computador-1.png`) |
| Borda: o professor rejeita o recorrigido | coberta | `recorrecao.int` › "rejeitar o recorrigido deixa o aprovado valendo… o `encerrar` cria outro recorrigido"; `substituicao.int` › 162 |
| Pronto: recorrige em toda turma (original, adaptadas, segunda chamada); "para revisar"; aluno só vê depois da reaprovação; dois registros | cumprido | RF2 acima |
| Pronto: o destaque "errou o que a turma acertou" não existe; "Quase todos acertaram" é por questão | cumprido | RF1 acima |
| Pronto: o aluno contesta uma vez por questão; aceita ou recusa; o aluno lê pela `situacao` | cumprido | RF3 e RF4 acima |
| Pronto: a explicação escrita pela IA nunca aparece ao lado de um gabarito que ela contradiz | cumprido **com exceção registrada** | No diagnóstico e no PDF, cumprido: `explicacao.int` › 110, 138, 157, 286. Fica de fora a versão adaptada **pedida depois** da correção. Ela herda a explicação do original, escrita para o gabarito anterior, e não leva marca. A exceção está declarada na Tech Spec §5.7 e no `TODO.md` (9.0, dono: Arquiteto, antes do piloto). Ver o maior M1 |
| Pronto: todo leitor de lote vê um por aplicação; Semana, governança e arquivo do titular conhecem `substituida` | cumprido | `lote-da-tela.int`, `semana-itens.int`, `governanca.int`, `arquivo-do-titular.int`, `ciclo-de-vida.int` (309 de 309 verdes); `approval.ts` com a variante `substituida` |
| Pronto: a AIA tem as etapas 2 a 6 | cumprido | RF5 |
| Pronto: os e2e `professor-gabarito` e `aluno-contestacao` passam em `chromebook` e `celular` | cumprido | 30 de 30 verdes nos dois perfis (rodados aqui, abaixo) |
| Pronto: o roteiro da demonstração não percorre a correção do gabarito | cumprido | `grep gabarito docs/roteiro-da-demonstracao.md` não acha nada; a 10.0 registrou no documento |
| Roadmap, "Pronto quando": o gabarito corrigido nunca muda o lote aprovado sem nova validação, e o aluno contesta e lê a resposta | cumprido | RF2, RF3 e RF4; mutações 1 e 3 |

### 3. Portão

| Portão | Resultado |
|---|---|
| `npm run typecheck`, `npm run lint`, suíte inteira | não rodados (escopo de funcionalidade completa, D79): esteira conferida no fechamento |
| Testes de unidade de evidência (`correcao-de-objetiva.test.ts`, `lote.test.ts`, `gabarito.test.ts`, `situacao-da-contestacao.test.ts`, `shared/atividade/correcao-e-atencao.test.ts`, `permissao/matriz.test.ts`) | ✅ 131 de 131 |
| Integração, lote 1 (`gabarito.int`, `substituicao.int`, `contestacao.int`, `recusa.int`, `core/db/schema/correcao-e-atencao.int`) | ✅ 99 de 99. A medida deu "30 aplicações de 45 alunos e 20 questões em 344 ms", o que confirma a premissa da Tech Spec §10 (abaixo de 2 s) |
| Integração, lote 2 (`recorrecao.int`, `gabarito-corridas.int`, `explicacao.int`, `lote-da-tela.int`, `correcao.int`, `arquivo-do-titular.int`, `semana-itens.int`, `governanca.int`, `ciclo-de-vida.int`, `artefato.int`) | ✅ 309 de 309 |
| e2e `professor-gabarito.spec.ts` e `aluno-contestacao.spec.ts`, perfis `chromebook` e `celular` (`node tools/ci/e2e.ts --manter-ambiente`) | ✅ 30 de 30 |
| Esteira do GitHub | conferida no fechamento, pelo Orquestrador (D78/D79): não entra no veredito |
| Revisões com veto registradas e aprovadas | ✅ As 13 tarefas têm rodada de todo revisor obrigatório, e a última de cada um é APROVADO. Houve reprovações intermediárias na 1.0, 3.0, 4.0, 5.0, 9.0, 11.0 e 12.0, todas fechadas |
| Revisão da spec (`revisao-spec.md`) | ✅ APROVADA na rodada 5 |
| Commits de código sem `(tarefa N.0)` nem `(correção …)` | nenhum |

Nota: para fotografar, a vitrine foi montada sobre a web deste checkout. Pela própria tela, a professora corrigiu a questão
1 de A para B, e o aluno contestou a questão 1 (B) e a questão 2 (C). Tudo isso aconteceu no banco de teste
(`educa-teste`), que não é versionado. Nenhum arquivo do repositório mudou além deste.

### 4. Achados

**Críticos**
- Nenhum.

**Maiores**
- **M1.** A explicação da IA contradiz o gabarito na versão adaptada pedida depois da correção.
  - Onde: `packages/core/src/atividade/adaptacao.command.ts` e `minha-atividade.service.ts:403`.
  - O defeito: a adaptação pedida depois de corrigir o gabarito herda a explicação do original, escrita para o gabarito
    anterior. No diagnóstico dessa aplicação, `corrigida = gabarito !== doArtefato[indice]` é falso, porque o artefato
    adaptado já nasce no efetivo. O aluno pode ler, ao lado de "A resposta é: B", uma explicação que defende A. Isso
    contradiz o critério de pronto "a explicação… nunca aparece ao lado de um gabarito que ela contradiz".
  - Atenuantes: a exceção está declarada na Tech Spec §5.7 e no `TODO.md` (9.0, dono: Arquiteto, antes do piloto). A versão
    adaptada nasce pendente e só chega ao aluno com a aprovação do professor (regra 70, item 3), e é dado sintético até o
    piloto.
  - Correção: a adaptação descarta (ou marca) a explicação das questões que têm `gabarito_corrigido` no original, com um
    caso em `explicacao.int.test.ts` que peça a adaptada **depois** da correção.
- **M2.** A AIA da correção contradiz o código sobre aprovar lote pendente com a função suspensa.
  - Onde: `docs/aia/correcao-de-objetiva.md`, 1.7 e 1.9.
  - O defeito: a AIA diz que o lote pendente não pode ser aprovado durante a suspensão. O código, o teste
    (`correcao.int.test.ts`), `EFEITO_DA_SUSPENSAO` na governança e a decisão 14 de `docs/mvp-rapido.md` dizem que pode. A
    etapa 6.5, escrita nesta spec, descreve o código sem resolver a contradição.
  - Atenuantes: o texto da etapa 1 é de 05/10, anterior à F6d. A 13.0 achou a contradição e a registrou no `TODO.md` (dono:
    Joaquim, antes do primeiro aluno real).
  - Correção: o Joaquim decide qual dos dois vale, e a AIA (1.7, 1.9 e 6.5) e o código passam a dizer o mesmo. Conferir a
    mesma frase nas AIAs da adaptação e das outras funções.

**Menores** (não mudam o veredito; o Orquestrador os leva ao `TODO.md` no fechamento, e os que já estão lá aparecem na
seção 6)
- `apps/api/src/artefato/artefato.repository.ts` (`correcoesDoGabarito`) não tem limite, mas o contrato do
  `GET /v1/artefatos/:id` corta em 1000 correções (20 × 50). Acima disso, a leitura dá 500. O `TODO.md` dizia "a 6.0
  limita", e a 6.0 não limita. É improvável na prática. Correção: `limit` igual ao teto do contrato, com um caso de teste.
  Dono: Implementador.
- `e2e/professor-gabarito.spec.ts` corre sobre a API simulada na página (`AssistenteApiMock`). O caminho
  corrigir → recorrigir → "nasce pendente" é provado na API só por integração (`gabarito.int`, `recorrecao.int`), e a foto
  desta rodada o mostrou na tela real. O conformidade-reviewer da 10.0 pediu que o e2e da 10.0 fosse citado junto dos
  testes da 6.0 para o "nasce pendente". Está citado aqui, mas um caso contra a API real fecharia o ponto. Dono: quem tocar
  o spec.
- `tools/vitrine/` e `e2e/support/governanca.ts` (`loteAprovado`): a semente da escola cheia continua incoerente, apesar do
  `TODO.md` mandar resolver "antes da validação da F6d". A foto `aluno--…--computador.png` diz "Você respondeu 0 de 4" e
  "Você acertou 3 de 4"; a do professor diz "Acerto médio 3 de 4" com "0 de 1" e "em branco 1" por questão. A semente
  também não tem gabarito corrigido nem contestação: esta rodada os produziu à mão. Dono: Arquiteto.
- `apps/web/src/areas/aluno/contestacao/contestacao.ts:47`: o fim de `recusada_e_corrigida`, "a alternativa que você
  marcou", ficou ambíguo ao lado de "Você marcou". O frontend-reviewer da 11.0 pediu a correção antes desta validação, e
  ela não foi feita. É texto. Dono: Arquiteto, com o `cenarios.md` §4.

**Positivos**
- O `cenarios.md` traz a prova de mutação esperada para cada cenário. Isso tornou as três mutações desta rodada diretas.
- O alcance é conferido antes de tudo, com teste da entrada que daria o código específico (a alternativa do gabarito, a
  questão inexistente): quem está de fora sempre recebe `NAO_ENCONTRADO`.
- A autoria da aceita automática é estrutural: o gatilho 0074 assina com o `corrigido_por`, e não depende de disciplina.
- A premissa de carga da §10 (abaixo de 2 s em request) foi medida e confirmada em teste.

### 5. Conclusão

Os cinco RF estão atendidos, cada um com código e teste efetivo, e os quatro com tela foram vistos na escola cheia e na
vazia, a 1366 e a 360 px. O RF2 e o RF4 foram exercitados pela própria tela: correção do gabarito, recorrigido pendente
com o aprovado valendo, contestação aceita pela correção e recusa com justificativa obrigatória. As três mutações nos
pontos de maior risco ficaram vermelhas. Os 569 testes de evidência rodados passaram. Não há crítico.

O veredito é APROVADA COM RESSALVAS por dois maiores, ambos registrados com dono e nenhum silencioso.
- M1, a explicação da versão adaptada pedida depois da correção: é a única parte do critério de pronto cumprida com
  exceção, e a aprovação humana da versão adaptada a atenua.
- M2, a AIA × o código na suspensão: é contradição de documento, anterior à spec, que a 13.0 achou.

Nenhum dos dois bloqueia a próxima funcionalidade. O caminho até APROVADA:
1. Corrigir o M1 por `corrigir`, com o caso de teste descrito.
2. O Joaquim decide o M2, e a AIA e o código passam a dizer o mesmo.

### 6. Pendências herdadas

**Commits `Fora do processo:`:** nenhum, conferido com
`git log origin/develop..HEAD -i --grep='^Fora do processo:'` nos caminhos de código.

**Recomendações dos revisores, todas já no `TODO.md` com dono** (seções "Da correcao-e-atencao", linhas 5103 a 5261).
As principais:

Volume, consulta e índice:
- Os números da governança não fecham com um recorrigido (`Governanca.tsx:91-92`, `Painel.tsx:138-139`; Arquiteto).
- `recalcularLote` faz um `UPDATE` por aluno e não confere a contagem (`encerramento.ts`/`correcao-de-objetiva.repository.ts`;
  Implementador).
- Os índices `(escola_id, substitui_id)` e `(escola_id, atividade_aplicada_id, id)` parcial em `entrega` (Implementador,
  quando o volume pedir).
- O teto de 700 da lista de contestações e o campo `truncada` (Arquiteto, antes do piloto).
- O `Promise.all` do `meuDiagnostico` e da contagem de abertas (quem mexer em `CorrecaoService.read`).

Runbook e processo:
- O bloco SQL da volta do código (`docs/runbook.md`, 5.0) não aguenta rodar duas vezes, e a ordem do "anote os ids" está
  trocada (Arquiteto).
- `tools/processo/mutacoes.ts` passa o nome do caso cru ao `-t` (Orquestrador, correção de processo).

Tela e texto:
- `Aprovar` rola a 1366 × 768 desde antes da F6d (`docs/interface.md` R10; desenho do Arquiteto). O quadro do recorrigido
  piora a rolagem e, no celular, fica sob a barra presa.
- O diálogo do gabarito não traz o enunciado das alternativas; as frases "Confira abaixo" e a do `CONFLITO` sem "e nada
  foi aprovado"; o termo novo no diálogo (11.0) (Arquiteto, `cenarios.md` §4).
- Os textos da contestação para o aluno: mostrar a alternativa contestada, dizer o gabarito na folha, avisar que só se
  contesta uma vez, e o "Conteste no resultado da atividade" sem link (Arquiteto e pedagogia).

Medição, retro e AIA:
- A medição do p95 de `correcao.gabarito.duracao` no primeiro uso real, o número de turmas por atividade numa escola de
  60 turmas, e a correção do gabarito no cenário k6 (Validador). Ficam abertas: não há uso real nem cenário de carga
  nesta spec, e a medida de 344 ms em 30 aplicações cobre a premissa de hoje.
- A contagem "1 contestação" em turma pequena (retro, privacy-guardian).
- O que a AIA deixou marcado **[advogado]**, **[Joaquim]** e **[pendente]** (6.8; Joaquim, antes do primeiro aluno real).
- A ligação da geração de objetiva à AIA da correção (Joaquim, antes de aprovar modelo real).

**Push:** o `estado.md` registra que a spec anda só local desde a 10.0, porque o token do `gh` é inválido. A esteira do
commit validado depende do push, que o Orquestrador confere no fechamento.
