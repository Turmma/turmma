# Tarefa 3.0 — Os destaques do lote seguem a D88, e o relatório por questão diz "Quase todos acertaram"

**Funcionalidade:** correcao-e-atencao · **Depende de:** 1.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `pedagogia-reviewer`, `frontend-reviewer`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** pequeno

## Objetivo

O destaque deixa de comparar o aluno com os colegas: sai "errou o que a turma acertou" do `padrao_de_erro`, e a questão
que 90% dos corrigidos acertou (com pelo menos 5) ganha `quaseTodosAcertaram` no relatório por questão, sem marcar aluno.

## Contexto necessário

- `techspec.md` §4 (`porQuestao[].quaseTodosAcertaram` no `GET …/correcao` e no `apresentado`)
- `prd.md` RF1, §10.3; D88 em `docs/decisoes.md`
- `packages/core/src/atividade/correcao-de-objetiva.ts` (`errouOndeATurmaAcertou`, `FRACAO_QUE_E_QUASE_TODOS`,
  `MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS`)
- `apps/api/src/atividade/correcao/lote.ts` (o relatório por questão) e `correcao.service.ts` (o `apresentado`)
- `cenarios.md` §4 "Textos", primeira linha, e "Textos desmentidos": `aprovar.ts:54` e `:63-90`,
  `packages/shared/src/atividade/correcao.ts:19`, `docs/interface.md` 1.4 e 1.9, `gallery/sections/surfaces.tsx:32`

## Subtarefas

- [x] 3.1 — Sai `errouOndeATurmaAcertou` do destaque; as constantes passam a servir ao `quaseTodosAcertaram`
- [x] 3.2 — `quaseTodosAcertaram` no relatório por questão e no `apresentado`, pela mesma função
- [x] 3.3 — "Quase todos acertaram", em texto, na linha da questão em `Aprovar`; nenhuma linha de aluno marcada
- [x] 3.4 — Os textos que falam da turma acertando, trocados (`grep -rn "turma acertou\|a turma acert" apps/web/src packages/shared/src docs/`),
  e, em `docs/interface.md` 1.4 e 1.9, o destaque que comparava com a turma (a 10.0 acrescenta lá o gabarito)
- [x] 3.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/atividade/correcao-de-objetiva.ts`, `packages/core/src/atividade/correcao-de-objetiva.test.ts` | alterado |
| `apps/api/src/atividade/correcao/lote.ts`, `apps/api/src/atividade/correcao/lote.test.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.service.ts`, `apps/api/src/atividade/correcao/correcao.int.test.ts` | alterado |
| `packages/shared/src/atividade/correcao.ts` | alterado (o texto da linha 19) |
| `apps/web/src/areas/professor/atividades/Aprovar.tsx`, `apps/web/src/areas/professor/atividades/aprovar.ts`, `apps/web/src/areas/professor/atividades/Aprovar.test.tsx` | alterado |
| `apps/web/src/gallery/sections/surfaces.tsx`, `docs/interface.md` | alterado |

## Testes que provam a regra

`cenarios.md` §1 RF1 (as quatro linhas).

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| erra só o que 9 de 10 acertaram | integração (e unidade) | nenhum destaque; a lista das outras o traz sem motivo | 10 corrigidos, 9 acertam tudo, 1 erra as cinco com alternativas variadas: na regra antiga sairia `padrao_de_erro` | `correcao.int.test.ts › o destaque não compara o aluno com a turma (D88) › com 9 de 10 corrigidos acertando tudo, quem erra as cinco questões com alternativas variadas não é destacado…`; o unitário `correcao-de-objetiva.test.ts › um aluno sozinho, com as cinco questões erradas e respostas variadas, não tem padrão…` só diz que o padrão do aluno, por si, não dispara |
| mesma alternativa em 4 com erro; em branco | unidade | `padrao_de_erro`; `em_branco` | 3 iguais não basta | `correcao-de-objetiva.test.ts › … a mesma alternativa em todas as respondidas, com erro, a partir de 4 respostas` |
| 40 pontos abaixo do histórico, 5 questões | unidade | `fora_do_historico`; 39 não | os dois lados da fronteira | `correcao-de-objetiva.test.ts › o limiar é a distância de 0.4…` (já existia) |
| `quaseTodosAcertaram` | unidade | 9 de 10 sim; 8 de 10 não; 4 de 4 não | o mínimo de 5 corrigidos | `lote.test.ts › a questão que quase todos acertaram… › 9 de 10 corrigidos acertaram…` e `› com menos de 5 corrigidos…`; `correcao-de-objetiva.test.ts › a questão que quase todos acertaram` |
| o `apresentado` igual ao `GET` | integração | o gravado traz o mesmo `quaseTodosAcertaram` | uma questão com e outra sem | `correcao.int.test.ts › aprovar o lote › o `apresentado` gravado traz o mesmo `quaseTodosAcertaram`…` |
| a tela | unidade (componente) | o texto na linha da questão; nenhuma linha de aluno com marca | a questão com `quaseTodosAcertaram` e um aluno que errou só ela | `Aprovar.test.tsx › o resumo por questão diz "Quase todos acertaram"…`; `aprovar.test.ts › "Quase todos acertaram" vai em texto…` |
| cabe em 1366 × 768, vocabulário proibido | e2e | `paginaNaoRola`, `VOCABULARIO_DE_NOTA` | — | `e2e/professor-aprovar.spec.ts` (o caso da tela, que já os confere; rodado isolado e repetido) |

## Como testar

- Destaques: `packages/core/src/atividade/correcao-de-objetiva.test.ts` (os casos de `padrao_de_erro`)
- `apresentado`: `correcao.int.test.ts › aprovar o lote › grava a validação e a aprovação juntas…`
- Tela: `Aprovar.test.tsx`; e2e `e2e/professor-aprovar.spec.ts`
- `npx vitest run packages/core/src/atividade/correcao-de-objetiva.test.ts`
- Telas: `professora`, `/aprovar/:atividadeAplicadaId` (`PROFESSOR_ROUTES.aprovar`), pelo "Revisar a correção" de
  Atividades da turma

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

1. **Mutação de cada cláusula:** o `if` do mínimo de corrigidos, a comparação da fração, as duas constantes (`0.9` e `5`), o `if` do `padrao_de_erro` que sobrou, o `correcoes.length` do denominador, o `anuladas > 0` da linha que mudou, o `=== true` e o ternário da célula, a célula sem condição que chama `acertaramNaQuestao`, o texto do `padrao_de_erro`; cada um tem bloco em "Mutações". O `?? 0` do `acertos` tem motivo (o índice sempre existe). O `--faltando` fecha em zero.
2. **O texto já aparece na tela?** O texto novo é "Quase todos acertaram". `grep -rln 'Quase todos' e2e/` não acha nada: nenhum e2e o conta. O texto tirado ("Há questão anulada", "quase toda a turma acertou") também não está em `e2e/`; o `e2e/professor-aprovar.spec.ts` roda isolado antes do portão, com o `paginaNaoRola` e o vocabulário proibido.
3. **"O que distingue" está no teste?** O de `quaseTodosAcertaram` tem os dois lados da fronteira (9 de 10 e 8 de 10; 4 de 4 e 5 de 5; 18 e 17 de 20) e o corrigido distinto da turma (9 de 10 corrigidos numa turma de 40); o da tela tem a questão com o fato e a sem, com Clara errando só a primeira; o do `apresentado`, uma questão com e outra sem.
4. **Checagem anterior que responde antes?** O caso de integração semeia cinco corrigidos (o mínimo), todos sem destaque, para a aprovação não parar em `DESTAQUES_NAO_ABERTOS` antes de gravar o `apresentado`; o `quase` da tela vem de um lote em que a API já o disse, e o componente não o recalcula.
5. **A asserção olha o resultado?** Olha o que o professor lê (o texto da célula, a ausência da marca na tabela das outras e na lista dos destaques) e o que o banco guarda (`validacao_do_lote.apresentado`), e nunca a forma do código; as de ausência esperam a tabela já na tela e têm o positivo na mesma cena.
6. **Guarda nova:** não há.
7. **Comentário que afirma o que o código não faz:** o docblock de `destaquesDaTentativa`, o de `MOTIVOS_DE_DESTAQUE`, o de `quaseTodosAcertaram` e o de `questaoDoLoteSchema` dizem o que o código faz (conferidos pelo `grep -rn "turma acertou\|a turma acert\|errouOnde\|acertosDoLote"`, que só acha este documento, a techspec e o teste que nega); `docs/interface.md` 1.4 e 1.9 e o §3.4 abaixo.
8. **Divergência:** a da tabela abaixo muda um texto que a spec mandava "trocar": sai, em vez de trocado; está na `techspec.md` (§4, o parágrafo "`quaseTodosAcertaram` e o destaque") e no `cenarios.md` §4 "Textos". O `prd.md` RF1 diz "fora do histórico, mesma alternativa repetida, e a questão que quase todos acertaram no relatório por questão": não o contradiz.
9. **Peça que já existe:** a conta do "quase todos" é uma função só (`quaseTodosAcertaram`, no `core`), usada por `resumoDoLote`; o `GET` e o `apresentado` saem dele.
10. **Operação em paralelo:** nenhuma; é função pura sobre as linhas já lidas.
11. **Linha → caso da tabela de testes:** cada linha de "Testes que provam a regra" tem o seu caso na coluna "Caso" (preenchida abaixo).
12. **Dado pessoal (regra 20):** o fato é da questão, sem id de aluno; o caso `o fato é da questão` prova que o `apresentado` não ganha aluno.
13. **Nota/IA (regra 70):** não há IA; o destaque deixa de comparar o aluno com os colegas (D88; D57), e nenhum texto novo fala em nota.

## Fora do escopo desta tarefa

A recorreção (4.0); "Corrigir o gabarito" na tela (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A frase "Questão anulada conta como erro: se este destaque vem dela…" e a pista "Há questão anulada: pode ser a sua decisão" **saem**, em vez de "trocadas" (`aprovar.ts:63-90`) | a anulada só causava o `padrao_de_erro` pelo erro onde a turma acertou, que sai (D88); sobrando só "a mesma alternativa em todas", em que a anulada nem entra (não é alternativa escolhida), as duas frases passariam a dizer o que o sistema não faz (regra 70, item 7) | `techspec.md` §4 ("`quaseTodosAcertaram` e o destaque"); `cenarios.md` §4 "Textos"; `docs/interface.md` 1.4 e 1.9 |

## Mutações

--faltando: 6 linhas (14 blocos, 1 motivo)

Cada bloco sai do `quaseTodosAcertaram`, do `destaquesDaTentativa`, do resumo por questão da API ou da célula e do texto da web, e roda o caso que o nome diz. Os números (0,9 e 5) se provam nos dois lados com literais no teste: com a constante, trocar o mínimo moveria os dois lados da fronteira junto.

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.ts
teste: packages/core/src/atividade/correcao-de-objetiva.test.ts › com menos de 5 corrigidos não há "quase todos": 4 de 4 não, 5 de 5 sim
 export function quaseTodosAcertaram(acertos: number, corrigidos: number): boolean {
-  if (corrigidos < MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS) return false
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.ts
teste: packages/core/src/atividade/correcao-de-objetiva.test.ts › 9 de 10 corrigidos acertaram: sim; 8 de 10: não, e a fronteira da fração é incluída
- return acertos / corrigidos >= FRACAO_QUE_E_QUASE_TODOS
+ return acertos / corrigidos > FRACAO_QUE_E_QUASE_TODOS
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.ts
teste: packages/core/src/atividade/correcao-de-objetiva.test.ts › 9 de 10 corrigidos acertaram: sim; 8 de 10: não, e a fronteira da fração é incluída
- export const FRACAO_QUE_E_QUASE_TODOS = 0.9
+ export const FRACAO_QUE_E_QUASE_TODOS = 0.8
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.ts
teste: packages/core/src/atividade/correcao-de-objetiva.test.ts › a conta é por fração, e não por quantidade: 18 de 20 sim, 17 de 20 não, e 4 de 5 não
- export const FRACAO_QUE_E_QUASE_TODOS = 0.9
+ export const FRACAO_QUE_E_QUASE_TODOS = 0.95
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.ts
teste: packages/core/src/atividade/correcao-de-objetiva.test.ts › com menos de 5 corrigidos não há "quase todos": 4 de 4 não, 5 de 5 sim
- export const MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS = 5
+ export const MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS = 4
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.ts
teste: packages/core/src/atividade/correcao-de-objetiva.test.ts › com menos de 5 corrigidos não há "quase todos": 4 de 4 não, 5 de 5 sim
- export const MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS = 5
+ export const MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS = 6
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.ts
teste: packages/core/src/atividade/correcao-de-objetiva.test.ts › a mesma alternativa em todas as respondidas, com erro, a partir de 4 respostas
- if (mesmaAlternativaEmTodas(questoes, respostas, correcao)) motivos.add('padrao_de_erro')
+ if (!mesmaAlternativaEmTodas(questoes, respostas, correcao)) motivos.add('padrao_de_erro')
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › é o corrigido que conta, e não a turma: 9 acertos em 10 corrigidos de uma turma de 40 são "quase todos"
 const acertos = porAlternativa[questao.gabarito] ?? 0
- return { numero: indice + 1, habilidade: questao.habilidade, gabarito: questao.gabarito, acertos, porAlternativa, emBranco, ...(anuladas > 0 ? { anuladas } : {}), quaseTodosAcertaram: quaseTodosAcertaram(acertos, correcoes.length) }
+ return { numero: indice + 1, habilidade: questao.habilidade, gabarito: questao.gabarito, acertos, porAlternativa, emBranco, ...(anuladas > 0 ? { anuladas } : {}), quaseTodosAcertaram: quaseTodosAcertaram(acertos, alunosDaTurma) }
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › por questão: quantos marcaram cada alternativa, quantos acertaram e quantos deixaram em branco
 const acertos = porAlternativa[questao.gabarito] ?? 0
- return { numero: indice + 1, habilidade: questao.habilidade, gabarito: questao.gabarito, acertos, porAlternativa, emBranco, ...(anuladas > 0 ? { anuladas } : {}), quaseTodosAcertaram: quaseTodosAcertaram(acertos, correcoes.length) }
+ return { numero: indice + 1, habilidade: questao.habilidade, gabarito: questao.gabarito, acertos, porAlternativa, emBranco, ...(anuladas > 0 ? { anuladas } : {}) }
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › a anulada conta em `anuladas` na questão dela, fora do `emBranco` e da alternativa; o branco, ao lado, continua branco
 const acertos = porAlternativa[questao.gabarito] ?? 0
- return { numero: indice + 1, habilidade: questao.habilidade, gabarito: questao.gabarito, acertos, porAlternativa, emBranco, ...(anuladas > 0 ? { anuladas } : {}), quaseTodosAcertaram: quaseTodosAcertaram(acertos, correcoes.length) }
+ return { numero: indice + 1, habilidade: questao.habilidade, gabarito: questao.gabarito, acertos, porAlternativa, emBranco, ...(anuladas >= 0 ? { anuladas } : {}), quaseTodosAcertaram: quaseTodosAcertaram(acertos, correcoes.length) }
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › "Quase todos acertaram" vai em texto na linha da questão, depois dos acertos, e a questão sem o fato diz só os acertos
- return questao.quaseTodosAcertaram === true ? `${acertaram} · ${QUASE_TODOS_ACERTARAM}` : acertaram
+ return questao.quaseTodosAcertaram !== undefined ? `${acertaram} · ${QUASE_TODOS_ACERTARAM}` : acertaram
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › "Quase todos acertaram" vai em texto na linha da questão, depois dos acertos, e a questão sem o fato diz só os acertos
- return questao.quaseTodosAcertaram === true ? `${acertaram} · ${QUASE_TODOS_ACERTARAM}` : acertaram
+ return acertaram
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o motivo do destaque é dito como fato do trabalho, e não como juízo sobre o aluno
- padrao_de_erro: 'A mesma alternativa em todas as questões respondidas.',
+ padrao_de_erro: 'A mesma alternativa em todas as questões, ou erro em questões que quase toda a turma acertou.',
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o resumo por questão diz "Quase todos acertaram" em texto na linha da questão que tem o fato, e nenhuma linha de aluno ganha marca por ele
- celula: (questao) => acertaramNaQuestao(questao, resumo.corrigidos) },
+ celula: (questao) => `${String(questao.acertos)} de ${String(resumo.corrigidos)}` },
```

- O `?? 0` de `const acertos = porAlternativa[questao.gabarito] ?? 0` (`lote.ts`): o `porAlternativa` tem uma posição por alternativa e o gabarito é de 0 a 3, então o índice sempre existe; o `?? 0` só existe para o `noUncheckedIndexedAccess`, e nenhum dado o alcança (mutante equivalente). A linha vai como contexto dos três blocos acima.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | `correcao.int.test.ts` › o `not.toMatch(/quase\|turma\|colega/i)` sobre o JSON da linha do Davi é guarda fraca; "o `destaques` igual a `[]` da mesma cena basta" | Recusada: privacy-guardian e conformidade-reviewer citam essa asserção como a prova de que a marca não chega à linha do aluno; ela é inofensiva, e o caso novo do item 1 segura o fato pelo caminho real |
| test-engineer (1ª) | O caso de integração novo precisa ficar verde no portão antes do commit | Já é o que o portão da tarefa exige (`--tarefa`); sem ação de código |
| tenancy-guardian (1ª) | O mínimo de 5 corrigidos fica só no relatório por questão; se o relatório chegar à coordenação ou à rede, reabre a regra 8 | Recusada: hoje o relatório só chega ao professor da turma; reabrir quando uma tarefa levar `porQuestao` à coordenação (nenhuma desta spec leva) |
| infra-guardian (1ª), privacy-guardian (1ª) | O campo novo muda o `marcaDoApresentado`: quem leu antes do deploy e aprova depois recebe `CONFLITO`; vale uma linha na nota do deploy da F6d ou no runbook | `TODO.md` (dono: Arquiteto), junto com a nota do deploy da F6d; a 5.0 já mexe no runbook e pode levar a linha se couber |
| infra-guardian (1ª), conformidade-reviewer (1ª), revisor-geral (1ª) | Lotes pendentes corrigidos antes desta tarefa guardam em `correcao.destaques` o `padrao_de_erro` da regra antiga, e a tela agora o explica como "mesma alternativa em todas"; recalcular os pendentes no deploy ou registrar na `techspec.md` §4 que o gravado não é recalculado | `TODO.md` (dono: Arquiteto), antes do piloto: hoje só há dado sintético, e a 4.0 (recorreção) só recalcula o lote que o professor mandar corrigir de novo |
| frontend-reviewer (1ª), conformidade-reviewer (1ª) | O seed da vitrine deixa o `GET …/correcao` com 500 (ZodError em `validacaoParaATela`, `correcao.service.ts`, pelo `apresentado` semeado); sem isso a tela do lote não tem foto | Correção própria (`/corrigir`) antes da validação: o Validador fotografa cada requisito com tela, e sem ela a funcionalidade não é aprovada. Pedir ao Orquestrador |
| frontend-reviewer (1ª) | Quando a API responde 500, a tela fica em "Carregando…": conferir se o erro de carregamento aparece com "o que fazer" e tentar de novo | `TODO.md`: a tarefa não toca o carregamento de `Aprovar`; conferir junto com a correção da vitrine (a foto talvez só tenha pegado a tela durante a nova tentativa) |
| frontend-reviewer (1ª), pedagogia-reviewer (1ª) | Foto do texto "Quase todos acertaram" a 360 px e a 1366 px, escola cheia e vazia, quando a vitrine voltar | Validação da funcionalidade (o Validador fotografa); e a 10.0, que altera `e2e/professor-aprovar.spec.ts` |
| frontend-reviewer (1ª) | Asserção de e2e a 360 px de que a linha "27 de 28 · Quase todos acertaram" quebra sem rolagem horizontal | 10.0 (mexe no `e2e/professor-aprovar.spec.ts` e no lote na tela); o e2e atual já confere `paginaNaoRola` |
| pedagogia-reviewer (1ª) | `docs/aia/correcao-de-objetiva.md:50`, `:71` e `:392` falam em "item com padrão de erro suspeito" e o texto corrido não registra a D88 (o item 4 da AIA já registra) | 13.0 (escreve as etapas 2 a 6 da AIA e toca esse arquivo) |
| pedagogia-reviewer (1ª) | Uma frase curta de ajuda na linha da questão, por que a professora deveria olhar ("pode indicar questão fácil ou gabarito a conferir"), opcional | Recusada nesta tarefa: é texto de tela novo e muda a leitura do fato (D88 diz que ele é fato da questão, sem juízo); levar ao Arquiteto na 10.0, que mexe na mesma tela |
| revisor-geral (2ª) | `aprovar.test.ts:321-324`: a asserção sobre `PISTA_DO_PADRAO_COM_ANULADA` saiu e o teste perdeu a guarda contra esse nome voltar; manter a guarda, de preferência pelos valores | Recusada: a saída foi pedida pelo test-engineer (1ª) porque a asserção testa o nome de um export, e o `not.toMatch` sobre os valores de `EXPLICACAO_DO_MOTIVO` e o typecheck já protegem o texto |
| revisor-geral (2ª) | O nome do unitário de `correcao-de-objetiva.test.ts:166` ficou longo; encurtar | Recusada: nome longo e sem perda; o comentário remete ao caso de integração |
| pedagogia-reviewer (2ª) | `cenarios.md:16` ainda descreve o cenário RF1 como teste de unidade em `correcao-de-objetiva.test.ts`; alinhar com `3_task.md` (integração e unidade) | `TODO.md` (dono: Arquiteto): é documento da spec, e a divergência foi só de tipo de teste; ajustar na próxima edição do `cenarios.md` |
| frontend-reviewer (2ª) | `Aprovar.tsx:55`: `detalheDoDestaque` fica depois de `motivosDoDestaque` no import, fora da ordem alfabética | Recusada: o import não é desta tarefa; só ordem de import, sem efeito |
| test-engineer (2ª) | `correcao.int.test.ts:163`: `expect(davi).not.toHaveProperty('motivos')` sempre passa, porque `correcaoDoAlunoSchema` não tem o campo; trocar por `toBeDefined()` ou tirar | `TODO.md` (dono: Arquiteto): é inofensiva, e a prova está no `destaques` vazio com Davi em `outras`; ajustar quando a 4.0 mexer no mesmo arquivo |
| test-engineer (2ª) | A regra que saiu (`errouOndeATurmaAcertou`) não tem bloco de mutação que impeça a volta | Recusada: não há cláusula nova para mutar, e o caso de integração já é essa guarda |
| pedagogia-reviewer (2ª), conformidade-reviewer (2ª), frontend-reviewer (2ª) | Consertar o `apresentado` semeado da vitrine (500 ZodError em `validacaoParaATela`) e refazer as fotos do lote | Já está na tabela da 1ª rodada: correção própria (`/corrigir`) antes da validação; a Mesa não pode fotografar o lote sem isso |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-01 22:04:06 | 2026-12-01 22:04:25 | `tenancy-guardian` | 1 | APROVADO | a53cff9b9940b58ac |
| 2026-12-01 22:04:03 | 2026-12-01 22:04:39 | `frontend-reviewer` | 1 | APROVADO | a180195e646777ba9 |
| 2026-12-01 22:03:59 | 2026-12-01 22:04:40 | `pedagogia-reviewer` | 1 | APROVADO | acc00cc56a06c3a56 |
| 2026-12-01 22:04:11 | 2026-12-01 22:04:46 | `infra-guardian` | 1 | APROVADO | a9b311a5888f2e241 |
| 2026-12-01 22:04:08 | 2026-12-01 22:04:47 | `privacy-guardian` | 1 | APROVADO | ae5eaaa524d8ca291 |
| 2026-12-01 22:03:56 | 2026-12-01 22:04:55 | `conformidade-reviewer` | 1 | APROVADO | a4801ed17a46f1c11 |
| 2026-12-01 22:04:15 | 2026-12-01 22:05:01 | `revisor-geral` | 1 | APROVADO | a1e664a1bd77ce2df |
| 2026-12-01 22:04:13 | 2026-12-01 22:06:12 | `test-engineer` | 1 | REPROVADO | a9572b77aed1ec0b0 |
| 2026-12-01 22:25:50 | 2026-12-01 22:26:14 | `revisor-geral` | 2 | APROVADO | a4e16505ffce7cd1d |
| 2026-12-01 22:26:00 | 2026-12-01 22:26:16 | `pedagogia-reviewer` | 2 | APROVADO | a63f11e78e46d237d |
| 2026-12-01 22:25:55 | 2026-12-01 22:26:21 | `conformidade-reviewer` | 2 | APROVADO | a040a89497e9c8234 |
| 2026-12-01 22:26:06 | 2026-12-01 22:26:23 | `frontend-reviewer` | 2 | APROVADO | a1c8381004cfda189 |
| 2026-12-01 22:26:11 | 2026-12-01 22:26:25 | `tenancy-guardian` | 2 | APROVADO | a03f317c2a3a17d2c |
| 2026-12-01 22:26:21 | 2026-12-01 22:26:32 | `infra-guardian` | 2 | APROVADO | acc7db3dec1c5e2cf |
| 2026-12-01 22:26:16 | 2026-12-01 22:26:34 | `privacy-guardian` | 2 | APROVADO | a07a45ca1633d8104 |
| 2026-12-01 22:25:44 | 2026-12-01 22:26:38 | `test-engineer` | 2 | APROVADO | a98c296a0081eea38 |
