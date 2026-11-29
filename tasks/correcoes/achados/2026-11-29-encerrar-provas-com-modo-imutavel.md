# Achados das revisões — `tasks/correcoes/2026-11-29-encerrar-provas-com-modo-imutavel.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-29 15:01:44 · `tasks/correcoes/2026-11-29-encerrar-provas-com-modo-imutavel.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A correção só muda o helper de teste `papelVencido`, que grava em `atividade_aplicada` e não toca em `Nota`. Todos com autor humano? Sim, por vacuidade: não há escrita em `Nota`. A aplicação semeada leva `aplicada_por = escola.professora.usuarioId`, então também tem autor humano.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. O artefato continua vindo de `criarAtividade`, a fixture que já era usada, e nenhum fluxo de aprovação foi contornado ou mudado.
Supervisão do tutor: ok. O tutor não é tocado.
Autonomia declarada e visível: sim. Nada nesta correção mexe nisso.
Bloqueantes: nenhum
Recomendações:
- A correção também protege a regra: o teste deixa de fabricar o papel por uma troca de `modo` por `UPDATE`, que o produto nunca faz, e o gatilho `atividade_aplicada_modo_imutavel` da 0071 continua como estava. A migration não mudou e a imutabilidade não foi afrouxada. Não pede nenhuma ação.
- O `INSERT` do `papelVencido` (`apps/worker/test/encerrar-provas.int.test.ts:709-716`) repete quase inteiro o SQL do bloco dos índices (linhas 1007-1021). Uma fixture comum, `semearAplicada({ modo, versoes, ... })`, evitaria que os dois se afastem se a 0071 ou uma migration futura acrescentar coluna obrigatória. Isso é organização e não bloqueia.

A tarefa auditada é `tasks/correcoes/2026-11-29-encerrar-provas-com-modo-imutavel.md`. Não rodei a suíte. Os "42 de 42 verdes" vêm do relato da tarefa, e conferir isso é trabalho do `test-engineer`.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-29 15:01:47 · `tasks/correcoes/2026-11-29-encerrar-provas-com-modo-imutavel.md`

VEREDITO: APROVADO

Tabelas verificadas: `atividade_aplicada`. Esta correção não cria tabela nem migration. O INSERT novo do `papelVencido` grava `escola_id` e `ano_letivo_id` da própria escola do caso (`escola.escolaId`, `escola.anoLetivoId`), com a turma e a professora dela. O id continua sendo o UUID do banco (`returning id`, apagado por `$1::uuid[]`).

Queries verificadas: o INSERT do `papelVencido` em `apps/worker/test/encerrar-provas.int.test.ts:710-714` e o `apagar` da linha 718. Os dois são SQL de semeadura no teste. Nenhum arquivo de `apps/*/src` ou de `packages/*/src` mudou. Por isso o escopo dos repositories (`ProvasVencidasRepository`, `EncerramentoDaProvaRepository`) continua como estava, e não há endpoint novo, `escolaId` vindo do cliente, consulta da camada rede nem `@Unscoped()` para avaliar. O gatilho `atividade_aplicada_modo_imutavel` da 0071 continua intacto.

Teste de isolamento: presente e efetivo. O bloco `os repositórios da rotina só alcançam a escola e o ano do contexto` não mudou e não depende do `papelVencido`. Os quatro casos do papel voltam a semear dentro da escola do próprio caso, `c` ou `a`, e não tocam a escola `b`. A correção também fecha o vazamento entre casos que derrubava o EXPLAIN: as provas online que ficavam abertas na escola `a` quando o caso falhava antes do `apagar`.

Bloqueantes: nenhum.

Recomendações:
- `apps/worker/test/encerrar-provas.int.test.ts:710-714`: o mesmo INSERT de `atividade_aplicada` agora aparece em três lugares, aqui e nas linhas 1010 e 1018. Um helper de semeadura do teste, com o modo como parâmetro, evitaria que o próximo gatilho ou a próxima coluna obrigatória quebrasse cada cópia separadamente.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-29 15:02:15 · `tasks/correcoes/2026-11-29-encerrar-provas-com-modo-imutavel.md`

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

A correção mexe só no helper `papelVencido` de `apps/worker/test/encerrar-provas.int.test.ts` (linhas 704 a 717). Nenhum arquivo de `apps/*/src` ou `packages/*/src` mudou. O gatilho `atividade_aplicada_modo_imutavel` e a 0071 seguem como estavam.

Conferi o novo `INSERT` contra os checks da 0070, e ele passa em todos:
- `papel_avaliativa_com_janela`: `avaliativa = true` e `abre_em` não nulo.
- `papel_sem_duracao`: `duracao_min` é nulo.
- `versoes_do_modo`: `versoes = 1` com `papel_foto`.
- `versoes_embaralham`: com `versoes = 1`, o check não pede embaralhamento.

A semântica dos quatro casos continua a mesma. O helper antigo chamava `provaVencida` com `[]`, ou seja, sem tentativa de aluno, e o novo também não cria nenhuma. A janela continua terminando `fechouHaMin` minutos atrás.

Não sobrou nenhum outro `UPDATE` de `modo` ou `versoes` em teste fora de `packages/core/src/db/schema/prova-no-papel.int.test.ts`, e lá a recusa é justamente o que se testa.

Eu não rodei o arquivo. Os ambientes de teste 1 e 3 estavam ocupados por outros andares, e subir o compose 2 só para isto não valia o custo. O 42 de 42 verdes é o que o implementador relatou, e a esteira confirma.

Recomendações:
- Em `apps/worker/test/encerrar-provas.int.test.ts`, os quatro casos do bloco do papel e o bloco dos índices chamam `apagar(...)` só no fim do `it`, fora de `finally` e de `afterEach`. Foi por isso que uma falha no meio deixou linhas na tabela e derrubou também o EXPLAIN (linha 1056). Registrar os ids criados num `afterEach` evita que a falha de um caso vire falha em outro. Isso é anterior a esta correção.
- O `INSERT` direto do papel agora aparece duas vezes no arquivo: aqui e no bloco dos índices, por volta das linhas 1007 a 1018. Um helper `semearAplicacao(escola, { modo, versoes, janela })` deixaria o fixture num lugar só, e a próxima restrição da tabela seria ajustada uma vez.

## test-engineer · 1ª rodada · APROVADO · 2026-11-29 15:02:52 · `tasks/correcoes/2026-11-29-encerrar-provas-com-modo-imutavel.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- Caminho feliz: os quatro casos do bloco `a prova no papel não é da rotina` voltam a semear um papel vencido válido. Cada um prova que a rotina deixa o papel de fora:
  - `escolasComProvaVencida` não lista a escola só pelo papel;
  - `vencidasDaEscola` e o job, com mais papéis que o lote;
  - o medidor `prova.aberta_alem_do_fim`;
  - `encerrarPeloLimite`, que dá `nao_aplicavel`.
- Borda 1: o papel com a janela mais antiga que a da online não ocupa as vagas do lote.
- Borda 2: a escola com papel e online vencidos entra na rotina pela online. A online encerra e o papel fica aberto.
- Borda 3 (consequência): o EXPLAIN volta a ver a tabela sem as linhas que os casos deixavam para trás.
- Permissão e isolamento: a correção não mexe nisso. Os blocos de escopo do arquivo não mudaram.
- O gatilho `atividade_aplicada_modo_imutavel` não foi afrouxado. Só o teste mudou.

**Cobertos:**
- Rodei `npx vitest run --project integracao apps/worker/test/encerrar-provas.int.test.ts`: 42 de 42 verdes.
- O novo `papelVencido` (`apps/worker/test/encerrar-provas.int.test.ts:708-717`) grava a linha com todas as condições que o repository filtra, menos o modo:
  - `avaliativa = true`;
  - `estado = 'aberta'`;
  - `fecha_em` no passado;
  - ano em curso da escola.
- Conferi isso contra `packages/core/src/atividade/provas-vencidas.repository.ts:38-46` e `:76-84`. Por isso o teste continua falhando se o filtro `eq(atividadeAplicada.modo, 'online_objetiva')` sair:
  - o papel entraria na lista global e no lote do caso 2;
  - o medidor contaria 2;
  - `encerrarPeloLimite` encerraria o papel em vez de dar `nao_aplicavel`.
- A troca do caminho por rota mais UPDATE por um INSERT direto não deixou o filtro de modo redundante. Nenhuma outra condição da consulta depende de coluna que só a rota preenchia, como `duracao_min`. O helper antigo também zerava `duracao_min`, então a linha semeada é a mesma de antes, agora válida pelo gatilho.
- O caso 2 continua com a ordem de janela que importa: os papéis fecharam há 60, 50 e 40 min, a online há 10.
- A asserção é sobre o resultado (estado, ids devolvidos, valor do medidor, desfecho), não sobre o código ter rodado.
- Não há `.skip` nem mock.
- Nenhum outro teste converte o modo por UPDATE. Os únicos UPDATEs de `modo` e `versoes` estão em `packages/core/src/db/schema/prova-no-papel.int.test.ts:317-326`, que são os testes do próprio gatilho.
- A linha `**Sem mutação:**` está certa: nenhum arquivo de `apps/*/src` nem de `packages/*/src` mudou.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `apps/worker/test/encerrar-provas.int.test.ts:720-780`, o `apagar` roda no fim de cada caso, sem `try/finally` nem `afterEach`. Essa foi a causa da falha em cascata no EXPLAIN (`:1059` e `:1064`, com limite de 1 linha removida no filtro): qualquer falha futura no meio de um desses casos deixa a online vencida na tabela e derruba o EXPLAIN pelo motivo errado. A sugestão é juntar os ids num array do bloco e apagar num `afterEach`.
2. O EXPLAIN aceita no máximo 1 linha removida no filtro e por isso depende de os outros blocos do arquivo limparem o que criam. Vale um comentário no caso dizendo isso, para quem ler o próximo vermelho não procurar o defeito no índice.
3. A frase "Rodado isolado: 42 de 42 verdes" no documento da correção confere com a minha rodada.

Arquivos:
- `apps/worker/test/encerrar-provas.int.test.ts`
- `tasks/correcoes/2026-11-29-encerrar-provas-com-modo-imutavel.md`
- `packages/core/src/atividade/provas-vencidas.repository.ts`
- `packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql`
