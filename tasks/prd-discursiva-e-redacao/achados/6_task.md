# Achados das revisões — `tasks/prd-discursiva-e-redacao/6_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-06 03:05:55 · `tasks/prd-discursiva-e-redacao/6_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova. `resposta_discursiva` e `correcao_discursiva` já existiam (`packages/core/src/db/schema/discursiva.ts`). As duas têm `escolaId` e `anoLetivoId`, id UUID v7 e índices que começam pela escola.

Queries verificadas:
- `packages/core/src/atividade/encerramento.repository.ts`, `alunosComDiscursivaEscrita`: filtra por escola, ano e aplicação. Escola e ano vêm do contexto (`requireEscolaId` e `requireAnoEmCurso`). Devolve só o id do aluno, nunca o texto.
- `apps/api/src/atividade/correcao/correcao.repository.ts`, `consultaDasPendentes` e `discursivasPendentes`: a consulta de fora filtra por escola, ano e aplicação, tirados do contexto. A subconsulta `notExists` filtra por escola e aplicação e se liga ao aluno e ao número da linha de fora. Devolve só a contagem por número.
- `apps/api/src/atividade/correcao/correcao.service.ts`, `read`: só chama as pendentes depois de `loteDaAplicacao`, que já tem escopo. Sem lote, responde `NAO_ENCONTRADO`. Nenhum endpoint novo, e nada recebe `escolaId` do corpo ou da query string.
- Nenhum `@Unscoped()` novo. Nada desta tarefa toca a camada de rede.

Teste de isolamento: presente e efetivo (`apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts:245-293`).
- Sem o `eq(escolaId)` nos dois repositories, o caso com o contexto da escola A, o ano da B e a aplicação da B (linhas 280 e 285) passaria a achar o texto da B e ficaria vermelho.
- Sem o `eq(anoLetivoId)`, o caso com a aplicação do ano anterior no contexto do ano em curso (linhas 282 e 286) ficaria vermelho.
- Os controles das linhas 287-288 e 290-292 mostram que a mesma consulta acha o que é da própria escola e do próprio ano.
- Em `GET :id/correcao`, a professora da escola B, a de outra disciplina e a colega recebem o mesmo 404 com o mesmo corpo do id inexistente (linhas 246-259), então a resposta não confirma que o id existe.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/correcao/correcao.repository.ts:322-325`: a subconsulta `jaCorrigida` não filtra `correcaoDiscursiva.anoLetivoId`. Hoje não vaza nada, porque a aplicação fixa o ano e a subconsulta está presa à linha de fora, que já tem o ano do contexto. Pôr `eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso())` deixaria a cláusula explícita e protegeria contra uma mudança futura de correlação.
- `docs/runbook.md`, seção "Voltar o código depois da F6c": o bloco `volta-da-f6c` apaga em todas as escolas de uma vez. Isso é coerente com uma volta de código feita pela nossa equipe e com a restrição a dado sintético. Mesmo assim, vale escrever no próprio bloco, como comentário SQL, que ele age sobre todas as escolas e só roda sem escola real, para quem copiar só o SQL.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-06 03:06:22 · `tasks/prd-discursiva-e-redacao/6_task.md`

VEREDITO: APROVADO

Esta rodada não tem nenhum bloqueante. Rodei o teste de unidade `correcao-de-objetiva.test.ts` e os 35 casos passaram. O teste de integração precisa do Postgres do compose de teste e eu não o rodei. Os casos dele foram conferidos só pela leitura.

**Campos pessoais tocados:** nenhum campo novo. Há duas leituras novas sobre `resposta_discursiva.texto`, que já está no mapa de dados em `docs/lgpd.md:48`:
- `alunosComDiscursivaEscrita` (`packages/core/src/atividade/encerramento.repository.ts:584`) devolve só o id de quem escreveu, nunca o texto.
- `consultaDasPendentes` (`apps/api/src/atividade/correcao/correcao.repository.ts:328`) devolve só a contagem por número de questão, sem aluno e sem texto.

Em nenhuma das duas o texto sai do banco: o filtro `~ '\S'` roda no próprio SQL.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok.
- `GET :id/correcao` exige `correcao:ler` com `turma_vinculada`, e coordenação, rede e aluno ficam com `nunca` (`packages/shared/src/permissao/matriz.ts:299,351,403,455`).
- A contagem das pendentes só roda depois de `loteDaAplicacao`, que já filtra por escola e pelo vínculo do professor (`correcao.repository.ts:134`). Se o lote não está no alcance, a resposta é `NAO_ENCONTRADO` antes de qualquer contagem.
- O teste `encerrar-com-discursiva.int.test.ts:246` cobre a professora de outra escola, a de outra disciplina e a colega, e confere que o 404 tem o mesmo corpo do id inexistente.
- O teste da linha 261 prova o escopo de escola e de ano no repository, com o contexto trocado.

**Logs:** limpos. O diff não tem nenhuma chamada de log.

**Auditoria:** não há ação nova que a exija. O que esta tarefa acrescenta é leitura agregada do professor da turma, não leitura de coordenação ou rede, nem exportação, alteração de nota ou alteração de permissão. O bloco de volta do runbook apaga sem auditoria, mas está restrito a dado sintético por decisão registrada (`docs/runbook.md`, seção "Voltar o código depois da F6c"). O runbook também manda anotar só contagens, sem id de pessoa nem texto.

**Envio externo:** nenhum. A contagem e o destaque `em_branco` são calculados pelo sistema, sem IA, o que está de acordo com a D55 e o item 2a da regra 70.

**Seed/fixture:** sintético ("Aluna Sintética Ana", "Texto sintético…", "Devolutiva sintética").

**Pergunta de fechamento:** o código responde. `resposta_discursiva` e `correcao_discursiva` já entram no arquivo do titular (`packages/core/src/titular/leitura-do-titular.ts`), e esta tarefa não cria tabela nova nem envia nada para fora.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `apps/api/src/atividade/correcao/correcao.repository.ts:359`: `discursivasPendentes` não confere quem pede, como diz o próprio comentário. A divergência registrada em `techspec.md` §4 prevê que as tarefas 7.0 e 14.0 chamem esse método sem passar pelo lote (com a função de correção suspensa). Quando isso acontecer, o chamador precisa provar antes que a aplicação é da turma do professor (por exemplo com `comVinculoConfirmadoDoProfessor`), com um teste de troca de id. Fica anotado para a auditoria da 7.0 e da 14.0.
2. `docs/runbook.md`, bloco `volta-da-f6c`: a regra "só com dado sintético" está escrita, mas o código não a garante. Uma checagem no começo do `do $$`, que pare se existir escola que não seja de demonstração, faria o banco recusar o apagamento físico de dado real, em vez de depender da leitura de quem está de plantão.
3. `apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts:33`: `linhasDeLog` é capturado mas nunca conferido. Uma asserção de que nenhum texto sintético ("Texto sintético…") nem nome aparece no log, depois do encerramento e do `GET :id/correcao`, provaria o item 9 da regra 20 neste fluxo.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-06 03:06:34 · `tasks/prd-discursiva-e-redacao/6_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

Rodei `npx vitest run --project integracao apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts` e os 15 casos passaram.

Por item:
- **Rate limit e fila:** a tarefa não cria rota nem job. O encerramento continua no worker (`apps/worker/src/processors/encerrar-provas-vencidas.ts`), na mesma fila e com a mesma trava.
- **Concorrência:** as duas consultas novas só leem. A que alimenta o `em_branco` (`alunosComDiscursivaEscrita`) roda dentro da transação que já trava a aplicação. A corrida entre o texto que chega e o encerramento está coberta: o texto que chega depois é recusado com `ATIVIDADE_ENCERRADA` e não entra na contagem. O único lugar que chama `destaquesDaTentativa` é `packages/core/src/atividade/encerramento.ts:167`, e ele passa o novo parâmetro.
- **Índice e paginação:** a consulta das pendentes lê `resposta_discursiva` pelo índice `resposta_discursiva_uma_por_numero` (escola, ano, aplicação). O `notExists` busca em `correcao_discursiva` pelo prefixo `(escola, aplicação, aluno, número)` do índice único. O resultado é uma contagem agrupada e tem teto: no máximo uns 35 alunos e 20 questões por aplicação, então não precisa de paginação. O `EXPLAIN` foi feito com a escola fora da estatística: as linhas da escola entram depois do `analyze`, sobre 20.000 linhas de volume em cada tabela.
- **Métrica:** `GET :id/correcao` ganhou uma consulta curta e já é medido pela métrica HTTP comum (`packages/core/src/telemetry/metrics.ts`). Não há alerta novo.
- **Volta do código (rollback):** a seção nova do `docs/runbook.md` é um único bloco `do` (tudo ou nada), roda com a API e o worker parados e vale só com dado sintético. O próprio teste roda esse bloco e confere as contagens antes e depois.

Recomendações:
- `apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts:687-688`: o `EXPLAIN` desliga `enable_seqscan` e `enable_bitmapscan`. Assim ele prova que o índice pode ser usado, não que o planejador o escolheria sozinho. O risco hoje é baixo, porque o resultado tem teto por aplicação e o mesmo padrão já aparece em outros testes do repositório. Mesmo assim, vale incluir um plano feito sem esses ajustes, ou ao menos medir o custo do plano natural.
- `docs/runbook.md`, no bloco `volta-da-f6c`: as buscas por `jsonb_typeof(conteudo -> 'discursivas')` em `artefato` e por `total = 0` em `correcao` leem a tabela inteira. Isso não pesa no cenário declarado (API parada, só dado sintético). Se a regra "só com dado sintético" mudar, o bloco precisa ser revisto antes de rodar com volume real.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-06 03:06:36 · `tasks/prd-discursiva-e-redacao/6_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. A tarefa não grava `Nota` nem aprovação, e o schema não tem tabela com `lancada_por`. A nota é o lote aprovado (D56). `corrigirLote`, em `packages/core/src/atividade/encerramento.ts:142`, só cria o lote, que nasce pendente, como já acontecia. O bloco do runbook só apaga dado, e só com dado sintético. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. O `em_branco` só faz a correção ser aberta antes da aprovação. Não reprova ninguém nem tem efeito por conta própria.

Aprovação registrada: ok. O lote de `total = 0` nasce pendente e passa pela mesma aprovação do lote (D56). Nenhum agente novo usa a exceção do Tutor.

Supervisão do tutor: ok. A tarefa não toca o Tutor.

Autonomia declarada e visível: sim, sem mudança nesta tarefa. A frase do `fazSozinha` de `correcao_de_objetiva` sobre a discursiva fica para a 10.0, na subtarefa 10.3 de `tasks.md`.

Bloqueantes: nenhum.

O que conferi na regra 70:
- **Item 2a (D55), IA sobre o texto do aluno:** não há. A expressão `discursivaEscrita` (`texto ~ '\S'`), em `packages/core/src/atividade/encerramento.repository.ts:489`, só verifica se a resposta tem algum caractere além de espaço. Ela não julga o conteúdo e não chama modelo. `alunosComDiscursivaEscrita` devolve só ids, e `discursivasPendentes` devolve só a contagem por número. Nenhum campo novo guarda nota, conceito, pontuação ou devolutiva sobre a discursiva.
- **Lote da redação sem objetiva (`total = 0`):**
  - `fora_do_historico` não dispara nele, porque `foraDoHistorico` exige `total >= 3`.
  - `padrao_de_erro` também não, porque exige pelo menos 4 respostas marcadas.
  - Por isso o lote da redação só pode receber o `em_branco`, que é fato sobre o trabalho e não avaliação. O teste de integração prova isso com `destaques: []` para quem escreveu.
- **Um só caminho para o cálculo dos destaques:** `destaquesDaTentativa` só é chamada por `novasCorrecoes`, dentro de `corrigirLote`. Encerrar, a rotina e o gabarito corrigido passam todos pela mesma leitura de quem escreveu.
- **Supervisão não é vigilância (item 7):** a contagem de pendentes é por questão, sem nome de aluno e sem texto. Não mede comportamento nem infere estado emocional.
- **Item 6:** o bloco do runbook deixa a tabela `auditoria` como está, então "quem aprovou o quê" continua respondido depois da volta.

Recomendações:
1. Até a 10.0 e a 14.0 entrarem, o lote de `total = 0` é uma `entrega` com `funcao: 'correcao_de_objetiva'` (`packages/core/src/atividade/correcao-de-objetiva.repository.ts:220`). A governança o conta como gerado por IA, e as telas podem mostrar "0 de 0" com a assinatura de correção por IA. A techspec §7b(d)(e) e a subtarefa 10.3 já cobrem isso. A ramificação não deve ir para a `release` sem essas duas tarefas.
2. Em `destaquesDaTentativa` (`correcao-de-objetiva.ts:134`), `discursivasEmBranco` vale `true` quando não é informado. Hoje o único chamador sempre informa o valor. Mas um chamador futuro que esqueça o parâmetro vai marcar como em branco a prova mista em que o aluno escreveu. Isso só obriga o professor a abrir a correção e não esconde nada, mas uma checagem de tipo ou um comentário no chamador evitaria o engano.
3. `docs/mvp-rapido.md:149` ainda diz "`em_branco`, nenhuma questão respondida". A tarefa já leva isso ao Joaquim em "Para o Joaquim", e deve chegar ao relatório.
4. O bloco do runbook apaga `validacao_do_lote` e `correcao_discursiva` aprovadas, ou seja, registros de aprovação humana. Isso só é aceitável porque o runbook restringe a volta a dado sintético, por decisão do Joaquim em 05/12. Antes da primeira escola real, a tolerância do código anterior ou o pouso da F6c (`TODO.md`) precisa substituir esse bloco, como o próprio runbook já diz.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-06 03:07:09 · `tasks/prd-discursiva-e-redacao/6_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A tarefa diverge da Tech Spec num ponto, e esse ponto está registrado no `techspec.md` §4 (parágrafo depois da tabela) e no `cenarios.md` §1 (RF15): com a correção de objetiva suspensa, a rota `GET :id/correcao` responde 404 e as pendentes são contadas por `CorrecaoRepository.discursivasPendentes`. O número de cada discursiva (`questoes.length + índice + 1`) e o bloco do runbook batem com o §3 e com a linha "Migration e volta" do §7c.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade e testes da tarefa)

Bloqueantes: nenhum

Recomendações:
- `apps/api/src/atividade/correcao/correcao.service.ts:211`: o `read` lê e valida o conteúdo do lote duas vezes. A primeira vez é pelo `questoesDoLote` (linha 102, dentro do `#build`). Basta ler uma vez e passar `questoes` e `discursivas` adiante.
- O mesmo arquivo, linha 213: a conta do número da discursiva (`questoes.length + indice + 1`) aparece agora em três lugares. Os outros dois são `apps/api/src/artefato/pdf-do-artefato.ts:265` e `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:87`. Uma função única em `packages/shared` evitaria que um dos três mude sozinho.
- `packages/core/src/atividade/encerramento.repository.ts:16`: o `discursivaEscrita` é usado pelo encerramento e também pelo `CorrecaoRepository` da API. Ficaria mais fácil de achar junto do schema `respostaDiscursiva` (`db/schema/discursiva.ts`) do que no repository do encerramento.
- `packages/core/src/atividade/correcao-de-objetiva.repository.ts:156`: o histórico aprovado ainda inclui os lotes com `total = 0`. Isso não erra a conta (soma 0 de 0), mas cada redação aprovada ocupa uma das 10 vagas de `MAXIMO_DE_LOTES_NO_HISTORICO`. Além disso, o histórico mostrado ao abrir um destaque passaria a listar um lote "0 de 0". Tirar esses lotes é o RF17 (`cenarios.md`, linha 89), que cabe a uma tarefa futura. Fica registrado para que ela cubra também a contagem das 10 vagas, e não só a tela.
- O `docs/mvp-rapido.md:149` ainda descreve `em_branco` como "nenhuma questão respondida". A tarefa já leva isso ao Joaquim, porque o documento é dele. Só lembrar que fica curto para a atividade com discursiva.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-06 03:08:09 · `tasks/prd-discursiva-e-redacao/6_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Caminho feliz:** a mista encerra com o lote da objetiva, a redação à mão encerra com `total = 0` e `por_habilidade` vazio, e `GET :id/correcao` traz `discursivasPendentes` por número.
- **Casos de borda:**
  - o aluno que perdeu a avaliação (nunca abriu) fica fora da correção e das pendentes;
  - o texto só com espaço, tabulação e quebra de linha conta como branco;
  - o aluno que abriu a prova e não tocou numa discursiva fica fora da contagem;
  - o aluno transferido no meio do bimestre, depois de escrever, segue nas pendências da turma de origem;
  - o mesmo aluno escreveu em outra aplicação, e isso não conta nesta;
  - a nota alterada depois de lançada: uma correção pendente e uma aprovada baixam a contagem, só da questão e do aluno delas;
  - a função de correção suspensa (D60);
  - o caminho de volta do código (rollback, regra 80 item 9).
- **Permissão:** a professora de outra turma e a de outra disciplina na mesma turma recebem o mesmo 404 do id inexistente.
- **Isolamento:** a escola B e o ano anterior, pela rota e no repository (`CorrecaoRepository.consultaDasPendentes` e `EncerramentoDaProvaRepository.alunosComDiscursivaEscrita`).
- **Concorrência:** a corrida entre texto e encerramento.

**Cobertos:**
- **Testes:** as 13 linhas da tabela têm cada uma o seu caso, com o nome idêntico, em `apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts`. A regra pura tem 6 casos novos em `packages/core/src/atividade/correcao-de-objetiva.test.ts`. Rodei os dois arquivos: 35 de 35 na unidade e 15 de 15 na integração passam.
- **Mutações:** conferi os 22 blocos contra o `git diff`. Cada um chega à cláusula pelo motivo certo, por exemplo:
  - o texto da Ana e o da Dani em outra aplicação seguram o filtro da aplicação;
  - o contexto da escola A com o ano da B separa só a escola, e o ano anterior separa só o ano;
  - a correção do primeiro aluno na 4 que não baixa a 5 dele segura o `numero`;
  - o `5: 0` segura o `?? 0`.
- **Asserções:** todas comparam contagem, destaques ou linhas do banco.
- **Proibidos:** nenhum `.skip`, nenhum mock de coisa nossa e nenhuma chamada a provedor de IA.
- **Corrida:** o teste paralelo de verdade (com o encerramento segurado por gatilho) está em `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts:283` e `:303`, da 5.0. O caso desta tarefa confere, em sequência, o lado do encerramento.

**Bloqueantes:**
1. `packages/core/src/atividade/encerramento.ts:167`: a cláusula nova `discursivasEmBranco: !escreveramDiscursiva.has(alunoId)` não tem bloco de mutação.
   - É ela que, no caminho de produção, decide quem é prova em branco (RF14).
   - Os blocos 1 a 3 cobrem só o `destaquesDaTentativa` puro. A negação e a ligação com `alunosComDiscursivaEscrita(aplicacao.id)` nunca foram provadas pelo portão.
   - O `--faltando` não lista essa linha, mas cláusula nova sem bloco bloqueia por si.
   - **Correção exigida:** pôr na seção "Mutações" um bloco que troque `!escreveramDiscursiva.has(alunoId)` por `escreveramDiscursiva.has(alunoId)`, ou por `true`. Ele deve citar `objetivas em branco com uma discursiva escrita não são prova em branco; com as discursivas vazias, são; objetiva respondida com a discursiva vazia não é`, ou `encerrada, a correção de quem escreveu tem `total = 0`…`. Depois, rodar o portão de novo.

**Recomendações:**
- **Correção do gabarito sem teste:** `apps/api/src/atividade/gabarito/gabarito.service.ts:95` também passa por `corrigirLote`. Nenhum caso confere que, numa mista, o `em_branco` sobrevive à recorreção do gabarito (a Ana com as objetivas em branco e a discursiva escrita, recorrigida, continua sem destaque).
- **Asserção a mais no teste paralelo da 5.0:** o caso "encerramento × texto", em `resposta-discursiva.int.test.ts:303`, poderia conferir também que o aluno cujo texto entrou durante a espera não é destacado `em_branco` e conta nas pendentes. Hoje isso só é visto em sequência.
- **Volta do código (runbook, `volta-da-f6c`):** o caso não cobre um artefato sem `discursivas` cujo `origem_id` aponta para um artefato com elas. A FK `artefato_origem_*` é `no action`, e o bloco falharia nesse caso. Vale um caso ou uma linha no "Não faça".
- **Texto da tabela, linha 12:** o "Cenário" diz "escola B, ano anterior", mas o caso cobre outra escola e outra turma. O ano anterior só é provado no repository (linha 13, com o motivo na pergunta 4). Alinhar o texto.
- **Escopo da escola na subconsulta da correção:** `correcao.repository.ts`, `eq(correcaoDiscursiva.escolaId, …)`, é provado só pelo `EXPLAIN` (o índice), sem caso de comportamento. Basta, porque o id da aplicação já é único entre escolas, mas vale registrar.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-06 03:24:18 · `tasks/prd-discursiva-e-redacao/6_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. O `insert into artefato` do teste novo preenche `escola_id` e `ano_letivo_id`.

Queries verificadas:
- O bloco `volta-da-f6c` de `docs/runbook.md:1439-1472` agora também apaga os artefatos cuja origem tem discursivas. Isso está nas linhas 1446-1449, numa subconsulta `exists` sobre `artefato`. É rotina de operação nossa, fora do repository, e não tem endpoint. Ela age sobre todas as escolas do banco, e o aviso disso está escrito na linha 1439 e repetido no "Não faça". O mesmo escopo já foi aprovado na rodada 1.
- Nenhuma mudança em repository, service ou endpoint desde a rodada aprovada.

Teste de isolamento: presente e efetivo. O caso `a professora de outra escola e a de outra turma recebem o 404 do inexistente em GET :id/correcao` não mudou desde a rodada 1. Nesta rodada só mudou o texto da linha dele na tabela de cenários do `6_task.md`, que agora diz que o ano anterior é provado no repository.

Bloqueantes: nenhum.

Recomendações:
- `docs/runbook.md:1447-1449`: a busca pela origem só desce um nível. Se um artefato derivar do filho, a FK `artefato_origem_*` (`no action`) faz o bloco falhar no `delete` final. Como o bloco é uma transação, ele falha inteiro, sem vazar nem apagar dado. Vale descer pela cadeia com uma CTE recursiva, ou avisar no "Não faça" que o bloco só cobre um nível.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-06 03:24:26 · `tasks/prd-discursiva-e-redacao/6_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum caminho novo nesta rodada. O diff não grava em `Nota`, `correcao` nem `validacao_do_lote`. O bloco do runbook só apaga, e só com dado sintético. Todos com autor humano? sim (nada mudou desde a 1ª rodada).

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. O bloco `volta-da-f6c` (`docs/runbook.md:1437-1471`) não toca a tabela `auditoria`, e o texto em `docs/runbook.md:1477-1478` diz isso. Depois da volta, a auditoria continua respondendo "o que a IA gerou, quem aprovou e quando".

Supervisão do tutor: ok. O diff só apaga `sinal_tutor` e `mensagem_tutor` das aplicações que o bloco já removia. Não cria nenhum uso do tutor sem registro.

Autonomia declarada e visível: sim (não mudou).

Os outros itens:
- **Item 2a / D55 (sem nota proposta em discursiva e redação):** o diff não cria campo, prompt nem saída de IA sobre o texto do aluno. O novo caso de log (`apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts:245-259`) prova que o texto da discursiva não aparece no log, nem quando é recusado depois do encerramento. Isso ajuda a regra "nem log guarda" do item 2a.
- **Itens 7, 8 e 9 (vigilância, medir o professor):** nada mudou.

Bloqueantes: nenhum.

Recomendações:
- `tasks/prd-discursiva-e-redacao/6_task.md:113`: a tabela de casos ainda traz o nome antigo do teste "(a mista aprovada, a redação e a versão adaptada)". O teste foi renomeado para incluir "e o artefato que aponta para ela" (`encerrar-com-discursiva.int.test.ts:380`). Vale alinhar o nome para a rastreabilidade.
- `docs/runbook.md:1443-1445`: o bloco só pega os filhos diretos pela origem. Um neto (artefato cuja origem é o filho) faria o `delete` falhar, e a transação inteira voltaria. Não perde dado nem afeta a regra 70, mas o caso pode ser citado no "Não faça" ou resolvido com consulta recursiva. Isso é assunto do `infra-guardian`.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-06 03:24:26 · `tasks/prd-discursiva-e-redacao/6_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. Esta rodada muda só teste, runbook e o arquivo da tarefa. O código de produção não mudou desde a 1ª rodada aprovada.
Rate limit: ok. Nada novo nesta rodada. O teste sobe a API com os limites por usuário e por escola (`LIMITE_REQ_USUARIO_MIN`, `LIMITE_REQ_ESCOLA_MIN`), sem limite por IP.
Fila e prioridade: ok. Nada mudou.
Concorrência: protegida. Nada mudou no código. O bloco `volta-da-f6c` do runbook é um `do $$` só, que desfaz tudo se falhar, e só roda com a API parada.
Índice e paginação: ok. Nenhuma consulta nova no caminho quente. A subconsulta nova do runbook (`exists ... o.id = a.origem_id`) percorre `artefato` inteira, mas é rotina manual de reversão, rodada uma vez com a API parada, então isso não é problema.
Degradação de IA: não se aplica.
Migration: não se aplica. Não há migration nova.
Métrica e alerta: ok. Não há código novo no caminho quente nem alerta novo.
Bloqueantes: nenhum.
Recomendações:
- `docs/runbook.md:1446-1449`: o bloco só pega o filho direto de um artefato com `discursivas`. Ele não pega o neto que vem por um filho sem `discursivas`, por exemplo a adaptação de uma versão sem discursivas que nasceu da mista. Nesse caso a chave `artefato_origem_*` recusa o `delete` e o bloco falha inteiro, sem apagar nada pela metade. Vale trocar a busca por uma consulta recursiva (`with recursive`) ou registrar esse caso no "Não faça".
- `tasks/prd-discursiva-e-redacao/6_task.md:64`: o nome do caso na tabela de cenários ainda diz "(a mista aprovada, a redação e a versão adaptada)". O teste foi renomeado para incluir "e o artefato que aponta para ela", então os dois nomes precisam ficar iguais.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-06 03:24:32 · `tasks/prd-discursiva-e-redacao/6_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. O diff desta rodada mexe só no teste de integração e no runbook. O teste usa nomes sintéticos de aluna ("Aluna Sintética Ana" e "Aluna Sintética Bia"), da professora (`NOME_DA_PROFESSORA_DE_TESTE` = "Professora Sintética Helena Prado", em `apps/api/test/escola-assistente.fixture.ts:31`) e de texto ("Texto sintético...").

Fora da tabela de dados do docs/lgpd.md: nada. O diff não cria migration nem coluna.

Autorização por objeto: ok. O diff não muda nenhuma rota nem repository. A linha da tabela de testes da tarefa agora separa o isolamento pela rota (outra escola e professora sem vínculo na turma, com o mesmo 404 do id inexistente) do isolamento por ano letivo, que é testado no repository. O teste e o escopo não mudaram desde a rodada 1.

Logs: limpos. O caso novo em `apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts:245-259` percorre o fluxo inteiro:
- grava o texto da Ana;
- encerra a atividade;
- confere que a escrita da Bia, depois de encerrada, recebe 409;
- lê as pendentes.

Depois disso, o teste exige que exista ao menos uma linha de log capturada, para que a checagem de ausência não passe com o log vazio. Por fim, prova que nenhuma linha contém o texto de aluno, o nome das duas alunas ou o nome da professora. O caso cumpre a regra 20, item 9, com teste efetivo.

Auditoria: presente onde a regra exige. Nenhuma ação nova que peça auditoria entrou neste diff. O bloco de volta do runbook deixa a tabela `auditoria` intacta, como na rodada 1.

Envio externo: nenhum.

Seed/fixture: sintético. O artefato filho inserido no teste do runbook ("Filho sintético da mista") é sintético.

Bloqueantes: nenhum. Correções exigidas na rodada anterior: nenhuma.

Recomendações:
- `tasks/prd-discursiva-e-redacao/6_task.md:113`: a linha da tabela de testes ainda cita o nome antigo do caso do runbook ("a mista aprovada, a redação e a versão adaptada"). O teste foi renomeado para incluir "e o artefato que aponta para ela". Vale alinhar os dois para que a rastreabilidade feche.
- `docs/runbook.md`, bloco `volta-da-f6c`: a busca pela origem alcança só um nível. Um neto (um artefato cuja origem é o filho) faz o `delete` falhar, e a transação inteira volta atrás. Não há vazamento nem apagamento parcial, mas vale citar isso no "Não faça" ou trocar por uma busca recursiva. O assunto é mais da alçada do `infra-guardian`.
- O aviso novo, de que o bloco age sobre todas as escolas e só roda com dado sintético, está correto e reforça a regra 20, item 17. Se o bloco puder rodar fora do desenvolvimento, vale considerar uma trava no próprio SQL, por exemplo recusar quando existir escola não marcada como sintética.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-06 03:25:00 · `tasks/prd-discursiva-e-redacao/6_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)

Bloqueantes: nenhum.

Esta rodada mudou quatro arquivos e não trouxe correção exigida a conferir:
- O bloco `volta-da-f6c` do runbook agora apaga também os artefatos cuja origem é um artefato com discursivas. Sem isso, a chave `artefato_origem_*`, que é `no action`, recusaria o `delete` da origem.
- O bloco ganhou um comentário SQL dizendo que ele age sobre todas as escolas. Isso atende à recomendação do `tenancy-guardian`.
- O teste de integração do runbook ganhou o artefato filho, e a contagem esperada subiu de 4 para 5 artefatos.
- Entrou um caso novo de log (regra 20, item 9). Ele primeiro confere que alguma linha foi capturada e depois confere que não aparecem o texto de um aluno, o nome de uma aluna nem o nome da professora.

O schema (`packages/core/src/db/schema/artefato.ts:19-21`) diz que não se adapta uma versão adaptada. Então não existe cadeia de origem com mais de um nível, e o `exists` de um nível basta.

Recomendações:
- `tasks/prd-discursiva-e-redacao/6_task.md:64`: a coluna "Caso" ainda traz o nome antigo do teste do runbook ("a mista aprovada, a redação e a versão adaptada"). O teste em `apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts:380` passou a se chamar "... a versão adaptada e o artefato que aponta para ela ...". Atualize o nome para que a busca pelo texto exato ache o teste.
- `tasks/prd-discursiva-e-redacao/6_task.md:95`: o texto ainda fala em "quatro atividades". O banco do teste agora tem também o artefato filho da mista. Acrescente o filho a essa frase.
- O caso novo "o que fica no log" não aparece na tabela "Testes que provam a regra" do `6_task.md`. Vale uma linha para ele.
- `tasks/prd-discursiva-e-redacao/6_task.md:125`: "Os 22 primeiros blocos foram aplicados à mão" não diz se os 2 blocos novos de mutação, em `encerramento.ts`, também foram aplicados e ficaram vermelhos. Escreva isso.

## test-engineer · 2ª rodada · APROVADO · 2026-12-06 03:25:17 · `tasks/prd-discursiva-e-redacao/6_task.md`

VEREDITO: APROVADO

**Correção exigida na rodada 1:** feita. `tasks/prd-discursiva-e-redacao/6_task.md` ganhou dois blocos para a cláusula `discursivasEmBranco: !escreveramDiscursiva.has(alunoId)`, em `packages/core/src/atividade/encerramento.ts:167`:
- **Negação trocada por `escreveramDiscursiva.has(alunoId)`.** O bloco cita o caso das "objetivas em branco com uma discursiva escrita…" (`encerrar-com-discursiva.int.test.ts:107`). Com a mutação, a Ana (objetivas em branco e a discursiva 4 escrita) passaria a ter `em_branco`. A Bia e a Dani o perderiam. As asserções das linhas 122 a 124 ficam vermelhas pelo motivo certo.
- **Cláusula trocada por `true`.** O bloco cita o caso "encerrada, a correção de quem escreveu tem `total = 0`…" (linha 83). Numa redação sem objetiva, a Ana passaria a ter `destaques: ['em_branco']`. A asserção da linha 88 fica vermelha.

Os dois blocos chegam à cláusula. O arquivo de teste roda verde: 16 de 16.

**Cenários exigidos:**
- Redação à mão com `total = 0`.
- Prova em branco (RF14) com discursiva escrita, vazia e só com espaço.
- Texto de outra aplicação que não conta.
- Pendentes por questão: 30 alunos, quem abriu e não tocou, pendente e aprovada.
- Aluno transferido.
- Corrida entre o texto e o encerramento.
- Função de correção suspensa.
- `EXPLAIN` pela escola.
- Bloco de volta do runbook.
- Isolamento pela rota (escola B e professora sem vínculo) e pelo repository (escola B e ano anterior).
- Log sem dado pessoal.

**Cobertos:** todos. O que mudou nesta rodada também está coberto:
- **Novo caso de log** (linha 246). Ele só vale porque o teste também exige que alguma linha de log tenha sido capturada (`linhasDeLog.length > 0`).
- **Artefato filho pela origem no bloco do runbook** (linha 380). Se o `or exists (... o.id = a.origem_id ...)` sair do SQL, o `delete` da origem bate na FK `no action`. As contagens depois do bloco (linhas 428 e 432) também deixariam de fechar. O teste falharia.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Nome antigo na tabela.** `tasks/prd-discursiva-e-redacao/6_task.md:64` ainda cita o caso pelo nome antigo ("…(a mista aprovada, a redação e a versão adaptada)…"). O teste foi renomeado para "…a versão adaptada e o artefato que aponta para ela)…" (`encerrar-com-discursiva.int.test.ts:380`). Hoje a linha da tabela aponta para um caso que não existe com esse nome. Vale alinhar antes da validação, que procura o teste pelo nome. Nenhum bloco de mutação cita esse nome, então o portão não é afetado.
2. **Texto desatualizado.** `6_task.md:95` ainda diz "as quatro atividades". Agora o banco do teste também tem o artefato filho; vale atualizar o texto.
3. **Caso de log fora da tabela.** "depois de escrever, encerrar e ler a correção, nenhuma linha de log tem o texto de um aluno…" (linha 246) não tem linha na tabela "Testes que provam a regra". Vale acrescentar uma, para a validação enxergá-lo.
