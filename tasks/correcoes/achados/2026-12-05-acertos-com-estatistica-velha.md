# Achados das revisões — `tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 18:40:55 · `tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A tarefa só muda uma leitura, `AtencaoRepository.acertos`. Nenhum insert, update, job, seed ou importação novo grava em `nota` ou `correcao`. Os inserts novos em `atencao.int.test.ts` gravam dado sintético para o teste, numa transação desfeita com `rollback`, e nada fica no banco. Todos com autor humano? Não se aplica, porque não há escrita.

Decisão autônoma sobre aluno: ausente. A leitura soma o acerto por aluno, habilidade e atividade para `/atencao`, para a ficha e para `/evolucao`. Não aprova, não reprova nem encaminha aluno, e não grava nada.

Aprovação registrada: ok. A reescrita mantém a regra de só contar correção de lote com `entrega.estado = 'aprovada'`, em `apps/api/src/atividade/atencao/atencao.repository.ts:189` (o número da linha é aproximado). Lote pendente, rejeitado ou substituído continua fora. Isso está provado por teste. O caso "soma por aluno, habilidade e atividade só o lote aprovado…" põe um lote `pendente` com total 9 e confere que ele não aparece. Também há uma mutação registrada que tira `eq(entrega.estado, 'aprovada')` e quebra esse teste. O caso de uma versão adaptada aprovada, que é entrega e não lote, também fica de fora, porque é descartada pelo `atividadeAplicadaId === null`. Isso também tem teste.

Supervisão do tutor: não foi tocada. Nenhuma das quatro leituras lê `sinal_tutor`, `mensagem_tutor` ou a saída da aba, e a techspec continua dizendo isso.

Autonomia declarada e visível: sim, sem mudança. A tarefa não mexe em agente nem em governança.

Os outros itens da regra 70:
- **Vigilância (item 7):** nenhum dado novo. As leituras pegam só `aluno_id`, `entrega_id`, `por_habilidade`, ids e `disciplina_id`. Nenhuma lê nome nem comportamento.
- **Discursiva e redação (D55):** não há campo, prompt ou tela nova. A tela continua sendo alimentada por `correcao.por_habilidade`, que é o diagnóstico da objetiva.
- **Medir o professor (D45):** não foi tocado.
- **Auditoria:** não muda. Leitura de diagnóstico pelo professor da turma não é ação auditada pela regra 20, item 10.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/atencao/atencao.repository.ts`: agora o filtro de lote aprovado depende de a primeira leitura alimentar as outras três. Vale escrever no JSDoc de `acertos` que a `correcao` só é lida pelos `entrega_id` dos lotes aprovados. Assim, uma mudança futura que leia `correcao` direto pela turma não perde em silêncio a garantia de que o diagnóstico só vem de saída de IA aprovada. Hoje o teste de lote pendente pegaria isso, então é só reforço.
- O item novo do `TODO.md` sobre `DesempenhoRepository.acertosPorAlunoEHabilidade` é de desempenho e não pede nada da conformidade. Quando for reescrito, a reescrita precisa manter o filtro `estado = 'aprovada'` com um teste de lote pendente igual ao desta correção.

Arquivos auditados:
- apps/api/src/atividade/atencao/atencao.repository.ts
- apps/api/src/atividade/atencao/atencao.int.test.ts
- tasks/prd-atencao-na-turma/techspec.md
- tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md
- TODO.md

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 18:40:57 · `tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md`

VEREDITO: APROVADO

Esta correção só muda como `acertos` lê o banco. A resposta continua a mesma, ninguém ganha acesso novo e nenhum dado sai do sistema.

**Campos pessoais tocados:** nenhum campo novo. O código lê os mesmos dados de antes: `correcao.aluno_id` e `correcao.por_habilidade`, junto com ids de `entrega`, `atividade_aplicada` e `artefato`. Nenhuma leitura traz nome, matrícula ou o texto de uma resposta. Não há migration.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok.
- Quem pode ler continua sendo decidido antes, em `disciplinasDaProfessora` nos três services. A assinatura de `acertos` e os services não mudaram.
- As quatro leituras de `apps/api/src/atividade/atencao/atencao.repository.ts:179-212` tiram `escola_id` e `ano_letivo_id` do contexto, por `requireEscolaId()` e `requireAnoEmCurso()`. Nada disso vem do cliente.
- A primeira leitura prende os lotes à `turma_id` e ao estado `aprovada`. As outras partem só dos ids que ela devolveu.
- Teste de trocar o id: uma `turmaId` de outra escola não acha lote na primeira leitura e devolve vazio, como antes.
- A correção de uma disciplina que não foi pedida nem chega a ser lida. O teste prova isso com `not.toContain(loteDeFisica)` nos valores da consulta de `correcao`.
- Com lista vazia, o `inArray` do drizzle 0.45.2 vira `false` e não erro. Sem lote aprovado, a função para logo na primeira leitura, e o teste prova isso com `toHaveLength(1)`.

**Logs:** limpos. Não há logger no repository. O `logQuery` dos testes só guarda o texto das consultas num vetor dentro do próprio teste, numa transação que é desfeita no fim.

**Auditoria:** a correção não cria nenhuma ação que precise de auditoria. É uma leitura do professor da turma, pelas mesmas rotas de antes, e quem acessa não mudou.

**Envio externo:** nenhum.

**Seed/fixture:** sintético. Os ids são `randomUUID()`, as turmas se chamam "Turma sintética…", os códigos BNCC são genéricos e a "outra escola" é um UUID que não existe. Tudo roda numa transação desfeita com `rollback`.

**Saída:** o tipo `AcertoNaAtividade` continua o mesmo. Nenhuma entidade é devolvida inteira, e o mapeamento de `apps/api/src/atividade/atencao/atencao.repository.ts:77-88` só monta `alunoId`, `codigo`, `atividadeId`, `acertos` e `total`.

**Pergunta de fechamento:** nada mudou no que o sistema guarda nem para onde envia, então a resposta sobre um aluno continua a mesma de antes desta correção.

**Bloqueantes:** nenhum.

**Recomendações:**
- O teste "o acerto como o repository o lê" usa `set local session_replication_role = replica`, o que desliga as chaves estrangeiras e os gatilhos dentro da transação. Isso basta para fixar o resultado da soma, mas o teste não prova nada de isolamento. O teste da medida cobre isso porque exige `escola_id` e `ano_letivo_id` em todas as consultas. Seria bom escrever essa diferença num comentário do caso.
- O item do `TODO.md` sobre `DesempenhoRepository.acertosPorAlunoEHabilidade` e as leituras de `analista.repository.ts` e `minha-atividade.repository.ts` é de desempenho, não de privacidade. Quando forem reescritas, merecem o mesmo cuidado: o escopo vindo do contexto em cada leitura e nenhum nome lido.

Arquivos auditados:
- apps/api/src/atividade/atencao/atencao.repository.ts
- apps/api/src/atividade/atencao/atencao.int.test.ts
- tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md
- tasks/prd-atencao-na-turma/techspec.md
- TODO.md

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-05 18:40:57 · `tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration. A consulta lê `entrega`, `atividade_aplicada`, `artefato` e `correcao`. As quatro já existiam e têm `escola_id` e `ano_letivo_id`.

Queries verificadas: `AtencaoRepository.acertos` (`apps/api/src/atividade/atencao/atencao.repository.ts:536-591`), agora em quatro leituras.
- Cada leitura filtra por `escola_id` e `ano_letivo_id`. Os dois valores vêm de `requireEscolaId()` e `requireAnoEmCurso()`, ou seja, do contexto autenticado.
- As leituras 2 a 4 também se restringem aos ids que a leitura anterior devolveu.
- `turmaId`, `disciplinas` e `alunoId` continuam chegando dos três services, que já checam a autorização por objeto antes com `disciplinasDaProfessora`. Os services e a assinatura do método não mudaram.
- Nenhum endpoint passou a aceitar `escolaId` do cliente, não há `@Unscoped()` novo e as mensagens de erro não mudaram.
- A camada de rede continua sem alcançar dado individual: a matriz de permissão não mudou.

Teste de isolamento: presente e efetivo.
- **Teste novo, `atencao.int.test.ts:1050`.** Exige, em cada uma das quatro consultas, `"escola_id" = $n` e `"ano_letivo_id" = $n` no texto e os valores da escola e do ano entre os parâmetros. Tirar qualquer cláusula de escopo de qualquer leitura deixa o teste vermelho. As mutações declaradas na tarefa (linhas 101-227) confirmam isso uma a uma.
- **Teste que já existia, `atencao-isolamento.int.test.ts:149`.** Roda `acertos` com os ids da escola B em três contextos: o da A, escola da A com ano da B, e escola da B com ano inexistente. Se o escopo sair das quatro leituras, o caso "escola da A e ano da B" devolve dado da B e falha.

Bloqueantes: nenhum

Recomendações:
- O caso novo de resultado, `atencao.int.test.ts:1090` (`soma por aluno, habilidade e atividade só o lote aprovado…`), cobre outra turma e outra disciplina, mas não tem lote de outra escola na mesma transação. Com um lote da escola B lá dentro, o teste provaria pelo resultado, e não só pelo texto da consulta, que remover um `escola_id` isolado não traz a linha dela.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 18:41:07 · `tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (é a leitura do professor em `/atencao`, na ficha e em `/evolucao`. Não passa por login, tutor, sala, prova, fila nem IA)
Rate limit: ok (nada mudou)
Fila e prioridade: ok (não se aplica, a leitura continua síncrona e curta)
Concorrência: protegida (só há leitura; as quatro leituras rodam na transação `repeatable read, read only` dos três services, em `apps/api/src/atividade/atencao/atencao.service.ts:144`, `ficha.service.ts:162` e `evolucao.service.ts:121`)
Índice e paginação: ok. Os índices usados:
- `entrega` entra por `entrega_turma_idx` (escola, turma, estado, id).
- `atividade_aplicada` e `artefato` entram pela chave primária (`id = ANY`).
- `correcao` entra por `correcao_uma_por_aluno_no_lote` (escola, entrega, aluno).

O caso do plano confere a condição do índice em cada uma. Não há paginação, e não precisa: o resultado é um agregado limitado pelo teto da turma.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (a rota já tem a métrica HTTP; não há alerta novo)
Bloqueantes: nenhum

Recomendações:
1. **Medidas não reproduzidas.** Não consegui rodar `apps/api/src/atividade/atencao/atencao.int.test.ts` porque `@educa/shared` não está compilado neste worktree. Os números (96 a 151 ms com a escola fora da estatística) e o vermelho de antes (10.875.332 linhas contra o limite de 4.800) vêm do registro do implementador. O portão precisa rodar o caso "o acerto se lê em proporção ao número de correções…" antes do commit.
2. **Desempenho da turma com a mesma falha.** `DesempenhoRepository.acertosPorAlunoEHabilidade` (`GET /v1/turmas/:id/desempenho`) foi medido em 58 s na mesma condição, contra o prazo de 2 s. A rota falha sempre na escola recém-chegada. Foi para o `TODO.md` com "antes do piloto", mas sem data. Ele precisa de tarefa com data própria, junto com as duas leituras de `analista.repository.ts` e a de `minha-atividade.repository.ts`, que ainda não foram medidas.
3. **Correções inteiras em memória.** `acertos` agora traz todas as correções da turma para a memória do processo: são 9.000 linhas com `por_habilidade` no teto de 200 lotes. Se esse teto não for imposto em algum lugar, vale um limite explícito, ou ao menos uma linha no JSDoc dizendo que o custo é linear nas correções da turma.
4. **Ordem dos códigos.** `porCodigo` usa `localeCompare`, que depende da ICU do Node e pode ordenar diferente do banco. Para códigos BNCC a ordem dá igual, mas uma comparação por código de caractere (`<`) seria determinística em qualquer ambiente.
5. **Comentário do caso de proporção.** Em `atencao.int.test.ts`, o comentário "somadas as duas leituras" (perto da linha 1071) deveria dizer "a da turma e a do aluno", para não ser confundido com as quatro consultas.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 18:41:19 · `tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido

**Bloqueantes:** nenhum.

**Recomendações:**
- O documento da tarefa se contradiz. A seção "Fora desta correção" diz "Nada" (`tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md:23`), mas "Fora daqui" registra o `DesempenhoRepository.acertosPorAlunoEHabilidade`, que levou 58 s (`:59`). Esse item devia estar também na seção "Fora desta correção".
- Em `apps/api/src/atividade/atencao/atencao.repository.ts`, por volta da linha 205, quando nenhum lote cai nas disciplinas pedidas, a leitura de `correcao` roda mesmo assim, com um `inArray` vazio. O mesmo acontece com a leitura de `artefato` quando a lista `aplicadas` volta vazia. As duas consultas devolvem vazio e só custam uma ida ao banco. Retornar `[]` assim que `atividadeDoLote.size === 0` deixa explícito o que o JSDoc já diz ("Turma sem lote aprovado não lê mais nada") e tira uma consulta que nunca devolve linha.
- A ordem por código agora usa `localeCompare` do Node, e não mais o collation do banco. Com códigos BNCC em maiúsculas e dígitos, o resultado é o mesmo. Se entrar código com outra forma, como letra minúscula ou acento, as duas ordens podem divergir. Uma linha no JSDoc de `porCodigo` registrando isso basta.

Conferi também:
- **Equivalência com a consulta antiga.** A soma por aluno, habilidade e atividade continua igual, com a atividade dada por `coalesce(origem_id, id)`. O lote `pendente`, o de outra disciplina, o de outra turma e a versão adaptada (que não tem `atividade_aplicada_id`) continuam fora.
- **Transação.** Os três services chamam dentro de `repeatable read, read only`: `atencao.service.ts:144`, `ficha.service.ts:162` e `evolucao.service.ts:121`. As quatro leituras veem o mesmo instante, como o JSDoc afirma.
- **Escola e ano.** Cada leitura leva `escola_id` e `ano_letivo_id` do contexto, e o teste confere isso no texto SQL de cada consulta.
- **Tech Spec.** A seção 5, passo 1 (a), passou a descrever as quatro leituras. Não sobrou referência ao `jsonb_to_recordset` nem ao `orderBy` antigo nos services.
- **`TODO.md`.** Os itens fechados e a remoção das repetições batem com o que o documento declara.

Arquivos:
- `apps/api/src/atividade/atencao/atencao.repository.ts`
- `apps/api/src/atividade/atencao/atencao.int.test.ts`
- `tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md`
- `tasks/prd-atencao-na-turma/techspec.md`

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 18:43:27 · `tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** o acerto é somado por aluno, habilidade e atividade, só com lote aprovado. A original e a adaptada contam juntas, e a ordem é a do código, com a questão sem habilidade no fim.
- **Casos de borda do domínio:**
  - lote pendente fora da soma;
  - lote aprovado de outra turma fora da soma;
  - a versão adaptada aprovada, que não é lote;
  - turma sem lote aprovado;
  - leitura da ficha (`alunoId`);
  - nota alterada depois de lançada (gabarito recorrigido);
  - aluno transferido;
  - professor que dá duas disciplinas na mesma turma.
- **Carga:** a escola que acaba de entrar num banco com outras escolas, ainda fora da estatística, e a leitura não pode crescer com o produto dos lotes pelas correções.
- **Permissão:** a professora só de Física não vê o lote de Química.
- **Isolamento:** toda leitura presa a `escola_id` e `ano_letivo_id`, com linhas de outra escola na mesma `turma_id`.
- **Concorrência:** as quatro leituras precisam ver o banco no mesmo instante.

**Cobertos:**
- `atencao.int.test.ts` › "o acerto se lê em proporção ao número de correções…" (linha 1050) é o teste que reproduz o problema.
  - Mede linhas tocadas pelo `explain analyze`, sem relógio, então não depende da máquina estar folgada. O limite é 4.800; antes da correção, o documento registra 10.875.332.
  - Confere que o texto e os valores de cada uma das quatro consultas levam `escola_id` e `ano_letivo_id`.
  - Semeia 40.000 correções e 4.000 lotes de uma escola que não existe, na mesma `turma_id`.
- "soma por aluno, habilidade e atividade…" (linha 1090) fixa o resultado.
  - Original mais adaptada dá 1/5. O pendente (0/9), Física e a outra turma ficam fora. A ficha devolve só o aluno pedido.
  - Confere a ordem dos códigos com `null` por último.
  - A correção de Física nem chega à leitura: a lista de lotes da consulta não tem o lote de Física.
  - Turma sem lote aprovado faz uma consulta só.
- "45 alunos e 40 atividades de 20 questões" (`CONSULTAS_DA_LEITURA`, linhas 892-896): cada uma das quatro leituras confere a condição do índice.
- Casos que já existiam e continuam verdes:
  - RF5 (linhas 655-680), professora só de Física;
  - gabarito corrigido (149);
  - transferido (570);
  - acerto em outra turma (585);
  - original e adaptada (508);
  - a lista num instante só (697);
  - `repeatable read` nos três services (`atencao.int.test.ts:725`, `ficha.int.test.ts:909`, `evolucao.int.test.ts:403`).
- **Mutações:** comparei com o `git diff`. Cada condição nova tem o seu bloco, 22 no total. A única linha sem bloco é a do `flatMap` final (`atividadeId === undefined`), e o motivo está escrito e procede: a leitura das correções já se limita aos lotes que estão no mapa, então o ramo não é alcançável.
- **Rodei:** `npx vitest run --project integracao apps/api/src/atividade/atencao/` passou com 130 de 130. Também rodei sozinhos o filtro "acerto" (8 casos) e "a medida" (4 casos), todos verdes.
- Não há `.skip`, mock que esconda a regra nem provedor de IA no caminho.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Repository, linhas 191-206:** com lotes aprovados mas nenhum nas disciplinas pedidas, a quarta leitura vai ao banco com `inArray(..., [])`. O drizzle 0.45 transforma isso em `false`, então funciona, mas é uma consulta à toa. Um `if (atividadeDoLote.size === 0) return []` evita a ida ao banco. Um caso no próprio repository também ajudaria: ler a turma em Física sem lote de Física aprovado e conferir `[]` e três consultas. Hoje esse comportamento só é provado pelo RF5, pelo service.
2. **O limite que o documento declara ficou sem teste.** Uma escola fora da estatística com muitas correções de outras turmas leva a leitura da `correcao` a um custo linear nas correções da escola. O teste de proporção tem só as correções da turma medida. Vale um caso, ou pelo menos uma linha no `TODO.md`, junto com o `DesempenhoRepository.acertosPorAlunoEHabilidade` que já foi para lá.
3. **Teste de proporção, linha 1059:** ele não desliga `enable_seqscan`. Se o planejador um dia escolher varrer a `correcao` inteira, o teste fica vermelho, e esse vermelho é o certo. Vale um comentário dizendo que isso é de propósito, para ninguém "consertar" desligando a varredura.
4. **Teste de resultado, linha 1101:** ele usa `session_replication_role = replica`, que desliga os gatilhos e as chaves estrangeiras. Para isolar o repository isso é aceitável, mas um comentário dizendo que os services cobrem o caminho com gatilhos evita que o padrão se espalhe.

Arquivos:
- apps/api/src/atividade/atencao/atencao.repository.ts
- apps/api/src/atividade/atencao/atencao.int.test.ts
- tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md

## infra-guardian · 2ª rodada · APROVADO · 2026-12-05 19:01:31 · `tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança só toca a leitura do professor em `/atencao`, na ficha e em `/evolucao`.
Rate limit: ok. Nada mudou.
Fila e prioridade: ok. Não se aplica: a leitura continua síncrona e curta.
Concorrência: protegida. Continua só leitura, dentro da transação `repeatable read, read only` dos três services.
Índice e paginação: ok. O retorno antecipado novo em `apps/api/src/atividade/atencao/atencao.repository.ts:209` não deixa a `correcao` ser lida quando nenhum lote cai nas disciplinas pedidas. Com isso a leitura faz 3 consultas em vez de 4. O teste cobre isso com `expect(consultas).toHaveLength(3)` em `atencao.int.test.ts:1153-1154`, e a mutação do bloco está declarada.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok. A rota já tem a métrica HTTP e não há alerta novo.
Bloqueantes: nenhum. A rodada anterior não exigiu correção. Das recomendações do infra-guardian da 1ª rodada:
- A memória linear nas correções da turma ficou escrita no JSDoc, em `atencao.repository.ts:178`.
- A diferença entre a ordem do `localeCompare` e a do collation do banco ficou no JSDoc de `porCodigo`.
- O comentário do caso de proporção foi corrigido.
- A troca de `localeCompare` por `<` foi recusada com motivo, e o motivo procede.

O lote novo de outra escola (`atencao.int.test.ts:1131-1133`) tem a mesma turma, disciplina, ano e aluno. Se ele vazasse, entraria como uma 7ª linha e quebraria o `toHaveLength(esperadas.length)` e a lista de códigos. O teste prova o isolamento pelo resultado, além do texto da consulta.

Recomendações:
- Em `TODO.md`, o item do `DesempenhoRepository.acertosPorAlunoEHabilidade` segue com prazo "antes do piloto" e sem data. É a mesma falha, medida em 58 s contra o prazo de 2 s da consulta. O item registra que a data é do dono (Orquestrador), mas ela precisa sair junto com a próxima tarefa de desempenho, com as leituras de `analista.repository.ts` e `minha-atividade.repository.ts`, que ainda não foram medidas.
- O caso de proporção com muitas correções de outras turmas da mesma escola ficou como item no `TODO.md` e ainda não tem teste. Vale fazê-lo junto com o item acima.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-05 19:01:38 · `tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido

O carimbo cobre o código atual (typecheck, lint, segredo, dependências, unidade, alvo).

Bloqueantes: nenhum.

Conferi o diff da 2ª rodada.

- **Retorno antecipado.** Em `apps/api/src/atividade/atencao/atencao.repository.ts:209`, o `if (atividadeDoLote.size === 0) return []` evita a consulta à `correcao` com lista vazia. O caso novo em `atencao.int.test.ts:1151-1154` lê a outra turma em Física, onde só há lote de Química. Ele espera `[]` e três consultas, e a mutação declarada fica vermelha nesse `toHaveLength(3)`. O documento passou de 22 para 23 blocos e acompanha a mudança.
- **JSDoc de `acertos`.** As linhas 171 e 177-178 agora registram o que os revisores pediram:
  - a `correcao` só é lida pelos `entrega_id` dos lotes aprovados, que é a garantia de conformidade;
  - o custo é linear nas correções da turma.
- **JSDoc de `porCodigo`.** Registra que a ordem vem do `localeCompare` do Node e pode divergir do collation do banco. Isso atende a recomendação do revisor-geral.
- **Comentários do teste.** Explicam por que o `enable_seqscan` fica ligado e o alcance do `session_replication_role = replica`, como o test-engineer e o privacy-guardian pediram.
- **Lote de outra escola.** Atende a recomendação do tenancy-guardian. O lote tem a mesma turma, disciplina, ano e aluno, e o teste confere pelo resultado que ele fica fora.
- **Recomendações recusadas.** A tabela de recomendações sem aplicar dá o motivo de cada recusa, e os motivos procedem. O que ficou pendente foi para o `TODO.md` com dono.
- **Tech Spec.** O passo 1 (a) da seção 5 da `techspec.md` descreve as quatro leituras. A parada depois da terceira leitura é detalhe de implementação e não diverge da arquitetura.

Recomendações:
- `atencao.int.test.ts:1131-1133`: a primeira leitura já filtra a escola, e as outras partem dos ids dela. Por isso o lote da outra escola só aparece no resultado se o `escola_id` sair das quatro leituras ao mesmo tempo. A falta de um filtro só continua sendo pega pelo texto da consulta, no caso da leitura em proporção. O documento já diz isso na seção de mutações, mas o comentário do caso promete mais ("só a escola o separa"). Vale dizer ali que o caso prova as quatro leituras juntas, e não cada uma.

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 19:01:53 · `tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md`

VEREDITO: APROVADO

**Cenários exigidos:** os mesmos da 1ª rodada.
- **Caminho feliz:** a soma por aluno, habilidade e atividade, só com lote aprovado. A original e a adaptada contam juntas, e a ordem é a do código, com a questão sem habilidade no fim.
- **Casos de borda:** lote pendente, outra turma, versão adaptada que não é lote, turma sem lote aprovado, a ficha de um aluno, gabarito recorrigido, aluno transferido e professor com duas disciplinas na turma.
- **Novo nesta rodada:** turma com lote aprovado, mas nenhum na disciplina pedida.
- **Carga:** escola recém-chegada e fora da estatística, num banco com outras escolas.
- **Permissão:** a professora só de Física não lê o lote de Química.
- **Isolamento:** escopo de escola e ano em cada leitura, e um lote de outra escola na mesma turma.
- **Concorrência:** as quatro leituras no mesmo instante, pela `repeatable read` dos services.

**Cobertos:**
- **As quatro recomendações minhas da 1ª rodada foram atendidas:**
  - O `if (atividadeDoLote.size === 0) return []` entrou em `apps/api/src/atividade/atencao/atencao.repository.ts:209`. O caso dele está no repository, em `apps/api/src/atividade/atencao/atencao.int.test.ts:1151-1154`: lê `outraTurma` em Física, onde só há lote aprovado de Química, e espera `[]` com 3 consultas. O bloco de mutação novo (`falha: consultas).toHaveLength(3)`) bate com o diff: sem o retorno antecipado, a quarta leitura roda e o caso fica vermelho pelo motivo certo.
  - O limite linear nas correções da escola foi para o `TODO.md`, com dono.
  - O comentário sobre o `enable_seqscan` entrou em `atencao.int.test.ts:1057`.
  - O comentário sobre `session_replication_role` entrou em `atencao.int.test.ts:1102-1103`.
- **Lote de outra escola (linhas 1131-1133):** tem a mesma turma, disciplina, ano e aluno. O resultado de Química continua preso ao `toHaveLength(esperadas.length)` junto do `arrayContaining`, então uma linha a mais da outra escola deixa o caso vermelho.
- **Seção "Mutações" contra o diff:** a única condição nova é o retorno antecipado, e ele tem bloco. São 23 blocos e 1 linha sem bloco, com o motivo de antes, que procede.
- **Rodei:** `npx vitest run --project integracao apps/api/src/atividade/atencao/atencao.int.test.ts -t "acerto"` passou 8 de 8.
- Nada de `.skip`, de mock que esconda a regra ou de provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. O lote de outra escola em `atencao.int.test.ts:1133` só deixa o caso vermelho se o `escola_id` sair das quatro leituras ao mesmo tempo. Se sair de uma só, as outras ainda separam a escola, como o próprio documento admite em "Mutações". Hoje quem pega o `escola_id` tirado de uma leitura só é o texto da consulta, no caso da leitura em proporção. O comentário "só a escola o separa" pode dizer isso, para ninguém achar que esse lote prova cada cláusula sozinho.
2. Fica a recomendação do `TODO.md` (test-engineer, 1ª): um caso com muitas correções de outras turmas da mesma escola, junto da reescrita do `DesempenhoRepository`.

Arquivos auditados:
- apps/api/src/atividade/atencao/atencao.repository.ts
- apps/api/src/atividade/atencao/atencao.int.test.ts
- tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md
- TODO.md
