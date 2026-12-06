# Achados das revisões — `tasks/correcoes/2026-12-06-e2e-decima-terceira-fatia.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-06 07:47:03 · `tasks/correcoes/2026-12-06-e2e-decima-terceira-fatia.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção só muda quantas fatias o e2e usa: de 12 para 13 na matriz, no `name` do job e no `--shard` de `.github/workflows/ci.yml`, e em `FATIAS_DO_E2E` de `tools/processo/esteira.ts`. O resto é texto de `README.md`, de `docs/runbook.md` e do documento da correção.
Fora da tabela de dados do docs/lgpd.md: nada. Não há campo, migration nem schema novo.
Autorização por objeto: não se aplica. A correção não tem rota, repository nem query.
Logs: limpos. Nenhum log é criado ou alterado.
Auditoria: não se aplica. A correção não lê dado de aluno, não exporta, não altera nota nem permissão.
Envio externo: nenhum. O que sai do job continua sendo os artefatos que já existiam, um traço `traco-do-e2e-<i>` e um censo por fatia. A correção só acrescenta a fatia 13, sem mudar o conteúdo, a retenção ou o destino deles. Esses artefatos rodam com o seed do compose de teste, que não está em revisão aqui.
Seed/fixture: não foi tocado. Nenhum seed nem fixture faz parte desta correção.
Bloqueantes: nenhum.
Recomendações:
- O documento da correção lista `privacy-guardian` como obrigatório "por caminho (`.github/`)". Não há o que auditar de privacidade nesta mudança, e convém registrar na retro se esse gatilho por caminho deve valer para alteração só do número de fatias.
- Os avisos que o documento manda ao Orquestrador continuam valendo:
  - o escopo `workflow` do token para o push;
  - a proteção de branch que exija `e2e N/12`;
  - o item (e) do `TODO.md`, que ainda diz "doze fatias" e "2364 casos".

Conferi as contas do runbook e todas batem: 2384 / 13 dá 184 na maior fatia, 197 × 13 = 2561 e 2561 − 2384 = 177.

Pergunta de fechamento: esta correção não muda o que o sistema guarda sobre um aluno nem para onde isso foi enviado, e a resposta continua sendo a do código que já existe. Os arquivos da 12.0 ficaram fora desta auditoria, como pede o escopo.

Arquivos revisados:
- .github/workflows/ci.yml
- tools/processo/esteira.ts
- README.md
- docs/runbook.md
- tasks/correcoes/2026-12-06-e2e-decima-terceira-fatia.md

## revisor-geral · 1ª rodada · APROVADO · 2026-12-06 07:47:20 · `tasks/correcoes/2026-12-06-e2e-decima-terceira-fatia.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A correção segue o remédio do `docs/runbook.md`, "Esteira vermelha no e2e", e o precedente de `tasks/correcoes/2026-11-28-e2e-decima-segunda-fatia.md`. Não sobe o `timeout-minutes` nem mexe em `tools/ci/prazo-do-e2e.ts`.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

O que conferi:
- **Os quatro lugares com o total de fatias andam juntos:** a matriz (`ci.yml:158`), o `name` do job (`ci.yml:149`), o `--shard` do passo (`ci.yml:176`) e `FATIAS_DO_E2E` (`tools/processo/esteira.ts:162`). O README e o runbook também passaram a dizer treze e `/13`, inclusive na linha de repetir uma fatia na máquina (`runbook.md:2395`) e no "hoje `/13`" (`runbook.md:2411`).
- **Nenhum resto de `/12` ou "doze fatias" em código ou documento vivo.** Sobra só o `TODO.md:1878`, item (e), que o documento já entrega ao Orquestrador.
- **As contas do runbook batem:**
  - 2364 / 12 = 197, e 2384 / 12 dá 199 na maior fatia.
  - Em treze, 2384 / 13 dá 184 na maior fatia, 4 min + 184 × 7 s ≈ 25,5 min, abaixo de 27.
  - O teto em treze é 197 × 13 = 2561, e 2561 − 2384 = 177.
- **Cada mutação aponta para um teste que de fato lê aquele lugar:**
  - o `name` em `esteira.test.ts:365`;
  - o `--shard` em `esteira.test.ts:352`;
  - `FATIAS_DO_E2E` contra a matriz em `esteira.test.ts:493`;
  - o teto da matriz em `esteira.test.ts:515`.
- **A mutação da matriz depende da 12.0 na árvore**, e o documento declara isso na nota da linha 62. Com a correção sozinha, a divergência é pega pelos outros três testes.

Recomendações:
- `TODO.md:1878`, item (e), ainda diz "doze fatias", "2364 casos" e "188 de margem sobre 2176". É a terceira correção seguida que deixa esse item velho. O Orquestrador deve atualizá-lo para treze fatias, teto de 2561 e margem de 177 sobre 2384 ao registrar o estado. O documento já pede isso no relatório.
- Os avisos do relatório continuam válidos: escopo `workflow` do token e censo "incompleto" até a primeira execução verde com treze fatias. Pelo registro de 13/11, em `tasks/prd-ingestao-do-material/estado.md:5`, não há proteção de branch, então o aviso da lista `e2e 1/13` a `13/13` provavelmente não se aplica.

Arquivos revisados:
- `.github/workflows/ci.yml`
- `tools/processo/esteira.ts`
- `README.md`
- `docs/runbook.md`
- `tasks/correcoes/2026-12-06-e2e-decima-terceira-fatia.md`

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-06 07:47:21 · `tasks/correcoes/2026-12-06-e2e-decima-terceira-fatia.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta correção. O diff só toca a matriz do e2e e o seu total (`.github/workflows/ci.yml`), `FATIAS_DO_E2E` (`tools/processo/esteira.ts`), a linha do `ci:e2e` no `README.md` e a seção "Esteira vermelha no e2e" do `docs/runbook.md`. Todos com autor humano: não se aplica, porque nenhum caminho de escrita foi criado nem alterado.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nenhum fluxo de saída de IA foi tocado)
Supervisão do tutor: ok (não foi tocada)
Autonomia declarada e visível: sim (nada mudou em governança nem em agentes)

Bloqueantes: nenhum.

O que verifiquei, só no escopo pedido:
- A troca de 12 para 13 fatias é coerente nos quatro lugares: a matriz, o `name` do job e o `--shard` em `.github/workflows/ci.yml`, e `FATIAS_DO_E2E` em `tools/processo/esteira.ts`. Não sobrou nenhum `/12` nem "doze" em ci.yml, README ou esteira.ts. As menções a "doze" que ficam no runbook (linhas 2372 a 2374) são o histórico das fatias anteriores, e é assim que devem ficar.
- As contas do runbook batem: 2364 casos em 12 fatias dão 197 por fatia, 2384 em 12 dão 199, 2384 em 13 dão 184, e 197 × 13 = 2561, 177 a mais que 2384.
- Nenhum dos itens 1 a 9 que audito é afetado. Nenhuma regra de prova sai mais fraca: a correção não sobe o `timeout-minutes` e não baixa as constantes de `tools/ci/prazo-do-e2e.ts`.
- O documento da correção (`tasks/correcoes/2026-12-06-e2e-decima-terceira-fatia.md`) lista na seção "Fora desta correção" os arquivos de discursiva e redação, entre eles `e2e/aluno-discursiva.spec.ts`, que é onde a D55 e o item 8 importam. Ficaram fora desta auditoria, conforme o escopo. A tarefa 12.0 tem de passar por `conformidade-reviewer` na rodada própria, com o item 8 (nenhuma nota nem sugestão de nota em discursiva e redação) verificado ali.

Recomendações:
- O `TODO.md`, item (e) da X3, ainda diz "doze fatias" e "2364 casos". O próprio documento já atribui esse ajuste ao Orquestrador. Fica registrado aqui para não se perder na validação.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-06 07:47:23 · `tasks/correcoes/2026-12-06-e2e-decima-terceira-fatia.md`

VEREDITO: APROVADO
Caminho quente tocado: deploy (só a matriz do e2e na esteira; nada no caminho de request, fila, IA ou banco)
Rate limit: ok (não se aplica, a correção não toca a API)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida (não se aplica, não há escrita nova)
Índice e paginação: ok (não se aplica, não há query nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok. O total de fatias está escrito em quatro lugares e todos dizem 13: a matriz, o `name` do job, o `--shard` em `.github/workflows/ci.yml` e `FATIAS_DO_E2E` em `tools/processo/esteira.ts`. O teto de 45 min, o `fail-fast: false` e o artefato do traço de cada fatia continuam iguais. Rodei `tools/ci/esteira.test.ts` com a árvore da 12.0 e deu verde, 25 de 25. As contas do runbook estão certas: 2384 casos em 13 fatias dão no máximo 184 por fatia, uns 26 min; 197 × 13 = 2561, e 2561 − 2384 = 177. Não ficou nenhum `/12` nem "doze fatias" em `.github`, `tools`, `README.md`, `docs/runbook.md` ou `docs/infra.md`.
Bloqueantes: nenhum
Recomendações:
- O item (e) do `TODO.md` (X3) ainda diz "doze fatias" e "2364 casos". O documento da correção já passa isso ao Orquestrador. Atualizar no fechamento.
- Se a proteção da `develop` ou da `main` exige os checks `e2e N/12`, ela precisa passar a exigir de `e2e 1/13` a `e2e 13/13` antes do merge. Sem isso, o merge fica preso esperando um check que não existe mais. Essa configuração fica fora do repositório.

## test-engineer · 1ª rodada · APROVADO · 2026-12-06 07:47:56 · `tasks/correcoes/2026-12-06-e2e-decima-terceira-fatia.md`

VEREDITO: APROVADO

**Cenários exigidos.** A correção não muda nenhuma regra de negócio, só a infraestrutura da esteira. O que ela precisa provar:
- **Caminho feliz:** com os 2384 casos, cada uma das treze fatias fica abaixo de 27 min.
- **Bordas:**
  - a matriz, o `--shard`, o `name` do job e `FATIAS_DO_E2E` divergem entre si;
  - falta uma fatia na matriz, ou há buraco ou repetição;
  - a suíte volta ao HEAD sem a 12.0.
- **Permissão:** não se aplica. A correção não toca papel nem rota, e os testes de permissão do workflow (`permissions`, segredos, expressões) continuam valendo.
- **Isolamento entre escolas:** não se aplica. A correção não toca dado de escola.

**Cobertos.** Cada cláusula nova do diff tem um bloco de mutação, e cada bloco fica vermelho pelo motivo certo:
- **Matriz `[1 … 13]`** (`.github/workflows/ci.yml`, job `e2e`): o teste `o teto do e2e cobre a suíte que existe` falha em `toBeLessThanOrEqual(limite)`. Com a 12.0 na árvore são 2384 casos, a maior das doze fatias fica com 199 e passa do limite.
- **`--shard=…/13`**: o teste `tem os jobs verificar, unidade, integracao, infra e e2e` falha, porque ele monta o argumento esperado a partir do tamanho da matriz.
- **`name` do job `/13`**: o teste `o e2e roda em fatias que não se cancelam` falha no `toContain` de `${{ matrix.fatia }}/<tamanho>`.
- **`FATIAS_DO_E2E` com o 13** (`tools/processo/esteira.ts`): o teste `o relatório do censo sobe também na execução verde` falha no `toEqual(fatiasDoE2e())`.

A nota do documento sobre o primeiro bloco está correta. Sem a 12.0 na árvore, voltar a matriz para 12 dá 197 por fatia, no limite e não acima dele. Mesmo assim a cláusula continua guardada, porque os outros três testes pegam a diferença com o `/13`.

Rodei `npx vitest run tools/ci/esteira.test.ts`: 25 de 25 passaram. O teste do teto conta os casos pelo `playwright --list` e faz a conta com constantes. Ele não mede relógio, então não depende de a máquina estar folgada.

Conferi as contas do runbook:
- 2384 em 12 fatias dá até 199 por fatia;
- 2384 em 13 dá até 184, uns 25,5 min (4 min fixos mais 184 × 7 s), arredondado para 26;
- 197 × 13 = 2561, e 2561 − 2384 = 177.

`README.md` e `docs/runbook.md` foram atualizados nos três lugares onde aparecia `/12`. A única menção a "doze fatias" que sobra no runbook (linha 2374) é a narrativa da décima terceira e está certa.

O documento não pede teste novo, e isso se justifica: o teste do teto já é a regra, e a correção só muda o que ele lê. Não há `.skip`, nem mock, nem chamada de IA.

Bloqueantes: nenhum.

Recomendações:
- O item (e) do `TODO.md`, na linha 1878 (`TODO.md`), ainda diz "doze fatias", "2364 casos" e "188 de margem". O documento já passa isso ao Orquestrador; fica registrado para a validação.
- Quando a 12.0 for commitada, a mutação da matriz passa a ficar vermelha só pelo teto, sem depender da árvore. Se o portão for rodado de novo antes disso, com a correção sozinha, esse bloco fica verde pelo teto. A nota do documento já explica o caso, mas vale lembrar dele ao ler o resultado do portão.

Arquivos auditados:
- `.github/workflows/ci.yml`
- `tools/processo/esteira.ts`
- `README.md`
- `docs/runbook.md`
- `tasks/correcoes/2026-12-06-e2e-decima-terceira-fatia.md`
- e, como referência, `tools/ci/esteira.test.ts`
