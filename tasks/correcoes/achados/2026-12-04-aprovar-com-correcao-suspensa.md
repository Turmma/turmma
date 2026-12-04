# Achados das revisões — `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-04 08:34:57 · `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration. `packages/core/src/db/schema/entrega.ts` mudou só no docblock. A `suspensao_de_funcao`, que já existia, tem `escola_id`.

Queries verificadas:
- `packages/core/src/ia/suspensao.repository.ts`, `estaSuspensa`: a escola vem de `requireEscolaId()`, lida do contexto autenticado. Não há parâmetro que traga a escola, e o repository agora recebe `tx`.
- `apps/api/src/atividade/correcao/correcao.service.ts:270-273`: a ordem é alcance (`lockLote`, que filtra por `escolaId` e `anoLetivoId` do contexto), depois estado, depois suspensão. Quem não alcança o lote continua recebendo `NAO_ENCONTRADO` antes de qualquer `FUNCAO_SUSPENSA`. Assim a resposta não revela que existe lote de outra escola.
- `POST /v1/entregas/:id/aprovar-lote` não recebe `escolaId` do corpo nem da query. Os pedidos do e2e mostram corpo `{}`.
- Na web, `Aprovar.tsx` passou a ler `timeQueryOptions`, endpoint que já existia e que tem escopo pelo token. Nenhum `escolaId` sai do cliente.
- Não houve mudança em id (continua UUID), em agregado de rede nem em `@Unscoped()`.

Teste de isolamento: presente e efetivo. O caso de `correcao.int.test.ts` "a suspensão de outra função, e a da correção em outra escola, não seguram a aprovação" quebra se a cláusula `escolaId` sair de `estaSuspensa`: a suspensão da outra escola passaria a valer e a resposta seria 409 em vez de 200. A ordem alcance antes da suspensão também está coberta. Com `aprovarLote(randomUUID())` e a função suspensa, a resposta esperada é 404. Se a checagem de suspensão viesse antes do `lockLote`, viria 409 e o teste quebraria.

Bloqueantes: nenhum

Recomendações:
- Em `apps/api/src/atividade/correcao/correcao.int.test.ts`, no caso que suspende a função: além do `randomUUID()`, testar também o id de um lote real de outra escola, com as duas escolas suspensas, e esperar 404 `NAO_ENCONTRADO`. Isso prova o item 6 da regra 10 com um registro que existe, e não só com um id que não existe.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 08:35:23 · `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: só `POST /v1/entregas/:id/aprovar-lote` (`CorrecaoService.aprovarLote`, apps/api/src/atividade/correcao/correcao.service.ts:264), com o autor tirado da sessão. `EntregaService.decidir` continua recusando aprovar lote (`ENTRADA_INVALIDA`) e serve só para rejeitar. Nenhum job, worker, seed ou webhook chama `aprovarLote`: a busca em apps/api/src, apps/worker/src e packages/core/src não acha outro chamador além do controller. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente. A correção deixa a regra mais rígida: com a função suspensa, o lote pendente não se aprova. Ninguém decide pelo professor, e rejeitar continua sendo um ato dele.

Aprovação registrada: ok. A recusa (`FUNCAO_SUSPENSA`) vem depois de conferir se a pessoa alcança o lote e se ele ainda está pendente, e não grava validação, aprovação nem auditoria. O teste confere as três coisas e também que o aluno continua sem diagnóstico (404) (apps/api/src/atividade/correcao/correcao.int.test.ts, caso "com a função suspensa na escola o lote pendente não se aprova…"). O lote aprovado antes continua valendo quando o recorrigido fica preso, e retomada a função a aprovação volta.

Supervisão do tutor: ok. A tarefa não mexe no tutor.

Autonomia declarada e visível: sim. Em /coordenacao/agentes aparecem "Faz e avisa", "Alto risco: tem avaliação de impacto" e "Suspensa nesta escola desde 04/12/2026, 08:33", todos em português comum (foto `coordenacao--…-button-name-Suspender-Correção-de-objetiva--computador.png`). Antes de confirmar, o diálogo diz o que a suspensão faz: "A correção que está esperando o professor não pode ser aprovada enquanto durar a suspensão: só rejeitada", e avisa que fica na auditoria (foto `coordenacao--…-Correção-de-objetiva--computador.png`; o texto vem de apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:225 e :234).

O que as fotos mostram, item a item da regra 70:
- **Revisar a correção.** O selo "IA" está ao lado do Assistente · correção de objetiva. O aviso de suspensão fica no alto, com quem suspendeu e com quem falar. O botão "Aprovar 1 correção" aparece desligado, com o motivo ao lado: "A aprovação está parada: a função está suspensa nesta escola". "Rejeitar a correção" continua ligado e do mesmo tamanho, o que atende a D59. Não aparece nota nem conceito, só o diagnóstico de objetiva, que a D55 permite (fotos `professora--professor-aprovar-…--computador.png` e `--celular-1.png`; código em apps/web/src/areas/professor/atividades/Aprovar.tsx:342-343, :418 e :529).
- **O que o Assistente fez.** A entrega pendente da correção diz "Esta correção não pode ser aprovada enquanto isso: só rejeitada.", e a adaptação continua aprovável, como antes (foto `professora--professor-time-assistente--tab-name-Esperando--celular.png`; código em apps/web/src/areas/professor/artefatos/entregas.ts:61).
- **Lista "O que a IA nunca faz".** Continua intacta na escola vazia (foto `vazia--coordenacao--…--celular-2.png`).
- **Itens 7 a 9.** Nada de vigilância, ranking de professor ou métrica sobre ele entra com o diff.

A janela de corrida existe e está documentada na AIA 6.5: uma suspensão confirmada depois da leitura feita dentro da transação não alcança aquele pedido. Ela é aceitável, porque a aprovação continua sendo humana e registrada.

Bloqueantes: nenhum

Recomendações:
- A divergência da adaptação, que já está no TODO.md, deve ser decidida antes do primeiro aluno real. A AIA da adaptação, 1.7 e 1.9, diz "só rejeitada", e `EntregaService.decidir` (apps/api/src/entrega/entrega.service.ts:36-38) aprova. É a mesma contradição desta tarefa, em outra função.
- O lote de prova no papel também passa por `aprovarLote` e, com a correção suspensa, agora fica preso. Isso está de acordo com a AIA 1.10 ("o que vale de 1.1 a 1.9 continua valendo"). Mesmo assim, a linha "Papel: ler, conferir, lançar | continua" da tabela 6.5 de docs/aia/correcao-de-objetiva.md pode deixar explícito que a aprovação do lote do papel também espera a função voltar, para a coordenação não ler o contrário.
- Na foto `professora--professor-aprovar-…--computador.png`, a barra presa cobre as abas Destaques, Outras e Resumo. É qualidade visual e fica com o `frontend-reviewer`, mas a aba "Abra este antes de aprovar" é o caminho da validação efetiva (D56), por isso vale a atenção.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 08:35:27 · `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (a aprovação do lote é feita pelo professor, uma vez por atividade. A mudança não toca login, tutor, sala, prova online, fila nem migration.)
Rate limit: ok (a mudança não cria rota nem limite)
Fila e prioridade: ok (nenhum job novo; a recusa é uma consulta dentro do request que já existia)
Concorrência: protegida (a consulta da suspensão vem depois de `lockLote`, dentro da mesma transação, em `apps/api/src/atividade/correcao/correcao.service.ts:273`. Dois cliques continuam caindo em `ENTREGA_JA_DECIDIDA`, e a consulta não pede uma segunda conexão do pool com a linha travada.)
Índice e paginação: ok (`SuspensaoRepository.estaSuspensa` filtra por `escola_id`, `funcao` e `retomada_em is null`, com `limit 1`. O índice único parcial `suspensao_de_funcao_uma_vigente` cobre essa consulta, em `packages/core/src/db/schema/suspensao-de-funcao.ts:38`. A escola vem do contexto. Não há listagem nova.)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum caminho quente novo; a rota mantém a medição que já tinha)
Bloqueantes: nenhum
Recomendações:
- O check está em `apps/api/src/atividade/correcao/correcao.service.ts:274`. Se a coordenação suspender a função enquanto a aprovação está aberta, ainda depois da consulta da suspensão e antes do commit, o lote se aprova. Isso acontece porque gravar a suspensão não disputa a trava do lote. O efeito é aceitável, porque a suspensão vale dali em diante. Mas o comentário da linha 273 promete mais do que isso. Vale dizer nele que a consulta só vê suspensão já confirmada no momento em que roda, para ninguém tratar isso depois como garantia de exclusão.
- `apps/web/src/areas/professor/atividades/Aprovar.tsx:216` passou a pedir `GET /v1/time` a cada vez que a tela abre. A chave é a mesma das outras telas, então o cache do TanStack Query ajuda. Como a tela não precisa do dado logo, um `staleTime` curto em `timeQueryOptions` evita ler de novo ao navegar entre lotes. A recusa `FUNCAO_SUSPENSA` já invalida a consulta de qualquer forma.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 08:35:31 · `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum. A tarefa não cria coluna, migration nem campo de DTO. `GET /v1/time`, que a tela do lote passa a ler, devolve só o catálogo de funções e `suspensa: boolean`, sem autor nem motivo da suspensão (`packages/shared/src/time/time.ts:21`). O código `FUNCAO_SUSPENSA` (409) já existia.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok.
- Em `apps/api/src/atividade/correcao/correcao.service.ts:269-272`, a ordem das conferências é esta: primeiro o alcance (`lockLote`, que devolve `NAO_ENCONTRADO`), depois o estado (`ENTREGA_JA_DECIDIDA`), por último a suspensão. A suspensão não revela que o lote existe para quem não o alcança, e o teste prova isso com um id aleatório que recebe 404 (`correcao.int.test.ts:34-35`).
- `SuspensaoRepository(tx)` lê a escola do contexto (`requireEscolaId()`), não de argumento. A suspensão de outra escola não segura a aprovação, e há teste para isso (`correcao.int.test.ts`, "a suspensão de outra função, e a da correção em outra escola…").

**Logs:** limpos. A tarefa não acrescenta nenhum log. O erro sai curto e tipado, sem dado no corpo.

**Auditoria:** presente onde a regra exige. Na recusa nada é gravado: nem validação, nem aprovação, nem `lote.aprovado`, e o teste confere isso (`correcao.int.test.ts:31-32`). Uma aprovação recusada não está entre as ações que a regra 20, item 10, obriga a auditar. A rejeição continua pelo `EntregaService.decidir`, com a auditoria `entrega.decidida` que já existia. A suspensão continua auditada, e o diálogo diz isso na foto `coordenacao--...--Suspender-esta-função-Correção-de-objetiva--computador.png`.

**Envio externo:** nenhum. A tarefa não toca provedor de IA nem `ExecucaoAgente`.

**Seed/fixture:** sintético. Os testes usam `turmaNova()` e `Lista sintética ${randomUUID()}`. Nas fotos aparecem só nomes sintéticos com sufixo aleatório: "Colégio sintético da vitrine cheia 91595767", "Professora Sintética Helena 8f0ece8e", "Aluno Sintético Caio 8f0ece8e", "Coordenadora sintética eb3efc16".

**Fotos da tela, conferidas para a regra 20:**
- `professora--professor-aprovar-01a240d2-...--computador.png` e `--celular-1.png`: o aviso novo (`apps/web/src/areas/professor/atividades/Aprovar.tsx:418`, texto em `aprovar.ts:332`) e o motivo ao lado do botão (`aprovar.ts:335`) não mostram dado de pessoa. Não dizem quem suspendeu nem por quê. O nome de aluno que aparece é o da lista de destaques, que já existia e é vista pela professora da turma.
- `coordenacao--...--Suspender-Correção-de-objetiva--computador.png`: mostra só a data da suspensão, sem autor nem motivo.
- `professora--professor-time-assistente--tab-name-Esperando--computador.png`: só título de artefato e turma, que é o que já aparecia antes.

**Fechamento:** a correção não muda o que o sistema guarda sobre o aluno nem para onde isso vai. Com a função suspensa, o diagnóstico continua sem chegar ao aluno (`correcao.int.test.ts:33`, resposta 404 em `rotas.diagnostico`). O arquivo do titular e a lista de envios não são afetados.

**Bloqueantes:** nenhum.

**Recomendações:**
- O comentário em `correcao.service.ts:271` diz que a suspensão é lida "enquanto a trava era esperada". Se a coordenação suspender depois que a professora já obteve o lock, a aprovação passa. Isso não é dado pessoal e não bloqueia por esta regra. Fica para o `conformidade-reviewer` decidir se a janela é aceitável diante da 1.7 da AIA.
- O item do `TODO.md` sobre a AIA da adaptação diz que a versão adaptada pendente não pode ser aprovada enquanto a função estiver suspensa, e o código aprova. A adaptação é dado sensível (art. 11). Vale tratar logo, para que a tela da professora não aprove uma versão adaptada nova a partir de uma função que a coordenação suspendeu por cautela.

Arquivos auditados:
- apps/api/src/atividade/correcao/correcao.service.ts
- apps/api/src/atividade/correcao/correcao.int.test.ts
- packages/core/src/ia/suspensao.repository.ts
- apps/web/src/areas/professor/atividades/Aprovar.tsx
- apps/web/src/areas/professor/atividades/aprovar.ts
- packages/shared/src/time/time.ts

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 08:35:59 · `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** com `correcao_de_objetiva` suspensa, o lote pendente é recusado com `FUNCAO_SUSPENSA` (409), e nada é gravado: nem validação, nem aprovação, nem auditoria. O aluno não vê o diagnóstico, e rejeitar continua valendo.
- **Retomada:** depois que a função volta, o mesmo lote se aprova.
- **Nota alterada depois de lançada:** um lote recorrigido fica pendente com a função suspensa. O lote já aprovado continua valendo para o aluno (acertos 5), e o recorrigido pode ser rejeitado.
- **Ordem das recusas:** o lote já decidido responde `ENTREGA_JA_DECIDIDA`, e não "função suspensa". Quem não alcança o lote recebe `NAO_ENCONTRADO`; a suspensão não vem antes desse filtro.
- **Função errada:** a suspensão de outra função (`adaptacao`) não segura a aprovação.
- **Isolamento:** a correção suspensa em outra escola não segura a aprovação nesta.
- **Tela:** o aviso e o botão oficial desligado só aparecem no lote pendente e só quando a função suspensa é a correção. O botão de rejeitar continua ligado.
- **Suspensão com a tela já aberta:** a API recusa, a tela avisa que nada foi aprovado, relê o time e desliga o botão. Isso vale no teste de unidade e no e2e, nos dois projetos, com largura e axe.
- **Textos:** o que a coordenação lê antes de suspender, e o aviso em "O que o Assistente fez".

**Cobertos:** todos os cenários acima. Os 16 blocos da seção "Mutações" batem com o `git diff`, e cada cláusula nova tem o seu bloco:
- No servidor (`apps/api/src/atividade/correcao/correcao.service.ts:273`), a recusa, a ordem em relação ao estado e a troca de função têm bloco.
- Na tela (`apps/web/src/areas/professor/atividades/Aprovar.tsx`), têm bloco o `pendente &&`, o `funcaoSuspensa`, o aviso, o motivo ao lado do botão, os dois termos do `disabled`, o texto do `FUNCAO_SUSPENSA` e o `invalidateQueries`.
- Nos textos, `EFEITO_DA_SUSPENSAO_NO_LOTE` e o ramo da correção em `entregas.ts` têm bloco.

Os testes que fixavam o comportamento antigo foram trocados pelo novo: `correcao.int.test.ts`, `governanca.int.test.ts:448-456` e `e2e/agentes.spec.ts:214`. Não há `.skip` nem teste comentado. Nenhum mock esconde a regra: a integração usa Postgres real, e a suspensão é gravada direto na tabela.

Conferi também os outros testes que suspendem a correção (`recusa.int.test.ts`, `recorrecao.int.test.ts`, `encerrar-no-papel.int.test.ts`). Nenhum aprova depois de suspender, então nenhum deles quebra com a regra nova. O único caminho que aprova o lote é `POST /v1/entregas/:id/aprovar-lote`.

Rodei:
- os três arquivos de web (113 testes): verdes;
- os 4 casos de suspensão de `correcao.int.test.ts`: verdes;
- o caso da correção em `governanca.int.test.ts`: verde.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Comentário em `apps/api/src/atividade/correcao/correcao.service.ts:272` sem teste.** Ele afirma duas coisas que nenhum teste prova: que a leitura na própria transação vê a suspensão confirmada enquanto a trava do lote era esperada, e que ela não pede outra conexão. Se alguém trocar por `FuncaoSuspensionCheck` antes da transação, nada fica vermelho. A regra de negócio está provada; o que falta é o teste da corrida. Uma forma: segurar o lote com `WriteBlockTrigger` (como em `encerrar-no-papel.int.test.ts`), confirmar a suspensão enquanto a aprovação espera a trava, soltar, e exigir `FUNCAO_SUSPENSA` com nada gravado.
2. **Lote da prova no papel sem caso suspenso próprio.** Ele passa pelo mesmo `aprovarLote`, então a regra vale para ele, mas não há teste que diga isso. Uma asserção em `encerrar-no-papel.int.test.ts` deixaria explícito que o lote do papel também só se rejeita com a função suspensa.
3. **Espera de `setTimeout(0)` em `Aprovar.test.tsx:330`.** O teste "o lote já aprovado não ganha o aviso" espera um tique para provar uma ausência. Hoje passa, e a mutação está provada pelo portão, mas é frágil: esperar o efeito da leitura do time (por exemplo, `time.isSuccess` refletido na tela) seria mais robusto.
4. **Retomada no e2e sem asserção própria.** Em `e2e/professor-aprovar.spec.ts:502-504`, a retomada só se prova porque a aprovação posterior acontece. Um `await expect(aprovar).toBeEnabled()` logo depois da recarga deixaria o motivo do vermelho claro, se um dia quebrar.

Arquivos auditados:
- tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md
- apps/api/src/atividade/correcao/correcao.int.test.ts
- apps/api/src/atividade/correcao/correcao.service.ts
- apps/api/src/governanca/governanca.int.test.ts
- apps/web/src/areas/professor/atividades/Aprovar.test.tsx
- apps/web/src/areas/professor/artefatos/entregas.test.ts
- apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts
- e2e/professor-aprovar.spec.ts

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 08:36:01 · `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. A correção vem da validação (M2), com a decisão do Joaquim de 04/12 registrada. A exceção entrou em todos os lugares que diziam a regra antiga: decisão 14 de `docs/mvp-rapido.md`, `docs/mvp-contratos.md`, AIA 6.5 e 6.8, `docs/interface.md` 1.4, e os comentários de `suspensao.repository.ts`, `funcao-suspension-check.ts`, `entrega.service.ts` e do schema `entrega.ts`. A techspec e o `cenarios.md` da correcao-e-atencao não falam da aprovação do lote com a função suspensa, então não há divergência escondida. A mesma contradição na adaptação ficou fora, registrada no `TODO.md`.

Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)

Bloqueantes: nenhum

Pontos conferidos:
- **Ordem no servidor** (`correcao.service.ts:269-273`). Primeiro vem o alcance (`NAO_ENCONTRADO`), depois o estado (`ENTREGA_JA_DECIDIDA`), por último a suspensão. A suspensão é lida dentro da transação, com o lote travado. A escola vem do contexto (`requireEscolaId`), não de argumento.
- **Testes de integração.** Cobrem: o pendente recusado sem gravar nada, o recorrigido, a volta da função, e a suspensão de outra função ou de outra escola. As mutações de ordem e de troca de função estão declaradas.
- **Fotos.** A tela do lote mostra o aviso no alto, o botão de aprovar desligado com o motivo ao lado e o de rejeitar ligado (`professora--professor-aprovar-01a240d2-…--computador.png`, de `Aprovar.tsx:418,462`). O diálogo da coordenação diz "só rejeitada". Em "Esperando você", no celular, a entrega da correção diz que só se rejeita, e a da adaptação continua com Aprovar.

Recomendações:
1. `docs/aia/correcao-de-objetiva.md:283` (1.9) ainda diz "Foi o que o MVP implementou". O 6.5 agora diz que até 04/12 o sistema aprovava. Vale uma nota no 1.9 apontando para o 6.5, para a AIA não se contradizer.
2. `textos-da-governanca.ts:170`: o nome `NADA_PARA_NEM_APAGA_ALEM_DELA` é difícil de entender. Algo como `O_RESTO_CONTINUA_E_NADA_SE_APAGA` diria o mesmo com mais clareza.
3. `Aprovar.tsx:342`: enquanto `/v1/time` carrega ou falha, `suspensa` fica falso e o botão liga. Quem segura é a API, e o caso está testado. Vale uma linha no comentário do componente dizendo que é de propósito.
4. A recomendação do `tenancy-guardian` continua aberta: no caso suspenso, testar também o id de um lote real de outra escola, além do `randomUUID()`.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-04 08:36:46 · `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

VEREDITO: APROVADO
Tela vista: sim (22 fotos lidas, cheia e vazia). "Revisar a correção" não tem foto da escola vazia porque ela não tem correção. Duas fotos (`celular-2` de aprovar e do time) são só a sobra em branco da página.
Estados: ok. Com dado e vazio vistos nas fotos (o vazio do time convida e diz o que o Assistente faz). Carregando e erro de "Revisar a correção" conferidos no código (`LoadingState`, `EmptyState`, `ErrorState`). Suspensão que chega com a tela aberta conferida no código, no teste de componente e no e2e (não rodei os testes).
Acessibilidade: o motivo do botão desligado fica ao lado e ligado por `aria-describedby`. A recusa da API é anunciada por `role="status"`, e o e2e passa o axe e a largura no estado suspenso. Há uma ressalva de foco (recomendação 4).
Chromebook fraco: só uma leitura a mais (`/v1/time`, já usada em outras telas). A rolagem de "Revisar a correção" a 1366 × 768 (1082 px) não bloqueia: é página de leitura com barra presa, e o `prd.md` da spec não cita 1366.
Celular: sem rolagem horizontal nas fotos de 360 px. "Rejeitar" e "Aprovar" têm 44 px, e rejeitar vem antes e continua ligado. O diálogo de suspender passa da altura da janela, mas rola por dentro (`overflow-y-auto` no `Dialog`).
Ação oficial protegida: sim. Com a função suspensa, o botão de aprovar fica desligado com o motivo à vista, a API recusa se a tela estava desatualizada, e a confirmação de suspender diz o efeito sobre o lote pendente antes de confirmar. A marca de IA está presente.
Bloqueantes: nenhum

Recomendações (caminhos sob `apps/web/src/`):
1. `areas/professor/atividades/aprovar.ts:165` e `areas/professor/artefatos/entregas.ts:61`: "não pode ser aprovada, só rejeitada" pode levar o professor a achar que precisa rejeitar. Vale dizer que o lote fica esperando e pode ser aprovado quando a função voltar.
2. `areas/professor/artefatos/entregas.ts:61`: o aviso no time repete "enquanto isso" e tem dois dois-pontos (foto `professora--professor-time-assistente--tab-name-Esperando--celular.png`). Sugestão para o fim: "Esta correção, por ora, só pode ser rejeitada."
3. `areas/coordenacao/governanca/textos-da-governanca.ts:175`: a 360 × 800 o botão "Suspender Correção de objetiva" fica todo abaixo da dobra do diálogo, sem sinal de que há mais (foto `coordenacao--coordenacao-agentes--button-name-Suspender-esta-função-Correção-de-objetiva--celular-1.png`). Encurtar a frase ajuda.
4. `areas/professor/atividades/Aprovar.tsx:300-301`: a releitura do time não é esperada antes de fechar o diálogo. Se ela chegar depois, o foco volta ao "Aprovar", que em seguida desliga, e o foco cai no `body`. Esperar as duas releituras juntas, para o foco ir à reserva (`situacao`).
5. Com a função suspensa, a tela ainda diz "O resultado anterior vale até você aprovar." (`aprovar.ts:529`) e "Abra todos antes de aprovar." (`aprovar.ts:353`). O painel da atividade diz "a correção espera você" sem citar a suspensão (`AtividadesDaTurma.tsx:87`). Ajustar ou aceitar.
6. `areas/professor/atividades/Aprovar.tsx:101`: depois da recusa, o status e a faixa dizem quase o mesmo, um sobre o outro. Se a releitura do time falhar, o status fica sem o próximo passo. Algo como "Nada foi aprovado. Fale com a coordenação." resolve os dois.
7. Fora desta correção, já existente na casca: a 360 px a barra de baixo do professor corta o rótulo em "FERRAMEN…" (fotos do professor no celular). Vale uma linha no `TODO.md`.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-04 08:54:43 · `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. O diff da segunda rodada não toca schema. `suspensao_de_funcao`, `entrega` e `atividade_aplicada` foram vistas só pelo uso nas consultas abaixo.

Queries verificadas:
- `CorrecaoRepository.lockLote` em `apps/api/src/atividade/correcao/correcao.repository.ts:152-162`. A trava em `atividadeAplicada` filtra por `requireEscolaId()` e `requireAnoEmCurso()`, que vêm do contexto autenticado. A leitura do lote passa por `#lotes`, que já tinha escopo na 1ª rodada.
- `exigirFuncaoAtiva(new SuspensaoRepository(tx), …)` em `apps/api/src/atividade/correcao/correcao.service.ts:272`. A única mudança foi o comentário. A ordem continua: primeiro o alcance do lote (404), depois a suspensão. A suspensão só é consultada para um lote que a escola do token alcança, então não serve para descobrir se um lote existe.
- O restante do diff é texto de tela, documentação, TODO e e2e com API falsa. Não muda consulta, rota nem DTO.

Teste de isolamento: presente e efetivo. A asserção nova em `apps/api/src/atividade/correcao/correcao.int.test.ts:418` tenta aprovar, como professora da escola A, o lote da escola B, com as duas escolas suspensas, e espera 404 `NAO_ENCONTRADO`. Tirando o filtro de escola de `#lotes`/`lockLote`, o lote de B seria encontrado e a resposta passaria a ser 409 (`FUNCAO_SUSPENSA`, ou `ENTREGA_JA_DECIDIDA` se ele não estiver pendente). Nos dois casos o teste quebra.

Bloqueantes: nenhum. A 1ª rodada não tinha deixado correção exigida.

Recomendações:
- O teste da corrida entre a suspensão e a trava do lote (`WriteBlockTrigger`) já está no `TODO.md`. Quando for escrito, deve provar também que a corrida não troca o 404 de um lote de outra escola por um 409.

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 08:55:01 · `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** quando a coordenação retoma a função, o lote que ficou pendente volta a poder ser aprovado.
- **Borda:**
  - lote recorrigido pendente com a função suspensa;
  - lote já decidido continua respondendo `ENTREGA_JA_DECIDIDA`, e não `FUNCAO_SUSPENSA`;
  - lote já aprovado não ganha o aviso;
  - suspensão de outra função não segura a aprovação;
  - suspensão confirmada com a tela já aberta.
- **Permissão:** quem não alcança o lote recebe `NAO_ENCONTRADO` antes que a suspensão seja conferida.
- **Isolamento:**
  - a suspensão em outra escola não segura a aprovação;
  - nesta rodada: um lote de outra escola, também suspensa, responde 404 e não `FUNCAO_SUSPENSA`.
- **Concorrência:** a suspensão que chega com a tela aberta e a API recusa.

**Cobertos:** todos os cenários acima. Nesta rodada conferi:

- **Isolamento novo em `correcao.int.test.ts`.** A linha nova em `apps/api/src/atividade/correcao/correcao.int.test.ts:406-418` testa o lote de outra escola com as duas escolas suspensas. O lote é real: `atividadeRespondida` lança erro se o lote não nascer. A asserção espera 404 e prova que a suspensão não confirma a existência do registro.
- **Teste reescrito "o lote já aprovado não ganha o aviso".** O teste está em `apps/web/src/areas/professor/atividades/Aprovar.test.tsx:1203-1221`, e a versão nova é mais forte que a anterior.
  - Antes de afirmar a ausência, ele prova que o time já foi lido: o aviso aparece primeiro no lote pendente.
  - Depois, `/decidir` responde 409, a tela relê o lote como aprovado e o grupo de aprovação some. Só então o teste afirma que o aviso sumiu.
  - Se alguém tirar `pendente &&` de `suspensa`, o aviso fica no lote aprovado e o teste falha pelo motivo certo, a linha `queryByText(AVISO)).toBeNull()`, como o bloco declara.
- **Textos novos.** O aviso do lote, o aviso da entrega e a mensagem de `FUNCAO_SUSPENSA` foram trocados nas asserções exatas (`Aprovar.test.tsx`, `entregas.test.ts`, `e2e/professor-aprovar.spec.ts`) e nos blocos de mutação. Cada bloco foi atualizado para a linha atual e continua cobrindo a regra.
- **Comentário em `correcao.service.ts:272`.** O bloco de mutação "recusa depois do estado" foi reescrito com a linha nova do comentário e segue consistente com o código.
- **e2e da retomada.** `e2e/professor-aprovar.spec.ts:246` agora afirma que, depois de recarregar com a função retomada, o botão de aprovar volta a ligar.
- **A foto do lote pendente** (`professora--professor-aprovar-…--computador.png`) mostra o aviso novo, o botão de aprovar desligado com o motivo ao lado e o botão de rejeitar ligado.
- **Testes rodados:**
  - `Aprovar.test.tsx`, `entregas.test.ts` e `textos-da-governanca.test.ts`: 113 de 113 passaram.
  - Os dois casos de `correcao.int.test.ts` que casam com o filtro "função suspensa": 2 de 2 passaram.
- Não há `.skip`, teste comentado nem mock de coisa nossa. Não há chamada de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
- **Comportamento novo sem teste.** O docblock de `apps/web/src/areas/professor/atividades/Aprovar.tsx:172-173` agora diz que o botão de aprovar liga enquanto o time carrega ou quando a leitura dele falha, de propósito. Nenhum caso de `Aprovar.test.tsx` fixa isso; o mais próximo é a recusa da API com o time sem suspensão. Vale um caso com `/v1/time` respondendo erro, mostrando que o botão liga e que a recusa `FUNCAO_SUSPENSA` relê o time.
- **AIA, 6.5, linha do papel.** A afirmação nova de que a aprovação do lote do papel espera a função voltar continua apoiada só na leitura do código. A asserção em `encerrar-no-papel.int.test.ts` já está no `TODO.md`; manter lá.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-04 08:55:11 · `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

VEREDITO: APROVADO
Caminhos de escrita em Nota: `CorrecaoService.aprovarLote` (`POST /v1/entregas/:id/aprovar-lote`, `apps/api/src/atividade/correcao/lote.controller.ts:16`) é o único caminho que aprova lote, tanto o online quanto o do papel. Os demais caminhos de Nota não mudaram nesta rodada. Todos com autor humano? sim
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok
Supervisão do tutor: ok (o diff não toca no tutor)
Autonomia declarada e visível: sim

Auditei o diff da 2ª rodada (`.processo/ordens/diff-suspensa-r2.txt`). Fora o arquivo da tarefa, a árvore de trabalho é igual a `c3a7a05d`. A 1ª rodada não deixou correção exigida.

**O que mudou e o que conferi**
- **Servidor, `apps/api/src/atividade/correcao/correcao.service.ts:272`.** Mudou só o comentário. Antes ele dizia que a leitura "vê a suspensão confirmada enquanto a trava era esperada", o que não é verdade. Agora diz que uma suspensão confirmada depois da consulta não segura a aprovação. A ordem do código continua a mesma: primeiro o alcance (404), depois o estado (`ENTREGA_JA_DECIDIDA`), depois a suspensão (`FUNCAO_SUSPENSA`, na linha 273). Essa corrida não fere a regra 70: quem aprova continua sendo a professora, com validação registrada. O teste da corrida já está no `TODO.md`.
- **Teste, `apps/api/src/atividade/correcao/correcao.int.test.ts:427-438`.** Entrou o caso do lote de outra escola com a correção também suspensa: a resposta é 404 `NAO_ENCONTRADO`, não `FUNCAO_SUSPENSA`. A suspensão continua sem vazar que o lote existe.
- **Textos.**
  - `AVISO_DO_LOTE_SUSPENSO` (`apps/web/src/areas/professor/atividades/aprovar.ts:185`) agora diz que o lote "fica esperando e pode ser aprovada quando a função voltar".
  - `avisoDaFuncaoSuspensa` (`apps/web/src/areas/professor/artefatos/entregas.ts:61`) diz "por ora, só pode ser rejeitada".
  - O aviso de `FUNCAO_SUSPENSA` (`Aprovar.tsx:101`) virou "Nada foi aprovado. Fale com a coordenação."
  - Em `textos-da-governanca.ts` a constante só mudou de nome.
  - A AIA de 1.9 ganhou nota de 04/12, e a linha do papel em 6.5 agora diz que o lote do papel também só se rejeita. Isso bate com o código, porque o papel passa pelo mesmo `aprovarLote`.
- **e2e, `e2e/professor-aprovar.spec.ts:250`.** Depois de retomar a função, o teste confirma que o botão volta a ligar.

**Fotos**
- `professora--professor-aprovar-01a240e6-…--computador.png` e `--celular-1.png`: o lote pendente vem marcado "Assistente · correção de objetiva" com o selo "IA", e o aviso da suspensão aparece no alto. "Aprovar 1 correção" está desligado, com o motivo ao lado, e "Rejeitar a correção" continua ligado. Não há nota nem sugestão de nota: é correção de objetiva, que a D55 permite.
- `professora--professor-time-assistente--computador.png`: o lote já aprovado mostra "Aprovada por … · 04/12, 08h53" e não ganha aviso, o que está certo.
- `professora--professor-time-assistente--tab-name-Esperando--celular.png`: o lote pendente mostra "Esta correção, por ora, só pode ser rejeitada."
- `coordenacao--…--Suspender-esta-função-Correção-de-objetiva--computador.png`: o diálogo diz que a correção pendente "não pode ser aprovada enquanto durar a suspensão: só rejeitada" e que a suspensão fica na auditoria.
- `coordenacao--…--Suspender-Correção-de-objetiva--computador.png`: mostra "Suspensa nesta escola desde 04/12/2026, 08:53", com a autonomia em português comum ("Faz e avisa", "Espera aprovação").

Bloqueantes: nenhum

Recomendações:
- Com a função suspensa, `professora--professor-time-assistente--tab-name-Esperando--celular.png` ainda mostra a fala "O diagnóstico só chega aos alunos depois que você revisar os destaques e aprovar", que vem de `falaDaEntrega` em `entregas.ts`. O aviso logo abaixo corrige, então não bloqueia. É da mesma família da linha "a correção espera você" que já está no `TODO.md`.
- A nova afirmação de 6.5 sobre o lote do papel se apoia só na leitura do código. A asserção em `encerrar-no-papel.int.test.ts` já está no `TODO.md`, e vale fazê-la antes do primeiro aluno real.
- Não há foto da escola vazia depois de confirmar a suspensão. Não muda o veredito, mas fecharia o par cheia e vazia da coordenação.
- A divergência da adaptação suspensa (a AIA diz uma coisa e o código faz outra) continua aberta no `TODO.md`. Precisa ser decidida antes do primeiro aluno real.

Arquivos relevantes:
- apps/api/src/atividade/correcao/correcao.service.ts
- apps/api/src/atividade/correcao/correcao.int.test.ts
- apps/web/src/areas/professor/atividades/aprovar.ts
- apps/web/src/areas/professor/artefatos/entregas.ts
- docs/aia/correcao-de-objetiva.md
- e2e/professor-aprovar.spec.ts

## infra-guardian · 2ª rodada · APROVADO · 2026-12-04 08:55:14 · `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

VEREDITO: APROVADO
Caminho quente tocado: fila (aprovação do lote de correção, a mesma transação da 1ª rodada, sem mudança no código que roda)
Rate limit: ok (nenhuma rota nova nem limite novo nesta rodada)
Fila e prioridade: ok (não se aplica ao diff, que não cria job nem fila)
Concorrência: protegida. A ordem trava do lote, estado, suspensão e gravação em `apps/api/src/atividade/correcao/correcao.service.ts:269-272` é a mesma da 1ª rodada; só o comentário mudou. Ele agora diz o que o código faz: uma suspensão confirmada depois da consulta não segura a aprovação. A janela é de milissegundos, dentro de uma transação já em curso, e o efeito é o mesmo de a aprovação ter vindo antes da suspensão. A regra de negócio está provada por teste.
Índice e paginação: ok (nenhuma query nova; o teste novo de outra escola só exercita o `lockLote`, que já tinha escopo)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum código novo no caminho quente)
Bloqueantes: nenhum
Recomendações:
- Teste da corrida entre a suspensão e a aprovação que espera a trava do lote (`WriteBlockTrigger`). Já está no `TODO.md` e no destino das recomendações da tarefa. Fica para a retro, porque o comentário novo em `correcao.service.ts:271` documenta uma janela que nenhum teste fixa.
- O `staleTime` curto em `timeQueryOptions` continua registrado no `TODO.md` para a retro. Sem ele, a tela do lote pode mostrar o botão ligado até a API recusar com `FUNCAO_SUSPENSA`. Hoje isso é seguro, porque quem recusa é o servidor, e não gera carga extra.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-04 08:55:16 · `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. Nenhuma migration, schema ou DTO de saída mudou nesta rodada. Saíram textos de aviso, um comentário, o teste de outra escola e um passo de e2e.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. A rodada reforçou a prova. Em `apps/api/src/atividade/correcao/correcao.int.test.ts:405-418`, a entrega de outra escola com a função suspensa nas duas responde `404 NAO_ENCONTRADO` e não `FUNCAO_SUSPENSA`. A suspensão não confirma que o lote de outra escola existe. A ordem continua certa em `apps/api/src/atividade/correcao/correcao.service.ts:269-272`: primeiro o alcance (`lockLote` com escopo, `NAO_ENCONTRADO`), depois o estado, por último a suspensão. "Não encontrado" responde igual para o id aleatório e para o lote de outra escola.

Logs: limpos. Nenhum log foi adicionado. A mensagem de `FUNCAO_SUSPENSA` na tela (`apps/web/src/areas/professor/atividades/Aprovar.tsx:101`, "Nada foi aprovado. Fale com a coordenação.") não traz nenhum dado de pessoa. O corpo do erro da API é só o código tipado.

Auditoria: presente. A suspensão continua auditada (`funcao.suspensa`, com quem e quando, como mostra o diálogo da coordenação). Na aprovação recusada nada é gravado, nem validação, nem aprovação, nem auditoria. O teste prova isso (`entregaNoBanco` continua pendente, sem `decidida_por`). A rejeição, que tem auditoria própria, não mudou.

Envio externo: nenhum nesta rodada.

Seed/fixture: sintético. A justificativa no teste é "Justificativa sintética da rejeição". Nas fotos aparecem "Colégio sintético da vitrine cheia 29c59b83", "Professora Sintética Helena 327efff2", "Aluno Sintético Caio 327efff2" e "Coordenadora sintética 05589133".

Fotos (em `.processo/vitrine/`):
- `professora--professor-aprovar-01a240e6-...--computador.png` e `--celular-1.png`: o nome do aluno aparece só para a professora da turma, na lista de destaques, que é o lugar legítimo para ele. O aviso da suspensão e o motivo ao lado do botão não trazem nenhum dado de aluno.
- `professora--professor-time-assistente--tab-name-Esperando--*.png`: o aviso da entrega suspensa fala só da função e da turma. Nenhum aluno aparece.
- `coordenacao--coordenacao-agentes--...--computador.png`: o diálogo e o estado "Suspensa nesta escola desde…" mostram só a função, o agente e a data. A coordenação não vê dado de aluno nessa tela.

Bloqueantes: nenhum.

Recomendações (só para registro, nenhuma bloqueia):
- A divergência da adaptação suspensa (a AIA diz que só se rejeita e o código aprova) continua no `TODO.md`. Precisa ser decidida antes do primeiro aluno real, porque a adaptação toca dado sensível (art. 11).
- O teste de corrida da suspensão contra a trava do lote continua no `TODO.md`. O novo comentário em `correcao.service.ts:271` já admite que a suspensão confirmada depois da leitura não segura a aprovação. Esse é o comportamento previsto, mas convém fixá-lo em teste.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-04 08:55:40 · `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

VEREDITO: APROVADO
Tela vista: sim (21 fotos lidas, cheia e vazia). "Revisar a correção" não tem foto vazia porque a escola vazia não tem correção. No computador, a foto da aba "Esperando você" corta o cartão da correção antes do aviso de suspensão, que li nas fotos do celular.
Estados: ok. O diff desta rodada não mexe em carregando, vazio nem erro. O vazio de "O que o Assistente fez" convida, com ação.
Acessibilidade: ok no que mudou. O botão oficial desligado tem o motivo ao lado, ligado por `aria-describedby`. A recusa da API sai numa região `status`. Os textos novos aparecem inteiros, sem corte.
Chromebook fraco: sem mudança de carga, de lista ou de consulta neste diff. `/professor/aprovar/...` rola a 1102 px, mas o `prd.md` não cita 1366 e é página de leitura com barra presa.
Celular: ok. Em 360 px não há rolagem horizontal nem texto cortado nas telas do diff. "Rejeitar" e "Aprovar" continuam com alvo adequado, e o aviso mais longo do lote quebra bem.
Ação oficial protegida: sim. Com a função suspensa, "Aprovar 1 correção" fica desligado, com o motivo à vista, e "Rejeitar" continua. A frase do lote agora diz que a correção espera e pode ser aprovada quando a função voltar. Os textos das telas batem com a seção 1.4 de `docs/interface.md`.

Correções exigidas na 1ª rodada: não havia bloqueante. A árvore, fora de `tasks/`, é igual ao commit `c3a7a05d` auditado.

Bloqueantes: nenhum

Recomendações:
- `apps/web/src/areas/professor/atividades/Aprovar.tsx:101`: a mensagem passou a ser "Nada foi aprovado. Fale com a coordenação." e deixou de dizer o motivo, que agora depende do aviso do alto. Se a releitura do time falhar depois da recusa, o `time.data` antigo fica, o aviso não aparece, o botão continua ligado e a professora não fica sabendo que a função está suspensa. O mesmo vale se a função voltar antes da releitura. Sugestão: "Nada foi aprovado: a correção de objetiva está suspensa nesta escola. Fale com a coordenação." Não bloqueia porque o caso exige duas falhas seguidas e a mensagem ainda diz que nada foi gravado e com quem falar. Se o texto mudar, mudam junto `Aprovar.test.tsx`, `e2e/professor-aprovar.spec.ts` e o bloco de mutação da tarefa.
- As recomendações da 1ª rodada seguem visíveis nas fotos e já têm destino registrado na tarefa. São o botão de confirmar a suspensão abaixo da dobra do diálogo em 360 px, "O resultado anterior vale até você aprovar." e "Abra todos antes de aprovar." sem citar a suspensão, e o rótulo "FERRAMEN..." cortado na barra de baixo. Nada novo a pedir sobre elas.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 08:55:42 · `tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Nesta rodada li o diff `e1db8b73..c3a7a05d` e o que ele afeta. O diff mexe em quatro coisas:

- **Isolamento entre escolas.** O teste com a correção suspensa agora suspende também outra escola. Ele cobra que, mesmo assim, o lote dessa outra escola responde 404 `NAO_ENCONTRADO` e não `FUNCAO_SUSPENSA` (`correcao.int.test.ts:406-418`). A suspensão continua conferida depois do alcance.
- **Comentário em `correcao.service.ts:272`.** O comentário diz que a suspensão confirmada depois da consulta não segura a aprovação em andamento. Isso bate com o código e com a recomendação de corrida que foi para o `TODO.md`.
- **Textos.** Os textos de `AVISO_DO_LOTE_SUSPENSO`, `avisoDaFuncaoSuspensa`, `AVISO_DA_DECISAO[FUNCAO_SUSPENSA]`, `docs/interface.md` 1.4 e a AIA (nota em 1.9 e a linha do papel em 6.5) agora dizem a mesma coisa: o lote fica esperando e volta a poder ser aprovado quando a função voltar. Isso bate com a linha "Retomada" da AIA. Procurei no repositório os textos antigos ("não pode ser aprovada enquanto isso", "não pode ser aprovada, só rejeitada", "suspendeu a correção de objetiva nesta escola, e nada", `NADA_PARA_NEM_APAGA`) e nenhum sobrou.
- **Testes.** O caso "o lote já aprovado não ganha o aviso" (`Aprovar.test.tsx:1203-1221`) agora primeiro confirma que o aviso aparece no lote pendente e só depois cobra a ausência no aprovado. O teste antigo podia passar sem que o time tivesse sido lido. O e2e agora cobra que, depois da retomada, a página relida religa o botão (`e2e/professor-aprovar.spec.ts:250`).

As fotos da tela batem com a Tech Spec e com a 1.4 de `docs/interface.md`. Na tela da professora (`professora--professor-aprovar-01a240e6-…--computador.png` e `--celular-1.png`), o aviso aparece no alto com o texto novo, o motivo fica ao lado do botão e "Aprovar 1 correção" está desligado. "Rejeitar a correção" continua ativo. Em "O que o Assistente fez", na aba "Esperando você" do celular, a entrega da correção diz "por ora, só pode ser rejeitada". A da adaptação continua aprovável. No diálogo de suspensão da coordenação aparece o efeito próprio da correção. Os nomes seguem o glossário e a tela não mostra nada que a tarefa não pediu.

Recomendações:
- O comentário em `apps/api/src/atividade/correcao/correcao.service.ts:272` ficou em uma linha só, longa demais, com três ideias. Ficaria mais legível em duas linhas: por que a leitura acontece na transação, e o limite da corrida, com remissão à linha do `TODO.md`.
- No computador, a aba "Esperando você" (`professora--professor-time-assistente--tab-name-Esperando--computador.png`) corta em 768 px antes do aviso da entrega da correção. No celular o aviso aparece. Não é defeito, mas a foto do computador não prova o aviso. Vale tirar uma foto da página inteira na próxima vitrine.

Arquivos relevantes:
- tasks/correcoes/2026-12-04-aprovar-com-correcao-suspensa.md
- apps/api/src/atividade/correcao/correcao.service.ts
- apps/api/src/atividade/correcao/correcao.int.test.ts
- apps/web/src/areas/professor/atividades/Aprovar.test.tsx
- e2e/professor-aprovar.spec.ts
