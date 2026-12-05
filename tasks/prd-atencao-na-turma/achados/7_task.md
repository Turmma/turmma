# Achados das revisões — `tasks/prd-atencao-na-turma/7_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-05 04:09:12 · `tasks/prd-atencao-na-turma/7_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta tarefa. A rota só lê tabelas que já existiam (`vinculo`, `turma`, `atividade_aplicada`, `artefato`, `entrega`, `correcao`), todas com `escolaId` e `anoLetivoId`.

Queries verificadas: a 7.0 não criou query nova. `EvolucaoService` (`apps/api/src/atividade/atencao/evolucao.service.ts`) usa seis métodos de repository que já existiam e não mudaram nesta tarefa:
- `DesempenhoRepository.disciplinasDaProfessora`, `lotesAprovados` e `descricoesDasHabilidades`
- `AtencaoRepository.alunos`, `aplicacoes` e `acertos`

Todos tiram o escopo do contexto, com `requireEscolaId()`, `requireAnoEmCurso()` e `requestSessao().usuarioId`. Os joins também casam `escolaId` e `anoLetivoId`.

Os outros pontos da auditoria:
- **Entrada do cliente:** a rota recebe só `:id`, validado por `IdPipe`. Não aceita `escolaId` nem query string.
- **Bloqueio antes de ler:** o service confere o alcance do papel (`turma_vinculada`, linha 91) e depois o vínculo confirmado (linha 96) antes de ler qualquer dado.
- **Mesma resposta em todo caso de recusa:** qualquer recusa responde `NAO_ENCONTRADO`, igual ao id inexistente.
- **Saída:** o esquema da resposta é um `z.strictObject` sem id nem nome de aluno. As contagens de alunos passam por `pisoDeTres`.
- **Camada de rede:** o papel de rede é recusado no service, e há teste disso.
- **`@Unscoped()`:** não aparece.

Teste de isolamento: presente e efetivo. Os casos novos em `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` cobrem:
- a turma da escola B pelo token da A, e a turma onde a professora não leciona;
- o vínculo encerrado, o pendente e o contestado;
- a escola sem ano em curso;
- o `:id` malformado;
- coordenação e aluno pela rota HTTP;
- coordenação, aluno e rede chamando o service direto.

Cada caso compara a resposta com a de um UUID inexistente e, antes, confirma com 200 que há dado do outro lado. Se a linha 96 (sem disciplina na turma, responde não encontrado) ou a linha 91 (conferência do papel) for removida, o caso correspondente quebra. A borda da rota entrou em `apps/api/test/input-boundary-late-modules.int.test.ts`.

Bloqueantes: nenhum.

Recomendações:
- O caso "turma da escola B pelo token da A" não distingue a cláusula `vinculo.escolaId` da cláusula `vinculo.usuarioId` em `disciplinasDaProfessora` (`apps/api/src/atividade/desempenho/desempenho.repository.ts:59`). Uma professora com vínculo nas duas escolas, autenticada na A e pedindo a turma da B, provaria a cláusula de escola sozinha. Isso vale para as três rotas de atenção e não foi introduzido nesta tarefa.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 04:09:21 · `tasks/prd-atencao-na-turma/7_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (uma leitura do professor na aba Hoje, sem gravação, sem fila e sem IA)
Rate limit: ok (a rota passa pelo `RateLimitGuard` global, que limita pelo usuário e pela escola do token, em `apps/api/src/app.module.ts:183-189`)
Fila e prioridade: ok (não se aplica: nada demorado, medido entre 48 e 57 ms no pior caso de 45 alunos e 40 atividades)
Concorrência: protegida (só leitura, numa transação `repeatable read, read only`; não há "busca, verifica, grava")
Índice e paginação: ok (nenhuma query nova: o service reaproveita as consultas de `AtencaoRepository` e `DesempenhoRepository`, já medidas nas tarefas 3.0, 4.0 e 6.0; a saída tem tetos de 60 habilidades e 200 atividades, com `truncada`)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (a latência e o erro saem de `http.server.request.duration`, que mede toda requisição pela rota template, em `packages/core/src/telemetry/metrics.ts:384`; o `statement_timeout` vem do pool, em `packages/core/src/db/pool.ts:191`; não há alerta novo)
Bloqueantes: nenhum
Recomendações:
- `apps/api/src/atividade/atencao/evolucao.service.ts:92-115`: a transação segura uma conexão do pool durante as cinco leituras. Hoje custa pouco (cerca de 50 ms), mas convém incluir `/evolucao` no cenário de carga junto com `/atencao` e a ficha. Assim a espera do pool, que a regra 80 limita em 100 ms no item 5, fica medida com as três abas abertas juntas.
- `tasks/prd-atencao-na-turma/techspec.md` §12: a própria spec diz que nenhum caso confere o plano das consultas de `/evolucao`. A medida no pior caso é suficiente agora. Se a carga de uma consulta crescer, por exemplo se `acertos` passar a ler mais de uma turma, vale guardar o `EXPLAIN` dela ao lado da medida.
- `apps/api/src/atividade/atencao/atencao.int.test.ts` (caso "a evolução da turma no mesmo pior caso"): o tempo é só impresso, sem nenhuma verificação. Um limite folgado no teste, por exemplo 500 ms, avisaria se o desempenho piorar antes de alguém reler o log.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 04:09:31 · `tasks/prd-atencao-na-turma/7_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As cinco subtarefas foram feitas. A tela de Hoje continua lendo `/desempenho`, como o documento manda até a 11.0. A medida de desempenho a mais em `atencao.int.test.ts` não estava na tabela da tarefa, mas está declarada como divergência.

Aderência à Tech Spec: ok.
- O alcance vem antes de tudo, com o papel conferido no service e as disciplinas da professora.
- Os fatos são lidos numa transação `repeatable read, read only`, na ordem do §5 passo 1.
- Só contam os alunos que estão na turma agora.
- O piso do §5.6 é seguido palavra por palavra: o ponto com menos de 3 corrigidos sai sem acertos e fora da soma, e `alunosAbaixoDaMetade` conta sobre todos os pontos.
- A linha `habilidade: null` vem por último e sem `alunosAbaixoDaMetade`.
- Os tetos são cortados depois da soma, e o schema estrito é conferido na saída.
- A rota tem `IdPipe` e `no-store`.
- As duas divergências da tarefa já estão na `techspec.md` (§4 "Fixado na 7.0" e §12) e no `cenarios.md` §1 "Na evolução (7.0)".

Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo).

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/atencao/evolucao.service.ts:5-6`: o service importa funções puras de outros services: `habilidadeDe` de `atencao.service.ts` e `atividadesPorData`, que a `ficha.service.ts` passou a exportar só para isso. As três rotas já dividem esses ajudantes, então convém tirá-los para um módulo próprio em `atencao/`, para que um service não dependa de outro.
- `evolucao.service.ts:107` e `:110`: `abaixo.filter(... codigo === codigo)` roda uma vez por habilidade. Com 60 habilidades e 45 alunos o custo não pesa (a medida deu 48 a 57 ms), mas contar por código uma vez só, num `Map`, deixa a leitura mais clara.
- `evolucao.service.ts:11`: a ordem das habilidades depende do `orderBy(sql\`habilidade.codigo\`)` do `AtencaoRepository.acertos`, que hoje põe o nulo por último só porque esse é o padrão do Postgres. Escrever `nulls last` na consulta deixa explícito o que a Tech Spec fixa (a linha sem habilidade é a última), em vez de depender do padrão do banco.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 04:09:40 · `tasks/prd-atencao-na-turma/7_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A tarefa só lê. `EvolucaoService.read` roda numa transação `repeatable read, read only` (`apps/api/src/atividade/atencao/evolucao.service.ts:114`), e um caso prova isso (`evolucao.int.test.ts:375`). Não há insert em `nota` nem em `correcao` em `apps/api/src/atividade/atencao/`. Todos com autor humano? Sim, porque não há escrita.

Decisão autônoma sobre aluno: ausente. `alunosAbaixoDaMetade` é só uma contagem por habilidade, sem id e sem nome, e passa por `pisoDeTres` (`evolucao.service.ts:55`). Ela não aciona nada, não encaminha ninguém e não sugere aprovação nem reprovação.

Aprovação registrada: ok. A evolução só lê acertos de lote em estado `aprovada` (`apps/api/src/atividade/atencao/atencao.repository.ts:161`). Um lote corrigido pela IA e ainda pendente não aparece na tela da turma, e um caso prova isso (`evolucao.int.test.ts:164`, o lote pendente "não entra em número nenhum"). Os acertos vêm de `correcao.porHabilidade`, que é só de objetiva. O esquema exclui discursiva, então a D55 é cumprida (`packages/core/src/db/schema/correcao.ts:14`). Não há nota nem sugestão de nota em discursiva ou redação.

Supervisão do tutor: ok. O tutor não é tocado por esta tarefa.

Autonomia declarada e visível: sim. Nenhum agente é novo ou alterado.

Os outros itens que verifiquei:
- **Supervisão não é vigilância (item 7):** a resposta mostra só acerto agregado por habilidade e por atividade. Não há tempo, navegação nem inferência de comportamento ou emoção. Um caso confere que o corpo não leva id nem nome de nenhum aluno (`evolucao.int.test.ts:192`). O contrato recusa `alunoId` e `nome` e não aceita contagem de 1 ou 2 (`packages/shared/src/atividade/atencao.test.ts:168-179`).
- **Medir o professor (itens 8 e 9):** coordenação e rede têm `ler_evolucao` igual a `nunca` na matriz (`packages/shared/src/permissao/matriz.expectativa.ts:125,273`). Um caso prova que, chamado direto, o service recusa esses papéis (`atencao-isolamento.int.test.ts`, "chamado direto, o service recusa coordenação, aluno e rede"). A rota não gera ranking nem métrica de professor.
- **Auditoria (item 6):** a leitura é do professor da própria turma e mostra só dado já aprovado, então não precisa de registro novo. A pergunta "quem aprovou e quando" continua respondida pela aprovação do lote, que não mudou.
- **Testes:** rodei `evolucao.int.test.ts` e `atencao-isolamento.int.test.ts`. Os 43 casos passaram.

Bloqueantes: nenhum.

Recomendações:
- Em `evolucao.int.test.ts`, só o lote `pendente` é testado. Vale um caso com lote `rejeitada` ou substituído para provar também nesta rota que só o aprovado entra. Hoje o filtro está no repository (`atencao.repository.ts:161`) e é compartilhado com `/atencao`.
- O JSDoc da classe (`evolucao.service.ts:84`) diz que nada é gravado, "nem auditoria". Vale citar a regra 20, item 10, ali: a leitura do professor da turma não está entre os casos obrigatórios de auditoria. Assim, quem ler depois não toma isso por esquecimento.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 04:09:43 · `tasks/prd-atencao-na-turma/7_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. A rota é só de leitura e usa os dados que as tarefas 3.0 a 6.0 já leem (vínculo de aluno, correção por habilidade, aplicações). A resposta não traz id nem nome de aluno. Toda contagem de alunos passa por `pisoDeTres`, e acerto e total só aparecem num ponto com 3 ou mais corrigidos. O esquema de saída (`evolucaoDaTurmaResponseSchema`) usa `z.strictObject` em todos os níveis e já existia desde a 1.0.

Fora da tabela de dados do docs/lgpd.md: nada. Não há migration nem coluna nova.

Autorização por objeto: ok.
- O service recusa qualquer papel que não seja professor de turma vinculada (`apps/api/src/atividade/atencao/evolucao.service.ts:91`).
- Exige vínculo `confirmado` do usuário da sessão naquela turma, com escola e ano em curso vindos do contexto (`desempenho.repository.ts:53-68`, chamado em `evolucao.service.ts:95-96`).
- Só mostra as disciplinas dessa professora; o caso de Física e Química prova isso.
- Turma de outra escola, vínculo encerrado, `pendente` ou `contestado`, escola sem ano em curso, `:id` malformado, coordenação, aluno e rede: todos respondem `NAO_ENCONTRADO`, igual à turma inexistente (`atencao-isolamento.int.test.ts`, bloco "a evolução", e `input-boundary-late-modules.int.test.ts`).
- Os quatro repositórios reaproveitados aplicam `requireEscolaId()` e `requireAnoEmCurso()`.
- Quem saiu da turma (transferido ou desativado) é filtrado antes de qualquer soma (`evolucao.service.ts:105-107`), e há teste para isso.

Logs: limpos. Não há `logger` nem `console` no código novo. O `logQuery` em `evolucao.int.test.ts:382` só guarda o texto da consulta num array local do teste, sem os parâmetros.

Auditoria: não é exigida aqui. A leitura é do professor da própria turma, que não é caso da regra 20, item 10. Não há exportação nem alteração de nota ou permissão. A ausência de gravação está declarada em `evolucao.service.ts:84`.

Envio externo: nenhum. Não há chamada a provedor de IA nem a serviço de terceiros.

Seed/fixture: sintético ("Aluno Sintético NN ...", "Turma sintética ...", ids de `randomUUID`).

Erro: só o tipado `DomainException(NAO_ENCONTRADO)`. A resposta sai com `Cache-Control: no-store`, e há caso que prova isso. O `IdPipe` está no `:id`.

Pergunta de fechamento: a tarefa não grava nada e não envia nada para fora. O que o sistema guarda sobre o aluno e o registro de envios continuam do jeito que já eram respondidos. Esta rota não cria dado novo para incluir no arquivo do titular.

Bloqueantes: nenhum.

Recomendações:
1. Risco de deduzir a nota de um aluno comparando a tela ao longo do tempo. Um ponto com exatamente 3 corrigidos que depois passa a 4 (por exemplo, um aluno que fez a segunda chamada e a turma sabe quem foi) deixa ver, pela diferença de `acertos`, o acerto daquele aluno numa tela projetada em sala. O piso de 3 por resposta não impede isso. Proponho registrar esse risco na AIA ou em `revisao-spec.md`, e talvez na pendência da tela 11.0: projetar só pontos fechados ou com folga acima do piso. Não bloqueia, porque está dentro do piso aprovado na spec, rodadas 1 a 4.
2. O caso "o corpo não leva id nem nome" em `evolucao.int.test.ts:192-207` confere os ids e nomes de quem está na turma. Vale incluir também o id do aluno transferido e do desativado que têm acerto aprovado na turma, para matar uma mutação que deixe esse id vazar no `titulo` ou no `id` do ponto.
3. `AtividadeDaFicha` e `atividadesPorData` agora são exportados de `ficha.service.ts` e usados pela evolução. Mover os dois para um módulo neutro, como `atencao.fatos.ts`, evita que um service dependa de outro só por um utilitário. É questão de organização.

Arquivos auditados:
- apps/api/src/atividade/atencao/evolucao.service.ts
- apps/api/src/atividade/atencao/atencao.controller.ts
- apps/api/src/atividade/atencao/evolucao.int.test.ts
- apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts
- apps/api/src/atividade/desempenho/desempenho.repository.ts
- apps/api/src/atividade/atencao/atencao.repository.ts
- packages/shared/src/atividade/atencao.ts

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 04:10:46 · `tasks/prd-atencao-na-turma/7_task.md`

VEREDITO: APROVADO

**Cenários exigidos**
- **Caminho feliz:** a evolução por habilidade e por atividade. Os pontos saem em ordem de data. A segunda chamada e a versão adaptada somam no ponto da original.
- **Casos de borda:**
  - o aluno transferido, com acerto aprovado na turma, e o aluno desativado ficam fora da soma;
  - o professor que dá duas disciplinas na mesma turma (RF5);
  - o aluno que perdeu a avaliação e fez a segunda chamada;
  - o lote pendente não entra em número nenhum;
  - as questões sem habilidade formam a linha `null`;
  - o piso de 3 no ponto, na habilidade e em `alunosAbaixoDaMetade`: o caso de 2, o de 25 com 2, o triângulo e o aluno exatamente na metade;
  - os tetos de 200 e 60, no limite e acima dele, com as somas feitas antes do corte.
- **Permissão:** coordenação e aluno pela rota; coordenação, aluno e rede chamando o service direto.
- **Isolamento:** a turma da escola B, o vínculo encerrado, pendente ou contestado, a escola sem ano em curso e o `:id` malformado, todos respondendo igual ao id inexistente.
- **Concorrência e consistência:** a leitura acontece numa transação `repeatable read, read only`. A rota só lê, então não há escrita concorrente a provar.

**Cobertos**
- As 22 linhas da tabela "Testes que provam a regra" têm caso citado pelo nome. Conferi uma a uma nos dois arquivos de teste, inclusive os itens juntados por ponto e vírgula:
  - "transferido; desativado": os dois estão no mesmo caso;
  - "ponto com 2; com 3": os dois estão no mesmo caso;
  - "encerrado, `pendente`, `contestado`": os três estão no mesmo caso;
  - "coordenação, aluno, rede": a coordenação e o aluno são testados pela rota; os três são testados chamando o service direto.
- Os casos extras que o `cenarios.md` lista para a 7.0 também existem: o aluno corrigido em três pontos conta uma vez, o lote pendente fica fora, o lote só do transferido e do desativado conta em `lotesAprovados`, a linha sem habilidade é a última, os abaixo da metade são os mesmos de `/atencao`, e a transação é provada com uma conexão só.
- As asserções comparam o corpo inteiro com `toEqual` sobre a resposta crua, e o esquema do contrato é estrito. As que olham só o status são sempre seguidas de asserção sobre o resultado.
- Os casos de isolamento têm controle positivo: a mesma leitura devolve `lotesAprovados: 1` antes de ser recusada.
- `node tools/processo/mutacoes.ts --faltando tasks/prd-atencao-na-turma/7_task.md` diz que nenhuma linha nova com condição fica sem bloco. Os 39 blocos apontam para casos que chegam à cláusula mutada. Os três motivos "sem bloco" fazem sentido: a marcação de permissão e o provedor no módulo dão erro de carga quando tirados, e o `parse` da saída é a segunda conferência de um esquema que já tem teste próprio em `packages/shared/src/atividade/atencao.test.ts`.
- Não há `.skip`, teste comentado nem mock de código nosso. Não há chamada de IA.
- Rodei `npx vitest run --project integracao apps/api/src/atividade/atencao/evolucao.int.test.ts`: 18 de 18 passaram, em 9,7 s. Rodei o `atencao-isolamento.int.test.ts` filtrado por "evolução": 6 de 6 passaram.

**Bloqueantes:** nenhum.

**Recomendações**
1. **A rede só é recusada no service.** Em `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` a rede é testada só chamando o service direto, e não pela rota. É o mesmo jeito da lista e da ficha (linhas 141 e 299), e a célula `nunca` da matriz é provada em `matriz.test.ts`. Vale registrar na retro que nenhuma das três rotas testa a rede pela rota.
2. **Falta o aluno que saiu e voltou.** `apps/api/src/atividade/atencao/evolucao.int.test.ts` não cobre esse aluno. A ficha cobre (5.0). Na evolução, o filtro `naTurma` olha só o vínculo de agora e conta todo acerto aprovado dele, também o de antes da saída. Um caso fixaria esse comportamento.
3. **A medida do pior caso não chega ao teto.** O comentário de `analisar()`, nas linhas 309 a 312 do `evolucao.int.test.ts`, admite que sem as estatísticas das tabelas o plano pode estourar o `statement_timeout` de 2 s com a máquina carregada. Os 48 a 57 ms registrados na §12 da `techspec.md` são de 40 atividades, não de 200. Fica para o `infra-guardian` decidir se mede `/evolucao` no teto de 200 atividades, ou se registra na §12 que o plano das consultas não é conferido.
4. **Falta um caso para "nota alterada depois de lançada"** na evolução: um lote reaberto ou recorrigido depois de aprovado. Hoje isso depende do repository das tarefas 3.0 e 6.0. Um caso na evolução provaria que o ponto usa só o lote aprovado em vigor.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-05 04:38:19 · `tasks/prd-atencao-na-turma/7_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova nem migration nesta rodada. Os testes novos semeiam `tentativa_atividade`, `correcao` e `vinculo` com `escola_id` e `ano_letivo_id`.
Queries verificadas: nenhuma consulta mudou. O diff não altera `atencao.repository.ts`, o controller nem o module. Em `apps/api/src/atividade/atencao/evolucao.service.ts`, a troca de `abaixoDaMetade(...).filter(...)` por `quantosAbaixoPorCodigo` só reorganiza a contagem em memória, sobre `acertos`, que continua filtrado por quem está na turma. A resposta segue sem id nem nome de aluno, e toda contagem passa por `pisoDeTres`. O que está no disco é igual ao commit `84d6c559` auditado.
Teste de isolamento: presente e efetivo. `atencao-isolamento.int.test.ts` não mudou desde a rodada aprovada, e os dois casos novos de `apps/api/src/atividade/atencao/evolucao.int.test.ts` provam, cada um com mutação registrada, o filtro por estado do lote e o filtro por quem está na turma agora.
Bloqueantes: nenhum. A rodada anterior não exigiu correções.
Recomendações:
- A minha recomendação da 1ª rodada (a professora com vínculo nas duas escolas) foi recusada com motivo, e a recusa está correta. A FK `vinculo_usuario_da_escola_fk` (`packages/core/src/db/schema/vinculo.ts:62`) amarra `(escola_id, usuario_id)` a `usuario`, então esse caso não distinguiria a cláusula `vinculo.escolaId`. Nada a fazer.
- Os casos novos alteram `vinculo` e `usuario` direto por SQL. Para isolamento isso basta, mas o caminho real de encerrar e refazer o vínculo não passa pela rota. É só cobertura extra e cabe na retro, junto do item já registrado de que nenhuma das três rotas testa a rede pela rota.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-05 04:38:24 · `tasks/prd-atencao-na-turma/7_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. O diff mexe só na leitura de `/evolucao`: o serviço foi reescrito por dentro e ganhou casos de teste. Não há rota nova, consulta nova, migration nem job.
Rate limit: ok (a rota e o guard da 1ª rodada não mudaram)
Fila e prioridade: ok (não se aplica, nada vai para a fila)
Concorrência: protegida (a leitura continua só de leitura, na transação `repeatable read, read only`, e não grava nada)
Índice e paginação: ok. A consulta `AtencaoRepository.acertos` e os tetos de 200 e 60 não mudaram. A contagem de alunos abaixo da metade agora é feita numa passada só, com um mapa por habilidade, em `apps/api/src/atividade/atencao/evolucao.service.ts:25-29` e `:114`. Antes o código filtrava a lista inteira uma vez para cada habilidade. A mudança diminui o trabalho de CPU por requisição.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (o caminho não mudou e não há alerta novo)
Bloqueantes: nenhum. A 1ª rodada não exigiu correções, então não havia nada a conferir.
Recomendações:
- O cenário de carga ainda não inclui `/evolucao`. A recomendação da 1ª rodada está registrada em `TODO.md`, com o Arquiteto como dono, e ficou junto do item da 4.0 sobre `/atencao`. Ela precisa ser feita antes do piloto, e não só na retro.
- O plano de `AtencaoRepository.acertos` com estatística desatualizada continua sem conferência. O item é da 6.0, e esta tarefa juntou a ele a recomendação de guardar o `EXPLAIN`. Ainda não há dono com data: alguém precisa conferir o plano com `EXPLAIN` ou ajustar `autovacuum_analyze_scale_factor` em `correcao` e `entrega` (por migration) antes do piloto.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-05 04:38:25 · `tasks/prd-atencao-na-turma/7_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff não grava em `Nota` nem em `correcao`/`entrega` fora do seed dos testes. Todos com autor humano? sim: o seed do teste cria lotes pelo `semearLote`, e a leitura só conta lote `aprovada`.

Decisão autônoma sobre aluno: ausente. A evolução é leitura agregada para o professor da turma. `alunosAbaixoDaMetade` é uma contagem que passa por `pisoDeTres`. Não aplica nada ao aluno, não o encaminha e não o põe em "Precisa de atenção".

Aprovação registrada: ok. O caso novo "a nota alterada depois de lançada" (`apps/api/src/atividade/atencao/evolucao.int.test.ts:193`) prova que só o lote aprovado em vigor entra. O substituído, o rejeitado e o recorrigido ainda `pendente` ficam fora. Três mutações novas sobre `eq(entrega.estado, 'aprovada')` em `apps/api/src/atividade/atencao/atencao.repository.ts:161` guardam isso. Agora há teste mostrando que correção de IA ainda sem aprovação humana não entra no diagnóstico (regra 70, item 3, e D56).

Supervisão do tutor: não tocada nesta rodada. Sem lacuna.

Autonomia declarada e visível: não tocada. O diff não cria agente nem muda nível de autonomia.

Pontos sem objeção, conferidos no diff:
- **Notas proibidas em discursiva e redação (D55):** nada mudou. A evolução lê o `por_habilidade` da correção de objetiva. Nenhum campo, tela ou prompt de nota sugerida.
- **Vigilância (item 7):** o caso "quem saiu e voltou à turma" (`evolucao.int.test.ts:203`) só decide quais acertos aprovados contam. Não mede tempo, navegação nem comportamento. O caso do corpo sem id nem nome agora cobre também o desativado (`evolucao.int.test.ts:216-227`), o que reforça a saída sem dado nominal.
- **Medir o professor (item 8):** nada mudou. Sem métrica de professor, sem ranking.
- **Auditoria (item 6):** o JSDoc em `apps/api/src/atividade/atencao/evolucao.service.ts:91` agora justifica a falta de auditoria pela regra 20, item 10: a leitura do professor da própria turma não está entre os casos obrigatórios. A justificativa está correta.
- **`quantosAbaixoPorCodigo`** (`evolucao.service.ts:24-29`): é só uma refatoração de desempenho com o mesmo resultado. Três mutações novas a cobrem (`?? 1`, `set(codigo, 1)`, `(?? 1) + 1`).

Correções exigidas na rodada anterior: nenhuma, porque a 1ª rodada não teve bloqueante.

Bloqueantes: nenhum.

Recomendações:
- O risco que o `privacy-guardian` registrou é deduzir o acerto de um aluno quando um ponto passa de 3 para 4 corrigidos. Para a regra 70, ele também é perfilização acadêmica de alto risco. Vale que a AIA do diagnóstico (12.0, 12.1) cite o item 6a da regra 70 ao registrá-lo, e não só a regra 20.

Arquivos relevantes:
- apps/api/src/atividade/atencao/evolucao.service.ts
- apps/api/src/atividade/atencao/evolucao.int.test.ts
- apps/api/src/atividade/atencao/atencao.repository.ts

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-05 04:38:32 · `tasks/prd-atencao-na-turma/7_task.md`

VEREDITO: APROVADO

Esta foi a 2ª rodada. Auditei o diff de `000a49c6` a `84d6c559` (sem a pasta `achados/`) e o que ele afeta. O diff para em `84d6c559`, que não é o HEAD (o HEAD é `1eff62ea`). Por isso conferi a cópia de trabalho contra esse commit. Os arquivos versionados não têm diferença, e os dois arquivos novos (ainda fora do git), `evolucao.service.ts` e `evolucao.int.test.ts`, são idênticos aos de `84d6c559`. Na 1ª rodada não houve correção exigida.

Campos pessoais tocados: nenhum campo novo. Não há migration, schema nem DTO novo. `EvolucaoDaTurmaResponse` continua sem id e sem nome de aluno, e as contagens continuam passando por `pisoDeTres`.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. O começo de `EvolucaoService.read` não mudou (`apps/api/src/atividade/atencao/evolucao.service.ts:98-103`). O acesso exige alcance `turma_vinculada` e disciplina da professora na turma. A turma de outra professora, a de outra escola e a inexistente respondem o mesmo `NAO_ENCONTRADO`. O filtro "quem saiu da turma não entra" (linhas 112-113) também ficou como estava.

Logs: limpos. O diff não acrescenta nenhum log nem `console`.

Auditoria: presente onde a regra exige. Ninguém nesse caminho precisa dela: o professor lê agregado da própria turma, o que não está entre os casos do item 10 da regra 20. A rodada só reescreveu o JSDoc (linha 91) para dar esse motivo, e o comportamento não mudou.

Envio externo: nenhum. A rota não chama IA, por isso não há o que registrar em `ExecucaoAgente`.

Seed/fixture: sintético. Os testes novos geram turmas, vínculos e lotes pelos helpers da bancada (`novaTurma`, `semearLote`, `sql` direto) e não usam dado real.

O que mudou e o efeito na regra 20:
- **`quantosAbaixoPorCodigo` (`evolucao.service.ts:25-29`, uso nas linhas 114 e 117).** Agora conta numa passada só, e o resultado é o mesmo de antes. Recebe o mesmo `acertos` já filtrado pela turma atual, e a saída continua sendo um número por habilidade, com `pisoDeTres` aplicado na linha 62.
- **Caso novo "a nota alterada depois de lançada".** Prova que lotes substituídos, rejeitados ou pendentes ficam fora da conta. Três mutações no `atencao.repository.ts` registradas na tarefa confirmam que o caso pega o erro.
- **Caso novo "quem saiu e voltou à turma".** Conta o acerto aprovado de antes da saída para o aluno que hoje está de novo na turma. Isso não amplia a exposição: o leitor continua sendo o professor da turma, e a saída é agregada e com piso.
- **Caso "o corpo não leva id nem nome".** Passou a cobrir também o aluno desativado (`evolucao.int.test.ts`, cinco alunos com `desativado_em`). Isso reforça a prova de que a resposta não leva dado de quem não está mais ativo.

Pergunta de fechamento: a rota é só de leitura, sem gravação nem envio, e não cria dado novo sobre o aluno. O que o sistema guarda sobre ele, e para onde já foi, continua respondido pelo arquivo do titular que já existia.

Bloqueantes: nenhum.

Recomendações:
- Mantenho a recomendação da 1ª rodada, já registrada no `TODO.md` para a tela da 11.0 e para a AIA da 12.0: avaliar projetar só pontos fechados ou com folga acima do piso, para que comparar a tela ao longo do tempo não revele o acerto de um aluno. A regra do caso "saiu e voltou" (o acerto de antes da saída entra) aumenta um pouco essa diferença entre telas. Vale citá-la na mesma análise da AIA.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-05 04:38:51 · `tasks/prd-atencao-na-turma/7_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações:
- `apps/api/src/atividade/atencao/evolucao.int.test.ts:69`: no caso "quem saiu e voltou", o `update vinculo ... encerrado` filtra só por `turma_id` e `usuario_id`. Hoje funciona porque há um único vínculo do aluno na turma nesse ponto. Acrescentar `and estado = 'confirmado'` deixa o caso firme se a fixture mudar.
- `tasks/prd-atencao-na-turma/7_task.md`: a mutação `abaixo.get(codigo) ?? 1` é morta pelo caso "os pontos saem em ordem de data". O que a mata é a contagem de abaixo da metade numa habilidade sem ninguém abaixo, não a ordem. Um caso com nome dessa regra deixaria a ligação legível.

Sobre o que esta rodada mudou:
- **`quantosAbaixoPorCodigo` em `evolucao.service.ts`:** a troca do `filter(...).length` por habilidade por um mapa montado numa passada não muda o resultado. As mutações do `7_task.md` foram reescritas para a forma nova, com três novas que cobrem a função.
- **Os dois casos novos de `evolucao.int.test.ts` seguem a Tech Spec:**
  - "A nota alterada depois de lançada" segue a §5: só o lote `aprovada`; ficam fora o substituído, o rejeitado e o recorrigido que ainda espera. As três mutações no `entrega.estado` provam o caso.
  - "Quem saiu e voltou" segue a §4, fixada na 5.0: o acerto não é cortado pelo `desde`. A mutação que corta pelo `desde` prova o caso.
- **Caso do corpo sem id nem nome:** agora inclui o desativado.
- **Documentos:** o `cenarios.md` registra os casos novos. As recomendações da 1ª rodada foram para o `TODO.md` com dono, ou recusadas com motivo na tabela do `7_task.md`.
- **Árvore de trabalho:** os dois arquivos não rastreados (`evolucao.service.ts` e `evolucao.int.test.ts`) são idênticos aos do commit 84d6c559 do diff. Fora de `achados/`, o `7_task.md` só ganhou as quatro linhas da tabela de revisões, preenchida pelo hook.

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 04:39:09 · `tasks/prd-atencao-na-turma/7_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** Esta é a 2ª rodada, e a 1ª foi aprovada sem correção exigida. Auditei só o que mudou desde ela:
- a troca de `abaixoDaMetade(...).filter(...).length` por `quantosAbaixoPorCodigo`, em `apps/api/src/atividade/atencao/evolucao.service.ts`;
- dois casos de borda novos: a nota alterada depois de lançada, e quem saiu e voltou à turma;
- o desativado no teste do corpo sem id nem nome;
- 7 blocos de mutação novos e 5 reescritos.

**Cobertos:**
- **Nota alterada depois de lançada:** o caso está em `evolucao.int.test.ts:193`. Entra só o lote aprovado em vigor. O substituído, o rejeitado e o recorrigido que ainda espera ficam fora. A asserção confere o corpo inteiro: `lotesAprovados` 2, acerto 9 de 12 e os dois pontos. Três blocos mutam `eq(entrega.estado, 'aprovada')` em `atencao.repository.ts`, um para cada estado. Cada mutação muda a contagem de corrigidos do ponto ou acrescenta um ponto, então o vermelho vem da própria cláusula.
- **Quem saiu e voltou à turma:** o caso está em `evolucao.int.test.ts:206`. O bloco que filtra pelo `desde` do vínculo atual usa campos que existem de fato (`desde` em `atencao.repository.ts:78`, `aplicadaEm` e `atividadeId` em `:122-125`). Com a mutação, o ponto "antes" cai para 2 corrigidos e sai `menos_de_3`. O vermelho vem da regra, e não de um erro de carga.
- **Corpo sem id nem nome:** o teste de `evolucao.int.test.ts:219` agora inclui o desativado. O controle `alunosAbaixoDaMetade: 3` confere com 5 alunos menos os 2 excluídos.
- **`quantosAbaixoPorCodigo`:** cada parte da linha nova tem bloco próprio:
  - `?? 0` trocado por `?? 1` no uso: "os pontos saem em ordem de data" espera 0 e passaria a receber `menos_de_3`;
  - o incremento trocado por `set(codigo, 1)`: o caso "3 que cumprem" espera 3 e receberia 1;
  - `?? 1` dentro do incremento: o mesmo caso receberia 4.
  
  Os 5 blocos antigos foram reescritos para a linha nova. O mutante que somava todas as habilidades passou a somar os valores do mapa, e continua distinguindo a contagem por habilidade.
- **Contagem de blocos:** 46 (39 + 7), e o `--faltando` está em 0 linhas.
- Rodei `npx vitest run apps/api/src/atividade/atencao/evolucao.int.test.ts`: 20 de 20 passaram.
- Não há `.skip`, teste comentado, mock de coisa nossa nem chamada de IA nos arquivos alterados. A evolução só lê, numa transação `repeatable read, read only`, então não há operação concorrente nova que peça teste em paralelo.
- As recomendações da 1ª rodada estão registradas na tabela da tarefa e no `TODO.md` com destino e dono. Isso inclui as duas minhas (a rede pela rota, para a retro da F6e, e a medida no teto de 200). A recusa da medida no teto tem motivo escrito e a concordância do `infra-guardian`.

**Bloqueantes:** nenhum.

**Recomendações:**
- O caso da nota alterada só existe para `/evolucao`. A mesma cláusula de estado serve `/atencao` e a ficha. Um caso igual em `atencao.int.test.ts` deixaria cada rota com a sua prova, para quando alguém separar as consultas.
- No caso da nota alterada, o lote `substituida` é semeado sem a cadeia completa: o substituído não aponta para ninguém e só o novo traz `substituiId`. Hoje basta, porque a regra filtra por estado. Se a regra passar a seguir a cadeia de `substitui_id`, o caso precisa ser revisto.
