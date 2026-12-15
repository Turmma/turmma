# Achados das revisões — `tasks/correcoes/2026-12-14-e2e-compose-build-eof.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-14 09:41:48 · `tasks/correcoes/2026-12-14-e2e-compose-build-eof.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A correção mexe só na esteira (`tools/ci/compose.ts`, `tools/ci/executar.ts`, `tools/ci/daemon-perdido.ts`, `tools/testes/compose.ts`, o teste novo `tools/ci/subida-do-compose.test.ts` e `TODO.md`). Nenhum desses arquivos toca schema, repository, job, seed, importação ou webhook. Então: sim, não há escrita sem autor humano.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (a tarefa não tem saída de IA nem fluxo que chegue ao aluno)
Supervisão do tutor: ok (o tutor não é tocado)
Autonomia declarada e visível: sim (a declaração dos agentes e a governança não mudaram)
Bloqueantes: nenhum
Recomendações:
- O `TODO.md` registra que, se o daemon do Docker cair durante o Playwright, a fatia continua vermelha. Os e2e que provam a regra 70, como `e2e/aluno-tutor.spec.ts`, podem então falhar por causa do runner e não do produto. Vale tratar essa falha como problema de infra na triagem, e não como regressão de conformidade.

Diff auditado: `tools/ci/daemon-perdido.ts`. A mudança é só repetir o `docker compose up` quando a conexão com o daemon do Docker cai. Não tem prompt, campo de nota, tela nem indicador de professor. A tarefa não trouxe fotos da tela, e a mudança não altera nenhuma.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-14 09:41:49 · `tasks/correcoes/2026-12-14-e2e-compose-build-eof.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção mexe só na esteira de CI. Ela repete o `docker compose up` quando o daemon do Docker cai: a regra está em `tools/ci/daemon-perdido.ts`, é chamada por `etapaCompose` (`tools/ci/compose.ts`) e por `composeAssincronoOuFalha` (`tools/testes/compose.ts`), e a etapa ganhou o gancho `Etapa.rodar` (`tools/ci/executar.ts`). Não há schema, migration, repository, endpoint nem DTO no diff.

Fora da tabela de dados do docs/lgpd.md: nada. A tarefa não cria nenhum campo novo.

Autorização por objeto: não se aplica. Nenhuma rota foi criada ou alterada.

Logs: limpos. A etapa `up` agora passa por um `pipe` e guarda a saída em memória (`composeNoLog`, `tools/ci/compose.ts`), mas o que vai para o log do job é o mesmo de antes. Essa saída é o progresso do `docker compose`: build, contêineres e healthcheck, sem dado de aplicação. A cópia guardada só serve para conferir o padrão `DAEMON_PERDIDO` e para a mensagem de erro, e não sai do processo. O `logs` e o `down` continuam com `stdio: 'inherit'`, sem mudança.

Auditoria: não se aplica. A tarefa não tem leitura de aluno, exportação, nota, permissão nem aprovação de IA.

Envio externo: nenhum. Não há chamada a provedor de IA nem a serviço terceiro.

Seed/fixture: sintético. Os dados de teste de `tools/ci/subida-do-compose.test.ts` são linhas de log do Docker (`target realtime-2: ... EOF`, `Container api-1 Healthy`, `Cannot connect to the Docker daemon`) e um `spawn` falso. Não há pessoa nem dado de escola.

Bloqueantes: nenhum.

Recomendações: nenhuma para a regra 20.

Pergunta de fechamento: a correção não muda o que o sistema guarda sobre um aluno nem para onde isso é enviado, então a resposta continua a que era antes dela.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-14 09:42:11 · `tasks/correcoes/2026-12-14-e2e-compose-build-eof.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção da esteira: nenhuma seção da Tech Spec trata disso, e a correção não muda a arquitetura do produto. Segue a regra de repetição que a correção `2026-12-14-infra-compose-build-eof` já tinha definido, com o mesmo padrão de erro, as mesmas 5 tentativas e a mesma espera de 5 s, e só a leva a mais um lugar. O `TODO.md` registra o que ficou de fora.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Recomendações:
1. `tools/ci/executar.ts:20`: quando a etapa tem `rodar`, o `comando`, os `argumentos` e o `ambiente` dela são ignorados sem aviso. Hoje só o `etapaCompose` usa `rodar`, e ele não leva `ambiente`, então não há bug. Mas uma etapa que um dia tiver os dois perde o ambiente sem que ninguém perceba. Duas saídas: tipar `Etapa` como união, com o spawn de um lado e o `rodar` do outro, ou fazer `rodarEtapa` dar erro quando vierem `rodar` e `ambiente` juntos.
2. `tools/ci/compose.ts:150-153`: o `composeNoLog` guarda em memória toda a saída do `up --build` só para testar uma expressão regular no fim. Em build de muitos serviços isso chega a alguns MB por tentativa. Não quebra nada hoje. Se crescer, basta guardar só o fim da saída ou testar o padrão linha a linha.
3. `tools/ci/daemon-perdido.ts:37`: a função confere de novo se o comando é `up`, o que o `etapaCompose` (`tools/ci/compose.ts:139`) já faz antes de chamá-la. A conferência repetida não atrapalha e deixa a função segura para quem a chamar direto, e duas mutações dependem dela. Só vale um comentário curto explicando por que ela está nos dois lugares.
4. A pior espera da subida do e2e passou a ser 6 builds mais 25 s de espera, e o orçamento do `prazo-do-e2e.ts` (`MINUTOS_FIXOS_DO_E2E = 4`) não conta com isso. Com o EOF caindo em segundos não pesa. Se a queda acontecer no fim de um build longo, a fatia pode chegar perto do limite de tempo do job. Vale anotar no documento como uma das coisas que a correção não cobre.

Arquivos auditados:
- `tasks/correcoes/2026-12-14-e2e-compose-build-eof.md`
- `tools/ci/daemon-perdido.ts`
- `tools/ci/compose.ts`
- `tools/ci/executar.ts`
- `tools/testes/compose.ts`
- `tools/ci/subida-do-compose.test.ts`
- `TODO.md`

## test-engineer · 1ª rodada · APROVADO · 2026-12-14 09:42:16 · `tasks/correcoes/2026-12-14-e2e-compose-build-eof.md`

**VEREDITO: APROVADO**

Os 22 casos dos dois arquivos passam (`npx vitest run tools/ci/subida-do-compose.test.ts tools/testes/compose.test.ts`). Não alterei nenhum arquivo.

**Cenários exigidos:**
- **Caminho feliz:** o `up --build` do e2e perde o daemon com a linha real da execução 49249627180, a subida é repetida e o Playwright roda depois dela, uma vez só.
- **Bordas:**
  - a espera de 5 s antes de repetir;
  - o daemon que não volta sai vermelho depois das 5 repetições, com o código da última;
  - build quebrado de verdade (`failed to solve`) sai vermelho na primeira tentativa, com o código dele, e o Playwright não roda;
  - `docker` que não nasce (127) e `docker` morto por sinal (`null` vira 1) continuam sendo falha;
  - a frase do daemon no meio de uma linha do log não repete a subida;
  - subida que passou não se repete, mesmo com a frase na saída;
  - o `up` da infra de `ci:integracao` e `ci:infra` é repetido sem religar a infra antes.
- **Restrição (o equivalente a permissão aqui):** comando que não é `up` (`down`, `logs`) não se repete e continua com `stdio: 'inherit'`.
- **Log:** a saída do `up` continua no log do job, cada uma no seu canal (stdout e stderr).
- **Isolamento entre escolas:** não se aplica; não toca dado de escola.
- **Concorrência:** não se aplica; é um processo só e sequencial na esteira.

**Cobertos:** todos os cenários acima.
- Os 8 casos de `tools/ci/subida-do-compose.test.ts` cobrem o caminho do e2e e da etapa da esteira.
- `tools/testes/compose.test.ts` cobre a regra compartilhada pelo caminho do `composeAssincronoOuFalha`, e todos os casos citados nas mutações existem com o nome exato.
- O teste é de verdade:
  - só o `spawn` é falso;
  - `etapasDoE2e`, `executarEtapas`, `etapaCompose` e `executarTestesComInfra` são os de produção;
  - o relógio é falso, então o prazo é provado sem depender de carga na máquina;
  - a fila esgotada estoura, e por isso um comando a mais não passa calado.
- Mutações conferidas contra o `git diff`:
  - todas as linhas novas com condição têm bloco: o `argumentos[0] !== 'up'` de `etapaCompose`, o `rodar !== undefined` de `rodarEtapa`, `codigo ?? 1`, o 127 do `error`, `saida +=`, `destino.write`, e no `daemon-perdido.ts` o regex, o `break`, a espera, o limite do laço, o `antesDeRepetir`, o `continue` e o `comando = argumentos`;
  - cada uma derruba o cenário pela cláusula certa. Por exemplo, sem o `rodar`, o caso cai no `spawn` com o código 1 do daemon perdido e o e2e sai 1 em vez de 0; sem o `!== 'up'`, a asserção de `stdio: 'inherit'` falha.
- Não há `.skip`, teste comentado, mock de coisa nossa nem chamada de provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `tools/ci/subida-do-compose.test.ts:140`: o caso junta "não nasce" e "morto por sinal" num `it` só. Separados, a mutação de um não mascararia a leitura do outro.
2. A etapa `logs dos serviços` (`tools/ci/compose.ts:186`) só está coberta de forma indireta, pelo `down`, como "não é `up`". Uma linha de asserção no mesmo caso deixaria explícito que o despejo do log nunca passa pelo `pipe`.
3. O caso do daemon que não volta não mede o tempo total do pior caso: 5 esperas de 5 s mais 6 builds dentro do teto do job de e2e. Fica para o `infra-guardian` ver se o teto da fatia aguenta 6 `up --build` seguidos; o documento não fala disso.

Arquivos auditados:
- tasks/correcoes/2026-12-14-e2e-compose-build-eof.md
- tools/ci/daemon-perdido.ts
- tools/ci/subida-do-compose.test.ts
- tools/ci/compose.ts
- tools/ci/executar.ts
- tools/testes/compose.ts

## infra-guardian · 1ª rodada · APROVADO · 2026-12-14 09:42:47 · `tasks/correcoes/2026-12-14-e2e-compose-build-eof.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança só altera a ferramenta da esteira (`tools/ci`, `tools/testes`). Login, tutor, sala, prova, fila, IA, migration e deploy de produção ficam como estavam.
Rate limit: não se aplica
Fila e prioridade: não se aplica
Concorrência: não se aplica. A repetição vale só para o `up`, que pode rodar de novo sem efeito a mais. São no máximo 5 voltas com espera de 5 s, e o Playwright nunca se repete.
Índice e paginação: não se aplica
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: não se aplica
Bloqueantes: nenhum
Recomendações:
- `tools/ci/executar.ts:20`: quando a etapa tem `rodar`, ela ignora `comando`, `argumentos` e `ambiente` sem avisar. Hoje só `etapaCompose` usa `rodar`, e ele não tem `ambiente`. Uma etapa futura com os dois perderia o ambiente sem ninguém perceber. Proponho que o tipo proíba os dois juntos (união discriminada) ou que a função dê erro quando vierem juntos.
- `tools/ci/compose.ts:150`: `composeNoLog` guarda em memória a saída inteira do `up --build`, e a regra só olha a saída da última tentativa. Hoje o tamanho é aceitável. Se o build ficar verboso, basta guardar o final da saída, que é onde a linha do daemon perdido aparece.

Rodei os 27 arquivos de `tools/ci` e `tools/testes/compose.test.ts`, e os 487 testes passaram. O caso novo, `tools/ci/subida-do-compose.test.ts`, usa a lista de etapas real do `ci:e2e` e só finge o `spawn`, sem chamar Docker de verdade nem provedor pago. O que a correção não cobre, a queda durante o Playwright e os scripts de carga, está registrado em `TODO.md`, na seção "Infra e operação".

## test-engineer · 2ª rodada · APROVADO · 2026-12-14 10:18:02 · `tasks/correcoes/2026-12-14-e2e-compose-build-eof.md`

VEREDITO: APROVADO

**Cenários exigidos:** esta é uma rodada nova. Auditei só o diff desde a 1ª rodada (`736a87f5..e7682633`). Os cenários da 1ª rodada continuam valendo:
- caminho feliz: a subida que perde o daemon é repetida, e o Playwright roda uma vez só;
- espera de 5 s antes de repetir, provada com relógio falso;
- a saída do compose continua no log do job, cada uma no seu canal;
- build quebrado de verdade fica vermelho na primeira tentativa;
- daemon que não volta fica vermelho depois de cinco repetições;
- `docker` que não nasce, ou que morre por sinal, continua sendo falha;
- a subida da infra da integração e do infra é repetida do mesmo jeito;
- comando que não é `up` não se repete.

Permissão e isolamento entre escolas não se aplicam, porque é código de esteira e não toca dado de escola.

**Cobertos:**
- **Separação do caso de falha em dois** (`tools/ci/subida-do-compose.test.ts:140` e `:145`). Cada mutação agora aponta para o seu próprio caso: `codigo: 127 → 0` cai em `toBe(127)` e `codigo ?? 1 → ?? 0` cai em `toBe(1)`. As duas chegam à cláusula pelo motivo certo, e uma não depende mais da outra para ficar vermelha. Os nomes nos blocos de mutação (documento, linhas 169-183) são exatamente os dos casos.
- **Asserção nova em `:171`.** Ela prova que `logs dos serviços` e `derrubar o ambiente` saem de `etapasDeEncerramento(1)` sem `rodar`, ou seja, sem passar pelo `pipe`. Se o desvio `if (argumentos[0] !== 'up') return etapa` for removido, o `logs` ganha `rodar` e o `toEqual` falha. Até aqui só o `down` estava coberto, pelo `stdio: 'inherit'`; agora o `logs` também está.
- **`tools/ci/daemon-perdido.ts:34`.** Só ganhou um comentário, e as mutações da linha 36 continuam valendo.
- **Documento e `TODO.md`.** O limite de tempo da fatia ficou declarado em "O que não cobre", e as duas recomendações da 1ª rodada foram registradas com destino e dono.
- Rodei `npx vitest run tools/ci/subida-do-compose.test.ts`: 9 de 9 verdes. Não há `.skip`, e o mock é só o `spawn`, que é o que está fora; as etapas e o executor são os de verdade.

**Bloqueantes:** nenhum.

**Recomendações:**
- Ajustar uma frase do documento, linha 52 de `tasks/correcoes/2026-12-14-e2e-compose-build-eof.md`. Hoje ela diz "espera 25 s entre eles", o que dá a entender 25 s a cada intervalo. A espera é de 5 s por repetição, 25 s somados nas cinco. Sugestão: "espera 5 s antes de cada repetição, 25 s ao todo".
- A linha 171 do teste passa de 150 colunas. Vale quebrar a asserção em duas linhas, para leitura.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-14 10:18:05 · `tasks/correcoes/2026-12-14-e2e-compose-build-eof.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido. O `conferir` retornou "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".
Bloqueantes: nenhum. A rodada anterior não exigiu nenhuma correção. O diff desde a 1ª rodada não muda o comportamento do código:
- `tools/ci/subida-do-compose.test.ts`: o caso que juntava duas provas virou dois testes. O registro de mutações do documento da tarefa já aponta cada mutação para o seu teste, com `toBe(127)` e `toBe(1)`. Ganhou também uma asserção nova: `etapasDeEncerramento(1)` não passa pelo `pipe`. Ela prova o que o comentário ao lado afirma sobre o despejo dos `logs`.
- `tools/ci/daemon-perdido.ts:34`: só entrou um comentário sobre por que o `up` é conferido de novo ali. Ele explica uma escolha que a leitura sozinha não mostra, então não é comentário óbvio.
- Documento da tarefa: entrou a limitação de tempo da fatia (até 6 subidas contra `MINUTOS_FIXOS_DO_E2E = 4` em `tools/ci/prazo-do-e2e.ts:17`), declarada e sem conserto escondido. Entrou também a tabela das recomendações que ficaram sem aplicar.
- `TODO.md`: as duas recomendações da 1ª rodada foram registradas, cada uma com dono e gatilho.
Recomendações:
- A limitação do tempo da fatia está só no documento da tarefa. Ela merece uma linha em `TODO.md`, na seção "Infra e operação", como as outras duas. Sem isso, quem mexer em `tools/ci/prazo-do-e2e.ts` não a encontra.

Arquivos relevantes:
- tasks/correcoes/2026-12-14-e2e-compose-build-eof.md
- tools/ci/subida-do-compose.test.ts
- tools/ci/daemon-perdido.ts
- TODO.md
