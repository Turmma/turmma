# Correção — os `EXPLAIN` dos testes de integração desempatavam o plano pelo que o banco tinha acumulado

**Origem:** `TODO.md`, "Da retrospectiva da F6d", item (F6d, retro, M2): cinco correções do mesmo tipo em nove dias (23/11, 28/11 duas, 01/12 duas) e o C2 da F6b.
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- `test-engineer`, `infra-guardian` e `revisor-geral` vieram do PEDIDO do Orquestrador; os outros três, do `portao-local.ts revisores`, que lista quem o caminho pede. -->

## Sintoma

Um `EXPLAIN` que passa num banco e cai em outro, sem mudança na consulta. Reproduzido de novo nesta auditoria no caso do acompanhamento da prova (`apps/api/src/atividade/extensao.int.test.ts`), já corrigido em 28/11 e em 01/12: o arquivo como estava no `HEAD`, rodado sobre o banco de teste acumulado, caiu em 3 de 3 execuções:

```
AssertionError: atividade_aplicada: … Index Scan vinculo vinculo_turma_idx ((escola_id = …) AND (ano_letivo_id = …) AND (estado = 'confirmado'::text)) > … 
```

O vínculo entra sem a turma na condição do índice, e o caso exige `escola_id`, `ano_letivo_id` e `turma_id`.

Depois do volume nas junções, os 27 arquivos passaram num banco novo (653 de 653) e três casos caíram na segunda passada, sobre o acumulado: `semana-itens` e `lote-da-tela` (a subconsulta do lote entrou pelo `entrega_ano_idx`, e não pelo `entrega_turma_idx`) e `extensao` (a tentativa entrou pelo `tentativa_atividade_aluno_idx`, e não pela chave única). Os mesmos três arquivos **como estavam no `HEAD`** também caem nesse banco, em 2 de 2 execuções.

O primeiro portão desta correção ainda caiu nesse caso do `extensao`, no lote dos arquivos alterados, com o mesmo plano: o vínculo pelo `vinculo_turma_idx` sem a turma na condição, num `merge join`.

## Fora desta correção

Nada.

## Causa

Empate de custo do planejador. Cada caso semeava volume só na tabela medida, ou em nenhuma; as outras tabelas da junção ficavam com as poucas linhas da fixture ou com o que as outras suítes tinham deixado (`ano_letivo`, `artefato`, `usuario`, `vinculo`, `disciplina`, `execucao_agente`). Com uma tabela da junção quase vazia, dois caminhos custam o mesmo, e quem desempata é a estatística acumulada, ou o banco novo da esteira.

Nos três casos da segunda passada, mais volume não basta. O índice exigido concorre com outro que também começa pela escola, e a estimativa do planejador multiplica a seletividade da escola pela do ano (ou pela do aluno): com muitas escolas pequenas no acumulado, os dois caem a uma linha estimada, empatam, e desempata o tamanho que cada índice ganhou com as inserções desfeitas.

A queda do portão tinha uma causa a mais, medida no banco acumulado com os custos impressos: `atividade_aplicada.turma_id` tinha um valor só, o da turma medida, que também era o menor `vinculo.turma_id` da transação (id v7, `01a2…`; as turmas do volume eram sorteadas e quase todas ordenavam depois). O planejador estima que o `merge join` pela turma para quando passa do maior valor do outro lado: o índice do vínculo **sem** a turma na condição, que lido inteiro custaria 6.033, saía por 184, o mesmo que entrar pela turma.

A auditoria mediu, para cada `EXPLAIN` dos 27 arquivos de `grep -rl -i explain --include='*.int.test.ts' apps packages infra`, as linhas e o `reltuples` de cada tabela do plano num banco novo.

## Teste que reproduz

`apps/api/src/atividade/extensao.int.test.ts › a extensão de tempo e o acompanhamento da prova › acompanhar › o EXPLAIN da consulta do repository entra pelos índices: …`: vermelho no arquivo do `HEAD` (3 de 3 sobre o banco acumulado, a saída acima) e verde com a mudança. Com ele, sobre o banco acumulado, `apps/api/test/semana-itens.int.test.ts` e `apps/api/src/atividade/correcao/lote-da-tela.int.test.ts`, no caso do `EXPLAIN` de cada um.

A queda do portão se reproduz no banco acumulado com a retirada do vínculo e as turmas sorteadas: 8 de 10 execuções vermelhas no caso do `extensao`; com as turmas em `00`, 10 de 10 verdes. Num banco novo ela não se repetiu (o lote duas vezes e o caso 50 vezes, verdes); o que prova a causa é o acumulado, com o mesmo plano.

**Estabilidade (teste intermitente):** na versão final, sobre o banco acumulado, o caso do `EXPLAIN` de `extensao`, o de `semana-itens` e o de `lote-da-tela`, cada um rodado sozinho **dez vezes seguidas**: 10 de 10 verdes nos três. Os 27 arquivos juntos, sobre o acumulado: 653 de 653. Os seis que importam a bancada de volume, mais o `gabarito`, num banco novo, três vezes: 144 de 144. A suíte de integração inteira rodou uma vez, antes do ajuste das turmas: 4777 de 4778; a que caiu foi `atividade/pulso/pulso.int.test.ts` ("parado 40 min e de volta…"), que não é `EXPLAIN` nem foi alterada aqui, e passa sozinha (arquivo inteiro, 15 de 15). O limite da tentativa lá veio 492 s maior que a queda semeada; a hipótese, não provada, é uma queda real gravada por um arquivo anterior da mesma passada.

## Correção

Só teste. Em cada caso, o volume entra nas tabelas que faltavam, com o `analyze` delas e o `expect` de que as linhas entraram (pela contagem do próprio `insert`, e não por um `count(*)` do banco, que o acumulado satisfaria; há duas exceções, com motivo, ditas na tabela). As asserções de plano e os `set local enable_*` que já existiam continuam; a única asserção mudada é a do `extensao`, descrita abaixo.

| Arquivo | O que passou a ter volume ou `expect` |
|---|---|
| `atividade/contestacao/recusa` | `usuario`, `vinculo`, `artefato`, `atividade_aplicada`, `tentativa_atividade`, `tempo_adicional`, `entrega` |
| `atividade/correcao/lote-da-tela` | `usuario`, `vinculo`, `artefato`, `tentativa_atividade`, `tempo_adicional`, `contestacao_de_questao` |
| `atividade/correcao/recorrecao` | `artefato`, `atividade_aplicada` |
| `atividade/gabarito/gabarito` | `expect` do volume que já havia |
| `atividade/extensao` | `usuario`, `vinculo`, `artefato`, `indisponibilidade` (no lugar das 40 turmas de 01/12); a conferência da aplicação pelo id virou `conferirAAplicacaoPeloId` (o caso passou do limite de complexidade do lint) |
| `tutor/tutor-trava-da-prova` | `tentativa_atividade`, `convocado_da_segunda_chamada` |
| `semana-itens` | `vinculo`, `artefato` |
| `arquivo-do-titular` (4 casos) | `lista_nome`; `expect` nos outros três |
| `worker/expurgo-da-escola` (3 casos) | `mensagem_tutor`, `sinal_tutor`, `mensagem_agente`, `artefato`, `ano_letivo`, `reivindicacao`, `material`, `licenca_de_material`, `vinculo`, `pedido_titular`, `expurgo_execucao`; `expect` no que já havia |
| `worker/encerrar-provas` | `ano_letivo`, na transação desfeita do próprio `explain` (`QueueFixtures.explicar` ganhou o `preparar`); `expect` do volume do `beforeAll` |
| `worker/expurgo-de-acesso` | `registro_acesso`, `sessao`, `acesso_operacao`, `sessao_operador` |
| `cobertura` | `disciplina`, `material`, `material_serie`, `execucao_agente`, `licenca_de_material`; o volume do caso, que ficava gravado no banco a cada execução, passou para a transação desfeita |
| `geracao-pela-secao` | `analyze` e `expect` da `habilidade_bncc`; `expect` das seções. O da `habilidade_bncc` é um `count(*)` do banco, porque o volume dela é a carga real, que a migration grava |
| `sessao/tenant/tenant-resolution.repository` | `sessao` |
| `material-resumo` | `auditoria`; o `rollback` foi para o `finally`, para o `expect` que falhe não devolver a conexão em transação |
| `db/schema/auditoria-por-alvo` | `auditoria` (a tabela estava vazia) |
| `db/schema/aula` | `aula` |
| `painel-uso-ia.plano` | `rede`, `escola`, `configuracao_operacional_escola`, `uso_infra_diario`, `ano_letivo`, `usuario`, `vinculo`, no banco descartável do arquivo |
| `ia/orcamento-do-mes.plano`, `ia/execucao-interrompida`, `despachante/janela`, `despachante/slots` | uma tabela só: `expect` do volume |
| `worker/expurgo` | uma tabela só: `expect` do volume, por `count(*)` do `job_registro`, que vale porque o `beforeEach` o limpa antes de gravar (`limparRegistro`) |

Sem mudança, entre os 27: `governanca-consumo.plano` (só `consumo_ia`, e o caso já exige a faixa de linhas lidas), `despachante/queue-gauge` (só `job_registro`, e a própria medição exige os 5.000), `worker/classificacao-agendada` (não roda `EXPLAIN`: lê a definição do índice) e `ia/orcamento-do-mes.repository` (a palavra só aparece em comentário).

**As turmas do volume ordenam antes da medida.** Na bancada, as outras 39 turmas começam por `00`, e a medida (v7) fica depois delas: o `merge join` pela turma teria de ler todas antes de chegar nela.

**A bancada se defende (ordem da 1ª rodada).** `semearVolumeDoPlano` e `tirarAsOutrasEscolas` recusam quem as chama fora de uma transação (`exigirTransacao`, por `savepoint`; o `rollback` continua sendo de quem chama), e a bancada exige que as 39 outras turmas ordenem antes da medida. O caso novo está em `apps/api/test/volume-do-plano.int.test.ts`. No `expurgo-da-escola`, o `disciplina_id` do volume de `material` deixou de receber o id da turma.

**As linhas das outras escolas, em três casos.** `semana-itens` e `lote-da-tela` (na `entrega`) e `extensao` (na `tentativa_atividade` e no `vinculo`) apagam, só dentro da transação desfeita, as linhas das outras escolas antes do `analyze` (`tirarAsOutrasEscolas`). A estatística passa a ser a de uma escola com o volume dela, qualquer que seja o acumulado. Nenhum índice é escondido e nenhuma asserção muda por isso. No `vinculo`: com 150 mil vínculos de 2.000 outras escolas semeados na transação e as turmas sorteadas, o caso caía sem a retirada e passava com ela; com as turmas em `00` ele passa das duas formas (3 de 3 cada). A retirada fica para a estatística do vínculo não depender do acumulado. Sozinha, sem o `00`, ela não bastava (2 de 10 no acumulado).

**A asserção que mudou, no `extensao`.** Com o volume, a aplicação passou a entrar pelo `atividade_aplicada_escola_id_unico` `(escola_id, id)`, que a lista não tinha: para achar uma linha pelo id, os cinco índices únicos que levam o id empatam, e volume nenhum desempata. A lista passou a ter os cinco, e o caso ganhou a exigência que antes não fazia: a condição do índice escolhido cita o id da aplicação, e a escola quando o índice não é a chave primária.

**Limites.**

- `pulso_da_api` tem uma linha só por restrição (índice único em `((true))`): não há volume possível.
- `despachante/janela`, `despachante/slots`, `worker/expurgo` e o `beforeAll` de `worker/encerrar-provas` continuam gravando o volume que já gravavam (o repository lê de outra conexão), e limpando como já limpavam.
- O `analyze` dentro de transação desfeita grava `reltuples` e `relpages` direto no catálogo, e o `rollback` não desfaz essa parte, que fica até o próximo autovacuum. Nas tabelas que só recebem volume, o `reltuples` fica **maior** que o real. Nas três que passam por `tirarAsOutrasEscolas` (`entrega`, `tentativa_atividade` e `vinculo`) o `analyze` conta como mortas as linhas que a própria transação apagou, e o `reltuples` fica no tamanho de "uma escola mais o volume", bem **abaixo** do real num banco acumulado grande (no `vinculo`, depois do caso do `extensao` sobre um banco pouco acumulado: `reltuples` 4.012, com 13 linhas vivas). Quem investigar um plano instável neste banco começa por aí.
- Os três casos que apagam as linhas das outras escolas medem o plano com a estatística de uma escola só: não provam o plano num banco com muitas escolas, e o escopo continua provado pela condição do índice.
- O volume desfaz o empate para o tamanho de hoje do banco de teste; não foi provado com um acumulado muito maior.

## Mutações

--faltando: 0 linhas (5 blocos, 0 motivos)

Só mudou arquivo de teste e bancada de teste; nenhum código de produção, nenhuma migration, nenhum índice. Os blocos provam o que a ordem da 1ª rodada acrescentou. O caso da recusa não deixa `delete` nem `insert` chegar ao banco, para a bancada mutada não apagar nada.

```mutacao
arquivo: apps/api/test/volume-do-plano.fixture.ts
teste: apps/api/test/volume-do-plano.int.test.ts › fora de uma transação recusa antes de apagar ou gravar linha no banco compartilhado
falha: tirarAsOutrasEscolas(cliente, onde.escolaId, ['vinculo'])).rejects
   tabelas: ReadonlyArray<'entrega' | 'tentativa_atividade' | 'vinculo'>,
 ): Promise<void> {
-  await exigirTransacao(cliente)
+  // sem a recusa
```

```mutacao
arquivo: apps/api/test/volume-do-plano.fixture.ts
teste: apps/api/test/volume-do-plano.int.test.ts › fora de uma transação recusa antes de apagar ou gravar linha no banco compartilhado
falha: semearVolumeDoPlano(cliente, onde, ['vinculo'])).rejects
   tabelas: ReadonlyArray<keyof typeof INSERCOES>,
 ): Promise<void> {
-  await exigirTransacao(cliente)
+  // sem a recusa
```

```mutacao
arquivo: apps/api/test/volume-do-plano.fixture.ts
teste: apps/api/src/atividade/extensao.int.test.ts › o `EXPLAIN` da consulta do repository entra pelos índices
-  select n, $1::uuid as escola, $2::uuid as ano, case when n % ${String(TURMAS_DO_VOLUME)} = 0 then $3::uuid else ('00' || substr(md5($6::text || 'turma' || (n % ${String(TURMAS_DO_VOLUME)})), 3))::uuid end as turma,
+  select n, $1::uuid as escola, $2::uuid as ano, case when n % ${String(TURMAS_DO_VOLUME)} = 0 then $3::uuid else md5($6::text || 'turma' || (n % ${String(TURMAS_DO_VOLUME)}))::uuid end as turma,
```

```mutacao
arquivo: apps/api/src/atividade/extensao.int.test.ts
teste: apps/api/src/atividade/extensao.int.test.ts › a conferência da aplicação recusa o índice composto sem a escola na condição
falha: plano('atividade_aplicada_escola_id_unico'), 'plano', 'e', 'x')).toThrow()
-  if (daAplicacao?.['Index Name'] !== 'atividade_aplicada_pkey') expect(condicao, resumo).toContain(`(escola_id = '${escolaId}'::uuid)`)
+  void escolaId
```

```mutacao
arquivo: apps/api/src/atividade/extensao.int.test.ts
teste: apps/api/src/atividade/extensao.int.test.ts › a conferência da aplicação recusa o índice composto sem a escola na condição
falha: not.toThrow()
-  if (daAplicacao?.['Index Name'] !== 'atividade_aplicada_pkey') expect(condicao, resumo).toContain(`(escola_id = '${escolaId}'::uuid)`)
+  expect(condicao, resumo).toContain(`(escola_id = '${escolaId}'::uuid)`)
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian (1ª) | `worker/expurgo`: o `expect` do volume usa `count(*)` do `job_registro` inteiro, que o acumulado satisfaria; contar só o que o `beforeEach` gravou | Recusada: o acumulado não chega ao `expect`. O `beforeEach` chama `bancada.limparRegistro()` (`queue.fixture.ts`, `delete from job_registro`) antes de gravar; `revisor-geral` e `test-engineer` leram o mesmo. A linha citada (435) não existe no arquivo. A exceção passa a estar escrita no documento (item 9) |
| infra-guardian (1ª), conformidade-reviewer (1ª) | Levar a nota do `analyze` em transação desfeita ao guia do desenvolvedor ou ao `docs/runbook.md` | `TODO.md`: nenhum dos dois documentos é tocado por esta correção |
| revisor-geral (1ª) | "Se possível, considere também rodar o `analyze` das linhas da escola numa forma que não grave o número reduzido" | `TODO.md`: muda o modo como o plano dos três casos é medido, não é ajuste de poucas linhas. O texto do rastro é corrigido agora (item 1) |
| revisor-geral (2ª) | O caso puro "a conferência da aplicação recusa o índice composto sem a escola…" não toca o banco e está num arquivo de integração; se a função passar a ser usada fora dele, o caso vai para um teste de unidade | Recusada: nada a fazer agora. O próprio revisor diz que "isso é aceitável enquanto a função for privada ao arquivo", e ela é |
| revisor-geral (2ª) | Declarar `falha:` no terceiro bloco de mutação (o prefixo `00`) com o trecho do `expect` novo da bancada | Recusada: o `expect` que cai está na bancada, e o `tools/processo/mutacoes.ts` lê o trecho de `falha:` no arquivo de teste do bloco e recusa o que não existe nele. A linha é opcional (`test-engineer`, 2ª) |
| test-engineer (2ª) | O cliente falso de `volume-do-plano.int.test.ts` devolve `antes: 39` escrito à mão; exportar `TURMAS_DO_VOLUME` ou derivar o número dela | `TODO.md` |
| test-engineer (2ª) | `exigirTransacao` prova que há transação aberta, não que ela termina em `rollback`; fica registrado para a retro, caso alguém reaproveite a bancada num `beforeAll` com `commit` | `TODO.md`, para a retro |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 16:49:00 | 2026-12-04 16:49:37 | `privacy-guardian` | 1 | APROVADO | a9c2b90be2ef4635e |
| 2026-12-04 16:48:46 | 2026-12-04 16:49:40 | `infra-guardian` | 1 | APROVADO | abdd63c5a6df9db7a |
| 2026-12-04 16:49:04 | 2026-12-04 16:49:42 | `conformidade-reviewer` | 1 | APROVADO | a812f506f3f38aafd |
| 2026-12-04 16:48:55 | 2026-12-04 16:49:51 | `tenancy-guardian` | 1 | APROVADO | a3cc464bf28fab27a |
| 2026-12-04 16:48:51 | 2026-12-04 16:50:24 | `revisor-geral` | 1 | APROVADO | a1f21bda7428fad0e |
| 2026-12-04 16:48:42 | 2026-12-04 16:51:24 | `test-engineer` | 1 | APROVADO | a4162c47937a5605c |
| 2026-12-04 17:35:58 | 2026-12-04 17:36:40 | `revisor-geral` | 2 | APROVADO | a293765c245565b55 |
| 2026-12-04 17:35:53 | 2026-12-04 17:37:39 | `test-engineer` | 2 | APROVADO | a16c808be497e5454 |
