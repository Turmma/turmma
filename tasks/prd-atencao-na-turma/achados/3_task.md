# Achados das revisões — `tasks/prd-atencao-na-turma/3_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-04 17:59:38 · `tasks/prd-atencao-na-turma/3_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta tarefa. As leituras usam `vinculo`, `usuario`, `atividade_aplicada`, `artefato` (também com o alias `original`), `entrega`, `correcao` e `tentativa_atividade`. Todas já têm `escola_id` e `ano_letivo_id`.

Queries verificadas:
- `apps/api/src/atividade/atencao/atencao.repository.ts`:
  - `alunos` (linhas 48-49), `aplicacoes` (77-78), `acertos` (101-102) e `tentativas` (123) filtram por `requireEscolaId()` e `requireAnoEmCurso()`, que vêm do contexto autenticado.
  - Os joins prendem escola e ano dos dois lados.
  - `tentativas` recebe ids de aplicação vindos de `aplicacoes`, que já está no escopo, e ainda filtra por escola e ano.
- `disciplinasDaProfessora` e `descricoesDasHabilidades` (`desempenho.repository.ts:53` e `:96`) já existiam. Usam escopo do contexto e o `usuarioId` da sessão.
- `apps/api/src/atividade/atencao/atencao.service.ts:83-88`: o alcance (`alcanceDe`) é conferido antes da leitura. Lista de disciplinas vazia leva a `NAO_ENCONTRADO`.
- `apps/api/src/atividade/atencao/atencao.controller.ts:17`: o endpoint só recebe o `:id` da turma, validado por `IdPipe` (UUID). Não aceita `escolaId` nem `anoLetivoId` do corpo ou da query.
- Na matriz de permissões, `rede` e `coordenador` têm `nunca` para `atencao_na_turma`. A camada rede não alcança dado individual.
- Nenhum `@Unscoped()`. Rodei `tools/guardas/repositories-com-escopo.test.ts`: 51 de 51 passaram.

Teste de isolamento: presente e efetivo.
- O caso "no repository, cada leitura com os ids da B..." (`apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts:124`) primeiro confirma que existe dado no contexto da B. Depois exige resultado vazio no contexto da A, com a escola da A e o ano da B, e com a escola da B e um ano inexistente.
- Tirei mentalmente cada termo de escola e de ano dos quatro métodos novos: em todos, o teste quebra. As mutações declaradas na tarefa cobrem esses termos.
- A resposta para turma de outra escola, turma onde a professora não leciona, vínculo encerrado, pendente ou contestado, escola sem ano em curso, `:id` malformado, e acesso por coordenação, aluno ou rede é comparada com a da turma inexistente: mesmo status, mesmo código e mesmo corpo, ignorando o `requisicaoId`.

Bloqueantes: nenhum.

Recomendações:
- `atencao.repository.ts:113`: `tentativas([])` chama `inArray` com lista vazia quando a turma não tem aplicação. Funciona e o escopo segue, mas devolver `[]` antes evita uma consulta inútil.
- `atencao-isolamento.int.test.ts:71`: o caso "turma da B pelo token da A" só quebraria sem o escopo de `disciplinasDaProfessora` se a professora da A também tivesse vínculo na turma da B. Hoje quem prende é o filtro por `usuarioId`. Um vínculo da professora da A gravado com a turma da B mostraria o escopo de escola isolado, mas como cobertura extra, não como falta.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 17:59:55 · `tasks/prd-atencao-na-turma/3_task.md`

VEREDITO: APROVADO

A tarefa 3.0 é uma rota que só lê (`GET /v1/turmas/:id/atencao`). Ela não grava nada, não chama IA e não muda nenhum fluxo de aprovação. Não achei nada que viole a regra 70.

Caminhos de escrita em Nota: nenhum. A rota só lê, numa transação `repeatable read, read only` (`apps/api/src/atividade/atencao/atencao.service.ts:118`). Todos com autor humano? Sim, porque não há escrita nenhuma.

Decisão autônoma sobre aluno: ausente. Os motivos são só dois, e ambos são fatos (D88). O primeiro é `abaixo_da_metade`, com acertos, total e número de atividades. O segundo é `nao_enviou`, com título e data de encerramento. Não há status, recomendação, encaminhamento nem consequência automática. O contrato em `packages/shared/src/atividade/atencao.ts:42-53` é estrito e não tem nota, média, posição, cor nem texto sobre o aluno.

Aprovação registrada: ok. O acerto que entra no motivo vem só de lote `aprovada` (`apps/api/src/atividade/atencao/atencao.repository.ts:226`), ou seja, a correção da IA só conta depois que o professor aprova. O lote pendente, o rejeitado e o substituído ficam fora, e há teste com mutação para cada caso, inclusive o lote recorrigido ainda pendente. `porHabilidade` só existe na correção de objetiva (`packages/core/src/atividade/correcao-de-objetiva.ts`), então nenhum número de discursiva ou redação entra aqui (D55).

Supervisão do tutor: ok, e a tarefa não mexe nele. A rota não lê `sinal_tutor`, `mensagem_tutor` nem `saida_da_aba`. Isso é provado de duas formas: um teste de comportamento mostra que o aluno com sinal `travou` e com saídas da aba, mas acima da metade, fica fora da lista (`atencao.int.test.ts:384`), e um teste de leitura do código confere os dois arquivos (`atencao.int.test.ts:398`). Supervisão não virou vigilância: não há inferência emocional, tempo ocioso nem navegação (item 7).

Autonomia declarada e visível: não se aplica, porque não há agente nesta rota.

Os outros itens também passam:
- **Professor não é medido (item 8):** não há métrica de professor. A coordenação e a rede são recusadas pela permissão de rota (`atencao_na_turma` com valor `nunca`, conferido em `packages/shared/src/permissao/matriz.test.ts:286`) e de novo no service (`atencao.service.ts:103`). Há teste chamando o service direto com coordenador, aluno e rede (`atencao-isolamento.int.test.ts:115`).
- **Aluno nomeado só ao professor da turma (D34):** só lê quem tem vínculo `confirmado` na turma, e cada professor só vê as próprias disciplinas (RF5, com teste por fato).
- **AIA (item 6a):** existe. `docs/aia/sinais-e-alertas.md:298` e `docs/aia/diagnostico-por-habilidade.md:231` registram a D88.

Bloqueantes: nenhum.

Recomendações:
- O teste de leitura do código em `apps/api/src/atividade/atencao/atencao.int.test.ts:398` confere só `atencao.repository.ts` e `atencao.service.ts`. O service também usa `DesempenhoRepository` (`disciplinasDaProfessora`, `descricoesDasHabilidades`), que hoje não lê o Tutor nem a aba. Se esse arquivo entrar na lista, uma mudança futura nele não abre o mesmo buraco sem ninguém ver.
- Quando a tela chegar (tarefa 9.0), conferir que a frase escrita a partir de `abaixo_da_metade` continua descrevendo um fato ("1 de 4 em EF07MA01, em 2 atividades"). Não pode virar rótulo do aluno ("em risco", "fraco") nem sugerir conceito.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 17:59:59 · `tasks/prd-atencao-na-turma/3_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: só leitura. O nome e o id do aluno, o acerto por habilidade dos lotes aprovados, a tentativa (`enviada_em` e `envio`) e o início do vínculo (`decidido_em` ou `criado_em`). O início do vínculo é usado no cálculo e não sai na resposta. Não há tabela, coluna nem migration nova. "Precisa de atenção" é calculado na leitura e nunca gravado (`techspec.md` §3 e §7).

Fora da tabela de dados do docs/lgpd.md: nada. Nenhum campo novo entra. Falta só a nota "calculado na leitura" no mapa, que a Tech Spec §2 deixa para outra tarefa (ver recomendações).

Autorização por objeto: ok.
- **Papel:** o service confere `alcanceDe(papel, 'atencao_na_turma', 'ler') === 'turma_vinculada'` antes de qualquer leitura (`apps/api/src/atividade/atencao/atencao.service.ts:85`). Coordenação, aluno e rede ficam em `nunca` na matriz.
- **Turma e disciplina:** `disciplinasDaProfessora` exige vínculo `professor` e `confirmado` da própria sessão, nesta turma, na escola e no ano em curso. Lista vazia responde `NAO_ENCONTRADO`. Assim a professora de outra disciplina, a de vínculo pendente, contestado ou encerrado e a de outra escola não leem nada.
- **Troca de id:** testei mentalmente o id de outra escola, de outra turma, malformado e inexistente. Todos dão o mesmo 404, com o mesmo corpo de erro sem o `requisicaoId` (`atencao-isolamento.int.test.ts:37-45`, `:71-121`).
- **Recorte por disciplina:** os fatos (a) e (b) filtram por `artefato.disciplinaId`. O (c) só lê tentativas das aplicações devolvidas pelo (b). Os três casos de RF5 provam isso.
- **Repository:** as quatro leituras levam `requireEscolaId()` e `requireAnoEmCurso()` e foram provadas com os ids da escola B no contexto da A e com a escola ou o ano trocados (`atencao-isolamento.int.test.ts:124`).

DTO: explícito e estrito (`packages/shared/src/atividade/atencao.ts`, `atencaoDaTurmaResponseSchema` com `strictObject`).
- A resposta passa por `.parse()` (`atencao.service.ts:101`).
- Cada aluno sai só com `alunoId`, `nome` e `motivos`, e só quem tem ao menos um motivo entra.
- Não sai matrícula, nota, posição, cor, dado do Tutor nem saída da aba.
- A rota responde com `Cache-Control: no-store`, e há teste que prova.

Logs: limpos. Os arquivos novos não têm logger. O único `logger` é o do drizzle no teste (`atencao.int.test.ts:510`), que guarda o SQL num array local para provar o `begin isolation level repeatable read read only`.

Auditoria: não se aplica, e isso está certo. É leitura do professor da própria turma, que fica fora da lista da regra 20, item 10. A rota não grava nada.

Envio externo: nenhum. Não há IA, fila, prompt nem `ExecucaoAgente`.

Conformidade com a regra 70, item 7, e a D88:
- **Sem Tutor e sem saída da aba:** o repository e o service não leem `sinal_tutor`, `mensagem_tutor` nem `saida_da_aba`. Um teste confere isso no texto dos arquivos (`atencao.int.test.ts:398`) e outro confere o comportamento com o sinal e as saídas inseridos (`:384`).
- **Só correção aprovada:** só o estado `aprovada` conta. O lote pendente e o substituído ficam fora, com mutação de cada um.

Seed/fixture: sintético. Os nomes são "Aluna Sintética …", "Aluno Sintético Lote 001…", "Turma sintética …" e "Lista sintética …". Não há dado real.

Pergunta de fechamento: o código responde. A rota não guarda nada novo. Os fatos de que ela parte (entrega, correção, tentativa, vínculo) já estão no arquivo do titular (`techspec.md` §7). Nada vai para fora do sistema.

Bloqueantes: nenhum.

Recomendações:
1. Antes de a spec fechar, o mapa de `docs/lgpd.md` precisa da nota "calculado na leitura, não gravado" para "Precisa de atenção" e da linha de "Saiu da turma", como a `techspec.md` §2 promete. Hoje o `docs/lgpd.md` não tem nenhuma das duas, e a tarefa de documentação (1, 6 ou 12) não pode esquecê-las.
2. Em `atencao-isolamento.int.test.ts:118`, o papel `rede` entra no teste por cast (`'rede' as unknown as PapelDeUsuario`). A prova vale, porque a recusa vem do alcance, mas se um dia existir sessão de rede convém trocar o cast por uma sessão real.
3. O motivo `nao_enviou` leva o `titulo` da atividade, que é texto da professora. Hoje está certo, mas quando a tela (9.0) existir, confira que o título não entra em log do front nem em telemetria.

Arquivos auditados:
- apps/api/src/atividade/atencao/atencao.repository.ts
- apps/api/src/atividade/atencao/atencao.service.ts
- apps/api/src/atividade/atencao/atencao.controller.ts
- apps/api/src/atividade/atencao/atencao.int.test.ts
- apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts
- apps/api/src/atividade/atividade.module.ts
- apps/api/test/input-boundary-late-modules.int.test.ts
- packages/shared/src/atividade/atencao.ts (o contrato, da 1.0)

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 18:00:09 · `tasks/prd-atencao-na-turma/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. É uma leitura do professor, fora da sala e da prova (techspec §7c). Não há escrita, fila, IA nem migration.
Rate limit: ok. A rota passa pelo `RateLimitGuard` global, que limita pelo `sub` e pelo `esc` do token (`apps/api/src/app.module.ts:184-189`). Não há limite próprio por IP.
Fila e prioridade: ok. Não usa fila, e as cinco leituras de uma turma rodam dentro do request.
Concorrência: protegida. A rota só lê. Os fatos saem numa transação `repeatable read, read only` (`apps/api/src/atividade/atencao/atencao.service.ts:84-99`). Há teste da corrida: uma entrega é gravada com a leitura parada na trava (`apps/api/src/atividade/atencao/atencao.int.test.ts:482`), e outro teste confere o `begin`/`commit` (`:508`).
Índice e paginação: ok. Cada consulta tem um índice que começa por `escola_id`:
- vínculos: `vinculo_turma_idx` (escola, ano, turma, estado)
- aplicações: `atividade_aplicada_turma_idx` (escola, turma, id)
- entregas: `entrega_turma_idx` (escola, turma, estado, id)
- correções: `correcao_uma_por_aluno_no_lote` (escola, entrega, aluno)
- tentativas: `tentativa_atividade_uma_por_aluno` (escola, ano, aplicação, aluno)

O resultado é recortado por turma e ano, com teto de 200 alunos e o campo `truncada`. O `inArray` vazio gera `false` no drizzle 0.45.2, então a lista sem aplicações não quebra.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. A latência e o erro da rota entram em `http.server.request.duration`, que mede toda requisição pela rota template (`packages/core/src/telemetry/metrics.ts:384`). Não há alerta novo.
Bloqueantes: nenhum.
Recomendações:
- A medida 45 alunos × 40 atividades com `EXPLAIN` (subtarefa 4.3, techspec §7c e §12) ainda está marcada como "NÃO VERIFICADO". Ela tem de rodar antes da `release`. A consulta que mais preocupa é `acertos` (`apps/api/src/atividade/atencao/atencao.repository.ts:90`): roda `jsonb_to_recordset` com agregação sobre todos os lotes aprovados da turma no ano. Também vale olhar `tentativas` (`:113`), cujo `inArray` recebe todas as aplicações do ano.
- Em `apps/api/src/atividade/atencao/atencao.service.ts:29`, cada tentativa copia o array inteiro com `[...(daAplicacao.get(...) ?? []), tentativa]`, o que fica quadrático por aplicação. Com o tamanho de uma turma o custo é irrelevante, mas um `push` no array que já existe resolve.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 18:00:49 · `tasks/prd-atencao-na-turma/3_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**Escopo.** As subtarefas 3.1 a 3.4 estão feitas e nada passa para a 4.0. A entrega usa `envioDaTentativa` com limite `null`. O repository lê as tentativas sem extensões, indisponibilidades ou pulso. A medida ficou na 4.3, como o próprio `4_task.md` registra.

**Tech Spec.** O código segue a §5. O alcance é conferido primeiro, e a lista vazia vira `NAO_ENCONTRADO`. Os fatos são lidos na ordem (d), (b), (a), (c), numa transação `repeatable read, read only`. Só lote `aprovada` conta. A atividade é contada pelo artefato original (`coalesce(origem_id, id)`). O teto de 200 é cortado depois dos motivos, e a resposta sai com `no-store`. As quatro divergências da tarefa já estão em `techspec.md` §4 ("Fixado na 3.0") e em `cenarios.md` §1: a ordem dos motivos, o `encerradaEm` mais tarde, o `criado_em` quando falta `decidido_em`, e o fato (c) sem recorte de disciplina próprio.

**Regra 00.** O controller só chama o service. Só o repository toca o banco, e cada consulta leva `requireEscolaId()` e `requireAnoEmCurso()`. O contrato vem de `@educa/shared`, a saída é conferida por `strictObject` e o erro é tipado.

**Aluno repetido na lista.** O `vinculo_ativo_unico` usa `coalesce(disciplina_id)`, e todo vínculo de aluno nasce sem disciplina (`createAlunoConfirmado`, `createAlunosDaLista`; a coordenação só cria vínculo de professor). Por isso o aluno não aparece duas vezes, mesmo sem o `selectDistinct` que o `DesempenhoRepository.alunos` usa.

**Regra 40.** Não há `.skip`, `TODO` nem `any`. Os dois `as unknown` estão em teste e são justificados: o logger do drizzle e o papel `rede`, que não existe como papel de usuário.

Recomendações:
1. `apps/api/src/atividade/atencao/atencao.service.ts:63`: quando falta a descrição, `descricoes.get(codigo) ?? codigo` repete o código no lugar dela sem avisar. Vale decidir isso de propósito (`descricao` vazia, ou deixar escrito que repetir o código é intencional), porque a tela vai mostrar o código duas vezes.
2. `apps/api/src/atividade/atencao/atencao.service.ts:29`: `[...(daAplicacao.get(...) ?? []), tentativa]` copia o vetor a cada tentativa. Um `push` sobre o vetor que já está no mapa é mais simples e não custa O(n²) por aplicação.
3. `apps/api/src/atividade/atencao/atencao.repository.ts:90-110`: o fato (a) soma todos os lotes aprovados da turma, sem olhar o `desde` do aluno. Para quem saiu e voltou, entra também o acerto do vínculo anterior. A §5.2 não pede esse recorte, mas a §9 promete na ficha "desde que o aluno entrou na turma". Vale fixar na Tech Spec se `/atencao` e a ficha usam o mesmo recorte, antes da 5.0.
4. `apps/api/src/atividade/atencao/atencao.int.test.ts:398`: a prova de que nada lê o Tutor procura nomes no texto do arquivo. Ela não pega uma leitura indireta, por exemplo por outro repository importado. Hoje basta, porque o service só importa `DesempenhoRepository`.

Arquivos revisados:
- apps/api/src/atividade/atencao/atencao.repository.ts
- apps/api/src/atividade/atencao/atencao.service.ts
- apps/api/src/atividade/atencao/atencao.controller.ts
- apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts
- apps/api/src/atividade/atencao/atencao.int.test.ts
- apps/api/src/atividade/atividade.module.ts
- tasks/prd-atencao-na-turma/techspec.md
- tasks/prd-atencao-na-turma/cenarios.md

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 18:01:32 · `tasks/prd-atencao-na-turma/3_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** são as 28 linhas da tabela "Testes que provam a regra" do arquivo `tasks/prd-atencao-na-turma/3_task.md`, tiradas do `cenarios.md` §1 (RF1, RF5, `no-store`) e §2, mais os casos que a 3.0 acrescentou.
- **Caminho feliz:** dois lotes aprovados em EF07MA01; atividade encerrada sem tentativa.
- **Bordas do domínio:**
  - aluno que perdeu a prova: segunda chamada aberta, convocado e não convocado;
  - nota alterada depois de lançada: gabarito recorrigido;
  - aluno transferido no meio do bimestre, e aluno que saiu e voltou à turma;
  - dois alunos com o mesmo nome;
  - professora que dá duas disciplinas na mesma turma (RF5);
  - aluno que chegou depois (borda 4), com o caso do mesmo instante;
  - original e versão adaptada;
  - prova no papel;
  - teto de 201 alunos.
- **Permissão:** coordenação, aluno e rede, pela rota e chamando o service direto; vínculo `pendente`, `contestado` e encerrado.
- **Isolamento:** turma da escola B pelo token da A; os quatro métodos do repository com escola ou ano trocados; escola sem ano em curso; `:id` malformado.
- **Concorrência:** a rota só lê. A corrida é a leitura contra uma entrega gravada no meio dela.

**Cobertos:** todos. Cada linha da tabela, inclusive os itens juntados por ponto e vírgula, tem um caso com o nome citado nos dois arquivos:
- `apps/api/src/atividade/atencao/atencao.int.test.ts` (28 casos)
- `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` (8 casos)

Rodei `npx vitest run --project integracao apps/api/src/atividade/atencao/`: 36 de 36 passam.

O que conferi:
- **Mutações contra o diff.** Cada termo de condição novo no repository, no service e no controller tem um bloco. Os três motivos sem bloco se sustentam:
  - os termos de escola e ano nas junções: as chaves estrangeiras compostas existem no schema (`atividade_aplicada_artefato_do_ano_da_escola_fk`, `vinculo_usuario_da_escola_fk`, `artefato_origem_da_turma_fk` e as de `entrega`);
  - o `encerradaEm === null`: a atividade que tem aplicação aberta não chega à resposta;
  - o `anterior !== undefined`: os dois blocos da linha trocam a comparação inteira.
- **Asserções sobre o resultado.** Elas comparam o corpo inteiro: quem aparece, em que ordem e com que motivos. Todo caso de ausência tem na mesma resposta alguém que aparece.
- **Isolamento.** Cada leitura do repository é feita em três contextos (o da A, a escola da A com o ano da B, a escola da B com um ano que não existe) e confirmada com dado no contexto da B. Assim, tirar só o filtro de escola ou só o de ano derruba o teste.
- **A corrida.** O teste segura `lock table` e usa `esperarNaTrava`, sem `sleep` nem relógio de parede. No `read committed`, a consulta que esperou a trava lê com um snapshot novo e vê a entrega gravada, então a mutação derruba o teste pelo motivo certo.
- Não há `.skip`, nem teste comentado, nem mock de código nosso, nem chamada a IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **`atencao.int.test.ts:335` (vínculo sem `decidido_em`):** o primeiro bloco de mutação fica vermelho porque a rota cai com 500, não porque a lista sai errada. Uma mutação que troque a reserva por `now()` provaria o significado da regra, e não só que a linha existe.
2. **`atencao.service.ts:32`:** a entrega é guardada pela atividade (`aplicacao.atividadeId`), não pela aplicação, e isso não tem bloco próprio. O caso "só a versão adaptada enviada" pega a troca, mas um bloco explícito deixaria isso registrado.
3. **`atencao.controller.ts:15`:** o `@RequirePermissao` não tem mutação. O alcance no service cobre a mesma recusa e tem bloco, então é defesa em profundidade. Vale escrever o motivo na lista dos que ficaram sem bloco.
4. **A doc do service diz "Nada é gravado"**, sem marcação nem auditoria, e nenhum caso prova isso. Bastaria contar as linhas de `auditoria` antes e depois de uma leitura.
5. **`atencao.int.test.ts:489-504`:** se a conexão de apoio falhar depois de `pedido = atencao(turma)`, a rejeição de `pedido` fica sem tratamento. Um `pedido.catch(() => {})` guardado, ou um `Promise.allSettled`, evita um aviso que confunde.
6. **`atencao-isolamento.int.test.ts:119`:** o `'rede' as unknown as PapelDeUsuario` tem justificativa no comentário. Mesmo assim, um tipo de papel da matriz exportado pelo `shared` tiraria a conversão forçada.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-04 18:48:59 · `tasks/prd-atencao-na-turma/3_task.md`

VEREDITO: APROVADO

Esta rodada conferiu só o diff desde a 1ª rodada, em `.processo/ordens/3_task-r2.diff`. A 1ª rodada não exigiu correção, então não havia correção a conferir.

Campos pessoais tocados: nenhum novo. O diff mexe só em leitura e em teste. A resposta da atenção continua com o mesmo contrato (`atencaoDaTurmaResponseSchema`).

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. O diff não altera rota, alcance nem escopo. A mudança em `apps/api/src/atividade/atencao/atencao.repository.ts:76` só sai mais cedo quando a lista de ids vem vazia: devolve `[]` sem consultar o banco, e por isso não amplia o que se lê. A nota em `3_task.md` sobre `@RequirePermissao` explica por que a mutação não tem bloco. A recusa por papel segue coberta pelo service.

Logs: limpos. O `logger` em `apps/api/src/atividade/atencao/atencao.int.test.ts:513` é o registro de SQL do Drizzle dentro do teste. Ele junta as consultas num array em memória, e nada sai do processo. Não há `logger` nem `console` no código de produção de `apps/api/src/atividade/atencao/`.

Auditoria: presente onde a regra pede. A rota só atende o professor da turma, e a regra 20.10 não pede auditoria na leitura feita pelo professor. O teste novo (`atencao.int.test.ts › a leitura não grava nada`) prova que ler a atenção não grava nada, o que está de acordo com "calculado na leitura, não gravado". Se um dia a coordenação ou a rede ganharem acesso a essa leitura, ela passa a exigir auditoria, e este teste terá de mudar junto.

Envio externo: nenhum. O diff não chama IA nem manda dado para fora.

Seed/fixture: sintético. O nome usado no teste novo é `'Aluno Sintético Faltou'`.

Bloqueantes: nenhum.

O diff também reforça a proteção. O teste que impede ler `sinal_tutor`, `mensagem_tutor` e `saida_da_aba` agora também confere `apps/api/src/atividade/desempenho/desempenho.repository.ts`, que o service da atenção usa (`atencao.service.ts:3`). Antes, um fato do Tutor ou da saída da aba podia entrar na atenção por essa dependência sem que o teste pegasse.

Recomendações:
- Quando `docs/lgpd.md` for atualizado na tarefa 12.0 (12.3), cite o teste `a leitura não grava nada` como a prova de "calculado na leitura, não gravado".
- O `pedido.catch(() => undefined)` em `atencao.int.test.ts:496` só evita que uma falha da conexão de apoio fique sem tratamento. Não esconde falha, porque o `await` logo depois continua lendo a rejeição. Pode ficar como está.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-04 18:49:02 · `tasks/prd-atencao-na-turma/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. É a leitura de `/atencao` do professor, só leitura, sem IA, fila, migration nem tempo real.
Rate limit: ok. O diff não muda nada nisso e mantém o que foi aprovado na 1ª rodada.
Fila e prioridade: ok. A tarefa não usa fila.
Concorrência: protegida. A leitura continua em `repeatable read, read only`, e `atencao.int.test.ts` ganhou um teste que confirma que a leitura não grava auditoria. Não há escrita que possa correr em paralelo.
Índice e paginação: ok. Em `apps/api/src/atividade/atencao/atencao.repository.ts:114`, a turma sem aplicação agora não consulta `tentativa_atividade`, e o teste confere isso. A consulta continua presa a `escolaId` e `anoLetivoId`.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. O diff não cria nada novo no caminho quente.
Bloqueantes: nenhum.

As correções exigidas na rodada anterior: nenhuma. Em `apps/api/src/atividade/atencao/atencao.service.ts:89-93`, o agrupamento das tentativas trocou a cópia do array a cada tentativa por `push`. Antes o custo crescia com o quadrado do número de tentativas por aplicação; agora cresce em linha reta, o que é melhor para a turma de 45 alunos.

Recomendações:
- A medida com `EXPLAIN` para 45 alunos × 40 atividades, em `acertos` e `tentativas`, continua prevista para a tarefa 4.0 (4.3). Ela precisa acontecer antes da `release`.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-04 18:49:10 · `tasks/prd-atencao-na-turma/3_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum neste diff. A atenção só lê: os arquivos em `apps/api/src/atividade/atencao/` não têm nenhum `insert`, `update` ou `lancadaPor`, e o teste novo `atencao.int.test.ts › a leitura não grava nada` confirma que a leitura não cria linha de auditoria. Todos com autor humano? Não se aplica, porque não há escrita.
Decisão autônoma sobre aluno: ausente. A lista mostra fatos da D88 (habilidade abaixo da metade e `nao_enviou`) só ao professor da turma. Nada aprova, reprova nem encaminha aluno.
Aprovação registrada: ok. O fato (a) continua contando só lote com `entrega.estado = 'aprovada'` (`apps/api/src/atividade/atencao/atencao.repository.ts:104`). O diff não mexe nisso.
Supervisão do tutor: ok. A leitura não usa nada do Tutor. O teste estático agora cobre também o `../desempenho/desempenho.repository.ts` que o service usa, e confirma que nenhum dos três arquivos lê `sinal_tutor`, `mensagem_tutor` ou `saida_da_aba` (`atencao.int.test.ts:398-401`). Isso fecha a vigilância pelo caminho indireto (itens 7 e D70).
Autonomia declarada e visível: sim. O diff não cria nem altera agente.

O que confiro deste diff, comparado à minha rodada 1:
- `atencao.repository.ts:114`: quando a turma não tem aplicação, a função sai sem consultar o banco. Isso não muda o resultado nem o escopo: o `where` com `escolaId` e `anoLetivoId` vindos do contexto continua lá (linha 125). O teste `› a turma sem aplicação não consulta as tentativas` prova o comportamento, e há mutação registrada para ele.
- `atencao.service.ts:29-33`: só mudou a forma de montar a lista (`push` em vez de copiar o array). A regra de entrega continua passando por `envioDaTentativa`, e as mutações novas cobrem os dois ramos.
- `atencao.service.ts:57`: só um comentário. Quando falta descrição, a tela repete o código da habilidade. Isso é texto descritivo, sem conceito nem nota, então a D55 não é tocada.
- `3_task.md`: o diff inclui a mutação corrigida do `coalesce`, a justificativa de por que `@RequirePermissao` fica sem mutação, a tabela de recomendações e o registro das rodadas. Nada disso afeta a regra 70.
- A rodada anterior não exigiu nenhuma correção, então não havia correção a conferir.

Bloqueantes: nenhum.

Recomendações:
- O teste estático de `atencao.int.test.ts:398-401` procura nomes de tabela com uma expressão regular. Se um dia o service passar a importar outro repository, a lista de arquivos do teste precisa crescer junto. Vale um comentário no teste avisando isso, ou trocar a lista por uma que leia os imports do service.
- A recomendação da 1ª rodada sobre a frase de `abaixo_da_metade` na tela continua marcada para a tarefa 9.0. Mantenha-a lá.

Arquivos lidos:
- .processo/ordens/3_task-r2.diff
- apps/api/src/atividade/atencao/atencao.repository.ts
- apps/api/src/atividade/atencao/atencao.service.ts
- apps/api/src/atividade/atencao/atencao.int.test.ts

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 18:49:13 · `tasks/prd-atencao-na-turma/3_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Esta rodada só mexe em testes, na documentação da tarefa e em três ajustes pequenos.

- **Repository:** sem aplicação, `tentativas` devolve `[]` e não consulta o banco. O teste prova isso e há bloco de mutação para a linha.
- **Service:** o agrupamento em `entregas` agora acrescenta à lista que já existe em vez de copiá-la a cada tentativa. As duas linhas novas têm bloco de mutação.
- **Testes novos:** um prova que a leitura não grava auditoria, outro que a turma sem aplicação não consulta tentativas. A checagem de leitura proibida (sinal do Tutor, mensagem do Tutor, saída da aba) passou a cobrir também `desempenho.repository.ts`, que o service usa nas linhas 90 a 99. Conferi que o caminho `../desempenho/desempenho.repository.ts` existe.
- **Documento da tarefa:** a linha nova de cenário bate com os testes. Ficou justificado por que `@RequirePermissao` não tem bloco de mutação: a recusa por papel se repete no service, que tem. As recomendações dos guardiões da 1ª rodada foram encaminhadas a tarefas futuras ou recusadas com motivo.

Nada disso muda a arquitetura nem entra no que é das tarefas 4.0 em diante.

Recomendações:
- `apps/api/src/atividade/atencao/atencao.int.test.ts`: em `a leitura não grava nada`, guardar `antes` só depois de a turma estar montada já está certo. Contar só as linhas de `auditoria` deixa de fora outra gravação que a leitura fizesse. Ela roda em transação read only, então o risco é pequeno; fica registrado para a retro.
- `tasks/prd-atencao-na-turma/3_task.md`: o bloco de mutação do vínculo sem `decidido_em` agora usa `coalesce(..., now())` no lugar de tirar o `coalesce`. É mais fiel à regra, mas a mutação antiga (que derrubava a rota) deixou de constar. Vale dizer em uma linha por que saiu.

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 18:49:35 · `tasks/prd-atencao-na-turma/3_task.md`

VEREDITO: APROVADO

**Cenários exigidos (2ª rodada, só o diff desde a 1ª):**
- O desvio da turma sem aplicação, em `tentativas([])`.
- A troca do acumulador das tentativas em `entregas()`.
- A leitura que não grava nada.
- A guarda contra ler sinal do Tutor, mensagem do Tutor e saída da aba, agora também sobre o `desempenho.repository.ts`, que o service usa.
- O bloco da mutação do `coalesce`, refeito.
- A justificativa do `@RequirePermissao` não ter bloco.
- A linha nova na tabela de testes.

**Cobertos:**
- **Desvio da turma sem aplicação** (`apps/api/src/atividade/atencao/atencao.repository.ts:114`): tem bloco, ligado a `atencao.int.test.ts › a turma sem aplicação não consulta as tentativas`. O teste tem uma metade positiva: a turma com aplicação faz exatamente uma consulta a `tentativa_atividade`. Por isso o `.toEqual([])` da metade sem aplicação não é vazio. Ele prova o resultado pelas consultas registradas, não só que o código rodou.
- **Acumulador em `atencao.service.ts:89-93`**: as duas cláusulas novas têm bloco. Uma é `lidas.push` trocado por `splice`, a outra é `lidas === undefined` trocado por `!== null`. As duas apontam para `› o lote de Química aprovado abaixo da metade não aparece para a professora só de Física; a das duas vê`. Nesse teste há duas alunas respondendo a mesma aplicação (linhas 443-444), então guardar só a última tentativa joga uma delas em `nao_enviou`. O teste chega à cláusula.
- **Bloco extra da chave da entrega** (`aplicacao.atividadeId` trocado por `aplicacao.id`), ligado a `› só a versão adaptada enviada…`. É cobertura a mais sobre código que já existia, e está correto.
- **Bloco do `coalesce`**: foi refeito para `coalesce(decididoEm, now())`, com a linha `falha` apontando para a lista. Agora o bloco quebra pelo motivo certo (o `desde` do vínculo) e não pela queda da rota.
- **`› a leitura não grava nada`**: confere primeiro que a escola já tem auditoria (`antes > 0`), o que evita uma contagem trivialmente igual. Depois confere que a resposta traz 1 aluno e que a contagem não muda.
- **Guarda de leitura**: passou a varrer `../desempenho/desempenho.repository.ts`, e o arquivo existe.
- **`pedido.catch(() => undefined)`**: só evita rejeição sem tratamento. O `await` seguinte continua lendo o resultado do pedido, então não esconde asserção.
- **Tabela de testes**: a linha nova junta dois itens com ponto e vírgula, e cada um cita o seu teste pelo nome.
- **`@RequirePermissao` sem bloco**: o motivo dado vale. Sem o decorador a API não sobe, e a recusa por papel já tem bloco no alcance do service.
- Não há `.skip`, `.only`, `.todo` nem `describe.concurrent` no arquivo, nem mock novo. Não há IA nem operação concorrente nova neste diff.

**Bloqueantes:** nenhum.

**Recomendações:**
- Não consegui rodar `npx vitest run src/atividade/atencao/atencao.int.test.ts` aqui. O `@educa/shared` não está compilado (`packages/shared/dist` não existe) e não compilei para não escrever arquivo na árvore. Os blocos foram provados pelo portão da tarefa, e a validação deve conferir que a suíte fica verde depois do build.
- `› a leitura não grava nada` só olha a tabela `auditoria`. O `read only` da transação já impede escrita dentro dela; se a intenção é "nenhuma escrita fora da transação", vale dizer isso no nome do teste ou contar também outra tabela que a rota poderia tocar.
- `deTentativas` acha as consultas procurando o texto `"tentativa_atividade"` no SQL. Se `aplicacoes` um dia passar a juntar essa tabela, a metade positiva quebra com uma mensagem confusa. Um comentário no teste dizendo que só `tentativas()` lê essa tabela ajuda quem vier depois.

Arquivos conferidos:
- apps/api/src/atividade/atencao/atencao.int.test.ts
- apps/api/src/atividade/atencao/atencao.repository.ts
- apps/api/src/atividade/atencao/atencao.service.ts
- tasks/prd-atencao-na-turma/3_task.md
