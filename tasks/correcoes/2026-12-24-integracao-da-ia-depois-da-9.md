# Correção — Três testes de integração da IA ainda esperavam o modelo para uma mensagem que a 9.0 passou a responder pela regra

**Origem:** esteira run 51697687556 (commit 161c32f), job "integração 2/3"; o defeito veio da tarefa 9.0 (0f4cd0be)
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `llm-integrator`, `infra-guardian`, `privacy-guardian`, `tenancy-guardian`, `conformidade-reviewer`
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados:
     quem corrige não escolhe quem o audita. test-engineer é obrigatório em toda correção, marcado ou não. `revisor-geral`, quando a correção passa
     do limite do passo 5: marque-o aqui. -->

## Sintoma

Três casos vermelhos em `gh run view 51697687556 --log-failed`:

- `apps/api/src/ia/ia.int.test.ts` › "a conversa do professor não é copiada para o consumo": `expected [ { …(9) } ] to match object [ { …(8) } ]`
- `apps/api/src/ia/limite-da-execucao.int.test.ts` › "propor_ferramenta: todas as chamadas do pior caminho saem…": `expected +0 to be 6`
- `apps/api/src/ia/limite-da-execucao.int.test.ts` › "propor_ferramenta: com um passo a menos no limite…": `expected +0 to be 5`

Os outros vermelhos do mesmo run (e2e 6/14, "TurmasTurmas") já foram fechados pela correção `2026-12-24-lateral-do-professor-no-e2e`.

## Fora desta correção

nada

## Causa

Da 9.0 (0f4cd0be). A mensagem com texto colado passou a ser respondida sem modelo (`cenarios.md` da F7, §6), e os três casos usam uma
mensagem que o detector toma por colada:

- no `ia.int.test.ts`, a frase antes dos dois-pontos tem 11 palavras ("monta uma atividade sobre mol para o Enzo, que tem dislexia"), e o
  trecho de 10 palavras ou mais antes de um separador é texto colado. A linha de consumo saiu com origem de regra, e não `falso`;
- no `limite-da-execucao.int.test.ts`, a mensagem do pior caso do Assistente tem 600 caracteres, que é texto colado: nenhuma chamada saiu.

A regra está certa e o código de produção não muda. A 9.0 ajustou o par de unidade (`packages/core/src/ia/limite-da-execucao.test.ts`, que
tira o `semModelo` da tarefa antes de medir o limite) e não o de integração: o portão da tarefa só roda os testes de integração que a árvore
alterou, e estes dois não estavam entre eles.

## Teste que reproduz

Os próprios três casos, vermelhos na esteira e na máquina antes da correção (`Tests 3 failed | 93 passed (96)` nos dois arquivos).

- `apps/api/src/ia/ia.int.test.ts` › "a conversa do professor não é copiada para o consumo: entrada e saída nulas, e o texto só em mensagem_agente"
- `apps/api/src/ia/limite-da-execucao.int.test.ts` › "propor_ferramenta: todas as chamadas do pior caminho saem…" e "propor_ferramenta: com um passo a menos no limite…"

## Correção

Só teste. Nenhum arquivo de produção mudou.

- `ia.int.test.ts`: a mensagem do caso passa a ter 5 palavras antes dos dois-pontos ("atividade para Enzo, com dislexia"), metade das 10 do texto
  colado, e volta ao modelo. A asserção de `origem: 'falso'` é a que prova que ela chegou lá. O nome do aluno, a dislexia e a palavra marcada continuam na mensagem.
- `limite-da-execucao.int.test.ts`: `executar` registra a tarefa sem o `semModelo`, como o par de unidade do `core` desde a 9.0, e confere que a regra responde o
  pior pedido do `propor_ferramenta` e nenhum outro. O limite segue medido pelo que o esquema aceita.

Depois: `Tests 96 passed (96)` nos dois arquivos.

**Mesmo padrão** (teste que fabrica uma mensagem que agora é texto colado):

- o que afirma chamada ao modelo cairia, e a esteira do 161c32f rodou a integração inteira (1/3 e 3/3 verdes, 2/3 só com estes três), a unidade e o infra;
- o que ficaria verde sem medir nada: registrei temporariamente cada mensagem atendida pela regra de texto colado em `apps/api/src/assistente`, `apps/api/src/ia`,
  `apps/api/src/governanca`, `apps/api/src/artefato` e `apps/api/test/volta-da-f7.int.test.ts` (21 arquivos, 631 testes verdes; a instrumentação não ficou na árvore).
  Fora dos casos escritos para o texto colado, só os três de tamanho máximo do `assistente.int.test.ts` ("601 caracteres", "600 letras… NFC" e "600 emojis"), e eles
  seguem provando o que dizem: o gateway valida o `esquemaDeEntrada` antes de consultar a regra, e o que os três afirmam é o aceite e a gravação no tamanho do limite.

## Mutações

`--faltando`: 0 linhas (3 blocos, 0 motivos)

A regra deixa de responder o pior pedido do Assistente:

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: apps/api/src/ia/limite-da-execucao.int.test.ts › propor_ferramenta: todas as chamadas do pior caminho saem
-  semModelo: respostaSemModelo,
+  semModelo: () => undefined,
```

A regra de outra tarefa passa a responder o pior pedido dela:

```mutacao
arquivo: packages/core/src/ia/tasks/turno-do-tutor.ts
teste: apps/api/src/ia/limite-da-execucao.int.test.ts › turno_do_tutor: todas as chamadas do pior caminho saem
falha: toBe(nome === 'propor_ferramenta')
-    return isAssuntoDelicado(entrada.duvida) ? mensagemFixaDoAssuntoDelicado(entrada.duvida) : undefined
+    return mensagemFixaDoAssuntoDelicado(entrada.duvida)
```

A conversa do professor passa a ser copiada para o consumo:

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: apps/api/src/ia/ia.int.test.ts › a conversa do professor não é copiada para o consumo
-    const conteudo = <Conteudo extends object>(campos: Conteudo): Conteudo | Record<string, never> => (tarefa.levaTextoLivreDePessoa ? {} : campos)
+    const conteudo = <Conteudo extends object>(campos: Conteudo): Conteudo | Record<string, never> => campos
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `revisor-geral` (1ª) e `test-engineer` (1ª) | Auxiliar comum junto de `piorEntradaDaTarefa` para o comentário, a retirada do `semModelo` e a asserção `nome === 'propor_ferramenta'`, copiados em `limite-da-execucao.int.test.ts` e em `packages/core/src/ia/limite-da-execucao.test.ts` | `TODO.md`: mexe em `packages/core/src/ia/teto-de-entrada.ts` (produção) e no teste de unidade do `core`, que esta correção não toca |
| `conformidade-reviewer` (1ª) e `privacy-guardian` (1ª) | Afirmar `entrada` e `saida` nulas também em `apps/api/src/assistente/texto-colado.int.test.ts` | `TODO.md`: arquivo que esta correção não toca |
| `conformidade-reviewer` (1ª), `infra-guardian` (1ª) e `test-engineer` (1ª) | Trava por andar, ou ambiente ou fila por execução: integrações simultâneas sobre o mesmo `educa-teste-3` dão vermelho falso | `TODO.md`, para a retro (já registrado no item da F7, 3.0, rodada 1): é do processo e da infra de teste, fora desta correção |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-24 23:16:30 | 2026-12-24 23:16:50 | `tenancy-guardian` | 1 | APROVADO | a320c54af5b85af8a |
| 2026-12-24 23:16:24 | 2026-12-24 23:17:00 | `revisor-geral` | 1 | APROVADO | ad90b5ff4db2097ab |
| 2026-12-24 23:16:25 | 2026-12-24 23:18:12 | `llm-integrator` | 1 | APROVADO | a8da3589fd6202173 |
| 2026-12-24 23:16:31 | 2026-12-24 23:18:15 | `conformidade-reviewer` | 1 | APROVADO | aa2254bb877856958 |
| 2026-12-24 23:16:28 | 2026-12-24 23:18:35 | `privacy-guardian` | 1 | APROVADO | ab9282077f8528bdd |
| 2026-12-24 23:16:27 | 2026-12-24 23:18:56 | `infra-guardian` | 1 | APROVADO | acb86ab9e3fc070ac |
| 2026-12-24 23:16:22 | 2026-12-24 23:19:34 | `test-engineer` | 1 | APROVADO | ab3896706b5310a13 |
| 2026-12-24 23:29:33 | 2026-12-24 23:29:59 | `test-engineer` | 2 | APROVADO | a5921bd226273627d |
| 2026-12-24 23:29:44 | 2026-12-24 23:30:03 | `revisor-geral` | 2 | APROVADO | a67b4fb81beed20d9 |
