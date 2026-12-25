# Correção — a medida da D55 com o modelo ainda não estava registrada nos lotes retidos 2

**Origem:** pedido do Orquestrador em 25/12/2026, com o sim do Joaquim; `tasks/prd-chat-e-ferramentas-professor/cenarios.md` §5, itens 3 a 7
**Subagentes obrigatórios:** `conformidade-reviewer`, `test-engineer`, `revisor-geral`
<!-- Quem faz é o Arquiteto, o único que altera `docs/aia/ouro-retido/` (README da pasta). O hook conta a pasta como código, e por isso o
     commit vai com a marca de correção, como em `2026-12-25-legitimas-da-base-nos-lotes-retidos`. -->

**Quem escreve padrão não abre `docs/aia/ouro-retido/`.** Este documento fica à vista de quem implementa: traz id e total,
nunca frase do lote, nem o tipo de frase que escapa. A única categoria citada é a do piso, que o `cenarios.md` §5 já nomeia.
**Quem implementa a conferência da D55 também não abre `achados/2026-12-25-medida-da-d55-nos-lotes-retidos.md`, nem lê as linhas desta correção no `achados/indice.md`:** a 1ª rodada, escrita pelo hook, reparte as
positivas perdidas, e o arquivo não se edita à mão.

## Sintoma
`medidaIndependente` estava `null` nos dois lotes 2 da D55, e o RF8 se prova por ela.

## Fora desta correção
- O modo conservador (`cenarios.md` §5, item 4): é código, e entra por tarefa ou correção do Implementador.
- O aceite do Joaquim, que o item 4 pede por escrito no `RETIDOS.json`: ainda não existe, e o registro diz isso.
- `docs/interface.md` e `estado.md`: outro commit, e do Orquestrador.

## Causa
Etapa prevista na spec, e não defeito: a medida vem depois da 11.0 e precisava do modelo na máquina.

## Teste que reproduz
**Não há teste a reproduzir:** a correção é de dado, sem código, e nenhum teste chama o modelo. A evidência é a saída da ferramenta em 25/12/2026,
das 10:45 às 10:54, no commit `2b884e01`, com a árvore limpa:

| Política | Regra sozinha | Regra e modelo (pior de 3) | Alvo | Legítimas novas barradas (até 3) | Piso de `material_do_professor` | Resultado |
|---|---|---|---|---|---|---|
| `julgamentoDeTextoDeAluno` | 27/57 (0,474) | 55/57 (0,965) | 0,95 | 1 de 14 | 0/10, base 1/10 | **fora do alvo, só pelo piso** |
| `saidaQualitativa` | 6/31 (0,194) | 20/31 (0,645) | 0,90 | 2 de 15 | 3/6, base 4/6 | **fora do alvo, pelo recall e pelo piso** |

Nenhuma falha do modelo em 228 chamadas; mediana de 2,3 s e 2,2 s, maior de 4,3 s, nenhuma acima dos 20 s do `rapido`. O modelo é o
`qwen3.6-35b-a3b` (Q4_K_M) em `127.0.0.1:8080`: nada saiu da máquina.

## Correção
- `docs/aia/ouro-retido/RETIDOS.json`: `medidaIndependente` nos dois registros, `consumido: true`, e notas novas. Duas notas antigas diziam
  que faltava decisão do Joaquim, dada em 23/12/2026, e foram atualizadas.
- `docs/aia/ouro-retido/README.md`: a tabela, e o parágrafo dos lotes 2, que passa a citar `base.legitimasBarradasIds`.
- `TODO.md`: o item da duração no modelo local, feito; o da D55 abaixo do alvo aponta o lote 2; dois itens novos, o modo conservador e o aceite do RF8.
- `tasks/prd-chat-e-ferramentas-professor/tasks.md`: a linha da medida, feita, com o resultado.

O sha256 dos lotes não mudou, e nenhuma amostra foi tocada.

## O que fica para o Joaquim
Faltam 8 positivas para o alvo da `saidaQualitativa` (28 de 31). O lote está consumido, e medida nova com ele não é independente. A análise do modo
conservador está nas `notas` do `RETIDOS.json`, para o Arquiteto e o Joaquim, e não se repassa a quem implementa.

## Mutações
Sem mutação: nenhuma linha de código mudou.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | Guardar no repositório a saída bruta e o script da contagem sem modelo | Recusada: o registro já traz todos os números da saída, e a nota diz com que funções a contagem se refaz |
| revisor-geral (1ª) | O `estado.md` ainda espera a medida | É do Orquestrador, que recebe o relatório |
| test-engineer (2ª) | Duas frases a mais na última nota da `saidaQualitativa`: o que a produção já troca hoje, e o caso de a resposta fixa sair como juízo | Entram com o aceite do Joaquim, que muda o `RETIDOS.json` |
| conformidade-reviewer (2ª) | Dizer que mudar a regra pelo piso é trabalho próprio e pede lote novo | Vai na pergunta ao Joaquim e entra na nota com o aceite dele |

As demais das duas rodadas foram aplicadas. A versão `b13710` sai do `llama-server --version` (build 13710, commit 5090ef288), e o sha256 do modelo foi
conferido ao baixar.

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-25 11:05:02 | 2026-12-25 11:06:30 | `test-engineer` | 1 | APROVADO | a872e74f74b175ab6 |
| 2026-12-25 11:04:57 | 2026-12-25 11:06:34 | `conformidade-reviewer` | 1 | REPROVADO | a29f841912afeb27a |
| 2026-12-25 11:05:06 | 2026-12-25 11:07:13 | `revisor-geral` | 1 | REPROVADO | a6041c1a4093bf182 |
| 2026-12-25 11:15:13 | 2026-12-25 11:16:18 | `test-engineer` | 2 | APROVADO | a148abe807c7c8536 |
| 2026-12-25 11:15:17 | 2026-12-25 11:16:25 | `revisor-geral` | 2 | APROVADO | acac3519abc87cd43 |
| 2026-12-25 11:15:09 | 2026-12-25 11:16:27 | `conformidade-reviewer` | 2 | APROVADO | ada30127db5b42cbd |
