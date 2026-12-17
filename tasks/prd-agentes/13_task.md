# Tarefa 13.0 — As AIAs da adaptação e do resumo e alerta do Analista, etapas 2 a 6

**Funcionalidade:** agentes · **Depende de:** 6.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `test-engineer`, `revisor-geral`
**Porte:** pequeno

## Objetivo

`docs/aia/adaptacao.md` e `docs/aia/sinais-e-alertas.md` (a parte do resumo e alerta do Analista) ganham as etapas 2 a 6, no formato
das AIAs da correção e do diagnóstico: cada risco com mitigação e prova, e o que falta antes do primeiro aluno real, por dono.

## Contexto necessário

- `prd.md` RF16, RF17, §3 (os sinais do Tutor ficam para a F9), §8b
- `techspec.md` §7b
- `docs/conformidade-mec.md` seção 7 (as seis etapas); `.claude/rules/70` (itens 3, 6a, 7), `20` (item 3)
- Molde: `docs/aia/correcao-de-objetiva.md` e `docs/aia/diagnostico-por-habilidade.md`, etapas 2 a 6, e os marcadores **[Gabriel]**,
  **[advogado]**, **[Joaquim]**, **[pendente]**
- Hoje: `docs/aia/adaptacao.md` 1.7 (suspensão) e 1.9; `docs/aia/sinais-e-alertas.md` 1.7 (o ponto 1 é da F9)
- Da 6.0: a pendente com a adaptação suspensa só se rejeita (`apps/api/src/entrega/entrega.int.test.ts`)

## Subtarefas

- [x] 13.1 — `docs/aia/adaptacao.md`, etapas 2 a 6; a 1.7 deixa de dizer que a pendente se aprova
- [x] 13.2 — `docs/aia/sinais-e-alertas.md`, etapas 2 a 6 do resumo e alerta; os sinais do Tutor ficam **[pendente]** F9
- [x] 13.3 — A seção "Suspensão numa escola" não é desta tarefa: fica o lugar dela, e a 14.0 a escreve

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `docs/aia/adaptacao.md` | alterado |
| `docs/aia/sinais-e-alertas.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| AIAs da adaptação e do resumo e alerta, etapas 2 a 6 | leitura do `conformidade-reviewer` | cada risco com mitigação, prova e dono | cada prova aberta: arquivo e caso existem | |

## Como testar

- Cada prova citada se confere abrindo o arquivo: `grep -rn '<nome do caso>' apps packages tools`.
- Comando: nenhum teste; a guarda das AIAs é da 14.0.
- Armadilha (autoconferência, pergunta 7): a AIA da X6 prometia supervisão que não existia; toda frase que diz o que o sistema faz
  aponta o caso.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas antes de escrever. A tarefa é só de documento; o que não se aplica diz por quê.

1. **Mutações:** não se aplica, não há código de produção nem de teste no diff (`--faltando` vazio, abaixo).
2. **Texto na tela:** não se aplica; nenhuma tela muda.
3. **O que distingue:** é a coluna "O que distingue" da tabela de testes: cada prova citada existe. Conferi todas por `grep -F` do começo do nome do caso nos arquivos (nenhum nome faltou) e cada caminho citado existe (`git ls-files`). Na rodada 1 a Mesa achou o que a conferência de existência não pega: dois casos que **existem** e que a AIA dizia faltarem (a versão aprovada com a função suspensa, `entrega.int.test.ts`; a contestação com a versão adaptada, `ficha.int.test.ts`). Por isso, antes de a AIA dizer "nenhum caso", procurei o caso nos arquivos do módulo, e cada "[pendente] o caso" foi refeito com `grep` dos termos da frase.
4. **Checagem anterior que responde antes:** não se aplica a documento; o caso citado foi **aberto** para ver o que ele prova (o `it.each` das onze recusas de `exigirAdaptacaoFiel` não tira uma alternativa; o `analista.int.test.ts` lê `versoesAdaptadasAprovadas` com zero; o `numeros.test.ts` da conferência do Analista só devolve uma lista com um alerta). Cada um virou frase de "o que não prova", com **[pendente]**.
5. **Asserção olha o resultado:** o mesmo; onde só há leitura do código a AIA diz "**leitura do código**" e o arquivo, e nunca cita caso para o que ele não faz.
6. **Guarda nova:** não há; a guarda das AIAs é da 14.0.
7. **Comentário ou nota que afirma o que o código não faz (a armadilha desta tarefa):** cada frase das duas AIAs que diz o que o sistema faz tem o caso ou o arquivo, e o caso citado prende a frase (na rodada 1 três citações não prendiam e foram trocadas: a corrida da geração da versão, a habilidade trocada no Analista e o "último resumo continua na tela"). Cinco achados de comportamento do código, nenhum conserto (fora do escopo): a conferência da adaptação não lê o texto das alternativas; o tempo adicional da versão não muda o relógio da prova; o aviso da rejeição promete "para o Assistente refazer" e nada reenvia a justificativa; o alerta do Analista não tem conferência de completude e as hipóteses saem de regra fixa; não há mínimo de questões nem de alunos no Analista. Mais a atividade aprovada sem o selo IA na tela do aluno (de antes da tarefa) e os casos que faltam, juntos num item do `TODO.md`. Está tudo nas AIAs e no `TODO.md` (seção "Da agentes, tarefa 13.0"). A 1.2 do Analista dizia "O modelo escreve o texto do resumo", e a 1.6 da adaptação dizia que o mapa não tinha a linha da entrega decidida (ela existe em `docs/lgpd.md`): as duas frases foram corrigidas. Busca do termo antigo em `docs/`, `tasks/`, `apps/`, `packages/`, `tools/` e `.claude/`: o `docs/aia/README.md` ainda diz "etapas 2 a 6 pendentes" para as duas, e é da 14.0 (RF19).
8. **Divergência que cria regra:** nenhuma divergência (abaixo). A subtarefa 13.1 pedia que a 1.7 "deixe de dizer que a pendente se aprova": ela já dizia que a pendente só se rejeita (1.7 e 1.9, item 1), porque era a proposta que o código não cumpria até a 6.0. Agora diz que o código a cumpre desde a 6.0, que vale para a suspensão de quem for e que a execução que já rodava também só se rejeita (`techspec.md` §7b, `cenarios.md` §2). Conferi o `prd.md` (RF16, RF17, RF18, §3) e a `techspec.md` §7b: a pendente da adaptação só se rejeita, os sinais do Tutor e o ponto 1 de 1.7 ficam para a F9, e a seção "Suspensão numa escola" fica para a 14.0. O que a AIA promete para a tarefa 5.0 (a frase "a obrigação de adaptar continua sendo da escola" na tela) vem dita como "a partir da tarefa 5.0".
9. **Peça que já existe:** os moldes são `correcao-de-objetiva.md` e `diagnostico-por-habilidade.md`; a numeração 2.1 a 6.8 e as marcas são as deles.
10. **Corrida:** não se aplica.
11. **Isolamento e coluna "Caso":** não se aplica ao documento; a coluna "Caso" da tabela fica vazia, porque a prova é a leitura do `conformidade-reviewer` (o próprio modelo da tarefa).
12. **O que verificar dos guardiões:** o `conformidade-reviewer` lê a regra 70 (itens 2a, 3, 6a, 7, 8 e 9) e a D55, a D56, a D57, a D58, a D60, a D64: a AIA da adaptação diz que a IA não toca a discursiva e a redação (R12), que a aprovação é de pessoa e que não há registro de validação como o da correção (R9); a do Analista diz que o professor não é ranqueado nem medido por adoção (R4, R6, 6.1). `achados/indice.md` lido: a linha da 6.0 pede "só se rejeita" e o `TODO.md` das fases anteriores não toca estas duas AIAs.
13. **Medida que sustenta número:** os números das AIAs (100 %, 19 de 20, 15 e 20 amostras, o limiar de 60 %, o grupo mínimo de dois professores) são lidos do código e da avaliação de modelos, e a AIA diz que nenhum foi medido com modelo real.

## Fora do escopo desta tarefa

"Suspensão numa escola", o README e a guarda (14.0).

## Divergências resolvidas nesta tarefa

Nenhuma.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

**Sem mutação:** só documento; o `--faltando` está vazio e a árvore não traz arquivo de código nem de teste.

## Recomendações sem aplicar

Os achados do código que as AIAs apontam (cinco de comportamento, mais o selo IA e os casos que faltam) estão no `TODO.md`, seção "Da agentes, tarefa 13.0", com dono. Da Mesa:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | 1.7: a execução que já rodava quando a suspensão entrou e a pendente que nasce com a função já suspensa não têm caso próprio | 14.0 (tabela da 6.5) e `TODO.md`, item "Casos que as duas AIAs apontam sem prova" (já está lá) |
| test-engineer (2ª) | `docs/aia/adaptacao.md` 1.7: o texto diz que os casos da 6.0 rodam "para as três origens", mas "com as duas origens vigentes, retomar uma não libera…" (`entrega.int.test.ts:503`) é um `it` simples e não um `it.each`; tirar esse caso da afirmação | 14.0, que reescreve a tabela da 6.5 com os casos da 6.0 e confere cada um por guarda |
| test-engineer (2ª) | R9 do Analista: `analista.int.test.ts:250` só prova que algum resumo é devolvido, não que é o mesmo de antes; uma asserção sobre o `id` ou o `geradoEm` o prenderia melhor | O caso pendente da frase "o último gerado continua na tela" (`TODO.md`, item "Casos que as duas AIAs apontam sem prova"); a asserção entra quando o caso for escrito |
| test-engineer (2ª) | `TODO.md`, item da execução que já rodava: anotar que o caminho da execução pendente antes do `preparar` já tem caso para outras funções (`ia.int.test.ts:1292`, `operacao-funcoes.int.test.ts:121`), e o que falta é só o da adaptação no meio da geração | Anotação de uma frase no mesmo item do `TODO.md`, feita |
| revisor-geral (2ª) | `docs/aia/adaptacao.md` 5.2 (linha 511): registrar que `Analista.test.tsx` e `governanca.test.ts` usam `versoesAdaptadasAprovadas` diferente de zero só como dado de exemplo, e não como prova da contagem | 14.0, junto do caso de `versoesAdaptadasAprovadas` com dado (já no `TODO.md`) |
| revisor-geral (2ª) | `13_task.md`, "Recomendações sem aplicar": ainda diz "Nenhuma ainda… seis achados" | Atendida pela cópia desta tabela e pela contagem acima |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 05:10:02 | 2026-12-17 05:11:26 | `revisor-geral` | 1 | REPROVADO | a91340361e5bb6809 |
| 2026-12-17 05:09:59 | 2026-12-17 05:11:35 | `conformidade-reviewer` | 1 | APROVADO | ac00bffe14ddf5128 |
| 2026-12-17 05:10:01 | 2026-12-17 05:12:14 | `test-engineer` | 1 | REPROVADO | a70316d08b9ec6214 |
| 2026-12-17 05:29:06 | 2026-12-17 05:30:08 | `revisor-geral` | 2 | APROVADO | a8767457a7e0a354e |
| 2026-12-17 05:29:00 | 2026-12-17 05:30:24 | `test-engineer` | 2 | APROVADO | acf33a683211f6eb0 |
