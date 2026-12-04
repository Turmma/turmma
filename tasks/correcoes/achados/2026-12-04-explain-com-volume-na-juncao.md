# Achados das revisões — `tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 16:49:37 · `tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md`

**VEREDITO: APROVADO**

A correção mexe só em testes e na bancada de teste. Nenhum código de produção, migration, DTO, rota, log ou envio externo muda, então nada do que o sistema guarda ou entrega sobre um aluno muda. Conferi o diff dos 25 arquivos e as duas bancadas novas.

- **Campos pessoais tocados:** nenhum campo novo. Os testes só inserem volume sintético em colunas que já existiam: `usuario.nome`, `lista_nome.nome` e `matricula`, `registro_acesso.ip`, `mensagem_tutor.texto`, `aula.conteudo`, `vinculo`, `sessao`.
- **Fora da tabela de dados do `docs/lgpd.md`:** nada.
- **Autorização por objeto:** a correção não toca. Não há rota, controller nem repository alterado.
- **Logs:** limpos. Nenhum `console`/`logger` novo. As mensagens dos `expect` (o `resumo` do plano em `extensao.int.test.ts`) levam só nomes de índice e uuids.
- **Auditoria:** a correção não toca. As linhas de `auditoria` inseridas (`arquivo-do-titular`, `material-resumo`, `auditoria-por-alvo`) são volume de teste numa transação desfeita.
- **Envio externo:** nenhum.
- **Seed/fixture:** sintético. Os nomes são "Aluno sintético de volume N", "Nome sintético de volume N", "Editora sintética", "Contrato sintético N", "Texto sintético de volume". As matrículas são `volume-N` e o IP é `203.0.113.1`, um endereço reservado para documentação. Escolas, alunos e autores vêm de `gen_random_uuid()` ou de `md5(sal)`. Não há dump nem dado real.
- **Ciclo de vida do dado de teste:**
  - Todo volume novo, e os `delete` de `tirarAsOutrasEscolas` (`apps/api/test/volume-do-plano.fixture.ts:1051`), rodam em transação com `rollback` no `finally`. Conferi `semana-itens.int.test.ts:480`, `lote-da-tela.int.test.ts:210`, `extensao.int.test.ts:599`, `cobertura.int.test.ts:564`, `tenant-resolution.repository.int.test.ts:229`, `tutor-trava-da-prova.int.test.ts:509`, `aula.int.test.ts:197`, `auditoria-por-alvo.int.test.ts:67`, `expurgo-de-acesso.int.test.ts:1037` e `arquivo-do-titular.int.test.ts:1257`.
  - O único `commit` é o de `painel-uso-ia.plano.int.test.ts:552`. Ele grava num banco descartável do próprio arquivo, apagado no `afterAll` com `drop database ... with (force)`.
  - Em `cobertura.int.test.ts`, o volume antes ficava gravado no banco compartilhado a cada execução. Agora vai na transação desfeita, o que melhora o que fica no banco.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Este ponto é de estabilidade dos testes, não da regra 20; fica para o `test-engineer` e o `infra-guardian`. `tirarAsOutrasEscolas` (`apps/api/test/volume-do-plano.fixture.ts:1057`) apaga, dentro da transação, todas as linhas das outras escolas em `entrega`, `tentativa_atividade` e `vinculo` do banco compartilhado. Até o `rollback`, essas linhas ficam travadas. Um arquivo rodando em paralelo que atualize ou apague a mesma linha vai esperar o `rollback`, e pode estourar o prazo. Vale conferir se a suíte roda esses arquivos em paralelo sobre o mesmo banco.
2. `session_replication_role = replica` desliga os gatilhos, inclusive os de auditoria e as travas da 0071. Hoje isso só acontece em transação desfeita. Um comentário na bancada avisando que ela nunca pode ser usada fora de transação desfeita evitaria que alguém a reaproveite num `beforeAll` com `commit`.

**Pergunta de fechamento:** a correção não muda o que o sistema guarda sobre um aluno nem para onde isso vai. A resposta continua a mesma de antes, pelo arquivo do titular e pela `ExecucaoAgente`.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 16:49:40 · `tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. Só mudaram testes de prova, fila e expurgo. Não há código de produção, migration ou índice no diff.
Rate limit: ok (não foi tocado)
Fila e prioridade: ok. `janela` e `slots` passaram a conferir que os 5.000 jobs entraram e mantêm as mesmas asserções de plano.
Concorrência: protegida. O `tirarAsOutrasEscolas` apaga as linhas das outras escolas dentro de uma transação que termina em `rollback`. A integração roda um arquivo por vez (`fileParallelism: false` em `vitest.config.ts:28`) e o prazo do pool é de 30 s, então esse `delete` não bloqueia outro arquivo.
Índice e paginação: ok. A única asserção que mudou foi a do `extensao`: passou a aceitar também o `atividade_aplicada_escola_id_unico (escola_id, id)`, que começa pela escola, e agora exige que o id da aplicação esteja na condição do índice. A prova ficou mais exigente. O vínculo continua obrigado a entrar pelo `vinculo_turma_idx` com escola, ano e turma.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não foi tocado)
Bloqueantes: nenhum
Recomendações:
- `apps/worker/test/expurgo.int.test.ts:435`: o `expect` do volume usa `count(*)` da tabela `job_registro` inteira, e o banco acumulado já basta para satisfazê-lo. É o padrão que a própria tarefa diz evitar. Contar só o que o `beforeEach` gravou, pelo `rowCount` do `insert` ou filtrando pelo marcador dele.
- `apps/api/test/volume-do-plano.fixture.ts:407`: o `tirarAsOutrasEscolas` só funciona porque os arquivos rodam um de cada vez. Se a integração voltar a rodar arquivos em paralelo, ele vai travar as linhas das outras escolas em `vinculo`, `tentativa_atividade` e `entrega` até o `rollback`, e pode causar espera de trava ou deadlock com caso que segura transação aberta, como os do `WriteBlockTrigger`. Vale escrever essa dependência no JSDoc.
- O `analyze` dentro da transação desfeita deixa o `reltuples` e o `relpages` maiores que o real no banco de teste compartilhado. A tarefa registra isso como limite, mas só no arquivo da correção. Vale levar a nota ao lugar onde quem investiga um plano instável vai procurar, por exemplo o guia do desenvolvedor, na seção de `EXPLAIN` em teste.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 16:49:42 · `tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. A correção mexe só em testes e nas bancadas de teste. Nenhuma inserção nova grava em `nota`, e nenhum caminho de produção, job, seed, importação ou webhook foi alterado. As inserções de volume vão para `usuario`, `vinculo`, `artefato`, `atividade_aplicada`, `tentativa_atividade`, `tempo_adicional`, `convocado_da_segunda_chamada`, `contestacao_de_questao` e `entrega` (estado `pendente`). Também entram em `mensagem_tutor`, `sinal_tutor`, `mensagem_agente`, `reivindicacao`, `material` e outras tabelas operacionais. A única inserção em `correcao` já existia (`apps/api/test/arquivo-do-titular.int.test.ts`); a correção só guardou a contagem dela. Tudo roda em transação desfeita, com dado sintético. Todos com autor humano? sim, porque nenhum caminho foi criado nem alterado.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Nenhum fluxo de entrega ou aprovação foi alterado. O volume de `entrega` nasce `pendente`. Os testes que provam a aprovação (`entrega.int.test.ts`, `artefato.int.test.ts`) não foram tocados.

Supervisão do tutor: ok. Não há mudança de comportamento. `tutor-trava-da-prova.int.test.ts` só ganhou volume em `tentativa_atividade` e `convocado_da_segunda_chamada`, no caso do `EXPLAIN`. O `sinal_tutor` semeado no expurgo usa o tipo `travou`, que é dificuldade de aprendizagem e não inferência emocional. O `mensagem_tutor` semeado tem só o texto fixo "Texto sintético de volume".

Autonomia declarada e visível: sim, sem mudança. A governança e o `packages/shared/src/governanca` não foram tocados.

Bloqueantes: nenhum.

O que confirmei no diff:
- Nenhuma asserção de regra de negócio foi retirada. A única linha de `expect` removida é a do volume antigo do `extensao`. Ela foi trocada por uma conferência equivalente e por uma exigência nova: o índice escolhido para a aplicação tem de citar o id dela (`conferirAAplicacaoPeloId`, em `apps/api/src/atividade/extensao.int.test.ts`).
- Nos testes ligados à nota, à correção e à contestação (`lote-da-tela`, `recorrecao`, `gabarito`, `recusa`), a mudança fica só no caso do `EXPLAIN`: volume, `analyze` e `expect` de contagem.
- Nada no diff cria campo, tela ou prompt de nota ou conceito para discursiva e redação (item 8). Nada mexe em indicador, ranking ou chat do professor (item 9).
- `docs/regulacao.md` e a regra 70 não mudaram.
- Não há fotos da tela nesta tarefa, e nenhuma tela foi alterada.

Recomendações:
1. `tirarAsOutrasEscolas`, em `apps/api/test/volume-do-plano.fixture.ts:70-77`, roda `delete ... where escola_id <> $1` com as FKs e os gatilhos desligados. Ela só é segura porque quem chama desfaz a transação. Vale uma checagem dentro da própria função de que há transação aberta, por exemplo um `select txid_current_if_assigned()` ou o estado da transação, para que um uso futuro fora de `begin` não apague o banco de teste compartilhado. Não é tema da regra 70; fica para o `test-engineer` e o `infra-guardian`.
2. O limite que a própria tarefa registra continua valendo. O `analyze` dentro de transação desfeita deixa o `reltuples` inflado até o próximo autovacuum. Convém levar isso ao `docs/runbook.md` ou ao guia do desenvolvedor, para quem investigar um plano instável.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-04 16:49:51 · `tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration. A diferença só mexe em arquivos `*.int.test.ts`, em duas bancadas novas, em `apps/worker/test/queue.fixture.ts` e no `TODO.md`.

Queries verificadas: nenhum repository nem endpoint mudou. Conferi as consultas de semente e de `EXPLAIN` dos 25 arquivos de teste e das duas bancadas:
- Todo volume semeado leva o `escola_id` da escola do caso (e o `ano_letivo_id` quando a tabela tem ano), ou é de escola inventada com `gen_random_uuid()`. Não grava nada no banco compartilhado.
- O `tirarAsOutrasEscolas` apaga as linhas das outras escolas só dentro de uma transação que termina em `rollback` no `finally`:
  - `apps/api/src/atividade/extensao.int.test.ts:598`
  - `apps/api/test/semana-itens.int.test.ts:479`
  - `apps/api/src/atividade/correcao/lote-da-tela.int.test.ts:209`

  A integração roda com `fileParallelism: false`, então nenhuma outra suíte disputa essas linhas.
- O `painel-uso-ia.plano` grava com `commit`, mas no banco descartável do próprio arquivo, que é apagado no `afterAll`.
- Nenhuma asserção de escopo saiu. As linhas removidas são só a troca de `await` por `const x = await` e a retirada do `semearTurmasDoVolume`. As asserções de plano que exigem `escola_id`, `ano_letivo_id` e `turma_id` no vínculo, na tentativa e na extensão continuam.
- No `extensao`, a lista de índices aceitos para `atividade_aplicada` ganhou `atividade_aplicada_escola_id_unico`. Isso não enfraquece o escopo: a lista anterior já aceitava `atividade_aplicada_pkey`, que não tem escola. E o caso ganhou a exigência de o id da aplicação aparecer na condição do índice.

Teste de isolamento: não se aplica a esta tarefa, porque nenhum módulo, repository ou endpoint é novo. Nenhum teste de isolamento existente foi tocado ou enfraquecido.

Bloqueantes: nenhum.

Recomendações:
1. Em `apps/api/src/atividade/extensao.int.test.ts:51`, o `conferirAAplicacaoPeloId` poderia exigir também `escola_id` na condição quando o índice escolhido não for o `pkey`. Assim o plano prova o escopo da aplicação, e não só a busca pelo id. Isso não é regressão, porque a lista anterior já aceitava o `pkey` sem escola.
2. O `tirarAsOutrasEscolas`, em `apps/api/test/volume-do-plano.fixture.ts:70`, faz o plano ser medido com a estatística de uma escola só. Vale escrever no comentário que, por isso, esses três `EXPLAIN` não provam o plano num banco com muitas escolas, e que só a condição do índice continua provando o escopo. O assunto é do `test-engineer`.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 16:50:24 · `tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção de teste sem Tech Spec própria. Ela cumpre o item (F6d, retro, M2) do `TODO.md`, e as duas mudanças além de "volume e `expect`" estão escritas no documento: tirar as linhas das outras escolas e trocar a asserção do `extensao`. A troca no `extensao` não afrouxa a prova. A lista agora aceita o `atividade_aplicada_escola_id_unico`, mas o caso passou a exigir que a condição do índice escolhido cite o id da aplicação, o que antes não exigia.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Recomendações:
1. **O que o `rollback` deixa no banco está descrito pela metade.** Em `tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md:83` o documento diz que o `reltuples` fica maior que o real. Nas três tabelas que passam por `tirarAsOutrasEscolas` (`entrega`, `tentativa_atividade` e `vinculo`) acontece o contrário:
   - O `analyze` conta como mortas as linhas que a própria transação apagou.
   - O `reltuples` e o `relpages` são gravados direto no catálogo, e o `rollback` não desfaz essa parte.
   - Resultado: depois desses casos, o banco acumulado fica com o `reltuples` dessas três tabelas perto de "uma escola mais 4.000", bem abaixo do real, até o próximo autovacuum.

   É o mesmo tipo de rastro que esta correção quer tirar, e é por esse parágrafo que alguém vai começar a investigar o próximo plano instável. Corrija o texto do limite e o comentário de `tirarAsOutrasEscolas` em `apps/api/test/volume-do-plano.fixture.ts:65-69`. Se possível, considere também rodar o `analyze` das linhas da escola numa forma que não grave o número reduzido.
2. **Os `delete` travam as linhas das outras escolas enquanto o caso roda.** Em `apps/api/test/volume-do-plano.fixture.ts:76`, cada `delete from <tabela> where escola_id <> $1` segura essas linhas até o `rollback`. Os arquivos de integração rodam um de cada vez (`fileParallelism: false`), mas um processo do compose que estiver de pé espera nessas linhas durante o caso. Uma linha no comentário da função basta.
3. **Coluna com valor de outra coisa.** Em `apps/worker/test/expurgo-da-escola.int.test.ts`, no `volumeDosLotes`, a linha do `material` grava o id da turma em `disciplina_id`. Com as FKs desligadas funciona, mas confunde quem lê. Use um `gen_random_uuid()`, como nas outras colunas.
4. **Duas formas de conferir o volume.** O `expurgo.int.test.ts` e o `geracao-pela-secao.int.test.ts` conferem com `count(*)` do banco, que o documento diz evitar. Nos dois casos está certo: o `beforeEach` limpa o `job_registro`, e a `habilidade_bncc` vem da carga da migration. Vale dizer isso na tabela da correção, para a exceção não parecer descuido.

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 16:51:24 · `tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md`

VEREDITO: APROVADO

**Cenários exigidos** (correção só de teste; a regra que se prova é que cada `EXPLAIN` exige o índice com o escopo, num plano que não depende do que outras execuções deixaram no banco):
- Caminho feliz: os 27 arquivos com `EXPLAIN` passam tanto num banco novo quanto no banco de teste acumulado.
- Borda, o banco com milhares de escolas de outras execuções (regra 40). Não basta o volume na tabela medida: toda tabela da junção precisa dele, com o `analyze` e um `expect` de que as linhas entraram.
- Borda, empate de custo entre dois índices que começam pela escola (`entrega_ano_idx` contra `entrega_turma_idx`; a tentativa pelo índice do aluno contra a chave única; o vínculo sem a turma).
- Borda, `merge join` cortado mais cedo pela ordem dos ids das turmas (a turma medida é v7, as outras eram sorteadas).
- Permissão e isolamento: as asserções de escopo (`escola_id`, `ano_letivo_id`, `turma_id` na condição do índice) não podem ficar mais fracas.
- Nada pode ficar gravado no banco: o volume entra só na transação desfeita, ou no banco descartável do arquivo.

**Cobertos:**
- **Tabela de arquivos.** As 19 linhas, mais a linha que junta 5 arquivos de uma tabela só, conferidas uma a uma contra o `git diff`. Cada arquivo citado tem a mudança descrita: os 4 casos de `arquivo-do-titular`, os 3 de `expurgo-da-escola`, o `preparar` em `QueueFixtures.explicar` usado por `encerrar-provas`, o volume de `cobertura` passado para a transação desfeita, e o `rollback` de `material-resumo` passado para o `finally`.
- **Sem mutação.** O `git diff` só altera `*.int.test.ts`, as duas bancadas novas, `queue.fixture.ts` e `TODO.md`. Nenhum arquivo de produção mudou, então não há cláusula nova que precise de bloco.
- **Nenhuma asserção de plano removida.** A única linha `-` com `expect` é o `expect` do volume do `extensao`, trocado por outro equivalente. Nenhum `set local enable_*` saiu. Não há `.skip`, `.only`, teste comentado nem `any`.
- **A asserção mudada no `extensao` ficou mais forte, não mais fraca.** A lista antiga já aceitava a `atividade_aplicada_pkey`, só pelo id. Entrou `atividade_aplicada_escola_id_unico` `(escola_id, id)`, e o caso ganhou uma exigência nova: `conferirAAplicacaoPeloId` (`apps/api/src/atividade/extensao.int.test.ts:50-53`) exige o id da aplicação na `Index Cond`. Se o vínculo perder a turma ou a tentativa perder a escola na consulta, `conferirOVinculoPelaTurma` e a conferência de `daTentativa` continuam pegando.
- **`tirarAsOutrasEscolas` não esconde o escopo.** O caso continua exigindo `escola_id` e `turma_id` na `Index Cond`. Sem as outras escolas, o planejador fica ainda menos motivado a escolher índice pela escola, então a retirada não deixa uma consulta sem escopo passar. Ela roda com `replica`, então nada sai em cascata, e termina em `rollback`.
- **O volume se confere pela contagem do próprio `insert`**, e não por um `count(*)` do banco (`semearVolumeDoPlano` exige `LINHAS_DO_VOLUME` em cada tabela pedida). Há duas exceções, e as duas se justificam: `worker/expurgo` faz `count(*)` depois do `limparRegistro()` do `beforeEach`, e `geracao-pela-secao` conta a `habilidade_bncc`, que é carga fixa da migração.
- **Os ids da bancada valem.** `'00' || substr(md5, 3)` dá 32 caracteres hexadecimais, um uuid válido, e ordena antes do v7 da turma medida (`019…`).
- **Execução nesta árvore:**
  - Os casos de `EXPLAIN` de `extensao`, `semana-itens` e `lote-da-tela` (`-t "EXPLAIN"`): 3 de 3 verdes.
  - Os arquivos inteiros de `auditoria-por-alvo`, `aula`, `tenant-resolution.repository` e `tutor-trava-da-prova`: 53 de 53 verdes.
- **IA e concorrência não se aplicam.** Nenhum teste chama modelo, e a correção não toca operação que possa rodar duas vezes ao mesmo tempo.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **O `analyze` dentro de transação desfeita deixa estatística inflada.** Ele grava `reltuples` e `relpages` direto no catálogo, e o `rollback` não desfaz essa parte. A correção espalha isso por cerca de 20 tabelas compartilhadas. Um `EXPLAIN` futuro que junte uma dessas tabelas sem rodar o próprio `analyze` volta a depender do acumulado, só que por outro caminho. O documento registra esse limite. Vale escrever a regra no comentário de `apps/api/test/volume-do-plano.fixture.ts`: todo `EXPLAIN` faz o `analyze` de toda tabela do plano, inclusive das que não semeia.
2. **Nada protege o prefixo `00` das turmas** (`volume-do-plano.fixture.ts:29`). Se alguém trocar por ids sorteados, a falha volta como intermitente no acumulado (8 de 10, medido pela própria correção), e não como vermelho determinístico. Um teste de unidade curto, ou um `expect` na bancada de que as 39 turmas ordenam antes da medida, deixaria isso explícito.
3. **`tirarAsOutrasEscolas` faz um `delete` sem filtro sobre `vinculo` e `tentativa_atividade` das outras escolas**, segurando o lock dessas linhas até o `rollback`. Hoje não há risco, porque a integração roda um arquivo por vez (`fileParallelism: false`) e o compose de teste não tem API nem worker de pé. Se um dia a integração rodar arquivos em paralelo, isso trava os outros arquivos. Vale uma linha no comentário da função.
4. **Texto do documento.** A linha 47 diz que a conferência "não [usa] um `count(*)` do banco", e dois arquivos usam, com motivo. Cite as duas exceções (`worker/expurgo`, depois do `limparRegistro`, e a carga da BNCC em `geracao-pela-secao`) para a validação não tomar isso como contradição.
5. **Nome de coluna em `expurgo-da-escola`.** O volume de `material` grava o `turma_id` em `disciplina_id` (`apps/worker/test/expurgo-da-escola.int.test.ts:125`). Funciona porque as FKs estão desligadas, mas é ruído. Use `gen_random_uuid()` ou a disciplina da escola.

Arquivos de referência:
- tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md
- apps/api/test/volume-do-plano.fixture.ts
- apps/worker/test/volume-de-anos.fixture.ts
- apps/api/src/atividade/extensao.int.test.ts

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 17:36:40 · `tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção só de teste, sem Tech Spec própria. O que entrou nesta rodada são as recomendações da 1ª rodada, e cada uma está registrada no documento da correção: na seção "A bancada se defende", na nova seção "Mutações" e na tabela "Recomendações sem aplicar". As duas que não foram feitas estão no `TODO.md`.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

O que conferi no diff desta rodada:
- **Recusa fora de transação.** `exigirTransacao`, em `apps/api/test/volume-do-plano.fixture.ts:50-53`, roda `savepoint`. Fora de transação o Postgres recusa com o erro 25P01, e a recusa vem antes de qualquer `delete` ou `insert`. O caso novo, em `apps/api/test/volume-do-plano.int.test.ts`, usa um cliente que deixa chegar ao banco só os comandos de controle de transação. Se a recusa for retirada, o caso fica vermelho sem apagar nada do banco compartilhado. Os dois blocos de mutação correspondem a isso.
- **Ordem das turmas.** O `expect` de 39 turmas antes da medida (`volume-do-plano.fixture.ts:68-69`) depende de a turma medida ter id v7. Ela tem: o id da `turma` vem de `uuidv7()`, e os seis chamadores passam a turma da própria bancada. A medida não é intermitente.
- **`conferirAAplicacaoPeloId`.** Quando o plano usa um índice composto, a conferência exige a escola na condição; com a chave primária, basta o id. Isso atende à recomendação do `tenancy-guardian`, e o caso puro novo prova os dois ramos.
- **`expurgo-da-escola`.** O `disciplina_id` do volume de `material` passou a receber `gen_random_uuid()`, e não mais o id da turma.
- **Texto do documento.** O rastro do `analyze` agora diz que o `reltuples` fica abaixo do real nas três tabelas que passam por `tirarAsOutrasEscolas`. As duas exceções ao `count(*)` estão na tabela, cada uma com o motivo. Saiu a linha "Sem mutação" e entrou a seção "Mutações", com 5 blocos.

Recomendações:
1. O caso puro "a conferência da aplicação recusa o índice composto sem a escola…", em `apps/api/src/atividade/extensao.int.test.ts:522-526`, não toca o banco, mas está num arquivo de integração e só roda com o banco de pé. Isso é aceitável enquanto a função for privada ao arquivo. Se ela passar a ser usada fora dele, o caso vai para um teste de unidade.
2. O terceiro bloco de mutação (o prefixo `00`) não tem `falha:`, e na prática quem cai é o novo `expect` da bancada, `volume-do-plano.fixture.ts:69`, não o `EXPLAIN` do caso. Vale declarar `falha:` com esse trecho, para o bloco dizer qual asserção tem de cair.

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 17:37:39 · `tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md`

VEREDITO: APROVADO

Cenários exigidos: só a 2ª rodada, ou seja o diff `93a47137..7d34db16` e as ordens da 1ª rodada. A 1ª não teve bloqueante.
- As duas bancadas recusam quem as chama fora de transação antes de qualquer `delete` ou `insert`, e cada uma das duas recusas tem prova própria.
- O prefixo `00` das turmas está guardado: sem ele o caso fica vermelho sempre, e não de vez em quando.
- `conferirAAplicacaoPeloId` exige `escola_id` na condição quando o índice é composto, e deixa passar a chave primária só com o id. Os dois lados têm prova.
- Cláusula nova tem bloco de mutação.
- A troca do `disciplina_id` no volume de `material` do `expurgo-da-escola` não quebra o arquivo.
- Nenhuma asserção de escopo ficou mais fraca.

Cobertos:
- **Recusa fora de transação** (`apps/api/test/volume-do-plano.int.test.ts`):
  - O `savepoint` roda numa conexão real do pool e devolve o erro real 25P01. O cliente falso só segura o `delete`, o `insert` e o `analyze`, para que a bancada mutada não apague nada do banco compartilhado. Ele não esconde a regra: a recusa vem do Postgres.
  - As duas chamadas estão em ordem que isola cada mutação. No bloco 1, a primeira asserção cai. No bloco 2, a primeira continua verde, porque a outra função ainda recusa, e a segunda cai.
  - `expect(escritas).toEqual([])` confere o resultado.
  - O lado positivo, dentro de transação, está provado pelos sete casos de `EXPLAIN` que chamam a bancada.
- **Prefixo `00`:** `expect(turmas).toEqual([{ antes: TURMAS_DO_VOLUME - 1 }])` fica na bancada, em `volume-do-plano.fixture.ts:68-69`. Com ids sorteados, quase nenhuma das 39 turmas ordenaria antes de um v7 `019…`, então o vermelho do bloco 3 é certo e não depende de sorte. O bloco não tem `falha:`. A linha é opcional em `mutacoes.ts:33`, e a asserção que cai está na bancada, que não é o arquivo de teste citado no bloco.
- **`conferirAAplicacaoPeloId`:** o caso novo, `extensao.int.test.ts:522`, monta o plano sintético dos dois ramos. Os blocos 4 e 5 matam cada ramo e citam a linha do `expect` que tem de cair. O caso real de `EXPLAIN` passa `a.escolaId`.
- **Execução nesta árvore, tudo verde:**
  - `volume-do-plano.int.test.ts` e o caso novo do `extensao`: 2 de 2.
  - Os casos de plano de `extensao`, `semana-itens` e `lote-da-tela`: 3 de 3.
  - Os de `recusa`, `recorrecao` e `tutor-trava-da-prova`, que agora passam pela nova checagem das turmas: 4 de 4.
  - `apps/worker/test/expurgo-da-escola.int.test.ts` inteiro: 154 de 154.
- **Documento:** a seção "Mutações" tem 5 blocos, e o `--faltando` dá 0. A linha "Sem mutação" saiu. Continua certo, porque nenhum arquivo de produção mudou. As duas exceções com `count(*)` estão escritas na tabela, com o motivo. As recomendações recusadas ou levadas ao `TODO.md` estão registradas com o destino.
- Não há `.skip`, `.only`, teste comentado nem `any`. Nenhum teste chama provedor de IA. Concorrência não se aplica: os `delete` dependem de `fileParallelism: false`, e isso está escrito no comentário da função.

Bloqueantes: nenhum.

Recomendações:
1. O cliente falso de `volume-do-plano.int.test.ts:150` devolve `rows: [{ antes: 39 }]` com o 39 escrito à mão. Se `TURMAS_DO_VOLUME` mudar, com a recusa mutada o caso cairia na checagem das turmas, e não no `.rejects`. O vermelho continuaria certo, só que por outro motivo. Vale exportar a constante ou derivar o número dela.
2. `exigirTransacao` prova que há transação aberta, mas não que ela termina em `rollback`. O comentário da função já diz isso, e não há como checar daqui. Fica registrado para a retro, caso alguém reaproveite a bancada num `beforeAll` que faz `commit`.

Arquivos:
- apps/api/test/volume-do-plano.fixture.ts
- apps/api/test/volume-do-plano.int.test.ts
- apps/api/src/atividade/extensao.int.test.ts
- tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md
