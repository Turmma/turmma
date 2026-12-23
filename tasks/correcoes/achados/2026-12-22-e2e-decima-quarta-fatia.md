# Achados das revisões — `tasks/correcoes/2026-12-22-e2e-decima-quarta-fatia.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-23 00:31:14 · `tasks/correcoes/2026-12-22-e2e-decima-quarta-fatia.md`

VEREDITO: APROVADO

**Escopo:** respeitado. Os quatro lugares do total de fatias, o `README.md` e o `docs/runbook.md` mudaram. Os arquivos da 5.0 na árvore batem com a lista de "Fora desta correção".

**Aderência à Tech Spec:** ok. Não há Tech Spec citada; a referência é a seção "Esteira vermelha no e2e" do runbook e o precedente da décima terceira fatia. `timeout-minutes` e as constantes de `tools/ci/prazo-do-e2e.ts` ficaram intactos.

**Contagem:** refiz com `playwright test --list`. São 2576 casos na árvore e 2556 no HEAD exportado. As contas do documento e do runbook fecham: 199 por fatia em treze, 184 em catorze, limite de 2758 e margem de 182.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo; 4 mutações).

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Vermelho sem causa provada só está registrado aqui.** O parágrafo "Portão" de `tasks/correcoes/2026-12-22-e2e-decima-quarta-fatia.md` relata 4 casos vermelhos de `e2e/professor-ferramentas.spec.ts` (linhas 198, 285, 374 e 499), só no projeto `celular`, que passaram na repetição.
   - Não achei registro disso no `TODO.md` nem em `tasks/prd-chat-e-ferramentas-professor/5_task.md`.
   - O spec é da 5.0, então não bloqueia esta correção. Mas o `docs/runbook.md` manda tratar vermelho que não reproduz como defeito, e não repetir até passar.
   - O Orquestrador deve levar o caso à 5.0 ou ao `TODO.md`, com a evidência, antes do commit da 5.0.
2. **`TODO.md:1957`, item (e), fica desatualizado.** Ele ainda diz "treze fatias", "2561 casos" e "14ª fatia". O documento já avisa e atribui a troca ao Orquestrador; vale fazê-la no fechamento.
3. **A margem encolhe a cada spec.** 182 casos são menos que os 192 que a suíte cresceu entre a décima terceira e a décima quarta fatia (de 2384 para 2576). O item já aberto em `TODO.md:3417`, a fatia calculada pela conta, evitaria repetir esta correção.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-23 00:31:29 · `tasks/correcoes/2026-12-22-e2e-decima-quarta-fatia.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma. O diff não traz migration nem schema.

Queries verificadas: nenhuma. O diff não toca repository, endpoint, `@Unscoped()` nem consulta de rede. Muda só o total de fatias do e2e, de 13 para 14, em `ci.yml`, `tools/processo/esteira.ts`, `README.md` e `docs/runbook.md`.

Teste de isolamento: não se aplica, porque não há módulo, repository ou endpoint novo. O diff não remove, filtra nem pula nenhum teste de isolamento. `matrix.fatia` (1 a 14), `--shard=<i>/14` e `FATIAS_DO_E2E` coincidem, então nenhum caso de e2e deixa de rodar por fatia faltando. Rodei `tools/ci/esteira.test.ts` com a árvore atual, que inclui os arquivos da 5.0: 25 de 25 verdes.

Bloqueantes: nenhum

Recomendações:
- `tools/ci/scripts.test.ts:364` e `:371` ainda usam `--shard=2/13`. É só um argumento de exemplo repassado ao script, sem efeito na cobertura. Vale trocar por `2/14`, ou por um valor que não pareça o total vigente.

Os arquivos da 5.0 listados em "Fora desta correção" não foram auditados. Este veredito não vale para eles.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-23 00:31:35 · `tasks/correcoes/2026-12-22-e2e-decima-quarta-fatia.md`

VEREDITO: APROVADO

Auditei só os cinco arquivos desta correção: `ci.yml`, `README.md`, `docs/runbook.md`, `tools/processo/esteira.ts` e o documento em `tasks/correcoes/`. Os arquivos da 5.0 em `apps/web`, `e2e/` e `tasks/prd-chat-e-ferramentas-professor` ficaram fora e este veredito não vale para eles. O prompt não traz fotos, e o diff não tem tela.

**Caminhos de escrita em Nota:** nenhum criado ou alterado pelo diff. Todos com autor humano? Não se aplica: o diff não toca schema, repository, job, seed, importação nem webhook.
**Decisão autônoma sobre aluno:** ausente no diff.
**Aprovação registrada:** ok. Nenhum fluxo de saída de IA foi tocado, e a exceção do tutor (D47) não foi estendida.
**Supervisão do tutor:** ok, não tocada.
**Autonomia declarada e visível:** sim, inalterada. O diff não mexe em agente, nível nem tela de governança.

**O que conferi**
- **Guardas de conformidade:** nenhum teste foi removido, pulado ou afrouxado. A suíte de e2e continua inteira, só repartida em mais fatias, então os e2e que provam a regra 70 (como `e2e/aluno-tutor.spec.ts`) seguem na esteira.
- **Teto e constantes:** o `timeout-minutes` continua em 45, e `tools/ci/prazo-do-e2e.ts` não foi alterado.
- **Total de fatias:** está em 14 nos quatro lugares: matriz, `name` do job, `--shard` do passo e `FATIAS_DO_E2E`.
- **Teste da esteira:** rodei `tools/ci/esteira.test.ts` com a árvore atual, e os 25 testes passaram.
- **Contagem de casos:** `npx playwright test --list` dá 2576 casos em 121 arquivos, como diz o documento. São 184 por fatia em catorze, com limite de 2758 e margem de 182, iguais aos do runbook.
- **Artefatos publicados:** os passos do traço e do censo não mudaram no diff. A catorze publica o mesmo tipo de artefato, e a exigência de dado sintético segue escrita no `ci.yml`.

**Bloqueantes:** nenhum.

**Recomendações:**
- `tools/ci/scripts.test.ts:364` e `:371` ainda usam `--shard=2/13`. É só um valor de exemplo passado ao script e não quebra nada; trocar por `2/14` evita que pareça um quinto lugar a atualizar.

## test-engineer · 1ª rodada · APROVADO · 2026-12-23 00:31:48 · `tasks/correcoes/2026-12-22-e2e-decima-quarta-fatia.md`

VEREDITO: APROVADO

**Cenários exigidos** (os casos do domínio escolar, de permissão e de isolamento não se aplicam: a correção não toca dado de escola)
1. A maior fatia cabe em 60% do teto de 45 min com a suíte que existe hoje, e a soma das fatias é a suíte.
2. A matriz vai de 1 a n, sem buraco nem repetição.
3. O total do `--shard` do passo é o tamanho da matriz.
4. O total no `name` do job é o tamanho da matriz.
5. `FATIAS_DO_E2E`, que o censo lê, é igual à matriz.

**Cobertos:** os cinco, todos em `tools/ci/esteira.test.ts`.
- **1:** `o teto do e2e cobre a suíte que existe` (linha 515). O próprio Playwright conta e reparte os casos.
- **2:** `fatiasDoJob` (linha 80), usado pelos testes dos outros itens.
- **3:** `tem os jobs verificar, unidade, integracao, infra e e2e` (linha 355), por igualdade exata do comando.
- **4:** `o e2e roda em fatias que não se cancelam` (linha 365).
- **5:** `o relatório do censo sobe também na execução verde` (linha 493).

**O que conferi rodando**
- `npx vitest run tools/ci/esteira.test.ts tools/processo/esteira.test.ts`: 64 de 64 verdes.
- `npx playwright test --list`: 2576 casos. A fatia 1/13 tem 199 (28 min, acima de 27) e a 1/14 tem 184 (26 min). O vermelho de antes e o verde de depois são reais.
- A conta do runbook fecha: 197 × 14 = 2758, 182 a mais que 2576.
- Não refiz a contagem de 2556 casos no HEAD; ela vem do documento.

**Mutações:** os quatro lugares alterados têm bloco, e a leitura das asserções mostra que cada um cai pelo motivo certo. Não reapliquei nenhuma.
- A nota sobre o primeiro bloco procede: sem os e2e da 5.0, a matriz em 13 não estoura o teto, mas os testes dos itens 3, 4 e 5 reprovam pela divergência com o `/14`.
- As 72 linhas de `--faltando` são atribuídas pelo documento à 5.0. O diff desta correção não traz linha com condição.
- Não há `.skip`, mock que esconda a regra nem constante de prazo afrouxada. `tools/ci/prazo-do-e2e.ts` e o `timeout-minutes` seguem intactos.

**Bloqueantes:** nenhum

**Recomendações**
- `tasks/correcoes/2026-12-22-e2e-decima-quarta-fatia.md:50`: os 4 vermelhos de `e2e/professor-ferramentas.spec.ts` no `celular` ficaram sem causa provada. São da 5.0 e não bloqueiam aqui, mas convém levá-los ao Orquestrador na seção de avisos. O runbook manda tratar vermelho que não reproduz como defeito.
- `tasks/correcoes/2026-12-22-e2e-decima-quarta-fatia.md:5`: o comentário diz "Os quatro vieram no PEDIDO", e a linha 4 lista seis subagentes. Vale nomear quais são os quatro.
- `tools/ci/scripts.test.ts:364` e `:371` usam `--shard=2/13` como exemplo. O teste não depende do total, então não há defeito; um total que não pareça o vigente evitaria a dúvida na próxima fatia.
- `TODO.md:1957` ainda diz "treze fatias" e "2561 casos". O documento já o deixa para o Orquestrador.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-23 00:31:49 · `tasks/correcoes/2026-12-22-e2e-decima-quarta-fatia.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (só a esteira: a matriz do e2e no ci.yml e a lista que o censo lê)
Rate limit: não se aplica (nenhuma rota tocada)
Fila e prioridade: não se aplica
Concorrência: não se aplica no produto; na esteira, `fail-fast: false`, artefato por fatia e teto de 45 min mantidos
Índice e paginação: não se aplica
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (o aviso "e2e perto do teto" segue ligado; o runbook foi atualizado)
Bloqueantes: nenhum
Recomendações:
1. tasks/correcoes/2026-12-22-e2e-decima-quarta-fatia.md, seção "Correção", avisos: o texto diz que, depois do merge, o censo responde "incompleto" com a fatia 14 faltando. Ele responde `sem-verde`. `prefixoDoJobDeE2e` (tools/processo/esteira.ts:205) procura `e2e <i>/14 `, e os jobs da execução antiga se chamam `e2e <i>/13`, então ela nem conta como verde. Provei chamando `fazerOCenso` com uma execução de treze fatias verdes. O código de saída é 2 nos dois casos e passa na primeira execução verde com catorze. Corrigir a frase antes de ela ir ao relatório do Orquestrador.
2. Cada push passa de 22 para 23 jobs (1 verificar, 2 unidade, 3 integração, 3 infra, 14 e2e). Se o plano do GitHub da organização limitar a 20 jobs simultâneos (não conferi o plano), parte já espera na fila, e a fatia nova aumenta essa espera. Vale registrar no custo da fatia, que hoje cita só os 4 min fixos.
3. TODO.md:1957, item (e), ainda diz "treze fatias" e 2561 casos. O documento já avisa e deixa com o Orquestrador.
```

Conferi na árvore atual, com a 5.0:
- **Casos:** o Playwright lista 2576. A fatia 1 tem 199 em treze fatias (28 min, acima dos 27). Em catorze, a primeira e a última têm 184 cada (26 min).
- **Margem:** a conta do runbook fecha, com 2758 casos no total e 182 de folga.
- **Testes:** `tools/ci/esteira.test.ts` e `tools/processo/esteira.test.ts` passaram, 64 de 64. Os quatro lugares do total de fatias estão iguais.
