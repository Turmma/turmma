# Achados das revisões — `tasks/prd-agentes/10_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-18 09:07:48 · `tasks/prd-agentes/10_task.md`

VEREDITO: APROVADO

Tabelas verificadas:
- Nenhuma tabela nova nem migration nesta tarefa.
- A consulta nova lê `execucao_agente`, que já existia e tem `escola_id`. O índice parcial que ela usa, `execucao_agente_no_limite_idx` (`escola_id, concluida_em`), também já existia (`packages/core/src/db/schema/execucao-agente.ts:91`).
- A tabela não filtra por `ano_letivo_id`. Isso está correto aqui: a contagem é por mês civil e precisa incluir a classificação, que nasce sem ano.

Queries verificadas:
- `usoDaPaginaSql`, no subselect lateral `no_limite` (`apps/api/src/operacao/painel/painel.repository.ts:236-247`):
  - O filtro é `x.escola_id = e.id`, preso à linha da página, mais o código fixo `LIMITE_DA_EXECUCAO` e a faixa do mês calculada pelo relógio do serviço.
  - A saída é só contagem e nome da tarefa do catálogo (`z.enum(TAREFAS_DE_IA)`). Não sai execução, pessoa nem texto.
- `PainelRepository.uso`: já era `@Unscoped`. A justificativa foi atualizada e cobre o dado novo. É a leitura entre escolas do painel do operador (D76), atrás da `OperadorGuard`.
- `GET /v1/operacao/uso` continua aceitando só `pagina` e `ordem`, por esquema estrito. Nenhum `escolaId` vem do cliente.
- Contrato de saída: `apps/api/test/contracts.test.ts:233-235` fixa os campos de `noLimite`.
- Métricas novas:
  - `ia.gasto.leitura_falhas` tem só o rótulo `tarefa`.
  - `ia.gasto.leitura_duracao` não tem rótulo.
  - O alerta usa `ia_execucao_no_limite_total{escola_id, tarefa}`, que já existia, no Grafana da operação. Não cria leitura nova de dado individual.
- Camada rede: não é tocada.

Teste de isolamento: presente e efetivo.
- `apps/api/test/painel-leitura.int.test.ts:851-873`: as escolas A e B têm paradas em tarefas diferentes, e o teste exige que A tenha exatamente `{2, 3, [objetiva, classificacao]}` e B, `{1, 1, [turno_do_tutor]}`.
- Sem `x.escola_id = e.id`, a parada de B entraria em A, e o `toStrictEqual` quebraria.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/test/painel-leitura.int.test.ts:851`: dizer no título do caso que ele também prova que a contagem de uma escola não entra na de outra. Assim ele aparece como teste de isolamento na busca.
- `apps/api/src/operacao/painel/painel.repository.ts`: o módulo já tem três ocorrências de `Unscoped(`, e isso vem de antes desta tarefa. Vale levar à retro se a leitura entre escolas do painel deveria ficar num único ponto documentado, como a regra 10, item 9, sugere.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-18 09:08:12 · `tasks/prd-agentes/10_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. Não há migration nem campo novo. A tarefa só lê e conta `execucao_agente` (`escola_id`, `tarefa`, `erro`, `concluida_em`) e devolve números, com o nome da tarefa que já existe no catálogo.

Fora da tabela de dados do `docs/lgpd.md`: nada. Nenhum campo pessoal entrou.

Autorização por objeto: ok.
- A rota é a do operador, que já existia. `PainelRepository.uso` continua `@Unscoped`, com a justificativa atualizada em `apps/api/src/operacao/painel/painel.repository.ts:381`.
- A subconsulta nova se prende à escola da linha com `x.escola_id = e.id` (`painel.repository.ts:241`).
- Nenhum id vindo do cliente escolhe objeto. Por isso o teste de trocar o id na URL não se aplica aqui.

Contrato de saída: estrito.
- `paradasNoLimiteDoPainelSchema` (`packages/shared/src/operacao/painel.ts:364`) é `strictObject` e aceita só `hoje`, `mes` e `porTarefa`. A `tarefa` precisa estar em `TAREFAS_DE_IA`, e a lista tem no máximo uma entrada por tarefa.
- O teste em `packages/shared/src/operacao/painel.test.ts:152-166` recusa `execucaoId`, `solicitadaPor` e tarefa fora do catálogo.
- O DTO é montado campo a campo em `painel.repository.ts:401`. Nenhuma entidade sai inteira.

Logs: limpos.
- O único log tocado, `ia.gasto.leitura_falhou` em `packages/core/src/ia/llm-gateway.ts:487`, não mudou e traz só ids e código.
- As duas métricas novas (`ia.gasto.leitura_duracao`, que não tem rótulo, e `ia.gasto.leitura_falhas{tarefa}`) não carregam escola, aluno nem execução (`packages/core/src/telemetry/metrics.ts:231-237`).
- O alerta `infra/grafana/alertas/ia-execucao-no-limite.yaml` usa os rótulos `escola_id` (UUID) e `tarefa`, que vêm da série da 9.0. Não usa nome.
- As consultas que o runbook manda rodar (`docs/runbook.md`, seção "Execução de IA cortada no limite da tarefa") selecionam só números, versões, modelo, tarefa e erro. A orientação para o `TODO.md` diz para não registrar id de escola.

Auditoria: não se aplica. A operação não lê dado de aluno, não exporta, não altera nota nem permissão e não aprova saída de IA.

Envio externo: nenhum. A tarefa não manda nada a provedor de IA. As métricas vão ao coletor OTLP local e só levam nome de tarefa e UUID de escola.

Seed/fixture: sintético.
- `semearParadasNoLimite` (`e2e/support/painel.ts:190`) grava `entrada = {tarefa}`, sem texto e sem pessoa.
- A fixture de tela (`apps/web/src/operacao/__fixtures__/render-operacao-screen.tsx:145`) só tem zeros.
- Nas fotos aparecem "Escola sintética do convite …" e "Operadora sintética c9dcb4".

Fotos da tela: conferidas `uso--computador.png`, `uso--celular-1.png`, `uso-ver-por-tarefa--computador.png`, `uso-ver-por-tarefa--celular-2.png` e `uso-ver-por-tarefa-rolada-a-direita--computador.png`.
- A coluna e o cartão "Paradas no limite" mostram só "N hoje · N no mês" e o nome da tarefa em português, como "Atividade objetiva" e "Classificação do material".
- Não aparece pessoa, matrícula, conteúdo nem chave de execução. Isso bate com o que o contrato promete e com o aviso da casca ("A operação não vê dado de aluno nem de professor").
- O que a tela mostra vem de `apps/web/src/operacao/components/ParadasNoLimite.tsx:27-41` e de `apps/web/src/operacao/textos.ts:277`.

Pergunta de fechamento: a tarefa não cria dado sobre aluno nem destino novo de envio, então a resposta à secretaria continua a mesma de antes.

Bloqueantes: nenhum.

Recomendações:
- O `summary` do alerta (`ia-execucao-no-limite.yaml:31`) leva o `escola_id` para a notificação do Grafana. É UUID, não dado pessoal, mas se um dia a notificação sair para um canal de terceiro (e-mail ou chat), confirme que esse canal pode receber o id da escola. O mesmo vale para os alertas da 9.0 que já fazem isso.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-18 09:08:19 · `tasks/prd-agentes/10_task.md`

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

Recomendações:
1. **Alerta disparando sem corte novo.** O segundo termo da expressão, `ia_execucao_no_limite_total unless ia_execucao_no_limite_total offset 15m`, dispara uma vez para toda série com valor acima de zero quando o Prometheus perde o histórico: contêiner de observabilidade recriado sem volume, ou retenção. O teste do promtool mostra isso no `aos(4, 'nasce', 'soma', 'zera')`, onde "soma" e "zera" disparam sem corte novo. O runbook só cita "buraco de coleta". Vale uma frase nele: depois de recriar a observabilidade, uma rajada de disparos deste alerta é esperada e se confere na aba Uso. Arquivos: `infra/grafana/alertas/ia-execucao-no-limite.yaml`, `docs/runbook.md`.
2. **Falha da leitura do gasto só tem painel, sem alerta.** Quando `ia.gasto.leitura_falhas` sobe, todo pedido com execução termina `IA_INDISPONIVEL` sem chamar o modelo. Isso está no caminho do Tutor (`packages/core/src/ia/llm-gateway.ts:478-492`). A falta de alerta está registrada como divergência da tarefa. Vale conferir que o alerta de banco fora ou de erro da IA já cobre esse caso; se não cobrir, registrar no `TODO.md` um alerta próprio, com o parágrafo do runbook.
3. **Lateral que nunca aparece no plano.** O `EXPLAIN` em `apps/api/test/painel-uso-ia.plano.int.test.ts` só roda com `vacuum (analyze)`. A lateral nova (`apps/api/src/operacao/painel/painel.repository.ts:236-247`) lê uma tabela só, ligada à escola pelo `escola_id` e com o predicado do índice parcial. Por isso não depende da estimativa do planejador, e o item 7 não bloqueia. Mesmo assim, a asserção cobre só os nós que usam o índice. Se o planejador nunca executar a lateral, a lista fica vazia, a checagem que exige pelo menos um nó falha e o defeito aparece; está correto hoje. Fica como observação, sem ação exigida.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-18 09:08:20 · `tasks/prd-agentes/10_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa, todos com autor humano? sim (não muda). A tarefa só lê `execucao_agente`, com `erro = 'LIMITE_DA_EXECUCAO'`. Ela acrescenta a consulta em `apps/api/src/operacao/painel/painel.repository.ts:236-247`, duas métricas no `packages/core/src/ia/llm-gateway.ts:481-492` e o alerta, e nada disso grava em `Nota`, `Correcao` ou entrega.

Decisão autônoma sobre aluno: ausente. A contagem vai só à Operação (D76), por escola e por tarefa, e não age sobre nada. Suspender a função continua sendo um ato humano na aba Funções, e o runbook manda o operador fazer isso à mão.

Aprovação registrada: ok. Nenhuma saída de IA nova chega ao aluno, e a regra 70 item 3 não muda.

Supervisão do tutor: ok. Pelo runbook, a resposta do Tutor cortada no limite aparece ao professor como "sem resposta". Conferi no código: o `supervisao.repository.ts:216` trata `LIMITE_DA_EXECUCAO` como turno sem resposta, e o `apps/api/src/tutor/sem-resposta.int.test.ts` cobre esse caso. O corte no limite não cria uso do Tutor que o professor não vê.

Autonomia declarada e visível: sim, sem mudança. A tarefa não mexe na declaração de autonomia nem na tela da coordenação.

O que mais conferi:
- **Contrato estrito.** `paradasNoLimiteDoPainelSchema` (`packages/shared/src/operacao/painel.ts:364-368`) traz só números e o enum `TAREFAS_DE_IA`. Não há pessoa, execução nem texto.
- **Rótulos das métricas.** Só escola e tarefa nas novas e na série da 9.0, e nunca aluno, professor ou execução. Nenhuma inferência sobre comportamento (item 7).
- **Professor.** Nada mede o professor, e não há ranking nem indicador de adoção (itens 8 e 9). A conversa do professor com o chat não entra.
- **D55 e item 2a.** Nada de nota, conceito ou devolutiva em discursiva ou redação. "Rubrica" aparece só como nome de tarefa, numa contagem.
- **Fotos.** Olhei `uso--computador.png`, `uso--celular-1.png`, `uso-ver-por-tarefa--computador.png`, `uso-ver-por-tarefa--celular-2.png`, `uso-ver-por-tarefa-rolada-a-direita--computador.png` e `uso-vazio--celular.png`, todas em `.processo/ordens/fotos-10/`. A tela mostra só números e o nome da tarefa em português, produzidos por `apps/web/src/operacao/components/ParadasNoLimite.tsx` e `apps/web/src/operacao/textos.ts:277-287`. O aviso "A operação não vê dado de aluno nem de professor" continua visível. Não há nota, nada que induza uso e nenhum caminho de saída mais difícil. O nome da tarefa cortado ("Classificação do…") na foto do computador é assunto do `frontend-reviewer`.

Bloqueantes: nenhum

Recomendações:
- O "Ver por tarefa" lista "Resposta do Tutor" ao lado das outras tarefas. Se essa tela um dia chegar à coordenação, o texto precisa deixar claro que o número é de falha técnica do sistema, não de uso nem de dificuldade do aluno. Hoje vai só ao operador, e por isso não bloqueia.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-18 09:09:35 · `tasks/prd-agentes/10_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: sim (9 fotos, cheia e vazia; além delas, sondei a web de teste com a API interceptada, a 1366 e a 360 px)

Estados: ok. Vazio e com dado vistos nas fotos; carregando e erro conferidos no código (`Uso.tsx`, inalterados).

Acessibilidade: ok. "Ver por tarefa" é um botão com `aria-expanded` e `aria-controls`, o nome acessível começa pelo texto visível e diz a escola, o ícone é `aria-hidden`, e os nomes das tarefas estão em português, sem a chave.

Chromebook fraco: a lista continua paginada em 25 e a mudança não traz custo relevante. Não medi com throttling de rede ou de CPU. A 1366 x 768 a página não rola, mas a região da lista rola de lado para um vazio (bloqueante 1).

Celular: ok a 360 px. Não há rolagem horizontal, no documento nem na região, com a lista fechada ou aberta. Há um desalinhamento no cartão (recomendação 1).

Ação oficial protegida: sim, porque a tarefa não cria ação oficial (só leitura).

**Bloqueantes**

1. `apps/web/src/operacao/pages/Uso.tsx:129`, na moldura da tabela, que hoje é `min-w-0 overflow-x-auto ...` sem `relative`.
   - **O que se vê:** em `uso-ver-por-tarefa--computador.png` e `uso-ver-por-tarefa-rolada-a-direita--computador.png`, a região inteira desliza de lado. Somem o nome da escola e o texto dos períodos, e quase toda a tela fica em branco.
   - **Não é artefato da foto:** reproduzi com a roda do mouse. Quando a tabela chega ao fim à direita, a rolagem passa para a região de fora, que anda mais 892 px para o vazio. O clique em "Ver por tarefa" também a deslocou, em 457 px.
   - **Causa:** os textos `sr-only` (posição absoluta) das células da direita escapam do recorte da tabela. Eles contam na largura da `ScrollableList`, que é `relative` e `overflow-y-auto`.
   - **Medida** (`scrollWidth` da região, que tem 1136 px visíveis):

     | Cenário | Largura medida |
     |---|---|
     | Com orçamento definido, sem paradas | 1136 (sem sobra) |
     | Com orçamento definido, com paradas (botão novo) | 2050 |
     | Sem orçamento, sem paradas | 1724 (já sobrava, por "Definir orçamento") |
     | Sem orçamento, com paradas | 2028 |

   - **Correção exigida:** acrescentar `relative` à classe da moldura. Testei injetando o estilo, e a região ficou em 1136 nos quatro cenários, inclusive com a roda e com o clique.
   - **Teste que prova:** no caso "Paradas no limite" de `e2e/operacao-uso.spec.ts`, no computador, exigir `scrollWidth - clientWidth === 0` na região "Uso por escola", com a lista aberta. O `paginaNaoRola` atual mede a página e deixou o defeito passar. O teste precisa falhar antes da correção.

**Recomendações**

1. No cartão do celular, "3 hoje · 3 no mês" e as tarefas abertas quebram para a linha de baixo e ficam alinhados à direita dentro de uma caixa estreita, no meio do cartão (`uso-ver-por-tarefa--celular-2.png`). "sem orçamento definido" já fazia o mesmo. Um `ml-auto` no `dd` de `Cartoes` (`Uso.tsx`) encosta os dois na direita, como as outras medidas.

A foto mostra o build do último e2e (08:58), e `ParadasNoLimite.tsx` foi modificado depois, às 09:05. O bloqueante não depende desse arquivo, porque a causa está na moldura em `Uso.tsx`.

A sonda e as capturas estão em `/tmp/claude-1000/s/514563556859/scratchpad/frontend-reviewer-r1/`:
- `/tmp/claude-1000/s/514563556859/scratchpad/frontend-reviewer-r1/sonda.mjs`, que mede o estado atual.
- `/tmp/claude-1000/s/514563556859/scratchpad/frontend-reviewer-r1/sonda-fix.mjs`, que mede com a correção.
- `/tmp/claude-1000/s/514563556859/scratchpad/frontend-reviewer-r1/1366-roda.png`, que mostra o vazio depois da roda.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-18 09:09:40 · `tasks/prd-agentes/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido
Bloqueantes: nenhum

**Como cheguei ao veredito**
- **Escopo.** As cinco subtarefas estão feitas. O que passa da lista de "Arquivos previstos" tem origem no `TODO.md`, que deu os itens à 10.0. Isso vale para as duas métricas da leitura do gasto, com os painéis 77 e 78 no `fundacao.json`, para o `ensaio-alertas.ts`, o `alertas.test.ts` e o teste do alerta contra o Grafana e o `promtool`. Essas peças estão na `techspec.md` §5, "Ao implementar a 10.0", itens (b) e (d), e no `cenarios.md` §1, nas linhas RF7 e RF2. Nada avança na 12.0 (aba Funções) nem na 9.0.
- **Tech Spec.**
  - A consulta é uma junção lateral a mais em `usoDaPaginaSql`. Ela pega a escola pela linha (`x.escola_id = e.id`), com o código escrito no SQL. As faixas de São Paulo vêm do `agora` do serviço.
  - O total é a soma das tarefas, e a lista sai em ordem por `mes desc, tarefa`.
  - O contrato é estrito, usa `z.enum(TAREFAS_DE_IA)` e tem o tamanho limitado.
  - A tabela do runbook, que liga cada tarefa à sua função, confere com `FUNCAO_DA_TAREFA_DE_IA`. O motivo `erro_recorrente` existe em `MOTIVOS_DA_TURMMA`, e "Reclassificar" existe na web.
- **Regras 00, 40 e 60.**
  - O contrato está em `packages/shared`, e a saída é um DTO explícito.
  - O `.skip`, o `any` e o `TODO` que procurei nos arquivos novos não aparecem.
  - Os nomes das tarefas em português ficam em `apps/web/src/operacao/textos.ts`, como manda o item (a) da §5. Não repetem o catálogo `FUNCOES`, que é organizado por função e não por tarefa.
- **Fotos.** A tela mostra o que pedem o RF7 e a §9 da Tech Spec: a coluna e a linha do cartão "Paradas no limite", "0 hoje · 0 no mês" na escola sem parada, e "Ver por tarefa" só na escola com parada. As tarefas aparecem pelo nome em português e a chave não aparece. A tela não traz nada além do pedido.

**Recomendações**
1. **Lista empurrada para o lado (área do `frontend-reviewer`).** Em `uso-ver-por-tarefa--computador.png` e em `uso-ver-por-tarefa-rolada-a-direita--computador.png`, depois do clique em "Ver por tarefa", o bloco inteiro andou para a esquerda: a moldura da tabela e também "Página 1 de 1" e "Próxima". A barra "Ordenar por" ficou no lugar. Ou seja, um ancestral da moldura rolou de lado, e não só a tabela. Pode ser efeito do `scrollIntoView` do script que tirou as fotos. O foco pelo teclado num botão fora da vista provoca o mesmo efeito, e o `horizontalOverflow(page)` do e2e não pega isso. O componente é `apps/web/src/operacao/components/ParadasNoLimite.tsx:29`, e a moldura é `ScrollableList`, chamada em `apps/web/src/operacao/pages/Uso.tsx`. Vale o `frontend-reviewer` conferir.
2. **"Como testar" do `10_task.md` aponta para casos antigos.** As citações "A e B da §2…" (l. 673), "entre 22h e 23h59…" (l. 419) e "sem ano em curso: `sem_aluno_ativo`" (l. 795) são da 8.0. Os casos que provam esta tarefa são "no dia 15, A tem 2 hoje e 3 no mês…", "o dia e o mês são os de São Paulo…" e "escola sem ano em curso traz `noLimite` com zeros…".
3. **Linha em branco solta em `e2e/operacao-uso.spec.ts`.** Fica antes do `})` que fecha o caso "Paradas no limite: a escola com cortes e a sem…", logo depois de `seriousViolations`.
4. **Uma divergência que só está na Tech Spec.** O item (e) da §5 diz que "Ver por tarefa" abre dentro da célula, enquanto a §9 diz que "expande a linha". Não chega a ser divergência de fato, porque a linha cresce, mas cabia uma linha na tabela de divergências do `10_task.md`.
5. **Tabela do runbook copiada à mão.** A tabela "Tarefa na aba Uso → Função" em `docs/runbook.md` repete `FUNCAO_DA_TAREFA_DE_IA` e `NOME_DA_TAREFA_DE_IA`. Quando entrar uma tarefa nova, ela pode ficar desatualizada sem ninguém notar. Não precisa de guarda agora; basta um registro no `TODO.md` para quem acrescentar a próxima tarefa.

Arquivos relevantes:
- tasks/prd-agentes/10_task.md
- apps/api/src/operacao/painel/painel.repository.ts
- apps/web/src/operacao/components/ParadasNoLimite.tsx
- infra/grafana/alertas/ia-execucao-no-limite.yaml
- docs/runbook.md
- e2e/operacao-uso.spec.ts

## test-engineer · 1ª rodada · APROVADO · 2026-12-18 09:09:45 · `tasks/prd-agentes/10_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** as paradas de hoje e do mês, no total e por tarefa, aparecem na aba Uso, na tabela e no cartão.
- **Bordas de dia e mês:**
  - 31/03 às 23h50 de São Paulo, que em UTC já é abril.
  - 23h50 e 00h10 de São Paulo, que em UTC caem no mesmo dia.
  - O dia seguinte e o mês seguinte não entram em "hoje".
  - O relógio do serviço vale, e não o `now()` do banco.
- **Bordas de dado:**
  - `falhou` com outro código, e a execução `concluida`, não contam.
  - A classificação conta mesmo sem ano letivo e sem pessoa.
  - Escola sem ano em curso vem com zeros e não some.
  - `porTarefa` vem ordenada.
- **Isolamento:** a parada de B não entra em A.
- **Contrato estrito, sem pessoa:** recusa `execucaoId`, `solicitadaPor`, tarefa fora do catálogo e lista maior que o catálogo.
- **Plano da consulta:** usa o índice parcial, com a escola e `concluida_em` na `Index Cond`.
- **Alerta:**
  - Dispara com um corte e não dispara com a série em zero.
  - Vê o corte que nasce junto com a série, e o corte depois de o contador zerar.
  - Volta ao normal em 15 min.
  - Tem entrada no runbook.
- **Tela:**
  - Os quatro estados.
  - A expansão não passa a outra escola nem a outra página.
  - Um segundo operador na mesma aba não vê o que o primeiro abriu.
  - Nada rola de lado a 360 e a 1366 px, com a linha aberta.
  - Números grandes ficam inteiros na linha.
- **Métricas da leitura do gasto:** a leitura que dá certo e a que falha medem uma duração cada; só a que falha conta falha, na tarefa dela; sem execução, nada se mede; cada tarefa nasce com a série em zero.
- **Não se aplicam:** concorrência, porque nada novo grava; permissão, porque a rota do operador não mudou e já tem cobertura.

**Cobertos:** todas as linhas da tabela "Testes que provam a regra" têm teste com o nome citado, e conferi cada um.
- **Ordem e limites da consulta:** cada bloco de mutação chega à sua cláusula.
  - A ordem de `porTarefa`: na escola A, `gerar_atividade_objetiva` (2) vem antes de `classificar_secoes` (1), o contrário da ordem alfabética.
  - O começo do mês: a parada de 31/03 às 23h50.
  - O fim do mês: a parada de 01/05.
  - O começo do dia: a classificação de 01/04 e a parada de 14/04 às 23h50.
  - O fim do dia: a parada de 16/04.
- **Isolamento:** trocar `escola_id = e.id` por `escola_id is not null` deixa o caso de A e B vermelho. O `::text` na correlação fica vermelho no caso do plano.
- **Relógio do serviço:** o caso insere uma parada com a hora real de agora (2026). Se a consulta usasse o `now()` do banco, viria `hoje=1, mes=1` em vez de `1/3`.
- **Tarefa fora do catálogo:** o banco recusa, pelo check `execucao_agente_tarefa_valida` (0078). Por isso o contrato estrito não derruba a página por uma tarefa que o catálogo não conhece.
- **Troca de página:** a consulta usa `keepPreviousData` e a linha tem `key={escola.id}`. Uma chave por posição faria o aberto passar à escola nova, e o caso pegaria isso.
- **Métricas:** os três blocos da 8.0 dão vermelho no teste do gateway.
- **Alerta:** o caso do `promtool` prova o termo `unless ... offset 15m` pelo comportamento. Em `aos(4, 'nasce')`, só com o `increase` o alerta não dispararia.
- **Rodei:**
  - Os 7 arquivos de unidade e guarda: 338 testes, verdes.
  - Os três casos novos de `painel-leitura.int.test.ts`: verdes.
- **Busca por `.skip` e teste comentado:** não há nenhum. Nada chama provedor pago.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Bloco do alerta:** no documento (`tasks/prd-agentes/10_task.md:284-289`), o bloco cita `infra/test/alertas.test.ts › são as das Tech Specs`, que só compara o texto da expressão. Melhor citar `alerta-da-execucao-no-limite.int.test.ts › volta ao normal 15 min depois…`, que prova o termo pelo comportamento.
2. **Espera fixa no teste do alerta:** em `infra/test/alerta-da-execucao-no-limite.int.test.ts:101`, a espera de 25 s sustenta uma asserção negativa (as outras escolas não disparam). Numa máquina lenta ela passa sem provar nada. Melhor esperar um número de avaliações da regra no Grafana.
3. **Lista recarregada:** a linha "troca de página ou lista recarregada" tem caso só para a troca de página e para a escola vizinha. Falta a lista recarregada com as escolas em outra ordem, por exemplo depois de um refetch na ordem por custo.
4. **Desempate de `porTarefa`:** o segundo critério da ordem (`t.tarefa`, quando duas tarefas têm o mesmo número no mês) não tem caso. Isso afeta só a ordem estável, não a contagem.
5. **"Como testar" desatualizado:** a seção (`10_task.md:84-89`) ainda aponta casos antigos (l. 673, 419, 795) em vez dos três casos novos de "paradas no limite".
6. **Linha em branco:** sobra uma linha em branco antes do `})` no fim do caso "Paradas no limite: a escola com cortes e a sem…" (`e2e/operacao-uso.spec.ts`).

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-18 09:36:19 · `tasks/prd-agentes/10_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta rodada. A `execucao_agente`, lida pela contagem de paradas no limite, mantém `escola_id`, e o `ano_letivo_id` só fica nulo na classificação, que é rotina sem ano. Isso não mudou desde a 1ª rodada.

Queries verificadas: o `apps/api/src/operacao/painel/painel.repository.ts` não muda no diff da 2ª rodada. A subconsulta `no_limite` segue correlacionada por `where x.escola_id = e.id` (l. 241), dentro do `@Unscoped` com justificativa escrita (l. 381), que é a leitura do operador entre escolas (D76). O diff traz testes, tela, runbook, e2e, o teste do alerta e o documento da tarefa. Nenhum desses arquivos aceita `escolaId` vindo do cliente nem cria endpoint.

Teste de isolamento: presente e efetivo. O caso de `apps/api/test/painel-leitura.int.test.ts` (l. 851), agora nomeado "(isolamento)", põe uma parada do `turno_do_tutor` em B e exige que A tenha `porTarefa` exato, sem essa tarefa, com `toStrictEqual`. Se a cláusula `x.escola_id = e.id` sair, A passa a contar a parada de B e o teste fica vermelho. O caso novo de desempate (l. 874) tem uma escola só e não pesa no isolamento.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. A da 1ª rodada, sobre os três `Unscoped(` no módulo do painel, já está no `TODO.md` para a retro.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-18 09:36:30 · `tasks/prd-agentes/10_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A diferença da 2ª rodada mexe em testes, em duas classes de leiaute de `Uso.tsx`, no runbook e na documentação da tarefa. A consulta, o gateway e o alerta ficaram como na 1ª rodada.
Rate limit: ok. Nada mudou aqui.
Fila e prioridade: ok. Nada mudou aqui.
Concorrência: protegida. A rodada não acrescenta escrita: a tela e a consulta só leem.
Índice e paginação: ok. A ordenação `order by t.mes desc, t.tarefa` em `apps/api/src/operacao/painel/painel.repository.ts:237` já existia. Agora tem teste do desempate e um bloco de mutação. A lista continua paginada.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. O parágrafo novo do runbook trata da rajada de disparos depois de recriar a observabilidade sem o histórico. O teste do alerta deixou o `setTimeout(25_000)` fixo e agora conta as avaliações pelo `lastEvaluation` do Grafana, o que dá um resultado menos instável. Nenhum teste chama provedor pago.
Bloqueantes: nenhum. A 1ª rodada não exigiu correções.
Recomendações:
- `infra/test/alerta-da-execucao-no-limite.int.test.ts:62-67`: `ultimaAvaliacao` não confere `resposta.ok` antes do `json()`. Se o Grafana responder 5xx durante o poll, o erro aparece como falha de parse, e não como Grafana fora. Conferir o status deixa o diagnóstico mais claro.
- A recomendação da 1ª rodada sobre o alerta de `ia.gasto.leitura_falhas` foi para o `TODO.md` com dono. Ela continua aberta e não bloqueia esta tarefa.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-18 09:36:54 · `tasks/prd-agentes/10_task.md`

VEREDITO: APROVADO

A rodada anterior não exigiu correções. Nesta rodada auditei só o que o diff mudou (`.processo/ordens/10_task-r2.diff`) e as 9 fotos de `.processo/ordens/fotos-10-r2/`.

Campos pessoais tocados: nenhum. O diff mexe em duas classes de leiaute em `apps/web/src/operacao/pages/Uso.tsx` (`relative` na moldura da tabela, `ml-auto` no `dd` do cartão). Também acrescenta testes: o desempate por nome em `porTarefa`, a linha aberta que segue a escola quando a lista volta em outra ordem, a sobra de largura no e2e e as avaliações do alerta contadas pelo Grafana. O resto é texto: um parágrafo no `docs/runbook.md` e entradas no `TODO.md` e no `10_task.md`. Nenhum DTO, migration, rota ou query muda.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Nenhuma rota nova ou alterada. A leitura entre escolas continua restrita ao papel de operador (D76) e devolve só agregados. O teste de integração novo cria a própria escola e confere a ordem só dentro dela. O caso já existente "a parada de uma escola não entra na contagem da outra" só mudou de título.

Logs: limpos. O diff não acrescenta nenhum log.

Auditoria: presente onde a regra exige. Ninguém lê dado de aluno, ninguém exporta e ninguém altera nota ou permissão. A tela é de leitura agregada do operador.

Envio externo: nenhum. `infra/test/alerta-da-execucao-no-limite.int.test.ts` consulta só o Grafana local (`/api/prometheus/grafana/api/v1/rules`) e lê `uid` e `lastEvaluation`, sem dado de pessoa.

Seed/fixture: sintético. Na tela, as escolas são "Escola Sintética N" (`Uso.test.tsx:367`). Na integração, as escolas vêm de `escolaDeIa()`. Nas fotos aparecem a "Operadora sintética e075f4" e escolas "Escola sintética do convite …".

Fotos: as quatro que li como imagem (`uso--computador.png`, `uso-ver-por-tarefa-rolada-a-direita--computador.png`, `uso-ver-por-tarefa--celular-1.png`, `uso-vazio--computador.png`) e `uso-ver-por-tarefa--celular-2.png` mostram só o nome da escola, contadores, custo e o nome da tarefa em português ("Atividade objetiva", "Classificação do material"). Não aparece nome, matrícula, conteúdo nem conversa de aluno ou de professor. O aviso "A operação não vê dado de aluno nem de professor" está visível. O estado vazio não expõe nada. As outras quatro (`uso--celular-1.png`, `uso--celular-2.png`, `uso-ver-por-tarefa--computador.png`, `uso-vazio--celular.png`) não li como imagem. São do mesmo `Uso.tsx`, só em outra largura ou em outro passo da rolagem.

Pergunta de fechamento: o diff não muda a resposta da 1ª rodada. Não há campo pessoal novo e nenhum destino novo de envio.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. A da 1ª rodada, sobre o `escola_id` no `summary` do alerta, está registrada no `TODO.md`.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-18 09:37:02 · `tasks/prd-agentes/10_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff desde a 1ª rodada toca teste de integração do painel, a tela Uso (só classe CSS), runbook, e2e, teste de alerta do Grafana, `TODO.md` e o `10_task.md`. Nenhum grava em `Nota` — todos com autor humano? não se aplica.
Decisão autônoma sobre aluno: ausente. A contagem "Paradas no limite" é uma métrica técnica, por escola e por tarefa, e não aplica nada a aluno.
Aprovação registrada: ok. Não há saída de IA nova que chegue ao aluno. A exceção do tutor (D47) não foi estendida a nenhum outro agente.
Supervisão do tutor: ok. A rodada não toca o tutor. "Resposta do Tutor" só aparece como contagem agregada de cortes técnicos para o operador (D76).
Autonomia declarada e visível: sim. A rodada não muda a declaração de autonomia nem a aba Funções (12.0).
Bloqueantes: nenhum.

O que conferi:
- **Diff** (`.processo/ordens/10_task-r2.diff`):
  - Um teste novo de desempate por nome em `porTarefa`, mais o rótulo de isolamento no teste existente (`apps/api/test/painel-leitura.int.test.ts`).
  - Um teste de tela que prova que o item aberto segue a escola, e não a posição na lista (`apps/web/src/operacao/pages/Uso.test.tsx`).
  - `relative` e `ml-auto` em `apps/web/src/operacao/pages/Uso.tsx:130` e `:233`.
  - Uma checagem de rolagem lateral no e2e.
  - Um parágrafo no runbook.
  - A espera do teste de alerta passou a contar as avaliações do Grafana em vez do relógio.
  - Nada disso toca nota, correção, discursiva ou redação, tutor, decisão sobre aluno ou indicador de professor.
- **Fotos** (`.processo/ordens/fotos-10-r2/`). Li `uso--computador.png`, `uso-ver-por-tarefa--computador.png`, `uso-ver-por-tarefa-rolada-a-direita--computador.png`, `uso-ver-por-tarefa--celular-1.png`, `uso-ver-por-tarefa--celular-2.png`, `uso--celular-2.png`, `uso-vazio--computador.png` e `uso-vazio--celular.png`.
  - A tela é só do operador e diz "A operação não vê dado de aluno nem de professor: nem nome, nem nota, nem conversa".
  - Os números saem por escola e por tarefa, com o nome da tarefa em português ("Atividade objetiva", "Classificação do material"), sem aluno, professor, turma, nota, conceito ou sugestão de nota.
  - Nada mede o professor e nada leva a uso excessivo: sem recompensa, sem sequência de dias, sem rolagem infinita, e a paginação é explícita.
  - O vazio só aponta para "Ir para escolas".

Recomendações:
- A da 1ª rodada segue registrada no `TODO.md` ("Da agentes, tarefa 10.0"). Se a contagem de paradas no limite um dia chegar à coordenação, o texto tem que dizer que "Resposta do Tutor" ali é falha técnica, e não uso nem dificuldade do aluno. Não há nada novo a acrescentar nesta rodada.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-18 09:37:09 · `tasks/prd-agentes/10_task.md`

VEREDITO: APROVADO
Tela vista: sim (9 fotos lidas, cheia e vazia; a de "rolada à direita" no computador é igual à de "Ver por tarefa")
Estados: ok. Vazio e com dado vistos nas fotos; carregando e erro conferidos no código de `Uso.tsx`.
Acessibilidade: ok. "Ver por tarefa" tem `aria-expanded`, `aria-controls` e nome acessível com a escola. A moldura da tabela só entra no Tab quando há o que rolar.
Chromebook fraco: ok. Este diff só muda duas classes de leiaute, sem leitura nem dependência nova. Não repeti o throttling.
Celular: ok. Os cartões cabem em 360 px, sem corte. O `ml-auto` mantém à direita o valor que quebra de linha.
Ação oficial protegida: sim. O diff não toca em nenhuma ação oficial.
Bloqueantes: nenhum

**Correção exigida na 1ª rodada: feita**
- O `relative` está na moldura, em `apps/web/src/operacao/pages/Uso.tsx:130`. Nas fotos com a lista aberta e a tabela no fim à direita, a região não desliza para o vazio.
- O teste está em `e2e/operacao-uso.spec.ts:533-537`. Ele exige `scrollWidth - clientWidth === 0` na região "Uso por escola", no computador e com a lista aberta.
- Não rodei o e2e nesta rodada. O registro da tarefa diz que o teste ficou vermelho antes da correção, com 940 px de sobra, o que é compatível com o que medi na 1ª rodada.

**Recomendações**
- Com a tabela rolada à direita, o nome da escola sai da vista. Quem lê "3 hoje · 3 no mês" em "Paradas no limite" não sabe de que escola é (`uso-ver-por-tarefa-rolada-a-direita--computador.png`). Fixar a primeira coluna (`sticky left-0` com fundo) no `<th scope="row">` e no cabeçalho "Escola", em `Uso.tsx:167` e `Uso.tsx:140`.
- "Sistema" passa da borda do botão marcado no seletor de aparência, a 1366 e a 360 px. É anterior a esta tarefa e já está no `TODO.md:6102`, então não precisa de registro novo.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-18 09:37:29 · `tasks/prd-agentes/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

As 11 correções da ordem da 1ª rodada (`.processo/ordens/10_task-r1.md`) foram feitas:

- **Itens 1 e 2:** a moldura da tabela ganhou `relative` e o `dd` do cartão ganhou `ml-auto`. O e2e agora exige `scrollWidth - clientWidth === 0` na região "Uso por escola" no computador.
- **Item 3:** o runbook avisa que, depois de recriar a observabilidade, uma rajada de disparos deste alerta é esperada.
- **Item 4:** o título do caso de integração diz que ele prova o isolamento.
- **Item 5:** o bloco de mutação do alerta cita o teste que prova pelo comportamento.
- **Item 6:** a espera fixa de 25 s virou contagem de avaliações pelo `lastEvaluation` do Grafana.
- **Item 7:** há caso para a lista recarregada em outra ordem, com bloco de mutação na chave da linha.
- **Item 8:** o desempate de `porTarefa` tem caso e bloco de mutação.
- **Item 9:** o "Como testar" cita os casos desta tarefa, e não os da 8.0.
- **Item 10:** a linha em branco solta saiu.
- **Item 11:** a escolha "abre dentro da célula" está na tabela de divergências do `10_task.md` e já estava na `techspec.md` §5, item (e).

As recomendações recusadas ou adiadas estão no `TODO.md`, cada uma com dono.

Fotos: em `uso-ver-por-tarefa--computador.png`, só a tabela rola dentro da própria moldura, e a região de fora não desliza mais para o vazio. Em `uso-ver-por-tarefa--celular-2.png`, as paradas e as tarefas ficam encostadas à direita, como as outras medidas. O vazio mostra "Nenhuma escola criada ainda." e o botão para Escolas. A tela não mostra nada além do que o RF7 e a §9 pedem. O "4 escolas" em `uso--computador.png` vem do filtro do script que tirou as fotos, que zerou só a lista e manteve o total. Não é defeito do código.

Recomendações:
- `infra/test/alerta-da-execucao-no-limite.int.test.ts`, função `ultimaAvaliacao`: ela chama `resposta.json()` sem conferir `resposta.ok`. Se o Grafana responder com erro, o teste quebra com um erro de leitura do JSON, e não com uma mensagem que diga o que aconteceu. Basta conferir o status antes de ler.
- `.processo/ordens/fotos-10-r2/`: as fotos `uso-ver-por-tarefa--computador.png` e `uso-ver-por-tarefa-rolada-a-direita--computador.png` são iguais, porque o clique já rola a tabela até o fim. Uma das duas não acrescenta nada à evidência.

## test-engineer · 2ª rodada · APROVADO · 2026-12-18 09:38:06 · `tasks/prd-agentes/10_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** Esta rodada audita o diff desde a 1ª. A 1ª rodada não exigiu correção nenhuma, então não havia o que conferir. Os cenários que o diff trouxe ou mudou são estes:
- Tarefas empatadas no mês em `porTarefa` saem na ordem do nome, e não na ordem em que pararam.
- Com a lista recarregada em outra ordem, o "Ver por tarefa" aberto segue a escola, e não a posição na lista.
- Com as tarefas abertas, a região "Uso por escola" não rola de lado no computador (o `sr-only` escapava do recorte da tabela).
- O alerta conta duas avaliações do Grafana depois do disparo, em vez de esperar 25 s no relógio.
- A mutação do YAML do alerta passa a ser provada por comportamento, no `promtool`.
- O isolamento entre escolas na contagem continua coberto.

**Cobertos:**
- **Desempate:** `apps/api/test/painel-leitura.int.test.ts` › "tarefas com o mesmo número no mês saem na ordem do nome…". Rodei e passou. As três tarefas são inseridas fora da ordem alfabética. O bloco que troca para `t.tarefa desc` inverteria a lista, então o teste fica vermelho pelo motivo certo.
- **Aberto segue a escola:** `apps/web/src/operacao/pages/Uso.test.tsx` › "na lista recarregada em outra ordem, o aberto segue a escola, e não a posição". Rodei os 29 casos do arquivo e todos passaram. O estado do aberto é um `useState` dentro de `ParadasNoLimite`. Por isso a mutação `key={escolas.indexOf(escola)}` deixaria o aberto na posição 0, e o teste confere a posição 0 vazia e a 1 com as duas tarefas abertas. Ele também confere a chamada `ordem=custo`, `aria-expanded` e o conteúdo da lista, e não só que o código rodou.
- **Região sem rolagem de lado:** `e2e/operacao-uso.spec.ts` › "Paradas no limite: a escola com cortes e a sem…". A asserção nova é `scrollWidth - clientWidth === 0` na região, no computador. O `relative` e o `ml-auto` são classes de leiaute sem condição, então a falta de bloco para eles está aceita. O documento registra que o e2e ficou vermelho antes do `relative` (sobravam 940 px).
- **Contagem pelo Grafana:** `infra/test/alerta-da-execucao-no-limite.int.test.ts:109-120` conta os `lastEvaluation` distintos que o Grafana informa, e não usa relógio. Isso segue o "prazo se prova dentro do teste". Se o `uid` faltar na resposta, a espera estoura e o teste fica vermelho, nunca verde por engano. O mesmo endpoint já é lido por `uid` em `regrasDaResposta`.
- **Mutação do YAML:** o bloco agora cita "volta ao normal 15 min depois", que roda a expressão lida do arquivo no `promtool`. Sem o `or (... unless ... offset 15m)`, as séries `nasce` (aos 4 min) e `zera` (aos 22 min) não disparam e o `promtool` falha. É uma prova de comportamento, melhor que o alvo anterior em `alertas.test.ts`.
- **Isolamento:** a parada de uma escola não entra na contagem da outra. Isso está explícito no nome do caso "no dia 15, A tem 2 hoje e 3 no mês e B, 1…", que já tinha as asserções de A e B.
- **Tabela de testes do documento:** a linha nova ("empate no mês") e a linha revista ("troca de página ou lista recarregada") citam testes que existem. A seção "Como testar" saiu dos números de linha errados e passou a citar os casos pelo nome.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `apps/api/src/operacao/painel/painel.repository.ts`: a mutação declarada troca o desempate para `desc`, mas não o remove. Sem `, t.tarefa`, a ordem dos empates fica com o `group by` e com a ordenação do Postgres, que pode devolver a ordem alfabética por acaso, e o teste pode passar mesmo sem a cláusula. Um segundo bloco que apague `, t.tarefa` mostraria se o teste pega isso. Se não pegar, uma quarta tarefa ajudaria.
2. `apps/web/src/operacao/pages/Uso.tsx:209`: a chave `escola.id` do `<li>` dos cartões no celular não é provada. O teste novo só renderiza a tabela (`useMediaQuery(MEDIA_MD)` verdadeiro). Um caso igual no modo cartão fecharia isso.
3. `infra/test/alerta-da-execucao-no-limite.int.test.ts:63`: `ultimaAvaliacao` não confere `resposta.ok`, ao contrário de `lerRegrasNoGrafana`. Hoje a espera tenta de novo e não esconde nada, mas a mensagem de falha seria mais clara com a conferência.

Arquivos relevantes:
- apps/api/test/painel-leitura.int.test.ts
- apps/web/src/operacao/pages/Uso.test.tsx
- apps/web/src/operacao/pages/Uso.tsx
- apps/web/src/operacao/components/ParadasNoLimite.tsx
- e2e/operacao-uso.spec.ts
- infra/test/alerta-da-execucao-no-limite.int.test.ts
- tasks/prd-agentes/10_task.md
