# Correção — dois casos de e2e do gabarito passam de dois terços do prazo (`professor-gabarito:154` e `:219`)

**Origem:** censo do e2e da esteira, execução 47330162268 (`78ba347`): `e2e/professor-gabarito.spec.ts:154` (22,7 s de 30, celular) e `:219` (20,8 s de 30, celular).
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `infra-guardian`, `conformidade-reviewer`, `tenancy-guardian`, `privacy-guardian`
<!-- Os quatro primeiros vieram no PEDIDO do Orquestrador; `tenancy-guardian` e `privacy-guardian`, `portao-local.ts revisores` apontou pelo caminho: todo arquivo de `e2e/` pede os quatro guardiões (`tools/processo/guardioes-por-caminho.ts`). test-engineer é obrigatório em toda correção, marcado ou não. -->

## Sintoma

Dois casos de `e2e/professor-gabarito.spec.ts` estão acima de dois terços do prazo de 30 s no projeto `celular` da esteira. Nenhum falhou, mas a variação de um runner a outro já derrubou casos nessa faixa.

## Fora desta correção

Nada: o pedido veio sem arquivos da tarefa em curso.

## Causa

**Tempo, e o tempo é a primeira carga da tela sob a rede do perfil, não o assunto do caso.** Cronometrei os dois casos passo a passo no e2e isolado, antes de mexer (relatório com a duração de cada passo): o `goto` de `abrirJaEntrando` leva 2,6 a 3,1 s e a espera do botão da questão 2, em `noResumo`, mais 8,0 a 8,5 s. São 11 a 11,8 s dos 12,8 a 14,4 s de cada caso: a cascata de pedaços da área do professor baixando no Fast 3G e na rede móvel lenta. Nenhum caso do arquivo afirma quanto a tela leva para baixar.

A primeira carga de `/professor/aprovar` sob a rede do perfil continua coberta por `e2e/professor-aprovar.spec.ts`: ele entra pela tela e navega até lá sem `loadUnthrottled` (é a carga dentro da aplicação, não um `goto` frio no endereço).

É a mesma causa e a mesma receita das correções `2026-11-06-e2e-perto-do-prazo-da-f2` e `2026-11-22-e2e-operacao-perto-do-prazo` (`loadUnthrottled`, de `e2e/support/profiles.ts`). A falha vem da tarefa 10.0 de `correcao-e-atencao` (`2c89f69f`), que criou o spec.

## Teste que reproduz

Prazo de runner não é determinístico; a evidência é a medida, na mesma máquina, antes e depois, e a estabilidade com os 2 trabalhadores da esteira. `:154` e `:219` passaram a ser `:157` e `:222` (três linhas entraram em `noResumo`). Tempos em chromebook / celular:

| Caso | Antes (isolado, 6 trabalhadores) | Depois (6 trabalhadores) | Depois (`--repeat-each 10 --workers 2`) |
|---|---|---|---|
| `:154` → `:157` o fluxo inteiro: aprova, corrige o gabarito… | 14,4 / 14,5 s | 5,2 / 4,6 s | 3,8 a 3,9 / 3,8 a 4,0 s |
| `:219` → `:222` com mais alunos que mudaram… | 13,8 / 13,7 s | 5,1 / 3,6 s | 3,3 a 3,4 / 3,1 a 3,3 s |
| os outros quatro do arquivo (mesma `noResumo`) | 11,6 a 13,5 s | 2,1 a 4,0 s | 1,8 a 3,1 s |

Estabilidade: o spec inteiro, `--repeat-each 10 --workers 2`, nos dois projetos: **120 de 120 verdes**, o mais lento a 4,0 s. A esteira media 22,7 e 20,8 s onde a máquina media 14,5 e 13,7 s; o dobro do pior de agora com 6 trabalhadores (5,2 s) fica perto de 10 s dos 30.

## Correção

Só `e2e/professor-gabarito.spec.ts` muda; o produto não, e nenhuma asserção saiu, entrou nem mudou.

- `noResumo` faz a entrada pela API, o `goto` e a espera do botão da questão 2 **dentro do `loadUnthrottled`**: sem a rede do perfil, com a CPU do perfil. A rede volta ao fim dela, e tudo o que os casos fazem com a página aberta (cliques, o diálogo, a releitura do lote, o axe, o `irPara` à outra tela) continua sob o perfil.
- A mudança fica na função comum, e não em cada um dos dois casos: os seis passam por ela, e os outros quatro mediam 11,6 a 13,5 s pela mesma carga.
- Nenhum caso foi dividido: com a carga fora, o mais lento cabe com folga.
- `loadUnthrottled` entra no import de `./support/profiles.ts`.

## Mutações

`--faltando: 0 linhas (1 blocos, 0 motivos)`

Correção só de teste, sem linha nova de produção. O bloco prova que a espera que passou para dentro do `loadUnthrottled` continua viva e é dela que os casos partem: pedindo o botão de uma questão que o lote não tem, o caso cai. Tirar o `loadUnthrottled` não deixa teste vermelho (é prazo, não regra); a prova dele é a medida acima.

```mutacao
arquivo: e2e/professor-gabarito.spec.ts
teste: e2e/professor-gabarito.spec.ts › com mais alunos que mudaram do que a tela desenha de uma vez, a lista aberta traz todos, nada rola de lado e o axe passa
-    await expect(botaoDaQuestao(page, 2)).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
+    await expect(botaoDaQuestao(page, 3)).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian (1ª) | "Os outros specs da área do professor que medem entre 11 e 13 s pela mesma primeira carga, e que não estão na lista desta correção, podem receber o mesmo `loadUnthrottled` antes de chegarem à faixa de dois terços do prazo. Hoje eles só entram quando o censo os aponta, um a um." | `TODO.md`: são arquivos que esta correção não toca |
| revisor-geral (1ª) | "O documento cita os casos por número de linha (`:157` e `:222`). Esses números mudam a qualquer edição do arquivo. O bloco de mutação já usa o nome do caso, e as próximas medições podem fazer o mesmo." | Recusada nesta correção: o revisor dirige a sugestão às próximas medições; aqui os números ligam a medida aos casos que o censo apontou (`:154` e `:219`) |
| test-engineer (1ª) | "O bloco de mutação só prova que a espera dentro de `loadUnthrottled` continua sendo feita. O documento já diz isso. Fica o registro, para a retro, de que neste tipo de correção a medida antes e depois é a única prova." | Retro; sem mudança nesta correção, o documento já diz isso |
| conformidade-reviewer (1ª) | Observação para a retro: "o próprio arquivo da tarefa registra que tirar o `loadUnthrottled` não deixa nenhum teste vermelho, porque o problema é de prazo e não de regra. A prova dele é a medição de tempo, o que é aceitável numa correção só de teste." | Retro; o revisor não pede mudança |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 09:47:24 | 2026-12-04 09:47:35 | `infra-guardian` | 1 | APROVADO | ae61df95b5be62e91 |
| 2026-12-04 09:47:26 | 2026-12-04 09:47:35 | `tenancy-guardian` | 1 | APROVADO | adf395c1b22e816e4 |
| 2026-12-04 09:47:25 | 2026-12-04 09:47:39 | `conformidade-reviewer` | 1 | APROVADO | a7ad8c26cad5e8c9b |
| 2026-12-04 09:47:27 | 2026-12-04 09:47:40 | `privacy-guardian` | 1 | APROVADO | aaf6f50942e2e361c |
| 2026-12-04 09:47:23 | 2026-12-04 09:47:40 | `revisor-geral` | 1 | APROVADO | a659189276b61760a |
| 2026-12-04 09:47:22 | 2026-12-04 09:47:55 | `test-engineer` | 1 | APROVADO | a22d12685acc5d180 |
| 2026-12-04 09:56:13 | 2026-12-04 09:56:37 | `revisor-geral` | 2 | APROVADO | a95dbc1f93ecb6da6 |
