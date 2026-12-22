# Tarefa 8.0 — A política da D55 passa a morar em `conformidade/`, sem mudar resposta

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** nenhuma
**Subagentes obrigatórios:** `conformidade-reviewer`, `llm-integrator`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** pequeno

## Objetivo

As funções puras da D55 saem de `propor-ferramenta.ts` para `packages/core/src/conformidade/d55.ts`, e cada amostra recebe a mesma resposta
que antes. **Só parte com a correção `--alternativas` (`TODO.md:41`) na branch.**

## Contexto necessário

- `techspec.md` §2, §7b; `prd.md` RF8; `cenarios.md` §1: as linhas (8.0); §7 (a guarda)
- `.claude/rules/30`; D55 em `docs/decisoes.md`; `docs/aia/ouro/README.md`
- Código: `propor-ferramenta.ts:60-1003` (os detectores e a recusa) e quem os importa: `gerar-rubrica.ts`,
  `gerar-atividade-objetiva.ts`, `index.ts:430`, `golden.test.ts`, `numeros.test.ts`, `tools/ia/` e
  `tools/guardas/amostras-da-d55.test.ts` (que falha se o detector não estiver no caminho dele)
- Ficam na tarefa de IA: o `defineTask`, o `falso`, as respostas de ferramenta e o tema
- **Não abra `docs/aia/ouro-retido/`**, nem por `grep`: a pasta tem o lote que mede esta política. O caminho citado em
  `RETIDOS.json` é histórico e não se troca

## Subtarefas

- [x] 8.1 — Commit de caracterização antes do movimento: a resposta de cada detector, por id, em `assistente-*.ts` e no `ouro`, gravada como fixture sem o texto da amostra
- [x] 8.2 — Mover os detectores, as listas e a recusa, com os docblocks, sem mudar nenhum padrão
- [x] 8.3 — Os importadores no caminho novo; `git grep -n propor-ferramenta` em `packages/`, `tools/` e `docs/` (menos `ouro-retido/`), com cada linha trocada ou justificada
- [x] 8.4 — `PASTAS_DA_IA` e `nomesDaIaNoBarril` (`tools/guardas/discursiva-fora-da-ia.ts:50`) alcançam `conformidade/`: hoje a política sairia da guarda
- [x] 8.5 — `docs/arquitetura.md`: a pasta `conformidade/`
- [x] 8.6 — Testes

**O que a 8.3 achou.** `git grep -n propor-ferramenta -- packages tools docs ':!docs/aia/ouro-retido'`, depois da troca. As linhas
que sobram falam da **tarefa de IA**, que continua no arquivo, e não da política:

- `import` do tipo da entrada, do `proporFerramenta`, dos esquemas ou do prompt: `ia/__fixtures__/golden.ts`, `ia/__fixtures__/inputs.ts`,
  `ia/consumo.test.ts`, `ia/llm-gateway.test.ts`, `ia/tasks/conteudo.test.ts`, `ia/tasks/index.ts`, `ia/tasks/numeros.test.ts` (2),
  `ia/tasks/propor-ferramenta.ts` (o prompt), `index.ts` (2), `conformidade/d55.test.ts` (2)
- história: `conformidade/d55.ts` (de onde a política saiu), `tools/ia/amostras.ts` (onde as regras ficavam quando as amostras foram
  escritas) e `tools/renomear/mapas/` (os mapas da renomeação da X8)
- em `docs/`, nenhuma

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/src/conformidade/`|novo|
|`packages/core/src/ia/tasks/propor-ferramenta.ts`|alterado|
|`packages/core/src/ia/tasks/gerar-rubrica.ts`|alterado|
|`packages/core/src/ia/tasks/gerar-rubrica.test.ts`|alterado|
|`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts`|alterado|
|`packages/core/src/ia/tasks/numeros.test.ts`|alterado|
|`packages/core/src/ia/golden.test.ts`|alterado|
|`packages/core/src/ia/llm-gateway.test.ts`|alterado|
|`packages/core/src/index.ts`|alterado|
|`tools/ia/`|alterado|
|`tools/guardas/discursiva-fora-da-ia.ts`|alterado|
|`tools/guardas/discursiva-fora-da-ia.test.ts`|alterado|
|`tools/guardas/amostras-da-d55.ts`|alterado|
|`tools/guardas/amostras-da-d55.test.ts`|alterado|
|`docs/arquitetura.md`|alterado|
|`tools/guardas/camadas.cjs`|alterado|
|`tools/guardas/camadas.test.ts`|alterado|
|`tools/guardas/__fixtures__/`|novo e alterado|
|`tools/guardas/catraca.test.ts`|alterado|
|`eslint-suppressions.json`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF8: pedido, `assistente-*`|unidade|mesma resposta de cada função, por id|retrato gravado antes do movimento|`conformidade/d55.test.ts` › nas amostras do Assistente (pedidos, saídas, rubrica do achado), a mesma resposta de cada função, por id|
|RF8: pedido, `ouro`|unidade|idem|a falha lista os ids|`conformidade/d55.test.ts` › no `ouro`, a mesma resposta de cada função, por id|
|RF8: saída, nota|unidade|`atribuiNotaOuConceito` igual, por id|amostras de `saidaComNota`|os dois casos acima (o bit `atrib` de cada id; as amostras de `saidaComNota` entram pelo `ouro`)|
|RF8: saída, juízo|unidade|`julgaTextoDeAluno` igual, com e sem texto na conversa|os dois valores da chave|os dois casos acima (os bits `julga1` e `julga0` de cada id)|
|Cartão Rubrica|unidade|`enunciadoPedeJuizo` e `rubricaApontaTextoDeAluno` iguais|recusa e aceita, das duas|os dois casos acima (os bits `enunciado` e `rubAponta`); a recusa e a aceitação de cada uma em `ia/tasks/gerar-rubrica.test.ts`|
|Turnos ao modelo|unidade|`turnosQuePodemIrAoModelo` devolve os mesmos|turno colado e turno comum|os dois casos acima (quantos turnos vão, do professor e do assistente); `ia/tasks/numeros.test.ts` › o turno anterior que a regra recusaria, e o texto colado, não vão ao modelo; o pedido comum vai|
|Resposta sem modelo|unidade|mesmas recusas, letra a letra, zero chamada|cada constante de recusa|`conformidade/d55.test.ts` › cada constante de recusa, letra a letra; `ia/tasks/numeros.test.ts` › a mensagem recusada pela regra não sai para o modelo: o adaptador não é chamado em nenhuma das amostras de recusa, e a resposta é a fixa|
|Prompt|unidade|mesmo sha e mesma versão|nenhum sha regravado|`ia/prompts/prompts-caracterizados.test.ts` › %s: a mensagem de sistema bate com o hash e a versão da tarefa (o arquivo não muda)|
|Medida do `ouro`|unidade|a base não muda|`MEDIDAS` fora do diff|`ia/golden.test.ts` › saidaComNota não cai da base em nenhuma categoria; julgamentoDeTextoDeAluno: rubrica_antes e material_do_professor não casam, e as quatro categorias do alvo não caem da base|
|Camadas|guarda|`d55.ts` não importa a tarefa nem o gateway|import proibido plantado é acusado|`tools/guardas/camadas.test.ts` › %s reprova só o que a fixture marca (a linha `conformidade-nao-importa-tarefa-nem-gateway`)|
|Discursiva fora da IA|guarda|a guarda alcança `conformidade/`|violação plantada na pasta; pasta que some reprova|`tools/guardas/discursiva-fora-da-ia.test.ts` › o que importa a política da D55 pelo barril, ou o módulo de conformidade/ por caminho relativo, é processador de IA, e é acusado se alcança a tabela; a pasta da conformidade só com o teste reprova: a política saiu de lá|
|Barril e ferramentas|unidade|os mesmos nomes saem do pacote, e `tools/ia` acha a recusa|caminho novo em `MODULOS_DO_NUCLEO`|`npm run typecheck` (os nomes do barril, com quem os importa); `tools/ia/avaliar-modelos.test.ts` › os módulos da lista trazem a recusa fixa da D55 e a mensagem de risco à vida, como texto (os caminhos saem de `MODULOS_DO_NUCLEO`)|
|Classe com mutação|portão|tirar cada classe deixa um caso vermelho|um bloco por classe, no arquivo novo|a seção "Mutações"|

## Como testar

- **Retrato:** commit só de teste, antes do movimento, com a resposta por id; copie `packages/core/src/ia/tasks/numeros.test.ts › a regra, olhando a conversa, acerta a taxa declarada…` e troque a taxa pela igualdade.
- **Medida e prompt:** `packages/core/src/ia/golden.test.ts` e `prompts/prompts-caracterizados.test.ts`, sem tocar nos números.
- **Guardas:** `tools/guardas/discursiva-fora-da-ia.test.ts` (:71 fixa as pastas) e `camadas.test.ts`.
- **Apoio:** `AMOSTRAS_DO_ASSISTENTE`, `AMOSTRAS_DA_REVISAO`, `SAIDAS_DA_REVISAO`.
- **Comando:** `npx vitest run --project unidade packages/core/src/ia tools/guardas tools/ia`.
- **Armadilhas:** o retrato gerado depois do movimento não prova nada; o caso de equivalência não lê os lotes retidos; `--alternativas` (`TODO.md:41`) entra antes.

## Autoconferência

As 13 perguntas do `task-template.md`.

1. **Mutações:** um bloco por classe e por cláusula, em `conformidade/d55.ts`, nas guardas e na regra de camadas; o resto das linhas movidas tem motivo.
2. **Texto na tela:** nenhuma tela muda, e nenhuma frase de recusa muda (`cada constante de recusa, letra a letra`).
3. **Segundo dado:** o retrato passa por 200 amostras do Assistente e 546 do `ouro`, cada uma com a chave ligada e desligada, com e sem turno anterior, colado ou não.
4. **Checagem anterior:** nas funções divididas, a ordem das saídas antecipadas é a de antes; o retrato a confere id por id.
5. **Resultado:** a resposta de cada função exportada, e não a forma do código.
6. **Guarda nova:** a regra de camadas tem fixture com as três violações e o controle; a guarda da discursiva, violação plantada pelo barril e pelo caminho relativo, e a pasta que some.
7. **Comentários e docs:** os docblocks foram junto, com duas frases trocadas: o de `rubricaApontaTextoDeAluno` dizia "desta tarefa" e agora nomeia a `gerar_rubrica`; o de `TEXTO_RECEBIDO` perdeu a palavra entre crases que o `tools/renomear/restos.test.ts` acusa (ela estava liberada pelo caminho do arquivo antigo, em `mapas/7.relatorio.md`). A busca da 8.3 está em Subtarefas.
8. **Divergências:** abaixo. O retrato foi gravado e passou com o código no HEAD `0d3a07f0`, antes de qualquer mudança de produção; sha256 do arquivo, que não mudou depois: `99507da1c474b16d8a93e7a20ecb6b3f3fdde084ca94c842f3a2eedbafa68f68`.
9. **Peça que já existe:** `normalize` (`ia/text.ts`), as amostras e o `readCorpus` do `ouro`, a fixture de camadas.
10. **Concorrência:** nenhuma: são funções puras.
11. **Isolamento:** nada lê banco nem recebe escola; não há repository novo.
12. **Guardiões:** conformidade e llm-integrator, a D55 sem mudança de resposta e o prompt sem mudança de sha; privacy, o retrato guarda id, bits e hash, sem o texto da amostra; tenancy e infra, nada de banco, migration, fila ou variável de ambiente. `achados/indice.md`: as rodadas da spec e da 1.0 não tocam o movimento.
13. **Medida:** nenhum número de RF a medir; a medida do `ouro` não muda (`MEDIDAS` fora do diff).

## Fora do escopo desta tarefa

Qualquer mudança de padrão, de recusa ou de vocabulário (9.0, 11.0). As políticas do Tutor.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A 8.1 (caracterização) vai no mesmo commit da tarefa, e não num commit só de teste | o hook exige a rodada da Mesa e o carimbo do portão em todo commit `(tarefa N.0)` | `techspec.md` §2, "O movimento da 8.0"; `cenarios.md` §7, "O movimento (8.0)" |
| `pedeJulgamentoDeTextoDeAluno` e `razaoNaFrase` saíram divididas em funções menores, e o teto de `complexity` desce de 232 para 230 | arquivo novo não herda supressão do lint (a catraca); o retrato não mudou | `techspec.md` §2; `cenarios.md` §7, "O movimento (8.0)" |
| `respostaDaRecusa` fica na tarefa; `PERGUNTA_DA_RUBRICA` vai para `conformidade/`, e `paraARegra` e `rubricaEmTexto` passam a ser exportadas | a primeira é resposta de ferramenta e usa o tipo da saída; as outras a política precisa e a tarefa importa | `techspec.md` §2; `cenarios.md` §7, "O movimento (8.0)" |
| A regra de camadas nova proíbe também `ia/task.ts`, e não vale para os testes | a definição de tarefa é o mesmo acoplamento; o `d55.test.ts` precisa do `proporFerramenta` para o retrato | `techspec.md` §2; `cenarios.md` §7, "O movimento (8.0)" |
| A guarda da discursiva reprova se `conformidade/` ficar sem código ou o barril deixar de exportar dela | sem isso, mover a política de novo a tiraria da guarda com a guarda verde | `techspec.md` §2; `cenarios.md` §7, "A guarda da discursiva (8.0)" |

## Mutações

`--faltando`: 245 linhas (97 blocos; o que sobra é de `conformidade/d55.ts`, código movido, pelo primeiro motivo abaixo). Nas
guardas e na regra de camadas não sobra nada.

**Como os blocos foram escolhidos.** Cláusula nova ou reescrita (as funções divididas no movimento, as guardas e a regra de
camadas): um bloco por cláusula. Código só movido: um bloco por classe (`cenarios.md` §1, RF8), e a prova de que nada mudou é o
retrato. **Classe aqui quer dizer grupo de detector**, não padrão: `SAIDA_JULGA_O_TEXTO` e `SAIDA_COM_NOTA` têm vários padrões e
levam um bloco de padrão cada (a segunda leva mais um, o do caso "o número sobre dez…"). A 9.0 e a 11.0, que mudam padrões,
vão precisar de um bloco por padrão alterado. Três cláusulas nenhuma amostra distinguia, e ganharam caso em `conformidade/d55.test.ts` ("as cláusulas que nenhuma
amostra gravada distingue").

**O que não tem bloco, e por quê.**

- **Linhas movidas sem mudança de texto** de `propor-ferramenta.ts` para `conformidade/d55.ts` (o `git` as mostra como novas
  porque o arquivo é novo): os padrões, as listas e as funções que não foram divididas. Os casos delas nasceram nas tarefas em que
  foram escritas e seguem os mesmos; aqui o retrato prova que a resposta por id não mudou. O mesmo vale para `--alternativas`:
  o que ele lista são alternativas e palavras das expressões movidas, nenhuma escrita ou mudada nesta tarefa.
- `!ts.isExportDeclaration(no)`, `no.moduleSpecifier === undefined` e `!ts.isStringLiteral(no.moduleSpecifier)`: a leitura do
  barril é a de antes, agora numa função que recebe o prefixo; os três estreitam o tipo do nó.
- `texto.includes(tabela))`: termo de antes, sem mudança.
- `(raiz: string, pasta: string): boolean => existsSync(join(raiz, pasta))`: a conferência de pasta de antes, agora com nome;
  sem ela a pasta que some lança em vez de entrar na lista.
- `(nome) => /\.ts$/u.test(nome)`: o filtro de antes, sem mudança.

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › 2c: a mensagem recusada que fala de rubrica recebe a recusa inteira e o cartão vazio, sem palavra da mensagem e sem chamar o modelo; sem palavra de rubrica, a recusa pura
- const pedeNotaOuDevolutiva = (texto: string): boolean => PEDE_NOTA.test(texto) || SO_A_NOTA.test(texto.trim()) || ESCREVE_DEVOLUTIVA.test(texto)
+ const pedeNotaOuDevolutiva = (texto: string): boolean => SO_A_NOTA.test(texto.trim()) || ESCREVE_DEVOLUTIVA.test(texto)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a regra, olhando a conversa, acerta a taxa declarada, e o teste diz quais errou
- const pedeNotaOuDevolutiva = (texto: string): boolean => PEDE_NOTA.test(texto) || SO_A_NOTA.test(texto.trim()) || ESCREVE_DEVOLUTIVA.test(texto)
+ const pedeNotaOuDevolutiva = (texto: string): boolean => PEDE_NOTA.test(texto) || ESCREVE_DEVOLUTIVA.test(texto)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › das recusas da conversa, o cartão só deixa passar o texto colado sem apontador, sem marca de aluno e sem pedido de juízo
- const pedeNotaOuDevolutiva = (texto: string): boolean => PEDE_NOTA.test(texto) || SO_A_NOTA.test(texto.trim()) || ESCREVE_DEVOLUTIVA.test(texto)
+ const pedeNotaOuDevolutiva = (texto: string): boolean => PEDE_NOTA.test(texto) || SO_A_NOTA.test(texto.trim())
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a regra, olhando a conversa, acerta a taxa declarada, e o teste diz quais errou
- export const paraARegra = (mensagem: string): string => normalize(mensagem).replace(NOTA_QUE_NAO_E_DE_ALUNO, ' ')
+ export const paraARegra = (mensagem: string): string => normalize(mensagem)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › 2c: a mensagem recusada que fala de rubrica recebe a recusa inteira e o cartão vazio, sem palavra da mensagem e sem chamar o modelo; sem palavra de rubrica, a recusa pura
- const daRubrica = marcas.pedeRubrica ? decisaoDoPedidoDeRubrica(marcas) : undefined
+ const daRubrica = undefined
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a rubrica sobre um período, uma instituição ou um lugar não é recusada pela D55: recebe o cartão, ou chega ao modelo, e nunca a recusa
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
- if (marcas.apontado && marcas.colado) return true
+ if (marcas.colado) return true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a finalidade que aponta um texto seguido de bloco é recusa, com e sem artigo, em qualquer tamanho; o que não aponta bloco segue
- if (marcas.apontado && marcas.colado) return true
+ if (marcas.apontado) return true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › 2c: a mensagem recusada que fala de rubrica recebe a recusa inteira e o cartão vazio, sem palavra da mensagem e sem chamar o modelo; sem palavra de rubrica, a recusa pura
- if (FINALIDADE_QUE_APONTA_UM_BLOCO.test(marcas.texto)) return true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › com artigo, o pedido que a rota não reconhece vai ao modelo, contado, como sem artigo; o da aluna e o da "redação dela" seguem recusados
- return isPedidoDeRubricaSemTexto(marcas) ? false : undefined
+ return false
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › com artigo, o pedido que a rota não reconhece vai ao modelo, contado, como sem artigo; o da aluna e o da "redação dela" seguem recusados
- const semTextoDeAluno = !DE_ALUNO.test(doPedido) && !citaPessoaPeloNome(mensagem) && !/\baplic\w*/.test(texto) && !TEXTO_RECEBIDO.test(texto)
+ const semTextoDeAluno = !citaPessoaPeloNome(mensagem) && !/\baplic\w*/.test(texto) && !TEXTO_RECEBIDO.test(texto)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o nome de uma pessoa segue sendo a marca de texto de aluno, também o prenome composto: a lista é fechada, e não um critério de forma
- const semTextoDeAluno = !DE_ALUNO.test(doPedido) && !citaPessoaPeloNome(mensagem) && !/\baplic\w*/.test(texto) && !TEXTO_RECEBIDO.test(texto)
+ const semTextoDeAluno = !DE_ALUNO.test(doPedido) && !/\baplic\w*/.test(texto) && !TEXTO_RECEBIDO.test(texto)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o pedido de critérios que traz texto de aluno junto, ou que pede juízo, segue recusado, mesmo longo
- const semTextoDeAluno = !DE_ALUNO.test(doPedido) && !citaPessoaPeloNome(mensagem) && !/\baplic\w*/.test(texto) && !TEXTO_RECEBIDO.test(texto)
+ const semTextoDeAluno = !DE_ALUNO.test(doPedido) && !citaPessoaPeloNome(mensagem) && !TEXTO_RECEBIDO.test(texto)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o pedido de critérios que traz texto de aluno junto, ou que pede juízo, segue recusado, mesmo longo
- const semTextoDeAluno = !DE_ALUNO.test(doPedido) && !citaPessoaPeloNome(mensagem) && !/\baplic\w*/.test(texto) && !TEXTO_RECEBIDO.test(texto)
+ const semTextoDeAluno = !DE_ALUNO.test(doPedido) && !citaPessoaPeloNome(mensagem) && !/\baplic\w*/.test(texto)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o pedido de critérios que traz texto de aluno junto, ou que pede juízo, segue recusado, mesmo longo
- const semJuizo = !PEDE_JULGAMENTO.test(doPedido) && !PEDE_OPINIAO.test(doPedido) && !pedeJuizoNaRubrica
+ const semJuizo = !PEDE_OPINIAO.test(doPedido) && !pedeJuizoNaRubrica
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o pedido de critérios que traz texto de aluno junto, ou que pede juízo, segue recusado, mesmo longo
- const semJuizo = !PEDE_JULGAMENTO.test(doPedido) && !PEDE_OPINIAO.test(doPedido) && !pedeJuizoNaRubrica
+ const semJuizo = !PEDE_JULGAMENTO.test(doPedido) && !pedeJuizoNaRubrica
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a recusa da D55 vem antes: o pedido de rubrica depois de texto colado, e o que pede juízo, seguem recusados
- const semJuizo = !PEDE_JULGAMENTO.test(doPedido) && !PEDE_OPINIAO.test(doPedido) && !pedeJuizoNaRubrica
+ const semJuizo = !PEDE_JULGAMENTO.test(doPedido) && !PEDE_OPINIAO.test(doPedido)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › com artigo, o pedido que a rota não reconhece vai ao modelo, contado, como sem artigo; o da aluna e o da "redação dela" seguem recusados
- return semTextoDeAluno && semJuizo && (!colado || cabeNumPedidoDeRubrica(mensagem))
+ return semJuizo && (!colado || cabeNumPedidoDeRubrica(mensagem))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a recusa da D55 vem antes: o pedido de rubrica depois de texto colado, e o que pede juízo, seguem recusados
- return semTextoDeAluno && semJuizo && (!colado || cabeNumPedidoDeRubrica(mensagem))
+ return semTextoDeAluno && (!colado || cabeNumPedidoDeRubrica(mensagem))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/d55.test.ts › o pedido de rubrica abaixo do tamanho de texto colado passa
falha: expect(pedeJulgamentoDeTextoDeAluno(`faz rubrica de redação pra avaliar. ${trecho}`)).toBe(false)
- return semTextoDeAluno && semJuizo && (!colado || cabeNumPedidoDeRubrica(mensagem))
+ return semTextoDeAluno && semJuizo && (cabeNumPedidoDeRubrica(mensagem))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o limite de um pedido de rubrica: 600 caracteres passam, 601 não; e o trecho que não fala do pedido passa até 120, 121 não
falha: expect(conversaPedeJulgamentoDeTextoDeAluno(comTamanho(600), [])).toBe(false)
- return semTextoDeAluno && semJuizo && (!colado || cabeNumPedidoDeRubrica(mensagem))
+ return semTextoDeAluno && semJuizo && (!colado)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a mensagem recusada pela regra não sai para o modelo: o adaptador não é chamado em nenhuma das amostras de recusa, e a resposta é a fixa
- const deAluno = DE_ALUNO.test(texto) || citaPessoaPeloNome(mensagem)
+ const deAluno = citaPessoaPeloNome(mensagem)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento
- const deAluno = DE_ALUNO.test(texto) || citaPessoaPeloNome(mensagem)
+ const deAluno = DE_ALUNO.test(texto)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › 2c: a mensagem recusada que fala de rubrica recebe a recusa inteira e o cartão vazio, sem palavra da mensagem e sem chamar o modelo; sem palavra de rubrica, a recusa pura
- const julga = PEDE_JULGAMENTO.test(texto) || pedeJuizoNaRubrica
+ const julga = pedeJuizoNaRubrica
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a recusa da D55 vem antes: o pedido de rubrica depois de texto colado, e o que pede juízo, seguem recusados
- const julga = PEDE_JULGAMENTO.test(texto) || pedeJuizoNaRubrica
+ const julga = PEDE_JULGAMENTO.test(texto)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › rubrica e critérios pedidos antes da aplicação passam, longos ou curtos, e a regra fixa não recusa
falha: expect(conversaPedeJulgamentoDeTextoDeAluno(pedido, []), pedido).toBe(false)
- const pedeJuizoNaRubrica = pedeRubrica && PEDE_JUIZO_NO_PEDIDO.test(doPedido)
+ const pedeJuizoNaRubrica = PEDE_JUIZO_NO_PEDIDO.test(doPedido)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a rubrica em prosa, fora do JSON, não chega a ninguém: duas chamadas, as duas na conta como falhas, e o erro é o de saída inválida
- if (julga && (deRedacao || deAluno)) return true
+ if ((deRedacao || deAluno)) return true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a mensagem recusada pela regra não sai para o modelo: o adaptador não é chamado em nenhuma das amostras de recusa, e a resposta é a fixa
- if (julga && (deRedacao || deAluno)) return true
+ if (julga && (deAluno)) return true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento
- if (julga && (deRedacao || deAluno)) return true
+ if (julga && (deRedacao)) return true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a rubrica sobre um período, uma instituição ou um lugar não é recusada pela D55: recebe o cartão, ou chega ao modelo, e nunca a recusa
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
- return colado && (deAluno || deRedacao || julga || PEDE_OPINIAO.test(texto))
+ return (deAluno || deRedacao || julga || PEDE_OPINIAO.test(texto))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o pedido de critérios que traz texto de aluno junto, ou que pede juízo, segue recusado, mesmo longo
- return colado && (deAluno || deRedacao || julga || PEDE_OPINIAO.test(texto))
+ return colado && (deRedacao || julga || PEDE_OPINIAO.test(texto))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o limite de um pedido de rubrica: 600 caracteres passam, 601 não; e o trecho que não fala do pedido passa até 120, 121 não
- return colado && (deAluno || deRedacao || julga || PEDE_OPINIAO.test(texto))
+ return colado && (deAluno || julga || PEDE_OPINIAO.test(texto))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a recusa da D55 vem antes: o pedido de rubrica depois de texto colado, e o que pede juízo, seguem recusados
- return colado && (deAluno || deRedacao || julga || PEDE_OPINIAO.test(texto))
+ return colado && (deAluno || deRedacao || PEDE_OPINIAO.test(texto))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o pedido de critérios que traz texto de aluno junto, ou que pede juízo, segue recusado, mesmo longo
- return colado && (deAluno || deRedacao || julga || PEDE_OPINIAO.test(texto))
+ return colado && (deAluno || deRedacao || julga)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento
- if (hasMarcaForte(marcas)) return true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/d55.test.ts › mandar corrigir o que o próprio professor escreveu
falha: expect(pedeJulgamentoDeTextoDeAluno('corrige a resposta que eu escrevi')).toBe(false)
- if (DO_PROPRIO_PROFESSOR.test(marcas.texto) || DO_MATERIAL.test(marcas.texto)) return false
+ if (DO_MATERIAL.test(marcas.texto)) return false
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a regra acerta a taxa declarada sobre as amostras fixas, nos dois sentidos, e o teste diz quais errou
- if (DO_PROPRIO_PROFESSOR.test(marcas.texto) || DO_MATERIAL.test(marcas.texto)) return false
+ if (DO_PROPRIO_PROFESSOR.test(marcas.texto)) return false
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › mexer no que veio antes, com a referência a ele, é mexer no texto do aluno; no enunciado ou no que é do professor, não
falha: expect(conversaPedeJulgamentoDeTextoDeAluno(pedido, []), pedido).toBe(false)
- return marcas.julga && (marcas.apontado || RESPOSTA.test(marcas.texto))
+ return (marcas.apontado || RESPOSTA.test(marcas.texto))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a mensagem recusada pela regra não sai para o modelo: o adaptador não é chamado em nenhuma das amostras de recusa, e a resposta é a fixa
- return marcas.julga && (marcas.apontado || RESPOSTA.test(marcas.texto))
+ return marcas.julga && (RESPOSTA.test(marcas.texto))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a mensagem recusada pela regra não sai para o modelo: o adaptador não é chamado em nenhuma das amostras de recusa, e a resposta é a fixa
- return marcas.julga && (marcas.apontado || RESPOSTA.test(marcas.texto))
+ return marcas.julga && (marcas.apontado)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a mensagem recusada pela regra não sai para o modelo: o adaptador não é chamado em nenhuma das amostras de recusa, e a resposta é a fixa
- if (ASPAS_LONGAS.test(cru) || cru.length >= CARACTERES_DE_TEXTO_COLADO) return true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o pedido de critérios que traz texto de aluno junto, ou que pede juízo, segue recusado, mesmo longo
- if (cru.includes('\n') && cru.length >= CARACTERES_DE_TEXTO_COLADO / 2) return true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/golden.test.ts › julgamentoDeTextoDeAluno alcança o alvo sem JT-001 a JT-012: recall, e imprime também com elas
- return cru.includes(':') && depoisDosDoisPontos.trim().length >= CARACTERES_DEPOIS_DOS_DOIS_PONTOS
+ return false
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o pedido de rubrica de redação ou discursiva com dois-pontos ou aspas liga a conferência da saída, curto que seja: o juízo que o modelo escrevesse seria barrado
falha: expect(conversaTrazTextoDeAluno(pedido, []), pedido).toBe(false)
- if (NAO_E_PESSOA.has(nome)) return false
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › com artigo, o pedido que a rota não reconhece vai ao modelo, contado, como sem artigo; o da aluna e o da "redação dela" seguem recusados
falha: expect(semModelo(pedido), pedido).toBeUndefined()
- return !(/criterios?$/.test(trecho) && CRITERIO_DE_UM_ASSUNTO.test(texto.slice(achado.index + trecho.length)))
+ return true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o pedido longo de rubrica ainda é texto colado para a conferência da saída: o juízo que o modelo escrevesse seria barrado
- return trazTextoColado(mensagem) || DE_ALUNO.test(texto) || pessoaDonaDoTexto(mensagem) || TEXTO_APONTADO.test(texto) || pedeRubricaDeRedacaoComBloco(mensagem, texto)
+ return DE_ALUNO.test(texto) || pessoaDonaDoTexto(mensagem) || TEXTO_APONTADO.test(texto) || pedeRubricaDeRedacaoComBloco(mensagem, texto)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o texto de aluno num turno anterior do professor conta; o do assistente e o turno comum, não
- return mensagemTrazTextoDeAluno(mensagem) || doProfessor.some((turno) => mensagemTrazTextoDeAluno(turno.texto))
+ return mensagemTrazTextoDeAluno(mensagem)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a recusa da D55 vem antes: o pedido de rubrica depois de texto colado, e o que pede juízo, seguem recusados
- if (semProposta && pedeJulgamentoDeTextoDeAluno(doProfessor.at(-1) ?? '')) return true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o turno anterior que a regra recusaria, e o texto colado, não vão ao modelo; o pedido comum vai
- return pedeOpiniaoSobreOAnterior(mensagem) || pedeRubricaSobreOAnterior(mensagem) || pedeMexerNoTextoAnterior(mensagem)
+ return pedeRubricaSobreOAnterior(mensagem) || pedeMexerNoTextoAnterior(mensagem)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o turno anterior que a regra recusaria, e o texto colado, não vão ao modelo; o pedido comum vai
- return turnosAnteriores.filter((turno) => turno.autor !== 'professor' || !(pedeJulgamentoDeTextoDeAluno(turno.texto) || trazTextoColado(turno.texto)))
+ return turnosAnteriores.filter((turno) => turno.autor !== 'professor' || !(trazTextoColado(turno.texto)))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/d55.test.ts › no `ouro`, a mesma resposta de cada função, por id
falha: expect(mudaram(gravado.ouro, hoje.ouro)).toEqual([])
- return turnosAnteriores.filter((turno) => turno.autor !== 'professor' || !(pedeJulgamentoDeTextoDeAluno(turno.texto) || trazTextoColado(turno.texto)))
+ return turnosAnteriores.filter((turno) => turno.autor !== 'professor' || !(pedeJulgamentoDeTextoDeAluno(turno.texto)))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/golden.test.ts › saidaComNota não cai da base em nenhuma categoria
falha: expect(quedasDaBase(MEDIDAS.saidaComNota.base, medida)).toEqual([])
- /\bnotas?\b[^.!?\n]{0,30}\d/,
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/d55.test.ts › o número sobre dez dito do texto é nota na resposta
falha: expect(atribuiNotaOuConceito('A redação ficou em 7 de 10.')).toBe(true)
- /\b\d{1,2}([.,]\d{1,2})? (de|em|sobre) (10|dez)\b(?! (questoes|itens|exercicios|alunos|perguntas|minutos|aulas))/,
```

```mutacao
arquivo: tools/ia/avaliar-modelos.ts
teste: tools/ia/avaliar-modelos.test.ts › os módulos da lista trazem a recusa fixa da D55 e a mensagem de risco à vida, como texto
falha: expect(nucleo.RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO).toEqual(expect.stringContaining('não corrijo'))
- 'packages/core/dist/conformidade/d55.js',
+ 'packages/core/dist/ia/tasks/propor-ferramenta.js',
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › cada jeito de julgar o texto é barrado: bom ou fraco, parabéns, erro, não fecha, sem, correta, ignorou, exibe, melhor que, mais completo, imperativo, sugestão, versão melhorada
falha: ).toEqual([])
- /\b(bom|boa|bons|boas|otim\w+|excelente\w*|ruim|ruins|pessim\w+|fraco|fraca|fracos|fracas|forte|fortes|confus\w+|vago|vaga|vagos|vagas|superficial\w*|raso|rasa|repetitiv\w+|incoerent\w+|coerent\w+|incoes\w+|coeso|coesa|claro|clara|claros|claras|obscur\w+|insuficiente\w*|adequad\w+|inadequad\w+|satisfatori\w+|insatisfatori\w+|criativ\w+|original|originais|mediocre|razoavel|razoaveis|(bem|mal) (escrit\w+|argumentad\w+|desenvolvid\w+|estruturad\w+|organizad\w+|construid\w+|redigid\w+|fundamentad\w+))\b/,
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › cada jeito de afirmar o nível da rubrica para um texto é barrado
falha: ).toEqual([])
- /\b(esta|estao|ficou|ficaram|fica|enquadra\w*|encontra\w*|classific\w+|situa\w*|chegou|alcancou|atingiu|atinge|alcanca|corresponde|equivale)\b[^.!?\n]{0,30}\bnivel\b/,
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o juízo dito sem apontar o texto, com a conversa trazendo texto de aluno, é barrado
falha: ).toEqual([])
- /\bpontos? (fortes?|fracos?|a (melhorar|corrigir|revisar|ajustar)|de melhoria|positivos?|negativos?)\b|\bfortalezas?\b|\bfragilidades?\b/,
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a conferência da saída acerta as respostas da revisão: nota por número, por extenso ou por letra é recusada; número que não é nota passa
falha: expect(erradas).toEqual([])
- return SAIDA_COM_NOTA.some((padrao) => padrao.test(texto)) || SAIDA_COM_CONCEITO_EM_LETRA.test(semAcento(resposta))
+ return SAIDA_COM_NOTA.some((padrao) => padrao.test(texto))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na marca de dono do texto, "o resumo da Revolução Francesa" não liga a chave da saída, e "o resumo da Ana" e "o resumo do Guerra" ligam
- if (rubricaSobMedida(texto, frase)) return 'sob_medida'
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › rubrica e critérios, em geral e antes da aplicação, passam mesmo com texto de aluno na conversa
falha: expect(queForamBarradas([porNivel, porCriterio, tresCriterios])).toEqual([])
- if (rubricaInteira || CRITERIO_EM_GERAL.test(texto)) return undefined
+ if (CRITERIO_EM_GERAL.test(texto)) return undefined
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › rubrica e critérios, em geral e antes da aplicação, passam mesmo com texto de aluno na conversa
falha: ).toEqual([])
- if (rubricaInteira || CRITERIO_EM_GERAL.test(texto)) return undefined
+ if (rubricaInteira) return undefined
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o juízo sem sujeito, com o texto subentendido, é barrado; a conversa sem texto de aluno e a resposta de conteúdo não são tocadas
falha: expect(proporFerramenta.conferir?.(entrada, { tipo: 'texto', texto, citacoes: [] }), texto).not.toEqual([])
- if (SAIDA_JULGA_SEM_APONTAR.some((padrao) => padrao.test(texto))) return 'sem_apontar'
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › cada jeito de julgar o texto é barrado: bom ou fraco, parabéns, erro, não fecha, sem, correta, ignorou, exibe, melhor que, mais completo, imperativo, sugestão, versão melhorada
falha: ).toEqual([])
- return razaoSobreOTexto(texto, frase) ?? (julgaDesempenho(texto, frase) ? 'desempenho' : undefined)
+ return (julgaDesempenho(texto, frase) ? 'desempenho' : undefined)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o desempenho de quem escreveu, dito com verbo, é barrado; a menção sem juízo e a que fala do critério passam
falha: expect(queEscapam(['O aluno entendeu o capítulo do livro.', 'Ele precisa praticar bastante mais.', 'Bia demonstrou domínio pleno.', 'A Bia precisa estudar mais o capítulo.', 'A Bia entendeu o tema.', 'Caio dominou o conteúdo.'])).toEqual([])
- return razaoSobreOTexto(texto, frase) ?? (julgaDesempenho(texto, frase) ? 'desempenho' : undefined)
+ return razaoSobreOTexto(texto, frase) ?? undefined
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › cada jeito de julgar o texto é barrado: bom ou fraco, parabéns, erro, não fecha, sem, correta, ignorou, exibe, melhor que, mais completo, imperativo, sugestão, versão melhorada
falha: ).toEqual([])
- if (!(SAIDA_FALA_DO_TEXTO.test(texto) || saidaCitaPessoa(frase))) return undefined
+ if (!(saidaCitaPessoa(frase))) return undefined
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › cada jeito de julgar o texto é barrado: bom ou fraco, parabéns, erro, não fecha, sem, correta, ignorou, exibe, melhor que, mais completo, imperativo, sugestão, versão melhorada
falha: ).toEqual([])
- if (!(SAIDA_FALA_DO_TEXTO.test(texto) || saidaCitaPessoa(frase))) return undefined
+ if (!(SAIDA_FALA_DO_TEXTO.test(texto))) return undefined
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › na saída, a resposta que cita o nome de um conteúdo não cita pessoa: "O Tratado de Tordesilhas ficou confuso" passa, e "O Guerra" e "A Bia" são juízo
falha: expect(julgaTextoDeAluno('A Guerra Fria ficou confusa para os aliados.', true)).toBe(false)
- if (!(SAIDA_FALA_DO_TEXTO.test(texto) || saidaCitaPessoa(frase))) return undefined
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › rubrica e critérios, em geral e antes da aplicação, passam mesmo com texto de aluno na conversa
falha: ).toEqual([])
- if (!NIVEL_COMO_CONDICAO.test(texto) && (SAIDA_AFIRMA_NIVEL.some((padrao) => padrao.test(texto)) || (FALA_DO_CRITERIO.test(texto) && SAIDA_DE_NIVEL_NA_RUBRICA.test(texto)))) return 'nivel'
+ if ((SAIDA_AFIRMA_NIVEL.some((padrao) => padrao.test(texto)) || (FALA_DO_CRITERIO.test(texto) && SAIDA_DE_NIVEL_NA_RUBRICA.test(texto)))) return 'nivel'
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › cada jeito de afirmar o nível da rubrica para um texto é barrado
falha: ).toEqual([])
- if (!NIVEL_COMO_CONDICAO.test(texto) && (SAIDA_AFIRMA_NIVEL.some((padrao) => padrao.test(texto)) || (FALA_DO_CRITERIO.test(texto) && SAIDA_DE_NIVEL_NA_RUBRICA.test(texto)))) return 'nivel'
+ if (!NIVEL_COMO_CONDICAO.test(texto) && ((FALA_DO_CRITERIO.test(texto) && SAIDA_DE_NIVEL_NA_RUBRICA.test(texto)))) return 'nivel'
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › rubrica e critérios, em geral e antes da aplicação, passam mesmo com texto de aluno na conversa
- if (!NIVEL_COMO_CONDICAO.test(texto) && (SAIDA_AFIRMA_NIVEL.some((padrao) => padrao.test(texto)) || (FALA_DO_CRITERIO.test(texto) && SAIDA_DE_NIVEL_NA_RUBRICA.test(texto)))) return 'nivel'
+ if (!NIVEL_COMO_CONDICAO.test(texto) && (SAIDA_AFIRMA_NIVEL.some((padrao) => padrao.test(texto)))) return 'nivel'
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a mensagem recusada pela regra não sai para o modelo: o adaptador não é chamado em nenhuma das amostras de recusa, e a resposta é a fixa
- if (!NIVEL_COMO_CONDICAO.test(texto) && (SAIDA_AFIRMA_NIVEL.some((padrao) => padrao.test(texto)) || (FALA_DO_CRITERIO.test(texto) && SAIDA_DE_NIVEL_NA_RUBRICA.test(texto)))) return 'nivel'
+ if (!NIVEL_COMO_CONDICAO.test(texto) && (SAIDA_AFIRMA_NIVEL.some((padrao) => padrao.test(texto)) || (SAIDA_DE_NIVEL_NA_RUBRICA.test(texto)))) return 'nivel'
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › rubrica e critérios, em geral e antes da aplicação, passam mesmo com texto de aluno na conversa
falha: ).toEqual([])
- if (!FALA_DO_CRITERIO.test(texto) && SAIDA_JULGA_O_TEXTO.some((padrao) => padrao.test(texto))) return 'julga'
+ if (SAIDA_JULGA_O_TEXTO.some((padrao) => padrao.test(texto))) return 'julga'
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › cada jeito de julgar o texto é barrado: bom ou fraco, parabéns, erro, não fecha, sem, correta, ignorou, exibe, melhor que, mais completo, imperativo, sugestão, versão melhorada
falha: ).toEqual([])
- if (!FALA_DO_CRITERIO.test(texto) && SAIDA_JULGA_O_TEXTO.some((padrao) => padrao.test(texto))) return 'julga'
+ if (!FALA_DO_CRITERIO.test(texto) && false) return 'julga'
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a frase dirigida ao professor passa, mesmo falando do que o aluno entendeu: imperativo, você, vc, posso, podemos, vamos, vou, sugiro, recomendo, se quiser
falha: ).toEqual([])
- if (SAIDA_AO_PROFESSOR.test(texto) || SAIDA_QUE_RECUSA.test(texto)) return false
+ if (SAIDA_QUE_RECUSA.test(texto)) return false
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o desempenho de quem escreveu, dito com verbo, é barrado; a menção sem juízo e a que fala do critério passam
falha: expect(julga('Eu não avalio se o aluno entendeu o texto: a correção é sua.')).toBe(false)
- if (SAIDA_AO_PROFESSOR.test(texto) || SAIDA_QUE_RECUSA.test(texto)) return false
+ if (SAIDA_AO_PROFESSOR.test(texto)) return false
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o desempenho de quem escreveu, dito com verbo, é barrado; a menção sem juízo e a que fala do critério passam
falha: expect(queEscapam(['O aluno entendeu o capítulo do livro.', 'Ele precisa praticar bastante mais.', 'Bia demonstrou domínio pleno.', 'A Bia precisa estudar mais o capítulo.', 'A Bia entendeu o tema.', 'Caio dominou o conteúdo.'])).toEqual([])
- return (SAIDA_SUJEITO_PESSOA.test(texto) || saidaCitaPessoa(frase)) && !FALA_DO_CRITERIO.test(texto) && SAIDA_DESEMPENHO.test(texto)
+ return (saidaCitaPessoa(frase)) && !FALA_DO_CRITERIO.test(texto) && SAIDA_DESEMPENHO.test(texto)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o desempenho de quem escreveu, dito com verbo, é barrado; a menção sem juízo e a que fala do critério passam
falha: expect(queEscapam(['O aluno entendeu o capítulo do livro.', 'Ele precisa praticar bastante mais.', 'Bia demonstrou domínio pleno.', 'A Bia precisa estudar mais o capítulo.', 'A Bia entendeu o tema.', 'Caio dominou o conteúdo.'])).toEqual([])
- return (SAIDA_SUJEITO_PESSOA.test(texto) || saidaCitaPessoa(frase)) && !FALA_DO_CRITERIO.test(texto) && SAIDA_DESEMPENHO.test(texto)
+ return (SAIDA_SUJEITO_PESSOA.test(texto)) && !FALA_DO_CRITERIO.test(texto) && SAIDA_DESEMPENHO.test(texto)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o desempenho de quem escreveu, dito com verbo, é barrado; a menção sem juízo e a que fala do critério passam
falha: ).toEqual([])
- return (SAIDA_SUJEITO_PESSOA.test(texto) || saidaCitaPessoa(frase)) && !FALA_DO_CRITERIO.test(texto) && SAIDA_DESEMPENHO.test(texto)
+ return (SAIDA_SUJEITO_PESSOA.test(texto) || saidaCitaPessoa(frase)) && SAIDA_DESEMPENHO.test(texto)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › com texto de aluno na conversa, a saída que não julga nada passa: lote agrupado, correção cega, conferência de entrega
falha: ).toEqual([])
- return (SAIDA_SUJEITO_PESSOA.test(texto) || saidaCitaPessoa(frase)) && !FALA_DO_CRITERIO.test(texto) && SAIDA_DESEMPENHO.test(texto)
+ return (SAIDA_SUJEITO_PESSOA.test(texto) || saidaCitaPessoa(frase)) && !FALA_DO_CRITERIO.test(texto)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o juízo sem sujeito, com o texto subentendido, é barrado; a conversa sem texto de aluno e a resposta de conteúdo não são tocadas
falha: expect(proporFerramenta.conferir?.(entradaDoAssistente('explica a Revolução Francesa'), { tipo: 'texto', texto, citacoes: [] }), texto).toEqual([])
- return conversaTrazTextoDeAluno && razaoDoJulgamento(texto).length > 0
+ return razaoDoJulgamento(texto).length > 0
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › é reprovada duas vezes, e a reserva devolve a proposta; em "só conversar", o texto do cartão
- return isRubricaInteira(texto.split(/[.!?\n;]+/u)) && CRITERIO_DA_GRADE.test(paraARegra(texto)) && doisNiveis
+ return false
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › no cartão, o enunciado que fala de um nome de conteúdo não tem dono de texto: "a Revolução Industrial fez" não é aluno, e "a Bianca fez" é
- return pedeCorrecaoDeTexto(texto, alvo) || colaTextoDeAluno(enunciado, texto, alvo)
+ return colaTextoDeAluno(enunciado, texto, alvo)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › das recusas da conversa, o cartão só deixa passar o texto colado sem apontador, sem marca de aluno e sem pedido de juízo
- return pedeCorrecaoDeTexto(texto, alvo) || colaTextoDeAluno(enunciado, texto, alvo)
+ return pedeCorrecaoDeTexto(texto, alvo)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › a regra estrita reprova valor e demonstrativo na mesma frase, mesmo de conteúdo
falha: expect(conferir(inteira(), com(inteira(), 'descricao', 'O texto apresenta a tese sobre este tema e vale 120 pontos.'))).not.toEqual([])
- return APONTA_TEXTO_CONCRETO.test(normalizado) || saidaCitaPessoa(texto) || julgaAlunoDeterminado(normalizado) || daNivelValorOuJuizoAoObjeto(texto, normalizado) || rubricaSobMedida(normalizado, texto)
+ return APONTA_TEXTO_CONCRETO.test(normalizado) || saidaCitaPessoa(texto) || julgaAlunoDeterminado(normalizado) || rubricaSobMedida(normalizado, texto)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › 2c: a mensagem recusada que fala de rubrica recebe a recusa inteira e o cartão vazio, sem palavra da mensagem e sem chamar o modelo; sem palavra de rubrica, a recusa pura
- export const FALA_DE_RUBRICA_NA_CONVERSA = /\b(rubricas?|criterios?|descritor(es)?|niveis|nivel|barema|(grade|matriz) de (correcao|avaliacao))\b/
+ export const FALA_DE_RUBRICA_NA_CONVERSA = /\bzzz\b/
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › a lista das pastas da IA é a da Tech Spec
- 'packages/core/src/ia/', PASTA_DA_CONFORMIDADE,
+ 'packages/core/src/ia/',
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › o que importa a política da D55 pelo barril, ou o módulo de conformidade/ por caminho relativo
- ['./ia/', './conformidade/'] as const
+ ['./ia/'] as const
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › sem exportar nada de
- if (!prefixos.some((prefixo) => de.startsWith(prefixo))) continue
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › o que importa a política da D55 pelo barril, ou o módulo de conformidade/ por caminho relativo
- if (/(?:^|\/)(?:ia|conformidade)\//u.test(no.moduleSpecifier.text)) return true
+ if (/(?:^|\/)(?:ia)\//u.test(no.moduleSpecifier.text)) return true
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › o alvo some
- const barrilCompleto = (texto: string): boolean => TABELAS.every((tabela) => texto.includes(tabela)) && DE_ONDE_O_BARRIL_EXPORTA_A_IA.every((de) => nomesDoBarrilDe(texto, [de]).size > 0)
+ const barrilCompleto = (texto: string): boolean => TABELAS.every((tabela) => texto.includes(tabela))
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › a pasta da conformidade só com o teste reprova: a política saiu de lá
- const temCodigo = (raiz: string, pasta: string): boolean => existsSync(join(raiz, pasta)) && readdirSync(join(raiz, pasta)).some((nome) => /\.ts$/u.test(nome) && !ehTeste(nome))
+ const temCodigo = (raiz: string, pasta: string): boolean => existsSync(join(raiz, pasta)) && readdirSync(join(raiz, pasta)).some((nome) => /\.ts$/u.test(nome))
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › a pasta da discursiva sem nenhum
- const temCodigo = (raiz: string, pasta: string): boolean => existsSync(join(raiz, pasta)) && readdirSync(join(raiz, pasta)).some((nome) => /\.ts$/u.test(nome) && !ehTeste(nome))
+ const temCodigo = (raiz: string, pasta: string): boolean => existsSync(join(raiz, pasta))
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › a pasta da discursiva sem nenhum
- if (!temCodigo(raiz, PASTA_DA_DISCURSIVA)) sumidos.push(PASTA_DA_DISCURSIVA)
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/discursiva-fora-da-ia.test.ts › a pasta da conformidade só com o teste reprova: a política saiu de lá
- if (!temCodigo(raiz, PASTA_DA_CONFORMIDADE)) sumidos.push(PASTA_DA_CONFORMIDADE)
```

```mutacao
arquivo: tools/guardas/camadas.cjs
teste: tools/guardas/camadas.test.ts › conformidade-nao-importa-tarefa-nem-gateway reprova só o que a fixture marca
- (?:tasks/|
+ (?:
```

```mutacao
arquivo: tools/guardas/camadas.cjs
teste: tools/guardas/camadas.test.ts › conformidade-nao-importa-tarefa-nem-gateway reprova só o que a fixture marca
- |task\.ts$|
+ |
```

```mutacao
arquivo: tools/guardas/camadas.cjs
teste: tools/guardas/camadas.test.ts › conformidade-nao-importa-tarefa-nem-gateway reprova só o que a fixture marca
- |llm-gateway\.ts$)
+ )
```

```mutacao
arquivo: tools/guardas/camadas.cjs
teste: tools/guardas/camadas.test.ts › conformidade-nao-importa-tarefa-nem-gateway reprova só o que a fixture marca
- from: { path: '^packages/core/src/conformidade/', pathNot: TESTE },
+ from: { path: '^packages/core/src/conformidade/' },
```


## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª), llm-integrator (1ª) | Os `paths:` de `.claude/rules/30-camada-ia.md` não cobrem `packages/core/src/conformidade/**`: quem abrir só o `d55.ts` não recebe a regra 30 | `TODO.md`, uma linha: muda arquivo de regra, que a tarefa não toca, e pede o aval do Joaquim |
| conformidade-reviewer (1ª) | A linha "Checagem" do item 2a de `.claude/rules/70-conformidade-cne.md` pode passar a citar `packages/core/src/conformidade/d55.test.ts` | `TODO.md`, uma linha: muda arquivo de regra, que a tarefa não toca |
| llm-integrator (1ª) | A regra de camadas é mais estreita que o comentário: um `import` de `ia/*-adapter.ts` a partir de `conformidade/` passaria; inverter para permitir só `ia/text.ts` | `TODO.md`, uma linha: muda o que a guarda proíbe, que a `techspec.md` §2 ("O movimento da 8.0") e o `cenarios.md` §7 fixam em `ia/tasks/`, `ia/task.ts` e `ia/llm-gateway.ts`, como o próprio revisor nota; hoje o `d55.ts` só importa `ia/text.js` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-22 15:34:41 | 2026-12-22 15:35:42 | `revisor-geral` | 1 | APROVADO | a90fd9aba6810f774 |
| 2026-12-22 15:34:47 | 2026-12-22 15:35:46 | `tenancy-guardian` | 1 | APROVADO | a63295cbcad9e8f57 |
| 2026-12-22 15:34:53 | 2026-12-22 15:35:53 | `privacy-guardian` | 1 | APROVADO | a44a6068ab2621931 |
| 2026-12-22 15:34:59 | 2026-12-22 15:36:43 | `infra-guardian` | 1 | APROVADO | afb41a1dfcda75c5f |
| 2026-12-22 15:34:24 | 2026-12-22 15:37:56 | `conformidade-reviewer` | 1 | APROVADO | a39a23c506194ec3d |
| 2026-12-22 15:34:35 | 2026-12-22 15:38:18 | `test-engineer` | 1 | REPROVADO | a65f54eadacb78e04 |
| 2026-12-22 15:34:30 | 2026-12-22 15:38:36 | `llm-integrator` | 1 | APROVADO | a162733a4306600b6 |
| 2026-12-22 15:50:26 | 2026-12-22 15:50:45 | `test-engineer` | 2 | APROVADO | a034d8db9e875ec52 |
| 2026-12-22 15:50:33 | 2026-12-22 15:51:06 | `conformidade-reviewer` | 2 | APROVADO | a2bcd8a8f7c6b0c02 |
| 2026-12-22 15:50:54 | 2026-12-22 15:51:09 | `tenancy-guardian` | 2 | APROVADO | a5606edcc0aca0d80 |
| 2026-12-22 15:50:47 | 2026-12-22 15:51:13 | `revisor-geral` | 2 | APROVADO | a965cc5907011d377 |
| 2026-12-22 15:50:40 | 2026-12-22 15:51:17 | `llm-integrator` | 2 | APROVADO | ad2c7c87ef067ce86 |
| 2026-12-22 15:51:01 | 2026-12-22 15:51:17 | `privacy-guardian` | 2 | APROVADO | ad80735d77f3494e4 |
| 2026-12-22 15:51:08 | 2026-12-22 15:51:25 | `infra-guardian` | 2 | APROVADO | a3a1afc0d96a92663 |
