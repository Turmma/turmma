# Achados das revisões — `tasks/correcoes/2026-12-01-plano-da-trava-da-prova.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-01 23:36:42 · `tasks/correcoes/2026-12-01-plano-da-trava-da-prova.md`

VEREDITO: APROVADO
Tabelas verificadas: `artefato` e `atividade_aplicada`. A correção só insere dados nelas, dentro da transação do teste, e não cria tabela nem migration. Os 4000 artefatos levam `escola_id` e `ano_letivo_id` da escola A e são desfeitos pelo `rollback` do `finally`, então nada fica no banco.
Queries verificadas: `TutorDoAlunoRepository.consultaDasAvaliativasAbertas`, sem mudança no código de produção. O `EXPLAIN` roda o SQL e os parâmetros que o repository gera dentro de `comoPessoa(a, aluno, 'aluno', ...)`, então o escopo vem do contexto autenticado. A asserção continua exigindo um índice da `atividade_aplicada` com `escola_id.*turma_id` na condição e proíbe varrer a tabela inteira (`apps/api/src/tutor/tutor-trava-da-prova.int.test.ts:499-501`). A prova do escopo pela escola não ficou mais fraca.
Teste de isolamento: presente e efetivo. Os casos escola A contra escola B do mesmo arquivo não mudaram (por exemplo, `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts:443-453`). Esta correção não cria módulo nem consulta nova que peça teste de isolamento próprio.
Bloqueantes: nenhum
Recomendações:
- `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts:481`: a consulta já devolve a contagem `aplicacoes`, mas o teste só confere `artefatos`. Conferir também `aplicacoes` = `'4000'` garante que o volume de aplicações existe, que é o outro lado do mesmo empate de custo.
- `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts:469`: todos os artefatos de volume ficam na turma do teste (`$3`), enquanto 39 de cada 40 aplicações caem em turmas aleatórias. Não vaza nada, porque tudo é da escola A e é desfeito no `rollback`. Mesmo assim, gerar a turma do artefato junto com a da aplicação deixaria o volume mais parecido com uma escola real e menos sujeito a mudar a estatística da turma do teste.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-01 23:36:43 · `tasks/correcoes/2026-12-01-plano-da-trava-da-prova.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A mudança está só no teste `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts` (linhas 462 a 483). Ela grava 4000 linhas de `artefato` com o título sintético `'Artefato de volume ' || n`, com `conteudo` reduzido a `{"tipo":"atividade_objetiva"}` e com escola, ano, turma, disciplina e autor da própria fixture. Não muda migration, coluna nem código de produção.

Fora da tabela de dados do docs/lgpd.md: nada. Não entra campo novo.

Autorização por objeto: ok. Não muda rota, repository nem consulta. O teste continua lendo a consulta pelo `comoPessoa(a, aluno, 'aluno', …)`, com o escopo do contexto, e só confere o plano dela.

Logs: limpos. O único texto novo que sai é a mensagem da asserção (`resumo`). Ela traz o tipo de nó, a tabela, o índice e a condição do índice, que tem só UUIDs de escola, ano e turma. Não aparece nome, matrícula nem conteúdo.

Auditoria: não se aplica. Não há leitura por coordenação ou rede, exportação, nota, permissão nem aprovação de saída de IA.

Envio externo: nenhum. O teste não chama modelo.

Seed/fixture: sintético. O volume vive só dentro da transação que o `finally` desfaz com `rollback` (linha 503), e nada fica no banco. O `session_replication_role = replica` também fica preso a essa transação (`set local`).

Bloqueantes: nenhum.

Recomendações:
- O `cliente.query<{ artefatos: string }>` (linha 465) não declara no tipo a coluna `aplicacoes`, embora a consulta a devolva, e só os artefatos são conferidos. Se o `expect` cobrisse também `aplicacoes === '4000'`, o teste provaria o volume inteiro de que a explicação do plano depende. É questão de cobertura do teste e cabe ao `test-engineer`, não à regra 20.

Pergunta de fechamento: esta correção não muda nada no que o sistema guarda sobre um aluno nem para onde isso vai, então a resposta continua a mesma de antes dela.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-01 23:36:50 · `tasks/correcoes/2026-12-01-plano-da-trava-da-prova.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

O que conferi:
- Só mudou o teste `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts`, entre as linhas 461 e 483. Não há código de produção, migration nem índice, então a linha `**Sem mutação:**` do documento está certa.
- A causa descrita no documento bate com a consulta. `consultaDasAvaliativasAbertas` (em `apps/api/src/tutor/tutor.repository.ts:243-274`) liga o `artefato` por escola, ano e id. Com o `artefato` quase vazio, o banco entra por ele e usa o `atividade_aplicada_artefato_idx`, um índice em escola e artefato que não leva a turma.
- A prova não ficou mais fraca. O caso continua exigindo um índice da `atividade_aplicada` com `escola_id` e `turma_id`, e nenhuma leitura da tabela inteira. Os 4000 artefatos inseridos são conferidos antes de ler o plano, e tudo é desfeito pelo `rollback` no `finally`.
- O insert passa pelas regras da tabela `artefato`: os campos obrigatórios estão preenchidos e as checagens de tipo, título e conteúdo são atendidas. As chaves estrangeiras ficam desligadas pelo `session_replication_role = replica`, só dentro da transação, como o caso já fazia antes.
- O tamanho do volume semeado não estoura nenhum limite do processo. O documento registra a reprodução no banco acumulado, a estabilidade (10 de 10) e o arquivo inteiro rodado com `EDUCA_BANCO_NOVO=1`.

Recomendações:
- Linha 477: a consulta devolve a coluna `aplicacoes` e nada a confere. Ou se confere também (`toBe('4000')`), ou se tira a coluna, para não ficar valor calculado e ignorado.
- Linha 469: todos os 4000 artefatos recebem a turma do teste (`$3`), enquanto as aplicações se espalham por quarenta turmas. Hoje isso não muda o plano, porque a consulta não filtra o `artefato` pela turma. Mas, se um dia filtrar, esse volume vai pender para a turma do teste sem ninguém perceber. Dar ao artefato a mesma turma da aplicação dele deixaria o volume mais parecido com uma escola de verdade.
- Linhas 462 e 463: o comentário em duas linhas muito longas, com a frase cortada no meio ("o que o banco novo da esteira / tem"), fica difícil de ler. Uma frase por linha resolve.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-01 23:36:50 · `tasks/correcoes/2026-12-01-plano-da-trava-da-prova.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A mudança está só em `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts` e não grava em `Nota`, nem nesse caminho nem em nenhum outro. Todos com autor humano? Não se aplica; nenhum caminho foi criado ou alterado.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. Nenhum fluxo de saída de IA foi tocado.
Supervisão do tutor: ok. O que o caso testa é o plano da consulta que trava o Tutor durante a prova. A consulta de produção não mudou, e a prova do índice continua tão exigente quanto antes.
Autonomia declarada e visível: sim. Nada nesta tarefa mexe nisso.
Bloqueantes: nenhum

O que olhei no diff, pela regra 70:
- **Só teste, tudo desfeito.** Os 4000 artefatos e as 4000 aplicações são gravados dentro da transação aberta com `begin`, e o `finally` faz `rollback` (linhas 459 a 503). Nada fica no banco. Por isso não há artefato "pendente" sem aprovação nem registro sintético que alguma tela ou a auditoria possam ler depois.
- **Nada de discursiva nem redação (D55, item 2a).** Os artefatos semeados são `tipo = 'atividade_objetiva'`, e o `conteudo` é só `{"tipo":"atividade_objetiva"}`. Não há texto de aluno, devolutiva, nota, conceito nem pontuação.
- **`session_replication_role = replica`** já estava no caso. Ele desliga as chaves estrangeiras e os gatilhos só durante a transação local, que é desfeita, e não afeta nenhuma trilha de auditoria fora dela.
- **A prova do item 4 e da D70 não afrouxou.** O caso ainda exige um índice da `atividade_aplicada` que comece por `escola_id` e `turma_id`, e nenhuma varredura sequencial dela. O novo `expect(volume.rows[0]?.artefatos).toBe('4000')` também impede que o volume falhe sem ninguém perceber.
- **Itens 7, 8 e 9:** a tarefa não toca métrica de professor, tela nem inferência sobre o aluno.

Recomendações:
- O `select` devolve também a contagem de `aplicacoes`, mas o caso só confere `artefatos`. Conferir também `aplicacoes === '4000'` deixaria o volume das duas tabelas provado, e o plano depende dos dois. É cobertura extra e não bloqueia.

Arquivos auditados:
- apps/api/src/tutor/tutor-trava-da-prova.int.test.ts
- tasks/correcoes/2026-12-01-plano-da-trava-da-prova.md

## infra-guardian · 1ª rodada · APROVADO · 2026-12-01 23:36:53 · `tasks/correcoes/2026-12-01-plano-da-trava-da-prova.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança é só de teste, no `EXPLAIN` da trava do Tutor. Não muda código de produção, migration nem índice.
Rate limit: ok. A tarefa não muda nada de rate limit.
Fila e prioridade: ok. A tarefa não muda nada de fila.
Concorrência: protegida. A tarefa não muda escrita de produção.
Índice e paginação: ok. O caso continua exigindo um índice de `atividade_aplicada` com `escola_id` e `turma_id` na condição, e proíbe `Seq Scan` nessa tabela. Rodei o caso aqui (`-t "desce pela turma"`) e ficou verde.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. O caso da latência medida (`duracaoDaTravaDoTutor`) não foi mexido.
Bloqueantes: nenhum.
Recomendações:
- `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts:468`: os 4000 artefatos de volume ficam todos em `turma_id = $3`, mas só uma aplicação em quarenta é dessa turma. Isso não acontece na produção, e o planejador pode ser levado a outro caminho. Seria melhor dar ao artefato a mesma turma da aplicação: gerar o `turma_id` em `ids` e usá-lo nos dois `insert`. Assim o volume fica parecido com uma escola real.
- O `select` devolve `aplicacoes` e o teste não confere esse valor. Conferir também `aplicacoes = '4000'` ou tirar a coluna.

## test-engineer · 1ª rodada · APROVADO · 2026-12-01 23:37:13 · `tasks/correcoes/2026-12-01-plano-da-trava-da-prova.md`

VEREDITO: APROVADO

**Cenários exigidos:** Esta correção mexe só no teste. O teste é o caso de latência em `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts` (regra 80, item 10). Ele precisa provar duas coisas: a consulta das provas abertas da turma usa um índice da `atividade_aplicada` que começa por `escola_id` e `turma_id`, e nunca varre a tabela inteira. E precisa provar isso do mesmo jeito em três bancos: o banco novo da esteira, o banco limpo do portão (`EDUCA_BANCO_NOVO=1`) e o banco acumulado da máquina (regra 40, a parte sobre o ambiente de teste). Permissão, isolamento e concorrência não se aplicam aqui. A tarefa não muda código de produção, e o isolamento entre escolas dessa consulta já é provado pelos casos de `o escopo (regra 10)` (linhas 421 a 454), que não mudaram.

**Cobertos:**
- **O motivo do vermelho bate com a correção.** A consulta (`tutor.repository.ts:243-274`) liga o `artefato` à aplicação só por escola, ano e id. Com quase nenhum artefato naquela escola e ano, o banco escolhe começar pelo `artefato` e descer pelo `atividade_aplicada_artefato_idx`, que não usa a turma. A correção cria 4000 artefatos e liga cada uma das 4000 aplicações a um deles, numa só instrução com `with`, e roda `analyze artefato`. Assim o caminho pelo artefato deixa de ser o mais barato e o plano não depende mais do que as outras suítes deixaram no banco.
- **A prova não ficou mais frouxa.** As linhas 499 a 501 seguem exigindo um `Index Cond` com `escola_id.*turma_id` e nenhuma varredura sequencial da `atividade_aplicada`. O teste continua ficando vermelho se o índice da turma sumir ou se a consulta deixar de filtrar pela turma.
- **O volume é conferido.** `expect(volume.rows[0]?.artefatos).toBe('4000')` (linha 481) impede que uma inserção vazia deixe o problema voltar sem ninguém ver.
- **Nada fica no banco.** Tudo roda dentro da transação que o `finally` desfaz com `rollback` (linha 503).
- **"Sem mutação" está justificado.** O diff só toca o arquivo de teste.
- **Rodei o caso sozinho** (`npx vitest run --project integracao … -t "desce pela turma"`): passou, 1 de 1.
- **Nada proibido.** Sem `.skip`, sem teste comentado, sem mock e sem provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
- Linha 481: conferir também `aplicacoes` (`toBe('4000')`), além de `artefatos`. Hoje as duas inserções saem dos mesmos ids, então o risco é pequeno. Mesmo assim, conferir as duas tira a dúvida de quem ler o teste.
- Linhas 482 e 483: o `analyze` dentro da transação desfeita deixa as estimativas de tamanho do `artefato` e da `atividade_aplicada` maiores do que a tabela real até o próximo autovacuum, porque o `rollback` não desfaz essa parte. A `atividade_aplicada` já ficava assim antes; agora o `artefato` também fica. Vale uma linha no comentário, para quem um dia investigar outro plano instável nesse banco.
- Linhas 462 e 463: o comentário passa da largura das linhas vizinhas. É só arrumação.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-01 23:47:19 · `tasks/correcoes/2026-12-01-plano-da-trava-da-prova.md`

VEREDITO: APROVADO

Escopo: respeitado. Só o caso de latência em `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts` mudou. Não há código de produção, migration nem índice no diff.

Aderência à Tech Spec: ok. A correção mexe só no teste e não toca a arquitetura. O parágrafo "Correção" de `tasks/correcoes/2026-12-01-plano-da-trava-da-prova.md` descreve o que a árvore tem: os dois `expect` de contagem, o artefato na turma da aplicação e o aviso sobre o `analyze`.

Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)").

As três correções exigidas na rodada 1 foram feitas:
- **Contagem das aplicações:** o `expect` exige agora `{ artefatos: '4000', aplicacoes: '4000' }` (linha 482). Assim o empate não volta calado se uma das duas inserções falhar.
- **Turma do artefato:** o `turma_id` é sorteado uma vez por linha na CTE `ids`, e o artefato e a aplicação usam esse mesmo valor. Como `ids` é lida duas vezes, o Postgres a calcula uma vez só, e a turma não muda entre as duas inserções. Uma linha em quarenta continua sendo a turma do teste.
- **Comentário:** está em frases curtas, e há uma linha dizendo que o `analyze` fica valendo depois do `rollback`.

Bloqueantes: nenhum.

Recomendações:
- **Concordância no comentário:** na linha 483, "maiores que a real" deveria ser "maiores que as reais", porque o sujeito são as estimativas das duas tabelas.
- **Tempo verbal da "Causa":** a seção "Causa" do documento ("com `artefato_id` aleatório, e **nenhum artefato**") descreve o teste antes da correção, mas no presente. Dizer "semeava" evita ler isso como o estado atual.

## test-engineer · 2ª rodada · APROVADO · 2026-12-01 23:47:32 · `tasks/correcoes/2026-12-01-plano-da-trava-da-prova.md`

VEREDITO: APROVADO

**Cenários exigidos:** esta é uma correção que mexe só no teste. Por isso, nesta rodada eu precisava conferir três coisas: que o caso da latência (regra 80, item 10) continua exigindo que a consulta use o índice da aplicação com `escola_id` e `turma_id`, sem varredura sequencial; que o volume semeado existe de fato antes de o plano ser lido; e que as três correções pedidas pela ordem foram feitas.

**Cobertos:**
- **A contagem de `aplicacoes` agora também é conferida.** Em `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts:483`, o `expect(volume.rows[0]).toEqual({ artefatos: '4000', aplicacoes: '4000' })` faz o caso cair se uma das duas inserções voltar vazia.
- **Cada artefato tem a turma da sua aplicação.** A turma agora é sorteada uma vez só, no `with` chamado `ids` (linha 467), e as duas inserções leem esse mesmo valor (linhas 470 e 474). Como esse `with` é lido duas vezes e usa `gen_random_uuid()`, o Postgres calcula cada linha uma vez e não sorteia de novo em cada inserção. Assim, uma em cada quarenta linhas continua na turma do teste, nas duas tabelas.
- **Os comentários foram divididos em frases curtas** (linhas 462 a 464), e há um comentário sobre o `analyze` dentro da transação desfeita (linhas 484 e 485). Esse comentário ocupa duas linhas, não uma, mas cumpre o que foi pedido.
- **A asserção não ficou mais fraca.** `enable_seqscan` e `enable_bitmapscan` continuam desligados, e o caso continua exigindo o índice com a turma.
- **O documento da correção bate com o código.** O parágrafo "Correção" descreve as duas contagens, a turma igual entre artefato e aplicação e o efeito do `analyze`. A falta de bloco em "Mutações" está certa, porque não há cláusula nova de produção, só arquivo de teste.
- **O teste passa.** `npx vitest run --project integracao apps/api/src/tutor/tutor-trava-da-prova.int.test.ts` deu 30 de 30 verdes.

**Bloqueantes:** nenhum.

**Recomendações:**
- A seção "Recomendações sem aplicar" do documento ainda diz "Nenhuma ainda.". Agora que as recomendações da 1ª rodada foram todas aplicadas, poderia dizer apenas "Nenhuma".
