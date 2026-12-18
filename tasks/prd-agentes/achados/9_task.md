# Achados das revisões — `tasks/prd-agentes/9_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-17 21:33:40 · `tasks/prd-agentes/9_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration nesta tarefa. Nenhuma alteração em `packages/core/src/db/schema` nem em controller. As tabelas tocadas já existiam e têm `escola_id`: `execucao_agente`, `consumo_ia` e `secao_do_material`.

Queries verificadas:
- `apps/api/src/material/secoes.repository.ts:283` (`somarFalha`): o código da query não mudou, só o docblock. O escopo é `eq(secaoDoMaterial.escolaId, requireEscolaId())` mais `execucaoId`, e a escola vem do contexto do job, não de parâmetro. O caminho novo que chega a ela é `classificar-secoes.command.ts:129`, com `LIMITE_DA_EXECUCAO`, e roda na transação de quem fez a passagem a `falhou`.
- `apps/api/src/ia/consumo.repository.ts:52` (`daExecucao`): veio da 8.0 e não mudou nesta tarefa. Só confirmei que filtra pela escola do contexto. É a leitura que o gateway faz para somar o que a execução já gastou.
- `apps/api/src/ia/execucao.processor.ts:303-307`: o contador e o log usam o `escolaId` do job, e não existe leitura nova de banco.
- `infra/scripts/carga.ts`: é a ferramenta de carga nossa, que lê agregado de `execucao_agente` por código de erro. Fica fora do caminho da API.
- Nenhum endpoint novo e nenhum que passe a aceitar `escolaId` no corpo ou na query string. O `GET /v1/execucoes/:id` só ganhou um valor possível em `erro`, pelo `execucaoResponseSchema`, e a rota continua igual.
- Nenhum `@Unscoped()` novo e nenhum id novo que não seja UUID.
- Na camada de rede, nada novo. O rótulo da métrica `ia.execucao.no_limite` leva só `escola_id` e `tarefa`, sem aluno, execução ou texto.

Teste de isolamento: não se aplica a esta tarefa, e a tarefa declara isso com motivo. A 9.0 não cria query, repository, tabela nem endpoint. A única leitura nova de escopo é `daExecucao`, que vem da 8.0 e já foi auditada lá. Em `apps/api/src/material/classificacao.int.test.ts:229`, o teste prova que a seção de outra execução, ainda não rodada, não soma falha.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/material/classificacao.int.test.ts:229`: o teste separa por execução, mas não por escola. Para fechar a regra 10, item 5, também no gancho, vale incluir uma seção de outra escola que aponte para o mesmo `execucaoId`, forjada no banco, e conferir que ela fica com `falhas_seguidas` 0. A cláusula `escolaId` de `somarFalha` é anterior a esta tarefa, então isso não bloqueia.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-17 21:33:53 · `tasks/prd-agentes/9_task.md`

VEREDITO: APROVADO

Perfis usados: nenhum novo. A tarefa não adiciona chamada de modelo. O teste do pior caminho cobre as nove tarefas do catálogo (`TASK_CATALOG`) nos perfis que cada uma já declara, e nenhuma passou a usar perfil mais caro.

Custo estimado por professor/mês: não se aplica, porque não há chamada nova. A tarefa só põe teto no gasto que já existia, e esse teto é o `limiteDaExecucao` de cada tarefa, o pior caminho de 4 ou 6 passos. O teste confere que o pior caminho gasta de 90% a 100% do limite em custo, medido pelo preço-teto de cada perfil.

Prompt versionado: sim, sem alteração. Nenhum prompt foi tocado e nenhuma string de prompt entrou fora de arquivo.

Validação de schema: sim.
- `execucaoResponseSchema` passa a aceitar `LIMITE_DA_EXECUCAO`. Os testes o provam nas nove tarefas e na leitura pelas rotas.
- A saída inválida segue por `IA_SAIDA_INVALIDA`. O pior caminho a exercita de verdade, com a repetição que leva a correção.

Aprovação humana no caminho: não se aplica. A tarefa não cria saída que chegue ao aluno nem a registro oficial. O corte termina `falhou` e não produz entrega.
- O Tutor com `assunto_delicado` na última chamada conclui e grava `atencao_humana` (D36).
- O professor continua vendo a pergunta sem resposta (D8), sem o texto e sem o código.

Bloqueantes: nenhum.

Verifiquei por leitura do diff e dos testes; não rodei a suíte.
- **Regra 30, item 1:** o diff não traz import de SDK de provedor. O `grep` por SDK em `apps` e `packages` não achou nada fora dos adaptadores.
- **Regra 30, item 3:** nenhum teste chama provedor pago. A bancada usa `ScriptedAdapter`, com a subclasse `NoPior` que só muda os tokens, e a carga também usa adaptador falso.
- **Regra 30, item 4:**
  - A linha de consumo do corte guarda código, tokens, custo e provedor.
  - A sem chamada fica com 0 token, provedor nulo e `envio_externo` falso.
  - A que saiu guarda o custo dela.
  - As linhas entram na soma do mês, e o teste confere com `OrcamentoDoMesRepository`.
- **Regra 30, item 8 e limite de custo (itens 10 e 11):**
  - O corte é definitivo também no lote e não vira `IA_INDISPONIVEL`, então não há reentrada infinita.
  - O gasto da reentrega e da volta a `pendente` conta o que a primeira passada já gastou (limite 3, uma chamada na segunda passada).
  - A pergunta cortada do Tutor não consome o freio do dia nem o pacote da turma, provado no limite e no limite menos um.
- **Contador `ia.execucao.no_limite`:**
  - `execucao.processor.ts:303` soma só quando `marcarFalhou` devolveu a linha (`passou`). O teste de corrida (RF7) prova que a entrega que perdeu o `update` não soma.
  - O log leva só ids, tarefa e código (regra 20, item 9). O teste confere que o texto da pergunta do Tutor não aparece.
  - O rótulo tem só `escola_id` e `tarefa`, e a lista fechada de métricas com escola foi atualizada de propósito.
- **Classificação:** `classificar-secoes.command.ts` soma `falhas_seguidas` no corte, na mesma transação da passagem a `falhou`. O teste prova que a seção de outra execução fica em 0.
- **Carga:** `infra/scripts/carga.ts` e o k6 reprovam a fase com qualquer `LIMITE_DA_EXECUCAO` no banco ou no k6, e o corte saiu das "outras falhas".

Recomendações:
1. O `9_task.md` não traz a linha de estimativa de custo. Vale escrever "sem chamada nova; teto por execução = `limiteDaExecucao` de cada tarefa", com a tabela de passos e custo máximo por tarefa. Isso alimenta a precificação (D39).
2. A seção que atinge o teto de `falhas_seguidas` por corte fica sem classificação até alguém intervir, e o corte é falha nossa (prompt, modelo ou preço). O alerta da 10.0 precisa distinguir essa causa da saída inválida. Isso já está previsto na 10.0 e o runbook dela deve dizer o que fazer.
3. O docblock de `packages/shared/src/time/execucao.ts:150` termina com uma linha em branco antes do ` */`. É só estilo.
4. Os testes de `tutor.int.test.ts`, `analista.int.test.ts`, `orcamento-teto.int.test.ts` e `execucao-interrompida.int.test.ts` não foram alterados, e a divergência está registrada. A cobertura equivalente está no arquivo novo, então não bloqueia.

Arquivos principais:
- `apps/api/src/ia/execucao.processor.ts`
- `apps/api/src/ia/limite-da-execucao.int.test.ts`
- `apps/api/test/fila-de-ia.fixture.ts`
- `apps/api/src/material/classificar-secoes.command.ts`

## infra-guardian · 1ª rodada · APROVADO · 2026-12-17 21:33:55 · `tasks/prd-agentes/9_task.md`

VEREDITO: APROVADO
Caminho quente tocado: fila | IA | tutor
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

Recomendações:
- **A carga da `sala` não ficou registrada por inteiro.** A corrida da `sala` registrada em `tasks/prd-agentes/9_task.md`, na linha [C], não leu o `cpu.stat` das APIs, e a própria tarefa admite que ela "vale como medida, não como o registro completo". O ideal é `infra/scripts/carga.ts` amostrar o `cpu.stat` também na fase `sala`, antes de a fase derrubar os containers, para a próxima corrida dessa fase cumprir a condição 3 do runbook sem depender de leitura manual.
- **O painel 76 pode esconder o primeiro corte.** Ele soma `increase(ia_execucao_no_limite_total[1h])`, e o `increase` não conta o primeiro corte de uma série nova nem sobrevive à troca de worker. A tarefa já anotou isso no `TODO.md` para a 10.0, e o alerta da 10.0 precisa tratar os dois casos.
- **A leitura do gasto segue sem medida.** A leitura do gasto da execução (`daExecucao`, da 8.0) continua sem histograma de duração e sem contador de falha. O dono passou a ser a 10.0, mas é uma leitura a mais no banco antes da primeira chamada de cada turno do Tutor às 10h, e precisa ser medida antes de liberar o Tutor a alguma escola.

O que conferi no código:
- **Corte e contador:** a execução cortada termina `falhou` sem adiar, inclusive no lote. `ia.execucao.no_limite` só soma quando o `update` condicional devolve a linha (`apps/api/src/ia/execucao.processor.ts:293-307`). A corrida da reentrega tem teste próprio (`limite-da-execucao.int.test.ts:254`), e a entrega duplicada também (`:195`).
- **Rótulos do contador:** são só `escola_id` e `tarefa`, com a tarefa vinda da linha que o `CHECK` prende ao catálogo. O número de séries fica limitado.
- **Classificação:** o `somarFalha` usa `secao_do_material_execucao_idx (escola_id, execucao_id)` e roda na mesma transação da passagem a `falhou`. O corte é definitivo, e a seção volta pela rotina noturna até o teto de falhas seguidas.
- **O que o aluno vê:** recebe a mensagem do catálogo, sem o erro cru do provedor.
- **Testes:** usam só adaptadores roteirizados ou falsos, sem provedor pago. Os cenários `sala` e `reserva` da carga ganharam `execucoes_no_limite count==0` no k6, e o veredito passou a ler o código do corte no banco.
- **Volta do código:** sem bloco de SQL e com procedimento escrito no runbook. A regressão (o `GET` de quem pediu a execução cortada falha no código anterior) fica restrita a essa pessoa, e a volta acontece fora do horário letivo.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-17 21:34:06 · `tasks/prd-agentes/9_task.md`

```
VEREDITO: APROVADO
Campos pessoais tocados: nenhum. Não há migration, coluna nova nem campo novo em DTO. O `execucaoResponseSchema` mantém a mesma forma (só o docblock mudou), e `LIMITE_DA_EXECUCAO` já fazia parte do `ErrorCode`.
Fora da tabela de dados do docs/lgpd.md: nada.
Autorização por objeto: ok. A tarefa não cria nem muda rota. Os casos novos leem `GET /v1/execucoes/:id` e `GET /v1/tutor/uso` com quem pediu a execução e com a professora da turma, pelas guardas que já existiam.
Logs: limpos. O log novo `ia.execucao.no_limite` (apps/api/src/ia/execucao.processor.ts:306) leva só `execucaoId`, `escolaId`, `tipo` e `codigo`. Há teste que prova que o log do Tutor cortado não leva o texto da pergunta (limite-da-execucao.int.test.ts:488-490, com uma marca aleatória dentro da pergunta) e que a resposta do GET não a repete.
Auditoria: nenhuma ação desta tarefa exige auditoria pela regra 20, item 10. Não há leitura de aluno por coordenação ou rede, exportação, nota, permissão nem aprovação de saída de IA.
Envio externo: nenhum envio novo. O corte acontece antes da chamada sair: a linha de `consumo_ia` fica com `provedor` nulo e `envio_externo=false`, e há caso que prova isso. Quando alguma chamada já tinha saído, o que saiu continua registrado em `consumo_ia` e `execucao_agente`, com o mesmo rastro da 8.0. Por isso o "para onde foi enviado" do titular continua respondido pelo código.
Seed/fixture: sintético. Os textos dos testes são "não entendi a questão", "reagente limitante" e marcas `cardume<uuid>`. As escolas e pessoas vêm das fixtures da bancada, os provedores são roteirizados (`principal-do-limite`, `reserva-do-limite`) e nenhum chama provedor pago.
Bloqueantes: nenhum.
Recomendações:
- packages/shared/src/time/execucao.ts:150: há uma linha vazia sem ` * ` dentro do JSDoc, logo antes do `*/`. É só formatação.
- O rótulo `escola_id` na métrica nova e na legenda do painel 76 (`infra/grafana/paineis/fundacao.json`) segue o padrão aceito da lista fechada `METRICS_WITH_ESCOLA`: é um UUID de escola, não de pessoa. Fica registrado que o painel cruza escola e tarefa. Se a contagem da Operação na 10.0 mostrar o nome da escola, isso cabe ao painel da equipe (D76), e não ao Grafana.
```

Também conferi:
- **Métrica `ia.execucao.no_limite`:** os rótulos são só a escola e a tarefa. Não leva aluno, execução nem texto (`apps/api/src/ia/metricas-da-execucao.ts:59-62`, `packages/core/src/telemetry/metrics.ts`).
- **Contador do k6:** os rótulos são `escola` e `grupo`, nomes da carga sintética.
- **Classificação:** o `falhas_seguidas` novo fica em seção de material. É dado da escola, não de pessoa.
- **Runbook:** a seção nova orienta a não reescrever nem apagar as linhas de `execucao_agente.erro` e de `consumo_ia`. Assim o rastro do titular se mantém depois da volta.

Não gravei sondas em `/tmp/claude-1000/s/074691876399/scratchpad/privacy-guardian-r1/`. A auditoria foi só por leitura do diff e do teste novo.

## conformidade-reviewer · 1ª rodada · REPROVADO · 2026-12-17 21:34:38 · `tasks/prd-agentes/9_task.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A 9.0 não toca em `Nota` nem em `lancadaPor`. Ela mexe no processador da fila, numa métrica, na falha da classificação BNCC, na bancada de testes, na carga e no runbook. Todos com autor humano? Não se aplica (sem caminho novo).

Decisão autônoma sobre aluno: ausente. O corte só leva a execução a `falhou LIMITE_DA_EXECUCAO`. A classificação cortada soma `falhas_seguidas` na seção do material, não no aluno. O resumo do Analista cortado só devolve o código à coordenação.

Aprovação registrada: ok. Nenhuma saída de IA nova chega ao aluno. A execução cortada termina sem resultado, e a exceção da D47 não se estende a outro agente.

Supervisão do tutor: há uma lacuna na volta do código (rollback) que esta tarefa escreveu. Ver o bloqueante.

Autonomia declarada e visível: sim, inalterada. O painel novo (`fundacao.json`, id 76) mostra só escola e tarefa, sem professor nem aluno.

Bloqueantes:

1. **`docs/runbook.md:1750-1763`, seção "Voltar o código depois da agentes 9.0 (rollback)". Na volta, perguntas do Tutor ficam invisíveis ao professor, e a seção não diz isso (regra 70, item 4; D8, D47).**
   - **O que está errado:** a seção volta para o código **anterior à 8.0**. O próprio texto diz isso, e é só antes da 8.0 que o esquema recusa o código. Nesse código, a supervisão conta como "sem resposta" apenas os erros de `PASSAGEIROS` (`git show 9159dea0^:apps/api/src/tutor/supervisao.repository.ts:226`), e `LIMITE_DA_EXECUCAO` não está nessa lista. Hoje é `SEM_RESPOSTA_DO_TUTOR` que inclui esse código (`packages/shared/src/tutor/passageiros.ts`).
   - **O efeito:** com a volta, o filtro `or(notExists(#execucaoQueFalhou), #semResposta)` (`supervisao.repository.ts:273`) tira o turno cortado de `ultimasTrocas` e de `semRespostaDeHoje`. O professor deixa de ver que o aluno perguntou e ficou sem resposta. A conversa pode até já ter ido ao modelo, se o corte veio depois de alguma chamada. É uso do Tutor invisível ao professor.
   - **O texto diz o contrário em três pontos:**
     - `:1751` diz que reescrever o `erro` "apagaria … o que o professor vê como 'sem resposta'". No código antigo esse "sem resposta" já desapareceu sem reescrita nenhuma.
     - `:1759` diz "Nenhum passo antes de voltar".
     - `:1763` proíbe a única ação que manteria a pergunta visível no código antigo: reescrever o `erro` para um código de `PASSAGEIROS`.
   - **O mesmo raciocínio errado está em outros dois lugares:** `tasks/prd-agentes/techspec.md:90`, item (g), diz "o que a volta faz é um `GET` com erro interno para quem pediu", e `tasks/prd-agentes/9_task.md:115` diz "o código anterior só falha na leitura de quem pediu a cortada".
   - **Correção exigida:**
     - (a) O runbook diz, com caso que prove, que voltar para antes da 8.0 tira das telas de supervisão do professor as perguntas do Tutor cortadas no limite. O caso pode seguir o molde do `esquemaAnterior` em `execucao.test.ts`: o critério antigo, `PASSAGEIROS` sem `LIMITE_DA_EXECUCAO`, não conta a linha cortada como sem resposta.
     - (b) O runbook dá um caminho que mantém a supervisão. Pode ser voltar só até o código da 8.0, que já tem `SEM_RESPOSTA_DO_TUTOR` e aceita o código no esquema, de modo que nem o `GET` falha. Pode ser também um passo antes de voltar para o código pré-8.0, que preserve a visibilidade dos turnos `turno_do_tutor` com `LIMITE_DA_EXECUCAO`, com contagem por escola só com ids, e um "Não faça" coerente com ele.
     - (c) O item (g) do `techspec.md:90` e a linha de Divergências do `9_task.md:115` são corrigidos para não afirmar que a única consequência da volta é o `GET` de quem pediu.

Recomendações:
- Na D36, um turno cortado antes de o modelo classificar `assunto_delicado` não gera `atencao_humana`. A 9.0 prova que o pior caminho legítimo conclui e grava o sinal (`limite-da-execucao.int.test.ts:387`), e a carga deu zero cortes. Ainda assim, registrar na AIA do Tutor que o corte, defeito nosso, chega ao professor só como "sem resposta", sem o sinal de atenção humana. Hoje o rollback desfaz até isso.
- A frase de `packages/shared/src/time/execucao.ts:147` termina com uma linha vazia sem ` * ` antes do `*/`. É cosmético, mas parece corte de edição.
- Os testes cobrem bem o que é da regra 70: o turno cortado não repete o texto na resposta nem no log (`limite-da-execucao.int.test.ts:488-490`), e o professor vê `semRespostaHoje: 1` sem o texto (`:493-495`). Manter esses casos ao mexer na supervisão.

`docs/regulacao.md` não foi alterado e não precisa mudar nesta tarefa.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-17 21:34:53 · `tasks/prd-agentes/9_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido
Bloqueantes: nenhum
Recomendações:
- **Nome do auxiliar.** Em `apps/api/src/ia/limite-da-execucao.int.test.ts:118`, o auxiliar se chama `execucaoDe_`, com sublinhado no fim, e fica ao lado de `execucaoDe` (`:76`), que faz outra coisa. Um nome como `estadoDa` evita a confusão.
- **Asserção fraca.** No mesmo arquivo, em `:408`, o caso "com um passo a menos no limite" usa `noLimiteDe(...)).toBeGreaterThanOrEqual(1)`. A escola é a mesma do `it.each` anterior, onde cada tarefa conta 0, e cada tarefa roda uma vez só, então `toBe(1)` vale e também pega uma soma em dobro.
- **Linhas em branco.** No mesmo arquivo, `:285` e `:286` são duas linhas em branco seguidas.
- **Variável sombreada.** Em `apps/api/src/ia/execucao.processor.ts:292` e `:294`, há um `passou` externo e outro dentro do callback da transação. O comportamento está certo, mas a leitura fica ambígua. Renomear o interno resolve, por exemplo para `marcou`.
- **Docblock.** Em `packages/shared/src/time/execucao.ts:519` há uma linha vazia sem `*` dentro do JSDoc. O mesmo docblock fala do "esquema anterior à 8.0", e o runbook chama a seção de "depois da agentes 9.0". Vale alinhar o texto.
- **TODO.md (linha do `infra-guardian` da 8.0).** A tarefa passou o dono do histograma de duração e do contador de falha da leitura do gasto (`daExecucao`) de "a 9.1" para "a 10.0". Só que `tasks/prd-agentes/10_task.md` não menciona esse item. O Orquestrador precisa incluí-lo na 10.0 ou registrar outro dono, senão o item fica sem dono de fato.
- **Carga (9.5).** A rodada da `reserva` largou com load de 1 minuto entre 3,9 e 4,1, acima dos "~2" da condição 1 do runbook ("Quando a carga vale como registro"). A rodada da `sala` não leu o `cpu.stat`, e o documento já diz que ela "vale como medida". A explicação do documento é plausível: era o resto da rodada anterior, sem processo na CPU. Os números batem com a base de 16/11, que também foi medida com a máquina não calma. A validade como registro é decisão do `infra-guardian`, e por isso fica aqui só como recomendação.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-17 21:36:02 · `tasks/prd-agentes/9_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- O corte no lote termina `falhou LIMITE_DA_EXECUCAO` e não adia, ao contrário de `IA_INDISPONIVEL`. O job do corte não volta à fila, e a entrega duplicada não soma de novo.
- A reentrega do lote que voltou a `pendente` conta o gasto da primeira passada (limite de 3 injetado, 5xx de verdade).
- O pior caminho de cada uma das nove tarefas conclui, e com um passo a menos é cortado. O Tutor com `assunto_delicado` no pior caminho conclui e grava `atencao_humana`.
- Na execução cortada na terceira chamada, as duas linhas ficam no consumo e entram na soma do mês.
- `GET /v1/execucoes/:id` devolve o código nas quatro superfícies.
- O esquema aceita o código.
- Depois do corte, um pedido novo gera outra execução e a mesma chave devolve a cortada.
- A pergunta cortada não conta no freio nem no pacote.
- Na classificação cortada, `falhas_seguidas` soma 1 só nas seções da execução.
- Corrida RF7: duas entregas em paralelo, contador 0. O corte que vence soma 1, com escola e tarefa.
- O log do corte leva só ids, sem o texto da pergunta.
- A volta do código (rollback) recusa a linha cortada.
- O veredito da carga reprova com um corte e passa com zero.
- [C] a corrida da carga.
- Isolamento: não se aplica; o contador é filtrado por escola.

**Cobertos:** todas as linhas da tabela têm caso citado pelo nome e existem em `apps/api/src/ia/limite-da-execucao.int.test.ts`, que passou aqui com 30 de 30. Também conferi `classificacao.int.test.ts › o corte da execução`, `execucao.test.ts`, `carga.test.ts` e `metrics.test.ts`; os três de unidade passaram com 101 de 101.
- A corrida do RF7 é concorrência de verdade: a primeira entrega fica segura no modelo, a segunda entra no meio e só depois a primeira é solta.
- As mutações do documento cobrem cada termo novo de `execucao.processor.ts`, `metricas-da-execucao.ts` e `classificar-secoes.command.ts`, inclusive o `passou &&`, e o `adiavelNoLote` está preso.
- Nenhum `.skip`. Os adaptadores são roteirizados, sem provedor pago.
- O mock do gateway na classificação (`comModelo` lançando `LIMITE_DA_EXECUCAO`) não esconde a regra testada, que é o gancho do processador e do comando.

**Bloqueantes:**
1. `packages/shared/src/time/execucao.test.ts:616-619`: a linha "volta depois da 9.0: esquema anterior recusa a cortada" é provada por uma asserção que sempre passa, o que a regra 40, item 5, proíbe. O teste monta `z.enum(anteriores)` com a lista atual de `ErrorCode` sem `LIMITE_DA_EXECUCAO` e verifica que esse enum recusa `LIMITE_DA_EXECUCAO`. Isso é verdade por construção: nenhum código do produto, nem o de antes nem o de agora, entra no teste, e nada que se mude o deixa vermelho. O runbook (`docs/runbook.md`, "Voltar o código depois da agentes 9.0") cita esse caso como "o caso que a prova".

   O fato em si é verdadeiro. Conferi que `git show 9159dea0^:packages/shared/src/time/execucao.ts` tem `erro: z.enum(ErrorCode)` sem o código novo, e que `apps/api/src/ia/execucoes.service.ts:43` passa a resposta por `execucaoResponseSchema.parse`. Mas o teste não prova nada disso.

   **Correção exigida, uma das duas:**
   - (a) Trocar por um teste que possa falhar e que prove o mecanismo descrito no runbook. Num teste de integração (`ia.int.test.ts` ou o arquivo novo), gravar uma execução `falhou` com um `erro` no formato aceito pelo banco mas fora de `ErrorCode`, por exemplo `CODIGO_DE_OUTRA_VERSAO`. O `GET /v1/execucoes/:id` de quem a pediu deve responder erro interno, curto e tipado, e uma outra execução da mesma pessoa deve seguir respondendo 200. É exatamente o que o código anterior faz com a linha cortada.
   - (b) Tirar as asserções tautológicas e reclassificar a linha em "Divergências" como fato do código anterior, conferido por `git show 9159dea0^:…` e por `execucoes.service.ts:43`. O runbook deixa de dizer "o caso que a prova".

**Recomendações:**
- `limite-da-execucao.int.test.ts:408`: trocar `toBeGreaterThanOrEqual(1)` por `toBe(1)`. A escola é nova por describe e cada tarefa é cortada uma vez, então a forma atual não pegaria uma soma dobrada nesse caminho.
- `classificacao.int.test.ts` (o caso novo): a execução cortada tem uma seção só. Com duas seções na execução, o caso provaria o "+ 1 em cada seção" que a tabela promete.
- `infra/k6/justica-entre-escolas.js`: nenhum teste estático prende o novo threshold `execucoes_no_limite: ['count==0']` nas fases `sala` e `reserva`, nem o ramo `LIMITE_DA_EXECUCAO` em `fecharExecucaoDaSala`. Hoje `indisponiveis_sala` é preso em `carga.test.ts:381` e `:631`. Vale o mesmo `toContain` para o novo, porque uma corrida com zero cortes passa com ou sem o threshold.
- Linha [C] da carga: pelo próprio registro, a `reserva` largou com load de 3,9 a 4,1, acima do ~2 da condição 1 do runbook. A `sala` não leu o `cpu.stat`, o que fere a condição 3. O zero corte independe da carga da máquina, e o p95 medido sob carga só joga contra o resultado. Fica para o `infra-guardian` decidir se vale como registro.
- `packages/shared/src/time/execucao.ts:150`: linha em branco solta dentro do comentário (docblock).
- O corte da classificação pelo gateway real com o `ClassificarSecoesCommand` de verdade, sem `comModelo`, daria a prova de ponta a ponta do `falhas_seguidas`. Hoje ela está dividida entre o caso do gancho e o lote com o comando de teste.

## llm-integrator · 2ª rodada · APROVADO · 2026-12-17 22:43:11 · `tasks/prd-agentes/9_task.md`

VEREDITO: APROVADO

O diff desde a 1ª rodada não mexe em chamada de modelo, perfil, prompt, schema nem aprovação. O que mudou foi o seguinte:
- Um renome de variável no processador, sem efeito sobre o comportamento (`execucao.processor.ts:294-297`).
- Casos de teste novos.
- O runbook da volta.
- A estimativa de custo no `9_task.md`.

Perfis usados: nenhum novo. A 9.0 não chama modelo e não troca o perfil de nenhuma tarefa. O teto por execução vem do `limiteDaExecucao` que a 8.0 declarou.

Custo estimado por professor/mês: sem chamada nova, então o custo da 9.0 é zero. A tabela de teto por execução (Tutor R$ 0,23; classificação R$ 1,05; atividade R$ 3,55; Analista R$ 41,00) entrou no `9_task.md`, conforme a recomendação da rodada anterior. Ela é teto, não custo esperado. A conta por aluno e por professor continua sendo a da 8.0 e da Tech Spec §7. A carga usa o adaptador falso, sem chamada paga.

Prompt versionado: sim, inalterado.

Validação de schema: sim. O caso novo da volta (`limite-da-execucao.int.test.ts`, "a volta do código (rollback)") prova que um `erro` fora do esquema vira `ERRO_INTERNO`, curto e tipado, só para quem pediu a execução. Outra execução da mesma pessoa segue em 200.

Aprovação humana no caminho: não se aplica. A 9.0 não cria entrega de agente. Ela só corta a execução no limite. O runbook novo preserva a supervisão do professor (regra 70, item 4; D8, D47). Ele manda voltar só até o código da 8.0, para a pergunta cortada do Tutor continuar aparecendo como "sem resposta". Para voltar além da 9.0, exige a lista `volta-da-9.0` (por escola, só ids e contagens) e oferece suspender o Tutor nas escolas dela. Os dois casos do bloco de SQL estão em `volta-da-9-0.int.test.ts`. O caso de `passageiros.test.ts` mostra que o critério de antes da 8.0 não conta o corte.

Conferido nesta rodada:
- **Processador:** `execucao.processor.ts:291-300` só renomeou `passou` para `marcou` dentro da transação. O gancho `aoFalharDefinitivo` continua rodando só se `marcou` for verdadeiro. A métrica e o log do corte seguem condicionados a `passou && codigo === LIMITE_DA_EXECUCAO`. A mutação nova do `9_task.md` prende essa condição.
- **Classificação cortada:** o teste agora usa duas seções na execução cortada e checa que a seção de outra execução e as da escola B ficam com `falhas_seguidas` em 0. A prova do `+1 em cada seção` é efetiva.
- **Teste do pior caminho:** a asserção do contador passou de `toBeGreaterThanOrEqual(1)` para `toBe(1)`, o que o torna mais forte.
- **Logs e dados pessoais:** o log do corte leva só ids e código. A lista do runbook não traz texto de pergunta nem aluno.
- **Teste sem provedor pago:** todos os testes novos rodam com banco e adaptador falso.

Bloqueantes: nenhum.

Recomendações:
- A recomendação da rodada anterior segue registrada no `TODO.md`. O corte que soma `falhas_seguidas` na seção é falha nossa. O alerta e o runbook da 10.0 precisam distingui-lo da saída inválida do modelo.
- Falta uma prova da classificação cortada de ponta a ponta, com o `ClassificarSecoesCommand` de verdade e o gateway real (item do `test-engineer`, já no `TODO.md`). Hoje a prova se divide entre o gancho e o lote.
- Na tabela do `9_task.md`, a mutação "volta: bloco de SQL" aponta para o caso dos dois testes de `volta-da-9-0.int.test.ts`. O caso `sem pergunta cortada… lista vazia` não tem mutação própria. É cobertura extra, não bloqueia.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-17 22:43:18 · `tasks/prd-agentes/9_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. O diff desta rodada lê `execucao_agente` (`escola_id`, `tarefa`, `estado`, `erro`) e não muda o esquema.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok
- O caso novo de volta do código em `apps/api/src/ia/limite-da-execucao.int.test.ts:478` mostra que o erro interno atinge só a execução de quem a pediu. Outra execução da mesma pessoa continua respondendo 200.
- O caso alterado em `apps/api/src/material/classificacao.int.test.ts:173` agora também mostra que o corte não mexe nas seções de outra execução nem nas de outra escola.

Erro: o caso de volta do código confere que a resposta é `ERRO_INTERNO`, curta, e que nela não aparecem o código desconhecido, `ZodError`, a pilha ou o nome do campo (regra 20, item 11). O filtro que gera essa resposta (`packages/core/src/error/all-exceptions.filter.ts:64`) não mudou e grava no log só o resumo do erro, sem a mensagem.

Logs: limpos. A única mudança em código de produção é a troca do nome `passou` por `marcou` em `apps/api/src/ia/execucao.processor.ts:291-297`. O log do corte já tinha sido aprovado na 1ª rodada.

Auditoria: não há ação nova que exija auditoria.
- O bloco `volta-da-9.0` do `docs/runbook.md` é só de leitura, rodado pela equipe no `psql`, e devolve só `escola_id` e uma contagem. Não lê dado de aluno.
- A Saída 2 do runbook (suspender o Tutor) passa pela rota da Operação, que já grava auditoria desde a 4.0.

Envio externo: nada novo. O runbook proíbe apagar a linha de `consumo_ia` do corte, e é essa linha que guarda `envio_externo` e `provedor`. Com isso, a resposta sobre "para onde isso já foi enviado" continua inteira depois da volta.

Seed/fixture: sintético.
- `apps/api/test/volta-da-9-0.int.test.ts` cria "Escola sintética 1/2/3 da volta 9.0", com pessoas criadas pelo `SessaoFixtures` e `entrada` só com `{tarefa}`.
- O caso confere que a saída do bloco tem só as colunas `cortadas` e `escola_id` (linha 273).

Pergunta de fechamento: o código continua respondendo. Na volta, a linha cortada não é reescrita, e `execucao_agente` e `consumo_ia` ficam como estão.

Bloqueantes: nenhum.

Recomendações:
- Saída 2 do runbook (`docs/runbook.md`, "Voltar o código depois da agentes 9.0"): dizer de forma explícita que o motivo da suspensão e o registro da volta levam só o id da escola e a contagem, sem id de aluno nem texto de pergunta. Hoje isso só se deduz do que a lista contém.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-17 22:43:30 · `tasks/prd-agentes/9_task.md`

VEREDITO: APROVADO
Caminho quente tocado: fila | IA | deploy
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: compatível
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- O bloco de leitura `volta-da-9.0`, em `docs/runbook.md`, lê a `execucao_agente` sem filtro de escola e agrupa por escola. Está certo para uma rotina nossa de operação, e quem o atende é o índice parcial `execucao_agente_no_limite_idx` (`where erro = 'LIMITE_DA_EXECUCAO'`, criado na `0079`), que só tem linhas cortadas. Ele roda na volta, que acontece fora do horário letivo, e por isso não pedi `EXPLAIN`. Se um dia o bloco for executado com o Tutor em uso, ou ganhar outro filtro, vale medir antes.
- O caso `a volta do código (rollback)…`, em `apps/api/src/ia/limite-da-execucao.int.test.ts`, mostra o que o código de agora faz com um `erro` que ele não conhece: o 500 é curto, tipado e só da execução de quem pediu. Ele não executa o código anterior à 8.0. A prova é indireta, e o texto do runbook está de acordo com ela. Não bloqueia.

O que mudou desde a rodada aprovada:
- Em `apps/api/src/ia/execucao.processor.ts`, a variável `passou` virou `marcou`. É só o nome. A trava do `update` condicional continua no lugar, e o gancho `aoFalharDefinitivo` continua rodando na mesma transação, só quando a linha passou a `falhou` naquela passada. Uma mutação nova prende esse comportamento.
- O runbook passou a recomendar voltar só até a 8.0. Conferi no commit `9159dea0` o que o runbook diz sobre o código dessa versão:
  - o `ErrorCode` já tem `LIMITE_DA_EXECUCAO`;
  - o `execucaoResponseSchema` usa `z.enum(ErrorCode)`;
  - `SEM_RESPOSTA_DO_TUTOR = [...PASSAGEIROS, LIMITE_DA_EXECUCAO]`.

  Com essa volta, o professor continua vendo a pergunta cortada e nenhum `GET` falha. A volta além da 8.0 exige antes a lista de leitura (só ids e contagens) ou a suspensão do Tutor nas escolas da lista. O banco não é alterado, e reescrever o `erro` continua proibido.
- Nos testes, o k6 e o roteiro da carga agora conferem `execucoes_no_limite` com `count==0` nas duas fases, e há mutação para cada uma. O caso da classificação passou a cobrir duas seções, uma terceira de outra execução e a outra escola. Nenhum teste novo chama provedor pago: os da fila usam o gateway da bancada, e o `volta-da-9-0.int.test.ts` só usa SQL.
- Rodei os três arquivos de teste de unidade que mudaram (`passageiros.test.ts`, `execucao.test.ts` e `infra/test/carga.test.ts`): 94 casos, todos passaram. Não rodei os testes de integração.

As recomendações da rodada anterior estão no `TODO.md`, com dono.

## test-engineer · 2ª rodada · APROVADO · 2026-12-17 22:43:54 · `tasks/prd-agentes/9_task.md`

VEREDITO: APROVADO

**Cenários exigidos** (o que esta rodada muda):
- A volta do código além da 9.0, o `GET` de quem pediu a execução cortada: responde erro interno, curto e tipado, só para essa execução. Outra execução da mesma pessoa segue em 200.
- A volta além da 9.0, a supervisão do professor: no código de antes da 8.0, só os `PASSAGEIROS` contavam como "sem resposta".
- O bloco de SQL de leitura `volta-da-9.0` do runbook:
  - lista por escola só as perguntas do Tutor cortadas no limite;
  - outro código, outra tarefa e escola sem corte ficam fora;
  - as colunas são só `escola_id` e `cortadas`;
  - sem corte, a lista é vazia.
- O corte na classificação soma uma falha em cada uma das duas seções da execução, e só nelas: nem na seção de outra execução da escola, nem nas da outra escola.
- O threshold `execucoes_no_limite` do k6, nas duas fases, e o contador que o alimenta.
- O contador do corte no pior caminho com um passo a menos: exatamente 1.

**Cobertos:**
- **Correção exigida, feita pela opção (a).**
  - O caso `a volta do código (rollback)…` está em `apps/api/src/ia/limite-da-execucao.int.test.ts:478`. Ele grava `falhou` com `erro = 'CODIGO_DE_OUTRA_VERSAO'` e confere três coisas: o 500 com `ERRO_INTERNO`, a ausência do código desconhecido e da pilha no corpo, e o 200 de outra execução da mesma professora.
  - A bancada sobe com `semConsumir: true`, então o worker não sobrescreve a linha e não há corrida no `update`.
  - O bloco de mutação que tira o `execucaoResponseSchema.parse` do `execucoes.service.ts` alcança a cláusula.
  - A asserção que sempre passava saiu de `packages/shared/src/time/execucao.test.ts`, junto com o import de `z`.
  - O runbook agora cita o caso novo.
- **A supervisão na volta além da 9.0.** O caso está em `packages/shared/src/tutor/passageiros.test.ts:42`. Conferi no `git show 9159dea0` que, antes da 8.0, `supervisao.repository.ts` filtrava por `inArray(execucaoAgente.erro, [...PASSAGEIROS])`, então a premissa do caso é fato do código anterior. O bloco de mutação que põe `LIMITE_DA_EXECUCAO` em `PASSAGEIROS` alcança o caso.
- **O bloco de SQL de leitura.** O teste está em `apps/api/test/volta-da-9-0.int.test.ts`.
  - O teste roda o texto do próprio runbook e exige que o bloco apareça uma vez só.
  - Tirar `tarefa = 'turno_do_tutor'` deixa o teste vermelho: a terceira escola, com 4 cortes de outra tarefa, entraria na lista. Tirar `erro = 'LIMITE_DA_EXECUCAO'` também: a segunda escola daria 4, e não 1.
  - A lista fica restrita às escolas do caso (`escolas.includes`), então o banco de teste acumulado não interfere.
- **As três recomendações da 1ª rodada foram aplicadas.**
  - O contador do pior caminho virou `toBe(1)` (`limite-da-execucao.int.test.ts:407`).
  - A execução cortada na classificação leva duas seções, e o caso ganhou a outra escola (`classificacao.int.test.ts:614`).
  - `carga.test.ts` ganhou os quatro `toContain` do threshold e do contador do k6, cada um com o seu bloco de mutação.
- **A troca de `passou` por `marcou` no processador** tem bloco (`if (marcou)` removido) contra o caso já existente da corrida, com duas entregas em paralelo.
- **A tabela de testes da 9.0.** As duas linhas novas citam os casos pelo nome, e cada item separado por ponto e vírgula tem o seu caso.
- **Rodei agora, todos verdes:**
  - `limite-da-execucao.int.test.ts` inteiro, 31 casos;
  - `volta-da-9-0.int.test.ts`, `passageiros.test.ts`, `execucao.test.ts` e `carga.test.ts`, 96 casos;
  - o caso `LIMITE_DA_EXECUCAO` de `classificacao.int.test.ts`.
- Não há `.skip` nem teste comentado. Nenhum teste chama provedor pago: o gateway é o falso da bancada, ou o modelo é escolhido pelo próprio caso.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `packages/shared/src/tutor/passageiros.test.ts:42`: na prática, o caso novo repete a asserção da linha 39 (`PASSAGEIROS` não contém `LIMITE_DA_EXECUCAO`). Ele não toca código anterior, e o que o liga ao código antes da 8.0 é a premissa `contaNoCodigoAnterior = PASSAGEIROS.includes`. Vale citar no comentário do caso o commit `9159dea0` (o `inArray(…, [...PASSAGEIROS])` de antes) como a fonte dessa premissa.
2. `apps/api/src/ia/limite-da-execucao.int.test.ts:488`: o trecho `erro:` da regex nunca casa com o JSON, que serializa `"erro":`. Se a intenção é barrar a mensagem do Zod com o caminho do campo, use algo como `/Invalid|invalid_value|path/`. Se não, tire o trecho.
3. `apps/api/test/volta-da-9-0.int.test.ts:276`: o segundo caso depende das linhas que o primeiro gravou. Rodado sozinho (`-t`), ele passa sem provar nada, porque a lista já é vazia. Vale semear no próprio caso uma linha `LIMITE_DA_EXECUCAO` antes do `update`.
4. No mesmo arquivo, a cláusula `estado = 'falhou'` do bloco de SQL não tem caso que a prenda: uma linha `pendente` com `erro = 'LIMITE_DA_EXECUCAO'` não existe na prática. É só um registro; não precisa de mudança.

## revisor-geral · 2ª rodada · REPROVADO · 2026-12-17 22:44:10 · `tasks/prd-agentes/9_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em `techspec.md` §5, "Ao implementar a 9.0", (g), e no runbook que ela cita. A volta além da 9.0 "só passa com a lista vazia, ou com o Tutor suspenso nas escolas dela", mas a suspensão que o runbook manda usar não vale no código para o qual se volta.
Portão local: carimbo válido

**Bloqueantes**

- **`docs/runbook.md`, "Saída 2", logo abaixo do bloco `volta-da-9.0` (seção "Voltar o código depois da agentes 9.0").** O texto manda suspender o Tutor pela rota da Turmma, `POST /v1/operacao/escolas/:id/funcoes/tutor_com_o_aluno/suspender`. Diz também que "a suspensão da Turmma vale depois da volta ao código de antes da 8.0 (ela é da 4.0, anterior a ele)". Isso é falso pelo histórico:
  - A 8.0 (`9159dea0`) foi commitada antes da 2.0 (`fa134549`), da 3.0 (`4a28d630`) e da 4.0 (`7eff9e16`). Conferido com `git merge-base --is-ancestor`: nenhuma delas é ancestral de `9159dea0^`.
  - No código de antes da 8.0 a tabela `suspensao_pela_turmma` já existe, criada na 1.0. Mas nenhum código fora de teste a lê: o `SuspensaoRepository` que a lê veio na 2.0. A rota de suspender numa escola veio na 3.0.
  - Quem segue a Saída 2 suspende pela Turmma, volta o código e o Tutor reabre nas escolas da lista. São justamente as escolas onde o professor deixou de ver as perguntas cortadas: abre-se uso novo do Tutor sem supervisão do que já sumiu (regra 70, item 4; D8, D47).
  - A Saída 2 contradiz a própria seção da 4.0 no mesmo runbook ("A suspensão da Turmma deixa de valer") e a linha "Migration e volta" do §7c da Tech Spec.

  **Correção exigida:**
  - Trocar a Saída 2 pelo caminho que o código de antes da 8.0 lê: a coordenação de cada escola da lista suspende o Tutor na Governança (`suspensao_de_funcao`, lida por `suspensoes-da-escola.repository.ts` já em `9159dea0^`). O aviso vai pela seção "Como avisar as escolas", como na seção da 4.0. "O professor delas é avisado, por quem opera" sai: a Turmma não fala com o professor direto.
  - Remover a frase "A suspensão da Turmma vale depois da volta…" e ajustar a linha do roll-forward ("O Tutor suspenso na Saída 2 se retoma pelas rotas").
  - Na mesma tarefa, refletir a correção na `techspec.md` §5 (g) e na linha de divergência da `9_task.md` que cita "a saída de suspender o Tutor nas escolas da lista".

**Recomendações**

- **`tasks/prd-agentes/9_task.md:31`:** a subtarefa 9.4 ainda diz "o esquema antigo recusa o código; com o caso que o prova". Esse caso foi removido, e a volta agora tem dois tamanhos e um bloco de leitura. O texto deveria acompanhar a divergência.
- **`techspec.md` §7c, linha "Migration e volta":** continua descrevendo só o "esquema antigo recusa". Vale citar ali os dois tamanhos e o bloco `volta-da-9.0`, já que a divergência aponta para essa linha como "a que o runbook cumpre".
- **`packages/shared/src/tutor/passageiros.test.ts`, o caso "a volta do código para antes da 8.0…":** define o critério antigo como `PASSAGEIROS.includes` dentro do próprio teste. Com isso repete a asserção `PASSAGEIROS` não contém `LIMITE_DA_EXECUCAO`, que já existe algumas linhas acima, e só prova a si mesmo. É o mesmo defeito que a divergência atribui ao caso do enum removido. A cobertura é do `test-engineer`; fica como registro.
- **`apps/api/test/volta-da-9-0.int.test.ts:276`:** o segundo caso depende do estado que o primeiro deixa. Passa sozinho só porque a lista vazia também é vazia sem semeadura. Ele semear o próprio corte antes do `update` deixaria o caso efetivo isolado.

As correções da rodada anterior (`estadoDa`, `toBe(1)`, a linha em branco, `marcou` no lugar de `passou`, o docblock de `execucao.ts`) foram feitas.

## conformidade-reviewer · 2ª rodada · REPROVADO · 2026-12-17 22:44:32 · `tasks/prd-agentes/9_task.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff mexe no processador da fila, na classificação, no runbook, nos testes e nos documentos da tarefa, e nenhum desses arquivos grava em `Nota`. Todos com autor humano? sim (como na 1ª rodada).

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. A exceção da D47 continua só no Tutor.

Supervisão do tutor: lacuna na Saída 2 da volta além da 9.0, no `docs/runbook.md`. Detalhe abaixo.

Autonomia declarada e visível: sim, sem mudança nesta rodada.

**Conferência das correções exigidas na 1ª rodada**

- **(a) Feita.** O runbook, item 2 de "Voltar também a 8.0", diz que a pergunta do Tutor cortada some de `semRespostaHoje` e de `ultimasTrocas`. O caso que prova está em `packages/shared/src/tutor/passageiros.test.ts`, e uma mutação o prende. Conferi no `git show 9159dea0^:apps/api/src/tutor/supervisao.repository.ts`: o código de antes da 8.0 filtra por `PASSAGEIROS`.
- **(b) Feita em parte.** A Saída 1 ("volte só até o código da 8.0") mantém a supervisão. Conferi que o 9159dea0 já usa `SEM_RESPOSTA_DO_TUTOR` e `z.enum(ErrorCode)`. O bloco de leitura `volta-da-9.0` lista por escola, só com ids e contagens, e `volta-da-9-0.int.test.ts` o prova. O "Não faça" agora está coerente. A Saída 2 é o problema, e vira o bloqueante abaixo.
- **(c) Feita.** O item (g) do techspec e a linha de Divergências do 9_task agora dizem as duas consequências: o `GET` com erro e a supervisão perdida.

**Bloqueantes**

1. **A Saída 2 aceita perguntas do Tutor que o professor não vê.**
   - Onde: `docs/runbook.md:1769-1772`. O mesmo critério está repetido em `tasks/prd-agentes/techspec.md:90`, item (g): "ou com o Tutor suspenso nas escolas dela". E em `tasks/prd-agentes/9_task.md:131`: "e a saída de suspender o Tutor nas escolas da lista".
   - O que está errado: com escola na lista, o runbook deixa a pessoa de plantão escolher entre a Saída 1 e a Saída 2. Pela Saída 2, a volta para antes da 8.0 segue em frente com as perguntas cortadas fora de "sem resposta". A suspensão só impede uso novo, e o aviso dá ao professor uma contagem por escola, sem dizer qual aluno perguntou. É exatamente a perda de supervisão que reprovou a 1ª rodada (regra 70, item 4; D8, D47), agora escrita como procedimento.
   - Por que é grave: o turno cortado antes de o modelo classificar `assunto_delicado` não gera `atencao_humana` (é a recomendação da 1ª rodada, já no `TODO.md`). Para essa pergunta, "sem resposta" é o único caminho até um humano. Com a Saída 2, uma pergunta sobre assunto pessoal delicado cortada no limite não chega a ninguém, contra a D36.
   - A justificativa também está errada. O runbook diz que a suspensão da Turmma vale no código de antes da 8.0 "(ela é da 4.0, anterior a ele)". Pelo histórico, a 8.0 (9159dea0) vem antes da 3.0 (4a28d630) e da 4.0 (7eff9e16); `git merge-base --is-ancestor 9159dea0 c0887c3f` confirma. A suspensão vale nesse código por causa da 1.0 e da 2.0: `suspensao.repository.ts` em 9159dea0^ lê `suspensao_pela_turmma`. Além disso, a seção "Voltar o código depois da agentes 4.0", que o runbook manda seguir junto, diz que no código anterior "a suspensão da Turmma deixa de valer".
   - Correção exigida, uma das duas:
     - (i) Tirar a Saída 2. Com escola na lista, a volta além da 8.0 não é procedimento de plantão: sobe para produto, e a Saída 1 fica como único caminho. Alinhar o techspec (g) e a linha do 9_task.
     - (ii) Reescrever a Saída 2 com um passo que mantenha a visibilidade antes da volta. Cada professor da turma precisa receber os turnos cortados que ele alcança (aluno e hora, sem o texto), por canal com registro, ou ficar na mesma situação por outro meio. A justificativa da suspensão passa a citar a 1.0 e a 2.0 em vez da 4.0, e a convivência com a seção da 4.0 fica dita (a lista `volta-da-f11` vai trazer essa suspensão). Com caso que prove o passo.

**Recomendações**

- O caso em `passageiros.test.ts` compara `PASSAGEIROS` com `SEM_RESPOSTA_DO_TUTOR` de hoje. É uma caracterização: não roda o `#semResposta` antigo. Serve, porque a mutação o prende. Se a 1.0 a 2.0 tiverem fixture de versão, rodar o filtro antigo de verdade valeria mais.
- O caso de rollback em `limite-da-execucao.int.test.ts` simula o enum antigo com `CODIGO_DE_OUTRA_VERSAO`. Está bom, e a mutação o prende.
- Continua pendente a recomendação da 1ª rodada: registrar na AIA do Tutor (`docs/aia/tutor.md`) que o turno cortado antes de classificar `assunto_delicado` não gera `atencao_humana`. Está no `TODO.md`. Se o bloqueante for corrigido pela opção (ii), o parágrafo novo da AIA deve citá-la.

## infra-guardian · 3ª rodada · APROVADO · 2026-12-17 23:03:19 · `tasks/prd-agentes/9_task.md`

VEREDITO: APROVADO
Caminho quente tocado: deploy (o procedimento de volta do runbook). O código de produção não mudou desde a rodada 2.
Rate limit: ok (não mudou desde a rodada 2)
Fila e prioridade: ok (não mudou)
Concorrência: protegida (não mudou)
Índice e paginação: ok. O bloco `volta-da-9.0` continua só de leitura e roda só na volta. O índice parcial `execucao_agente_no_limite_idx` o atende.
Degradação de IA: não se aplica nesta rodada
Migration: não se aplica nesta rodada (o diff não tem migration)
Métrica e alerta: ok. Nada novo no caminho quente e nenhum alerta novo.
Bloqueantes: nenhum

Recomendações:
- `docs/runbook.md:1769-1771`: a ordem "volte só até o código da 8.0" depende de existir uma imagem só com a 8.0. O próprio parágrafo seguinte admite que, se a agentes subiu num deploy só, essa imagem não existe, e aí o plantão não tem caminho e só sobe o caso ao Joaquim. Vale dizer no runbook como se obtém a imagem da 8.0 (qual tag ou commit construir), ou registrar no `TODO.md` que o deploy da agentes precisa de um ponto de volta intermediário. Isso conta muito para um operador único sem plantão.
- `apps/api/test/volta-da-9-0.int.test.ts:73-79`: o caso depende de o caso anterior ter deixado linhas na escola `um`, porque reescreve todas as linhas `LIMITE_DA_EXECUCAO` das escolas do caso. Hoje está correto: a linha nova 75 a 76 impede que a asserção da lista vazia passe sempre, e a mutação do runbook o deixa vermelho. Mesmo assim, o caso ficaria mais robusto com escolas próprias, sem herdar o estado do caso de cima.

Das correções exigidas na rodada 2 não havia nenhuma. O diff da rodada 3 tira a "Saída 2" (suspender o Tutor), põe a escalada ao Joaquim e acrescenta um caso de teste e uma mutação. Nada disso altera rate limit, fila, gateway, estado em memória, índice ou métrica.

## revisor-geral · 3ª rodada · APROVADO · 2026-12-17 23:03:21 · `tasks/prd-agentes/9_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

**As correções da rodada 2:**
- **Saída 2 de `docs/runbook.md`.** A ordem da rodada anterior era trocar a Saída 2 pela rota da Governança. O Arquiteto escolheu outro caminho em `.processo/ordens/diagnostico-9.md`: a Saída 2 sai. O motivo está escrito: a suspensão impede pergunta nova, mas não devolve ao professor a que já foi cortada (D36). Aceito, porque o caminho escolhido aperta a regra 70, item 4, em vez de afrouxá-la. O texto novo (`docs/runbook.md:1769-1771`) está como o diagnóstico manda:
  - a frase falsa "(ela é da 4.0, anterior a ele)" e a rota da Turmma saíram;
  - com escola na lista, a volta vai só até o código da 8.0, e voltar além dela sobe ao Joaquim;
  - o parágrafo novo avisa que a imagem anterior pode já ser a volta além da 8.0.
- **Volta para a versão nova e "Depois".** A volta para a versão nova (`:1780`) perdeu a frase do Tutor suspenso. O "Depois" (`:1784`) ficou como o diagnóstico manda.
- **Restos da Saída 2.** Não sobrou nada dela no runbook. A outra "Saída 2" que aparece (`:1734`) é a da seção da 4.0, que está certa.
- **`techspec.md` §5, (g), e §7c, linha "Migration e volta".** As duas foram trocadas pelo texto do diagnóstico. Não sobra "ou com o Tutor suspenso" na techspec, no `cenarios.md` nem na `tasks.md`. A única menção é a linha da recomendação do `privacy-guardian` que caiu, em `9_task.md:420`, e ela está correta.
- **`9_task.md`.**
  - A subtarefa 9.4 foi reescrita.
  - A linha de divergência traz a volta só até a 8.0 e o motivo de a saída ter saído.
  - As recomendações da rodada 2 estão registradas, cada uma com destino.
  - O bloco de mutação novo prende o filtro `erro = 'LIMITE_DA_EXECUCAO'` do bloco `volta-da-9.0`.
  - `privacy-guardian` entrou nos subagentes obrigatórios.
- **Segundo caso de `apps/api/test/volta-da-9-0.int.test.ts:73-79`.** Agora ele semeia o próprio corte e confere com `not.toEqual([])` antes do `update`, então passa também rodado sozinho. Com a mutação `erro is not null`, a linha que virou `IA_INDISPONIVEL` fica na lista e o `toEqual([])` final dá vermelho.

Recomendações:
- Em `docs/runbook.md:1769`, a frase "Com escola na lista" abre duas orações seguidas. Dá para fundir as duas numa frase só, sem mudar o sentido.

## privacy-guardian · 3ª rodada · APROVADO · 2026-12-17 23:03:25 · `tasks/prd-agentes/9_task.md`

VEREDITO: APROVADO

A 3ª rodada não tem bloqueante. Eu auditei só o diff desde a 2ª rodada (`/tmp/claude-1000/s/074691876399/scratchpad/diff-r3.patch`). A 2ª rodada não exigiu correção, então não havia correção a conferir.

Campos pessoais tocados: nenhum campo novo. O bloco de leitura `volta-da-9.0` (`docs/runbook.md:1761-1767`) seleciona só `escola_id` e `count(*)`, sem `solicitada_por` e sem `entrada`. O caso `apps/api/test/volta-da-9-0.int.test.ts:64-65` prende essas duas colunas.

Fora da tabela de dados do docs/lgpd.md: nada, porque não entrou campo novo nem migration.

Autorização por objeto: a rodada não mudou rota nem query de produção.

Logs: limpos. A rodada não mexeu em log.

Auditoria: não se aplica. A rodada tirou do runbook a "Saída 2", que era a suspensão do Tutor pela rota da Turmma, e ela já tinha auditoria própria. Sobrou só a leitura `volta-da-9.0`, que roda no psql da operação e devolve id de escola e contagem, sem dado de aluno. A regra não pede auditoria para isso.

Envio externo: nenhum.

Seed/fixture: sintético. O caso novo (`apps/api/test/volta-da-9-0.int.test.ts:74-76`) grava, com `falhou(...)`, uma linha com escola "Escola sintética 1 da volta 9.0", uma pessoa da bancada e `entrada` = `{tarefa}`. Não há texto de pergunta. Depois confere que a lista não está vazia antes de testar o caso vazio. Isso tira a asserção que sempre passava, sem trazer dado pessoal.

Bloqueantes: nenhum.

Recomendações:
- A recomendação da 2ª rodada, de que o registro da volta leve só a escola e a contagem, ficou atendida. O texto novo diz, em `docs/runbook.md:1769` e `:1784`, que a lista é "a escola e a contagem", e é só isso que sobe ao Joaquim e entra no registro. Vale manter essa frase nos registros da volta para não entrar id de aluno nem texto de pergunta. Não bloqueia.
- O resto do diff só mexe em documentos da tarefa: `TODO.md`, `9_task.md` e `techspec.md`. O novo bloco de mutação mira o SQL do runbook. Nada disso tem consequência para a regra 20.

Pergunta de fechamento: a rodada não alterou o que o sistema guarda sobre um aluno nem para onde envia. A resposta continua a mesma da 2ª rodada, que foi aprovada.

## test-engineer · 3ª rodada · APROVADO · 2026-12-17 23:03:30 · `tasks/prd-agentes/9_task.md`

VEREDITO: APROVADO

Cenários exigidos (o que mudou nesta rodada):
- O bloco de leitura `volta-da-9.0` do runbook devolve lista vazia quando não há corte nas escolas do caso, e o caso não pode passar por estar vazio desde o começo.
- O runbook sem a "Saída 2": com escola na lista, a volta vai só até a 8.0, e a volta além dela sobe ao Joaquim.
- A linha 79 da tabela de testes e o bloco de mutação novo têm de bater com o caso que existe.

Cobertos:
- **O 2º caso de `apps/api/test/volta-da-9-0.int.test.ts` (linhas 73 a 79) agora tem pré-condição de verdade.** Ele grava o próprio corte (`falhou(um, …, 'LIMITE_DA_EXECUCAO', 1)`), confere que a lista não está vazia, troca o `erro` e só então confere a lista vazia. Antes, rodado isolado, ele podia passar com a lista vazia desde o início. Agora não depende de o 1º caso rodar antes.
- **O bloco de mutação novo (9_task.md, perto da linha 392) chega à cláusula pelo motivo certo.** Com `erro is not null` no lugar de `erro = 'LIMITE_DA_EXECUCAO'`, a linha trocada para `IA_INDISPONIVEL` continua na lista. O vermelho sai em `expect(await lista()).toEqual([])`, a mesma linha do `falha:`, e também com o caso rodado isolado, só com a linha que ele mesmo gravou. A contagem passou de 33 para 34 blocos, com 0 faltando.
- **`npx vitest run apps/api/test/volta-da-9-0.int.test.ts` passou: 2 de 2.**
- **A mudança no runbook é só texto.** O bloco SQL `volta-da-9.0` (`docs/runbook.md:1761-1766`) não mudou, e o teste continua lendo o próprio runbook (`blocoDoRunbook`), então o que a pessoa de plantão copia é o que está provado. A "Saída 2" não tinha caso nem bloco de mutação. Nenhum teste, nenhuma guarda e nenhuma mutação cita o texto que saiu: a única "Saída 2" no código é a de `tools/processo/hook-revisoes.ts:49`, que fala de outra coisa.
- **A linha 79 da tabela de testes cita os dois casos de `volta-da-9-0.int.test.ts`, e os dois existem.** A linha 78 (o `GET` e o `PASSAGEIROS` de antes da 8.0) não mudou e segue com os casos e as mutações das linhas 344 e 352.
- **Nada de `.skip`, caso comentado, mock de coisa nossa ou provedor pago.** O caso roda num Postgres real, só com escolas sintéticas.

Bloqueantes: nenhum.

Recomendações:
- A cláusula `estado = 'falhou'` do bloco SQL continua sem caso que a prenda. Já está registrada na 2ª rodada, e não muda nada.
- O `update … set erro = 'IA_INDISPONIVEL'` do caso (linha 77) só simula o estado "sem corte". Vale um comentário de uma linha dizendo isso, para ninguém ler o teste como modelo do que o runbook proíbe ("**A linha cortada não se reescreve**").

Arquivos:
- apps/api/test/volta-da-9-0.int.test.ts
- docs/runbook.md
- tasks/prd-agentes/9_task.md

## llm-integrator · 3ª rodada · APROVADO · 2026-12-17 23:03:38 · `tasks/prd-agentes/9_task.md`

VEREDITO: APROVADO

Perfis usados: nenhum novo. O diff desde a 2ª rodada não toca gateway, adaptador, prompt, perfil, catálogo de tarefas nem fila.
Custo estimado por professor/mês: sem custo adicional (R$ 0). A tarefa não adiciona chamada de modelo.
Prompt versionado: não se aplica (nenhum prompt alterado)
Validação de schema: não se aplica ao diff (nenhum schema de saída alterado)
Aprovação humana no caminho: não se aplica
Bloqueantes: nenhum

**O que conferi**
- A diferença entre as duas árvores é só a do patch: `TODO.md`, o runbook, a techspec, o documento e os achados da tarefa, e três linhas em `apps/api/test/volta-da-9-0.int.test.ts`. Os dois arquivos de teste não rastreados têm o mesmo conteúdo da árvore `7ad05102`.
- O caso "lista vazia" agora grava um corte e confere que a lista não está vazia antes de zerá-la. O bloco de mutação novo (`erro is not null` no SQL do runbook) deve deixá-lo vermelho. É SQL puro e não chama modelo.
- No runbook e na techspec, o que se diz sobre o limite confere com `SEM_RESPOSTA_DO_TUTOR` e `PASSAGEIROS`. A volta só até a 8.0 mantém a pergunta cortada na supervisão do professor.
- Não rodei testes nem mutações nesta rodada. A análise é de leitura.

**Recomendações**
- `docs/runbook.md`, parágrafo "A imagem anterior pode já ser a volta além da 8.0": quando o limite corta o que não devia, o único caminho descrito é a correção. Vale dizer o que quem opera pode fazer até ela sair, como suspender o Tutor na escola afetada para não gerar pergunta cortada nova. As já cortadas continuam em "sem resposta" no código atual.

## conformidade-reviewer · 3ª rodada · APROVADO · 2026-12-17 23:03:42 · `tasks/prd-agentes/9_task.md`

**VEREDITO: APROVADO**

Esta rodada aplicou a opção (i) do diagnóstico do Arquiteto. A correção exigida foi feita nos três lugares, e procurei no restante da tarefa por algum resto da saída antiga. Não há.

- **`docs/runbook.md:1769`**: a Saída 2 saiu. Agora diz: "Com escola na lista, volte só até o código da 8.0". Voltar para antes da 8.0 deixa de ser passo de plantão e sobe ao Joaquim, levando a lista. O texto também diz por que suspender o Tutor não resolve: a suspensão impede pergunta nova, mas não devolve ao professor a que já foi cortada (regra 70, item 4; D8, D47, D36). A frase falsa "(ela é da 4.0, anterior a ele)" e o "o professor delas é avisado, por quem opera" sumiram.
- **`docs/runbook.md:1771`**: o parágrafo novo explica que a imagem anterior de um deploy que trouxe a agentes inteira já é de antes da 8.0, e manda por isso para a mesma escalada. Se o defeito estiver no próprio limite, o caminho é corrigir: a pergunta cortada continua na supervisão do professor.
- **`docs/runbook.md:1780` e `:1784`**: saiu a retomada do Tutor suspenso. O "Depois" agora pede para registrar a decisão do Joaquim.
- **`tasks/prd-agentes/techspec.md`**: o §5 (g) e a linha "Migration e volta" do §7c batem com o runbook. Não sobrou "ou com o Tutor suspenso".
- **`tasks/prd-agentes/9_task.md`**: a 9.4 e a linha de divergência estão alinhadas, com o motivo da saída registrado. A única "Saída 2" que continua no runbook é a da seção da 4.0 (`docs/runbook.md:1734`). É outro procedimento, fora deste achado.
- **`apps/api/test/volta-da-9-0.int.test.ts:73-79`**: o caso agora semeia o próprio corte e confere que a lista não vem vazia antes do `update`. Rodei o arquivo inteiro (2 verdes) e o caso sozinho com `-t 'sem pergunta cortada'` (verde). Não rodei a mutação, porque não edito arquivos. Lendo o bloco, a troca por `erro is not null` deixaria a linha que virou `IA_INDISPONIVEL` na lista, e a última asserção daria vermelho. O bloco de mutação no `9_task.md` bate com o texto do runbook, linha por linha.

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum nesta tarefa (o diff da rodada 3 não toca Nota, Correcao nem seed) — todos com autor humano? sim
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (a tarefa não cria saída de IA nova para o aluno; o corte vira "falhou", sem resultado)
Supervisão do tutor: ok — com escola na lista, a volta é só até o código da 8.0, que mantém LIMITE_DA_EXECUCAO em SEM_RESPOSTA_DO_TUTOR; voltar para antes da 8.0 sobe ao Joaquim (docs/runbook.md:1769-1771)
Autonomia declarada e visível: sim (não alterada nesta rodada)
Bloqueantes: nenhum
Recomendações:
- docs/runbook.md:1758 e :1769: o texto chama a mesma volta de "além da 9.0" e de "além da 8.0", e as duas expressões querem dizer "para antes da 8.0". Usar uma só, ou escrever "para antes da 8.0", para o plantão não ler duas voltas diferentes.
- Seguem em aberto e registradas no TODO.md: (a) a AIA do Tutor (docs/aia/) dizer que o turno cortado antes de o modelo classificar assunto_delicado não gera atencao_humana (D36); (b) o caso de passageiros.test.ts não roda de verdade o #semResposta de antes da 8.0.
- Fora da regra 70, para o Joaquim: se a agentes subir num deploy só e houver escola na lista, o plantão fica sem volta de código própria até o Joaquim decidir. Vale dizer no runbook como achá-lo fora do horário.
```

Arquivos que conferi:
- docs/runbook.md
- tasks/prd-agentes/techspec.md
- tasks/prd-agentes/9_task.md
- apps/api/test/volta-da-9-0.int.test.ts
- .processo/ordens/diagnostico-9.md
