# Correção — o caso da turma que o sino não leu cai intermitente sob carga: a lista "truncada" dele era uma leitura que falhava e era repetida 1 s depois

**Origem:** teste intermitente no portão: `apps/web/src/areas/professor/turmas/Turmas.test.tsx:488` (`a turma que o sino não leu diz "Não lida", nunca "Em dia"…`), com o `waitFor` estourando em "Lendo o que espera…".
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- Os dois primeiros vieram no PEDIDO do Orquestrador. Os quatro guardiões acrescentados pelo caminho que `portao-local.ts revisores` pede
     (`Turmas.test.tsx` está em `apps/`, RF15). -->

## Sintoma

Sob carga, no portão, a segunda metade do caso falha:

```
Expected: "Não lida"
Received: "1º A · MatemáticaConfirmado por vocêLendo o que espera…Abrir a turma 1º A"
```

## Fora desta correção

Arquivos da tarefa em curso (5.0 de `atencao-na-turma`), que ficam na árvore:

- `TODO.md`
- `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts`
- `apps/api/src/atividade/atencao/atencao.controller.ts`
- `apps/api/src/atividade/atencao/atencao.int.test.ts`
- `apps/api/src/atividade/atencao/atencao.repository.ts`
- `apps/api/src/atividade/atencao/atencao.service.ts`
- `apps/api/src/atividade/atencao/ficha.int.test.ts`
- `apps/api/src/atividade/atencao/ficha.service.ts`
- `apps/api/src/atividade/atividade.module.ts`
- `apps/api/test/escola-assistente.fixture.ts`
- `apps/api/test/input-boundary-late-modules.int.test.ts`
- `packages/core/src/atividade/atencao.ts`
- `packages/core/src/index.ts`
- `tasks/prd-atencao-na-turma/5_task.md`
- `tasks/prd-atencao-na-turma/achados/5_task.md`
- `tasks/prd-atencao-na-turma/achados/indice.md`
- `tasks/prd-atencao-na-turma/cenarios.md`
- `tasks/prd-atencao-na-turma/techspec.md`

## Causa

Duas, e a primeira é a que fazia o caso cair. As duas são do teste; a tela está certa. O caso veio das telas do professor (9.0), não da 5.0.

1. **O dado do teste estava fora do contrato.** A segunda metade mandava a lista de entregas "truncada" com `proxima: 'mais'`, e o contrato (`pageSchema`) exige `proxima` em UUID. A leitura **falhava** (`ApiError(ERRO_INTERNO)`), e o cliente repete essa falha uma vez, `RETRY_DELAY_MS` (1 s) depois (`shouldRetry`). O cartão ficava em "Lendo o que espera…" por 1 s, que é o prazo do padrão do `waitFor`: o caso passava só pela folga de milissegundos entre a primeira falha e o registro da espera, e a carga comia a folga. Além disso, o "Não lida" que ele via era o da **falha**, e não o da lista truncada que o título promete: o caminho truncado não tinha prova neste caso. Medido: a segunda metade levava 3,4 s com a resposta atrasada em 1,2 s (1,2 + 1 + 1,2), e as entregas eram pedidas duas vezes.
2. **As esperas do selo do sino dependiam do relógio.** Eram o `waitFor` de 1 s do padrão (5 s num caso), sobre uma fila que lê uma turma por vez e redesenha a cada resposta. Numa máquina carregada o 1 s não cobre, mesmo sem a repetição.

## Teste que reproduz

`apps/web/src/areas/professor/turmas/Turmas.test.tsx › a turma que o sino não leu diz "Não lida", nunca "Em dia": a leitura dos pedidos falhou, ou as entregas vieram truncadas`.

A carga do portão não se reproduz de forma determinística, mas o que ela produz se reproduz: a resposta das entregas da segunda metade passa a chegar 1,2 s depois (`demorada`), além do 1 s do padrão do `waitFor`. Com as esperas como estavam, **vermelho** com o sintoma exato do portão (`Received: "…Lendo o que espera…"`). A causa 1 tem a sua asserção: uma leitura só das entregas; com o `'mais'` de volta, **vermelho** (`expected [ '/v1/entregas', '/v1/entregas' ] to have a length of 1 but got 2`).

## Correção

Só teste muda; o produto não. Tudo em `Turmas.test.tsx`:

- o `proxima` da lista truncada passa a ser um UUID (`id(999)`), e o caso confere que as entregas foram lidas **uma** vez: veio truncada, não falhou;
- `cartaoDizendo(turma, texto)` espera o cartão com o prazo de um travamento (`PRAZO_DE_TRAVAMENTO_MS`, 30 s), e não o da velocidade da máquina. Toda espera do selo do sino no arquivo passa por ele: os sete casos de "o que espera em cada turma", que esperavam do mesmo jeito, e o de "um cartão por turma e disciplina", que agora lê o cartão depois da espera (1ª rodada). A espera termina quando o texto aparece;
- a espera do estado de erro, que atravessa a repetição de 1 s, passa dos 5 s para o mesmo `PRAZO_DE_TRAVAMENTO_MS` (1ª rodada);
- o prazo do caso acompanha o da espera (`2 × PRAZO_DE_TRAVAMENTO_MS`, no `describe` do bloco e nos dois casos avulsos): com os 5 s do padrão, o relógio do caso cortaria a espera;
- **o que se perde com o prazo maior:** uma quebra de verdade no selo ou no estado de erro leva agora até 30 s por caso para ficar vermelha, em vez de 1 s (ou 5 s): é o que explica um portão demorado. E é um desvio do padrão da unidade: `tools/ci/unidade-sob-carga.test.ts` reserva os 30 s a quem sobe processo ou build e deixa o resto nos 5 s do Vitest, para a unidade lenta de verdade aparecer. Com espera de 30 s e caso de 60 s, este arquivo deixa de acusar uma lentidão nova da fila do sino (uma repetição a mais, uma leitura serializada a mais); só a repetição das entregas truncadas tem asserção própria;
- a resposta atrasada (`demorada`) **fica** no caso, como prova de que ele não depende de a resposta chegar dentro do 1 s. Custa 1,2 s de unidade.

Nenhuma asserção sai nem enfraquece.

## Estabilidade

- o caso sozinho, dez vezes seguidas, depois das esperas novas: **10 de 10 verdes**; depois do cursor corrigido, o estado final, mais dez seguidas: **10 de 10 verdes**;
- o arquivo inteiro: 27 de 27 verdes; o caso caiu de 3,4 s para 1,2 s (o atraso), sem a repetição;
- depois da ordem da 1ª rodada, os três casos tocados (estado de erro, um cartão por turma e disciplina, a turma que o sino não leu) juntos, dez vezes seguidas: **10 de 10 verdes**.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

Nenhuma linha de produção no diff desta correção. O `--faltando` rodado nesta árvore lista 40 linhas, todas de arquivos da 5.0 ("Fora desta correção").

O diff é só teste. Quatro blocos: o produto, que agora o caso alcança (o caminho truncado), e as três cláusulas da correção. O prazo do caso (`2 × PRAZO_DE_TRAVAMENTO_MS`) não tem mutação determinística: só aparece com a máquina tão lenta que o caso passe de 5 s. No estado de erro, o vermelho sem o prazo é determinístico: a repetição sai 1 s depois da primeira falha, que já vem depois de a espera de 1 s do padrão começar.

```mutacao
arquivo: apps/web/src/areas/professor/inicio/fila-do-professor.ts
teste: apps/web/src/areas/professor/turmas/Turmas.test.tsx › a turma que o sino não leu
-  const dasEntregas: LeituraDaTurma = entregas.estado === 'carregando' ? 'lendo' : entregas.estado === 'lida' && entregas.completa ? 'lida' : 'nao-lida'
+  const dasEntregas: LeituraDaTurma = entregas.estado === 'carregando' ? 'lendo' : entregas.estado === 'lida' ? 'lida' : 'nao-lida'
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/Turmas.test.tsx
teste: apps/web/src/areas/professor/turmas/Turmas.test.tsx › a turma que o sino não leu
-    instalar(outra, { entregas: demorada(ok([], { proxima: id(999) })), vinculos: ok([vinculo(1, TURMA_A, MATEMATICA, 'confirmado')]), pedidos: { [TURMA_A.id]: ok([]) } })
+    instalar(outra, { entregas: demorada(ok([], { proxima: 'mais' })), vinculos: ok([vinculo(1, TURMA_A, MATEMATICA, 'confirmado')]), pedidos: { [TURMA_A.id]: ok([]) } })
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/Turmas.test.tsx
teste: apps/web/src/areas/professor/turmas/Turmas.test.tsx › a turma que o sino não leu
-const cartaoDizendo = (turma: string, texto: string) => waitFor(() => expect(cartaoDe(turma).textContent).toContain(texto), { timeout: PRAZO_DE_TRAVAMENTO_MS })
+const cartaoDizendo = (turma: string, texto: string) => waitFor(() => expect(cartaoDe(turma).textContent).toContain(texto))
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/Turmas.test.tsx
teste: apps/web/src/areas/professor/turmas/Turmas.test.tsx › erro: a mensagem do catálogo
-    expect(await screen.findByRole('alert', {}, { timeout: PRAZO_DE_TRAVAMENTO_MS })).toBeTruthy()
+    expect(await screen.findByRole('alert')).toBeTruthy()
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | `demorada` acrescenta 1,2 s de relógio real; temporizadores falsos dariam a mesma prova | Recusada: é escolha declarada no documento, a resposta atrasada fica como prova de que o caso não depende de chegar dentro do 1 s; o custo é 1,2 s de unidade |
| revisor-geral (1ª) | Dois blocos de mutação são sobre o próprio arquivo de teste; a retro decidir se contam no RF17 | Recusada nesta correção: não pede mudança aqui, é pauta para a retro, e fica registrada nos achados |
| infra-guardian (1ª) | Prazo intermediário (perto de 10 s) ou asserção que conte as leituras nos outros casos do selo | Recusada: os 30 s são o prazo de travamento que a correção declara, e o test-engineer julgou a troca aceitável; o custo fica escrito na seção "Correção" |
| revisor-geral (2ª) | O vermelho da mutação do estado de erro é descrito como "determinístico", mas a margem é curta; descrever assim ou dar prova mais forte (a resposta de erro atrasada com `demorada`) | Recusada: o test-engineer conferiu na 2ª rodada que a repetição de 1 s só é agendada depois de a primeira leitura falhar, isto é, depois de a espera de 1 s do padrão começar, e o vermelho é de caso que rodou; o portão informado pelo Implementador teve as 4 mutações vermelhas |
| test-engineer (2ª) | A retro avaliar se compensa contar as leituras nos outros casos do selo | Recusada nesta correção: o custo do prazo maior já está escrito no documento; é pauta da retro e fica registrada nos achados |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 01:22:35 | 2026-12-05 01:22:44 | `tenancy-guardian` | 1 | APROVADO | ab0d3743cad527751 |
| 2026-12-05 01:22:37 | 2026-12-05 01:22:50 | `privacy-guardian` | 1 | APROVADO | a453dfed8edbed56a |
| 2026-12-05 01:22:38 | 2026-12-05 01:22:58 | `conformidade-reviewer` | 1 | APROVADO | ad04083b73aba36b9 |
| 2026-12-05 01:22:34 | 2026-12-05 01:23:02 | `revisor-geral` | 1 | APROVADO | aa2b63e2c77e92ffe |
| 2026-12-05 01:22:40 | 2026-12-05 01:23:11 | `infra-guardian` | 1 | APROVADO | a1fd72a69c795ecfc |
| 2026-12-05 01:22:33 | 2026-12-05 01:23:43 | `test-engineer` | 1 | APROVADO | a9e57d73665191a85 |
| 2026-12-05 01:32:58 | 2026-12-05 01:33:19 | `revisor-geral` | 2 | APROVADO | a6cec918e6756b5f8 |
| 2026-12-05 01:32:56 | 2026-12-05 01:33:27 | `test-engineer` | 2 | APROVADO | a8b44a9020a4ce1ea |
