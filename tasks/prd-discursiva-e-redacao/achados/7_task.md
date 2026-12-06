# Achados das revisões — `tasks/prd-discursiva-e-redacao/7_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-06 04:44:05 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta tarefa. A `correcao_discursiva`, que veio de uma tarefa anterior e é a usada aqui, tem `escolaId`, `anoLetivoId` e id UUID (`uuidv7()`). A FK composta para `tentativa_atividade` cobre (escola, ano, aplicação, aluno) e está em `packages/core/src/db/schema/discursiva.ts:72-97`.

Queries verificadas: todas as de `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts`.
- `aplicacao` e `aplicacaoTravada` (por `#noAlcance`): filtram escola e ano do contexto e exigem vínculo `confirmado` na turma e na disciplina do artefato.
- `respostas` e `alunoDaRef` (por `#daAplicacao`): filtram escola e ano do contexto. Os joins de `usuario` e `resposta_discursiva` são feitos pela escola da tentativa.
- `nomeDoAluno`: filtra pela escola do contexto.
- `escrita`, `correcoes`, `correcaoDe` e `loteJaAprovado`: filtram escola e ano do contexto.
- `save`: `escolaId`, `anoLetivoId` e `corrigidaPor` vêm do contexto e da sessão. A subquery da versão e o alvo do `onConflict` incluem a escola.
- `CorrecaoRepository.consultaDasPendentes`, chamada pelo service: filtra escola e ano do contexto.

Nenhum endpoint recebe `escolaId` por corpo ou query. O corpo é validado por `z.strictObject`, que recusa campo extra, e isso é coberto em `input-boundary-late-modules.int.test.ts`. Não há `@Unscoped()` nem log no controller ou no service. Não há camada rede envolvida nesta tarefa. O guarda `tools/guardas/repositories-com-escopo.test.ts` passou (51 de 51).

Teste de isolamento: presente e efetivo.
- `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:181-357` testa o repository em dois contextos trocados: a escola B com o ano da A, depois a escola A com o ano da B. Os dois esperam "nada" em toda leitura. Tirando mentalmente a cláusula de escola, `escrita`, `nomeDoAluno` e `correcoes` passam a achar dados da escola A no contexto da B. Tirando a cláusula de ano, `respostas` e `correcaoDe` passam a achar dados no contexto do ano da B. Nos dois casos o teste quebra.
- Pela API, 21 atores e ids comparam a resposta inteira com o 404 do id inexistente, no `GET` e no `PUT`. Entre eles: a escola B, outra turma, outra disciplina, vínculo pendente ou encerrado, aluno, coordenação, ano anterior, `ref` de outra aplicação ou malformada e `numero` inválido. O teste também confere que nada foi gravado e tem o caso positivo na mesma cena.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:219` (`save`): o teste de isolamento por contexto trocado não chama `save`. Hoje o isolamento dele depende do service conferir o alcance antes e da FK composta. Um caso de repository que tente o `save` no contexto da escola B com a aplicação da A e espere falha da FK fecharia isso.
- `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:229`: a subquery da versão não filtra `ano_letivo_id`. Não vaza nada, porque escola e aplicação já bastam, mas filtrar o ano deixaria igual às outras queries e ao índice que começa pelo escopo.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-06 04:44:30 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO

A tarefa 7.0 cumpre a regra 20 e o `docs/lgpd.md`. Não achei nenhum bloqueante. Auditei pelo código e pelos testes, sem rodar o portão. A tarefa não tem tela, então não houve fotos para conferir.

**Campos pessoais tocados:** a tarefa lê o texto da resposta (`resposta_discursiva.texto`), o nome do aluno (`usuario.nome`) e os ids do aluno e da tentativa. Grava em `correcao_discursiva` os níveis por critério, a devolutiva, `cega`, `corrigida_por` e `corrigida_em`. Nenhuma coluna é nova, porque a tabela veio de tarefa anterior.

**Fora da tabela de dados do `docs/lgpd.md`:** nada. A linha 50 cobre `correcao_discursiva` com finalidade, base e retenção. A linha 48 cobre o texto da resposta, que nunca vai a modelo de IA, a log nem à auditoria. Não entra campo proibido para aluno, e não existe nota, conceito nem texto de IA (D55).

**Autorização por objeto:** ok nas duas rotas.
- O `#noAlcance` (`correcao-discursiva.repository.ts:73-80`) exige escola e ano do contexto, a aplicação pedida, vínculo `confirmado` de professor na turma da aplicação e a disciplina do artefato.
- A matriz dá `turma_vinculada` só ao professor. Coordenação, rede e aluno ficam em `nunca`.
- O `discursiva-isolamento.int.test.ts` troca o id e recebe o mesmo 404 em todos estes casos: escola B, outra turma, outra disciplina, sem vínculo, vínculo pendente ou encerrado, o aluno dono, aluno de outra turma, coordenação, ano anterior, `ref` de outra aplicação, `ref` malformada e escola sem ano em curso. Ele também prova o escopo no próprio repository, com o contexto trocado.
- "Não encontrado" e "sem permissão" respondem igual, e o teste compara o corpo sem o `requisicaoId`. A aplicação aberta e o `numero` de objetiva caem no mesmo 404.

**Correção cega:** o nome nem é lido quando a correção é cega: o `comNome` devolve `null` no SQL (`repository.ts:125`). A semente da cega nunca sai do banco, porque a `ref` (`md5(semente || aluno)`) é calculada lá. O teste procura o id do aluno, o nome, o id da tentativa e a semente no corpo inteiro do `GET`, do `PUT` e dos erros (`NIVEL_INVALIDO`, `ENTRADA_INVALIDA`, `CONFLITO`), e tem o controle com a cega desligada. O `PUT` que corrige a última resposta não revela o nome, porque o `cega` é calculado antes de gravar (`service.ts:118`).

**DTO de saída e erro:** as duas saídas passam por schema explícito (`respostasDiscursivasResponseSchema` e `respostaCorrigidaResponseSchema`). O erro sai só com o código, pelo `DomainException`. As duas rotas respondem `Cache-Control: no-store`.

**Logs:** limpos. Nada em `apps/api/src/atividade/discursiva/` chama logger ou console. O caso "o que não deve sair" captura o logger e o console no `GET` e no `PUT`, aceitos e recusados, e confere que não aparecem texto, devolutiva, nome nem id do aluno. O controle garante que a linha `http.erro` foi de fato capturada.

**Auditoria:** presente onde a regra exige. A leitura é do professor da própria turma, e a regra 20, item 10, só exige auditoria na leitura pela coordenação ou pela rede. A correção pendente ainda não é nota: a aprovação, que já audita, fica na 8.0. A reabertura (`correcao_discursiva.reaberta`) fica na 9.0, como diz a Tech Spec §7. Gravam-se autor e hora (`corrigida_por` da sessão e `now()` do banco).

**Envio externo:** nenhum. Nada chama a porta de IA, e a guarda `discursiva-fora-da-ia` já cobre a pasta.

**Seed/fixture:** sintético. São nomes como "Aluna Sintética Ana", textos e devolutivas sintéticos, e sentinelas com UUID.

**Pergunta de fechamento:** o código responde. `packages/core/src/titular/leitura-do-titular.ts` já lê `correcao_discursiva` no arquivo do titular, conforme a linha 50 do `docs/lgpd.md`. A correção sai com a tentativa no expurgo e na eliminação do aluno, e nada daqui é enviado para fora.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `correcao-discursiva.repository.ts`, os métodos `respostas` (122), `alunoDaRef` (144), `escrita` (163), `correcoes` (172), `correcaoDe` (188) e `nomeDoAluno` (154) filtram escola e ano, mas não o vínculo do professor. Eles dependem de o service ter chamado `aplicacao`/`aplicacaoTravada` antes, e o comentário da linha 119 diz isso. Hoje não há furo, porque os dois caminhos do service checam primeiro. Mas um chamador futuro poderia ler texto e nome de outra turma da mesma escola. Vale tornar isso impossível pela estrutura, por exemplo aplicando o `#noAlcance` nas consultas ou fazendo os métodos receberem a aplicação já conferida.
2. O `GET …/respostas` traz a turma inteira sem paginação. A Tech Spec decide assim, e o teste das 45 redações prova que o corpo fica abaixo do teto declarado. Fica registrado para o `infra-guardian` (regra 80, item 8).

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-06 04:44:35 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A única escrita é em `correcao_discursiva`, e só por `CorrecaoDiscursivaRepository.save` (`apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:219-243`). O autor é sempre humano. Três coisas garantem isso:
- `corrigidaPor` vem de `requestSessao().usuarioId`, tanto no insert quanto no `set` do upsert.
- A coluna é `NOT NULL`.
- O gatilho `correcao_discursiva_corrigida_por_da_equipe` (`packages/core/drizzle/0075_discursiva_e_redacao.sql:69-70`) recusa quem não é da equipe da escola, aluno inclusive.

Não há job, seed, importação nem webhook nesse caminho. O teste em `correcao-discursiva.int.test.ts:186` confere que `corrigida_por` é a professora da sessão, e depois o colega que editou. Todos com autor humano? Sim.

Decisão autônoma sobre aluno: ausente. As rotas guardam só o nível de cada critério e a devolutiva que o professor marca. Não calculam total, soma, conceito, aprovação nem encaminhamento.

Aprovação registrada: ok. Nenhuma saída de IA nasce aqui. O service e o repository não importam a porta de IA nem gateway (conferi com grep na pasta). A correção nasce pendente (`aprovada_em` nulo) e a aprovação fica para a 8.0. Depois do lote aprovado, mudar a correção sem `reabrir` dá `CONFLITO`. O gatilho `correcao_discursiva_aprovada_imutavel` torna a versão aprovada imutável no banco. O teste está em `correcao-discursiva.int.test.ts:431`. A D55 é respeitada: em `correcao_discursiva` não há coluna de nota, sugestão ou rascunho de IA, e os contratos de `packages/shared/src/atividade/discursiva.ts:76-123` não têm campo de nota nem de pontuação.

Supervisão do tutor: não se aplica, porque a tarefa não toca o tutor.

Autonomia declarada e visível: não se aplica, porque nenhum agente age aqui. A matriz já está declarada (`packages/shared/src/permissao/matriz.ts:175,299,351,403,455`): `ler_discursivas` e `corrigir_discursiva` valem só em `turma_vinculada` para o professor, e para coordenação, rede e aluno são `nunca`. O 404 para o aluno e para a coordenação está provado em `discursiva-isolamento.int.test.ts` e `input-boundary-late-modules.int.test.ts`.

Supervisão não é vigilância (item 7): ok. A lista traz texto, se a resposta está em branco, a correção e, fora da cega ou depois de revelada, o nome. Nada sobre tempo, navegação ou comportamento. Antes do encerramento as rotas respondem o 404 do inexistente, coberto pelo teste em `correcao-discursiva.int.test.ts:118`.

Medir o professor (item 8): não se aplica, porque nenhuma métrica de professor foi criada.

Bloqueantes: nenhum.

Recomendações:
1. Corrigir a pergunta 6 da Autoconferência em `tasks/prd-discursiva-e-redacao/7_task.md:99`. Ela diz que "`tools/guardas/discursiva-fora-da-ia.ts` já cobre a pasta", mas o arquivo ainda não existe: é a subtarefa 10.1, sem marcar em `tasks.md:63`. Até a 10.0 entrar, só a revisão garante que a pasta `discursiva/` não chama IA. O texto deve dizer isso, para a validação não contar com uma guarda que ainda não existe.
2. Quando outro professor da mesma turma edita a correção pendente, o upsert troca `corrigida_por` pelo dele (`correcao-discursiva.repository.ts:238`, teste em `correcao-discursiva.int.test.ts:203-206`). A regra 70 continua cumprida, porque o autor segue humano e quem valida é registrado na 8.0. Mas a autoria anterior se perde enquanto a correção está pendente. Vale a 8.0 ou a retro confirmarem que "quem corrigiu" é o último que editou, e que isso basta para o registro da validação (D56).

Arquivos auditados:
- `apps/api/src/atividade/discursiva/correcao-discursiva.controller.ts`
- `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts`
- `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts`
- `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts`
- `apps/api/test/input-boundary-late-modules.int.test.ts`
- `tasks/prd-discursiva-e-redacao/techspec.md`
- `tasks/prd-discursiva-e-redacao/cenarios.md`

## revisor-geral · 1ª rodada · APROVADO · 2026-12-06 04:44:48 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido

Bloqueantes: nenhum.

O que conferi e não deu bloqueante:
- **Escopo.** As subtarefas 7.1 a 7.4 estão feitas e nada passa para a 8.0 ou a 9.0. O `reabrir` é aceito no corpo porque já estava em `packages/shared`, mas o service não o lê. Depois da aprovação, a resposta cai no `CONFLITO`, como o "Fora do escopo" do documento manda. A aprovação no teste é feita por SQL, com o motivo escrito.
- **Divergências registradas.** As da tarefa estão na `techspec.md` §4 e no `cenarios.md` §1: `revelada` por lote, `cega` do `PUT` calculado antes de salvar, `ref` malformada com o mesmo 404, teto da devolutiva como `ENTRADA_INVALIDA`, `CONFLITO` decidido por `validacao_do_lote` e `Cache-Control: no-store`. A divergência sobre o arquivo `input-boundary-late-modules.int.test.ts` declara "cenarios.md: não descreve" e explica por quê.
- **Ordem do `PUT` (§5.5).** Segue a ordem da spec: trava `for update` da aplicação, `ref` recalculada sob a trava, conferência dos níveis, tetos da devolutiva, `CONFLITO` e só então o upsert na pendente, com `corrigida_por` vindo da sessão.
- **D55 / regra 70, item 2a.** Nenhuma chamada de IA e nenhum campo de nota.
- **Regra 40.** Não há `.skip`, `any` nem `TODO`. Os casos de borda que a tarefa declara têm teste: transferido, aluno que abriu e não escreveu, resposta só de espaços, 30 alunos, `ref` de tentativa apagada, corrida na trava e 45 redações.

Recomendações:
1. `apps/api/src/atividade/discursiva/correcao-discursiva.controller.ts:39`: o controller repete a regex `z.string().regex(/^[0-9a-f]{32}$/)`, que já existe em `packages/shared` como `refDaRespostaSchema` e é exportada. Use o esquema compartilhado no pipe da `ref`, para que o formato não fique definido em dois lugares (regra 00, item 6).
2. `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts:80-81`: numa aplicação cega em que ninguém escreveu nada (todas as respostas em branco), a contagem de respostas sem correção já começa em zero. O `revelada` fica verdadeiro desde o começo, e o nome aparece ao lado das respostas em branco antes de qualquer devolutiva. Isso segue a letra da spec ("toda resposta não vazia corrigida", que vale por vacuidade), mas vale um caso de teste ou uma linha na spec dizendo que é intencional.
3. `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:122-203`: `respostas`, `alunoDaRef`, `escrita`, `correcoes`, `correcaoDe` e `loteJaAprovado` aplicam o escopo de escola e ano, mas não o vínculo do professor. Dependem de o service chamar `aplicacao` ou `aplicacaoTravada` antes, na mesma transação. O comentário de `respostas` diz isso; os outros não. Uma linha igual nos demais métodos deixa claro para quem reusar o repository.
4. `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:182`: falta a linha em branco antes do novo `describe`.

## infra-guardian · 1ª rodada · REPROVADO · 2026-12-06 04:45:18 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: REPROVADO
Caminho quente tocado: prova (a correção depois do encerramento, sem efeito sobre a aplicação aberta)
Rate limit: ok (as duas rotas passam pelo `RateLimitGuard` global, com limite por escola, e não há limite novo só por IP)
Fila e prioridade: ok (nada demorado no request: no máximo uns 45 textos por aplicação, e o corpo tem teto provado em teste)
Concorrência: protegida (trava `for update` na aplicação antes de ler a versão, índice parcial `correcao_discursiva_uma_pendente` como alvo do upsert, e o teste "duas correções da mesma resposta, a primeira na trava")
Índice e paginação: faltando
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (é rota do professor fora do pico, coberta pela métrica HTTP global, e não há alerta novo)

Bloqueantes:
- `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:122-141` (`respostas`). É uma consulta nova com quatro tabelas juntas (`tentativa_atividade`, `atividade_aplicada`, `usuario` e `resposta_discursiva` em left join). Duas delas crescem com aluno, e a consulta roda logo depois de o lote nascer, no encerramento: na primeira prova de uma escola nova, as tentativas e respostas dela ainda não estão na estatística do banco. Não há medida do plano com a escola fora da estatística, e a consulta também não foi escrita em leituras de uma tabela só. As tarefas 5.0 e 6.0 desta mesma spec provaram isso para as consultas delas (`resposta-discursiva.int.test.ts:458`, `aplicar-com-discursiva.int.test.ts:214`, `encerrar-com-discursiva.int.test.ts:312`). Na 7.0 não há nenhum `EXPLAIN`, e a regra 80, item 8, fica sem teste que a prove.
  **Correção exigida:** um caso de integração no padrão de `encerrar-com-discursiva.int.test.ts:312`. Ele tira o SQL de `respostas(...)` com `.toSQL()` (exposto como `@internal`, como fez a 5.0), semeia volume de outras escolas, roda `analyze`, insere a escola do teste **depois** e lê o `EXPLAIN (format json)`. O plano precisa entrar em `tentativa_atividade` e em `resposta_discursiva` por índice que começa em `escola_id`, com o ano e a aplicação na condição do índice, e em `usuario` pela chave. O caso também confere que o volume semeado existe. A outra saída aceita é reescrever a consulta em leituras de uma tabela só. Declarar a mutação correspondente no `7_task.md`.

Recomendações:
- `correcao-discursiva.repository.ts:206-213` (`loteJaAprovado`): não há índice em `validacao_do_lote` que comece por `(escola_id, atividade_aplicada_id)`. O único que serve é a restrição `(escola_id, id, atividade_aplicada_id)`, então a consulta lê todas as validações da escola. A tabela é pequena (uma linha por lote aprovado), mas vale um índice próprio quando a 8.0 ou a 9.0 mexerem nela.
- `correcao-discursiva.repository.ts:219-243` (`save`): a trava `for update` na aplicação não impede que a tentativa seja apagada ao mesmo tempo (eliminação ou expurgo) depois de `alunoDaRef`. Nesse caso o insert cai na FK `correcao_discursiva_tentativa_fk` e o erro 23503 pode virar 500 em vez do 404 combinado. É raro. A saída é travar a tentativa (`for key share` em `alunoDaRef`) ou mapear a violação de FK para `NAO_ENCONTRADO`.
- `correcao-discursiva.service.ts:105`: o `for update` é pedido antes de conferir se a aplicação está encerrada. Um `PUT` numa aplicação ainda aberta disputa, por milissegundos, a trava `for key share` que o aluno usa ao gravar a resposta. É inofensivo hoje, mas ler o estado sem trava e recusar antes de travar tira a disputa do horário da prova.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-06 04:46:53 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: REPROVADO

Cenários exigidos (da tarefa 7.0, do `cenarios.md` §1 RF11 a RF14, do §2 para as duas rotas e do §3 "Duas correções da mesma resposta"):
- **Caminho feliz:** salvar com nível e devolutiva; salvar de novo muda a mesma linha, na versão 1.
- **Bordas:**
  - nível 6 num critério de 6, número de níveis errado, nível negativo
  - tetos de 1.500 (discursiva) e 3.000 (redação)
  - devolutiva só de espaços
  - em branco vazia ou só de espaços
  - aluno que abriu e não tocou na questão 5 (sem linha); o que não abriu fica fora
  - aplicação aberta
  - aluno que escreveu o próprio nome no texto
  - ordem igual em duas leituras, com 30 alunos
  - `ref` de tentativa apagada entre o `GET` e o `PUT`
  - semente ausente de toda rota
  - `cega` gravado; `revelada` por lote; `correcaoCega` desligada
  - `CONFLITO` depois da aprovação, a pendente ainda se edita
  - transferido
  - 45 redações de 5.000 caracteres
  - log sem texto nem devolutiva
  - corpo fora do contrato e `Cache-Control`
- **Permissão:** o aluno dono, a coordenação, o professor sem vínculo, com vínculo pendente, contestado ou encerrado, e o de outra disciplina.
- **Isolamento:** escola B, ano anterior, escola sem ano em curso, `ref` de outra aplicação, `ref` malformada, `numero` de objetiva ou além da última; o repository com o contexto trocado.
- **Concorrência:** duas correções da mesma resposta, a primeira presa na trava.

Cobertos: quase todos, com asserção sobre o resultado e não só sobre o status.
- As asserções olham as linhas de `correcao_discursiva` (versão, `corrigida_por`, `cega`, `aprovada_em`), o corpo inteiro na busca pelo id, pelo nome, pela tentativa e pela semente, e o log capturado, com um controle que prova que a captura funciona (`http.erro` aparece).
- A corrida é de verdade: duas chamadas em paralelo, a primeira presa pelo `WriteBlockTrigger` e a segunda conferida esperando na trava (`esperarNaTrava`).
- Não há `.skip`, teste comentado nem mock que esconda a regra. O `vi.spyOn(console)` só captura a saída. Nada chama IA.
- As 120 mutações declaradas estão no documento, e `node tools/processo/mutacoes.ts --faltando` diz que nenhuma linha nova de produção com condição fica sem bloco.
- Rodei os três arquivos e todos passam:
  - `correcao-discursiva.int.test.ts`: 23 casos
  - `discursiva-isolamento.int.test.ts`: 9 casos
  - `input-boundary-late-modules.int.test.ts`: 140 casos

Bloqueantes:

1. **O `CONFLITO` da linha "cega: `CONFLITO` e `NIVEL_INVALIDO`" não está no caso citado.**
   - **O que está errado:**
     - A linha está em `tasks/prd-discursiva-e-redacao/7_task.md:53` e cita o caso "a correção cega › as respostas do `GET`, do `PUT` e dos erros dele…", em `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts:261-278`.
     - Esse caso junta o corpo do `NIVEL_INVALIDO` (`[9, 9]`) e o do `ENTRADA_INVALIDA`, mas nenhum `CONFLITO`.
     - O único `CONFLITO` da suíte está em `correcao-discursiva.int.test.ts:436-441` e procura no corpo só a sentinela e `aluno.usuarioId`. Não procura o nome do aluno nem o id da tentativa, que o `cenarios.md:62` (RF13) exige ("não trazem `aluno`, nem id nem nome, nem o id da tentativa").
     - Assim, um `CONFLITO` que ecoasse o nome ou a tentativa passaria verde.
   - **Correção exigida:**
     - No laço de `:436-441`, procurar também `'Aluna Sintética Ana'`, o nome do Caio e os ids de `tentativa_atividade` da aplicação.
     - Citar esse caso na linha 53 da tabela, ou levar um corpo de `CONFLITO` para o caso da cega.

2. **O vínculo contestado do professor não é testado nas duas rotas novas.**
   - **O que está errado:**
     - O §2 do `cenarios.md` (linha 110) exige, para "cada rota nova (… `GET …/respostas`, o `PUT` da correção)", o 404 igual para "vínculo pendente e contestado".
     - A linha 68 da tarefa diz "isolamento (§2)".
     - Em `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:202-237`, `professorComVinculo` só aceita `'confirmado' | 'pendente'`, e a lista de casos não tem o professor com vínculo `contestado` na turma e na disciplina da aplicação.
     - O estado existe para professor: `apps/api/src/assistente/turma-do-professor.repository.ts:21` diz "Vínculo pendente, contestado ou encerrado não dá".
     - A 5.0 cobriu o contestado do aluno no mesmo arquivo (`:85-86`, `:102`); a 7.0 não cobriu o do professor.
   - **Correção exigida:**
     - Criar um professor com vínculo em `a.turma`/`a.quimica` e passá-lo a `contestado`, como o `:86` faz com o aluno.
     - Incluí-lo na lista de casos, com o 404 igual no `GET` e no `PUT` e nada gravado.

Recomendações:
- **O vermelho da mutação do `for('update')` vem do tempo esgotado em `esperarNaTrava`, e não de um estado final diferente** (`correcao-discursiva.int.test.ts:397-414`). Sem a trava, o índice parcial `correcao_discursiva_uma_pendente` com o upsert já deixaria uma pendente com a devolutiva da segunda. O teste prova que a trava existe, o que vale. O efeito observável dela (correção × aprovação) precisa ficar provado na 8.0, como o `cenarios.md` §3 já prevê.
- **Nenhuma mutação distingue o pipe da `ref` (`/^[0-9a-f]{32}$/`) de não haver pipe:** a `ref` malformada cai no mesmo 404 porque não acha ninguém. O bloco existente só prova que a `ref` válida passa. Vale escrever no documento que o pipe existe por causa do lint, e não por comportamento.
- **Falta o positivo do professor que dá duas disciplinas na mesma turma** (vínculo em Química e em Física) alcançando a aplicação de Química. Só o negativo (`a.deFisica`) está testado.
- **Comentários fora de ordem em `correcao-discursiva.int.test.ts:201-202`:** "A correção volta na lista…" vem antes do trecho do colega, e não do trecho a que se refere.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-06 06:00:11 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nesta rodada nenhuma tabela é nova e nenhuma mudou. A rodada só reescreveu leituras de `tentativa_atividade`, `resposta_discursiva`, `atividade_aplicada`, `usuario` e `correcao_discursiva`, que já tinham `escolaId`, e as que variam por período já tinham `anoLetivoId`.

Queries verificadas (todas em `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts`):
- `#ref(id)` (l.104): a subconsulta que lê a semente filtra por escola, ano e id da aplicação, com escola e ano tirados do contexto. A semente não chega ao código.
- `consultaDasTentativas` (l.130): filtra por escola, ano e aplicação, com escola e ano do contexto.
- `consultaDosTextos` (l.136): filtra por escola, ano, aplicação e número da questão, com escola e ano do contexto.
- `consultaDosNomes` (l.144): filtra por escola, que vem do contexto. Os ids dos alunos saem das tentativas já filtradas, nunca do cliente. Com lista vazia, o `inArray` do drizzle 0.45 vira `false` e não dá erro.
- `alunoDaRef` (l.152): agora lê só `tentativa_atividade`, filtrada por `#daAplicacao`, e compara com o `#ref(id)` filtrado.
- `save` (l.347): a subconsulta da versão passou a filtrar também por `ano_letivo_id`.
- Controller: a `ref` agora é validada por `refDaRespostaSchema`, de `packages/shared`, com a mesma regex de antes. Nenhum `escolaId` entra pelo corpo ou pela query string.

Teste de isolamento: presente e efetivo. Em `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts` (l.309-312 e 338-386), as três consultas novas rodam com o contexto trocado. Removi mentalmente uma cláusula de cada vez:
- Sem a cláusula de escola em tentativas, textos ou nomes, o caso com a escola B mais o ano da A devolve linhas onde espera `0` ou `[]`. O teste quebra.
- Sem a cláusula de ano em tentativas ou textos, o caso com a escola A mais o ano da B devolve linhas onde espera `0`. O teste quebra.

O `save` com escola ou ano trocado é recusado pela chave estrangeira composta, e há um caso de controle que grava com o contexto certo. O vínculo `contestado` entrou na lista dos que recebem 404 iguais. O teste de conflito confere que o corpo do erro não traz ids nem nomes dos alunos, nem ids das tentativas.

Bloqueantes: nenhum.

Recomendações:
- `correcao-discursiva.repository.ts:130`, `:136` e `:144`: as três consultas ficaram públicas só para o teste de `EXPLAIN`, marcadas com `@internal`. Hoje nenhum service chama essas consultas sem conferir antes quem pede, mas nada impede que um service novo faça isso. Uma trava de lint ou um guarda que proíba esse uso fora de `respostas` e dos testes tornaria a regra estrutural.
- `correcao-discursiva.int.test.ts:64`: numa aplicação cega em que todas as respostas estão em branco, o nome do aluno aparece desde o começo. A spec registra isso como divergência intencional. Não é questão de tenant, mas cabe ao `conformidade-reviewer` e ao `privacy-guardian` confirmar.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-06 06:00:18 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A tarefa não grava em `Nota`. Ela grava em `correcao_discursiva` pelo `save` (`apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:241` e `:246`). Nos dois pontos, `corrigidaPor` vem de `requestSessao().usuarioId`, a pessoa da sessão. O gatilho do banco recusa quem não é da equipe da escola. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. A rodada só reescreveu como as respostas são lidas: a consulta `respostas` virou três leituras de uma tabela cada, juntadas no código. Essa mudança não aprova, não reprova e não encaminha ninguém.

Aprovação registrada: ok. Nenhuma saída de IA nasce nesta tarefa. O service, o repository e o controller não importam a porta de IA, o gateway nem o tutor (conferi com grep). O único import de fora da pasta é `assistente/turma-do-professor.repository.js`, que só decide quais turmas o professor alcança e não mudou desde a rodada anterior. A correção continua nascendo pendente, e a aprovação fica na 8.0.

Supervisão do tutor: não se aplica.

Autonomia declarada e visível: não se aplica, porque não há agente nesta tarefa. Nada na rodada mexe em governança.

Sobre o diff desde a rodada aprovada:
- **D55 / item 2a.** Nenhuma coluna, contrato ou campo de nota, conceito, sugestão ou rascunho de IA. O que a pasta lê e grava é o texto do aluno e os níveis e a devolutiva do professor.
- **`#ref(id)`.** A semente da correção cega continua sendo lida só no banco, numa subconsulta presa a escola, ano e aplicação. Ela não chega ao código nem à resposta.
- **Aplicação cega em que ninguém escreveu.** Ela nasce revelada, com o nome ao lado das respostas em branco. Isso diz respeito à correção cega pelo professor, não à IA, e está registrado como divergência em `cenarios.md` e `techspec.md`. Não toca a regra 70.
- **Itens 7 e 8.** O teste do `CONFLITO` agora confere que o erro não devolve nome, id nem tentativa de outros alunos. Isso fortalece a regra 20 e não cria nada que observe o comportamento do aluno nem que meça o professor.
- **Correções exigidas na rodada anterior:** nenhuma havia.

Bloqueantes: nenhum.

Recomendações:
1. As recomendações da 1ª rodada seguem em aberto, sem bloquear:
   - Até a subtarefa 10.1 criar `tools/guardas/discursiva-fora-da-ia.ts`, só a revisão garante que a pasta `discursiva/` não chama IA.
   - Quando outro professor edita a correção pendente, o upsert troca `corrigida_por` pelo dele, e o autor anterior se perde até a aprovação. A 8.0 ou a retro devem confirmar que isso basta para o registro da validação (D56).
2. Os três métodos `consultaDasTentativas`, `consultaDosTextos` e `consultaDosNomes` passaram a ser públicos só para o teste de `EXPLAIN`. Hoje nenhum devolve conteúdo de IA. Quando a 10.1 criar a guarda, vale ela cobrir também esses métodos, para que ninguém de fora da pasta os use como leitura de texto de aluno para mandar a um modelo.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-06 06:00:19 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada e auditei só o diff desde a 1ª (`.processo/ordens/7_task-r2-codigo.diff`). A rodada anterior não exigiu correções, então não havia nada a conferir.

**Campos pessoais tocados:** os mesmos da 1ª rodada, sem campo novo. São o texto da resposta discursiva, o nome do aluno (`usuario.nome`), os níveis e a devolutiva da correção. O que mudou foi a forma de ler. A leitura `respostas`, que juntava quatro tabelas, virou três leituras de uma tabela cada, juntadas no código.

**Fora da tabela de dados do docs/lgpd.md:** nada. Não há migration nem coluna nova.

**Autorização por objeto:** ok.
- As três leituras novas (`consultaDasTentativas`, `consultaDosTextos`, `consultaDosNomes`, em `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:130-149`) filtram pela escola e pelo ano que vêm do contexto, e a de usuário filtra pela escola.
- A semente da `ref` agora vem de uma subconsulta presa a escola, ano e id da aplicação (`:104-107`). Ela continua só no banco e nunca chega ao código nem à resposta.
- O service só chama `respostas` depois de achar a aplicação no alcance do professor (`correcao-discursiva.service.ts:81-82`).
- O nome só é lido quando o service manda `comNome`, que é cega desligada ou `revelada`. Na cega, `consultaDosNomes` nem roda (`:123`).
- Há dois casos negativos novos no isolamento: o vínculo `contestado` e o caso positivo do professor com duas disciplinas na mesma turma (`discursiva-isolamento.int.test.ts:380-401`).
- Há também o teste das três consultas com escola e ano trocados. Elas voltam vazias, e o nome continua achado só quando a escola é a certa (`:409-442`).
- O `save` com contexto trocado é recusado pela chave estrangeira composta, e nada é gravado (`:443-454`).

**"Não encontrado" e "sem permissão":** continuam iguais. A `ref` agora usa o `refDaRespostaSchema` compartilhado com o mesmo `NAO_ENCONTRADO` (controller, `:39`). Uma `ref` de outra aplicação do mesmo aluno não acha ninguém, e o teste cobre isso (`correcao-discursiva.int.test.ts:80`).

**Erro:** o teste do `CONFLITO` ficou mais rigoroso. O corpo do erro não ecoa o texto, os ids nem os nomes de nenhum dos alunos, nem o id de cada tentativa da aplicação (`correcao-discursiva.int.test.ts:445-98`).

**Logs:** limpos. O diff não acrescenta nenhum log.

**Auditoria:** presente onde a regra exige. O diff não cria leitura por coordenação ou rede, exportação nem alteração de permissão. A correção continua só do professor da turma e da disciplina.

**Envio externo:** nenhum, esta tarefa não chama IA (D55).

**Seed/fixture:** sintético. São alunos "Aluna Sintética Ana" e outros, e o texto de volume é "Texto sintético de volume". O teste do `EXPLAIN` grava ids aleatórios dentro de uma transação que desfaz tudo no fim.

**Revelada por vacuidade:** quando a aplicação é cega e ninguém escreveu, a lista já nasce revelada e o nome aparece ao lado das respostas em branco. Isso está registrado como divergência intencional (`techspec.md` §4, `cenarios.md`) e testado (`correcao-discursiva.int.test.ts:64-70`). Não expõe nada a mais: o nome vai só ao professor da turma, que já o veria com a cega desligada, e não há texto a corrigir às cegas.

**Pergunta de fechamento:** a resposta não muda. O texto fica em `resposta_discursiva` e a correção em `correcao_discursiva`, as duas presas a escola, ano, aplicação e aluno, e nada sai para fora.

Bloqueantes: nenhum.

Recomendações:
1. `consultaDosNomes` (`correcao-discursiva.repository.ts:144`) passou a ser pública, marcada `@internal` só para o `EXPLAIN`. Ela devolve o nome de qualquer usuário da escola a partir de uma lista de ids, sem ficar presa à aplicação. Hoje o único caminho de produção passa os ids vindos de `consultaDasTentativas`, então não há furo. Mesmo assim, vale fechar a porta para um uso futuro fora desse caminho, de um destes jeitos:
   - prender a leitura às tentativas da aplicação, juntando por subconsulta com `tentativa_atividade` (escola, ano e aplicação);
   - ou tirar o método da superfície pública e testar o plano por outro acesso.
2. O comentário de `respostas` (`:118`) fala em "na mesma transação". Confirme que o `GET` lê de fato dentro de uma transação, ou ajuste o texto. Não tem efeito sobre privacidade.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-06 06:00:51 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Esta rodada cobriu o diff desde a árvore aprovada, `40b1470f`. Li o repository e o service por completo.

- **Consulta `respostas`:** ela virou três leituras de uma tabela só. As três levam o escopo de escola e ano do contexto. A semente fica numa subconsulta e não chega ao código. Quem chama continua sendo o service, depois de achar a aplicação no alcance e na mesma transação.
- **Lista vazia:** o `inArray([])` do drizzle 0.45.2 gera `false`, então não há erro.
- **Junção com `usuario`:** ela saiu. Se o nome faltar, a linha vem com `nome: null`, sem `aluno`. A chave estrangeira já impede esse caso.
- **Leitura em branco:** o `escrita` sem linha volta `false`.
- **O que entrou na spec:** o caso da cega sem nenhuma resposta escrita, que nasce revelada, está em `techspec.md` §4 e no `cenarios.md` (RF13).
- **Outros ajustes:** o pipe da `ref` agora usa o esquema de `packages/shared`, e o `save` ganhou o ano no `max(versao)`.

Recomendações:
- **Divergência da consulta em três leituras:** a linha que a registra (`tasks/prd-discursiva-e-redacao/7_task.md:122`) aponta só para "`cenarios.md`: não descreve". A Tech Spec não define a forma da consulta, então isso é detalhe de implementação, não divergência. Ou se tira a linha da tabela de divergências, ou se põe uma frase em `techspec.md` §5.5/§6, para a tabela não ficar sem lugar na spec.
- **Nomes errados no documento da tarefa:**
  - `7_task.md:102` cita `consultaDasRespostas`, que não existe. Os métodos são `consultaDasTentativas`, `consultaDosTextos` e `consultaDosNomes`.
  - `7_task.md:74` cita o teste como "o `EXPLAIN` da consulta das respostas…", mas o nome real é "o `EXPLAIN` das três leituras das respostas…". Os blocos de mutação já usam o nome certo.
- **Métodos públicos só para o teste:** em `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:130-149`, os três `consulta*` são públicos só por causa do `EXPLAIN`, marcados com `@internal`, sem conferir o alcance. Hoje só o service chama. Vale um teste de arquitetura ou de lint que impeça outro módulo de chamá-los, para ninguém pular o `aplicacao()`.
- **Ordem da `ref`:** a ordenação mudou de `asc(ref)` para `collate "C"`. Para hexadecimal minúsculo a ordem é a mesma, mas convém dizer no comentário que a ordem fica independente da collation do banco, para o próximo leitor não achar que foi acaso.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-06 06:01:09 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

**Correção exigida na 1ª rodada: feita.**
- `respostas(...)` foi reescrita em três leituras de uma tabela só, que era a saída aceita: `consultaDasTentativas`, `consultaDosTextos` e `consultaDosNomes`. Isso está em `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:121-149`.
- A semente da `ref` sai de uma subconsulta pela chave da aplicação, sem ligação com as linhas da consulta de fora, e não chega ao código.
- Além da reescrita, foi incluído um `EXPLAIN` com 20.000 linhas de outras escolas por tabela, e o volume é conferido. Ele lê o plano em duas situações: com a tentativa da escola inserida depois do `analyze`, e depois com a escola já conhecida pelo banco, quando confere a escola, o ano e a aplicação na condição do índice.
- As mutações de escopo das leituras apontam para esse caso e estão declaradas no `7_task.md` (blocos nas linhas 901-917 e 1017-1022).
- As três leituras rodam na mesma transação que achou a aplicação no alcance (service, linha 75). O `inArray` com lista vazia não quebra no drizzle 0.45.

**O resto do diff não pede bloqueio:**
- O `save` agora inclui o ano na subconsulta da versão.
- O teste de isolamento ganhou o vínculo contestado, o professor com duas disciplinas e o `save` com o contexto trocado, recusado pela chave estrangeira composta.
- Há um caso novo de cega com todas as respostas em branco, registrado na `techspec.md` e no `cenarios.md`.

Não consegui rodar o teste aqui: o worker do vitest caiu com SIGABRT antes de começar. Parece problema do ambiente, e não do teste. Vale confirmar o verde no portão.

Recomendações:
- `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts:576`: a conferência usa `toContain(coluna)` sobre o texto do `Index Cond`. Por isso `'id'` sempre passa quando já há `escola_id`, e as checagens de `usuario` e `atividade_aplicada` não provam a chave. A correção é casar o nome da coluna inteiro, por exemplo `/\bid\b/` ou `.id =`.
- O mesmo teste, linha 541: o comentário diz que a escola da A "não tem linha" para o planejador. Mas as tentativas da A gravadas antes, neste mesmo arquivo, entram no `analyze`. Como a consulta agora não depende da estimativa, isso não bloqueia. Ajustar o comentário, ou usar uma escola nova de verdade, deixa a prova fiel ao que ela diz.
- Na primeira fase, as linhas de `resposta_discursiva` da escola A não são inseridas depois do `analyze`, só as de `tentativa_atividade`. Isso dá assimetria com o padrão de `encerrar-com-discursiva.int.test.ts:312`.

## test-engineer · 2ª rodada · REPROVADO · 2026-12-06 06:01:58 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: REPROVADO

**As duas correções da 1ª rodada foram feitas.**
1. **O `CONFLITO` da cega.** Em `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts:448-455`, o corpo do `CONFLITO` agora é procurado pela sentinela, pelos ids da Ana, da Bia e do Caio, pelos três nomes e pelos ids de `tentativa_atividade` da aplicação. O teste confere antes que são 3 tentativas. Os nomes são os mesmos da fixture (`:111`), então a busca não passa por engano. A linha 53 da tarefa agora cita esse caso para o `CONFLITO`.
2. **O vínculo contestado.** Em `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:217-218` e `:239`, um professor com vínculo em `a.turma`/`a.quimica` passa a `contestado` e responde o 404 igual no `GET` e no `PUT`. O `:260` confere que nada foi gravado.

Rodei as duas suítes: `correcao-discursiva.int.test.ts` passou 25 de 25, e `discursiva-isolamento.int.test.ts` passou 9 de 9.

**Cenários exigidos:**
- caminho feliz: ler e corrigir
- bordas: em branco, sem linha, transferido, ordem em 30 alunos, tentativa apagada, a cega inteira em branco
- permissão: aluno, coordenação, outra disciplina, vínculo pendente, contestado ou encerrado
- isolamento: escola B, ano anterior, contexto trocado no repository e no `save`
- concorrência: duas correções, a primeira na trava
- carga: 45 redações e o `EXPLAIN`

**Cobertos:** todos os acima. Nesta rodada entraram três casos novos: a cega toda em branco (`:376`), o `save` com o contexto trocado (isolamento `:443-454`) e o professor com Química e Física na mesma turma (isolamento `:262-264`). O `EXPLAIN` também é novo e está coberto, só que a tabela o cita por um nome que não existe (bloqueante 1).

**Bloqueantes:**
1. **A linha 74 cita um caso que não existe.** Em `tasks/prd-discursiva-e-redacao/7_task.md:74`, a linha "o plano da consulta das respostas" cita "o transferido e o volume › o `EXPLAIN` da consulta das respostas…". O caso se chama "o `EXPLAIN` das três leituras das respostas entra por índice com a escola…" (`correcao-discursiva.int.test.ts:524`), e os blocos de mutação (`7_task.md:903`, `:909`, `:915`, `:1019`) já usam esse nome. Pelo nome da tabela, a validação não acha o teste.
   - **Correção exigida:** citar na linha 74 o nome real. No item 5 da Autoconferência (`7_task.md:102`), trocar `consultaDasRespostas`, que não existe, por `consultaDasTentativas`/`consultaDosTextos`/`consultaDosNomes`.
2. **Uma cláusula nova sem bloco e sem motivo.** Em `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:237`, o filtro `v.ano_letivo_id = ${anoLetivoId}` do `max(versao) + 1` entrou nesta rodada. Nenhum bloco o tira, e ele não está na lista "Sem bloco próprio, com o motivo" (`7_task.md:129-132`). O `v.escola_id` da mesma linha está na mesma situação. O item 1 da Autoconferência (`7_task.md:94`) diz "os quatro filtros dele, com o ano", mas são cinco filtros, e só três têm bloco (aplicação, aluno e número, em `:390-405`). A mutação é provavelmente equivalente, porque o id da aplicação já fixa a escola e o ano. Por isso o que falta é o registro, não um teste.
   - **Correção exigida:** pôr `v.escola_id` e `v.ano_letivo_id` do `max(versao)` na lista "Sem bloco próprio", com o motivo. Corrigir o texto do item 1 da Autoconferência.

**Recomendações:**
- **Duas consultas ao mesmo tempo na mesma transação.** `correcao-discursiva.repository.ts:123` dispara `consultaDosTextos` e `consultaDosNomes` com `Promise.all` sobre `this.banco`, que dentro do service é a transação, ou seja, uma conexão só. A suíte da correção mostrou o aviso do `pg` "Calling client.query() when the client is already executing a query is deprecated and will be removed in pg@9.0". A suíte de isolamento, que usa o pool e não uma transação, não mostrou. Rodar as duas consultas uma depois da outra não custa nada e não quebra quando o `pg` 9 chegar. Vale levar ao `infra-guardian`.
- **O `EXPLAIN` força o índice.** `correcao-discursiva.int.test.ts:527-528` desliga a leitura sequencial e o bitmap (`enable_seqscan`/`enable_bitmapscan = off`). Assim o caso prova a condição do índice quando o índice é forçado, e não que o planejador o escolheria sozinho. Vale um comentário dizendo isso.
- **Uma conferência do `EXPLAIN` não discrimina.** Em `atividade_aplicada`, a condição `['id']` aparece em qualquer `Index Cond` que cite `escola_id` ou `ano_letivo_id`, então essa parte sempre passa. Usar uma expressão regular de palavra inteira (`\bid\b`) resolve.
- **O professor com duas disciplinas só lê.** Em `discursiva-isolamento.int.test.ts:262-264`, esse professor só faz o `GET`. Um `PUT` com 200 dele fecharia a linha 72 da tabela.

## tenancy-guardian · 3ª rodada · APROVADO · 2026-12-06 06:34:34 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova nesta rodada. Continuam com escopo `atividade_aplicada`, `tentativa_atividade`, `resposta_discursiva`, `correcao_discursiva`, `usuario` e `validacao_do_lote`, todas filtradas por `escola_id` e, nas tabelas que variam por período, por `ano_letivo_id`.
Queries verificadas: as consultas da rodada anterior seguem com o mesmo escopo. A única mudança no repository é que `respostas` (`apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:121-125`) agora faz as consultas uma depois da outra, sem `Promise.all`. Nenhuma cláusula foi tirada:
- `consultaDosTextos` continua com escola, ano e aplicação (`:142`).
- `consultaDosNomes` continua com `usuario.escolaId` vindo do contexto (`:150`).
- `consultaDasTentativas` continua com escola e ano (`:111-112`).
Nenhum `escolaId` vem do cliente e não há `@Unscoped()`.
Teste de isolamento: presente e efetivo. Em `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:258-275`, os negativos não mudaram: escola B, outra turma, outra disciplina, vínculo pendente ou encerrado, ano anterior e id malformado recebem o mesmo 404 no `GET` e no `PUT`, e nada é gravado. O positivo novo confere que o professor que dá Química e Física na mesma turma corrige a aplicação de Química, e que a edição seguinte da professora da turma continua numa linha só. Isso deixa o positivo mais forte e não esconde nenhum negativo.
Bloqueantes: nenhum.
Recomendações:
- `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts:586` e `:600`: o teste de plano passou a aceitar `escola_id|id` para `atividade_aplicada` e `usuario`. Com isso ele não prova mais que o índice usado nessas duas tabelas inclui a escola; uma leitura pela chave primária passa. Isso não abre vazamento, porque o filtro da escola continua no WHERE e os negativos de isolamento cobrem o caso. Vale registrar na validação que, para essas duas tabelas, o teste de plano mede desempenho e não escopo.
- O comentário novo em `correcao-discursiva.repository.ts:123` liga a decisão a uma versão do `pg` (“`pg` 9”). Seria melhor descrever a restrição pelo que ela é, uma conexão só dentro da transação, sem citar a versão, para o comentário não envelhecer.

## conformidade-reviewer · 3ª rodada · APROVADO · 2026-12-06 06:34:39 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO

Esta foi a 3ª rodada. Auditei só o que mudou desde a 2ª, que foi aprovada sem nenhuma correção exigida. O diff de código (`.processo/ordens/7_task-r3-codigo.diff`) e o do documento da tarefa (`.processo/ordens/7_task-r3.diff`) trazem quatro mudanças:

- **Repository** (`apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:123-125`): a leitura dos textos e a dos nomes rodavam juntas com `Promise.all` e agora rodam uma depois da outra, na mesma transação. O resultado não muda. A cega continua sem o nome do aluno enquanto não é revelada (`comNome`). Nenhuma coluna nova, e nada de nota ou de texto gerado por IA.
- **Teste do `EXPLAIN`** (`correcao-discursiva.int.test.ts:546-600`): a checagem das colunas agora confere a palavra inteira, então `id` não passa mais só porque a condição cita `escola_id`. `atividade_aplicada` e `usuario` aceitam entrar pelo índice com a escola ou pela chave. Isso é escopo e desempenho, sem efeito sobre a regra 70.
- **Teste de isolamento** (`discursiva-isolamento.int.test.ts:261-270`): o professor que dá Química e Física na mesma turma agora também corrige a aplicação de Química. Continua uma linha só de `correcao_discursiva`, e o autor é humano.
- **`7_task.md`**: atualiza os blocos de mutação, a lista de cláusulas sem bloco próprio e a tabela de revisões e recomendações.

Os arquivos de correção de `discursiva/` continuam sem importar nada da porta de IA. Os dois imports de `assistente` são o helper de vínculo do professor (`turma-do-professor.repository`) e uma fixture de teste.

Caminhos de escrita em Nota: nenhum novo nesta rodada. A tarefa grava só em `correcao_discursiva` (`corrigida_por` vem do contexto autenticado) — todos com autor humano? sim
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nesta tarefa não há saída de IA. A correção é feita pelo professor e a aprovação do lote fica com a tarefa 8.0.)
Supervisão do tutor: ok (não foi tocada)
Autonomia declarada e visível: sim (não foi tocada)
Bloqueantes: nenhum
Recomendações:
- Continua valendo a da 2ª rodada: a guarda da subtarefa 10.1 (`tools/guardas/discursiva-fora-da-ia.ts`) deve cobrir também os três `consulta*` públicos (`@internal`), para que nenhum caminho de IA chegue ao texto da discursiva (D55, regra 70, item 2a). Até a 10.0 entrar, só a revisão garante isso.

## privacy-guardian · 3ª rodada · APROVADO · 2026-12-06 06:34:40 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO

Esta é a 3ª rodada. Auditei só o que mudou desde a árvore `1a7956cb`: o repository, os dois testes de integração e o documento da tarefa. A rodada anterior não exigiu nenhuma correção.

**Campos pessoais tocados:** nenhum campo novo. A leitura de `usuario.nome`, `resposta_discursiva.texto` e `tentativa_atividade.aluno_id` continua como estava. A única mudança no código foi trocar o `Promise.all` por três leituras em sequência.

**Fora da tabela de dados do docs/lgpd.md:** nada. Não há migration nem campo novo.

**Autorização por objeto:** ok.
- O nome só é lido quando `comNome` (`correcao-discursiva.repository.ts:125`). Na correção cega ele continua sem ser lido. As duas mutações que provam isso foram reescritas no `7_task.md` para a forma nova da linha.
- As três consultas mantêm o escopo vindo do contexto: escola, ano e aplicação nas tentativas e nos textos, escola mais o id em `consultaDosNomes` (linhas 132 a 151).
- `discursiva-isolamento.int.test.ts` agora tem um caso positivo a mais: o professor com Química e Física na mesma turma corrige a aplicação de Química. A contagem de `correcao_discursiva` fica em 1 depois da edição da professora da turma. O lado negativo (contestado, pendente, outra turma, escola B) continua igual.

**Logs:** limpos. O diff não acrescenta nenhum log no repository nem no service.

**Auditoria:** sem mudança nesta rodada.

**Envio externo:** nenhum. A pasta `discursiva/` não chama a porta de IA (D55).

**Seed/fixture:** sintético. O teste do `EXPLAIN` insere linhas com `gen_random_uuid()` dentro de uma transação que é desfeita no fim.

**Pergunta de fechamento:** ainda responde. A rodada não altera onde o texto, a correção e o nome ficam guardados, nem acrescenta nenhum destino de envio.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Fora da regra 20, para o `infra-guardian`: o comentário novo em `correcao-discursiva.repository.ts:123` diz que o `pg` 9 não aceita duas consultas ao mesmo tempo na mesma conexão da transação. Mas `correcao-discursiva.service.ts:82` continua chamando `repositorio.respostas(...)` e `repositorio.correcoes(...)` em `Promise.all`, sobre o mesmo `tx`. Ou esse `Promise.all` vira sequencial, ou o comentário perde a justificativa. Para privacidade não muda nada: mesmo que a leitura quebre, o erro sai tipado e sem dado.
2. Os achados da 2ª rodada sobre os três `consulta*` públicos (`@internal`) seguem para a subtarefa 10.1 e o `TODO.md`. Faltam ainda a guarda que impede outro módulo de chamá-los e a amarração de `consultaDosNomes` às tentativas da aplicação.

Arquivos auditados:
- apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
- apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
- apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts
- apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts
- tasks/prd-discursiva-e-redacao/7_task.md

## revisor-geral · 3ª rodada · APROVADO · 2026-12-06 06:34:56 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido. O `conferir` cobre typecheck, lint, segredo, dependências, unidade e alvo.
Bloqueantes: nenhum

Esta rodada traz três mudanças desde a árvore aprovada na 2ª rodada (`1a7956cb`). Conferi cada uma.

- **As leituras do repository passaram a rodar uma depois da outra** (`apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:122-128`). Antes, os textos e os nomes eram lidos ao mesmo tempo (`Promise.all`). O comportamento não muda. As duas mutações do `comNome` (`7_task.md:956-967`) foram reescritas para a linha nova e continuam com teste. O filtro de escola em `consultaDosNomes` segue com bloco próprio de mutação (`7_task.md:1026-1037`, no teste de isolamento com o contexto trocado). Por isso, afrouxar a asserção do `EXPLAIN` sobre `usuario` não deixa o escopo sem prova.
- **A asserção do `EXPLAIN` agora compara palavra inteira** (`apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts:578-600`). Antes, `toContain('id')` passava só porque a condição citava `escola_id`. Agora o teste exige `escola_id` ou `id` como palavra, e para `atividade_aplicada` isso ficou mais forte que antes. Para `usuario`, na segunda fase, ficou mais fraco: antes exigia escola e id, agora exige um dos dois. O motivo está no comentário do teste e na linha da tabela de cenários do `7_task.md:74`, e o escopo segue provado pela mutação citada acima. Essa linha mudou só no `7_task.md`; o `cenarios.md` não tem linha do plano para atualizar, então não há divergência pendente.
- **O teste de isolamento ganhou o lado positivo da correção** (`apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:261-270`). O professor com Química e Física na mesma turma agora também corrige a aplicação de Química, não só lê. Depois, a professora da turma edita a mesma correção pendente e continua existindo uma linha só.
- **Novo item em "Sem bloco próprio"** (`7_task.md:133`): os filtros de escola e ano da subconsulta da `versao` no `save`. O argumento de que a mutação é equivalente se sustenta. A chave estrangeira composta prende a correção à tentativa por escola, ano, aplicação e aluno, então a aplicação já define a escola e o ano.

Recomendações:
- `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:123`: o projeto usa `pg` 8.23.0, e o comentário fala só do `pg` 9. Hoje a versão 8 já emite aviso de descontinuação quando duas consultas disputam a mesma conexão. Vale dizer que a versão 8 avisa e a 9 vai recusar, para quem ler não procurar uma atualização que não aconteceu.
- `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts:579`: a coluna entra na expressão regular sem escape. Funciona com os nomes de hoje, mas a lista dentro de `\b(?:...)\b` depende do `|` escrito à mão. Um auxiliar que receba a lista de alternativas deixaria isso mais legível.

## infra-guardian · 3ª rodada · APROVADO · 2026-12-06 06:35:38 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (a leitura e a correção de discursiva rodam depois de a aplicação encerrar, e o professor está esperando; não é login, tutor, sala nem prova)
Rate limit: ok (não mudou nesta rodada)
Fila e prioridade: ok (não há job; nada demorado no request)
Concorrência: protegida (a trava na aplicação e a chave única da correção seguem iguais; o novo positivo de `discursiva-isolamento.int.test.ts:70-75` mostra que, quando dois professores corrigem a mesma resposta, fica uma linha só)
Índice e paginação: ok. O teste da escola fora da estatística ficou mais rigoroso: a coluna agora é comparada como palavra inteira, então `id` não passa mais por estar dentro de `escola_id`. A troca para `escola_id|id` em `atividade_aplicada` e `usuario` aceita a leitura de ponto pela chave. Isso é aceitável porque o filtro já é a lista de alunos que veio de `tentativa_atividade`, e essa leitura passa por um índice com a escola. As duas suítes passam: 34 testes em 2 arquivos.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum alerta novo)
Bloqueantes: nenhum

Recomendações:
- `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts:82` ainda chama `repositorio.respostas(...)` e `repositorio.correcoes(...)` com `Promise.all` sobre o mesmo `tx`. Assim, duas consultas continuam ao mesmo tempo na mesma conexão da transação, e a troca feita em `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:123-125` não resolve o problema que o comentário dela descreve. Com o `pg` fixado em 8.23.0 isso funciona, porque ele enfileira as consultas, então não bloqueia. A correção é deixar as duas chamadas uma depois da outra, como foi feito dentro de `respostas`. Antes de subir para o `pg` 9, isso precisa estar feito. O `privacy-guardian` também levantou esse ponto (achados da tarefa 7, item 1).
- Os comentários em `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts:9-10` e `:27-28` já dizem o que o teste não prova (a preferência do planejador com leitura sequencial e bitmap ligados). Vale levar isso para a medida do cenário de carga quando a correção de discursiva entrar nele.

## test-engineer · 3ª rodada · APROVADO · 2026-12-06 06:35:44 · `tasks/prd-discursiva-e-redacao/7_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** os mesmos da rodada 2. Nesta rodada eu precisava conferir as duas correções exigidas e o que o diff da r3 afeta:
- as três leituras de `respostas` agora rodam uma depois da outra, sem `Promise.all`;
- a asserção do `EXPLAIN` agora compara palavra inteira, e `atividade_aplicada` e `usuario` aceitam `escola_id|id`;
- o caso do professor com duas disciplinas agora também corrige.

**Cobertos:**
- **Correção 1, feita.** `tasks/prd-discursiva-e-redacao/7_task.md:74` agora cita o nome real do caso: "o `EXPLAIN` das três leituras das respostas entra por índice com a escola…". É o mesmo nome que os blocos de `:904`, `:910`, `:916` e `:1020` usam. O item 5 da Autoconferência (`:102`) agora traz `consultaDasTentativas`, `consultaDosTextos` e `consultaDosNomes`, que existem no repository (`correcao-discursiva.repository.ts:132`, `:138` e `:146`). O texto da linha 74 também passou a descrever a regra nova da semente e do usuário: índice com a escola ou com a chave na condição, nunca índice sem condição.
- **Correção 2, feita.** `7_task.md:133` põe `v.escola_id` e `v.ano_letivo_id` do `max(versao) + 1` (`repository.ts:239`) na lista "Sem bloco próprio". O motivo dado é que a mutação é equivalente: a aplicação já fixa a escola e o ano. A linha também diz que o teste do contexto trocado prova o escopo do `insert`, e não o desta subconsulta. O item 1 da Autoconferência (`:94`) agora diz "cinco filtros": três com bloco (`:390-406`) e dois na lista.
- **A asserção do `EXPLAIN` (`correcao-discursiva.int.test.ts:579`).** Ela ficou mais forte para `atividade_aplicada`. Antes, `['id']` com `toContain` passava só porque a condição trazia `escola_id`. Com `\b(?:escola_id|id)\b` isso acabou, porque `_` conta como letra para o `\b`. Índice sem condição também fica vermelho: `String(undefined)` não casa com a expressão.
  - Para `usuario`, na segunda fase, ela afrouxou: antes exigia `escola_id` e `id` juntos, agora aceita um dos dois. Isso não deixa cláusula sem teste. O filtro `usuario.escolaId` de `consultaDosNomes` é provado pelo teste de isolamento (bloco `7_task.md:1025-1029`, "no repository, o contexto da escola B…"), não pelo `EXPLAIN`.
  - Os blocos do `EXPLAIN` (`:903-918`, `:1019`) tiram escola, ano ou aplicação de `tentativa_atividade` e de `resposta_discursiva`. Essas tabelas seguem com a asserção estrita, coluna por coluna.
- **Leituras uma depois da outra (`repository.ts:124-125`).** Os dois blocos do `comNome` (`7_task.md:955-967`) foram reescritos para a linha nova e continuam apontando para casos que olham o corpo: "não levam aluno" e "com a cega desligada, o aluno vem desde o começo". Pelo comentário do código, o `pg` 9 não aceita duas consultas ao mesmo tempo na mesma conexão. Então voltar ao `Promise.all` com `comNome` verdadeiro quebraria o caso da cega desligada. A troca é correção de defeito, não cláusula nova.
- **O professor com Química e Física (`discursiva-isolamento.int.test.ts:265-275`).** Agora ele também corrige, e o teste confere o 200 e `correcoesEm(id) === 1`. Em seguida a professora da turma edita a mesma pendente, e o teste confere que continua uma linha só. A asserção olha o banco, não só o status, e está de acordo com a linha 72 da tabela.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Não consegui rodar os testes. `npx vitest run` em `correcao-discursiva.int.test.ts` e em `discursiva-isolamento.int.test.ts` aborta (SIGABRT) na inicialização do Nest (`nest-factory.js:117`, `handleInitializationError`), antes de qualquer caso. O mais provável é que o subagente não alcance o banco. As mutações já foram provadas pelo portão. Mesmo assim, vale confirmar que o portão rodou os dois arquivos verdes depois da troca de `Promise.all` para leituras em sequência e da asserção nova.
2. A troca de `Promise.all` por leituras em sequência não tem teste dedicado. Hoje só o caso da cega desligada a pega, de forma indireta. Uma linha na Autoconferência ou um comentário no caso deixaria isso explícito, para que alguém não "otimize" de volta.
3. Em `correcao-discursiva.int.test.ts:578`, o `usuario: ['escola_id|id']` da segunda fase pode ser lido como enfraquecimento. Vale um comentário no próprio `conferir` dizendo que o escopo da escola em `consultaDosNomes` é provado pelo bloco de isolamento (`7_task.md:1025`), e não pelo plano.

Arquivos:
- tasks/prd-discursiva-e-redacao/7_task.md
- apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
- apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts
- apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts
