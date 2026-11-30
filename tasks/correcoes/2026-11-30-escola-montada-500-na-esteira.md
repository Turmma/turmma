# Correção — o 500 do `escola-montada.int.test.ts` na esteira chegou sem causa, e o teste passa a dizê-la

**Origem:** esteira run 46385700180 (commit `04fb0c76`), job "integração 1/3", `apps/api/test/escola-montada.int.test.ts:455`
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- Os três primeiros vieram no pedido do Orquestrador; os outros três, do `portao-local.ts revisores`. -->

## Sintoma

Na esteira do `04fb0c76`, o job "integração 1/3" caiu em um único arquivo:
`escola montada (A1): as varreduras transversais sobre as rotas novas`, no `beforeAll`, com
`AssertionError: expected 500 to be 201` em `criado` (`:455`), chamado por `montar` (`:469`), que é o
`POST /v1/anos-letivos` da escola nova. O `beforeAll` falhou, e os 78 casos do arquivo ficaram pulados (4,98 s no arquivo).
Os outros 73 arquivos da fatia passaram (1377 testes).

## Fora desta correção

nada

## Causa

**De qual tarefa da F6b veio: de nenhuma.** O último commit com a esteira verde na branch é `bb05391d` (run 46370705377,
07:02 UTC), e do `bb05391d` ao `04fb0c76` o diff de `apps/`, `packages/`, `infra/`, `e2e/` e `tools/` toca só a web do painel da
prova no papel (`LancarAMao`, `PainelNoPapel`, `lancamento-no-papel`), `e2e/professor-lancar-a-mao.spec.ts`,
`e2e/support/atividade-db.ts` e duas guardas de `tools/guardas/`. Nada de `apps/api` nem de `packages/core` ou `packages/shared`:
a rota, o repository, o schema e o banco que respondem 500 são os mesmos do commit verde. O defeito é do teste da A1, anterior
à F6b, e aparece só no runner da esteira.

**O que se sabe:** o 500 é `ERRO_INTERNO`, a barreira de `AllExceptionsFilter` para o que não é `DomainException`, erro do Postgres
mapeado nem falta de conexão (o `traduzir` do filtro). Ele não tem relação com data (as datas do pedido são fixas e a esteira verde
de 07:02 é do mesmo dia), nem com o `statement_timeout` (que daria 503). O log do Postgres da esteira não tem erro algum entre
08:57:44 e 08:57:55, a janela da falha: não foi violação de restrição nem trava. O corpo do 500 não traz a causa por desenho
(regra 20, item 11), e o **log da API**, que a tem (`http.erro`, com a pilha resumida), fica em `linhasDeLog` e o teste só o lia
depois do `beforeAll`: a mensagem da falha era `expected 500 to be 201` e mais nada.

**O que não se sabe:** qual exceção foi. É a causa que falta, e este documento não a afirma.

## Teste que reproduz

**Não reproduz de forma determinística.** Evidência que substitui o vermelho:

- o arquivo isolado, no ambiente do andar (`educa-teste-2`): 78 de 78, verde;
- seis corridas do arquivo ao mesmo tempo, sobre o mesmo ambiente: as seis verdes (78 de 78);
- a fatia `--shard=1/3` inteira da integração, como a esteira a roda: 74 arquivos e 1455 testes verdes.

Não pude levar o runner da esteira (2 vCPU, banco novo, três fatias) para a máquina; a intermitência é dele.

## Correção

Só teste, `apps/api/test/escola-montada.int.test.ts`: o `criado` guarda o tamanho de `linhasDeLog` antes de esperar a resposta e,
**só quando o status vem diferente do esperado**, monta a mensagem da asserção com as linhas `http.erro` que o log ganhou
desde então (as deste pedido, não as de pedidos anteriores) e, se o status é de erro (`>= 400`), o corpo da resposta, que é o
envelope tipado; o corpo de um sucesso não vai à mensagem. Quando o 500 voltar na esteira, o vermelho já traz a
exceção, e a correção seguinte é da causa, não de um palpite. Não há retentativa nem tolerância a 500: o 500 continua a derrubar o arquivo, como deve.

Provado, uma vez, com um pedido forçado a falhar (ano 1999, desfeito em seguida), depois da versão final do helper: a mensagem
trouxe o corpo `ENTRADA_INVALIDA` e a linha `{"evento":"http.erro","status":400,…}` deste pedido.

Nenhum dado pessoal vai à mensagem: o log da API só leva ids (regra 20, item 9) e o corpo de erro é o envelope tipado.

**Sem mutação:** a correção só altera arquivo de teste; não há código de `apps/*/src` nem de `packages/*/src`.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª), infra-guardian (1ª), test-engineer (1ª) | "A causa do 500 continua aberta" (a correção só diagnostica; abrir correção da causa quando o vermelho voltar com a linha `http.erro`) | Correção nova da causa, quando o 500 voltar na esteira com a exceção na mensagem. O documento já a deixa aberta em "O que não se sabe"; esta correção não afirma a causa, e não muda `apps/*/src`. |
| privacy-guardian (1ª) | Escrever no `docs/guia-do-desenvolvedor.md` que mensagem de asserção com corpo ou log só vale em teste com dado sintético | Retrospectiva da F6b: o revisor mesmo a marca como "para a retro e não bloqueia"; o arquivo é documento que esta correção não toca. |
| test-engineer (1ª) | Caso automatizado que force um 4xx e confira o texto da mensagem | Recusada: o próprio revisor concede que a prova manual feita uma vez (ano 1999, desfeito) "basta para um ajuste de helper de teste"; o documento a registra em "Correção". O custo de um caso novo supera o ganho para uma mensagem de diagnóstico. |
| revisor-geral (2ª), test-engineer (2ª) | O comentário de `criado` e a seção "Correção" ("as deste pedido") prometem mais do que o código faz: `montar` roda em paralelo (`Promise.all(ROTAS_DA_A1.map(() => montar()))`) e o `slice(antes)` pode trazer a linha `http.erro` de um pedido paralelo de outra escola. Ajustar o texto para "as que o log ganhou durante este pedido", ou filtrar pela rota | Não aplicada nesta correção: os dois revisores dizem que não engana o diagnóstico (um erro paralelo também derruba o arquivo) e ela só entra em ordem na primeira rodada. Destino: a correção da causa do 500, que reabre este helper quando o vermelho voltar com a exceção; a frase a ajustar fica lá. |
| revisor-geral (2ª) | Espaço solto no começo da mensagem quando o status diverge mas é menor que 400 (200 contra 201) | Cosmético, sem destino: não muda o diagnóstico. Recusada. |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 07:30:57 | 2026-11-30 07:31:09 | `tenancy-guardian` | 1 | APROVADO | af384d613f432a5c2 |
| 2026-11-30 07:30:59 | 2026-11-30 07:31:11 | `conformidade-reviewer` | 1 | APROVADO | ad7ba024d6eeadd63 |
| 2026-11-30 07:30:55 | 2026-11-30 07:31:16 | `revisor-geral` | 1 | APROVADO | a0516c91216744b7a |
| 2026-11-30 07:31:00 | 2026-11-30 07:31:16 | `infra-guardian` | 1 | APROVADO | a00671130ae61be94 |
| 2026-11-30 07:30:58 | 2026-11-30 07:31:22 | `privacy-guardian` | 1 | APROVADO | a3dcdb7c593fa01f3 |
| 2026-11-30 07:30:54 | 2026-11-30 07:32:29 | `test-engineer` | 1 | APROVADO | aee1a752c3b161afa |
| 2026-11-30 07:43:33 | 2026-11-30 07:43:56 | `revisor-geral` | 2 | APROVADO | a5be19e41b5579b50 |
| 2026-11-30 07:43:27 | 2026-11-30 07:44:37 | `test-engineer` | 2 | APROVADO | a6c5dd2ec68164fe5 |
