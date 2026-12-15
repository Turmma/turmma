# Tarefa 12.0 — Tela nova "Lançar as discursivas", aberta da Prova no papel e do "Faltam N" do Aprovar

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 8.0, 11.0
**Subagentes obrigatórios:** `frontend-reviewer`, `conformidade-reviewer`, `privacy-guardian`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

O professor lança, aluno por aluno, o nível de cada critério e a devolutiva das discursivas do papel, e o Aprovar leva a ela pelo "Faltam N discursivas" e mostra `corrigidas`, `emBranco` e "sem correção cega" antes de confirmar.

## Contexto necessário

- `techspec.md` §4 (o `GET` e o `PUT` do lançamento), §9 (Prova no papel, Aprovar)
- `prd.md` RF5, §7
- `cenarios.md` §6 (Lançar as discursivas, Aprovar; os erros: `CONFLITO`, `NIVEL_INVALIDO`, `FUNCAO_SUSPENSA`; "De onde vem cada tela")
- `.claude/rules/50` (tela), `docs/interface.md` (a seção "Discursiva e redação"); a 1366 × 768 sem a página rolar (`paginaNaoRola`, `e2e/support/coordenacao.ts`), 360 px sem rolagem lateral, alvos de 44 px, `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts`)
- Código: `apps/web/src/areas/professor/atividades/Corrigir.tsx` (a tela de trabalho da F6c, o modelo), `Aprovar.tsx`, `aprovar.ts`; `apps/web/src/paths.ts`, `apps/web/src/areas/professor/routes.tsx`
- Da 6.0: na prova sem objetiva o lote não traz `origem` de nenhum aluno (não há resposta gravada). `aprovar.ts` reconhece o lote do papel pela `origem`, então o resumo do papel da 12.3 não pode depender dela

## Subtarefas

- [x] 12.1 — A rota nova e a tela: `fieldset` por critério, "Em branco", a devolutiva com o teto, "Salvar e ir para o próximo aluno", o último aluno e o lote vazio
- [x] 12.2 — O erro do salvar no item; carregando e falha do `GET`
- [x] 12.3 — Aprovar: "Faltam N discursivas" leva à tela; o resumo do papel
- [x] 12.4 — `docs/interface.md`; o roteiro da demonstração conferido contra `e2e/roteiro-da-demonstracao.spec.ts`
- [x] 12.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx` | novo |
| `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx` | novo |
| `apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts` | novo |
| `apps/web/src/areas/professor/atividades/Aprovar.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/aprovar.ts` | alterado |
| `apps/web/src/areas/professor/atividades/Aprovar.test.tsx` | alterado |
| `apps/web/src/paths.ts` | alterado |
| `apps/web/src/areas/professor/routes.tsx` | alterado |
| `e2e/professor-lancar-discursivas.spec.ts` | novo |
| `e2e/professor-aprovar.spec.ts` | alterado |
| `e2e/roteiro-da-demonstracao.spec.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §6 Lançar as discursivas | unidade de tela e e2e | os itens da linha do §6 | três alunos, dois deles na lista (quem faltou não entra) e o primeiro que falta não é o primeiro da lista; a rubrica de 2 critérios (3 e 2 níveis) com níveis diferentes por critério; devolutiva de espaços sobre devolutiva escrita ('Bom trabalho.' trocada por espaços manda `null`) | `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx` › `carregando os alunos`, `o botão fica desligado enquanto falta um critério`, `devolutiva só de espaços vai nula`, `trocar a devolutiva lançada por espaços`, `"Em branco": a rubrica desliga`, `a devolutiva para no teto do formato`, `no último aluno`, `o lote vazio diz o próximo passo`; `e2e/professor-lancar-discursivas.spec.ts` › `da "Prova no papel" encerrada`, `o último aluno salva e volta à correção` |
| erros | unidade de tela | o texto do `CONFLITO`, do `NIVEL_INVALIDO` e do `FUNCAO_SUSPENSA` | a segunda de duas discursivas falha, e a primeira já gravou (a que gravou continua marcada e só a que faltou sai de novo); o `CONFLITO` com a leitura do aluno refeita aprovada | `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx` › `a segunda falha: o erro fica nela`, `a frase da aprovação no meio`, `a função suspensa recusa a reabertura`, `salvar sem saber se gravou` |
| reabrir na tela | unidade de tela e e2e | o lançamento depois da aprovação | duas discursivas aprovadas do mesmo aluno: reabrir uma não reabre a outra; o `invalidateQueries` espiado nas quatro chaves que o Aprovar, as entregas, a Semana e o desempenho leem; a aprovação que muda o aluno seguinte não leva o aviso de reaberta | `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx` › `a aprovada só se lê`, `a confirmação diz o aluno e a questão antes`, `reabrir uma não reabre a outra`, `reabrir sem saber se gravou`, `reaberta, o Aprovar, as entregas`; `e2e/professor-lancar-discursivas.spec.ts` › `aprovado, o Aprovar leva ao lançamento` |
| homônimos | unidade de tela | os dois distinguidos; "Salvar" vai ao id certo | dois alunos de nome igual, e o `PUT` de cada um com o id dele | `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx` › `homônimos` |
| recomeço | e2e e unidade de tela | o `GET` do aluno anterior, preso e solto, não preenche o seguinte; os níveis não sobram; mesmo link; falha e próximo aluno | a leitura presa de um aluno e solta depois de outro aberto, com dado diferente do que o seguinte tem; o marcado do aluno que não salvou volta ao reabrir | `e2e/professor-lancar-discursivas.spec.ts` › `recomeço: a leitura presa`, `a falha da leitura não prende no aluno`; `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx` › `a leitura do aluno anterior que chega atrasada`, `voltar a um aluno lê de novo`, `a resposta que grava depois de a escola mudar`, `a resposta que chega depois de a professora sair` |
| clique duplo em "Salvar" | unidade de tela | um `PUT` | dois cliques no mesmo botão antes de a tela redesenhar o desligado, com duas discursivas a salvar | `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx` › `duas discursivas: sai um pedido por vez` |
| foco | unidade de tela | no próximo aluno depois de salvar | a primeira abertura não puxa o foco; o `StrictMode` não o puxa; salvar o puxa ao nome do próximo | `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx` › `o botão fica desligado enquanto falta um critério`, `o foco não é puxado na primeira abertura` |
| §6 Aprovar | unidade de tela e e2e | o resumo e o "Faltam N" que leva à tela | o mesmo lote com `modo` do papel e `modo` online: só o do papel ganha o link, o resumo do papel e a frase "Sem correção cega"; a online segue como era; o texto do Aprovar do papel confere `VOCABULARIO_DE_NOTA`; no e2e, a Ana corrigida e a Bia em branco dão `corrigidas` 1 e `emBranco` 1 pela API | `apps/web/src/areas/professor/atividades/Aprovar.test.tsx` › `na prova sem objetiva, o topo e o porquê`, `o que falta leva ao lançamento`, `o diálogo mostra as corrigidas`, `a prova online segue como era`; `e2e/professor-lancar-discursivas.spec.ts` › `o "Faltam N discursivas" do Aprovar leva à tela` |
| 1366 × 768, 360 px, 44 px, `VOCABULARIO_DE_NOTA` | e2e | `paginaNaoRola` com 6 × 6; 44 px nas opções de nível | a rubrica de 6 critérios × 6 níveis (a maior que a tela aceita) marcada inteira; o botão do rodapé com `toBeInViewport({ ratio: 1 })` | `e2e/professor-lancar-discursivas.spec.ts` › `com a rubrica 6 × 6` |

## Como testar

- E2E: `e2e/professor-corrigir.spec.ts › carregando, erro, o vazio só com a leitura terminada…` (113), `› a redação de 5.000 caracteres com a rubrica 5 × 6 cabe…` (179), `› os alvos de toque têm 44 px…` (192).
- Unidade: `apps/web/src/areas/professor/atividades/Corrigir.test.tsx`; o pedido preso com `rede.segurar()` (`Aprovar.test.tsx`).
- Comando: `npx vitest run apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx` e `node tools/ci/e2e.ts --manter-ambiente e2e/professor-lancar-discursivas.spec.ts`.
- **Telas** (`professora`): a nova, pela "Prova no papel" encerrada (`text=Lançar as discursivas`) e pelo Aprovar (`text=Faltam`); o diálogo de aprovar com o resumo. Mockup: nenhum.

## Autoconferência

As treze perguntas, respondidas antes de codar e conferidas depois do código.

1. **Mutação de cada cláusula.** Cada condição de JSX, cada termo de `&&` e `||`, cada efeito (o foco, a trava do clique, a guarda de sessão) e cada id de `queryKey` do diff tem bloco em "Mutações", gerado do código e rodado um a um; o que o `--faltando` não vê (ternário, `&&` com operando em outra linha, atributo `disabled`) foi lido à mão.
2. **O texto novo já aparece na tela?** `grep -rln` dos textos novos ("Lançar as discursivas", "Salvar e ir para o próximo aluno", "Sem correção cega: no papel você lança pelo nome") em `e2e/`: só o spec novo e `professor-prova-no-papel.spec.ts` / `professor-painel-no-papel.spec.ts` os citam; rodei os specs do painel, do Aprovar, do Corrigir e da prova no papel isolados (72 e 54 casos verdes).
3. **"O que distingue" está no teste?** Sim, coluna preenchida: o aluno que não é o primeiro, os homônimos, o lote do papel contra o online, a segunda discursiva que falha depois de a primeira gravar, a leitura presa contra a seguinte.
4. **Alguma checagem anterior responde antes?** O lote de teste do e2e tem presença marcada para Ana e Bia (a Caio falta) e a prova encerrada: sem isso a rota cai em `NAO_ENCONTRADO`. A unidade usa o corpo que a API devolve, com os níveis do `GET` do aluno e a aprovada marcada pelo dado, não por um atalho.
5. **A asserção olha o resultado?** O "não fala em nota" confere o texto da tela inteira com `VOCABULARIO_DE_NOTA`; as ausências (`queryByRole … toBeNull`) vêm depois de um controle positivo na mesma cena (`await questaoNa(1)`, a leitura resolvida); o pedido é conferido pelo corpo do `PUT` e pelo caminho, não por contagem sozinha.
6. **Guarda nova?** Nenhuma regra de lint, teste estrutural ou trava de pasta: não se aplica.
7. **Comentário que afirma o que o código não faz?** Conferi os docblocks de `LancarDiscursivas.tsx`, `lancar-discursivas.ts` e `PainelNoPapel.tsx`, e as Partes B, C e D de `docs/interface.md`: cada frase aponta o caso. `grep` de "resposta por resposta" e "Corrija" em `aprovar.ts` e `Aprovar.tsx`: no papel os textos trocam para "lance"; o roteiro da demonstração não tem fluxo de discursiva no papel (`docs/roteiro-da-demonstracao.md` segue verdadeiro).
8. **A divergência cria regra e diz a verdade?** Duas linhas, ambas escritas no `techspec.md` §4 antes dos revisores (parágrafo "O que o Aprovar faz no papel (12.0)"); o `prd.md` não diz o contrário (RF5 pede a correção das discursivas do papel por lançamento, e nada de "Corrigir" por questão no papel).
9. **Peça que já existe?** `Enunciado`, `Rubrica` e `useVidaDaTela` eram da `Corrigir.tsx` e foram movidos para `PecasDaCorrecao.tsx` e `vida-da-tela.ts`, importados pelas duas telas (nada copiado); `textoDaFalhaDeSalvar`, `limitarADevolutiva` e `AVISO_SEM_DEVOLUTIVA` vêm de `corrigir.ts`.
10. **Operação em paralelo?** O clique duplo em "Salvar" e em "Reabrir a correção" é testado com dois `fireEvent.click` antes do redesenho (um `PUT`); a leitura do aluno anterior que chega depois, a resposta que grava depois de a escola mudar e a que chega depois de sair da tela têm a ordem forçada com pedido preso (`segurada()` e `page.route`).
11. **Isolamento e coluna "Caso".** Tela, sem repository novo: o isolamento é o do `GET` e do `PUT` da 8.0; o `modo` que o `GET …/correcao` ganha sai do lote da própria aplicação (`aprovar-no-papel.int.test.ts` afirma `papel_foto` e `online_objetiva`). Cada linha da tabela tem o caso que a prova.
12. **Guardiões.** `frontend-reviewer`: quatro estados, 44 px, 360 px, foco, ação oficial confirmada ("Reabrir a correção" com diálogo); `conformidade-reviewer`: nenhuma saída de IA toca o texto do aluno e nenhuma tela diz nota (`VOCABULARIO_DE_NOTA`), a devolutiva é da professora; `privacy-guardian`: nome do aluno só na tela, nunca na URL nem no log, `gcTime: 0` na leitura do aluno. O `achados/indice.md` da 11.0 aponta a conferência do "Desfazer" (resolvida em "Recomendações") e o rótulo "Correção para revisar" (`TODO.md`).
13. **Medida que sustenta número da spec?** A tarefa não depende de medida: o número que a tela usa (teto da devolutiva) vem do `limitarADevolutiva` da F6c e o pior caso de rubrica (6 × 6) é caso de e2e.

## Arquivos além dos previstos

| Arquivo | Porquê |
|---|---|
| `atividades/PecasDaCorrecao.tsx` e `atividades/vida-da-tela.ts` (novos), `atividades/Corrigir.tsx` | o `Enunciado`, a `Rubrica` e a guarda de sessão eram da `Corrigir.tsx`, e a tela nova usa os mesmos: movidos, não copiados |
| `atividades/corrigir.ts` e `corrigir.test.ts` | `AVISO_SEM_DEVOLUTIVA` passa a ser exportado, e o caso da em branco com critérios marcados |
| `prova-no-papel/PainelNoPapel.tsx` e `PresencaNoPapel.test.tsx` | o painel da prova encerrada abre a tela nova ("Lançar as discursivas"); a Tech Spec §9 diz que a tela é aberta da lista |
| `prova-no-papel/api.ts` | a leitura do aluno (`discursivasDoAlunoQueryOptions`, `gcTime: 0`) e o `PUT` (`lancarDiscursiva`) |
| `atividades/aprovar.test.ts` | as contas e os textos do papel em `aprovar.ts` |
| `packages/shared/src/atividade/correcao.ts`, `apps/api/src/atividade/correcao/correcao.service.ts`, `apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts` | o `modo` do lote (divergência 1) e a prova de que o servidor o devolve (`papel_foto`, `online_objetiva`) |
| `e2e/support/atividade-db.ts` | semeia a prova com discursivas e rubrica de tamanho escolhido, lança a discursiva e aprova pela API |
| `tasks/prd-assistente-e-papel-na-discursiva/techspec.md` | a divergência, antes dos revisores |
| `e2e/professor-aprovar.spec.ts` e `e2e/roteiro-da-demonstracao.spec.ts` (previstos, **não alterados**) | a demonstração não tem fluxo de discursiva no papel (`docs/roteiro-da-demonstracao.md` fala só de objetiva) e o Aprovar online não mudou: os casos do papel moram no spec novo; os dois specs rodam verdes na árvore |

## Fora do escopo desta tarefa

O resultado do aluno (13.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| O `GET …/correcao` ganha o campo `modo` (opcional no esquema; `correcao.service.ts` o lê do lote) | O Contexto proíbe o `aprovar.ts` de reconhecer o papel pela `origem` (a prova sem objetiva não traz); nenhum outro campo do lote dizia "papel" | `techspec.md` §4, parágrafo "O que o Aprovar faz no papel (12.0)"; `cenarios.md` §6, parágrafo "O Aprovar no papel (tarefa 12.0)" |
| No papel o Aprovar não mostra o "Corrigir" por questão nem o "Rever correção" por resposta; leva à tela de lançar | As duas rotas são as da F6c e decidem pelo texto da resposta: no papel a questão não tem texto, e a rota recusa o nível com `NIVEL_INVALIDO` ou mostra todos em branco; reabrir é por discursiva, no lançamento do aluno | `techspec.md` §4, o mesmo parágrafo; `cenarios.md` §6, o mesmo parágrafo (a linha "Lançar as discursivas (nova)" já cobria a abertura pelo Aprovar); `docs/interface.md` §1.10, Partes B, C e D |

## Mutações

`--faltando: 0 linhas (157 blocos, 8 motivos)`

Os blocos rodam na unidade (as telas e as contas), no teste de integração do `modo` do lote e, o do `routes.tsx`, no e2e do spec novo.

Oito termos ficam sem bloco, porque só existem para o TypeScript estreitar o tipo da linha de baixo, ou porque o nome do termo é também o nome da propriedade que o bloco troca:

- `folhas.error instanceof ApiError`, `erro instanceof ApiError` (nas duas linhas que o têm): só estreita `erro` para ler `.codigo`; tirado, o erro que não é da API (a rede caiu) lê `undefined` e dá o mesmo `false`, e nenhum estado da tela os distingue.
- `alunoId !== undefined`: só estreita `alunoId` na linha de baixo; sem aluno aberto o `h2` não está na tela e o `titulo.current?.focus()` não faz nada.
- `correcao === undefined`: só estreita `correcao` para ler `niveis`; o botão "Rever correção" só existe onde há correção lida.
- `desligada`: o bloco que tira o termo (`desligada={aprovada || rascunho.emBranco}`, caso "duas discursivas: sai um pedido por vez") deixa a palavra na propriedade, e a ferramenta não separa o termo do nome dela; o bloco existe.
- `({ aluno }: AlunoDoLancamento): boolean => aluno.discursivas !== undefined`: o primeiro operando só estreita `aluno.discursivas` para o segundo; o segundo tem bloco.
- `.filter(({ rascunho }) => isCompleta(rascunho))`, em `estadoDoAluno`: mutação equivalente. Quando há discursiva incompleta, `faltaMarcar` já desliga o botão e o rótulo não muda, e o `aSalvar` que sobra com a mutação nunca é enviado, porque o botão está desligado; o bloco de `faltaMarcar` (caso "o botão fica desligado enquanto falta um critério") cobre a regra de não salvar pela metade.

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › na prova sem objetiva, o topo e o porquê
- <p className="min-w-0 text-sm break-words text-sutil">{noPapel ? QUEM_CORRIGIU_SEM_OBJETIVA_NO_PAPEL : QUEM_CORRIGIU_SEM_OBJETIVA}</p>
+ <p className="min-w-0 text-sm break-words text-sutil">{!noPapel ? QUEM_CORRIGIU_SEM_OBJETIVA_NO_PAPEL : QUEM_CORRIGIU_SEM_OBJETIVA}</p>
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o que falta leva ao lançamento, pela barra e pela região
- apoio={noPapel ? APOIO_DAS_DISCURSIVAS_NO_PAPEL : APOIO_DAS_DISCURSIVAS}
+ apoio={!noPapel ? APOIO_DAS_DISCURSIVAS_NO_PAPEL : APOIO_DAS_DISCURSIVAS}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o que falta leva ao lançamento, pela barra e pela região
- acao={
- noPapel ? (
+ acao={
+ false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a prova online segue como era
- acao={
- noPapel ? (
+ acao={
+ true ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o que falta leva ao lançamento, pela barra e pela região
- {!noPapel ? (
+ {true ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a prova online segue como era
- {!noPapel ? (
+ {false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › aprovado, não há "Rever correção" resposta por resposta
- {noPapel && comDiscursivas && dados.entrega.estado === 'aprovada' ? (
+ {false && comDiscursivas && dados.entrega.estado === 'aprovada' ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a prova online aprovada tem o "Rever correção"
- {noPapel && comDiscursivas && dados.entrega.estado === 'aprovada' ? (
+ {true && comDiscursivas && dados.entrega.estado === 'aprovada' ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a prova no papel só de objetiva não ganha nada disso
- {noPapel && comDiscursivas && dados.entrega.estado === 'aprovada' ? (
+ {noPapel && true && dados.entrega.estado === 'aprovada' ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o diálogo mostra as corrigidas, as em branco
- {noPapel && comDiscursivas && dados.entrega.estado === 'aprovada' ? (
+ {noPapel && comDiscursivas && true ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › aprovado, não há "Rever correção" resposta por resposta
- {!noPapel && dados.discursivasPendentes !== undefined && dados.entrega.estado === 'aprovada' ? (
+ {true && dados.discursivasPendentes !== undefined && dados.entrega.estado === 'aprovada' ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a prova online aprovada, sem discursiva, não tem
- {!noPapel && dados.discursivasPendentes !== undefined && dados.entrega.estado === 'aprovada' ? (
+ {!noPapel && true && dados.entrega.estado === 'aprovada' ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o lote ainda pendente não mostra "Rever correção"
- {!noPapel && dados.discursivasPendentes !== undefined && dados.entrega.estado === 'aprovada' ? (
+ {!noPapel && dados.discursivasPendentes !== undefined && true ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o diálogo mostra as corrigidas, as em branco
- {contador.discursivas !== undefined ? (
+ {true ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o que falta leva ao lançamento, pela barra e pela região
- {contador.discursivas !== undefined ? (
+ {false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o que falta leva ao lançamento, pela barra e pela região
- {noPapel ? (
+ {!noPapel ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › no papel o porquê do botão diz "lance"
- const quaisDestaques = destaques === 1 ? 'o destaque que falta' : `os ${String(destaques)} destaques que faltam`
+ const quaisDestaques = destaques !== 1 ? 'o destaque que falta' : `os ${String(destaques)} destaques que faltam`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › no papel o porquê do botão diz "lance"
- const [fazer, Fazer] = noPapel ? ['lance', 'Lance'] : ['corrija', 'Corrija']
+ const [fazer, Fazer] = !noPapel ? ['lance', 'Lance'] : ['corrija', 'Corrija']
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › no papel o porquê do botão diz "lance"
- if (destaques > 0 && discursivas > 0) return `Abra ${quaisDestaques} e ${fazer} as discursivas que faltam para liberar a aprovação.`
+ if (true && discursivas > 0) return `Abra ${quaisDestaques} e ${fazer} as discursivas que faltam para liberar a aprovação.`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › no papel o porquê do botão diz "lance"
- if (destaques > 0 && discursivas > 0) return `Abra ${quaisDestaques} e ${fazer} as discursivas que faltam para liberar a aprovação.`
+ if (destaques > 0 && true) return `Abra ${quaisDestaques} e ${fazer} as discursivas que faltam para liberar a aprovação.`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › no papel o porquê do botão diz "lance"
- if (destaques > 0) return `Abra ${quaisDestaques} para liberar a aprovação.`
+ if (false) return `Abra ${quaisDestaques} para liberar a aprovação.`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › no papel o porquê do botão diz "lance"
- if (discursivas > 0) return `${Fazer} as discursivas que faltam para liberar a aprovação.`
+ if (false) return `${Fazer} as discursivas que faltam para liberar a aprovação.`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › no papel o porquê do botão diz "lance"
- return correcao.modo === 'papel_foto'
+ return correcao.modo !== 'papel_foto'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › no papel a linha "Correção às cegas"
- if (isLoteDoPapel(correcao)) return SEM_CEGA_NO_PAPEL
+ if (false) return SEM_CEGA_NO_PAPEL
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › no papel a linha "Correção às cegas"
- if (discursivas.cega) return 'Sim, todas sem o nome do aluno'
+ if (false) return 'Sim, todas sem o nome do aluno'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › no papel a linha "Correção às cegas"
- return discursivas.corrigidas === 0 ? 'Não se aplica' : 'Não, ao menos uma com o nome à vista'
+ return discursivas.corrigidas !== 0 ? 'Não se aplica' : 'Não, ao menos uma com o nome à vista'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › devolutiva vazia com os níveis marcados avisa
- return !resposta.emBranco && rubricaCompleta(rascunho) && semDevolutiva(rascunho) ? AVISO_SEM_DEVOLUTIVA : undefined
+ return true && rubricaCompleta(rascunho) && semDevolutiva(rascunho) ? AVISO_SEM_DEVOLUTIVA : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › devolutiva vazia com os níveis marcados avisa
- return !resposta.emBranco && rubricaCompleta(rascunho) && semDevolutiva(rascunho) ? AVISO_SEM_DEVOLUTIVA : undefined
+ return !resposta.emBranco && true && semDevolutiva(rascunho) ? AVISO_SEM_DEVOLUTIVA : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › devolutiva vazia com os níveis marcados avisa
- return !resposta.emBranco && rubricaCompleta(rascunho) && semDevolutiva(rascunho) ? AVISO_SEM_DEVOLUTIVA : undefined
+ return !resposta.emBranco && rubricaCompleta(rascunho) && true ? AVISO_SEM_DEVOLUTIVA : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/PecasDaCorrecao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o enunciado vem recolhido
- <summary className="min-h-11 cursor-pointer py-2 text-base font-semibold text-tinta">{redacao ? 'Tema e texto motivador' : 'Enunciado'}</summary>
+ <summary className="min-h-11 cursor-pointer py-2 text-base font-semibold text-tinta">{!redacao ? 'Tema e texto motivador' : 'Enunciado'}</summary>
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/PecasDaCorrecao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o enunciado vem recolhido
- {questao.genero !== undefined ? (
+ {true ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/PecasDaCorrecao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o enunciado vem recolhido
- {questao.genero !== undefined ? (
+ {false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/PecasDaCorrecao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o enunciado vem recolhido
- {questao.textoMotivador !== undefined && <p className="min-w-0 text-base leading-relaxed break-words whitespace-pre-wrap text-apoio">{questao.textoMotivador}</p>}
+ {true && <p className="min-w-0 text-base leading-relaxed break-words whitespace-pre-wrap text-apoio">{questao.textoMotivador}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/PecasDaCorrecao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o enunciado vem recolhido
- {questao.textoMotivador !== undefined && <p className="min-w-0 text-base leading-relaxed break-words whitespace-pre-wrap text-apoio">{questao.textoMotivador}</p>}
+ {false && <p className="min-w-0 text-base leading-relaxed break-words whitespace-pre-wrap text-apoio">{questao.textoMotivador}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/PecasDaCorrecao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o enunciado vem recolhido
- className={`relative flex min-h-11 min-w-0 cursor-pointer items-start gap-3 rounded-controle border-2 px-3 py-2 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-solid focus-within:outline-foco ${marcado ? 'border-azul-borda bg-azul-claro text-azul-texto' : 'border-borda bg-fundo text-tinta hover:bg-fundo-suave'}`}
+ className={`relative flex min-h-11 min-w-0 cursor-pointer items-start gap-3 rounded-controle border-2 px-3 py-2 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-solid focus-within:outline-foco ${!marcado ? 'border-azul-borda bg-azul-claro text-azul-texto' : 'border-borda bg-fundo text-tinta hover:bg-fundo-suave'}`}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/PecasDaCorrecao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o enunciado vem recolhido
- <span aria-hidden="true" className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${marcado ? 'border-azul bg-azul text-sobre-cor' : 'border-borda-campo bg-campo'}`}>
+ <span aria-hidden="true" className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${!marcado ? 'border-azul bg-azul text-sobre-cor' : 'border-borda-campo bg-campo'}`}>
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/PecasDaCorrecao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o enunciado vem recolhido
- {marcado && <Check className="size-3.5" strokeWidth={3} />}
+ {true && <Check className="size-3.5" strokeWidth={3} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/PecasDaCorrecao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o enunciado vem recolhido
- {marcado && <Check className="size-3.5" strokeWidth={3} />}
+ {false && <Check className="size-3.5" strokeWidth={3} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › sem ninguém no lote
- if (!alunos.some((aluno) => aluno.discursivas !== undefined)) return null
+ if (false) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › diz "N de M lançadas" para quem é do lote
- if (!alunos.some((aluno) => aluno.discursivas !== undefined)) return null
+ if (!alunos.every((aluno) => aluno.discursivas !== undefined)) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/api.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › salvo o aluno, o seguinte carrega do começo
- queryKey: [...DISCURSIVAS_QUERY_KEY, atividadeAplicadaId, 'papel', alunoId],
+ queryKey: [...DISCURSIVAS_QUERY_KEY, atividadeAplicadaId, 'papel'],
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o que falta leva ao lançamento, pela barra e pela região
- modo: z.enum(MODOS_DA_APLICACAO).optional(),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › mista no papel, folha lançada, encerrada e todas as discursivas lançadas, uma em branco
- modo: lote.modo,
+ modo: undefined,
```

```mutacao
arquivo: apps/web/src/paths.ts
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o que falta leva ao lançamento, pela barra e pela região
- lancarDiscursivas: '/lancar-discursivas/:atividadeAplicadaId',
+ lancarDiscursivas: '/lancar/:atividadeAplicadaId',
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › carregando os alunos; depois, o primeiro que falta
- return alunosDoAcompanhamento(alunos).filter(({ aluno }) => aluno.discursivas !== undefined)
+ return alunosDoAcompanhamento(alunos).filter(({ aluno }) => true)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › carregando os alunos; depois, o primeiro que falta
- const falta = ({ aluno }: AlunoDoLancamento): boolean => aluno.discursivas !== undefined && aluno.discursivas.lancadas < aluno.discursivas.total
+ const falta = ({ aluno }: AlunoDoLancamento): boolean => aluno.discursivas !== undefined && aluno.discursivas.lancadas > aluno.discursivas.total
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › com tudo lançado, abre no primeiro da lista
- return (alunos.find(falta) ?? alunos[0])?.aluno.alunoId
+ return alunos.find(falta)?.aluno.alunoId
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › carregando os alunos; depois, o primeiro que falta
- niveis: questao.rubrica.criterios.map((_, indice) => correcao?.niveis?.[indice] ?? null),
+ niveis: questao.rubrica.criterios.map((_, indice) => correcao?.niveis?.[indice] ?? 0),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › carregando os alunos; depois, o primeiro que falta
- devolutiva: correcao?.devolutiva ?? '',
+ devolutiva: correcao?.devolutiva ?? 'x',
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › "Em branco": a rubrica desliga
- return emBranco || niveis.every((nivel) => nivel !== null)
+ return false || niveis.every((nivel) => nivel !== null)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o botão fica desligado enquanto falta um critério
- return emBranco || niveis.every((nivel) => nivel !== null)
+ return emBranco || true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › "Em branco": a rubrica desliga
- return { niveis: emBranco ? null : niveis.flatMap((nivel) => (nivel === null ? [] : [nivel])), devolutiva: devolutiva.trim() === '' ? null : devolutiva }
+ return { niveis: emBranco ? [] : niveis.flatMap((nivel) => (nivel === null ? [] : [nivel])), devolutiva: devolutiva.trim() === '' ? null : devolutiva }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › devolutiva só de espaços vai nula
- return { niveis: emBranco ? null : niveis.flatMap((nivel) => (nivel === null ? [] : [nivel])), devolutiva: devolutiva.trim() === '' ? null : devolutiva }
+ return { niveis: emBranco ? null : niveis.flatMap((nivel) => (nivel === null ? [] : [nivel])), devolutiva: devolutiva === '' ? null : devolutiva }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o botão fica desligado enquanto falta um critério
- if (correcao === undefined) return true
+ if (correcao === undefined) return false
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › mudar só um nível do que já foi lançado
- return JSON.stringify(correcao.niveis) !== JSON.stringify(pedido.niveis) || correcao.devolutiva !== pedido.devolutiva
+ return false || correcao.devolutiva !== pedido.devolutiva
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o já lançado vem marcado
- return JSON.stringify(correcao.niveis) !== JSON.stringify(pedido.niveis) || correcao.devolutiva !== pedido.devolutiva
+ return JSON.stringify(correcao.niveis) !== JSON.stringify(pedido.niveis) || false
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a aprovada só se lê
- export const isAprovada = ({ correcao }: DiscursivaDoPapel): boolean => correcao?.aprovada === true
+ export const isAprovada = ({ correcao }: DiscursivaDoPapel): boolean => false
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › "Em branco": a rubrica desliga
falha: queryByText(/Sem devolutiva/)
- return !rascunho.emBranco && isCompleta(rascunho) && rascunho.devolutiva.trim() === '' ? AVISO_SEM_DEVOLUTIVA : undefined
+ return true && isCompleta(rascunho) && rascunho.devolutiva.trim() === '' ? AVISO_SEM_DEVOLUTIVA : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o botão fica desligado enquanto falta um critério
falha: queryByText(/Sem devolutiva/)
- return !rascunho.emBranco && isCompleta(rascunho) && rascunho.devolutiva.trim() === '' ? AVISO_SEM_DEVOLUTIVA : undefined
+ return !rascunho.emBranco && true && rascunho.devolutiva.trim() === '' ? AVISO_SEM_DEVOLUTIVA : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o botão fica desligado enquanto falta um critério
falha: queryByText(/Sem devolutiva/)
- return !rascunho.emBranco && isCompleta(rascunho) && rascunho.devolutiva.trim() === '' ? AVISO_SEM_DEVOLUTIVA : undefined
+ return !rascunho.emBranco && isCompleta(rascunho) && true ? AVISO_SEM_DEVOLUTIVA : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › duas discursivas: sai um pedido por vez
- if (salvando) return 'Salvando…'
+ if (false) return 'Salvando…'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › carregando os alunos; depois, o primeiro que falta
- if (vaiSalvar) return ultimo ? ROTULO_DE_SALVAR_O_ULTIMO : ROTULO_DE_SALVAR_E_IR_AO_ALUNO
+ if (!vaiSalvar) return ultimo ? ROTULO_DE_SALVAR_O_ULTIMO : ROTULO_DE_SALVAR_E_IR_AO_ALUNO
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › no último aluno:
- if (vaiSalvar) return ultimo ? ROTULO_DE_SALVAR_O_ULTIMO : ROTULO_DE_SALVAR_E_IR_AO_ALUNO
+ if (vaiSalvar) return !ultimo ? ROTULO_DE_SALVAR_O_ULTIMO : ROTULO_DE_SALVAR_E_IR_AO_ALUNO
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › "Voltar à correção" leva ao Aprovar
- return ultimo ? ROTULO_DE_VOLTAR_DO_ULTIMO : ROTULO_DE_IR_AO_ALUNO
+ return !ultimo ? ROTULO_DE_VOLTAR_DO_ULTIMO : ROTULO_DE_IR_AO_ALUNO
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o botão fica desligado enquanto falta um critério
- if (faltaMarcar) return 'Marque um nível em cada critério, ou “Em branco”, para salvar.'
+ if (false) return 'Marque um nível em cada critério, ou “Em branco”, para salvar.'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › com tudo lançado, abre no primeiro da lista
- const quantos = faltam === 0 ? 'Todos os alunos têm as discursivas lançadas.' : faltam === 1 ? 'Falta 1 aluno.' : `Faltam ${String(faltam)} alunos.`
+ const quantos = false ? 'Todos os alunos têm as discursivas lançadas.' : faltam === 1 ? 'Falta 1 aluno.' : `Faltam ${String(faltam)} alunos.`
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › no último aluno:
- const quantos = faltam === 0 ? 'Todos os alunos têm as discursivas lançadas.' : faltam === 1 ? 'Falta 1 aluno.' : `Faltam ${String(faltam)} alunos.`
+ const quantos = faltam === 0 ? 'Todos os alunos têm as discursivas lançadas.' : false ? 'Falta 1 aluno.' : `Faltam ${String(faltam)} alunos.`
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › no primeiro aluno, "Anterior" fica desligado
- const quantos = faltam === 0 ? 'Todos os alunos têm as discursivas lançadas.' : faltam === 1 ? 'Falta 1 aluno.' : `Faltam ${String(faltam)} alunos.`
+ const quantos = faltam === 0 ? 'Todos os alunos têm as discursivas lançadas.' : faltam === 1 ? 'Falta 1 aluno.' : `Falta ${String(faltam)} alunos.`
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › no último aluno:
- return ultimo ? `${quantos} Este é o último da lista: depois dele, volte à correção para aprovar.` : quantos
+ return !ultimo ? `${quantos} Este é o último da lista: depois dele, volte à correção para aprovar.` : quantos
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a aprovada só se lê
- if (aprovada) return TEXTO_DA_APROVADA_NO_PAPEL
+ if (false) return TEXTO_DA_APROVADA_NO_PAPEL
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › reabrir uma não reabre a outra
- return reaberta ? TEXTO_DA_REABERTA_NO_PAPEL : avisoDoLancamento(rascunho)
+ return !reaberta ? TEXTO_DA_REABERTA_NO_PAPEL : avisoDoLancamento(rascunho)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › `CONFLITO`: a frase da aprovação no meio
- if (erro instanceof ApiError && erro.codigo === ErrorCode.CONFLITO) return TEXTO_DA_CORRECAO_APROVADA_NO_MEIO
+ if (erro instanceof ApiError && false) return TEXTO_DA_CORRECAO_APROVADA_NO_MEIO
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › carregando os alunos; depois, o primeiro que falta
- if (folhas.data === undefined) {
+ if (folhas.data !== undefined) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a lista que falha mostra o erro
- const naoEncontrada = folhas.error instanceof ApiError && folhas.error.codigo === ErrorCode.NAO_ENCONTRADO
+ const naoEncontrada = folhas.error instanceof ApiError && true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › carregando os alunos; depois, o primeiro que falta
- {folhas.isPending ? (
+ {!folhas.isPending ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o `404` é o lançamento
- ) : naoEncontrada ? (
+ ) : !naoEncontrada ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › carregando os alunos; depois, o primeiro que falta
- const aberto = alunos.find(({ aluno }) => aluno.alunoId === alunoId)
+ const aberto = alunos.find(({ aluno }) => aluno.alunoId !== alunoId)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o lote vazio diz o próximo passo
- if (alunos.length > 0 && aberto === undefined) definirAlunoId(primeiroQueFalta(alunos))
+ if (true && aberto === undefined) definirAlunoId(primeiroQueFalta(alunos))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o botão fica desligado enquanto falta um critério
- if (alunos.length > 0 && aberto === undefined) definirAlunoId(primeiroQueFalta(alunos))
+ if (alunos.length > 0 && true) definirAlunoId(primeiroQueFalta(alunos))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o foco não é puxado na primeira abertura
- if (anterior.current !== undefined && alunoId !== undefined && anterior.current !== alunoId) titulo.current?.focus()
+ if (true && alunoId !== undefined && anterior.current !== alunoId) titulo.current?.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o foco não é puxado na primeira abertura
- if (anterior.current !== undefined && alunoId !== undefined && anterior.current !== alunoId) titulo.current?.focus()
+ if (anterior.current !== undefined && alunoId !== undefined && true) titulo.current?.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o botão fica desligado enquanto falta um critério
- if (alunoId !== undefined) anterior.current = alunoId
+ if (false) anterior.current = alunoId
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o lote vazio diz o próximo passo
- {alunos.length === 0 && <EmptyState titulo={TITULO_DO_LOTE_VAZIO} descricao={DESCRICAO_DO_LOTE_VAZIO} />}
+ {false && <EmptyState titulo={TITULO_DO_LOTE_VAZIO} descricao={DESCRICAO_DO_LOTE_VAZIO} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o lote vazio diz o próximo passo
- {alunos.length === 0 && <EmptyState titulo={TITULO_DO_LOTE_VAZIO} descricao={DESCRICAO_DO_LOTE_VAZIO} />}
+ {alunos.length !== 0 && <EmptyState titulo={TITULO_DO_LOTE_VAZIO} descricao={DESCRICAO_DO_LOTE_VAZIO} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › no último aluno:
- if (alunoId === undefined) navegar(caminhoDaCorrecaoDoProfessor(atividadeAplicadaId))
+ if (false) navegar(caminhoDaCorrecaoDoProfessor(atividadeAplicadaId))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › duas discursivas: sai um pedido por vez
- if (salvandoAgora.current) return
+ if (false) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a em branco já lançada abre marcada
- if (estado.aSalvar.length === 0) return irParaOProximo()
+ if (false) return irParaOProximo()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a segunda falha: o erro fica nela
- if (falha === null && vida.ativa.current && vida.geracao.current === sessao) irParaOProximo()
+ if (true && vida.ativa.current && vida.geracao.current === sessao) irParaOProximo()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a resposta que chega depois de a professora sair
- if (falha === null && vida.ativa.current && vida.geracao.current === sessao) irParaOProximo()
+ if (falha === null && true && vida.geracao.current === sessao) irParaOProximo()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a resposta que grava depois de a escola mudar
- if (falha === null && vida.ativa.current && vida.geracao.current === sessao) irParaOProximo()
+ if (falha === null && vida.ativa.current && true) irParaOProximo()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a segunda falha: o erro fica nela
- falha={salvar.variables?.alunoId === aluno.alunoId ? (salvar.data ?? null) : null}
+ falha={true ? (salvar.data ?? null) : null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › reabrir uma não reabre a outra
- return { ...lida, discursivas: lida.discursivas.map((discursiva) => (discursiva.numero === numero ? { ...discursiva, correcao } : discursiva)) }
+ return { ...lida, discursivas: lida.discursivas.map((discursiva) => (true ? { ...discursiva, correcao } : discursiva)) }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a resposta que grava depois de a escola mudar
- if (vida.geracao.current !== sessao) return null
+ if (false) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a segunda falha: o erro fica nela
- const salva = await lancarDiscursiva(atividadeAplicadaId, alunoId, numero, pedido)
- cliente.setQueryData(chave, (lida) => (lida === undefined ? lida : comOLancamento(lida, numero, salva)))
+ const salva = await lancarDiscursiva(atividadeAplicadaId, alunoId, numero, pedido)
+ cliente.setQueryData(chave, (lida) => lida)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › devolutiva só de espaços vai nula
- clearRascunho(chaveDoRascunho(alunoId, numero))
+ void 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a segunda falha: o erro fica nela
- if (erro instanceof ApiError && erro.codigo === ErrorCode.CONFLITO) void cliente.invalidateQueries({ queryKey: chave })
+ if (erro instanceof ApiError && true) void cliente.invalidateQueries({ queryKey: chave })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › `CONFLITO`: a frase da aprovação no meio
- if (erro instanceof ApiError && erro.codigo === ErrorCode.CONFLITO) void cliente.invalidateQueries({ queryKey: chave })
+ if (erro instanceof ApiError && false) void cliente.invalidateQueries({ queryKey: chave })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o botão fica desligado enquanto falta um critério
- const rascunhoDe = (discursiva: DiscursivaDoPapel): RascunhoDoLancamento => rascunhos[chaveDoRascunho(alunoId, discursiva.numero)] ?? rascunhoDoLancamento(discursiva)
+ const rascunhoDe = (discursiva: DiscursivaDoPapel): RascunhoDoLancamento => rascunhoDoLancamento(discursiva)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o botão fica desligado enquanto falta um critério
- definirRascunhos((atuais) => ({ ...atuais, [chave]: { ...(atuais[chave] ?? rascunhoDoLancamento(discursiva)), ...mudanca } }))
+ definirRascunhos((atuais) => ({ ...atuais, [chave]: { ...rascunhoDoLancamento(discursiva), ...mudanca } }))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a leitura do aluno carregando e falhando
- {discursivas === undefined ? (
+ {discursivas !== undefined ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a leitura do aluno carregando e falhando
- leitura.isError ? (
+ !leitura.isError ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › `CONFLITO`: a frase da aprovação no meio
- rascunho={isAprovada(discursiva) ? rascunhoDoLancamento(discursiva) : rascunhoDe(discursiva)}
+ rascunho={rascunhoDe(discursiva)}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a segunda falha: o erro fica nela
- erro={falha?.numero === discursiva.numero ? falha.erro : undefined}
+ erro={falha !== null ? falha.erro : undefined}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a leitura do aluno carregando e falhando
- {barra(discursivas === undefined ? undefined : estadoDoAluno(discursivas, rascunhoDe))}
+ {barra(estadoDoAluno(discursivas ?? [], rascunhoDe))}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › duas discursivas: sai um pedido por vez
- <Button variante="secundario" disabled={salvando || primeiro} onClick={aoVoltar}>
+ <Button variante="secundario" disabled={primeiro} onClick={aoVoltar}>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › no primeiro aluno, "Anterior" fica desligado
- <Button variante="secundario" disabled={salvando || primeiro} onClick={aoVoltar}>
+ <Button variante="secundario" disabled={salvando} onClick={aoVoltar}>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › no último aluno:
- {!ultimo ? (
+ {true ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o botão fica desligado enquanto falta um critério
- {!ultimo ? (
+ {false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › duas discursivas: sai um pedido por vez
- <Button disabled={salvando || estado === undefined || faltaMarcar} aria-describedby={idDoPorque} onClick={() => (estado === undefined ? undefined : aoSalvar(estado))}>
+ <Button disabled={estado === undefined || faltaMarcar} aria-describedby={idDoPorque} onClick={() => (estado === undefined ? undefined : aoSalvar(estado))}>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a leitura do aluno carregando e falhando
- <Button disabled={salvando || estado === undefined || faltaMarcar} aria-describedby={idDoPorque} onClick={() => (estado === undefined ? undefined : aoSalvar(estado))}>
+ <Button disabled={salvando || faltaMarcar} aria-describedby={idDoPorque} onClick={() => (estado === undefined ? undefined : aoSalvar(estado))}>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o botão fica desligado enquanto falta um critério
- <Button disabled={salvando || estado === undefined || faltaMarcar} aria-describedby={idDoPorque} onClick={() => (estado === undefined ? undefined : aoSalvar(estado))}>
+ <Button disabled={salvando || estado === undefined} aria-describedby={idDoPorque} onClick={() => (estado === undefined ? undefined : aoSalvar(estado))}>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a leitura do aluno carregando e falhando
- {rotuloDoSalvar(salvando, estado === undefined || faltaMarcar || estado.aSalvar.length > 0, ultimo)}
+ {rotuloDoSalvar(salvando, faltaMarcar || (estado?.aSalvar.length ?? 0) > 0, ultimo)}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › carregando os alunos; depois, o primeiro que falta
- {rotuloDoSalvar(salvando, estado === undefined || faltaMarcar || estado.aSalvar.length > 0, ultimo)}
+ {rotuloDoSalvar(salvando, estado === undefined || estado.aSalvar.length > 0, ultimo)}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o botão fica desligado enquanto falta um critério
- {rotuloDoSalvar(salvando, estado === undefined || faltaMarcar || estado.aSalvar.length > 0, ultimo)}
+ {rotuloDoSalvar(salvando, estado === undefined || faltaMarcar, ultimo)}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › duas discursivas: sai um pedido por vez
- <input type="checkbox" checked={rascunho.emBranco} disabled={desligada || travada} onChange={(evento) => aoMudar({ emBranco: evento.target.checked })} className="h-6 w-6 shrink-0 accent-noite" />
+ <input type="checkbox" checked={rascunho.emBranco} disabled={travada} onChange={(evento) => aoMudar({ emBranco: evento.target.checked })} className="h-6 w-6 shrink-0 accent-noite" />
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a aprovada só se lê
- <input type="checkbox" checked={rascunho.emBranco} disabled={desligada || travada} onChange={(evento) => aoMudar({ emBranco: evento.target.checked })} className="h-6 w-6 shrink-0 accent-noite" />
+ <input type="checkbox" checked={rascunho.emBranco} disabled={desligada} onChange={(evento) => aoMudar({ emBranco: evento.target.checked })} className="h-6 w-6 shrink-0 accent-noite" />
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a redação é "Redação"
- const titulo = questao.formato === 'redacao' ? 'Redação' : `Questão ${String(numero)}`
+ const titulo = questao.formato !== 'redacao' ? 'Redação' : `Questão ${String(numero)}`
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › "Em branco": a rubrica desliga
- niveis={rascunho.emBranco ? [] : rascunho.niveis}
+ niveis={rascunho.niveis}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › duas discursivas: sai um pedido por vez
- desligada={desligada || aprovada || rascunho.emBranco}
+ desligada={aprovada || rascunho.emBranco}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a aprovada só se lê
- desligada={desligada || aprovada || rascunho.emBranco}
+ desligada={desligada || rascunho.emBranco}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › "Em branco": a rubrica desliga
- desligada={desligada || aprovada || rascunho.emBranco}
+ desligada={desligada || aprovada}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o botão fica desligado enquanto falta um critério
- aoMarcar={(criterio, nivel) => aoMudar({ niveis: rascunho.niveis.map((atual, indice) => (indice === criterio ? nivel : atual)) })}
+ aoMarcar={(criterio, nivel) => aoMudar({ niveis: rascunho.niveis.map((atual, indice) => (true ? nivel : atual)) })}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a segunda falha: o erro fica nela
- {erro !== undefined ? (
+ {true ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a segunda falha: o erro fica nela
- {erro !== undefined ? (
+ {false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a que não está aprovada não tem
- {aprovada ? (
+ {true ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a aprovada só se lê
- {aprovada ? (
+ {false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a confirmação diz o aluno e a questão antes
- {rever.confirmando ? (
+ {false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a função suspensa recusa a reabertura
- {...(rever.falha === undefined ? {} : { falha: rever.falha })}
+ {...(true ? {} : { falha: rever.falha })}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a confirmação diz o aluno e a questão antes
- onSuccess: async (salva) => {
- cliente.setQueryData(chave, (lida) => (lida === undefined ? lida : comOLancamento(lida, numero, salva)))
+ onSuccess: async (salva) => {
+ cliente.setQueryData(chave, (lida) => lida)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › `CONFLITO`: a frase da aprovação no meio
- aoReabrir()
+ void 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a confirmação diz o aluno e a questão antes
- confirmando: pedida !== null && (reabrir.isError || pedida === correcao?.versao),
+ confirmando: pedida !== null,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › reabrir sem saber se gravou
- if (isSalvamentoIncerto(erro)) void cliente.invalidateQueries({ queryKey: chave })
+ if (false) void cliente.invalidateQueries({ queryKey: chave })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › reabrir sem saber se gravou
- falha: reabrir.isError ? (isSalvamentoIncerto(reabrir.error) ? AVISO_DE_SALVAMENTO_INCERTO : errorMessage(reabrir.error)) : undefined,
+ falha: reabrir.isError ? (errorMessage(reabrir.error)) : undefined,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a função suspensa recusa a reabertura
- falha: reabrir.isError ? (isSalvamentoIncerto(reabrir.error) ? AVISO_DE_SALVAMENTO_INCERTO : errorMessage(reabrir.error)) : undefined,
+ falha: false ? (isSalvamentoIncerto(reabrir.error) ? AVISO_DE_SALVAMENTO_INCERTO : errorMessage(reabrir.error)) : undefined,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a confirmação diz o aluno e a questão antes
- if (correcao === undefined || decidindo.current) return
+ if (correcao === undefined) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a função suspensa recusa a reabertura
- decidindo.current = false
+ decidindo.current = true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a segunda falha: o erro fica nela
- salvandoAgora.current = false
+ salvandoAgora.current = true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a resposta que grava depois de a escola mudar
- definirRascunhos(NENHUM_RASCUNHO)
+ void 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a confirmação diz o aluno e a questão antes
- focoDeReserva={() => titulo.current?.focus()}
+ focoDeReserva={() => undefined}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › salvo, a lista é relida
- void cliente.invalidateQueries({ queryKey: folhasQueryOptions(atividadeAplicadaId).queryKey })
+ void 0
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/PecasDaCorrecao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o enunciado vem recolhido
- {questao.textoMotivador !== undefined && <p className="min-w-0 text-base leading-relaxed break-words whitespace-pre-wrap text-apoio">{questao.textoMotivador}</p>}
+ {questao.textoMotivador !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/PecasDaCorrecao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o enunciado vem recolhido
- {marcado && <Check className="size-3.5" strokeWidth={3} />}
+ {marcado && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o lote vazio diz o próximo passo
- {alunos.length === 0 && <EmptyState titulo={TITULO_DO_LOTE_VAZIO} descricao={DESCRICAO_DO_LOTE_VAZIO} />}
+ {alunos.length === 0 && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › carregando os alunos; depois, o primeiro que falta
- if (aberto === undefined) {
+ if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a leitura do aluno carregando e falhando
- {rotuloDoSalvar(salvando, estado === undefined || faltaMarcar || estado.aSalvar.length > 0, ultimo)}
+ {rotuloDoSalvar(salvando, faltaMarcar || estado.aSalvar.length > 0, ultimo)}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/api.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › carregando os alunos; depois, o primeiro que falta
- const discursivasDoAluno = (atividadeAplicadaId: string, alunoId: string): string => `${doPapel(atividadeAplicadaId)}/alunos/${encodeURIComponent(alunoId)}/discursivas`
+ const discursivasDoAluno = (atividadeAplicadaId: string, alunoId: string): string => `${doPapel(atividadeAplicadaId)}/alunos/${encodeURIComponent(alunoId)}/discursiva`
```

```mutacao
arquivo: apps/web/src/areas/professor/routes.tsx
teste: e2e/professor-lancar-discursivas.spec.ts › da "Prova no papel" encerrada
- <Route path={PROFESSOR_ROUTES.lancarDiscursivas}>{(parametros) => <LancarDiscursivas key={parametros.atividadeAplicadaId} atividadeAplicadaId={parametros.atividadeAplicadaId} />}</Route>
+ <Route path={PROFESSOR_ROUTES.lancarDiscursivas}>{(parametros) => <LancarDiscursivas key={parametros.atividadeAplicadaId} atividadeAplicadaId="" />}</Route>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › carregando os alunos; depois, o primeiro que falta
- const falta = ({ aluno }: AlunoDoLancamento): boolean => aluno.discursivas !== undefined && aluno.discursivas.lancadas < aluno.discursivas.total
+ const falta = ({ aluno }: AlunoDoLancamento): boolean => aluno.discursivas !== undefined && aluno.discursivas.lancadas > 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a função suspensa recusa a reabertura
falha: expect(screen.queryByRole('alertdialog', { name: 'Rever correção' })).toBeNull()
- confirmando: pedida !== null && (reabrir.isError || pedida === correcao?.versao),
+ confirmando: (reabrir.isError || pedida === correcao?.versao),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › reabrir sem saber se gravou
- confirmando: pedida !== null && (reabrir.isError || pedida === correcao?.versao),
+ confirmando: pedida !== null && (pedida === correcao?.versao),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a confirmação diz o aluno e a questão antes
- confirmando: pedida !== null && (reabrir.isError || pedida === correcao?.versao),
+ confirmando: pedida !== null && (reabrir.isError),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a confirmação diz o aluno e a questão antes
- definirPedida(correcao?.versao ?? null)
+ definirPedida(null)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › `CONFLITO`: a frase da aprovação no meio
- const abertas = discursivas.filter((discursiva) => !isAprovada(discursiva)).map((discursiva) => ({ discursiva, rascunho: rascunhoDe(discursiva) }))
+ const abertas = discursivas.filter(() => true).map((discursiva) => ({ discursiva, rascunho: rascunhoDe(discursiva) }))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › a em branco já lançada abre marcada
- emBranco: correcao?.niveis === null,
+ emBranco: false,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › o botão fica desligado enquanto falta um critério
- faltaMarcar: abertas.some(({ rascunho }) => !isCompleta(rascunho)),
+ faltaMarcar: false,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › no último aluno:
- const ultimo = posicao === alunos.length - 1
+ const ultimo = false
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx › no primeiro aluno, "Anterior" fica desligado
- primeiro={posicao === 0}
+ primeiro={false}
```

## Recomendações sem aplicar

| Origem | Recomendação | Destino ou motivo |
|---|---|---|
| `conformidade-reviewer` 1ª, `privacy-guardian` 1ª | A rota online `/professor/corrigir/:id/:numero` abre para uma prova do papel; as rotas `…/respostas` não filtram por `modo` | `TODO.md`, seção "Da assistente-e-papel-na-discursiva, tarefa 12.0, fora dela" (já registrada; os dois revisores só a repetem) |
| `privacy-guardian` 1ª | `folhasQueryOptions` (a lista com o nome dos alunos) sem `gcTime: 0` | `TODO.md`: muda o cache de uma lista que o painel da 11.0 também usa, fora desta tarefa |
| `privacy-guardian` 1ª | Prefixar "Sintético" nos nomes de aluno dos specs | Recusada: os nomes são fictícios e comuns na suíte (`Ana Souza` aparece em cinco specs de e2e); o dado de vitrine já é "Sintético" |
| `infra-guardian` 1ª | Cada "Salvar e ir para o próximo aluno" relê `GET …/papel/folhas` inteiro; atualizar só a contagem do aluno salvo | `TODO.md`: muda comportamento; o próprio revisor diz que a carga é pequena com uma professora por prova |
| `infra-guardian` 1ª | Reler a leitura do aluno também no salvamento incerto (`isSalvamentoIncerto`), como o `useReverNoPapel` | `TODO.md`: muda comportamento; o `PUT` é idempotente antes da aprovação |
| `infra-guardian` 1ª | As demais linhas (limite por usuário e escola, corrida do lançamento duplo, k6 sem mudança) | Sem ação: são constatações, não pedem mudança |
| `frontend-reviewer` 1ª | `EmptyState` de "Este lançamento não está disponível" com a ação "Voltar para a correção" dentro do cartão | Recusada: o link "Voltar para a correção" já está no cabeçalho da tela, na foto da escola vazia |
| `frontend-reviewer` 1ª | Medir a barra a 360 px com a rubrica 6 × 6 | Já coberta: `e2e/professor-lancar-discursivas.spec.ts` › `com a rubrica 6 × 6` mede o botão do rodapé com `toBeInViewport({ ratio: 1 })` |
| `frontend-reviewer` 1ª | As fotos de página inteira no celular saem distorcidas pelo rodapé `sticky`; o Aprovar rola 816 px a 1366 × 768 | Sem ação: aviso à Mesa (anotado) e a rolagem do Aprovar é a que `docs/interface.md` já prevê |
| `revisor-geral` 1ª | `Aprovar.tsx` importa `TITULO_DO_LANCAMENTO` de `prova-no-papel/lancar-discursivas`, e as pastas se cruzam | Recusada: não há ciclo hoje, e mover o rótulo para `paths.ts` ou `aprovar.ts` mexe em dois módulos que a tarefa não pede para reorganizar; fica para quem tocar a pasta `atividades` |
| `test-engineer` 1ª | `LancarDiscursivas.tsx`: a invalidação de `correcaoDoLote` em `onSettled` é redundante com o `gcTime: 0` da consulta | Recusada: o revisor aceita as duas saídas ("pode sair, ou ficar com um comentário") e a escolha não muda comportamento |
| `test-engineer` 2ª | `LancarDiscursivas.test.tsx`, o caso "reaberta, o Aprovar, as entregas, a Semana e a conta do desempenho releem": o `vi.spyOn(QueryClient.prototype, 'invalidateQueries')` só é restaurado na última linha; se o caso falhar antes, o espião vaza | Recusada: o caso passa verde e restaura o espião na última linha; o vazamento só existiria se o caso falhasse, e aí a falha já é o aviso |
| `test-engineer` 2ª | O caso do `CONFLITO` prova "nenhum `PUT` novo" pelo rótulo e pela contagem, sem clicar em "Ir para o próximo aluno" | Recusada: o caso já afirma o rótulo "Ir para o próximo aluno", o botão ligado e um `PUT` só, que é o que o bloco de `!isAprovada` exige; o clique é reforço |
| `conformidade-reviewer` 2ª, `revisor-geral` 2ª | `VOCABULARIO_DE_NOTA` copiado à mão de `e2e/support/professor/scenario.ts` para `Aprovar.test.tsx`; levar a constante para um módulo comum | Recusada: a unidade não importa do e2e, e o módulo comum é decisão de estrutura de teste, fora desta tarefa; as duas cópias são a mesma expressão hoje |
| `conformidade-reviewer` 2ª | A rota online `/professor/corrigir/:id/:numero` ainda abre para uma prova do papel; fechar antes do piloto | `TODO.md`, seção "Da assistente-e-papel-na-discursiva, tarefa 12.0, fora dela" (já registrada na 1ª rodada) |
| `revisor-geral` 2ª | Confirmar a equivalência do `.filter(({ rascunho }) => isCompleta(rascunho))` | Feito pelo `test-engineer` na 2ª rodada: a mutação é equivalente e a lista "ficam sem bloco" diz por quê |
| `frontend-reviewer` 2ª | Na foto de 1366 do painel da atividade, "Discursivas: 0 de 2 lançadas" aparece cortada na borda da área que rola por dentro; reservar um respiro no fim da área | Recusada: é a foto de página inteira de uma área que rola por dentro; nenhum RF pede o respiro, e não muda comportamento nem contrato |
| `frontend-reviewer` 2ª | No celular, o rótulo "FERRAMEN…" da barra de baixo aparece truncado | Fora desta tarefa: vem do menu geral, anterior a ela |
| `frontend-reviewer` 2ª | No celular, os botões "Abrir a atividade", "Revisar a correção" e "Segunda chamada" do painel ficam desalinhados | Recusada: o próprio revisor diz que é gosto e não bloqueia |
| `infra-guardian` 2ª | Os três itens do `TODO.md` seguem valendo (a lista relida a cada salvar; o salvamento incerto sem reler o aluno; `gcTime` de `folhasQueryOptions`) | Já estão no `TODO.md`, seção "Da assistente-e-papel-na-discursiva, tarefa 12.0, fora dela" |
| `privacy-guardian` 1ª da 11.0 | Conferir se "Desfazer" a presença de quem já tem nível lançado apaga os níveis | Conferido, sem mudança: o `desfazer` exige a aplicação **aberta** (`prova-no-papel.service.ts`, `#folhaDoAlunoTravada`) e o lançamento só existe com a aplicação **encerrada** (`discursivas-do-papel.service.ts`): nunca há nível a apagar |
| quem implementa | As rotas online `GET` e `PUT …/discursivas/:numero/respostas` não filtram por `modo`: a URL direta `/professor/corrigir/:id/:numero` de uma prova do papel abre a tela de correção online (todos em branco; nível dá `NIVEL_INVALIDO`) | `TODO.md`, seção "Da assistente-e-papel-na-discursiva, tarefa 12.0, fora dela" |
| quem implementa | A 360 px o rodapé da tela de lançar empilha três botões e come altura (o mesmo padrão do `Sheet` e da `Corrigir`) | Aceita: o botão principal fica à vista (`toBeInViewport`) e o `TODO.md` da 11.0 já registra o padrão |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 03:25:01 | 2026-12-15 03:25:22 | `tenancy-guardian` | 1 | APROVADO | aff6eb9ab56577b6c |
| 2026-12-15 03:24:39 | 2026-12-15 03:25:27 | `conformidade-reviewer` | 1 | APROVADO | a9604d7196764f5c6 |
| 2026-12-15 03:24:48 | 2026-12-15 03:25:40 | `privacy-guardian` | 1 | APROVADO | add3c4df88a638054 |
| 2026-12-15 03:25:05 | 2026-12-15 03:25:52 | `infra-guardian` | 1 | APROVADO | a380cf6ab258ad48c |
| 2026-12-15 03:24:30 | 2026-12-15 03:25:57 | `frontend-reviewer` | 1 | APROVADO | a94cf6385350b1354 |
| 2026-12-15 03:24:57 | 2026-12-15 03:26:21 | `revisor-geral` | 1 | APROVADO | adda4fdbd53aa2027 |
| 2026-12-15 03:24:52 | 2026-12-15 03:28:02 | `test-engineer` | 1 | REPROVADO | a79c0849c9fe2ec4e |
| 2026-12-15 03:54:53 | 2026-12-15 03:55:31 | `frontend-reviewer` | 2 | APROVADO | ad2fa5c474d75cb15 |
| 2026-12-15 03:55:14 | 2026-12-15 03:55:35 | `privacy-guardian` | 2 | APROVADO | a5eea0b09c616ce83 |
| 2026-12-15 03:55:06 | 2026-12-15 03:55:40 | `conformidade-reviewer` | 2 | APROVADO | a82f62c24eae9dacf |
| 2026-12-15 03:55:41 | 2026-12-15 03:55:55 | `tenancy-guardian` | 2 | APROVADO | a385daf210cae6fdd |
| 2026-12-15 03:55:34 | 2026-12-15 03:55:58 | `revisor-geral` | 2 | APROVADO | a18017913cff7b5c6 |
| 2026-12-15 03:55:48 | 2026-12-15 03:56:03 | `infra-guardian` | 2 | APROVADO | a1c32cc8c6ad230e3 |
| 2026-12-15 03:55:26 | 2026-12-15 03:56:46 | `test-engineer` | 2 | APROVADO | ae8afe493de827322 |
