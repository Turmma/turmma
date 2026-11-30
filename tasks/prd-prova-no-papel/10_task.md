# Tarefa 10.0 — As rotas do aluno ficam mudas até a aprovação, e depois mostram o resultado sem versão nem origem

**Funcionalidade:** prova-no-papel · **Depende de:** 7.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

Na prova no papel, o aluno não começa, não responde e não vê leitura antes do lote aprovado; aprovado, `prova` e
`meu-diagnostico` mostram o resultado na ordem do caderno dele, com a anulada, sem `versao` nem origem.

## Contexto necessário

- `techspec.md` §4 (`prova`, `meu-diagnostico`), §7b (inteira)
- `prd.md` RF17
- `cenarios.md` §1 RF17 (as linhas de API), c:24 (diagnóstico), c:54 (rota)
- `apps/api/src/atividade/minha-atividade/`: `minha-atividade.service.ts` (`#emAndamento`, a lista, a `situacao`)

## Subtarefas

- [x] 10.1 — `comecar` recusa no papel (erro do serviço, antes do gatilho); `tempo`, `respostas/:questao`, `enviar` e
  `saidas-da-aba` sempre como a prova não começada; `prova` até o lote aprovado
- [x] 10.2 — A lista: `respondidas` 0, sem `iniciadaEm` nem `enviadaEm`, `situacao` pelo estado da aplicação
- [x] 10.3 — Aprovado: `prova` como a online corrigida (ordem do caderno; `respostas` só com letra); `modo` nos dois ramos,
  `janela` no `comecou: true`; `meu-diagnostico` com `anulada: true`
- [x] 10.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`, `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts`, `apps/api/src/atividade/minha-atividade/minha-atividade.controller.ts` | alterados |
| `apps/api/src/atividade/minha-atividade/saida-da-aba.repository.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts` | novo |
| `apps/api/test/contracts.test.ts` | alterado |
| `packages/shared/src/atividade/prova.ts`, `packages/shared/src/atividade/prova-online.test.ts` | alterados (o contrato de `prova` e de `meu-diagnostico`; divergência 1) |
| `apps/web/src/api/atividades-do-aluno.ts` | alterado (o leitor estrito da prova ignora `modo` e `janela`; divergência 1) |
| `apps/web/src/api/atividades-do-aluno.test.ts`, `apps/web/src/areas/aluno/Atividade.test.tsx`, `apps/web/src/areas/aluno/ProvaEmFoco.test.tsx`, `e2e/support/aluno.ts` | alterados (a fixture da prova ganha `modo` e `janela`; divergência 1) |
| `tasks/prd-prova-no-papel/techspec.md`, `tasks/prd-prova-no-papel/cenarios.md` | alterados (as divergências 2 a 5) |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| lida e não aprovada, aberta | integração | `prova` como não começada | — | `prova-no-papel-aluno.int.test.ts › lida e não aprovada, aberta: `prova` responde como a não começada` |
| encerrada com lote pendente | integração | idem | — | `prova-no-papel-aluno.int.test.ts › encerrada com o lote pendente: `prova` continua como a não começada` |
| aprovada: `prova` `200` na ordem do caderno | integração | — | versão ≠ ordem original | `prova-no-papel-aluno.int.test.ts › aprovada: `prova` é `200` na ordem do caderno da aluna` e `› aprovada: a prova de duas versões vem na ordem do caderno de cada aluno` |
| aprovada: `respostas` só com a letra | integração | branco e anulada fora | letra, branco e anulada no mesmo aluno | `prova-no-papel-aluno.int.test.ts › aprovada: `respostas` só com a letra` |
| aprovada: sem `versao` nem origem | integração | — | — | `prova-no-papel-aluno.int.test.ts › aprovada: nem `versao` nem origem em lugar nenhum de `prova`` |
| `modo` nos dois ramos; `janela` no `comecou: true` | integração | — | — | `prova-no-papel-aluno.int.test.ts › aprovada: `modo` e `janela` no `comecou: true`` e `› lida e não aprovada, aberta: `prova` responde como a não começada` (o `modo` do ramo `comecou: false`); `apps/api/test/contracts.test.ts › prova-no-papel 10.0` |
| aprovada com `tempo.envio` `papel` passa por `provaOnlineResponseSchema` | integração | — | — | `prova-no-papel-aluno.int.test.ts › aprovada: `modo` e `janela` no `comecou: true`` |
| `tempo` antes e depois da aprovação | integração | como não começada, um caso cada | — | `prova-no-papel-aluno.int.test.ts › `tempo` antes da aprovação` e `› `tempo` depois da aprovação` |
| `respostas/:questao` antes e depois | integração | recusada, um caso cada | — | `prova-no-papel-aluno.int.test.ts › `respostas/:questao` antes da aprovação` e `› `respostas/:questao` depois da aprovação` |
| `enviar` antes e depois | integração | recusado, um caso cada | — | `prova-no-papel-aluno.int.test.ts › `enviar` antes da aprovação` e `› `enviar` depois da aprovação` |
| `saidas-da-aba` antes e depois | integração | recusada, nada contado | — | `prova-no-papel-aluno.int.test.ts › `saidas-da-aba` antes da aprovação`, `› `saidas-da-aba` depois da aprovação` e `› `SaidaDaAbaRepository`: a aplicação no papel não grava chave nem soma` |
| `comecar` | integração | recusado pelo serviço | o código do serviço, não o erro do gatilho | `prova-no-papel-aluno.int.test.ts › `comecar` com a janela de hoje recusa pelo serviço` (sem o serviço, o gatilho responde outro erro), `› `comecar` com a janela de amanhã recusa pelo serviço`, e o `comecar` das duas colunas acima (antes e depois) |
| depois da aprovação: o lido `com_diagnostico`, o ausente `encerrada` | integração | um caso cada | — | `prova-no-papel-aluno.int.test.ts › depois: o lido lê `com_diagnostico`, o ausente `encerrada`` |
| `prova` do ausente | integração | como não começada | — | `prova-no-papel-aluno.int.test.ts › `prova` do ausente e de quem tem tentativa sem correção no lote aprovado` |
| antes: `respondidas` 0, sem `iniciadaEm` nem `enviadaEm` | integração | — | aluno lido com 20 respostas | `prova-no-papel-aluno.int.test.ts › antes: `respondidas` 0, sem `enviadaEm`, e `para_fazer`` (o `iniciadaEm` não sai na lista: a `situacao` `para_fazer` e não `em_andamento` o prova) |
| antes: aberta e lida `para_fazer`; encerrada, lido e ausente, `encerrada` | integração | um caso cada | — | `prova-no-papel-aluno.int.test.ts › antes: `respondidas` 0, sem `enviadaEm`, e `para_fazer`` e `› antes: encerrada e sem lote aprovado, o lido e o ausente leem `encerrada`` |
| `meu-diagnostico` sem `versao` nem `origem` | integração | — | — | `prova-no-papel-aluno.int.test.ts › `meu-diagnostico` sem `versao`, `origem` nem a ordem do caderno` |
| `meu-diagnostico`: a anulada `anulada: true`, errada | integração | não "em branco" | branco e anulada no mesmo aluno | `prova-no-papel-aluno.int.test.ts › `meu-diagnostico`: a anulada vem `anulada: true` e errada` |
| `meu-diagnostico` sem `versao`, `origem` nem a ordem do caderno (divergência 2) | integração | DTO | — | `prova-no-papel-aluno.int.test.ts › `meu-diagnostico` sem `versao`, `origem` nem a ordem do caderno` e `apps/api/test/contracts.test.ts › prova-no-papel 10.0` |
| aluno de outra turma da escola | integração | a prova no papel não aparece na lista dele | — | `prova-no-papel-aluno.int.test.ts › aluno de outra turma da escola` |
| aluno de outra escola | integração | a prova no papel aprovada não aparece, e as rotas respondem como a inexistente, sem gravar nada | a escola `a` aprovada ao lado | `prova-no-papel-aluno.int.test.ts › aluno de outra escola` |
| lote rejeitado | integração | `prova` como não começada, lista `encerrada`, `meu-diagnostico` como inexistente | o terceiro estado do lote | `prova-no-papel-aluno.int.test.ts › encerrada com o lote rejeitado` |

## Como testar

- `apps/api/src/atividade/prova-online-aluno.int.test.ts › antes de abre_em e depois de fecha_em é PROVA_FORA_DA_JANELA…`
  (o molde das rotas do aluno), com a prova lida pela rota da 5.0 e aprovada por `aprovarOLote`
- Contrato: `apps/api/test/contracts.test.ts`, perto da linha 319
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts`

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 4: o `comecar` cai no gatilho da 1.0 se o serviço
não recusar antes; o teste lê o código de erro.

## Fora do escopo desta tarefa

A tela do aluno (18.0): ela lê `modo` e não chama `comecar` no papel.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| 1. A tarefa edita `packages/shared/src/atividade/prova.ts` (e o teste dele), o leitor da web (`atividades-do-aluno.ts`) e as fixtures da prova na web e no e2e, que não estavam em "Arquivos previstos" | o contrato de `prova` e de `meu-diagnostico` mora no `shared` (regra 00, item 6), é estrito, e o leitor da web tira `comecou` e `tempo` e confere o resto de novo: sem tirar também `modo` e `janela` ele recusa a prova online; as fixtures sem os campos novos deixam de passar pelo contrato | `techspec.md` §2 (`packages/shared/src/atividade`: "contratos da §4"), §4 (`GET /prova`: "`modo` nos dois ramos; `janela` no `comecou: true`"), §7b (parágrafo "Como construído na 10.0", d) |
| 2. A linha "`meu-diagnostico` sem `ordem`, `gabarito`, `explicacao`" (e a de `cenarios.md` §4) lida como "sem `versao`, origem nem a ordem do caderno": o `gabarito` e a `explicacao` **da questão** ficam | o diagnóstico de hoje (RF17: "como online") já os traz, só depois da aprovação, e a tela os usa; tirá-los quebraria a online. O que o papel não pode vazar é a versão, a origem e a ordem do caderno | `cenarios.md` §4 (a linha do contrato, reescrita), `techspec.md` §7b ("Como construído na 10.0", d) |
| 3. A ordem do caderno do aluno aprovado sai da **versão da folha ativa** (`FolhasRepository.folhaAtiva` e `ordemDaVersao`), e não de `tentativa.ordem` | a tentativa do papel nasce na leitura, só com `enviadaEm` e `envio` (`RespostasDoPapelRepository.createTentativa`): `ordem` é nula, e a nula daria a ordem original | `techspec.md` §3 ("ordem da versão" na linha da tentativa) e §7b ("Como construído na 10.0", c) |
| 4. `prova` aprovada traz `enviadaEm: null` e `tempo: { limiteEm: null, envio: 'papel' }` | a hora da tentativa do papel é a da leitura da folha pelo professor, não do aluno; a lista também não a diz (§7b: "sem `iniciadaEm` nem `enviadaEm`") | `techspec.md` §7b ("Como construído na 10.0", c), `cenarios.md` §1 RF17 (a linha da `prova` aprovada) |
| 5. `saidas-da-aba` no papel não ganha cláusula própria no service: cai no `tentativa.enviadaEm !== null` que já existe; a prova da regra é o `SaidaDaAbaRepository.registrar`, que só grava para a aplicação `online_objetiva` | a tentativa do papel nasce enviada, então uma cláusula de modo no service nunca muda a resposta e nenhum teste a distinguiria; o repository é a barreira que o teste prova | `techspec.md` §7b ("Como construído na 10.0", a) |

## Mutações

--faltando: 0 linhas (36 blocos, 4 motivos)

Cada bloco tira ou troca uma cláusula do diff; o caso citado fica vermelho. Os casos de `it.each` (as rotas mudas) são citados pelo nome interpolado.

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › aprovada: nem `versao` nem origem
falha: expect(prova.enviadaEm).toBeNull()
-   if (tentativa.envio === 'papel') return { enviadaEm: null, envio: 'papel' }
  if (tentativa.enviadaEm !== null) return { enviadaEm: tentativa.enviadaEm, envio: tentativa.envio ?? 'aluno' }
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › antes: `respondidas` 0
-   return lida.modo === 'papel_foto' ? { ...lida, respondidas: 0, iniciadaEm: null, enviadaEm: null } : lida
+   return lida
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › a prova online segue como era
-   return lida.modo === 'papel_foto' ? { ...lida, respondidas: 0, iniciadaEm: null, enviadaEm: null } : lida
+   return { ...lida, respondidas: 0, iniciadaEm: null, enviadaEm: null }
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › antes: `respondidas` 0
-   return lida.modo === 'papel_foto' ? { ...lida, respondidas: 0, iniciadaEm: null, enviadaEm: null } : lida
+   return lida.modo === 'papel_foto' ? { ...lida, iniciadaEm: null, enviadaEm: null } : lida
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › antes: `respondidas` 0
-   return lida.modo === 'papel_foto' ? { ...lida, respondidas: 0, iniciadaEm: null, enviadaEm: null } : lida
+   return lida.modo === 'papel_foto' ? { ...lida, respondidas: 0, enviadaEm: null } : lida
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › antes: `respondidas` 0
-   return lida.modo === 'papel_foto' ? { ...lida, respondidas: 0, iniciadaEm: null, enviadaEm: null } : lida
+   return lida.modo === 'papel_foto' ? { ...lida, respondidas: 0, iniciadaEm: null } : lida
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › a prova online segue como era
-       if (tentativa === undefined || (prova.modo === 'papel_foto' && !(await atividades.hasDiagnostico(id)))) {
+       if ((prova.modo === 'papel_foto' && !(await atividades.hasDiagnostico(id)))) {
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › lida e não aprovada, aberta
-       if (tentativa === undefined || (prova.modo === 'papel_foto' && !(await atividades.hasDiagnostico(id)))) {
+       if (tentativa === undefined) {
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › a prova online segue como era
-       if (tentativa === undefined || (prova.modo === 'papel_foto' && !(await atividades.hasDiagnostico(id)))) {
+       if (tentativa === undefined || !(await atividades.hasDiagnostico(id))) {
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › aprovada: `prova` é `200` na ordem do caderno da aluna
-       if (tentativa === undefined || (prova.modo === 'papel_foto' && !(await atividades.hasDiagnostico(id)))) {
+       if (tentativa === undefined || prova.modo === 'papel_foto') {
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › aprovada: `prova` é `200` na ordem do caderno da aluna
-       const doAluno = prova.modo === 'papel_foto' ? { ...tentativa, ordem: await this.#ordemDoCaderno(tx, id) } : tentativa
+       const doAluno = tentativa
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › aprovada: `prova` é `200` na ordem do caderno da aluna
-     const folha = await folhas.folhaAtiva(id, requestSessao().usuarioId)
+     const folha = await folhas.folhaAtiva(id, id)
    if (folha === undefined) throw new InvariantException('aluno da prova no papel sem folha ativa')
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › aprovada: a prova de duas versões vem na ordem do caderno de cada aluno
    if (folha === undefined) throw new InvariantException('aluno da prova no papel sem folha ativa')
-     const ordem = readOrdem(await folhas.ordemDaVersao(id, folha.versao))
+     const ordem = readOrdem(await folhas.ordemDaVersao(id, 1))
    if (ordem === null) throw new InvariantException('versão da prova sem ordem')
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `comecar` com a janela de hoje recusa pelo serviço
-       recusarNoPapel(prova.modo)
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `comecar` com a janela de hoje recusa pelo serviço
 function recusarNoPapel(modo: ModoDaAplicacao): void {
-   if (modo === 'papel_foto') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
 }
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `tempo` antes da aprovação
       // No papel não há relógio de aluno: a rota responde como a prova não começada, antes e depois da aprovação.
-       recusarNoPapel(atividade.modo)
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `respostas/:questao` antes da aprovação
       // No papel quem escreve a resposta é o professor, pela folha: a rota do aluno responde como a prova não começada, **antes** do estado (a encerrada não vira `ATIVIDADE_ENCERRADA`).
-       recusarNoPapel(atividade.modo)
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `respostas/:questao` depois da aprovação
       // No papel quem escreve a resposta é o professor, pela folha: a rota do aluno responde como a prova não começada, **antes** do estado (a encerrada não vira `ATIVIDADE_ENCERRADA`).
-       recusarNoPapel(atividade.modo)
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `enviar` antes da aprovação
       // O papel nasce enviado, na leitura: o aluno não envia, e a rota responde como a prova não começada.
-       recusarNoPapel(atividade.modo)
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `enviar` depois da aprovação
       // O papel nasce enviado, na leitura: o aluno não envia, e a rota responde como a prova não começada.
-       recusarNoPapel(atividade.modo)
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `meu-diagnostico`: a anulada vem `anulada: true` e errada
-           ...(anuladas.has(indice + 1) ? { anulada: true } : {}),
+           ...({}),
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `meu-diagnostico`: a anulada vem `anulada: true` e errada
-           ...(anuladas.has(indice + 1) ? { anulada: true } : {}),
+           ...{ anulada: true },
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `meu-diagnostico`: a anulada vem `anulada: true` e errada
-       .where(and(this.#minha(respostaAtividade, atividadeAplicadaId), eq(respostaAtividade.anulada, true)))
+       .where(eq(respostaAtividade.anulada, true))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `meu-diagnostico`: a anulada vem `anulada: true` e errada
-       .where(and(this.#minha(respostaAtividade, atividadeAplicadaId), eq(respostaAtividade.anulada, true)))
+       .where(this.#minha(respostaAtividade, atividadeAplicadaId))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › encerrada com o lote pendente
       .select({ um: correcao.id })
       .from(correcao)
-     .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.id, correcao.entregaId), eq(entrega.estado, 'aprovada')))
+      .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.id, correcao.entregaId)))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › encerrada com o lote pendente
       .select({ um: correcao.id })
       .from(correcao)
-     .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.id, correcao.entregaId), eq(entrega.estado, 'aprovada')))
+      .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.estado, 'aprovada')))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `prova` do ausente e de quem tem tentativa sem correção no lote aprovado
  .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.id, correcao.entregaId), eq(entrega.estado, 'aprovada')))
-       .where(this.#minha(correcao, atividadeAplicadaId))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/saida-da-aba.repository.ts
teste: apps/api/src/atividade/saida-da-aba.int.test.ts › só grava para a tentativa do aluno da sessão
  .from(tentativaAtividade)
-           .where(
-             and(
-               daTentativa,
-               exists(
-                 this.banco
-                   .select({ um: atividadeAplicada.id })
-                   .from(atividadeAplicada)
-                   .where(and(eq(atividadeAplicada.escolaId, tentativaAtividade.escolaId), eq(atividadeAplicada.id, tentativaAtividade.atividadeAplicadaId), eq(atividadeAplicada.modo, 'online_objetiva'))),
-               ),
-             ),
-           ),
+           .where(
+             and(
+               exists(
+                 this.banco
+                   .select({ um: atividadeAplicada.id })
+                   .from(atividadeAplicada)
+                   .where(and(eq(atividadeAplicada.escolaId, tentativaAtividade.escolaId), eq(atividadeAplicada.id, tentativaAtividade.atividadeAplicadaId), eq(atividadeAplicada.modo, 'online_objetiva'))),
+               ),
+             ),
+           ),
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/saida-da-aba.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `SaidaDaAbaRepository`: a aplicação no papel não grava chave nem soma
-           .where(
-             and(
-               daTentativa,
-               exists(
-                 this.banco
-                   .select({ um: atividadeAplicada.id })
-                   .from(atividadeAplicada)
-                   .where(and(eq(atividadeAplicada.escolaId, tentativaAtividade.escolaId), eq(atividadeAplicada.id, tentativaAtividade.atividadeAplicadaId), eq(atividadeAplicada.modo, 'online_objetiva'))),
-               ),
-             ),
-           ),
+           .where(daTentativa),
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/saida-da-aba.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `SaidaDaAbaRepository`: a aplicação no papel não grava chave nem soma
-                   .where(and(eq(atividadeAplicada.escolaId, tentativaAtividade.escolaId), eq(atividadeAplicada.id, tentativaAtividade.atividadeAplicadaId), eq(atividadeAplicada.modo, 'online_objetiva'))),
+                   .where(and(eq(atividadeAplicada.escolaId, tentativaAtividade.escolaId), eq(atividadeAplicada.modo, 'online_objetiva'))),
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/saida-da-aba.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `SaidaDaAbaRepository`: a aplicação no papel não grava chave nem soma
-                   .where(and(eq(atividadeAplicada.escolaId, tentativaAtividade.escolaId), eq(atividadeAplicada.id, tentativaAtividade.atividadeAplicadaId), eq(atividadeAplicada.modo, 'online_objetiva'))),
+                   .where(and(eq(atividadeAplicada.escolaId, tentativaAtividade.escolaId), eq(atividadeAplicada.id, tentativaAtividade.atividadeAplicadaId))),
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › lida e não aprovada, aberta
  /** `papel_foto` é a prova no papel (prova-no-papel, 10.0): a tela não oferece "Começar", e a leitura da folha, antes da aprovação do lote, responde igual a quem não começou. */
-   modo: z.enum(MODOS_DA_APLICACAO),
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › aprovada: `modo` e `janela` no `comecou: true`
  /** O modo e a janela da aplicação, como no ramo de antes de começar: a tela do papel mostra "Prova no papel · dia" pela janela (prova-no-papel, 10.0). */
-     modo: z.enum(MODOS_DA_APLICACAO),
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › aprovada: `modo` e `janela` no `comecou: true`
-     janela: janelaDaProvaSchema.nullable(),
     tempo: tempoDaProvaSchema,
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts › `meu-diagnostico`: a anulada vem `anulada: true` e errada
-   anulada: z.literal(true).optional(),
```

```mutacao
arquivo: apps/web/src/api/atividades-do-aluno.ts
teste: apps/web/src/api/atividades-do-aluno.test.ts › o campo a mais da API
-   const { comecou: _comecou, tempo: _tempo, modo: _modo, janela: _janela, ...prova } = lida
+   const { comecou: _comecou, tempo: _tempo, ...prova } = lida
```

Sem bloco, com motivo:

- `eq(entrega.escolaId, correcao.escolaId)`: a `entrega.id` é um uuid único e `eq(entrega.id, correcao.entregaId)` já prende a entrega da correção (tem o seu bloco); o termo da escola só repete o escopo, como no `comDiagnostico` da lista e no `diagnostico`, que têm o mesmo termo, e nenhuma linha de outra escola a distingue.
- `eq(atividadeAplicada.escolaId, tentativaAtividade.escolaId)`: a `atividadeAplicada.id` é um uuid único e `eq(atividadeAplicada.id, tentativaAtividade.atividadeAplicadaId)` já prende a aplicação da tentativa (tem o seu bloco); o termo da escola só repete o escopo.
- `if (folha === undefined) throw new InvariantException('aluno da prova no papel sem folha ativa')`: defeito de dado, que o produto não cria (o aplicar dá folha a cada aluno ativo da turma, `aplicar-no-papel.int.test.ts`, e a reimpressão só a substitui por outra ativa); sem a guarda o `TypeError` responde o mesmo `ERRO_INTERNO`, e nenhum caso distingue as duas respostas: a guarda só dá nome ao defeito. A linha está como contexto dos blocos de `folhaAtiva` e de `ordemDaVersao`.
- `if (ordem === null) throw new InvariantException('versão da prova sem ordem')`: o mesmo defeito de dado, o da versão sem ordem: o aplicar sempre a grava e a coluna é `not null` (`prova-no-papel.ts`), então `readOrdem` só devolve nulo para o que o banco não deixa gravar; sem a guarda o `#emAndamento` leria a ordem original. A linha está como contexto do bloco de `ordemDaVersao`.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª), revisor-geral (1ª) | Um método de `MinhaAtividadeRepository` (por exemplo `minhaFolhaAtiva(aplicacaoId)`) no lugar de o service passar `requestSessao().usuarioId` a `FolhasRepository.folhaAtiva` | Recusada: a regra 10, item 3, pede que o escopo venha do contexto autenticado, e vem (`requestSessao()`, nunca do cliente); o `tenancy-guardian` aprovou esse desenho. A divergência 3 desta tarefa (`techspec.md` §7b, "Como construído na 10.0", c) fixa a ordem saindo de `folhaAtiva` e `ordemDaVersao`. O JSDoc de `#ordemDoCaderno` escreve a precondição (item 6 da ordem) |
| revisor-geral (1ª) | Os blocos de mutação trocam `atividade === undefined \|\| atividade.modo === …` por `atividade.modo === …`, que não passa no typecheck | Superada pelo item 5 da ordem: a recusa do papel virou a função `recusarNoPapel(modo)`, e a linha `atividade === undefined` voltou a ser a de antes da tarefa, sem bloco |
| conformidade-reviewer (1ª) | O critério "lote do aluno aprovado" está escrito duas vezes (`comDiagnostico` em SQL cru, `hasDiagnostico` no builder): juntar ou comparar nos três estados | `TODO.md`: juntar as duas cópias toca o `diagnostico` e a lista da online, fora desta tarefa. O item 2 da ordem já cobre o estado que faltava em `hasDiagnostico` |
| conformidade-reviewer (1ª) | Conferir que o acerto por habilidade e o total que o aluno lê batem com o que o professor aprovou no lote (a `correta: false` da anulada é recalculada) | Validador, no fim da spec (RF17, RF a RF, com evidência de teste) |
| infra-guardian (1ª) | Rollback separado: a web nova exige `modo` e `janela`, e a API anterior com a web nova recusa a prova online; registrar no runbook que as duas voltam juntas, ou ler os campos como opcionais | `TODO.md`, para `docs/runbook.md`: não muda esta tarefa, e a divergência 1 fixou o leitor estrito |
| infra-guardian (1ª) | Índice `(escola_id, atividade_aplicada_id, aluno_id)` para `hasDiagnostico`, se o `EXPLAIN` sob carga mostrar varredura | `TODO.md`: o próprio revisor diz que não bloqueia, é o mesmo padrão de `diagnostico` e `comDiagnostico`, e o volume é de dezenas de linhas por aluno |
| privacy-guardian (1ª) | Na 18.0, conferir na foto que "Prova no papel · dia" vem da `janela` e não mostra a hora da leitura nem a versão do caderno | `tasks/prd-prova-no-papel/18_task.md` (a tela do aluno) |
| privacy-guardian (2ª) | A tabela "Recomendações sem aplicar" manda a conferência da 18.0 ("Prova no papel · dia" vem da `janela` e não mostra a hora da leitura nem a versão do caderno) para `tasks/prd-prova-no-papel/18_task.md`, mas a 18.0 ainda não tem o item | **Falta uma ação que não é do Implementador:** a `18_task.md` é do Arquiteto. O Orquestrador pede a ele que acrescente o item à 18.0 (antes dela ir para a Mesa), e a linha do documento continua certa depois disso |
| tenancy-guardian (2ª), revisor-geral (2ª) | Comentário na última asserção do caso da escola B (`rastro(id, deB)` vazio só vale como "nada foi gravado pelas rotas mudas" porque o `comecar` criaria a tentativa se a recusa falhasse); ou compará-lo com o `rastro` de antes das chamadas | Recusada: o caso já fica vermelho se a recusa falhar (o `comecar` grava a tentativa, e a asserção a vê), e os dois revisores aprovaram com ele como está. Não vale uma rodada nova de seis revisores |
| tenancy-guardian (2ª), test-engineer (2ª) | O caso da escola B também está fora da turma da prova, então não separa o filtro de escola do filtro de turma dentro de `#minha` | Recusada: o aluno da escola B com o `turmaId` da escola A não é montável (o id é UUID, e a turma é da escola dele), e a cláusula de escola isolada já é provada em `apps/api/src/atividade/atividade-isolamento.int.test.ts`. Fica registrado para quem mexer em `#minha` |
| revisor-geral (2ª) | O JSDoc de `recusarNoPapel` lista quatro rotas: dizer em meia linha que `saidas-da-aba` fica muda pelo filtro de `modo` do `SaidaDaAbaRepository` | Recusada: a divergência 5 da tarefa já diz isso (`techspec.md` §7b, "Como construído na 10.0", a), e a quinta rota tem o seu bloco de mutação e o seu caso |
| conformidade-reviewer (2ª) | Quando as duas cópias do critério "lote aprovado" forem juntadas, levar o caso do lote rejeitado também para a lista da prova online | Já está no `TODO.md` (a linha da conformidade, 1ª rodada, que cita os três estados do lote) |
| infra-guardian (2ª) | Rodar o `EXPLAIN` de `hasDiagnostico` com volume de produção antes do piloto | Já está no `TODO.md` (a linha do índice) |
| infra-guardian (2ª) | O rollback separado da web e da API vai para `docs/runbook.md` antes do primeiro deploy da F6b na `main`, e não só no `TODO.md` | Já está no `TODO.md`, com dono Arquiteto; o Orquestrador confere antes do pouso |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 03:03:23 | 2026-11-30 03:04:18 | `tenancy-guardian` | 1 | APROVADO | a142caeba6d0cd8c1 |
| 2026-11-30 03:03:26 | 2026-11-30 03:04:32 | `privacy-guardian` | 1 | APROVADO | a7f56b7af3f841717 |
| 2026-11-30 03:03:28 | 2026-11-30 03:04:41 | `conformidade-reviewer` | 1 | APROVADO | a4f7c3250e102ff0c |
| 2026-11-30 03:03:36 | 2026-11-30 03:04:52 | `revisor-geral` | 1 | APROVADO | a8112e62627a582e6 |
| 2026-11-30 03:03:31 | 2026-11-30 03:04:58 | `infra-guardian` | 1 | APROVADO | aec7750fc37ef1e78 |
| 2026-11-30 03:03:33 | 2026-11-30 03:06:01 | `test-engineer` | 1 | APROVADO | a561b7993dc114657 |
| 2026-11-30 03:32:10 | 2026-11-30 03:32:44 | `tenancy-guardian` | 2 | APROVADO | a1f601dd715defcdb |
| 2026-11-30 03:32:36 | 2026-11-30 03:33:22 | `privacy-guardian` | 2 | APROVADO | aaf9367ce5d777416 |
| 2026-11-30 03:32:56 | 2026-11-30 03:33:34 | `conformidade-reviewer` | 2 | APROVADO | a558e07b863d93d72 |
| 2026-11-30 03:33:17 | 2026-11-30 03:33:51 | `infra-guardian` | 2 | APROVADO | adef5cd5829d71f89 |
| 2026-11-30 03:33:39 | 2026-11-30 03:34:33 | `test-engineer` | 2 | APROVADO | ada3515a83b3f40b0 |
| 2026-11-30 03:34:01 | 2026-11-30 03:34:41 | `revisor-geral` | 2 | APROVADO | a00f86c9cdaad50a2 |
