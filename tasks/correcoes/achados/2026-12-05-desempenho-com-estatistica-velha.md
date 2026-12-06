# Achados das revisões — `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-05 20:18:34 · `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova e nenhuma migration. As leituras alcançam `entrega`, `atividade_aplicada`, `artefato` e `correcao`, que já têm `escola_id` e `ano_letivo_id`, com id UUID.

**Queries verificadas:**
- **`AtencaoRepository.acertos`** (`apps/api/src/atividade/atencao/atencao.repository.ts:186-230`). As quatro leituras tiram a escola de `requireEscolaId()` e o ano de `requireAnoEmCurso()`, ou seja, do contexto autenticado. O ramo `todas` retira só o filtro de disciplina. O filtro de escola, o de ano e o `inArray` pelos ids já escopados continuam.
- **`AtencaoRepository.acertosPorAlunoEHabilidade`** (`atencao.repository.ts:233-241`). Só soma em memória o que `acertos` devolve e não faz leitura própria.
- **`DesempenhoService.read`** (`apps/api/src/atividade/desempenho/desempenho.service.ts:30-50`). O valor `todas` é decidido no servidor e só depois de `alcance === 'nominal_auditado'` e de `turmaDaEscola`. O `DesempenhoDaTurmaQuery` aceita só `finalidade`, e nenhum endpoint recebe `escolaId` nem disciplinas do cliente.
- **Recusas**: continuam iguais. Turma de outra escola e vínculo ausente respondem `NAO_ENCONTRADO`, então a resposta não confirma que o registro existe.
- **Camada de rede**: não mudou. O `alcanceDe` continua recusando a rede antes da transação.
- **Outros chamadores de `acertos`** (`atencao.service.ts:139`, `evolucao.service.ts:108`, `ficha.service.ts:148`): passam as disciplinas que o servidor resolveu. Ampliar o tipo para aceitar `todas` não abre caminho para o cliente.
- **`@Unscoped`**: nenhum novo. O único no módulo é o de `pulso.repository.ts:72`, que já existia e tem justificativa escrita.

**Teste de isolamento:** presente e efetivo. Tirei mentalmente cada cláusula e o teste quebra em todos os casos:
- **Sem a escola**: em `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts:159`, a leitura da turma da B feita no contexto da A, ou com a escola da A e o ano da B, passaria a achar os lotes da B, e o teste quebra.
- **Sem o ano**: o caso "escola da B e o ano de ninguém" quebra.
- **Contraprova**: o mesmo teste exige resultado não vazio no contexto da própria B, então o vazio dos outros contextos não é falta de dado.
- **`atividade-isolamento.int.test.ts:280` e `:330`**: cobrem a escola trocada, o ano trocado e o ano anterior real pela leitura nova.
- **Cláusula removida em uma leitura só**: é pega por `tocadasNasConsultas` em `atencao.int.test.ts`, que exige `"escola_id" = $n` e `"ano_letivo_id" = $n` no texto de cada consulta. As mutações declaradas no documento da tarefa cobrem esses dois casos, mais o do `estado = 'aprovada'`.

**Bloqueantes:** nenhum.

**Recomendações:**
- Os casos de isolamento leem `acertosPorAlunoEHabilidade` só com `todas`. Um caso com a lista de disciplinas da professora deixaria explícito o caminho dela. O risco é baixo, porque o filtro de disciplina não é escopo de tenant.
- O desempenho passou a depender da `AtencaoRepository`, de outro submódulo. Isso está justificado no documento da tarefa por causa da guarda `repositories-com-escopo`. Vale registrar o acoplamento para a retro, caso o desempenho mude de dono.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 20:18:38 · `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta correção. O diff só mexe em leituras (`acertos`, o novo `acertosPorAlunoEHabilidade` e o `DesempenhoService.read`). A única escrita é a auditoria `turma.desempenho_lido` da coordenação, que já existia. Com autor humano? Não se aplica: nenhum caminho de escrita em Nota foi criado ou alterado.

Decisão autônoma sobre aluno: ausente. A rota continua devolvendo só contagens de questões por habilidade, sem nota, conceito, faixa, posição nem encaminhamento. O `alunosAbaixoDaMetade` já existia, é uma contagem agregada e não aciona nada.

Aprovação registrada: ok. O filtro do lote aprovado vem da aprovação humana da D33 e da D56 e ficou intacto.
- **O filtro não se perdeu.** Ele está em `apps/api/src/atividade/atencao/atencao.repository.ts:189`, na leitura da `entrega` com `estado = 'aprovada'`. A `correcao` só é lida pelos `entrega_id` desses lotes (linha 213 em diante), então nada sai de lote pendente, rejeitado ou substituído.
- **A troca de `tipo = 'lote_de_correcao'` por "tem `atividade_aplicada_id`" é equivalente.** Conferi no banco: a restrição `entrega_alvo_do_tipo` (`packages/core/drizzle/0022_mvp_apresentacao.sql:143`, igual no snapshot 0073) amarra uma coisa à outra nos dois sentidos.
- **O pedido da 1ª rodada do `conformidade-reviewer` na correção anterior foi atendido.** Ele exigia manter o filtro com um teste de lote pendente. O caso `… › o desempenho soma por aluno e habilidade, entre as atividades, só o lote aprovado: o pendente não entra…` cobre a leitura da professora e a de `todas`. A mutação que tira `eq(entrega.estado, 'aprovada')` está registrada como morta por esse caso.
- **Na rota**, `correcao.int.test.ts › só soma lote aprovado: pendente e rejeitado não entram em número nenhum` continua valendo e mata a mutação que zera os acertos no service.

Supervisão do tutor: não se aplica. Nenhuma leitura nova toca o Tutor nem a saída da aba, e o comentário da classe continua dizendo isso (regra 70, item 7).

Autonomia declarada e visível: não se aplica. Nenhum agente foi criado ou mudou de nível.

Os outros itens também foram conferidos:
- **D55 (discursiva e redação):** nada novo grava ou devolve nota, conceito ou devolutiva sobre texto de aluno. A leitura soma o `por_habilidade` da `correcao`, como a consulta antiga.
- **Regra 70, itens 8 e 9 (medir o professor):** nenhuma métrica de professor apareceu.
- **Auditoria da leitura nominal pela coordenação:** continua na mesma transação e antes da resposta (`desempenho.service.ts:85-87`). Passar para `repeatable read` não muda isso, e não ser `read only` está justificado no comentário da linha 35.
- **`docs/regulacao.md`:** não foi tocado e nada no diff pede mudança nele.

Bloqueantes: nenhum.

Recomendações:
- **Lote rejeitado no caso do repository.** O caso de lote pendente fixa o pendente, mas não o rejeitado nem o substituído. Hoje quem os cobre é o teste da rota em `correcao.int.test.ts`. Acrescentar um lote `rejeitada` e um `substituida` ao `comOAcertoSemeado` (`atencao.int.test.ts`) deixa a garantia ao lado da leitura que a sustenta.
- **Leituras do Analista.** O item aberto no `TODO.md` para `AnalistaRepository.acertosPorRecorte` (34,6 s) precisa levar adiante, quando for reescrito, as mesmas condições daqui: `estado = 'aprovada'` em cada leitura, um caso de lote pendente e o escopo vindo do contexto em cada consulta. O texto do item já diz isso; fica registrado para a revisão daquela tarefa.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 20:18:43 · `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md`

VEREDITO: APROVADO

Esta correção não cria campo novo, rota nova, DTO novo, log, auditoria nova nem envio externo. Ela troca a junção de `DesempenhoRepository.acertosPorAlunoEHabilidade` por quatro leituras, e cada uma continua presa à escola e ao ano da sessão.

Campos pessoais tocados: `correcao.alunoId` e `correcao.porHabilidade` (o diagnóstico por habilidade), lidos como antes. A leitura nova não lê nome. O nome do aluno continua saindo só de `desempenho.alunos`, que esta tarefa não mexeu, e chega à resposta pelo mesmo `desempenhoDaTurmaResponseSchema`.

Fora da tabela de dados do docs/lgpd.md: nada. Não há campo nem migration nova.

Autorização por objeto: ok.
- Quem pode ler continua sendo decidido antes da leitura, como antes: a coordenação passa por `turmaDaEscola`, e a professora, por `disciplinasDaProfessora`. A turma que não é dela responde `NAO_ENCONTRADO` (`apps/api/src/atividade/desempenho/desempenho.service.ts:40-45`).
- O valor `todas` só chega a `AtencaoRepository.acertos` pelo caminho da coordenação. Os outros três que chamam `acertos` (`atencao.service.ts:139`, `evolucao.service.ts:108`, `ficha.service.ts:148`) passam a lista de disciplinas da professora.
- As quatro leituras de `acertos` (`apps/api/src/atividade/atencao/atencao.repository.ts:183-225`) pegam a escola e o ano do contexto, com `requireEscolaId` e `requireAnoEmCurso`. Mantêm `estado = 'aprovada'` e só leem a `correcao` pelos ids dos lotes aprovados.
- Ex-aluno da turma continua filtrado pelo `daTurma` no service (`desempenho.service.ts:58`).
- Os testes de isolamento leem o método novo: `apps/api/src/atividade/atividade-isolamento.int.test.ts:280,330` e `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts:159`. O caso de proporção também exige `"escola_id"` e `"ano_letivo_id"` no texto de cada consulta. Trocar o id da turma pelo de outra escola não devolve nada.

Logs: limpos. O `logger` acrescentado no teste (`atencao.int.test.ts`, caso do repeatable read) só guarda o texto da consulta num array, sem saída e sem dado.

Auditoria: presente. `turma.desempenho_lido` continua gravado na mesma transação, antes de responder, na leitura da coordenação (`desempenho.service.ts:85-87`). O `repeatable read` não atrapalha esse registro, porque ele só insere linha.

Envio externo: nenhum.

Seed/fixture: sintético. Os lotes, as correções e as escolas são `gen_random_uuid()` e `generate_series`, numa transação desfeita no fim.

Bloqueantes: nenhum.

Recomendações:
- Hoje há duas definições de "lote". `DesempenhoRepository.lotesAprovados` conta pela coluna `tipo = 'lote_de_correcao'`, e `AtencaoRepository.acertos` exige `atividade_aplicada_id` preenchido. As duas coincidem só por causa da regra do banco `entrega_alvo_do_tipo` (`packages/core/src/db/schema/entrega.ts:117`). Vale um comentário no `lotesAprovados` apontando essa dependência, para que uma mudança na regra não faça a contagem e a soma divergirem em silêncio.
- O item que fica aberto no `TODO.md` para as leituras de `AnalistaRepository` (com a camada de rede ao lado) precisa manter o que esta correção manteve: a escola e o ano do contexto em cada leitura, nenhum nome lido e um teste de lote pendente.

Arquivos auditados:
- apps/api/src/atividade/atencao/atencao.repository.ts
- apps/api/src/atividade/desempenho/desempenho.service.ts
- apps/api/src/atividade/desempenho/desempenho.repository.ts
- apps/api/src/atividade/atencao/atencao.int.test.ts
- apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts
- apps/api/src/atividade/atividade-isolamento.int.test.ts

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 20:18:49 · `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

**Conferido**

- **Filtros da consulta antiga.** A consulta nova continua só com lote aprovado. O filtro `tipo = 'lote_de_correcao'` foi trocado pela exigência de `atividade_aplicada_id`, o que dá o mesmo resultado. Também continua exigindo que a aplicação e o artefato existam. Com `todas`, a disciplina deixa de ser filtrada, como na consulta antiga.
- **Escopo.** A escola e o ano vêm do contexto em cada uma das quatro leituras.
- **Permissão.** A decisão de quem pode ler continua no `DesempenhoService` (`turmaDaEscola` e `disciplinasDaProfessora`), e acontece antes da leitura.
- **Transação.** A transação `repeatable read` aceita a gravação da auditoria da coordenação. Por isso, não ser `read only` está correto.
- **Testes.** O caso do lote pendente atende o que o `conformidade-reviewer` pediu na correção anterior. O isolamento foi apontado para o método novo nos dois arquivos de teste.
- **Itens do `TODO.md`.** Os três itens de origem foram fechados. As leituras do Analista, que só foram medidas, ficaram registradas como item aberto, sem reescrita fora do escopo.
- **Sem pendências.** Não ficou nada sem uso: o `correcao` saiu do import e o tipo antigo foi removido sem deixar referência.

**Recomendações**

1. O tipo `'todas' | readonly string[]` foi escrito de novo em `apps/api/src/atividade/atencao/atencao.repository.ts:185` e `:233`. Ele é o mesmo `DisciplinasDaLeitura` de `apps/api/src/atividade/desempenho/desempenho.repository.ts:7`. Vale ter um tipo só, para os dois não se separarem.
2. O tipo antigo explicava no próprio campo que `codigo` nulo é a questão sem habilidade (classificacao-bncc, 10.0). O tipo novo, `AcertoDoAlunoNaHabilidade` (`apps/api/src/atividade/atencao/atencao.repository.ts:67-68`), deixa isso só no comentário geral, sem a referência à 10.0.
3. `acertosPorAlunoEHabilidade` herda a ordenação de `somarAcertos`, que o `DesempenhoService` já refaz em `apps/api/src/atividade/desempenho/desempenho.service.ts:70`. A ordenação é feita duas vezes e o custo é pequeno, mas é bom saber.
4. Com a estatística em dia, a rota ficou mais lenta, de cerca de 25 ms para cerca de 220 ms. O documento da tarefa já registra isso. Vale o `infra-guardian` confirmar que esse custo no caso normal é aceitável na manhã de segunda, com várias turmas lendo o desempenho ao mesmo tempo.

Arquivos auditados:
- `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md`
- `apps/api/src/atividade/atencao/atencao.repository.ts`
- `apps/api/src/atividade/desempenho/desempenho.repository.ts`
- `apps/api/src/atividade/desempenho/desempenho.service.ts`
- `apps/api/src/atividade/atencao/atencao.int.test.ts`
- `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts`
- `apps/api/src/atividade/atividade-isolamento.int.test.ts`
- `TODO.md`

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 20:19:44 · `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (`GET /v1/turmas/:id/desempenho` é uma leitura da professora e da coordenação; não é login, tutor, sala, prova nem fila)
Rate limit: ok (a rota e os limites não mudaram)
Fila e prioridade: ok (não se aplica; nada foi para a fila e nada novo roda dentro do request)
Concorrência: protegida. É só leitura, numa transação `repeatable read`. A única escrita é o `insert` da auditoria (`packages/core/src/auditoria/auditoria-recorder.ts:46`), que não atualiza linha nenhuma e por isso não gera falha de serialização.
Índice e paginação: ok. A junção de quatro tabelas virou quatro leituras de uma tabela cada, e cada uma tem a escola e o ano do contexto. A prova é medida com a escola fora da estatística (`atencao.int.test.ts`, os casos "o desempenho da turma se lê em proporção…" e "com muitas correções de outras turmas…"). Rodei aqui no ambiente 2 os 6 casos da atenção, os 68 do isolamento e da correção e a guarda `repositories-com-escopo`, e todos passaram. O teto de alunos da rota não mudou.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok. A rota já existia e continua medida pelo histograma HTTP; não há alerta novo.
Bloqueantes: nenhum

Recomendações:
1. `apps/api/src/atividade/atencao/atencao.repository.ts:233`: `acertosPorAlunoEHabilidade` chama `acertos`, e `acertos` ordena com `localeCompare` cerca de 90 mil linhas (45 alunos × 10 habilidades × 200 atividades). Logo depois, tudo é somado em 450 linhas e essa ordem se perde. Pela tabela da tarefa, o banco gasta de 4 a 6 ms e a rota leva cerca de 220 ms. Quase todo o resto é processamento no Node, e enquanto ele roda nenhuma outra requisição daquela instância anda. Vale somar direto por aluno e habilidade, sem a ordenação, e incluir a rota num cenário de carga para medir quanto o Node fica travado com várias professoras abrindo o desempenho ao mesmo tempo.
2. O item novo do `TODO.md` diz que `AnalistaRepository.acertosPorRecorte` levou 34,6 s com a escola fora da estatística, contra o prazo de 2 s da API. Isso derruba a leitura no começo de uso de cada escola, e o item ainda está só como "Antes do piloto". Na rodada anterior, o `infra-guardian` pediu uma tarefa com data própria. Esse pedido continua de pé.
3. `apps/api/src/atividade/atencao/atencao.int.test.ts`: o caso "o desempenho da turma é lido numa transação repeatable read" confere só a primeira e a última instrução. Vale cobrar também que a leitura dos acertos acontece entre elas, para provar que ela não escapa para outra conexão.

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 20:21:36 · `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** o desempenho soma o acerto por aluno e habilidade entre as atividades. A original e a adaptada contam como a mesma atividade, e a questão sem habilidade fica numa linha à parte.
- **Lote pendente:** não entra nem na leitura da professora (disciplinas dela) nem na da coordenação (`todas`). Era a exigência do `conformidade-reviewer` na correção anterior.
- **Borda de disciplina:** a leitura de Química não traz o lote de Física, e a leitura de `todas` traz.
- **Borda de turma:** o lote de outra turma não entra.
- **Isolamento:** o lote de outra escola com a mesma turma, disciplina, ano e aluno não entra. O método novo foi incluído no isolamento por repository, com a escola trocada, o ano trocado e o ano anterior real.
- **Carga:** com a escola fora da estatística do banco, as linhas lidas crescem na proporção das correções. O teste mede isso pelas linhas que o `explain analyze` toca, sem relógio, e cobra a escola e o ano no texto de cada consulta. Um segundo caso semeia 40.000 correções de outras turmas da mesma escola.
- **Consistência:** as quatro leituras e a contagem dos lotes saem da mesma transação `repeatable read`.
- **Permissão:** continua decidida antes, no service (`turmaDaEscola` e `disciplinasDaProfessora`), e a correção não mexe nisso. A rota segue coberta pelos casos que já existiam (`correcao.int.test.ts`, `atividade-isolamento.int.test.ts`, `input-boundary-late-modules.int.test.ts`).

**Cobertos:** os casos estão em `apps/api/src/atividade/atencao/atencao.int.test.ts`.
- **Linha 1088, a proporção do desempenho:** o documento registra vermelho antes (21.156.802 linhas contra o limite de 4.800).
- **Linha 1102, muitas correções de outras turmas:** o limite de linhas tocadas está fixado, e o que vazasse aumentaria a contagem de linhas devolvidas.
- **Linha 1124:** o caso que já existia, refatorado sem perder asserção.
- **Linha 1239, a soma com o pendente:** valores exatos (5 de 9 em Química, 5 de 16 em `todas`) mais a contagem, de modo que o pendente, a outra turma e a outra escola mudariam o número.
- **Linha 1258, repeatable read:** segue o modelo que já existe na linha 726 do mesmo arquivo.
- **Isolamento:** `atencao-isolamento.int.test.ts:159` e `atividade-isolamento.int.test.ts:280` e `:330`.

As três linhas de "Teste que reproduz" e o caso do item do `test-engineer` existem com o nome citado no documento.

O `--faltando` dá 0 linhas, e os 13 blocos alcançam todas as cláusulas novas:
- a chave e as duas somas de `acertosPorAlunoEHabilidade`;
- os dois ramos de `todas`;
- o `estado = 'aprovada'`;
- a escola e o ano no `artefato`;
- o `isolationLevel`;
- a troca de chamada no service.

Rodei, todos verdes:
- os 7 casos novos e vizinhos em `atencao.int.test.ts`;
- `correcao.int.test.ts`, `atividade-isolamento.int.test.ts` e `atencao-isolamento.int.test.ts`, com 68 casos;
- os outros arquivos que leem a rota do desempenho (`substituicao`, `recorrecao`, `atividade`, `embaralhamento`, `analista`, `input-boundary-late-modules`), com 241 casos.

Não há `.skip`, mock nem provedor de IA. A leitura não grava, então não há escrita concorrente a provar.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md:116-121`, o bloco "sempre filtra" põe `[...'todas']` no `inArray` de uma coluna uuid. O vermelho vem da exceção do Postgres (`invalid input syntax for type uuid`), e não da asserção 5 de 16. O caso prova a regra mesmo assim: um filtro que esvaziasse a leitura em `todas` falharia no tamanho. Mas vale trocar o bloco por um que falhe pelo valor, por exemplo `disciplinas === 'todas' ? inArray(artefato.disciplinaId, []) : …`.
2. O caso da linha 1088 fixa só a leitura do acerto. Na rota, `lotesAprovados` e `descricoesDasHabilidades` (`desempenho.repository.ts:62` e `:73`) ainda juntam `entrega`, `atividade_aplicada` e `artefato`. O documento mediu 11 ms ou menos nas três condições, mas nenhum teste fixa isso. Um caso de proporção pelo `DesempenhoService.read` inteiro, com o mesmo `naEscolaForaDaEstatistica`, protegeria a rota toda.
3. O caso da linha 1258 prova o nível de isolamento pelo texto do `begin`, como o da linha 726. Um caso que aprova um lote entre a contagem e a leitura do acerto, usando o `esperarNaTrava` já importado, provaria o efeito.
4. Professor com duas disciplinas na mesma turma: nenhum caso lê `acertosPorAlunoEHabilidade` com as duas disciplinas na lista. Hoje uma vem da lista e a outra só aparece em `todas`. É cobertura extra.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-05 20:36:20 · `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

Esta rodada auditou só o diff desde a 1ª, que tinha saído APROVADO sem correção exigida. O diff muda testes, um tipo, comentários e documentos. Nenhuma consulta nem comportamento em execução mudou.

- **Tipo:** `apps/api/src/atividade/atencao/atencao.repository.ts` passou a usar `DisciplinasDaLeitura`, que vem de `apps/api/src/atividade/desempenho/desempenho.repository.ts:7`. É o mesmo tipo de antes, `'todas' | readonly string[]`. O `import type` não cria ciclo em execução, embora o `DesempenhoService` importe a `AtencaoRepository`.
- **Testes:** em `apps/api/src/atividade/atencao/atencao.int.test.ts` entraram o lote rejeitado, o substituído e a leitura com duas disciplinas. Em `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` entrou a leitura com lista de disciplinas. Isso aumenta o que se prova sobre o filtro `estado = 'aprovada'`. As duas mutações novas registradas em `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md` são pegas por esses casos.
- **Documentos:** o `TODO.md` registra o que ficou pendente, com dono e momento: as leituras do `AnalistaRepository` (34,6 s com a escola fora da estatística do banco), a soma do acerto feita no Node, a prova do efeito do `repeatable read` e o caso de proporção pelo `DesempenhoService.read`.

Recomendações:
- O item do `AnalistaRepository.acertosPorRecorte` no `TODO.md` continua só com "antes do piloto". Ele leva 34,6 s contra o prazo de 2 s da API e está pedido desde duas rodadas atrás. O Orquestrador precisa dar a ele uma tarefa com data própria antes de qualquer cenário de carga com a escola recém-criada.
- O tipo `DisciplinasDaLeitura` é compartilhado entre os dois submódulos e hoje mora no repository do desempenho. Vale levá-lo para um módulo neutro, para não fixar o acoplamento que o `tenancy-guardian` registrou para a retro.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-05 20:36:22 · `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nem migration nova nesta rodada. As que a soma do acerto lê seguem filtrando por `escola_id` e `ano_letivo_id` do contexto: `entrega`, `atividade_aplicada`, `artefato` e `correcao`.
Queries verificadas: `AtencaoRepository.acertos` e `AtencaoRepository.acertosPorAlunoEHabilidade`, em apps/api/src/atividade/atencao/atencao.repository.ts. Mudou só o tipo do parâmetro, que agora é `DisciplinasDaLeitura`, igual a `'todas' | readonly string[]`, e o import é só de tipo. O escopo continua vindo de `requireEscolaId()` e `requireAnoEmCurso()`, e nenhum `escolaId` chega pelo cliente. `DesempenhoRepository.lotesAprovados` ganhou só comentário, em apps/api/src/atividade/desempenho/desempenho.repository.ts.
Teste de isolamento: presente e efetivo. Em apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts, linha 160, entrou um caso com a lista de disciplinas na leitura por aluno e habilidade. Ele exige resultado no contexto da escola B e vazio no da A e com a escola ou o ano trocados, então quebra se sair a cláusula de escola ou de ano. Em atencao.int.test.ts, os lotes rejeitado e substituído e a leitura com as duas disciplinas reforçam o filtro `estado = 'aprovada'`. O lote de outra escola continua na semente.
Bloqueantes: nenhum
Recomendações:
- `atencao.repository.ts:5` importa um tipo de `../desempenho/desempenho.repository.js`, e com isso o acoplamento entre os dois submódulos passa a ser nos dois sentidos. Vale mover `DisciplinasDaLeitura` para um arquivo comum do módulo `atividade`. Isso entra na retro, junto do acoplamento já registrado na 1ª rodada.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-05 20:36:28 · `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md`

VEREDITO: APROVADO

Esta rodada cobriu só o diff desde a 1ª rodada, que foi aprovada. Nenhuma correção tinha sido exigida. Depois do commit `4f1f6d4d` não há outra mudança em `apps/`.

Campos pessoais tocados: nenhum campo novo. O código de produção só mudou na tipagem e em comentários. Em `apps/api/src/atividade/atencao/atencao.repository.ts`, o tipo `'todas' | readonly string[]` virou o alias `DisciplinasDaLeitura`, que tem a mesma definição e vem de `desempenho.repository.ts:7`. Os filtros e o DTO de saída continuam como estavam: id do aluno, código da habilidade, acertos e total, sem nome.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Entrou um caso novo de isolamento, "acertos por aluno e habilidade, nas disciplinas dadas" (`atencao-isolamento.int.test.ts:160`). Ele cobre a leitura com lista de disciplinas contra a turma de outra escola. Antes, só a leitura com `'todas'` estava coberta.

Logs: limpos. Não há logger nem `console` nos três arquivos de código tocados.

Auditoria: presente onde a regra exige. Esta rodada não acrescenta nenhuma ação que precise de auditoria: é leitura da professora na turma dela, sem exportação, alteração de nota ou aprovação.

Envio externo: nenhum.

Seed/fixture: sintético. Os lotes rejeitado e substituído semeados no teste usam uuid aleatório e o texto "Justificativa sintética da rejeição", tudo numa transação desfeita (`atencao.int.test.ts:1177-1197`).

Bloqueantes: nenhum.

Recomendações:
- O tipo `DisciplinasDaLeitura` mora no submódulo do desempenho, mas quem o importa é a `AtencaoRepository`. Isso aumenta o acoplamento entre os dois que o `tenancy-guardian` já registrou para a retro. Se o desempenho mudar de dono, vale levar o tipo para um lugar comum aos dois.

Pergunta de fechamento: a rodada não muda o que o sistema guarda nem para onde envia. O que a 1ª rodada concluiu continua valendo.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-05 20:36:31 · `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff só lê `correcao` e `entrega` aprovadas. A semente do teste grava `entrega` e `correcao` numa transação que se desfaz e não toca em `Nota`. Todos com autor humano? sim.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. A soma do desempenho continua presa a `eq(entrega.estado, 'aprovada')` (`apps/api/src/atividade/atencao/atencao.repository.ts:192`). Esta rodada acrescenta a prova de que os lotes rejeitados e substituídos ficam de fora, além do pendente (`apps/api/src/atividade/atencao/atencao.int.test.ts:1196-1197` e `1242-1261`). Há também um bloco de mutação para cada estado na tarefa. O lote rejeitado na semente traz autor, data e justificativa, como pede a regra 70 item 3.
Supervisão do tutor: ok (fora do alcance do diff)
Autonomia declarada e visível: sim (inalterada)

O que mudou desde a 1ª rodada:
- O tipo `'todas' | readonly string[]` foi trocado pelo nome `DisciplinasDaLeitura`, que é o mesmo tipo (`apps/api/src/atividade/desempenho/desempenho.repository.ts:7`). O comportamento não muda.
- Novos casos de teste:
  - o caso que lê duas disciplinas;
  - o caso de isolamento com a lista de disciplinas, no arquivo de isolamento da atenção.
- O comentário em `lotesAprovados` agora explica como a contagem e a soma coincidem.
- Novos itens no `TODO.md` e a tabela "Recomendações sem aplicar" na tarefa.

Nada disso cria nota, nota proposta em discursiva ou redação (D55), ranking ou métrica nominal de professor (D45 e D64), inferência emocional ou decisão sobre a trajetória do aluno. A 1ª rodada não exigiu correções, então não havia nada a conferir. As recomendações que fiz na 1ª rodada (manter `estado = 'aprovada'`, o escopo e o caso de lote pendente na reescrita das leituras do Analista) estão registradas no `TODO.md`.

Bloqueantes: nenhum

Recomendações:
- Quando a reescrita das leituras do Analista (`AnalistaRepository`) for feita, leve para lá o mesmo trio de casos deste teste: lote pendente, rejeitado e substituído fora da soma.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-05 20:36:38 · `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade e alvo, conferidos para o código atual)
Bloqueantes: nenhum

O que esta rodada mudou desde a 1ª e não traz problema:
- **Testes da soma:** o caso da soma agora cobre o lote rejeitado e o substituído, além do pendente, e a leitura com duas disciplinas na lista. Duas mutações novas no documento correspondem a esses casos: o filtro de estado passa a aceitar `rejeitada` ou `substituida`.
- **Teste de isolamento:** ganhou o caso com a lista de disciplinas.
- **Mutação corrigida:** a que trocava `todas` por lista vazia agora gera código que existe.
- **Comentário em `lotesAprovados`:** explica que a contagem e a soma reconhecem o lote por caminhos diferentes, e que só a regra do banco `entrega_alvo_do_tipo` garante que os dois coincidem.
- **Tipo das disciplinas:** em `atencao.repository.ts`, o tipo escrito à mão foi trocado por `DisciplinasDaLeitura`.
- **Recomendações:** as da 1ª rodada estão em "Recomendações sem aplicar", cada uma com destino no `TODO.md` e dono.

Recomendações:
- Em `apps/api/src/atividade/atencao/atencao.repository.ts:5`, a `AtencaoRepository` importa o tipo `DisciplinasDaLeitura` de `desempenho.repository.ts`. A atenção, a evolução e a ficha também usam essa repository, e agora ela depende de um módulo que a consome. Como o import é só de tipo, não cria ciclo ao rodar. Mesmo assim, o tipo ficaria melhor junto da `AtencaoRepository` ou num ponto comum de `atividade/`, com o desempenho importando de lá.
- Em `apps/api/src/atividade/atencao/atencao.int.test.ts:1090` e `:1245`, os dois `ler` ainda escrevem `'todas' | readonly string[]` à mão. Vale usar o mesmo tipo.

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 20:37:00 · `tasks/correcoes/2026-12-05-desempenho-com-estatistica-velha.md`

VEREDITO: APROVADO

**Cenários exigidos:** nesta rodada, as três lacunas da 1ª rodada que o documento fechou:
- o lote rejeitado e o substituído ficam fora da soma;
- a leitura com duas disciplinas na lista (professora que dá duas disciplinas na mesma turma) soma as duas;
- a leitura com uma lista de disciplinas, e não só com `todas`, tem caso de isolamento no repository.

Seguem valendo os cenários da 1ª rodada, que não mudaram:
- a soma por aluno e habilidade;
- só lote aprovado entra; pendente, outra turma e outra escola ficam fora;
- o caso de proporção com a escola fora da estatística do banco;
- a transação `repeatable read`;
- o isolamento.

**Cobertos:**
- `apps/api/src/atividade/atencao/atencao.int.test.ts`, caso "o desempenho soma por aluno e habilidade, entre as atividades, só o lote aprovado: o pendente, o rejeitado e o substituído não entram…". O caso semeia um lote rejeitado (0 de 11) e um substituído (0 de 13) na mesma habilidade e no mesmo aluno, e confere o resultado exato: 5 de 9 em Química, 5 de 16 com as duas disciplinas e com `todas`. Os valores são diferentes de propósito, então cada lote que vazasse mudaria o total de um jeito próprio.
- Os dois blocos novos de mutação (`inArray(entrega.estado, ['aprovada', 'rejeitada'])` e `[..., 'substituida']`) ficariam vermelhos pelo motivo certo, porque o total sairia de 9 para 20 ou para 22.
- O bloco do `todas` foi corrigido para `inArray(artefato.disciplinaId, [])`. Antes ele espalhava a palavra "todas" em letras soltas, o que provavelmente falharia por erro de uuid no banco e não pela asserção. Agora falha pela asserção, sem Física no resultado.
- `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts:160`: a entrada nova, com a lista `[b.quimica]`, entra no laço que exige resultado no contexto da escola B e vazio nos três contextos errados.
- Rodei os dois casos agora: ambos passam (2 casos no filtro "só o lote aprovado" e 1 no "cada leitura com os ids da B").
- No código de produção, o diff desta rodada só troca um tipo (`DisciplinasDaLeitura`), acrescenta um `import type` e muda comentários. Não entrou condição nova, então nenhuma cláusula ficou sem bloco de mutação.
- Não há `.skip`, mock nem chamada a provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
- O caso das duas disciplinas (`comAsDuas`) prova o resultado, mas nenhum bloco de mutação o cobra sozinho. Um bloco que lesse só a primeira disciplina da lista (`[disciplinas[0]]`) faria dele a prova de "a professora que dá duas disciplinas soma as duas". É cobertura extra, não regra nova.
- Continuam valendo as recomendações da 1ª rodada que o documento mandou para o `TODO.md`: provar o efeito do `repeatable read` com uma aprovação concorrente entre a contagem e a leitura, e o caso de proporção pelo `DesempenhoService.read` inteiro. Os destinos estão registrados.
