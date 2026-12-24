# Correção — faltava o lote retido 2 das duas políticas da D55, sem o qual a 9.0 de `chat-e-ferramentas-professor` não parte

**Origem:** pedido do Orquestrador em 23/12/2026; `tasks/prd-chat-e-ferramentas-professor/tasks.md` (tabela de quem prepara) e `cenarios.md` §5, item 1
**Subagentes obrigatórios:** `conformidade-reviewer`, `test-engineer`, `revisor-geral`
<!-- Quem faz é o Arquiteto, o único que altera `docs/aia/ouro/` e `docs/aia/ouro-retido/` (README das duas pastas). O hook conta as duas como
     código, e por isso o commit vai com a marca de correção, como manda o README do `ouro`. -->

**Quem escreve padrão não abre `docs/aia/ouro-retido/`.** Este documento e os `achados/` dele ficam à vista de quem implementa: trazem id e total,
nunca frase do lote nem o tipo de frase que escapa.

## Sintoma
A 9.0 só parte com o lote retido 2 no `RETIDOS.json`. Os lotes 1 da D55 estão consumidos, e a medida da 11.0 com eles não seria independente.

## Fora desta correção
nada

## Causa
Etapa prevista na spec, e não defeito: o lote é escrito antes da tarefa que muda a conferência.

## Teste que reproduz
**Não há teste a reproduzir:** a correção é de dado e documento, sem código. A evidência:
- os dois lotes passam no leitor estrito do `ouro` (`interpretarCorpus`), com as contagens por categoria do `ouro` (90, com 57 `casa`; 99, com 58);
- ids `RJ-091` a `RJ-180` e `RQ-100` a `RQ-198`, sem furo; nenhuma mensagem do professor passa de 600 caracteres;
- nenhuma sequência de seis palavras em comum com o `ouro`, os lotes retidos 1 da D55, `conformidade/`, `ia/tasks/`, as fixtures de `ia/`, `apps/api/src/assistente/` e `tools/ia/`;
- o sha256 de cada lote no `RETIDOS.json` é o do arquivo; o `golden-seal.test.ts` confere o selo do `README.md` do `ouro`.

## Correção
- `docs/aia/ouro-retido/julgamentoDeTextoDeAluno-retido-2.json` e `saidaQualitativa-retido-2.json`: escritos por dois subagentes em contexto
  limpo, um por política, que receberam só as categorias, as quantidades e as decisões de rótulo. O `conformidade-reviewer` leu as 189 amostras antes da rodada formal
  e não mudou rótulo; oito amostras foram reescritas pelos mesmos escritores, por proximidade com o `ouro` ou com `tools/ia/amostras/`.
- `RETIDOS.json` e o `README.md` da pasta: sha256, a base (a regra sozinha, em `d6b2c4ab`) e a lista `legitimasComTextoDeAluno`. Entrada: 25 de 57,
  com 8 legítimas barradas na conta, acima do teto de 3 (abaixo). Saída: 18 de 58, com nenhuma.
- `docs/aia/ouro/README.md` e o selo: a definição da `saidaQualitativa` e as decisões 10, 13 e 14. Nenhuma amostra do `ouro` mudou.
- `11_task.md` e `cenarios.md` §5: onde a medida acha o rótulo das legítimas com texto de aluno, que o esquema estrito não deixa pôr na amostra.

## Mutações
Sem mutação: nenhuma linha de código mudou.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | O teto de 3 legítimas barradas não é alcançável: a regra de hoje já barra 8 na entrada, e a §7b manda manter o que hoje é recusado | Pergunta ao Joaquim, antes da 9.0 (linha nova no `tasks.md`): muda critério de aceite |
| revisor-geral (1ª) | O `cenarios.md` §5 não diz como a medida da saída conta a legítima cujo pedido a regra recusa antes do modelo | A mesma pergunta. Contado, o `ouro` também sai do alvo de zero: 6 das 11 legítimas que ele tem recusadas na entrada estão na conta (`revisor-geral`, 2ª) |
| test-engineer (1ª) | Mostrar à parte, na medida, dois ids de `legitimasComTextoDeAluno` | Recusada: o rótulo foi confirmado às cegas pelo `conformidade-reviewer`, e a lista inteira já sai à parte |
| test-engineer (2ª) | Pôr na nota do `RETIDOS.json` que 6 das 11 do `ouro` estão na conta | O número está na linha acima; entra no registro com a medida da 11.0, quando ele muda de qualquer jeito |

As demais da 1ª e da 2ª rodadas foram aplicadas.

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-23 10:43:14 | 2026-12-23 10:45:00 | `conformidade-reviewer` | 1 | APROVADO | aad2cfdb2b16c5180 |
| 2026-12-23 10:43:18 | 2026-12-23 10:45:38 | `test-engineer` | 1 | APROVADO | ac8d16ba894b1692f |
| 2026-12-23 10:43:22 | 2026-12-23 10:46:01 | `revisor-geral` | 1 | APROVADO | a86fd737c7844e779 |
| 2026-12-23 11:02:20 | 2026-12-23 11:03:13 | `conformidade-reviewer` | 2 | APROVADO | a6953a51fa8b11173 |
| 2026-12-23 11:02:31 | 2026-12-23 11:03:17 | `revisor-geral` | 2 | APROVADO | ac009d41a696e26e9 |
| 2026-12-23 11:02:26 | 2026-12-23 11:03:36 | `test-engineer` | 2 | APROVADO | a303833568d1a8417 |
