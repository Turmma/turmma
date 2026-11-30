# Correção — o e2e do painel no papel cai com `route.fetch: socket hang up` ao servir um asset

**Origem:** esteira run 46349831906 em `185b47d` (`gh run view 46349831906 --log-failed`): o job `e2e 11/12`, o caso `e2e/professor-painel-no-papel.spec.ts:254` ("a segunda pessoa na mesma aba, sem recarregar…"), projeto `celular`; 183 passaram e esse caiu.
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `frontend-reviewer`, `privacy-guardian`, `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- Os guardiões vieram no PEDIDO do Orquestrador. O `revisor-geral` também entra pelo passo 5 de `corrigir`: a correção altera mais de 5 arquivos fora de `tasks/`
     (quatro specs, o ajudante e a unidade dele) e cria um arquivo em `tools/ci/`. -->

## Sintoma

O caso cai em 10,7 s, antes de chegar na parte que o nome promete. O primeiro erro é do `beforeEach` da escola montada, na linha 42 do spec (`montarEscola`):

```
Error: route.fetch: socket hang up
  - → GET http://127.0.0.1:28090/assets/pecas-Menu-DI9KQELV.js   (referer: /professor/nova-conversa)
> 42 |   await page.route('**/assets/**', async (rota) => rota.fulfill({ response: await rota.fetch() }))
```

O segundo, `esperarNovaConversa` em `support/casca.ts:215` (`Bom dia, Professora.` não apareceu, `Test ended`), é só consequência: o asset do menu nunca chegou à página
da segunda professora. Nenhum dos outros 183 casos caiu, e o mesmo caso passou no projeto `chromebook`.

## Fora desta correção

Nada: a árvore estava limpa, sem tarefa em curso.

## Causa

**Falha da 12.0** (`7235d758`, o spec do painel; o que a 15.0 acrescentou não toca a linha). O spec serve os pedaços do aplicativo (`/assets/`) direto da API do navegador, sem a rede
do perfil, com `page.route('**/assets/**', rota => rota.fulfill({ response: await rota.fetch() }))`. O `route.fetch()` usa o cliente HTTP do Playwright, que **reaproveita conexões** (keep-alive)
para o servidor da web. Se o servidor fecha uma conexão ociosa no instante em que o cliente a escolhe para o pedido seguinte, o Node devolve `ECONNRESET`, escrito `socket hang up`. É uma corrida que depende do
tempo entre dois pedidos, e é por isso que cai uma vez em 184. O caso da "segunda pessoa" é o mais exposto: sai da sessão, entra outra e abre o menu de novo, e o `pecas-Menu` é pedido pela primeira vez, depois de um
intervalo em que a conexão da primeira pessoa ficou parada.

O `route.fetch` tem exatamente a opção para isso, `maxRetries` ("só o `ECONNRESET` é repetido", e o padrão é 0). O handler não a usava, e quando o `fetch` rejeita dentro de um `page.route`, o Playwright
dá o erro por não tratado e **derruba o caso inteiro**, sem tentar de novo. O mesmo handler, linha por linha, está em `professor-prova.spec.ts:44`, `aluno-prova.spec.ts:51` e
`professor-leitura-de-folhas.spec.ts:45`: os quatro têm a mesma janela aberta, e a correção os fecha juntos, num ajudante só.

## Teste que reproduz

`tools/ci/assets-diretos-no-e2e.test.ts` (unidade). Sobe um servidor HTTP de verdade que **derruba o socket do primeiro pedido** (o que o `socket hang up` da esteira é) e atende o seguinte, e entrega ao
ajudante `entregarOAsset` uma rota cujo `fetch` é o cliente real do Playwright (`request.newContext()`) apontado para ele. Dois casos:
- `o primeiro pedido derrubado pelo servidor não derruba o asset: o ajudante tenta de novo e entrega a resposta` (vermelho antes: `socket hang up`; verde depois);
- `o servidor que derruba sempre não é engolido: o erro sai, depois de um número limitado de tentativas` (o limite é `REPETICOES_DO_ASSET`, e o contador do servidor prova que são `1 + REPETICOES_DO_ASSET`).

Vermelho antes, pelo motivo da esteira: `socket hang up` no primeiro caso e `expected 1 to be 4` no segundo (o ajudante sem `maxRetries` pedia uma vez só). Verde depois. A unidade usa um servidor local e o
backoff do Playwright (100, 200 e 400 ms): rodada sozinha **dez vezes seguidas**, as dez passaram (2 testes cada). O e2e do painel, dos quatro specs alterados, roda no portão desta correção.

## Correção

Um ajudante novo, `e2e/support/assets-diretos.ts` (`entregarOAsset` e `servirOsAssetsDireto`), que faz o que as quatro linhas faziam, com `rota.fetch({ maxRetries: REPETICOES_DO_ASSET })`. Os quatro specs passam a chamar
`servirOsAssetsDireto(page)` no lugar da linha repetida. Nenhuma mudança em `apps/`, em `packages/` nem no que os casos esperam.

## Mutações

--faltando: 0 linhas (1 bloco, 0 motivos)

O ajudante é código de `e2e/support/`, fora de `apps/*/src` e `packages/*/src`: o RF17 não o exige, mas o bloco abaixo prova a única cláusula dele (o `maxRetries`). O caso que fica vermelho é o primeiro da unidade, que
repete o pedido derrubado; o segundo (o limite de tentativas) prova a constante e a recusa de engolir o erro.

```mutacao
arquivo: e2e/support/assets-diretos.ts
teste: tools/ci/assets-diretos-no-e2e.test.ts › o primeiro pedido derrubado pelo servidor
falha: expect(entregarOAsset(rota)).resolves.toBeUndefined()
-  await rota.fulfill({ response: await rota.fetch({ maxRetries: REPETICOES_DO_ASSET }) })
+  await rota.fulfill({ response: await rota.fetch() })
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| frontend-reviewer (1ª), test-engineer (1ª) | Uma guarda em `tools/ci/` que recuse `page.route('**/assets/**'` em `e2e/*.spec.ts` fora de `e2e/support/assets-diretos.ts`, para um spec novo não voltar ao handler sem `maxRetries` | `TODO.md`. É arquivo e teste novos, e muda o que o portão cobra: não cabe em poucas linhas nem em arquivo que a correção já toca. O Implementador acrescenta a linha ao `TODO.md` |
| frontend-reviewer (1ª) | Confirmar que o texto "como em `aluno-prova.spec.ts`" ainda aponta para o lugar certo | Conferido na árvore: `e2e/professor-prova.spec.ts:17` e `:44` citam `aluno-prova.spec.ts`, e o comentário sobre os `/assets/` continua em `montarCena`, logo acima da chamada nova. Nada a mudar |
| conformidade-reviewer (1ª) | Os dois arquivos de `tasks/correcoes/achados/` que a árvore mostra | Recusada: são escritos pelo hook `revisoes.ts` quando cada revisor termina, e não fazem parte da correção |
| infra-guardian (1ª) | Os outros `rota.fetch()` sem `maxRetries` (`professor-prova.spec.ts:221`, `professores-envio.spec.ts:397` e `:587`, `grade-e-calendario.spec.ts:205`, `pedido-do-titular.spec.ts:301`, `operacao-escolas.spec.ts:418`, `acesso-da-turma.spec.ts:1129`, `analista.spec.ts:282`, `estrutura.spec.ts:596`, `operacao-uso.spec.ts:404`) podem dar o mesmo `socket hang up` | Retro, como o próprio revisor registrou: são chamadas à API que podem mudar dados, repetir esconderia corrida da aplicação, e "medir antes de mexer". Fora do escopo desta correção, que é o handler de `/assets/` |
| test-engineer (2ª) | O caso feliz confere `servidor.pedidos()` com `2` fixo (`tools/ci/assets-diretos-no-e2e.test.ts:73`); "só vale um comentário curto se alguém um dia mudar `subir(1)`" | Recusada: o próprio revisor diz que o valor está certo e não depende da constante, e a linha logo acima da asserção já diz "Um pedido derrubado e o que foi repetido". |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 02:21:36 | 2026-11-30 02:21:47 | `frontend-reviewer` | 1 | APROVADO | accb8ed2d768de3cf |
| 2026-11-30 02:21:38 | 2026-11-30 02:21:51 | `privacy-guardian` | 1 | APROVADO | a330de001a4f11ae4 |
| 2026-11-30 02:21:39 | 2026-11-30 02:21:55 | `tenancy-guardian` | 1 | APROVADO | a27427a6555cb6f61 |
| 2026-11-30 02:21:41 | 2026-11-30 02:22:00 | `conformidade-reviewer` | 1 | APROVADO | a1ab3ffba50a4a436 |
| 2026-11-30 02:21:33 | 2026-11-30 02:22:05 | `revisor-geral` | 1 | APROVADO | a00ffe2730d531aae |
| 2026-11-30 02:21:43 | 2026-11-30 02:22:07 | `infra-guardian` | 1 | APROVADO | ac9a9e7013c3bd5d6 |
| 2026-11-30 02:21:31 | 2026-11-30 02:22:14 | `test-engineer` | 1 | APROVADO | a96a942b65f56f525 |
| 2026-11-30 02:47:37 | 2026-11-30 02:47:53 | `revisor-geral` | 2 | APROVADO | a15e39a17689b6909 |
| 2026-11-30 02:47:30 | 2026-11-30 02:47:59 | `test-engineer` | 2 | APROVADO | af239a0a6e86956f4 |
