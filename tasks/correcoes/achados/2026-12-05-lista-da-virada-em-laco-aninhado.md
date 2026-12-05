# Achados das revisões — `tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 03:55:23 · `tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A alteração só lê dados de `credencial_matricula`, `lista_nome`, `usuario` e `vinculo`, e não grava nada em `Nota`. Todos com autor humano? Sim, porque nenhum caminho é criado nem mudado.

Decisão autônoma sobre aluno: ausente. `daVirada` só lista quais alunos da planilha ainda não têm linha `aprovado` no ano de destino, para a prévia e para o job da importação de alunos. A planilha é carregada por uma pessoa e não há IA envolvida. O `aprovado` de `lista_nome` quer dizer que a lista de nomes foi aprovada (D4). Não é aprovação nem reprovação escolar do aluno. O resultado continua o mesmo linha a linha, e o teste do recorte prova isso (verde antes e depois).

Aprovação registrada: ok. A tarefa não tem saída de IA.

Supervisão do tutor: ok. A tarefa não toca o tutor.

Autonomia declarada e visível: sim. A tarefa não muda nenhum agente nem a governança.

Bloqueantes: nenhum.

O que conferi:
- **Notas e trajetória do aluno (itens 1, 2 e 2a):** a reescrita de `packages/core/src/estrutura/lista.repository.ts` (`daVirada`) troca uma junção com `not exists` por quatro leituras de uma tabela cada. Não aparece nada de nota, correção, discursiva ou redação.
- **Vigilância (itens 7 e 8):** nenhuma das quatro leituras traz campo de comportamento, de emoção ou de navegação. Elas trazem só ids, matrícula, `desativado` e se há vínculo aberto, e não leem nome. Também não há métrica nem indicador de professor.
- **Testes:** o teste novo em `apps/worker/test/transferencia-pela-planilha.int.test.ts` usa só dado sintético.
- **Comentários:** `packages/core/src/importacao/importacao.repository.ts` e `packages/core/src/importacao/tipos/alunos.ts` só mudaram nos comentários sobre o número de consultas.
- **`docs/regulacao.md`:** a tarefa não pede atualização dele, porque não muda nada do que ele trata.

Recomendações: nenhuma da regra 70. O aviso no próprio comentário de `daVirada` está certo: as quatro leituras podem ver o banco em momentos diferentes, e por isso o caminho de escrita precisa conferir de novo depois das travas. A revisão disso cabe ao `infra-guardian` e ao `tenancy-guardian`, não a esta auditoria.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 03:55:30 · `tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. `ListaRepository.daVirada` continua devolvendo os mesmos quatro campos de antes (`usuarioId`, `matricula`, `desativado`, `comVinculo`, interface `AlunoDaVirada` em `packages/core/src/estrutura/lista.repository.ts:46`). As quatro leituras novas pegam só id, matrícula e o booleano de desativado. Nenhuma lê nome.

Fora da tabela de dados do docs/lgpd.md: nada. Não há migration nem coluna nova.

Autorização por objeto: ok.
- Cada uma das quatro leituras (`lista.repository.ts:213-235`) filtra pelo `escola_id` do contexto (`requireEscolaId()`), e nenhuma o recebe por parâmetro.
- O `anoLetivoId` continua vindo do `anoDeDestino` já conferido pelo motor. O comentário do método diz que ele nunca pode vir do cliente.
- Os testes cobrem a regra:
  - o caso novo exige `"escola_id" = $n`, com o id da escola nos valores, em toda consulta capturada (`apps/worker/test/transferencia-pela-planilha.int.test.ts:311-312`);
  - o caso do recorte prova que a mesma matrícula em outra escola não volta (`transferencia-pela-planilha.int.test.ts:346`).
- Quando nenhuma credencial fica sem linha, a lista de ids chega vazia. O `inArray` do drizzle-orm 0.45.2 transforma isso em `false`, sem erro e sem ampliar o resultado.

Logs: limpos. O `logger` do drizzle no teste só guarda as consultas num array local, para o `EXPLAIN`. Nada vai para a saída nem para serviço externo.

Auditoria: não se aplica. É uma leitura interna da importação feita pela coordenação, sem mudança no caminho de auditoria, que já existe.

Envio externo: nenhum.

Seed/fixture: sintético.
- Os nomes são fictícios ("Aluno Desativado", "Pessoa Que Não É Aluno").
- As matrículas usam prefixo aleatório.
- Os e-mails, só de conta de não aluno, ficam no domínio `@escola.invalid`.
- O lote de 500 roda numa transação desfeita com `rollback`.

Bloqueantes: nenhum.

Recomendações:
- A leitura `aprovadosNoAno` (`lista.repository.ts:217-220`) traz o `usuario_id` de todos os aprovados do ano de destino, não só dos citados na planilha. São só ids e só da escola, e isso segue o padrão da `paraReimportar` que o próprio `privacy-guardian` aceitou ("só ids na leitura larga"). Se o ano planejado crescer muito, vale avaliar filtrar pelos `usuarioId` das credenciais já lidas, que dá o mesmo resultado e lê menos.
- A seção "Recomendações sem aplicar" de `tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md` está vazia. Preencha com "nenhuma" ou retire a seção, para a retro não ler como esquecimento.

Pergunta de fechamento: esta correção não muda o que o sistema guarda sobre o aluno nem para onde isso vai. O arquivo do titular e a lista de compartilhamento continuam respondendo como antes.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-05 03:55:32 · `tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md`

VEREDITO: APROVADO

Tabelas verificadas: `credencial_matricula`, `lista_nome`, `usuario`, `vinculo`. Nenhuma tabela, coluna ou migration nova. As quatro já têm `escola_id`, e `lista_nome` e `vinculo` também têm `ano_letivo_id`.

Queries verificadas: as quatro leituras de `ListaRepository.daVirada` (`packages/core/src/estrutura/lista.repository.ts`, cerca das linhas 210 a 238).
- Cada uma filtra pelo `escola_id` que vem de `requireEscolaId()`, ou seja, do contexto autenticado, e não de argumento.
- As leituras de `lista_nome` e de `vinculo` também filtram pelo `anoLetivoId`. Esse id é o `anoDeDestino` que o motor já conferiu, e o fluxo de chamada não mudou. Mesmo que viesse um id de ano de outra escola, o filtro de `escola_id` impede o cruzamento.
- Com `ids` vazio, o `inArray` do drizzle 0.45.2 vira `false`: a consulta não falha e não perde o escopo.
- Nenhuma das leituras traz nome.
- `alunosDaVirada` (`packages/core/src/importacao/importacao.repository.ts:365`) continua chamando `requireEscolaId()`. Só o comentário mudou.
- Nenhum endpoint novo, nenhum `escolaId` vindo do cliente e nenhum `@Unscoped()`.

Teste de isolamento: presente e efetivo.
- O teste "os alunos da virada se leem em proporção…" (`apps/worker/test/transferencia-pela-planilha.int.test.ts`) exige que toda consulta registrada pelo logger tenha `"escola_id" = $n` no texto e o `escolaId` do contexto entre os valores. Sem o filtro de escola em qualquer uma das quatro leituras, esse teste quebra. Isso cobre o caso em que a remoção de um único filtro não muda o resultado, porque as leituras se cobrem.
- O teste "a leitura da virada traz quem a matrícula acha…" coloca a mesma matrícula numa outra escola e fixa o resultado esperado, linha a linha.

Bloqueantes: nenhum.

Recomendações:
- Quando `semLinha` sai vazio, `daVirada` ainda faz duas idas ao banco com `false`. Um retorno antecipado (`if (ids.length === 0) return []`) evita isso.
- A leitura de `lista_nome` traz o `usuario_id` de todos os aprovados do ano de destino, não só dos citados na planilha. O escopo está certo, mas o volume cresce com o tamanho da escola. Vale registrar isso no comentário, junto do teto de 3.000 linhas, como já está feito para a `paraReimportar`.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 03:55:55 · `tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md`

VEREDITO: APROVADO
Caminho quente tocado: fila (o passo 3 do job `estrutura.gravar-planilha`) e a prévia da importação na API. O caminho de sala, prova, tutor e login não foi tocado.
Rate limit: ok (não muda nesta correção)
Fila e prioridade: ok (os prazos não mudam: 2 s na API, `lock_timeout` de 1 s e `statement_timeout` de 1,5 s no passo 3)
Concorrência: protegida. As quatro leituras de `daVirada` deixam de ver o banco num único instante, mas o `lock` do tipo alunos (`packages/core/src/importacao/tipos/alunos.ts:603-624`) trava os usuários que voltam e as turmas. O `planejar` relê depois das travas. Se uma linha `aprovado` entrar no planejado nesse intervalo, o único `lista_nome_matricula_no_ano_unica` a pega, ela vira `SQLSTATE_UNICO_VIOLADO` e a importação sai `desatualizada`. O comentário em `lista.repository.ts:205-206` registra que o método não pode ser reaproveitado na escrita sem essa nova conferência.
Índice e paginação: ok. Cada leitura tem um índice que começa pelo escopo:
- `credencial_matricula`: `credencial_matricula_matricula_unica (escola_id, matricula)`
- `lista_nome`: `lista_nome_turma_idx (escola_id, ano_letivo_id, …)`
- `usuario`: chave primária com `escola_id`
- `vinculo`: `vinculo_usuario_idx (escola_id, ano_letivo_id, usuario_id, estado)`

O tamanho fica limitado pelo teto de 3.000 linhas da planilha e pelo tamanho da escola. O teste soma as linhas tocadas com `EXPLAIN ANALYZE`, com a escola fora da estatística, e confere o `escola_id` em cada consulta.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok. O passo 3 continua medido por `aoMedirOPasso3` e a correção não cria alerta.
Bloqueantes: nenhum
Recomendações:
- `packages/core/src/estrutura/lista.repository.ts:216`: quando `semLinha` sai vazio (a planilha inteira já gravada no planejado), retornar `[]` antes das leituras de `usuario` e `vinculo`. O drizzle 0.45.2 troca `inArray(…, [])` por `false`, então o resultado já está certo, mas hoje são duas idas ao banco sem efeito. Isso também evita depender desse comportamento da biblioteca.
- `packages/core/src/estrutura/lista.repository.ts:211-213`: a leitura da `lista_nome` traz todos os aprovados do ano de destino, só o `usuario_id`. No tamanho de uma escola está bem. Se aparecer escola de rede com dezenas de milhares de alunos, vale prender a leitura aos `usuario_id` das credenciais, como já está registrado na tarefa.
- `apps/worker/test/transferencia-pela-planilha.int.test.ts:299`: o `analyze` roda no banco compartilhado dos testes, e o `rollback` não desfaz o `reltuples` que ele grava. Esse item já está aberto no `TODO.md` (infra-guardian, 1ª) e continua valendo para este caso também.
- Não rodei os testes: a suíte não carregou porque o `@educa/core` não está compilado nesta árvore, e não compilei para não gerar artefatos. O "102 de 102" e o vermelho de antes vêm do relato da tarefa (`tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md`) e precisam ser confirmados na esteira.

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 03:56:24 · `tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** quem a matrícula acha e não tem linha aprovada no ano planejado aparece na virada, com o estado de desativado e o vínculo aberto do ano.
- **Desempenho (regra 80):** com a escola ainda fora da estatística do banco e metade da planilha já gravada no planejado, a leitura cresce em proporção ao número de alunos, e não ao quadrado.
- **Recorte da virada:**
  - quem já tem linha no planejado não volta;
  - o vínculo aberto, o encerrado e o de outro papel;
  - o aluno desativado;
  - o usuário que não é aluno;
  - o aluno da escola que não está na planilha.
- **Matrícula repetida em escolas diferentes:** a mesma matrícula aprovada noutra escola não aparece.
- **Isolamento:** toda leitura leva o `escola_id` do contexto; no contexto da escola A, as matrículas da escola B não devolvem nada.
- **Planilha cujas matrículas não acham ninguém:** a lista de ids fica vazia e nenhuma consulta pode quebrar.
- **Concorrência:** a reescrita troca uma consulta por quatro leituras, e o passo (3) do job precisa ler de novo depois das travas.

**Cobertos:**
- **Desempenho e isolamento por texto**, em `apps/worker/test/transferencia-pela-planilha.int.test.ts:520`, no caso `os alunos da virada se leem em proporção ao número deles, com a escola ainda fora da estatística do banco, e cada consulta presa à escola`:
  - o `analyze` roda antes de os 500 alunos entrarem, e 250 deles já estão no planejado;
  - cada instrução passa por `EXPLAIN ANALYZE`, e a soma das linhas tocadas precisa ficar abaixo de `quantos * 20`, sem medir tempo, então não depende de a máquina estar folgada;
  - toda instrução precisa ter `"escola_id" = $n` no texto e o id da escola entre os valores.
  - O documento registra o vermelho de antes (`501258 < 10000`).
- **Recorte e matrícula repetida**, em `apps/worker/test/transferencia-pela-planilha.int.test.ts:557`, no caso `a leitura da virada traz quem a matrícula acha…`: a comparação é com `toEqual` sobre o resultado inteiro, campo a campo, e cobre todos os itens do recorte, inclusive a mesma matrícula noutra escola.
- **Isolamento entre duas escolas e lista de ids vazia:** já cobertos em `apps/worker/test/desligamento-pela-planilha.int.test.ts:857-881`. O contexto da A com as matrículas da B devolve `[]`, e esse é também o caminho com a lista de ids vazia. Na drizzle-orm 0.45.2, um `inArray` com lista vazia vira `false`, e o teste passa.
- **Concorrência:** os testes `[P]` que já existiam continuam cobrindo o passo (3). Um muda a pessoa entre o passo (2) e o (3) e o job sai `desatualizada` (`desligamento-pela-planilha.int.test.ts:825`). O outro prende o usuário noutra transação e o job espera a trava (`:840`). O `motor.ts:258-293` confirma que o `planejar` relê tudo depois das travas e compara a assinatura.
- **Mutações:** 14 blocos, 0 linhas faltando, e cada bloco cita um caso que existe. Os três itens sem bloco têm motivo que confere:
  - o filtro de `estado = 'aprovado'`: o check `lista_nome_aprovado_sem_nome` (`lista-nome.ts:60`) garante que só a linha aprovada tem `usuario_id`;
  - os dois `inArray(…, ids)`: tirá-los só alarga a leitura, e o resultado, montado a partir das credenciais sem linha, é o mesmo.
  - A remoção de cada `escola_id`, que não muda o resultado porque as leituras se cobrem, é pega pela asserção sobre o texto. É uma prova fraca, mas falha se a cláusula sair.
- **O que conferi:** rodei `npx vitest run apps/worker/test/transferencia-pela-planilha.int.test.ts` e passaram os 25 casos. Os outros três arquivos de importação eu não rodei; o "102 de 102" é o que o documento diz.
- **Outros pontos:** não há `.skip`, teste comentado nem mock. O repository roda contra Postgres real e o teste não envolve IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. O caso novo roda um segundo `analyze` no banco que os testes compartilham. Ele cai no item do `infra-guardian` que já está aberto no `TODO.md` (logo abaixo do item fechado por esta correção), mas o item ainda cita só o caso dos aprovados. Vale citar este caso também.
2. Em `packages/core/src/estrutura/lista.repository.ts:226-233`: quando a lista de ids fica vazia, as leituras do `usuario` e do `vinculo` ainda vão ao banco com `false`. Um retorno antecipado poupa duas idas ao banco por prévia ou gravação. Hoje o resultado está certo, então é só economia.
3. O caso de proporção (`transferencia-pela-planilha.int.test.ts:541`) confere só a quantidade de linhas lidas. O conteúdo fica com o caso do recorte, então não falta cobertura; só seria mais fácil de diagnosticar se conferisse também um id.
4. A recomendação já registrada continua valendo para este caso: o limite `quantos * 20` também conta as linhas que uma leitura da tabela inteira descartaria. Se ele ficar vermelho sem ter havido regressão, troque a soma por "nenhum nó com `Actual Loops` maior que 1 e com descarte de junção".

Arquivos auditados:
- tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md
- packages/core/src/estrutura/lista.repository.ts
- apps/worker/test/transferencia-pela-planilha.int.test.ts
- apps/worker/test/desligamento-pela-planilha.int.test.ts
- packages/core/src/importacao/motor.ts

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-05 04:23:41 · `tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta rodada. As leituras de `credencial_matricula`, `lista_nome`, `usuario` e `vinculo` continuam com `escola_id` vindo do contexto, e `lista_nome` e `vinculo` também com `ano_letivo_id`.

Queries verificadas: `packages/core/src/estrutura/lista.repository.ts:213-242` (`daVirada`). O retorno antecipado novo, `if (ids.length === 0) return []` na linha 227, só pula as duas últimas leituras e não afrouxa nenhum filtro. Toda leitura que sobra continua presa a `requireEscolaId()`. O `anoLetivoId` segue documentado como o ano de destino já conferido no motor, e não como id vindo do cliente. Em `packages/core/src/importacao/importacao.repository.ts:363` mudou só o comentário.

Teste de isolamento: presente e efetivo. Os casos de `apps/worker/test/transferencia-pela-planilha.int.test.ts` continuam conferindo `"escola_id" = $n` no texto de cada consulta. A consulta auxiliar nova do teste, a do `ultimo`, também filtra por `escola_id`. A asserção nova `consultas).toHaveLength(2)` vem com o bloco de mutação dela.

Correções exigidas na 1ª rodada: nenhuma.

Bloqueantes: nenhum.

Recomendações:
- A leitura `aprovadosNoAno` (`lista.repository.ts:220-223`) ainda traz o `usuario_id` de todos os aprovados do ano de destino. Ela não sai da escola e já está registrada no `TODO.md` com a condição de quando corrigir, então fica como está.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-05 04:23:46 · `tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum neste diff. A mudança só altera a leitura `ListaRepository.daVirada`, que não grava nada, e nenhuma escrita em `Nota` foi tocada. Todos com autor humano? Não se aplica.
Decisão autônoma sobre aluno: ausente. A lista da virada só mostra quem a matrícula acha e quem ainda não tem linha `aprovado` no ano de destino. Gravar a transferência continua sendo o `planejar` do motor, a partir da planilha que alguém da escola enviou. Nada aprova, reprova ou encaminha aluno.
Aprovação registrada: ok. Não há saída de IA nesta correção.
Supervisão do tutor: ok. O tutor não foi tocado.
Autonomia declarada e visível: sim. Nenhum agente foi tocado.
Bloqueantes: nenhum.

O que entrou desde a 1ª rodada, conferido contra a regra 70:
- `packages/core/src/estrutura/lista.repository.ts`: `daVirada` agora devolve lista vazia quando nenhuma credencial achada está sem linha no ano (`if (ids.length === 0) return []`). O comentário passou a dizer que a leitura traz o `usuario_id` de todos os aprovados do ano de destino e que nenhuma das leituras traz nome. Não aparece nada sobre nota, nada de IA e nenhuma métrica sobre aluno ou professor.
- `apps/worker/test/transferencia-pela-planilha.int.test.ts`: dois testes novos. Um confere que o último aluno por id está entre os lidos. O outro confere que só duas consultas rodam quando todas as credenciais achadas já estão no ano planejado. O registro na correção traz um bloco de mutação novo para esse retorno antecipado.
- `packages/core/src/importacao/importacao.repository.ts`: só o comentário mudou ("Quatro consultas no máximo").
- `TODO.md` e `tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md`: registram as recomendações dos outros revisores e a tabela de revisões. Não tocam a regra 70.

Nada no diff toca nota, correção, tutor, agente, indicador de professor ou dado sobre comportamento. Não havia correções exigidas da 1ª rodada para conferir.

Recomendações: nenhuma da regra 70. Ler os aprovados do ano inteiro é questão de privacidade e volume, e já está no `TODO.md` como recomendação do `privacy-guardian` e do `infra-guardian`.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-05 04:23:46 · `tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança é na leitura da virada de ano, usada na prévia e no job da planilha de alunos. Não toca login, tutor, sala, prova, IA nem migration.
Rate limit: ok. A rodada não mexe em limite.
Fila e prioridade: ok. A rodada não mexe na fila.
Concorrência: protegida. O retorno antecipado em `packages/core/src/estrutura/lista.repository.ts:227` só pula leituras cujo resultado já seria vazio. O `planejar` do motor continua relendo depois das travas, e o comentário das linhas 210 e 211 mantém esse aviso.
Índice e paginação: ok. Todas as leituras continuam com `escola_id` do contexto. Com o retorno antecipado, o caso "já gravado" cai de quatro para duas consultas. A leitura `aprovadosNoAno` continua sem prender aos `usuario_id` das credenciais, e o volume dela cresce com o tamanho da escola. Isso agora está escrito no comentário das linhas 206 a 208 e registrado no `TODO.md` com condição.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. Não há código novo no caminho quente nem alerta novo.
Bloqueantes: nenhum. A 1ª rodada não exigiu correções.
Recomendações:
- Na tabela "Medido depois" de `tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md:55-60`, os números de "já gravado" foram medidos antes do retorno antecipado. O texto já diz isso. Se houver nova medição, vale trocar os números para não ficar um número que não corresponde mais ao código.
- No caso da proporção, `apps/worker/test/transferencia-pela-planilha.int.test.ts:542-545`, a escolha do "último por id" depende de `APROVADOS_NO_PLANEJADO` (linha 80) gravar os primeiros por `order by id`. Hoje bate. Se esse dado de teste mudar, o caso fica frágil sem ninguém perceber. Vale apontar a dependência no comentário, ou ler direto um aluno sem linha no planejado em vez de usar o último por id.
- Continua em aberto o item do `analyze` em banco compartilhado, que já está no `TODO.md`: o `rollback` não desfaz o `reltuples` que o `analyze` grava. Só observar se aparece teste intermitente nos arquivos vizinhos.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-05 04:23:47 · `tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md`

VEREDITO: APROVADO

Esta segunda rodada cobre só o diff desde a primeira, que tinha sido aprovada sem nenhuma correção exigida.

**Campos pessoais tocados:** nenhum campo novo. `daVirada` continua lendo só ids (`usuario_id`, `usuario.id`), a matrícula da credencial, que já era lida, e se o aluno está desativado. Nenhuma leitura traz nome.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok. Nenhuma rota mudou. As leituras que continuam em `packages/core/src/estrutura/lista.repository.ts:212-236` ainda levam o `escola_id` do contexto (`requireEscolaId()`). A mudança desta rodada é o retorno antecipado `if (ids.length === 0) return []` (linha 227). Ele só deixa de fazer as duas últimas leituras quando não há credencial sem linha no ano, então o sistema passa a ler menos, nunca mais.

**Logs:** limpos. Não há logger em `lista.repository.ts`. O caso de teste novo coleta o texto das consultas em memória com o `logQuery` do drizzle, conta quantas são e não emite nada.

**Auditoria:** a regra não exige auditoria aqui. É uma leitura interna do motor da virada de ano, sem leitura nominal pela coordenação ou pela rede, sem exportação e sem mudança de nota ou de permissão.

**Envio externo:** nenhum.

**Seed/fixture:** sintético. O caso em `apps/worker/test/transferencia-pela-planilha.int.test.ts:542-545` cria a própria escola e lê só o `id` do último aluno por id. O caso das linhas 599-604 usa as matrículas sintéticas que o próprio teste criou.

**Pergunta de fechamento:** a resposta não muda nesta rodada. A mudança diminui o que é lido e não cria dado novo nem destino novo.

**Bloqueantes:** nenhum.

**Recomendações:**
- Em `TODO.md`, a seção nova "## Da correção 2026-12-05-lista-da-virada-em-laco-aninhado" foi inserida antes de itens `[x]` de `atencao-na-turma` (5.0) que já existiam. Agora esses itens aparecem sob o título errado. Vale mover o título para depois deles ou levar os itens de volta à seção certa.
- A recomendação da 1ª rodada, de prender a leitura `aprovadosNoAno` aos `usuario_id` das credenciais já lidas, foi registrada corretamente no `TODO.md` com a condição de escala. O comentário em `lista.repository.ts:206-208` agora diz de forma clara que essa leitura traz o `usuario_id` de todos os aprovados do ano de destino, e só ids. Não há nada a exigir aqui.

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 04:24:12 · `tasks/correcoes/2026-12-05-lista-da-virada-em-laco-aninhado.md`

VEREDITO: APROVADO

**Cenários exigidos** (rodada 2: o diff desde a 1ª e o que ele afeta):
- O retorno antecipado de `daVirada`: quando toda credencial achada já tem linha `aprovado` no planejado, só a credencial e a lista são lidas, e a resposta vem vazia.
- O caso em proporção prova que a leitura traz os alunos certos, e não só a quantidade certa.
- A correção da 1ª rodada exigia: nenhuma.

**Cobertos:**
- **Retorno antecipado:** a parte nova do caso `a leitura da virada traz quem a matrícula acha…` (`apps/worker/test/transferencia-pela-planilha.int.test.ts:600-604`) cobre o `if (ids.length === 0) return []` (`packages/core/src/estrutura/lista.repository.ts:227`). Ela usa a matrícula do `jaTem`, que tem credencial pelo `alunoAprovado`, linha 160, e linha no planejado. O caso confere que a resposta é `[]` e que houve exatamente 2 consultas.
  - O bloco novo de mutação, que tira o retorno, fica vermelho pelo motivo certo. Na versão instalada, o `inArray` do drizzle com lista vazia vira `false` (`node_modules/drizzle-orm/sql/expressions/conditions.js:75-76`), e não um erro. Sem o retorno, as duas leituras seguintes rodam vazias, e o vermelho cai em `toHaveLength(2)` com 4 consultas.
  - O bloco antigo, que inverte o `desativado`, ganhou o `if` como linha de contexto, e essa linha existe no código. A conta passou para 15 blocos e 3 motivos.
- **Os alunos certos no caso em proporção:** a asserção nova (linhas 542-545) usa o último aluno por id. O `APROVADOS_NO_PLANEJADO` grava no planejado os 250 primeiros por id, então esse aluno não está entre eles. A asserção falharia se o filtro `semLinha` fosse invertido: nesse caso a leitura traz os 250 que já têm linha, e a contagem de 250 continuaria igual. Ela não depende de empate de UUID v7, porque o teste e o seed ordenam pela mesma coluna.
- As outras mudanças do diff (o comentário de `lista.repository.ts` e `importacao.repository.ts`, o `TODO.md` e o documento da correção) não mexem em comportamento.
- Rodei `npx vitest run apps/worker/test/transferencia-pela-planilha.int.test.ts`: 25 de 25 passaram.
- Não há `.skip`, teste comentado nem mock que esconda a regra. Não há IA nem operação concorrente nova nesta rodada.

**Bloqueantes:** nenhum.

**Recomendações:**
- `transferencia-pela-planilha.int.test.ts:544-545`: pôr o `expect(ultimo).toHaveLength(1)` antes do `arrayContaining`. Com a lista vazia, o `arrayContaining([])` passa sozinho. A ordem de hoje ainda pega o erro, mas a leitura fica mais clara.
- `transferencia-pela-planilha.int.test.ts:600-604`: o comentário diz que "toda credencial achada já [está] gravada no planejado", mas o teste não confere que a credencial do `jaTem` foi achada. Se ela sumisse, o mesmo ramo do retorno rodaria por outro motivo. Dá para resolver juntando ao `logQuery` os valores da primeira consulta, ou conferindo antes que a credencial do `jaTem` existe.
