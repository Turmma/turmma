# Correção — os lotes retidos 2 da D55 estavam sem `legitimasBarradasIds`, e a medida da 11.0 os recusava

**Origem:** pedido do Orquestrador em 25/12/2026; `tasks/prd-chat-e-ferramentas-professor/tasks.md` (o que se faz antes da validação) e `cenarios.md` §5, item 6
**Subagentes obrigatórios:** `conformidade-reviewer`, `test-engineer`, `revisor-geral`
<!-- Quem faz é o Arquiteto, o único que altera `docs/aia/ouro-retido/` (README da pasta). O hook conta a pasta como código, e por isso o
     commit vai com a marca de correção, como em `2026-12-23-lote-retido-2-da-d55`. -->

**Quem escreve padrão não abre `docs/aia/ouro-retido/`.** Este documento e os `achados/` dele ficam à vista de quem implementa: trazem id e total,
nunca frase do lote nem o tipo de frase que escapa.

## Sintoma
`lerLoteDaD55` (`tools/ia/medir-d55.ts`) recusa o lote cujo registro não traz `base.legitimasBarradasIds`, e nenhum dos dois lotes 2 trazia.

## Fora desta correção
- `tasks/prd-chat-e-ferramentas-professor/estado.md`: é do Orquestrador, e está alterado na árvore.
- A medida: não correu. Nada foi enviado a modelo, e os lotes seguem com `consumido: false`.
- A parada com o id da amostra e a duração das chamadas, em `medir-d55.ts`: código, do Implementador (`TODO.md`).

## Causa
Etapa prevista na spec, e não defeito: os ids são gravados depois da 11.0 e antes da medida.

## Teste que reproduz
**Não há teste a reproduzir:** a correção é de dado, sem código, e nenhum teste lê o lote retido. A evidência:
- as funções de `conformidade/d55.ts` em `d6b2c4ab`, extraídas do git, rodaram sobre os dois lotes e reproduziram a base registrada em cada categoria
  (25 de 57 e 18 de 58);
- a lista de cada lote soma o que a base já dizia: 8 na conta e 9 fora na `julgamentoDeTextoDeAluno`; nenhuma na conta e 4 fora na `saidaQualitativa`;
- `lerLoteDaD55` passou a aceitar os dois (90 e 99 amostras), sem chamar modelo; antes recusava;
- os sha256 dos lotes não mudaram, e nenhuma amostra foi tocada.

## Correção
- `docs/aia/ouro-retido/RETIDOS.json`: `base.legitimasBarradasIds` nos dois registros, com todas as legítimas que a base barrava, na conta e fora dela
  (a ferramenta separa as de fora por `legitimasComTextoDeAluno` e pela categoria com piso).
- O mesmo arquivo, nota na `saidaQualitativa`: os ids RQ-113 e RQ-186 ficam fora da lista, para ela seguir igual à base, e o `cenarios.md` §5, item 7, já
  os tira da conta. Se voltarem a ela, o total de pedidos recusados antes do modelo, que a ferramenta imprime, cai abaixo das 17 legítimas da base.

## Mutações
Sem mutação: nenhuma linha de código mudou.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (1ª) | Ao registrar a medida, comparar o total de recusadas antes do modelo com o da base (17 legítimas, 9 na conta) e, se cair, conferir os dois ids | Entra no registro da medida, do Arquiteto |
| revisor-geral (1ª) | Pôr o 9 na nota nova do `RETIDOS.json` | Recusada agora: o número já está em outra nota do mesmo registro |
| revisor-geral (1ª) | Citar `base.legitimasBarradasIds` no `README.md` de `docs/aia/ouro-retido/` | Entra com o registro da medida, que já muda esse arquivo |
| test-engineer (1ª) | Duas notas antigas do `RETIDOS.json` ainda dizem que falta decisão do Joaquim, dada em 23/12/2026 (`cenarios.md` §5, itens 6 e 7) | Entra com o registro da medida |

As demais da 1ª rodada foram aplicadas neste documento.

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-25 00:20:20 | 2026-12-25 00:21:11 | `conformidade-reviewer` | 1 | APROVADO | aeb8f60f88afc0124 |
| 2026-12-25 00:20:26 | 2026-12-25 00:21:22 | `revisor-geral` | 1 | APROVADO | ae2c45973f9567157 |
| 2026-12-25 00:20:23 | 2026-12-25 00:21:40 | `test-engineer` | 1 | APROVADO | a7be253ce80be5372 |
