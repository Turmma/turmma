# Correção — o caso da câmera que chega com a aba escondida cai intermitente sob carga: o teste entregava a câmera antes de a tela a ter pedido

**Origem:** teste intermitente no portão da 3.0 de `discursiva-e-redacao`, com carga 12,7: `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx:259`, `a câmera que chega com a aba escondida é solta na hora…` (`faixa.stop` não chamado; 1 falha em 12440). Passa isolado.
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `frontend-reviewer`, `privacy-guardian`, `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- Os quatro primeiros vieram no PEDIDO do Orquestrador. Os três guardiões acrescentados pelo caminho que `portao-local.ts revisores` pede
     (`LeituraDeFolhas.test.tsx` está em `apps/`, RF15). -->

## Sintoma

```
FAIL |unidade| … > a câmera que chega com a aba escondida é solta na hora, e a tela segue pedindo até a aba voltar
AssertionError: expected "vi.fn()" to be called at least once
```

## Fora desta correção

Arquivos da tarefa em curso (3.0 de `discursiva-e-redacao`), que ficam na árvore:

- `TODO.md`
- `apps/api/src/app.module.ts`
- `apps/api/src/artefato/artefato.int.test.ts`
- `apps/api/src/artefato/artefato.module.ts`
- `apps/api/src/artefato/artefato.service.ts`
- `apps/api/src/artefato/discursiva-a-mao.int.test.ts`
- `apps/api/src/artefato/exportacao-do-pdf.int.test.ts`
- `apps/api/src/artefato/exportacao-do-pdf.ts`
- `apps/api/src/artefato/pdf-do-artefato.test.ts`
- `apps/api/src/artefato/pdf-do-artefato.ts`
- `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts`
- `apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts`
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`
- `apps/api/test/troca-de-habilidade.int.test.ts`
- `infra/grafana/paineis/fundacao.json`
- `infra/test/metricas.int.test.ts`
- `packages/core/src/index.ts`
- `packages/core/src/rate-limit/keys.ts`
- `packages/core/src/telemetry/metrics.test.ts`
- `packages/core/src/telemetry/metrics.ts`
- `packages/shared/src/errors/error-code.ts`
- `tasks/prd-discursiva-e-redacao/3_task.md`
- `tasks/prd-discursiva-e-redacao/achados/3_task.md`
- `tasks/prd-discursiva-e-redacao/achados/indice.md`
- `tasks/prd-discursiva-e-redacao/cenarios.md`
- `tasks/prd-discursiva-e-redacao/techspec.md`
- `tools/testes/metricas.ts`

## Causa

É do teste; a tela está certa. O caso veio da tela de leitura das folhas (15.0 de `prova-no-papel`), não da 3.0.

O "Pedindo a câmera…" é o **desenho** inicial da tela; quem chama `getUserMedia` é o efeito de `useCamera`, que o React roda **depois** do desenho, em outra volta do laço quando o desenho passa da fatia dele (5 ms). O caso esperava o texto (`findByText`) e entregava o fluxo logo em seguida, por uma variável `liberar` que nascia como função vazia e só virava a de verdade quando `getUserMedia` era chamado. Numa máquina carregada o texto chegava antes do efeito: `liberar` ainda era a vazia, a entrega ia para ninguém, o pedido saía depois e ficava sem resposta, e `faixa.stop` nunca era chamado. A função vazia como valor inicial fazia a perda passar calada.

O mesmo trecho estava em outros três casos do arquivo: "pedindo a câmera…", "com a câmera ligada e nenhuma linha…" (os dois caem do mesmo jeito sob a carga simulada) e "a câmera que chega depois de a tela sair…" (esse não cai, porque desmontar a tela roda antes o efeito pendente, mas dependia disso).

## Teste que reproduz

`apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a câmera que chega com a aba escondida é solta na hora, e a tela segue pedindo até a aba voltar`.

A carga do portão não se reproduz de forma determinística, mas o que ela produz se reproduz: `maquinaCarregada()` faz o desenho do vídeo passar da fatia do React (30 ms) e atrasa em 3 ms a volta do laço depois de cada relógio de zero, de modo que o que o `findByText` agenda ao terminar vence antes do efeito. Com os casos como estavam, **vermelho** em 3 de 3 corridas com o sintoma exato do portão (`expected "vi.fn()" to be called at least once`), e também vermelhos os casos "pedindo a câmera…" e "com a câmera ligada e nenhuma linha…".

## Correção

Só teste muda; o produto não. Tudo em `LeituraDeFolhas.test.tsx`:

- `holdCamera()` segura o pedido da câmera e devolve uma espera que só volta quando a tela **já chamou** `getUserMedia`, trazendo quem entrega o fluxo. Não há mais função vazia como valor inicial: sem pedido, a espera falha com "a tela ainda não pediu a câmera";
- os quatro casos que seguravam a câmera passam por ele. No da aba escondida, a aba só esconde depois do pedido, que é o que o título promete: a **chegada** com a aba escondida;
- `maquinaCarregada()` **fica** nos três casos que caíam, como prova de que não dependem da carga. Custa uns 35 ms em cada um. No da tela que sai não entra: ele não cai com ela. Ela depende de como o React agenda o efeito hoje (fatia de 5 ms, relógio de zero): se isso mudar, deixa de reproduzir sem avisar, e quem garante os casos é o `holdCamera()`;
- o caso da aba escondida passa a provar a segunda metade do título (1ª rodada): a aba volta, a câmera é pedida de novo e o "Pedindo a câmera…" sai.

Nenhuma asserção sai nem enfraquece.

## Estabilidade

- o caso sozinho, dez vezes seguidas: **10 de 10 verdes**;
- os quatro casos tocados juntos, dez vezes seguidas: **10 de 10 verdes**;
- o arquivo inteiro: 54 de 54 verdes;
- depois da ordem da 1ª rodada, as duas corridas de dez de novo: **10 de 10** e **10 de 10**, e o arquivo 54 de 54.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

Nenhuma linha de produção no diff desta correção: o que o `--faltando` listar nesta árvore é de arquivo da 3.0 ("Fora desta correção"). Sete blocos: três devolvem o comportamento antigo da espera (entregar sem esperar o pedido) e deixam vermelho cada caso que caía; dois tiram do produto as duas condições que soltam a câmera atrasada, e mostram que os casos corrigidos ainda as provam; dois provam a volta da aba no caso da aba escondida (o segundo pedido e o fim de "Pedindo a câmera…"). O caso da tela que sai não tem vermelho com a espera antiga (ver "Causa"): quem o prova é o bloco do `!vivo`.

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a câmera que chega com a aba escondida é solta na hora
falha: expect(faixa.stop).toHaveBeenCalled()
-  return () =>
-    waitFor(() => {
-      if (entregar === undefined) throw new Error('a tela ainda não pediu a câmera')
-      return entregar
-    })
+  return async () =>
+    (fluxo: MediaStream) => {
+      // a espera antiga: entregar sem esperar o pedido
+      entregar?.(fluxo)
+    }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › pedindo a câmera, diz
falha: expect(screen.queryByText('Pedindo a câmera…')).toBeNull()
-  return () =>
-    waitFor(() => {
-      if (entregar === undefined) throw new Error('a tela ainda não pediu a câmera')
-      return entregar
-    })
+  return async () =>
+    (fluxo: MediaStream) => {
+      // a espera antiga: entregar sem esperar o pedido
+      entregar?.(fluxo)
+    }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › com a câmera ligada e nenhuma linha
falha: expect(await screen.findByText('Aponte a câmera para uma folha inteira, com o código à vista.')).toBeTruthy()
-  return () =>
-    waitFor(() => {
-      if (entregar === undefined) throw new Error('a tela ainda não pediu a câmera')
-      return entregar
-    })
+  return async () =>
+    (fluxo: MediaStream) => {
+      // a espera antiga: entregar sem esperar o pedido
+      entregar?.(fluxo)
+    }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a câmera que chega com a aba escondida é solta na hora
falha: expect(faixa.stop).toHaveBeenCalled()
-        if (!vivo || document.visibilityState === 'hidden') {
+        if (!vivo) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a câmera que chega depois de a tela sair
falha: expect(faixa.stop).toHaveBeenCalled()
-        if (!vivo || document.visibilityState === 'hidden') {
+        if (document.visibilityState === 'hidden') {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a câmera que chega com a aba escondida é solta na hora
falha: expect(pedirCamera).toHaveBeenCalledTimes(2)
-      else if (corrente === undefined) void open()
+      else if (corrente !== undefined) void open()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a câmera que chega com a aba escondida é solta na hora
falha: expect(screen.queryByText('Pedindo a câmera…')).toBeNull()
-        setSituacao('ligada')
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral 1ª, test-engineer 1ª, conformidade-reviewer 1ª, privacy-guardian 1ª | Renomear `holdCamera` para `segurarCamera` | Recusada: o guia do desenvolvedor, §9 "Método e função" (D81), manda o verbo técnico em inglês e o domínio em português; a regra 60, item 1, trata do vocabulário do glossário, e o nome não troca termo de domínio |
| revisor-geral 1ª | Levar `maquinaCarregada()` para os utilitários de teste do `apps/web`, se mais arquivos precisarem | Recusada: a condição não ocorre; só `LeituraDeFolhas.test.tsx` usa o auxiliar |
| infra-guardian 1ª | Se `maquinaCarregada()` for copiado, usar só onde houver `vi.restoreAllMocks()` | Recusada: neste arquivo o `afterEach` já chama `vi.restoreAllMocks()`; a condição é uma cópia que não existe |
| test-engineer 2ª | Depois que "Pedindo a câmera…" sai, afirmar que o fluxo novo está no `video.srcObject` e que a trilha dele não foi parada | Recusada: o caso "pedindo a câmera…" já afirma `video.srcObject` igual ao fluxo entregue, e a religação passa pelo mesmo `open()` de `LeituraDeFolhas.tsx`; o que o título promete (pedir de novo até a aba voltar) está nas duas asserções novas, cada uma com o seu bloco de mutação |
| revisor-geral 2ª, test-engineer 2ª | Citar o título inteiro do caso nos blocos de mutação | Recusada: `teste:` aceita um pedaço do nome do caso (`tools/processo/mutacoes.ts`), e se o começo do título mudar o bloco não passa em silêncio: o portão só aceita o vermelho de um caso que rodou |
| revisor-geral 2ª | Encurtar o comentário de `maquinaCarregada()` para uma linha | Recusada: a ressalva sobre o agendador do React e sobre o `holdCamera` foi pedida na 1ª rodada (test-engineer e frontend-reviewer), e o comentário a diz em duas linhas |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 23:46:09 | 2026-12-05 23:46:16 | `tenancy-guardian` | 1 | APROVADO | ab5e74d5017bbb4f8 |
| 2026-12-05 23:46:13 | 2026-12-05 23:46:23 | `infra-guardian` | 1 | APROVADO | a926fcf7e750b4fc0 |
| 2026-12-05 23:46:11 | 2026-12-05 23:46:26 | `conformidade-reviewer` | 1 | APROVADO | aef9d621d5863e28b |
| 2026-12-05 23:46:08 | 2026-12-05 23:46:26 | `privacy-guardian` | 1 | APROVADO | a1d680103a964e4bb |
| 2026-12-05 23:46:04 | 2026-12-05 23:46:31 | `revisor-geral` | 1 | APROVADO | a7e5cd37dfb0d8d2b |
| 2026-12-05 23:46:03 | 2026-12-05 23:47:02 | `test-engineer` | 1 | APROVADO | a5c0fd517fff044d0 |
| 2026-12-05 23:46:06 | 2026-12-05 23:47:02 | `frontend-reviewer` | 1 | APROVADO | ac7de3f2dc9ad818a |
| 2026-12-05 23:59:56 | 2026-12-06 00:00:31 | `test-engineer` | 2 | APROVADO | af4a4eb847f69e575 |
| 2026-12-06 00:00:12 | 2026-12-06 00:00:34 | `revisor-geral` | 2 | APROVADO | ab17cf81435b9a77e |
