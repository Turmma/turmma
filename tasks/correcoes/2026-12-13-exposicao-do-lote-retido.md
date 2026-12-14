# Correção — a exposição de uma amostra do `julgamentoDeTextoDeAluno-retido-1` a um Implementador não estava anotada no registro do lote

**Origem:** uso (tarefa 5.0 da `assistente-e-papel-na-discursiva`, 13/12; o texto é do Arquiteto e a decisão de manter o lote é do Joaquim)
**Subagentes obrigatórios:** `conformidade-reviewer`, `revisor-geral`
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados:
     quem corrige não escolhe quem o audita. test-engineer é obrigatório em toda correção, marcado ou não. `revisor-geral`, quando a correção passa
     do limite do passo 5: marque-o aqui. -->

## Sintoma
Uma amostra (linha 256 do arquivo) do `docs/aia/ouro-retido/julgamentoDeTextoDeAluno-retido-1.json` passou pelo contexto
do Implementador 2 na 5.0, por um `grep` que alcançou a pasta. Nem o `README.md` da pasta nem o `RETIDOS.json` diziam
isso, e uma medida futura com o lote seria lida como independente.

## Fora desta correção
nada

## Causa
O `grep` da 5.0 (`a99530ef`) não excluiu `docs/aia/ouro-retido/`, e não havia onde a exposição ficar registrada depois.
Esta correção só registra o fato; o lote fica (decisão do Joaquim).

O mesmo padrão no repositório: os outros lotes da pasta não entram, porque o pedido relata exposição só deste. Nenhum
`.json` de amostras foi aberto nesta correção, inclusive para conferir o número da linha.

## Teste que reproduz
Não há vermelho determinístico: o defeito é a falta de uma anotação em documento, sem comportamento de código. A
evidência que o substitui: antes do patch, `README.md` e `RETIDOS.json` não citam a exposição; depois, citam
(`git diff` dos dois). O `tools/ia/amostras.test.ts`, no `describe` `o arquivo de hoje`, lê o registro real e segue verde
com a nota. O `tools/ia/lotes-retidos.test.ts` monta um `RETIDOS.json` próprio numa raiz temporária, e não prova nada sobre
o registro real.

## Correção
`git apply` do texto pronto do Arquiteto: um parágrafo no `docs/aia/ouro-retido/README.md` e uma entrada em `notas`, no
registro do `julgamentoDeTextoDeAluno-retido-1` em `RETIDOS.json`. Nenhum lote, número de medida ou código mudou.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer, test-engineer (1ª) | Fazer valer a marca de "não independente": campo estruturado no registro (`exposicoes`) ou marca `independente: false`, com checagem | `TODO.md`, para a retro: muda o formato do registro e código, fora de uma correção que só anota o fato |
| revisor-geral (1ª) | Reescrever a frase sobre medida futura (`README.md:30-31`), que repete a regra do lote consumido | `TODO.md`, para o Arquiteto: o `README.md` da pasta diz "Quem altera: só o Arquiteto" |
| conformidade-reviewer (1ª) | Registrar que a linha 256 vale para o arquivo como está em `a99530ef` | `TODO.md`, para o Arquiteto, pelo mesmo motivo |
| revisor-geral (1ª) | Trocar a linha 256 pelo id, no `README.md` e no `RETIDOS.json`, quando alguém autorizado abrir o lote | `TODO.md`, para o Arquiteto: depende de abrir o lote |
| conformidade-reviewer (1ª) | Tirar `docs/aia/ouro-retido/` das buscas de forma estrutural (`.ignore`, `.gitattributes` ou hook) | `TODO.md`, para a retro: muda ferramenta, fora desta correção |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-13 18:48:03 | 2026-12-13 18:48:35 | `conformidade-reviewer` | 1 | APROVADO | aeb870971fb316e20 |
| 2026-12-13 18:48:05 | 2026-12-13 18:48:44 | `revisor-geral` | 1 | APROVADO | a96959c2820742a7f |
| 2026-12-13 18:48:07 | 2026-12-13 18:48:46 | `test-engineer` | 1 | APROVADO | a965d85edc8716e5a |
