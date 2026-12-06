# Achados das revisões — `tasks/prd-discursiva-e-redacao/8_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-06 07:39:26 · `tasks/prd-discursiva-e-redacao/8_task.md`

VEREDITO: APROVADO

Tabelas verificadas: a tarefa não cria tabela nem migration. Ela passa a usar `correcao_discursiva`, `resposta_discursiva`, `correcao` e `usuario`. As três primeiras têm `escolaId` e `anoLetivoId`. `usuario` é filtrada por `escolaId` e não varia por período.

Queries verificadas:
- `apps/api/src/atividade/correcao/correcao.repository.ts`: `escritasDoLote` (267), `ultimasCorrecoesDiscursivas`, `nomesDe` e `aprovarDiscursivas`. Todas tiram escola e ano de `requireEscolaId()` e `requireAnoEmCurso()`, menos `nomesDe`, que só precisa da escola. Todas rodam depois de o lote ser achado no alcance do professor e travado.
- `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts`: `textosDoDiagnostico` e `correcoesAprovadasDasDiscursivas`. As duas passam por `#minha`, que filtra escola, ano, aplicação e o aluno da sessão. O `leftJoin usuario` também amarra pela escola.
- Nenhum endpoint novo, e nenhum `escolaId` vem do cliente. `aprovarLote` e `meuDiagnostico` seguem o portão que já existia: a resposta é o 404 do inexistente antes de qualquer leitura das discursivas.
- Nenhum `@Unscoped()`. Os ids são UUID. A camada de rede não é tocada.

Teste de isolamento: presente e efetivo. Está em `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts`, no bloco "aprovar o lote e ler o resultado (8.0)". Tirei mentalmente cada cláusula, uma por vez:
- Sem a escola ou sem o ano em `ultimasCorrecoesDiscursivas`, `nomesDe` e `textosDoDiagnostico`/`correcoesAprovadasDasDiscursivas`, os casos da escola B e do ano anterior passam a achar dados e o teste quebra. Sem o aluno, o caso da Bia também quebra.
- Sem a escola ou sem o ano em `aprovarDiscursivas`, a versão pendente seria marcada com uma validação inventada, a chave estrangeira recusa e o teste quebra.
- Sem o ano em `escritasDoLote`, o teste quebra.
- Na rota, o 404 é idêntico ao do inexistente, tanto para o professor de outra escola, turma ou disciplina, para a coordenação e para a aluna em `aprovar-lote`, quanto para o colega, o aluno de outra turma, o da escola B e o do ano anterior em `meu-diagnostico`.

Bloqueantes: nenhum

Recomendações:
- `correcao.repository.ts:267-276` (`escritasDoLote`): o filtro de escola aparece duas vezes, em `respostaDiscursiva.escolaId` e no `correcao.escolaId` da subconsulta. Tirar só um dos dois não quebra o teste. O isolamento continua garantido, mas nenhum teste distingue as duas cláusulas. Vale um comentário dizendo que a redundância é proposital, ou um caso que prove a cláusula de fora sozinha.
- `correcao.repository.ts:227-238` (`consultaDasPendentes`, da tarefa 7.0, fora deste diff): agora é ela que decide `DISCURSIVAS_PENDENTES` em `aprovarLote`, e ela não filtra por `anoLetivoId`. Não vaza nada, porque a aplicação já está no alcance e travada. Mesmo assim, alinhar com as outras consultas da tabela (escola e ano) deixa o padrão uniforme.

## infra-guardian · 1ª rodada · REPROVADO · 2026-12-06 07:40:15 · `tasks/prd-discursiva-e-redacao/8_task.md`

VEREDITO: REPROVADO
Caminho quente tocado: prova
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: faltando
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok

Bloqueantes:

1. `apps/api/src/atividade/correcao/correcao.repository.ts:267` (`escritasDoLote`)
   - **O que está errado:** a consulta cruza `resposta_discursiva` com `correcao` por um `exists`. Ela roda no `GET :id/correcao` e no `aprovar-lote`, logo depois de o `encerrar` criar o lote. Nenhum `EXPLAIN` mede essa consulta com a escola fora da estatística. A consulta irmã, `consultaDasPendentes`, tem essa medida em `encerrar-com-discursiva.int.test.ts:312`, e as leituras da 7.0 têm a delas em `correcao-discursiva.int.test.ts:530`. Esta não tem nenhuma.
   - **Correção exigida, uma das duas:**
     - um `EXPLAIN (format json)` com `analyze` antes de a escola A ganhar linhas, provando que todo nó das duas tabelas entra por índice que cita a escola (`resposta_discursiva_uma_por_numero` e `correcao_uma_por_aluno_no_lote`);
     - ou dividir em duas leituras de uma tabela só e cruzar em memória: os alunos do lote saem de `correcao` por (escola, entrega), e as escritas saem de `resposta_discursiva` por (escola, ano, aplicação).

2. `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:451-455` (`correcoesAprovadasDasDiscursivas`)
   - **O que está errado:** a consulta junta `correcao_discursiva` com `usuario` por `leftJoin`. Ela roda no `meu-diagnostico`, que a turma inteira abre logo depois da aprovação, um dos casos que a regra cita. Não há medida com a escola fora da estatística, e a consulta também não é de uma tabela só.
   - **Correção exigida, uma das duas:**
     - tirar a junção, devolver só o `corrigidaPor` e ler os nomes numa consulta só de `usuario` por (escola, id). É o padrão de `CorrecaoRepository.nomesDe` e da leitura dos nomes da 7.0 em `correcao-discursiva.repository.ts:145`;
     - ou acrescentar o `EXPLAIN` com a escola fora da estatística, provando a entrada por `correcao_discursiva_uma_por_versao` e pela chave de `usuario`.

Recomendações:
- `ultimasCorrecoesDiscursivas` (`apps/api/src/atividade/correcao/correcao.repository.ts:279`) e `aprovarDiscursivas` (`:301`) cobrem a aplicação inteira, não só os alunos do lote. Para a carga não muda nada, porque o tamanho é o de uma turma e as duas usam índice. Mas o aluno de segunda chamada fora do lote entra nas contagens `cega`/`corrigidasPor` e recebe a `validacao_id` deste lote. Vale confirmar com o `conformidade-reviewer` que essa é a população certa.
- A Autoconferência (perguntas 1 e 12) não cita `EXPLAIN` para as cinco leituras novas. Para as de uma tabela só (`ultimasCorrecoesDiscursivas`, `aprovarDiscursivas` e `textosDoDiagnostico`), registrar qual índice cada uma usa: `correcao_discursiva_uma_por_versao`, `correcao_discursiva_uma_pendente` e `resposta_discursiva_uma_por_numero`.

## privacy-guardian · 1ª rodada · REPROVADO · 2026-12-06 07:40:28 · `tasks/prd-discursiva-e-redacao/8_task.md`

VEREDITO: REPROVADO

**Campos pessoais tocados:**
- O código não cria coluna nova. A tarefa passa a usar estes dados:
  - `correcao_discursiva.aprovada_em` e `validacao_id`, agora preenchidos na aprovação.
  - Os ids de quem corrigiu, gravados na validação do lote (`validacao_do_lote.apresentado.discursivas.corrigidasPor`). Essa validação fica por vigência + 5 anos e continua lá depois que o professor é eliminado.
  - O nome de quem corrigiu, que o professor da turma vê no `GET :id/correcao` e o aluno vê no `meu-diagnostico`.
  - O texto do aluno, os níveis e a devolutiva, que o aluno lê no `meu-diagnostico`.

**Fora da tabela de dados do docs/lgpd.md:**
- Os ids de professor em `apresentado.discursivas.corrigidasPor`. A linha "Registro da validação humana de correção" (`docs/lgpd.md:103`) não cita as discursivas nem esses ids. O `TODO.md:5504` passou esse ajuste para a 8.0, que é a tarefa que grava o campo. Não foi feito.

**Autorização por objeto:** ok
- Em `aprovar-lote`, quem não pode recebe o mesmo 404 do lote que não existe: a professora da escola B, a de outra turma, a de outra disciplina, a coordenação e a aluna. Nenhuma versão é marcada.
- Em `meu-diagnostico`, o mesmo 404 vale para o colega da mesma turma, o aluno de outra turma, o da escola B e o do ano anterior.
- As consultas novas filtram por escola, ano e aplicação, e as do aluno também pelo aluno da sessão (`#minha`). Testei de cabeça trocar o id na URL: quem não pode não lê nada.

**Logs:** limpos. O diff não acrescenta nenhum log.

**Auditoria:** presente
- O registro `lote.aprovado` já existia e continua.
- A validação do lote guarda as contagens e os ids, nunca nome, nível, devolutiva, texto ou aluno. O contrato e o `lote.test.ts` conferem isso.
- O aluno lendo o próprio resultado não exige auditoria.

**Envio externo:** nenhum. Nada vai para modelo de IA (D55).

**Seed/fixture:** sintético. Todos os textos, devolutivas e nomes são "Sintético" ou "Sintética".

**Bloqueantes:**
1. `docs/lgpd.md:103`, gravado a partir de `apps/api/src/atividade/correcao/correcao.service.ts:170` e `:324`, com o campo montado em `apps/api/src/atividade/correcao/lote.ts:166`.
   - **O que está errado:** a 8.0 passa a gravar os ids de quem corrigiu as discursivas na validação do lote. Isso inclui colegas que corrigiram mas não aprovaram. Esse registro dura vigência + 5 anos e sobrevive à eliminação do professor, e a tabela de dados não diz isso.
   - A regra 20, item 1, manda atualizar a tabela na mesma tarefa que grava o campo. O `TODO.md:5504` deu esse ajuste à 8.0, e ele continua aberto.
   - **Correção exigida:** acrescentar à linha 103 que o registro também guarda as contagens das discursivas (corrigidas, em branco, se foi às cegas). Dizer ainda que guarda os ids de quem corrigiu, que podem ser professores que não aprovaram. E dizer que esses ids ficam depois da eliminação deles, como os demais ids do registro, sem nome, nível, devolutiva, texto ou aluno. Depois, fechar o `TODO.md:5504`.

**Recomendações:**
- Antecipar para a 8.0 o item do `TODO.md:5505`, hoje marcado para a 9.0. A linha 50 do `docs/lgpd.md` deveria dizer quem vê o nome de quem corrigiu: o aluno, no `meu-diagnostico`, como fica em `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:409`; e o professor que alcança a turma, no `GET :id/correcao`. Também deveria dizer que quem foi eliminado aparece sem nome. É o contrário do gabarito corrigido e do arquivo do titular (D85), e essa exposição já está no código desta tarefa.
- `nomesDe` (`apps/api/src/atividade/correcao/correcao.repository.ts`) só devolve o nome vazio para quem foi eliminado. O professor que encerrou o vínculo e continua com conta segue aparecendo com nome. O docblock fala em "quem saiu da escola", e o teste (`aprovar-com-discursiva.int.test.ts:497`) simula isso apagando a pessoa. Vale alinhar o texto com o que o código faz.

**Pergunta de fechamento:** o código responde. O arquivo do titular (`packages/core/src/titular/leitura-do-titular.ts`) já cobre `correcao_discursiva`: a versão aprovada com nível e devolutiva, a pendente sem conteúdo. Esta tarefa não envia nada para fora. O que falta é o mapa de dados documentar os ids guardados na validação, que é o bloqueante acima.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-06 07:40:35 · `tasks/prd-discursiva-e-redacao/8_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. Nada no diff grava em `Nota`. A única escrita nova é `CorrecaoRepository.aprovarDiscursivas` (`apps/api/src/atividade/correcao/correcao.repository.ts:609`). Ela marca `aprovada_em` e `validacao_id` em `correcao_discursiva`, cujos níveis e devolutiva foram escritos por um professor (`corrigidaPor`, tarefa 7.0). Ela só roda dentro de `aprovarLote`, que um humano dispara (`validacao_do_lote.confirmada_por`). Todas com autor humano? sim.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok.
- A correção das discursivas só chega ao aluno depois da aprovação do lote. Ela é aprovada na mesma transação da validação (`apps/api/src/atividade/correcao/correcao.service.ts:754`).
- `apresentado.discursivas` guarda as quatro contagens e quem corrigiu, só pelo id. Não guarda nível, devolutiva, texto nem aluno.
- A marca de leitura também cobre as discursivas. Se a professora não viu o estado atual, a aprovação responde `CONFLITO` (D56).
- `DISCURSIVAS_PENDENTES` é conferido depois das duas travas, e o gatilho do banco é a segunda barreira.
- `meu-diagnostico` lê só a versão aprovada (`isNotNull(aprovadaEm)`).
- A auditoria responde "quem aprovou e quando" pela cadeia `correcao_discursiva.validacao_id` → `validacao_do_lote.confirmada_por`, com `lote.aprovado` na auditoria.
- A exceção da D47 não aparece em nenhum outro agente.

D55 e D46: ok.
- Nenhum modelo de IA lê ou escreve sobre o texto do aluno.
- `escritasDoLote` devolve só aluno e número. `ultimasCorrecoesDiscursivas` devolve só `cega` e quem corrigiu.
- O que confere se a resposta está em branco é a regra fixa `discursivaEscrita` (um caractere que não seja espaço), sem julgar o conteúdo.
- `discursivaDoDiagnosticoSchema` é estrito e não tem total, soma, média, percentual, nota nem conceito. Isso está provado em `apps/api/test/contracts.test.ts` e em `aprovar-com-discursiva.int.test.ts`.

Supervisão do tutor: fora do escopo (a tarefa não toca o Tutor).

Autonomia declarada e visível: sim, sem alteração. A governança e o lote de `total = 0` ficam para a tarefa 10.3.

Supervisão não é vigilância / medir o professor: ok.
- `corrigidasPor` aparece só para o professor da turma. A coordenação recebe 404, como prova o teste de isolamento.
- Não há ranking nem métrica de professor.

Bloqueantes: nenhum.

Recomendações:
1. **O texto da spec diz o contrário do que o código faz na redação só discursiva.** A linha RF17 de `tasks/prd-discursiva-e-redacao/cenarios.md:92` diz que "o `meu-diagnostico` não traz acerto nem total". A API devolve `acertos: 0, total: 0`: o esquema foi decidido assim na 1.0 (`packages/shared/src/atividade/prova.ts:233`), e o teste `aprovar-com-discursiva.int.test.ts:537` confirma os zeros. Além disso, a linha "redação só discursiva" de `8_task.md` diz que `contracts.test.ts` prova que "o contrato não tem total nem a assinatura", mas aquele teste só olha os campos `discursivas[]`.
   - Isso não fere a regra 70 na API, porque zero objetivas não é nota sobre a redação.
   - Mas a garantia de §7b(d) ("nenhum '0 de 0' nem assinatura da IA") passa a depender toda da tela.
   - O que fazer: registrar a divergência no `cenarios.md` e corrigir a coluna "Caso". Assim a 14.0 e a 15.0 sabem que precisam esconder o resumo quando `total === 0`, com o teste de tela que o cenário pede.
2. **`aprovarDiscursivas` marca as versões pendentes da aplicação inteira, não só as dos alunos do lote** (`correcao.repository.ts:613-618`). `apresentado.discursivas` conta só os alunos do lote (`escritasDoLote`). Hoje as duas populações coincidem, porque escrever depois do encerramento é recusado (RF8) e a segunda chamada é outra aplicação. Mesmo assim, limitar a marcação aos alunos com `correcao` naquela entrega (`exists` como em `escritasDoLote`) garantiria pela própria estrutura que a validação só aprova o que registrou como apresentado (D56).
3. **Dois testes de tarefas anteriores devolvem a versão aprovada a pendente com `session_replication_role = replica`** (`correcao-discursiva.int.test.ts:436-445`). Esse estado não existe em produção. Quando a 9.0 entregar a reabertura pela rota, trocar essa montagem pela rota, para o teste não depender de desligar os gatilhos de imutabilidade.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-06 07:40:44 · `tasks/prd-discursiva-e-redacao/8_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em `cenarios.md` §1, RF17 (linha 92), na parte de contrato de `meu-diagnostico` para a redação com `total = 0`
Portão local: carimbo válido

**Bloqueantes:**

1. **A redação com `total = 0` contradiz o `cenarios.md`, e a tarefa diz que cumpre.**
   - **O que o cenário pede.** A linha 92 de `tasks/prd-discursiva-e-redacao/cenarios.md` diz: "Redação (só discursiva): o `meu-diagnostico` não traz acerto nem total", com tipo "contrato". O `8_task.md` põe as linhas de contrato do RF17 no escopo desta tarefa (Contexto e subtarefa 8.3).
   - **O que o código faz.** `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:437-438` devolve `acertos` e `total`, que nessa atividade valem 0. O teste `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts:537` exige exatamente isso: `expect(diagnostico).toMatchObject({ acertos: 0, total: 0, ... })`. O nome do caso, na linha 523, diz o contrário: "sem acerto, total, objetiva nem habilidade".
   - **O que a tarefa afirma.** A linha 62 do `8_task.md` diz que `contracts.test.ts › discursiva-e-redacao 8.0` prova que "o contrato não tem total nem a assinatura". Esse teste (`apps/api/test/contracts.test.ts:541-544`) só filtra os campos que começam com `discursivas[]`. O `total` do topo de `meuDiagnosticoResponseSchema` continua obrigatório.
   - **Por que bloqueia.** Pode ser que manter os zeros seja a leitura certa: o esquema da 2.0 já os previa, e a tela da 14.0/15.0 esconderia o "0 de 0". Mesmo assim, a escolha foi feita em silêncio. Ela não está na tabela "Divergências resolvidas", nem na `techspec.md` §4, nem no `cenarios.md`.
   - **Correção exigida, uma das duas:**
     - (a) Na atividade com `total = 0`, o `meu-diagnostico` deixa de trazer `acertos` e `total`. Isso muda o contrato em `packages/shared`, com teste.
     - (b) Registrar a divergência:
       - Na `techspec.md` §4 (o parágrafo da 8.0) e no `cenarios.md:92`, escrever que a resposta traz `acertos: 0` e `total: 0` e que a tela não os mostra.
       - No `8_task.md`, pôr a linha na tabela "Divergências" e corrigir a linha 62, que diz que o contrato não tem total.
       - Renomear o caso em `aprovar-com-discursiva.int.test.ts:523` para dizer o que ele prova.

**Recomendações:**

- **Duas idas seguidas ao banco no caminho do aluno.** Em `minha-atividade.service.ts:485-486`, `textosDoDiagnostico` e `correcoesAprovadasDasDiscursivas` não dependem uma da outra, mas rodam uma depois da outra, e as duas só começam depois do `Promise.all` da linha 424. O mesmo método já junta as leituras independentes num `Promise.all`, com o motivo escrito no comentário. Vale seguir o mesmo padrão aqui.
- **O alcance de `cega` e `corrigidasPor` é diferente do de `corrigidas`.** Em `apps/api/src/atividade/correcao/correcao.service.ts:158-164` e `lote.ts:329-337`:
  - `cega` e `corrigidasPor` saem de `ultimasCorrecoesDiscursivas`, que lê a aplicação inteira, inclusive a correção (só com devolutiva) de resposta em branco.
  - `corrigidas` olha só as respostas escritas dos alunos do lote.

  O docblock diz "toda correção da aplicação", mas a `techspec.md` §4 diz só "todas feitas às cegas". Vale escrever na Tech Spec que o alcance é a aplicação, para a 14.0 não ler outra coisa.
- **Contornar os gatilhos no teste.** `correcao-discursiva.int.test.ts:360-369` usa `session_replication_role = replica` para devolver uma versão a pendente, contornando os gatilhos. A justificativa está escrita. Quando a 9.0 entregar a reabertura, troque esse atalho pela rota.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-06 07:43:31 · `tasks/prd-discursiva-e-redacao/8_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- Caminho feliz da mista: aplicar, responder, encerrar, corrigir e aprovar.
- Uma discursiva pendente dá `DISCURSIVAS_PENDENTES`, não grava nada, e o `podeAprovar` fica falso.
- O `apresentado.discursivas` com as quatro contagens e dois professores em `corrigidasPor`.
- A marcação das versões na mesma transação da validação.
- O `cega` verdadeiro e falso.
- O `GET` e o `apresentado` com a mesma conta.
- O primeiro lote rejeitado.
- A correção suspensa.
- O gabarito corrigido (F6d) numa mista.
- Versão 1 aprovada e versão 2 pendente.
- `meu-diagnostico` com texto, rubrica, níveis, devolutiva e quem corrigiu, e o professor que saiu fica sem nome.
- A redação de `total = 0`.
- A atividade só objetiva.
- Concorrência: correção × aprovação nas duas ordens e às cegas, aprovação × correção que falta, e dois cliques.
- Isolamento: escola B, outra turma, colega da mesma turma, ano anterior, e o escopo no repository.

**Cobertos:** todos os itens acima têm caso citado pelo nome em `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts`, `discursiva-isolamento.int.test.ts`, `lote.test.ts` e `contracts.test.ts`. Rodei os seis arquivos e todos passaram: 19, 13, 41 e 54 casos.
- As corridas são paralelas de verdade: `WriteBlockTrigger` mais `esperarNaTrava`, sem nenhum `sleep`.
- Não há `.skip`, nem teste comentado, nem mock de coisa nossa.
- Nenhum teste chama provedor de IA.
- As asserções olham as linhas de `correcao_discursiva` e `validacao_do_lote` e o corpo das respostas, não só o status.

**Bloqueantes:**

1. **O teste da mesma transação não prova a regra.** Fica em `aprovar-com-discursiva.int.test.ts:170-187`, e o bloco de mutação dele está em `tasks/prd-discursiva-e-redacao/8_task.md:312-317`.
   - **O que está errado:** o gatilho de recusa fica em `entrega` (linha 176), e ela é atualizada depois de `aprovarDiscursivas`. Por isso o teste só prova um sentido: se a aprovação falha no fim, a marcação volta atrás. O outro sentido fica sem prova.
   - **O bloco declarado fica vermelho pelo motivo errado.** Ele troca a chamada por `new CorrecaoRepository(this.banco)` dentro da transação. Essa escrita aponta para uma validação que ainda não foi gravada em definitivo. A FK `correcao_discursiva_validacao_da_aplicacao_fk` não é adiada, então recusa a escrita (ou a deixa esperando). Com isso, toda aprovação falha. As asserções de atomicidade (linhas 178-180) continuam verdes com a mutação. O vermelho vem só da linha 185, a segunda aprovação, que já não consegue dar 200. Qualquer caso de caminho feliz ficaria vermelho do mesmo jeito.
   - **A variante realista passa verde em todos os casos.** Ela é marcar as versões depois do commit, com `this.banco`, depois que `this.banco.transaction(...)` termina. É o que o `cenarios.md:75` chama de "marcar `aprovada_em` fora da transação". Se a marcação falhar depois do commit, a validação e a entrega `aprovada` ficam gravadas, e as versões continuam pendentes. O aluno, que só lê as versões aprovadas, nunca recebe a devolutiva de um lote aprovado.
   - **Correção exigida:**
     - Criar um caso com o gatilho de recusa em `before update on correcao_discursiva` para aquela aplicação, isto é, falhando na própria marcação. Ele deve exigir 5xx, `validacoesDe(id)` vazio e a entrega ainda `pendente`.
     - Acrescentar um bloco que mova a chamada de `aprovarDiscursivas` para depois da transação, com `this.banco` e o `validacaoId` devolvido, citando esse caso.

**Recomendações:**
- **Texto da linha "redação só discursiva".** Ela diz que o contrato não tem total, mas o contrato tem. A tabela de `8_task.md:62` afirma "o contrato não tem total", e o `contracts.test.ts` só filtra campos dentro de `discursivas[]`. O `meuDiagnosticoResponseSchema` tem `acertos` e `total` no topo, valendo zero (`packages/shared/src/atividade/prova.ts:232-234`), e o próprio teste confere `total: 0` (linha 537). Isso contradiz o `cenarios.md:92` ("não traz acerto nem total"). Convém alinhar o texto da tabela e do cenário com o esquema, deixando o "0 de 0" para as telas da 14.0 e da 15.0.
- **As pendentes e as contagens olham populações diferentes.** `consultaDasPendentes` conta toda resposta escrita da aplicação. Já `escritasDoLote` e o gatilho da 1.0 contam só os alunos com correção no lote. Um texto de aluno fora do lote (a "Bia tardia" do teste de isolamento) trava a aprovação com `DISCURSIVAS_PENDENTES`, mas não entra em `corrigidas`. Vale um caso, ou a frase dizendo por que isso não acontece pela rota.
- **Asserção que depende da ordem dos ids.** `aprovar-com-discursiva.int.test.ts:223` (`[false, true]`) depende de o id da Ana vir antes do da Bia (uuidv7 numa inserção só). Melhor comparar por `aluno_id`, como a regra 40 pede.
- **"Saiu da escola" no nome do caso.** O teste simula com um `corrigida_por` que não existe, o que bate com o "eliminado" do `aprovadoPor`. Professor com vínculo encerrado continua com nome (regra 20, item 18). Vale dizer "eliminado" no nome do caso.
- **Correção suspensa.** O "aprovar espera o lote" (linha 275) só prova o 404 de um id aleatório. É fraco, mas aceitável, porque sem lote não há o que aprovar.
- **Valor ignorado.** O número devolvido por `aprovarDiscursivas` é ignorado em `correcao.service.ts:323`.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-06 08:16:49 · `tasks/prd-discursiva-e-redacao/8_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. Foram revistas `resposta_discursiva`, `correcao_discursiva` e `usuario`, que as leituras alteradas consultam. As duas primeiras têm `escola_id` e `ano_letivo_id`. `usuario` tem `escola_id`.

Queries verificadas:
- `CorrecaoRepository.escritasDaAplicacao` (era `escritasDoLote`), em `apps/api/src/atividade/correcao/correcao.repository.ts`. Continua filtrando por escola e por ano, ambos tirados do contexto autenticado (`requireEscolaId()`, `requireAnoEmCurso()`), e pela aplicação. O id da aplicação vem do lote, que o service só lê depois de confirmar que está no alcance de quem pede. O filtro "só alunos do lote" saiu do SQL e passou para a memória, em `discursivasDoLote` (`lote.ts`). Não há impacto de isolamento: a leitura nunca sai da escola, do ano e da aplicação.
- `CorrecaoRepository.ultimasCorrecoesDiscursivas` e `CorrecaoRepository.nomesDe`: sem mudança de escopo. Escola e ano vêm do contexto, e `nomesDe` lê só usuários da escola do contexto.
- `MinhaAtividadeRepository.correcoesAprovadasDasDiscursivas`, em `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts`. O `leftJoin` com `usuario` saiu. O escopo segue em `#minha` (linha 217): escola, ano, aplicação e o aluno da sessão (`requestSessao().usuarioId`).
- `MinhaAtividadeRepository.nomesDeQuemCorrigiu` (novo): filtra por `usuario.escolaId = requireEscolaId()` e pelos ids pedidos (`inArray`). Esses ids vêm das correções já presas ao aluno da sessão, não de parâmetro do cliente.
- Nenhum controller nem endpoint mudou. Nenhum `escolaId` entra pelo corpo ou pela query string, e não apareceu nenhum `@Unscoped()`.

Teste de isolamento: presente e efetivo.
- `discursiva-isolamento.int.test.ts:466-470`: sem a cláusula de escola em `nomesDeQuemCorrigiu`, o contexto da escola B passaria a achar a professora da escola A, e `expect(await nomes(b.escolaId)).toEqual([])` quebraria.
- `discursiva-isolamento.int.test.ts:485-307`: os casos "só a escola", "só o ano" e "só a aplicação" quebram se a cláusula correspondente sair de `escritasDaAplicacao` ou de `ultimasCorrecoesDiscursivas`.
- `discursiva-isolamento.int.test.ts:472-482`: continua cobrindo escola, ano, aluno e aplicação em `correcoesAprovadasDasDiscursivas`.

Bloqueantes: nenhum.

Recomendações:
- `discursiva-isolamento.int.test.ts`: saiu o caso de integração em que a Bia escreve na aplicação sem ter correção no lote. A exclusão de quem não é do lote agora só tem prova na unidade (`lote.test.ts:310`). Se o service passar a entregar os alunos errados em `alunosDoLote` (`correcao.service.ts:157`), nenhum teste de integração quebra. Vale um caso de integração no `GET …/correcao` com uma escrita de fora do lote. O risco é a contagem sair errada, não vazamento entre escolas.
- `minha-atividade.service.ts:122`: há uma linha em branco duplicada antes de `quemCorrigiu`.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-06 08:17:18 · `tasks/prd-discursiva-e-redacao/8_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum mudou nesta rodada. O diff só toca `correcao_discursiva` (a marcação `aprovada_em`/`validacao_id`, já presente na 1ª rodada), `validacao_do_lote` e leituras. Todos com autor humano? sim. A marcação das versões continua dentro da transação da aprovação humana (`apps/api/src/atividade/correcao/correcao.service.ts:304-328`). Agora há teste para os dois sentidos: `aprovar-com-discursiva.int.test.ts`, os casos "num sentido" e "no outro sentido", este com o gatilho em `correcao_discursiva`.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. `aprovarDiscursivas` só marca com o `validacaoId` da validação humana, na mesma transação. Se a marcação falha, não fica validação e a entrega continua `pendente`, e há teste que prova isso. Nenhuma exceção da D47 aparece fora do Tutor.

Supervisão do tutor: ok. O diff não toca o tutor.

Autonomia declarada e visível: sim. O diff não toca a autonomia.

O que conferi no diff da 2ª rodada:
- **A redação só discursiva devolve `acertos: 0` e `total: 0`.** Isso não afrouxa a D55 nem o item 2a da regra 70:
  - O `total` é o número de objetivas. Não sai de IA e não sai do texto do aluno.
  - As `discursivas` seguem sem total, soma, média, percentual, nota ou conceito. Quem prova é `contracts.test.ts` e a regex em `aprovar-com-discursiva.int.test.ts`.
  - A divergência ficou registrada com as mesmas palavras em `techspec.md` §4, em `cenarios.md` (linha "RF17 Redação") e na tabela de divergências do `8_task.md`.
  - As tarefas que farão a tela já pedem esconder o "0 de 0" e a assinatura da IA: `14_task.md:34` e `:71`, `15_task.md:28` e `:59`. A garantia que a conformidade-reviewer pediu na 1ª rodada está escrita onde precisa.
- **`docs/lgpd.md:103`** agora diz que o registro da validação guarda as contagens das discursivas e os ids de quem corrigiu, inclusive colegas que não aprovaram. Também diz que não guarda nome, nível, devolutiva, texto nem aluno. Isso reforça o que a D56 pede da validação (o que foi mostrado e quem confirmou) e não muda a D55.
- **`docs/lgpd.md:50`** agora diz quem vê o nome de quem corrigiu: o aluno, em `meu-diagnostico`, e o professor que alcança a turma. O que fica visível é o nome do professor como autor. Não há métrica nem ranking de professor, então o item 8 da regra 70 continua intacto.
- **`escritasDaAplicacao`** cruza em memória com os alunos do lote (`lote.ts:162-174`) e só devolve aluno e número, sem texto. O caso da Dani, em `lote.test.ts`, prova que a escrita de quem não é do lote não entra em nenhuma contagem.
- **`nomesDeQuemCorrigiu`** fica numa consulta à parte, presa à escola do contexto, com teste de isolamento para a escola B. Não sobrou nenhuma referência a `nomeDeQuemCorrigiu`.

Conferi também que a árvore de trabalho é igual ao fim do diff (`95ee7c8b`), inclusive o teste novo `aprovar-com-discursiva.int.test.ts`. A única diferença é uma linha a mais no registro de revisores do `8_task.md`.

Bloqueantes: nenhum.

Recomendações:
- `14_task.md` e `15_task.md` pedem a tela sem "0 de 0", mas não dizem que a API continua mandando `acertos: 0` e `total: 0`. Vale citar ali a "divergência da 8.0", para quem fizer a tela não supor que os campos vêm vazios. É só texto, não bloqueia.
- `minha-atividade.service.ts:121-122` tem uma linha em branco duplicada antes de `quemCorrigiu`. É estética.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-06 08:17:29 · `tasks/prd-discursiva-e-redacao/8_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei o diff `b3ab1c65..95ee7c8b`, sem `achados/`. Nos arquivos rastreados, a árvore de trabalho é igual ao snapshot `95ee7c8b`.

**A correção exigida na 1ª rodada foi feita:**
- **`docs/lgpd.md:103` (registro da validação humana de correção):** a linha agora diz que, na atividade com discursiva, o registro guarda:
  - as contagens (corrigidas, em branco e se foi às cegas);
  - os **ids** de quem corrigiu, em `apresentado.discursivas.corrigidasPor`, inclusive de colegas que corrigiram e não aprovaram;
  - nada além disso: nenhum nome, nível, devolutiva, texto ou aluno.

  Na retenção, diz que esses ids ficam depois da eliminação, sem nome. É o que o bloqueante pedia.
- **`TODO.md:5504`:** está fechado com a data e a tarefa.
- **Recomendação da rodada anterior, também atendida:** a linha 50 do `docs/lgpd.md` agora diz quem vê o nome de quem corrigiu: o aluno no `meu-diagnostico` e o professor que alcança a turma no `GET :id/correcao`. Quem foi eliminado aparece só pelo id. O `TODO.md:5505` foi fechado, antecipado da 9.0.
- **A outra recomendação, também atendida:** os docblocks e os testes agora dizem "quem foi eliminado" no lugar de "quem saiu da escola", que é o que `nomesDe` faz.

**Campos pessoais tocados:**
- Nenhuma coluna nova.
- `escritasDaAplicacao` (`apps/api/src/atividade/correcao/correcao.repository.ts:263`) lê só o aluno e o número das respostas escritas da aplicação, nunca o texto. Quais alunos são do lote é decidido em memória, em `lote.ts:163-171`.
- `corrigidasPor` e `cega` passam a ler a aplicação inteira. O texto da linha 103 já cobre isso ("colegas que corrigiram e não aprovaram").
- `meu-diagnostico` agora busca o nome de quem corrigiu numa consulta à parte (`nomesDeQuemCorrigiu`, `minha-atividade.repository.ts:463`).
  - Na saída para o aluno vai só o `{ nome }` (`minha-atividade.service.ts:123-127`).
  - O id do professor não chega ao aluno.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok.
- `escritasDaAplicacao` filtra por escola e ano do contexto e pela aplicação. O service só a chama depois de achar o lote no alcance de quem pede.
- `nomesDeQuemCorrigiu` filtra pela escola do contexto. Os ids que ela recebe vêm só das correções aprovadas do próprio aluno, pelo filtro `#minha`.
- O teste de isolamento prova as duas coisas: a escola B não acha nenhum nome da A (`discursiva-isolamento.int.test.ts:466-470`), e trocar a aplicação, o ano ou a escola não alcança nada (`:483-507`).

**Logs:** limpos. O diff não acrescenta nenhum log.

**Auditoria:** presente. `lote.aprovado` e a `validacao_do_lote` continuam como antes. Há um teste novo de atomicidade (`aprovar-com-discursiva.int.test.ts:189-208`): se a marcação das versões é recusada, nenhuma validação fica gravada e a entrega segue pendente.

**Envio externo:** nenhum. Nada vai para modelo de IA (D55).

**Seed/fixture:** sintético. Os textos, as devolutivas e os nomes novos são todos "Sintético" ou "Sintética".

**Bloqueantes:** nenhum.

**Recomendações:**
- `tasks/prd-discursiva-e-redacao/cenarios.md:91` ainda diz "o professor que saiu da escola sai sem nome". Vale trocar por "o professor eliminado", como no teste e no techspec. Quem só encerrou o vínculo continua com nome.
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:122` tem uma linha em branco duplicada antes de `quemCorrigiu`. É só cosmético.

**Pergunta de fechamento:** o código responde. O arquivo do titular (`packages/core/src/titular/leitura-do-titular.ts`) já cobre `correcao_discursiva`. O mapa de dados agora documenta os ids de quem corrigiu que a `validacao_do_lote` guarda, e esta tarefa não envia nada para fora.

## revisor-geral · 2ª rodada · REPROVADO · 2026-12-06 08:17:46 · `tasks/prd-discursiva-e-redacao/8_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em `cenarios.md` §1, RF17, linha 91 ("o professor que saiu da escola sai sem nome")
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)

**A correção exigida na 1ª rodada foi feita.** O agente escolheu o caminho (b):
- A `techspec.md` §4, no fim do parágrafo "Como a 8.0 fechou…", já diz que a resposta traz `acertos: 0` e `total: 0` e que a tela os esconde.
- O `cenarios.md:92` foi reescrito do mesmo jeito.
- A tabela "Divergências" do `8_task.md` ganhou a linha.
- A linha 62 do `8_task.md` deixou de dizer que o contrato não tem total.
- O caso em `aprovar-com-discursiva.int.test.ts:544` foi renomeado para dizer o que prova.

**Bloqueantes:**

1. **A Tech Spec mudou quem aparece sem nome, e o `cenarios.md` ficou com o texto antigo.**
   - **Onde:** `tasks/prd-discursiva-e-redacao/cenarios.md:91` e `tasks/prd-discursiva-e-redacao/8_task.md:118`.
   - **O que está errado:** nesta rodada, a `techspec.md` §4 passou de "`nome` nulo se a pessoa saiu da escola" para "nulo se a pessoa foi eliminada (quem só encerrou o vínculo segue com a conta e com o nome)". O código faz isso: `minha-atividade.service.ts:123` e `correcao.repository.ts`, em `nomesDe`.
   - O `cenarios.md:91` continua dizendo "o professor que saiu da escola sai sem nome". Na leitura comum, isso é justamente o professor que encerrou o vínculo, e esse agora fica com o nome.
   - A nova linha da tabela "Divergências" (`8_task.md:118`) reconhece a troca ("o texto dizia 'saiu da escola', e o código só trata a pessoa eliminada"). Mas na coluna do cenário ela registra `cenarios.md: não descreve`, e isso é falso: a linha 91 descreve.
   - É o mesmo tipo de falha que bloqueou na 1ª rodada: a divergência está na Tech Spec e no `N_task.md`, mas não no `cenarios.md`, que a 14.0 e a 15.0 vão ler.
   - **Correção exigida:**
     - Reescrever o fim da linha 91 do `cenarios.md` como "o professor eliminado sai sem nome; quem só encerrou o vínculo segue com o nome".
     - Na linha 118 do `8_task.md`, trocar `cenarios.md: não descreve` por `cenarios.md` §1 (RF17, a linha "`meu-diagnostico` aprovado").
     - Alinhar o texto que sobrou no `8_task.md`:
       - linha 61: "o professor que saiu, sem nome" e "(o professor que saiu fica sem nome)";
       - linha 113: "nulo se saiu".

**Recomendações:**
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:121-122`: há duas linhas em branco seguidas antes de `quemCorrigiu`.
- `MinhaAtividadeRepository.nomesDeQuemCorrigiu` é uma cópia de `CorrecaoRepository.nomesDe`: mesma consulta, mesmo `if` de lista vazia e mesmo docblock. Vale extrair uma leitura de nomes por `(escola, id)`, para a regra de quem aparece sem nome ficar num lugar só.
- `8_task.md`, Autoconferência, item 5: ainda descreve a atomicidade só pelo gatilho que recusa a entrega. Falta citar o caso novo, com o gatilho em `correcao_discursiva` (`aprovar-com-discursiva.int.test.ts:189`).

Arquivos citados:
- tasks/prd-discursiva-e-redacao/cenarios.md
- tasks/prd-discursiva-e-redacao/8_task.md
- tasks/prd-discursiva-e-redacao/techspec.md
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
- apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
- apps/api/src/atividade/correcao/correcao.repository.ts
- apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts

## infra-guardian · 2ª rodada · APROVADO · 2026-12-06 08:17:54 · `tasks/prd-discursiva-e-redacao/8_task.md`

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

As duas correções da 1ª rodada foram feitas.

1. **`escritasDoLote`** (`apps/api/src/atividade/correcao/correcao.repository.ts:267`)
   - Foi trocada por `escritasDaAplicacao`, que lê só `resposta_discursiva`. O filtro é (escola, ano, aplicação), que é o prefixo de `resposta_discursiva_uma_por_numero`. O `exists` com `correcao` saiu.
   - Quem é do lote agora se decide em memória, em `discursivasDoLote` (`apps/api/src/atividade/correcao/lote.ts:162-174`). Os alunos vêm de `correcoesDoLote`, que já existia antes desta tarefa.
   - O caso "escrita de quem não é do lote não conta" ganhou teste de unidade em `lote.test.ts`.

2. **`correcoesAprovadasDasDiscursivas`** (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:451`)
   - O `leftJoin` com `usuario` saiu, e a consulta devolve só o `corrigidaPor`.
   - Os nomes vêm de `nomesDeQuemCorrigiu` (`:463`), uma leitura só de `usuario` por (escola, id), que usa o índice `usuario_escola_id_unico`.
   - O isolamento entre escolas dessa leitura está coberto em `discursiva-isolamento.int.test.ts`.

O que eu rodei:
- O typecheck de `apps/api` passou.
- `lote.test.ts`: 33 de 33 passaram.
- `aprovar-com-discursiva.int.test.ts` e `discursiva-isolamento.int.test.ts` juntos: 33 de 33 passaram.
- O teste novo de transação está nesse conjunto. Ele recusa a marcação das versões e confere que nenhuma validação fica gravada e que a entrega continua pendente.

Recomendações:
- `cega` e `corrigidasPor` contam a aplicação inteira, mas `corrigidas` e `emBranco` contam só os alunos do lote. A diferença está escrita na Tech Spec §4. Hoje o resultado é o mesmo, porque escrever depois do encerramento é recusado (RF8). Quem liberar a segunda chamada precisa rever as duas contas. A recomendação da 1ª rodada de confirmar essa população com o `conformidade-reviewer` continua valendo.
- Em `minha-atividade.service.ts:122` ficou uma linha em branco a mais antes de `quemCorrigiu`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-06 08:18:51 · `tasks/prd-discursiva-e-redacao/8_task.md`

VEREDITO: APROVADO

**A correção exigida na 1ª rodada foi feita**

- **O caso novo prova o outro sentido.** O teste "as versões marcadas e a validação saem na mesma transação, no outro sentido" está em `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts:189-207`.
  - O gatilho de recusa fica em `before update on correcao_discursiva`, preso àquela aplicação e a `aprovada_em is not null`. Ele dispara na própria marcação, que vem antes de `correcoes.aprovar(entregaId)` (`correcao.service.ts:327-328`).
  - O teste exige 5xx, `validacoesDe(id)` vazio, a entrega ainda `pendente` e as versões sem `aprovada_em` nem `validacao_id`.
  - Depois de tirar o gatilho, ele aprova outra vez e confere que as versões ficaram marcadas.
- **O bloco de mutação novo fica vermelho pelo motivo certo.** Ele está em `8_task.md:304-328` e cita esse caso pelo nome.
  - A mutação tira `aprovarDiscursivas` da transação e a chama depois, com `this.banco` e `aprovado.validacao.id`.
  - Assim, a validação e a entrega aprovada são gravadas, e só a marcação falha depois. O vermelho vem de `validacoesDe(id)`, que deixa de ser vazio, e da entrega `aprovada`. Esse é exatamente o defeito que o `cenarios.md:75` descreve.
  - O bloco antigo saiu, aquele que dava vermelho só pela FK não adiada.

**O diff desde a 1ª rodada**

- **`escritasDoLote` virou `escritasDaAplicacao`.** A consulta agora lê uma tabela só, e quem é do lote o service decide em memória, em `lote.ts:150-151`.
  - O caso novo da Dani, em `lote.test.ts` › "a escrita de quem não é do lote não conta…", tem bloco próprio (`escritasDoLote = escritas`). Com a mutação, as contas viram 4 corrigidas e 1 em branco, em vez de 3 e 3, e o caso fica vermelho.
  - O argumento que a fiação passa adiante (`doLote.map(...)` trocado por `[]`) tem bloco no caminho feliz.
- **`nomesDeQuemCorrigiu` em `minha-atividade.repository.ts` tem as duas cláusulas provadas.** O teste de isolamento ganhou duas asserções: na escola A vem só o nome da professora, e na escola B não vem nada. Assim, tirar o `eq(usuario.escolaId)` deixa o teste vermelho, e tirar o `inArray` também.
- **`quemCorrigiu` tem bloco de mutação.** O caso "`meu-diagnostico` aprovado…", com o professor eliminado, exige `null`. Se a função devolver `{ nome }` sempre, o teste recebe `{ nome: undefined }` e fica vermelho.
- **A asserção que dependia da ordem dos ids saiu.** A da linha 244 agora compara por `aluno_id`, como pedia a recomendação da 1ª rodada.
- **O caso da redação agora diz o que a API devolve.** O nome do teste, a tabela e o `cenarios.md` assumem `acertos: 0` e `total: 0`, e dizem que a tela é que os esconde. Bate com o esquema.

**O que rodei**
- `aprovar-com-discursiva.int.test.ts`: 20 de 20 passaram.
- `discursiva-isolamento.int.test.ts`: 13 de 13 passaram.
- `lote.test.ts`: os casos passaram.
- Os testes de integração só sobem pela raiz, com `npx vitest run --project integracao <arquivo>`. Rodados de dentro de `apps/api`, o Nest aborta na inicialização. É coisa do ambiente, e não um defeito da tarefa.

Cenários exigidos: os mesmos da 1ª rodada (caminho feliz da mista, `DISCURSIVAS_PENDENTES`, as contagens do `apresentado`, a marcação na mesma transação nos dois sentidos, `cega` verdadeiro e falso, o `GET` igual ao `apresentado`, o primeiro lote rejeitado, a correção suspensa, o F6d numa mista, a versão 1 aprovada e a 2 pendente, o `meu-diagnostico` com o professor eliminado, a redação de `total = 0`, a atividade só objetiva, as corridas paralelas e o isolamento). Somam-se a escrita de quem não é do lote e o nome de quem corrigiu preso à escola.

Cobertos: todos, com o caso citado pelo nome. Não há `.skip`, mock que esconda a regra nem provedor de IA. As corridas seguem paralelas de verdade.

Bloqueantes: nenhum.

Recomendações:
- **`8_task.md:55`.** A citação "› as versões marcadas e a validação saem na mesma transação" casa por prefixo com os dois casos, mas a descrição entre parênteses só fala do primeiro sentido. Convém citar também "… no outro sentido", que é o caso que prova "`aprovada_em` fora da transação deixa vermelho".
- **`8_task.md:68` e `8_task.md:90`, item 3.** Os dois ainda citam "a Bia que escreveu depois" como parte do teste de isolamento do repository, mas esse trecho saiu de `discursiva-isolamento.int.test.ts` nesta rodada. Quem não é do lote agora é a Dani, em `lote.test.ts`. Convém alinhar o texto.

## revisor-geral · 3ª rodada · APROVADO · 2026-12-06 08:42:00 · `tasks/prd-discursiva-e-redacao/8_task.md`

**VEREDITO: APROVADO**

**Escopo:** respeitado.

**Aderência à Tech Spec:** ok.

**Portão local:** carimbo válido para o código atual (typecheck, lint, segredo, dependências, unidade, alvo).

**Bloqueantes:** nenhum.

As três partes da correção exigida na 2ª rodada foram feitas:
- **`cenarios.md:91`:** agora diz "o professor eliminado sai sem nome; quem só encerrou o vínculo segue com o nome". Bate com a `techspec.md:112` ("nulo se a pessoa foi eliminada (quem só encerrou o vínculo segue com a conta e com o nome)").
- **`8_task.md:118`:** a coluna "Onde está na spec" passou de `cenarios.md: não descreve` para `cenarios.md` §1 (RF17, a linha "`meu-diagnostico` aprovado").
- **Texto que sobrou no `8_task.md`:**
  - A linha 61 diz "o professor eliminado, sem nome", e o nome do teste citado é igual ao de `aprovar-com-discursiva.int.test.ts:487`.
  - A linha 113 diz "nulo se a pessoa foi eliminada".
  - Procurei "saiu da escola", "saiu" e "não descreve" nos três documentos. Sobram só:
    - `8_task.md:102`: o `leftJoin` "saiu" na rodada 1. Não fala de pessoa.
    - `8_task.md:115, 116, 119, 120`: "não descreve" em divergências de desenho, aceitas nas rodadas anteriores.

Conferi também as mudanças desta rodada que eu não tinha pedido:
- Os nomes de teste que o `8_task.md` passou a citar existem com esse texto:
  - `aprovar-com-discursiva.int.test.ts:170` ("num sentido") e `:189` ("no outro sentido");
  - `lote.test.ts:310` ("a escrita de quem não é do lote não conta em nenhuma");
  - `discursiva-isolamento.int.test.ts:485` (a Bia em outra aplicação da mesma escola).
- O arquivo de teste não rastreado é igual ao da foto da rodada (`5369a9c4`).
- A única mudança de código foi tirar uma linha em branco em `minha-atividade.service.ts`.
- O item novo do `TODO.md` registra a recomendação da 2ª rodada.

**Recomendações:**
- A segunda metade da linha RF17 do `cenarios.md:91` ("quem só encerrou o vínculo segue com o nome") não tem teste que a prove. O caso em `aprovar-com-discursiva.int.test.ts:487` só cobre o professor eliminado. Hoje o código faz o que a linha diz: `nomesDeQuemCorrigiu` em `minha-atividade.repository.ts:463` e `nomesDe` em `correcao.repository.ts:284` filtram só por escola e id, sem olhar o vínculo. Um caso com o vínculo encerrado e o nome presente protegeria isso. É assunto para o `test-engineer`, e não reprovo por isso.
- A duplicação de `nomesDe` e `nomesDeQuemCorrigiu` continua. Já está no `TODO.md`, com dono.

Arquivos lidos:
- tasks/prd-discursiva-e-redacao/cenarios.md
- tasks/prd-discursiva-e-redacao/techspec.md
- tasks/prd-discursiva-e-redacao/8_task.md
- apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts
