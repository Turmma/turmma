# Achados das revisões — `tasks/prd-discursiva-e-redacao/10_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-06 10:58:32 · `tasks/prd-discursiva-e-redacao/10_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta tarefa. As tabelas que as consultas alteradas leem (`correcao`, `entrega`, `tentativa_atividade`, `resposta_discursiva`, `correcao_discursiva`) já têm `escola_id` e `ano_letivo_id`, e os ids são UUID.

Queries verificadas:
- `apps/api/src/tutor/tutor.repository.ts:537` (`TutorDoAlunoRepository.trabalhos`). O `gt(correcao.total, 0)` entrou no `leftJoin`. O escopo continua vindo de `this.#aluno()` (escola, ano e aluno do contexto). O join prende escola, ano, entrega e aluno.
- `packages/core/src/atividade/correcao-de-objetiva.repository.ts:184` (`consultaDoHistorico`). O filtro novo convive com `requireEscolaId()` e `requireAnoEmCurso()`, que não mudaram. `alunoIds` e `disciplinaId` só restringem dentro desse escopo.
- `apps/api/src/governanca/governanca.repository.ts:93` (`numeros`). O `not exists` está correlacionado à `entrega` de fora, que tem o filtro `requireEscolaId()` e `anoEmCursoOuNulo()`. A subconsulta repete escola e ano. Ela só tira lotes da contagem e não traz linha de outra escola.
- Nenhuma rota recebe `escolaId` do corpo ou da query. A tarefa não criou rota nova. O `@Unscoped()` não aparece nos três repositories. Rodei `tools/guardas/repositories-com-escopo.test.ts` e `tools/guardas/discursiva-fora-da-ia.test.ts`: 139 testes passaram.
- A camada rede não muda. A governança continua só com números agregados.

Teste de isolamento: presente e efetivo. Esta tarefa não criou módulo, tabela nem rota, só restringiu consultas que já tinham escopo. O caso já existente `governanca.int.test.ts › os números de A não somam nada de B…` continua cobrindo `numeros`. O caso novo `tutor.int.test.ts › dois alunos no mesmo lote…` quebra se o `alunoId` do `leftJoin` sair. Essa é a mutação 7 da tarefa, e ela deu vermelho no portão. Os casos de arquivo do titular e de 404 com o mesmo `NAO_ENCONTRADO` para a discursiva (RF10) não revelam se o registro existe.

Bloqueantes: nenhum.

Recomendações:
- Em `apps/api/src/governanca/governanca.int.test.ts`, no caso da 10.0, vale um lote de `total = 0` aprovado na escola B ao lado do de A, conferindo que os números de A não mudam. A subconsulta é correlacionada e hoje não vaza, mas o caso deixaria isso escrito.
- O `innerJoin(entrega, …)` de `consultaDoHistorico` (`packages/core/src/atividade/correcao-de-objetiva.repository.ts:174`) prende só escola e id, sem `anoLetivoId`. Já era assim antes desta tarefa e não vaza, porque o id é UUID e a `correcao` está presa ao ano. Para seguir a regra 10 por escrito, fica para uma tarefa futura.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-06 10:58:41 · `tasks/prd-discursiva-e-redacao/10_task.md`

VEREDITO: APROVADO
Caminho quente tocado: tutor (a memória do turno no repository; o comando do turno não mudou)
Rate limit: ok (a tarefa não muda nada aqui; não há rota nova nem limite novo)
Fila e prioridade: ok (não há job novo nem mudança de fila)
Concorrência: protegida (o código de produção desta tarefa só lê; não há "busca, verifica, grava")
Índice e paginação: ok
Degradação de IA: não se aplica (nenhuma chamada de modelo nova; a sentinela usa o modelo falso, `startFakeModel`, e nenhum teste chama provedor pago)
Migration: não se aplica
Métrica e alerta: ok (não há rota, job nem alerta novo; as três mudanças são filtros em consultas que já existiam)
Bloqueantes: nenhum

Como cheguei a isso:
- **Memória do Tutor**, em `apps/api/src/tutor/tutor.repository.ts:537`. O `gt(correcao.total, 0)` entra num `leftJoin` que já existia. Esse join usa escola, entrega e aluno, que é exatamente o índice único `correcao_uma_por_aluno_no_lote (escola_id, entrega_id, aluno_id)`. A consulta continua com `.limit(limite)`. O turno fica com o mesmo custo às 10h.
- **Histórico do destaque**, em `packages/core/src/atividade/correcao-de-objetiva.repository.ts:184`. É um filtro a mais nas linhas que o índice `correcao_aluno_idx (escola_id, aluno_id, id)` já devolve, e o limite por aluno (`MAXIMO_DE_LOTES_NO_HISTORICO`) continua.
- **Governança**, em `apps/api/src/governanca/governanca.repository.ts:93-96`. O `not exists` é uma agregação do ano lida pela tela da coordenação, fora do pico de sala. A subconsulta começa pelo escopo (escola e entrega) e é atendida pelo prefixo `(escola_id, entrega_id)` do mesmo índice único. Não há junção nova que dependa da estimativa do planejador logo depois de o lote nascer.

Recomendações:
1. A pergunta 12 da autoconferência, em `tasks/prd-discursiva-e-redacao/10_task.md`, diz que a subconsulta da governança "entra pelo índice de `correcao` por `(escola, ano, entrega)`". Esse índice não existe. O índice certo é o único `correcao_uma_por_aluno_no_lote (escola_id, entrega_id, aluno_id)`, e vale corrigir o texto.
2. No lote com objetivas, o `not exists` lê todas as correções do lote (uma por aluno) antes de concluir que nenhuma tem `total = 0`. Isso acontece em cada lote do ano, a cada leitura de `numeros()`. Hoje o custo é aceitável numa tela de coordenação. Se essa tela passar a ser consultada com frequência, vale guardar um `EXPLAIN (ANALYZE, BUFFERS)` com uma escola de um ano inteiro (cerca de 1.500 lotes). Outra saída é ler um aluno só por lote: o `total` é o mesmo em todo o lote, então basta trocar o `not exists` por um `exists` com `limit 1` que já testa `total = 0`.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-06 10:58:43 · `tasks/prd-discursiva-e-redacao/10_task.md`

VEREDITO: APROVADO

Esta tarefa não grava nenhum dado novo. As três mudanças de produção são filtros de leitura: o `gt(correcao.total, 0)` na memória do Tutor, o mesmo filtro no histórico do destaque e o `not exists (… total = 0)` na contagem da governança. As demais mudanças são uma frase nova no `fazSozinha`, a AIA N5, uma guarda em `tools/` e testes. Rodei a guarda nova (`npx vitest run tools/guardas/discursiva-fora-da-ia.test.ts`): 88 de 88 passam. Os testes de integração eu não rodei, porque o portão da tarefa já os cobriu.

Campos pessoais tocados: nenhum campo novo nem migration. Esta tarefa só lê `resposta_discursiva.texto` e `correcao_discursiva` (níveis, devolutiva, `corrigida_por`), que já estavam mapeadas.

Fora da tabela de dados do docs/lgpd.md: nada. As linhas 48 e 50 de `docs/lgpd.md` já cobrem as duas tabelas, inclusive o que sai no arquivo do titular: toda versão aprovada; a pendente só como "em validação", sem conteúdo nem quem corrigiu; e, no arquivo de quem corrigiu, só o ato.

Autorização por objeto: ok.
- No Tutor, o número de uma discursiva responde o mesmo `404 NAO_ENCONTRADO` que um número que não existe, e não grava mensagem, sinal nem job (`apps/api/src/tutor/tutor.int.test.ts`).
- O `leftJoin` da memória continua amarrado ao `alunoId`. O caso novo dos dois alunos no mesmo lote prova que nenhum dos dois lembra o resultado do colega.
- Nenhuma rota nova.

Logs: limpos. O diff não acrescenta log. O caso de log de `apps/api/src/atividade/discursiva/sentinela.int.test.ts` confere que as linhas capturadas não contêm a frase do aluno nem a devolutiva.

Auditoria: presente. A tarefa não cria ação que exija auditoria. O caso de banco do mesmo teste da sentinela confere que a tabela `auditoria` não contém o texto.

Envio externo: o texto do aluno e a devolutiva não chegam a nenhum pedido ao modelo.
- O teste da sentinela prova isso com o modelo de mentira para o Tutor (com a memória), o Assistente e o Analista.
- Também prova que o texto não está em `execucao_agente`, `consumo_ia`, `mensagem_tutor`, `validacao_do_lote.apresentado` nem no relatório do lote.
- A guarda `tools/guardas/discursiva-fora-da-ia.ts` reprova qualquer código de IA que importe as duas tabelas, a pasta `atividade/discursiva/` ou o SQL delas.
- Conferi as pastas que a guarda deixa passar (`atividade/correcao/`, `minha-atividade/`, `discursiva/`, `packages/core/src/atividade/`, `titular/`): nenhuma chama a porta de IA.
- A entrada do turno não leva o lote de `total = 0`, nem o id nem o texto da redação.

Seed/fixture: sintético. São "Aluna Sintética…", textos `SENTINELA-<uuid>` e rubrica sintética. Procurei padrão de e-mail, CPF e telefone em `apps/api/test/discursiva.fixture.ts`, no teste da sentinela e nas fixtures da guarda, e não achei nada.

Pergunta de fechamento: o código responde.
- O arquivo do aluno e o da coordenação trazem o texto e as correções aprovadas, com nível e devolutiva, sem `corrigida_por` nem `validacao_id`. A versão pendente aparece só com `situacao: 'em_validacao_pelo_professor'`.
- O arquivo do professor traz só `{ id, atividade_aplicada_id, corrigida_em }`.
- O destino de cada envio continua em `ExecucaoAgente`. O texto da discursiva não aparece ali porque nunca é enviado, e o teste da sentinela prova isso.

Bloqueantes: nenhum.

Recomendações:
1. `apps/api/test/arquivo-do-titular.int.test.ts`, no bloco novo "a discursiva e a redação gravadas pelas rotas": o caso cobre a versão aprovada e a pendente. A versão substituída só aparece nos casos da 1.0, com dados semeados direto no banco. Quando a rota de reabrir da 9.0 entrar, vale um caso com a versão substituída criada pelas rotas.
2. Nesse mesmo bloco, a versão 2 pendente é criada por `insert` direto no banco, e não pela rota de reabrir. Isso é aceitável enquanto a 9.0 corre ao lado. Fica a lembrança para trocar pela rota quando ela existir.
3. A guarda `tools/guardas/discursiva-fora-da-ia.ts` declara um limite: ela não pega o acesso por apelido (`core['respostaDiscursiva' + '']`). O teste da sentinela cobre esse caminho em execução, e o limite precisa continuar escrito no cabeçalho da guarda.
4. O item novo do `TODO.md` (artefato escrito à mão contado como "gerado pela IA") é de conformidade, não de privacidade. Registro só como contexto para o `conformidade-reviewer`.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-06 10:58:43 · `tasks/prd-discursiva-e-redacao/10_task.md`

VEREDITO: APROVADO

Perfis usados: nenhum. A tarefa não adiciona chamada de modelo. O que ela faz é impedir que o texto do aluno chegue às chamadas que já existem (Tutor, Assistente, Analista).

Custo estimado por professor/mês: R$ 0, sem chamada nova. A redação e a discursiva continuam sem nenhuma chamada de modelo (D55).

Prompt versionado: não se aplica. Nenhum prompt foi criado nem alterado.

Validação de schema: não se aplica. Não há saída de modelo nova.

Aprovação humana no caminho: sim. O lote só é aprovado por pessoa (D56), e a tarefa não cria entrega de IA. A correção da discursiva continua `corrigidaPor` NOT NULL, humana e às cegas.

Bloqueantes: nenhum.

O que conferi:
- **Guarda:** `tools/guardas/discursiva-fora-da-ia.ts` lê a árvore do TypeScript. Acusa o import direto, o import pelo barril `@educa/core`, o `import()`, o `export from`, a desestruturação e o SQL cru em texto ou em modelo de texto. O nome de ação de auditoria `correcao_discursiva.reaberta` passa, e `from correcao_discursiva` no mesmo arquivo falha.
- **Pastas da IA:** `packages/core/src/ia/`, `apps/api/src/ia/`, `tutor/`, `assistente/` e `governanca/` têm um caso por forma de alcançar o texto. Os processadores de IA do worker são identificados pelo que importam da IA no barril.
- **Alvo que some:** a guarda falha se o schema, a pasta ou o barril desaparecem, sem lançar exceção.
- **Guarda rodada:** 88 casos verdes, e ela passa sobre a árvore real.
- **Sentinela:** `sentinela.int.test.ts` roda 6 casos verdes com `FakeModel`, sem provedor pago.
  - O texto e a devolutiva estão no banco antes da busca.
  - Tutor, Assistente e Analista mandaram pedido ao modelo, e nenhum pedido leva a sentinela.
  - O teste varre 12 tabelas, o `apresentado`, as linhas de log e as respostas das rotas.
  - Ele justifica por que usa o pedido ao modelo e não `execucao_agente.entrada`: essa coluna guarda só `{ tarefa }`.
- **Tutor:** `?questao=<número da discursiva>` responde 404 sem gravar mensagem, sinal nem job. A memória e a entrada do turno saem sem o lote de `total = 0`, e o lote da objetiva entra. O `gt(correcao.total, 0)` no `leftJoin` está em `apps/api/src/tutor/tutor.repository.ts` (junto da linha 535).
- **Histórico do destaque:** o mesmo filtro em `packages/core/src/atividade/correcao-de-objetiva.repository.ts` (linha 184) tira o lote de `total = 0`, e o lote da objetiva aparece.
- **Governança:** `not exists (… total = 0)` em `apps/api/src/governanca/governanca.repository.ts` tira o lote de `total = 0` da conta de gerado por IA. O teste prova os dois lados (redação não conta, lote misto conta).
- **`fazSozinha` e AIA N5:** o texto agora diz que, na discursiva e na redação, a função só conta e confere se ficou em branco, sem julgar o conteúdo. A AIA N5 aponta a guarda e a sentinela.

Recomendações:
- **Artefato à mão ainda conta como gerado por IA** (`apps/api/src/governanca/governanca.repository.ts`, `numeros`). A redação escrita pela professora soma em "gerado pela IA" na tela da coordenação. A tarefa registrou isso em `TODO.md` e na divergência. Isso não viola a regra 70, mas o número fica enganoso, porque a coordenação lê "a IA gerou N" com atividade humana dentro. Vale decidir antes de a tela da 14.0 ou do dossiê (D61) exibir o número.
- **Limite da guarda:** a guarda não pega a tabela alcançada por apelido computado, como `core['respostaDiscursiva' + '']`. O limite está declarado no cabeçalho do arquivo, e quem cobre o resto é a revisão da `conformidade-reviewer` mais a sentinela. Mantenha isso no checklist da revisão.
- **Cobertura extra na sentinela:** o Tutor roda numa objetiva. Um turno do Tutor numa atividade mista, perguntando por uma objetiva depois de a discursiva ter texto, cobriria melhor um serviço que repasse o texto sem importar a tabela. O caso de `?questao=` da mista já existe em `tutor.int.test.ts`, mas só confere a recusa.
- **Cobertura das mutações:** o bloco de mutação do `fazSozinha` testa só a frase nova. Os campos `autonomia` e `esperaAprovacao` da mesma função não mudaram. Está correto como está.

Arquivos principais, todos sob ``:
- `tools/guardas/discursiva-fora-da-ia.ts`
- `tools/guardas/discursiva-fora-da-ia.test.ts`
- `apps/api/src/atividade/discursiva/sentinela.int.test.ts`
- `apps/api/src/tutor/tutor.repository.ts`
- `packages/core/src/atividade/correcao-de-objetiva.repository.ts`
- `apps/api/src/governanca/governanca.repository.ts`
- `packages/shared/src/time/funcoes.ts`
- `docs/aia/correcao-de-objetiva.md`

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-06 10:59:19 · `tasks/prd-discursiva-e-redacao/10_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. O diff não cria nem altera escrita em `Nota`, `correcao` ou `correcao_discursiva` no código de produção. Só a fixture de teste grava em `correcao_discursiva` (a versão pendente, em `apps/api/test/arquivo-do-titular.int.test.ts`), e copia o `corrigida_por` da versão que o professor gravou pela rota. Todos com autor humano? Sim.

Decisão autônoma sobre aluno: ausente. As mudanças só leem: a memória do Tutor, o histórico do destaque e os números da governança.

Aprovação registrada: ok. O lote de `total = 0` continua nascendo pendente e só passa a valer com a `validacao_do_lote` (D56). O teste da sentinela confere que a validação foi gravada. Ninguém usa a exceção da D47 fora do Tutor.

Supervisão do tutor: ok. A tarefa só reduz o que o Tutor recebe.
- Na mista, perguntar pela discursiva (questão 6) dá o mesmo 404 da questão que não existe, sem gravar mensagem, sinal ou job.
- A memória não traz o lote de `total = 0` nem um "0 de 0".
- Em `comando.preparar`, a entrada leva só as habilidades da objetiva.
- O histórico do destaque devolvido pela API também fica sem esse lote.

Autonomia declarada e visível: sim. O `fazSozinha` da correção (`packages/shared/src/time/funcoes.ts:48`) agora diz em português comum que, na discursiva e na redação, a função só conta e confere o branco, e que quem corrige é o professor. Há `toMatch` no teste e um bloco de mutação. A AIA N5 foi atualizada, e não sobrou "não existe item discursivo" nos documentos.

O que conferi para a D55, a regra 70 item 2a e o item 4d:
- **Guarda** `tools/guardas/discursiva-fora-da-ia.ts`: lê a árvore do TypeScript e pega estas formas de alcançar o texto:
  - import da tabela, inclusive pelo barril e com apelido;
  - namespace, desestruturação e acesso por propriedade;
  - import, `import()` e reexportação da pasta da discursiva;
  - SQL cru, separado do nome da ação de auditoria.
  
  Ela falha quando o alvo some. Tem um caso para cada pasta de IA e um para cada permitido. Conferi que nenhum permitido chama modelo; o `atividade.module.ts` só faz a fiação. Rodei a guarda: 88 casos verdes.
- **Teste da sentinela** `apps/api/src/atividade/discursiva/sentinela.int.test.ts`:
  - Antes de buscar, prova que a sentinela está no banco.
  - Prova que Tutor, Assistente e Analista de fato mandaram pedido ao modelo de mentira.
  - Varre o pedido ao modelo, 12 tabelas (`execucao_agente`, auditoria, `apresentado`, `correcao`, `entrega` e outras), o log e as respostas das rotas. A devolutiva escrita pela professora também fica fora da IA.
- **Arquivo do titular**: o do aluno e o da coordenação levam a versão aprovada, sem `corrigida_por` e sem `validacao_id`. A versão pendente aparece só como "em validação pelo professor", sem conteúdo. O do professor leva só o ato, sem o aluno (D85).
- **Itens 7 e 9**: a governança continua sem nenhuma consulta por professor, e a subconsulta nova não seleciona pessoa.

Bloqueantes: nenhum.

Recomendações:
1. **A conta e a lista da governança dizem coisas diferentes** (`apps/api/src/governanca/governanca.repository.ts:145`). `numeros` tira o lote de `total = 0` de "gerado pela IA", mas `entregas` (a lista "o que a IA gerou e quem aprovou") ainda o mostra como `correcao_de_objetiva`. E "aprovado por pessoa" o conta. A coordenação pode ler "a IA gerou N" e ver na lista uma entrega da IA que não está em N. Decidir na 14.0/15.0 como a lista mostra esse lote (por exemplo, "conferência do lote, sem correção pela IA"), com teste.
2. **O teste da governança fixa o problema que o `TODO.md` descreve** (`apps/api/src/governanca/governanca.int.test.ts:191`). Ele afirma que a redação escrita à mão pela professora soma +1 em "gerado pela IA". O problema já está registrado no `TODO.md`, com o Arquiteto como dono. Vale citar esse item no comentário do caso, para quem consertar não achar que o teste prova uma regra.
3. **`docs/agentes.md:151` diz o contrário do PRD.** O documento diz que, em discursiva e redação, "a memória guarda a devolutiva do professor". O PRD (RF10) e esta tarefa garantem o oposto: o teste da sentinela prova que a devolutiva não chega ao Tutor. Alinhar o documento ou registrar como decisão futura (F9). Hoje o código é o mais restritivo dos dois, então não há violação.
4. **A regra 70 não cita os testes novos.** O item 2a (`.claude/rules/70-conformidade-cne.md:74`) e o item 4d poderiam incluir na "Checagem" a guarda `tools/guardas/discursiva-fora-da-ia.test.ts` e o `apps/api/src/atividade/discursiva/sentinela.int.test.ts`, que hoje são a prova mais forte da D55.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-06 10:59:45 · `tasks/prd-discursiva-e-redacao/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido

Bloqueantes: nenhum.

Escopo: as cinco subtarefas foram feitas e nada invade a 14.0 ou a 15.0. O teste "dois alunos no mesmo lote" (`tutor.int.test.ts`) é a mais, mas existe para dar mutação ao termo `alunoId` do `leftJoin` da memória, e a tarefa declara isso.

Tech Spec: as divergências estão registradas na `techspec.md` §7b, no `cenarios.md` e no `TODO.md`. São quatro:
- A conta do lote de `total = 0` foi feita nos três repositories.
- O `turno.command.ts` não mudou.
- A sentinela confere o pedido ao modelo de mentira, porque `execucao_agente.entrada` guarda só `{ tarefa }`.
- Novos permitidos na guarda: `atividade.module.ts`, o barril, a classificação de privacidade e o processador do worker que não importa a IA.

Recomendações:
1. `tasks/prd-discursiva-e-redacao/10_task.md`, tabela "Divergências resolvidas": a coluna aponta "`cenarios.md` §1 (a nota da 10.0)", mas a nota está no fim da §4 (linha 146 do `cenarios.md`). Corrigir a referência. A linha 94 da §1 continua citando `execucao_agente.entrada` como o lugar da prova; vale remeter dali à nota.
2. A guarda nova não está registrada onde o projeto lista guardas e checagens: nem na tabela de `docs/guia-do-desenvolvedor.md` (cerca da linha 430, onde está a `envio-da-tentativa-unico`), nem no "Checagem:" do item 2a da regra 70. Registrar a guarda e também o `sentinela.int.test.ts`.
3. `apps/api/src/governanca/governanca.int.test.ts`, caso "discursiva-e-redacao 10.0": a asserção `geradoPorIa` com +1 por causa da redação escrita à mão fixa como esperado o comportamento que o próprio `TODO.md` pede ao Arquiteto para rever. Quando a decisão vier, esse caso precisa mudar junto; vale citar o item do `TODO.md` no comentário da asserção.
4. `apps/api/src/governanca/analista.repository.ts`, `recortesComLotes` e `lotesAprovadosDaTurma`: os dois contam o lote de `total = 0` como lote aprovado. A Tech Spec não manda tirá-lo daí, então não bloqueia. Mas o Analista passa a dizer "N lotes" incluindo redações sem diagnóstico por habilidade. Registrar no `TODO.md` para quem decidir a conta da governança.
5. `tools/guardas/discursiva-fora-da-ia.ts:169`: no pré-filtro `/iscursiva|_discursiva/u`, o segundo termo é redundante, porque `iscursiva` já casa com `_discursiva`.
6. `apps/api/src/governanca/governanca.repository.ts:91-92`: o comentário mistura três assuntos (o recorrigido, o `total = 0` e o motivo do `entrega.` escrito à mão). Separar a nota técnica sobre o Drizzle da explicação da regra.

## test-engineer · 1ª rodada · APROVADO · 2026-12-06 10:59:49 · `tasks/prd-discursiva-e-redacao/10_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Guarda, para cada pasta proibida** (`packages/core/src/ia/`, `apps/api/src/ia/`, `tutor/`, `assistente/`, `governanca/` e os processadores de IA do worker): é acusado o import da tabela (direto, com apelido, pelo barril, por namespace e por desestruturação), o import, o `import()` e a reexportação de `atividade/discursiva/`, e o SQL cru em texto e em template. Os permitidos passam com as três formas, e a pasta vizinha de um permitido é recusada. O nome da ação de auditoria em texto passa, e o `from correcao_discursiva` no mesmo arquivo falha. A guarda reprova sem lançar quando o alvo some (schema, pasta ou barril). Ela roda sobre a árvore real.
- **Sentinela de ponta a ponta:** encerrar, corrigir às cegas, aprovar, depois Tutor numa objetiva, Assistente, relatório do lote e Analista. A frase do aluno e a da devolutiva não aparecem no pedido ao modelo, nas tabelas da IA nem na auditoria, no log, no `apresentado` nem no relatório. Antes da busca, o teste confere que as duas frases estão no banco.
- **Número de uma discursiva** dado como questão ao Tutor: 404 igual ao do número inexistente, sem gravar mensagem, sinal nem job. A última objetiva da mesma atividade passa.
- **Memória e entrada do turno** com a redação aprovada: sem o lote de `total = 0` e sem "total 0", e o lote da objetiva entra.
- **Histórico do destaque:** a redação fica fora e o lote da objetiva aparece.
- **Governança:** a redação aprovada não conta como gerada pela IA, e o lote misto conta. Mais o `fazSozinha` da correção.
- **Arquivo do titular:**
  - Aluno e coordenação recebem o texto, a versão aprovada com nível e devolutiva e a pendente só como "em validação", sem conteúdo, sem `corrigida_por` e sem `validacao_id`.
  - O professor recebe só o ato.
  - A versão substituída vem dos casos da 1.0.
- **Isolamento:** a tarefa não cria endpoint; os testes de isolamento já existentes cobrem a governança, o Tutor e o titular.
- **Concorrência:** não se aplica, porque as mudanças são só de leitura.

**Cobertos:**
- Cada linha da tabela "Testes que provam a regra" tem o caso citado pelo nome:
  - `tools/guardas/discursiva-fora-da-ia.test.ts`
  - `apps/api/src/atividade/discursiva/sentinela.int.test.ts`
  - `apps/api/src/tutor/tutor.int.test.ts` (três casos novos)
  - `apps/api/src/tutor/turno.command.test.ts`
  - `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts`
  - `apps/api/src/governanca/governanca.int.test.ts`
  - `packages/shared/src/governanca/governanca.test.ts`
  - `apps/api/test/arquivo-do-titular.int.test.ts` (dois casos novos, mais os da 1.0 para a substituída)
- Mutações: cada cláusula nova de produção tem o seu bloco:
  - `gt(correcao.total, 0)` na memória do Tutor
  - `gt` no `historicoAprovado`
  - `total = 0` e `entrega_id` na subconsulta `not exists` da governança
  - a frase nova do `fazSozinha`
- Os termos de escola e de ano dentro da subconsulta nova da governança não têm bloco. Estão em "Sem bloco" com o motivo: são mutantes equivalentes, porque `entrega_id` é UUID e já fixa o lote. O escopo deles fica com o `tenancy-guardian` e com `repositories-com-escopo`. Aceito.
- O que rodei:
  - A guarda, o `turno.command.test.ts` e o `governanca.test.ts`: 129 casos verdes.
  - O `sentinela.int.test.ts`: 6 casos verdes.
- Nenhum `.skip`, `.only` ou `any` novo. A IA é sempre o `FakeModel`, sem provedor pago.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `apps/api/src/atividade/discursiva/sentinela.int.test.ts:40`: `lerRota` não confere o status. Se uma das rotas lidas devolver 404 ou 403, a busca pela sentinela passa sem provar nada.
   - O `corpo.length > 2` da linha 148 não pega esse caso.
   - O risco é real no `/v1/analista/resumo`, porque o Analista recebeu `IA_SAIDA_INVALIDA` e talvez não haja resumo.
   - Basta exigir 200, ou o 404 esperado de forma explícita, em cada rota.
2. `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts:30`: o nome do caso promete "nem gastando vaga", mas o cenário tem só um lote objetivo e não enche o `MAXIMO_DE_LOTES_NO_HISTORICO`.
   - Ou o caso enche as vagas com lotes objetivos e põe a redação entre eles, ou o nome deixa de prometer isso.
   - O `historicoAprovado` também alimenta o cálculo dos destaques do lote (a queda brusca), e esse efeito não tem caso próprio.
3. `apps/api/src/tutor/tutor.int.test.ts:227`: a tabela da tarefa diz `?questao=4` e `?questao=1`, mas o caso usa 6 e 7 contra 5, da mista. O texto da tabela deveria seguir o caso.
4. `apps/api/test/arquivo-do-titular.int.test.ts:317`: a versão pendente é gravada por SQL, e não pela rota de reabertura da 9.0. Está declarado como divergência ("a 9.0 corre ao lado"). Vale trocar pela rota quando a 9.0 entrar, e registrar isso em `TODO.md` com dono.

## llm-integrator · 2ª rodada · APROVADO · 2026-12-06 11:31:52 · `tasks/prd-discursiva-e-redacao/10_task.md`

VEREDITO: APROVADO
Perfis usados: nenhum. A tarefa não adiciona chamada de modelo, e o diff desta rodada mexe só em testes, na guarda, em comentários e em documentos.
Custo estimado por professor/mês: R$ 0 de IA. Nenhuma chamada nova a modelo.
Prompt versionado: não se aplica (nenhum prompt novo ou alterado).
Validação de schema: não se aplica (nenhuma saída de modelo nova).
Aprovação humana no caminho: sim. A sentinela e a guarda reforçam a regra 2a (D55) e a governança. O lote de `total = 0` continua fora de "gerado pela IA" e dentro de "aprovado por pessoa".
Bloqueantes: nenhum.

Conferi cada item da ordem da rodada 1 no diff:
- **Pré-filtro da guarda** (`tools/guardas/discursiva-fora-da-ia.ts:169`): `/iscursiva/u` cobre tudo o que o filtro anterior cobria. `resposta_discursiva`, `correcao_discursiva`, `respostaDiscursiva`, `correcaoDiscursiva` e o caminho `atividade/discursiva/` contêm todos "iscursiva". Nenhum arquivo que a guarda analisava passa a escapar.
- **Status das rotas da sentinela** (`sentinela.int.test.ts`, `lerRota`): agora exige 200. Antes um 403 ou 404 passava a busca pela sentinela sem provar nada.
- **Caso do histórico do destaque** (`aprovar-com-discursiva.int.test.ts`): o teste enche as dez vagas de `MAXIMO_DE_LOTES_NO_HISTORICO` (confirmei o valor 10 em `packages/core/src/atividade/correcao-de-objetiva.ts:65`). Ele usa a rota mais nove lotes de objetiva gravados por `aplicarAtividade` e `lancarLote`, que existem em `escola-tutor.fixture.ts`. Exige 10 itens, todos com `total` 5, e o lote da rota presente. Sem o filtro de `total = 0`, a redação tomaria uma vaga e o teste quebraria, então ele prova a regra.
- **Lote de `total = 0` na escola B** (`governanca.int.test.ts`): a escola A não muda quando a B aprova uma redação, e a B conta só o que é dela. Isso cobre a subconsulta correlacionada por escola, ano e lote. O comentário diz que o `+ 1` do artefato escrito à mão é comportamento pendente de decisão, ligado ao item do `TODO.md`.
- **Comentários e referências**: o comentário do repository só foi reorganizado, sem mudança de SQL. As referências da divergência passaram para `cenarios.md §4`, e o texto da tabela e da autoconferência foi ajustado.
- **Registro da guarda e da sentinela**: entraram no item 2a da regra 70 e na tabela do guia. O item 4d ficou sem a sentinela, como informado.
- **`TODO.md`**: as recomendações sem aplicar ganharam dono e destino.

Recomendações (não bloqueiam):
- A sentinela poderia entrar também na checagem do item 4d da regra 70 (a memória do Tutor), se a 14.0 ou a retro quiser registrar a prova em execução ali.
- Os itens da tabela "Recomendações sem aplicar" que dependem de decisão do Arquiteto (artefato à mão contado como gerado por IA, lote de `total = 0` no Analista e na lista da governança, `docs/agentes.md:151`) seguem em aberto. Resolva-os antes de a 14.0 ou o dossiê (D61) exibirem esses números.

Arquivos principais: `tools/guardas/discursiva-fora-da-ia.ts`, `apps/api/src/atividade/discursiva/sentinela.int.test.ts`, `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts`, `apps/api/src/governanca/governanca.int.test.ts`.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-06 11:31:57 · `tasks/prd-discursiva-e-redacao/10_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei o diff `.processo/ordens/10_task-r2.diff` (entre 2c9bc234 e 78e9e98b) e o que ele toca. Os arquivos que a ordem alterou (a sentinela, a guarda e o `discursiva.fixture.ts`) estão iguais na árvore de trabalho e na árvore da rodada.

**Campos pessoais tocados:** nenhum novo. O diff mexe em teste, comentário, documentação e no pré-filtro da guarda. Nenhuma migration, coluna ou DTO mudou.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok. Nenhuma rota nova e nenhuma consulta alterada. Em `apps/api/src/governanca/governanca.repository.ts:91-94` só os comentários foram separados, e o SQL da subconsulta é o mesmo. O caso novo em `apps/api/src/governanca/governanca.int.test.ts:197-207` mostra que a escola C não vê os números de outra escola: a outra escola aprova uma redação e os números de C seguem iguais (`toEqual(daRedacao.numeros)`), enquanto os da outra mudam em +1 e +1.

**Logs:** limpos. O diff não acrescenta log. Em `apps/api/src/atividade/discursiva/sentinela.int.test.ts:41-46`, `lerRota` agora exige 200 em cada rota lida: relatório do lote, conversa e memória do Tutor, conversa do Assistente e resumo do Analista. Com isso, a busca da sentinela deixa de passar quando a rota responde 403 ou 404, e a prova de que o texto do aluno não sai pelas rotas fica de pé (itens 9 e 12 da regra 20).

**Auditoria:** presente. Nenhuma ação nova pede auditoria.

**Envio externo:** nenhum novo. A sentinela continua conferindo, contra o `FakeModel`, que o texto da discursiva não chega ao pedido feito ao modelo.

**Seed/fixture:** sintético. Os nomes são "Aluno Sintético Dario", "Aluna Sintética da Outra Escola" e "Lista objetiva de enchimento N", e os textos são "Texto sintético da redação…". Os nove lotes extras são gravados por `lancarLote` e `aplicarAtividade` de `apps/api/test/escola-tutor.fixture.ts`, sem dado real.

**Correções exigidas na 1ª rodada:** nenhuma, porque a 1ª rodada não teve bloqueante. As recomendações 1 a 10 da ordem r1 foram aplicadas. A 10 entrou só no item 2a da regra 70 (`.claude/rules/70-conformidade-cne.md:74`) e na tabela de guardas do guia (`docs/guia-do-desenvolvedor.md:431`). O item 4d da regra 70 não recebeu a sentinela, e isso não bloqueia. O pré-filtro da guarda (`tools/guardas/discursiva-fora-da-ia.ts:169`, de `/iscursiva|_discursiva/u` para `/iscursiva/u`) acha os mesmos arquivos de antes, porque o segundo termo já estava contido no primeiro.

**Pergunta de fechamento:** o diff não muda nada aqui em relação à 1ª rodada. O arquivo do titular e `ExecucaoAgente` continuam respondendo o que o sistema guarda sobre um aluno e para onde enviou.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `tools/guardas/discursiva-fora-da-ia.ts:169` e `:103-104`, o pré-filtro (`/iscursiva/u`) e `CITA_A_TABELA` diferenciam maiúscula de minúscula. No Postgres, um nome de tabela sem aspas não diferencia, então um SQL escrito como `INSERT INTO RESPOSTA_DISCURSIVA` passa pelos dois sem ser acusado. A falha já existia antes da rodada, e a sentinela cobre esse caminho na execução. A correção é usar a flag `i` nas três expressões e acrescentar um caso com o nome da tabela em maiúsculas no `tools/guardas/discursiva-fora-da-ia.test.ts`.
2. O item 4d da regra 70 (`.claude/rules/70-conformidade-cne.md`, "Checagem:") ainda não cita `apps/api/src/atividade/discursiva/sentinela.int.test.ts`, que é a prova em execução de que o Tutor não lê o texto da discursiva.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-06 11:31:57 · `tasks/prd-discursiva-e-redacao/10_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: o diff desta rodada não abre nenhum caminho novo em produção. O único lugar novo onde se grava um lote aprovado é o enchimento de teste, `lancarLote` de `apps/api/test/escola-tutor.fixture.ts:86`. Ele grava `validacao_do_lote.confirmada_por` e `entrega.decidida_por` com a professora, na mesma transação. Os caminhos auditados na 1ª rodada não mudaram. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. A exceção do Tutor (D47) não se estende a nenhum outro agente.

Supervisão do tutor: ok. O diff não toca o Tutor em código de produção.

Autonomia declarada e visível: sim. O `fazSozinha` não mudou nesta rodada.

Bloqueantes: nenhum.

Conferência do diff (`.processo/ordens/10_task-r2.diff`):
- **Item 1, rota da sentinela.** Em `apps/api/src/atividade/discursiva/sentinela.int.test.ts:40-45`, `lerRota` agora exige 200. Uma rota que responde 403 ou 404 já não deixa a busca pela sentinela passar sem provar nada. Isso reforça a prova da D55.
- **Item 2, histórico do destaque.** Em `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts:576-593`, o caso agora enche as dez vagas com nove lotes objetivos mais o da rota.
  - Eles caem na mesma disciplina, porque `aplicarAtividade` usa `quimica` por padrão.
  - A ordem do histórico é `correcao.id desc`, e esse id é `uuidv7()`, que cresce com o tempo. A redação é a mais nova, então tomaria uma vaga se contasse.
  - Por isso a mutação de tirar o `gt(correcao.total, 0)` em `packages/core/src/atividade/correcao-de-objetiva.repository.ts:184` é pega de forma determinística: o teste espera dez lotes, todos com `total` 5, e o mais velho presente.
- **Itens 3 e 4, governança.** Em `apps/api/src/governanca/governanca.int.test.ts:191-207`:
  - O comentário agora separa o que é regra (o lote de `total = 0` fora de "gerado pela IA") do `+1` do artefato escrito à mão. Esse `+1` é comportamento a rever e cita o item do `TODO.md`.
  - O caso ganhou uma redação aprovada na escola B, e confere que os números de A ficam iguais.
- **Item 5, pré-filtro da guarda.** `tools/guardas/discursiva-fora-da-ia.ts:169` ficou só com `/iscursiva/u`, que equivale ao filtro anterior. Continua casando `_discursiva`, `Discursiva` e `atividade/discursiva/`.
- **Item 6, comentário da governança.** `apps/api/src/governanca/governanca.repository.ts:91-94` mudou só o comentário. A consulta é a mesma.
- **Item 10, onde se listam as checagens.** O item 2a da regra 70 (`.claude/rules/70-conformidade-cne.md:74`) e a tabela do `docs/guia-do-desenvolvedor.md:431` agora registram a guarda e a sentinela. O texto da linha do guia descreve a guarda corretamente, inclusive que ela também reprova quando a tabela, a pasta ou o barril somem.
- **`TODO.md`.** Os seis itens novos têm dono. Entre eles estão os dois de conformidade que eu tinha levantado (`docs/agentes.md:151`, a cargo do Arquiteto) ou acompanhado (`analista.repository.ts` contando o lote de `total = 0`).

Recomendações:
1. O item 4d da regra 70 (`.claude/rules/70-conformidade-cne.md`, "Checagem" do 4d) continua sem a sentinela. Ela prova em execução que o texto da discursiva não entra no turno do Tutor, que é a memória do D66. Vale incluí-la quando o arquivo for tocado de novo. Não bloqueia.
2. A asserção `daOutra.geradoPorIa - antesDaOutra.geradoPorIa === 1` (`apps/api/src/governanca/governanca.int.test.ts:205`) repete na escola B o comportamento a rever do artefato escrito à mão. Quando o Arquiteto decidir o item do `TODO.md`, ela muda junto. Vale que o comentário da linha 199 cubra as duas asserções.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-06 11:32:09 · `tasks/prd-discursiva-e-redacao/10_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nem migration nova neste diff. Continuam valendo `entrega`, `correcao` e `artefato`, que já tinham `escola_id` e `ano_letivo_id`, e `resposta_discursiva` e `correcao_discursiva`, sem mudança desde a 1ª rodada.

Queries verificadas:
- `apps/api/src/governanca/governanca.repository.ts:84-110` (`numeros`). Só os comentários mudaram. O `where` de fora continua preso a `escolaId` e `anoLetivoId`, que vêm do contexto (`requireEscolaId`, `anoEmCursoOuNulo`). A subconsulta do `total = 0` continua amarrada à `entrega` por escola, ano e id.
- `tools/guardas/discursiva-fora-da-ia.ts:169`. O pré-filtro passou a ser só `iscursiva`. Ele pega tudo o que a versão anterior pegava, porque `_discursiva` contém `iscursiva`, e não mexe em escopo.
- Fixtures nos testes. `aplicarAtividade` e `lancarLote` de `apps/api/test/escola-tutor.fixture.ts` gravam com o `escolaId` e o `anoLetivoId` da escola do caso.

Teste de isolamento: presente e efetivo.
- `apps/api/src/governanca/governanca.int.test.ts:197-207`. A escola B aprova uma redação e o caso confere com `toEqual` que os números da escola C não mudam. Sem o `eq(entrega.escolaId, …)` ou o `eq(artefato.escolaId, …)` em `numeros`, o artefato e o lote de B entrariam na conta de C e o caso quebraria. Ele também confere que B conta só o que é dela.
- `apps/api/src/atividade/discursiva/sentinela.int.test.ts:41-45`. O `lerRota` agora exige status 200. Uma rota que respondesse 403 ou 404 por erro de escopo deixa de passar sem provar nada.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/governanca/governanca.int.test.ts:197`: o comentário diz que o caso prova a correlação da subconsulta por escola, mas o que ele prova é o escopo do `where` de fora. Como `entrega_id` é UUID único, tirar `correcao_do_lote.escola_id = entrega.escola_id` não quebraria o caso, e também não vazaria nada. Vale ajustar o texto do comentário para dizer o que o caso prova de fato.
- Item 4d da regra 70: a sentinela não entrou na lista de checagens. A ordem da rodada 1 já registrava isso, e é assunto do `conformidade-reviewer`, não de isolamento.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-06 11:32:12 · `tasks/prd-discursiva-e-redacao/10_task.md`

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

Recomendações: nenhuma nova. A da 1ª rodada sobre o `not exists` de `GovernancaRepository.numeros` (guardar um `EXPLAIN (ANALYZE, BUFFERS)` com um ano inteiro, ou trocar por `exists ... limit 1`) está registrada em `TODO.md` e em "Recomendações sem aplicar" da tarefa, com dono (a 14.0).

O que conferi no diff desde a 1ª rodada:
- **Código de produção:** só muda comentário em `apps/api/src/governanca/governanca.repository.ts`. A consulta é a mesma.
- **Índice:** o texto novo do item 12 de `10_task.md` diz que a subconsulta usa `correcao_uma_por_aluno_no_lote (escola_id, entrega_id, aluno_id)`. Esse índice existe em `packages/core/src/db/schema/correcao.ts:62` e começa pelo escopo, como a subconsulta precisa.
- **Pré-filtro da guarda:** `/iscursiva/u` em `tools/guardas/discursiva-fora-da-ia.ts:169` pega tudo o que `_discursiva` e `Discursiva` pegavam. A cobertura não diminui.
- **Testes:**
  - O histórico do destaque agora enche as dez vagas, o que torna o teste efetivo.
  - A governança ganhou o caso com uma segunda escola.
  - A sentinela exige status 200.
  - Nenhum teste chama provedor pago.
- **Regra 70:** o item 2a passou a citar a guarda e a sentinela.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-06 11:32:25 · `tasks/prd-discursiva-e-redacao/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

O que conferi nesta rodada: o diff `.processo/ordens/10_task-r2.diff`, linha a linha, contra os itens 1 a 10 da ordem `.processo/ordens/10_task-r1.md`.

- **Item 1.** `lerRota` agora exige 200 e mostra a rota quando falha. A busca pela sentinela não passa mais sem provar nada.
- **Item 2.** O caso do histórico do destaque agora ocupa as dez vagas. Chequei se a prova se sustenta:
  - os nove lotes extras entram em `escola.quimica`, a mesma disciplina da redação e da prova de agora;
  - `correcao.id` é `uuidv7()`, então a ordem `row_number() … order by correcao.id desc` segue a ordem em que os lotes foram gravados;
  - sem o `gt(correcao.total, 0)`, a redação, que é o lote mais novo, ocuparia a primeira vaga e a objetiva mais velha (`titulo`) sairia. As duas asserções de `total = 5` e `toContainEqual` quebrariam. O caso agora prova o que o nome dele promete.
- **Itens 3 e 4.** A escola B tem um lote de `total = 0` aprovado, e os números de A ficam iguais. O comentário passa a separar o que é regra (o lote) do que é comportamento a rever (o `+1` do artefato escrito à mão) e cita o item do `TODO.md`.
- **Itens 5 e 6.** A regex do pré-filtro da guarda ficou equivalente à anterior. O comentário da governança agora tem um assunto por linha, e o SQL não mudou.
- **Itens 7, 8 e 9.**
  - A tabela da tarefa cita 6, 7 e 5, os números que o caso usa.
  - A autoconferência cita o índice que existe, `correcao_uma_por_aluno_no_lote`.
  - A divergência aponta para a §4 do `cenarios.md`, e a nota está mesmo no fim dela.
  - A linha RF17/D66 da §1 remete à nota.
- **Item 10.** A guarda e a sentinela entram no "Checagem" do item 2a da regra 70 e na tabela de guardas do guia.
- **Tabela "Sem aplicar".** Está copiada no documento. Os destinos marcados como `TODO.md` viraram seis itens, cada um com dono.

Recomendações:
- `apps/api/src/governanca/governanca.int.test.ts:108-117`: o caso novo da escola B deixa o isolamento escrito, mas não pega o defeito que testa. Se alguém remover a cláusula `escola_id` da subconsulta, o teste continua passando, porque a correlação por `entrega.id` sozinha já separa as escolas. Foi isso que a ordem pediu e o comentário não esconde. Mesmo assim, vale não contá-lo como teste de isolamento da subconsulta.
- `.claude/rules/70-conformidade-cne.md`: o item 4d ainda não lista a sentinela no "Checagem". O pedido do `conformidade-reviewer` era opcional, e a ordem não o incluiu de forma explícita. Vale registrar na próxima tarefa que tocar a regra.

## test-engineer · 2ª rodada · APROVADO · 2026-12-06 11:32:51 · `tasks/prd-discursiva-e-redacao/10_task.md`

VEREDITO: APROVADO

Cenários exigidos (os da 1ª rodada, e nesta rodada as recomendações 1 a 4 da ordem, que mexem em teste):
- A sentinela só conta como prova quando a rota de leitura respondeu.
- O lote de `total = 0` não ocupa nenhuma das dez vagas do histórico do destaque.
- Um lote de `total = 0` aprovado na escola B não mexe nos números da escola A.
- O teste diz que a asserção `geradoPorIa + 1` não é regra de produto.

Cobertos:
- **Sentinela** (`apps/api/src/atividade/discursiva/sentinela.int.test.ts:41-45`): `lerRota` agora exige 200 em cada rota e nomeia a rota que falhou. Um 403 ou 404 não deixa mais a busca passar sem provar nada. Rodei o arquivo: 6 de 6 verdes, então todas as rotas lidas, inclusive a do Analista, respondem 200 de fato.
- **Histórico do destaque** (`apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts:576-594`): o caso agora enche as dez vagas (`MAXIMO_DE_LOTES_NO_HISTORICO`).
  - São nove lotes de química gravados por `lancarLote` mais o lote da rota. A redação, criada por `/v1/artefatos/a-mao` com `disciplinaId: escola.quimica`, vem depois, e a consulta ordena por `correcao.id desc` (UUID v7).
  - Sem o `gt(correcao.total, 0)`, a redação tomaria a primeira vaga e o lote da rota, o mais antigo, sairia. Três asserções independentes pegariam isso: o `toContainEqual({ titulo, acertos: 1, total: 5 })`, o `toEqual(Array(10).fill(5))` e o regex de `"total": 0`.
  - O nome do caso agora corresponde ao que ele prova. O bloco de mutação da linha 150 ainda casa com o novo nome, porque cita o prefixo. Rodei: verde.
- **Governança e escola B** (`apps/api/src/governanca/governanca.int.test.ts:198-207`): a outra escola aprova uma redação. O teste confere com `toEqual` que os números de C não mudam, e que B conta +1 em "gerado" e +1 em "aprovado" só para si. Os dois blocos de mutação da subconsulta (`total < 0` e a retirada de `entrega_id`) continuam com motivo para ficar vermelhos. Rodei: verde.
- **Comentário da asserção `geradoPorIa + 1`** (linhas 191-193): cita o item de `TODO.md` e diz que a asserção não prova regra de produto.
- **Produção:** as duas mudanças não alteram comportamento.
  - `governanca.repository.ts` só ganhou comentário.
  - O pré-filtro da guarda passou de `/iscursiva|_discursiva/` para `/iscursiva/`. O termo retirado era redundante, porque `iscursiva` já casa com `_discursiva`. Rodei `tools/guardas/discursiva-fora-da-ia.test.ts`: 88 de 88 verdes.
  - Nenhuma cláusula nova ficou sem bloco de mutação.
- **Tabela de testes e autoconferência de `10_task.md`:** os números `?questao=6/7` contra `5` agora seguem o caso, o índice citado é o que existe, e a referência aponta para a §4 de `cenarios.md`.
- **Checagens registradas:** a guarda e a sentinela entraram na checagem do item 2a da regra 70 e na tabela do guia.
- **Recomendações sem aplicar:** foram copiadas para o documento, e as de destino `TODO.md` têm dono.
- Não há `.skip`, teste comentado nem mock da regra. Os testes de IA continuam com o `FakeModel`, sem provedor pago.

Bloqueantes: nenhum.

Recomendações:
- `governanca.int.test.ts:198-207`: o caso da escola B prova o escopo da consulta de fora de `numeros`. Ele não prova o `escola_id` da subconsulta `not exists`, porque a correlação por `entrega_id` já basta para não vazar. Isso não é defeito; só não vale ler o caso como prova desse termo.
- `aprovar-com-discursiva.int.test.ts:577-580`: o caso depende de a ordem por `correcao.id` (v7) seguir a ordem de criação. Os lotes saem em transações separadas, então hoje está seguro. Se um dia esses lotes forem gravados em lote numa transação só, vale um comentário dizendo que o caso depende da ordem dos ids.
- Regra 70, item 4d: não recebeu a sentinela. A ordem tratava isso como opcional ("poderiam"), e a omissão está declarada no prompt. Fica para a validação decidir.
