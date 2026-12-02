# Achados das revisões — `tasks/prd-correcao-e-atencao/4_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-02 00:24:33 · `tasks/prd-correcao-e-atencao/4_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova nesta tarefa. `gabarito_corrigido` (veio da 1.0) tem `escola_id` e `ano_letivo_id`, id UUID v7 e uma FK composta para o artefato com escola e ano. A coluna nova lida em `entrega` (`gabarito`) e `substitui_id` estão numa tabela que já tem escola e ano.
Queries verificadas: as listadas abaixo, nos arquivos da tarefa.
- `GabaritoRepository.registrosDaAplicacao` e `registrosDosOriginais`: escola e ano vêm de `requireEscolaId` e `requireAnoEmCurso`.
- `CorrecaoDeObjetivaRepository.lotesVigentes` e `recalcularLote`: usam `#escopoDoLote`, que tira escola e ano do contexto. O `update` de `correcao` também filtra escola e ano do contexto.
- `historicoAprovado` e `consultaDoHistorico`: o escopo está em `correcao`, e a subconsulta do `substituto` fica presa ao `entrega` já escopado.
- `agora()`: não lê tabela, mas exige escola no contexto.
- `CorrecaoRepository.lockLote`: a leitura prévia passa por `#lotes`, que tem escopo e vínculo da professora. Depois trava a aplicação filtrando escola e ano do contexto.
- `AtividadeAplicadaRepository.#comOGabarito`: só recebe linhas de `#lidas`, que já estão no alcance da professora, e lê os registros com escopo do contexto.
- `MinhaAtividadeRepository.diagnostico`: ganhou só a coluna `entrega.gabarito`, e o join continua escopado pelo aluno da sessão.

Nenhum endpoint aceita `escolaId` do corpo ou da query. Não há `@Unscoped` novo. Nada toca a camada de rede. Não há id sequencial.

Teste de isolamento: presente e efetivo, em `apps/api/src/atividade/correcao/recorrecao.int.test.ts`.
- `gabarito.repository` (:659): ids da escola B, escola trocada, ano trocado, e duas atividades da escola A. Cada termo do `where` tem uma mutação declarada.
- `lotesVigentes` (:691) e `recalcularLote` (:344): escola trocada, ano trocado, aplicação errada, id errado e estado errado. Ao final o caso confirma que, no contexto da dona, o recálculo acontece. Sem a cláusula de escopo, o teste quebra.
- Aprovar o lote de outra escola e aprovar um id que não existe respondem igual, `NAO_ENCONTRADO` (:720).
- `apps/api/src/atividade/atividade-isolamento.int.test.ts` foi adaptado às assinaturas novas de `lotesVigentes` e `historicoAprovado`.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/correcao/correcao.service.ts:174` abre o `GabaritoRepository` com `this.banco` em vez do `banco` que o `#build` recebe. O escopo continua certo, mas a leitura fica fora da transação de quem chamou. Também faz o parse do `conteudo` uma segunda vez. Usar o `banco` do parâmetro e reaproveitar as questões já lidas.
- Em `lockLote` (`apps/api/src/atividade/correcao/correcao.repository.ts:141`), o docblock poderia dizer que a leitura prévia sem trava existe só para achar a aplicação, e que a decisão vale pela releitura em `for update`.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-02 00:25:06 · `tasks/prd-correcao-e-atencao/4_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. A tarefa só lê `entrega.gabarito`, que guarda alternativas de 0 a 3 e não é dado de pessoa, e `gabarito_corrigido`, criado na 1.0. O recálculo no lugar regrava as correções do aluno no lote pendente (acertos, branco, habilidades, destaques) e zera `correcao.destaque_aberto_em` e `destaque_aberto_por`. Isso só acontece no pendente; o aprovado não é tocado. O aluno ganha `gabarito` lido do lote aprovado em `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:238`. É o gabarito da questão, não dado do aluno.

Fora da tabela de dados do docs/lgpd.md: nada. A tabela já tem a linha do `gabarito_corrigido` (`docs/lgpd.md:101`) e a do lote recorrigido com `destaque_aberto_por` (`docs/lgpd.md:102`).

Autorização por objeto: ok.
- `lockLote` (`apps/api/src/atividade/correcao/correcao.repository.ts:140-149`) primeiro lê o lote por `#lotes`, que exige o escopo e o vínculo da professora com a turma e a disciplina. Só depois trava a aplicação, já com escola e ano na consulta.
- O `gabaritoDesatualizado` da lista (`atividade-aplicada.repository.ts:229-241`) só recebe linhas que já passaram por `#lidas`, que só traz o que está no alcance da professora. `registrosDosOriginais` ainda filtra escola e ano pelo contexto.
- `GabaritoRepository.registrosDaAplicacao`, `lotesVigentes` e `recalcularLote` aplicam o escopo no repository, e o isolamento deles é testado com escola trocada e com ano trocado.
- `aprovar-lote` responde `NAO_ENCONTRADO` tanto para o lote de outra escola quanto para um id que não existe.
- O aluno continua lendo só o lote `aprovada` da turma dele (`minha-atividade.repository.ts:449-450`). O recorrigido pendente não aparece para ele.

Logs: limpos. Nenhum log novo no diff, e o teste novo não tem `console.`.

Auditoria: presente onde a regra exige. Recalcular um pendente não é alteração de nota, porque nota só existe depois da aprovação humana. O aprovado desatualizado nunca é alterado: ganha um pendente com `substitui_id`. A aprovação desse substituto, com o registro em `validacao_do_lote`, é a 5.0.

Envio externo: nenhum. O recálculo é uma conta feita aqui, sem chamar provedor de IA, então não há o que registrar em `ExecucaoAgente`.

Seed/fixture: sintético. `corrigirGabaritoNoBanco` e `semearLote`, em `apps/api/test/atividade.fixture.ts`, usam a escola de teste e a professora de teste. O único texto livre é "Gabarito errado na questão 2.".

Exposição: o DTO continua explícito. `paraATela` e `#build` acrescentam só o booleano `gabaritoDesatualizado`. `#comOGabarito` tira da resposta `origemId`, `gabaritoDoArtefato` e o `gabarito` do lote antes de ela sair. O teste do papel confere que, entre as chaves com "gabarito", só saem `gabaritoDesatualizado` e `resumo.porQuestao[].gabarito`.

Pergunta de fechamento: o código continua respondendo. O pendente recalculado troca a correção no lugar e não cria linha nova de dado do aluno. O aprovado e o substituído continuam ligados pelo `substitui_id`, que é o que deixa reconstruir o que valeu para o aluno e quando.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/correcao/correcao.service.ts:184` valida o conteúdo do lote com `conteudoDeAtividadeSchema.parse` pela segunda vez no `#build` (a primeira é em `questoesDoLote`). Reaproveitar o gabarito do artefato que já foi lido evita a repetição. Não mexe em dado pessoal.
- O histórico na abertura do destaque agora também traz lotes `substituida` aprovados antes do corte. São os mesmos dados de antes (título, acertos, total). Vale uma linha no `docs/lgpd.md:102`, ou na AIA da correção, dizendo que o histórico mostrado à professora é o do lote aprovado naquele instante, para o arquivo do titular explicar de onde vem o número.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-02 00:25:17 · `tasks/prd-correcao-e-atencao/4_task.md`

**VEREDITO: APROVADO**

Esta tarefa não tem tela nem foto. A auditoria cobriu o diff da 4.0 e o que ele afeta: a aprovação, a leitura do aluno e o histórico. O teste de unidade `gabarito.test.ts` roda verde (10 de 10). O de integração `recorrecao.int.test.ts` eu li, não rodei.

**Caminhos de escrita em Nota:** este diff abre dois caminhos novos, e nenhum deles grava resultado que valha.
- `createLote` grava o substituto, que nasce `pendente`, com `substitui_id` e o `gabarito`.
- `recalcularLote` regrava só o lote em `pendente`: o `where` repete `estado = 'pendente'` e lança se nada mudou.
- Os dois correm pelo `encerrar` da professora e pela rotina `encerrarPeloLimite`. Nenhum deles aprova.
- O resultado que vale continua passando só por `aprovarLote`, que exige pessoa na sessão, leitura conferida (`marcaDoApresentado`), destaques abertos e `validacao_do_lote`.

Todos com autor humano? **Sim.** O aprovado nunca é tocado: quem recebe a conta nova é o substituto pendente.

**Decisão autônoma sobre aluno:** ausente.

**Aprovação registrada:** ok.
- O recorrigido nasce pendente.
- O pendente recalculado no lugar perde as aberturas de destaque (`destaqueAbertoEm/Por = null`). A marca do que foi apresentado também muda, porque o `porQuestao[].gabarito` passa a vir de `gabaritoDoLote`. Por isso a leitura de antes responde `CONFLITO` (`recorrecao.int.test.ts:162` e a corrida em `:523`).
- O aluno (`minha-atividade.repository.ts:437`, junção com `estado = 'aprovada'`) e o desempenho continuam lendo o aprovado, no gabarito gravado nele (`recorrecao.int.test.ts:119-121`).

**Supervisão do tutor:** fora do escopo, sem mudança.

**Autonomia declarada e visível:** sim, sem mudança.

**Itens 7, 8 e 9:**
- O histórico do destaque compara o aluno só com ele mesmo, com corte no instante do lote e sem a própria aplicação.
- Nenhum campo novo guarda texto sobre o aluno e nada infere emoção.
- Discursiva e redação não são tocadas: é só objetiva, sem IA.
- Nenhuma métrica de professor foi criada.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Aluno pode ficar fora da conta nova no `recalcularLote` (`packages/core/src/atividade/correcao-de-objetiva.repository.ts`). Ele atualiza correção por `alunoId` e não confere quantas linhas mudaram. Quem está em `respostas` e não tem linha no lote fica fora sem aviso. Quem tem linha e não está mais em `respostas` fica com a conta do gabarito antigo. A professora aprova o que vê, então a regra 70 não cai. Mesmo assim, vale exigir uma linha por aluno, ou provar que as respostas ficam congeladas depois do encerramento, inclusive no lançamento à mão do papel. É assunto do `test-engineer` e do `revisor-geral`.
2. O "Corrigir de novo" não deixa registro próprio na auditoria, tanto o recálculo no lugar quanto o substituto criado. A consulta "o que gerou, quem aprovou, quando" é respondida na aprovação, pelo `validacao_do_lote` com o apresentado, e na 6.0, pelo `gabarito.corrigido`. Um `lote.recorrigido` com `substitui` deixaria o dossiê (D61) mais direto para o caso em que o `encerrar` roda de novo depois de uma rejeição. Fica para a 5.0 ou a 6.0 decidir.
3. `apps/api/src/atividade/correcao/correcao.service.ts`: o `read` faz o parse do `conteudo` duas vezes, uma no `questoesDoLote` e outra no `gabaritoDesatualizado`. Não muda a regra; é só leitura do código.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-02 00:25:56 · `tasks/prd-correcao-e-atencao/4_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As subtarefas 4.1 a 4.5 estão feitas. Não entrou nada da 5.0 (aprovar o recorrigido, `recorrecao`), da 6.0 (a rota do gabarito) nem da 9.0 (a explicação). O `explicacao` continua saindo em `meu-diagnostico`, como a 9.0 prevê.

Aderência à Tech Spec: ok.
- O `corrigirLote` segue a §5.2 na ordem: lê o pendente, o aprovado e o efetivo; não faz nada com o vigente já no efetivo ou com a função suspensa; recalcula o pendente no lugar, mantém o `substitui_id` e perde as aberturas; o aprovado desatualizado ganha um pendente com `substitui_id`.
- O histórico usa um corte só (`criadaEm` do lote) e `excetoAplicacaoId`, no cálculo e na abertura do destaque.
- O `meu-diagnostico` lê o `gabaritoDoLote`.
- A troca no `lockLote` (trava a aplicação em `for key share` antes do lote) está de acordo com a ordem de travas do `cenarios.md` §3 (artefato, aplicações, lote pendente, lote aprovado). Está declarada na Autoconferência, item 8, e não é divergência silenciosa.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum.

Recomendações:
1. `apps/api/src/atividade/correcao/correcao.service.ts:162`: o `gabaritoDesatualizado` faz o parse do `lote.conteudo` uma segunda vez, numa linha muito longa. Ele também usa `this.banco` em vez do `banco` que o `#build` recebe. Vale extrair para uma função pequena que receba as questões já lidas.
2. `packages/core/src/atividade/correcao-de-objetiva.repository.ts`, `agora()`: o `select now()` passa por `from(sql\`(select 1) as relogio\`)` e por uma chamada a `requireEscolaId()` só como cerimônia. Um `select now()` direto (`execute`) lê melhor.
3. `packages/core/src/atividade/correcao-de-objetiva.repository.ts`, `recalcularLote`: o `update` por aluno não confere se cada linha existia. Se as respostas e as correções do lote divergirem, o recálculo deixa linhas velhas sem avisar. Hoje isso não acontece, porque as respostas não mudam depois de encerrar, mas um `InvariantException` quando a contagem difere tornaria a premissa explícita.
4. `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts`, `porId`: agora toda chamada faz mais uma consulta ao `gabarito_corrigido` quando há lote vigente, inclusive nas rotas que não devolvem `gabaritoDesatualizado`. Vale o `infra-guardian` conferir se alguma delas fica no caminho quente.
5. A tabela "Arquivos previstos" lista `encerramento.repository.ts` como alterado, mas ele não mudou. Corrigir a tabela para bater com o que foi entregue.
6. `cenarios.md:20` aponta o caso do aprovado desatualizado para `gabarito.int.test.ts`, mas a tarefa o pôs em `recorrecao.int.test.ts`. Alinhar na próxima edição do `cenarios.md` (dono: Arquiteto).

Arquivos relevantes:
- packages/core/src/atividade/encerramento.ts
- packages/core/src/atividade/correcao-de-objetiva.repository.ts
- packages/core/src/atividade/gabarito.ts
- packages/core/src/atividade/gabarito.repository.ts
- apps/api/src/atividade/correcao/correcao.service.ts
- apps/api/src/atividade/correcao/correcao.repository.ts
- apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts

## infra-guardian · 1ª rodada · APROVADO · 2026-12-02 00:26:01 · `tasks/prd-correcao-e-atencao/4_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova (encerrar e "Corrigir de novo", e a rotina da prova vencida no worker)
Rate limit: ok (nenhuma rota nova; o `encerrar` é o mesmo de antes)
Fila e prioridade: ok (nenhum job novo; a rotina `encerrar-provas-vencidas` segue o mesmo caminho em `encerrarPeloLimite`)
Concorrência: protegida. A ordem das travas é a mesma em todos os caminhos, aplicação e depois lote: `encerrar` usa a aplicação `for update` e depois o pendente `for update`; `lockLote` usa a aplicação `for key share` e depois o lote `for update`. A abertura do destaque e a rejeição não pedem a aplicação, então não fecham ciclo de espera. O recálculo repete `estado = 'pendente'` no `where`, e os índices únicos parciais (um pendente e um aprovado por aplicação) seguram o segundo lote. As três corridas forçadas estão em `recorrecao.int.test.ts`. Rodei o arquivo: 22 de 22 verdes.
Índice e paginação: ok. `lotesVigentes` usa `entrega_um_pendente_por_aplicacao` e `entrega_um_aprovado_por_aplicacao`. `registrosDosOriginais` usa `gabarito_corrigido_questao_idx`, uma consulta por página da lista, que já é paginada. O histórico lê por `correcao_aluno_idx`, conferido por `EXPLAIN` com 4000 lotes.
Degradação de IA: não se aplica (a correção é uma conta, sem modelo)
Migration: não se aplica (as colunas `gabarito` e `substitui_id` vieram da 1.0)
Métrica e alerta: ok (nenhum caminho novo fora do `encerrar` e da rotina, que já são medidos; nenhum alerta novo)
Bloqueantes: nenhum
Recomendações:
- `packages/core/src/atividade/correcao-de-objetiva.repository.ts:241`: o `recalcularLote` faz um `UPDATE` por aluno, cerca de 40 por turma, com a aplicação presa em `for update`. Enquanto isso, quem lê a aplicação em `for share` espera, como o salvamento de resposta em `minha-atividade.repository.ts:255` e `:273`. Um único `UPDATE ... FROM (VALUES ...)` encurta a trava.
- `apps/api/src/atividade/correcao/recorrecao.int.test.ts:650`: com `enable_seqscan = off`, o teste só prova que não há `Seq Scan`. Um `Index Scan` completo em `entrega_ano_idx` passaria. Convém exigir que o nó do alias `substituto` tenha `Index Cond` com `escola_id` (e `turma_id`).
- `packages/core/src/atividade/correcao-de-objetiva.repository.ts:185`: falta um índice parcial em `entrega (escola_id, substitui_id) where substitui_id is not null`. Ele serve ao `notExists` do substituto e à checagem da FK `entrega_substitui_da_aplicacao_fk` quando uma entrega é apagada (expurgo e eliminação), que hoje não tem índice nas colunas que referenciam. A FK é da 1.0: fica para a migration seguinte, expandindo.
- `apps/api/src/atividade/correcao/correcao.repository.ts:141`: a `previa` do `lockLote` roda a consulta inteira do lote, com os `join`s e o vínculo do professor, só para achar `atividadeAplicadaId`, e repete tudo duas linhas abaixo. Basta ler só o id da aplicação, no escopo.
- `apps/api/src/atividade/correcao/correcao.service.ts:162`: o `read` faz o parse do `conteudo` uma segunda vez, sendo que `#build` já o fez; dá para reaproveitar as questões.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-02 00:27:17 · `tasks/prd-correcao-e-atencao/4_task.md`

VEREDITO: REPROVADO

**Cenários exigidos** (a tabela da 4.0 e, do `cenarios.md`, as linhas de RF2 e as duas corridas da §3 que cabem a ela):
- aprovado desatualizado
- pendente desatualizado, recalculado no lugar, com a leitura anterior respondendo `CONFLITO`
- prova no papel com 2 versões, pelo `encerrar_papel`
- `encerrar` repetido com o lote já no efetivo
- rejeitar o recorrigido, com `gabaritoDesatualizado` na correção e na lista, e a aplicação sem lote e a sem correção na mesma lista
- histórico: casos A a G, o corte exato, `excetoAplicacao`, e o pendente recalculado lendo o histórico do instante em que nasceu
- lote de antes da F6d (`gabarito` nulo)
- função suspensa e depois retomada
- versão adaptada lendo o efetivo do original
- unidade do efetivo (dez casos)
- isolamento de `gabarito.repository`, `lotesVigentes` e `recalcularLote`, mais a aplicação irmã com os mesmos alunos
- aprovar lote de outra escola e aprovar id inexistente respondem igual
- correção × aprovar, nas duas ordens
- a aprovação de uma atividade não segura o `encerrar` de outra
- rejeitar × corrigir de novo
- escola sem ano em curso
- `EXPLAIN` do histórico com 4000 lotes
- o `expect` da 3.0 que sempre passava

**Cobertos:** todos. Cada linha da tabela tem o caso com o nome citado, e conferi abrindo um por um, em `apps/api/src/atividade/correcao/recorrecao.int.test.ts` e em `packages/core/src/atividade/gabarito.test.ts`.
- Rodei as duas suítes: 10 de 10 na unidade e 22 de 22 na integração.
- As asserções olham o resultado: estados, `gabarito`, `substitui_id`, `corrigida_em`, o id da linha que se mantém, e o que o aluno e a professora recebem. Quando o teste diz que nada mudou, ele compara com o dado que existia antes.
- As três corridas forçam a ordem com chamadas em paralelo de verdade (`WriteBlockTrigger`, ou uma transação aberta que rejeita). `esperarNaFilaOuTerminar` faz o vermelho vir da asserção do estado e não de um prazo estourado.
- O documento tem 90 blocos de mutação, conferidos contra o `git diff`. O motivo das 4 linhas sem bloco se sustenta: são escopo que a FK composta já fixa, o `.for('share')` que só a corrida da 5.0 distingue, o estreitamento de tipo e o `inArray` vazio.
- Não há `.skip`, teste comentado, mock da regra nem provedor de IA.

**Bloqueantes:**
1. `apps/api/src/atividade/correcao/recorrecao.int.test.ts:268`: `expect(bia.usuarioId).not.toBe('')` é uma asserção que sempre passa, porque o `usuarioId` é um UUID e nunca vem vazio. A regra 40, item 5, proíbe isso. É também o mesmo defeito que esta tarefa acabou de tirar do `correcao.int.test.ts`, pelo item do `TODO.md`. A Bia só existe no caso para a turma ter três alunos.
   - **Correção exigida:** tirar a variável e a asserção (`await alunosComSessao(...)` sem guardar o retorno). Ou trocar por algo que a regra distingue, por exemplo `expect((await acertosDe(entregaId ?? '')).has(bia.usuarioId)).toBe(false)`, já que a Bia não marcou nada e não ganha correção.

**Recomendações** (nenhuma bloqueia):
- `recorrecao.int.test.ts:162`: no caso do pendente desatualizado, o `CONFLITO` tem duas causas ao mesmo tempo: a abertura perdida do destaque da Bia e a leitura anterior que ficou velha. O caso "aprovar × correção" já prova a leitura velha sozinha, sem destaque. Vale um comentário dizendo qual das duas este caso prova.
- Falta uma corrida de dois "Corrigir de novo" (dois `encerrar`) em paralelo sobre o aprovado desatualizado: nasce um pendente só. Hoje quem segura isso é a trava da aplicação e o índice único parcial, e o caso em paralelo que existe (`atividade.int.test.ts:494`) cobre só o primeiro lote. Pode ficar para a 6.0, junto de "Correção × correção".
- `correcao.service.ts:232`: o `#build` recebe `banco`, mas lê os registros com `new GabaritoRepository(this.banco)`. Com transação, a leitura sai dela. Hoje é inofensivo porque só lê; o certo é usar o `banco` do parâmetro.
- `recalcularLote` regrava só o aluno que já tem linha de correção. Hoje as respostas não mudam depois de encerrar (online, papel e segunda chamada em lote próprio), então isso não acontece. Vale uma linha no docblock dizendo que essa é a premissa.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-02 00:52:17 · `tasks/prd-correcao-e-atencao/4_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova na rodada. `gabarito_corrigido`, `atividade_aplicada`, `artefato`, `entrega` e `correcao` seguem com `escolaId` e `anoLetivoId`.

Queries verificadas:
- `GabaritoRepository.registrosDaAplicacao` (`packages/core/src/atividade/gabarito.repository.ts:23`). A chamada saiu do `CorrecaoService.lote` e foi para o `#build`, que agora recebe `this.banco` ou `tx`. O escopo continua vindo do contexto (`requireEscolaId()` e `requireAnoEmCurso()` no `where`) e os joins casam escola e ano. Usar a transação no lugar de `this.banco` não muda o escopo.
- `CorrecaoRepository.lockLote`: só ganhou comentário. A releitura em `for update` é o que o chamador usa, e ela continua com escopo.
- `CorrecaoDeObjetivaRepository.recalcularLote`: só ganhou comentário sobre a premissa. O escopo por `requireEscolaId()` não mudou.

Teste de isolamento: presente e efetivo. Nesta rodada a asserção do plano em `apps/api/src/atividade/correcao/recorrecao.int.test.ts:652-655` ficou mais forte. Ela agora exige que o `Index Cond` do `substituto` comece por `escola_id` e `turma_id`. Antes, bastava o alias aparecer no plano.

Bloqueantes: nenhum.

Recomendações:
- Em `apps/api/src/atividade/correcao/recorrecao.int.test.ts:655`, a regex `/escola_id.*turma_id/` também passa se `escola_id` aparecer mais adiante no `Index Cond`, depois de outra coluna. Ancorar no início da condição (`^\(+.*?escola_id`) prova melhor que o índice começa pela escola.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-02 00:52:33 · `tasks/prd-correcao-e-atencao/4_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff não toca `Nota` nem `lancadaPor`. Os caminhos que já existiam continuam como estavam na 1ª rodada, quando todos tinham autor humano. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok. `aprovarLote` continua exigindo três coisas antes de aprovar: que a professora tenha lido o lote (a marca de leitura tem de bater com `apresentado`), que todos os destaques tenham sido abertos e que a validação seja gravada. Também continua gravando `lote.aprovado` na auditoria (`apps/api/src/atividade/correcao/correcao.service.ts:202-241`). O cálculo de `gabaritoDesatualizado` foi para dentro do `#build`. Por isso a leitura de `registrosDaAplicacao` agora roda dentro da mesma transação da aprovação e da abertura do destaque. Essa leitura não grava nada, não muda o que é mostrado nem o que fica registrado, e não afrouxa nenhuma checagem.

Supervisão do tutor: ok. O diff não toca o tutor.

Autonomia declarada e visível: sim. O diff não toca a governança.

Bloqueantes: nenhum

Conferência da rodada: a 1ª rodada aprovou sem exigir correção. Minha recomendação daquela rodada ("Corrigir de novo" sem registro próprio na auditoria) foi registrada no `TODO.md`, e a decisão ficou para a 6.0, com `substituiu` em `lote.aprovado` na 5.0. A recomendação que dividi com o revisor-geral (`recalcularLote` sem conferir a contagem de linhas) também está no `TODO.md`. Agora a premissa está escrita no docblock (`packages/core/src/atividade/correcao-de-objetiva.repository.ts:232-233`). A regra 70 continua de pé porque a professora aprova o que vê, e o que ela vê é o que fica registrado.

O que mais mudou no diff:
- Comentário sobre a leitura prévia em `lockLote`.
- Duas asserções mais fortes em `recorrecao.int.test.ts`. Uma confere que a correção nova não cria linha para a aluna sem folha. A outra confere que o `substituto` é lido por índice que começa por `escola_id` e `turma_id`.
- Comentário que separa as duas causas do `CONFLITO` na aprovação.

Nada disso toca nota, decisão sobre aluno, discursiva ou redação, nem indicador de professor.

Recomendações:
- Quando a 6.0 decidir sobre `lote.recorrigido`, a consulta "o que a IA gerou, quem aprovou e quando" deve continuar mostrando a cadeia inteira: aprovado antigo, substituto e aprovação nova. Assim o dossiê (D61) não depende de cruzar `substitui_id` à mão.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-02 00:52:34 · `tasks/prd-correcao-e-atencao/4_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (correção de lote pela professora, fora do request do aluno)
Rate limit: ok (não mudou nesta rodada)
Fila e prioridade: ok (não se aplica ao diff)
Concorrência: protegida. `lockLote` trava a aplicação e depois o lote, nessa ordem. O chamador recebe só a releitura feita em `for update`, e a leitura prévia nunca é devolvida. O caso de dois "Corrigir de novo" ao mesmo tempo ficou registrado para a 6.0 no `TODO.md`.
Índice e paginação: ok. O `EXPLAIN` do histórico agora confere que o `Index Cond` do `substituto` contém `escola_id` e `turma_id`. Antes conferia só a existência do alias.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum caminho quente novo e nenhum alerta novo)
Bloqueantes: nenhum
Recomendações:
- `apps/api/src/atividade/correcao/correcao.service.ts:147`: o `#build` agora roda `registrosDaAplicacao` também dentro da transação de `aprovarLote` (linha 211), com a aplicação e o lote travados. `aprovarLote` não usa o `gabaritoDesatualizado`. A consulta é pequena e usa índice, então não bloqueia. Ainda assim, ela pode ficar fora do `#build`, só na leitura (linha 153), para encurtar a trava.
- Continuam valendo as recomendações da 1ª rodada que estão no `TODO.md`:
  - um único `UPDATE ... FROM (VALUES ...)` no lugar de um `UPDATE` por aluno no `recalcularLote`;
  - o índice parcial `entrega (escola_id, substitui_id)`;
  - a conferência da contagem no `recalcularLote`.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-02 00:52:42 · `tasks/prd-correcao-e-atencao/4_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Na 1ª rodada eu não exigi nenhuma correção, então auditei só o diff `d4d08caf..bf270811` e o que ele afeta.

Campos pessoais tocados: nenhum campo novo. O diff só reorganiza a leitura do gabarito. O `gabaritoDesatualizado` agora é calculado dentro do `#build`, no lugar de uma linha à parte. É um booleano sobre o lote, não diz nada sobre aluno e não é gravado em lugar nenhum: o `saveValidacao` (`apps/api/src/atividade/correcao/correcao.service.ts:221`) continua gravando só o `apresentado` e as aberturas. Ele vai para o DTO da tela da professora (`correcao.service.ts:167`), como já ia na 1ª rodada.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. O `GabaritoRepository` agora recebe o `banco` da chamada, que pode ser a transação de `aprovarLote` ou de `openDestaque`, em vez do `this.banco`. O escopo não depende disso. O `registrosDaAplicacao` (`packages/core/src/atividade/gabarito.repository.ts:29`) continua filtrando pela escola e pelo ano do contexto (`requireEscolaId()`, `requireAnoEmCurso()`) e pelo id da aplicação. O lote já chega autorizado pelo `#lotes`, que confere escola, turma e o vínculo da professora. A troca no `lockLote` é só um comentário: a leitura feita antes da trava serve só para achar a aplicação e nunca é devolvida.

Logs: limpos. O diff não acrescenta nenhum log nem `console`.

Auditoria: presente onde a regra exige. A aprovação do lote segue o mesmo caminho da 1ª rodada. A falta de um registro próprio para o "Corrigir de novo" (`lote.recorrigido`) é recomendação do conformidade-reviewer e já está no `TODO.md`, com a decisão marcada para a 6.0. Não é exigência da regra 20.

Envio externo: nenhum. O diff não chama IA.

Seed/fixture: sintético. Os testes de `recorrecao.int.test.ts` usam alunos de fixture, como a "Bia". A asserção nova (`recorrecao.int.test.ts:270`) confere pelo `usuarioId` gerado no teste, sem nada real.

Bloqueantes: nenhum.

Recomendações:
- Continua aberta a recomendação da 1ª rodada: uma linha no `docs/lgpd.md:102` dizendo que o histórico que a professora vê é o do lote aprovado naquele instante. Ela já está no `TODO.md` (dono: Implementador, ou a 9.0 se tocar a linha).
- Continua aberta a premissa do `recalcularLote`: ele só regrava o aluno que já tem correção no lote e não confere a contagem (`packages/core/src/atividade/correcao-de-objetiva.repository.ts:231-233`). A premissa está escrita no docblock e a correção está no `TODO.md`. Não vaza dado. É exatidão da nota, assunto da regra 70, e a professora aprova o que vê.

A pergunta de fechamento continua respondida como na 1ª rodada: o diff não cria dado sobre o aluno nem envio novo.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-02 00:52:55 · `tasks/prd-correcao-e-atencao/4_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

O que conferi na rodada 2:
- **`#build` em `correcao.service.ts:132-147`**: o cálculo de `gabaritoDesatualizado` foi para dentro do `#build`. A leitura agora usa o `banco` que a chamada recebe, e não mais o `this.banco`; o `read` (linha 167) só repassa o valor. `questoesDoLote` passou a devolver também `doArtefato`, e o artefato é lido uma vez só. O `aprovarLote` (linha 211) faz agora mais uma consulta ao `gabarito_corrigido`, dentro da transação. Essa consulta exige ano letivo em curso, o que o `lockLote` já exigia antes, então não muda quem consegue aprovar. A linha sem bloco de mutação tem o motivo escrito em "Mutações", e a troca por `[]` tem bloco.
- **Docblocks novos** do `lockLote` (`correcao.repository.ts`) e do `recalcularLote` (`correcao-de-objetiva.repository.ts`): batem com o código. A premissa das respostas que não mudam depois de encerrar ficou escrita. A conferência da contagem foi para o `TODO.md`, com dono.
- **`recorrecao.int.test.ts`**:
  - O `expect(bia.usuarioId).not.toBe('')`, que sempre passava, virou uma asserção que olha o resultado: a Bia não ganha linha de correção.
  - O comentário do `CONFLITO` deixa claro o que cada caso prova.
  - O `EXPLAIN` agora exige que o `substituto` seja lido por um índice que começa pela escola e pela turma, e não só que ele apareça no plano.
- **`TODO.md`** e a tabela "Recomendações sem aplicar" do `4_task.md`: as recomendações da rodada 1 estão registradas, cada uma com destino ou com o motivo da recusa. Nenhuma foi aplicada às escondidas, e nenhuma invade a 5.0 ou a 6.0.

Recomendações:
- `apps/api/src/atividade/correcao/recorrecao.int.test.ts:652-655`: a asserção `String(no['Index Cond'])` só vale se o `substituto` for lido por `Index Scan`. Se o planejador trocar para `Bitmap Heap Scan`, o nó que tem o `Alias` traz `Recheck Cond`, e a `Index Cond` fica no `Bitmap Index Scan` filho, que não tem `Alias`. Aí o teste quebra por causa do formato do plano, com o índice certo. Vale aceitar também `Recheck Cond`, ou olhar o nó filho.
- `correcao.service.ts:132`: o `#build` agora faz quatro leituras, uma delas só para o sinalizador da tela. O nome ainda serve, mas um docblock de uma linha dizendo o que o lote montado inclui ajudaria quem chegar depois.

## test-engineer · 2ª rodada · REPROVADO · 2026-12-02 00:54:42 · `tasks/prd-correcao-e-atencao/4_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:** a correção exigida na 1ª rodada (tirar o `expect(bia.usuarioId).not.toBe('')`, que sempre passava) e o que o diff da 2ª rodada mudou:
- o `gabaritoDesatualizado` agora é montado dentro do `#build`;
- o novo formato de `questoesDoLote`;
- a asserção do `EXPLAIN` do `substituto`;
- os blocos de mutação reescritos ou novos no documento da tarefa.

**Cobertos:**
- `gabaritoDesatualizado: montado.gabaritoDesatualizado` tem bloco novo (`false`), que o caso "rejeitar o recorrigido" pega na linha 214 (`toBe(true)`).
- A troca de `registros` por `[]` tem bloco, e o caso "o pendente desatualizado é recalculado" pega na linha 144.
- O bloco de `questoesDoLote` foi reescrito para a forma nova da linha.
- O `new GabaritoRepository(banco)` em vez de `this.banco` está em "Sem bloco", com o motivo escrito. É aceitável: nada grava `gabarito_corrigido` dentro dessas transações.
- A asserção do plano (`recorrecao.int.test.ts:652-655`) agora confere que o `Index Cond` do `substituto` começa pela escola e pela turma. É mais forte que a anterior, que só via o alias.
- O comentário da linha 162, que explica as duas causas do `CONFLITO`, está correto.
- As recomendações da 1ª rodada foram para o `TODO.md`, entre elas a corrida de dois "Corrigir de novo" para a 6.0.

**Bloqueantes:**

1. **`apps/api/src/atividade/correcao/recorrecao.int.test.ts:269-270`: a asserção que entrou no lugar da antiga às vezes falha, e a premissa do comentário está errada.**
   - **A premissa:** o comentário diz que a Bia "está na turma e não tem folha", mas ela tem. O `aplicar` em `papel_foto` gera folha para todo aluno ativo da turma: `atividade-aplicada.service.ts:120` lê `alunosAtivosDaTurma`, e a linha 70 chama `distribuirEmRodizio`.
   - **Por que falha às vezes:** a distribuição embaralha os alunos com `sorteadorDeProducao` (`randomInt`, `ordem-da-prova.ts:19`). Com três alunos e duas versões, a versão 2 fica com um aluno só. Quando esse aluno é a Bia (cerca de 1 vez em 3), `daVersao2` é ela: ela recebe marcas, ganha linha de correção, e a linha 270 fica vermelha.
   - **O que eu vi:** rodei o mesmo caso 6 vezes (`npx vitest run --project integracao apps/api/src/atividade/correcao/recorrecao.int.test.ts -t "prova no papel de duas versões"`). Falhou 2 vezes, com `AssertionError: expected true to be false`, em `recorrecao.int.test.ts:270:69`. Isso vai deixar a esteira vermelha de vez em quando.
   - **Correção exigida:** pegar o aluno sem marca pelas próprias folhas, e não pelo nome. Por exemplo, `const semMarca = folhas.find((folha) => folha.aluno_id !== daVersao1.aluno_id && folha.aluno_id !== daVersao2.aluno_id)`, conferir que ele existe e afirmar que ele não está em `acertosDe(entregaId)`. Ou tirar as linhas 269 e 270: o `toEqual` com o mapa exato, na linha 268, já prova que ninguém além dos dois que marcaram tem linha.
   - **Em qualquer das duas:** corrigir o texto do comentário, porque o terceiro aluno tem folha e não marcou nada.

**Recomendações:**
- Antes de pedir a próxima rodada, rodar o caso da prova no papel várias vezes, ou fixar o sorteio no teste, para que outra asserção que dependa da versão de alguém não volte a passar só por sorte.

## revisor-geral · 3ª rodada · APROVADO · 2026-12-02 01:21:10 · `tasks/prd-correcao-e-atencao/4_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Esta rodada só muda o teste das duas versões da prova no papel e a documentação da tarefa. Nenhum código de produção mudou desde a minha 2ª rodada.

- **A correção do teste está certa.** O caso dependia da Bia cair numa versão específica, e isso é sorteio. Agora o aluno sem marca é escolhido pelas folhas, e o teste confere que sobra exatamente um. Com três alunos e duas versões, sobra sempre um. A conclusão ("nem a correção do encerrar nem a recorreção lhe inventam uma linha") continua provada. A mutação local registrada (trocar o aluno sem marca pelo da versão 2 deixa o caso vermelho) e as 15 execuções seguidas sem falha dão conta do sorteio. O ponto fica em `apps/api/src/atividade/correcao/recorrecao.int.test.ts:235-274`.
- **O que foi adiado tem lugar marcado.** As recomendações da 2ª rodada que ficaram para depois foram para o `TODO.md` com dono, ou para as tarefas 5.0 e 6.0: a regex do `EXPLAIN`, o docblock do `#build`, o `registrosDaAplicacao` dentro da transação de `aprovarLote` e a cadeia de auditoria do `lote.recorrigido`. Nenhuma pede código nesta tarefa.

Recomendações:
- `apps/api/src/atividade/correcao/recorrecao.int.test.ts:274`: essa asserção é redundante. O `toEqual` da linha 272 já compara o `Map` inteiro, com duas entradas, e o `[3, 3]` da linha 266 também já exclui uma terceira linha. Pode ficar como documentação; o `?? ''` só existe por causa do tipo.
- `tasks/prd-correcao-e-atencao/4_task.md:125`: o registro "Mutação de teste (rodada 2, só local, desfeita)" está na lista "Sem bloco, com o motivo", que é sobre linhas de produção sem bloco ` ```mutacao `. Ficaria mais claro numa nota própria sobre o teste instável, para o `--faltando` e quem lê não confundirem com uma exceção de produção.

## test-engineer · 3ª rodada · APROVADO · 2026-12-02 01:21:41 · `tasks/prd-correcao-e-atencao/4_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** nesta rodada, só a correção 1 da 2ª rodada. No caso da prova no papel de duas versões, a asserção sobre o aluno que não marcou nada não pode depender de quem o sorteio põe em cada versão. O comentário também tem de dizer a verdade: esse aluno tem folha e não marcou nada.

**Cobertos:**
- **Correção 1, feita.** Em `apps/api/src/atividade/correcao/recorrecao.int.test.ts:257-259`, o aluno sem marca agora sai das próprias folhas, e não mais do nome. É quem não é `daVersao1` nem `daVersao2`, e o `expect(semMarca).toHaveLength(1)` confere que ele existe e é um só. A asserção da linha 274 usa esse aluno, então não depende mais de quem cai em cada versão. Se `semMarca` viesse vazio, a linha 259 falharia antes, e o `?? ''` não esconde nada.
- **Comentários corrigidos.** A linha 235 explica por que a terceira aluna entra na turma. A linha 273 diz que ela tem folha e não marcou nada.
- **Redundância.** A linha 274 repete o que o `toEqual` da linha 272 já prova com o mapa exato. A repetição é inofensiva.
- **Mutação registrada.** A troca por `has(daVersao2.aluno_id)` deixa o caso vermelho, o que mostra que a asserção distingue quem tem linha de correção de quem não tem.
- **Execuções que fiz.** O caso isolado passou duas vezes seguidas. O arquivo inteiro passou: 22 de 22.
- **Sem código de produção novo.** O diff desta rodada só mexe no teste, no `4_task.md` e no `TODO.md`. Não precisei reauditar o resto, que não mudou.

**Bloqueantes:** nenhum.

**Recomendações:**
- O sorteio das versões continua o de produção (`sorteadorDeProducao`). O teste agora passa seja qual for o sorteio, mas não exercita sempre a mesma distribuição. Fixar o sorteio deixaria a execução reproduzível. Não bloqueia.
- Os itens da 2ª rodada que foram para o `TODO.md` continuam válidos: ancorar a regex do `EXPLAIN` e aceitar `Bitmap Heap Scan` ou `Recheck Cond`, o docblock do `#build` e a leitura de `registrosDaAplicacao` fora da transação.
- A corrida de dois "Corrigir de novo" em paralelo continua a cargo da 6.0, como já está registrado.
