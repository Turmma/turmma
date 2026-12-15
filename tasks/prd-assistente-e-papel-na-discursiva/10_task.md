# Tarefa 10.0 — A conversa aponta o cartão Rubrica, sem chamar o modelo

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 8.0, 9.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `llm-integrator`, `frontend-reviewer`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

O pedido de rubrica na conversa recebe, sem modelo, a proposta `rubrica` com texto fixo, que abre o cartão vazio só com turma e disciplina; as recusas de hoje seguem antes dela.

## Contexto necessário

- `techspec.md` §5.3, §7b, §7c (a proposta `rubrica` na volta do código); em §5.3, "A rota é mais estreita que a exceção da recusa": a rota é `pedeRubricaNaConversa`, não o `PEDE_RUBRICA_NO_PEDIDO` cru (divergência de 14/12)
- `cenarios.md` §1 RF3, a linha "A rota não tira do modelo o pedido de outra ferramenta"
- `techspec.md` §5.3, "A rede reprova a forma de rubrica, e não a lista": a rede é `rubricaEmTexto`, não o `isRubricaInteira` cru (2ª divergência de 14/12); `cenarios.md` §1 RF3, a linha "A rede não pega conteúdo"
- `prd.md` RF3, §7
- `cenarios.md` §1 RF3 (todas), §6 (Conversa; os textos desmentidos: `RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO`, o `falso`, a linha de rubrica do prompt de `propor_ferramenta`)
- `.claude/rules/50` (tela), `docs/interface.md` (a seção "Discursiva e redação"); a 1366 × 768 sem a página rolar (`paginaNaoRola`, `e2e/support/coordenacao.ts`), 360 px sem rolagem lateral, alvos de 44 px, `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts`)
- Código: `packages/core/src/ia/tasks/propor-ferramenta.ts` (`semModelo`, `semProposta`, `isRubricaInteira`); `packages/core/src/ia/prompts/propor-ferramenta.ts`; `apps/api/src/assistente/assistente.service.ts`, `proposta.command.ts`; `apps/web/src/areas/professor/assistente/Conversa.tsx`

## Subtarefas

- [x] 10.1 — `pedeRubrica` (o `PEDE_RUBRICA_NO_PEDIDO` exportado) depois da recusa fixa; `semProposta` com o texto que aponta o cartão; a reserva devolve a proposta
- [x] 10.2 — A API grava e relê a proposta `rubrica`, com turma e disciplina do Assistente
- [x] 10.3 — A Conversa mostra as duas opções com o mesmo peso e abre o cartão
- [x] 10.4 — Os textos desmentidos; `docs/interface.md` (Conversa); `docs/runbook.md`, a proposta `rubrica` na seção "Voltar o código depois da F6f"
- [x] 10.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/ia/tasks/propor-ferramenta.ts` | alterado |
| `packages/core/src/ia/prompts/propor-ferramenta.ts` | alterado |
| `packages/core/src/ia/tasks/numeros.test.ts` | alterado |
| `packages/core/src/ia/__fixtures__/assistente-review-samples.ts` | alterado |
| `apps/api/src/assistente/assistente.service.ts` | alterado |
| `apps/api/src/assistente/proposta.command.ts` | alterado |
| `apps/api/src/assistente/assistente.int.test.ts` | alterado |
| `apps/web/src/areas/professor/assistente/` | alterado |
| `e2e/a2-assistente.spec.ts` | alterado |
| `e2e/professor-conversa.spec.ts` | alterado |
| `docs/interface.md` | alterado |
| `docs/runbook.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF3 "Os quatro pedidos… na conversa" | unidade e integração | proposta só com turma e disciplina; o falso não é chamado | a mensagem com texto colado, e nada dele na proposta | `numeros.test.ts`: "os quatro pedidos do achado e as outras frases de rubrica recebem a proposta sem parâmetro nenhum, sem palavra da mensagem", "o pedido de outra ferramenta e o conteúdo com \"critérios\" vão ao modelo…"; `assistente.int.test.ts`: "o pedido de rubrica recebe a proposta do cartão sem modelo…" |
| §1 RF3 as recusas seguem | unidade | a recusa antes da rubrica |  | `numeros.test.ts`: "a recusa da D55 vem antes: o pedido de rubrica depois de texto colado, e o que pede juízo, seguem recusados" |
| §1 RF3 a finalidade com artigo | unidade e integração | "para a avaliação" e "para a correção" não são juízo na conversa; o artigo não vale no cartão; fora da rota, o pedido vai ao modelo | a recusa da aluna e a da "redação dela" | `numeros.test.ts`: "a finalidade com artigo (\"para a avaliação\", \"para a correção\") não é juízo…", "com artigo, o pedido que a rota não reconhece vai ao modelo, contado, como sem artigo…"; `gerar-rubrica.test.ts`: "o artigo na finalidade vale só na conversa: no cartão, \"uma avaliação dessa redação\" continua pedido de juízo"; `assistente.int.test.ts`: "o pedido de rubrica recebe a proposta do cartão sem modelo…" |
| §1 RF3 a finalidade que aponta um texto com bloco | unidade | recusa com e sem artigo, com dois-pontos, aspas retas e curvas, sem chamar o modelo | mais de uma palavra depois do texto apontado, sem a finalidade e sem o bloco | `numeros.test.ts`: "a finalidade que aponta um texto seguido de bloco é recusa, com e sem artigo, em qualquer tamanho; o que não aponta bloco segue…" |
| §1 RF3 `semProposta` | unidade | só o texto fixo que aponta o cartão |  | `numeros.test.ts`: "em \"só conversar\", o último pedido de rubrica recebe o texto fixo que aponta o cartão, sem proposta" |
| §1 RF3 "não reconhece" | unidade | `rubricaEmTexto` reprova e a reserva devolve a proposta |  | `numeros.test.ts`: "a rubrica escrita na conversa (%s) é reprovada duas vezes, e a reserva devolve a proposta…", "o conteúdo (%s) é gravado como veio…", "a rubrica em texto %s recebe a recusa fixa, que vence o cartão (D55)" |
| saída fora do esquema | unidade | o texto que não é JSON não vai à reserva: duas chamadas contadas como falha, e o erro `IA_SAIDA_INVALIDA` |  | `numeros.test.ts`: "a rubrica em prosa, fora do JSON, não chega a ninguém: duas chamadas, as duas na conta como falhas, e o erro é o de saída inválida", "JSON quebrado duas vezes segue sendo IA_SAIDA_INVALIDA, sem reserva" |
| §1 RF3 relê pela página | integração | o esquema novo na leitura |  | `assistente.int.test.ts`: "o pedido de rubrica recebe a proposta do cartão sem modelo, com a turma e a disciplina da mensagem, que a página relê…" |
| §6 os textos desmentidos | unidade | `grep` vazio |  | `numeros.test.ts`: "os textos fixos não falam do que o Assistente deixou de fazer só…", "o prompt sobe a versão e proíbe o juízo…" |
| §6 Conversa | unidade de tela e e2e | duas opções com o mesmo peso; o cartão abre vazio; duas disciplinas |  | `Conversa.test.tsx`: "as duas opções têm o mesmo peso, e o sim abre o cartão vazio com a turma e a disciplina da proposta, que ela pode trocar, sem pedido nenhum"; `conversa.test.ts`: "a de rubrica abre o cartão dela só com a turma e a disciplina…"; `professor-conversa.spec.ts`: "o pedido de rubrica: duas opções do mesmo peso…"; `a2-assistente.spec.ts`: "\"Só conversar\" recebe a resposta em texto…" |
| recomeço | e2e | a proposta anterior não preenche o cartão; o mesmo clique duas vezes abre um; resposta atrasada; troca de escola ativa |  | `professor-conversa.spec.ts`: "o pedido de rubrica: duas opções do mesmo peso, e o sim abre o cartão vazio…" (dois cliques, cartão anterior), "recomeço do pedido de rubrica: trocar de escola fecha o cartão, e a resposta atrasada…" |
| 360 px, 44 px e `paginaNaoRola` | e2e | os botões da proposta |  | `professor-conversa.spec.ts`: "o pedido de rubrica: duas opções do mesmo peso…" (projetos `chromebook` e `celular`) |
| o parágrafo do runbook | integração | o bloco converte ou apaga a proposta `rubrica` e a página relê com o esquema anterior |  | `volta-da-f6f.int.test.ts`: "a lista traz primeiro a aprovada; o bloco apaga…" |

## Como testar

- Unidade: `packages/core/src/ia/tasks/numeros.test.ts` (`PEDIDOS_DE_RUBRICA_DO_ACHADO`, `AMOSTRAS_DA_REVISAO`).
- Integração: `apps/api/src/assistente/assistente.int.test.ts`, com o falso contado (nenhuma chamada no pedido de rubrica).
- E2E: `e2e/a2-assistente.spec.ts › "Só conversar" recebe a resposta em texto… e o pedido de corrigir redação recebe a recusa…` (139).
- Comando: `npx vitest run packages/core/src/ia/tasks/numeros.test.ts apps/web/src/areas/professor/assistente/` e `node tools/ci/e2e.ts --manter-ambiente e2e/a2-assistente.spec.ts`.
- **Telas** (`professora`): a Conversa com o pedido de rubrica (a proposta), e o cartão aberto por ela. Mockup: nenhum.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O cartão (9.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| A rota da conversa é `pedeRubricaNaConversa`, e não o `PEDE_RUBRICA_NO_PEDIDO` cru da subtarefa 10.1: não conta o casamento com o nome de outra ferramenta no meio, nem "critério(s) de <assunto>" | O predicado da exceção da recusa tiraria do modelo o pedido de atividade (RF1) | `techspec.md` §5.3, "A rota é mais estreita que a exceção da recusa"; `cenarios.md` §1 RF3, "A rota não tira do modelo o pedido de outra ferramenta" |
| Na lista que mantém "critérios de …" como rubrica entram também "níveis", "uma" e "boa", flexões das palavras da lista | "Critérios de uma boa redação" e "de cada um dos níveis" são rubrica, como as formas no masculino e no singular que a lista traz | `techspec.md` §5.3, "A rota é mais estreita…" (a lista: nível, "um", "bom"); `cenarios.md` §1 RF3, a mesma linha |
| A rede é `rubricaEmTexto` (lista inteira, critério e dois níveis distintos nomeados), e não o `isRubricaInteira` cru da tabela de testes | Sozinho ele reprovava lista de conteúdo (divisibilidade, escalas, indicadores) | `techspec.md` §5.3, "A rede reprova a forma de rubrica, e não a lista"; `cenarios.md` §1 RF3, "A rede não pega conteúdo" |
| Na linha "saída fora do esquema", o texto que não é JSON **não** vai à reserva: é `IA_SAIDA_INVALIDA`, com as duas chamadas na conta, e nada chega ao professor, como já era antes desta tarefa | A reserva da tarefa só atende reprovação da conferência sobre a saída lida (`llm-gateway.ts`, "modelo que devolve lixo continua sendo falha"); mudar isso é do gateway, para todas as tarefas | `techspec.md` §5.3 ("rubrica em texto é reprovada e a reserva devolve a proposta", sobre a saída lida); `cenarios.md`: não descreve |
| Nas fixtures de `avaliar-modelos.test.ts`, o pedido que tem de chegar ao modelo passa a ser rubrica sem verbo, com a afirmação de que o `semModelo` não o decide (3ª divergência) | Com a rota do RF3, "monta uma rubrica…" é respondido pela regra fixa, e o modelo falso não é chamado. A linha real `rubrica_de_discursiva` não muda aqui: está em parada do Joaquim, para a 14.0 | `techspec.md` §8, "As fixtures da avaliação e a rota da rubrica"; `cenarios.md`: não descreve |
| A finalidade da rubrica aceita o artigo, e a Conversa sem material da série aponta o cartão Rubrica com "Abrir a rubrica" (4ª divergência; Joaquim, 14/12, caso 1 (c) e caso 2 (b)) | Com o artigo, "para a avaliação" caía na recusa da D55; sem material o chat para (RF8), e o cartão não pede material. O artigo vale só na conversa: a regra de entrada do cartão (§7b) fica como estava (`FINALIDADE_DA_RUBRICA_NO_CARTAO`). Fora da rota da rubrica, o pedido com artigo vai ao modelo, como a forma sem artigo, e o da aluna e o da "redação dela" seguem recusados (rodada 2; Joaquim, 14/12, (a) de `.processo/ordens/divergencia-10-finalidade-ao-modelo.md`) | `techspec.md` §5.3, "Sem material da série, a tela aponta o cartão" e "A finalidade da rubrica aceita o artigo"; `cenarios.md` §1 RF3 e §6 Conversa; `docs/interface.md`, a Conversa |
| O pedido de rubrica cuja finalidade aponta um texto seguido de dois-pontos ou aspas é recusado, com e sem artigo, em qualquer tamanho (rodada 3; Joaquim, 14/12, (a) de `.processo/ordens/divergencia-10-colado-curto.md`) | Com o artigo aceito, o texto de aluno curto apontado ia ao modelo; sem artigo, já ia desde 23/11. É pré-correção (regra 70, 2a). Falsa recusa aceita: a descrição da proposta no mesmo lugar | `techspec.md` §5.3, "a finalidade que aponta um texto seguido de bloco"; `cenarios.md` §1 RF3 |

## Arquivos além dos previstos

| Arquivo | Porquê |
|---|---|
| `packages/core/src/ia/consumo.test.ts` | O teto de entrada de `propor_ferramenta` subiu de 18.200 para 18.300 (o esquema de saída e o prompt cresceram) |
| `packages/core/src/ia/prompts/prompts-caracterizados.test.ts` | O prompt de `propor_ferramenta` mudou de versão |
| `apps/api/src/ia/ia.int.test.ts` | O tipo da proposta virou união: o teste que grava a mensagem passa pelo esquema do conteúdo |
| `apps/api/test/volta-da-f6f.int.test.ts` | O bloco do runbook ganhou a proposta `rubrica` |
| `apps/web/src/areas/professor/assistente/conversa.test.ts` e `Conversa.test.tsx` | Os testes da tela |
| `e2e/support/assistente.ts` | A proposta de rubrica simulada |
| `tools/ia/avaliar-modelos.test.ts` | As fixtures com pedido de rubrica (3ª divergência) |
| `packages/core/src/ia/tasks/gerar-rubrica.test.ts` | O artigo na finalidade não afrouxa a regra de entrada do cartão (4ª divergência) |
| `e2e/roteiro-da-demonstracao.spec.ts` e `docs/roteiro-da-demonstracao.md` | A pergunta da proposta de atividade passou a dizer "a ferramenta Atividade" (ordem da rodada 1, item 6) |

`assistente.service.ts`, `proposta.command.ts` e `__fixtures__/assistente-review-samples.ts`, previstos, não mudaram: a API já
acrescentava a turma e a disciplina a qualquer proposta, e as amostras da recusa seguem as mesmas.

## Mutações

`--faltando: 0 linhas (52 blocos, 0 motivos)`

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › as duas opções têm o mesmo peso, e o sim abre o cartão vazio
- const oQueSai = mensagem.proposta.ferramenta === 'rubrica' ? 'Salva em Criados, liga à turma e cita a página quando houver.' : 'Salva em Criados, liga à turma e cita a página.'
+ const oQueSai = mensagem.proposta.ferramenta !== 'rubrica' ? 'Salva em Criados, liga à turma e cita a página quando houver.' : 'Salva em Criados, liga à turma e cita a página.'
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/conversa.ts
teste: apps/web/src/areas/professor/assistente/conversa.test.ts › a de rubrica abre o cartão dela
- if (proposta.ferramenta === 'rubrica') return { ferramenta: 'rubrica', iniciais: { turma } }
+ if (proposta.ferramenta !== 'rubrica') return { ferramenta: 'rubrica', iniciais: { turma } }
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/conversa.ts
teste: apps/web/src/areas/professor/assistente/conversa.test.ts › a da atividade abre com a turma
- return { ferramenta, iniciais: { turma, tema: parametros.tema, ...(parametros.quantidade === undefined ? {} : { quantidade: parametros.quantidade }) } }
+ return { ferramenta, iniciais: { turma, tema: parametros.tema, ...(parametros.quantidade !== undefined ? {} : { quantidade: parametros.quantidade }) } }
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › os quatro pedidos do achado
- const PEDIDO_DE_RUBRICA_EM_CADA_TRECHO = new RegExp(PEDE_RUBRICA_NO_PEDIDO.source, 'g')
+ const PEDIDO_DE_RUBRICA_EM_CADA_TRECHO = new RegExp('nada casa', 'g')
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › cria atividade com rubrica
- const OUTRA_FERRAMENTA = /\b(atividades?|provas?|questao|questoes|listas?|exercicios?|simulados?|avaliacao|avaliacoes|planos?|aulas?|sequencias?|apresentacao|apresentacoes|slides?|material|materiais)\b/
+ const OUTRA_FERRAMENTA = /\b(provas?|questao|questoes|listas?|exercicios?|simulados?|avaliacao|avaliacoes|planos?|aulas?|sequencias?|apresentacao|apresentacoes|slides?|material|materiais)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › é da rubrica
- const CRITERIO_DE_UM_ASSUNTO = /^ (de|da|do|das|dos) (?!(correcao|avaliacao|pontuacao|desempenho|qualidade|cada|nivel|niveis|que|um|uma|bom|boa)\b)/
+ const CRITERIO_DE_UM_ASSUNTO = /^ (de|da|do|das|dos) (?!(avaliacao|pontuacao|desempenho|qualidade|cada|nivel|niveis|que|um|uma|bom|boa)\b)/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › cria prova com rubrica
- if (OUTRA_FERRAMENTA.test(trecho)) return false
+ if (false) return false
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › é conteúdo, e vai ao modelo
- return !(/criterios?$/.test(trecho) && CRITERIO_DE_UM_ASSUNTO.test(texto.slice(achado.index + trecho.length)))
+ return !(true && CRITERIO_DE_UM_ASSUNTO.test(texto.slice(achado.index + trecho.length)))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › é da rubrica
- return !(/criterios?$/.test(trecho) && CRITERIO_DE_UM_ASSUNTO.test(texto.slice(achado.index + trecho.length)))
+ return !(/criterios?$/.test(trecho) && true)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o pedido de outra ferramenta e o conteúdo
- return !(/criterios?$/.test(trecho) && CRITERIO_DE_UM_ASSUNTO.test(texto.slice(achado.index + trecho.length)))
+ return true
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a rubrica escrita na conversa
- const CRITERIO_DA_GRADE = /\b(criterios?|rubricas?|baremas?|competencias?|quesitos?|aspectos a avaliar)\b/
+ const CRITERIO_DA_GRADE = /\b(criterios?|baremas?|competencias?|quesitos?|aspectos a avaliar)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a rubrica escrita na conversa
- const NIVEL_DA_GRADE = /\b[Nn][Ii][Vv][Ee][Ll] (\d+|[IVX]{1,4}|[A-F])(?![\p{L}\d])|\b(\d+) ?[º°] ?[Nn][Ii][Vv][Ee][Ll]\b/gu
+ const NIVEL_DA_GRADE = /\b[Nn][Ii][Vv][Ee][Ll] (\d+|[IVX]{1,4}|[A-F])(?![\p{L}\d])/gu
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a rubrica escrita na conversa
- const NOME_DE_NIVEL_NA_ABERTURA = /^[\s\-*•\d.)]*(insuficiente|basico|intermediario|proficiente|avancado|em desenvolvimento) ?[:(–—-]/
+ const NOME_DE_NIVEL_NA_ABERTURA = /^[\s\-*•\d.)]*(insuficiente|basico|proficiente|avancado|em desenvolvimento) ?[:(–—-]/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a rubrica escrita na conversa
- const numerados = [...semAcento(texto).matchAll(NIVEL_DA_GRADE)].map((achado) => achado[1] ?? achado[2])
+ const numerados = [...semAcento(texto).matchAll(NIVEL_DA_GRADE)].map((achado) => achado[1])
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › é gravado como veio, sem reprovação
- const nomeados = texto.split(/[.!?\n;|]+/u).flatMap((pedaco) => NOME_DE_NIVEL_NA_ABERTURA.exec(paraARegra(pedaco))?.[1] ?? [])
+ const nomeados = texto.split(/[.!?\n;|]+/u).flatMap((pedaco) => NOME_DE_NIVEL_NA_ABERTURA.exec(paraARegra(pedaco))?.[1] ?? pedaco)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a rubrica escrita na conversa
- const doisNiveis = new Set(numerados).size >= 2 || new Set(nomeados).size >= 2
+ const doisNiveis = false || new Set(nomeados).size >= 2
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a rubrica escrita na conversa
- const doisNiveis = new Set(numerados).size >= 2 || new Set(nomeados).size >= 2
+ const doisNiveis = new Set(numerados).size >= 2 || false
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › é gravado como veio, sem reprovação
- return isRubricaInteira(texto.split(/[.!?\n;]+/u)) && CRITERIO_DA_GRADE.test(paraARegra(texto)) && doisNiveis
+ return true && CRITERIO_DA_GRADE.test(paraARegra(texto)) && doisNiveis
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › é gravado como veio, sem reprovação
- return isRubricaInteira(texto.split(/[.!?\n;]+/u)) && CRITERIO_DA_GRADE.test(paraARegra(texto)) && doisNiveis
+ return isRubricaInteira(texto.split(/[.!?\n;]+/u)) && true && doisNiveis
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › é gravado como veio, sem reprovação
- return isRubricaInteira(texto.split(/[.!?\n;]+/u)) && CRITERIO_DA_GRADE.test(paraARegra(texto)) && doisNiveis
+ return isRubricaInteira(texto.split(/[.!?\n;]+/u)) && CRITERIO_DA_GRADE.test(paraARegra(texto)) && true
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › é gravado como veio, sem reprovação
- return isRubricaInteira(texto.split(/[.!?\n;]+/u)) && CRITERIO_DA_GRADE.test(paraARegra(texto)) && doisNiveis
+ return isRubricaInteira(texto.split(/[.!?\n;]+/u))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › é gravado como veio, sem reprovação
- return isRubricaInteira(texto.split(/[.!?\n;]+/u)) && CRITERIO_DA_GRADE.test(paraARegra(texto)) && doisNiveis
+ return isRubricaInteira(texto.split(/[.!?\n;]+/u)) && (CRITERIO_DA_GRADE.test(paraARegra(texto)) || doisNiveis)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o último pedido de rubrica recebe o texto fixo
- if (entrada.semProposta !== true) return entrada.mensagem
+ if (entrada.semProposta === true) return entrada.mensagem
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o último pedido de rubrica recebe o texto fixo
- return entrada.turnosAnteriores.findLast((turno) => turno.autor === 'professor')?.texto ?? entrada.mensagem
+ return entrada.turnosAnteriores.findLast((turno) => turno.autor !== 'professor')?.texto ?? entrada.mensagem
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o último pedido de rubrica recebe o texto fixo
- if (entrada.semProposta === true) return { tipo: 'texto', texto: APONTA_O_CARTAO_DE_RUBRICA, citacoes: [] }
+ if (false) return { tipo: 'texto', texto: APONTA_O_CARTAO_DE_RUBRICA, citacoes: [] }
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a recusa da D55 vem antes
- if (conversaPedeJulgamentoDeTextoDeAluno(entrada.mensagem, entrada.turnosAnteriores, entrada.semProposta === true)) return { tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }
+ if (false) return { tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a recusa da D55 vem antes
- if (conversaPedeJulgamentoDeTextoDeAluno(entrada.mensagem, entrada.turnosAnteriores, entrada.semProposta === true)) return { tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }
- return pedeRubricaNaConversa(pedidoAtendido(entrada)) ? respostaDeRubrica(entrada) : undefined
+ if (pedeRubricaNaConversa(pedidoAtendido(entrada))) return respostaDeRubrica(entrada)
+ if (conversaPedeJulgamentoDeTextoDeAluno(entrada.mensagem, entrada.turnosAnteriores, entrada.semProposta === true)) return { tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }
+ return undefined
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › os quatro pedidos do achado
- return pedeRubricaNaConversa(pedidoAtendido(entrada)) ? respostaDeRubrica(entrada) : undefined
+ return !pedeRubricaNaConversa(pedidoAtendido(entrada)) ? respostaDeRubrica(entrada) : undefined
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o pedido de outra ferramenta e o conteúdo
- return pedeRubricaNaConversa(pedidoAtendido(entrada)) ? respostaDeRubrica(entrada) : undefined
+ return PEDE_RUBRICA_NO_PEDIDO.test(paraARegra(pedidoAtendido(entrada))) ? respostaDeRubrica(entrada) : undefined
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › recebe a recusa fixa, que vence o cartão
- if (problemas.some((problema) => PROBLEMAS_DA_D55.includes(problema))) return { tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }
+ if (false) return { tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a rubrica escrita na conversa
- return problemas.includes(PROBLEMA_DA_RUBRICA) ? respostaDeRubrica(entrada) : undefined
+ return !problemas.includes(PROBLEMA_DA_RUBRICA) ? respostaDeRubrica(entrada) : undefined
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a rubrica escrita na conversa
- const daRubrica = rubricaEmTexto(saida.texto) ? [PROBLEMA_DA_RUBRICA] : []
+ const daRubrica = rubricaEmTexto(saida.texto) ? [] : []
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a rubrica escrita na conversa
- const daRubrica = rubricaEmTexto(saida.texto) ? [PROBLEMA_DA_RUBRICA] : []
+ const daRubrica = rubricaEmTexto(entrada.mensagem) ? [PROBLEMA_DA_RUBRICA] : []
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › citação inválida duas vezes, sem texto de aluno
- if (saida.tipo === 'texto') return [...doTexto, ...problemasDasCitacoes(saida.citacoes, entrada.trechos, 'Citações')]
+ if (false) return [...doTexto, ...problemasDasCitacoes(saida.citacoes, entrada.trechos, 'Citações')]
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a proposta que o modelo devolver com a marca
- return [...doTexto, ...(entrada.semProposta === true ? ['O professor escolheu só conversar: responda com "tipo": "texto", sem "proposta_de_ferramenta".'] : [])]
+ return [...doTexto, ...(entrada.semProposta !== true ? ['O professor escolheu só conversar: responda com "tipo": "texto", sem "proposta_de_ferramenta".'] : [])]
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f6f.int.test.ts › a lista traz primeiro a aprovada
- where autor = 'agente' and conteudo #>> '{proposta,ferramenta}' = 'rubrica';
+ where false;
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f6f.int.test.ts › a lista traz primeiro a aprovada
- select 1 from mensagem_agente where autor = 'agente' and conteudo #>> '{proposta,ferramenta}' = 'rubrica'
+ select 1 from mensagem_agente where false
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a finalidade com artigo
- const FINALIDADE_DA_RUBRICA = finalidadeDaRubrica('(?:a |as |o |os |uma )?')
+ const FINALIDADE_DA_RUBRICA = finalidadeDaRubrica('')
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o artigo na finalidade vale só na conversa
- const FINALIDADE_DA_RUBRICA_NO_CARTAO = finalidadeDaRubrica('')
+ const FINALIDADE_DA_RUBRICA_NO_CARTAO = finalidadeDaRubrica('(?:a |as |o |os |uma )?')
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › outra recusa não traz a linha nem o botão
- {ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.SEM_MATERIAL_DA_SERIE && <AtalhoDaRubrica pedido={ciclo.pedido} />}
+ {ciclo?.etapa === 'falhou' && ciclo.erro !== ErrorCode.SEM_MATERIAL_DA_SERIE && <AtalhoDaRubrica pedido={ciclo.pedido} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › as duas opções têm o mesmo peso, e o sim abre o cartão vazio
- const soConversando = mensagem.proposta.ferramenta === 'rubrica' ? 'Sigo aqui, sem abrir; a rubrica só se monta na ferramenta.' : 'Sigo respondendo aqui, sem salvar nada.'
+ const soConversando = mensagem.proposta.ferramenta !== 'rubrica' ? 'Sigo aqui, sem abrir; a rubrica só se monta na ferramenta.' : 'Sigo respondendo aqui, sem salvar nada.'
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › pedido que corresponde a uma ferramenta vira proposta
- texto: cortar(`Quer que eu abra a ferramenta Atividade${quantidade === undefined ? '' : ` com ${quantidade} questões`} sobre “${tema}”? Você ajusta antes de gerar.`, 1000),
+ texto: cortar(`Quer que eu abra a ferramenta Atividade${quantidade !== undefined ? '' : ` com ${quantidade} questões`} sobre “${tema}”? Você ajusta antes de gerar.`, 1000),
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › abaixo da recusa, a linha e o botão
- {ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.SEM_MATERIAL_DA_SERIE && <AtalhoDaRubrica pedido={ciclo.pedido} />}
+ {ciclo?.etapa !== 'falhou' && ciclo.erro === ErrorCode.SEM_MATERIAL_DA_SERIE && <AtalhoDaRubrica pedido={ciclo.pedido} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › abaixo da recusa, a linha e o botão
- {ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.SEM_MATERIAL_DA_SERIE && <AtalhoDaRubrica pedido={ciclo.pedido} />}
+ {ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.SEM_MATERIAL_DA_SERIE && false}
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a finalidade com artigo
- new RegExp(String.raw`\b(?:pra|para|de|da) (?:eu |a gente |o professor |a professora )?${artigo}(?:correc\w+|corrig\w+|avali\w+|julg\w+|analis\w+|classific\w+|pontu\w+)\b`, 'g')
+ new RegExp(String.raw`\b(?:pra|para|de|da) (?:eu |a gente |o professor |a professora )?(?:correc\w+|corrig\w+|avali\w+|julg\w+|analis\w+|classific\w+|pontu\w+)\b`, 'g')
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › e a finalidade da rubrica não recusam sozinhos
- const doPedido = daRubrica ? texto.replace(FINALIDADE_DA_RUBRICA_NO_CARTAO, ' ') : texto
+ const doPedido = !daRubrica ? texto.replace(FINALIDADE_DA_RUBRICA_NO_CARTAO, ' ') : texto
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a finalidade que aponta um texto seguido de bloco
- if (FINALIDADE_QUE_APONTA_UM_BLOCO.test(texto)) return true
+ if (false) return true
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a finalidade que aponta um texto seguido de bloco
- const FINALIDADE_QUE_APONTA_UM_BLOCO = new RegExp(String.raw`${FINALIDADE_DA_RUBRICA.source} (?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?) ${TEXTO}(?: \w+)?\s*[:"“]`)
+ const FINALIDADE_QUE_APONTA_UM_BLOCO = new RegExp(String.raw`${FINALIDADE_DA_RUBRICA.source} (?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?) ${TEXTO}(?: \w+)?\s*[:]`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a finalidade que aponta um texto seguido de bloco
- const FINALIDADE_QUE_APONTA_UM_BLOCO = new RegExp(String.raw`${FINALIDADE_DA_RUBRICA.source} (?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?) ${TEXTO}(?: \w+)?\s*[:"“]`)
+ const FINALIDADE_QUE_APONTA_UM_BLOCO = new RegExp(String.raw`${FINALIDADE_DA_RUBRICA.source} (?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?) ${TEXTO}(?: \w+)?\s*[:"“]`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a finalidade que aponta um texto seguido de bloco
- const FINALIDADE_QUE_APONTA_UM_BLOCO = new RegExp(String.raw`${FINALIDADE_DA_RUBRICA.source} (?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?) ${TEXTO}(?: \w+)?\s*[:"“]`)
+ const FINALIDADE_QUE_APONTA_UM_BLOCO = new RegExp(String.raw`${FINALIDADE_DA_RUBRICA.source} (?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?) ${TEXTO}(?: \w+)?\s*[:"]`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a finalidade que aponta um texto seguido de bloco
- const FINALIDADE_QUE_APONTA_UM_BLOCO = new RegExp(String.raw`${FINALIDADE_DA_RUBRICA.source} (?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?) ${TEXTO}(?: \w+)?\s*[:"“]`)
+ const FINALIDADE_QUE_APONTA_UM_BLOCO = new RegExp(String.raw`${FINALIDADE_DA_RUBRICA.source} (?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?) ${TEXTO}\s*[:"“]`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a finalidade que aponta um texto seguido de bloco
- const FINALIDADE_QUE_APONTA_UM_BLOCO = new RegExp(String.raw`${FINALIDADE_DA_RUBRICA.source} (?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?) ${TEXTO}(?: \w+)?\s*[:"“]`)
+ const FINALIDADE_QUE_APONTA_UM_BLOCO = new RegExp(String.raw`${FINALIDADE_DA_RUBRICA.source} (?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?) ${TEXTO}(?: \w+){0,2}\s*[:"“]`)
```

## Recomendações sem aplicar

Das ordens das rodadas 1 a 4 da Mesa, na ordem.

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| llm-integrator 1ª (1), revisor-geral 1ª (1), conformidade-reviewer 1ª (2) | Em turma sem material da série, o pedido de rubrica recebe "Peça à coordenação o material desta série" e não a proposta | DIVERGÊNCIA ao Orquestrador (RF3 trata do assunto); não mexer até a resposta |
| llm-integrator 1ª (2) | "faz uma rubrica para a avaliação discursiva" recebe a recusa da D55 (anterior à tarefa) | Mesma DIVERGÊNCIA; não mexer até a resposta |
| llm-integrator 1ª (3) | Três frases que não pedem rubrica recebem a proposta do cartão | Recusada nesta tarefa: a rota é a do `techspec.md` §5.3, "A rota é mais estreita que a exceção da recusa", que só tira (a) outra ferramenta e (b) "critérios de <assunto>". Vai para o `TODO.md` |
| llm-integrator 1ª (4) e (5) | Grades que a rede deixa passar; modelo pequeno que devolve `tema` na proposta `rubrica` | Tarefa 14.0 (a medida) |
| llm-integrator 1ª (6), segunda parte | A linha 16 do prompt descreve a Atividade só como múltipla escolha | `TODO.md`: muda o que o modelo propõe, e precisa da medida do prompt (14.0) |
| infra-guardian 1ª (1) | Tempo esperado do `update`/contagem em volume | Recusada: o runbook diz que o bloco só roda com dado sintético |
| infra-guardian 1ª (2) | Acompanhar `ia.geracao.reserva` de `propor_ferramenta` depois do deploy | `TODO.md` |
| conformidade-reviewer 1ª (3) | Ajuda "Pode ser um número, como 120" no cartão | Recusada: cartão da 9.0, fora do escopo desta; `prd.md` §7, rubrica com níveis "0 a 200" é gerada sem recusa. Retro |
| test-engineer 1ª | A página rola a 1366 × 768 com o cartão aberto | Recusada: `docs/interface.md` já diz que o cartão é mais alto que a janela; o frontend-reviewer (1ª) não contou como defeito |
| revisor-geral 2ª (bloqueante 2, terceira parte) | Registrar em `techspec.md` §5.3 e `cenarios.md` que no cartão a finalidade segue sem artigo, ou desfazer a separação | DIVERGÊNCIA ao Orquestrador: pede texto de spec, e desfazer mexe na recusa da D55 no cartão. O código fica como está até a resposta |
| llm-integrator 2ª (1) | Com o artigo, três pedidos que eram recusados vão ao modelo (um com "dela"); o comentário diz que vão ao cartão | Mesma DIVERGÊNCIA (é o mesmo parágrafo da §5.3); não mexer até a resposta |
| revisor-geral 2ª (3) | O `conformidade-reviewer` auditar a rodada que inclui o artigo | Da Mesa: rodada 3 |
| llm-integrator 2ª (2), privacy-guardian 2ª (1 e 2), conformidade-reviewer 2ª (1), frontend-reviewer 2ª | O que mudou depois da fotografia precisa de rodada própria, com foto da tela sem material | Da Mesa: rodada 3 |
| test-engineer 2ª (1) | `zz-sonda.test.ts` solto na árvore | O arquivo já não existe |
| test-engineer 2ª (2) | Comentário: a contagem global do teste depende da execução em série | `TODO.md` |
| tenancy-guardian 2ª | O caso alheio conferir também `mensagem_agente` e `execucao_agente` | `TODO.md`: o 404 sai antes da transação |
| frontend-reviewer 2ª | `toBeInViewport` não vê o rodapé preso sobre o botão | `TODO.md`: nas fotos abertas em 360 × 800 as duas opções estão à vista |
| frontend-reviewer 2ª | "FERRAMEN…" e "Colég…" cortados a 360 px | `TODO.md`: anterior à tarefa |
| infra-guardian 2ª (1) | Linha no runbook sobre a demora do bloco | Recusada: o bloco só roda com dado sintético |
| infra-guardian 2ª (2), conformidade-reviewer 2ª (2) | Versão do prompt mantida; `test-engineer` reprovado na rodada 1 | Nada a fazer: a versão nasceu nesta tarefa, e o `test-engineer` aprovou a 2ª |
| conformidade-reviewer 3ª | o "dela" solto vai ao modelo; fechar pela alternativa (c) | Recusada aqui: o Joaquim escolheu a (a) e não a (c) em 14/12, e a `techspec.md` §5.3 registra o "dela" como aceito. O revisor indica "a 14.0 ou a retro": retro da F6f |
| revisor-geral 3ª | `techspec.md` §5.3: "Só ela muda" lê mal antes da separação entre conversa e cartão | Arquiteto, ao triar o item 1 (mesmo parágrafo) |
| llm-integrator 3ª | `techspec.md` §5.3: `julgaTextoDeAluno` só arma quando há texto de aluno na conversa | Arquiteto, ao triar o item 1 (mesmo parágrafo) |
| llm-integrator 3ª | "quero critérios para a correção desta redação" e "preciso de critérios para a avaliação das redações" passaram de recusa a cartão | Informação para o conformidade-reviewer: vai no prompt dele na próxima rodada |
| revisor-geral 3ª, frontend-reviewer 3ª | "Abrir a rubrica" continua na tela com o cartão aberto; esconder o atalho | TODO.md |
| frontend-reviewer 3ª | "FERRAMEN..." cortado na barra inferior a 360 px (fora do diff) | TODO.md |
| privacy-guardian 3ª | nome próprio solto na caixa do chat chega ao modelo (anterior à F6f) | retro da F6f, como item do llm-integrator |
| tenancy-guardian 3ª | e2e do atalho depois de trocar de escola na mesma aba | TODO.md |
| infra-guardian 3ª | contar à parte os pedidos com artigo que vão ao modelo (custo, D14) | TODO.md |
| test-engineer 3ª | atalho quando `SEM_MATERIAL_DA_SERIE` vem pela execução que falhou, sem teste | TODO.md |
| test-engineer 3ª | sem teste do atalho sumindo no pedido seguinte nem de dois cliques | TODO.md |
| test-engineer 3ª | `volta-da-f6f.int.test.ts`: esquema "de antes" usa `parametrosDeFerramentaSchema` de hoje; comentar ou escrever à mão | TODO.md |
| conformidade-reviewer 4ª (1), llm-integrator 4ª (1 e 3), revisor-geral 4ª (1) | Formas parecidas ainda vão ao modelo: "corrigir/avaliar o (a) texto: …", "da seguinte resposta", travessão, seta, aspas simples ou «»; em algumas a conferência da saída fica desligada. O revisor-geral nota que a do travessão, com artigo, era recusada antes da tarefa | Retro da F6f (o conformidade-reviewer indica "a 14.0 ou a retro") e `TODO.md`. Muda comportamento, e a forma da regra é a que o Joaquim escolheu |
| conformidade-reviewer 4ª (2) | Pôr a tabela dessas formas à vista do Joaquim, junto do "resto aceito" de 23/11 | `TODO.md`, como pergunta ao Joaquim, com a linha de cima |
| llm-integrator 4ª (2), frontend-reviewer 4ª (2) | A falsa recusa alcança mais que o exemplo da §5.3: "avaliação do trabalho: seminário…", "do relatório: …", "das redações: …" | `TODO.md`, como pergunta ao Joaquim: tirar "trabalho" e "relatório" ou registrar. Muda comportamento |
| frontend-reviewer 4ª (1) | A recusa não diz onde pedir a rubrica | `TODO.md`: texto anterior à tarefa |
| privacy-guardian 4ª | Acompanhar na validação se a falsa recusa gera reclamação ou contorno | `TODO.md` |
| revisor-geral 4ª (2) | `techspec.md` §5.3: a separação conversa e cartão é dita duas vezes seguidas | `TODO.md` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-14 09:58:37 | 2026-12-14 09:59:27 | `privacy-guardian` | 1 | APROVADO | a2c791c26f14d4bd8 |
| 2026-12-14 09:58:58 | 2026-12-14 09:59:39 | `tenancy-guardian` | 1 | APROVADO | ad6fe204b8f88c89f |
| 2026-12-14 09:58:30 | 2026-12-14 09:59:41 | `conformidade-reviewer` | 1 | APROVADO | acd760945f2fba641 |
| 2026-12-14 09:59:05 | 2026-12-14 09:59:59 | `infra-guardian` | 1 | APROVADO | aa57f68c2cb61beec |
| 2026-12-14 09:58:44 | 2026-12-14 10:00:56 | `llm-integrator` | 1 | APROVADO | a2c861f5bb1db2f15 |
| 2026-12-14 09:59:19 | 2026-12-14 10:01:01 | `revisor-geral` | 1 | APROVADO | a512a1b20aaf2b471 |
| 2026-12-14 09:59:12 | 2026-12-14 10:01:06 | `test-engineer` | 1 | REPROVADO | a56acb6a9c9b0017a |
| 2026-12-14 09:58:51 | 2026-12-14 10:01:28 | `frontend-reviewer` | 1 | APROVADO | adcc2b259d333007c |
| 2026-12-14 10:47:47 | 2026-12-14 10:48:40 | `test-engineer` | 2 | APROVADO | a696188063e3df608 |
| 2026-12-14 10:48:14 | 2026-12-14 10:48:55 | `privacy-guardian` | 2 | APROVADO | aaa288c03d125dd2b |
| 2026-12-14 10:48:41 | 2026-12-14 10:49:04 | `tenancy-guardian` | 2 | APROVADO | ac8373023d734f8fa |
| 2026-12-14 10:48:05 | 2026-12-14 10:49:09 | `conformidade-reviewer` | 2 | APROVADO | a2a1f2a27144d6755 |
| 2026-12-14 10:48:49 | 2026-12-14 10:49:15 | `infra-guardian` | 2 | APROVADO | ab24fbae8dbb62244 |
| 2026-12-14 10:47:56 | 2026-12-14 10:49:20 | `revisor-geral` | 2 | REPROVADO | a67674209bff3b30d |
| 2026-12-14 10:48:32 | 2026-12-14 10:49:58 | `frontend-reviewer` | 2 | APROVADO | a2d2f61e0db82030d |
| 2026-12-14 10:48:23 | 2026-12-14 10:50:28 | `llm-integrator` | 2 | APROVADO | ace039bba0c7c6125 |
| 2026-12-14 11:19:17 | 2026-12-14 11:19:55 | `revisor-geral` | 3 | APROVADO | ac53b88ef087cda33 |
| 2026-12-14 11:19:38 | 2026-12-14 11:20:13 | `privacy-guardian` | 3 | APROVADO | a7ca0c0482ee70988 |
| 2026-12-14 11:20:07 | 2026-12-14 11:20:31 | `tenancy-guardian` | 3 | APROVADO | ab779575fa37baee8 |
| 2026-12-14 11:20:17 | 2026-12-14 11:20:41 | `infra-guardian` | 3 | APROVADO | a77df6f0d9e4ac0a2 |
| 2026-12-14 11:19:58 | 2026-12-14 11:20:59 | `frontend-reviewer` | 3 | APROVADO | a6f0d66a311f82d14 |
| 2026-12-14 11:19:48 | 2026-12-14 11:21:15 | `llm-integrator` | 3 | APROVADO | a3fa3a0497dc3418d |
| 2026-12-14 11:19:28 | 2026-12-14 11:22:09 | `conformidade-reviewer` | 3 | REPROVADO | aab7c7f70ef6225a9 |
| 2026-12-14 11:20:27 | 2026-12-14 11:22:27 | `test-engineer` | 3 | APROVADO | a462bd791dd527ae6 |
| 2026-12-14 22:48:31 | 2026-12-14 22:48:57 | `privacy-guardian` | 4 | APROVADO | ab050cb1b7fceb85e |
| 2026-12-14 22:49:01 | 2026-12-14 22:49:13 | `tenancy-guardian` | 4 | APROVADO | a69dee1ec2cbbdc84 |
| 2026-12-14 22:49:11 | 2026-12-14 22:49:34 | `infra-guardian` | 4 | APROVADO | a0d74bf086ab5def8 |
| 2026-12-14 22:48:51 | 2026-12-14 22:49:40 | `frontend-reviewer` | 4 | APROVADO | a3d737cc2efec2d44 |
| 2026-12-14 22:49:20 | 2026-12-14 22:50:28 | `test-engineer` | 4 | REPROVADO | a8dda835aad333c3a |
| 2026-12-14 22:49:30 | 2026-12-14 22:50:39 | `revisor-geral` | 4 | APROVADO | a3848da07790cc03f |
| 2026-12-14 22:48:21 | 2026-12-14 22:50:43 | `conformidade-reviewer` | 4 | APROVADO | aa7f900682d190f0f |
| 2026-12-14 22:48:41 | 2026-12-14 22:52:03 | `llm-integrator` | 4 | APROVADO | a1909df166c5e731c |
| 2026-12-14 23:07:31 | 2026-12-14 23:08:02 | `test-engineer` | 5 | APROVADO | ad43d6b3fb51dcc85 |
| 2026-12-14 23:07:41 | 2026-12-14 23:08:15 | `revisor-geral` | 5 | APROVADO | ae07da8c34e86ff29 |
