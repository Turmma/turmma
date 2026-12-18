# Achados das revisões — `tasks/prd-agentes/6_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-17 03:10:39 · `tasks/prd-agentes/6_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nem coluna nova nesta tarefa. Em `packages/core/src/db/schema/entrega.ts` só mudou o comentário. Já existentes e usadas pelo diff: `entrega` (`escolaId`, `anoLetivoId`, id UUID), `suspensao_de_funcao` (`escolaId`) e `suspensao_pela_turmma`. Nesta última, `escola_id is null` quer dizer "suspensa em todas as escolas", o que já estava documentado e é conferido pelo `architecture.test.ts`.

Queries verificadas:
- `EntregaRepository.lock` (`apps/api/src/entrega/entrega.repository.ts:112`): usa `#noAlcance()`. A escola, o ano em curso e o vínculo confirmado do professor vêm do contexto, nenhum por argumento. O `for update` só alcança linhas que estão no escopo.
- `EntregaService.#conferirAAdaptacaoAtiva` e `decidir` (`apps/api/src/entrega/entrega.service.ts:100-115`): `porId` vem antes de tudo, então uma entrega de outra escola recebe o mesmo `NAO_ENCONTRADO` que um id que não existe. `FUNCAO_SUSPENSA` só responde depois de a entrega ser achada no escopo, logo não revela que ela existe. `SuspensaoRepository` lê a escola por `requireEscolaId()`.
- Nenhum endpoint novo. Nenhum `escolaId` entra pelo corpo ou pela query, nem no web nem no e2e. Nenhum `@Unscoped()`. A camada de rede não é tocada.
- `tools/guardas/repositories-com-escopo.test.ts`: 51 de 51 passando.

Teste de isolamento: presente e efetivo.
- `apps/api/src/entrega/entrega.int.test.ts`, linhas por volta de 171-175 e 192-196: `lock` devolve `undefined` no contexto da escola B, da colega sem vínculo, do professor de Física e de outro ano letivo, e devolve `'pendente'` no contexto certo. Se a cláusula de escopo for tirada do `lock`, o teste quebra.
- O `it.each(ORIGENS)` "suspensa só na escola B" prova que a suspensão de B não segura a aprovação em A, a não ser a suspensão "em todas". Se o filtro por escola for tirado da leitura de suspensão, o teste quebra.

Bloqueantes: nenhum.

Recomendações:
- Pôr em `entrega.int.test.ts` um caso HTTP em que a professora de A tenta aprovar uma entrega de B enquanto a adaptação de B está suspensa, esperando `404 NAO_ENCONTRADO` e não `409 FUNCAO_SUSPENSA`. Hoje o código já respeita essa ordem (`porId` antes da suspensão), mas nenhum teste a fixa. Se alguém reordenar o `decidir`, a resposta passaria a revelar que a entrega existe.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-17 03:10:55 · `tasks/prd-agentes/6_task.md`

VEREDITO: APROVADO

Tela vista: sim (5 fotos lidas, escola cheia e vazia). A foto mostra a adaptação pendente com a função ativa. O estado suspenso não aparece nas fotos e conferi pelo código, por `Time.test.tsx` e pelo e2e `e2e/professor-entregas.spec.ts`. Não rodei esses testes. A rolagem de 1366 × 768 e a de 360 px só valem pelo que o e2e e a foto mostram.

Estados: ok.
- O estado novo aparece só quando o time já carregou e diz que a função está suspensa.
- Com o time carregando ou com a leitura falhando, a tela mostra Aprovar e quem recusa é o servidor (`Time.tsx:329-331`, `entregas.ts` `canAprovarAqui`). O teste `Time.test.tsx` cobre os dois casos.
- A escola vazia tem convite e dois botões ("Pedir ao Assistente", "Ver as ferramentas"), sem pedir desculpa (foto vazia, computador e celular).
- A escola cheia mostra o feed com 5 entregas, e o feed nunca fica vazio para quem tem turma.

Acessibilidade:
- O aviso do alto da tela usa `role="status"` (`Time.tsx:241`) e o aviso do item é um `Banner` com ícone e texto.
- Aprovar e Rejeitar levam o título da entrega em texto só para leitor de tela.
- O foco volta ao cartão da entrega quando o diálogo fecha (`focoDeReserva`).
- Nenhum erro dentro do diálogo para `FUNCAO_SUSPENSA` (`Time.tsx:162`); o teste confere o `alert` vazio.
- O e2e roda `seriousViolations` com o aviso na tela.

Chromebook fraco:
- O diff não traz nenhuma carga nova: o aviso é uma linha do balão, e a lista segue paginada por "Ver mais entregas".
- O e2e roda com CPU ×4 e rede lenta e usa `test.slow()`.
- `paginaNaoRola` roda a 1366 × 768 com o aviso na tela. A lista `Rolam` do prompt vem vazia e a foto de 1366 não mostra rolagem.

Celular:
- Sem rolagem horizontal e sem corte de texto nas fotos a 360 px.
- Aprovar fica a cerca de 44 px; Rejeitar… vai para a linha de baixo sem esconder a ação.
- Nada depende de hover.
- O e2e checa `horizontalOverflow == 0` nos perfis `chromebook` e `celular`.
- Na foto, a barra inferior (INÍCIO, TURMAS, FERRAMEN..., CRIADOS) aparece no meio da página. É efeito da fotografia de página inteira com barra fixa, não defeito.

Ação oficial protegida: sim.
- Aprovar abre o diálogo "Aprovar a versão adaptada" antes de qualquer decisão.
- Mesmo com dois cliques, só um pedido de decidir sai (`Time.test.tsx`; o e2e confere os pedidos).
- Com a função suspensa, o Aprovar some da tela e o servidor também recusa com `FUNCAO_SUSPENSA`, sem gravar nada.
- Rejeitar segue valendo e exige justificativa de 8 a 500 caracteres.
- A professora de outra escola não herda o aviso da anterior: o e2e prende a leitura do time da segunda escola e confere.

Mensagens:
- "Esta função está suspensa nesta escola: a versão adaptada só pode ser rejeitada." e "A função foi suspensa enquanto você decidia, e nada foi aprovado." dizem o que aconteceu e o que fazer.
- Estão em português, sem termo técnico e sem dizer quem suspendeu (`not.toMatch(/coordena|turmma/i)` nos testes).
- A saída de IA mantém o selo "IA" em todas as entregas da foto.

Bloqueantes: nenhum.

Recomendações:
1. `Time.tsx:223` ainda mostra o selo "Suspensa pela coordenação" na lista de funções. Ele convive na mesma página com o aviso novo, que não diz quem suspendeu, e passa a mentir quando quem suspendeu foi a Turmma. A tech spec (item (e) da 6.0) e a 7.0 (subtarefa 7.4) já registram o ajuste; não bloqueia esta tarefa. A 7.0 deve trocar o selo e o texto "A coordenação suspendeu a função…" da correção em `entregas.ts` (`avisoDaFuncaoSuspensa`).
2. A suspensão que chega com a tela aberta mostra a linha de aviso no alto da página. A 360 px, com a lista longa, a professora pode estar mais abaixo e não vê a linha. O aviso do item (cinza, no balão) cobre o caso quando ela rola até lá, então não bloqueia. O foco poderia ir ao item afetado, mas isso é gosto.
3. A vitrine não tem o estado suspenso. Vale uma foto dele na validação, com o aviso sob o Rejeitar a 360 px.

Arquivos principais:
- `apps/web/src/areas/professor/assistente/Time.tsx`
- `apps/web/src/areas/professor/artefatos/entregas.ts`
- `apps/web/src/areas/professor/assistente/Time.test.tsx`
- `e2e/professor-entregas.spec.ts`

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-17 03:11:00 · `tasks/prd-agentes/6_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum novo. A decisão grava as mesmas colunas de antes: `estado`, `decidida_por`, `decidida_em` e `justificativa`. A justificativa continua só na linha da entrega e nunca vai para a auditoria, como manda o docblock de `packages/core/src/db/schema/entrega.ts`. O `lock` novo em `apps/api/src/entrega/entrega.repository.ts:112` só lê `estado`.

Fora da tabela de dados do docs/lgpd.md: nenhum. Não há migration nem coluna nova.

Autorização por objeto: ok.
- Em `decidir`, `porId` aplica o escopo (`#noAlcance`: escola, ano em curso e vínculo confirmado na turma e na disciplina) antes de qualquer consulta à suspensão. Se eu troco o id por uma entrega de B ou de uma colega, a resposta é `NAO_ENCONTRADO` e nunca `FUNCAO_SUSPENSA`. Portanto o código de suspensão não revela que o registro existe.
- O `lock` repete `#noAlcance` (`entrega.repository.ts:116`). Quando a entrega sai do alcance entre as duas leituras, a resposta também é `NAO_ENCONTRADO`, igual à de id inexistente.
- O teste do repository cobre a professora de B, a colega de outra turma, a de outra disciplina e o ano anterior.

Logs: limpos. O diff não acrescenta nenhuma linha de log, nem na API nem na tela.

Auditoria: presente.
- Aprovar e rejeitar continuam gravando `entrega.decidida` na mesma transação, sem a justificativa.
- A aprovação recusada não grava nem audita, o que é correto porque nenhum dado muda. Os testes afirmam `auditoriasDa(...)` vazio na recusa e com 1 registro na rejeição.

Envio externo: nenhum. A tarefa não chama modelo nem grava em `ExecucaoAgente`.

Erro no corpo: só a mensagem genérica de `FUNCAO_SUSPENSA` (`packages/shared/src/errors/messages.ts:27`), sem stack trace e sem dado. É o mesmo caminho que o `aprovarLote` da correção já usa.

Telas (as cinco fotos de `.processo/vitrine/`):
- Nenhum dado de aluno aparece. Os títulos e as turmas são sintéticos ("2ºB e502f8a4"), e o único nome é o da própria professora logada, também sintético, no "Aprovada por".
- O aviso novo (`apps/web/src/areas/professor/artefatos/entregas.ts:75`) não diz quem suspendeu, então não expõe coordenador nem operação da Turmma.
- Não consegui ver o estado suspenso nas fotos, porque a vitrine não o tem. Conferi esse estado pelo código e por `Time.test.tsx`.

Seed/fixture: sintético. As justificativas dos testes são frases genéricas ("A função está suspensa, e esta versão não vai à turma."), e os nomes no e2e vêm do mock sintético.

Pergunta de fechamento: a tarefa não muda a resposta. A decisão sobre a entrega continua com autor e auditoria, e a tarefa não acrescenta nenhum destino de envio.

Bloqueantes: nenhum.

Recomendações:
- O aviso da correção de objetiva ainda diz "A coordenação suspendeu" (`entregas.ts`, `avisoDaFuncaoSuspensa`). Isso fica para a 7.0, como a tarefa já declara. Registro aqui só para a validação conferir que a 7.0 fecha o ponto, porque citar a coordenação expõe a origem e essa operação é nossa, não da escola.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-17 03:11:09 · `tasks/prd-agentes/6_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum mudou nesta tarefa. A tarefa grava só em `entrega`, por `EntregaRepository.decidir`, e o autor é sempre a pessoa da sessão. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. A suspensão não decide nada pela professora: ela só tira o aprovar, e quem rejeita continua sendo a pessoa, com justificativa. A aprovação que já existia continua valendo.

Aprovação registrada: ok.
- **Único caminho:** procurei onde a versão adaptada vira aprovada. O único caminho é `POST /v1/entregas/:id/decidir` (`apps/api/src/entrega/entrega.service.ts:116`). Aplicar a versão à turma e gerar o PDF continuam exigindo a entrega aprovada (`atividade-aplicada.service.ts:32`, `artefato.service.ts:341`).
- **Aprovar com a adaptação suspensa:** responde `FUNCAO_SUSPENSA`. Nada é gravado nem auditado, e o estado, o autor e a data ficam nulos. Isso vale para as três origens da suspensão: a coordenação, a Turmma nesta escola e a Turmma em todas (`entrega.int.test.ts`, bloco "a adaptação pendente com a função suspensa só se rejeita").
- **Rejeitar com a adaptação suspensa:** grava o estado, o autor (`decidida_por`), a justificativa e uma linha de auditoria.
- **Corrida com a suspensão:** a aprovação trava a entrega com `for update` e só então lê a suspensão, na mesma conexão. A janela que sobra é a da Tech Spec §13 e tem teste próprio. Ela não fere a regra 70: o que se grava ali continua sendo uma aprovação humana registrada.
- **A exceção do tutor (D47):** não aparece em nenhum outro agente.

Supervisão do tutor: ok. A tarefa não toca o tutor.

Autonomia declarada e visível: sim. As fotos mostram "O que cada função faz sozinha, e o que espera você" e o selo IA em cada balão (`professora--professor-time-assistente--computador.png`, `vazia--professora--professor-time-assistente--computador.png`). Nas fotos não há nota, conceito nem sugestão de nota em discursiva ou redação. Também não há nada que induza uso. O aviso da adaptação suspensa não diz quem suspendeu: `entregas.ts:125`, com `Time.test.tsx` e o e2e conferindo `not.toMatch(/coordena|turmma/i)`.

Bloqueantes: nenhum.

Recomendações:
1. **Governança desatualizada (antes de a `spec/agentes` ir para a `develop`).** `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:172` e `:184`: o texto que a coordenação lê ao confirmar a suspensão da adaptação (`EFEITO_DA_SUSPENSAO.adaptacao`) ainda diz que a pendente "continua podendo ser aprovado ou rejeitado". Desde esta tarefa isso é falso. O teste `textos-da-governanca.test.ts:170` exige esse texto. O erro é no sentido seguro (a tela promete mais do que o servidor deixa) e a 5.3 já é dona da troca. Mesmo assim, é a tela que a regra 70, item 5, manda a coordenação poder apontar. Ela tem de estar certa antes de a `spec/agentes` ir para a `develop`. Se a 5.0 ainda não estiver feita nessa hora, a troca vem antes, separada dela.
2. **Roteiro da demonstração.** `docs/roteiro-da-demonstracao.md:312` diz "O que já foi produzido continua podendo ser decidido pela professora". É o mesmo erro, e a 5.4 é dona dele. Não deve chegar a uma demonstração com esse texto.
3. **Fala das discursivas (vem da 14.0, fora deste diff).** Na foto `.processo/vitrine/professora--professor-time-assistente--celular-2.png`, o balão "Assistente · correção de objetiva", com o selo IA, diz "As discursivas de ... estão corrigidas". Quem produz o texto é `apps/web/src/areas/professor/artefatos/entregas.ts:62`. A voz passiva não afirma que a IA corrigiu, mas o leitor pode entender assim, e isso encosta na D55. Sugiro que a fala diga quem corrigiu, por exemplo "Você corrigiu as discursivas de…", e que um teste prenda a frase.
4. **Auditoria da rejeição.** Os casos novos de "rejeitar grava" conferem só `toHaveLength(1)`. Valeria conferir `autor_usuario_id` e também que a justificativa não vai para a auditoria (regra 20). Os casos antigos já cobrem isso fora da suspensão, por isso não bloqueia.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-17 03:11:10 · `tasks/prd-agentes/6_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança está na decisão do professor sobre a versão adaptada, em `POST /v1/entregas/:id/decidir`, e não passa por login, tutor, sala, prova, fila, gateway de IA, migration nem deploy.
Rate limit: ok. Nenhum limite novo, e nenhum por IP.
Fila e prioridade: ok. A tarefa não cria job, e a conferência é uma leitura indexada dentro do request.
Concorrência: protegida.
Índice e paginação: ok.
Degradação de IA: não se aplica. A tarefa não chama modelo. A falha ao ler a suspensão fecha a porta com `IA_INDISPONIVEL`, que é o comportamento que `exigirFuncaoAtiva` já tinha.
Migration: não se aplica.
Métrica e alerta: ok. Não há caminho quente novo nem alerta novo, e a métrica HTTP que já existe cobre o endpoint.
Bloqueantes: nenhum.

Na concorrência, o que olhei:
- **Ordem na aprovação:** em `apps/api/src/entrega/entrega.service.ts:100-105`, a aprovação primeiro trava a linha da entrega (`select … for update`, dentro do escopo de quem decide), relê o estado e só então lê a suspensão, na mesma conexão da transação. Não pede uma segunda conexão ao pool enquanto segura a trava.
- **Clique duplo:** quem chega depois espera a trava e relê o estado. O `update … where estado = 'pendente'` continua como segunda barreira. O teste com `Promise.all` prova uma gravação só e uma auditoria só.
- **Aprovar × suspender com a ordem forçada:** em `apps/api/src/entrega/entrega.int.test.ts`, uma terceira conexão segura a entrega e o teste usa `esperarNaTrava`. O que ele confere é o estado no banco, não o tempo.
- **Janela que sobra:** a suspensão que se confirma depois de a aprovação ler continua deixando a entrega aprovada. Isso está declarado em `tasks/prd-agentes/techspec.md` §13 e é coberto por um gatilho só de teste.
- **Travamento mútuo (deadlock):** a aprovação só trava a linha da entrega. Nenhum caminho trava outra tabela e depois a entrega na ordem inversa.

No índice: `lock` lê uma linha só pela chave primária. O vínculo (`exists`) e a disciplina são subconsultas, então o `for update` só alcança a tabela `entrega`. Também não há listagem nova.

Recomendações:
- `apps/api/src/entrega/entrega.repository.ts:117`: `.for('no key update')` basta, porque a gravação que vem depois não muda chave, e evita conflito com o `key share` de chave estrangeira. Hoje não há efeito na prática, porque só `correcao` e `validacao_do_lote` apontam para `entrega`, e as duas só apontam para lote. Fica pela coerência com `correcao.repository.ts:204`, se ela for revista junto.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-17 03:11:26 · `tasks/prd-agentes/6_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo, para o código atual)
Bloqueantes: nenhum

O que conferi para chegar a isso:

- **Escopo.** As subtarefas 6.1 a 6.4 estão feitas. A tarefa não tocou em nada da 5.0 nem da 7.0: o texto da correção, o selo da lista de funções e o `EFEITO_DA_SUSPENSAO` da Governança continuam como estavam, como o documento manda.
- **Tech Spec §5, "Suspensão", item 4.** A aprovação trava a entrega com `for update` (`EntregaRepository.lock`, dentro do alcance de quem decide) e só depois chama `exigirFuncaoAtiva` na mesma `tx`. Rejeitar não consulta a suspensão.
- **Ordem das respostas.** `porId` responde `NAO_ENCONTRADO` antes da suspensão, e a entrega já decidida responde `ENTREGA_JA_DECIDIDA` antes de `FUNCAO_SUSPENSA`.
- **Tela (§9).** O aviso tem o texto da spec, não diz quem suspendeu, e o Aprovar some só quando a leitura do time confirma a suspensão.
- **Divergências.** O que a spec não dizia foi registrado em `techspec.md` §5, "Ao implementar a 6.0". O `cenarios.md` já tinha as duas linhas do RF14 e a corrida "Aprovar a adaptação × suspender". Não sobra divergência só no `6_task.md`.
- **Busca pelo texto antigo (6.3).** Rodei de novo. Sobram quatro ocorrências, e cada uma bate com uma justificativa da tarefa: o último ramo de `avisoDaFuncaoSuspensa`, o `textos-da-governanca` (fica para a 5.0), `docs/mvp-rapido.md:218` (decisão registrada, com a linha nova logo depois) e o roteiro da demonstração (fica para a 5.4).
- **Regras 00 e 40.** O erro é tipado com código já existente. Nenhum controller foi tocado. O diff não tem `.skip`, `.only`, `any` nem `TODO`.
- **Fotos.** Mostram só o estado de controle, com a função ativa, e nada nelas contradiz a tarefa. O estado suspenso eu conferi pelo código e pelos testes.

Recomendações:
- `apps/api/src/entrega/entrega.int.test.ts`, no caso "a versão aprovada antes da suspensão (%s) continua valendo: o PDF sai limpo…": o título promete o PDF, mas o caso só confere a aplicação à turma. Tire "o PDF sai limpo" do título ou acrescente a asserção do PDF.
- Mesmo arquivo: falta um caso HTTP com a professora de A aprovando uma entrega de B enquanto a adaptação de B está suspensa, esperando `404 NAO_ENCONTRADO` e não `409 FUNCAO_SUSPENSA`. Hoje a ordem já está certa (`porId` vem antes), mas nenhum teste a segura se alguém reordenar o `decidir`. O `tenancy-guardian` registrou a mesma recomendação.
- `apps/web/src/areas/professor/assistente/Time.tsx:354`: o botão Aprovar ficou numa linha só, enquanto o Rejeitar logo abaixo continua quebrado em várias linhas. Os dois deviam seguir a mesma forma.
- O `EFEITO_DA_SUSPENSAO` da Governança (`apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:172`) agora contradiz o comportamento da adaptação: ainda diz que o que espera o professor "continua podendo ser aprovado". Está fora do escopo e é da 5.0, mas a coordenação vai ler o texto desatualizado até lá.

## test-engineer · 1ª rodada · APROVADO · 2026-12-17 03:12:37 · `tasks/prd-agentes/6_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** com a função ativa, a adaptação pendente se aprova. Com a adaptação suspensa, aprovar responde `FUNCAO_SUSPENSA` e nada é gravado nem auditado. Rejeitar continua gravando, com autor, justificativa e auditoria.
- **Origens da suspensão:** as três (pela coordenação, pela Turmma na escola, pela Turmma em todas). Com as duas origens vigentes, retomar uma só não libera a aprovação.
- **Bordas:** a entrega aprovada antes da suspensão continua aplicável à turma. A já decidida responde `ENTREGA_JA_DECIDIDA`, e não `FUNCAO_SUSPENSA`. A suspensão de outra função (`conversa_e_ferramentas`) não segura a aprovação. A suspensão chega com a tela aberta. A leitura do time ainda carregando ou falhando não faz a tela afirmar a suspensão.
- **Permissão e isolamento:** a suspensão em B não afeta A, e "em todas" vale também para A. O `lock` com o contexto errado não trava nem lê nada: testado com a professora de B, a colega de outra turma, a professora de Física e o ano letivo anterior. A professora de B entrando na aba da de A não vê o aviso de A.
- **Concorrência:** aprovar e suspender ao mesmo tempo, com a ordem forçada por uma terceira conexão. A janela da §13 (a suspensão que chega depois de a aprovação ler). Duas aprovações em paralelo com `Promise.all`.

**Cobertos:** cada linha da tabela de testes tem um caso com o nome citado.
- `entrega.int.test.ts` tem os casos `it.each(ORIGENS)` de aprovar, rejeitar, retomada, aprovada antes e só na escola B, além das duas origens vigentes, outra função, já decidida, a corrida com `esperarNaTrava`, a janela residual com `WriteBlockTrigger`, as aprovações em paralelo e o `lock` no repository com quatro contextos errados e um certo.
- `artefato.int.test.ts` tem o caso reescrito.
- `entregas.test.ts` e `Time.test.tsx` têm os seis casos de tela, com o pedido e a releitura presos.
- O e2e `professor-entregas.spec.ts` cobre o aviso, a falta do Aprovar e a rejeição, com `paginaNaoRola`, `horizontalOverflow` e a troca de professora na mesma aba.

Os 24 blocos de mutação batem com o `git diff`. As linhas que ficaram sem bloco têm motivo que se sustenta:
- **`NAO_ENCONTRADO` depois do `lock`:** o `for update` sem alteração na linha não reavalia o alcance, então o cenário não se força no banco de teste.
- **Os `instanceof ApiError`:** só estreitam o tipo para ler o código.
- **Os dois códigos de `falhaDaDecisao`:** a mutação fica verde por causa da ordem do `onError` do TanStack, como o documento explica.

As asserções olham o banco (estado, autor, data, auditoria) e a tela depois da leitura, e não só o status. Não há `.skip`, `.only` nem teste comentado, e nada chama provedor de IA. Rodei `Time.test.tsx` e `entregas.test.ts`: 27 de 27 passaram. Não rodei a integração, para não gravar a suspensão "em todas" no banco que os outros revisores usam ao mesmo tempo. As mutações dela já foram provadas no portão.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Nome que promete mais do que o teste confere** (`apps/web/src/areas/professor/assistente/Time.test.tsx:162`). O nome termina em "com a leitura, some", mas nada confere isso. O ramo `tentativas > 1` nunca roda: `shouldRetry` não repete um 404 `NAO_ENCONTRADO`. Ou o teste dispara uma releitura e confere que o Aprovar some, ou o trecho sai do nome e o ramo sai do código. A metade positiva já está provada em outro caso.
2. **"o PDF sai limpo" sem asserção** (`apps/api/src/entrega/entrega.int.test.ts:509`). O nome diz isso, e nenhuma linha olha o PDF. Ou se acrescenta a asserção, ou se tira o trecho do nome.
3. **Conexão devolvida com a trava presa** (`apps/api/src/entrega/entrega.int.test.ts:546-558`). Se `esperarNaTrava` falhar, o `finally` chama `terceira.release()` sem `rollback`. A conexão volta ao pool no meio da transação, ainda travando a entrega, e a aprovação no ar fica pendurada. Isso transforma uma falha clara em travamento. O certo é fazer `rollback` no caminho que não chegou ao `commit`.
4. **A mutação que tira o `for update` fica vermelha pelo prazo, e não pelo estado.** Ela falha porque o `aguardar` de `esperarNaTrava` esgota (a aprovação passa a esperar no `update`, que o padrão não casa), e não na asserção sobre o banco. Continua sendo vermelho pelo motivo certo, porque a aprovação deixou de esperar na trava. Vale uma linha no documento dizendo isso, já que o "Como testar" afirma que a asserção é o estado no banco.
5. **Isolamento com a função suspensa.** A Autoconferência, no item 4, diz que "o teste de B recebe `NAO_ENCONTRADO` e nunca `FUNCAO_SUSPENSA`". Mas o caso de isolamento por HTTP (`entrega.int.test.ts:141`) roda sem suspensão nenhuma. Hoje a ordem `porId` → `lock` com escopo → `exigirFuncaoAtiva` impede o vazamento por construção. Mesmo assim, uma variante do caso de isolamento com a suspensão "em todas", comparando a resposta com a de um id inexistente, deixaria escrita a garantia da regra 10, item 6.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-17 04:27:50 · `tasks/prd-agentes/6_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff desde a 1ª rodada só mexe em testes, numa formatação de `Time.tsx`, no `TODO.md` e na tarefa. `EntregaRepository.decidir` continua gravando `decidida_por` com o usuário da sessão, e nenhum job, seed nem webhook chama `decidir`. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok
- Com a adaptação suspensa, a entrega pendente só pode ser rejeitada. Aprovar responde `FUNCAO_SUSPENSA` e não grava nada, nem na entrega nem na auditoria.
- Rejeitar grava a decisão, quem decidiu e a justificativa. O caso novo em `entrega.int.test.ts:483-490` também confere a auditoria: autor, `antes`/`depois` e que a justificativa não entra nela (regra 20, item 10).
- A exceção da D47 não se estende a nenhum outro agente.

Supervisão do tutor: ok. A tarefa não toca o tutor.

Autonomia declarada e visível: sim
- Na escola vazia, "O que cada função faz sozinha, e o que espera você" e o cartão "O que o Assistente de ensino faz por você" aparecem em português comum (`vazia--professora--professor-time-assistente--computador.png`, `vazia--...--celular.png`). A função de conversa diz "Não corrige nem dá nota a texto de aluno".
- Na escola cheia, todo balão leva o selo "IA" e a função do agente. A adaptação pendente diz que "só pode ir aos alunos depois que você aprovar" e mostra Aprovar e Rejeitar… (`professora--...--celular-1.png`). Essas fotos são o controle, com a função ativa.

Conferência do que mudou depois da aprovação da 1ª rodada:
- **`Time.tsx:355`**: o Rejeitar só mudou de formatação e continua preso a `decideAqui` (`entregas.ts:142`). O Aprovar continua dependendo de `canAprovarAqui(entrega, suspensa)` (`entregas.ts:150`). Com a função suspensa, o comportamento segue o que eu aprovei.
- **`Time.test.tsx:162`**: o caso perdeu a metade em que a leitura do time chega e o Aprovar some. Essa metade já está coberta por `Time.test.tsx:129` e `:179`, então a regra continua presa por teste.
- **`entrega.int.test.ts:531-541`** (caso novo): com a adaptação suspensa na escola B, as duas professoras de A recebem `NAO_ENCONTRADO` ao tentar a entrega de B, a mesma resposta de um id inexistente. Nunca recebem `FUNCAO_SUSPENSA`, a entrega de B segue pendente e nada é auditado. Isso reforça a regra 10, item 6.
- **`entrega.int.test.ts:564-578`**: o caso da trava passou a fazer `rollback` quando a espera falha. É só a limpeza do teste, a asserção da regra não mudou.
- A documentação no schema, no `suspensao.repository.ts` e no service bate com o comportamento.

Bloqueantes: nenhum

Recomendações:
- A fala "As discursivas de … estão corrigidas", num balão com selo IA, continua igual (`professora--professor-time-assistente--celular-2.png`; produzida por `falaDaEntrega` em `apps/web/src/areas/professor/artefatos/entregas.ts`). Ela encosta na D55, mas já existia antes desta tarefa e está registrada no `TODO.md` com destino. Continua como recomendação: trocar por "Você corrigiu as discursivas de…" e prender a frase num teste.
- Trocar `.for('update')` por `.for('no key update')` em `apps/api/src/entrega/entrega.repository.ts` (método `lock`). Também já está registrado no `TODO.md`, e não é da minha regra.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-17 04:28:13 · `tasks/prd-agentes/6_task.md`

VEREDITO: APROVADO
Tela vista: sim (5 fotos lidas, escola cheia e vazia, computador e celular). A vitrine não tem o estado suspenso. Ele foi conferido pelo código e pelos testes.
Estados: ok. O carregando e o erro do time têm teste em `Time.test.tsx:162` (o Aprovar fica e o aviso não aparece). O vazio convida, com "Pedir ao Assistente" e "Ver as ferramentas". O estado com dado aparece nas fotos cheias.
Acessibilidade: ok. O Rejeitar e o Aprovar levam o título da entrega num `sr-only`, e o rótulo do botão continua começando por "Rejeitar" ou "Aprovar".
Chromebook fraco: sem mudança desde a rodada aprovada. A mudança é de formatação, sem efeito em desempenho.
Celular: ok a 360 px, sem rolagem horizontal nem corte. Aprovar e Rejeitar… têm cerca de 44 px de altura na foto (`celular-1`) e quebram em duas linhas sem esconder a ação. Nada depende de hover.
Ação oficial protegida: sim. O Aprovar e o Rejeitar abrem diálogo (`open(entrega, 'aprovar' | 'rejeitar')`). Com a função suspensa, o Aprovar some e o aviso aparece.

Rejeitar em `Time.tsx` (~linha 355): a mudança é só de formatação. O `decideAqui(entrega) && <Button variante="perigo" … onClick={() => open(entrega, 'rejeitar')}>` mantém a variante, o handler, a condição e o texto. A foto mostra o Rejeitar… em vermelho, no mesmo lugar, depois do Aprovar. Não muda o que aprovei.

`Time.test.tsx:162`: o teste perdeu a metade em que a leitura chega e o Aprovar some. Essa metade já está coberta pelo teste da linha 129 e pelo da linha 179 (tela aberta, com a leitura mudando e o aviso aparecendo). Sem perda de cobertura. O teste editado ficou mais determinístico, porque a leitura presa agora usa uma promise em vez de um contador de tentativas.

Bloqueantes: nenhum.
Recomendações (as da rodada anterior seguem com o destino que o documento deu):
- Selo e aviso da correção: tarefa 7.0.
- Foto do estado suspenso: o Validador.
- Em `Time.tsx`, o Rejeitar e o Aprovar em linhas longas únicas dificultam a leitura do diff. É só gosto.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-17 04:28:15 · `tasks/prd-agentes/6_task.md`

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
Recomendações:
- Fica a da 1ª rodada, já registrada no `TODO.md`: trocar `.for('update')` por `.for('no key update')` em `entrega.repository.ts` (`lock`) e em `correcao.repository.ts`, os dois juntos.

Conferência desta rodada:
- No código de produção, o único arquivo que mudou é `apps/web/src/areas/professor/assistente/Time.tsx`, e a mudança é só de formatação do botão Rejeitar. A trava, a ordem de leitura da suspensão e o escopo do repositório continuam como aprovei na 1ª rodada. Na árvore de trabalho, `entrega.repository.ts`, `entrega.service.ts`, `schema/entrega.ts`, `suspensao.repository.ts` e `entrega.int.test.ts` são iguais à árvore 54e7936f763d.
- O teste da corrida, em `apps/api/src/entrega/entrega.int.test.ts:560-583`, ganhou um `rollback` no `finally` quando a espera falha antes do `commit`. Com isso a conexão não volta ao pool ainda segurando a trava da entrega. A prova da corrida continua a mesma.
- O caso novo de isolamento com a função suspensa na escola B (`:531-541`) devolve `NAO_ENCONTRADO`, igual ao de um id inexistente, e não grava nada na entrega nem na auditoria. Nada muda no caminho quente.

Para registro: rodei sem querer `git add -N .` (e `git write-tree`), o que marcou `tasks/prd-agentes/achados/6_task.md` como "intent-to-add" no índice. Desfiz com `git reset -- tasks/prd-agentes/achados/6_task.md` e o arquivo voltou a aparecer como `??`. Nenhum arquivo da árvore de trabalho foi alterado.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-17 04:28:33 · `tasks/prd-agentes/6_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. Esta rodada mudou só teste e forma. A justificativa da rejeição, que é texto do professor, continua na linha da `entrega` e fora da auditoria.

Fora da tabela de dados do docs/lgpd.md: nenhum.

Autorização por objeto: ok, e mais coberta que na 1ª rodada. O caso novo em `apps/api/src/entrega/entrega.int.test.ts:531-541` cobre duas sessões da escola A, a professora e a colega. Elas tentam decidir uma entrega da escola B, com a função suspensa em B. Recebem `404 NAO_ENCONTRADO`, a mesma resposta de um id inexistente (`randomUUID`), e nunca `FUNCAO_SUSPENSA`. A resposta não confirma que a entrega existe nem revela que B suspendeu a função. O teste também confere que a entrega de B continua pendente e sem auditoria.

Logs: limpos. O diff não acrescenta log.

Auditoria: presente. O teste de rejeição com a função suspensa (`entrega.int.test.ts:483-492`) agora confere quem é o autor e o que estava antes e depois. Também prova que o texto da justificativa não vai para o registro de auditoria. Isso bate com `apps/api/src/entrega/entrega.service.ts:65`, onde a auditoria `entrega.decidida` é gravada sem a justificativa.

Envio externo: nenhum nesta rodada. Fluxo de decisão só no servidor, sem chamada a modelo.

Seed/fixture: sintético. Nas fotos aparecem só nomes sintéticos ("Professora Sintética Helena 3a41b791", "Colégio sintético da vitrine cheia", turmas com sufixo hash), o mesmo na escola cheia e na vazia, no computador e no celular.

Fotos (`.processo/vitrine/professora--professor-time-assistente--{computador,celular-1,celular-2}.png`, `vazia--…--{computador,celular}.png`): a professora vê só o próprio feed. Nenhum nome, matrícula ou resposta de aluno aparece nas falas do Assistente nem no bloco "Esperando você". O nome de quem aprovou aparece só para a professora da turma, como já estava aprovado na 1ª rodada. A troca em `Time.tsx` (o botão Rejeitar) é só de forma e não muda o que a tela mostra.

O ajuste do `rollback` no caso da trava (`entrega.int.test.ts:564-578`) é higiene de teste e não afeta privacidade.

Bloqueantes: nenhum.

Recomendações:
- A recomendação da 1ª rodada continua valendo: o aviso da correção de objetiva ainda cita a coordenação. O destino registrado é a tarefa 7.0, subtarefa 7.4.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-17 04:29:02 · `tasks/prd-agentes/6_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum
Recomendações:
- Na foto `.processo/vitrine/professora--professor-time-assistente--celular-2.png`, o balão com o selo IA ainda diz "As discursivas de … estão corrigidas", texto que vem de `entregas.ts` (`falaDaEntrega`). O texto é de antes desta tarefa e está fora do diff dela. Já está no `TODO.md`, e deve ser corrigido antes de a `spec/agentes` ir à `develop`, junto com o `EFEITO_DA_SUSPENSAO` da tarefa 5.0.
- O teste do time carregando, em `apps/web/src/areas/professor/assistente/Time.test.tsx:162`, agora prova só a metade em que a tela não afirma a suspensão. A outra metade, em que a leitura do time chega e o Aprovar some, depende do caso da tela aberta (linha 179). Hoje está coberta. Se aquele caso mudar, ela fica sem teste.

Conferência das recomendações da 1ª rodada, no diff:
- **Título do "PDF sai limpo":** aplicada. Em `apps/api/src/entrega/entrega.int.test.ts:513`, o título descreve o que o teste prova: aprovar de novo dá `ENTREGA_JA_DECIDIDA` e a versão ainda é aplicada à turma.
- **A × B com a função suspensa:** aplicada, em `entrega.int.test.ts:531`, para as três origens.
  - A professora e a colega de A recebem `NAO_ENCONTRADO`, a mesma resposta de um id inexistente.
  - Nunca recebem `FUNCAO_SUSPENSA`, que confirmaria que a entrega existe.
  - A entrega de B segue pendente e sem auditoria.
  - O teste é efetivo: sem o escopo no repository, ou com `exigirFuncaoAtiva` antes de `porId`, a resposta seria 409 e o teste quebraria.
- **Aprovar e Rejeitar na mesma forma:** aplicada em `apps/web/src/areas/professor/assistente/Time.tsx:353-354`, sem mudar o comportamento.
- **`EFEITO_DA_SUSPENSAO` da Governança:** passado à tarefa 5.0 e registrado em "Recomendações sem aplicar", com o motivo.

O que mais mudou no diff:
- **Auditoria do rejeitar:** o caso agora confere o autor, o antes e o depois, e que a justificativa não vai para a auditoria (regra 20, item 10).
- **Caso da trava:** se a espera falhar antes do commit, a conexão desfaz a trava antes de voltar ao pool.

Nada disso cria regressão nem divergência da Tech Spec.

## test-engineer · 2ª rodada · APROVADO · 2026-12-17 04:29:30 · `tasks/prd-agentes/6_task.md`

VEREDITO: APROVADO

**Cenários exigidos (a mesma lista da 1ª rodada):**
- **Caminho feliz:** com a função ativa, a professora aprova e o pedido é aceito.
- **Bordas:**
  - suspensão pela coordenação, pela Turmma na escola ou pela Turmma em todas;
  - duas suspensões ao mesmo tempo, em que retomar só uma não libera a aprovação;
  - a função retomada;
  - a aprovada antes da suspensão continua valendo;
  - a já decidida responde `ENTREGA_JA_DECIDIDA`, não `FUNCAO_SUSPENSA`;
  - suspensa outra função, a adaptação não é segurada;
  - na tela, o time carregando ou com a leitura falhando, a suspensão com a tela aberta, a entrega decidida em outra aba e outro erro da decisão.
- **Permissão:** rejeitar continua possível com a função suspensa, e o Aprovar some da tela.
- **Isolamento:** suspensão só em B não segura A, e a professora de A não alcança a entrega de B.
- **Concorrência:** a suspensão que se confirma enquanto a aprovação espera a trava da entrega, e a janela residual da Tech Spec §13.

**Cobertos, no que mudou desde a rodada aprovada:**
- **Isolamento com a função de B suspensa** (`entrega.int.test.ts:531`): roda as três origens, com a professora e a colega de A. Confere que a resposta é `NAO_ENCONTRADO`, a mesma do id inexistente, e nunca `FUNCAO_SUSPENSA`. No banco, a entrega segue pendente, sem autor e sem auditoria. O bloco de mutação (`exigirFuncaoAtiva` antes do `porId`) e a linha da tabela do documento (`6_task.md:63`) citam esse caso pelo nome.
- **Rejeitar com a função suspensa** (`:481`): a auditoria agora confere o autor, o antes e o depois. Também confere que a justificativa não vai para a auditoria (regra 20, item 10).
- **Trava da terceira conexão** (`:564-578`): o rollback quando a espera falha antes do commit está correto. A conexão não volta ao pool com a entrega travada, e a falha que aparece é a da espera.
- **`Time.test.tsx:162`:** a metade "a leitura chega e o Aprovar some" saiu deste caso, mas segue provada no caso da tela aberta, nas linhas 208-214: o Aprovar some e ficam o Rejeitar e o aviso.
- **Os dois blocos novos do Rejeitar em `Time.tsx`:**
  - `decideAqui` trocado por `true`: o caso "a entrega que outra aba já decidiu" o derruba, porque exige que nenhum Aprovar ou Rejeitar fique na entrega decidida (linha 249).
  - `decideAqui(entrega) && null`: o caso "com a adaptação suspensa, a pendente perde o Aprovar" o derruba, porque exige o Rejeitar na pendente suspensa (linha 136).
- **Mudança em `Time.tsx`:** só tirou os parênteses do JSX do Rejeitar. Não muda comportamento.
- **Rodei os dois arquivos:** `npx vitest run` no `Time.test.tsx` deu 9 de 9 verdes, e no `entrega.int.test.ts` deu 48 de 48. Não há `.skip`, teste comentado nem mock que esconda a regra. Nenhum teste chama provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. No bloco de mutação do `exigirFuncaoAtiva` antes do `porId` (`6_task.md:344-352`), o caso citado roda as três origens, mas só "turmma em todas" fica vermelho. Nas outras duas a suspensão é só de B, e o contexto de A não a vê. O bloco vale como está; uma frase no documento dizendo qual origem prova a ordem evita que alguém, na retro, "simplifique" o `it.each` para uma origem só e perca a prova sem perceber.
2. A asserção nova de que a justificativa não vai para a auditoria (`entrega.int.test.ts:490`) é de teste e não tem mutação, o que está correto, porque não há código novo de produção nesse ponto. Se essa regra (regra 20, item 10) não estiver protegida em outro lugar, vale citar este caso na tabela "Testes que provam a regra", para ele não sumir numa limpeza.

Arquivos:
- `apps/api/src/entrega/entrega.int.test.ts`
- `apps/web/src/areas/professor/assistente/Time.test.tsx`
- `apps/web/src/areas/professor/assistente/Time.tsx`
- `tasks/prd-agentes/6_task.md`
