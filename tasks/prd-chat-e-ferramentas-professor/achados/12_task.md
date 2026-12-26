# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/12_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-22 21:31:05 · `tasks/prd-chat-e-ferramentas-professor/12_task.md`

VEREDITO: APROVADO
Escopo: respeitado. As subtarefas 12.1 a 12.6 estão feitas. PATCH, DELETE, `artefato_gerado` na leitura e tela ficaram de fora. `gerir_conversa` entrou sem rota, como a 12.4 pede.
Aderência à Tech Spec: ok. Rotas, cursor, limites, saídas e ausência de `requireAnoEmCurso` conferem com §4, §5 (itens 6 e 7) e §6. As duas divergências do `12_task.md` estão em `cenarios.md` §7. A da permissão está também na `techspec.md` §4, e a da cláusula de escola já cabe no §6 (defesa em profundidade).
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Recomendações:
- **Filtro repetido:** em `apps/api/src/assistente/conversa.repository.ts`, `propria()` ainda escreve à mão o mesmo filtro que `#daDona()` agora centraliza (escola, usuário, agente, não apagada). `#emUso()` e `#marcarAtualizada()` repetem o mesmo filtro, mais o ano. Convém reusar `#daDona()` antes de a 3.0 acrescentar PATCH e DELETE, para a cláusula de dono não divergir entre consultas.
- **Tarefa ainda aberta na lista:** em `tasks/prd-chat-e-ferramentas-professor/tasks.md`, a 12.0 e as subtarefas 12.1 a 12.6 seguem desmarcadas. Marcar no fechamento, no mesmo commit, como foi feito na 1.0, na 2.0 e na 8.0.
- **Instrução superada:** a "Armadilha" em "Como testar" do `12_task.md` (linha 75) ainda diz que a cláusula de escola não fica vermelha por mutação. A divergência registrada na linha 90 prova o contrário no repository. Uma remissão na linha 75 evita que a 3.0 copie a instrução antiga.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-22 21:32:33 · `tasks/prd-chat-e-ferramentas-professor/12_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (duas leituras do professor; nenhuma chamada de modelo, fila ou gravação)
Rate limit: ok (guarda global por usuário e escola; há caso de 429 com a colega do mesmo IP seguindo)
Fila e prioridade: ok (não se aplica, só leitura)
Concorrência: protegida (sem gravação; cursor por atualizada_em com microssegundos + id)
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica (usa thread_agente_lista_idx, já criado na 0080)
Métrica e alerta: ok (http.server.request.duration mede as rotas novas; sem alerta novo)
Bloqueantes: nenhum
```

**O que medi.** Usei um Postgres 18 descartável, com as migrations do repositório, 10 escolas e 600 mil mensagens analisadas. Depois entrou uma escola nova, sem `analyze`. O SQL das consultas foi transcrito à mão a partir do repository.

| Consulta | Escola | Índice escolhido | Custo |
|---|---|---|---|
| Lista, primeira página e página funda (professor com 2.000 conversas) | fora da estatística | `thread_agente_lista_idx`, 31 linhas lidas | 36 a 37 buffers, 0,1 ms |
| Resumo por id | fora da estatística | `thread_agente_lista_idx` | 41 buffers, 0,08 ms |
| Mensagens | na estatística | `mensagem_agente_thread_idx` | 8 a 18 buffers, menos de 0,1 ms |
| Mensagens | fora da estatística, 5 mil mensagens | `mensagem_agente_escola_id_idx`, descarta 4.990 linhas | 180 buffers, 0,6 ms |
| Mensagens | fora da estatística, 79 mil mensagens | `mensagem_agente_escola_id_idx`, descarta 78.990 linhas | cerca de 2.740 buffers, 8 a 10 ms |

O último plano não bloqueia por três motivos:
- A leitura é uma só, linear e presa à escola.
- Nos dois casos medidos fora da estatística, o plano da consulta anterior, com o filtro de ano, é o mesmo. Não é regressão desta tarefa.
- Depois do `analyze`, o plano volta ao índice da conversa.

Não rodei a suíte de integração. O resultado dos casos novos fica com o portão da tarefa.

**Recomendações:**
1. `apps/api/src/assistente/assistente.int.test.ts:1310`: o `EXPLAIN` da lista só mede com `analyze`. Como a consulta tem junção com `ano_letivo`, acrescente a medida com a escola fora da estatística, no padrão de `apps/api/src/entrega/entrega.int.test.ts:687`. O plano é bom, mas hoje só a minha sonda prova isso.
2. `apps/api/src/assistente/conversa.repository.ts:230`: o comentário diz que `(escola_id, thread_id, id)` serve a página. Com a escola fora da estatística, quem serve é `(escola_id, id)`, com filtro. Corrija o texto e acrescente um caso com limite de linhas lidas para `anteriores`. Passar o id como valor, em vez de subconsulta, não muda o plano (medido).

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-22 21:33:22 · `tasks/prd-chat-e-ferramentas-professor/12_task.md`

```
VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova nem migration nesta tarefa. As lidas pelas queries, thread_agente e mensagem_agente,
  têm escolaId, anoLetivoId, id UUID e FK composta com a escola. ano_letivo entra só pelo join, por escola e id.
Queries verificadas: ConversaRepository.#daDona, consultaDaLista/lista, resumo e anteriores (apps/api/src/assistente/conversa.repository.ts).
  - Escola e dono vêm do contexto autenticado. O filtro de ano saiu por decisão da spec (RF4).
  - Em proposta.command.ts, `anteriores` recebe o threadId de perguntaDaChave, que continua presa ao ano, à escola e ao dono.
  - O cursor só carrega data e id, e só restringe dentro de #daDona. O ?antes de outra conversa não sai da conversa pedida.
  - Os schemas de consulta são estritos: escolaId e usuarioId na lista dão ENTRADA_INVALIDA, com teste.
  - Conversa alheia, apagada, de outro agente, inexistente ou com id malformado responde o mesmo 404.
  - rede, coordenador e aluno têm `nunca` em listar_conversas e gerir_conversa. Não há @Unscoped() no módulo.
Teste de isolamento: presente e efetivo (conferido por leitura; não executei as mutações)
  - Sem a cláusula de escola em #daDona, quebra "no contexto de outra pessoa, a colega ou a escola B com o usuário da dona...".
  - Sem a de usuário, quebram esse mesmo caso e o da lista alheia.
  - Sem #daDona em `resumo`, quebra "a leitura pelo id da conversa alheia...", que compara o corpo com o do inexistente.
  - As duas cláusulas de escola sem mutação (join de ano_letivo e mensagem_agente) são defesa em profundidade, cobertas pela FK composta.
Bloqueantes: nenhum
Recomendações:
  - Não rodar assistente.int.test.ts em paralelo no mesmo worktree. Rodei o arquivo 6 vezes: 3 passaram com 89/89, as 3 últimas,
    e 3 falharam (1, 9 e 5 casos). As falhas foram na fila, no modelo falso e no limite de IA, nunca nos casos novos da 12.0.
    Vi outra execução do mesmo arquivo ativa no mesmo ambiente. A causa provável é essa concorrência, mas não a isolei.
    Vale rodar a suíte sozinha no portão final.
```

Contratos, matriz, arquitetura e a guarda de repositories com escopo passaram (198/198).

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-22 21:34:34 · `tasks/prd-chat-e-ferramentas-professor/12_task.md`

VEREDITO: APROVADO

**Caminhos de escrita em Nota:** nenhum. Não existe tabela, entidade nem insert de `Nota` no repositório; `lancadaPor` só aparece em comentário, em `packages/shared/src/importacao/contratos.ts:12` e `:15`. A tarefa só acrescenta duas leituras (GET). Todos com autor humano? Sim, por ausência de caminho.

**Decisão autônoma sobre aluno:** ausente. As rotas novas devolvem só a conversa do professor com o Assistente, sem dado estruturado de aluno.

**Aprovação registrada:** ok. Nenhuma saída nova de IA chega ao aluno. A leitura por id mostra ao próprio professor o que já estava gravado, com `autor: 'agente'` preservado. A exceção do tutor (D47) não foi estendida a outro agente.

**Supervisão do tutor:** ok. O módulo do tutor não foi tocado.

**Autonomia declarada e visível:** sim. Nenhum agente nem função mudou. Com a função suspensa, enviar segue recusado e só a leitura continua, como manda a Tech Spec §5, item 7, com teste.

**Medir o professor não é vigiar (regra 70, itens 8 e 9; D45, D64):** ok.
- **Matriz:** `listar_conversas` e `gerir_conversa` são `nunca` para rede, coordenação e aluno, e `proprio` só para o professor. A expectativa foi escrita à mão.
- **Dono da conversa:** `#daDona()` filtra por escola, usuário, agente e não apagada, na lista, no resumo e nas mensagens. Tirar o filtro de ano não abriu a conversa a mais ninguém.
- **Resposta ao alheio:** a coordenação recebe na leitura por id a mesma resposta do inexistente, também para conversa de ano encerrado. Há um caso de teste por pessoa.
- **Saída:** sem `usuarioId`, execução nem consumo. Não há contagem, uso nem adoção por professor.
- **Sentinela:** o teste que lista quais arquivos da API tocam a conversa do professor segue passando, sem módulo de coordenação, governança ou Analista.

**D55:** ok. Nenhum campo, tela ou prompt novo traz nota, conceito ou devolutiva. O título da conversa sai do texto do professor, não de modelo.

**Testes que rodei:**
- `assistente.int.test.ts`: 89 de 89, numa execução sem outra rodada de integração ao mesmo tempo.
- Matriz, contratos e as duas guardas da D55: 178 de 178.
- Três execuções anteriores do `assistente.int.test.ts` tiveram 5 ou 6 falhas, e o conjunto mudava a cada vez. Na terceira confirmei outra rodada simultânea no mesmo ambiente de teste. As falhas são compatíveis com um processo consumindo o job do outro; não as atribuo ao diff.

**Bloqueantes:** nenhum.

**Recomendações:**
- **Comentário desatualizado:** o cabeçalho de `apps/api/src/assistente/assistente.controller.ts` diz que coordenação e aluno recebem `SEM_PERMISSAO`. O que sai para o cliente, e o que os testes exigem, é 404 `NAO_ENCONTRADO`. O bloco já foi editado nesta tarefa e vale acertar.
- **Para a 6.0 (tela):** a conversa reaberta, inclusive a de ano encerrado, precisa manter o selo de IA nas mensagens do agente (regra 70, item 4a).
- **Para o processo:** revisores rodando `--project integracao` em paralelo no mesmo andar geram falha falsa. Convém rodar em fila ou com ambiente separado por revisor.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-22 21:34:57 · `tasks/prd-chat-e-ferramentas-professor/12_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum novo. As duas rotas passam a mostrar ao próprio professor o título, a data, o ano letivo e as mensagens das conversas dele, também as de anos encerrados. O título e o texto podem trazer nome de aluno, o que o mapa de dados já declara.

**Fora da tabela de dados do docs/lgpd.md:** nada. A linha 70 cobre `thread_agente` e `mensagem_agente`, com finalidade e retenção.

**Autorização por objeto:** ok.
- Lista, resumo e mensagens filtram por escola, dono, agente e não apagada (`apps/api/src/assistente/conversa.repository.ts`, `#daDona`), com o escopo vindo da sessão.
- Trocar o id na URL não abre a conversa alheia. Colega, coordenação, aluno e professora de outra escola recebem o mesmo corpo do id inexistente, inclusive em conversa de 2025.
- O `antes` com mensagem de outra conversa não sai da conversa pedida.
- O cursor não dá acesso: só carrega data e id, é validado antes do banco, e o filtro de dono vale em toda página.
- Na matriz, as duas ações novas são `proprio` só para o professor e `nunca` para rede, coordenação e aluno.

**DTO:** explícito e estrito, sem `usuarioId`, `escolaId`, execução nem consumo, com teste de contrato. As respostas saem com `no-store`.

**Logs:** limpos. Nenhum log novo, e não achei registro de URL nem de consulta no código da API. O filtro de erro não leva a mensagem da exceção à resposta nem ao log.

**Auditoria:** não se aplica, porque o professor lê a própria conversa. Não existe rota de leitura por coordenação ou rede.

**Envio externo:** nenhum. O diff não chama modelo.

**Ciclo de vida:** a leitura de anos anteriores não escapa dos controles. A troca de nome da eliminação e o expurgo filtram por escola, e não por ano, e alcançam título e mensagens. A sessão da escola em que a pessoa foi desativada recebe 401.

**Seed/fixture:** sintético.

**Testes que rodei:**
- `contracts.test.ts` e `matriz.test.ts`: 62 de 62.
- Bloco "a lista e a leitura por id (F7, 12.0)": 21 de 22 na única execução completa. Falhou o caso do 429.
- Caso do 429 sozinho: falhou 3 de 5 vezes, e depois passou 6 de 6 quando esperei não haver outro vitest ativo antes de cada execução.
- A causa provável é interferência entre execuções. `zerarLimiteDePedidosDeIa` (`apps/api/test/escola-assistente.fixture.ts:172`) apaga os contadores de limite de todos os usuários no Redis de teste, que as execuções dos revisores compartilham. Encontrei outra execução do mesmo arquivo ativa ao investigar, mas não a confirmei no instante de cada falha. Não tratei como defeito do limite.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `apps/api/test/escola-assistente.fixture.ts:172`: apagar só os contadores dos usuários da própria bancada, ou usar um Redis por execução. Do jeito atual, o teste do 429 (`assistente.int.test.ts:1301`) pode reprovar por engano quando há execuções em paralelo.
2. `docs/lgpd.md:70`: registrar que, desde a 12.0, o professor relê as conversas de anos encerrados, só para leitura e até o prazo de retenção. É a resposta pronta se a escola perguntar por que um texto do ano anterior ainda aparece.

## test-engineer · 1ª rodada · APROVADO · 2026-12-22 21:35:37 · `tasks/prd-chat-e-ferramentas-professor/12_task.md`

```
VEREDITO: APROVADO
```

**Cenários exigidos:** as 21 linhas da tabela "Testes que provam a regra" da 12.0 e as linhas (12.0) do `cenarios.md` §1.
- **Caminho feliz:** ordem da lista, 60 conversas em duas páginas, leitura por id com a proposta.
- **Borda:** empate de data, um microssegundo de diferença, `limite`, cursor adulterado, virada de ano, escola sem ano em curso, função suspensa.
- **Permissão:** coordenação, aluno, colega, fim do vínculo.
- **Isolamento:** escola B ativa e contexto cruzado no repository.
- **Carga:** 429 por pessoa e `EXPLAIN` da lista.

**Cobertos:** todos, cada um com um caso que existe pelo nome citado.
- **Asserções:** conferem ids, ordem, corpo da recusa e chaves da saída, não só o status. A recusa do alheio é comparada com a do inexistente, por pessoa e nos dois anos.
- **Mutações:** conferi os blocos contra o diff, por leitura, sem reaplicá-los. Cada um chega à cláusula que diz provar. `--faltando` lista 5 linhas, todas com motivo aceitável no documento.
- **Proibidos:** nenhum `.skip`, teste comentado, mock que esconda a regra ou provedor pago.
- **Concorrência:** as duas rotas só leem, então não há operação dupla a provar aqui. As corridas de apagar e renomear são da 3.0.

**Execução**
- `contracts.test.ts` e `matriz.test.ts`: 62 de 62.
- `assistente.int.test.ts`: 89 de 89 na terceira rodada, sem outro `vitest` ativo antes nem depois.
- **As duas primeiras rodadas desse arquivo ficaram vermelhas**, com 10 e 8 falhas:
  - Na primeira, vi outras execuções do mesmo arquivo no mesmo ambiente `educa-teste-2`. O único caso da 12.0 que falhou foi o do 429. `zerarLimiteDePedidosDeIa` (`apps/api/test/escola-assistente.fixture.ts:173`) apaga `rl:u:*` de todo o Redis antes de cada caso, o que explica o contador zerado.
  - Na segunda, os 22 casos da 12.0 passaram. As 8 falhas foram em testes antigos que usam o modelo de mentira, o que combina com outro processo consumindo a fila. Não confirmei sobreposição nessa rodada.
  - Atribuo as falhas ao ambiente dividido, e não ao código da tarefa. É inferência, apoiada na rodada isolada verde.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Processo:** revisores em paralelo não deveriam rodar o mesmo arquivo de integração no mesmo ambiente. O resultado é vermelho falso, e um verde nessas condições também vale menos. Um revisor roda, ou cada um usa o seu ambiente.
2. **Mutação da lista por ano:** o `cenarios.md` §1 (RF4) cita "filtrar a lista pelo ano em curso", mas os blocos com `requireAnoEmCurso()` só cobrem o resumo e as mensagens. O caso "a lista traz a de ano encerrado" já ficaria vermelho; falta só o bloco em `consultaDaLista`.
3. **Página que se move:** falta um caso em que uma conversa recebe mensagem entre a primeira e a segunda página. As demais não podem se repetir nem sumir. Pode entrar na 6.0, com a tela.
4. **`limite` não inteiro:** `1.5` e `abc` não têm caso. O `.int()` de `packages/shared/src/assistente/conversa.ts` pode sair sem nenhum teste falhar.

**Arquivos principais:**
- `apps/api/src/assistente/assistente.int.test.ts`
- `apps/api/src/assistente/conversa.repository.ts`
- `apps/api/src/assistente/cursor-da-lista.ts`
- `packages/shared/src/assistente/conversa.ts`
- `tasks/prd-chat-e-ferramentas-professor/12_task.md`

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-22 21:57:41 · `tasks/prd-chat-e-ferramentas-professor/12_task.md`

VEREDITO: APROVADO

Auditei só o diff da 2ª rodada e o que ele afeta. A árvore atual é idêntica ao commit comparado, inclusive os dois arquivos ainda sem rastreio. Conferi por leitura: não rodei testes nesta rodada, para não gerar vermelho falso no ambiente que os revisores dividem.

**Campos pessoais tocados:** nenhum novo. A saída das rotas e os contratos não mudaram desde a 1ª rodada.

**Fora da tabela de dados do `docs/lgpd.md`:** nada. A linha 70 segue cobrindo `thread_agente` e `mensagem_agente`, com finalidade e retenção.

**Autorização por objeto:** ok.
- **Filtro de dono:** em `apps/api/src/assistente/conversa.repository.ts`, `#emUso`, `propria` e `#marcarAtualizada` passaram a usar `#daDona()`. São as mesmas cláusulas de antes: escola, usuário, agente e não apagada, com escola e usuário vindos da sessão.
- **Filtro de ano:** `#emUso` e `#marcarAtualizada` mantêm `requireAnoEmCurso()`. `propria` já não filtrava por ano antes, e o comentário dela explica o motivo.
- **Resposta ao alheio:** o comentário do `assistente.controller.ts` agora diz `NAO_ENCONTRADO` para coordenação e aluno. É o que os testes exigem (`assistente.int.test.ts:1297` e `:1300`).

**Logs:** limpos. O diff não traz log novo. O resumo do plano, usado nas mensagens de falha do teste, só tem nome de tabela, índice, condição e contagem, com dado sintético.

**Auditoria:** não se aplica, porque o professor lê a própria conversa. Não existe rota de leitura por coordenação ou rede.

**Envio externo:** nenhum novo.

**Seed/fixture:** sintético. O caso novo do `EXPLAIN (ANALYZE)` usa ids aleatórios, sem nome nem texto, dentro de uma transação que termina em `rollback`.

**Correções exigidas na 1ª rodada:** nenhuma. As duas recomendações que fiz têm destino registrado:
- **Contadores do Redis de teste:** no `TODO.md`, com dono.
- **Releitura de anos encerrados no `docs/lgpd.md`:** na `13_task.md`, linhas 18 e 19, como contexto da subtarefa 13.3.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **`tasks/prd-chat-e-ferramentas-professor/13_task.md:25`:** o texto da subtarefa 13.3 só fala da retenção na linha da conversa. A releitura de anos encerrados está apenas no "Contexto necessário". Inclua-a na própria 13.3, para não se perder quando a caixa for marcada.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-22 21:57:44 · `tasks/prd-chat-e-ferramentas-professor/12_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum no diff da rodada — todos com autor humano? sim (sem caminho de escrita)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nenhuma saída nova de IA chega ao aluno; a exceção do tutor, D47, não se estendeu a outro agente)
Supervisão do tutor: ok (módulo não tocado)
Autonomia declarada e visível: sim (nenhum agente, função ou nível mudou)
Bloqueantes: nenhum
Recomendações: nenhuma nova
```

Auditei o diff desde a 1ª rodada e o que ele afeta. A 1ª rodada não tinha correção exigida.

**Conversa do professor fora do alcance da coordenação (regra 70, item 8)**
- Em `apps/api/src/assistente/conversa.repository.ts`, `#emUso`, `propria` e `#marcarAtualizada` passaram a usar `#daDona()`. O filtro é o mesmo de antes: escola, usuário, agente e não apagada.
- O ano em curso continua exigido em `#emUso` e em `#marcarAtualizada`. `propria` já não filtrava por ano.
- A troca não abre a conversa a mais ninguém. A gravação segue presa ao dono e ao ano por `#exigirDono`.

**Recomendações da 1ª rodada**

| Recomendação | Situação |
|---|---|
| Comentário do controller sobre a resposta à coordenação e ao aluno | Corrigido. O texto agora diz `NAO_ENCONTRADO`, como faz `packages/core/src/permissao/permissao.guard.ts:29`. |
| Selo de IA na conversa reaberta (item 4a) | Registrada em `6_task.md`, para a tarefa da tela. |
| Revisores em paralelo no mesmo ambiente de teste | Registrada no `TODO.md`. |

**D55, D45 e D64:** o diff não traz campo, tela ou prompt com nota, conceito ou devolutiva, nem indicador de uso por professor.

**Testes:** rodei a matriz de permissão e a guarda de discursiva fora da IA, e passaram 144 de 144. Não rodei `assistente.int.test.ts` nesta rodada, porque o ambiente é dividido e havia outro vitest ativo. Os casos novos dele eu conferi só por leitura.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-22 21:57:54 · `tasks/prd-chat-e-ferramentas-professor/12_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova nem migration no diff. As lidas ou gravadas, `thread_agente`, `mensagem_agente` e `ano_letivo` (só no join), não mudaram desde a 1ª rodada.

**Queries verificadas**, em `apps/api/src/assistente/conversa.repository.ts`:
- `propria`, `#emUso` e `#marcarAtualizada` passaram a usar `#daDona()`. O filtro é o mesmo de antes: escola e usuário da sessão, agente e não apagada.
- `#emUso` e `#marcarAtualizada` mantêm o ano por `requireAnoEmCurso()`. `propria` segue sem ano, como antes, e quem chama confere depois.
- `consultaDaLista`, `resumo` e `anteriores` não mudaram de cláusula. Em `anteriores` só o comentário mudou.
- No controller, só o comentário mudou. Ele agora confere com `packages/core/src/permissao/permissao.guard.ts:29`, que responde `NAO_ENCONTRADO`.
- Não há `@Unscoped()` novo nem `escolaId` aceito do cliente.

**Teste de isolamento:** presente e efetivo.
- A cláusula de escola agora vive num ponto só. Sem ela, quebra o caso "no contexto de outra pessoa, a colega ou a escola B com o usuário da dona...". Conferi por leitura; não apliquei as mutações.
- Rodei os casos de isolamento, a paginação com mensagem no meio e o `EXPLAIN` fora da estatística: 13 de 13, sem outro vitest ativo no início.
- `repositories-com-escopo` e `architecture`: 136 de 136.
- Não rodei `assistente.int.test.ts` inteiro. O resultado completo fica com o portão.

**Bloqueantes:** nenhum. A 1ª rodada não exigiu correção. A recomendação que deixei, sobre revisores rodando em paralelo no mesmo ambiente, está registrada no `TODO.md`.

**Recomendações:**
- `apps/api/src/assistente/conversa.repository.ts:156`: `#exigirDono` é a única consulta de thread por id que ainda escreve o filtro de dono à mão. O escopo está correto. A diferença é não conferir `apagadaEm`, e o teste "a data só sobe em conversa do Assistente..." fixa que a conversa apagada da própria pessoa aceita a gravação. Vale um comentário dizendo que é de propósito, para a 3.0 não trocar por `#daDona()` sem perceber a mudança.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-22 21:58:01 · `tasks/prd-chat-e-ferramentas-professor/12_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (duas leituras do professor; sem chamada de modelo, fila ou gravação nova)
Rate limit: ok
Fila e prioridade: ok (não se aplica)
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (sem caminho quente nem alerta novo neste diff)
Bloqueantes: nenhum
Recomendações:
- apps/api/src/assistente/assistente.int.test.ts:1337: o caso com a escola fora da estatística mede só a primeira página. Rode também com cursor, como já faz o caso da linha 1366. Não bloqueia: na 1ª rodada medi a página funda fora da estatística, pelo mesmo índice, com 31 linhas lidas.
```

**O que auditei:** só o diff desde a 1ª rodada, que não tinha deixado correção exigida.

- **Consultas do repository:** `#emUso`, `propria` e `#marcarAtualizada` passaram a usar `#daDona()`. As condições são as mesmas de antes (escola, dono, agente, não apagada e o ano onde já havia), e o `for update` e o `greatest` continuam. O plano e a concorrência não mudam.
- **Recomendação 1 da 1ª rodada:** atendida. O caso novo exige `thread_agente_lista_idx` com escola e usuário na condição, no máximo 200 linhas lidas e nenhuma descartada por filtro.
- **Recomendação 2 da 1ª rodada:** o comentário de `anteriores` foi corrigido. O caso de linhas lidas das mensagens está no `TODO.md`, com dono e motivo, e não é regressão desta tarefa.

**O que executei:** os dois casos de `EXPLAIN` e o da conversa que muda de posição entre as páginas. Os 3 passaram, sem outra execução de integração em paralelo. Não rodei os outros 88 casos do arquivo.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-22 21:58:07 · `tasks/prd-chat-e-ferramentas-professor/12_task.md`

VEREDITO: APROVADO

**Escopo:** respeitado. Do código de produto, a rodada só mexe em `conversa.repository.ts` e num comentário do controller. O resto são dois casos de teste novos, consultas a mais no caso do `limite` e documentos. As notas em `6_task.md` e `13_task.md` só registram recomendações, sem adiantar código dessas tarefas.

**Aderência à Tech Spec:** ok. Confere com §4 e com o cursor, os limites e as saídas definidos ali. As duas divergências do `12_task.md` seguem registradas em `cenarios.md` §7, e a da permissão também em `techspec.md` §4. A rodada não trouxe divergência nova.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo). Não rodei os testes de novo.

**Correções exigidas na 1ª rodada:** nenhuma. Das minhas três recomendações, duas foram feitas:
- **Filtro repetido:** `propria()`, `#emUso()` e `#marcarAtualizada()` agora usam `#daDona()`. As cláusulas são as mesmas de antes: escola, dono, agente, não apagada e, onde havia, o ano.
- **Instrução superada:** a "Armadilha" do `12_task.md` foi corrigida.

A terceira continua pendente e está abaixo.

**Bloqueantes:** nenhum.

**Recomendações:**
- **Tarefa ainda aberta na lista:** em `tasks/prd-chat-e-ferramentas-professor/tasks.md:30-36`, a 12.0 e as subtarefas 12.1 a 12.6 seguem desmarcadas. A recomendação da 1ª rodada também não aparece em "Recomendações sem aplicar" do `12_task.md`. Marcar no fechamento, no mesmo commit.
- **Filtro diferente sem explicação:** em `apps/api/src/assistente/conversa.repository.ts:151-158`, `#exigirDono` ainda escreve o filtro à mão e não confere `apagadaEm`, ao contrário de `#daDona()`. Isso já era assim antes da tarefa. Se for de propósito, para a resposta em andamento não falhar quando a conversa é apagada no meio, vale uma linha de comentário antes de a 3.0 criar o DELETE. Sem ela, alguém pode trocar por `#daDona()` achando que é só limpeza.
- **Linha comprida:** o comentário em `apps/api/src/assistente/assistente.controller.ts:19` ficou bem mais longo que os vizinhos. Quebrar no mesmo limite.

## test-engineer · 2ª rodada · APROVADO · 2026-12-22 22:01:29 · `tasks/prd-chat-e-ferramentas-professor/12_task.md`

```
VEREDITO: APROVADO
```

Auditei o diff desde a 1ª rodada, que não tinha deixado correção exigida.

**Cenários exigidos:** os da 1ª rodada, mais o que este diff trouxe:
- a página que se move entre duas leituras;
- `limite` não inteiro;
- o plano da lista com a escola fora da estatística;
- as três consultas que passaram a usar `#daDona()` (`propria`, `#emUso`, `#marcarAtualizada`).

**Cobertos:** todos.
- **Página que se move:** `assistente.int.test.ts:1110` confere os ids exatos da segunda página, com uma conversa já mostrada e outra ainda não mostrada subindo. Uma paginação por deslocamento deixaria o caso vermelho.
- **`limite` 1.5 e abc:** estão no caso do `limite` (linha 1148), e o `.int()` ganhou bloco de mutação.
- **`EXPLAIN (ANALYZE)`:** a linha 1337 exige o índice, escola e usuário na condição, no máximo 200 linhas lidas e nenhuma descartada. Há 4.000 conversas de colegas na mesma escola, então perder o filtro de usuário no índice apareceria.
- **Filtro reusado:** a troca por `#daDona()` mantém as mesmas cláusulas. Cada consulta tem bloco para o dono e para o id ou o ano. A exceção é o ano em `#marcarAtualizada`, com motivo aceitável, porque `#exigirDono` já o confere antes.
- **Mutação da lista por ano:** o bloco que faltava em `consultaDaLista` entrou e chega à cláusula.
- **Blocos novos:** conferi os oito por leitura, sem reaplicá-los. Cada caso citado existe e ficaria vermelho pelo motivo certo.
- **`--faltando`:** lista 5 linhas, todas com motivo no documento.
- **Tabela de testes:** os dois itens novos, juntados por ponto e vírgula, têm cada um o seu caso.
- **Proibidos:** nenhum `.skip`, teste comentado, mock que esconda a regra ou provedor pago.
- **Concorrência:** as rotas novas só leem. A trava do envio contra o apagar segue provada na linha 746.

**Execução:** `assistente.int.test.ts` passou com 91 de 91, sem outro vitest ativo logo antes nem logo depois.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Contagem no documento:** a seção "Mutações" do `12_task.md` diz "8 com motivo", mas a prosa traz 9 cláusulas. Só o número precisa de acerto.
2. **Nome do caso do `limite`:** o título ainda cita só 51 e 0, e o caso agora também cobre `1.5` e `abc`. Se mudar o título, mude junto a tabela e mantenha o começo "o `limite` da lista vai até 50", que os blocos de mutação usam.

**Arquivos principais:**
- `apps/api/src/assistente/assistente.int.test.ts`
- `apps/api/src/assistente/conversa.repository.ts`
- `packages/shared/src/assistente/conversa.ts`
- `tasks/prd-chat-e-ferramentas-professor/12_task.md`
