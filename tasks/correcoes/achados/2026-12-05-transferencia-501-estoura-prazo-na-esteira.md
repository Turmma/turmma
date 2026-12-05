# Achados das revisões — `tasks/correcoes/2026-12-05-transferencia-501-estoura-prazo-na-esteira.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 03:00:02 · `tasks/correcoes/2026-12-05-transferencia-501-estoura-prazo-na-esteira.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. O diff não grava, lê nem muda `Nota`, `Correcao` ou qualquer campo de avaliação. Todos com autor humano? Não se aplica, porque não há caminho novo nem alterado.

Decisão autônoma sobre aluno: ausente. A mudança de turma (8A para 8B) vem da planilha que a coordenação envia, e quem grava escolhe na prévia os casos a transferir. No teste, isso é o seletor de `gravar` em `apps/worker/test/transferencia-pela-planilha.int.test.ts:313`. Não há IA nesse fluxo. A correção só muda como `ListaRepository.paraReimportar` lê os aprovados: antes era um `join` de três tabelas, agora são três leituras de uma tabela cada, juntadas em memória. O resultado continua o mesmo, e o próprio caso novo de recorte do arquivo prova isso.

Aprovação registrada: não se aplica. Nenhuma saída de IA é produzida, lida ou alterada.

Supervisão do tutor: não se aplica. O tutor não é tocado.

Autonomia declarada e visível: não se aplica. Nenhum agente é tocado, e a governança continua como estava.

Itens 7, 8 e 9 (vigilância, medir o professor, recusar a ferramenta): sem efeito. As leituras novas trazem apenas `usuario_id`, `turma_id`, `matricula` e `nome` do aluno, e todas presas ao `escola_id` do contexto. Nenhuma lê navegação, emoção, comportamento ou indicador de professor. O teste novo guarda o escopo de cada consulta com `toMatch(/"escola_id" = \$\d+/)`.

Item 8 da missão (D46 e D55, nota proposta em discursiva e redação): não se aplica. Não há campo, tela nem prompt.

Bloqueantes: nenhum.

Recomendações: nenhuma da regra 70. A correção é de desempenho de consulta, sem efeito na conformidade com o CNE. As questões de escopo e de equivalência da leitura ficam com o `tenancy-guardian` e o `test-engineer`.

Arquivos auditados:
- `packages/core/src/estrutura/lista.repository.ts`
- `packages/core/src/importacao/tipos/alunos.ts`
- `apps/worker/test/transferencia-pela-planilha.int.test.ts`
- `TODO.md`
- `tasks/correcoes/2026-12-05-transferencia-501-estoura-prazo-na-esteira.md`

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 03:00:11 · `tasks/correcoes/2026-12-05-transferencia-501-estoura-prazo-na-esteira.md`

VEREDITO: APROVADO

A correção reescreve uma consulta só para leitura. Ela não cria campo novo, não muda o que a API devolve, não grava log e não envia nada para fora. O resultado continua o mesmo, linha a linha.

Campos pessoais tocados: o nome (`usuario.nome`) e a matrícula (`credencial_matricula.matricula`) do aluno, só lidos e devolvidos no mesmo formato de antes (`AlunoAprovado`: `usuarioId`, `turmaId`, `nome`, `matricula`). Nada é gravado, nenhuma coluna é nova.

Fora da tabela de dados do docs/lgpd.md: nenhum. Não há migration nem campo novo.

Autorização por objeto: ok.
- As três leituras novas em `packages/core/src/estrutura/lista.repository.ts` (método `aprovadosParaReimportar`, linhas 163 a 187) filtram cada uma pelo `escola_id` que vem de `requireEscolaId()`, isto é, do contexto autenticado e não de parâmetro.
- A junção antes exigia que lista, usuário e credencial fossem da mesma escola. Agora cada leitura é presa à escola do contexto, o que protege o mesmo.
- A junção feita em memória parte das linhas da lista daquela escola e daquele ano. Uma matrícula da planilha que não tenha linha aprovada no ano não entra no resultado.
- Um teste prova o filtro por escola em cada consulta: `toMatch(/"escola_id" = \$\d+/)` e `toContain(escola.escolaId)`. Os blocos de mutação mostram que ele falha se o filtro sair de qualquer uma das três leituras.
- Cada aluno tem no máximo uma credencial por escola (`credencial_matricula_usuario_unico` em `packages/core/src/db/schema/credencial-matricula.ts:41`), então o mapa de matrícula por usuário não perde nem troca ninguém.
- No drizzle-orm 0.45.2, um `inArray` com lista vazia vira `false` e não erro. O caso novo passa justamente por isso (turma citada sem nenhum aprovado), e não amplia o que se lê.

Logs: limpos. A correção não acrescenta log. O `logger` do drizzle que aparece no teste só junta as consultas numa lista em memória para rodar o `EXPLAIN` e não escreve em lugar nenhum.

Auditoria: nenhuma ação nova a auditar. A consulta é a mesma prévia da importação feita pela coordenação, sem exportação, nota ou mudança de permissão nova.

Envio externo: nenhum.

Seed/fixture: sintético. Os nomes são "Aluno Do Lote N", "Aluno Desativado", "Pessoa Que Não É Aluno" e parecidos. As matrículas usam prefixo aleatório. O único e-mail é de uma conta de professor, no domínio `.invalid`. Tudo roda numa transação desfeita ou nas escolas de teste da bancada.

Bloqueantes: nenhum.

Recomendações:
- A primeira leitura agora traz todos os aprovados do ano da escola, mas só `usuario_id` e `turma_id`, sem nome. O nome só é lido para quem a planilha cita. Do ponto de vista da LGPD isso traz menos dado que antes. Vale escrever essa observação no comentário do método, para que uma revisão futura não "otimize" acrescentando o nome à primeira leitura.
- `ListaRepository.daVirada`, que ficou para depois no `TODO.md`, junta as mesmas tabelas. Quando for reescrita, deve manter o mesmo padrão: `escola_id` do contexto em cada leitura e só ids na leitura larga.

Pergunta de fechamento: a resposta à secretaria continua igual a antes. A correção não cria lugar novo onde o dado fique guardado nem destino novo para onde ele vá.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-05 03:00:22 · `tasks/correcoes/2026-12-05-transferencia-501-estoura-prazo-na-esteira.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela, coluna ou migration nova. Também conferi o escopo das leituras em `lista_nome`, que tem `escola_id` e `ano_letivo_id`, e em `credencial_matricula` e `usuario`, que têm `escola_id`.

Queries verificadas (arquivo `packages/core/src/estrutura/lista.repository.ts`):
- `paraReimportar`, a leitura dos não aprovados. Ela não mudou e continua com `escolaId` do contexto (`requireEscolaId()`) e `anoLetivoId`.
- `aprovadosParaReimportar`, nas linhas 200 a 224, que faz três leituras de uma tabela cada:
  - `lista_nome` filtra por `escolaId` do contexto, `anoLetivoId` e `estado = 'aprovado'`.
  - `credencial_matricula` filtra por `escolaId` do contexto e por matrícula ou `usuarioId`.
  - `usuario` filtra por `escolaId` do contexto, ids, `papel = 'aluno'` e ativo.
- O `escolaId` vem sempre do contexto autenticado, nunca de parâmetro. O `anoLetivoId` continua vindo de quem chama, como antes, e a leitura também fica presa à escola do contexto.
- A junção em memória parte das linhas de `lista_nome`, que já estão presas à escola. Por isso uma credencial ou um usuário de outra escola não chega ao resultado.
- `inArray` com lista vazia vira `false` no drizzle 0.45.2, então não quebra nem amplia a leitura.
- Não há endpoint novo, `escolaId` vindo do cliente, `@Unscoped()`, mensagem de erro nova nem consulta da camada de rede.
- Rodei `tools/guardas/repositories-com-escopo.test.ts` e passaram 51 de 51.

Teste de isolamento: presente e efetivo.
- O caso novo em `apps/worker/test/transferencia-pela-planilha.int.test.ts:83-84` exige que cada consulta emitida pelo repository traga `"escola_id" = $n` e o `escolaId` da escola nos valores.
- Removi mentalmente o filtro de escola de cada uma das três leituras novas: o caso quebra em todas. Os blocos de mutação da tarefa confirmam isso.
- O caso comportamental que já existia ("a transferência da A não alcança a B", linha 718) continua cobrindo o fluxo de ponta a ponta.

Bloqueantes: nenhum.

Recomendações:
1. Pelo resultado, nenhum dos três filtros novos de `escola_id` faria falta se fosse removido sozinho. Cada leitura presa à escola esconde a falta do filtro na outra, e só a checagem pelo texto da consulta (linhas 83-84) pega a remoção. Vale um caso direto de `paraReimportar` com a mesma matrícula aprovada em duas escolas, provando pelo resultado que a escola B não aparece. Assim a proteção não depende do formato do SQL que o drizzle gera.
2. A leitura de `lista_nome` em `lista.repository.ts:202-205` traz todos os aprovados do ano da escola, e não só o recorte da planilha. Isso não afeta o isolamento, mas vale o `infra-guardian` confirmar o volume no teto de alunos.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 03:00:48 · `tasks/correcoes/2026-12-05-transferencia-501-estoura-prazo-na-esteira.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (é a prévia e a gravação da planilha de alunos da coordenação, uma operação em lote. A correção só reescreve uma leitura)
Rate limit: ok (a correção não mexe em rota nem em limitador)
Fila e prioridade: ok (não muda)
Concorrência: protegida (a operação continua só de leitura. Na `lock` a classificação já roda sem trava, e quem refaz a leitura depois das travas é o `planejar`, que devolve `desatualizada` se algo mudou)
Índice e paginação: ok. As três leituras começam por `escola_id` e cada uma tem índice que serve: `lista_nome_turma_idx` (escola, ano, …), `credencial_matricula_matricula_unica` e `credencial_matricula_usuario_unico`, e o índice de `usuario` por id. O custo agora é linear, e o teste prova isso contando as linhas que o `EXPLAIN ANALYZE` diz terem sido tocadas, sem medir tempo. A leitura não é paginada, mas o tamanho dela é o de uma escola, não cresce com o sistema inteiro. Lista vazia em `inArray` vira `false` no drizzle 0.45.2, então não dá erro.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nada novo no caminho quente)
Bloqueantes: nenhum

Recomendações:
- **`daVirada`, urgente.** Fica em `packages/core/src/estrutura/lista.repository.ts:195`. Ela junta as mesmas três tabelas e tem o mesmo custo quadrático. Pela própria tarefa, a mesma consulta escrita à mão com 3.000 alunos não terminou em 60 s. Está no `TODO.md` com o Arquiteto como dono, mas a virada de ano acontece entre dezembro e janeiro, ou seja, agora. É preciso medir pelo repository antes que as escolas comecem a importar a planilha do ano planejado. Se o resultado confirmar, ela deve ser reescrita em leituras de uma tabela cada, como a `paraReimportar`.
- **O texto da tarefa se contradiz.** `tasks/correcoes/2026-12-05-transferencia-501-estoura-prazo-na-esteira.md` diz "Fora desta correção: Nada." e, mais abaixo, "Fora daqui: `daVirada`…". É preciso alinhar as duas seções.
- **Leitura que pode misturar momentos diferentes.** Em `lista.repository.ts:165-180`, as três leituras deixam de ser uma consulta só. Em READ COMMITTED, cada uma pode ver o banco num momento diferente, e a combinação de turma, matrícula e nome que sai delas pode nunca ter existido junta. Hoje isso fica coberto porque o `planejar` refaz a leitura depois das travas. Vale escrever isso no comentário da função, para ninguém reaproveitá-la num caminho sem essa nova checagem.
- **`analyze` no banco compartilhado dos testes.** O teste novo, em `apps/worker/test/transferencia-pela-planilha.int.test.ts`, roda `analyze` em `usuario`, `credencial_matricula` e `lista_nome` nesse banco. Parte do que o `analyze` grava, como a contagem de linhas da tabela, fica mesmo depois do `rollback`, e isso pode mudar o plano de consultas de outros testes que rodam ao mesmo tempo. Observar se aparece teste intermitente nos arquivos vizinhos.
- **O porquê dos 2 s na esteira não foi provado.** O pior tempo medido localmente para 502 alunos foi 51 ms. Se o estouro voltar em outra consulta, vale ligar o `auto_explain` no Postgres da esteira.

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 03:01:18 · `tasks/correcoes/2026-12-05-transferencia-501-estoura-prazo-na-esteira.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- Caminho feliz: os 500 alunos aprovados são lidos de volta, com cada aprovado trazendo turma, nome e matrícula certos.
- Regressão do sintoma: com a escola ainda fora da estatística do banco, a leitura cresce em linha com o número de alunos, e não com o quadrado.
- Recorte da leitura:
  - aprovado que a planilha cita pela matrícula
  - aprovado da turma que a planilha cita (o ausente da planilha)
  - desativado fica de fora
  - quem não é aluno fica de fora
  - aprovado de outro ano fica de fora
  - aprovado sem linha na lista fica de fora
  - aprovado com duas linhas no ano entra só pela turma citada
  - os não aprovados seguem o mesmo corte
- Isolamento: cada uma das consultas leva o `escola_id` do contexto, e a matrícula de outra escola na planilha não alcança o aluno de lá.
- Permissão: não se aplica, porque é leitura interna da prévia e o papel já é exigido pelo motor.
- Concorrência: não se aplica, porque a correção só lê, sem gravar nada.

**Cobertos:**
- `apps/worker/test/transferencia-pela-planilha.int.test.ts:416` cobre a regressão.
  - O teste é determinístico: o `analyze` roda dentro de uma transação desfeita, antes de o lote entrar, e o caso soma as linhas que cada plano tocou em vez de medir tempo.
  - O limite de 10.000 fica entre o valor de antes (502.000) e o de depois (cerca de 1.500). Os índices que começam pelo `escola_id` (`usuario_escola_id_unico`, `credencial_matricula_usuario_unico`, `lista_nome_turma_idx`) tornam a busca pelo índice o plano esperado mesmo num banco cheio.
  - O mesmo caso confere o `"escola_id" = $n` e o valor da escola em cada instrução.
- `apps/worker/test/transferencia-pela-planilha.int.test.ts:454` cobre o recorte inteiro com `toEqual` sobre o resultado, e não só sobre o código ter rodado.
  - Cada filtro novo derruba esse teste: o ano, o papel, a desativação, o `nome === undefined`, os dois lados do `or` da credencial e os dois lados do `matriculas.has || turmas.has`. Os 14 blocos de mutação batem com o `git diff`.
  - Os quatro filtros que ficaram sem bloco têm motivo escrito, e o motivo se sustenta: cada um só estreita a leitura, e o filtro seguinte devolve o mesmo resultado.
- Isolamento por dado: o caso já existente da linha 719 ("a matrícula da B na planilha da A é 'entra'") passa por `paraReimportar` pela prévia.
- Rodei o arquivo uma vez neste banco (que não é limpo): 23 de 23 verdes.
- Não há `.skip`, nem teste comentado, nem IA, nem mock. O teste usa o Postgres real e o repository real.
- O vermelho de antes (`expected 502000 to be less than 10000`) eu não reproduzi, porque não posso alterar a árvore. O número bate com o que o documento mediu com `auto_explain` (253.512 + 126.756, o equivalente a uns mil por aluno).

**Bloqueantes:** nenhum.

**Recomendações:**
1. Sete blocos de mutação estão sem a linha `falha:`: os dois lados do `or` da credencial, `papel`, `desativadoEm`, `nome === undefined`, os dois lados do `matriculas.has || turmas.has` e o `usuarioId === null`. O portão já provou que eles ficam vermelhos, mas com o `falha:` o motivo do vermelho fica registrado. Isso evita aceitar um bloco que falha pelo motivo errado.
2. O limite `quantos * 20` (`transferencia-pela-planilha.int.test.ts:448`) também conta as linhas que uma leitura da tabela inteira descartaria. Se um dia o planejador ler a tabela inteira num banco acumulado, o caso fica vermelho sem regressão de verdade. Hoje os índices tornam isso improvável. Se acontecer, troque a soma por "nenhum nó com `Actual Loops` maior que 1 e com descarte de junção", que mede o vício direto.
3. Vale um caso de dado no próprio caso da linha 454: um aprovado de outra escola com a mesma matrícula de `pelaMatricula`, para provar o isolamento pela leitura de dado, além do texto do SQL. É o caso de borda "matrícula repetida em escolas diferentes". Hoje ele só é coberto pelo caminho da prévia, na linha 719.
4. O item do `TODO.md` sobre `ListaRepository.daVirada` está correto e tem dono. Quando a correção for feita, ela deve trazer um caso do mesmo tipo do da linha 416, com a escola fora da estatística e o ano planejado.

Arquivos auditados:
- `tasks/correcoes/2026-12-05-transferencia-501-estoura-prazo-na-esteira.md`
- `packages/core/src/estrutura/lista.repository.ts`
- `apps/worker/test/transferencia-pela-planilha.int.test.ts`
- `packages/core/src/importacao/tipos/alunos.ts`
- `TODO.md`

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 03:19:04 · `tasks/correcoes/2026-12-05-transferencia-501-estoura-prazo-na-esteira.md`

VEREDITO: APROVADO

**Cenários exigidos** (os mesmos da 1ª rodada, mais o que o diff traz):
- Caminho feliz: transferir 501 alunos aprovados, mais do que cabe num lote de 500.
- A leitura em proporção: a escola ainda fora da estatística do banco, com o número de linhas tocadas por aluno limitado.
- O recorte da leitura: quem a planilha cita pela matrícula ou pela turma, deixando de fora o desativado, quem não é aluno, o de outro ano, quem não tem linha na lista e o aluno com linha aprovada em duas turmas.
- Concorrência contra o `DecisaoService`.
- Novo nesta rodada: a mesma matrícula aprovada em outra escola, que é outro aluno (regra 60, item 6).

**Cobertos:**
- O caso da leitura dos aprovados (`apps/worker/test/transferencia-pela-planilha.int.test.ts:453-491`) agora cria outra escola com a mesma matrícula de `pelaMatricula` (linhas 475-477). O `toEqual` exato da linha 483 exige que esse aluno fique de fora. Rodei o caso isolado e ele passou (1 caso).
- O `alunoAprovado` ganhou o parâmetro `m` com valor padrão (linha 130). As outras chamadas continuam como estavam.
- `packages/core/src/estrutura/lista.repository.ts:162-168` só acrescenta comentário. Nenhuma linha com condição mudou, então não há cláusula nova que precise de bloco de mutação.
- O documento passou a dizer em cada bloco onde o teste fica vermelho (linha `falha:`, apontando o `toEqual`). As recomendações da 1ª rodada foram para o `TODO.md` ou foram recusadas com motivo. Sem `.skip`, sem mock, sem provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
- O caso novo de outra escola não derruba nenhuma mutação, nem tirando todos os filtros de `escola_id` de uma vez. A leitura da `lista_nome` filtra pelo `ano_letivo_id`, que pertence a uma escola só, e por isso a linha da outra escola nunca entra. O documento já reconhece que tirar um `escola_id` só não muda o resultado. Mas a frase "exige que ela não apareça" (`tasks/correcoes/2026-12-05-transferencia-501-estoura-prazo-na-esteira.md:37`) dá a entender uma proteção que o caso não dá contra a remoção do escopo de escola. Quem protege o filtro de escola é a conferência do texto da consulta no caso da leitura em proporção. Vale escrever no documento que o caso novo só serve como guarda contra regressão caso o filtro por ano deixe de existir ou mude, para a validação não contar com ele como teste de isolamento.
- O comentário novo do repository diz para não reaproveitar o método num caminho de escrita sem uma nova leitura. Isso não tem teste, e por ser só comentário não precisa. Fica registrado para a retro: se outro caminho passar a chamar esse método, ele vai precisar do teste de concorrência dele.

Arquivos auditados:
- apps/worker/test/transferencia-pela-planilha.int.test.ts
- packages/core/src/estrutura/lista.repository.ts
- tasks/correcoes/2026-12-05-transferencia-501-estoura-prazo-na-esteira.md
