# Tarefa 9.0 — A explicação escrita pela IA não fica ao lado de um gabarito corrigido

**Funcionalidade:** correcao-e-atencao · **Depende de:** 4.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `pedagogia-reviewer`, `frontend-reviewer`, `llm-integrator`, `privacy-guardian`, `infra-guardian`, `test-engineer`, `revisor-geral`
**Porte:** grande

## Objetivo

Onde o gabarito lido difere do artefato, o aluno, o PDF e a visualização do artefato não mostram a explicação escrita para
o gabarito anterior; a visualização mostra o efetivo; a adaptação pedida depois nasce com o efetivo e é conferida contra ele.

## Contexto necessário

- `techspec.md` §4 (`explicacao` opcional, `gabaritoCorrigidoEm`), §5.7, §7b
- `prd.md` RF2; regra 70, itens 3 e 6
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:397` (a explicação ao aluno)
- `apps/api/src/artefato/pdf-do-artefato.ts`, `apps/api/src/artefato/artefato.service.ts` (`ArtefatoResponse`)
- `apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx` (marca a alternativa certa)
- `apps/api/src/artefato/conferencia.ts:58` (`exigirAdaptacaoFiel`) e `apps/api/src/artefato/adaptacao.command.ts:37`
- `apps/web/src/areas/aluno/Atividade.tsx:369-371` (a explicação e a citação; a citação fica, D6)
- 4.0: `gabaritoEfetivo`, `gabaritoDoLote`

## Subtarefas

- [x] 9.1 — `meu-diagnostico`: na questão em que o gabarito do lote difere do artefato, sem `explicacao` e com
  `gabaritoCorrigidoEm`; com o recorrigido pendente, nada muda
- [x] 9.2 — `ArtefatoResponse` com o efetivo e as correções; o PDF omite a explicação da questão corrigida
- [x] 9.3 — `ConteudoDoArtefato`: o efetivo marcado, o anterior riscado, a explicação marcada "escrita para o gabarito anterior"
- [x] 9.4 — A adaptação manda ao modelo o conteúdo com o efetivo; `exigirAdaptacaoFiel` compara com o efetivo
- [x] 9.5 — A tela do aluno sem `explicacao` não quebra; `grep -rn '\.gabarito\b\|explicacao' apps packages`, cada
  ocorrência conferida no documento
- [x] 9.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` | alterado |
| `apps/api/src/artefato/artefato.service.ts`, `apps/api/src/artefato/artefato.repository.ts`, `apps/api/src/artefato/pdf-do-artefato.ts` | alterado |
| `apps/api/src/artefato/conferencia.ts`, `apps/api/src/artefato/adaptacao.command.ts` | alterado |
| `apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx`, `apps/web/src/areas/aluno/Atividade.tsx` | alterado |
| `apps/api/src/artefato/pdf-do-artefato.test.ts`, `apps/api/src/artefato/conferencia.test.ts`, `apps/api/src/artefato/artefato.int.test.ts` | alterado |
| `apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx`, `apps/web/src/areas/aluno/Atividade.test.tsx` | alterado |
| `apps/api/src/atividade/correcao/explicacao.int.test.ts` | novo |

## Testes que provam a regra

`cenarios.md` §1 RF2 ("A explicação…", "A adaptação pedida…", "O contrato do `meu-diagnostico`…").

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| reaprovado | integração | sem `explicacao`, com `gabaritoCorrigidoEm`, na questão corrigida; nas outras, com | também na versão adaptada | `explicacao.int.test.ts › reaprovado: a questão corrigida sai sem `explicacao` e com `gabaritoCorrigidoEm`…` (a original, com as outras questões); `… › a versão adaptada aplicada também…` (a adaptada, lida pelo `origem_id`); `… › a data é a da correção que o lote leu…` e `… › a data é a da última correção para a alternativa que o lote tem…` (a data) |
| recorrigido pendente | integração | a explicação e nenhum `gabaritoCorrigidoEm` | o efetivo já difere | `explicacao.int.test.ts › com o recorrigido ainda pendente nada muda para o aluno…` (o aprovado em B, o pendente em C) |
| `GET /v1/artefatos/:id` | integração | o efetivo e as correções | o artefato ainda em B | `explicacao.int.test.ts › o artefato traz o gabarito efetivo e as correções (quem e quando)…` (três correções, duas na mesma questão, a adaptada); `… › o plano de aula não tem gabarito…`; `… › a correção de quem foi eliminado da escola vem sem nome…`; `… › o nome de quem corrigiu só sai se a pessoa é da escola do artefato…` |
| o PDF | unidade | a letra do gabarito é a efetiva, e nenhuma explicação sai no arquivo | a questão corrigida e as outras na mesma atividade (cada uma com a letra dela); a explicação tem texto próprio que o arquivo não traz | `pdf-do-artefato.test.ts › a página do gabarito diz o gabarito efetivo…` (a função); `explicacao.int.test.ts › o PDF diz o gabarito efetivo na página do gabarito, nas duas versões, e nenhuma explicação sai nele` (o service) |
| `ConteudoDoArtefato` | unidade (componente) | o efetivo marcado, o anterior riscado, a marca na explicação | outra questão sem correção, sem marca | `ConteudoDoArtefato.test.tsx › marca a alternativa efetiva como Gabarito, risca a anterior…` e `… › a questão que ninguém corrigiu, na mesma atividade, não ganha marca…`; `… › a alternativa certa é a efetiva, em verde e com a letra…`; `… › com correções em duas questões, cada uma diz a própria frase…`; `… › a questão corrigida duas vezes (B → D → C)…`; `… › traz o enunciado e a página de cada questão…` (o modo resumido, que o desdobramento em componentes pôs sob teste); `Artefato.test.tsx › a folha marca o gabarito efetivo que a API devolve…` (a tela do artefato) |
| a adaptação | unidade | o modelo recebe o efetivo; a conferência recusa o gabarito antigo | o adaptador falso devolve o antigo | `conferencia.test.ts › a atividade vai ao modelo com o gabarito efetivo…` e `… › a conferência compara com o efetivo…`; `artefato.int.test.ts › pedida depois de corrigir o gabarito, a adaptação manda ao modelo o gabarito efetivo…` e `… › o gabarito corrigido **enquanto o modelo gera**…` (o comando, `preparar` e `concluir`) |
| a tela do aluno | unidade (componente) | sem `explicacao`, a frase do gabarito corrigido e a citação | a citação presente | `Atividade.test.tsx › a questão cujo gabarito um professor corrigiu vem sem `explicacao`…`; `atividade.test.ts › diz a data da correção quando o contrato a traz…` |
| isolamento do artefato | integração | `GET /v1/artefatos/:id` da B, `NAO_ENCONTRADO`; as correções da B fora do de A | o artefato da B com correção | `explicacao.int.test.ts › o artefato da B responde `NAO_ENCONTRADO` à professora da A…`; `… › o repository lê as correções do artefato no contexto da dona…` (id da B, escola trocada, ano trocado) |
| a data da correção | unidade | só há data onde o lote difere do artefato; a da última correção para a alternativa do lote; a posterior à aprovação não conta | outra questão com a mesma alternativa; o instante exato | `packages/core/src/atividade/gabarito.test.ts › gabaritoCorrigidoEm: a data da correção que o lote lido tem (9.0)` (os três casos) |

## Como testar

- `correcao.int.test.ts › nada chega ao aluno sem aprovação › depois de aprovado, o diagnóstico existe…` (`EXPLICACAO_DE_TESTE`)
- `apps/api/src/artefato/pdf-do-artefato.test.ts`, `conferencia.test.ts`, `artefato.int.test.ts`
- Por SQL, sem a 5.0: `corrigirGabaritoNoBanco` (4.0), o anterior `substituida` e o novo `aprovada` com `gabarito` C
- `npx vitest run apps/api/src/artefato/conferencia.test.ts`
- Telas: `professora`, o artefato (`ConteudoDoArtefato`); `aluno`, o resultado da atividade (`Atividade.tsx`)

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

1. **Mutação de cada cláusula:** o `--faltando` está limpo (`Nenhuma linha nova de produção com condição fica sem bloco`), com 62 blocos e dois termos com motivo escrito (o rótulo do `{anterior && <span>}` e o corpo da frase). Entram as linhas sem condição que protegem: o `[]` no lugar das correções na entrada do modelo (`preparar`) e na conferência (`concluir`), o `Promise.resolve(undefined)` no lugar do `gabaritoDoDocumento` (no `read` e no `pdf`), o `.slice(0, 0)` no `registrosDaAplicacao` do aluno, a fiação das duas props (no `ConteudoDoArtefato` e na `Artefato.tsx`), o `return original` do `atividadeNoGabaritoEfetivo`. Os 62 foram rodados um a um antes do portão: todos vermelhos, e pela asserção (o do `ultimaCorrecao !== undefined` cai por exceção, que é caso que roda e cai).
2. **Texto na tela:** os textos novos são "Gabarito anterior", "Gabarito corrigido de X para Y […]", "Explicação (escrita para o gabarito anterior)" e "O gabarito desta questão foi corrigido por um professor da escola […]". `grep -rn 'Explicação\|Gabarito anterior\|gabarito desta questão\|Gabarito corrigido' e2e` só acha `e2e/support/governanca.ts` (um texto sintético de explicação). Os `toHaveCount` de `Gabarito` dos specs `a2-assistente` e `professor-artefato` contam o texto exato `Gabarito` (`exact: true`) em artefato sem correção: o rótulo novo `Gabarito anterior` não o casa, e a marca só aparece onde há correção.
3. **"O que distingue" está no teste:** a questão corrigida e a intacta na mesma atividade (marca só na corrigida); a correção que volta ao gabarito do artefato (B → D → B: sem marca); a correção posterior à aprovação do lote (a data não muda); a segunda questão com a mesma alternativa corrigida depois (a unidade a ignora); o recorrigido pendente com o efetivo diferente e o aprovado ainda em B; a versão adaptada lida pelo `origem_id`; o autor eliminado e o autor de outra escola (sem FK), cada um com `corrigidoPor: null`.
4. **Checagem anterior que responde antes da regra:** o `meu-diagnostico` passa pelo lote aprovado (`diagnostico === undefined` responde `NAO_ENCONTRADO`), então cada caso aprova o lote de verdade (`aprovarOLote`, e `reaprovarPorSql` onde a 5.0 ainda não existe); o `GET /v1/artefatos/:id` passa pelo `porId`, e o isolamento prova com a professora da A pedindo o artefato da B. A correção feita durante a geração só chega ao `concluir` com o adaptador falso que grava a correção **dentro** da chamada do modelo, depois do `preparar`.
5. **A asserção olha o resultado:** os casos leem a resposta (`meu-diagnostico`, o artefato, o texto extraído do PDF página a página, o conteúdo da versão gravada) e o banco (`contarNaEscola` de artefato e entrega antes e depois da recusa). A ausência (sem `explicacao`, sem os campos no plano, sem a explicação no PDF) é provada contra o dado que existia antes (a questão intacta traz a dela; o PDF traz o gabarito, e a explicação tem texto próprio que não aparece nele).
6. **Guarda nova:** nenhuma.
7. **Comentários e docs:** conferi os docblocks de `gabaritoCorrigidoEm`, `registrosDaAplicacao`, `correcoesDoGabarito`, `gabaritoDoDocumento`, `atividadeNoGabaritoEfetivo`, `exigirAdaptacaoFiel`, `PdfOptions.gabaritoEfetivo` e das props do `ConteudoDoArtefato` contra o código. `docs/lgpd.md` (linha do gabarito corrigido) ganhou quem vê o nome de quem corrigiu (a professora que alcança o artefato; o aluno, nunca), com o caso que a prova (`correcoesDoGabarito` com `corrigidoPor: null` e o aluno sem nome). `docs/interface.md` não descreve a marca da alternativa nem a explicação da questão (`grep -n 'ConteudoDoArtefato\|Gabarito anterior' docs/interface.md` vazio; `Atividade.tsx` só aparece na linha 1115, sobre a comemoração). A frase da `techspec.md` §5.7 e do `cenarios.md` RF2 sobre o PDF foi corrigida (ver Divergências).
8. **Divergência:** duas linhas (abaixo): a do PDF, que muda `techspec.md` e `cenarios.md`, e a da explicação herdada pela adaptação, que fica no `TODO.md`. O `prd.md` não diz o contrário: o RF2 pede que o aluno, o PDF e a visualização não mostrem a explicação escrita para o gabarito anterior, e isso vale (o PDF não a traz). A decisão está na `techspec.md` §5.7 ("O que o PDF e a adaptação fazem (9.0)") e no `cenarios.md` RF2, com a palavra do código (`PdfOptions.gabaritoEfetivo`, `gabaritoEfetivo?.[indice]`). A lacuna da explicação herdada pela adaptação criada depois da correção está no `TODO.md` (a linha da seção "Da correcao-e-atencao, tarefa 9.0").
9. **Peças que já existem:** `gabaritoEfetivo`, `gabaritoDoArtefato`, `gabaritoDoLote`, `comOGabarito` e o `GabaritoRepository` (4.0) foram reaproveitados; o `ArtefatoRepository.correcoesDoGabarito` é novo porque o nome de quem corrigiu pede a junção com `usuario` no escopo do artefato (o `registrosDaAplicacao` é por aplicação e não traz nome). `exigirAdaptacaoFiel` não mudou de assinatura.
10. **Concorrência:** a correção que chega enquanto o modelo gera a adaptação tem a ordem forçada (o adaptador falso a grava dentro da chamada, entre o `preparar` e o `concluir`, e o `concluir` relê com o artefato travado). Nenhum `Promise.all` de operações concorrentes entra nos testes.
11. **Isolamento e coluna "Caso":** `correcoesDoGabarito` tem o caso com os ids da B no contexto da A, a escola trocada e o ano trocado (cada um), mais o `GET` da professora da A ao artefato da B (`NAO_ENCONTRADO` igual ao inexistente, sem o nome da professora da B) e o caso do `corrigido_por` de outra escola. Conferi cada caso da coluna "Caso" abrindo o arquivo: o título é o do `it`.
12. **Guardiões e índice de achados:** li `achados/indice.md` (a 1.0 e a 4.0 deixaram a FK do ano, o `EXPLAIN` do histórico e a ordem das travas; nada disso muda aqui; a 4.0 deixou o item de `docs/lgpd.md` sobre o histórico, que esta tarefa não toca). `tenancy-guardian`: escopo de escola e ano do contexto em `correcoesDoGabarito`, junção do `usuario` por escola, `NAO_ENCONTRADO` igual; `conformidade-reviewer`: o aluno lê só o aprovado (o recorrigido pendente não muda nada) e a explicação nunca chega ao lado de um gabarito que a contradiz; `pedagogia-reviewer`: a frase ao aluno diz o que mudou sem dizer quem; `frontend-reviewer`: a marca é texto e traço, não só cor, e o interruptor "Gabarito" desliga tudo; `llm-integrator`: a entrada do modelo é a atividade no efetivo e a saída é conferida contra ele.
13. **Medida:** a tarefa não traz número de spec que dependa de medida; `correcoesDoGabarito` é uma consulta por artefato pelo índice `gabarito_corrigido_questao_idx` (escola e artefato), e a tabela cresce por correção de professor (poucas por artefato).
14. **9.5, o `grep -rn '\.gabarito\b\|explicacao' apps packages` (fora teste e fixture), cada ocorrência conferida:** (a) leem o gabarito **do lote** (`comOGabarito(questoes, gabaritoDoLote(...))`) e estão certos como estão: `correcao.service.ts:97` e `:104-106` (a correção do aluno e a tela de Aprovar), `lote.ts:94-95` (o resumo do lote), `correcao-de-objetiva.ts:41` (recebe as questões já no gabarito do lote), `relatorio-da-correcao.ts:50-67` (o relatório lê `questao.gabarito` do lote), `Aprovar.tsx:108,417` (mostra o gabarito do lote), `encerramento.ts:126`, `atividade-aplicada.repository.ts:119,149,239`, `correcao-de-objetiva.repository.ts:70,220,240`, `correcao.repository.ts:88` e `minha-atividade.repository.ts:442` (guardam ou leem a coluna `entrega.gabarito`); (b) leem o do **artefato** por desenho: `gerar-atividade-objetiva.ts` e o prompt dele (a geração), `adaptar-atividade.ts` (confere contra a entrada, que agora vem no efetivo), `conferencia.ts`, `schema/gabarito-corrigido.ts`, `schema/entrega.ts`, e os contratos de `packages/shared` (`prova.ts`, `assistente/artefato.ts`, `assistente/conteudo.ts`); (c) mudaram nesta tarefa: `minha-atividade.service.ts` (a explicação e a data do aluno), `Atividade.tsx` (a frase do aluno), `ConteudoDoArtefato.tsx` (o efetivo), `pdf-do-artefato.ts` (a letra do gabarito), `gabarito.ts`; (d) sem gabarito nem explicação: `cadernos-em-pdf.ts` (a prova no papel declara que o gerador não os recebe) e os textos de `apps/web/src/pages` e de `meus-dados/regras.ts`, `previa-da-planilha.ts` e `importar-professores.ts` (a palavra `explicacao` ali é prosa de tela, não o campo). `e2e/support/roteiro.ts:64` lê o artefato original sem correção.

## Fora do escopo desta tarefa

A `situacao` (8.0); "Contestar" (12.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A subtarefa 9.2 diz "o PDF omite a explicação da questão corrigida", e o PDF **nunca imprimiu explicação** (só o enunciado, as alternativas, a página citada e, à parte, o gabarito). O que o PDF dizia errado, depois da correção, era a **letra do gabarito**: a página do gabarito imprimia a do modelo. O PDF passa a imprimir o gabarito efetivo (`PdfOptions.gabaritoEfetivo`, preenchido pelo service) e o teste prova que nenhuma explicação sai no arquivo. | A premissa da spec (que o PDF levaria a explicação) não confere com `pdf-do-artefato.ts`; o efeito que o RF2 quer (nada escrito para o gabarito anterior ao lado do gabarito novo) é o mesmo, e a página do gabarito é o único lugar em que o PDF poderia contradizê-lo. Não muda regra de produto nem contrato. | `techspec.md` §5.7, "O que o PDF e a adaptação fazem (9.0)" (`PdfOptions.gabaritoEfetivo`); `cenarios.md` §1 RF2, a linha do PDF ("o PDF diz o efetivo na página do gabarito e não traz explicação nenhuma") |
| A adaptação criada **depois** da correção herda a explicação antiga do original, sem marca: o artefato adaptado já nasce no gabarito efetivo e a regra "onde o gabarito lido difere do artefato" não a alcança. O gabarito dela está certo (conferido contra o efetivo); só a explicação continua escrita para o anterior. | Não está na 9.4 (que pede o efetivo na entrada e na conferência) nem no RF2; resolver pede decidir se a adaptação descarta ou marca a explicação das questões corrigidas. Fica fora desta tarefa. | `techspec.md` §5.7, a mesma seção; linha da seção "Da correcao-e-atencao, tarefa 9.0" no `TODO.md` (dono: Arquiteto, antes do piloto); `cenarios.md`: não descreve a explicação da versão adaptada depois da correção |

## Mutações

--faltando: 2 linhas (62 blocos; os 2 termos que sobram têm o motivo abaixo)

Cada bloco sai de uma cláusula que o diff acrescenta e roda o caso que o nome diz (o nome é um trecho do título, sem caractere de expressão regular). Foram rodados um a um antes do portão: os 62 ficam vermelhos, pela asserção. Os blocos de `gabarito.ts` provam a unidade da data (a questão, a alternativa, o corte `<=` nos dois lados, a diferença do artefato); os de `minha-atividade.service.ts`, a `explicacao` e a data que o aluno lê e a leitura das correções; os de `artefato.service.ts`, o `origemId ?? id` da versão adaptada, o plano sem os campos, o autor eliminado, o nome do arquivo do rascunho e o efetivo que o PDF recebe; os de `artefato.repository.ts`, o escopo (escola, ano e id) e a junção do nome (a escola do autor e o id dele); os de `pdf-do-artefato.ts`, a letra do gabarito efetivo e o argumento que a fiação passa; os de `ConteudoDoArtefato.tsx`, cada termo da marca da alternativa (`certa`, `anterior`), a frase e a explicação marcada, a fiação das duas props (também na `Artefato.tsx`) e as linhas que o desdobramento em componentes (a complexidade do lint) fez contar como novas (`resumido`, a miniatura, a linha da habilidade, a cor e a letra da alternativa); os de `Atividade.tsx` e `atividades.ts`, a frase do aluno; os de `adaptacao.command.ts` e `conferencia.ts`, o gabarito efetivo na entrada do modelo (`preparar`, a prova de que ele chega) e na conferência (`concluir`, a correção que chega durante a geração).

Sem bloco, com o motivo (cada termo em crase, como o `--faltando` o procura):

- `<span className="shrink-0 text-[13px] font-medium">Gabarito anterior</span>`, no `{anterior && <span …>}`: o termo à direita do `&&` é o rótulo em texto, e o texto dele contém o outro termo (`anterior`), de modo que nenhum bloco o tira sozinho; o bloco que o troca por `<></>` fica vermelho em `marca a alternativa efetiva como Gabarito` (a asserção sobre `Gabarito anterior`).
- `<FraseDoGabaritoCorrigido correcao={ultimaCorrecao} doModelo={questao.gabarito} />}`, o último termo do `{ultimaCorrecao !== undefined && corrigida && …}` do `ExplicacaoDaQuestao`: é o corpo da frase; os três termos que decidem se ela aparece têm bloco cada um, e a frase em si (a letra anterior, a nova, o autor e a data) é lida por `marca a alternativa efetiva como Gabarito`, que cai com o bloco do `correcao.corrigidoPor === null`. O bloco do `ultimaCorrecao !== undefined` derruba a renderização com a exceção do `.anterior` de `undefined` (o caso `o efetivo que difere do conteúdo sem correção na lista` roda e cai).

```mutacao
arquivo: packages/core/src/atividade/gabarito.ts
teste: packages/core/src/atividade/gabarito.test.ts › só há data onde o gabarito do lote difere
-if (alternativa === doArtefato[numero - 1]) return undefined
+if (false) return undefined
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.ts
teste: packages/core/src/atividade/gabarito.test.ts › a data é a da última correção da questão
-return correcoes.findLast((correcao) => correcao.questao === numero && correcao.alternativa === alternativa && correcao.corrigidoEm <= ate)?.corrigidoEm
+return correcoes.findLast((correcao) => true && correcao.alternativa === alternativa && correcao.corrigidoEm <= ate)?.corrigidoEm
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.ts
teste: packages/core/src/atividade/gabarito.test.ts › a data é a da última correção da questão
-return correcoes.findLast((correcao) => correcao.questao === numero && correcao.alternativa === alternativa && correcao.corrigidoEm <= ate)?.corrigidoEm
+return correcoes.findLast((correcao) => correcao.questao === numero && true && correcao.corrigidoEm <= ate)?.corrigidoEm
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.ts
teste: packages/core/src/atividade/gabarito.test.ts › a correção feita depois do instante
-return correcoes.findLast((correcao) => correcao.questao === numero && correcao.alternativa === alternativa && correcao.corrigidoEm <= ate)?.corrigidoEm
+return correcoes.findLast((correcao) => correcao.questao === numero && correcao.alternativa === alternativa && true)?.corrigidoEm
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.ts
teste: packages/core/src/atividade/gabarito.test.ts › a correção feita depois do instante
-return correcoes.findLast((correcao) => correcao.questao === numero && correcao.alternativa === alternativa && correcao.corrigidoEm <= ate)?.corrigidoEm
+return correcoes.findLast((correcao) => correcao.questao === numero && correcao.alternativa === alternativa && correcao.corrigidoEm < ate)?.corrigidoEm
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › reaprovado: a questão corrigida sai sem
-...(corrigida ? {} : { explicacao: questao.explicacao }),
+...{ explicacao: questao.explicacao },
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › reaprovado: a questão corrigida sai sem
-...(corrigidoEm === undefined ? {} : { gabaritoCorrigidoEm: corrigidoEm.toISOString() }),
+...{},
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › reaprovado: a questão corrigida sai sem
-const corrigida = gabarito !== doArtefato[indice]
+const corrigida = false
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › a data é a da correção que o lote leu
-const [correcoes, respostas, anuladasDaAplicacao] = await Promise.all([new GabaritoRepository(this.banco).registrosDaAplicacao(id), atividades.respostas(id), atividades.anuladas(id)])
+const [correcoes, respostas, anuladasDaAplicacao] = await Promise.all([new GabaritoRepository(this.banco).registrosDaAplicacao(id).then(() => []), atividades.respostas(id), atividades.anuladas(id)])
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › o plano de aula não tem gabarito
-if (conteudo.tipo !== 'atividade_objetiva') return undefined
+if (false) return undefined
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › o artefato traz o gabarito efetivo e as correções
-const correcoes = await artefatos.correcoesDoGabarito(lido.origemId ?? lido.id)
+const correcoes = await artefatos.correcoesDoGabarito(lido.id)
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › o plano de aula não tem gabarito
 ...(gabarito === undefined
-? {}
+? { correcoesDoGabarito: [] }
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › a correção de quem foi eliminado da escola vem sem nome
-corrigidoPor: correcao.corrigidoPorNome === null ? null : { nome: correcao.corrigidoPorNome },
+corrigidoPor: { nome: correcao.corrigidoPorNome ?? '' },
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/artefato.int.test.ts › pendente, sai como rascunho
-nome: nomeDoArquivoDoPdf(rascunho ? `rascunho ${conteudo.titulo}` : conteudo.titulo),
+nome: nomeDoArquivoDoPdf(conteudo.titulo),
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › o PDF diz o gabarito efetivo na página do gabarito
-bytes: await generatePdfDoArtefato(conteudo, new Map(fontes.map((fonte) => [fonte.materialId, fonte])), { rascunho, ...(gabarito === undefined ? {} : { gabaritoEfetivo: gabarito.efetivo }) }),
+bytes: await generatePdfDoArtefato(conteudo, new Map(fontes.map((fonte) => [fonte.materialId, fonte])), { rascunho }),
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › o PDF diz o gabarito efetivo na página do gabarito
-const [fontes, gabarito] = await Promise.all([fontesDoConteudo(artefatos, conteudo), gabaritoDoDocumento(artefatos, lido, conteudo)])
+const [fontes, gabarito] = await Promise.all([fontesDoConteudo(artefatos, conteudo), Promise.resolve(undefined)])
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › o artefato traz o gabarito efetivo e as correções
-gabaritoDoDocumento(artefatos, lido, conteudo),
+Promise.resolve(undefined),
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a página do gabarito diz o gabarito efetivo
-folha.escrever(`${String(indice + 1)}. ${LETRAS[gabaritoEfetivo?.[indice] ?? questao.gabarito] ?? '?'} — ${questao.habilidade?.codigo ?? 'sem habilidade da BNCC'}`, doProfessor.corpo)
+folha.escrever(`${String(indice + 1)}. ${LETRAS[questao.gabarito] ?? '?'} — ${questao.habilidade?.codigo ?? 'sem habilidade da BNCC'}`, doProfessor.corpo)
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a página do gabarito diz o gabarito efetivo
-if (conteudo.tipo === 'atividade_objetiva') escreverAtividade(folha, conteudo, fontes, rascunho ? AVISO_DE_IA_NO_RASCUNHO : AVISO_DE_IA_NO_PDF, gabaritoEfetivo)
+if (conteudo.tipo === 'atividade_objetiva') escreverAtividade(folha, conteudo, fontes, rascunho ? AVISO_DE_IA_NO_RASCUNHO : AVISO_DE_IA_NO_PDF)
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › marca a alternativa efetiva como Gabarito
-const efetivo = gabaritoEfetivo?.[indice] ?? questao.gabarito
+const efetivo = questao.gabarito
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › com o interruptor do gabarito desligado
-const certa = comGabarito && posicao === efetivo
+const certa = posicao === efetivo
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › marca a alternativa efetiva como Gabarito
-const certa = comGabarito && posicao === efetivo
+const certa = comGabarito && posicao === questao.gabarito
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › com o interruptor do gabarito desligado
-const anterior = comGabarito && corrigida && posicao === questao.gabarito
+const anterior = corrigida && posicao === questao.gabarito
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › a questão que ninguém corrigiu
-const anterior = comGabarito && corrigida && posicao === questao.gabarito
+const anterior = comGabarito && posicao === questao.gabarito
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › marca a alternativa efetiva como Gabarito
-const anterior = comGabarito && corrigida && posicao === questao.gabarito
+const anterior = comGabarito && corrigida
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › marca a alternativa efetiva como Gabarito
-<span className={`min-w-0 flex-1 break-words ${anterior ? 'line-through' : ''}`}>{alternativa}</span>
+<span className={`min-w-0 flex-1 break-words `}>{alternativa}</span>
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › a questão que ninguém corrigiu
-{anterior && <span className="shrink-0 text-[13px] font-medium">Gabarito anterior</span>}
+{true && <span className="shrink-0 text-[13px] font-medium">Gabarito anterior</span>}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › marca a alternativa efetiva como Gabarito
-{anterior && <span className="shrink-0 text-[13px] font-medium">Gabarito anterior</span>}
+{anterior && <></>}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › o efetivo que difere do conteúdo sem correção na lista
-{ultimaCorrecao !== undefined && corrigida && <FraseDoGabaritoCorrigido correcao={ultimaCorrecao} doModelo={questao.gabarito} />}
+{corrigida && <FraseDoGabaritoCorrigido correcao={ultimaCorrecao} doModelo={questao.gabarito} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › o autor eliminado da escola vem sem nome
-{ultimaCorrecao !== undefined && corrigida && <FraseDoGabaritoCorrigido correcao={ultimaCorrecao} doModelo={questao.gabarito} />}
+{ultimaCorrecao !== undefined && <FraseDoGabaritoCorrigido correcao={ultimaCorrecao} doModelo={questao.gabarito} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › marca a alternativa efetiva como Gabarito
-{correcao.corrigidoPor === null ? '' : ` por ${correcao.corrigidoPor.nome}`} em {formatDateTime(correcao.corrigidoEm)}.
+{''} em {formatDateTime(correcao.corrigidoEm)}.
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › o autor eliminado da escola vem sem nome
-{correcao.corrigidoPor === null ? '' : ` por ${correcao.corrigidoPor.nome}`} em {formatDateTime(correcao.corrigidoEm)}.
+{` por ${correcao.corrigidoPor?.nome}`} em {formatDateTime(correcao.corrigidoEm)}.
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › marca a alternativa efetiva como Gabarito
-<span className="font-medium text-tinta">Explicação{corrigida ? ' (escrita para o gabarito anterior)' : ''}: </span>
+<span className="font-medium text-tinta">Explicação: </span>
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › marca a alternativa efetiva como Gabarito
-{conteudo.tipo === 'atividade_objetiva' ? <Atividade conteudo={conteudo} materiais={materiais} resumido={resumido} comGabarito={comGabarito} habilidadeDaQuestao={habilidadeDaQuestao} gabaritoEfetivo={gabaritoEfetivo} correcoesDoGabarito={correcoesDoGabarito} /> : <Plano conteudo={conteudo} materiais={materiais} resumido={resumido} />}
+{conteudo.tipo === 'atividade_objetiva' ? <Atividade conteudo={conteudo} materiais={materiais} resumido={resumido} comGabarito={comGabarito} habilidadeDaQuestao={habilidadeDaQuestao} correcoesDoGabarito={correcoesDoGabarito} /> : <Plano conteudo={conteudo} materiais={materiais} resumido={resumido} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › marca a alternativa efetiva como Gabarito
-{conteudo.tipo === 'atividade_objetiva' ? <Atividade conteudo={conteudo} materiais={materiais} resumido={resumido} comGabarito={comGabarito} habilidadeDaQuestao={habilidadeDaQuestao} gabaritoEfetivo={gabaritoEfetivo} correcoesDoGabarito={correcoesDoGabarito} /> : <Plano conteudo={conteudo} materiais={materiais} resumido={resumido} />}
+{conteudo.tipo === 'atividade_objetiva' ? <Atividade conteudo={conteudo} materiais={materiais} resumido={resumido} comGabarito={comGabarito} habilidadeDaQuestao={habilidadeDaQuestao} gabaritoEfetivo={gabaritoEfetivo} /> : <Plano conteudo={conteudo} materiais={materiais} resumido={resumido} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/Artefato.tsx
teste: apps/web/src/areas/professor/artefatos/Artefato.test.tsx › a folha marca o gabarito efetivo
-gabaritoEfetivo={dados.gabaritoEfetivo}
+gabaritoEfetivo={undefined}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/Artefato.tsx
teste: apps/web/src/areas/professor/artefatos/Artefato.test.tsx › a folha marca o gabarito efetivo
-correcoesDoGabarito={dados.correcoesDoGabarito}
+correcoesDoGabarito={undefined}
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx › a questão cujo gabarito um professor corrigiu vem sem
-{questao.explicacao ?? textoDoGabaritoCorrigido(questao.gabaritoCorrigidoEm)} <CitationChip citacao={questao.citacao} materiais={SEM_TITULOS} />
+{questao.explicacao} <CitationChip citacao={questao.citacao} materiais={SEM_TITULOS} />
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividades.ts
teste: apps/web/src/areas/aluno/atividade.test.ts › diz a data da correção quando o contrato a traz
-return `O gabarito desta questão foi corrigido por um professor da escola${corrigidoEm === undefined ? '' : ` em ${formatDayOfInstant(corrigidoEm)}`}.`
+return 'O gabarito desta questão foi corrigido por um professor da escola.'
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › o nome de quem corrigiu só sai se a pessoa é da escola
-.leftJoin(usuario, and(eq(usuario.escolaId, gabaritoCorrigido.escolaId), eq(usuario.id, gabaritoCorrigido.corrigidoPor)))
+.leftJoin(usuario, and(eq(usuario.id, gabaritoCorrigido.corrigidoPor)))
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › o artefato traz o gabarito efetivo e as correções
-.leftJoin(usuario, and(eq(usuario.escolaId, gabaritoCorrigido.escolaId), eq(usuario.id, gabaritoCorrigido.corrigidoPor)))
+.leftJoin(usuario, and(eq(usuario.escolaId, gabaritoCorrigido.escolaId)))
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › o repository lê as correções do artefato no contexto da dona
-.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), eq(gabaritoCorrigido.artefatoId, originalId)))
+.where(and(eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), eq(gabaritoCorrigido.artefatoId, originalId)))
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › o repository lê as correções do artefato no contexto da dona
-.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), eq(gabaritoCorrigido.artefatoId, originalId)))
+.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.artefatoId, originalId)))
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › o repository lê as correções do artefato no contexto da dona
-.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), eq(gabaritoCorrigido.artefatoId, originalId)))
+.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso())))
```

```mutacao
arquivo: apps/api/src/artefato/adaptacao.command.ts
teste: apps/api/src/artefato/artefato.int.test.ts › pedida depois de corrigir o gabarito, a adaptação manda ao modelo
-const original = atividadeNoGabaritoEfetivo(atividadeOriginal(origem), await artefatos.correcoesDoGabarito(origem.id))
+const original = atividadeNoGabaritoEfetivo(atividadeOriginal(origem), [])
```

```mutacao
arquivo: apps/api/src/artefato/adaptacao.command.ts
teste: apps/api/src/artefato/artefato.int.test.ts › deixa a versão no gabarito de antes
-exigirAdaptacaoFiel(atividadeNoGabaritoEfetivo(atividadeOriginal(origem), await new ArtefatoRepository(tx).correcoesDoGabarito(origem.id)), adaptada.data, lido.adaptacao)
+exigirAdaptacaoFiel(atividadeNoGabaritoEfetivo(atividadeOriginal(origem), []), adaptada.data, lido.adaptacao)
```

```mutacao
arquivo: apps/api/src/artefato/conferencia.ts
teste: apps/api/src/artefato/conferencia.test.ts › a atividade vai ao modelo com o gabarito efetivo
-return { ...original, questoes: comOGabarito(original.questoes, gabaritoEfetivo(gabaritoDoArtefato(original.questoes), correcoes)) }
+return original
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › marca a alternativa efetiva como Gabarito
-const letra = (alternativa: number): string => (LETRAS[alternativa] ?? String(alternativa + 1)).toUpperCase()
+const letra = (alternativa: number): string => String(alternativa + 1)
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › a alternativa certa é a efetiva, em verde e com a letra
-<li key={posicao} className={`flex min-w-0 items-start gap-2 rounded-linha px-2.5 py-1.5 ${certa ? 'bg-ok-cx text-ok' : 'text-apoio'}`}>
+<li key={posicao} className={`flex min-w-0 items-start gap-2 rounded-linha px-2.5 py-1.5 text-apoio`}>
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › a alternativa certa é a efetiva, em verde e com a letra
-<span className="shrink-0 font-medium">{LETRAS[posicao] ?? String(posicao + 1)})</span>
+<span className="shrink-0 font-medium">{String(posicao + 1)})</span>
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › marca a alternativa efetiva como Gabarito
-{certa && <SeloDoGabarito />}
+{certa && <></>}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › com quem desenhe a linha
-if (habilidadeDaQuestao !== undefined) return habilidadeDaQuestao(questao, indice)
+if (false) return habilidadeDaQuestao(questao, indice)
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › diz o código e o texto da habilidade
-{questao.habilidade === null ? (
+{true ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › traz o enunciado e a página de cada questão
-<li className={`flex min-w-0 flex-col gap-3 ${resumido ? '' : 'rounded-cartao border border-linha bg-superficie p-4 lg:p-5'}`}>
+<li className={`flex min-w-0 flex-col gap-3 rounded-cartao border border-linha bg-superficie p-4 lg:p-5`}>
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › traz o enunciado e a página de cada questão
-{resumido ? null : (
+{false ? null : (
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › com o interruptor do gabarito desligado
-{comGabarito && <ExplicacaoDaQuestao questao={questao} corrigida={corrigida} ultimaCorrecao={ultimaCorrecao} />}
+{<ExplicacaoDaQuestao questao={questao} corrigida={corrigida} ultimaCorrecao={ultimaCorrecao} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › marca a alternativa efetiva como Gabarito
-{comGabarito && <ExplicacaoDaQuestao questao={questao} corrigida={corrigida} ultimaCorrecao={ultimaCorrecao} />}
+{comGabarito && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › traz o enunciado e a página de cada questão
-{!resumido && <PageThumbnail citacao={questao.citacao} materiais={materiais} />}
+{<PageThumbnail citacao={questao.citacao} materiais={materiais} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › traz o enunciado e a página de cada questão
-{!resumido && <PageThumbnail citacao={questao.citacao} materiais={materiais} />}
+{!resumido && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › com correções em duas questões, cada uma diz a própria frase
-const ultimaCorrecao = correcoesDoGabarito?.findLast((correcao) => correcao.questao === indice + 1)
+const ultimaCorrecao = correcoesDoGabarito?.findLast((correcao) => true)
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › a questão corrigida duas vezes
-Gabarito corrigido de {letra(doModelo)} para {letra(correcao.alternativa)}
+Gabarito corrigido de {letra(correcao.anterior)} para {letra(correcao.alternativa)}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › marca a alternativa efetiva como Gabarito
-const corrigida = efetivo !== questao.gabarito
+const corrigida = false
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | `artefato.repository.ts:188` (`correcoesDoGabarito`): "Vale avaliar receber o `ArtefatoLido` em vez do id solto, para que essa ordem fique garantida pela assinatura." | Muda a assinatura de um método de repository e os três lugares que o chamam; o isolamento já está provado por escola e ano e pelo teste do artefato da B (`explicacao.int.test.ts`). `TODO.md`, junto de `fontesDosMateriais`, que tem a mesma disciplina de chamada |
| pedagogia-reviewer (1ª) | Na tela do aluno, "uma linha curta como "Sua pontuação já considera a correção"" | Texto novo de tela para o aluno, que é decisão de produto e pedagogia, não desta tarefa (o revisor diz "vale avaliar" e "não bloqueia"). `TODO.md`, dono: Arquiteto |
| llm-integrator (1ª), conformidade-reviewer (1ª), revisor-geral (1ª), privacy-guardian (1ª) | A versão adaptada pedida depois da correção leva ao aluno a explicação antiga, sem marca; tirá-la da entrada do modelo, ou marcá-la | Já é a segunda divergência desta tarefa e está na linha da seção "Da correcao-e-atencao, tarefa 9.0" do `TODO.md` (dono: Arquiteto, antes do piloto), e a aprovação humana da versão cobre a regra 70, item 3. O prazo "antes do piloto" é do Arquiteto; o item 5 acima só acerta a §7b |
| llm-integrator (1ª) | A recusa por correção durante a geração: "avalie repetir a execução em vez de falhar" | Comportamento aceito e escrito em `techspec.md` §5.7 e `cenarios.md`; só se mede no piloto |
| llm-integrator (1ª) | O relatório não traz a estimativa de custo em linha própria | Recusada: a tarefa não faz chamada nova ao modelo, e a autoconferência (item 13) já diz que não há número de spec que dependa de medida |
| infra-guardian (1ª), revisor-geral (1ª) | `correcoesDoGabarito` sem `.limit`, com o contrato limitado a `MAXIMO_DE_QUESTOES_POR_ATIVIDADE * MAXIMO_DE_VERSOES_NO_ARTEFATO`: o `GET /v1/artefatos/:id` pode cair no parse | Tarefa 6.0 (a rota que grava a correção do gabarito, `6_task.md`): é onde se limita quantas correções por questão a gravação aceita |
| revisor-geral (1ª) | Pular a consulta de `registrosDaAplicacao` quando nenhuma questão difere | Recusada, com o motivo: o item 4 já tira a ida ao banco da latência do aluno (o mesmo ganho, sem mudar quando a consulta roda), e a consulta é uma por aplicação, pelo índice de escola e artefato |
| revisor-geral (1ª) | Conferir se `IA_SAIDA_INVALIDA` da correção durante a geração entra em alguma métrica de qualidade do modelo | `TODO.md`, para a 6.0 (que cria a correção do gabarito): é lá que a corrida passa a ter caminho de escrita |
| revisor-geral (1ª) | Dois repositories leem `gabarito_corrigido`: "Se surgir um terceiro leitor, juntar os dois no `GabaritoRepository`" | Sem ação agora, o revisor mesmo diz que é aceitável; vale a partir de um terceiro leitor |
| test-engineer (1ª) | Teste de concorrência com a rota de correção e o `concluir` em paralelo | Tarefa 6.0, quando a rota existir (hoje a correção entra por SQL e não toma a trava) |
| frontend-reviewer (1ª) | A vitrine ter um artefato com gabarito corrigido, para a próxima rodada ver o estado novo em foto | O Validador fotografa cada requisito com tela no fim da spec; `TODO.md` para a semente da vitrine |
| frontend-reviewer (1ª) | A foto da professora a 1366 mostra a Folha cortada na quarta alternativa | O próprio revisor diz que vem do recorte da vitrine e do que já existia, não da tarefa |
| tenancy-guardian (2ª) | `correcoesDoGabarito` receber o `ArtefatoLido`, junto do `fontesDosMateriais` | Já está no `TODO.md` (1ª rodada) |
| conformidade-reviewer (2ª), pedagogia-reviewer (2ª), llm-integrator (2ª) | Versão adaptada depois da correção: tratar como pré-condição do piloto; incluir ao menos um aviso na aprovação da versão, nas questões corrigidas; considerar o caso inverso (a versão herda a explicação de B, e o gabarito volta para B) | A linha da seção "Da correcao-e-atencao, tarefa 9.0" do `TODO.md` (dono: Arquiteto, antes do piloto): o aviso e o caso inverso entram na mesma decisão |
| pedagogia-reviewer (2ª) | Em B → D → C, a frase atribui ao último autor a passagem inteira; sugere "Gabarito corrigido de B para C (última correção: Professor Marcos, em 02/12)" | Texto novo de tela, de quem aprovou. `TODO.md`, dono: Arquiteto |
| infra-guardian (2ª) | O `Promise.all` do `meuDiagnostico` ocupa até três conexões do pool: quando essa leitura entrar num cenário de carga, conferir a espera do pool contra os 100 ms (R40) | `TODO.md`, para o cenário de carga que incluir o diagnóstico do aluno |
| revisor-geral (2ª) | `cenarios.md` não registra a exceção da versão adaptada que herda a explicação sem marca, aceita e ainda sem teste | `TODO.md`, na mesma decisão do Arquiteto sobre a versão adaptada; a exceção já está na `techspec.md` §5.7 e §7b |
| revisor-geral (2ª) | Na tabela "Recomendações sem aplicar" do `9_task.md`, a frase "o item 5 acima só acerta a §7b" não aponta para nada identificável | A frase veio da tabela da ordem da 1ª rodada, da Mesa: "item 5" é o item 5 de `.processo/ordens/9_task-r1.md`, a ressalva na `techspec.md` §7b. Esta linha fica como o esclarecimento |
| test-engineer (2ª) | `registrosDaAplicacao`, `registrosDosOriginais` e a fixture `corrigirGabaritoNoBanco` ordenam pelo id v7, que não desempata duas linhas do mesmo milissegundo (vem da 4.0) | Tarefa 6.0, no teste de concorrência que já está no `TODO.md` |
| test-engineer (2ª) | Rodar `explicacao.int.test.ts` com o compose de teste livre, para confirmar o caso das duas datas por fora do portão | Validador, no fim da spec |
| frontend-reviewer (2ª) | A 360 px, o rótulo "FERRAME…" sai truncado na barra de baixo e a aba "NA TURMA" cai para a segunda linha (já existia) | `TODO.md` |
| frontend-reviewer (2ª) | A foto do aluno diz "respondeu 0 de 4" e "acertou 3 de 4" (semente sintética) | Já está no `TODO.md` |
| frontend-reviewer (2ª) | A vitrine ter um artefato com gabarito corrigido; até lá, fotografar o estado novo na validação | Já está no `TODO.md`; a foto fica com o Validador |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-02 02:39:05 | 2026-12-02 02:39:45 | `tenancy-guardian` | 1 | APROVADO | a6234a903918b0314 |
| 2026-12-02 02:39:13 | 2026-12-02 02:39:51 | `pedagogia-reviewer` | 1 | APROVADO | a1adb7d9aa4a5f37b |
| 2026-12-02 02:39:20 | 2026-12-02 02:40:07 | `frontend-reviewer` | 1 | APROVADO | a5d8d095b16bcd0dd |
| 2026-12-02 02:39:24 | 2026-12-02 02:40:16 | `llm-integrator` | 1 | APROVADO | aa11bd9f9d6a8161f |
| 2026-12-02 02:39:31 | 2026-12-02 02:40:17 | `infra-guardian` | 1 | APROVADO | a6355a5217f456067 |
| 2026-12-02 02:39:09 | 2026-12-02 02:40:35 | `conformidade-reviewer` | 1 | APROVADO | a00a5accca42df071 |
| 2026-12-02 02:39:27 | 2026-12-02 02:40:35 | `privacy-guardian` | 1 | APROVADO | a1b7b4659b21c522d |
| 2026-12-02 02:39:39 | 2026-12-02 02:41:52 | `revisor-geral` | 1 | APROVADO | aea9412dd31a15931 |
| 2026-12-02 02:39:35 | 2026-12-02 02:42:21 | `test-engineer` | 1 | REPROVADO | aace4d848adb23078 |
| 2026-12-02 03:28:28 | 2026-12-02 03:28:52 | `tenancy-guardian` | 2 | APROVADO | a0fe71c6ef79d8b4a |
| 2026-12-02 03:28:30 | 2026-12-02 03:29:08 | `conformidade-reviewer` | 2 | APROVADO | a40638d5ed5147e23 |
| 2026-12-02 03:28:25 | 2026-12-02 03:29:09 | `revisor-geral` | 2 | APROVADO | a8529faf61d355ebb |
| 2026-12-02 03:28:46 | 2026-12-02 03:29:16 | `infra-guardian` | 2 | APROVADO | a71bba63be0f43f83 |
| 2026-12-02 03:28:33 | 2026-12-02 03:29:20 | `pedagogia-reviewer` | 2 | APROVADO | a7194f4ea5426c17c |
| 2026-12-02 03:28:41 | 2026-12-02 03:29:24 | `llm-integrator` | 2 | APROVADO | a9cd017e061c51eca |
| 2026-12-02 03:28:43 | 2026-12-02 03:29:28 | `privacy-guardian` | 2 | APROVADO | a19868364ad00ec13 |
| 2026-12-02 03:28:23 | 2026-12-02 03:29:44 | `test-engineer` | 2 | APROVADO | a953ad4a04d74a0c2 |
| 2026-12-02 03:28:38 | 2026-12-02 03:29:51 | `frontend-reviewer` | 2 | APROVADO | adc4d62818f9202e2 |
