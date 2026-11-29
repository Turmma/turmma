# Achados das revisões — `tasks/prd-prova-no-papel/2_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-29 07:38:23 · `tasks/prd-prova-no-papel/2_task.md`

VEREDITO: APROVADO

Não encontrei nenhum bloqueante na tarefa 2.0. Ela não cria campo pessoal novo: só grava em `folha_resposta` e `versao_da_prova`, tabelas que vieram da 1.0 e já estão no mapa de dados. Não há log novo, nem envio externo, nem rota que devolva qual versão cada aluno recebeu. Não rodei os testes: o veredito vem da leitura do diff e dos casos que a tarefa cita.

Campos pessoais tocados: `folha_resposta` (o aluno, a versão sorteada e o código opaco). `atividade_aplicada.modo` e `atividade_aplicada.versoes` dizem respeito à aplicação, sem pessoa. `versao_da_prova` guarda só a ordem das questões e das alternativas.

Fora da tabela de dados do docs/lgpd.md: nenhum. As linhas 62 e 63 de `docs/lgpd.md` cobrem a folha, as versões e a origem da resposta, com finalidade e retenção. A retenção é a do trabalho do aluno.

Autorização por objeto: ok.
- **Aplicar:** a rota confere o artefato e a turma antes de gravar qualquer folha (`atividade-aplicada.service.ts:96`). O artefato fora do alcance e a turma sem vínculo do professor na disciplina respondem o mesmo `NAO_ENCONTRADO`.
- **Lista de alunos que recebem folha:** `alunosAtivosDaTurma` (`atividade-aplicada.repository.ts:174-190`) filtra pela escola e pelo ano em curso da sessão, pela turma, pelo papel de aluno, pelo vínculo confirmado e pela conta ativa. O join com `usuario` também casa a escola.
- **Gravação das versões e folhas:** `saveVersoes` e `saveFolhas` tiram `escolaId` e `anoLetivoId` do contexto, nunca do cliente.
- **Rotas de folha na matriz:** as cinco ações novas ficam só com o professor da turma. Aluno, coordenação e rede estão como "nunca" e recebem o `404` da guarda, igual ao de um id inexistente. A divergência com o `403` que a spec previa está registrada em `techspec.md` §4 e `cenarios.md` §2.
- **Testes de isolamento:** artefato da escola B, turma da B, turma da A no ano da B e escola sem ano letivo em curso.

Logs: limpos. Nenhum logger novo em `prova-no-papel/`, `atividade-aplicada.service.ts` ou `extensao.service.ts`.

Auditoria: presente. A ação `atividade.aplicada` continua gravando, na mesma transação, só ids e contagens. A tarefa não tem leitura por coordenação, exportação, alteração de nota ou aprovação de saída de IA, que exigiriam auditoria própria.

Envio externo: nenhum.

Seed/fixture: sintético. Os testes do arquivo do titular e do expurgo passaram a usar o gerador de produção (`novoCodigoDaFolha`) no lugar do `randomUUID` cortado, o que fecha o item que o `TODO.md` deixava para a 2.0.

Pergunta de fechamento: responde. O arquivo do titular já lê `folha_resposta` pelo `aluno_id`, com a versão e as datas e sem o código do QR (`packages/core/src/titular/leitura-do-titular.ts:356-362`). A leitura da aplicação inclui `modo` e `versoes` (linha 425). Nada sai do sistema por envio externo.

Pontos específicos desta tarefa, todos ok:
- **Código da folha:** 60 bits de `crypto.randomBytes` em Crockford de 12 caracteres (`codigo-da-folha.ts`). Não deriva do aluno, da versão nem da aplicação, e um teste prova que duas aplicações do mesmo aluno geram códigos diferentes.
- **Saídas da aplicação:** levam só `modo` e a quantidade de versões. O teste confirma que `versao`, `ordem`, `codigo` e `folhas` não estão no corpo (`aplicar-no-papel.int.test.ts:140`).
- **Contratos futuros:** todos são estritos e nenhum aceita imagem (D89). A marca `anulada` só vale se o professor conferiu.

Bloqueantes: nenhum.

Recomendações:
1. A auditoria de `atividade.aplicada` (`atividade-aplicada.service.ts:105-108`) poderia registrar também `modo`, `versoes` e quantas folhas foram geradas. Assim a consulta da coordenação diria que a prova foi no papel sem precisar ler a tabela. É conveniência, a regra 20 não exige.
2. Na 3.0 em diante, `folhaNaListaSchema` vai devolver `codigo` ao professor junto do `nome`. Como o código dá acesso à leitura da folha, convém que a tarefa da rota `GET …/papel/folhas` prove que ele só sai para o professor da turma e da disciplina, nunca na listagem geral.
3. Continuam valendo os itens abertos da 1.0 no `TODO.md`: tornar `modo` e `versoes` imutáveis depois da criação, e a decisão sobre `registrada_por` no arquivo do professor. Nenhum deles é desta tarefa.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-29 07:38:32 · `tasks/prd-prova-no-papel/2_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova (só no aplicar e no `PATCH /janela` do papel, que o professor chama uma vez por aplicação, fora do pico das turmas)
Rate limit: ok (não há rota nova; o aplicar e o `PATCH /janela` continuam atrás da mesma guarda de antes)
Fila e prioridade: ok (não se aplica: não há job; o aplicar grava as versões e faz um único `INSERT` de até cerca de 45 folhas na transação, sem nada demorado dentro do request)
Concorrência: protegida
- Aplicar duas vezes ao mesmo tempo: o `FOR UPDATE` no artefato e o índice único da aplicação deixam uma só, e a segunda recebe `CONFLITO`. O teste força a ordem com `WriteBlockTrigger` e confere uma aplicação, um jogo de folhas e duas versões.
- Janela contra leitura: o `PATCH /janela` pede o `FOR UPDATE` da aplicação e procura tentativa depois de pegar a trava (`#lockAntesDoComeco`). O teste segura o `FOR SHARE` antes e espera `PROVA_JA_COMECOU`.
- Folha duplicada e código repetido: o banco recusa os dois, pelo `folha_resposta_uma_ativa_por_aluno` e pelo `folha_resposta_codigo_unico (escola_id, codigo)`.
Índice e paginação: ok (`alunosAtivosDaTurma` usa o `vinculo_turma_idx (escola_id, ano_letivo_id, turma_id, estado)`; a leitura vai até o tamanho da turma, uma vez por aplicação, e a listagem continua paginada)
Degradação de IA: não se aplica
Migration: não se aplica (a tarefa não traz migration; a 0070 é da 1.0)
Métrica e alerta: ok (nada novo no caminho de alto volume: nenhuma métrica é exigida e não há alerta novo)
Bloqueantes: nenhum
Recomendações:
1. `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:111`: se dois códigos de folha colidirem, o 23505 de `folha_resposta_codigo_unico` sai como `CONFLITO` para o professor, como se a aplicação fosse repetida. Hoje a chance é desprezível (60 bits). Vale gerar um novo código uma vez, ou registrar o caso no `TODO.md`.
2. `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts:233`: `jsonb_array_length(conteudo -> 'questoes')` dá erro no Postgres se `questoes` existir e não for array. Isso roda antes de `conferirArtefatoParaAplicar` descartar o artefato que não é objetivo. Para não depender do formato de outro tipo de artefato, use `case when jsonb_typeof(...) = 'array'`.
3. `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts:510`: `saveFolhas` grava num único `INSERT` sem teto de linhas. Hoje o tamanho da turma limita isso, mas vale uma `InvariantException` acima de um teto declarado, para a importação de uma turma fora do comum não virar uma transação longa com a trava do artefato.
4. O `TODO.md` já registra que `modo` e `versoes` podem mudar depois de criados, e o dono é da 3.0. Confirmar que entra lá, porque o `PATCH /janela` e a extensão agora decidem pelo `modo` lido do banco.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-29 07:38:33 · `tasks/prd-prova-no-papel/2_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A 2.0 não escreve em `Nota`. Ela grava `atividade_aplicada` (com `modo` e `versoes`), `versao_da_prova` e `folha_resposta`, e nada disso é nota nem correção. O `encerrar` e o lote pendente (D33) não mudaram. Todos com autor humano? Sim: não há caminho novo.

Decisão autônoma sobre aluno: ausente. O rodízio de versões em `apps/api/src/atividade/prova-no-papel/distribuicao.ts` só escolhe qual caderno cada aluno recebe, para dois vizinhos não terem a mesma prova. Não aprova, não reprova e não encaminha ninguém.

Aprovação registrada: ok. Esta tarefa não tem saída de IA (D83: a leitura da folha não usa IA). Aplicar continua sendo o ato humano, com autor na linha e o registro `atividade.aplicada` na mesma transação (`apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:105`). A exceção D47 do tutor não aparece em nenhum outro lugar.

Supervisão do tutor: não se aplica. A tarefa não toca o tutor.

Autonomia declarada e visível: sim, sem mudança. Nenhum agente novo, e o nível de nenhum agente foi alterado.

Bloqueantes: nenhum.

O que conferi na minha regra:
- **D55 (discursiva e redação):** nada nesta tarefa vale para elas. O `aplicar` no papel só aceita atividade objetiva (`conferirArtefatoParaAplicar`). Não há campo, prompt nem tela que sugira nota.
- **D56 (validação documentada):** o campo `anuladas` entrou opcional em `packages/shared/src/atividade/correcao.ts:56`. Por isso, os registros de validação gravados antes da F6b continuam válidos. O schema `strict` do lote continua igual no resto.
- **Questão anulada:** em `packages/shared/src/atividade/prova-no-papel.ts`, o `marcaLidaSchema` só aceita `anulada` com `conferida: true`. Ou seja, a leitora sozinha nunca anula uma questão, quem decide é o professor. Isso está provado em `prova-no-papel.test.ts › anulada só com conferida`.
- **Supervisão não é vigilância:** a folha guarda aluno, versão e um código aleatório de 60 bits (`codigo-da-folha.ts`). Não há tempo, navegação nem nenhum sinal de comportamento do aluno. Nenhuma saída mostra a `versao`.
- **Medir o professor (D45, D64):** nenhuma métrica de professor. As cinco ações novas da matriz são `turma_vinculada` só para o professor. Para coordenação, rede e aluno ficam `nunca`, e a resposta é `404`, igual à de um id inexistente.
- **Testes:** rodei os quatro arquivos de unidade da tarefa (o do shared, o da matriz, o da distribuição e o do código da folha) e os 63 testes passaram. Não rodei o teste de integração.
- **`docs/regulacao.md`:** não precisa mudar com esta tarefa.

Recomendações (não bloqueiam):
1. O registro `atividade.aplicada` (`atividade-aplicada.service.ts:107`) não guarda `modo` nem `versoes`. Hoje isso só está na linha da aplicação. Incluir os dois deixaria a auditoria e o dossiê (D61) dizendo, sem consultar outra tabela, que a prova foi no papel e com quantas versões. São só números, sem dado de aluno.
2. Na 7.0, que preenche `anuladas`: a contagem precisa entrar no registro da validação como foi mostrada ao professor (D56, "o que foi mostrado"). Também precisa de um teste mostrando que questão anulada conta como erro só depois que o professor conferiu.
3. Da 4.0 em diante: o `envio: 'papel'` cria a tentativa a partir da leitura ou do lançamento à mão. Vale um teste de integração provando que ler ou lançar a folha não gera correção aprovada nem nota sem passar pelo lote pendente (D33), igual à prova online.

Arquivos relevantes:
- apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
- apps/api/src/atividade/prova-no-papel/distribuicao.ts
- apps/api/src/atividade/prova-no-papel/codigo-da-folha.ts
- packages/shared/src/atividade/prova-no-papel.ts
- packages/shared/src/atividade/correcao.ts
- packages/shared/src/permissao/matriz.ts

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-29 07:38:33 · `tasks/prd-prova-no-papel/2_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta tarefa. A tarefa grava em `versao_da_prova` e `folha_resposta`, que vieram da 1.0 e já têm `escolaId`, `anoLetivoId`, id UUID v7 e chaves estrangeiras compostas por (escola, ano, aplicação) e (escola, aluno). `atividade_aplicada` ganhou só a leitura e a gravação de `modo` e `versoes`.

Queries verificadas:
- `alunosAtivosDaTurma` (`atividade-aplicada.repository.ts:159`): filtra escola e ano pelo contexto (`requireEscolaId`, `requireAnoEmCurso`), mais a turma. O `turmaId` só chega aqui depois de passar por `canAplicarNaTurma`, que também tem escopo.
- `saveVersoes` e `saveFolhas` (`:178` e `:183`): `escolaId` e `anoLetivoId` vêm do contexto, e as chaves compostas recusam uma folha de outra escola.
- `artefatoParaAplicar`: só ganhou a contagem `questoes`, e o escopo segue igual.
- `lockParaMudarAJanela` e `lockParaEstender`: só ganharam `modo` e `versoes`, e continuam com `#noAlcance` e `noAlcanceDoProfessor`.
- `ExtensaoService`: o `ENTRADA_INVALIDA` do papel só sai depois do `NAO_ENCONTRADO` com escopo, então não revela nada de outra escola.
- Contratos: `aplicarAtividadeRequestSchema` é `strictObject`, e o teste confirma que `escolaId` no corpo é recusado. `cadernosQuerySchema` também é estrito e não aceita `escolaId`.
- Matriz: as cinco ações novas são `turma_vinculada` só para o professor. Coordenação, aluno e rede ficam em `nunca`, com teste.
- Nenhum `@Unscoped()` novo.

Teste de isolamento: presente e efetivo.
- `aplicar-no-papel.int.test.ts:420-427` chama o repository com a turma da escola A em três contextos: escola B, ano da B, e escola B com o ano da A.
  - Sem o termo da escola, o terceiro devolve os alunos da A e o teste quebra.
  - Sem o termo do ano, o segundo quebra.
- `:380-389` usa o artefato da B e a turma da B no contexto da A. Responde `404` e não grava nada em nenhuma das duas escolas.
- `:391-406` cobre o professor de outra disciplina e o de outra turma, e coordenação e aluno respondem com o mesmo `404` do id inexistente.

Bloqueantes: nenhum.

Recomendações:
1. `aplicar-no-papel.int.test.ts:83-89`: o helper `ativosDaTurma` não filtra `ano_letivo_id`. Com isso, a conferência "folhas = alunos ativos" do caso de 3 versões não confere o ano por conta própria; hoje quem cobre o ano é o caso `:420`. Vale incluir `v.ano_letivo_id = $3`.
2. `atividade-aplicada.repository.ts:182-186`: `saveFolhas` confia em quem chama para garantir que o aluno é da turma, e a chave estrangeira só garante a escola. A reimpressão (`POST …/papel/folhas/:alunoId/reimpressao`, 3.0 em diante) precisa reconferir que o `alunoId` da URL é da turma da aplicação e responder `404`, igual ao inexistente.
3. Para a 5.0: a leitura por `:codigo` precisa buscar por (escola do contexto, código), com a aplicação no alcance do professor, já que o código só é único dentro da escola. O código de outra escola e o inexistente têm de responder igual.
4. Para a 3.0: o `alunoId` opcional de `cadernosQuerySchema` precisa da mesma conferência da recomendação 2 antes de montar o PDF.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-29 07:39:38 · `tasks/prd-prova-no-papel/2_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. As três divergências estão registradas fora do `2_task.md`:
- O `404` no lugar do `403` está em `techspec.md` §4 e em `cenarios.md` §2.
- As dependências que passam para a 4.0 e a 14.0 estão em `techspec.md` §11, no `4_task.md` e no `14_task.md`.
- A saída com `modo` e `versoes`, e a extensão e o tempo adicional recusados no papel, estão em `techspec.md` §4. A recusa já estava em `cenarios.md` c:83.

Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)

Bloqueantes: nenhum

Recomendações:
1. **Fisher–Yates escrito duas vezes.** `apps/api/src/atividade/prova-no-papel/distribuicao.ts:9-16` (`embaralharLista`) copia o `permutar` privado de `apps/api/src/atividade/minha-atividade/ordem-da-prova.ts:34-41`. O `ordemOriginal` (`distribuicao.ts:33-38`) copia `identidade`, e repete o ramo de `sortearOrdem` que não embaralha. A própria tarefa diz que "o que é novo é só a distribuição e o código". Exportar `permutar` e `identidade` e reaproveitá-los evita que o sorteio da versão e o da tentativa online divirjam no futuro.
2. **Versões podem sair com a mesma ordem.** `ordensDasVersoes` (`distribuicao.ts:44-46`) sorteia cada versão por conta própria, sem conferir se ela repete outra. Em produção, duas versões podem sair iguais. Isso é quase certo em atividade de 1 ou 2 questões com só "embaralhar questões", e com 1 questão é sempre. O PRD não proíbe ("como online"), mas aí a professora imprime "2 versões" que são uma só. Vale levar à Tech Spec ou ao PRD: sortear de novo até diferir, ou exigir número mínimo de questões para ter mais de uma versão.
3. **Ordem das conferências na extensão.** Em `apps/api/src/atividade/atividade-aplicada/extensao.service.ts:39-41`, a recusa do papel vem antes da do estado. A aplicação no papel já encerrada responde `ENTRADA_INVALIDA`, e não `ATIVIDADE_ENCERRADA`. Não vaza nada, mas a tela recebe o código menos útil.
4. **Auditoria sem o modo.** O `depois` de `atividade.aplicada` (`atividade-aplicada.service.ts:107-110`) não traz `modo` nem `versoes`. A pergunta "o que foi aplicado e como" fica sem resposta na auditoria, e só dá para tirá-la da linha da aplicação.
5. **Segunda chamada de uma prova no papel.** A partir desta tarefa já existe aplicação `papel_foto` pela API, e a segunda chamada de hoje cria uma aplicação online a partir dela (`create` sem `modo`). O encerrar no papel também depende do `set_config` que entra depois. Os dois buracos são esperados no meio da spec (§2 da Tech Spec, 7.0, 17.0). Convém confirmar que a tarefa dona da segunda chamada no papel está apontada, porque nenhum documento lido aqui a nomeia.
6. **Subtarefas e tabela em aberto.** No `tasks/prd-prova-no-papel/2_task.md`, as subtarefas 2.1, 2.3, 2.4 e 2.5 continuam `[ ]`, e a tabela "Recomendações sem aplicar" está vazia. Marcar as subtarefas antes do commit e preencher a tabela com o que os revisores devolverem.

## test-engineer · 1ª rodada · REPROVADO · 2026-11-29 07:40:46 · `tasks/prd-prova-no-papel/2_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Caminho feliz:** aplicar com 3 versões cria as versões e uma folha por aluno ativo, com código opaco. A versão de cada aluno não aparece na resposta.
- **Bordas:**
  - aluno transferido (vínculo encerrado na turma e ativo em outra)
  - aluno pendente, conta desativada e aluno de outra turma
  - turma sem aluno ativo
  - feriado (`PATCH /janela` sem tentativa muda; com tentativa do papel, recusado)
  - versão única sem embaralhar
  - duas aplicações do mesmo aluno com códigos diferentes
  - falha no meio das folhas desfaz tudo
  - artefato que não é objetiva
  - um `400` por campo
  - tempo adicional e extensão no papel
- **Permissão:**
  - coordenação e aluno recebem `404`
  - professor com vínculo na turma, mas em outra disciplina
  - as 5 ações novas na matriz
- **Isolamento:**
  - artefato ou turma da escola B no contexto da A
  - repository com a escola ou o ano da B
  - escola sem ano em curso
- **Concorrência:** aplicar duas vezes em paralelo; mudar a janela durante uma leitura.

**Cobertos:** todos os cenários acima têm teste citado pelo nome. Conferi os nomes contra os arquivos: todos existem. As duas corridas rodam de verdade em paralelo: `WriteBlockTrigger` na primeira; `FOR SHARE` mais `esperarNaTrava` na segunda. O sorteador é roteirizado, e o teste exige o roteiro consumido inteiro. O `--faltando` não lista nenhuma linha sem bloco. A unidade passou 63/63 e `aplicar-no-papel.int.test.ts` passou 22/22. Não há `.skip`, mock que esconda a regra nem provedor de IA.

**Bloqueantes:**

1. **Cláusulas novas dos esquemas sem teste nem bloco.** O item 1 da Autoconferência diz que cada `min`, `max` e campo de esquema novo tem bloco. Não é verdade para estas, em `packages/shared/src/atividade/prova-no-papel.ts`:
   - **:39** `lerFolhaRequestSchema.marcas` `.min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)`. Nenhum teste recusa `marcas: []` nem 21 marcas. Tirar o `.min(1)` deixa tudo verde. Na rota da 5.0, isso deixaria uma leitura vazia gravar tentativa com `envio = 'papel'`, e o aluno contaria como presente sem resposta nenhuma.
   - **:53-54** os mesmos `.min(1)` e `.max(...)` em `lancarRespostasRequestSchema`.
   - **:80** `folhasResponseSchema.alunos.max(MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA)`.
   - **:73-75 e :77** o `nonnegative()` de `alunos`, `lidas`, `manuais` e `semFolha`. Só `faltam` tem caso e bloco.
   - **:46 e :67** `alunoId: z.uuid()` em `leituraResponseSchema` e `folhaNaListaSchema`. Nenhum caso recusa um id que não é uuid.

   Correção exigida: em `prova-no-papel.test.ts › a posição vai de 1 a 20`, ou num caso próprio, testar `marcas: []` e 21 marcas nos dois esquemas de escrita. Em `› as saídas são estritas`, testar o negativo de cada contagem, a lista acima do teto e o `alunoId` que não é uuid. E pôr um bloco ` ```mutacao ` por cláusula na seção "Mutações".

2. **Asserção que sempre passa (regra 40, item 5).** Em `apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts:277`, a consulta `versao_da_prova ... atividade_aplicada_id not in (select id from atividade_aplicada)` dá 0 sempre. A FK `versao_da_prova_aplicacao_do_ano_da_escola_fk` (0070, linha 47) não deixa existir versão órfã. Além disso, o caso diz que as folhas já inseridas não ficam, mas não conta as folhas.

   Correção exigida: contar `versao_da_prova` e `folha_resposta` da escola A antes e depois do pedido que falha e exigir o mesmo número, como faz o `gravado()` do teste de isolamento. Ou remover a linha e deixar explícito que a prova é a contagem de `atividade_aplicada`.

**Recomendações:**
- `apps/api/src/atividade/atividade-aplicada/extensao.service.ts:273`: a recusa do papel vem antes da do estado. Uma prova no papel já encerrada responde `ENTRADA_INVALIDA`, e não `ATIVIDADE_ENCERRADA`. Decidir qual vale e cobrir com um caso.
- `aplicar-no-papel.int.test.ts › a listagem e a resposta da online dizem o modo`: o caso só confere a listagem, não a resposta do `POST` da online. Ou se acrescenta a asserção, ou se ajusta o nome.
- `› duas aplicações, versão única, o mesmo aluno`: com o código constante, o vermelho vem da restrição única. A primeira aplicação já dá 500 e não chega à asserção de códigos diferentes. É vermelho legítimo, mas o "o que distingue" da tabela não é o que derruba o teste.
- `› versão única, sem embaralhar`: dá para conferir que o roteiro de ordens não foi consumido. A unidade já prova que o sorteador não é chamado.

Arquivos auditados:
- `tasks/prd-prova-no-papel/2_task.md`
- `apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts`
- `apps/api/src/atividade/prova-no-papel/distribuicao.test.ts`
- `apps/api/src/atividade/prova-no-papel/codigo-da-folha.test.ts`
- `packages/shared/src/atividade/prova-no-papel.test.ts`
- `packages/shared/src/atividade/prova-no-papel.ts`
- `packages/shared/src/permissao/matriz.test.ts`

## tenancy-guardian · 2ª rodada · APROVADO · 2026-11-29 08:35:33 · `tasks/prd-prova-no-papel/2_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. O diff entre as árvores `ec879493` e `269de0f7` não mexe em schema nem em migration. As tabelas `atividade_aplicada`, `versao_da_prova` e `folha_resposta` foram aprovadas na 1ª rodada e não mudaram.

Queries verificadas:
- O payload de `atividade.aplicada` em `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:107` ganhou `modo` e `versoes`. Os dois são o modo de aplicação e uma contagem. Não carregam escopo de escola, não decidem o que se lê, não trazem aluno nem código de folha. A gravação continua na mesma transação e com o mesmo autor.
- O schema da ação em `packages/core/src/auditoria/acoes.ts:782` continua `strictObject`. Ele só é usado na gravação (`auditoria-recorder.ts:49`), então os registros antigos sem `modo` não quebram nenhuma leitura.
- Em `packages/shared/src/atividade/prova-no-papel.ts:242` e `:250`, saiu o `.max(20)` das listas de marcas. O teto continua valendo por outro caminho: cada posição vai de 1 a 20 e `semPosicaoRepetida` proíbe repetição, então a lista não passa de 20 itens. Isso não mexe em escopo.
- O predicado auxiliar `ativosDaTurma` do teste agora filtra também por `ano_letivo_id`, o que o deixa mais estrito que o código testado.

Teste de isolamento: presente e efetivo. Os casos entre escolas da 1ª rodada não mudaram. As mudanças desta rodada reforçam os testes:
- A auditoria do aplicar no papel não contém código de folha nem id de aluno.
- O rollback é conferido pela contagem por `escola_id` antes e depois.
- A resposta do aplicar é validada pelo schema.

Bloqueantes: nenhum. Correções exigidas na rodada anterior: nenhuma.

Recomendações:
- Em `packages/core/src/auditoria/acoes.ts:792`, `versoes: z.number().nullable()` aceita valor fracionário e fora da faixa. O comentário da ação diz "de 1 a 4", então o schema deveria ser `z.number().int().min(1).max(MAXIMO_DE_VERSOES).nullable()`.
- No mesmo schema, a regra "versões nulas só na online" não está amarrada. Um `z.discriminatedUnion` por `modo` impediria gravar `versoes` preenchido na online ou nulo no papel.

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-29 08:35:41 · `tasks/prd-prova-no-papel/2_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o diff de `ec879493` para `269de0f7`. A 1ª rodada não exigiu correção nenhuma, então não havia o que conferir.

Campos pessoais tocados: nenhum campo novo. O que mudou foram três coisas:
- A auditoria de `atividade.aplicada` ganhou `modo` e `versoes`, que só dizem como a prova foi aplicada.
- Os schemas de entrada da leitura e do lançamento perderam o `.max(20)` na lista de marcas.
- Os schemas de saída (`folhasResponseSchema`, `leituraResponseSchema`) ganharam testes de contrato. Os campos de aluno são os mesmos de antes (`alunoId`, `nome`, `codigo`), já aprovados na 1ª rodada.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. O diff não mexe em rota, repository nem guarda de acesso. O ajuste de `ativosDaTurma`, que agora filtra também por `ano_letivo_id` em `apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts:83-89`, é só no lado do teste e deixa o oráculo mais estrito.

Logs: limpos. O diff não acrescenta nenhuma chamada de log.

Auditoria: presente e mais completa. `packages/core/src/auditoria/acoes.ts:780-794` continua `strictObject`. `modo` é um `z.enum(MODOS_DA_APLICACAO)` e `versoes` é um número ou nulo, sem dado de aluno. Dois testes provam isso:
- O teste do papel (`aplicar-no-papel.int.test.ts:157-163`) confirma que o `depois` não contém nenhum código de folha nem o `usuarioId` de nenhum aluno.
- O teste da online (`prova-online.int.test.ts:112-117`) segue provando que o percentual de tempo adicional, que é adaptação e portanto dado sensível, fica fora da auditoria. Só a contagem entra.

A falha no meio da gravação agora é testada pela contagem das três tabelas antes e depois (`aplicar-no-papel.int.test.ts:275, 293-294`). Isso prova que nenhuma folha fica órfã, o que é mais forte que a checagem anterior, que só olhava as versões.

Envio externo: nenhum. Nada do diff vai a provedor de IA nem a outro terceiro.

Seed/fixture: sintético. São os criadores de teste de sempre, com UUID aleatório.

Bloqueantes: nenhum.

- O fim do `.max(20)` em `packages/shared/src/atividade/prova-no-papel.ts:242` e `:250` não abre entrada sem limite. A posição vai de 1 a 20 e `semPosicaoRepetida` proíbe repetição, então a lista já tem no máximo 20 itens. O teste das linhas 198-205 prova o limite nos dois sentidos: 20 marcas passam, e 21 falham tanto com posição repetida quanto com posição 21.

Recomendações:
- `packages/core/src/auditoria/acoes.ts:792`: `versoes: z.number().nullable()` aceita qualquer número. Trocar por `z.number().int().min(1).max(4).nullable()`, para o schema cumprir o que o comentário promete. Não vaza nada, porque o valor é escrito pelo próprio service.
- O nome de chave `alunosEmexcesso` em `packages/shared/src/atividade/prova-no-papel.test.ts:78` está com a grafia irregular (`alunosEmExcesso`).

Pergunta de fechamento: o código responde. A aplicação não grava nada nominal na auditoria: a folha de cada aluno fica em `folha_resposta`, com escopo de escola. O diff não envia nada para fora, então não cria nenhum destino novo que a resposta à secretaria precisaria listar.

## infra-guardian · 2ª rodada · APROVADO · 2026-11-29 08:35:54 · `tasks/prd-prova-no-papel/2_task.md`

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
- `packages/core/src/auditoria/acoes.ts:792`: `versoes: z.number().nullable()` aceita 0, 7 ou 2,5 na auditoria. Use `z.number().int().min(VERSOES_MINIMAS_DA_PROVA_NO_PAPEL).max(VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL).nullable()`, que é o mesmo intervalo do contrato. Isso não bloqueia: a validação do pedido já filtra o valor antes da gravação. Conferi também que `'atividade.aplicada'` só é gravada em `atividade-aplicada.service.ts:105`, e que o recorder só valida na escrita, sem reler as linhas antigas. Por isso o `strictObject` mais largo não quebra a auditoria já gravada.
- `packages/shared/src/atividade/prova-no-papel.ts:42` e `:51`: o `.max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)` saiu das listas de marcas. O teto de 20 continua valendo, porque a posição vai de 1 a 20 e não pode repetir. Mesmo assim, a corrida às 10h vai bater nessas rotas da 3.0 em diante, e hoje um corpo de 1 MB (`LIMITE_DO_CORPO_JSON`) com cerca de 20 mil itens percorre o zod inteiro antes de ser recusado. Recomendo devolver o `.max` como corte barato na frente do `refine`. O teste que separa 20 de 21 já existe e continua valendo com ele.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-29 08:35:58 · `tasks/prd-prova-no-papel/2_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff não toca `Nota` nem `lancadaPor`, e `apps/api/src/atividade/prova-no-papel/` não grava nota. Todos com autor humano? Sim, sem mudança desde a 1ª rodada.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. A aplicação continua sendo o ato humano auditado: o autor vem do contexto e o registro sai na mesma transação.
Supervisão do tutor: ok. Esta rodada não mexe no tutor.
Autonomia declarada e visível: sim, sem mudança. O diff não mexe em agente nem em governança.

Bloqueantes: nenhum.

Nesta rodada conferi três pontos:
- **A auditoria de `atividade.aplicada` agora guarda `modo` e `versoes`** (`apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:107` e `packages/core/src/auditoria/acoes.ts:785-793`). Isso reforça o item 6: o registro diz como a prova foi aplicada sem consultar a linha da aplicação. O teste de `aplicar-no-papel.int.test.ts:157-163` prova que o registro não leva nenhum `usuarioId` de aluno nem código de folha. O schema estrito só vale na hora de gravar (`auditoria-recorder.ts:53`), então os registros antigos, sem `modo`, continuam lidos sem quebrar.
- **O limite de marcas por leitura** (`packages/shared/src/atividade/prova-no-papel.ts:242,250`). O `.max` explícito saiu, mas o teto de 20 continua valendo: a posição vai de 1 a 20 e não pode se repetir, e os novos casos de `prova-no-papel.test.ts:198-205` provam isso. Lista vazia continua recusada, então não nasce leitura que gravaria tentativa de quem não respondeu.
- **Os testes de aplicação** (rodízio do sorteio, desfazer a transação inteira com contagem antes e depois, `ativosDaTurma` limitado ao ano letivo) só ficaram mais estritos. Nenhum relaxou uma regra da 70.

Recomendações:
- `packages/core/src/auditoria/acoes.ts:792`: `versoes: z.number().nullable()` aceita fracionário, zero e valores acima de 4, mas o comentário da linha 780 diz "de 1 a 4 no papel". Sugiro `z.number().int().min(1).max(4).nullable()` (ou a constante do máximo de versões) e, se der, o casamento entre `modo` e `versoes`: nulo na online, preenchido no papel. O valor gravado hoje vem do pedido já validado, então o risco é baixo; é só o registro de auditoria provar sozinho o que o comentário promete.
- As recomendações da 1ª rodada que foram para `TODO.md` (seção "Da prova no papel (F6b), tarefa 2.0") não dizem respeito à regra 70 e ficam com os donos indicados lá.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-29 08:36:32 · `tasks/prd-prova-no-papel/2_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum
Recomendações:
- `packages/core/src/auditoria/acoes.ts:792`: `versoes: z.number().nullable()` aceita zero, fração e valor acima de 4, e o comentário da ação diz "de 1 a 4". A troca sugerida é `z.number().int().min(1).max(4).nullable()`, com as constantes do contrato. Também vale amarrar `versoes` ao `modo`: nulo na online, preenchido no papel. tenancy, privacy, infra e conformidade apontaram o mesmo nesta rodada. Hoje o valor chega já validado pelo pedido, por isso não bloqueia.
- `packages/shared/src/atividade/prova-no-papel.ts:242` e `:250`: o `.max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)` saiu das duas listas de marcas. Pela regra a troca não muda nada: posição de 1 a 20 sem repetição já limita a lista a 20, e o teste de 21 itens prova isso. Mas o `max` recusava o corpo grande antes de validar item por item. Sem ele, um array enorme gera um erro por item, e só o limite do corpo da requisição segura. Voltar o `max`, mesmo sem mutação que o distinga, protege mais barato. Fica a critério do `infra-guardian`.
- `TODO.md:4765`: o item da ordem das recusas em `extensao.service.ts` (o papel encerrado responde `ENTRADA_INVALIDA`, e não `ATIVIDADE_ENCERRADA`) está bem registrado, com o Arquiteto como dono. Conferir que ele decide antes da 3.0, porque o código de erro sai no contrato.

O que conferi nesta rodada: a rodada anterior não exigiu correção, então auditei só o diff (`.processo/ordens/diff-2_task-r2.txt`).
- A auditoria de `atividade.aplicada` ganhou `modo` e `versoes`. A mudança veio das recomendações dos guardiões, e o service é o único lugar que grava essa ação. Os testes cobrem as duas pontas: na online fica `online_objetiva` com `versoes` nulo, e no papel o registro não leva o código de nenhuma folha nem o id de nenhum aluno.
- Os testes da integração ficaram mais justos. A consulta dos alunos ativos passou a filtrar o ano letivo. A falha na última folha agora compara a contagem total das três tabelas antes e depois. O roteiro do sorteio é conferido pela quantidade consumida.

## test-engineer · 2ª rodada · APROVADO · 2026-11-29 08:36:54 · `tasks/prd-prova-no-papel/2_task.md`

VEREDITO: APROVADO

Cenários exigidos: as duas correções da 1ª rodada. A primeira pedia testar e cobrir com bloco cada cláusula nova dos esquemas: `marcas` com `min(1)` e `max` nos dois esquemas de escrita, o teto da lista de alunos, o `nonnegative()` das cinco contagens e o `alunoId` como uuid nas duas saídas. A segunda pedia trocar a asserção que sempre passava, na falha da última folha, por uma contagem de antes e depois. Olhei também o que o diff trouxe de novo: `modo` e `versoes` na auditoria de `atividade.aplicada`, o filtro por ano letivo em `ativosDaTurma`, a conferência do roteiro com versão única e a resposta do aplicar validada pelo esquema.

Cobertos:
- **`marcas` vazia:** os dois esquemas recusam `marcas: []`, em `prova-no-papel.test.ts › a posição vai de 1 a 20`. Os dois `min(1)` têm bloco, nas linhas 387-400 do `2_task.md`.
- **O teto das marcas:** o `max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)` saiu dos dois esquemas, e não ganhou teste. Aceito a saída: com a posição inteira de 1 a 20 e o `semPosicaoRepetida`, a lista já não passa de 20 itens, então o `max` era um mutante equivalente.
  - O teste prova as duas formas de passar de 20. Com 21 marcas que repetem uma posição, o refine recusa. Com uma marca na posição 21, a posição recusa.
  - O teste também mostra que 20 marcas passam. O refine e a posição têm bloco (linhas 331-392).
- **As saídas:** cada contagem negativa é recusada, as cinco, e cada `nonnegative()` tem bloco (953-976 e 478).
  - Com uma linha acima do teto, a lista é recusada; com o teto exato, passa. Isso mostra que a recusa vem do `max`, e não de outra regra. Bloco em 946.
  - O `alunoId` que não é uuid é recusado em `folhaNaListaSchema` e em `leituraResponseSchema`. Em `leituraResponseSchema`, `alunoId` é o único campo, então a recusa vem do uuid. Blocos em 981 e 988.
- **A falha na última folha:** o `gravado()` conta, na escola A, `atividade_aplicada`, `versao_da_prova` e `folha_resposta` antes e depois do pedido que falha, e exige o mesmo número. A consulta que sempre dava 0 saiu.
- **A auditoria nova:** o teste de 3 versões confere `modo: 'papel_foto'` e `versoes: 3`, e que a auditoria não leva código de folha nem id de aluno. Os testes da online exigem `modo: 'online_objetiva'` e `versoes: null` com `toEqual`.
  - Os blocos de `acoes.ts` (993-1009) e os do service (1011-1030) fazem cada um desses testes falhar.
- **O que rodei:**
  - `prova-no-papel.test.ts`: 17 de 17.
  - `aplicar-no-papel.int.test.ts`: 22 de 22.
  - `atividade.int.test.ts` com `prova-online.int.test.ts`: 56 de 56.
  - `acoes.test.ts`: 46 de 46.

Bloqueantes: nenhum.

Recomendações:
- `packages/core/src/auditoria/acoes.ts:792`: o comentário diz que `versoes` vai "de 1 a 4 no papel", mas o esquema aceita qualquer número, com `z.number().nullable()`. Faltam o `.int()` e os limites, `VERSOES_MINIMAS_DA_PROVA_NO_PAPEL` e `VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL`. Quem pode mexer é o service, que é o único a gravar essa auditoria. Pôr os limites alinha o esquema ao comentário. Se entrarem, cada um precisa do seu bloco.
- `packages/shared/src/atividade/prova-no-papel.ts:39,50-54`: sem o `max`, uma lista muito grande é lida inteira antes de ser recusada. Hoje quem limita é o tamanho máximo do corpo do pedido. Vale deixar isso escrito no comentário da linha 23, ou manter o `max` com o motivo de não ter bloco ("cinto de segurança", equivalente).
- `aplicar-no-papel.int.test.ts:186`: a conta `200 - (ativos - 1)` depende do tamanho do roteiro montado no teste. Pôr o 200 numa constante com nome deixaria isso explícito.

Arquivos relevantes:
- packages/shared/src/atividade/prova-no-papel.ts
- packages/shared/src/atividade/prova-no-papel.test.ts
- apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts
- packages/core/src/auditoria/acoes.ts
- tasks/prd-prova-no-papel/2_task.md
