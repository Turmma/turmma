# Achados das revisões — `tasks/prd-agentes/14_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-17 06:25:57 · `tasks/prd-agentes/14_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma. A tarefa não tem migration nem schema novo. A diferença em relação ao HEAD fica em documentação (`docs/aia/*.md`, `docs/agentes.md`, `docs/runbook.md`, `TODO.md`, a própria tarefa) e na guarda nova, que só lê markdown.
Queries verificadas: nenhuma. Não há repository, query nem endpoint novo. O runbook (`docs/runbook.md`, seção "Incidente: suspender uma função em todas as escolas") só descreve as rotas da Operação que já existem desde as tarefas 3.0 e 4.0 (`POST /v1/operacao/funcoes/:chave/suspender|retomar`, `POST /v1/operacao/escolas/:id/funcoes/:chave/suspender`). Ninguém lê `escolaId` vindo do cliente para decidir o que retornar. A suspensão por escola é rota administrativa da Turmma, com segundo fator, e já foi auditada nas rodadas daquelas tarefas. A guarda `tools/guardas/suspensao-nas-aias.ts` não toca o banco e não usa `@Unscoped()`.
Teste de isolamento: não se aplica a esta tarefa, que não muda código de tenant. Os casos entre escolas que as AIAs citam como prova existem e afirmam isolamento: `apps/api/src/entrega/entrega.int.test.ts:550` ("a adaptação suspensa só na escola B (%s) não segura a aprovação em A, e a de B é recusada") e `apps/api/src/atividade/correcao/correcao.int.test.ts:484` ("a suspensão de outra função, e a da correção em outra escola, não seguram a aprovação"). A guarda `tools/guardas/suspensao-nas-aias.test.ts` passa (17 de 17).
Bloqueantes: nenhum.
Recomendações:
- As AIAs da classificação do material e do Tutor citam como prova casos que não comparam escola A com escola B. Para que todas as tabelas sejam iguais nesse ponto, vale incluir em cada uma, na linha "Suspensão da Turmma, numa escola ou em todas", um caso que prove que a suspensão em B não segura A. Basta citar o caso de suspensão em outra escola que já existir para essa função.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-17 06:26:11 · `tasks/prd-agentes/14_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A tarefa altera documentos e cria uma guarda que lê arquivos. Nenhum código de `apps/*/src` ou `packages/*/src` mudou.
Rate limit: ok (não se aplica, nenhuma rota nova)
Fila e prioridade: ok (não se aplica, nenhum job novo)
Concorrência: protegida. A guarda só lê arquivos. O que o runbook novo diz sobre suspender duas vezes bate com o código: em `apps/api/src/operacao/funcoes/funcoes.service.ts`, a gravação usa `on conflict do nothing` sobre o índice parcial, e uma transação só cobre a linha nula e a auditoria de cada escola.
Índice e paginação: ok (não se aplica, nenhuma query nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok. A seção nova do runbook é um procedimento, não um alerta, e diz isso. As seções que ela cita existem no runbook: "Operador não entra no painel da operação", "Como avisar as escolas", "Incidente sem confirmação em 24 h" e "Voltar o código depois da agentes 4.0". Rodei a guarda nova e a `alerta-tem-runbook.test.ts`: 27 casos passaram.
Bloqueantes: nenhum
Recomendações:
- A meta de até 1 minuto entre a decisão e a primeira recusa é o único número de operação da tarefa, e o ensaio dela ainda não foi feito. Já está no `TODO.md` com dono. Precisa ser feito antes do primeiro aluno real, e numa hora com carga.
- O `TODO.md` registra que o `DOCUMENTO_QUE_UMA_SUITE_LE` (em `tools/processo/caducidade.ts`) nomeia só o runbook. Até isso mudar, editar uma AIA depois do portão deixa a guarda vermelha só na esteira.
- No parágrafo "Retomar" do runbook, "a da escola e a da coordenação seguem" é ambíguo. "A da escola" é a suspensão da Turmma naquela escola, mas pode ser lida como a da coordenação. Sugiro escrever "a da Turmma numa escola e a da coordenação seguem".
- A consulta `estaSuspensa` vai ao banco a cada chamada de IA, sem cache. É o que garante a recusa já no pedido seguinte, que o runbook promete. Esse código é anterior à tarefa e não mudou, mas fica registrado: ele é uma leitura por turno do Tutor às 10h e precisa entrar no cenário de carga quando a F9 ligar o Tutor.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-17 06:26:32 · `tasks/prd-agentes/14_task.md`

VEREDITO: APROVADO

A tarefa 14.0 não reprova pela regra 20. Ela só muda documentação e uma guarda que lê arquivos `.md`: não há migration, endpoint, DTO, log novo nem envio externo. Conferi no código o que os textos novos dizem sobre dado de pessoa, e está certo. Também rodei a guarda: 17 casos verdes.

Campos pessoais tocados: nenhum. Os textos falam do apelido do operador (dado da equipe Turmma) e do aviso de atenção humana (D36) só para descrever o que já existe; nenhum campo foi criado ou alterado.

Fora da tabela de dados do docs/lgpd.md: nenhum.

Autorização por objeto: ok. Nenhuma rota nova. As rotas citadas (`/v1/governanca/funcoes/:chave/...`, `/v1/operacao/escolas/:id/funcoes/:chave/...`, `/v1/operacao/funcoes/:chave/...`) já existem. Em `apps/api/src/operacao/funcoes/funcoes.service.ts`, escola inexistente, chave fora do catálogo e retomar o que não está suspenso respondem o mesmo `NAO_ENCONTRADO`, e o runbook diz isso.

Logs: limpos. O runbook diz que a suspensão repetida não grava segundo log. O código confirma: `funcoes.service.ts:100` e `:145` só registram quando a suspensão é nova, e a linha leva só o evento e os ids. `apps/api/test/operacao-funcoes.int.test.ts:487` prova que o apelido não aparece em nenhuma linha de log.

Auditoria: presente. Os textos dizem que a auditoria da escola registra `funcao.suspensa_pela_turmma` e `funcao.retomada_pela_turmma` com a Turmma como autora e sem o apelido do operador. É verdade:
- `funcoes.service.ts:97` e `:143` gravam a auditoria.
- `apps/api/test/operacao-funcoes.int.test.ts:471` prova que a coordenação lê "Turmma" e que o apelido não está em nenhum registro que ela recebe.
- O apelido fica na coluna `autor_operador`, que só a Operação lê. É o que o runbook quer dizer com "fica só no registro da Operação".

Envio externo: nenhum.

Seed/fixture: sintético. As fixtures do teste da guarda são texto de documento, sem dado de pessoa. Procurei no diff por matrícula, e-mail e CPF e não achei nada.

Pergunta de fechamento: a tarefa não muda nada do que o sistema guarda sobre um aluno nem de para onde o dado vai. O registro de suspensão não é dado de aluno.

Bloqueantes: nenhum.

Recomendações:
1. `docs/aia/tutor.md`, linha "Assunto delicado e atenção humana" da seção "Suspensão numa escola": a linha diz que o professor recebe o aviso "sem o que o aluno escreveu", mas o caso citado (`tutor.int.test.ts › passa na frente do pacote do mês esgotado e da suspensão…`) só prova que o aviso existe. O código faz o que a frase diz: o sinal é gravado só com o tipo, em `apps/api/src/tutor/turno.command.ts:277`, e sai para o professor só com tipo, aluno e hora, em `apps/api/src/tutor/supervisao.service.ts:15`. Para a prova acompanhar a frase, falta um caso que garanta que o `atencao_humana` sai sem atividade e sem texto, ou então escrever "leitura do código" com esse motivo.
2. `tools/guardas/suspensao-nas-aias.ts`, `PARECE_CAMINHO` e `problemasDoArquivoCitado`: a guarda aceita prova com `..` e pula a pasta retida só pelo começo do texto do caminho. Assim, `docs/aia/./ouro-retido/…` ou `../` passam, e a guarda chega a ler o arquivo para conferir se o caso existe. Normalizar o caminho antes de comparar e recusar o que sai da raiz do repositório. Não é vazamento de dado pessoal: o problema é a pasta retida, que é do `conformidade-reviewer`.
3. O item do `TODO.md` sobre `DOCUMENTO_QUE_UMA_SUITE_LE` (editar uma AIA depois do portão não caduca o carimbo) é do Arquiteto, e concordo com ele.

Arquivos lidos:
- tools/guardas/suspensao-nas-aias.ts
- apps/api/src/operacao/funcoes/funcoes.service.ts
- apps/api/test/operacao-funcoes.int.test.ts
- apps/api/src/tutor/turno.command.ts
- apps/api/src/tutor/supervisao.service.ts

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-17 06:26:42 · `tasks/prd-agentes/14_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum caminho novo. A tarefa só mexe em documentos e acrescenta uma guarda que lê texto (`tools/guardas/suspensao-nas-aias.ts`). Os caminhos que já existiam continuam como estavam. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente. Nenhuma das seções novas cria aprovação, reprovação ou encaminhamento. Ao contrário, elas repetem que o lote e a versão pendentes só podem ser rejeitados enquanto a função está suspensa, e que nada é reprocessado sozinho na retomada.

Aprovação registrada: ok. As AIAs da adaptação e da correção dizem que a pendente só se rejeita, que a aprovada continua valendo e que o registro da validação não se apaga. Cada uma dessas frases aponta um caso que existe: a guarda confere, e rodei `npx vitest run --project unidade tools/guardas/suspensao-nas-aias.test.ts`, com 17 de 17 passando. A exceção da D47 aparece só no Tutor.

Supervisão do tutor: ok. Com o Tutor ou os sinais suspensos, o professor continua vendo as conversas e o uso. Conferi que `apps/api/src/tutor/supervisao.service.ts` não consulta suspensão. O encaminhamento de assunto delicado e o `atencao_humana` continuam funcionando (D36). Isso está provado em `apps/api/src/tutor/tutor.int.test.ts` (linhas 459 a 487), que suspende `tutor_com_o_aluno` e `sinais_para_o_professor` pelas três origens.

Autonomia declarada e visível: sim. `docs/agentes.md` ganhou a seção "A suspensão de uma função, por quem pode e em quanto tempo", com as duas origens independentes. Na auditoria da escola a autora aparece como "Turmma", sem o apelido do operador, e o código confirma isso: `funcoes.service.ts` usa `autorOperador`, e a escola lê "Turmma" via `autorParaAEscola`.

Bloqueantes: nenhum.

Também conferi na árvore os nomes que os documentos citam:
- As rotas `GET /v1/operacao/funcoes`, `POST …/funcoes/:chave/suspender|retomar` e `…/escolas/:id/funcoes/:chave/…`.
- Os cinco motivos de `MOTIVOS_DA_TURMMA`.
- As ações `funcao.suspensa_pela_turmma` e `funcao.retomada_pela_turmma`.
- A gravação em todas as escolas numa transação só.
- A frase "retomar em todas não retoma a da escola nem a da coordenação" (`funcoes.service.ts:66-71`).
- As afirmações marcadas como "leitura do código" sobre `execucao.scheduler.ts:67` (`exigirFuncaoAtiva`), `turno.command.ts:196/247` e `atividade-aplicada.service.ts:223` (`estaSuspensa('correcao_de_objetiva')`).

Recomendações:
1. **Aba Funções citada como se já existisse.** Em `docs/agentes.md:203` a coluna "Onde" fala em "aba Funções da Operação", mas a aba não existe ainda: `apps/web/src/areas/` não tem `operacao`, e a aba é da tarefa 12.0. O runbook (linha 1700) já diz "(agentes, 12.0)". Convém escrever o mesmo aqui, para a escola não apontar para uma tela que não existe.
2. **Texto do Tutor ao aluno não confere com a origem.** Em `apps/web/src/areas/aluno/tutor.ts:77` o aluno lê "A coordenação pausou o Tutor", e isso é falso quando quem suspendeu foi a Turmma. A AIA do Tutor admite o problema e o `TODO.md` o passa para a 7.0. Não é desta tarefa, mas a 7.0 precisa fechar isso antes do primeiro aluno real.
3. **Resumo errado continua na tela no incidente.** Em `docs/aia/sinais-e-alertas.md:666`, quando o Analista erra, o último resumo segue visível à coordenação e nenhuma tela o retira. Como é agregado e só a coordenação vê, não fere o item 3. Ainda assim, a decisão de 6.7 sobre como retirar esse resumo deveria fechar antes do piloto, porque a auditoria responderia "a IA gerou isto" sem um "alguém retirou".
4. **Casos de suspensão pela Turmma que faltam.** As linhas "Suspensão da Turmma" do Analista, dos sinais e do encerramento da correção dependem de "leitura do código". Os casos que faltam, um por ponto de entrada, já estão no `TODO.md`. Os dos sinais ficam marcados **[pendente]** F9, como a guarda exige.
5. **A medida de 1 minuto ainda não foi medida.** As seis AIAs e o runbook dizem isso, e a pendência está no `TODO.md` com o Joaquim como dono. Fica a lembrança de que ela é condição para o primeiro aluno real.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-17 06:27:08 · `tasks/prd-agentes/14_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As subtarefas 14.1 a 14.5 estão feitas, e nada entra na 5.0, na 7.0 ou na 12.0. O que depende delas está escrito como "a partir da tarefa N.0" e anotado no `TODO.md`.

Aderência à Tech Spec: ok. A guarda segue a §10: lê as chaves com `altoRisco` em `FUNCOES`, acha a AIA pelo mapa do `docs/aia/README.md`, exige as três linhas e uma prova por linha, e só proíbe "Falta:" na adaptação e no `resumo_e_alerta`. O runbook segue os itens 1 e 2 de "Suspensão" da §5. O `14_task.md` diz "Divergências: nenhuma", e não achei nenhuma.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).
O carimbo não caduca quando um `docs/aia/*.md` muda (a pendência está no `TODO.md`). Por isso rodei a guarda nova, `alerta-tem-runbook` e `modelos-aprovados` sobre a árvore de agora: os três passam.

Bloqueantes: nenhum.

Recomendações:
1. `tools/guardas/suspensao-nas-aias.ts`, em `problemasDoArquivoCitado`: `conteudo.includes(caso)` aceita o texto em qualquer lugar do arquivo, inclusive num comentário ou num nome de variável. A guarda prova que o texto está no arquivo, não que existe um caso com esse nome. Vale exigir que o trecho apareça no primeiro argumento de `it(`, `describe(` ou `test(`, com `.each`.
2. `docs/aia/diagnostico-por-habilidade.md`, linha "Incidente" da 6.4: a linha diz "também na criada depois", mas não cita `operacao-funcoes-em-todas.int.test.ts › a escola criada pelo painel depois da global a herda`, como fazem as outras quatro AIAs. E o caso que ela cita, `cobertura.int.test.ts › …o componente apagado no meio…`, suspende pela coordenação e prova a cobertura depois de o componente ser apagado, não o incidente em todas as escolas.
3. `docs/aia/README.md`, coluna Estado: "a suspensão numa escola está escrita e provada" fica forte demais para `sinais-e-alertas.md` e `correcao-de-objetiva.md`. Nas duas, a linha "Suspensão da Turmma" diz que nenhum caso suspende pela Turmma no ponto de entrada (Analista, sinais, `encerrarProva`) e se apoia em "leitura do código". Melhor escrever "escrita, com prova ou leitura do código", ou citar a pendência do `TODO.md`.
4. `docs/runbook.md`, "Suspender em todas", e a tabela nova de `docs/agentes.md`: os dois falam da aba Funções da Operação como se já existisse, e ela só chega na 12.0. Melhor escrever "a partir da 12.0; até lá, as rotas", como as AIAs fazem com o que vem da 5.0 e da 7.0.
5. `docs/agentes.md`: "a função só volta quando as duas retomam" convive com o runbook, que fala em "as três" (coordenação, Turmma na escola, Turmma em todas). As duas contas estão certas, mas a frase deveria ser a mesma nos dois documentos.

Arquivos revisados:
- tools/guardas/suspensao-nas-aias.ts
- tools/guardas/suspensao-nas-aias.test.ts
- docs/aia/README.md
- docs/aia/adaptacao.md
- docs/aia/sinais-e-alertas.md
- docs/aia/tutor.md
- docs/aia/correcao-de-objetiva.md
- docs/aia/diagnostico-por-habilidade.md
- docs/agentes.md
- docs/runbook.md
- TODO.md
- tasks/prd-agentes/14_task.md

## test-engineer · 1ª rodada · REPROVADO · 2026-12-17 06:27:39 · `tasks/prd-agentes/14_task.md`

VEREDITO: REPROVADO

Cenários exigidos:
- Caminho feliz: o repositório real passa, e o mapa traz as seis chaves lidas de `FUNCOES`.
- Contornos da guarda:
  - função de alto risco fora do mapa, e chave do mapa que não é de alto risco;
  - mapa apontando para arquivo que não existe ou que está fora de `docs/aia/`;
  - tabela sem uma das três linhas, uma de cada vez;
  - outro cabeçalho;
  - outro título, tabela dentro de bloco de código e tabela fora da seção;
  - prova citando arquivo que não existe;
  - prova citando o lote retido, sem que a guarda o leia;
  - caso inventado e caso vazio;
  - "leitura do código" sem motivo;
  - linha fora das três também conferida;
  - "Falta:" proibido na adaptação e no `resumo_e_alerta`, permitido no Tutor;
  - marca **[pendente]** F9 só dentro da seção;
  - alvo que some: sem mapa, sem chaves ou sem `docs/aia/`.
- Não se aplicam: concorrência, isolamento, IA e tela (é uma guarda sobre texto).

Cobertos: cada linha da tabela "Testes que provam a regra" tem o seu caso, com o nome que a tabela cita. `npx vitest run --project unidade tools/guardas/suspensao-nas-aias.test.ts` deu 17 de 17 verdes. As asserções comparam a lista inteira de problemas (`toEqual`), e não só se o código rodou. A seção Mutações cobre cada cláusula do `.ts` novo (`--faltando: 0`, 64 blocos), e cada bloco que conferi aponta um caso que chega à cláusula. Não há `.skip`, teste comentado nem mock que esconda a regra. Também conferi no código dos testes os nomes que as AIAs citam como prova: os que procurei são casos reais.

Bloqueantes:
1. **O lote retido passa como prova, e a guarda o lê, quando o caminho é escrito de outro jeito.**
   - Onde: `tools/guardas/suspensao-nas-aias.ts:130`. A exclusão é `arquivo.startsWith(PASTA_DO_LOTE_RETIDO)` sobre o texto cru da citação. `./docs/aia/ouro-retido/RETIDOS.json` e `docs/aia/x/../ouro-retido/RETIDOS.json` passam pelo `PARECE_CAMINHO`, escapam do `startsWith` e chegam ao `leitor.ler` (linha 133). No leitor real, o `join` normaliza o caminho e abre o arquivo retido.
   - O que a sonda mostrou: rodei `/tmp/claude-1000/s/928204687787/scratchpad/test-engineer-r1/sonda-retido.ts` com `npx tsx`. Para os dois caminhos, a guarda devolveu `[]`, ou seja, aceitou o lote retido como prova, e o arquivo retido apareceu na lista dos lidos. Com a prova escrita como `` `./docs/aia/ouro-retido/… › frase` ``, a guarda vira um oráculo: o verde ou o vermelho diz a quem escreve a AIA se a frase está no lote retido. É exatamente o que a guarda diz impedir (linhas 12 e 13 e 18) e o que a tarefa declara na linha "e o lote retido, sem ler o que há nele" e na autoconferência 3.
   - O teste prova só o caminho canônico: `tools/guardas/suspensao-nas-aias.test.ts:137-149`.
   - Correção exigida:
     - normalizar a citação (`path.posix.normalize`) antes da exclusão, e recusar citação que tenha segmento `.` ou `..` ou que seja diferente da sua forma normalizada;
     - acrescentar ao caso `reprova: prova com arquivo que não existe, ou da pasta do lote retido…` as fixtures `./docs/aia/ouro-retido/RETIDOS.json` e `docs/aia/x/../ouro-retido/RETIDOS.json`, cada uma com `toEqual` na mensagem e com `lidos` sem nenhum caminho que contenha `ouro-retido`;
     - incluir na seção Mutações o bloco da cláusula nova.

Recomendações:
- **O caso é procurado em qualquer ponto do arquivo** (`conteudo.includes(caso)`, `suspensao-nas-aias.ts:138`). Um comentário ou uma string qualquer do arquivo de teste satisfaz a prova. Várias citações nas AIAs já são trechos do meio do nome, embora o formato declarado use `…` para marcar o começo do nome: `governanca.int.test.ts › quem suspendeu, o motivo e a auditoria`, `atencao.int.test.ts › o aluno no tempo e a correção…`, `sem-resposta.int.test.ts › a função suspensa depois do 202`, `cobertura.int.test.ts › o componente apagado no meio…`. Exigir que o caso comece um literal de `it(`, `test(` ou `describe(` fecharia isso.
- **As duas chaves que dividem `sinais-e-alertas.md` são conferidas sobre a mesma seção.** A guarda não distingue uma da outra: se a tabela perder tudo sobre `sinais_para_o_professor`, ela continua passando, desde que a marca F9 fique. Vale registrar o limite no documento ou exigir que cada chave seja citada na seção.
- **Citação sem extensão é ignorada sem aviso** quando a célula tem outra referência válida (`PARECE_CAMINHO` com `continue`). Exemplo: `` `apps/api/src/tutor/supervisao.service` ``.
- **Duas afirmações de regra têm como prova só "leitura do código"**: a suspensão pela Turmma do `resumo_e_alerta` e dos sinais, e "a auditoria das leituras nominais nunca é apagada pela suspensão". Ficam como dívida de teste para a validação e para a F9.
- **Prefixar o `it` do caminho feliz.** A tabela da tarefa cita `passa: o repositório de teste`, mas o caso está escrito como `no repositório, cada função…`, sem o prefixo `passa:`. Isso não atrapalha a localização do caso.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-17 06:46:27 · `tasks/prd-agentes/14_task.md`

```
VEREDITO: APROVADO
Tabelas verificadas: nenhuma nova nem alterada. O diff da rodada 2 (0b83b0e9 → 580cc94d) não tem migration nem schema.
Queries verificadas: nenhuma nova nem alterada. O código do diff é só a guarda tools/guardas/suspensao-nas-aias.ts, que lê arquivos do repositório e não consulta o banco. A mudança dela recusa, sem ler, o caminho citado com ".", ".." ou barra no começo, para o lote retido não entrar por outra grafia. O resto do diff é documento: as AIAs, docs/agentes.md, docs/runbook.md, TODO.md e a tarefa. As rotas /v1/operacao/escolas/:id/... que o runbook cita já existiam e são da Operação da Turmma, não da escola. Os dois arquivos não rastreados da guarda são idênticos aos da árvore 580cc94d (mesmo hash).
Teste de isolamento: não se aplica a esta rodada, que não tem repository, endpoint nem query. A nova citação em docs/aia/diagnostico-por-habilidade.md (linha "Incidente") aponta para um caso que existe: apps/api/test/operacao-funcoes-em-todas.int.test.ts:177.
Bloqueantes: nenhum
Recomendações: a da 1ª rodada (um caso provando que a suspensão em B não segura A, nas linhas da classificação do material e do Tutor) está registrada no TODO.md e em "Recomendações sem aplicar" de tasks/prd-agentes/14_task.md. Segue pendente, sem bloquear.
```

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-17 06:46:31 · `tasks/prd-agentes/14_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum muda nesta rodada. O diff mexe só em documentos e numa guarda, sem tocar em schema, job, seed, importação nem webhook. Todos com autor humano? sim, como na 1ª rodada.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. Nenhum fluxo de saída de IA muda, e a exceção do tutor (D47) continua só no Tutor.
Supervisão do tutor: ok. A frase nova da AIA do Tutor confere com o código:
- `apps/api/src/tutor/turno.command.ts:277` grava o `atencao_humana` só com `{ tipo }`.
- `apps/api/src/tutor/supervisao.service.ts:13-17` (`paraOProfessor`) entrega esse sinal ao professor só com tipo, aluno e hora, sem atividade nem conversa.

Isso é supervisão sem vigilância, e a prova agora diz o que o caso cobre e o que vem da leitura do código.
Autonomia declarada e visível: sim.
- `docs/agentes.md:204` deixou de apontar para uma tela que não existe: diz "as rotas da Operação… (a aba Funções chega na tarefa 12.0)".
- O runbook faz o mesmo nas três ocorrências (`docs/runbook.md:1700`, `:1706`, `:1733`).
- A resposta a "quando a função volta?" agora é a mesma nos dois documentos: "onde nenhuma vale mais (a da coordenação, a da Turmma numa escola e a da Turmma em todas)".

Bloqueantes: nenhum.

Cada item da ordem `.processo/ordens/14_task-r1.md` que toca a minha regra foi conferido:
- **Item 1 (lote retido).** Em `tools/guardas/suspensao-nas-aias.ts:134-137` a guarda normaliza com `posix.normalize` e recusa sem ler o caminho com `.`, `..`, barra no começo ou forma diferente da normalizada.
  - Os cinco caminhos estão no caso novo (`tools/guardas/suspensao-nas-aias.test.ts:151`), cada um com `toEqual` na mensagem e sem nada de `ouro-retido` entre os arquivos lidos.
  - As quatro mutações estão na tarefa.
  - Rodei a suíte: 18 de 18 passam, inclusive o caso que lê o repositório real.
- **Itens 2 e 7.** O texto do runbook e do `docs/agentes.md` está corrigido como descrito acima.
- **Item 3.** A prova da linha "Assunto delicado e atenção humana" em `docs/aia/tutor.md:509` agora separa o que o caso prova do que é leitura do código, e a leitura está certa.
- **Item 4.** As referências à aba Funções estão marcadas como da 12.0.
- **Item 5.** `docs/aia/diagnostico-por-habilidade.md:614` cita o caso da escola criada depois da suspensão global, que existe (`apps/api/test/operacao-funcoes-em-todas.int.test.ts:177`). Também tirou a citação do `cobertura.int.test.ts`, que não provava o incidente.
- **Item 6.** O estado das AIAs no `docs/aia/README.md` foi baixado para "escrita, cada linha com o caso que a prova ou com a leitura do código dita nela". Em `sinais-e-alertas.md` aponta também para os casos por ponto de entrada que estão no `TODO.md`.
- **Item 8.** O limite das duas funções que dividem `sinais-e-alertas.md` está escrito no cabeçalho da guarda e tem linha própria no `TODO.md`.

As duas recomendações minhas da 1ª rodada que não viraram edição foram para o `TODO.md` com dono:
- o último resumo do Analista que fica na tela da coordenação no incidente (Arquiteto, com o Joaquim);
- os casos de teste por ponto de entrada para as linhas que hoje se apoiam em "leitura do código".

Recomendações: nenhuma nova. As pendentes da 1ª rodada estão registradas no `TODO.md` e na seção "Recomendações sem aplicar" de `tasks/prd-agentes/14_task.md`.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-17 06:46:43 · `tasks/prd-agentes/14_task.md`

VEREDITO: APROVADO

Esta foi a 2ª rodada. Auditei o diff da árvore 0b83b0e9 para a 580cc94d, sem `achados/`, e o que ele afeta. A rodada 1 não tinha exigido correção.

Campos pessoais tocados: nenhum. O diff muda documentos (AIAs, runbook, `docs/agentes.md`, `TODO.md`, a tarefa) e a guarda de ferramenta. Não há migration, DTO, rota nem log novos.

Fora da tabela de dados do docs/lgpd.md: nenhum.

Autorização por objeto: não se aplica, porque nenhuma rota mudou. A linha nova do `tutor.md` diz que o aviso de atenção humana chega ao professor sem o que o aluno escreveu. Conferi no código e está certo:
- `apps/api/src/tutor/supervisao.service.ts:13-16`: `paraOProfessor` devolve só id, tipo, aluno e hora para `atencao_humana`.
- `apps/api/src/tutor/tutor.repository.ts:387-400`: `saveSinal` grava a atividade e a questão como nulas quando o sinal é sem referência.
- A mesma rota responde `NAO_ENCONTRADO` por igual para a turma alheia e para a que não existe.

Logs: limpos. A mensagem de erro nova da guarda (`suspensao-nas-aias.ts:136`) traz só o caminho citado e nenhum conteúdo de arquivo.

Auditoria: não se aplica, porque não há ação nova. O runbook continua dizendo que a escola vê a Turmma como autora, sem o apelido do operador (D76).

Envio externo: nenhum.

Seed/fixture: sintético. As fixtures da guarda são texto de AIA inventado, como `'frase retida'`, sem pessoa.

Bloqueantes: nenhum.

Como conferi:
- A recomendação da rodada 1 (a linha "Assunto delicado e atenção humana" do `tutor.md` passar a dizer "leitura do código", com o motivo) foi feita em `docs/aia/tutor.md:509`.
- A guarda agora recusa, sem ler, o caminho que tem `.`, `..`, `//` ou barra no começo (`tools/guardas/suspensao-nas-aias.ts:134-137`). O caso novo em `tools/guardas/suspensao-nas-aias.test.ts:151-160` prova que `docs/aia/ouro-retido/` não é lido por nenhuma das cinco grafias.
- Os dois arquivos da guarda, que ainda não estão no git, são iguais aos da árvore 580cc94d.
- A suíte da guarda passa: 18 de 18.

Recomendações:
- A prova da linha do `tutor.md:509` cita `turno.command.ts` › `saveSinal`, mas quem garante a gravação sem referência é `apps/api/src/tutor/tutor.repository.ts:387`. Esse `saveSinal` também é chamado em `apps/api/src/tutor/tutor.service.ts:167`. Citar o repository deixa a leitura do código apontando para onde a garantia está.
- O item do `TODO.md` sobre `DOCUMENTO_QUE_UMA_SUITE_LE` continua com o Arquiteto: editar uma AIA depois do portão não caduca o carimbo. Isso não é desta tarefa.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-17 06:46:48 · `tasks/prd-agentes/14_task.md`

```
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
- Nenhuma nova. A da 1ª rodada (`estaSuspensa` vai ao banco a cada chamada de IA, sem cache: é uma leitura por turno do Tutor às 10h) está no TODO.md, para o cenário de carga da F9. Ali, verificar se essa leitura aguenta sessenta turmas em uso, ou se precisa de cache invalidado pela suspensão.
- Nenhuma nova. O ensaio da meta de 1 minuto, da decisão à primeira recusa, continua sem medida. Ele precisa ser feito em hora com carga, antes do primeiro aluno real, e está no TODO.md com o Joaquim como dono.
```

O que auditei nesta rodada:

- **Escopo:** o diff entre 0b83b0e9 e 580cc94d. A árvore de trabalho é igual a ele. Os dois arquivos da guarda, ainda fora do git, são idênticos aos da árvore. A única outra diferença no `14_task.md` são duas linhas da tabela de revisões, que o hook escreve.
- **O que mudou:** só documento e uma guarda de teste em `tools/`. A guarda agora recusa caminho de prova com `.`, `..` ou barra no começo, sem chegar a ler o arquivo. Ela roda só na suíte, fora de request, fila ou serviço. `npx vitest run tools/guardas/suspensao-nas-aias.test.ts` deu 18 de 18.
- **Runbook:** o texto agora diz que, até a tarefa 12.0, a Turmma suspende e retoma pelas rotas, e não pela aba Funções, que ainda não existe. Isso corrige um passo do incidente às 10h que mandava a pessoa de plantão a uma tela inexistente. O "Retomar" agora nomeia as três suspensões independentes, como pedia a ordem da 1ª rodada.
- **Provas citadas que conferi:** existem `apps/api/test/operacao-funcoes-em-todas.int.test.ts:177`, `turno.command.ts` (`saveSinal`) e `supervisao.service.ts:13` (`paraOProfessor`).

Correções exigidas na 1ª rodada: nenhuma.

## test-engineer · 2ª rodada · APROVADO · 2026-12-17 06:47:08 · `tasks/prd-agentes/14_task.md`

VEREDITO: APROVADO

**Cenários exigidos**
- A única correção que pedi na 1ª rodada: o lote retido não pode passar como prova escrito de outro jeito. O teste tem que acusar `./docs/aia/ouro-retido/RETIDOS.json` e `docs/aia/x/../ouro-retido/RETIDOS.json` com `toEqual` na mensagem e confirmar que o leitor não abriu nenhum caminho com `ouro-retido`.
- A seção Mutações tem que ter um bloco para cada parte da cláusula nova.
- Nas AIAs, no runbook e em `docs/agentes.md`, conferi o efeito das mudanças sobre a guarda.

**Cobertos**
- `tools/guardas/suspensao-nas-aias.ts:134-137` normaliza a citação com `posix.normalize` e recusa antes de qualquer leitura. Recusa quando a forma normalizada difere da citação, quando há segmento `..` e quando o caminho começa com `/`.
- O caso novo é `tools/guardas/suspensao-nas-aias.test.ts:151`, `reprova: o caminho da prova com \`.\`, \`..\` ou barra no começo…`. Ele cobre as duas grafias que exigi e mais três: `../docs/…`, `/docs/…` e `docs//aia/…`.
  - Em cada uma, o caso confere a mensagem com `toEqual` e confere que `lidos` não tem nenhum caminho com `ouro-retido`.
  - A fixture põe a frase retida sob cada grafia. Sem a cláusula, a guarda leria o arquivo e devolveria `[]`. Então o vermelho vem do motivo certo: a leitura do lote retido.
- Os 4 blocos novos de Mutações (68 ao todo) cobrem cada parte da cláusula. Conferi a mão que cada um cai neste caso:
  - **`forma !== arquivo` trocado por `false`:** `./docs/…` escapa do `startsWith` e é lido.
  - **`includes('..')` trocado por `false`:** `../docs/…` normaliza igual a ele mesmo e é lido.
  - **`startsWith('/')` trocado por `false`:** `/docs/…` é lido.
  - **`normalize` trocado pela identidade:** `./docs/…` e `docs//aia/…` são lidos.
- Rodei `npx vitest run tools/guardas/suspensao-nas-aias.test.ts`: 18 de 18 passam, incluindo o caso sobre o repositório real. As citações trocadas em `diagnostico-por-habilidade.md` (o caso `operacao-funcoes-em-todas.int.test.ts › a escola criada pelo painel depois da global a herda`) e em `tutor.md` continuam resolvendo.
- Não há `.skip` nem mock que esconda a regra. O leitor é uma fixture em memória, e o leitor real usa `join`, que normaliza o caminho. Por isso a recusa antes de ler é o que fecha a brecha.
- O resto do diff é texto de documento e `TODO.md`. Não muda nenhuma regra que precise de teste.

**Bloqueantes:** nenhum.

**Recomendações**
- A linha 61 da tabela de testes de `tasks/prd-agentes/14_task.md` ("e o lote retido, sem ler o que há nele") cita só `reprova: prova com arquivo que não existe`. Esse caso prova apenas o caminho canônico. Vale citar também `reprova: o caminho da prova com`, que é quem prova as outras grafias, e mencioná-lo na autoconferência 3 (linha 81). Eu tinha pedido as fixtures no caso existente; elas foram para um caso próprio, o que é equivalente, mas a tabela não registra isso.
- Os limites da guarda que ficaram no `TODO.md` estão bem encaminhados:
  - o caso aceito em qualquer lugar do arquivo;
  - a citação sem extensão ignorada;
  - a mesma seção conferida para `sinais_para_o_professor` e `resumo_e_alerta`.

Arquivos:
- tools/guardas/suspensao-nas-aias.ts
- tools/guardas/suspensao-nas-aias.test.ts
- tasks/prd-agentes/14_task.md

## revisor-geral · 2ª rodada · APROVADO · 2026-12-17 06:47:16 · `tasks/prd-agentes/14_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido. O carimbo saiu às 06:46:48, depois da última edição das AIAs, do runbook e da guarda.
Bloqueantes: nenhum

As oito correções da ordem `.processo/ordens/14_task-r1.md` foram feitas.

1. **Outra grafia do caminho do lote retido.** Em `tools/guardas/suspensao-nas-aias.ts:134-137` a guarda normaliza o caminho e recusa sem ler quando a forma muda ou quando há `..` ou `/` no começo. Isso cobre `./`, `x/../`, `../`, a barra inicial e a barra dupla. Essa conferência roda antes da exclusão da pasta retida. O caso novo em `tools/guardas/suspensao-nas-aias.test.ts:151` confere a mensagem exata com `toEqual` e confirma que nada de `ouro-retido` foi lido. Cada uma das três condições tem uma fixture que só ela pega, e a normalização também. Os quatro blocos de mutação estão em "Mutações" (68 blocos).
2. **Quais suspensões seguem depois de retomar.** O parágrafo "Retomar" de `docs/runbook.md:1706` agora diz "a da Turmma numa escola e a da coordenação seguem".
3. **O aviso do Tutor ao professor sai sem o texto do aluno.** Em `docs/aia/tutor.md` a linha passou a citar a leitura do código para essa parte. Conferi no código: `turno.command.ts:277` grava o `atencao_humana` só com o tipo, e `supervisao.service.ts:15` devolve só o comum.
4. **A aba Funções que ainda não existe.** As quatro menções, em `docs/runbook.md:1700,1706,1733` e `docs/agentes.md:204`, agora dizem que a aba chega na 12.0 e que até lá vale a rota.
5. **O caso do incidente no diagnóstico.** `docs/aia/diagnostico-por-habilidade.md` cita agora `operacao-funcoes-em-todas.int.test.ts › a escola criada pelo painel depois da global a herda`, que existe na linha 177 do teste. A citação do `cobertura` saiu.
6. **O estado no índice das AIAs.** As cinco linhas de `docs/aia/README.md` dizem agora "com o caso que a prova ou com a leitura do código dita nela". A de `sinais-e-alertas.md` remete ao `TODO.md`.
7. **Quando a função volta.** `docs/agentes.md:197` e `docs/runbook.md:1706` trazem a mesma frase: "só volta onde nenhuma vale mais".
8. **As duas funções de `sinais-e-alertas.md`.** O cabeçalho da guarda diz o limite: ela confere a mesma seção para `sinais_para_o_professor` e `resumo_e_alerta`. A mudança da guarda foi para o `TODO.md`.

O que ficou sem aplicar está na tabela da tarefa e tem linha no `TODO.md`.

Recomendações:
- `tools/guardas/suspensao-nas-aias.ts:135`: depois de `posix.normalize`, `..` só pode sobrar no começo do caminho. Então `forma.split('/').includes('..')` faz o mesmo que `forma.startsWith('..')`. Está certo como está; a forma curta só leria mais fácil.
- `tools/guardas/suspensao-nas-aias.ts:136`: a mensagem diz "sem "." nem ".."", mas a barra dupla e a barra no começo também caem nela. Escrever "na forma normal, a partir da raiz" diria a quem escreve a AIA por que a prova dele foi recusada.
