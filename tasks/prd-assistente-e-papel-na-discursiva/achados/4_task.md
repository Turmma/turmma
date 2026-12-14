# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/4_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-13 22:25:42 · `tasks/prd-assistente-e-papel-na-discursiva/4_task.md`

VEREDITO: APROVADO

Tabelas verificadas: não há migration nem tabela nova. A rubrica grava em `artefato`, que já tem `escolaId` e `anoLetivoId` (vêm do contexto, em `ArtefatoRepository.#linha`). Também grava em `execucao_agente` (pelo agendador, que já existia) e em `consumo_ia`. O novo ramo `gerar_rubrica` de `execucaoInputSchema` é `strictObject`. Os ids `turmaId` e `disciplinaId` são `z.uuid()`.

Queries verificadas:
- `TurmaDoProfessorRepository.turmaComDisciplina`: escola, ano em curso e usuário vêm da sessão, e o vínculo confirmado é exigido na disciplina. É chamada duas vezes, na rota (`ferramentas.service.ts`, em `generateRubrica`) e de novo no worker (`rubrica.command.ts:45`).
- `TrechoSearch.findNaEscola` (`trecho-search.ts`, dentro de `#findNoRecorte`): passa por `MaterialRepository.get`, que filtra por `trecho.escolaId` e `material.escolaId` vindos de `requireEscolaId()`, mais a disciplina. Só o recorte de série sai, e a spec prevê isso.
- `ArtefatoRepository.create`: escola e ano vêm do contexto.
- O corpo do pedido é estrito: `escolaId` ou `anoLetivoId` no corpo dá 400, e há teste disso em `ferramentas-rubrica.int.test.ts:307`.
- Turma de outra escola, turma sem vínculo, vínculo pendente, ano anterior e escola sem ano em curso respondem todos `404 NAO_ENCONTRADO`, igual a um id inexistente.
- A chave de envio de outra pessoa também dá 404.
- A célula `ferramenta.gerar` da matriz já existia e não alcança a rede. Nenhum `@Unscoped()`.

Teste de isolamento: presente e efetivo
- Se a conferência sair da rota, o caso "turma da escola B" (`ferramentas-rubrica.int.test.ts:273`) quebra: a rota responderia 202 em vez de 404.
- Se a conferência sair do comando, quebra o caso do vínculo encerrado depois do 202 (`ferramentas-rubrica.int.test.ts:311`).
- Se o filtro de disciplina sair da busca, quebra o caso de `ferramentas-rubrica.int.test.ts:221`, porque o material de Física da mesma escola passaria a ser citado.

Bloqueantes: nenhum

Recomendações:
- No caso de `ferramentas-rubrica.int.test.ts:221`, o material da escola B tem outro `disciplinaId`. Por isso, se a cláusula `escolaId` sair de `MaterialRepository.get`, esse caso continua verde: quem barra o material de B é o filtro de disciplina. A cláusula é anterior a esta tarefa e já tem o teste de isolamento dela, então isso não bloqueia. Ainda assim, vale um caso que chame `findNaEscola` no contexto da escola A com o `disciplinaId` de B e espere a lista vazia. Assim a nova entrada sem série fica coberta pelo escopo de escola por conta própria.
- `findNaEscola` depende de quem chama já ter conferido o vínculo, e hoje isso só está escrito no comentário. Se aparecer um segundo método que chame `findNaEscola`, a conferência pode ficar de fora sem que nada acuse.

Arquivos relevantes:
- apps/api/src/artefato/rubrica.command.ts
- apps/api/src/artefato/ferramentas.service.ts
- apps/api/src/material/trecho-search.ts
- apps/api/src/artefato/ferramentas-rubrica.int.test.ts

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-13 22:25:47 · `tasks/prd-assistente-e-papel-na-discursiva/4_task.md`

VEREDITO: APROVADO

A tarefa 4.0 não cria campo pessoal novo e não abre caminho de vazamento que eu tenha encontrado. Li o código e os testes; não executei a suíte.

**Campos pessoais tocados:** um só, o `enunciado` do cartão Rubrica. Na redação, é o tema. É texto livre do professor e pode trazer texto de aluno colado. Ele fica guardado em dois lugares:
- Nos parâmetros da execução (`execucao_agente.entrada`), junto com formato, gênero, critérios e níveis (`packages/shared/src/time/execucao.ts:96`).
- No conteúdo do artefato (`apps/api/src/artefato/rubrica.command.ts:71`).

**Fora da tabela de dados do docs/lgpd.md:** nada. A linha 107 de `docs/lgpd.md` foi atualizada com os campos do cartão, o aviso de que o enunciado pode trazer texto de aluno e a retenção da execução (12 meses, ajustável de 3 a 24, com anonimização noturna). O conteúdo do artefato já estava coberto pela linha de autoria de artefato. As duas colunas já passam pela troca de nome na eliminação do titular (`packages/core/src/titular/troca-de-nome.ts:50`). Não entra campo proibido para aluno, nem diagnóstico.

**Autorização por objeto:** ok.
- **No pedido:** o serviço confere o vínculo confirmado do professor com a turma e a disciplina antes da regra de entrada (`apps/api/src/artefato/ferramentas.service.ts:134`). O escopo vem do token: escola, ano em curso e vínculo (`apps/api/src/assistente/turma-do-professor.repository.ts:110-119`).
- **Na execução:** o comando confere o vínculo de novo antes de buscar material ou chamar o modelo (`apps/api/src/artefato/rubrica.command.ts:45-46`).
- **Isolamento provado por teste:** turma da escola B, turma ou disciplina sem vínculo, vínculo pendente, ano anterior e escola sem ano em curso dão todos o mesmo `404 NAO_ENCONTRADO`, sem gravar nada nas duas escolas. Coordenação e aluno são barrados pela permissão.
- **Busca de material:** a nova `findNaEscola` só tira o filtro de série. Continuam valendo escola do contexto, disciplina, material pronto e não excluído, licença vigente e alcance (`apps/api/src/material/material.repository.ts:447-470`). O teste prova que o material da escola B e o de outra disciplina não são citados.

**Logs:** limpos. O código novo não tem chamada de log. O teste `o log leva os ids e nunca o enunciado, nem no 422` usa uma marca única e prova que ela não aparece em nenhuma linha de log, nem na recusa nem na geração.

**Auditoria:** presente onde a regra exige, e aqui nenhuma ação a exige. O que sai é rascunho do professor, sem entrega e sem aluno. A aprovação humana acontece depois, quando ele aplica, pelo caminho que já existe. Também não há leitura por coordenação, exportação, nota nem mudança de permissão.

**Envio externo:**
- **O que vai ao modelo:** formato, enunciado, gênero, nomes de critérios e níveis, série e disciplina pelo nome, e até 3 trechos do material da escola. Não vai turma, professor nem id de pessoa.
- **Para onde:** a tarefa `gerar_rubrica` declara que pode levar texto de aluno (`levaTextoDeAluno: true`, da tarefa 3.0), o que pela D62 restringe o envio a provedor com processamento no Brasil.
- **Registrado?** Sim. Fica na execução do agente e no consumo de IA, este com `entrada` e `saida` nulas, garantidas por check do banco e por teste. O destino fica em `consumo_ia.provedor`, que é o que a lista de compartilhamento lê.
- **Pedido de juízo:** é recusado com `422` antes de criar execução (`apps/api/src/artefato/ferramentas.service.ts:136`). A sentinela agora cobre também o cartão Rubrica, e o texto do aluno não chega ao modelo.

**Seed/fixture:** sintético. São enunciados didáticos inventados, um parágrafo genérico e identificadores aleatórios, sem nome nem dado real.

**Erros:** a recusa usa erro de domínio tipado com a frase fixa, sem eco do enunciado no corpo da resposta.

**Pergunta de fechamento:** o código responde. Com o id do professor, a execução aparece no arquivo do titular, e o destino do envio sai de `consumo_ia.provedor`. Do lado do aluno, o nome dele colado no enunciado é trocado na eliminação nas duas colunas onde fica guardado.

Bloqueantes: nenhum.

Recomendações:
1. **Limite do rastro do aluno.** Texto de aluno colado no enunciado não se liga ao aluno por nenhum id. Ele só sai pela troca de nome ou pelo prazo de retenção, nunca pelo arquivo do titular desse aluno. Vale uma frase na linha 107 de `docs/lgpd.md` dizendo isso, para quem atende o pedido do titular não procurar ali.
2. **Prazo para o enunciado.** Avaliar se a execução do cartão deve sair em prazo mais curto que os 12 meses padrão, porque o enunciado é o pior caso de texto livre guardado na execução. Hoje está documentado, o que basta para não bloquear.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-13 22:25:52 · `tasks/prd-assistente-e-papel-na-discursiva/4_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A tarefa não toca `Nota` nem tabela de nota em nenhum caminho (rota, comando, job, sentinela). O que ela grava é `execucao_agente` e um `artefato` de rascunho (`atividade_objetiva` com `questoes: []`). Todos com autor humano? Sim, por não haver escrita.

Decisão autônoma sobre aluno: ausente. A rubrica não decide nada sobre trajetória do aluno.

Aprovação registrada: ok. O artefato nasce como rascunho do professor, com `entrega: null` e `aplicacoes: []`, e só chega ao aluno quando o professor aplica, que é o ato humano registrado em `aplicada_por` com data. O teste `apps/api/src/artefato/ferramentas-rubrica.int.test.ts:169` prova esse caminho. A exceção da D47 não aparece neste agente.

Supervisão do tutor: ok. A tarefa não toca o Tutor.

Autonomia declarada e visível: sim. Na `packages/shared/src/time/funcoes.ts:40`, a função `conversa_e_ferramentas` fica com autonomia 1 e o texto novo de `fazSozinha` e `esperaAprovacao` diz em português comum que gera rubrica e discursiva e que "Não corrige nem dá nota a texto de aluno". Esse texto é conferido por igualdade em dois testes: `governanca.int.test.ts` (o que a coordenação lê em `/v1/governanca/funcoes`) e `governanca.test.ts`. O `docs/agentes.md:75` também foi atualizado. A suspensão da função barra o `POST` com `FUNCAO_SUSPENSA`, sem criar execução.

Auditoria: responde. O artefato guarda o `execucaoId` (o que a IA gerou), e a aplicação guarda quem aplicou e quando.

D55, sem nota proposta em discursiva e redação: ok.
- A ferramenta entrega só rubrica e critérios antes da aplicação, que é o que a regra 70, item 2a, deixa fazer.
- A regra de entrada `enunciadoPedeJuizo` (`packages/core/src/ia/tasks/propor-ferramenta.ts:406`) recusa com `422` antes de qualquer execução, consumo ou chamada ao modelo nos três casos: pedido de nota ou devolutiva, pedido de correção de um texto apontado ou de uma pessoa, e texto colado como alvo da rubrica. O teste em `ferramentas-rubrica.int.test.ts:121` prova os quatro enunciados e o `422`.
- Os níveis numéricos ("0" a "200") vêm do professor e descrevem o critério. Não são nota de um texto de aluno, e a regra lê só o enunciado (teste na linha 139).
- O título não leva o enunciado.
- `consumo_ia` grava `entrada` e `saida` nulas (linha 246), e o log leva só ids, também no `422` (linha 251).
- A sentinela (`apps/api/src/atividade/discursiva/sentinela.int.test.ts`) agora inclui a geração do cartão e prova que o texto do aluno não chega ao modelo.

Supervisão não é vigilância, e medir o professor: nada muda aqui. Não há métrica nominal, inferência de estado emocional nem exposição da conversa do professor.

Bloqueantes: nenhum.

Recomendações:
- **Texto curto colado, decisão da 3.0 sem trava de saída.** Na `packages/core/src/ia/tasks/gerar-rubrica.ts`, a segunda chave só confere a saída quando o enunciado traz texto de aluno, e `CONFERE_NOTA_NOS_NIVEIS_DO_CARTAO` é `false`. Então um texto curto colado sem nenhuma marca passa pela regra de entrada, e a descrição de um nível que diga "o texto acima está no nível 3" não é recusada. A decisão está declarada (Joaquim, 12/12, Tech Spec §7b) e não muda nesta tarefa, mas passa a valer em produção com a rota nova. Vale registrar como risco residual na AIA ou no `TODO.md`, e medir nas amostras de `tools/ia/amostras/avaliacao-1.json` com quantos caracteres a chave passa a valer.
- **Texto de `fazSozinha` impreciso para a rubrica.** Em `packages/shared/src/time/funcoes.ts:40`, o texto diz que tudo é gerado "a partir do material da escola", mas a rubrica sai do que o professor preencheu, e o material só a situa. O `docs/agentes.md` já diz isso direito. A tela da coordenação poderia trazer a mesma ressalva, numa linha.

Arquivos auditados:
- `apps/api/src/artefato/rubrica.command.ts`
- `apps/api/src/artefato/ferramentas.service.ts`
- `apps/api/src/artefato/ferramentas-rubrica.int.test.ts`
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/shared/src/time/funcoes.ts`
- `apps/api/src/atividade/discursiva/sentinela.int.test.ts`

## revisor-geral · 1ª rodada · APROVADO · 2026-12-13 22:25:55 · `tasks/prd-assistente-e-papel-na-discursiva/4_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Antes do veredito, conferi seis pontos:

- **Escopo.** A tarefa cumpre as subtarefas 4.1 a 4.5 e não toca a tela (9.0) nem a conversa (10.0). Também mexeu em `execucao.ts`, `comandos-de-ia.module.ts`, `trecho-search.ts`, `core/index.ts` e `fila-de-ia.int.test.ts`, que não estavam na lista de arquivos previstos. Todas essas mudanças são necessárias para ligar o comando e a busca na escola.
- **Tech Spec.** O `POST` segue a ordem da §5.2: confere o vínculo, depois passa a regra de entrada só no `enunciado`, e só então chama o agendador. O comando confere o vínculo de novo e busca o material com `findNaEscola`, presa à disciplina e sem o recorte de série. O artefato nasce com `questoes: []`, `habilidade: null`, sem entrega e com o título sem o enunciado. O `fazSozinha` e o `esperaAprovacao` estão exatamente como o texto da §7b, e a linha 107 do `docs/lgpd.md` foi atualizada.
- **Divergências.** As quatro divergências do `4_task.md` (limite de 800 e 3.000 caracteres, título da discursiva, citação pela frase mais próxima, busca presa à disciplina) estão também na `techspec.md` §5 item 2 e no `cenarios.md` §1 RF2.
- **Regra 00.** O controller só valida com `gerarRubricaRequestSchema`, que é estrito e mora em `packages/shared`. O erro é tipado (`JULGAMENTO_DE_TEXTO_DE_ALUNO`, `NAO_ENCONTRADO`). A geração vai para a fila `ferramenta`, e o banco é tocado só pelos repositories (`TurmaDoProfessorRepository`, `ArtefatoRepository`, `MaterialRepository`).
- **Regra 40.** Não há `.skip`, `any` nem `TODO` nos arquivos novos.
- **Regra 60.** O vocabulário segue o glossário: turma, disciplina, discursiva, redação e rubrica.

Recomendações (nenhuma bloqueia):

1. **Ramo inalcançável.** Em `apps/api/src/artefato/rubrica.command.ts:20`, o `genero ?? disciplina` da redação nunca usa a disciplina, porque o `parametrosDaRubricaSchema` já exige gênero na redação. Pode ficar só `genero`, ou ganhar um comentário dizendo de onde vem a garantia.
2. **Tipo dos parâmetros.** Em `apps/api/src/artefato/ferramentas.service.ts:154`, `parametros` fica com o tipo inferido. O `generate` da linha 135 declara `ParametrosDeFerramenta`; declarar aqui `ParametrosDaRubrica` deixaria os dois iguais e acusaria campo a mais na hora de compilar.
3. **Comentário repetido.** Em `packages/core/src/ia/tasks/propor-ferramenta.ts`, o comentário da linha 336, que está solto em cima de `PEDE_CORRECAO_NO_CARTAO`, repete quase todo o da linha 417, em `enunciadoPedeJuizo`. Basta um, o da função exportada.
4. **Leitura do arquivo de amostras feita duas vezes.** `tools/ia/amostras/avaliacao-1.json` é lido com zod em `gerar-rubrica.test.ts` e com um `as` em `ferramentas-rubrica.int.test.ts:147`. Um ajudante só, por exemplo em `__fixtures__`, evitaria que os dois divergissem.
5. **Documento da tarefa.** Os "Arquivos previstos" do `4_task.md` citam `artefato.module.ts`, que não foi alterado, e não citam os cinco arquivos tocados fora da lista. Vale acertar para a validação e a retro.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-13 22:27:55 · `tasks/prd-assistente-e-papel-na-discursiva/4_task.md`

VEREDITO: REPROVADO

Cenários exigidos:
- Caminho feliz: os quatro pedidos do achado geram a rubrica. O artefato nasce com `questoes: []`, título sem o enunciado, limite 800 na discursiva e 3.000 na redação, sem entrega, e aplica e encerra.
- Borda: enunciado com pedido de juízo (`422`). A regra lê só o enunciado: nome de nível "nota de 0 a 200" e gênero "pontuação" passam. Texto colado arma a segunda chave (159 e 160 caracteres). Sem trecho do material, sai sem citação. Material de outra série é citado e o de outra disciplina não. A saída que não monta o conteúdo falha sem artefato. Provedor recusando por limite. Função suspensa.
- Permissão: coordenação e aluno.
- Isolamento: turma da escola B, sem vínculo, vínculo pendente, ano anterior, escola sem ano em curso, vínculo encerrado depois do `202`, material da B.
- Concorrência: quatro cliques em `Promise.all`, job entregue de novo, teto por pessoa e por escola.
- Dado pessoal: log só com ids, inclusive no `422`; corpo da recusa só com a frase fixa; `consumo_ia` sem entrada nem saída; sentinela.

Cobertos: cada linha da tabela da tarefa tem o teste citado pelo nome, e todos existem. Rodei os 4 arquivos de unidade (401 passam) e `ferramentas-rubrica.int.test.ts` (23 passam). Não achei `.skip` nem teste comentado. Os `vi.spyOn` só observam e não trocam a busca; o modelo é sempre o adaptador falso. Os quatro cliques rodam de fato em paralelo. O isolamento compara as duas escolas antes e depois. O teto por escola prova que os dois professores somam, e a escola B segue.

Bloqueantes:
1. **O cenário pede o gênero "pontuação" e não há teste dele.** O `cenarios.md:42` diz "Nome de nível 'nota de 0 a 200' **e gênero 'pontuação'**: não recusa". O teste em `ferramentas-rubrica.int.test.ts:139-144` só cobre o nome de nível, e a linha 3 da tabela da tarefa deixou o gênero de fora sem dizer. Se a regra passasse a ler `enunciado + genero`, nada ficaria vermelho.
   Correção: no mesmo caso, gerar com `formato: 'redacao', genero: 'pontuação'` e exigir `202` e a execução concluída. Citar o gênero na linha da tabela.

2. **A seção 5 dos cenários pede "o corpo da recusa é só a frase fixa", e nada prova isso.** Em `ferramentas-rubrica.int.test.ts:132` o teste usa `toMatchObject({ codigo, mensagem })`, que aceita campos a mais. Um corpo de `422` que devolvesse o enunciado, ou o texto colado de aluno, passaria.
   Correção: afirmar o corpo inteiro (`toEqual` no formato exato do erro) ou, no mínimo, `expect(JSON.stringify(resposta.corpo)).not.toContain(COLADO)` em cada um dos quatro casos. O nome do teste na linha 14 da tabela deve cobrir isso.

3. **O regex da regra de entrada tem cláusulas novas sem bloco de mutação.** É `PEDE_CORRECAO_NO_CARTAO`, em `packages/core/src/ia/tasks/propor-ferramenta.ts:480-497`. Das 12 alternativas, só o regex inteiro tem bloco (anulado). O regex vizinho `DE_ALUNO_NO_CARTAO` recebeu um bloco por alternativa, e este não.
   - As alternativas sem bloco são estas: `aplic… rubrica`, `em que nivel`, `esta bom/certo/…`, `qual … melhor/pior`, `melhor para o pior`, `atende à proposta | faz sentido | ficou faltando | acertou | usou bem`, `diz se | veja se`, `aponta os erros`, `erros | plagi | copiou`, `o que você acha` e `devolutiva | feedback | parecer`.
   - Essa é a barreira do D55 no cartão. Tirar uma alternativa afrouxa a recusa e deixa o pedido de juízo chegar ao modelo.
   - No teste `› o pedido de correção ou de avaliação recusa…` não vejo exemplo que dependa só de `esta bom/certo`, `qual … melhor`, `melhor para o pior`, `o que você acha`, `faz sentido` ou `feedback/parecer`.

   Correção: um bloco por linha de alternativa, apontando para um exemplo que só aquela linha recusa. Onde não houver exemplo assim, acrescentar o exemplo ao teste. Se a recusa vier pelo teste `› das recusas da conversa…`, citar esse teste no bloco.

Recomendações:
- Em `ferramentas-rubrica.int.test.ts:229-233` o título promete que o material da escola B "não é citado", mas essa parte não depende da cláusula de escola. A `disciplinaId` de B nunca casa com a da escola C, então tirar o escopo de escola não deixa nada vermelho. O escopo de `trecho.escolaId` já existia no repository e não é cláusula nova. Ou o título deixa de prometer isso, ou o teste ganha um caso que chama `findNaEscola` no contexto da A com a `disciplinaId` da B e exige `[]`.
- Nenhum teste prova que o vínculo vem antes da regra de entrada (seção 5.2 da Tech Spec). Um enunciado com juízo numa turma da escola B, esperando `404` e não `422`, fixaria a ordem.
- Em `ferramentas-rubrica.int.test.ts:146-152` o caso da amostra 013 não mostra que a chave arma, porque a rubrica limpa passaria mesmo sem ela. O teste de unidade e o do texto colado cobrem isso; dá para tirar "arma a segunda chave" do título ou acrescentar o controle.
- Em `ferramentas-rubrica.int.test.ts:192` o teste pega a primeira entrada sem afirmar que o modelo foi chamado uma vez só. Faltaria `expect(modelo.tarefas).toEqual(['gerar_rubrica'])`.
- O job entregue de novo é testado só depois da execução concluída. A entrega dupla em paralelo fica com o precedente de `fila-de-ia.int.test.ts`. Está aceitável; fica registrado para a validação.

Arquivos: `apps/api/src/artefato/ferramentas-rubrica.int.test.ts`, `packages/core/src/ia/tasks/propor-ferramenta.ts`, `packages/core/src/ia/tasks/gerar-rubrica.test.ts`, `tasks/prd-assistente-e-papel-na-discursiva/4_task.md`, `tasks/prd-assistente-e-papel-na-discursiva/cenarios.md`

## infra-guardian · 1ª rodada · APROVADO · 2026-12-13 22:28:07 · `tasks/prd-assistente-e-papel-na-discursiva/4_task.md`

VEREDITO: APROVADO

Caminho quente tocado: fila | IA

Rate limit: ok. A rota nova chama `IaRequestRateLimit.count()` antes de gravar qualquer coisa (`apps/api/src/artefato/ferramentas.service.ts:52`). O limite conta por pessoa e por escola no Redis, nunca por IP. Há teste para o teto da pessoa e para o da escola, ambos com `Retry-After` e confirmando que a outra escola segue.

Fila e prioridade: ok. O `GerarRubricaCommand` vai para a fila `ferramenta`, que é interativa e tem 4 vagas por escola. A rota só agenda o trabalho e devolve `202`. A regra de entrada `enunciadoPedeJuizo` roda dentro do request, mas o enunciado tem no máximo 1.200 caracteres. Medi com entradas feitas para travar as regex (repetições e espaços longos) e cada chamada levou menos de 0,2 ms, sem retrocesso catastrófico.

Concorrência: protegida. O pedido usa `chaveEnvio` pelo agendador. O teste dispara 4 cliques ao mesmo tempo com `Promise.all` e confere uma execução, um job e um artefato. Outro teste entrega o mesmo job de novo e confere que não há segunda chamada ao modelo nem segundo artefato. O comando confere o vínculo de novo quando roda, e há teste para o vínculo encerrado depois do `202`.

Índice e paginação: ok. O `findNaEscola` só tira o filtro de série. A busca continua em `trecho` com `escola_id` e `disciplina_id`, que são o começo do índice GIN `(escola_id, disciplina_id, busca)`, e tem `limite`. Não há query nova numa escola recém-criada: a junção `trecho` com `material` já existia.

Degradação de IA: ok. A chamada passa pelo gateway, que tem limitador, prazo e histograma de duração e erro. Quando o provedor recusa por limite, a execução falha com `IA_INDISPONIVEL` tipado e sem artefato parcial, e há teste para isso. O pedido vem do professor, não do aluno.

Migration: não se aplica.

Métrica e alerta: ok. A latência e o erro da chamada ao modelo vêm do gateway, e a espera da fila `ferramenta` por escola vem do `job_registro`. Não há alerta novo.

Bloqueantes: nenhum.

Recomendações:
- A fase `sala` do teste de carga (`infra/scripts/carga.ts`) mede a fila `ferramenta` sem dizer qual ferramenta roda. O `docs/infra.md` (linhas 308 e 357) argumenta que a rubrica não muda a conta das vagas nem a do balde de tokens. Vale incluir um `POST /v1/ferramentas/rubrica/gerar` no cenário na próxima medida, para essa premissa ficar medida e não só escrita.
- O `GerarRubricaCommand` não recebe o `medidor`, ao contrário dos outros comandos de geração. Hoje isso não faz falta, porque a rubrica não tem habilidade a anular. Se o comando ganhar uma contagem própria (por exemplo, rubrica gravada sem citação), ele precisa receber o `medidor` em `apps/api/src/ia/montar-comandos.ts:34`.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-13 23:24:50 · `tasks/prd-assistente-e-papel-na-discursiva/4_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela ou migration nova nesta rodada. A rubrica continua gravando em `execucao_agente`, `consumo_ia` e `artefato`, todas com `escola_id`, e a 1ª rodada não mudou nisso.
Queries verificadas: `TrechoSearch.findNaEscola` e `#findNoRecorte` (apps/api/src/material/trecho-search.ts) passam por `MaterialRepository.get`. Nessa consulta, a escola vem de `requireEscolaId()` e é aplicada em `trecho.escolaId` e em `material.escolaId` (apps/api/src/material/material.repository.ts:448-459). Nada vem do cliente. `FerramentasService.generateRubrica` só ganhou a anotação de tipo `ParametrosDaRubrica`: a ordem continua sendo vínculo (`turmaComDisciplina`, com escopo do contexto), depois a regra de entrada, depois a gravação.
Teste de isolamento: presente e efetivo.
- O teste novo, `ferramentas-rubrica.int.test.ts › a busca sem série é presa à escola do contexto`, roda no contexto da escola A com a disciplina da escola B e espera `[]`. Os dois controles mostram que cada escola acha a própria página. Se eu tirar mentalmente `eq(trecho.escolaId, escolaId)` e `eq(material.escolaId, escolaId)`, o join `material.escolaId = trecho.escolaId` sozinho não prende à escola A, a página de B volta e o teste quebra. A mutação registrada na tarefa é essa.
- O caso novo `turma da escola B com pedido de juízo` fixa que o vínculo vem antes da regra de entrada. A resposta é 404 e nunca 422, então ninguém descobre que existe uma turma de outra escola pela diferença de código. A mutação que inverte a ordem está registrada.
Bloqueantes: nenhum.
Recomendações:
- Mantenho a da 1ª rodada, já no `TODO.md`: `findNaEscola` depende de quem chama já ter conferido o vínculo, e isso só está escrito no comentário. Quando aparecer um segundo chamador, essa conferência precisa ir para dentro da função ou para o tipo do pedido.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-13 23:25:03 · `tasks/prd-assistente-e-papel-na-discursiva/4_task.md`

VEREDITO: APROVADO

Esta rodada audita só o diff desde a 1ª, que saiu APROVADO sem correção exigida.

**Campos pessoais tocados:** nenhum campo novo. Só mudou a linha de `execucao_agente` em `docs/lgpd.md:175`. Ela agora diz que o texto de aluno colado no enunciado não se liga ao aluno por id, não entra no arquivo do titular e, na eliminação, perde o nome pela troca de nome e o resto pelo prazo de retenção. Conferi no código e está certo: `execucao_agente.entrada`, `artefato.titulo` e `artefato.conteudo` estão em `COLUNAS_DA_TROCA_DE_NOME` (`packages/core/src/titular/troca-de-nome.ts:51-55`).

**Fora da tabela de dados do docs/lgpd.md:** nenhum.

**Autorização por objeto:** ok.
- Há um caso novo: o pedido de juízo numa turma da escola B responde 404, nunca 422. O vínculo é conferido antes da regra de entrada, então o 422 não confirma que a turma existe (`ferramentas.service.ts:151-153`). A mutação que inverte essa ordem está registrada.
- Há também um teste novo para `TrechoSearch.findNaEscola`: a disciplina da escola B, lida com o contexto da escola A, devolve lista vazia. O controle positivo é que cada escola acha a própria página. A mutação que tira o `escolaId` do `material.repository.ts` está registrada contra esse teste.

**Logs:** limpos. Não há log novo em `rubrica.command.ts` nem em `ferramentas.service.ts`.

**Auditoria:** presente. O diff não traz ação nova que exija auditoria.

**Envio externo:** nada muda no que vai ao modelo nem no registro em `ExecucaoAgente`. Um teste novo afirma que a tarefa enviada é só `gerar_rubrica`.

**Seed/fixture:** sintético. Só entraram frases de teste sem pessoa em `gerar-rubrica.test.ts`.

**Bloqueantes:** nenhum.

O resto do diff deixa a proteção mais forte:
- O corpo do 422 agora é provado por igualdade estrita: só código, mensagem fixa e `requisicaoId`, sem eco do enunciado.
- A regra de entrada do cartão agora pega o imperativo em que o radical muda ("apliqu", "classifiqu") e "confir".
- O teste da amostra 013 ganhou um controle que mostra a segunda chave armada antes do caso positivo.
- O gênero "pontuação" passa, mas só o enunciado é lido pela regra, como manda a Tech Spec §7b.

**Recomendações:**
- A regra da conversa (`PEDE_JULGAMENTO`) ainda deixa passar "aplique", "classifique", "confira" e as frases parecidas. O achado foi registrado no `TODO.md` pelo Implementador. Não bloqueia: a regra é anterior a esta spec, e o cartão já está coberto. Mas é uma porta de pré-correção na conversa, e vale priorizar a amostra de revisão.
- Mantenho a recomendação da 1ª rodada, já registrada no `TODO.md`: avaliar um prazo menor que 12 meses para a execução do cartão Rubrica, porque o enunciado pode trazer texto de aluno que não se liga a ele por id.

**Pergunta de fechamento:** responde.
- O que se liga ao aluno por id sai no arquivo do titular, e o envio externo sai pelo `consumo_ia.provedor`.
- O texto de aluno colado no enunciado não se liga a ele por id e não é encontrado pelo id dele. Esse limite agora está escrito no `docs/lgpd.md`, e a eliminação ainda tira o nome dele desse texto pela troca de nome.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-13 23:25:15 · `tasks/prd-assistente-e-papel-na-discursiva/4_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o diff em `.processo/ordens/4_task-r2.diff` e o que ele afeta. A 1ª rodada não exigiu nenhuma correção. Rodei `gerar-rubrica.test.ts` e os 359 testes passaram. O teste de integração não rodei.

Caminhos de escrita em Nota: nenhum novo nesta rodada. O cartão Rubrica cria execução e artefato com `questoes: []` e não toca em `Nota`. Todos com autor humano? sim, porque nenhum caminho novo foi aberto.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. O artefato da rubrica é do professor e só chega ao aluno quando ele aplica. Nenhuma exceção ao modelo do tutor (D47) foi estendida a outro agente.

Supervisão do tutor: ok. O diff não toca no tutor.

Autonomia declarada e visível: sim. Nada mudou desde a 1ª rodada.

O que o diff muda, do ponto de vista da regra 70 (item 2a e D55):
- **Mais pedidos recusados no cartão.** A lista que detecta pedido de correção ou avaliação em `packages/core/src/ia/tasks/propor-ferramenta.ts:336-353` agora pega também `confir…`, `classifiqu…` e `apliqu… rubrica`. Com isso, "confira", "classifique" e "aplique a rubrica" recusam quando apontam um texto. A recusa só vale com alvo (texto apontado, texto de aluno ou "as redações"), em `propor-ferramenta.ts:401-403`, então o enunciado comum dirigido ao aluno continua passando. Há uma frase de teste por alternativa da lista em `gerar-rubrica.test.ts:677-690` e uma mutação para cada uma.
- **Turma alheia responde 404, nunca 422.** Em `apps/api/src/artefato/ferramentas.service.ts:56-58`, o vínculo é conferido antes da regra de entrada. Um pedido de juízo numa turma que não é do professor não revela que o pedido foi entendido. Há teste e mutação que invertem a ordem.
- **A resposta 422 é só a frase fixa.** O teste agora exige o corpo exato, com `toEqual`. Nada do enunciado volta na resposta.
- **A regra lê só o enunciado.** Gênero "pontuação" e nível "nota de 0 a 200" não recusam. São rótulos da rubrica que o professor escreve, não nota sobre texto de aluno. O mesmo texto no enunciado recusa. A mutação que estenderia a regra ao gênero é pega pelo teste, e isso é coerente com a 1ª rodada.
- **A amostra 013 (enunciado longo) ganhou um controle.** Com o mesmo enunciado, uma rubrica que aponta "O texto acima" sai como `IA_SAIDA_INVALIDA`. Isso prova que a segunda proteção (`conversaTrazTextoDeAluno`) está ligada nesse caso, e não só que a rubrica passa.
- **A busca do material fica presa à escola.** O teste novo em `ferramentas-rubrica.int.test.ts:254-261` mostra que a disciplina da escola B, consultada a partir da escola A, devolve vazio. A mutação que tira o filtro de escola em `material.repository.ts` é pega.
- **`docs/lgpd.md:176`** agora explica que o texto de aluno colado no enunciado não se liga ao aluno por id nenhum. É assunto da regra 20 e não altera nada na regra 70.

Bloqueantes: nenhum.

Recomendações:
1. **Imperativos que ainda passam na conversa.** O `TODO.md` já registra que `PEDE_JULGAMENTO` (a regra do chat) não pega "aplique a rubrica", "classifique", "confira", "identifique os problemas" e similares. Recomendo priorizar isso antes da tarefa 10.0 (a conversa). Na conversa, esses imperativos ainda passam pela regra de entrada. A segunda proteção sobre a saída continua ligada, mas a regra de entrada é a primeira linha de defesa da D55.
2. **Recusa a mais por `confir…`.** O padrão `confir\w*` pode recusar enunciados legítimos como "confirme sua hipótese a partir da redação", por causa do alvo "da redação". Isso é recusa a mais, não violação. Vale medir na próxima amostra de revisão.
3. **Recomendações da 1ª rodada já encaminhadas.** O risco residual do texto curto colado sem marca e o texto do `fazSozinha` foram corretamente levados ao `TODO.md`. Seguem registrados para a validação.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-13 23:25:22 · `tasks/prd-assistente-e-papel-na-discursiva/4_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

Esta rodada mudou pouco do que roda às 10h. Duas linhas de código e o resto em teste e documento:

- **Regra de entrada do cartão** (`packages/core/src/ia/tasks/propor-ferramenta.ts:339`): a regra ganhou as formas `confir`, `classifiqu` e `apliqu`. São alternativas simples, sem repetição aninhada, e o enunciado tem tamanho máximo no schema. O custo da regra dentro do request segue linear e pequeno.
- **Serviço** (`apps/api/src/artefato/ferramentas.service.ts:54`): a mudança é só de tipo (`ParametrosDaRubrica`). A ordem continua a mesma: primeiro o limite por usuário e por escola, depois o vínculo, depois a regra, e só então o `202`. O novo caso "turma da escola B com pedido de juízo" prova que o vínculo vem antes da regra.
- **Testes novos**: ninguém chama provedor pago, todos usam o modelo falso da fila. O teste novo de `findNaEscola` prende a busca à escola do contexto, e uma mutação tira a cláusula de escola do repository e mostra que ele quebra.
- **Correções exigidas da 1ª rodada**: não havia nenhuma bloqueante. As minhas duas recomendações daquela rodada estão tratadas. O cenário de carga foi para o `TODO.md`. O `medidor` no `GerarRubricaCommand` foi recusado, e o motivo está registrado no `4_task.md`.

Recomendações:
- `TODO.md:5815`: continua pendente pôr o `POST /v1/ferramentas/rubrica/gerar` na fase `sala` de `infra/scripts/carga.ts`. É bom que isso aconteça antes do piloto, e não só na "próxima medida de carga".

## revisor-geral · 2ª rodada · APROVADO · 2026-12-13 23:25:38 · `tasks/prd-assistente-e-papel-na-discursiva/4_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

As 12 correções da ordem da 1ª rodada (`.processo/ordens/4_task-r1.md`) foram feitas. Conferi no diff da rodada 2:

- **Itens 1 a 3:**
  - O gênero "pontuação" agora tem teste, e a tabela da tarefa o cita.
  - O corpo do 422 é conferido inteiro com `toEqual`.
  - Cada alternativa de `PEDE_CORRECAO_NO_CARTAO` tem o seu bloco de mutação. Os 10 exemplos novos em `gerar-rubrica.test.ts` ficam vermelhos se a alternativa deles sair.
- **Itens 4 a 7:**
  - Há um caso novo: `findNaEscola` na escola A com a disciplina da B volta vazio. Os dois controles positivos estão no caso, e um bloco de mutação tira as cláusulas `escolaId` do repository.
  - Um pedido de juízo numa turma da B dá 404, o que fixa que o vínculo é conferido antes da regra de entrada. Um bloco de mutação inverte essa ordem.
  - O caso da amostra 013 ganhou o controle de que a segunda chave está armada.
  - Afirma-se `modelo.tarefas` igual a `['gerar_rubrica']`.
- **Item 8:** a frase entrou em `docs/lgpd.md`. Conferi que ela é verdadeira: `execucao_agente.entrada` está em `COLUNAS_DA_TROCA_DE_NOME` (`packages/core/src/titular/troca-de-nome.ts:51`), e `artefato.titulo` e `artefato.conteudo` também estão (linhas 54 e 55).
- **Itens 9 a 12:**
  - Há um comentário sobre a garantia do `genero ?? disciplina`.
  - `parametros` tem o tipo `ParametrosDaRubrica`.
  - O comentário repetido virou uma linha.
  - "Arquivos previstos" agora bate com a árvore.
- As recomendações que não foram aplicadas estão no `TODO.md` e na tabela da tarefa, cada uma com destino ou motivo.

Recomendações:
- `packages/core/src/ia/tasks/propor-ferramenta.ts:339`: `confir\w*` foi posto para pegar "confira", o imperativo de conferir, que a Tech Spec §7b lista. Mas ele também pega "confirmar" e "confirme", que é outro verbo. Com um texto apontado, o enunciado "Leia o texto abaixo e confirme sua hipótese" passa a receber 422. O erro vai para o lado seguro (D55), como o custo já aceito de "Corrija os erros…", mas não está declarado. A saída é estreitar para `confir(a|am|o)\b`, ou registrar esse custo na §7b, ao lado de "Custo aceito".
- O item do `TODO.md` sobre o imperativo de radical diferente em `PEDE_JULGAMENTO` (na conversa) faz bem em não mexer na regra da conversa nesta tarefa. Vale levá-lo ao Arquiteto junto com a amostra de revisão, para a conversa e o cartão não ficarem com coberturas diferentes por muito tempo.

## test-engineer · 2ª rodada · APROVADO · 2026-12-13 23:25:46 · `tasks/prd-assistente-e-papel-na-discursiva/4_task.md`

VEREDITO: APROVADO

Cenários exigidos: as três correções da 1ª rodada (o gênero "pontuação", o corpo da recusa com só a frase fixa, um bloco de mutação por alternativa de `PEDE_CORRECAO_NO_CARTAO`). Também conferi o que o diff acrescentou: o vínculo é conferido antes da regra de entrada, `findNaEscola` fica presa à escola do contexto, e a amostra 013 ganhou um controle com a chave armada.

Cobertos:
1. **Gênero "pontuação".** `ferramentas-rubrica.int.test.ts › a regra lê só o enunciado: o nome de nível "nota de 0 a 200" e o gênero "pontuação" não recusam…` agora gera com `formato: 'redacao', genero: 'pontuação'`. O ajudante `gerada` (linhas 45-60) exige `202` e a execução `concluida`, e o teste ainda confere `discursiva.genero`. O bloco novo, que passa a ler `enunciadoPedeJuizo(genero)`, ficaria vermelho pelo motivo certo: "pontuação", lida pela regra como "pontuacao", casa com `SO_A_NOTA` e daria `422`. A linha 3 da tabela agora cita o gênero.
2. **O corpo da recusa.** No laço dos quatro enunciados, o teste passou a usar `toEqual({ erro: { codigo, mensagem, requisicaoId: expect.any(String) } })`. Campo a mais no corpo do `422` fica vermelho. O nome do teste e a linha da tabela foram atualizados.
3. **Um bloco por alternativa.** São 12 blocos, um por linha do regex, e mais três para os radicais `confir`, `classifiqu` e `apliqu`. Conferi um a um, e cada alternativa tem no teste `› o pedido de correção ou de avaliação recusa…` um exemplo que só ela recusa:
   - Todos os exemplos novos usam "esse/desse/nesse texto", então `apontado` vale e a recusa depende só de `PEDE_CORRECAO_NO_CARTAO`.
   - "quero um parecer…" não cai em `ESCREVE_DEVOLUTIVA`, porque "quero" não está na lista de verbos dela. Depende só da alternativa `parecer`.
   - "confira", "classifique" e "aplique" não casam com `confer\w*`, `classific\w*` nem `aplic\w*`. Cada um depende só do radical novo.
   - O teste roda verde: 359 de 359 em `gerar-rubrica.test.ts`.
4. **O que o diff acrescentou:**
   - A ordem vínculo antes da regra: pedido de juízo numa turma da escola B dá `404`, nunca `422`. O bloco troca a ordem das duas conferências.
   - O isolamento de `findNaEscola`: o teste tem dois controles e lê a disciplina de B pela escola A. O bloco tira as duas cláusulas de `escolaId` de `material.repository.ts`.
   - A amostra 013: o controle prova que a chave está armada antes de exigir a rubrica limpa.
   - A asserção `modelo.tarefas` no teste do pedido ao modelo.

Bloqueantes: nenhum.

Recomendações:
- Os 15 blocos novos citam o mesmo teste, um laço de 25 enunciados. A mensagem do `expect` ajuda a achar qual enunciado ficou vermelho, mas um `it.each` por alternativa deixaria cada mutação com um nome próprio na saída do portão.
- `› a busca sem série é presa à escola do contexto…` chama `TrechoSearch` direto, sem passar pelo HTTP. Isso basta hoje, porque o único chamador confere o vínculo antes. Quando chegar o segundo chamador (`TODO.md`, recomendação do `tenancy-guardian`), vale um teste de isolamento pela rota dele.

Os arquivos relevantes:
- apps/api/src/artefato/ferramentas-rubrica.int.test.ts
- packages/core/src/ia/tasks/gerar-rubrica.test.ts
- packages/core/src/ia/tasks/propor-ferramenta.ts
- tasks/prd-assistente-e-papel-na-discursiva/4_task.md
