# Correção — o prazo que a trava da primeira carga espera sai do teto do caso, e `troca-de-escola.spec.ts:343` deixa de cair por tempo

**Origem:** esteira run `49615435982` (job `e2e 7/13`), no commit `d3b3ba39` da `spec/assistente-e-papel-na-discursiva`; a `49600761590` passou.
**Subagentes obrigatórios:** `infra-guardian`, `tenancy-guardian`, `test-engineer`, `revisor-geral`, `privacy-guardian`, `conformidade-reviewer`
<!-- Os guardiões vieram no PEDIDO do Orquestrador. `revisor-geral` também por pedido: a correção altera o ajudante `e2e/support/profiles.ts`
     de que todo spec de tela depende. -->

## Sintoma

`e2e/troca-de-escola.spec.ts:343` ("resposta atrasada: a lista de A que chega depois da troca não aparece em B"), projeto `chromebook`,
caiu em `e2e/support/casca.ts:213` (`esperarNovaConversa`): esperava `/professor/nova-conversa`, o endereço era `/professor/turmas`, e o
caso terminou em `Test timeout of 30000ms exceeded` (30,1 s). A esteira anotou antes dele
`e2e/troca-de-escola.spec.ts:343 (chromebook) /entrar: sem load em 15000 ms; uma nova tentativa`.

## Fora desta correção

Nada: a árvore estava limpa.

## Causa

**Tempo, e não o destino do login.** O `page.goto('/entrar')` do `entrarEmA` não teve o `load` em 15 s (a trava da primeira carga, que
`gotoComNovaTentativa` conhece e tolera: casca 17/10, areas 26/10, incidentes 08/11), e o ajudante repetiu como foi desenhado. Só que a
primeira tentativa **gasta o prazo inteiro do caso** (15 s dos 30 s), e o caso trabalha uns 15 s sozinho: na `49600761590` ele levou 14,9 s,
e os sete irmãos dele no arquivo levaram de 13,8 s a 17,3 s. Com os 15 s da trava, o que faltava para a troca de escola e para a
`esperarNovaConversa` já não cabia: o `toHaveURL` tinha 20 s, o teste tinha 15, e o teto do teste cortou a espera (`Call log: 5 × locator
resolved … unexpected value ".../professor/turmas"`). A tela de Turmas, a de antes da troca, é onde o caso estava quando o tempo acabou.

Não há sinal de erro da aplicação: o log não traz troca recusada nem outra falha, o caso passou na execução anterior (`49600761590`), e a asserção que falhou é a de espera, e não a da regra (a lista de A não aparece em B; ela nem chegou a ser conferida).

O padrão está em **todo caso de e2e**, e não neste: a trava soma o prazo dela (15 s na navegação, 20 s na tela de coordenação) ao tempo do
caso sem somá-lo ao teto. Na `49615435982`, 41 casos passaram de 12 s sem `test.slow()` nem `test.setTimeout()`, entre eles `titulo-da-tela.spec.ts:138`
(19,5 s), `tokens.spec.ts:215` (18,6 s), `aluno-atividade.spec.ts:456` (18,5 s), `troca-de-escola.spec.ts:211` (17,3 s) e
`aluno-contestacao.spec.ts:185` (15,7 s), e qualquer um deles cai do mesmo jeito se a trava o pegar. Pôr `test.slow()` neste caso só
empurraria a mesma queda para o próximo, e esconderia o tempo que cada caso gasta de fato.

## Teste que reproduz

`e2e/guardas.spec.ts` ›
- `o goto que não termina no prazo é refeito, termina, anota só o caminho e avisa a esteira` (`guardas.spec.ts:167`, a trava do `goto`), com a asserção nova
  `expect(testInfo.timeout).toBe(tetoAntes + PRAZO_ENCURTADO_MS)`;
- `o Painel preso em Carregando… é recarregado, abre, anota e avisa a esteira` (`guardas.spec.ts:315`, a trava da tela, `esperarATela`), com
  `expect(testInfo.timeout).toBe(tetoAntes + PRAZO_DA_TELA_ENCURTADO_MS)`;
- `a segunda tentativa é uma só e não tem prazo próprio…` (`guardas.spec.ts:201`), que roda com `testInfo.setTimeout(0)` (sem teto, como em `--debug`)
  e confere `expect(testInfo.timeout).toBe(0)` depois da trava (rodada 1, item 1 da ordem); no fim do caso o teto original volta (`finally`), porque
  o portão de duração mede o caso contra o teto com que ele termina, e 0 daria o limite de 0 s (o primeiro portão da rodada 2 caiu por isso). Vermelho sem o `if (testInfo.timeout > 0)`: o caso cai com
  `Test timeout of 1500ms exceeded` nos dois projetos (a trava deu um teto de 1,5 s a um caso que não tinha); verde com ele.

Vermelho antes da correção (o teto continuava o do começo do caso: `Expected: 31500 / Received: 30000` na do `goto` e `31000 / 30000` na da tela, nos
dois projetos); verde depois (26 passados no `guardas.spec.ts`). **Estabilidade:** o caso da esteira (`troca-de-escola.spec.ts:343`) e os dois guardas,
rodados sozinhos dez vezes seguidas por projeto (`--repeat-each=10 --workers=1`): 60 de 60 passaram, o caso da esteira em perto de 17 s. O teste não espera 15 s: o prazo da trava é o encurtado
que o guarda já usa (1,5 s), e o teto medido é o `testInfo.timeout` do próprio caso.

## Correção

`e2e/support/profiles.ts`: `TravaDoCaso.registrar` ganha o segundo argumento `perdidoMs`, e a fixture `travaDoCaso` faz
`if (testInfo.timeout > 0) testInfo.setTimeout(testInfo.timeout + perdidoMs)` antes de anotar (caso sem teto, `timeout` 0, continua sem teto). As duas chamadas passam o prazo que a primeira tentativa esperou
(`prazoDaNavegacaoMs` no `goto`, `trava.prazoMs` na tela). A soma é só do que a trava gastou, e só quando ela dispara: o caso que não trava
mantém o teto de 30 s, e o do portão (metade do prazo do caso tocado, `tools/ci/duracao-do-e2e.ts`) mede o mesmo de antes. Nenhuma
asserção foi tirada nem relaxada, e nenhum caso ganhou `test.slow()`.

Conferidos pelo mesmo padrão: os dois ajudantes que repetem uma espera (`gotoComNovaTentativa` e `esperarATela`) são os únicos que gastam um prazo
inteiro antes de repetir; os dois passam agora pela soma.

## Sem mutação

**Sem mutação:** correção só de ajudante de teste (`e2e/support/profiles.ts`) e do guarda dele; não toca `apps/*/src` nem `packages/*/src`,
e não acrescenta cláusula de produção (o `if (testInfo.timeout > 0)` é de ajudante de teste e tem o caso do `timeout` 0 acima). A prova de que o guarda
pega a regra é o vermelho acima, com o `setTimeout` fora.

## Recomendações sem aplicar

Rodada 1 (`.processo/ordens/2026-12-15-troca-de-escola-resposta-atrasada-r1.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | "O guarda confere o número, não o efeito": caso com `test.setTimeout(3_000)`, trava de 1,5 s e 2 s de trabalho, que só passa com a soma | Recusada. O guarda já fica vermelho sem a soma (`31500` contra `30000` no `goto`, `31000` contra `30000` na tela), com o motivo certo, e o próprio revisor aprovou a prova; o efeito é do Playwright, que honra `setTimeout` no meio do caso |
| test-engineer (1ª), privacy-guardian (1ª) | Caso com trava no `goto` e outra na tela no mesmo caso, para provar que as duas somas se acumulam; e conferir se vários travamentos no mesmo caso escondem um caso lento | `TODO.md`, uma linha. Cada trava repete uma vez e soma uma vez (lido por quatro revisores), e o aviso da esteira continua à vista; o teste de acúmulo pede dois travamentos no mesmo caso e é tarefa futura que toque `e2e/guardas.spec.ts` |
| conformidade-reviewer (1ª) | Conferir se o portão de duração (`tools/ci/duracao-do-e2e.ts`) passa a ignorar um caso que trave sempre | Recusada, já conferida: infra-guardian, revisor-geral e test-engineer leram `tools/ci/duracao-do-e2e.ts:452-455` e confirmaram que o prazo medido é limitado a `max(30 s, declarado no HEAD)`; o tempo perdido na trava continua contando na duração |

Rodada 2 (`.processo/ordens/2026-12-15-troca-de-escola-resposta-atrasada-r2.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (2ª), revisor-geral (2ª) | Com `testInfo.setTimeout(0)`, o caso `e2e/guardas.spec.ts:201` não tem limite: se uma regressão em `gotoComNovaTentativa` deixar a segunda navegação presa, o caso fica parado até o `timeout-minutes` do job (45 min), em vez de cair em segundos. Saídas dadas: relógio local com `Promise.race` (ex.: 10 s) ou um caso curto próprio para o `timeout` 0 | `TODO.md`, uma linha (somada à das duas travas no mesmo caso, que já toca `e2e/guardas.spec.ts`). Não reprovaram: o cenário de hoje solta a segunda navegação aos 2,5 s, e o desenho muda o guarda em um arquivo que a próxima tarefa de `guardas.spec.ts` revê |
| test-engineer (2ª), revisor-geral (2ª) | O caso `:201` prova duas regras (a segunda tentativa não tem prazo próprio; caso sem teto continua sem teto): separar em dois casos ou citar a segunda no nome | `TODO.md`, na mesma linha; mexer no nome do caso caduca os dois e não muda comportamento |
| revisor-geral (2ª) | O motivo de processo ("o primeiro portão da rodada 2 caiu por isso") fica só no documento, não no comentário do teste | Nada a fazer: o revisor mesmo disse "manter assim" |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 17:15:59 | 2026-12-15 17:16:09 | `tenancy-guardian` | 1 | APROVADO | ad104b42fd23c24ce |
| 2026-12-15 17:16:03 | 2026-12-15 17:16:20 | `conformidade-reviewer` | 1 | APROVADO | abba5fe45a53d5dc8 |
| 2026-12-15 17:16:02 | 2026-12-15 17:16:21 | `privacy-guardian` | 1 | APROVADO | ac4a138788ea6cfb5 |
| 2026-12-15 17:15:58 | 2026-12-15 17:16:26 | `infra-guardian` | 1 | APROVADO | a18bda137e4ead284 |
| 2026-12-15 17:16:01 | 2026-12-15 17:16:38 | `revisor-geral` | 1 | APROVADO | a56d36fb4e4b8e3da |
| 2026-12-15 17:16:00 | 2026-12-15 17:17:01 | `test-engineer` | 1 | APROVADO | aa4ab533eb8f00e70 |
| 2026-12-15 17:38:28 | 2026-12-15 17:38:52 | `revisor-geral` | 2 | APROVADO | aa94969221d46fcaa |
| 2026-12-15 17:38:20 | 2026-12-15 17:39:21 | `test-engineer` | 2 | APROVADO | a7c8182bb3355ce9c |
