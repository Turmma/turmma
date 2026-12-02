# Achados das revisões — `tasks/correcoes/2026-12-02-entrega-escrita-na-recorrecao.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-02 03:26:30 · `tasks/correcoes/2026-12-02-entrega-escrita-na-recorrecao.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova nem migration. A tarefa só altera o arquivo de teste.
Queries verificadas: a escrita que a guarda passa a aceitar, `recalcularLote` em `packages/core/src/atividade/correcao-de-objetiva.repository.ts:238-249`.
- O `update(entrega)` filtra por `#escopoDoLote()` (linha 61). Ele monta `escolaId` com `requireEscolaId()`, `anoLetivoId` com `requireAnoEmCurso()` e fixa `tipo = 'lote_de_correcao'`. Também filtra pelo id, pela aplicação e por `estado = 'pendente'`.
- O `update(correcao)` filtra por `escolaId` e `anoLetivoId`, tirados do contexto, além de `entregaId` e `alunoId`.
- Nenhum endpoint recebe `escolaId` do cliente.
Teste de isolamento: presente e efetivo. Esta correção não precisa de teste de isolamento novo, porque não cria repository, endpoint nem tabela. A guarda que mudou continua efetiva:
- `toEqual([doNucleo])` só aceita esse arquivo exato. Uma escrita na entrega vinda de outro arquivo do `core`, do worker ou do despachante continua reprovando.
- A checagem do `.set`, `toEqual(['gabarito: [...gabarito]'])`, reprova se surgir um segundo `update(entrega)`, um campo a mais (`estado`, `decididaPor`) ou um `.set` com variável. A mutação declarada na tarefa quebraria esse teste.
Bloqueantes: nenhum
Recomendações:
- A guarda acha a escrita pelo texto literal `.update(entrega)`. Uma escrita feita por alias (`update(schema.entrega)`, `const e = entrega`) ou por `sql` cru não seria pega. Esse limite já existia antes desta correção. Vale registrar na retro e trocar por uma checagem que reconheça qualquer referência à tabela.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-02 03:26:35 · `tasks/correcoes/2026-12-02-entrega-escrita-na-recorrecao.md`

VEREDITO: APROVADO

A mudança só mexe num teste. Não lê, grava, loga, exporta nem envia dado de pessoa.

Campos pessoais tocados: nenhum. O teste novo confere que, no repository do `core`, a única escrita em `entrega` grava só `gabarito`, que é a chave de respostas da atividade e não é dado de aluno. A escrita de produção que ele protege, `packages/core/src/atividade/correcao-de-objetiva.repository.ts:238-243`, filtra pelo escopo do lote, pelo id da entrega, pela aplicação e por `estado = 'pendente'`, e não toca `estado`, `decidida_por` nem `decidida_em`.

Fora da tabela de dados do docs/lgpd.md: nada. Não há campo novo nem migration.

Autorização por objeto: ok. Não há rota nova. A guarda que só deixa a rota de decidir chegar ao `decidir` continua fechada (`apps/api/src/entrega/entrega.int.test.ts:363-366`). A lista de quem escreve na entrega ganhou exatamente um arquivo, comparado por igualdade e não por prefixo de pasta, então qualquer outro arquivo do `core`, do worker ou do despachante que passe a escrever continua reprovando.

Logs: limpos. A mudança não acrescenta log, e o repository do `core` não tem `logger` nem `console`.

Auditoria: presente onde a regra exige. A mudança não cria aprovação, alteração de nota, exportação nem leitura por coordenação ou rede. A decisão sobre a entrega continua só pela rota de decidir, e o teste agora barra o repository do `core` se ele passar a escrever `estado` ou a decisão. A mutação declarada na tarefa (`estado: 'aprovada'` no `.set`) quebra o teste.

Envio externo: nenhum.

Seed/fixture: sintético. Nenhuma fixture nova; o caso só lê os arquivos-fonte do repositório.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/entrega/entrega.int.test.ts:375` acha as escritas procurando o texto literal `.update(entrega)`. Um alias da tabela (`const e = entrega; .update(e)`), um espaço a mais ou um `sql\`update entrega ...\`` escaparia da busca, tanto aqui quanto na guarda geral da linha 370. A falha é anterior a esta tarefa, e quem fecha esse buraco é a guarda `guardas/tabela-so-no-repository`. Fica registrado para a retro: se um dia a guarda for reescrita, vale procurar o nome da tabela e não a chamada literal.

Arquivos lidos:
- tasks/correcoes/2026-12-02-entrega-escrita-na-recorrecao.md
- apps/api/src/entrega/entrega.int.test.ts
- packages/core/src/atividade/correcao-de-objetiva.repository.ts

## infra-guardian · 1ª rodada · APROVADO · 2026-12-02 03:26:50 · `tasks/correcoes/2026-12-02-entrega-escrita-na-recorrecao.md`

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
Recomendações:
- Em `apps/api/src/entrega/entrega.int.test.ts:367`, o comentário diz que ninguém escreve na entrega "por SQL ou pelo drizzle", mas a guarda só procura `.update(entrega)`. Um `` sql`update entrega ...` `` ou um `db.execute` fora das pastas permitidas passaria sem ser pego. O problema já existia antes desta tarefa. Vale incluir um segundo padrão na mesma lista fechada (por exemplo `/update\s+"?entrega"?\b/iu` no texto já sem comentários).
- A cláusula nova confere a primeira expressão `.set({...})` logo depois de `.update(entrega)`. Se alguém trocar a sintaxe (por exemplo `.set(Object.assign(...))`), o teste reprova, e isso protege a regra. Mas a mensagem de falha não explica o motivo. Uma frase no `expect` ajudaria quem a encontrar na esteira.

Rodei o teste alterado com `npx vitest run --project integracao ... -t "só a rota de decidir"`, e ele passou (1 passou, 16 pulados). Não rodei a mutação declarada. Pela leitura da regex, o `.set` com `estado: 'aprovada'` a mais ou um `.set(variavel)` mudam o valor capturado e reprovam. A mudança é só no teste: nenhum código de produção nem migration mudou. O `recalcularLote` em `packages/core/src/atividade/correcao-de-objetiva.repository.ts:235` grava só o `gabarito`, e só em lote ainda `pendente`, porque o `where` repete o estado. Não o reauditei aqui porque veio da tarefa 4.0.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-02 03:26:55 · `tasks/correcoes/2026-12-02-entrega-escrita-na-recorrecao.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A tarefa só mexe em um arquivo de teste, e o código que ela passa a permitir (`recalcularLote` em `packages/core/src/atividade/correcao-de-objetiva.repository.ts:235-251`) não grava em `Nota`. Todos com autor humano? sim (nada novo)

Decisão autônoma sobre aluno: ausente. Na entrega, o `recalcularLote` grava só `gabarito` e só em lote `pendente` (`correcao-de-objetiva.repository.ts:240-241`, o `where` repete `estado = 'pendente'`). Não mexe em `estado`, `decidida_por` nem `decidida_em`. O lote recorrigido continua pendente e depende da aprovação humana pela rota de decidir.

Aprovação registrada: ok. A guarda está mais forte que antes:
- A exceção nova vale para um arquivo exato (`toEqual([doNucleo])`), não para uma pasta. Outro arquivo do `core`, do worker ou do despachante que faça `.update(entrega)` continua reprovando.
- A guarda exige que esse arquivo escreva na entrega uma vez só, com o `.set` literal `gabarito: [...gabarito]` (`entrega.int.test.ts:373-375`). Um campo a mais (`estado`, `decididaPor`), um `.set` com variável ou um segundo `update` dão `undefined` ou um item a mais, e o teste falha. A mutação declarada no arquivo da tarefa reprova pelo mesmo motivo.
- O recálculo também zera `destaqueAbertoEm` e `destaqueAbertoPor` (`:247`). Isso preserva a D56: a abertura registrada pela professora foi da correção antiga, não da nova.

Supervisão do tutor: ok (não tocada)

Autonomia declarada e visível: sim (não tocada)

Conferi rodando: `npx vitest run --project integracao apps/api/src/entrega/entrega.int.test.ts -t "só a rota de decidir"` passou (1 passou, 16 pulados).

Bloqueantes: nenhum

Recomendações:
- O teste só procura `.update(entrega)`. Já era assim antes desta tarefa, mas ficam três brechas sem guarda:
  - um `.insert(entrega).values({ estado: 'aprovada', ... })`, por exemplo em `createLote` (`correcao-de-objetiva.repository.ts:219`), que hoje não passa `estado` e nasce pendente pelo default;
  - uma escrita por `sql` cru;
  - uma importação da tabela com outro nome (`import { entrega as lote }`).

  Em uma tarefa futura, vale ampliar o padrão para `insert`, para `sql` com `update entrega` e para alias, ou provar no banco que o lote nasce `pendente` sem autor de decisão.
- O comentário em `entrega.int.test.ts:368` fala do "encerramento" e do worker, mas quem chama é `packages/core/src/atividade/encerramento.ts:136`. Citar esse arquivo no comentário ajuda quem chegar depois a achar o caminho.

## test-engineer · 1ª rodada · APROVADO · 2026-12-02 03:27:01 · `tasks/correcoes/2026-12-02-entrega-escrita-na-recorrecao.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- Caminho feliz: o único arquivo fora de `apps/api/src/entrega/` e `apps/api/src/atividade/` que escreve na entrega é o repository do `core`. Ele faz uma escrita só, e ela grava só o gabarito.
- Borda 1: um segundo arquivo do `core`, do worker ou do despachante passa a escrever na entrega. A guarda tem que reprovar, e não liberar a pasta inteira por prefixo.
- Borda 2: o repository do `core` ganha um segundo `.update(entrega)`, ou o `.set` ganha um campo a mais (`estado`, `decididaPor`, `decididaEm`), ou passa a receber uma variável. A guarda tem que reprovar.
- Permissão: nenhum job, rotina ou execução chega a `decidir`. Isso já está nas linhas 365-366 e no caso "sem a sessão de uma pessoa no contexto", que a correção não mexeu.
- Isolamento e concorrência: não se aplicam. A guarda só lê o código, não toca dado de escola e não roda nada em paralelo.

**Cobertos:**
- `apps/api/src/entrega/entrega.int.test.ts:372` exige a lista exata `[doNucleo]` com `toEqual`. Outro arquivo continua reprovando.
- `entrega.int.test.ts:374-375` separa o texto em cada `.update(entrega)`, já sem comentários, e exige exatamente `['gabarito: [...gabarito]']`. Isso reprova os três jeitos de burlar: um segundo update (vira dois itens), um campo a mais (o conteúdo capturado muda) e um `.set` com variável ou com chaves aninhadas (o padrão não casa e devolve `undefined`).
- O bloco de mutação (`estado: 'aprovada'` no `.set` de `packages/core/src/atividade/correcao-de-objetiva.repository.ts:240`) fica vermelho pelo motivo certo: a asserção da linha 375 compara o texto do arquivo, sem depender de compilar ou carregar o módulo. O `git diff` só altera o arquivo de teste, então "0 linhas" no `--faltando` está correto.
- O teste citado em "Teste que reproduz" existe com esse nome, e rodei isolado: verde, 1 caso passou.
- Não há `.skip`, mock nem provedor de IA. A guarda lê o código direto do disco.

**Bloqueantes:** nenhum.

**Recomendações:**
1. O comentário em `entrega.int.test.ts:367` diz "por SQL ou pelo drizzle", mas a guarda só procura `.update(entrega)` escrito exatamente assim. Ela não pega `update entrega` dentro de `sql\`...\``, `.update( entrega )` com espaço nem a tabela importada com outro nome. É um furo que já existia antes desta correção. Vale ampliar o padrão ou corrigir o comentário.
2. A guarda não olha `.insert(entrega)`. O mesmo repository do `core` cria o lote em `correcao-de-objetiva.repository.ts:219-220` sem passar `estado`, ou seja, contando com o padrão `pendente` do banco. Um `estado: 'aprovada'` acrescentado nesse `values` passaria pela guarda. Também é anterior a esta correção, e fica registrado para a validação e a retro.
3. A guarda prova que o `.set` grava só o gabarito, mas não prova que o `where` continua restrito ao lote `pendente` (`eq(entrega.estado, 'pendente')`, linha 241). Se esse filtro sair, um lote já aprovado pode ter o gabarito reescrito. Vale confirmar que algum teste da 4.0 cobre esse filtro (recalcular um lote aprovado e conferir que nada muda), e criar o teste se não houver.

## test-engineer · 2ª rodada · APROVADO · 2026-12-02 03:38:05 · `tasks/correcoes/2026-12-02-entrega-escrita-na-recorrecao.md`

VEREDITO: APROVADO

**Cenários exigidos:** Fiz só a auditoria da rodada nova, como manda o processo: o diff entre as árvores `fed631a2` e `c14aad70`, e a única correção da 1ª rodada, que não tinha bloqueante. Os cenários desta correção não mudaram desde a 1ª rodada:
- Só o repository dela e o do lote escrevem `aprovada` na entrega.
- Fora das pastas `entrega/` e `atividade/` da API, só o repository do `core` escreve.
- Esse repository grava na entrega uma vez só, e só o gabarito, nunca o estado nem a decisão.

**Cobertos:** Os mesmos da 1ª rodada, todos no teste da guarda em `apps/api/src/entrega/entrega.int.test.ts` (linhas 364 a 376).
- **O que mudou no teste:** dois comentários foram reescritos e a última asserção ganhou uma mensagem de falha. Os padrões procurados, a lista de quem pode escrever e o valor esperado (`['gabarito: [...gabarito]']`) continuam iguais.
- **Mutação:** a do documento (`.set({ gabarito: [...gabarito], estado: 'aprovada' })`) ainda faz a mesma asserção falhar, agora com a mensagem nova. Não entrou cláusula nova, então não precisa de bloco de mutação novo.
- **O que o comentário novo diz da guarda:** ele admite que ela só acha o texto `.update(entrega)`, e não vê SQL cru, a tabela com outro nome nem `insert`. Isso confere com o código.
- **Restante do diff:** é só texto no `TODO.md`, as tabelas de "Recomendações sem aplicar" e "Revisões" no documento da correção, e o índice dos achados.

**Não consegui rodar o teste:** `npx vitest run src/entrega/entrega.int.test.ts` falhou antes de executar qualquer caso, com `Failed to resolve entry for package "@educa/core"`, porque o pacote não está compilado nesta árvore. Não compilei, porque isso gravaria arquivos na árvore que os outros revisores estão lendo. Para esta rodada, o diff do teste é só comentário e a mensagem de falha da asserção, e a mutação já tinha sido provada pelo portão. O teste deve ser rodado de novo depois de compilar `@educa/core`.

**Bloqueantes:** nenhum.

**Recomendações:**
- O limite da guarda continua registrado no `TODO.md` e no documento da correção: ela não acha alias da tabela, `.update( entrega )` com espaço, `sql` cru, `db.execute` nem `.insert(entrega)` com `estado: 'aprovada'`. Cada padrão novo entra como cláusula nova de guarda, com mutação própria, na retro ou na validação.
- A recusa da recomendação sobre o filtro `estado = 'pendente'` do `recalcularLote` está justificada pelo caso que o documento cita em `apps/api/src/atividade/correcao/recorrecao.int.test.ts`. Não reabri esse ponto.
