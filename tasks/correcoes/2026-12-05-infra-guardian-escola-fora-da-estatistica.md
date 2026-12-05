# Correção — o `infra-guardian` aceita a medida de consulta com junção feita só com `analyze`, que não prova a escola recém-nascida

**Origem:** `TODO.md`, item (F6e, retro, M1), na seção "Da retrospectiva da F6e (atencao-na-turma, 05/12/2026)"; `tasks/prd-atencao-na-turma/retro.md`.
**Subagentes obrigatórios:** `revisor-geral`, `test-engineer`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- Os três primeiros vieram no PEDIDO do Orquestrador, com "e os que o portao-local.ts revisores pedir". Os três últimos são os que ele pediu pelo texto do diff (o item do `TODO.md` e a frase nova falam de escola, de importação e de aprovação). A correção não toca banco, dado de pessoa nem funcionalidade de IA: muda o texto de um revisor, a gravação dele e um comentário de teste. -->

## Sintoma

Na F6e, três consultas com junção passaram na revisão medidas com `analyze` e estouravam com a escola fora da estatística, que é o estado dela logo depois de nascer o lote (importação, convite, virada, aprovação): `paraReimportar` 1,3 s, `daVirada` 2,1 s e `AtencaoRepository.acertos` cerca de 900 ms, contra o prazo de 2 s. A lista "O que verificar" do `infra-guardian` (item 7) pede índice, paginação e `EXPLAIN` em caso de dúvida, e não essa medida.

## Fora desta correção

nada

## Causa

O item 7 de `.claude/agents/infra-guardian.md` não dizia em que estado da estatística a consulta se mede. Com `analyze` o planejador já conhece a escola; sem ele, estima poucas linhas e escolhe laço aninhado. A falha é da F6e (consultas de reimportação, de virada e de atenção na turma).

## Teste que reproduz

`tools/processo/harness/revisores.test.ts › os de hoje são os de antes, e a conferência compara oito textos` (RF21). A gravação `__fixtures__/revisores-antes/infra-guardian.verificar.md` foi regravada com o item novo **antes** de o agente mudar: o caso ficou vermelho com `infra-guardian: a lista "O que verificar" difere da gravada`, e ficou verde com a frase no agente.

`tools/processo/harness/revisores.test.ts › a lista do infra-guardian pede a medida com a escola fora da estatística (M1 da retro da F6e)`, criado pela ordem da 1ª rodada: lê só o agente, e por isso cai também se o agente e a gravação perderem a frase juntos. Os dois blocos dele em "Mutações" dão o vermelho.

## Correção

- `.claude/agents/infra-guardian.md`, "O que verificar", item 7: acrescentada ao fim a frase do `TODO.md`, com as palavras dele (a consulta com junção que roda logo depois de a escola ou o lote nascer tem medida com a escola fora da estatística, ou é escrita em leituras de uma tabela só; medida só com `analyze` não prova esse caso).
- `tools/processo/harness/__fixtures__/revisores-antes/infra-guardian.verificar.md`: regravada com o item novo, e nada mais.
- `tools/processo/harness/revisores.test.ts`: a exceção entrou no comentário do topo, ao lado da 4.0 de `nomes-de-mercado`, agora numa lista das regravações; e um caso novo prende a frase do M1 sem ler a gravação. Os casos que já existiam não mudaram.
- `TODO.md`: o item M1 marcado feito.

## Mutações

--faltando: 0 linhas (3 blocos, 0 motivos)

```mutacao
arquivo: .claude/agents/infra-guardian.md
teste: tools/processo/harness/revisores.test.ts › os de hoje são os de antes, e a conferência compara oito textos
falha: expect(falhas).toEqual([])
-   não dependem da estimativa do planejador. Medida só com `analyze` não prova esse caso.
+   não dependem da estimativa do planejador.
```

```mutacao
arquivo: .claude/agents/infra-guardian.md
teste: tools/processo/harness/revisores.test.ts › a lista do infra-guardian pede a medida com a escola fora da estatística
falha: toContain('medida com a escola fora da estatística')
-   medida com a escola fora da estatística, ou é escrita em leituras de uma tabela só, que
+   medida, ou é escrita em leituras de uma tabela só, que
```

```mutacao
arquivo: .claude/agents/infra-guardian.md
teste: tools/processo/harness/revisores.test.ts › a lista do infra-guardian pede a medida com a escola fora da estatística
falha: toContain('Medida só com `analyze` não prova esse caso')
-   não dependem da estimativa do planejador. Medida só com `analyze` não prova esse caso.
+   não dependem da estimativa do planejador.
```

## Recomendações sem aplicar

Da ordem da 1ª rodada:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | Escrever no item 7 que a medida é em escola sintética recém-criada, fora da estatística (e repetir na gravação e na exceção do comentário do teste) | Recusada: o item M1 do `TODO.md` manda acrescentar a frase com aquele texto, e o `revisor-geral` e o `test-engineer` a conferiram palavra por palavra; acrescentar muda o que um guardião com veto exige. O próprio revisor diz que não bloqueia, porque a regra 20, item 17, já vale para qualquer revisor |

Do registro da 2ª rodada:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | Escrever no item 7 que a medida é em escola sintética recém-criada, fora da estatística (e repetir na gravação e na exceção do comentário do teste) | Recusada: o item M1 do `TODO.md` manda acrescentar a frase com aquele texto; acrescentar muda o que um guardião com veto exige. O próprio revisor diz que não bloqueia, porque a regra 20, item 17, já vale para qualquer revisor |
| revisor-geral (2ª) | A linha 7 do comentário de `tools/processo/harness/revisores.test.ts` continua mais longa que as outras; quebrar em "abaixo." | A próxima tarefa ou correção que mexer em `tools/processo/harness/revisores.test.ts`: é só largura de comentário, e chegou de revisor que aprovou, depois da ordem única de recomendações |
| revisor-geral (2ª) | Nos dois blocos novos de "Mutações", o campo `teste:` trazer o nome completo do caso, com "(M1 da retro da F6e)" | Recusada: o trecho do nome já encontra o caso em `mutacoes.ts` (conferido pelo `revisor-geral` e pelo `test-engineer`), e não há outro caso de nome parecido |
| test-engineer (2ª) | O caso novo prova que a frase está na lista "O que verificar", mas não que está dentro do item 7 | Recusada: o próprio revisor dá o risco como baixo e não bloqueante; frase movida de item é pega pela comparação com a gravação (RF21) enquanto a gravação não mudar junto |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 18:12:07 | 2026-12-05 18:12:16 | `tenancy-guardian` | 1 | APROVADO | a8df3b19d25161ed0 |
| 2026-12-05 18:12:05 | 2026-12-05 18:12:19 | `infra-guardian` | 1 | APROVADO | ad809e407c6019502 |
| 2026-12-05 18:12:08 | 2026-12-05 18:12:20 | `privacy-guardian` | 1 | APROVADO | a3bec94930e238888 |
| 2026-12-05 18:12:02 | 2026-12-05 18:12:20 | `revisor-geral` | 1 | APROVADO | a022ecedf77c87f3c |
| 2026-12-05 18:12:10 | 2026-12-05 18:12:25 | `conformidade-reviewer` | 1 | APROVADO | a7559fde9ca4116e2 |
| 2026-12-05 18:12:04 | 2026-12-05 18:12:32 | `test-engineer` | 1 | APROVADO | a9b439214cece1574 |
| 2026-12-05 18:23:59 | 2026-12-05 18:24:18 | `revisor-geral` | 2 | APROVADO | abf2b9d6af3ae4443 |
| 2026-12-05 18:24:13 | 2026-12-05 18:24:36 | `test-engineer` | 2 | APROVADO | ae467931ecaa27eb2 |
