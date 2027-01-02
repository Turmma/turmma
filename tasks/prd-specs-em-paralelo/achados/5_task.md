# Achados das revisões — `tasks/prd-specs-em-paralelo/5_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2027-01-01 14:46:33 · `tasks/prd-specs-em-paralelo/5_task.md`

VEREDITO: APROVADO

Auditei lendo o código e os diffs; não rodei os testes nem apliquei mutações.

**Caminhos de escrita em `Nota`:** nenhum criado ou alterado. A tarefa só mexe em ferramenta de desenvolvimento, documentação e teste, e `packages/core/drizzle/` está sem alteração. As menções a `nota` em `tools/processo/migrations.test.ts` são textos SQL de exemplo, lidos como texto e nunca executados. Todos com autor humano? Sim, nada mudou.

**Decisão autônoma sobre aluno:** ausente

**Aprovação registrada:** ok. Nenhum fluxo de saída de IA foi tocado.

**Supervisão do tutor:** ok. Não foi tocada.

**Autonomia declarada e visível:** sim, sem mudança. Nenhum agente novo ou alterado, nem em nível 4.

**Demais itens da regra 70:**
- **Discursiva e redação, auditoria, medição do professor e vigilância:** a tarefa não cria campo, tela, prompt nem indicador.
- **Proteções no banco:** a mudança ajuda a regra 70. Restrições e gatilhos que a sustentam deixam de ser pulados em silêncio num banco já migrado. O `juntar` recusa quando duas specs refazem a mesma restrição, índice, função ou gatilho sem a linha `-- soma:`. Ele copia o `.sql` sem alterar o conteúdo.

**Bloqueantes:** nenhum

**Recomendações:**
- **Mudança de coluna não conta como refazer.** Em `tools/processo/migrations.ts`, `objetosRefeitos` não lê `ALTER COLUMN ... SET/DROP NOT NULL`. Se duas specs mexerem na obrigatoriedade da mesma coluna, como a do autor da nota, o `juntar` não pede `-- soma:`. Vale citar isso nos "Limites" do cabeçalho, que hoje só falam de SQL concatenado e de restrição dentro do `CREATE TABLE`. Não bloqueia, porque a exigência de autor na nota tem checagem própria, indicada na regra 70: `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts`.

## tenancy-guardian · 1ª rodada · APROVADO · 2027-01-01 14:46:58 · `tasks/prd-specs-em-paralelo/5_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela de domínio nova. `packages/core/drizzle/` e `packages/core/src/db/schema/` não mudaram. As tabelas `alfa`, `beta`, `gama` e `base` existem só num banco temporário do teste, que é apagado no fim. O `packages/core/drizzle.config.ts` só deixa de carregar os `.test.ts`. O esquema do código continua igual ao último snapshot, conferido pelo teste "o último snapshot é o esquema do código".

**Queries verificadas:**
- Não há repository, endpoint, `@Unscoped()` nem consulta de rede novos.
- As únicas queries novas estão em `packages/core/src/db/juntar-migrations.int.test.ts` e leem só `information_schema` e `drizzle.__drizzle_migrations`.
- O risco de isolamento desta tarefa é uma migration com chave, restrição ou gatilho "da escola" ser pulada calada, ou ser desfeita por outra spec. Por isso conferi três pontos:
  - **Objetos lidos do SQL:** rodei `objetosRefeitos` sobre todos os `.sql` reais. Toda criação, troca ou remoção de restrição, índice, função e gatilho com nome entre aspas foi reconhecida, inclusive os gatilhos `*_da_escola_fk`. As 16 ocorrências não listadas são só uso em `EXECUTE FUNCTION`, não redefinição.
  - **Recusa:** o `juntar` recusa o mesmo objeto refeito pelos dois lados sem `-- soma:`.
  - **Publicadas:** ele também não renumera o que já está na `develop` do GitHub.

**Teste de isolamento:** não se aplica, porque não há módulo nem acesso a dado novo. O teste equivalente é presente e efetivo: `juntar-migrations.int.test.ts` prova em Postgres que as migrations de `when` menor são puladas e que, depois do `juntar`, são aplicadas. Sem o `juntar`, ele quebra. Rodei os 4 arquivos de teste novos, mais `instalacao.test.ts`, `architecture.test.ts` e `repositories-com-escopo.test.ts`: 266 testes passaram. O `migrations.ts conferir` no repositório também passou.

**Bloqueantes:** nenhum

**Recomendações:**
- `tools/processo/migrations.ts:10-12`: o comentário de limites poderia dizer que `ALTER COLUMN ... SET/DROP NOT NULL`, `DROP COLUMN` e `DROP TABLE` não pedem `-- soma:`. Os dois últimos podem levar junto uma restrição ou um índice de `escola_id`. A guarda do snapshot compara o esquema do código, não o efeito do SQL somado, então esses casos dependem da revisão do SQL.

## revisor-geral · 1ª rodada · APROVADO · 2027-01-01 14:47:11 · `tasks/prd-specs-em-paralelo/5_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. As seis divergências do 5_task.md estão na techspec.md §5.2, no cenarios.md, ou nos dois
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Recomendações**

1. **`DROP` com lista só conta o primeiro nome.**
   - **Onde:** `tools/processo/migrations.ts:218`.
   - **O que acontece:** rodei `objetosRefeitos`. `DROP INDEX "a", "b"` devolve só `a`, e `DROP FUNCTION f(), g()` devolve só `f`. O segundo objeto refeito passa pelo `juntar` sem pedir `-- soma:`.
   - **Por que não bloqueia:** nenhuma migration de hoje usa essa forma, e a comparação do banco com o código (8.0) é a segunda defesa.
   - **Correção:** ler a lista inteira, com um caso por tipo em "o que conta como refazer". A alternativa é declarar o limite no cabeçalho (`migrations.ts:11-13`) e no `cenarios.md` ("O que conta como refazer"), que hoje não o citam.

2. **`ALTER FUNCTION` sem `RENAME` não conta como refazer.**
   - **Onde:** `tools/processo/migrations.ts:220`.
   - **O que acontece:** `ALTER FUNCTION f() SET search_path = ...` devolve vazio. Um `CREATE OR REPLACE` da outra spec desfaria essa configuração sem aviso.
   - **Correção:** incluir a forma ou declará-la nos limites.

3. **A renumeração pode sair da reserva da própria spec.**
   - **Onde:** `tools/processo/migrations.ts:314-316`.
   - **O que acontece:** se a reserva já está acima da `develop`, mas as próprias ainda têm número antigo (reserva trocada à mão antes do `juntar`), elas recebem `ultima + 1`, e não o começo da reserva. A linha do `tasks.md` também não muda. Concluí isso lendo o código, sem rodar o caso. Não há colisão, porque a faixa das outras specs é pulada.
   - **Correção:** começar em `max(reserva.de, ultima + 1)` nesse caso.

4. **Asserção que não prova nada.**
   - **Onde:** `tools/processo/migrations.test.ts`, no caso "as próprias vão depois das que chegaram…".
   - **O que acontece:** `not.toContain('0001_snapshot.json?')` nunca falha, porque o `git status --porcelain` não escreve `?` depois do nome.
   - **Correção:** afirmar que `0001_snapshot.json` e `0002_snapshot.json` não existem mais no disco, ou apagar a linha.

## infra-guardian · 1ª rodada · APROVADO · 2027-01-01 14:47:39 · `tasks/prd-specs-em-paralelo/5_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: migration (ferramenta de geração e junção; nada em packages/core/drizzle/ muda, nem o migrate.ts que roda no deploy)
Rate limit: ok (não se aplica: nenhuma rota)
Fila e prioridade: ok (não se aplica: nenhum job)
Concorrência: protegida (cada comando grava só no próprio checkout; a faixa reservada separa as specs, e o git expõe a colisão que restar)
Índice e paginação: ok (não se aplica: nenhuma query de produto)
Degradação de IA: não se aplica
Migration: compatível (nenhuma migration nova ou alterada; o juntar recusa renumerar o que já está na develop do GitHub)
Métrica e alerta: ok (não se aplica: nenhum código no caminho quente)
Bloqueantes: nenhum
Recomendações:
```

1. **DROP de vários objetos.** Em `tools/processo/migrations.ts`, `indicesEFuncoes` só lê o primeiro nome. Conferi com uma sonda: `DROP INDEX "a", "b";` devolve só `a`, e `DROP FUNCTION a(), b();` também.
   - O `juntar` deixaria o segundo objeto passar sem pedir `-- soma:`. Nenhuma migration atual tem essa forma.
   - Leia a lista inteira, ou registre o limite no cabeçalho do arquivo e em "O que conta como refazer", no `cenarios.md`.

2. **Reserva acima da `develop` com número trocado.** No mesmo arquivo, `numerar` renumera a própria que caiu na faixa de outra spec, mas mantém a linha da reserva quando ela já começa acima da última da `develop`.
   - Pela leitura do código, a migration pode ficar fora da própria reserva, ou a faixa cruzada pode continuar acusada no `conferir`, sem orientação.
   - O comportamento está escrito na `techspec.md` §5.2. Vale ao menos avisar no texto de saída do `juntar`.

3. **Banco local já migrado.** O guia (`docs/guia-do-desenvolvedor.md`, "Migration com duas specs") não diz o que fazer com o banco que já aplicou as próprias antes do `juntar`.
   - Com o `when` novo, o migrador tenta aplicá-las de novo e um `CREATE TABLE` falha.
   - Até a 8.0 recriar o banco do ambiente de teste, uma linha mandando recriar o banco local evita a confusão.

**Testes que rodei, todos verdes:**
- Unidade: `diario-de-migrations.test.ts` e `migrations.test.ts`, 97 casos.
- Processo: `migrations.int.test.ts`, 18 casos.
- Integração com Postgres: `juntar-migrations.int.test.ts`, 1 caso.
- `migrations.ts conferir` neste checkout: diário e reservas certos.

## test-engineer · 1ª rodada · REPROVADO · 2027-01-01 14:48:20 · `tasks/prd-specs-em-paralelo/5_task.md`

VEREDITO: REPROVADO

Os testes rodados passam: 97 de unidade, 18 de processo (`migrations.int.test.ts`), 31 da guarda com `instalacao.test.ts` e 1 de banco (RF9.5). `--faltando` e `--alternativas` saem limpos.

Para conferir os bloqueantes 1 e 2, mudei só uma cópia em `/tmp/claude-1000/s/592401800254/scratchpad/test-engineer-r1/arvore`. Não editei nada no repositório.

**Cenários exigidos:** RF9.1 a RF9.10, guarda (alvo e contorno), parte A e parte E.
- Permissão e isolamento entre escolas não se aplicam: não há rota nem query de produto.

**Cobertos:** todas as linhas da tabela têm caso citado pelo nome, e os casos existem.
- A RF9.5 usa o Postgres e o `migrate` reais. A RF9.4 e a RF9.9 usam um merge de git real.
- Não há `.skip`, teste comentado nem chamada a provedor de IA.
- O único dublê é o `snapshot` injetado nos casos de unidade. A RF9.6 cobre o caminho real.
- Concorrência: os comandos gravam só no próprio checkout, e a faixa reservada separa as specs. Não exijo teste paralelo.

**Bloqueantes:**

1. **Ordenação sem teste e sem bloco de mutação**, em `tools/processo/migrations.ts:285` e `:367`.
   - Tirei os dois `.sort((a, b) => numeroDe(a.tag) - numeroDe(b.tag))` na cópia, e os 98 testes de `tools/processo/migrations*` continuaram verdes.
   - A ordem da linha 285 decide qual é a "primeira própria". Dela saem o `prevId` que define as que chegaram, a numeração e qual snapshot leva o esquema do código.
   - Correção: um caso com as próprias fora de ordem no diário e outro com as da `develop` fora de ordem, cada um com seu bloco. Se a ordem não pode ocorrer, remova o `sort`.

2. **Faixa cruzada sem teste em dois dos três retornos do `conferir`**, em `tools/processo/migrations.ts:160` e `:164`.
   - Tirei `...cruzadas` dos dois retornos na cópia (ainda sem os `sort`), e os 98 testes continuaram verdes.
   - O caso atual (`migrations.test.ts:334`) só passa pela linha 163, com reserva própria acima da `develop`.
   - Correção, com um bloco para cada:
     - branch sem reserva (correção avulsa ou `nenhuma`) com outras duas specs cruzadas: recusa;
     - reserva própria abaixo da última da `develop` e também cruzada: a saída traz os dois problemas.

3. **Asserção que sempre passa**, em `tools/processo/migrations.test.ts:237`.
   - `not.toContain('0001_snapshot.json?')` nunca falha, porque o `git status --porcelain` não põe `?` depois do nome. A regra 40, item 5, proíbe isso.
   - Correção: afirmar no disco que `meta/0001_snapshot.json`, `meta/0002_snapshot.json`, `0001_alfa.sql` e `0002_beta.sql` não existem mais, ou que `problemasDoDiario` devolve `[]`.

4. **Cláusulas novas sem bloco em "Mutações"** (`tasks/prd-specs-em-paralelo/5_task.md`). Pela leitura, os testes atuais já as derrubariam; não rodei essas mutações. Falta declarar:
   - **RF9.5:** o `cenarios.md:125` pede "tirar o ajuste do `when`" e "refazer só a última". Nenhum bloco cita `juntar-migrations.int.test.ts`, e "refazer só a última" não está em bloco nenhum.
   - **RF9.8:** o `cenarios.md:128` pede "aceitar qualquer declaração" (`migrations.ts:251`) e "comparar sem a tabela" (`:211` e `:232`).
   - **Leitura do SQL:** `RENAME CONSTRAINT` (`:208`), `CREATE INDEX` (`:217`), `CREATE FUNCTION` (`:219`) e os gatilhos criados, derrubados e renomeados (`:228` a `:230`). O bloco que tira `gatilhos` inteiro não distingue as três formas.
   - **`git fetch` do `juntar`** (`:273`): o caso da `origin/develop` atrasada (`migrations.test.ts:175`) o cobre, mas não há bloco.

**Recomendações:**
- `migrations.test.ts:238`: o `toHaveLength(4)` repete o `toEqual` da linha 227.
- `migrations.test.ts:408`: conferir que o arquivo existe não prova nada, porque o próprio teste já o importa. Melhor afirmar que o guia e o `README.md` citam o caminho completo, `node tools/processo/migrations.ts juntar`.
- `tools/guardas/diario-de-migrations.ts:96`: o `status` de `rodarDrizzle` não é lido por ninguém. Use-o na mensagem de recusa ou tire-o.
- RF9.4: acrescentar um bloco para o `process.exitCode = 1` do driver (`juncao-de-documento.ts:209`). A linha é da 6.0, mas "sair 0 no erro" é a mutação que o `cenarios.md:124` pede, agora também para o diário.

## conformidade-reviewer · 2ª rodada · APROVADO · 2027-01-01 15:14:46 · `tasks/prd-specs-em-paralelo/5_task.md`

VEREDITO: APROVADO

Auditei o diff desde a 1ª rodada, lendo-o inteiro. Não rodei testes nem mutações.

**Caminhos de escrita em `Nota`:** nenhum criado ou alterado. O `git status` não mostra mudança em `apps/` nem em `packages/core/drizzle/`. As menções a `nota` em `tools/processo/migrations.test.ts` são SQL de exemplo, lido como texto. Todos com autor humano? Sim, nada mudou.

**Decisão autônoma sobre aluno:** ausente

**Aprovação registrada:** ok, nenhum fluxo de saída de IA foi tocado

**Supervisão do tutor:** ok, não foi tocada

**Autonomia declarada e visível:** sim, sem mudança; nenhum agente novo ou alterado

**Demais itens da regra 70:** o diff não cria campo, tela, prompt nem indicador. Isso vale para discursiva e redação, auditoria, medição do professor e vigilância.

**O que mudou desde a 1ª rodada:**
- **Correções exigidas por mim:** não havia nenhuma.
- **Minha recomendação anterior:** atendida. O cabeçalho de `tools/processo/migrations.ts` agora declara que `ALTER COLUMN ... SET/DROP NOT NULL` não pede a linha `-- soma:`. Também declara `DROP COLUMN`, `DROP TABLE`, `ALTER FUNCTION ... SET` e o `DROP` com lista.
- **Ordem do diário:** sem os `sort`, o `juntar` segue a ordem do diário e grava as entradas da `develop` como estão publicadas. Pela leitura, a recusa do mesmo objeto refeito pelos dois lados, que protege as restrições e os gatilhos da regra 70, não mudou.
- **Banco local:** a orientação nova do guia, de recriar o banco, trata só dos bancos de teste e de desenvolvimento.

**Bloqueantes:** nenhum

**Recomendações:** nenhuma nova. O `DROP INDEX` ou `DROP FUNCTION` com lista já está no `TODO.md`, com dono.

## tenancy-guardian · 2ª rodada · APROVADO · 2027-01-01 15:15:12 · `tasks/prd-specs-em-paralelo/5_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela de domínio nova. `packages/core/drizzle/` segue sem alteração, e o diff desta rodada não toca schema.

**Queries verificadas:** nenhuma nova. Não há repository, endpoint, `@Unscoped()` nem consulta da camada rede no diff. Auditei o que mudou desde a 1ª rodada, pelo risco de uma migration com escopo de escola ser pulada ou desfeita:
- **`planejar` sem o `sort`:** as próprias seguem a ordem do diário. Se a primeira delas foi gerada sobre um snapshot que não está na `develop`, o `juntar` recusa e não grava nada.
- **`gravarRefeitas`:** as entradas que não são próprias agora vêm do diário da `develop`. Nenhuma se perde, porque o `planejar` já recusa quando falta aqui alguma que a `develop` tem.
- **`conferir`:** os três retornos mantêm a faixa cruzada, e há casos novos para os dois que estavam sem teste.
- **`rodarDrizzle`:** só deixou de devolver o código de saída, que ninguém lia.

**Teste de isolamento:** não se aplica, porque não há módulo nem acesso a dado novo. O equivalente é presente e efetivo: `juntar-migrations.int.test.ts` prova em Postgres que as migrations puladas passam a ser aplicadas depois do `juntar`. Rodei os quatro arquivos de teste de migration: 99 casos de unidade e 19 de processo e banco, todos verdes. O `migrations.ts conferir` também passou. Não apliquei as mutações declaradas.

**Correções exigidas na 1ª rodada:** nenhuma. Minha recomendação, declarar os limites de `ALTER COLUMN`, `DROP COLUMN` e `DROP TABLE`, foi atendida no cabeçalho de `tools/processo/migrations.ts`.

**Bloqueantes:** nenhum

**Recomendações:** nenhuma nova. A lista em `DROP INDEX`/`DROP FUNCTION` e a renumeração fora da reserva já estão no `TODO.md`, com dono.

## infra-guardian · 2ª rodada · APROVADO · 2027-01-01 15:15:28 · `tasks/prd-specs-em-paralelo/5_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: migration (só a ferramenta de geração e junção; packages/core/drizzle/ e o migrate.ts do deploy não mudam)
Rate limit: ok (não se aplica: nenhuma rota)
Fila e prioridade: ok (não se aplica: nenhum job)
Concorrência: protegida (cada comando grava só no próprio checkout; a faixa reservada separa as specs)
Índice e paginação: ok (não se aplica: nenhuma query de produto)
Degradação de IA: não se aplica
Migration: compatível (nenhuma migration nova ou alterada)
Métrica e alerta: ok (não se aplica: nenhum código no caminho quente)
Bloqueantes: nenhum
Recomendações: 1, abaixo
```

**Recomendação**

1. **O banco de desenvolvimento é o mesmo para todos os checkouts.** O `docs/guia-do-desenvolvedor.md:282-284` manda rodar `docker compose down --volumes` e avisa que isso apaga os volumes.
   - Falta dizer que o `compose.yaml` da raiz fixa `name: educa`. Com duas specs em paralelo, o comando apaga também o banco, a fila e o storage de desenvolvimento que a outra usa.
   - O mesmo vale para o `EDUCA_BANCO_NOVO=1` quando dois checkouts usam o mesmo número de ambiente de teste.
   - Basta uma frase: "confira antes se outro checkout está usando".

**O que conferi do diff desde a 1ª rodada**

- **Retirada dos `sort` em `tools/processo/migrations.ts`:** não abre caminho para migration pulada.
  - As entradas da `develop` agora saem do diário dela.
  - As próprias seguem a ordem do diário. Pela leitura do código, se a primeira não tiver sido gerada sobre um snapshot da `develop`, o `juntar` recusa antes de gravar.
- **`rodarDrizzle` sem o código de saída:** os usos do diff acompanham a mudança, e a falha do `drizzle-kit` continua aparecendo no texto da recusa.
- **Recomendações da 1ª rodada:**
  - O `DROP` com lista está declarado como limite no cabeçalho e registrado no `TODO.md`.
  - A reserva acima da `develop` está no `TODO.md`.
  - A orientação sobre o banco local entrou no guia.

**Testes que rodei, todos verdes**

- **Unidade:** `migrations.test.ts` e `diario-de-migrations.test.ts`, 99 casos.
- **Processo:** `migrations.int.test.ts`, 18 casos.
- **Integração com Postgres:** `juntar-migrations.int.test.ts`, 1 caso.
- **`migrations.ts conferir` neste checkout:** diário e reservas certos.

Não rodei os blocos de mutação novos.

## test-engineer · 2ª rodada · APROVADO · 2027-01-01 15:15:33 · `tasks/prd-specs-em-paralelo/5_task.md`

VEREDITO: APROVADO

Rodei os testes da tarefa e todos passam: 99 de unidade, 18 de processo e 1 com Postgres (RF9.5). O `--faltando` sai limpo. Não apliquei as mutações; conferi os blocos novos lendo o código e os testes. Não alterei nenhum arquivo.

**Cenários exigidos:** RF9.1 a RF9.10, guarda (alvo e contorno), parte A e parte E. Permissão e isolamento entre escolas não se aplicam, porque não há rota nem query de produto.

**Cobertos:** todos, com os casos citados pelo nome na tabela.

**Correções exigidas na 1ª rodada:**
1. **Ordenação: feita.** Os dois `sort` saíram, que era a alternativa aceita.
   - As próprias seguem a ordem do diário, e as demais vão como estão na `develop`.
   - Se a primeira própria estiver fora de ordem, o `prevId` dela não está na `develop` e o `juntar` recusa. O caso "a própria gerada sobre um snapshot que a develop não tem" prova essa recusa.
   - As duas linhas que mudaram têm bloco.
2. **Faixa cruzada: feita.** Há um caso sem reserva própria, com outras duas specs cruzadas. Há outro com a reserva alcançada pela `develop` e também cruzada, que exige os dois problemas na saída. Cada um tem o seu bloco, e cada bloco derruba o caso citado.
3. **Asserção que sempre passava: feita.** O teste agora afirma no disco que os dois `.sql` e os dois snapshots antigos não existem mais.
4. **Blocos que faltavam: feita.** Estão declarados:
   - RF9.5, com "tirar o ajuste do `when`" e "refazer só a última", no teste de banco;
   - RF9.8, com "aceitar qualquer declaração" e "comparar sem a tabela", em restrição e em gatilho;
   - a leitura do SQL: `RENAME CONSTRAINT`, `CREATE INDEX`, `CREATE FUNCTION` e as três formas de gatilho;
   - o `git fetch` do `juntar`.

As recomendações da 1ª rodada também foram aplicadas: o `toHaveLength` repetido, o comando inteiro na parte E, o `status` sem uso do `rodarDrizzle` e o bloco do `process.exitCode = 1` do driver.

**Bloqueantes:** nenhum

**Recomendações:**
- **Caso direto para a ordem** (`tools/processo/migrations.ts:287-289`): o comentário diz que, fora da ordem da geração, o `juntar` recusa. Um caso com as duas próprias invertidas no diário provaria isso diretamente; hoje a prova vem só do `prevId` inexistente.

## revisor-geral · 2ª rodada · APROVADO · 2027-01-02 02:24:34 · `tasks/prd-specs-em-paralelo/5_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. O diff desta rodada não traz divergência nova; as seis registradas no 5_task.md continuam na techspec.md §5.2, no cenarios.md, ou nos dois
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

Auditei o diff desde a 1ª rodada e o que ele afeta. Foi por leitura: não rodei os testes nem as mutações, só o `conferir` do carimbo.

**As minhas recomendações da 1ª rodada**
- **`DROP` com lista:** o limite foi declarado no cabeçalho de `tools/processo/migrations.ts`, e a correção está no `TODO.md` com dono.
- **`ALTER FUNCTION ... SET`:** o limite foi declarado no mesmo cabeçalho.
- **Renumeração fora da reserva:** está no `TODO.md`, com dono e com a saída proposta.
- **Asserção que sempre passava:** trocada pela conferência, no disco, de que os quatro arquivos antigos não existem mais.

**O que mudou no código**
- **Retirada dos dois `sort`:** não achei regressão. As próprias seguem a ordem do diário, e as demais entradas vêm do diário da `develop`. Isso também acerta o caso em que um merge entre linhas deixa as próprias antes das que chegaram.
- **`rodarDrizzle` sem o código de saída:** não perde informação, porque ninguém lia o `status`.
- **Instrução nova do guia sobre recriar o banco local:** confere com o `compose.yaml` e com `tools/testes/integracao.setup.ts`.

**Recomendações**
1. **O comentário promete mais do que o código garante.**
   - **Onde:** `tools/processo/migrations.ts:287-288`. Ele diz que, fora da ordem do diário, o `juntar` recusa.
   - **O que acontece:** a recusa só olha o `prevId` da primeira própria. Com três ou mais próprias, a primeira no lugar e as seguintes trocadas, o `juntar` segue e as encadeia na ordem errada. Isso só ocorre com o diário editado à mão.
   - **Correção:** escrever "se a primeira estiver fora dela", ou conferir o encadeamento de todas as próprias antes de juntar.
