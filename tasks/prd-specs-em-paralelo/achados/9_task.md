# Achados das revisões — `tasks/prd-specs-em-paralelo/9_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2027-01-02 06:49:45 · `tasks/prd-specs-em-paralelo/9_task.md`

VEREDITO: APROVADO
Escopo: respeitado. A 9.1 segue `[ ]`, como o documento e a Tech Spec §12 preveem. A matriz vinda de outro job ainda não foi provada numa execução real.
Aderência à Tech Spec: ok. As divergências estão na `techspec.md` §7c e §12. A dos dois documentos também está no `cenarios.md`, parte E; para a da 9.1, o documento declara "não descreve".
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Rodei o `ci:medir`, também com `CI=true` e `GITHUB_ACTIONS=true`: 14 fatias e 16 minutos, como na §7c.

Bloqueantes: nenhum.

Recomendações:
- **Prova da 9.1:** tem de acontecer antes do encontro, como o documento manda. Até lá, o `⚠️ NÃO VERIFICADO` da `techspec.md` §12 fica. Se a expressão não funcionar no GitHub, o e2e ou o `verificar` da spec não nasce.
- **`tasks/prd-specs-em-paralelo/9_task.md:23-27`:** as subtarefas 9.2 a 9.6 estão feitas na árvore e continuam `[ ]`. Só a 9.1 devia ficar aberta; marque as outras no fechamento.
- **`tasks/prd-specs-em-paralelo/9_task.md:277`:** "Recomendações sem aplicar" ainda tem o texto de modelo ("Por quem implementa."). Preencha no fechamento.
- **`tools/ci/prazo-do-e2e.ts:59`:** o aviso ainda diz "acrescente fatias ao e2e", e o runbook agora manda baixar `CASOS_POR_FATIA_DO_E2E`. O texto é da 8.0, fora do escopo daqui; até ela entrar, os dois se contradizem.
- **`docs/runbook.md`, "Esteira vermelha no e2e":** o aviso de que o `medir` vermelho deixa o e2e pulado só está na seção do `verificar`. Uma frase aqui pouparia a busca de quem chega pelo e2e.
- **`tools/ci/medir.ts:15-19`:** as constantes 13 min e 0,06 s por commit não citam a execução em que foram medidas, ao contrário das de `prazo-do-e2e.ts`. Cite a origem, para quem for recalibrar.
- **`tools/ci/esteira.test.ts:391-397`:** a asserção do `name` com `toContain` repete a que o caso RF13.2 já faz com `toBe`. Pode sair.

## infra-guardian · 1ª rodada · APROVADO · 2027-01-02 06:50:07 · `tasks/prd-specs-em-paralelo/9_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (só esteira de CI e ferramenta de processo)
Rate limit: ok (não se aplica, nenhuma rota tocada)
Fila e prioridade: ok (não se aplica, nenhum job de fila tocado)
Concorrência: protegida (sem escrita em banco; a matriz segue `fail-fast: false`)
Índice e paginação: ok (não se aplica, nenhuma query)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (segue o aviso "e2e perto do teto"; runbook atualizado, com o caso do `medir` vermelho)
Bloqueantes: nenhum
Recomendações:
```

- **Prova da 9.1, antes do encontro.** A matriz por `fromJSON(needs.medir.outputs.fatias)` ainda não rodou no GitHub. A `techspec.md` §12 a marca como `⚠️ NÃO VERIFICADO`, e o adiamento está registrado. Confira três coisas nessa execução:
  - o `<n>` do nome dos jobs é igual ao do log do `medir`;
  - o `verificar` recebe o prazo calculado;
  - com o `medir` vermelho, o job de e2e aparece pulado e a execução fica vermelha.
- **Texto do aviso do e2e.** `tools/ci/prazo-do-e2e.ts:57` ainda manda "acrescente fatias ao e2e". O runbook agora manda baixar `CASOS_POR_FATIA_DO_E2E` em `tools/ci/medir.ts`. A tarefa já deixou esse texto para a 8.0; falta garantir que ela o troque.
- **Teto do `verificar` sem limite superior em teste.** O teste antigo prendia o prazo em 15 min, e agora ele cresce 1 min a cada mil commits. Um limite de sanidade em `minutosDoVerificar` (30 min, por exemplo) acusaria uma contagem errada de commits ou a hora de rever o exame do histórico.

Conferência feita: `npm run ci:medir` deu 14 fatias e 16 min. Os testes de `tools/ci/medir.test.ts`, `tools/ci/esteira.test.ts` e `tools/processo/esteira.test.ts` passaram (83 de 83). Não rodei as mutações declaradas na tarefa.

## test-engineer · 1ª rodada · APROVADO · 2027-01-02 06:50:17 · `tasks/prd-specs-em-paralelo/9_task.md`

VEREDITO: APROVADO

**Como auditei:** rodei os quatro arquivos de teste alterados, com 115 de 115 casos verdes. `mutacoes.ts --faltando` não lista nenhuma linha sem bloco. `npm run ci:medir` no repositório de verdade deu 14 fatias e 16 min, como diz a spec. Conferi os blocos de mutação por leitura contra o diff; não os reexecutei.

**Cenários exigidos:**
- RF13.1: arredondamento em 2.660 e 2.661 casos, zero reprova, limite de 197 por fatia
- RF13.2: a matriz vem do `medir`, sem número fixo
- RF13.3: execução com 15 fatias, fatia que falta, execução sem e2e
- RF14.4: 2.623 e 4.000 commits, todas as refs, histórico raso
- Só leitura: permissão, segredo, comandos e token do checkout
- Parte E: runbook e README
- Os casos de domínio escolar, de isolamento entre escolas e de concorrência não se aplicam: a tarefa só mexe na esteira e não toca dado de escola.

**Cobertos:** todos, cada um com teste localizado pelo nome citado na tabela.
- **RF13.1:** o teste fixa a virada de 14 para 15. Zero, negativo, fracionário e `NaN` reprovam. O limite de 197 sai da conta de prazo e é varrido de 1 a 6.000 casos.
- **RF13.2:** compara por igualdade a matriz inteira, o nome do job e o `--shard`. `/14` ou um `include` a mais derrubam o teste.
- **RF13.3:** a fatia que falta é acusada pelo artefato, pelo job ausente e pelo job vermelho. A armadilha do `every` de lista vazia está coberta com lista vazia, só `verificar` e job pulado.
- **RF14.4:** usa git de verdade, com uma branch fora do `HEAD` e um clone raso. As viradas em 3.000 e 3.001 commits prendem as constantes.
- **Script:** roda como processo, com imitação só de `npx` e `git`. Nas falhas, o teste confere que nenhuma saída foi escrita.
- Não há `.skip`, teste comentado, provedor pago nem mock que esconda a regra.

**Bloqueantes:** nenhum

**Recomendações:**
1. **Mutações do `ci.yml`:** faltam blocos para `needs: medir` (no `verificar` e no `e2e`), para `id: medir` e para a saída `minutos-do-verificar`. Não bloqueia: não são condições, e `tools/ci/esteira.test.ts` já os afirma por igualdade nos casos "RF13.2" e "o medir entrega as saídas…".
2. **`tools/ci/medir.test.ts:86` e `:92`:** `commitsDoHistorico` herda o `GIT_*` de quem roda o teste; só a montagem do repositório o limpa. Com `GIT_DIR` definido, como dentro de um git hook, o caso leria outro repositório. Limpe essas variáveis também na chamada.
3. **`tools/ci/medir.test.ts:179`:** o título promete que os números são calculados, mas no runbook a asserção só procura `tools/ci/medir.ts`. Afirme também que, com o `medir` vermelho, o `verificar` e o e2e aparecem pulados, como pede a parte E do `cenarios.md`.
4. **Subtarefa 9.1:** segue aberta, como a divergência aceita prevê. Nenhum teste local prova que o GitHub expande a matriz vinda de outro job. A execução manual precisa acontecer antes do encontro, com o número registrado na tarefa e na §12 da techspec.

## revisor-geral · 2ª rodada · APROVADO · 2027-01-02 07:37:44 · `tasks/prd-specs-em-paralelo/9_task.md`

VEREDITO: APROVADO
Escopo: respeitado. A rodada só mexeu em teste, runbook, `TODO.md` e no documento da tarefa. A 9.1 segue `[ ]`, como a divergência aceita prevê.
Aderência à Tech Spec: ok. As duas divergências do `9_task.md` continuam registradas na `techspec.md` §7c e §12. A dos documentos também está no `cenarios.md`, parte E; a da 9.1 declara "não descreve".
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

**Conferência das recomendações da 1ª rodada:**
- **Aplicadas:**
  - As subtarefas 9.2 a 9.6 estão marcadas.
  - O aviso do `medir` vermelho entrou na seção do e2e do `docs/runbook.md`.
  - A asserção repetida do `name` saiu, e o caso RF13.2 ainda o compara por igualdade.
  - A tabela "Recomendações sem aplicar" está preenchida.
- **Com destino:**
  - A origem das constantes e o teto de sanidade estão no `TODO.md`.
  - O texto do aviso em `tools/ci/prazo-do-e2e.ts` está mesmo na subtarefa 8.4 do `8_task.md`.
- **Isolamento do `GIT_*` no teste:** rodei `tools/ci/medir.test.ts` com `GIT_DIR` apontando para um caminho inexistente, e os 14 casos passaram.

Não reexecutei os blocos de mutação novos; conferi por leitura contra o `ci.yml`, o runbook e os testes.

Bloqueantes: nenhum

Recomendações:
- **Prova da 9.1:** continua obrigatória antes do encontro, com o número da execução no `9_task.md` e na `techspec.md` §12. Nada local prova que o GitHub expande a matriz e o `timeout-minutes` vindos do `medir`.

## infra-guardian · 2ª rodada · APROVADO · 2027-01-02 07:38:01 · `tasks/prd-specs-em-paralelo/9_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (só a esteira do GitHub e ferramentas de processo)
Rate limit: ok (não se aplica: nenhuma rota ou limite alterado)
Fila e prioridade: ok (não se aplica: nenhum job de fila alterado)
Concorrência: protegida (não se aplica: nenhuma gravação de domínio)
Índice e paginação: ok (não se aplica: nenhuma query)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica: nenhum alerta novo; o runbook cobre o `medir` vermelho nas seções do e2e e do `verificar`)
Bloqueantes: nenhum
Recomendações:
- Subtarefa 9.1, ainda aberta: depois do push do commit, provar na esteira a matriz por `fromJSON` e registrar o número da execução antes do encontro. Conferir o `<n>` dos jobs e o prazo do `verificar` contra o log do `medir`. O teste de unidade lê o YAML, mas não prova que o GitHub o expande.
- As outras duas recomendações da 1ª rodada já têm destino: o limite superior de `minutosDoVerificar` está no `TODO.md`, e o aviso do `prazo-do-e2e.ts` fica para a tarefa 8.0.
```

Auditei o diff desde a 1ª rodada, que não tinha correções exigidas:
- **Asserção retirada:** a do nome do job em `tools/ci/esteira.test.ts` segue coberta, com igualdade exata, pelo caso RF13.2.
- **Runbook:** o texto novo confere com o `ci.yml`. Só `verificar` e `e2e` dependem do `medir`.
- **Testes:** rodei `tools/ci/medir.test.ts`, `tools/ci/esteira.test.ts` e `tools/processo/esteira.test.ts`, com 83 de 83 casos verdes. Não rodei as mutações nem a esteira no GitHub.

Arquivos centrais:
- `.github/workflows/ci.yml`
- `tools/ci/medir.ts`
- `docs/runbook.md`

## test-engineer · 2ª rodada · APROVADO · 2027-01-02 07:38:10 · `tasks/prd-specs-em-paralelo/9_task.md`

VEREDITO: APROVADO

**Como auditei:** li o diff desde a 1ª rodada e o que ele afeta.
- Os quatro arquivos de teste da tarefa passaram: 115 de 115 casos.
- `mutacoes.ts --faltando` não lista nenhuma linha sem bloco.
- Conferi os cinco blocos de mutação novos por leitura, contra as asserções; não os reexecutei.

**Cenários exigidos:** os mesmos da 1ª rodada: RF13.1, RF13.2, RF13.3, RF14.4, só leitura e Parte E. Casos do domínio escolar, permissão, isolamento e concorrência não se aplicam, porque a tarefa só mexe na esteira.

**Cobertos:** todos. A 1ª rodada não exigiu correção, e as três recomendações aplicáveis ao código foram atendidas:
- **Mutações do `ci.yml`:** há blocos para `needs: medir` (no `verificar` e no `e2e`), `id: medir` e a saída `minutos-do-verificar`. Cada um cai numa asserção de igualdade que existe, em `tools/ci/esteira.test.ts:399`, `:411`, `:412` e `:418`.
- **`GIT_*` herdado:** `commitsContados` limpa as variáveis e as restaura no `finally`. Rodei os casos "RF14.4" com um `GIT_DIR` inexistente no ambiente, e os três passaram.
- **Runbook, seção do `verificar`:** o teste agora afirma que, com o `medir` vermelho, o `verificar` e o e2e aparecem pulados. Há bloco de mutação para a frase.

Outras mudanças do diff:
- **Asserção retirada:** a do nome do job de e2e não deixou buraco. O caso "RF13.2" compara o nome inteiro com `toBe` (`tools/ci/esteira.test.ts:402`).
- **Caso renomeado:** o nome novo, "a linha dos scripts da esteira no README", bate no teste, na tabela e no bloco de mutação.
- **Testes desligados:** o diff não traz `.skip`, teste comentado nem mock que esconda a regra.

**Bloqueantes:** nenhum

**Recomendações:**
1. **`docs/runbook.md:2721-2722`:** a frase nova da seção do e2e, sobre os jobs pulados com o `medir` vermelho, não tem asserção. O caso "a seção do e2e cita o ci:medir" (`tools/ci/medir.test.ts:179`) continuaria verde sem ela. É texto de apoio, e a seção do `verificar` já tem a prova equivalente.
2. **Subtarefa 9.1:** segue `[ ]`, como a divergência aceita prevê. Nenhum teste local prova que o GitHub expande a matriz vinda de outro job. A execução manual precisa acontecer antes do encontro, com o número registrado na tarefa e na §12 da `techspec.md`.

Arquivos relevantes:
- `tools/ci/medir.test.ts`
- `tools/ci/esteira.test.ts`
- `docs/runbook.md`
- `tasks/prd-specs-em-paralelo/9_task.md`
