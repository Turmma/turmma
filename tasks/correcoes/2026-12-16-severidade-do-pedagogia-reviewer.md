# Correção — o portão nasce vermelho: a seção de severidade do `pedagogia-reviewer` difere da dos outros dois revisores sem veto

**Origem:** esteira/portão local de `spec/agentes--l1`: `tools/processo/harness/revisores.test.ts:336` (RF21, `conferirSeveridade` "sem veto"), vermelho desde `508a6725` (retro de `assistente-e-papel-na-discursiva`, item A7)
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- Os dois primeiros vieram no PEDIDO do Orquestrador. Os quatro últimos são os que `node tools/processo/portao-local.ts revisores` pediu para este diff (arquivos de `.claude/agents/` e de `tools/processo/`). A correção não toca dado de pessoa, banco nem IA: muda o lugar de um parágrafo de um revisor e um caso de teste. -->

## Sintoma

`npm run test:processo` e o portão da tarefa ficam vermelhos em
`RF21 › a severidade de hoje é igual nos seis com veto e nos três sem veto`:
`pedagogia-reviewer (sem veto): a seção de severidade difere da de llm-integrator`.

## Fora desta correção

Os arquivos da correção do lote retido, que ficam na árvore sem entrar na revisão nem no commit desta correção:
`TODO.md`, `docs/aia/ouro-retido/README.md`, `docs/aia/ouro-retido/RETIDOS.json` e
`tasks/correcoes/2026-12-16-nota-da-exposicao-do-lote-retido.md`.

## Causa

A retro de 16/12 (`508a6725`, A7) mandou acrescentar o parágrafo "A fronteira que a Tech Spec fechou" ao
`pedagogia-reviewer`, "depois de **AJUSTES NECESSÁRIOS só com ao menos um bloqueante**", ou seja, dentro da seção
`## Severidade e rodada nova`. A RF21 exige essa seção igual, letra por letra, nos três revisores sem veto
(`llm-integrator`, `pedagogia-reviewer`, `frontend-reviewer`), e a retro não rodou o teste. O parágrafo é só do
pedagogia (cita a lista de juízo da §8 e a 3.0 da F6f), e por isso não cabe no texto repetido.

Mesmo padrão: os outros oito arquivos de `.claude/agents/` que têm a seção de severidade são conferidos pelo mesmo
teste, e ele só caiu neste. A retro tem outros itens que tocam `.claude/agents/` (`arquiteto.md`): não tocam a seção
repetida, e o caso inteiro (`revisores.test.ts`) passa.

## Teste que reproduz

`tools/processo/harness/revisores.test.ts › a severidade de hoje é igual nos seis com veto e nos três sem veto…`
(já existia): vermelho antes, com a mensagem acima.

`tools/processo/harness/revisores.test.ts › a fronteira que a Tech Spec fechou é do pedagogia-reviewer, numa seção própria e fora da severidade (A7 da retro da F6f)`,
caso novo: vermelho antes (a seção própria não existia), verde depois. Prende o parágrafo da retro, para a correção não
resolver o portão perdendo o texto.

## Correção

- `.claude/agents/pedagogia-reviewer.md`: o parágrafo saiu da seção de severidade e virou a seção
  `## A fronteira que a Tech Spec fechou`, logo depois dela e antes de `## Formato da resposta`. O texto é o da retro,
  palavra por palavra; muda só o lugar. A severidade do pedagogia volta a ser igual à dos outros dois.
- `tools/processo/harness/revisores.test.ts`: o caso novo acima. Pela ordem da 1ª rodada, ele confere antes que a seção de
  severidade existe (a asserção negativa não passa com `?? ''`), que a seção própria vem depois da severidade e antes de
  `## Formato da resposta`, e prende as cinco frases do parágrafo da retro.

## Mutações

--faltando: 0 linhas (8 blocos, 0 motivos)

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › a fronteira que a Tech Spec fechou é do pedagogia-reviewer
falha: toEqual([...ordem].sort
-## A fronteira que a Tech Spec fechou
+## Outra seção
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › a fronteira que a Tech Spec fechou é do pedagogia-reviewer
falha: toContain('Bloqueante é a tarefa fazer diferente da spec')
-Bloqueante é a tarefa fazer diferente da spec. Na F6f, a 2.0 levou dois bloqueantes pela lista de juízo da §8, triados
+Na F6f, a 2.0 levou dois bloqueantes pela lista de juízo da §8, triados
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › a fronteira que a Tech Spec fechou é do pedagogia-reviewer
falha: not.toContain('fronteira que a Tech Spec')
-- **Rodada nova:** se o prompt traz o diff desde a sua rodada aprovada e as correções exigidas,
+- **Rodada nova:** (fronteira que a Tech Spec) se o prompt traz o diff desde a sua rodada aprovada e as correções exigidas,
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › a fronteira que a Tech Spec fechou é do pedagogia-reviewer
falha: not.toBeNull()
-## Severidade e rodada nova
+## Outra severidade
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › a fronteira que a Tech Spec fechou é do pedagogia-reviewer
falha: toEqual([...ordem].sort
-## Severidade e rodada nova
+## A fronteira que a Tech Spec fechou
+
+## Severidade e rodada nova
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › a fronteira que a Tech Spec fechou é do pedagogia-reviewer
falha: toContain('A falsa recusa que a spec já aceita vai em recomendação
-bloqueante na tarefa. A falsa recusa que a spec já aceita vai em recomendação, com o exemplo, para a medida das amostras.
+bloqueante na tarefa.
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › a fronteira que a Tech Spec fechou é do pedagogia-reviewer
falha: toContain('Na F6f, a 2.0 levou dois bloqueantes
-Bloqueante é a tarefa fazer diferente da spec. Na F6f, a 2.0 levou dois bloqueantes pela lista de juízo da §8, triados
+Bloqueante é a tarefa fazer diferente da spec. Na F6f, a 2.0 levou bloqueantes pela lista de juízo da §8, triados
```

```mutacao
arquivo: .claude/agents/pedagogia-reviewer.md
teste: tools/processo/harness/revisores.test.ts › a fronteira que a Tech Spec fechou é do pedagogia-reviewer
falha: toContain('Na 3.0 (r3), a exigência
-como mal-entendido. Na 3.0 (r3), a exigência de que "vale 120 pontos" passasse contradisse o `conformidade-reviewer` e foi
+como mal-entendido. Na 3.0 (r3), a exigência de que passasse contradisse o `conformidade-reviewer` e foi
```

## Recomendações sem aplicar

Da ordem da 1ª rodada:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | `tasks/prd-assistente-e-papel-na-discursiva/retro.md:370` ainda diz que a A7 entrou "depois de AJUSTES NECESSÁRIOS só com ao menos um bloqueante"; registrar o novo lugar | Não aplicar: a retro é registro fechado de outra funcionalidade e a correção não a toca. O novo lugar já está escrito na seção "Correção" deste documento e no caso de teste novo |
| conformidade-reviewer (1ª) | `.claude/agents/pedagogia-reviewer.md:19-20` (item 5, "Correção de discursiva") pede avaliar a justificativa de uma nota de discursiva da IA, o que contradiz a D55 e a regra 70, item 2a; trocar por critério sobre rubrica | Não aplicar aqui: trecho antigo fora do diff e muda o que o revisor audita. Correção própria, com o guardião de conformidade na linha. Registrar em `TODO.md` no commit à parte (o `TODO.md` está fora desta correção) |

Do registro da 2ª rodada:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (2ª) | `revisores.test.ts:368` e `:372`: da 1ª frase do parágrafo só "não é bloqueante na tarefa" está presa (o parêntese "(a lista fechada, o resto declarado, a resposta do Joaquim que ela cita)" pode sumir), e da última falta "e foi ao BLOQUEIO". Prender o resto, ou trocar "cinco frases" por "trechos de cada frase" na seção "Correção" | Não aplicar: aprovou, e na 2ª rodada só entra recomendação de quem reprovou. Os trechos presos são os que mudam como o revisor classifica o achado. Destino: nenhum, a menos que a retro peça o texto inteiro preso |
| test-engineer (2ª) | `revisores.test.ts:365`: a mensagem de falha da ordem mostra só os índices; mostrar o título junto | Não aplicar: só legibilidade da mensagem, e a asserção já traz a descrição em texto. Recusada |
| revisor-geral (2ª) | `revisores.test.ts:364` passa de 160 colunas; quebrar o `.map` | Não aplicar: o lint passou e `eslint.config.mjs` não define largura de linha. Recusada |
| revisor-geral (2ª) | A recomendação do `conformidade-reviewer` sobre o item 5 do `pedagogia-reviewer` (D55) ainda não está no `TODO.md` | Já tem destino da 1ª ordem (`TODO.md`, commit à parte, fora desta correção). O `TODO.md` está na lista "Fora desta correção" (tem a edição do lote retido), e por isso a entrada vai pelo Orquestrador, que a pede no relatório |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
| 2026-12-16 16:38:42 | 2026-12-16 16:38:49 | `tenancy-guardian` | 1 | APROVADO | a0599c6e9f0af7db4 |
| 2026-12-16 16:38:44 | 2026-12-16 16:38:56 | `privacy-guardian` | 1 | APROVADO | ab6fde18e9953f0da |
| 2026-12-16 16:38:47 | 2026-12-16 16:38:57 | `infra-guardian` | 1 | APROVADO | ad74d78752981b5d9 |
| 2026-12-16 16:38:40 | 2026-12-16 16:39:02 | `revisor-geral` | 1 | APROVADO | aefce76e056930be7 |
| 2026-12-16 16:38:46 | 2026-12-16 16:39:05 | `conformidade-reviewer` | 1 | APROVADO | a918045a1fad24d74 |
| 2026-12-16 16:38:38 | 2026-12-16 16:39:13 | `test-engineer` | 1 | APROVADO | a6fc4c1ce57de6b7c |
| 2026-12-16 18:44:30 | 2026-12-16 18:44:55 | `test-engineer` | 2 | APROVADO | a6ee37bd67c3fafef |
| 2026-12-16 18:44:37 | 2026-12-16 18:44:59 | `revisor-geral` | 2 | APROVADO | a9ecf63d50943e46e |
