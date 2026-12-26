# Correção — o aceite do Joaquim para o RF8 fora do alvo ainda não estava no registro dos lotes retidos 2 da D55

**Origem:** pedido do Orquestrador em 25/12/2026; `tasks/prd-chat-e-ferramentas-professor/cenarios.md` §5, item 4; `TODO.md`, "Da tarefa 11.0 da chat-e-ferramentas-professor", 2º item
**Subagentes obrigatórios:** `conformidade-reviewer`, `test-engineer`, `revisor-geral`
<!-- Quem faz é o Arquiteto, o único que altera `docs/aia/ouro-retido/` (README da pasta). O hook conta a pasta como código, e por isso o
     commit vai com a marca de correção, como em `2026-12-25-medida-da-d55-nos-lotes-retidos`. -->

**Quem escreve padrão não abre `docs/aia/ouro-retido/`.** Este documento fica à vista de quem implementa: traz só totais. Os revisores, ao escrever o
relatório, também não repartem as positivas perdidas: o hook o copia para `achados/`, que quem implementa lê.

## Sintoma
A medida de 25/12/2026 ficou fora do alvo nas duas políticas, e o RF8 seguia não cumprido até o aceite escrito do Joaquim no `RETIDOS.json`.

## Fora desta correção
- `estado.md`: é do Orquestrador.
- Os itens abertos do modo conservador e do juízo pela conversa inteira no `TODO.md`.
- O lote retido 3 e a medida com o provedor da produção: são da F5c.

## Causa
Etapa prevista na spec, e não defeito: o aceite só podia vir depois da medida.

## Teste que reproduz
**Não há teste a reproduzir:** a correção é de dado e de documento, sem código. A evidência é a resposta do Joaquim em 26/12/2026, à pergunta com três opções:

| Opção | O que levava |
|---|---|
| **Aceitar com prazo** (a recomendada, e a escolhida) | fecha por aceite, e não pelo alvo; vale até a primeira escola real; antes dela, medida nova com o provedor da produção, em lote novo das duas políticas (F5c); fora do alvo, volta ao Joaquim |
| Aceitar sem prazo | os mesmos números de fora, sem medida obrigatória antes da primeira escola real |
| Não aceitar | tarefa nova na regra e no prompt, o que reabre o "nenhuma rodada nova de lista"; lote 3 e outra medida; a F7 não fecha |

Ele respondeu "sim às recomendações" no terminal do Orquestrador, que marcou a opção na pergunta aberta no terminal do Arquiteto (`estado.md`, 26/12).

**Confirmação, em 26/12/2026:** o Validador pediu que o Orquestrador confirmasse o aceite com o Joaquim (`validacao.md`, "RF8 no lote retido 2"). Ele respondeu "sim às recomendações" no terminal do
Orquestrador, e uma delas era confirmar o aceite do RF8 com prazo (`estado.md`, 26/12). Anotada pelo Arquiteto, a pedido do Orquestrador.

## Correção
- `docs/aia/ouro-retido/RETIDOS.json`: o campo `aceite` nos dois registros (quem, quando, como, o que fica de fora, a condição e o que não muda). As notas que
  diziam que o RF8 esperava o aceite foram atualizadas, e entraram as recomendações que esperavam por ele. `medidaIndependente` não mudou, e `noAlvo` segue `false`.
- Nota nova na `saidaQualitativa`: a contagem sem modelo refeita com o modo conservador ligado (`ea53d286`), que confirma o que a nota anterior previa.
- `docs/aia/ouro-retido/README.md`, `cenarios.md` §5 (item 4) e `tasks.md` (a linha da validação): o aceite, com o prazo.
- `ROADMAP.md`: a medida nova entra na F5c, no "Pronto quando" dela e no portão da primeira escola real.
- `TODO.md`: o item do aceite, feito; item novo, a medida com o provedor da produção.

O sha256 dos lotes não mudou, e nenhuma amostra foi tocada.

## Mutações
Sem mutação: nenhuma linha de código mudou.

## Recomendações sem aplicar

As que esperavam o aceite, da correção `2026-12-25-medida-da-d55-nos-lotes-retidos`, entraram aqui:

| Revisor e rodada | Recomendação | Destino |
|---|---|---|
| test-engineer (2ª) | O que a produção já trocava depois de um turno colado, e o caso de a resposta fixa sair como juízo | nas duas últimas notas da `saidaQualitativa` |
| conformidade-reviewer (2ª) | Mudar a regra pelo piso é trabalho próprio e pede lote novo | na última nota da `julgamentoDeTextoDeAluno`, e na opção "Não aceitar" da pergunta |

Da 1ª rodada desta, as três com APROVADO:

| Revisor e rodada | Recomendação | Destino |
|---|---|---|
| conformidade-reviewer (1ª) | Medir também a reserva, no perfil `rapido` | `ROADMAP.md`, F5c. A `condicao` do registro fica como o Joaquim a aceitou |
| conformidade-reviewer e revisor-geral (1ª) | A condição também em `docs/infra.md` §11 | aplicada |
| revisor-geral e test-engineer (1ª) | `--provedor-contratado`, contrato que veda treinamento e base antes da medida | `ROADMAP.md`, F5c |
| revisor-geral (1ª) | O lugar da frase no `cenarios.md`; o item fechado do `TODO.md` no presente | aplicadas |
| test-engineer (1ª) | Ponteiro para o `aceite` no RF8 do `prd.md` | aplicada |
| test-engineer (1ª) | Guarda do prazo do aceite, e a vedação de treinamento conferida em `medir-d55.ts` | `TODO.md`, para a F5c: é código |
| test-engineer (1ª) | Dizer que a contagem em `ea53d286` já inclui a `juizo-pela-conversa-inteira` | recusada: a nota cita o commit, e com os 8 turnos ou menos dos lotes essa correção não muda a contagem |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-26 00:16:48 | 2026-12-26 00:17:50 | `conformidade-reviewer` | 1 | APROVADO | acb8a1a8e0bcce1c7 |
| 2026-12-26 00:16:55 | 2026-12-26 00:18:04 | `revisor-geral` | 1 | APROVADO | a32efc0e20a568921 |
| 2026-12-26 00:16:52 | 2026-12-26 00:18:05 | `test-engineer` | 1 | APROVADO | a4c745c244163c582 |
