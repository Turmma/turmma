# Achados das revisões — `tasks/correcoes/2026-12-14-e2e-apt-microsoft-403.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-14 10:54:53 · `tasks/correcoes/2026-12-14-e2e-apt-microsoft-403.md`

VEREDITO: APROVADO

Escopo: respeitado. A correção muda só o que o documento pede: a etapa nova, a condição `GITHUB_ACTIONS` e as imitações no teste. Os casos, os projetos, os prazos, as fatias e o workflow continuam iguais.

Aderência à Tech Spec: ok. É uma correção da esteira, sem seção na `techspec.md` a seguir. Ela também respeita a restrição de que o workflow só chama `npm run ci:*` (`tools/ci/esteira.test.ts`), porque a lógica ficou em `tools/ci`. O job roda em `ubuntu-24.04` fixo (`.github/workflows/ci.yml:150`), o que combina com a aposta no `ubuntu.sources`. A falha que sobra (uma imagem futura com outro nome) está declarada em "O que não cobre" e deixaria a fatia vermelha, sem passar em silêncio.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum.

Recomendações:
- `tools/ci/e2e.ts:18`: a chamada `etapasDoE2e(..., naEsteira, undefined, noRunnerDoGithub)` passa `undefined` só para chegar ao quinto argumento. Hoje são dois booleanos e uma função opcional, todos pela posição. Fica mais legível agrupar `naEsteira`, `noRunnerDoGithub` e `escrever` num objeto de opções e assim evitar trocar um booleano pelo outro sem perceber.
- `tools/ci/prazo-do-e2e.test.ts:54-74`: o teste que confere a lista de etapas não cobre o parâmetro novo. Hoje só o teste de processo de `scripts.test.ts` prova a posição da etapa do apt (antes de "navegador do Playwright"). Uma linha ali com `etapasDoE2e([], 45, true, undefined, true)` mostraria a ordem sem precisar abrir um processo.
- `tools/ci/scripts.test.ts:65`: com `NO_RUNNER` como padrão de `rodarScript`, todo teste que roda um script agora se passa pelo runner do GitHub. Isso é inofensivo, porque o `sudo` de imitação sai sem fazer nada quando não recebe a pasta. Mas os testes antigos de `e2e.ts` passam a registrar uma chamada de `sudo find` que nenhum deles confere. Vale um comentário dizendo que isso é de propósito, ou só os casos novos passarem `maquina`.
- O runbook ("Esteira vermelha no e2e", em `docs/runbook.md`) poderia ganhar uma linha sobre o `403` de repositório de terceiro no apt e sobre a etapa "apt do runner só com o Ubuntu". Isso ajuda quem ler o log da próxima queda parecida, inclusive no caso de uma imagem que guarde o repositório do Ubuntu com outro nome.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-14 10:55:10 · `tasks/correcoes/2026-12-14-e2e-apt-microsoft-403.md`

VEREDITO: APROVADO

Caminho quente tocado: nenhum. A mudança é só no script da esteira (`tools/ci`) e não toca no código que roda em produção.

Rate limit: não se aplica

Fila e prioridade: não se aplica

Concorrência: protegida. A etapa roda uma vez por fatia, cada fatia na própria máquina do runner, e não há estado compartilhado entre elas.

Índice e paginação: não se aplica

Degradação de IA: não se aplica

Migration: não se aplica

Métrica e alerta: não se aplica. A etapa escreve no log da esteira o que apagou (`-print`). Se ela falhar, a fatia fica vermelha e o navegador não chega a ser instalado (`executar.ts:43`).

Bloqueantes: nenhum.

Recomendações:
- `tools/ci/e2e.ts:18`: a chamada `etapasDoE2e(..., naEsteira, undefined, noRunnerDoGithub)` usa posição com `undefined` no meio, o que é frágil. O próximo parâmetro deveria passar a um objeto de opções nomeadas.
- `tools/ci/prazo-do-e2e.ts:131`: o nome `ubuntu.sources` vem da imagem `ubuntu-24.04` (`.github/workflows/ci.yml:150`). Se o `runs-on` mudar de versão, nada no repositório avisa. Um teste em `esteira.test.ts` poderia prender o `runs-on` do job de e2e a esse nome. O risco já está registrado na tarefa, em "O que não cobre".
- A prova no runner de verdade só vem com a esteira do push. Na validação, vale conferir no log da fatia que a lista apagada inclui o `microsoft-prod.list` e não inclui o `ubuntu.sources`.

Rodei os testes: `tools/ci/scripts.test.ts` passou nos 31. Os que chamam `etapasDoE2e` (`prazo-do-e2e.test.ts`, `subida-do-compose.test.ts`, `portao-local.test.ts`), junto com `esteira.test.ts`, passaram nos 112.

## test-engineer · 1ª rodada · APROVADO · 2026-12-14 10:55:37 · `tasks/correcoes/2026-12-14-e2e-apt-microsoft-403.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Caminho feliz:** no runner do GitHub, com o repositório da Microsoft recusando o `apt-get update`, a fatia fica verde. Só `ubuntu.sources` sobra em `sources.list.d`, e `--with-deps` e `playwright test --shard` continuam sendo chamados.
- **Borda: atalho em `sources.list.d`.** A pasta tem um atalho de terceiro, e o `find` tem que apagar o atalho sem tocar no arquivo para onde ele aponta.
- **Borda: a etapa nova falha.** O e2e tem que sair vermelho e não pode chegar à instalação do navegador.
- **Permissão:** fora do runner do GitHub, mesmo com `CI=true` ligado à mão, nada passa por `sudo` e o apt de quem desenvolve fica como está.
- **Isolamento e concorrência:** não se aplicam. Não há dado de escola nem operação que rode duas vezes.
- **IA:** não se aplica.

Cobertos (rodei `tools/ci/scripts.test.ts`, 31/31 verdes; e `prazo-do-e2e.test.ts`, `subida-do-compose.test.ts`, `portao-local.test.ts` e `esteira.test.ts`, 112/112 verdes):
- **Caminho feliz** (`scripts.test.ts`, teste "ci:e2e no runner do GitHub instala o navegador com o repositório da Microsoft fora do ar"). Confere o código de saída, o conteúdo da pasta e as chamadas. Sem a etapa, o `npx` de imitação sai com 100. Sem o `! -name ubuntu.sources`, a pasta fica vazia e sai com 100 também. Com `-type f`, o atalho sobrevive e o `readdirSync` falha. Os três blocos de mutação chegam à cláusula pelo motivo certo.
- **Vermelho sem seguir** (teste "ci:e2e sai vermelho quando não consegue tirar os repositórios"). Sem o `break` em `executar.ts`, a instalação do navegador aparece nas chamadas e o teste falha.
- **Máquina de quem desenvolve** (teste "fora do runner do GitHub, mesmo com CI=true..."). Com `GITHUB_ACTIONS` vazio e `CI=true`, não aparece nenhuma chamada a `sudo` e as 4 entradas da pasta continuam lá. Este teste também mata as mutações `noRunnerDoGithub = naEsteira` e `APT_DO_RUNNER_SO_COM_O_UBUNTU` incondicional.
- **"Teste que reproduz" do documento:** citado pelo nome e existe.
- **Máquina escrita no teste, e não herdada:** `NO_RUNNER` por padrão, e `maquina` vem depois de `process.env`. O resultado não depende de `GITHUB_ACTIONS` estar ligado no ambiente de quem roda o teste.
- **Segurança dos testes antigos:** o `sudo` de imitação, com `IMITACAO_APT` vazio, só registra a chamada e não roda nada. O teste nunca alcança o `/etc/apt` de verdade.
- **Sem `.skip`, sem teste comentado,** e nenhum mock esconde a regra: o `find` roda de verdade, numa pasta temporária.

Bloqueantes: nenhum.

Recomendações:
1. `tools/ci/prazo-do-e2e.ts:131`, `-print`: a correção promete que a etapa "lista no log o que apagou", mas nenhum teste confere isso. Tirar o `-print` não derruba teste nenhum. Bastaria verificar que a saída da fatia traz `microsoft-prod.list`. É diagnóstico e não regra, por isso não bloqueia.
2. `tools/ci/prazo-do-e2e.ts:131`, `-maxdepth 1`: a pasta do teste não tem subpasta, então tirar esse argumento não muda nada. Uma subpasta em `pastaDoAptDoRunner()` cobriria o caso.
3. Em "O que não cobre", a imagem futura que guardar o repositório do Ubuntu com outro nome cai vermelha sem mensagem clara. Uma checagem de que `ubuntu.sources` existe antes do `find`, com mensagem própria, daria um diagnóstico melhor na esteira. É escolha da `infra-guardian`, fora do que cabe a esta auditoria.

Arquivos auditados:
- tasks/correcoes/2026-12-14-e2e-apt-microsoft-403.md
- tools/ci/prazo-do-e2e.ts
- tools/ci/e2e.ts
- tools/ci/scripts.test.ts

## revisor-geral · 2ª rodada · APROVADO · 2026-12-14 11:04:51 · `tasks/correcoes/2026-12-14-e2e-apt-microsoft-403.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. Esta correção é de infraestrutura da esteira e não muda a arquitetura do produto.
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)").
Bloqueantes: nenhum.

Revisei só o que mudou desde a 1ª rodada:
- Em `tools/ci/prazo-do-e2e.ts:131`, a etapa que limpa o apt agora passa `-print` antes de `-delete`. Assim, o log do job mostra cada repositório que saiu. A mudança é segura: o `-print` não altera o que é apagado nem a ordem das condições do `find`.
- Em `tools/ci/scripts.test.ts:365-366`, o caso do runner passou a conferir que `microsoft-prod.list` aparece na saída. Para isso, a `Execucao` ganhou o campo `saida`.
- A mutação nova, que tira o `-print`, está registrada na tarefa e casa com essa asserção. Ela derruba o teste.

A rodada anterior não exigiu correções, então não havia nenhuma a conferir.

Recomendações:
- `scripts.test.ts:366`: a asserção só olha `microsoft-prod.list`. Conferir também `azure-cli.sources` e o atalho `terceiro-por-atalho.list` mostraria que o log lista tudo o que saiu, e não só o primeiro arquivo. Isso é opcional.
- O comentário novo em `NO_RUNNER` (`scripts.test.ts:64-65`) explica por que todo caso roda com a etapa do apt. Vale manter, mas a frase "eles não a conferem" ficaria mais clara se dissesse que nesses casos o `sudo` de imitação não faz nada.

## test-engineer · 2ª rodada · APROVADO · 2026-12-14 11:04:58 · `tasks/correcoes/2026-12-14-e2e-apt-microsoft-403.md`

VEREDITO: APROVADO

Cenários exigidos (para o diff desta rodada):
- A linha `-print` do `find` em `tools/ci/prazo-do-e2e.ts:131`, que já estava lá na 1ª rodada, agora tem teste e bloco de mutação. O caso exigido é este: no runner, o log do job mostra qual repositório saiu do apt.
- Continuam valendo os cenários da 1ª rodada: com o repositório da Microsoft fora do ar, só o do Ubuntu fica no apt. Se não der para tirar os repositórios, a etapa fica vermelha e o navegador não é instalado. Fora do runner (com `CI=true` e sem `GITHUB_ACTIONS`), o script não usa `sudo`.

Cobertos:
- `tools/ci/scripts.test.ts:366` cobre o caso pelo stdout do script, em `expect(fatia.saida).toContain('microsoft-prod.list')`. O `saida` vem de `resultado.stdout` (`scripts.test.ts:114`).
- A mutação nova (tirar o `-print`) chega à cláusula pelo motivo certo. O `sudo` de imitação executa o `find` de verdade na pasta de imitação (`scripts.test.ts:37-45`). Sem o `-print`, o `find` não escreve nada, e o nome `microsoft-prod.list` não aparece em nenhum outro lugar da saída, porque os argumentos da etapa citam só `ubuntu.sources`. O vermelho cai então no `toContain` declarado.
- No documento, a seção "Mutações" tem os 7 blocos e o `--faltando` dá 0 linhas. O nome do teste citado no bloco novo é igual ao título do `it` em `scripts.test.ts:360`.
- A mudança no padrão `NO_RUNNER` (`scripts.test.ts:64-67`) é só comentário: explica que, sem `IMITACAO_APT`, o `sudo` só registra a chamada e não faz nada.
- Rodei `npx vitest run tools/ci/scripts.test.ts` e passaram os 31 casos.
- Não há `.skip`, teste comentado nem mock que esconda a regra. Nenhum provedor de IA está envolvido e não há operação concorrente para provar.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. As da 1ª rodada continuam como estavam.

Arquivos auditados:
- tools/ci/scripts.test.ts
- tools/ci/prazo-do-e2e.ts
- tasks/correcoes/2026-12-14-e2e-apt-microsoft-403.md
