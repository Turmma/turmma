# Achados das revisões — `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-01 13:36:02 · `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma. A correção não cria nem altera migration, schema ou tabela de domínio. `git status` mostra que nada mudou em `packages/`, `apps/` nem `infra/`. Os arquivos alterados que citam migration, como `tools/processo/migrations-puxam-testes.ts` e `tools/processo/mutacoes.ts`, só leem os `.sql` de `packages/core/drizzle` como texto para escolher os alvos do portão. Eles não se conectam ao banco e não montam query.

Queries verificadas: nenhuma query de produto. Esta tarefa não tem repository, endpoint, query string nem corpo que receba `escolaId`. O módulo novo não importa nada de `drizzle` nem chama `db.`, e não cita `escolaId`. O `execFileSync` dele roda só o processo local do portão.

Teste de isolamento: não se aplica. A tarefa não cria módulo de domínio, não abre caminho de leitura de dado de escola, não cria id, não toca consulta da camada de rede nem usa `@Unscoped()`.

Bloqueantes: nenhum.

Recomendações:
- O cabeçalho de `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md` já registra que o `tenancy-guardian` entrou só porque o diff cita "migration" em texto. Vale ensinar ao `portao-local.ts revisores` que diff restrito a `tools/processo/` e que só lê `.sql` como texto não pede este revisor. Assim o processo não paga uma rodada que não tem o que auditar.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-01 13:36:05 · `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok (não se aplica: nenhum endpoint, guard ou limitador foi alterado)
Fila e prioridade: ok (não se aplica: nenhum job ou fila foi alterado)
Concorrência: protegida (não se aplica: não há operação de domínio disparável duas vezes)
Índice e paginação: ok (não se aplica: nenhuma query nova sobre tabela de aluno)
Degradação de IA: não se aplica
Migration: não se aplica (a correção só lê texto de `packages/core/drizzle/*.sql` em `tools/processo/migrations-puxam-testes.ts`, sem criar nem alterar migration)
Métrica e alerta: ok (não se aplica: nada novo no caminho quente)
Bloqueantes: nenhum
Recomendações:
- Em `tools/processo/portao-local.ts`, `arquivosAlterados(raiz)` passou a ser chamado duas vezes seguidas no portão da tarefa: uma para `testesDasMigrations` e outra para `alvosDoPortao`. São duas execuções do `git` por rodada. Dá para guardar o resultado numa constante, sem mudar o comportamento.
- `tools/processo/migrations-puxam-testes.ts` puxa todo `*.int.test.ts` que tenha `explain` em qualquer ponto do texto e cite o nome da tabela em qualquer outro ponto. Numa tabela com nome comum, isso pode encher o portão da tarefa de testes que não têm a ver com a mudança. Isso pesa na esteira, não na produção. Fica registrado para a retro, caso o tempo do portão suba.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-01 13:36:16 · `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum. Esta correção muda só o ferramental do processo de desenvolvimento: o `--faltando`, o portão local, o hook de portão e o limite de perguntas do harness. Ela não toca migration, schema, repository, endpoint, DTO, storage nem tela.

**Fora da tabela de dados do docs/lgpd.md:** nada. Não há campo novo.

**Autorização por objeto:** não se aplica, porque não há rota nova nem rota alterada.

**Logs:** limpos. O que o código novo escreve na saída são mensagens do portão que rodam só na máquina do desenvolvedor:
- O motivo que liga a migration ao teste (`tools/processo/migrations-puxam-testes.ts:683-687`) leva só o caminho do arquivo, o nome da tabela e o número da migration.
- O motivo da divergência sem `cenarios.md` (`tools/processo/divergencias.ts:166-174`) leva só o caminho do documento e o rótulo da linha da tarefa.
- O bloqueio do laço com `pgrep` (`tools/processo/portao.ts:494-500`) é um texto fixo e não repete o comando.

Nenhuma dessas saídas lê conteúdo do banco nem dado de pessoa.

**Auditoria:** não se aplica. Nenhuma ação desta correção está entre as que a regra 20, item 10, manda auditar.

**Envio externo:** nenhum. O módulo novo só lê arquivos do repositório e roda `git ls-files` localmente (`tools/processo/migrations-puxam-testes.ts:708-718`). Não chama provedor de IA nem serviço de rede.

**Seed/fixture:** sintético. As fixtures de `mutacoes.test.ts` e `portao-local.test.ts` são linhas de código e de SQL inventadas (`entrega_nota_valida`, `z.uuid()`, "o aluno d''água" como texto de teste). O repositório de teste usa `teste@exemplo.com` só como identidade do git, num repositório temporário. Não há nome, matrícula, nota nem resposta reais.

**Bloqueantes:** nenhum.

**Recomendações:**
- O teste novo que confere a árvore de verdade com a 0068 e a 0071 lê o texto de todos os `*.int.test.ts`, mas só na memória e para casar expressões regulares. Se um dia a linha `▶ … entra nos alvos` passar a citar um trecho do teste, e não só o caminho, vale conferir que nenhum trecho com dado de fixture vaze para a saída. Hoje ela não cita.
- A pergunta de fechamento (o que o sistema guarda sobre um aluno e para onde foi enviado) não muda com esta correção. O arquivo do titular e o `ExecucaoAgente` não foram tocados.

Arquivos auditados:
- tasks/correcoes/2026-12-01-processo-da-retro-f6b.md
- tools/processo/migrations-puxam-testes.ts
- tools/processo/divergencias.ts
- tools/processo/portao-local.ts
- tools/processo/portao.ts
- tools/processo/mutacoes.test.ts
- tools/processo/portao-local.test.ts

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-01 13:36:19 · `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A correção mexe só em código do processo (`tools/processo/`, `tools/ci/`), em uma skill e no `TODO.md`. Não há mudança em `apps/`, `packages/` nem `infra/`, e nenhuma migration real. Os textos SQL citados nos testes (`update entrega set nota = 1`, `ALTER TABLE "entrega" ADD CONSTRAINT "entrega_nota_valida" ...`, `0002_nota.sql`) são arquivos de exemplo que os testes gravam numa pasta temporária (`mkdtempSync(join(tmpdir(), ...))`, em `tools/processo/portao-local.test.ts:318`). Não chegam a nenhum banco. Todos com autor humano: não se aplica, porque não há escrita em Nota.

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok. Nenhuma saída de IA foi criada ou alterada.

Supervisão do tutor: ok. O tutor, a política da turma e o registro não foram tocados.

Autonomia declarada e visível: sim. A governança e a declaração de nível dos agentes não mudaram.

Itens 7 a 9 (vigilância, nota sugerida em discursiva e redação pela D46 e D55, medir o professor pela D45): nada no diff toca supervisão de aluno, devolutiva de discursiva ou redação, nem indicador de professor. O bloqueio de laço com `pgrep -f` no hook (`tools/processo/comando-git.ts`, `tools/processo/portao.ts`) vale só para os comandos que o próprio agente roda e não lê nada de pessoa. A 13ª pergunta de autoconferência (`.claude/skills/executar-task/SKILL.md`, `tools/processo/harness/revisores.test.ts`) é só do processo.

Fotos da tela: o prompt não trouxe.

Bloqueantes: nenhum.

Recomendações:
- `tools/processo/migrations-puxam-testes.ts` fortalece a regra 70 de forma indireta. Quando uma migration futura mexer em check, gatilho ou índice de uma tabela de nota, correção ou entrega, o portão da tarefa passa a rodar os `*.int.test.ts` que escrevem nessa tabela por SQL direto. Na validação, vale confirmar uma vez que `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` (o teste que prova os itens 1, 2a e 4d) é de fato puxado por uma migration que mude a constraint ou o gatilho de autor da nota. Se ele só usar o Drizzle, sem `insert into` ou `update` literais, não será puxado.
- Os textos de exemplo usam `entrega`/`nota` como nome de tabela qualquer. Isso não fere nenhuma regra. Um nome neutro (por exemplo `tabela_x`) evitaria que uma auditoria futura que procura "nota" no código do processo pare nesses arquivos, como esta parou.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-01 13:37:32 · `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência no M5. O item aceito na retro (`tasks/prd-prova-no-papel/retro.md:325-326`, repetido no `TODO.md`) diz para recusar o Bash que tenha `until` ou `while` junto com `pgrep -f`. A implementação recusa só o `pgrep -f` que está na condição do laço, e o documento da correção não registra esse recorte.
Portão local: carimbo válido

Bloqueantes:
- `tools/processo/comando-git.ts:533`. O que está errado: a linha `if (palavras[0] === 'do') naCondicao = false` faz `esperaComPgrepNoLaco` ignorar todo `pgrep -f` que aparece depois do `do`. Só que a espera com `pgrep -f ... || break` no corpo do laço trava do mesmo jeito: o padrão casa com o `bash -c` do próprio comando, então o `break` nunca acontece. Rodei a função e ela devolve `false` para estas três formas:
  - `while true; do pgrep -f vitest >/dev/null || break; sleep 5; done`
  - `while true; do if ! pgrep -f x; then break; fi; sleep 5; done`
  - `while sleep 5; do pgrep -f vitest || break; done`

  O hook deixa passar exatamente o laço que parou 106 min na 9.0 da F6, só que escrito de outro jeito. Além disso, `tools/processo/hook-portao.test.ts:424` trava esse buraco com o caso "o pgrep -f no corpo do laço, que não é a espera", e a justificativa dele está errada.
  Correção exigida: recusar o `pgrep -f` em qualquer ponto de um `until`/`while`, da condição até o `done`, como a retro pediu. Isso inclui o `$( )` e as crases dentro do corpo. Os casos acima entram na lista de negados, e o caso da linha 424 sai da lista de calados. A mutação de `naCondicao = false` passa a nomear o caso do corpo com `break`. Se o recorte for mesmo intencional, ele precisa estar escrito no documento da correção com o motivo e triado. Hoje não está.

Recomendações:
- `.claude/rules/40-testes.md`, seção "O portão", e `.claude/skills/executar-task/SKILL.md` (perto das linhas 142 e 154): o portão da tarefa agora faz três coisas que nenhum dos dois textos conta:
  - puxa os `*.int.test.ts` de uma migration que mexe em índice, gatilho ou check, com a linha `▶ … entra nos alvos`;
  - fica vermelho com divergência que não cita o `cenarios.md`;
  - o `--faltando` agora lê também `infra/scripts/` e o `.sql` da migration.

  A skill também ainda diz só "nunca escreva laço com `pgrep`", sem avisar que o hook recusa.
- `tools/processo/mutacoes.ts`, `LIMITE_DO_ZOD`: `\.(?:min|max)\(` também casa `Math.max(` e `Math.min(`, que aparecem 6 vezes fora de teste em `packages/shared/src`. Isso gera falso "limite" no `--faltando`. Exigir `.min(`/`.max(` que não venha depois de `Math` resolve.
- `tools/processo/migrations-puxam-testes.ts:169`: o `(?<!\d)0068(?!\d)` pode casar um trecho de UUID escrito no teste, como `…-0068-…`. Isso só puxa teste a mais e não esconde nada, mas convém deixar escrito entre os limites declarados no cabeçalho.
- `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`, seção "Correção": a lista não cita `tools/ci/e2e-que-cita-literal.test.ts`, que mudou para acompanhar a nova linha de `alvosDoPortao`.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-01 13:38:23 · `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **`--faltando`:**
  - O que precisa ser lido: `infra/scripts/`, versionado e novo, sem teste, `.d.ts`, fixture ou documento; o ternário e o `&&` dentro de `${…}`; o `.for(`; o `return` com comparação; o limite do zod só em `packages/shared/src`; e o `CHECK (`, o `TRIGGER` e o `WHEN (` só na `.sql`.
  - O que não é condição: comentário, aspas, aspa dobrada, identificador entre aspas duplas, `Symbol.for`, `forEach`, `${` escapado e `${` sem fechamento.
  - Também: o bloco que tira a linha da lista, e a árvore de verdade com `git`.
- **Divergência sem `cenarios.md`:**
  - Pela coluna: na coluna, fora dela, nome parecido, tabela de duas colunas e texto corrido.
  - Pela pasta: com e sem `cenarios.md`, e o texto no singular e no plural.
  - Como processo: `revisores` e `--tarefa`.
- **Migration que puxa testes:**
  - O que ela mexe: gatilho, gatilho de restrição, função refeita, índice criado e apagado, check e constraint, e o `CREATE TABLE` com check que não puxa nada.
  - Os testes que ela puxa: o que escreve por SQL, o `EXPLAIN` e a migration substituída, só a anterior e com nome exato.
  - O portão: dedupe e ordem, só `*.int.test.ts`, só no `--tarefa`, e a linha `▶`.
- **Laço com `pgrep -f`:**
  - Recusado nas formas de `until` e `while`, com `-f` junto de outras letras, `--full`, `$( )`, crases e caminho, em qualquer papel.
  - Passa calado: `pgrep -f` fora de laço, no corpo do laço ou depois dele, sem `-f`, `kill -0`, texto entre aspas e `grep -f`.
- **Limite de 13 perguntas:** 13 passa e 14 fica vermelha.
- Isolamento e concorrência não se aplicam: é código de processo, sem dado de escola e sem operação concorrente.

**Cobertos:** todos os cenários acima têm caso nomeado. Cada linha de "Teste que reproduz" tem o seu teste, com 10 recusados e 10 calados no hook. Rodei os 4 arquivos de teste alterados (245 verdes) e a describe nova do `mutacoes.test.ts` (98 verdes). O `--faltando` diz "nenhuma linha sem bloco". Não há `.skip`, mock nem provedor de IA.

**Bloqueantes:** são cláusulas novas sem bloco e sem motivo. O documento diz "o que não tem bloco tem o motivo aqui", mas o `--faltando` não as viu porque ele não reconhece expressão regular depois de `=>` (ver recomendações).

1. **`tools/processo/mutacoes.ts:987`, o operador `.for(` (o item 2 do sintoma).**
   - Não há bloco que o tire, nem bloco para o `(?<!Symbol)`.
   - Correção: um bloco que remove a entrada, com o teste "o .for('update') da 1.0 da F6 é achado", e outro que tira o lookbehind, com o teste "o Symbol.for, que não é trava de linha".
2. **`tools/processo/mutacoes.ts:990`, o operador `return-cmp` (o item 3 do sintoma).**
   - Não há bloco.
   - Correção: um bloco que remove a entrada, com o teste "a anisotropia da 14.0 é achada", e um que tira o `\s` antes do operador, com o teste "comparação sem espaço".
3. **`tools/processo/mutacoes.ts:1774-1775`, o `'infra/scripts'` no `git diff` e no `ls-files` de `linhasNovasDaArvore`.**
   - É o que faz a correção M1 da F5b valer na árvore real, e não tem bloco.
   - Correção: um bloco que tira `'infra/scripts'` das duas chamadas, com o teste "lê as linhas novas de infra/scripts, versionado e novo".
4. **`tools/processo/migrations-puxam-testes.ts:92`, o filtro `outro.nome === nome` do `DROP INDEX`.**
   - Não há bloco, e nenhum teste fica vermelho sem ele. A fixture "índice apagado" tem um índice só. A 0068 real tem `DROP INDEX`, mas os testes da árvore real só fazem `toContain`, e sobra tabela sem que nada falhe.
   - Correção: criar no `[cria, apaga]` um segundo índice, de outra tabela, que exija só `['aula']`, e declarar o bloco.
5. **`tools/processo/migrations-puxam-testes.ts:145`, o filtro `outra.numero < migration.numero`.**
   - Não há bloco. O teste existe: com "cita-a-nova.int.test.ts", a própria 0071 viraria substituída.
   - Correção: declarar o bloco com o teste "o que cita o número da migration que a nova substitui".
6. **`tools/processo/migrations-puxam-testes.ts:136-137`, o `tabelas.delete('')` e o `objetos.delete('')`.**
   - Não há bloco. Sem o segundo, o nome vazio vira uma expressão que casa com qualquer migration anterior.
   - Correção: dois blocos, com os testes "índice criado: a tabela dele" (o `[apaga]` sozinho dá `[]`) e "o gatilho sem EXECUTE no texto…".
7. **`tools/processo/migrations-puxam-testes.ts:215`, o dedupe por `Map` e o `.sort`.**
   - Não há bloco, e o teste "o resultado vem em ordem de nome, sem repetir" depende de a árvore real ter de fato um teste puxado pela 0070 e pela 0071.
   - Correção: dois blocos com esse teste, ou um caso com fixture própria que garanta a repetição e a ordem.
8. **`tools/processo/portao-local.ts:143` e `:146`, a ligação no portão.**
   - Em `:143`, o `...daMigration.map(...)` dentro de `alvosDoPortao`, que é a ligação que de fato põe o teste nos alvos, não tem bloco.
   - Correção: um bloco que o remove, com o teste "`--tarefa` com migration nova diz quais testes entram nos alvos", que fica vermelho porque a `:146` só imprime o que está em `nosAlvos`.
   - Em `:146`, o filtro `nosAlvos.has` não tem bloco nem motivo. Pelo `alvosDoPortao`, todo `*.int.test.ts` de apps, packages ou infra vai para integração ou infra, então ele parece equivalente: escreva o motivo na seção "Mutações".
9. **Cláusulas que parecem equivalentes e precisam de motivo escrito na seção "Mutações":**
   - o `.filter((arquivo) => !ehMigrationSql(arquivo))` em `tools/processo/mutacoes.ts:1783`: o `itensDaMigration` não lê `modelo` nem `argumentos`;
   - o `.filter((arquivo) => arquivo.endsWith('.sql'))` em `tools/processo/migrations-puxam-testes.ts:185`: a pasta `meta/` vira um SQL vazio, sem efeito.

**Recomendações:**
- **A causa de os bloqueantes 1 e 2 passarem calados:** o `EXPRESSAO_REGULAR` de `tools/processo/mutacoes.ts` não aceita `=>` antes de `/…/`, então `acha: (c) => /re/.test(c)` não é lido como condição. Vale entrar no `TODO.md` como correção do `--faltando`.
- **Testes que dependem do conteúdo real do repositório:** os de `testesDasMigrations` sobre a árvore real ("a 0068… o EXPLAIN da Semana", `encerrar-provas.int.test.ts`) quebram se alguém editar esses arquivos. Uma fixture num repositório temporário, como a do teste de processo, prova o mesmo sem esse acoplamento.
- **Variável sem uso:** em "a condição nova em infra/scripts/carga.ts é listada", o `nova.texto` original (`return resultados.every(...)`) não é usado; o caso sempre o sobrescreve com o `if`. Simplifique, ou teste também a linha do `return`.
- **Limite do laço do `pgrep`:** o laço dentro de `sh -c '…'` não é visto, e isso está documentado em `tools/processo/comando-git.ts`. Um caso no hook que fixe esse limite como "passa" deixaria a decisão explícita.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-01 14:10:19 · `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok (não se aplica: nada em `apps/`, `packages/`, `infra/` nem `e2e/` mudou entre a 1ª rodada e esta, nem na árvore de trabalho)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida (não se aplica: só ferramenta de processo, que roda na máquina de quem desenvolve)
Índice e paginação: ok (não se aplica)
Degradação de IA: não se aplica
Migration: não se aplica (a tarefa não tem migration; `tools/processo/migrations-puxam-testes.ts` só lê os `.sql` como texto)
Métrica e alerta: ok (não se aplica)
Bloqueantes: nenhum. A rodada anterior não exigiu correção, então não havia nada a conferir.
Recomendações:
- `tools/processo/migrations-puxam-testes.ts:15`: o novo limite escrito no cabeçalho diz que um trecho de UUID num teste (`…-0068-…`) casa com o número de uma migration. Somado ao `explain` com o nome da tabela em qualquer ponto, que já está no `TODO.md`, isso só deixa o portão mais pesado, sem perder teste. Na mesma retro, ver se o tempo do portão subiu e, se subiu, exigir que o número da migration apareça no nome de um arquivo `.sql` ou depois da palavra "migration".
- A recomendação de carga da 1ª rodada foi registrada no `TODO.md` com gatilho e dono. Nada a acrescentar.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-01 14:10:26 · `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. Esta rodada só muda ferramenta de processo: `tools/processo/comando-git.ts`, `mutacoes.ts`, `portao-local.ts`, `migrations-puxam-testes.ts` (só um comentário), os testes delas, `tools/ci/e2e-que-cita-literal.test.ts`, a skill `executar-task`, o `TODO.md` e o documento da tarefa. Nenhuma migration, schema, DTO, rota ou repository foi tocado.

Fora da tabela de dados do docs/lgpd.md: nenhum.

Autorização por objeto: não se aplica, porque o diff não tem endpoint nem consulta a dado de escola.

Logs: limpos. A única saída nova é a linha `▶ <arquivo> entra nos alvos: <motivo>`, em `tools/processo/portao-local.ts:142-145`. Ela escreve o caminho do teste e o motivo (tabela ou número da migration). Não escreve trecho do teste, e por isso não pode carregar dado de fixture.

Auditoria: não se aplica, porque nenhuma ação desta rodada pede auditoria.

Envio externo: nenhum. Nada chama provedor de IA nem serviço de fora.

Seed/fixture: sintético. O repositório de teste novo, em `tools/processo/portao-local.test.ts:571-592`, usa `tabela_x`, `tabela_y` e `update ... set n = 1`. Os comandos do hook usam `vitest`, `x` e `log`. Nenhum desses testes tem nome, matrícula, nota ou conteúdo de aluno.

Bloqueantes: nenhum.

Recomendações (correções exigidas da 1ª rodada: nenhuma):
- Na rodada 1 eu recusei duas recomendações minhas. Confirmo que as duas estão registradas assim no documento da tarefa e que o motivo vale. A linha `▶` continua sem trecho do teste. A pergunta de fechamento não muda: esta correção não guarda, não expõe e não envia dado de titular.
- O novo comentário em `tools/processo/migrations-puxam-testes.ts:14-15` avisa que um UUID dentro de um teste pode casar com o número da migration. O efeito é só puxar um teste a mais, não expor dado. Não pede ação.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-01 14:10:33 · `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. O diff da rodada 2 só mexe no código do processo, em `tools/processo/` e `tools/ci/`, e em documentos: a skill `executar-task`, o `TODO.md` e o documento desta correção. `apps/`, `packages/` e as migrations não mudaram. Todos os caminhos com autor humano? Sim, nada mudou neles.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Nenhuma mudança toca saída de IA, entrega ou artefato.

Supervisão do tutor: ok. O tutor não foi tocado.

Autonomia declarada e visível: sim, nada mudou na governança dos agentes.

Bloqueantes: nenhum.

O que conferi na rodada 2, a partir do diff `ebb729a2..c332d0fa`, sem a pasta `achados/`:
- A rodada 1 não exigiu correção, então não havia nada a cobrar.
- O que mudou:
  - `comando-git.ts`: o hook agora recusa o `pgrep -f` em qualquer ponto de um laço `until` ou `while`, não só na condição.
  - `mutacoes.ts`: o `Math.max` e o `Math.min` deixam de contar como limite do zod.
  - `portao-local.ts`: os arquivos alterados passam a ser lidos uma vez só.
  - `migrations-puxam-testes.ts`: só ganhou um comentário sobre um limite.
  - Os testes acompanham essas mudanças.

  Nada disso alcança nota, correção, tutor, agente, indicador de professor ou decisão sobre aluno.
- A recomendação que fiz na rodada 1 está registrada como pendente em `TODO.md`. Ela pede confirmar, com uma migration real em tabela de nota, que o portão puxa `mvp-tables.int.test.ts`. O mesmo item está na tabela "Recomendações sem aplicar" do documento da tarefa. É um destino válido: esta correção não tem migration para fazer essa conferência.
- Também está registrada a outra recomendação da rodada 1, trocar `entrega`/`nota` por nomes neutros nos textos de exemplo. Ela foi recusada com motivo, e o motivo procede: não fere nenhuma regra.
- O prompt não trouxe fotos da tela, e a tarefa não tem tela.

Recomendações:
- Quando a pendência do `TODO.md` for conferida, a linha `▶ … entra nos alvos` do portão precisa citar `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts`. Esse é o teste que prova a regra 70, item 1. Se não aparecer, a conferência falhou e não basta registrar a ausência.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-01 14:11:15 · `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (é uma correção de processo; o que mudou está descrito nas seções "Correção" e "Teste que reproduz" do documento)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes: nenhum

A correção exigida na 1ª rodada foi feita:
- **Laço vigiado inteiro.** `tools/processo/comando-git.ts:543-553` passou a usar uma pilha de laços abertos (`lacoAbertoPor`), que vai do `until`/`while` até o `done` dele. O `for` e o `select` de dentro só contam para achar o `done` de cada um.
- **As três formas da 1ª rodada são recusadas.** Rodei a função e ela devolve `true` para elas. Devolve `true` também para mais cinco formas que ninguém tinha escrito:
  - o laço em várias linhas, com o `do` sozinho numa linha;
  - o `while` dentro de `if … then`;
  - o laço dentro de `x=$( … )`;
  - o `case … esac` no corpo;
  - o `{ pgrep -f y || break; }` no corpo.
- **Testes trocados de lista.** As três formas estão nos negados em `tools/processo/hook-portao.test.ts:395-401`. O antigo caso calado "o pgrep -f no corpo do laço, que não é a espera" saiu e virou negado (linha 395).
- **Mutação.** A variável `naCondicao` deixou de existir. Cada linha nova tem bloco próprio no documento (linhas 104-156), e cada bloco nomeia um caso que de fato fica vermelho.
- **Recorte e limite escritos.** O documento registra na linha 48 que o recorte "só a condição" saiu. O limite do `sh -c '…'` está no docstring e virou caso calado na linha 433.

As recomendações da 1ª rodada que a ordem mandou aplicar estão feitas:
- o `(?<!Math)` em `tools/processo/mutacoes.ts:975`, com caso próprio;
- o limite do UUID no cabeçalho de `tools/processo/migrations-puxam-testes.ts:15`;
- o `tools/ci/e2e-que-cita-literal.test.ts` citado na seção "Correção";
- a skill `executar-task` contando o hook e o portão.

As outras ficaram no `TODO.md` com o destino escrito.

Recomendações:
1. **Crase sem aspas, com espaço dentro, ainda passa.** Exemplos: `until [ -z \`pgrep -f vitest\` ]; do sleep 5; done` e `while true; do [ -z \`pgrep -f x\` ] && break; done`. Os dois devolvem `false` em `tools/processo/comando-git.ts:550` e travam do mesmo jeito.
   - **Por quê:** `comandosDoShell` parte a crase nas palavras do espaço, e `comandosDeSubstituicao` (linha 514) só a acha quando ela cabe numa palavra só. Com o `$( )` sem aspas o problema não aparece, porque o `(` já separa o comando. A falha já existia na condição na 1ª rodada.
   - **O que fazer:** ou reconhecer a crase antes de partir as palavras, ou escrever o limite no docstring (linhas 540-541) e pôr a forma entre os casos calados, como foi feito com o `sh -c`.
2. **`done>log`, sem espaço, não fecha o laço.** Exemplo: `while true; do sleep 1; done>log; pgrep -f x` é recusado. O `done>log` vira uma palavra só, e o `pgrep -f` de depois conta como se estivesse dentro do laço. Isso recusa demais e não deixa passar nada; vale um `startsWith('done')` com o redirecionamento, ou escrever o limite.
3. **"Dezessete formas" no documento.** O documento cita esse número em `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md:40`, e a lista de negados tem 17 entradas. Se a recomendação 1 acrescentar um caso, o número precisa ser atualizado junto.

## test-engineer · 2ª rodada · APROVADO · 2026-12-01 14:12:19 · `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`

VEREDITO: APROVADO

Cenários exigidos (rodada 2, só o diff `ebb729a2..c332d0fa` e as nove correções exigidas):
1. Bloco que remove o `.for(`, e outro que tira o `(?<!Symbol)`.
2. Bloco que remove o `return-cmp`, e outro que tira o `\s` antes do operador.
3. Bloco que tira `'infra/scripts'` do `git diff` e do `ls-files` de `linhasNovasDaArvore`.
4. Filtro `outro.nome === nome` do `DROP INDEX`, com uma fixture de dois índices.
5. Filtro `outra.numero < migration.numero`.
6. `tabelas.delete('')` e `objetos.delete('')`.
7. Dedupe por `Map` e `.sort`, com fixture própria que force a repetição e a ordem.
8. A ligação `...daMigration.map(...)` em `alvosDoPortao`, e o motivo do `nosAlvos.has`.
9. Os motivos do `!ehMigrationSql` e do `.endsWith('.sql')`.
10. O que esta rodada acrescentou: o corpo do laço no hook, com a pilha `abertos` e `lacoAbertoPor` (o `for` e o `select` aninhados, o `done`), e o `(?<!Math)` de `LIMITE_DO_ZOD`.

Cobertos (cada bloco conferido contra o código e contra o caso que ele nomeia):
1. `.for(`: o caso "o .for('update') da 1.0 da F6" (`mutacoes.test.ts:2500`) e o caso "o Symbol.for, que não é trava de linha" (`:2515`). Os dois ficam vermelhos.
2. `return-cmp`: o caso "a anisotropia da 14.0" (`:2532`) e o caso "comparação sem espaço" (`:2553`). Com a expressão sem `\s`, `return a<b` casa e o caso fica vermelho.
3. `infra/scripts`: o bloco troca as duas chamadas, e o caso de `:2708` espera as linhas `infra/scripts/velho.ts:2` e `novo.ts:1-4`.
4. `DROP INDEX`: o caso de `portao-local.test.ts:476` ganhou o índice `entrega_turma_idx`. Sem o filtro, sai `['aula','entrega']` e o caso fica vermelho.
5. `outra.numero < migration.numero`: o `cita-a-nova.int.test.ts` cita a 0071. Sem o filtro, a própria 0071 vira substituída e o caso de `:546` fica vermelho.
6. Os dois `delete('')`:
   - `tabelas`: no `[apaga]` sozinho, sai `['']` em vez de `[]`.
   - `objetos`: o gatilho sem `EXECUTE` (`:469`) anota uma função vazia, e sai `['', 'solta', 't1']`.
7. Dedupe e ordem: a fixture nova (`:571-592`) puxa `b`, depois `a`, depois `b` de novo.
   - Sem o `Map`, sai `[a, b, b]`.
   - Sem o `.sort`, sai `[b, a]`.
   - O teste antigo, que dependia da árvore real, saiu.
8. Portão:
   - O bloco de `portao-local.ts:143` já usa `alteradosDaArvore`, e o caso `:359` espera a linha `▶ … entra nos alvos`, que some sem a ligação.
   - O motivo do `nosAlvos.has` está escrito.
   - `tools/ci/e2e-que-cita-literal.test.ts` acompanhou a expressão nova.
9. Os dois motivos estão escritos. Conferi o do `.endsWith('.sql')`: sem o filtro, `meta` vira uma migration de SQL vazio (o `lerOuVazio` engole o EISDIR) e de número `'meta'`. Como `'meta' < '0071'` é falso, ela nunca entra em `substituidas`, e a mutação é de fato equivalente.
10. O que esta rodada acrescentou:
    - Hook: tem 17 casos recusados, entre eles o corpo do laço, o `|| break`, o `if !`, o `$( )`, e o `for` e o `select` aninhados. Do lado do "passa calado" estão o `for` sozinho, o `pgrep -f` depois do `done` e o `sh -c`, que é o limite escrito.
    - Blocos do hook: há um para `PALAVRAS_DE_BLOCO`/`find`, um para `aberto !== null`, dois para `'for' || 'select'`, um para o `pop` do `done` e um para o `includes(true)`. Em cada um, conferi que o caso nomeado fica vermelho.
    - `(?<!Math)`: o caso novo "Math.max e Math.min não são limite" fica vermelho sem o lookbehind, e o `.max(` de dentro do esquema continua sendo achado.
11. Recomendações 16 e 17 da ordem: o `nova.texto` sem uso do caso de `carga.ts` saiu, e o caso do `sh -c` como "passa" entrou.
12. O que rodei:
    - `node tools/processo/mutacoes.ts --faltando …`: nenhuma linha fica sem bloco.
    - `npx vitest run` nos cinco arquivos de teste (`portao-local`, `hook-portao`, `mutacoes`, `e2e-que-cita-literal`, `harness/revisores`): 685 de 685 passaram.
    - Não há `.skip` nem mock.

Bloqueantes: nenhum.

Recomendações:
- `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md:61`: o motivo do `.endsWith('.sql')` termina com "só o filtro evita ler a pasta como arquivo", e isso soa como se a mutação não fosse equivalente. A frase certa é "sem o filtro, o `lerOuVazio` engole o erro de ler a pasta e a devolve vazia".
- `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md:155`: o bloco do `includes(true)` cita "o pgrep -f fora de laço". Uma segunda mutação, `includes(true)` → `length > 0`, seria pega por "o pgrep -f num for, que não espera nada" e fixaria a diferença entre o `for` e o laço de espera, que hoje só esse caso guarda.
- O `--faltando` continua sem ver a expressão regular depois de `=>`, o mesmo motivo que fez os itens 1 e 2 passarem calados na 1ª rodada. Desta vez cada cláusula ganhou bloco à mão, e a entrada no `TODO.md` já está registrada.

Arquivos auditados:
- `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`
- `tools/processo/migrations-puxam-testes.ts`
- `tools/processo/comando-git.ts`
- `tools/processo/portao-local.ts`
- `tools/processo/mutacoes.ts`
- `tools/processo/portao-local.test.ts`
- `tools/processo/hook-portao.test.ts`
- `tools/processo/mutacoes.test.ts`
