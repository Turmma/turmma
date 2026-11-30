# Achados das revisões — `tasks/prd-prova-no-papel/7_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-29 23:37:39 · `tasks/prd-prova-no-papel/7_task.md`

VEREDITO: APROVADO

Tabelas verificadas: a tarefa não cria tabela nem migration. Duas tabelas já existentes ganharam leitura nova:
- `resposta_atividade`, pelas colunas `origem` e `anulada`, que já tinham `escolaId` e `anoLetivoId`.
- `atividade_aplicada`, pela coluna `modo`, lida no `lock` e na consulta do lote.

Queries verificadas:
- `CorrecaoDeObjetivaRepository.origemPorAluno` (`packages/core/src/atividade/correcao-de-objetiva.repository.ts:801-824`). Filtra por escola e ano letivo pelo contexto (`requireEscolaId()` e `requireAnoEmCurso()`), depois por aplicação, `isNotNull(origem)` e, quando vem, aluno.
  - Nas duas chamadas do `correcao.service.ts`, a aplicação vem de um lote que o `CorrecaoRepository` já achou dentro do escopo.
  - O `alunoId` da abertura do destaque só filtra dentro desse escopo, nunca amplia.
- `respostasPorAluno`: só passou a ler também `anulada`, com o mesmo `where` de escola, ano e aplicação.
- `AtividadeAplicadaRepository.lock` (`apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts:297-305`): ganhou o `modo` no `select` e mantém `#noAlcance()`, o join do artefato por escola e ano, e o `for update`.
- `colunasDoLote` (`apps/api/src/atividade/correcao/correcao.repository.ts:86`): ganhou o `modo`, e o `where` não mudou.
- `EncerramentoDaProvaRepository.autorizarEncerramentoDoPapel`: um `set_config` local da transação, que só se põe com escola no contexto.
- Nenhum endpoint passa a aceitar `escolaId` do corpo ou da query string.
- Não há `@Unscoped()` novo.
- A camada de rede não ganhou caminho novo.
- Os ids seguem UUID.
- As três contagens gravadas no registro da validação são só números, sem id de aluno nem de professor.

Teste de isolamento: presente e efetivo.
- `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts:633-643`, no repository: com a escola trocada, o ano trocado ou outro aluno, nada é achado. Tirar qualquer termo do `where` da `origemPorAluno`, ou o `where` inteiro, deixa esse caso vermelho, e cada termo tem o seu bloco de mutação declarado.
- `:613-631`, no encerrar: a professora de B, a de A sem vínculo, a de Física da mesma turma, a coordenação, a aluna e o id inexistente recebem o mesmo `404` com o mesmo código. A prova continua aberta, nada é corrigido, e o caso de controle mostra que quem tem o vínculo encerra.
- `:645-654`, na leitura do lote e na abertura do destaque: o `404` de quem não tem vínculo é igual ao do id inexistente.
- `:366-376`: a origem do mesmo aluno não passa de uma prova para outra.

Bloqueantes: nenhum.

Recomendações:
- A marca do gatilho (`set_config('educa.encerra_papel', 'sim', true)`, em `packages/core/src/atividade/encerramento.repository.ts:966-970`) vale para a transação inteira, não para uma aplicação. Hoje só uma aplicação é encerrada por transação e a rotina das vencidas não pega prova no papel, então nada escapa. Ainda assim, gravar o id da aplicação na marca e fazer o gatilho conferir esse id deixaria a trava presa ao objeto, caso um dia o mesmo `tx` encerre mais de uma prova.
- O `origemPorAluno` aplica o escopo de escola e ano direto do contexto, mas a amarração da aplicação à turma da professora fica a cargo de quem chama. Vale um docblock dizendo que quem chama precisa ter achado a aplicação no escopo antes, como fazem as duas chamadas de hoje.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-29 23:38:11 · `tasks/prd-prova-no-papel/7_task.md`

VEREDITO: APROVADO

A tarefa 7.0 não fere a regra 70. A prova no papel não usa IA (D83): a correção é uma conta fixa e o lote nasce pendente. Nada vale antes de a professora aprovar, e o registro da validação guarda o que ela viu, agora com as três contagens de como as respostas entraram.

Caminhos de escrita em Nota: nenhum nesta tarefa. — todos com autor humano? sim
- O `POST /encerrar` do papel grava só `correcao`, numa entrega que nasce `pendente`. O caminho é `encerrarProva` → `corrigirLote` → `createLote`, em `packages/core/src/atividade/encerramento.ts:67-76` e `:106-126`.
- O lote só é aprovado por `aprovarLote`, que não mudou e continua exigindo a professora. Ele recusa a aprovação se o que ela leu não bate com o que fica registrado (`marcaDoApresentado`, que agora inclui `origemDasRespostas` e `anuladas`). Também recusa se algum destaque não foi aberto (`DESTAQUES_NAO_ABERTOS`). Fica em `apps/api/src/atividade/correcao/correcao.service.ts:183-220`.
- Nenhum campo novo é nota ou conceito (D46).
- Os testes provam que ler e lançar não geram correção nem lote, e que o encerrar gera o lote pendente e sem validação. São os casos `ler e lançar não geram correção nem lote…` e `encerra com a marca do gatilho…`, em `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts`.

Decisão autônoma sobre aluno: ausente.
- A questão anulada é decisão de uma pessoa. Ela só entra na leitura conferida ou no lançamento à mão, e a leitura com anulada sem conferência recebe `400` sem gravar nada (caso `a anulada só entra conferida`).
- Os destaques novos (`padrao_de_erro` com anulada) só pedem que a professora abra o caso. Não decidem nada.

Aprovação registrada: ok.
- O registro tem autor, data e a cópia do que foi mostrado.
- O caso `o registro da validação guarda as três contagens, como foram mostradas` relê o registro do banco e confere duas coisas: o resumo gravado é igual ao mostrado, e as contagens não trazem id de aluno nem de professora.
- Antes da aprovação o aluno não alcança o próprio diagnóstico (caso `antes de o lote ser aprovado…`).
- Não há agente de IA no fluxo, então a exceção do tutor (D47) não aparece em lugar nenhum.

Supervisão do tutor: ok. A tarefa não toca o tutor.

Autonomia declarada e visível: sim. A tarefa não muda a governança, e a função `correcao_de_objetiva` continua podendo ser suspensa. O caso da função suspensa no papel prova três coisas: ler e lançar continuam gravando, o encerrar não cria lote, e depois de retomada a função o encerrar corrige.

Auditoria responde: sim.
- A pendência da 1.0 está resolvida: `conferidas` diz que o professor escolheu a letra na tela, e não que abriu o recorte da foto (D56, AIA 1.10). O texto está no docblock de `loteApresentadoSchema.origemDasRespostas` (`packages/shared/src/atividade/correcao.ts`) e na `techspec.md` §5, passo 6. A frase chega à 17.0 como obrigação de texto na tela.

Supervisão não é vigilância: ok.
- A origem é um fato sobre como o dado entrou, numa prova só. Não há inferência sobre o aluno.
- O caso `a origem é a daquela prova…` prova que a origem de uma prova não soma com a de outra.
- A origem não chega ao aluno: o `contracts.test.ts` a limita a `correcao`, à abertura do destaque e ao lote aprovado.

Medir o professor não é vigiar: ok.
- O registro guarda só três números por lote, sem id de professor.
- Não há ranking nem indicador de professor.

Bloqueantes: nenhum.

Recomendações:
1. **Estender o item de F12 do `TODO.md` às contagens novas** (dono: F12). Hoje ele trata só da soma por `registrada_por`. Falta dizer que `origemDasRespostas`, e em especial `manuais` e `conferidas`, nunca seja somado entre lotes por professor. Somar isso ao longo do tempo daria um indicador de "quanto o professor lança à mão ou confere" (D45, D64). Peça que o mesmo caso de teste da F12 cubra as duas coisas.
2. **Apertar a asserção do aluno antes da aprovação.** Em `encerrar-no-papel.int.test.ts:258`, `expect(diagnostico.status).toBeGreaterThanOrEqual(400)` aceita qualquer erro. Fixar o status e o código que a rota devolve hoje torna o caso mais difícil de passar por acaso.
3. **Prever o texto da anulada para a 17.0.** O destaque `padrao_de_erro` agora dispara também quando a prova é toda anulada e a turma acertou. Nesse caso o destaque aponta uma decisão da própria professora, e o texto do motivo deve deixar isso claro. O `17_task.md` hoje só leva a ressalva sobre o recorte.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-29 23:38:19 · `tasks/prd-prova-no-papel/7_task.md`

VEREDITO: APROVADO

A tarefa 7.0 não cria campo pessoal novo e não abre caminho novo de leitura. Ela só passa a ler a origem e a anulada da resposta, colunas que a 1.0 criou e que já estão no mapa de dados. As rotas e a permissão continuam as de antes.

Campos pessoais tocados: `resposta_atividade.origem` e `resposta_atividade.anulada`, só lidas. Saem por aluno ao professor da turma, como `origem` no `GET /correcao` e na abertura do destaque. No registro da validação ficam só as três contagens (`lidas`, `conferidas`, `manuais`), sem id de aluno nem de professor. `registrada_por` não sai em lugar nenhum.

Fora da tabela de dados do docs/lgpd.md: nada. A linha 63 já cobre a origem (lida, conferida ou lançada à mão) e as contagens no registro da validação, com finalidade, base, retenção e a regra de nunca somar entre provas nem por professor. A lista fechada de campos proibidos para aluno não é tocada.

Autorização por objeto: ok.
- `GET :id/correcao` e `.../destaques/:alunoId/abrir` seguem com `RequirePermissao('correcao', …)` = `turma_vinculada` (`packages/shared/src/permissao/matriz.ts:377`). Para os outros papéis da matriz é `nunca`, inclusive a rede.
- Na abertura do destaque, o `alunoId` da URL só chega à `origemPorAluno` depois de `correcoesDoLote(lote.entregaId, alunoId)` provar que ele é destaque daquele lote. Caso contrário a resposta é `NAO_ENCONTRADO`, igual ao inexistente (`apps/api/src/atividade/correcao/correcao.service.ts:160-164`).
- `origemPorAluno` (`packages/core/src/atividade/correcao-de-objetiva.repository.ts:422-445`) aplica escola e ano letivo do contexto, a aplicação, `isNotNull(origem)` e o aluno. Há um bloco de mutação por termo e um para o `where` inteiro.
- O encerrar responde o mesmo `404` à professora da escola B, à de A sem vínculo, à de outra disciplina, à coordenação, ao aluno e ao id inexistente. A prova fica aberta e nada é corrigido.

Logs: limpos. O diff não acrescenta nenhuma chamada de log.

Auditoria: presente. Encerrar não está entre as ações que a regra 20 item 10 lista. A abertura do destaque segue auditada (`correcao.destaque_aberto`, só com ids e motivos). A aprovação do lote segue com o registro da validação, que agora leva as contagens. O arquivo do titular já entrega `origem` e `anulada` sem `registrada_por` (`packages/core/src/titular/leitura-do-titular.ts:368`, D85). Com isso a pergunta de fechamento continua respondida.

Envio externo: nenhum. A correção da objetiva é determinística e a IA não participa.

Seed/fixture: sintético. O caso novo de `contracts.test.ts` usa "Aluno Sintético" e `randomUUID`, e `encerrar-no-papel.int.test.ts` não tem nome, contato nem documento em texto.

DTO e contrato:
- `origemDaCorrecaoSchema` e `origemDasRespostas` são `strictObject`. O contrato recusa `registradaPor`, `versao`, `posicoes` e lista de alunos, e `anulada` só aceita `true`.
- `contracts.test.ts` prova que nenhuma resposta da correção traz versão, ordem, explicação nem autor, e que o gabarito só aparece em `resumo.porQuestao[].gabarito`.
- A prova online não ganha a origem, nem por aluno nem no registro.
- O caso de integração "antes de o lote ser aprovado, o aluno não alcança o diagnóstico nem a correção dele" cobre a recomendação da 5.0.

Bloqueantes: nenhum.

Recomendações:
1. O docblock de `origemDasRespostas` em `packages/shared/src/atividade/correcao.ts:638-642` diz que `conferidas` não prova que o professor abriu o recorte. A tela do lote (17.0) precisa repetir isso à coordenação, como o próprio `TODO.md` registra. Vale a revisão da 17.0 conferir o texto.
2. `origemPorAluno` filtra pelo ano em curso, como `respostasPorAluno`. Um lote de prova no papel do ano anterior, aberto depois da virada, sairia sem origem. Isso não vaza nada, porque falha fechado, mas vale registrar para a virada do ano.

Arquivos auditados: `apps/api/src/atividade/correcao/correcao.service.ts`, `apps/api/src/atividade/correcao/lote.ts`, `packages/core/src/atividade/correcao-de-objetiva.repository.ts`, `packages/core/src/atividade/encerramento.repository.ts`, `packages/shared/src/atividade/correcao.ts`, `apps/api/test/contracts.test.ts`, `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts`.

## revisor-geral · 1ª rodada · REPROVADO · 2026-11-29 23:38:22 · `tasks/prd-prova-no-papel/7_task.md`

**VEREDITO: REPROVADO**

**Escopo:** respeitado. As subtarefas 7.1 a 7.4 estão feitas. A nota no `17_task.md` só registra o contrato e não implementa a tela.

**Aderência à Tech Spec:** há uma divergência, no `cenarios.md`. A quarta divergência da tarefa (o gabarito) foi para a `techspec.md` §4, mas não foi para o `cenarios.md`.

**Portão local:** carimbo válido. O `conferir` cobre typecheck, lint, segredo, dependências, unidade e alvo.

**Bloqueantes:**

1. Em `tasks/prd-prova-no-papel/cenarios.md:25`, a linha de contrato continua dizendo que `GET /correcao` "não tem `versao`, `ordem`, `gabarito` nem `explicacao`".
   - **O problema:** a 7.0 decidiu o contrário. O gabarito de cada questão continua no `resumo.porQuestao[].gabarito` e na abertura do destaque, e o que não sai é o gabarito do aluno. Isso está no `7_task.md` (quarta linha das "Divergências resolvidas"), na `techspec.md` §4 e no `contracts.test.ts`, que exige `['resumo.porQuestao[].gabarito']`. Na tabela da tarefa, a coluna "Onde está na spec" dessa divergência cita só a `techspec.md`. A divergência ficou fora do `cenarios.md`, e a linha que sobrou contradiz o código e o teste.
   - **Correção exigida:**
     - Reescrever a linha 25 do `cenarios.md`: em `GET /correcao` e na abertura do destaque não sai `versao`, `ordem`, `explicacao`, autor nem o gabarito do aluno; o gabarito da questão continua só no resumo por questão e na abertura do destaque, como na prova online. O que vale para `meu-diagnostico` fica como está.
     - Acrescentar o `cenarios.md` §1, linha 25, na coluna "Onde está na spec" da quarta divergência do `7_task.md`.

**Recomendações (não bloqueiam):**

- Em `packages/core/src/atividade/encerramento.repository.ts`, o `autorizarEncerramentoDoPapel` chama `requireEscolaId()` só como guarda, e é preciso ler o comentário para entender por quê. Ou a guarda sai, já que o `encerrar` seguinte já está no escopo, ou o nome do método diz isso.
- Em `apps/api/src/atividade/correcao/correcao.service.ts:176`, o valor padrão `new Map<number, number>()` ficou com o tipo antigo. `new Map<number, RespostaDaQuestao>()` deixa claro que a anulada pode estar ali.
- O `correcaoDoAluno` tem um comentário em linha que repete o docblock do schema `origem`. Um dos dois basta.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-29 23:38:32 · `tasks/prd-prova-no-papel/7_task.md`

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
Recomendações:
- `apps/api/src/atividade/correcao/correcao.service.ts:143-145`: no lote do papel, `respostasPorAluno` e `origemPorAluno` leem as mesmas linhas de `resposta_atividade` em duas consultas. Não chega a pesar: o índice é o mesmo e cada consulta roda uma vez por lote. Uma leitura só, com `origem` no `select` de `respostasPorAluno`, tira uma consulta da leitura do lote, da abertura do destaque e do registro gravado ao aprovar.
- `packages/core/src/atividade/encerramento.ts:110`: a correção da turma inteira continua dentro do request e da transação, como na prova online. Hoje cabe, porque o teto é uma turma e o número máximo de questões por atividade. Na 17.0, com "Encerrar e corrigir" na tela, vale incluir o encerrar do papel no cenário de carga, com uma turma de 40 alunos e 20 questões, e conferir o p95 em `duracaoHttp`.

O que sustenta o veredito:
- **Trava:** o encerrar trava a aplicação com `FOR UPDATE` (`atividade-aplicada.repository.ts:297`). Leitura, lançamento, desfazer e reimpressão travam com `FOR SHARE`. As duas trilhas pegam as travas na mesma ordem, aplicação primeiro e linhas filhas depois, e por isso não há caminho de deadlock.
- **Marca do gatilho:** o `set_config(..., true)` vale só dentro da transação e não vaza para outra requisição pela conexão do pool.
- **Idempotência:** depende do `hasLoteVigente`, lido com a aplicação já travada.
- **Índice:** `origemPorAluno` usa o índice `resposta_atividade_uma_por_questao`, que começa por `escolaId, anoLetivoId, atividadeAplicadaId, alunoId`.
- **Testes de corrida:** cobrem o clique duplo com `Promise.all`, o encerrar antes de cada tipo de escrita e a leitura antes do encerrar.
- **Execução:** rodei `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts` na integração e os 27 casos passaram. Nenhum teste chama provedor pago.

## test-engineer · 1ª rodada · REPROVADO · 2026-11-29 23:39:22 · `tasks/prd-prova-no-papel/7_task.md`

VEREDITO: REPROVADO

Rodei o `encerrar-no-papel.int.test.ts` (27 de 27 verdes) e as três unidades, `contracts.test.ts`, `lote.test.ts` e `correcao-de-objetiva.test.ts` (71 de 71 verdes). Não alterei nenhum arquivo.

**Cenários exigidos:**
- **Caminho feliz:** o encerrar do papel com a marca do gatilho (`set_config`), o lote só de quem tem tentativa, e a correção pela numeração original nas versões 1 e 2.
- **Borda:**
  - aluno que perdeu a avaliação (sem folha lida fica fora do lote);
  - 18 certas, 1 anulada e 1 em branco;
  - prova toda em branco e prova toda anulada;
  - a anulada no meio de "mesma alternativa em todas";
  - lido e manual com as mesmas letras;
  - nota alterada depois de lançada (lançamento por cima, desfazer);
  - função de correção suspensa;
  - ninguém leu a folha;
  - encerrar de novo.
- **Permissão:** a professora de B, a de A sem vínculo, a de outra disciplina na mesma turma, a coordenação, o aluno e o id inexistente recebem o mesmo `404`. O aluno não alcança o diagnóstico antes da aprovação.
- **Isolamento:** a `origemPorAluno` com a escola trocada, o ano trocado e outro aluno; a origem não soma entre duas provas do mesmo aluno.
- **Concorrência:** leitura, lançamento, lançamento por cima, desfazer e reimpressão contra o encerrar, com o encerrar primeiro; o encerrar contra a leitura, com a leitura primeiro; os dois cliques em "Encerrar" com `Promise.all`.

**Cobertos:** todas as linhas da tabela de testes têm o teste citado pelo nome, e os nomes existem no arquivo.
- Cada cláusula nova do diff tem o seu bloco em "Mutações", inclusive o `.for('update')`, o `set_config`, o `modo` e cada termo do `where` da `origemPorAluno`.
- As asserções olham o resultado: o banco por SQL, o registro gravado relido, e a questão anulada com `toEqual` no objeto inteiro.
- Não há `.skip`, mock de coisa nossa nem provedor de IA.
- A concorrência é paralela de verdade: cada trava é provada com o `WriteBlockTrigger` e o `esperarNaTrava`, sem `sleep`.

**Bloqueantes:**

1. `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts:443-447`
   - **O que está errado:** no caso "`GET /correcao` e a abertura do destaque não trazem versão, ordem, explicação nem autor…", a conferência da abertura do destaque fica dentro de `if (destaque !== undefined)`, e esse ramo nunca executa.
     - Ana (`MARCAS`) e Bia ficam com 0 de 5, e ninguém tem as 5 questões em branco.
     - Não há a mesma alternativa em todas, nem colegas suficientes (`MINIMO_DE_COLEGAS_PARA_COMPARAR = 5`) para o "errou onde a turma acertou".
     - O histórico aprovado delas é o 0 de 5 do caso do registro da validação. A distância é 0, e rodando o caso sozinho nem há histórico. Logo `destaques` sai vazio em qualquer ordem de execução.
   - **Por que é bloqueante:** o nome do caso promete a abertura do destaque, e a asserção sempre passa (regra 40, item 5).
   - **Correção exigida:** garantir um destaque determinístico, por exemplo um aluno com a linha toda em `'branco'` (que vira `em_branco`). Trocar o `if` por `expect(destaque).toBeDefined()` e abrir o destaque desse aluno. A conferência do `caminhos(aberta.corpo)` passa a rodar sempre.
   - A regra continua protegida em parte pelo `contracts.test.ts` e pelo `destaqueAbertoResponseSchema.parse` estrito do service. Ainda assim, o teste citado não prova o que diz.

**Recomendações:**
- **Status exato do diagnóstico** (`encerrar-no-papel.int.test.ts:258`): `toBeGreaterThanOrEqual(400)` aceita um `500`. Melhor conferir o status e o código exatos, iguais aos de um id inexistente, como pede a regra 10, item 6.
- **Branco conferido:** o `cenarios.md` diz "1 branco conferido" no caso das 20 questões, mas o teste lê o branco sem conferência. Passar `[7, 12]` como conferidas deixaria o caso igual ao cenário.
- **Clique duplo da mesma professora:** os dois cliques usam duas professoras diferentes, `a.professora` e `segundoProfessor`. O clique duplo de verdade é da mesma, e vale um caso com a mesma sessão duas vezes.
- **Aluno transferido:** não há caso de aluno que saiu da turma depois de ter a folha lida e antes do encerrar (entra ou não no lote?). Fica para a spec decidir se é desta tarefa.
- **Mutação do `requireEscolaId()`:** a linha do `requireEscolaId()` em `autorizarEncerramentoDoPapel` (`encerramento.repository.ts`) não tem bloco. É guarda e não regra de negócio, então só fica registrado.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-11-30 00:18:02 · `tasks/prd-prova-no-papel/7_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela ou migration nova no diff. O que já existia segue como estava: `resposta_atividade` (`escola_id`, `ano_letivo_id`, `origem`, `registrada_por`), a entrega e a correção do lote, e a marca `educa.encerra_papel` (migration 0070).

Queries verificadas:
- `CorrecaoDeObjetivaRepository.origemPorAluno` (`packages/core/src/atividade/correcao-de-objetiva.repository.ts:147`): mudou só o comentário. O `where` continua com escola e ano tirados do contexto. O comentário novo diz que a checagem de turma e disciplina fica com quem chama, que é o que eu pedi na 1ª rodada. Feito.
- `CorrecaoService.openDestaque` (`apps/api/src/atividade/correcao/correcao.service.ts:155-177`): mudou só o tipo do `Map` vazio. O lote continua vindo de `loteDaAplicacao(..., true)`, que só acha a aplicação dentro do alcance de quem pede, antes de `respostasPorAluno` e `origemPorAluno`. Aluno sem correção e aluno que não é destaque recebem o mesmo `NAO_ENCONTRADO`.
- Nenhum endpoint passou a aceitar `escolaId` no corpo ou na query.

Teste de isolamento: presente e efetivo. Na rodada nova ficou mais forte:
- `encerrar-no-papel.int.test.ts:259-262`: o diagnóstico do aluno antes da aprovação agora exige o `404` e o código `NAO_ENCONTRADO` exatos, e compara com a resposta a um `randomUUID()` que não existe. Antes o teste só pedia `>= 400`. Agora ele quebraria se a resposta virasse `403` ou outro código.
- `encerrar-no-papel.int.test.ts:443-452`: a abertura do destaque deixou de ser condicional (o `if (destaque !== undefined)` saiu). Ela roda sempre, com Davi como destaque `em_branco`, e confere status, as 5 respostas e a ausência de versão, ordem, explicação e autor.
- A mutação nova do `7_task.md`, que troca a leitura das respostas por um `Map` vazio, quebra esse caso.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. As da 1ª rodada que eram do meu escopo estão resolvidas: o comentário em `origemPorAluno` foi escrito, e a marca `educa.encerra_papel` gravar o id da aplicação foi registrada no `TODO.md` para a tarefa que um dia encerrar mais de uma prova na mesma transação.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-30 00:18:08 · `tasks/prd-prova-no-papel/7_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo neste diff. O diff mexe em testes, documentos da tarefa, `TODO.md`, um docblock do repository do `core` e uma troca de tipo no service. A nota continua nascendo só de `aprovarLote`, com a professora como autora. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. O lote do papel nasce pendente. O caso "ler e lançar não geram correção" e o de dois cliques em "Encerrar" provam que só existe um lote, e pendente (D33).

Aprovação registrada: ok. O registro da validação continua com `origemDasRespostas` e com a ressalva de que `conferidas` não prova que a professora abriu o recorte (D56, AIA 1.10). A tela da 17.0 deve repetir isso. Nenhuma exceção à D47 aparece fora do tutor.

Supervisão do tutor: ok. A tarefa não toca o tutor.

Autonomia declarada e visível: sim. Nada mudou aqui.

Conferência das três recomendações da 1ª rodada (eram recomendações, não correções exigidas), todas atendidas:
- **Item da F12 no `TODO.md`:** foi estendido às contagens `lidas`, `conferidas` e `manuais`. O caso da F12 terá de provar que nenhuma consulta as soma entre lotes por professor (D45, D64).
- **Asserção do aluno antes da aprovação:** ficou exata. `encerrar-no-papel.int.test.ts` agora exige `{ status: 404, codigo: 'NAO_ENCONTRADO' }`, igual à resposta para um id que não existe (regra 10, item 6), e o corpo não traz acerto, habilidade, gabarito nem explicação.
- **Texto da anulada na 17.0:** `17_task.md` agora pede que o motivo `padrao_de_erro`, quando a prova toda foi anulada, deixe claro que aponta uma decisão da própria professora, sem tom de suspeita sobre o aluno (regra 70, item 7).

O resto do diff não afeta a regra 70:
- **Abertura do destaque:** o teste agora abre de fato o destaque `em_branco` do Davi. Antes, um `if` deixava o teste passar sem abrir nada. Agora ele confere que não saem versão, ordem, explicação nem autor, e que o gabarito vem só em `respostas[].gabarito`.
- **Troca de tipo no service:** `correcao.service.ts:175` passou de `Map<number, number>` para `Map<number, RespostaDaQuestao>`. O tipo bate com `packages/core/src/atividade/correcao-de-objetiva.ts:15`, e `respostasCorrigidas` já tratava a anulada como errada (`correta: false`).

Bloqueantes: nenhum.

Recomendações:
- Sai de `correcao.service.ts:46` o comentário que dizia que `origem` vale só na prova no papel. O efeito é só de leitura do código: quem chegar ao spread condicional já não vê por que ele existe.

Arquivos relevantes:
- apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts
- apps/api/src/atividade/correcao/correcao.service.ts
- tasks/prd-prova-no-papel/17_task.md
- TODO.md

## infra-guardian · 2ª rodada · APROVADO · 2026-11-30 00:18:08 · `tasks/prd-prova-no-papel/7_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. O diff da 2ª rodada mexe em teste, em documentação e em uma anotação de tipo em `correcao.service.ts`. O encerrar do papel, que a 1ª rodada auditou, não mudou de comportamento.
Rate limit: ok. O diff não traz rota nova nem limite novo.
Fila e prioridade: ok. O diff não traz job novo.
Concorrência: protegida. O caso dos dois cliques em `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts` agora cobre a mesma professora e duas professoras, e espera `200` nos dois e um lote só.
Índice e paginação: ok. O diff não traz query nova. `respostasPorAluno` e `origemPorAluno` continuam como na 1ª rodada, com escopo de escola, ano e aplicação.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. O diff não traz código novo no caminho quente.
Bloqueantes: nenhum.
Recomendações:
- As duas recomendações da 1ª rodada estão registradas e continuam abertas. A leitura única (`origem` no `select` de `respostasPorAluno`) está no `TODO.md`. O cenário de carga do encerrar do papel (40 alunos, 20 questões, p95 de `duracaoHttp`) está no `TODO.md` e no `tasks/prd-prova-no-papel/17_task.md`. O cenário de carga precisa ser cobrado na revisão da 17.0, porque é ali que "Encerrar e corrigir" entra na tela.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 00:18:32 · `tasks/prd-prova-no-papel/7_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok

Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")

Bloqueantes: nenhum

As duas correções da 1ª rodada foram feitas:
1. `tasks/prd-prova-no-papel/cenarios.md:25` agora separa os dois casos:
   - `GET /papel/folhas`, `PUT /papel/leituras`, `reimpressao` e `meu-diagnostico` não trazem `gabarito` nenhum.
   - `GET /correcao` e a abertura do destaque não trazem `versao`, `ordem`, `explicacao`, autor nem o gabarito do aluno; o gabarito da questão fica só no resumo por questão e na abertura do destaque.

   O texto bate com a `techspec.md:93` e com o `contracts.test.ts` (`['resumo.porQuestao[].gabarito']`). O teste de integração novo também cobre a abertura do destaque e exige `['respostas[].gabarito']`.
2. Na quarta divergência do `tasks/prd-prova-no-papel/7_task.md:114`, a coluna "Onde está na spec" agora cita também o `cenarios.md` §1, a linha do contrato.

As duas recomendações que a Mesa mandou aplicar também foram feitas:
- Em `correcao.service.ts:175`, o `Map` agora tem o tipo `Map<number, RespostaDaQuestao>`, e a mutação correspondente entrou no documento.
- O comentário repetido em `correcaoDoAluno` saiu.

Conferi o resto do diff:
- **Caso do diagnóstico:** o "antes de o lote ser aprovado" agora compara o código exato com o de um id inexistente (regra 10, item 6), não mais `>= 400`.
- **"18 certas, 1 anulada e 1 em branco":** o branco agora é conferido (`[7, 12]`), como diz o `cenarios.md:48`.
- **Abertura do destaque:** deixou de depender de um `if`. Agora exige o destaque `em_branco` de Davi e abre essa linha sempre.
- **Dois cliques ao mesmo tempo:** cobre a mesma professora e duas professoras. O nome do caso foi atualizado na tabela do documento.
- **Pendências registradas:** as cinco do `TODO.md` e as duas do `17_task.md` estão escritas como pendência e não puxam trabalho da 17.0 para esta tarefa.

Recomendações:
- `packages/core/src/atividade/correcao-de-objetiva.repository.ts:82`: o docblock de `origemPorAluno` ficou com um período longo demais. A parte de que a aplicação ser da turma de quem pede é conferida por quem chama leria melhor numa linha própria.

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 00:20:15 · `tasks/prd-prova-no-papel/7_task.md`

VEREDITO: APROVADO

**Cenários exigidos (2ª rodada):**
- A correção 1 da 1ª rodada: a abertura do destaque passa a ser conferida sempre, com um destaque que não depende da ordem dos casos.
- As três recomendações que a Mesa mandou aplicar:
  - o status exato do diagnóstico;
  - o branco conferido em `[7, 12]`;
  - o clique duplo da mesma professora.

**Cobertos:**
- **Correção 1, feita.** Arquivo: `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts`.
  - Linha 437: Davi entra com a linha toda em `'branco'`.
  - Linha 447: o `if` saiu. No lugar há uma asserção exata de que os destaques são só `[[davi, ['em_branco']]]`.
  - Linhas 448-452: o destaque do Davi é aberto e confere status `200`, 5 respostas, nenhuma chave de versão, ordem, explicação ou autor, e o gabarito só em `respostas[].gabarito`. A varredura agora roda sempre.
  - O resultado não muda com a ordem dos casos:
    - O Davi é determinístico: o `em_branco` não depende de histórico nem de colegas, e o `fora_do_historico` é suprimido na prova em branco (`correcao-de-objetiva.ts:159`).
    - Ana e Bia ficam fora do `toEqual` exato. As duas fazem 0 de 5, contra um histórico aprovado de 0 de 5 (linha 411) ou nenhum histórico. Também não têm a mesma alternativa em todas, e o lote tem só 3 corrigidos, abaixo do mínimo de 5 colegas para comparar.
  - Rodei o arquivo inteiro: 27 de 27 passaram. Rodei o caso sozinho, com `-t`: passou, então ele não depende de outro caso.
- **Status exato do diagnóstico (linhas 259-262).** A resposta é comparada ao `NAO_ENCONTRADO` e ao que volta para um id inexistente, e a correção do aluno também ao `NAO_ENCONTRADO`.
- **Branco conferido em `[7, 12]` (linha 305).**
- **Clique duplo (linhas 607-620).** Agora são duas chamadas de verdade em paralelo (`Promise.all`), uma vez da mesma professora e outra de duas professoras, cada uma numa prova nova. O nome do caso foi atualizado também na tabela do `7_task.md`.
- **Bloco de mutação novo.** O `respostasPorAluno` passa a devolver um mapa vazio na abertura do destaque. O caso citado confere `respostas[0]` com `alternativa: 0` e cairia com a mutação, então o bloco alcança a cláusula.
- **As duas recusas da Mesa estão registradas:**
  - o aluno transferido está no `TODO.md`, com o Arquiteto como dono;
  - o `requireEscolaId()` está em "Recomendações sem aplicar", com o motivo.

  As outras recomendações da 1ª rodada também estão no `TODO.md`, e a da carga e do texto do `padrao_de_erro` está no `17_task.md`.
- **Fora dos testes, o diff só mexe em comentários e textos.** No `correcao.service.ts` saiu um comentário e o tipo do mapa vazio passou a ser `RespostaDaQuestao`. O docblock de `origemPorAluno` ganhou texto, e o `cenarios.md` ganhou a linha do §4.
- Nenhum `.skip`, nenhum caso comentado, nenhum mock da regra e nenhuma chamada a provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
- `encerrar-no-papel.int.test.ts:446`: o comentário ainda diz que, na abertura do destaque, "a anulada não é em branco". Só que o destaque aberto agora é o do Davi, que não tem anulada. A anulada aberta no destaque já está coberta pelo caso das linhas 455-469. Vale ajustar o comentário para dizer só o que esse caso confere.
- `encerrar-no-papel.int.test.ts:447`: o `toEqual` exato dos destaques depende de nenhum caso anterior aprovar um lote em que Ana ou Bia acertem muito, porque isso dispararia o `fora_do_historico` (distância de 0,4). Hoje só a linha 411 aprova um lote com elas, e com 0 de 5. Quem acrescentar uma aprovação antes deste caso precisa saber disso, e um comentário de uma linha bastaria.

Uma observação do ambiente, não da tarefa: rodado de dentro de `apps/api`, o vitest cai com SIGABRT no processo filho. Rodado da raiz do repositório, passa.
