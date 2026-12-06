# Tarefa 5.0 — O aluno grava o texto, e nada confirmado se perde

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 4.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

`PUT /v1/atividades-aplicadas/:id/discursivas/:numero` grava o texto do aluno com a `sequencia`, recusa sob a trava o que passa
do limite, do tempo ou do encerramento, e a manhã de segunda em redação passa no cenário de carga.

## Contexto necessário

- `techspec.md` §4 (a linha do `PUT` do aluno), §5.3, §6, §7 ("Log"), §7c inteira
- `prd.md` RF8, RF9, §7 (tempo que acaba no meio da redação; aluno transferido)
- `cenarios.md` §1 (RF8, menos as linhas de tela; RF9 das duas primeiras e "emoji"; a borda do transferido), §2 (o `PUT` do
  aluno), §3 ("Texto em duas abas", "Texto × encerramento", o lado do `PUT`), §5 ("Log", "Carga")
- `revisao-spec.md`, rodada 5: os números do limite por escola, o critério que reprova WAL, autovacuum e multixact, o alerta
  por `http_route`
- `.claude/rules/10`, `20` (itens 9 e 11), `80` (itens 1, 6, 7, 10)
- Código: `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` — `responder` (por volta da 284–299: aplicação
  `for share`, tentativa `for update`, `venceu`, `limiteDaTentativaDoAluno`), que este `PUT` segue linha a linha

## Subtarefas

- [x] 5.1 — `apps/api/src/atividade/discursiva/`: controller, service e repository do `PUT` do aluno, registrados em
  `atividade.module.ts`; `numero` fora das discursivas é 404
- [x] 5.2 — A ordem de `responder`: aplicação `for share`, tentativa `for update`; recusa enviada e encerrada
  (`ATIVIDADE_ENCERRADA`), limite vencido pelo relógio do banco (`TEMPO_ESGOTADO`), `TEXTO_ACIMA_DO_LIMITE` contando pontos de
  código como o web; `on conflict … where excluded.sequencia > sequencia`; devolve `{ sequencia }` gravada
- [x] 5.3 — Log só com ids, também nos recusados; o corpo do erro não ecoa o texto
- [x] 5.4 — A rota no `prova-put-p95.yaml` (por `http_route`) e no parágrafo "Salvamento de resposta de prova lento" do runbook
- [x] 5.5 — `infra/k6/prova-online.js`: o grupo em redação (texto crescendo até o limite, até 6 `PUT` por minuto, o último minuto a
  cada 5 s com todos juntos, a API fora por 90 s); o conferidor lê zero texto perdido contra `resposta_discursiva` e o WAL por
  minuto; a conta contra `LIMITE_REQ_USUARIO_MIN` e `LIMITE_REQ_ESCOLA_MIN`
  (`packages/core/src/rate-limit/rate-limiter.ts`), com os números, vai na coluna "Caso" da linha [C]
- [x] 5.6 — Testes e a corrida da carga

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/discursiva/resposta-discursiva.controller.ts` | novo |
| `apps/api/src/atividade/discursiva/resposta-discursiva.service.ts` | novo |
| `apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts` | novo |
| `apps/api/src/atividade/atividade.module.ts` | alterado |
| `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` | novo |
| `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts` | novo |
| `infra/k6/prova-online.js` | alterado |
| `infra/scripts/conferir-carga-prova.ts` | alterado |
| `infra/test/carga-prova.test.ts` | alterado |
| `infra/grafana/alertas/prova-put-p95.yaml` | alterado |
| `docs/runbook.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| texto gravado e relido em `prova` | integração | RF8 | texto e `sequencia` | `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` › gravar e reler › o texto gravado volta em `prova` com a `sequencia`…; › a `sequencia` menor ou igual não troca o gravado… |
| depois do limite | integração | `TEMPO_ESGOTADO`, nada gravado; vale o anterior | limite pelo relógio do banco, não do cliente | `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` › o que se recusa › depois do limite, pelo relógio do banco, é TEMPO_ESGOTADO… |
| depois do envio; depois do encerramento sem relógio | integração | `ATIVIDADE_ENCERRADA` | | `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` › o que se recusa › depois do envio do aluno é ATIVIDADE_ENCERRADA… |
| antes da janela; sem tentativa | integração | recusado como a objetiva | | `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` › o que se recusa › antes da janela e sem tentativa começada responde como a objetiva… |
| 1.501 na de 1.500, por `fetch` direto | integração | `TEXTO_ACIMA_DO_LIMITE` | 1.500 passa | `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` › o que se recusa › 1.501 caracteres na discursiva de 1.500 é TEXTO_ACIMA_DO_LIMITE… |
| 1.500 emojis passam, 1.501 recusados; acento composto | integração | a contagem por pontos de código, a mesma função do `packages/shared` que o web usa | | `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` › o que se recusa › a contagem é a de `countCaracteres`, por pontos de código… |
| transferido | integração | o `PUT` depois de sair da turma é recusado, nada gravado | o colega que segue na turma grava | `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` › o que se recusa › o aluno transferido para outra turma não grava mais… |
| duas abas, `sequencia` 7 e 5, nas duas ordens | integração | fica o 7 | o primeiro segura a tentativa `for update`; o outro, esperado com `esperarNaTrava` pela consulta da tentativa | `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` › as corridas, com a ordem forçada › duas abas: a de `sequencia` 7 segura a tentativa… (as duas ordens, `it.each`) |
| texto × encerramento, nas duas ordens | integração | recusado; ou entra | | `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` › as corridas › texto × encerramento…; › encerramento × texto…; e › texto × envio… |
| log da gravação aceita | integração | só ids, sem o texto (a sentinela) | | `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` › o texto não vai a log nem volta no erro › a gravação aceita, a repetida e a atrasada não escrevem o texto em log nenhum; › nenhuma auditoria da escola leva o texto do aluno… |
| log dos três recusados | integração | sem o texto | o corpo do erro sem o texto | `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` › o texto não vai a log nem volta no erro › as três recusas registram o erro sem o texto… |
| isolamento do `PUT` (§2) e o professor nele | integração | 404 igual, nada gravado | o `numero` de uma objetiva | `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts` › a escola B, a outra turma, sem vínculo, o vínculo pendente, contestado ou movido…; › o número de uma objetiva…; › o professor da turma e a coordenação não escrevem…; › a escola sem ano letivo em curso… |
| repository no contexto da escola A com os ids da B; com a aplicação do ano anterior | integração | não acha nada | tirar o `eq(escolaId)` ou o `eq(anoLetivoId)` deixa vermelho | `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts` › no repository, o contexto da escola A com os ids da B, e o do ano em curso com a aplicação do ano anterior, não acham nada |
| carga [C] | k6 | p95 ≤ 500 ms fora da volta, `LIMITE_DA_VOLTA_S`, zero texto perdido, WAL por minuto | o último minuto com todos | **06/12/2026, 00:26 (`npm run carga:prova -- --redacao`, 11 min), verde, mas com a máquina em uso: sem as condições de registro do runbook (três outros projetos do compose de pé, `educa-teste`, `-1` e `-3`; load de 1 min 5 a 6 em 12 núcleos); vale como ensaio, e a corrida de registro fica para a máquina calma.** 2.100 alunos em redação de 5.000 caracteres (10 escolas × 6 turmas × 35), as duas APIs fora por 90 s (lacuna medida de 92 s). PUT no fluxo normal: p95 45 ms (teto 500 ms); na volta, sem teto, p95 7,2 s; a fila mais lenta esvaziou 6 s depois da queda (teto 60 s); 0 PUT e 0 chamada de começar, tempo ou enviar falharam fora da queda. Zero texto perdido: 2.100 textos completos confirmados e 2.100 no banco, em 2.100 linhas, de 2.100 alunos; soma das sequências 99.700 no cliente e 99.700 no banco (80.479 gravações confirmadas). WAL por minuto: 11, 26, 31, 1, 39, 72 e 179 MB; o mais pesado 179 MB (teto 205 MB). Autovacuum: 5 vezes na `resposta_discursiva` e 3 na TOAST; 77.106 versões mortas na TOAST e 179 MB no fim; multixact 3.498 (teto 400 mil). Taxa: o k6 mandou cerca de 189 PUT/s no total e 310 req/s com os `GET` do tempo; por usuário, 6 PUT + 2 `GET` do tempo = 8 req/min, e 14 no último minuto (12 PUT a cada 5 s + 2), contra `LIMITE_REQ_USUARIO_MIN` = 120; por escola, 210 alunos = 1.680 req/min, e 2.940 no último minuto, contra `LIMITE_REQ_ESCOLA_MIN` = 30.000 (`.env.example`). As 26.274 chamadas que falharam foram todas na queda (`put_falhas_fora_da_queda` 0). A primeira corrida do dia (00:00) reprovou (1.980 PUT e 1.563 outras chamadas falharam fora da queda, fila de 177 s). Foi a única em que o k6 baixou a imagem na partida, e a hipótese é que os tokens, de 10 min, chegaram velhos; não foi confirmada, porque o status das falhas não era registrado (o resumo por status e código, `contarOsErrosDaApi`, entrou depois). Os revisores (`infra-guardian`, `test-engineer`) explicam a primeira: o serviço `k6` está no profile `carga`, o `up --wait` não baixa a imagem, e ela só vinha no `compose run`, depois dos tokens e com a queda contando; o driver agora baixa a imagem (`compose pull k6`) antes de qualquer token. A hipótese anterior fica. A segunda, com a imagem já local, é a acima. |

## Como testar

- Gravação e corridas: `apps/api/src/atividade/atividade.int.test.ts › a resposta é gravada de forma idempotente…` (173) e
  `› 5 e 7 ao mesmo tempo, nas duas ordens, deixam a 7…` (216).
- Tempo e encerramento: `apps/api/src/atividade/prova-online-aluno.int.test.ts › um minuto antes do limite grava…` (268) e
  `› (c) enviar × responder…` (318).
- Transferido: `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › o transferido depois da prova…` (406).
- Montagem: `apps/api/test/atividade.fixture.ts`; corrida: `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`).
- Comando: `npx vitest run --project integracao apps/api/src/atividade/discursiva/`; a carga, `npm run carga:prova`, com a máquina
  calma ("Quando a carga vale como registro", `docs/runbook.md`); a coluna "Caso" da linha [C] leva data, números e a condição.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

A cadência e o espelho no navegador (12.0); o encerramento contando as pendentes (6.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| O critério que reprova WAL, autovacuum e multixact: o WAL do minuto mais pesado (janela de 60 s sobre amostras de 5 s) cabe em `max_wal_size` ÷ minutos do `checkpoint_timeout` (204,8 MB no compose); o autovacuum passa ao menos uma vez pela `resposta_discursiva` e pela TOAST dela; os multixacts da corrida, vezes 1.000, cabem em `autovacuum_multixact_freeze_max_age` (400 mil por corrida). As versões mortas e o tamanho da tabela saem no relatório, sem teto | `revisao-spec.md` (rodadas 4 e 5) deixou o critério aberto, e a Tech Spec §7c e o `cenarios.md` §5 só pedem o WAL por minuto no relatório. Os números saem da configuração do banco do cenário, e não de um valor escolhido para passar | `techspec.md` §7c, o parágrafo depois da tabela; `cenarios.md` §5, a linha "Carga: o grupo em redação" |
| O grupo em redação é uma corrida própria (`npm run carga:prova -- --redacao`, 2.100 alunos em redação, o pior caso da §7c); a da objetiva continua como era. Pede o driver `infra/scripts/carga-prova.ts`, fora dos arquivos previstos: aplica a redação de cada turma, amostra o WAL e lê a `resposta_discursiva` | o k6 só põe alunos em prova que o driver aplicou, e a medida do banco (textos, WAL, autovacuum, multixact) é dele | `techspec.md` §7c, o parágrafo depois da tabela; `cenarios.md` §5, a linha "Carga: o grupo em redação" |
| O último minuto é o dos segundos 360 a 420, depois da janela da volta (330 s); antes dele, uma gravação a cada 10 s (6 por minuto), contada da entrada de cada aluno | para o p95 do último minuto contar no fluxo normal, e não na volta da queda | `techspec.md` §7c, o parágrafo depois da tabela; `cenarios.md` §5, a linha "Carga: o grupo em redação" |
| `minha-atividade.repository.ts` (`lockParaEscrever`, e `comecar` que diz se a tentativa nasceu), `minha-atividade.service.ts` (`limiteDaTentativaDoAluno` e `recusarNoPapel` exportados; `comecar` não lê textos de tentativa que acabou de nascer), `rotas-de-prova.guard.ts` (o comentário), `atividade.fixture.ts`, `input-boundary-late-modules.int.test.ts` (a rota na lista da fronteira de entrada) e `alertas.test.ts` (a expressão do alerta, que ele fixa): arquivos fora da lista | o alcance e a trava do `PUT` ficam onde já estão para a objetiva; a leitura dos textos no `comecar` e a fronteira de entrada eram pendências do `TODO.md` com dono na 5.0 | `cenarios.md: não descreve` (nenhuma regra nova: a decisão é onde o código mora) |
| O resumo dos erros das APIs por status e código (`contarOsErrosDaApi`, impresso quando o cenário reprova) | o k6 só conta as falhas fora da queda, e sem o status e o código a causa de uma reprovação não aparece | `cenarios.md: não descreve` (diagnóstico do script, sem regra nova) |

## Mutações

--faltando: 26 linhas (70 blocos, 8 motivos)

Sem bloco próprio, com o motivo (as 26 que o `--faltando` lista estão nos itens 1, 2, 4, 5 e 7):

- `if (ficou === undefined) throw new InvariantException('texto da discursiva não gravado')`: inalcançável, porque quem grava segura a tentativa `for update` e a linha que recusou o `where` está lá.
- `.where(` (`consultaDaSequenciaGravada`): cada argumento do `and` tem o bloco dele.
- `({ emS }) => de !== undefined` e `de === undefined` (`janelaDoWal`): só estreitam o tipo; sem amostra em `inicio` também não há a que fecha.
- O relatório (`descreverARedacao`: o `?? 0` de um resumo ausente e o `-` sem janela de WAL): é texto lido por gente; o veredito sem resumo e sem janela tem os blocos dele.
- O driver, `infra/scripts/carga-prova.ts` (a redação aplicada por turma, as leituras do banco e seus `??`, o `opcao`, o `parar` chamado duas vezes, o grupo sem medição, o título da corrida e a leitura do `--redacao` e dos controles): só roda com o compose de carga, e quem o prova é a corrida da linha [C].
- `conteudo.discursivas === undefined` (`textosDasDiscursivas`): só poupa uma ida ao banco na prova sem discursiva; sem a condição a consulta volta vazia e a resposta é a mesma (o motivo é o da 4.0).
- O resumo dos erros das APIs (`contarOsErrosDaApi`, em `conferir-carga-prova.ts`, e `escreverOsErrosDaApi` e a condição que o chama, em `carga-prova.ts`): saída de diagnóstico, impressa só quando o cenário reprova, e fora do veredito; `contarOsErrosDaApi` tem o caso `os erros das APIs na corrida` em `carga-prova.test.ts`, e a chamada só roda com o compose da carga de pé.
- `recusarNoPapel(atividade.modo)` (`RespostaDiscursivaService.escrever`): defesa em profundidade, sem mutação que o teste distinga. A rota não aplica discursiva no papel (`MODO_INVALIDO`) e o banco não deixa o modo mudar depois de gravado ("o modo e as versões da aplicação não mudam…"), então a aplicação em papel nunca tem discursiva e o `numero` já responde o 404, com a linha ou sem ela; antes de a ordem das duas conferências ser invertida (item 1 da rodada 1) o estado `encerrada` a tornava observável, e o caso `a prova no papel responde como a que o aluno não alcança` continua provando o que a rota entrega.
- A subida do compose e o `pull` da imagem do `k6` (`subirOCompose`, em `carga-prova.ts`): só rodam com o Docker e o compose da carga de pé, como o resto do driver; o que reprova é o código de saída de cada comando, e não há como exercê-lo na unidade.

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › 1.501 caracteres na discursiva de 1.500 é TEXTO_ACIMA_DO_LIMITE sem gravar, e 1.500 passa; o limite é o da questão pedida
-    const objetivas = sql`jsonb_array_length(${artefato.conteudo} -> 'questoes')`
+    const objetivas = sql`0`
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › a medida limpa passa, sem nenhuma resposta de objetiva no banco; o p95, a fila da volta, a falha fora da queda e a queda continuam valendo
-  if (k6.putFalhasForaDaQueda > 0) reprovacoes.push(reprovar('put_falhou_fora_da_queda', `${String(k6.putFalhasForaDaQueda)} PUT falharam fora da janela da queda`))
+  if (k6.putFalhasForaDaQueda < 0) reprovacoes.push(reprovar('put_falhou_fora_da_queda', `${String(k6.putFalhasForaDaQueda)} PUT falharam fora da janela da queda`))
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › a medida limpa passa, sem nenhuma resposta de objetiva no banco; o p95, a fila da volta, a falha fora da queda e a queda continuam valendo
-  if (k6.respostasInesperadas > 0) reprovacoes.push(reprovar('resposta_inesperada', `${String(k6.respostasInesperadas)} chamadas (começar, tempo ou enviar) falharam fora da janela da queda`))
+  if (k6.respostasInesperadas < 0) reprovacoes.push(reprovar('resposta_inesperada', `${String(k6.respostasInesperadas)} chamadas (começar, tempo ou enviar) falharam fora da janela da queda`))
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › sem um minuto inteiro de WAL medido, a medida não diz nada
-  if (de === undefined || ate === undefined) return undefined
+  if (de === undefined) return undefined
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › o pico do WAL é o de qualquer janela de um minuto, e não só o dos minutos cheios; o relatório lista um minuto depois do outro
-  return amostras.flatMap((_, inicio) => janelaDoWal(amostras, inicio)?.mb ?? [])
+  return amostras.flatMap((_, inicio) => janelaDoWal(amostras, inicio)?.mb ?? 0)
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › sem resumo do k6, ou sem nenhuma resposta, a medida não diz nada
-  if (k6 === undefined || k6.putFluxoNormalP95Ms === undefined || k6.respostasEnviadas === 0) return [reprovar('sem_amostra', 'o k6 não deixou resumo, ou nenhuma resposta foi enviada: a medida não diz nada')]
+  if (k6.putFluxoNormalP95Ms === undefined || k6.respostasEnviadas === 0) return [reprovar('sem_amostra', 'o k6 não deixou resumo, ou nenhuma resposta foi enviada: a medida não diz nada')]
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › sem resumo do k6, ou sem nenhuma resposta, a medida não diz nada
-  if (k6 === undefined || k6.putFluxoNormalP95Ms === undefined || k6.respostasEnviadas === 0) return [reprovar('sem_amostra', 'o k6 não deixou resumo, ou nenhuma resposta foi enviada: a medida não diz nada')]
+  if (k6 === undefined || k6.respostasEnviadas === 0) return [reprovar('sem_amostra', 'o k6 não deixou resumo, ou nenhuma resposta foi enviada: a medida não diz nada')]
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › sem resumo do k6, ou sem nenhuma resposta, a medida não diz nada
-  if (k6 === undefined || k6.putFluxoNormalP95Ms === undefined || k6.respostasEnviadas === 0) return [reprovar('sem_amostra', 'o k6 não deixou resumo, ou nenhuma resposta foi enviada: a medida não diz nada')]
+  if (k6 === undefined || k6.putFluxoNormalP95Ms === undefined) return [reprovar('sem_amostra', 'o k6 não deixou resumo, ou nenhuma resposta foi enviada: a medida não diz nada')]
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › a descrição traz os textos, o WAL por minuto, o autovacuum e o multixact
-  const oQueSeGravou = redacao === undefined ? [`  respostas: ${String(k6?.respostasEnviadas ?? 0)} enviadas pelo cliente, ${String(medida.respostasGravadas)} gravadas, ${String(RESPOSTAS_ESPERADAS)} esperadas`] : descreverARedacao(k6, redacao)
+  const oQueSeGravou = redacao !== undefined ? [`  respostas: ${String(k6?.respostasEnviadas ?? 0)} enviadas pelo cliente, ${String(medida.respostasGravadas)} gravadas, ${String(RESPOSTAS_ESPERADAS)} esperadas`] : descreverARedacao(k6, redacao)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › a escola B, a outra turma, sem vínculo, o vínculo pendente, contestado ou movido, o ano anterior e o id malformado respondem o 404 do inexistente, na `prova` e no `PUT`, sem gravar
-      if (atividade === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+      if (atividade === undefined) throw new DomainException(ErrorCode.ATIVIDADE_ENCERRADA)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › depois do envio do aluno é ATIVIDADE_ENCERRADA, e depois do encerramento de uma atividade sem relógio também
-      if (atividade.estado !== 'aberta') throw new DomainException(ErrorCode.ATIVIDADE_ENCERRADA)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › o número de uma objetiva, o que passa da última discursiva e o que não é número respondem o mesmo 404, sem gravar
-      if (atividade.limiteDeCaracteres === null) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › texto × envio: com o envio segurado, a gravação espera a trava da tentativa e é ATIVIDADE_ENCERRADA, sem gravar
-      const tentativa = await atividades.tentativaTravada(id)
+      const tentativa = await atividades.tentativa(id)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › antes da janela e sem tentativa começada responde como a objetiva, sem gravar e sem começar a tentativa
-      if (tentativa === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+      if (tentativa === undefined) throw new DomainException(ErrorCode.ATIVIDADE_ENCERRADA)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › depois do envio do aluno é ATIVIDADE_ENCERRADA, e depois do encerramento de uma atividade sem relógio também
-      if (tentativa.enviadaEm !== null) throw new DomainException(ErrorCode.ATIVIDADE_ENCERRADA)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › depois do limite, pelo relógio do banco, é TEMPO_ESGOTADO e vale o texto anterior; a indisponibilidade devolve o tempo
-      if (venceu(await limiteDaTentativaDoAluno(tx, id, tentativa), tentativa.agora)) throw new DomainException(ErrorCode.TEMPO_ESGOTADO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › depois do limite, pelo relógio do banco, é TEMPO_ESGOTADO e vale o texto anterior; a indisponibilidade devolve o tempo
-      if (venceu(await limiteDaTentativaDoAluno(tx, id, tentativa), tentativa.agora)) throw new DomainException(ErrorCode.TEMPO_ESGOTADO)
+      if (venceu(await limiteDaTentativaDoAluno(tx, id, tentativa), new Date())) throw new DomainException(ErrorCode.TEMPO_ESGOTADO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › depois do limite, pelo relógio do banco, é TEMPO_ESGOTADO e vale o texto anterior; a indisponibilidade devolve o tempo
-      if (venceu(await limiteDaTentativaDoAluno(tx, id, tentativa), tentativa.agora)) throw new DomainException(ErrorCode.TEMPO_ESGOTADO)
+      if (venceu(tentativa.limiteBaseEm, tentativa.agora)) throw new DomainException(ErrorCode.TEMPO_ESGOTADO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › 1.501 caracteres na discursiva de 1.500 é TEXTO_ACIMA_DO_LIMITE sem gravar, e 1.500 passa; o limite é o da questão pedida
-      if (countCaracteres(texto) > atividade.limiteDeCaracteres) throw new DomainException(ErrorCode.TEXTO_ACIMA_DO_LIMITE)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › a contagem é a de `countCaracteres`, por pontos de código: 1.500 emojis passam e 1.501 não; o acento composto conta dois; a redação leva 5.000 emojis
-      if (countCaracteres(texto) > atividade.limiteDeCaracteres) throw new DomainException(ErrorCode.TEXTO_ACIMA_DO_LIMITE)
+      if (texto.length > atividade.limiteDeCaracteres) throw new DomainException(ErrorCode.TEXTO_ACIMA_DO_LIMITE)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › 1.501 caracteres na discursiva de 1.500 é TEXTO_ACIMA_DO_LIMITE sem gravar, e 1.500 passa; o limite é o da questão pedida
-      if (countCaracteres(texto) > atividade.limiteDeCaracteres) throw new DomainException(ErrorCode.TEXTO_ACIMA_DO_LIMITE)
+      if (countCaracteres(texto) >= atividade.limiteDeCaracteres) throw new DomainException(ErrorCode.TEXTO_ACIMA_DO_LIMITE)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › a gravação aceita, a repetida e a atrasada não escrevem o texto em log nenhum
falha: expect(escrito).not.toContain(sentinela)
-      return new RespostaDiscursivaRepository(tx).save(id, numero, texto, sequencia)
+      console.log(texto)
+      return new RespostaDiscursivaRepository(tx).save(id, numero, texto, sequencia)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › as três recusas registram o erro sem o texto, e o corpo do erro não o ecoa
falha: expect(escrito).not.toContain(sentinela)
-      if (countCaracteres(texto) > atividade.limiteDeCaracteres) throw new DomainException(ErrorCode.TEXTO_ACIMA_DO_LIMITE)
+      console.log(texto)
+      if (countCaracteres(texto) > atividade.limiteDeCaracteres) throw new DomainException(ErrorCode.TEXTO_ACIMA_DO_LIMITE)
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › o número de uma objetiva, o que passa da última discursiva e o que não é número respondem o mesmo 404, sem gravar
-        limiteDeCaracteres: sql<number | null>`case when ${numero}::int > ${objetivas} then (${artefato.conteudo} -> 'discursivas' -> (${numero}::int - 1 - ${objetivas}) ->> 'limiteDeCaracteres')::int end`,
+        limiteDeCaracteres: sql<number | null>`(${artefato.conteudo} -> 'discursivas' -> (${numero}::int - 1 - ${objetivas}) ->> 'limiteDeCaracteres')::int`,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › 1.501 caracteres na discursiva de 1.500 é TEXTO_ACIMA_DO_LIMITE sem gravar, e 1.500 passa; o limite é o da questão pedida
-        limiteDeCaracteres: sql<number | null>`case when ${numero}::int > ${objetivas} then (${artefato.conteudo} -> 'discursivas' -> (${numero}::int - 1 - ${objetivas}) ->> 'limiteDeCaracteres')::int end`,
+        limiteDeCaracteres: sql<number | null>`case when ${numero}::int > ${objetivas} then (${artefato.conteudo} -> 'discursivas' -> (${numero}::int - ${objetivas}) ->> 'limiteDeCaracteres')::int end`,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola A com os ids da B, e o do ano em curso com a aplicação do ano anterior, não acham nada
         limiteDeCaracteres: sql<number | null>`case when ${numero}::int > ${objetivas} then (${artefato.conteudo} -> 'discursivas' -> (${numero}::int - 1 - ${objetivas}) ->> 'limiteDeCaracteres')::int end`,
       })
       .from(atividadeAplicada)
       .innerJoin(artefato, artefatoDaAplicacao)
-      .where(and(this.#daMinhaTurma(), eq(atividadeAplicada.id, id)))
+      .where(eq(atividadeAplicada.id, id))
       .for('share', { of: atividadeAplicada })
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola A com os ids da B, e o do ano em curso com a aplicação do ano anterior, não acham nada
         limiteDeCaracteres: sql<number | null>`case when ${numero}::int > ${objetivas} then (${artefato.conteudo} -> 'discursivas' -> (${numero}::int - 1 - ${objetivas}) ->> 'limiteDeCaracteres')::int end`,
       })
       .from(atividadeAplicada)
       .innerJoin(artefato, artefatoDaAplicacao)
-      .where(and(this.#daMinhaTurma(), eq(atividadeAplicada.id, id)))
+      .where(this.#daMinhaTurma())
       .for('share', { of: atividadeAplicada })
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › texto × encerramento: com o encerramento segurado, a gravação espera a trava da aplicação e é ATIVIDADE_ENCERRADA, sem gravar
         limiteDeCaracteres: sql<number | null>`case when ${numero}::int > ${objetivas} then (${artefato.conteudo} -> 'discursivas' -> (${numero}::int - 1 - ${objetivas}) ->> 'limiteDeCaracteres')::int end`,
       })
       .from(atividadeAplicada)
       .innerJoin(artefato, artefatoDaAplicacao)
       .where(and(this.#daMinhaTurma(), eq(atividadeAplicada.id, id)))
-      .for('share', { of: atividadeAplicada })
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › encerramento × texto: com a gravação segurada, o encerramento espera, e o texto entra antes de a atividade encerrar
         limiteDeCaracteres: sql<number | null>`case when ${numero}::int > ${objetivas} then (${artefato.conteudo} -> 'discursivas' -> (${numero}::int - 1 - ${objetivas}) ->> 'limiteDeCaracteres')::int end`,
       })
       .from(atividadeAplicada)
       .innerJoin(artefato, artefatoDaAplicacao)
       .where(and(this.#daMinhaTurma(), eq(atividadeAplicada.id, id)))
-      .for('share', { of: atividadeAplicada })
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › duas abas: a de `sequencia`
-        setWhere: sql`excluded.sequencia > ${respostaDiscursiva.sequencia}`,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › a `sequencia` menor ou igual não troca o gravado e devolve a que ficou; o horário só anda quando o texto troca
-        setWhere: sql`excluded.sequencia > ${respostaDiscursiva.sequencia}`,
+        setWhere: sql`excluded.sequencia >= ${respostaDiscursiva.sequencia}`,
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › o texto gravado volta em `prova` com a `sequencia`; o mais novo troca o anterior, e é uma linha por questão
-        set: { texto: sql`excluded.texto`, sequencia: sql`excluded.sequencia`, respondidaEm: sql`now()` },
+        set: { sequencia: sql`excluded.sequencia`, respondidaEm: sql`now()` },
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › o texto gravado volta em `prova` com a `sequencia`; o mais novo troca o anterior, e é uma linha por questão
-        set: { texto: sql`excluded.texto`, sequencia: sql`excluded.sequencia`, respondidaEm: sql`now()` },
+        set: { texto: sql`excluded.texto`, respondidaEm: sql`now()` },
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › a `sequencia` menor ou igual não troca o gravado e devolve a que ficou; o horário só anda quando o texto troca
-        set: { texto: sql`excluded.texto`, sequencia: sql`excluded.sequencia`, respondidaEm: sql`now()` },
+        set: { texto: sql`excluded.texto`, sequencia: sql`excluded.sequencia` },
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › a `sequencia` menor ou igual não troca o gravado e devolve a que ficou; o horário só anda quando o texto troca
-    const ficou = gravada?.sequencia ?? (await this.sequenciaGravada(atividadeAplicadaId, numero))
+    const ficou = gravada?.sequencia ?? sequencia
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola A com os ids da B, e o do ano em curso com a aplicação do ano anterior, não acham nada
-          eq(respostaDiscursiva.escolaId, requireEscolaId()),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola A com os ids da B, e o do ano em curso com a aplicação do ano anterior, não acham nada
-          eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola A com os ids da B, e o do ano em curso com a aplicação do ano anterior, não acham nada
-          eq(respostaDiscursiva.atividadeAplicadaId, atividadeAplicadaId),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola A com os ids da B, e o do ano em curso com a aplicação do ano anterior, não acham nada
-          eq(respostaDiscursiva.alunoId, requestSessao().usuarioId),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › no repository, o contexto da escola A com os ids da B, e o do ano em curso com a aplicação do ano anterior, não acham nada
-          eq(respostaDiscursiva.numero, numero),
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.controller.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › a 29 s o texto é aceito; a 31 s é 503, antes de gravar e igual para um id que não existe; o tique volta e ele é aceito de novo
-  @UseGuards(RotasDeProvaGuard)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.controller.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › o número de uma objetiva, o que passa da última discursiva e o que não é número respondem o mesmo 404, sem gravar
-    @Param('numero', new ZodValidationPipe(questaoDoCaminhoSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) numero: number,
+    @Param('numero', new ZodValidationPipe(questaoDoCaminhoSchema)) numero: number,
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › o aluno que não teve o texto completo confirmado reprova, mesmo com o banco igual ao que o cliente confirmou
-  if (k6.textosFinaisConfirmados !== ALUNOS_DA_PROVA) {
+  if (k6.textosFinaisConfirmados < 0) {
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › zero texto perdido: a linha que falta, o texto incompleto no banco e a `sequencia` atrás da confirmada reprovam
-  if (banco.linhas !== ALUNOS_DA_PROVA || banco.textosCompletos !== k6.textosFinaisConfirmados || banco.somaDasSequencias !== k6.sequenciasConfirmadas) {
+  if (banco.textosCompletos !== k6.textosFinaisConfirmados || banco.somaDasSequencias !== k6.sequenciasConfirmadas) {
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › zero texto perdido: a linha que falta, o texto incompleto no banco e a `sequencia` atrás da confirmada reprovam
-  if (banco.linhas !== ALUNOS_DA_PROVA || banco.textosCompletos !== k6.textosFinaisConfirmados || banco.somaDasSequencias !== k6.sequenciasConfirmadas) {
+  if (banco.linhas !== ALUNOS_DA_PROVA || banco.somaDasSequencias !== k6.sequenciasConfirmadas) {
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › zero texto perdido: a linha que falta, o texto incompleto no banco e a `sequencia` atrás da confirmada reprovam
-  if (banco.linhas !== ALUNOS_DA_PROVA || banco.textosCompletos !== k6.textosFinaisConfirmados || banco.somaDasSequencias !== k6.sequenciasConfirmadas) {
+  if (banco.linhas !== ALUNOS_DA_PROVA || banco.textosCompletos !== k6.textosFinaisConfirmados) {
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › sem um minuto inteiro de WAL medido, a medida não diz nada
-  if (janelas.length === 0) return [reprovar('sem_amostra', 'o WAL não foi medido por um minuto inteiro: a medida não diz nada')]
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › o autovacuum que não passou pela tabela, ou pela TOAST dela, reprova
-  if (banco.autovacuumDaTabela === 0 || banco.autovacuumDaToast === 0) {
+  if (banco.autovacuumDaToast === 0) {
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › o autovacuum que não passou pela tabela, ou pela TOAST dela, reprova
-  if (banco.autovacuumDaTabela === 0 || banco.autovacuumDaToast === 0) {
+  if (banco.autovacuumDaTabela === 0) {
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › o minuto mais pesado de WAL acima do `max_wal_size` dividido pelos minutos do `checkpoint_timeout` reprova; no teto passa
-  if (pico > teto) reprovacoes.push(reprovar('wal_por_minuto', `o minuto mais pesado gerou ${String(Math.round(pico))} MB de WAL, e o teto é ${String(Math.round(teto))} MB (\`max_wal_size\` dividido pelos minutos do \`checkpoint_timeout\`)`))
+  if (pico >= teto) reprovacoes.push(reprovar('wal_por_minuto', `o minuto mais pesado gerou ${String(Math.round(pico))} MB de WAL, e o teto é ${String(Math.round(teto))} MB (\`max_wal_size\` dividido pelos minutos do \`checkpoint_timeout\`)`))
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › o minuto mais pesado de WAL acima do `max_wal_size` dividido pelos minutos do `checkpoint_timeout` reprova; no teto passa
-  if (pico > teto) reprovacoes.push(reprovar('wal_por_minuto', `o minuto mais pesado gerou ${String(Math.round(pico))} MB de WAL, e o teto é ${String(Math.round(teto))} MB (\`max_wal_size\` dividido pelos minutos do \`checkpoint_timeout\`)`))
+  if (pico > teto * 2) reprovacoes.push(reprovar('wal_por_minuto', `o minuto mais pesado gerou ${String(Math.round(pico))} MB de WAL, e o teto é ${String(Math.round(teto))} MB (\`max_wal_size\` dividido pelos minutos do \`checkpoint_timeout\`)`))
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › o multixact consumido além de mil provas assim até o vacuum forçado reprova; no teto passa
-  if (banco.multixacts > tetoDeMultixacts) reprovacoes.push(reprovar('multixact', `o cenário consumiu ${String(banco.multixacts)} multixacts, e o teto é ${String(Math.round(tetoDeMultixacts))} (${String(PROVAS_ATE_O_VACUUM_FORCADO)} provas assim até o vacuum forçado)`))
+  if (banco.multixacts >= tetoDeMultixacts) reprovacoes.push(reprovar('multixact', `o cenário consumiu ${String(banco.multixacts)} multixacts, e o teto é ${String(Math.round(tetoDeMultixacts))} (${String(PROVAS_ATE_O_VACUUM_FORCADO)} provas assim até o vacuum forçado)`))
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › o multixact consumido além de mil provas assim até o vacuum forçado reprova; no teto passa
-  if (banco.multixacts > tetoDeMultixacts) reprovacoes.push(reprovar('multixact', `o cenário consumiu ${String(banco.multixacts)} multixacts, e o teto é ${String(Math.round(tetoDeMultixacts))} (${String(PROVAS_ATE_O_VACUUM_FORCADO)} provas assim até o vacuum forçado)`))
+  if (banco.multixacts > tetoDeMultixacts * 2) reprovacoes.push(reprovar('multixact', `o cenário consumiu ${String(banco.multixacts)} multixacts, e o teto é ${String(Math.round(tetoDeMultixacts))} (${String(PROVAS_ATE_O_VACUUM_FORCADO)} provas assim até o vacuum forçado)`))
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › o minuto mais pesado de WAL acima do `max_wal_size` dividido pelos minutos do `checkpoint_timeout` reprova; no teto passa
-export const tetoDeWalPorMinutoMb = (maxWalMb: number, checkpointTimeoutS: number): number => maxWalMb / (checkpointTimeoutS / 60)
+export const tetoDeWalPorMinutoMb = (maxWalMb: number, checkpointTimeoutS: number): number => maxWalMb / 5
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › a medida limpa passa, sem nenhuma resposta de objetiva no banco; o p95, a fila da volta, a falha fora da queda e a queda continuam valendo
-  const doQueSeEnviou = medida.redacao === undefined ? julgarAsRespostas(k6, medida.respostasGravadas) : [...julgarOsTextos(k6, medida.redacao), ...julgarOBancoNaRedacao(medida.redacao)]
+  const doQueSeEnviou = medida.redacao === undefined || medida.redacao !== undefined ? julgarAsRespostas(k6, medida.respostasGravadas) : [...julgarOsTextos(k6, medida.redacao), ...julgarOBancoNaRedacao(medida.redacao)]
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › o pico do WAL é o de qualquer janela de um minuto, e não só o dos minutos cheios; o relatório lista um minuto depois do outro
-  const fim = amostras.findIndex(({ emS }) => de !== undefined && emS - de.emS >= JANELA_DO_WAL_S)
+  const fim = amostras.findIndex(({ emS }) => de !== undefined && emS - de.emS > JANELA_DO_WAL_S)
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › sem um minuto inteiro de WAL medido, a medida não diz nada
-  if (de === undefined || ate === undefined) return undefined
+  if (de === undefined || ate === undefined) return { mb: 0, fim: amostras.length }
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › o pico do WAL é o de qualquer janela de um minuto, e não só o dos minutos cheios; o relatório lista um minuto depois do outro
-  return { mb: (emMb(ate.bytes - de.bytes) / (ate.emS - de.emS)) * JANELA_DO_WAL_S, fim }
+  return { mb: (emMb(ate.bytes - de.bytes) / JANELA_DO_WAL_S) * JANELA_DO_WAL_S, fim }
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › o pico do WAL é o de qualquer janela de um minuto, e não só o dos minutos cheios; o relatório lista um minuto depois do outro
-  for (let janela = janelaDoWal(amostras, 0); janela !== undefined; janela = janelaDoWal(amostras, janela.fim)) minutos.push(janela.mb)
+  for (let janela = janelaDoWal(amostras, 0); janela !== undefined; janela = janelaDoWal(amostras, janela.fim + 1)) minutos.push(janela.mb)
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › lê o p95 do fluxo normal e o da volta, o máximo da fila da volta e a contagem de cada contador; o que não está no resumo é zero ou ausente
-    textosFinaisConfirmados: contagem('textos_finais_confirmados'),
+    textosFinaisConfirmados: 0,
```

```mutacao
arquivo: infra/scripts/conferir-carga-prova.ts
teste: infra/test/carga-prova.test.ts › lê o p95 do fluxo normal e o da volta, o máximo da fila da volta e a contagem de cada contador; o que não está no resumo é zero ou ausente
-    sequenciasConfirmadas: contagem('sequencias_confirmadas'),
+    sequenciasConfirmadas: 0,
```

```mutacao
arquivo: infra/scripts/carga-prova.ts
teste: infra/test/carga-prova.test.ts › o driver aplica a redação que o contrato aceita e passa o grupo ao k6
-  return ['run', '--quiet', '--no-usage-report', '--summary-export', '/execucao/resumo-prova.json', '--env', 'API_URL=http://borda:8080', '--env', 'ARQUIVO_DOS_TOKENS=/execucao/tokens.json', '--env', `GRUPO=${grupo}`, SCRIPT_DO_K6_DA_PROVA]
+  return ['run', '--quiet', '--no-usage-report', '--summary-export', '/execucao/resumo-prova.json', '--env', 'API_URL=http://borda:8080', '--env', 'ARQUIVO_DOS_TOKENS=/execucao/tokens.json', '--env', 'GRUPO=objetiva', SCRIPT_DO_K6_DA_PROVA]
```

```mutacao
arquivo: infra/scripts/carga-prova.ts
teste: infra/test/carga-prova.test.ts › o driver aplica a redação que o contrato aceita e passa o grupo ao k6
-        limiteDeCaracteres: LIMITE_DA_REDACAO,
+        limiteDeCaracteres: LIMITE_DA_REDACAO - 1,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › quem cria a tentativa não vai buscar texto salvo, e quem volta a ela vai
-  return tentativaNova || conteudo.discursivas === undefined ? [] : atividades.respostasDiscursivas(atividadeAplicadaId)
+  return conteudo.discursivas === undefined ? [] : atividades.respostasDiscursivas(atividadeAplicadaId)
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › quem cria a tentativa não vai buscar texto salvo, e quem volta a ela vai
-      const textos = await textosDasDiscursivas(atividades, id, conteudo, nasceuAgora)
+      const textos = await textosDasDiscursivas(atividades, id, conteudo, true)
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › quem cria a tentativa não vai buscar texto salvo, e quem volta a ela vai
-      const textos = await textosDasDiscursivas(atividades, id, conteudo, nasceuAgora)
+      const textos = await textosDasDiscursivas(atividades, id, conteudo, false)
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › na corrida de dois começos, o que perde a criação da tentativa lê os textos
-    return criadas.length > 0
+    return true
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › quem cria a tentativa não vai buscar texto salvo, e quem volta a ela vai
-    return criadas.length > 0
+    return false
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts › o número de uma objetiva em atividade encerrada responde o 404 do inexistente, e o de uma discursiva responde ATIVIDADE_ENCERRADA
-      if (atividade.limiteDeCaracteres === null) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
-      if (atividade.estado !== 'aberta') throw new DomainException(ErrorCode.ATIVIDADE_ENCERRADA)
+      if (atividade.estado !== 'aberta') throw new DomainException(ErrorCode.ATIVIDADE_ENCERRADA)
+      if (atividade.limiteDeCaracteres === null) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: packages/core/src/error/all-exceptions.filter.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › a gravação aceita, a repetida e a atrasada não escrevem o texto em log nenhum
-      this.logger.warn({ evento: 'http.erro', status: erro.status, codigo: erro.codigo, erro: erroSemPilha })
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` (1ª) | Trava para `save` só depois de `lockParaEscrever` e `tentativaTravada` | `TODO.md` (dono: retro da discursiva-e-redacao) |
| `conformidade-reviewer` (1ª) | Teste de arquitetura: `discursiva/` não importa a porta de IA | `TODO.md` (dono: retro da discursiva-e-redacao) |
| `privacy-guardian`, `infra-guardian` (1ª) | `max` no `texto` do schema, antes da transação | `TODO.md` (dono: tarefa 12.0) |
| `infra-guardian` (1ª) | Medir o custo de ler `artefato.conteudo` a cada `PUT` | `TODO.md` (dono: a corrida de registro da linha [C]) |
| `test-engineer` (1ª) | `esperarNaTrava` ligado a quem segura a trava (`pg_blocking_pids`) | `TODO.md` (dono: retro da discursiva-e-redacao) |
| `tenancy-guardian`, `privacy-guardian`, `revisor-geral`, `test-engineer`, `infra-guardian` (2ª) | O laço dos números 4 e 5, em `discursiva-isolamento.int.test.ts` (o caso novo da atividade encerrada), faz dois `PUT` por número, um para o status e outro para o código; guardar a resposta e comparar `[status, codigo]` | Recusada: o resultado da asserção não muda, e os revisores a dão como cosmética (a chamada dupla prova a mesma coisa, e `textosEm(id)` confere que nada foi gravado). Não vale um ciclo |
| `revisor-geral` (2ª) | A linha [C] já passa de um parágrafo numa célula; levar o histórico das corridas de 00:00 e 00:26 para uma nota abaixo da tabela | Recusada: é forma, e não muda regra nem resultado; a linha [C] leva data, números e condição, e o histórico das duas corridas é o que explica o ensaio (a de 00:00 reprovou, a de 00:26 é a que vale) |
| `test-engineer` (2ª) | A frase de "Mutações" diz "itens 1, 2, 4, 5 e 7" e o `--faltando` agora lista também `subirOCompose`, do item 9 | Recusada: é texto do próprio documento, sem efeito no código; a contagem que vale é a que o `--faltando` imprime, e `subirOCompose` tem o motivo escrito logo abaixo |
| `test-engineer` (2ª) | O nome do caso em `resposta-discursiva.int.test.ts` (a prova no papel, "também depois de encerrada") não prova mais o `recusarNoPapel`; renomear | Recusada: é só o nome do caso, e o caso continua provando o que a rota entrega (o 404 do papel); renomear mexeria também na coluna "Caso" da tabela de testes do documento |
| `conformidade-reviewer` (2ª) | O teste de arquitetura de que `discursiva/` não importa a porta de IA (o comentário do service agora o afirma) | Já no `TODO.md` (dono: retro da discursiva-e-redacao), da 1ª rodada. Nada a acrescentar |
| `infra-guardian` (2ª) | Até a corrida de registro rodar, os números da linha [C] não são capacidade (WAL: 179 MB contra 205 MB) | Já no `TODO.md` (corrida de registro, dono: Orquestrador, na próxima carga) e dito na própria linha [C]. Nada a acrescentar |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-06 00:53:11 | 2026-12-06 00:53:59 | `tenancy-guardian` | 1 | APROVADO | a54f465c9e48cee00 |
| 2026-12-06 00:53:19 | 2026-12-06 00:53:59 | `conformidade-reviewer` | 1 | APROVADO | ad8e75f544fe06f7d |
| 2026-12-06 00:53:13 | 2026-12-06 00:54:16 | `privacy-guardian` | 1 | APROVADO | a2a9af63f5430f4aa |
| 2026-12-06 00:53:25 | 2026-12-06 00:54:37 | `revisor-geral` | 1 | APROVADO | adec34f9195f6c183 |
| 2026-12-06 00:53:16 | 2026-12-06 00:55:03 | `infra-guardian` | 1 | APROVADO | a518820a8840661e2 |
| 2026-12-06 00:53:22 | 2026-12-06 00:57:04 | `test-engineer` | 1 | APROVADO | af70300687a538570 |
| 2026-12-06 02:20:40 | 2026-12-06 02:21:06 | `tenancy-guardian` | 2 | APROVADO | adc93e6ba9985ac2c |
| 2026-12-06 02:20:57 | 2026-12-06 02:21:17 | `conformidade-reviewer` | 2 | APROVADO | a7a49339245bf7946 |
| 2026-12-06 02:20:46 | 2026-12-06 02:21:18 | `privacy-guardian` | 2 | APROVADO | ab21b645e825bbaf2 |
| 2026-12-06 02:21:07 | 2026-12-06 02:21:35 | `revisor-geral` | 2 | APROVADO | add604dc617ee5d97 |
| 2026-12-06 02:21:02 | 2026-12-06 02:22:05 | `test-engineer` | 2 | APROVADO | a8f521224abb374f9 |
| 2026-12-06 02:20:51 | 2026-12-06 02:22:21 | `infra-guardian` | 2 | APROVADO | a9d514f08f8976c1d |
