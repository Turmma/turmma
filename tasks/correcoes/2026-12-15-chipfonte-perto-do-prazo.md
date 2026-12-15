# Correção — o caso "o ChipFonte abre pelo teclado…" de `e2e/components-ai.spec.ts` leva 22 s de 30 s no runner

**Origem:** esteira run 49633082273 (censo do e2e): `e2e/components-ai.spec.ts:205` levou 22,0 s no `celular` e 20,4 s no `chromebook`, de 30 s.
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `frontend-reviewer`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- Os guardiões vieram no PEDIDO do Orquestrador: `infra-guardian` e `frontend-reviewer` (e o `test-engineer`, de toda correção).
     `tenancy-guardian`, `privacy-guardian` e `conformidade-reviewer` entram porque `portao-local.ts revisores` os traz como obrigatórios.
     Mudam `e2e/components-ai.spec.ts` e `e2e/support/checks.ts`: menos de 5 arquivos fora de `tasks/`, sem `.github/`, `tools/ci/` nem
     `tools/processo/`, então o `revisor-geral` não é obrigatório pelo passo 5 de `corrigir`. -->

## Sintoma

O caso abria a galeria, abria o cartão da fonte pelo teclado, conferia o trecho e a medida e, no fim, rodava o axe na **página
inteira** com o cartão aberto. Na máquina, isolado, ele leva 10,6 s (`chromebook`) e 11,3 s (`celular`) com seis trabalhadores, e
6,5 s e 6,7 s sozinho; no runner da esteira, 22,0 s e 20,4 s dos 30 s do caso. É o mesmo caminho dos outros dois casos da
galeria já divididos (execução 40880199949), e o próximo runner mais lento o derruba por tempo.

## Fora desta correção

Nada: a árvore estava limpa.

## Causa

Medida com cronômetro temporário no caso (removido), `chromebook`, sozinho, CPU ×4 do perfil:

| Etapa | Tempo acumulado |
|---|---|
| abrir a galeria | 0,9 s |
| abrir o cartão pelo teclado e conferir o trecho | 1,7 s |
| medir que cabe na janela | 1,9 s |
| `seriousViolations` (axe da página inteira, cartão aberto) | 6,5 s |

O axe sozinho é **4,3 s dos 6,5 s**, e é a página inteira da galeria (umas cinquenta peças) sob a CPU ×4. Dividir só o que vem
antes do axe não ajuda: o caso do axe continuaria com o mesmo peso. Limitar o resultado às violações
(`options({ resultTypes: ['violations'] })`) foi medido e não ganhou nada (4,3 s e 4,5 s). O custo do axe também não é fixo por
execução: por grupo de regras, `wcag2a` leva 2,4 s, `wcag2aa` 2,5 s, `wcag21aa` 0,7 s e `wcag22aa` 1,3 s, e o conjunto junto, 4,3 s.
Por isso a divisão que alivia é a **das regras entre os casos**, cada um com a página inteira e o cartão aberto.

Mesmo padrão no repositório (a página inteira da galeria auditada num caso que já faz outro trabalho): conferidos os 28 casos de
`components-ai.spec.ts` na mesma corrida isolada. Só os dois do axe por tema (`as peças da conversa, no tema …: sem violação grave`,
6,4 a 9,4 s com seis trabalhadores) rodam o axe, e ele já está **por seção** (`violacoesDasSecoes`), sem mais nada no caso, dividido
na execução 40880199949. O outro caso mais lento, a `CaixaPedido`, leva 7,2 s e 8,4 s e não tem axe. Nenhum outro chama
`seriousViolations` na galeria.

## Teste que reproduz

Não há vermelho determinístico: o defeito é de **tempo** e o runner oscila. A evidência que o substitui é a medida: o censo da
esteira (22,0 s e 20,4 s de 30 s, execução 49633082273), a medida local antes (10,6 s e 11,3 s com seis trabalhadores; 6,5 s e 6,7 s sozinho) e,
depois da correção, a medida de cada caso novo e a repetição do arquivo com os trabalhadores da esteira
(`--repeat-each 3 --workers 2`). Os números estão na seção "Correção".

## Correção

O caso virou quatro, sem tirar asserção:

- `o ChipFonte abre pelo teclado e mostra o trecho, que cabe na janela`: tudo o que o caso afirmava, menos o axe (a mesma sequência,
  a mesma ordem).
- `o ChipFonte aberto não tem violação grave do axe: <regras>`, três casos num laço: abrem a galeria e o cartão pelo teclado (e
  esperam o cartão visível, para o axe ver a página **como estava**) e rodam `seriousViolations` na página inteira, cada um com um
  terço das regras: `wcag2a`, `wcag2aa`, e `wcag21aa` com `wcag22aa`.
- `as regras do axe repartidas entre os casos do ChipFonte aberto somam as da esteira`: um caso à parte, sem abrir a galeria (4 ms),
  que confere que a união das três listas é `WCAG_TAGS` (tag nova na esteira sem caso aqui reprova, em vez de ficar sem auditoria).
  Era uma linha dentro de cada um dos três casos (ordem de correção, rodada 1, item 1); a falha aparece uma vez só.
- `e2e/support/checks.ts`: `seriousViolations(page, tags = WCAG_TAGS)`, com `tags` do tipo `readonly (typeof WCAG_TAGS)[number][]`
  (ordem de correção, rodada 1, item 2). O parâmetro é novo e opcional; os demais chamadores (trinta e poucos specs) continuam com
  todas as regras. Uma tag que a esteira não usa é erro do compilador: `'wcag22x'` em lugar de `'wcag22aa'` dá TS2345. A conta das
  barras presas por `sticky` é a mesma.

**Medida depois** (a máquina, `chromebook`; o `celular` anda junto, ±0,2 s):

| Caso | Antes | Depois (6 trabalhadores) | Depois (2 trabalhadores, 3 repetições) |
|---|---|---|---|
| o ChipFonte abre pelo teclado… (inteiro) | 10,6 s (celular 11,3 s); sozinho 6,5 s | | |
| …teclado e trecho, sem axe | | 2,8 s | 2,0 a 2,2 s |
| …axe `wcag2a` | | 5,8 s | 4,1 a 4,4 s |
| …axe `wcag2aa` | | 6,3 s | 4,6 a 4,9 s |
| …axe `wcag21aa` e `wcag22aa` | | 4,6 s | 3,2 a 3,5 s |

O mais lento dos quatro leva 6,3 s com a carga de seis trabalhadores, contra os 10,6 s do caso único: no runner, que leva perto do
dobro, uns 13 s dos 30 (eram 22,0 s). O arquivo inteiro: 34 casos verdes (6 trabalhadores) e 30 de 30 em
`--repeat-each 3 --workers 2` para os casos do ChipFonte.

**Prova de que cada terço audita o que lhe cabe.** Com uma violação de cada grupo injetada na página (temporariamente, removida: uma
`<img>` sem texto, um parágrafo `#ccc` sobre branco e dois botões de 10 px lado a lado), cada caso reprovou com a regra do seu grupo e
só com ela: `wcag2a` → `image-alt`, `wcag2aa` → `color-contrast`, `wcag21aa` e `wcag22aa` → `target-size`. E a conferência da união
reprova (`Expected − 1`, falta `"wcag22aa"`) quando se tira `wcag22aa` da lista do terceiro caso.

**Sem bloco de mutação:** a correção só mexe em `e2e/` (o `mutacoes.ts --faltando` sai vazio) e não há código de `apps/*/src` nem de
`packages/*/src`; a prova de que o caso reprova está no parágrafo acima.

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 18:03:48 | 2026-12-15 18:03:54 | `tenancy-guardian` | 1 | APROVADO | a158e3e259daa53c7 |
| 2026-12-15 18:03:46 | 2026-12-15 18:03:56 | `frontend-reviewer` | 1 | APROVADO | a0dc60dc66d729e5e |
| 2026-12-15 18:03:45 | 2026-12-15 18:03:56 | `infra-guardian` | 1 | APROVADO | a9357955520bc0ef6 |
| 2026-12-15 18:03:49 | 2026-12-15 18:04:03 | `privacy-guardian` | 1 | APROVADO | a10a10fa83d68833a |
| 2026-12-15 18:03:50 | 2026-12-15 18:04:06 | `conformidade-reviewer` | 1 | APROVADO | a66f58354f0b61f9d |
| 2026-12-15 18:03:44 | 2026-12-15 18:04:26 | `test-engineer` | 1 | APROVADO | aced0bed91670d343 |

## Recomendações sem aplicar

(Tabela da ordem `.processo/ordens/2026-12-15-chipfonte-perto-do-prazo-r1.md`, copiada como está.)

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | Nada automático guarda que o `tags` chega ao axe: se `checks.ts` voltasse a ignorar o parâmetro, os testes ficariam verdes e só mais lentos; sugere conferir as tags que o axe de fato rodou ou um teste de unidade do `seriousViolations` com `AxeBuilder` espionado | `TODO.md`. Não cabe em poucas linhas (precisa ler o retorno do `analyze()` ou espionar o `AxeBuilder`, e mexe em contrato de teste); a prova hoje é a injeção por grupo registrada na seção "Correção" |
| test-engineer (1ª), infra-guardian (1ª) | A abertura do cartão se repete quatro vezes (e nos casos do Esc e do toque); um ajudante `abrirOChipFontePeloTeclado(page)` em `e2e/support/gallery.ts` | `TODO.md`, ou a próxima tarefa que tocar `e2e/support/gallery.ts`. Mexe nos casos do Esc e do toque, que esta correção não altera |
| test-engineer (1ª) | A divisão troca um carregamento da galeria por quatro (3 a 5 s de CPU a mais por projeto); registrar na retro | Retro da F6f (D86), para o Orquestrador: custo de repartir o axe da página inteira, para não virar o padrão de todo caso lento |
| frontend-reviewer (1ª) | O parâmetro de `checks.ts:56` é opcional, e os outros chamadores não mudam de comportamento | Recusada: é constatação, não pede mudança |
| conformidade-reviewer (1ª) | Manter a conferência da união das tags se a divisão por regras aparecer em outro arquivo | Recusada: é cuidado para um arquivo futuro, não pede mudança nesta correção; o item 1 mantém a conferência |
| 2026-12-15 18:14:35 | 2026-12-15 18:15:08 | `test-engineer` | 2 | APROVADO | a91408d3f73ac81ae |

Da rodada 2 (`.processo/ordens/2026-12-15-chipfonte-perto-do-prazo-r2.md`), copiada como está; a linha foi aplicada no mesmo commit, sem rodada nova, como a Mesa disse:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (2ª) | `e2e/components-ai.spec.ts:25`, comentário de `REGRAS_DO_AXE_POR_CASO`: diz "A união é `WCAG_TAGS`, e cada caso confere isso", mas desde a rodada 1 quem confere é o caso à parte (linha 234); passar a dizer "e um caso à parte confere isso" | Revisor aprovou na 2ª rodada, então não entra em nova ordem (uma vez por documento). Mudança só em comentário caduca só o `revisor-geral`, que não é obrigatório nesta correção: o Implementador pode corrigir o comentário no mesmo commit, sem rodada nova |
