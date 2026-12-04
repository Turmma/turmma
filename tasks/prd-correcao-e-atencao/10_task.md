# Tarefa 10.0 — Na tela, o professor corrige o gabarito e revisa o lote recorrigido

**Funcionalidade:** correcao-e-atencao · **Depende de:** 6.0
**Subagentes obrigatórios:** `frontend-reviewer`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Em `Aprovar`, cada questão oferece "Corrigir o gabarito", com o diálogo de ação oficial; o lote recorrigido mostra no alto o
que mudou, com a lista de quem mudou recolhida; Atividades da turma oferece "Corrigir de novo" quando o gabarito está
desatualizado.

## Contexto necessário

- `techspec.md` §8 ("Aprovar", "Atividades da turma")
- `cenarios.md` §4 ("Estados", a tabela de erros: `GABARITO_JA_E_ESTE`, `CONFLITO`, prazo ou conexão; "Textos": "Corrigir
  o gabarito", "Recorrigido, no alto", "Atividades da turma"), §4b (a primeira linha)
- `prd.md` RF2, §7 ("A atividade foi aplicada em outra turma…", "O professor rejeita…")
- `apps/web/src/areas/professor/atividades/Aprovar.tsx`, `aprovar.ts`, `AtividadesDaTurma.tsx` (`para_revisar` já diz
  "Correção para revisar"), `corrigir-de-novo.ts`
- `docs/interface.md` 1.4 e 1.9; `docs/roteiro-da-demonstracao.md` (confira com `grep` se passa pela aprovação)
- Recomendações da revisão da spec: a lista de quem mudou é a do lote, virtualizada acima de ~60 linhas; um caso do e2e
  `chromebook` com ela aberta

## Subtarefas

- [x] 10.1 — "Corrigir o gabarito" na linha da questão; o diálogo lê `GET …/gabarito` e mostra a questão, o de agora e o
  novo, as turmas, as contestações que serão aceitas e as que ficam abertas (das outras turmas, só contagem); "Corrigindo…"
  desligado, sem fechar por Esc; o resultado por turma em texto
- [x] 10.2 — O recorrigido no alto: "Gabarito corrigido: questão 2, de B para C (Ana, 01/12, 10h40)", "N alunos mudaram"
  em `details`, "O resultado anterior vale até você aprovar."
- [x] 10.3 — Atividades da turma: "Corrigir de novo" pelo `gabaritoDesatualizado` (o rótulo "Substituída" é da 1.0)
- [x] 10.4 — Estados (carregando, erro com "Tentar de novo"), a tabela de erros; em `docs/interface.md` 1.4 e 1.9, a
  correção do gabarito e o recorrigido (o destaque é da 3.0)
- [x] 10.5 — e2e `professor-gabarito`; testes de componente

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/atividades/Aprovar.tsx`, `apps/web/src/areas/professor/atividades/aprovar.ts` | alterado |
| `apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx`, `apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx` | novo |
| `apps/web/src/areas/professor/atividades/api/gabarito.ts` | novo |
| `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx`, `apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/Aprovar.test.tsx` | alterado |
| `e2e/professor-gabarito.spec.ts` | novo |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| o diálogo | unidade (componente) | a questão, o de agora e o novo, as turmas, as aceitas e as que ficam abertas | uma aberta de outra alternativa | `CorrigirGabarito.test.tsx` › "mostra a questão pelo número e pela habilidade…", "diz quantas contestações a resposta escolhida aceita…", "quando todas as abertas marcam a resposta escolhida…", "a questão 1, sem contestação e sem habilidade…", "com até 5 turmas os nomes vêm na frase; com 6…" |
| ocupado | unidade (componente) | "Corrigindo…" desligado; Esc não fecha | a resposta segurada | `CorrigirGabarito.test.tsx` › "o Esc não fecha, o fechamento do navegador reabre, e dois cliques mandam um pedido só", "sem pedido no ar, o fechamento pelo navegador fecha", "o corpo do pedido é a questão do diálogo e a alternativa escolhida", "o foco vai para a reserva ao sair"; `Aprovar.test.tsx` › "o diálogo reaberto lê o gabarito de novo…" |
| o resultado por turma | unidade (componente) | `recorrigida` com o lote pendente e com o aprovado, `sem_lote` (a aberta e a sem resposta, numa frase só), `esperando_a_funcao`, cada um com o texto | o estado do lote relido depois do `POST` | `CorrigirGabarito.test.tsx` › "diz as turmas para revisar, a que já estava neste gabarito, e numa frase só a aberta e a sem resposta…", "duas turmas para revisar vêm na mesma linha…", "com a função suspensa…", "a turma cujo lote foi decidido entre a correção e a leitura…", "se a leitura de depois falha…" |
| os erros | unidade (componente) | cada código com a frase e a ação da tabela | o erro fora da tabela não relê | `CorrigirGabarito.test.tsx` › "\"esta já é a resposta certa\"…", "volta à escolha mesmo que a releitura falhe…", "diz que não sabemos se foi salvo…" (prazo e conexão), "quando a releitura mostra que a correção entrou…", "o outro erro diz a frase do catálogo…"; `CONFLITO`: `Aprovar.test.tsx` › "aprovar um lote que mudou diz para conferir de novo, e relê o lote" e `e2e/professor-aprovar.spec.ts` |
| o recorrigido | unidade (componente) | o texto no alto; a lista recolhida | com e sem `substitui` | `Aprovar.test.tsx` › "Revisar a correção: o gabarito corrigido (10.0)": o alto, sem substituído, aprovado, ninguém mudou, 60 e 61 alunos, sem recorreção; o botão por questão, a rejeição, o destaque do lote de antes (D56), dois alunos de mesmo nome, a lista que volta recolhida no lote novo |
| "Corrigir de novo" | unidade (componente) | só com `gabaritoDesatualizado` | o lote aprovado sem desatualização não oferece | `AtividadesDaTurma.test.tsx` › "também aparece quando o lote vigente ficou no gabarito de antes…", "\"Corrigir de novo\" pelo gabarito desatualizado, quando…" |
| estados da tela | e2e | carregando, erro, com dado; o foco volta a quem abriu | — | `e2e/professor-gabarito.spec.ts` › "o diálogo carrega, erra com \"Tentar de novo\" e mostra o que vai acontecer…" (com a linha "27 de 28 · Quase todos acertaram" sem rolagem de lado, nos dois perfis) |
| recomeço da tela | e2e | a lista recarregada com o diálogo aberto; a resposta atrasada da correção anterior | `page.route` segurando a resposta | `e2e/professor-gabarito.spec.ts` › "recomeço: a resposta que se perde relê o lote por baixo do diálogo…", "com o pedido no ar o Esc não fecha; e a resposta atrasada…" |
| o fluxo inteiro | e2e | aprova, corrige, vê o que mudou, reaprova | nos perfis `chromebook` e `celular`, com axe; a lista aberta no `chromebook` | `e2e/professor-gabarito.spec.ts` › "o fluxo inteiro: aprova, corrige o gabarito, vê o que mudou…" (axe no resultado do diálogo e no recorrigido recolhido), "o fluxo inteiro, na volta: no recorrigido, abrir o destaque libera a aprovação…" (em dois casos pelo tempo de cada um), "com mais alunos que mudaram do que a tela desenha de uma vez…" |
| cabe na janela, uma ação cheia, vocabulário | e2e | o diálogo aberto inteiro dentro da janela a 1366 × 768 (`boundingBox`: `y >= 0` e `y + height <= 768`), rolando por dentro; `larguraExcedenteDoDialogo` e `horizontalOverflow` (`e2e/support/checks.ts`) zero no `chromebook` e no `celular`, com a lista de quem mudou aberta no `chromebook`; `VOCABULARIO_DE_NOTA` | sem `paginaNaoRola` em `Aprovar` (triagem) | `e2e/professor-gabarito.spec.ts` › `cabeNaJanela` nos casos "o diálogo carrega…" e "o fluxo inteiro…"; a lista aberta em "com mais alunos que mudaram…" |

`docs/roteiro-da-demonstracao.md`: `grep -n gabarito` não acha nada; o passo que passa pela aprovação não cita texto que esta tarefa mudou. O texto antigo do `CONFLITO` era citado só no `e2e/professor-aprovar.spec.ts`, atualizado aqui.

## Como testar

- `e2e/professor-aprovar.spec.ts › o botão de aprovar fica desligado até o último destaque ser aberto…` e
  `› rejeitar a correção exige justificativa…`
- Peças: `paginaNaoRola` (`e2e/support/coordenacao.ts`), `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts`)
- `node tools/ci/e2e.ts --manter-ambiente e2e/professor-gabarito.spec.ts`
- Telas: `professora`, `/aprovar/:atividadeAplicadaId` (`PROFESSOR_ROUTES.aprovar`), pelo "Revisar a correção" de
  Atividades da turma; o diálogo pelo "Corrigir o gabarito" de uma questão

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

As contestações na tela do professor (11.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| (1ª triagem) A prova aberta e a encerrada sem resposta numa frase só; o `recorrigida` lido pelo `estadoDoLote` relido (pendente, "para revisar"; aprovada, "o resultado aprovado já está neste gabarito"); o diálogo mostra a questão pelo número e pela habilidade, sem enunciado | O contrato não separa os dois casos do `sem_lote`, e separar mostraria de turma sem vínculo se a prova dela está aberta (regra 10, item 5) | `techspec.md` §4 ("O gabarito pela rota (6.0)", "Na tela (10.0)") e §8 ("Aprovar", o enunciado que não vem); `cenarios.md` §4 "Estados" |
| (2ª triagem) Mede-se o diálogo dentro da janela e sem rolagem de lado, sem `paginaNaoRola` em `Aprovar` | A página de `Aprovar` já rolava a 1366 × 768 antes desta spec; fazê-la caber é desenho da tela da ação oficial | `techspec.md` §8 ("Aprovar"); `cenarios.md` §4b "Cabe na janela, em `Aprovar`"; `11_task.md`; `TODO.md` ("Da correcao-e-atencao, tarefa 10.0, fora dela") |
| A lista de quem mudou sem biblioteca de virtualização (`content-visibility` acima de 60 linhas); os destaques abertos na tela valem para o lote em que foram abertos | Virtualizar tiraria linhas do leitor de tela e da busca da página; o recorrigido é outra entrega, e a validação registra o que foi aberto nela (D56) | `techspec.md` §8 ("Aprovar"); `cenarios.md` §4 "Na tela do gabarito (10.0)" |
| Frases que a spec não escrevia: a das outras turmas, "a correção mudou de novo", a turma que não se repete no `sem_lote`, os avisos de rejeitar e do resumo, o painel de Atividades da turma e o da função suspensa | A tela precisava de uma frase para cada estado que a API devolve | `cenarios.md` §4 "Na tela do gabarito (10.0)" |

## Mutações

--faltando: 0 linhas (114 blocos, 5 motivos)

Cada bloco sai de uma cláusula que o diff acrescenta e roda o caso que o nome diz (um trecho do título, sem caractere de expressão regular). Foram rodados um a um antes do portão: todos vermelhos. Os quatro termos sem bloco que o tire sozinho estão abaixo, com o motivo, e também a opção `cancelRefetch: false`, que nenhum bloco distingue.

Sem bloco, com o motivo (cada termo em crase, como o `--faltando` o procura):

- `entregaId === undefined`: só estreita o tipo. `openOuMostrar` roda de uma linha desenhada, que só existe com o lote lido, e o efeito do endereço só tem `verId` com o lote lido.
- `erro instanceof ApiError`: só estreita o tipo. Todo erro que sai de `authedGet` e de `authedRequest` já é `ApiError`, inclusive a conexão que cai (`INDISPONIVEL_TENTE_DE_NOVO`).
- `questao === undefined`, no `disabled` de confirmar: sem a questão não há escolha (o rádio só existe com ela), e `aConfirmar === undefined` já deixa o botão desligado.
- O `cancelRefetch: false` dos dois "Tentar de novo" (ordem da 1ª rodada, item 4) não é condição e não tem bloco que fique vermelho: o TanStack só cancela a leitura no ar quando já há dado em memória, e nos dois não há. O teste de cada um prova a leitura única nos dois cliques, e ela se mantém com e sem a opção (conferido tirando-a: os casos seguem verdes). Fica pelo padrão da casa.
- `desligada`, no `desligada={desligada || …}`: tem bloco (o que o tira fica vermelho em `o Esc não fecha, o fechamento do navegador reabre`), mas o atributo tem o mesmo nome do termo e o `--faltando` não o enxerga.

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › com até 5 turmas os nomes vêm na frase
-const onde = nomes.length > MAXIMO_DE_TURMAS_A_VISTA ? `${String(nomes.length)} turmas` : listaDeNomes.format(nomes)
+const onde = listaDeNomes.format(nomes)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › com até 5 turmas os nomes vêm na frase
-const quem = nomes.length === 1 ? 'A turma' : 'Cada turma'
+const quem = 'Cada turma'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz quantas contestações a resposta escolhida aceita
-return { aceitas: soma(abertas.filter((linha) => linha.alternativa === escolha)), continuam: soma(abertas.filter((linha) => linha.alternativa !== escolha)) }
+return { aceitas: soma(abertas), continuam: soma(abertas.filter((linha) => linha.alternativa !== escolha)) }
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz quantas contestações a resposta escolhida aceita
-if (aceitas === 0) return `Nenhuma contestação aberta desta questão marcou ${letra}.`
+if (false) return `Nenhuma contestação aberta desta questão marcou ${letra}.`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz quantas contestações a resposta escolhida aceita
-return aceitas === 1 ? `1 contestação marcou ${letra} e será aceita.` : `${String(aceitas)} contestações marcaram ${letra} e serão aceitas.`
+return false ? `1 contestação marcou ${letra} e será aceita.` : `${String(aceitas)} contestações marcaram ${letra} e serão aceitas.`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz quantas contestações a resposta escolhida aceita
-const quantas = continuam === 1 ? '1 contestação marcou outra alternativa.' : `${String(continuam)} contestações marcaram outra alternativa.`
+const quantas = false ? '1 contestação marcou outra alternativa.' : `${String(continuam)} contestações marcaram outra alternativa.`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › a questão sem contestação não fala em contestação
-if (abertasDeOutrasTurmas.length === 0) return undefined
+if (false) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz quantas contestações a resposta escolhida aceita
-const turmas = abertasDeOutrasTurmas.map((linha) => `${nomeDa.get(linha.turmaId) ?? 'outra turma'} (${String(linha.abertas)})`).sort(porNome)
+const turmas = abertasDeOutrasTurmas.map((linha) => `${'outra turma'} (${String(linha.abertas)})`).sort(porNome)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › com a função suspensa, diz que o gabarito fica corrigido
-return quantas === 1 ? '1 contestação aceita.' : `${String(quantas)} contestações aceitas.`
+return false ? '1 contestação aceita.' : `${String(quantas)} contestações aceitas.`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › numa frase só a aberta e a sem resposta
-if (resultado === 'sem_lote') return 'sem_lote'
+if (false) return 'sem_lote'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › com a função suspensa, diz que o gabarito fica corrigido
-if (resultado === 'esperando_a_funcao') return 'esperando'
+if (false) return 'esperando'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › numa frase só a aberta e a sem resposta
-if (estado === 'pendente') return 'para_revisar'
+if (false) return 'para_revisar'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › a turma cujo lote foi decidido entre a correção e a leitura
-return estado === 'aprovada' ? 'ja_no_gabarito' : 'mudou_de_novo'
+return 'ja_no_gabarito' ?? 'mudou_de_novo'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › numa frase só a aberta e a sem resposta
-const lidas = aplicacoes.map(({ atividadeAplicadaId, turmaId, resultado }) => ({ nome: nomeDa.get(turmaId) ?? 'Turma da atividade', desfecho: desfechoDaAplicacao(resultado, estadoDa.get(atividadeAplicadaId)) }))
+const lidas = aplicacoes.map(({ atividadeAplicadaId, turmaId, resultado }) => ({ nome: 'Turma da atividade', desfecho: desfechoDaAplicacao(resultado, estadoDa.get(atividadeAplicadaId)) }))
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › numa frase só a aberta e a sem resposta
-const turmas = new Set(lidas.filter((lida) => lida.desfecho === desfecho && (desfecho !== 'sem_lote' || !comLote.has(lida.nome))).map((lida) => lida.nome))
+const turmas = new Set(lidas.filter((lida) => true && (desfecho !== 'sem_lote' || !comLote.has(lida.nome))).map((lida) => lida.nome))
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › a turma com a segunda chamada ainda aberta não é repetida
-const turmas = new Set(lidas.filter((lida) => lida.desfecho === desfecho && (desfecho !== 'sem_lote' || !comLote.has(lida.nome))).map((lida) => lida.nome))
+const turmas = new Set(lidas.filter((lida) => lida.desfecho === desfecho).map((lida) => lida.nome))
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › numa frase só a aberta e a sem resposta
-const turmas = new Set(lidas.filter((lida) => lida.desfecho === desfecho && (desfecho !== 'sem_lote' || !comLote.has(lida.nome))).map((lida) => lida.nome))
+const turmas = new Set(lidas.filter((lida) => lida.desfecho === desfecho && (!comLote.has(lida.nome))).map((lida) => lida.nome))
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › numa frase só a aberta e a sem resposta
-const turmas = new Set(lidas.filter((lida) => lida.desfecho === desfecho && (desfecho !== 'sem_lote' || !comLote.has(lida.nome))).map((lida) => lida.nome))
+const turmas = new Set(lidas.filter((lida) => lida.desfecho === desfecho && (desfecho !== 'sem_lote')).map((lida) => lida.nome))
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › numa frase só a aberta e a sem resposta
-return turmas.size === 0 ? [] : [frase(listaDeNomes.format([...turmas].sort(porNome)))]
+return [frase(listaDeNomes.format([...turmas].sort(porNome)))]
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › o outro erro diz a frase do catálogo
-const isSalvamentoIncerto = (erro: unknown) => erro instanceof ApiError && (erro.codigo === ErrorCode.TEMPO_ESGOTADO || erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)
+const isSalvamentoIncerto = (erro: unknown) => erro instanceof ApiError && true
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz que não sabemos se foi salvo
-const isSalvamentoIncerto = (erro: unknown) => erro instanceof ApiError && (erro.codigo === ErrorCode.TEMPO_ESGOTADO || erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)
+const isSalvamentoIncerto = (erro: unknown) => erro instanceof ApiError && (erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz que não sabemos se foi salvo
-const isSalvamentoIncerto = (erro: unknown) => erro instanceof ApiError && (erro.codigo === ErrorCode.TEMPO_ESGOTADO || erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)
+const isSalvamentoIncerto = (erro: unknown) => erro instanceof ApiError && (erro.codigo === ErrorCode.TEMPO_ESGOTADO)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › o outro erro diz a frase do catálogo
-export const isGabaritoJaEEste = (erro: unknown) => erro instanceof ApiError && erro.codigo === ErrorCode.GABARITO_JA_E_ESTE
+export const isGabaritoJaEEste = (erro: unknown) => erro instanceof ApiError
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › volta à escolha e relê o gabarito
-export const pedeReleituraDoGabarito = (erro: unknown) => isGabaritoJaEEste(erro) || isSalvamentoIncerto(erro)
+export const pedeReleituraDoGabarito = (erro: unknown) => isSalvamentoIncerto(erro)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz que não sabemos se foi salvo
-export const pedeReleituraDoGabarito = (erro: unknown) => isGabaritoJaEEste(erro) || isSalvamentoIncerto(erro)
+export const pedeReleituraDoGabarito = (erro: unknown) => isGabaritoJaEEste(erro)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz que não sabemos se foi salvo
-return isSalvamentoIncerto(erro) ? AVISO_DE_SALVAMENTO_INCERTO : errorMessage(erro)
+return errorMessage(erro)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › diz no alto a questão, de qual para qual
-return `Gabarito corrigido: questão ${String(questao)}, de ${letraDoGabarito(de)} para ${letraDoGabarito(para)} (${corrigidoPor?.nome ?? AUTOR_QUE_SAIU}, ${formatDayAndTime(corrigidoEm, { agora })})`
+return `Gabarito corrigido: questão ${String(questao)}, de ${letraDoGabarito(de)} para ${letraDoGabarito(para)} (${corrigidoPor?.nome}, ${formatDayAndTime(corrigidoEm, { agora })})`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › substituindo um aprovado sem ninguém mudar de acertos
 export function textoDeQuemMudou(quantos: number): string {
-if (quantos === 0) return 'Nenhum aluno mudou de acertos'
+if (false) return 'Nenhum aluno mudou de acertos'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › aprovado o recorrigido, o que mudou continua dito
-return quantos === 1 ? '1 aluno mudou' : `${String(quantos)} alunos mudaram`
+return false ? '1 aluno mudou' : `${String(quantos)} alunos mudaram`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir-de-novo.ts
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › a função ainda suspensa é dita no painel
-if (atividade.entrega === null) return TEXTO_SEM_CORRECAO[semCorrecao(atividade) ?? 'correcao_suspensa']
+if (false) return TEXTO_SEM_CORRECAO[semCorrecao(atividade) ?? 'correcao_suspensa']
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir-de-novo.ts
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › pelo gabarito desatualizado
-if (atividade.gabaritoDesatualizado === true) return TEXTO_CONTINUA_NO_GABARITO_DE_ANTES
+if (false) return TEXTO_CONTINUA_NO_GABARITO_DE_ANTES
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › também aparece quando o lote vigente ficou no gabarito de antes
-if (estado === 'aprovada') return 'O gabarito foi corrigido, e a correção aprovada ainda é a do gabarito de antes: é ela que os alunos veem. Peça a correção de novo, e o resultado muda quando você aprovar.'
+if (false) return 'O gabarito foi corrigido, e a correção aprovada ainda é a do gabarito de antes: é ela que os alunos veem. Peça a correção de novo, e o resultado muda quando você aprovar.'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › só existe quando a atividade encerrou sem correção que valha
-return motivo === 'correcao_suspensa' || motivo === 'lote_rejeitado' || aplicada.gabaritoDesatualizado === true
+return motivo === 'lote_rejeitado' || aplicada.gabaritoDesatualizado === true
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › só existe quando a atividade encerrou sem correção que valha
-return motivo === 'correcao_suspensa' || motivo === 'lote_rejeitado' || aplicada.gabaritoDesatualizado === true
+return motivo === 'correcao_suspensa' || aplicada.gabaritoDesatualizado === true
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › também aparece quando o lote vigente ficou no gabarito de antes
-return motivo === 'correcao_suspensa' || motivo === 'lote_rejeitado' || aplicada.gabaritoDesatualizado === true
+return motivo === 'correcao_suspensa' || motivo === 'lote_rejeitado'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › também aparece quando o lote vigente ficou no gabarito de antes
-if (aplicada.gabaritoDesatualizado === true) return textoDoGabaritoDeAntes(estado)
+if (false) return textoDoGabaritoDeAntes(estado)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › só existe quando a atividade encerrou sem correção que valha
-{canCorrigirDeNovo(aplicada) && (
+{true && (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › só existe quando a atividade encerrou sem correção que valha
-{canCorrigirDeNovo(aplicada) && (
-<Button variante="secundario" disabled={corrigindo !== undefined} onClick={() => corrigirDeNovo(aplicada)}>
-{corrigindo === aplicada.id ? 'Corrigindo…' : 'Corrigir de novo'}
-</Button>
-)}
+{null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o navegador pula o desenho das linhas fora da vista
-const longa = (mudaram?.length ?? 0) > LINHAS_DESENHADAS_DE_UMA_VEZ
+const longa = false
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › diz no alto a questão, de qual para qual
-{mudaram !== undefined &&
+{false && mudaram !== undefined &&
 (mudaram.length === 0 ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › substituindo um aprovado sem ninguém mudar de acertos
 {mudaram !== undefined &&
-(mudaram.length === 0 ? (
+(false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o navegador pula o desenho das linhas fora da vista
-<li key={aluno.alunoId} className={`flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 px-3 py-2 ${longa ? '[contain-intrinsic-size:auto_2.75rem] [content-visibility:auto]' : ''}`}>
+<li key={aluno.alunoId} className={`flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 px-3 py-2 ${false ? '[contain-intrinsic-size:auto_2.75rem] [content-visibility:auto]' : ''}`}>
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › diz no alto a questão, de qual para qual
-{outrasEmOrdemDeNome(mudaram).map((aluno) => (
+{mudaram.map((aluno) => (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › sem lote aprovado substituído, diz só o que mudou
-{mudaram !== undefined && esperando && <p className="break-words">{TEXTO_DO_RESULTADO_ANTERIOR}</p>}
+{esperando && <p className="break-words">{TEXTO_DO_RESULTADO_ANTERIOR}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › aprovado o recorrigido, o que mudou continua dito
-{mudaram !== undefined && esperando && <p className="break-words">{TEXTO_DO_RESULTADO_ANTERIOR}</p>}
+{mudaram !== undefined && <p className="break-words">{TEXTO_DO_RESULTADO_ANTERIOR}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › substituindo um aprovado sem ninguém mudar de acertos
-{mudaram !== undefined && esperando && <p className="break-words">{TEXTO_DO_RESULTADO_ANTERIOR}</p>}
+{mudaram !== undefined && esperando && <></>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o destaque aberto no lote de antes volta a fechado
-const abertos = lidos !== undefined && lidos.entregaId === entregaId ? lidos.porAluno : NENHUM_LIDO
+const abertos = lidos !== null && lidos.entregaId === entregaId ? lidos.porAluno : NENHUM_LIDO
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o destaque aberto no lote de antes volta a fechado
-const abertos = lidos !== undefined && lidos.entregaId === entregaId ? lidos.porAluno : NENHUM_LIDO
+const abertos = lidos !== undefined ? lidos.porAluno : NENHUM_LIDO
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › abrir de novo o mesmo destaque não chama a API outra vez
-definirLidos((atuais) => ({ entregaId: pedido.entregaId, porAluno: { ...(atuais?.entregaId === pedido.entregaId ? atuais.porAluno : NENHUM_LIDO), [aberto.destaque.alunoId]: aberto } }))
+definirLidos((atuais) => ({ entregaId: pedido.entregaId, porAluno: { ...NENHUM_LIDO, [aberto.destaque.alunoId]: aberto } }))
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a abertura do lote de antes que responde depois da correção
-definirLidos((atuais) => ({ entregaId: pedido.entregaId, porAluno: { ...(atuais?.entregaId === pedido.entregaId ? atuais.porAluno : NENHUM_LIDO), [aberto.destaque.alunoId]: aberto } }))
+definirLidos((atuais) => ({ entregaId: entregaId ?? '', porAluno: { ...(atuais?.entregaId === pedido.entregaId ? atuais.porAluno : NENHUM_LIDO), [aberto.destaque.alunoId]: aberto } }))
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › dois cliques seguidos no mesmo destaque mandam uma abertura só
-if (emAbertura.current.size > 0 || entregaId === undefined) return
+if (entregaId === undefined) return
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › de destaque ainda fechado não abre o painel nem registra abertura
-if (verId === undefined || entregaId === undefined || abertos[verId] !== undefined || emAbertura.current.size > 0) return
+if (entregaId === undefined || abertos[verId] !== undefined || emAbertura.current.size > 0) return
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › de destaque já aberto lê as respostas uma vez só
-if (verId === undefined || entregaId === undefined || abertos[verId] !== undefined || emAbertura.current.size > 0) return
+if (verId === undefined || entregaId === undefined || emAbertura.current.size > 0) return
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › não manda uma segunda leitura por cima dela
-if (verId === undefined || entregaId === undefined || abertos[verId] !== undefined || emAbertura.current.size > 0) return
+if (verId === undefined || entregaId === undefined || abertos[verId] !== undefined) return
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a abertura que falha não abre o painel
-const abrindo = abrir.isPending && abrir.variables.alunoId === destaque.alunoId
+const abrindo = abrir.variables !== undefined && abrir.variables.alunoId === destaque.alunoId
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a abertura no ar e a que falha são ditas só na linha do destaque delas
-const abrindo = abrir.isPending && abrir.variables.alunoId === destaque.alunoId
+const abrindo = abrir.isPending
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a abertura no ar e a que falha são ditas só na linha do destaque delas
-{abrir.isError && abrir.variables.alunoId === destaque.alunoId && doPainel?.alunoId !== destaque.alunoId && (
+{abrir.variables !== undefined && abrir.variables.alunoId === destaque.alunoId && doPainel?.alunoId !== destaque.alunoId && (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a abertura que falha não abre o painel
-{abrir.isError && abrir.variables.alunoId === destaque.alunoId && doPainel?.alunoId !== destaque.alunoId && (
+{abrir.isError && doPainel?.alunoId !== destaque.alunoId && (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a leitura do painel que falha mostra o erro no painel
-{abrir.isError && abrir.variables.alunoId === destaque.alunoId && doPainel?.alunoId !== destaque.alunoId && (
+{abrir.isError && abrir.variables.alunoId === destaque.alunoId && (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a abertura que falha não abre o painel
-{abrir.isError && abrir.variables.alunoId === destaque.alunoId && doPainel?.alunoId !== destaque.alunoId && (
-<p role="alert" className="mx-4 mb-3 rounded-controle bg-erro-cx p-3 break-words text-erro">
-{errorMessage(abrir.error)}
-</p>
-)}
+{abrir.isError && abrir.variables.alunoId === destaque.alunoId && doPainel?.alunoId !== destaque.alunoId && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o lote que não foi recorrigido não tem o bloco
-{dados.recorrecao !== undefined && <Recorrigido key={dados.entrega.id} recorrecao={dados.recorrecao} esperando={pendente} />}
+{dados.recorrecao === undefined && <Recorrigido key={dados.entrega.id} recorrecao={dados.recorrecao} esperando={pendente} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › diz no alto a questão, de qual para qual
-{dados.recorrecao !== undefined && <Recorrigido key={dados.entrega.id} recorrecao={dados.recorrecao} esperando={pendente} />}
+{dados.recorrecao !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › cada questão do resumo oferece
-{doDialogoDoGabarito !== undefined && (
+{doDialogoDoGabarito === undefined && (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › cada questão do resumo oferece
-{doDialogoDoGabarito !== undefined && (
-<CorrigirGabarito
-key={doDialogoDoGabarito.numero}
-atividadeAplicadaId={atividadeAplicadaId}
-numeroDaQuestao={doDialogoDoGabarito.numero}
-habilidade={doDialogoDoGabarito.habilidade}
-aoFechar={() => definirQuestaoNoDialogo(undefined)}
-focoDeReserva={() => situacao.current?.focus()}
-/>
-)}
+{doDialogoDoGabarito !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › enquanto a leitura do painel está no ar
-) : abrir.isError && abrir.variables.alunoId === doPainel.alunoId ? (
+) : abrir.variables !== undefined && abrir.variables.alunoId === doPainel.alunoId ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a abertura no ar e a que falha são ditas só na linha do destaque delas
-) : abrir.isError && abrir.variables.alunoId === doPainel.alunoId ? (
+) : abrir.isError ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz quantas contestações a resposta escolhida aceita
-const contagem = escolha === undefined ? undefined : contestacoesDaEscolha(questao.abertas, escolha)
+const contagem = undefined as ReturnType<typeof contestacoesDaEscolha> | undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › mostra a questão pelo número e pela habilidade
-<dd className="t-apoio text-tinta">{escolha === undefined ? 'a escolher' : letraDoGabarito(escolha)}</dd>
+<dd className="t-apoio text-tinta">{'a escolher'}</dd>
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › com até 5 turmas os nomes vêm na frase
-{turmas.length > MAXIMO_DE_TURMAS_A_VISTA && (
+{turmas.length > 0 && (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › com até 5 turmas os nomes vêm na frase
-{turmas.length > MAXIMO_DE_TURMAS_A_VISTA && (
-<details className="min-w-0">
-<summary className="min-h-11 cursor-pointer py-2 text-caramelo-texto underline">Ver as {String(turmas.length)} turmas</summary>
-<ul aria-label="Turmas em que a atividade foi aplicada" className="m-0 flex list-none flex-wrap gap-x-3 gap-y-1 p-0 text-sm text-apoio">
-{turmas.map((nome) => (
-<li key={nome}>{nome}</li>
-))}
-</ul>
-</details>
-)}
+{turmas.length > MAXIMO_DE_TURMAS_A_VISTA && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › mostra a questão pelo número e pela habilidade
-rotulo={alternativa === questao.gabaritoEfetivo ? `${letraDoGabarito(alternativa)} (a de agora)` : letraDoGabarito(alternativa)}
+rotulo={letraDoGabarito(alternativa)}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › o Esc não fecha, o fechamento do navegador reabre
-desligada={desligada || alternativa === questao.gabaritoEfetivo}
+desligada={alternativa === questao.gabaritoEfetivo}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › mostra a questão pelo número e pela habilidade
-desligada={desligada || alternativa === questao.gabaritoEfetivo}
+desligada={desligada}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › a questão 1, sem contestação e sem habilidade
-{abertas && contagem !== undefined && escolha !== undefined && <p className="break-words text-apoio">{textoDasQueSeraoAceitas(contagem.aceitas, escolha)}</p>}
+{contagem !== undefined && escolha !== undefined && <p className="break-words text-apoio">{textoDasQueSeraoAceitas(contagem.aceitas, escolha)}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz quantas contestações a resposta escolhida aceita
-{abertas && contagem !== undefined && escolha !== undefined && <p className="break-words text-apoio">{textoDasQueSeraoAceitas(contagem.aceitas, escolha)}</p>}
+{abertas && contagem === undefined && escolha !== undefined && <p className="break-words text-apoio">{textoDasQueSeraoAceitas(contagem.aceitas, escolha)}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz quantas contestações a resposta escolhida aceita
-{abertas && contagem !== undefined && escolha !== undefined && <p className="break-words text-apoio">{textoDasQueSeraoAceitas(contagem.aceitas, escolha)}</p>}
+{abertas && contagem !== undefined && escolha === undefined && <p className="break-words text-apoio">{textoDasQueSeraoAceitas(contagem.aceitas, escolha)}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz quantas contestações a resposta escolhida aceita
-{abertas && contagem !== undefined && escolha !== undefined && <p className="break-words text-apoio">{textoDasQueSeraoAceitas(contagem.aceitas, escolha)}</p>}
+{abertas && contagem !== undefined && escolha !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz quantas contestações a resposta escolhida aceita
-{contagem !== undefined && contagem.continuam > 0 && <p className="break-words text-apoio">{textoDasQueContinuamAbertas(contagem.continuam)}</p>}
+{contagem === undefined && contagem.continuam > 0 && <p className="break-words text-apoio">{textoDasQueContinuamAbertas(contagem.continuam)}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › a questão sem contestação não fala em contestação
-{contagem !== undefined && contagem.continuam > 0 && <p className="break-words text-apoio">{textoDasQueContinuamAbertas(contagem.continuam)}</p>}
+{contagem !== undefined && <p className="break-words text-apoio">{textoDasQueContinuamAbertas(contagem.continuam)}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz quantas contestações a resposta escolhida aceita
-{contagem !== undefined && contagem.continuam > 0 && <p className="break-words text-apoio">{textoDasQueContinuamAbertas(contagem.continuam)}</p>}
+{contagem !== undefined && contagem.continuam > 0 && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz quantas contestações a resposta escolhida aceita
-{outras !== undefined && <p className="text-sm break-words text-sutil">{outras}</p>}
+{outras === undefined && <p className="text-sm break-words text-sutil">{outras}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › diz quantas contestações a resposta escolhida aceita
-{outras !== undefined && <p className="text-sm break-words text-sutil">{outras}</p>}
+{outras !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › a turma com a segunda chamada ainda aberta não é repetida
-{feita.contestacoesAceitas > 0 && <p className="break-words text-apoio">{textoDasAceitas(feita.contestacoesAceitas)}</p>}
+{true && <p className="break-words text-apoio">{textoDasAceitas(feita.contestacoesAceitas)}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › com a função suspensa, diz que o gabarito fica corrigido
-{feita.contestacoesAceitas > 0 && <p className="break-words text-apoio">{textoDasAceitas(feita.contestacoesAceitas)}</p>}
+{feita.contestacoesAceitas > 0 && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › numa frase só a aberta e a sem resposta
-useEffect(() => inicio.current?.focus(), [])
+useEffect(() => undefined, [])
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › numa frase só a aberta e a sem resposta
-{depois.data !== undefined ? (
+{false && depois.data !== undefined ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › se a leitura de depois falha
-) : depois.isError ? (
+) : false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o destaque aberto no lote de antes volta a fechado
-onSuccess: () => void recarregarDepoisDoLote(cliente),
+onSuccess: () => undefined,
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › o outro erro diz a frase do catálogo
-if (!pedeReleituraDoGabarito(erro)) return
+if (false) return
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › volta à escolha mesmo que a releitura falhe
-if (isGabaritoJaEEste(erro)) aoVoltarAEscolha()
+if (false) aoVoltarAEscolha()
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › dois cliques mandam um pedido só
-if (enviando.current) return
+if (false) return
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › o Esc não fecha, o fechamento do navegador reabre
-if (corrigindo) andamento.current?.focus()
+if (false) andamento.current?.focus()
 }, [corrigindo, reaberturas])
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › o Esc não fecha, o fechamento do navegador reabre
-}, [corrigindo, reaberturas])
+}, [corrigindo])
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › volta à escolha e relê o gabarito
-if (falhou) falha.current?.focus()
+if (false) falha.current?.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › mostra a questão pelo número e pela habilidade
-if (questao !== undefined && leitura.data !== undefined) return <EscolhaDoGabarito gabarito={leitura.data} questao={questao} escolha={escolha} aoEscolher={aoEscolher} desligada={desligada} />
+if (questao === undefined && leitura.data !== undefined) return <EscolhaDoGabarito gabarito={leitura.data} questao={questao} escolha={escolha} aoEscolher={aoEscolher} desligada={desligada} />
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › mostra a questão pelo número e pela habilidade
-if (questao !== undefined && leitura.data !== undefined) return <EscolhaDoGabarito gabarito={leitura.data} questao={questao} escolha={escolha} aoEscolher={aoEscolher} desligada={desligada} />
+if (questao !== undefined && leitura.data === undefined) return <EscolhaDoGabarito gabarito={leitura.data} questao={questao} escolha={escolha} aoEscolher={aoEscolher} desligada={desligada} />
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › carregando, sem confirmar
-if (leitura.isError) return <ErrorState erro={leitura.error} tentando={leitura.isFetching} aoTentarDeNovo={() => void leitura.refetch({ cancelRefetch: false })} />
+if (false) return <ErrorState erro={leitura.error} tentando={leitura.isFetching} aoTentarDeNovo={() => void leitura.refetch({ cancelRefetch: false })} />
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › quando a releitura mostra que a correção entrou
-const aConfirmar = escolha === questao?.gabaritoEfetivo ? undefined : escolha
+const aConfirmar = escolha
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › o Esc não fecha, o fechamento do navegador reabre
-{corrigindo ? 'Corrigindo as turmas. Espere o resultado.' : ''}
+{''}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › o outro erro diz a frase do catálogo
-{erro === null ? '' : textoDaFalhaNoGabarito(erro)}
+{''}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › mostra a questão pelo número e pela habilidade
-<Button variante="oficial" onClick={() => (aConfirmar === undefined ? undefined : aoConfirmar(aConfirmar))} disabled={questao === undefined || aConfirmar === undefined || corrigindo} className="w-full min-w-0">
+<Button variante="oficial" onClick={() => aoConfirmar(aConfirmar as number)} disabled={questao === undefined || corrigindo} className="w-full min-w-0">
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › o Esc não fecha, o fechamento do navegador reabre
-<Button variante="oficial" onClick={() => (aConfirmar === undefined ? undefined : aoConfirmar(aConfirmar))} disabled={questao === undefined || aConfirmar === undefined || corrigindo} className="w-full min-w-0">
+<Button variante="oficial" onClick={() => (aConfirmar === undefined ? undefined : aoConfirmar(aConfirmar))} disabled={questao === undefined || aConfirmar === undefined} className="w-full min-w-0">
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › o Esc não fecha, o fechamento do navegador reabre
-{corrigindo ? ROTULO_CORRIGINDO : ROTULO_DE_CORRIGIR_O_GABARITO}
+{ROTULO_DE_CORRIGIR_O_GABARITO}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › o outro erro diz a frase do catálogo
-correcao.reset()
+undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › o Esc não fecha, o fechamento do navegador reabre
-aoFechar={() => (corrigindo ? undefined : aoFechar())}
+aoFechar={aoFechar}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › o Esc não fecha, o fechamento do navegador reabre
-aoFecharPeloNavegador={() => (corrigindo ? definirReaberturas((vezes) => vezes + 1) : aoFechar())}
+aoFecharPeloNavegador={aoFechar}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › o foco vai para a reserva ao sair
-{...(focoDeReserva === undefined ? {} : { focoDeReserva })}
+{...{}}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › mostra a questão pelo número e pela habilidade
-Questão {String(numeroDaQuestao)} · {habilidade === null ? ROTULO_SEM_HABILIDADE : `${habilidade.codigo}: ${habilidade.descricao}`}
+Questão {String(numeroDaQuestao)} · {ROTULO_SEM_HABILIDADE}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › numa frase só a aberta e a sem resposta
-{correcao.isSuccess ? (
+{false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/api/gabarito.ts
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › se a leitura de depois falha
-return leituraDoGabarito(atividadeAplicadaId, [...CORRECAO_QUERY_KEY, 'gabarito', atividadeAplicadaId, 'depois', correcao])
+return leituraDoGabarito(atividadeAplicadaId, [...CORRECAO_QUERY_KEY, 'gabarito', atividadeAplicadaId])
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx › carregando, sem confirmar
-focoInicial={inicio}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/api/gabarito.ts
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o diálogo reaberto lê o gabarito de novo
-gcTime: 0,
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › volta recolhida: é a de outro lote
-<Recorrigido key={dados.entrega.id} recorrecao={dados.recorrecao}
+<Recorrigido recorrecao={dados.recorrecao}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › dois alunos de mesmo nome na lista de quem mudou
-return [...outras].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') || a.alunoId.localeCompare(b.alunoId))
+return [...outras].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| herdada da 3.0 (frontend e pedagogia, 1ª) | Foto de "Quase todos acertaram" a 360 e a 1366 px | A vitrine não chega a esse estado (os lotes dela têm um corrigido); o e2e desta tarefa confere o texto sem rolagem de lado nos dois perfis. Fica para o Validador |
| herdada da 3.0 (pedagogia, 1ª) | Frase de ajuda na linha "Quase todos acertaram" | Não aplicada: texto novo que a spec não pede e que acrescenta juízo ao fato (D88). `TODO.md`, seção da 10.0 |
| herdada da 5.0 (conformidade, 1ª) | A tela do lote rejeitado não mostrar `decidida_por` como autor quando a justificativa for a do bloco de volta do código | Fora das subtarefas: só acontece depois do SQL manual de volta. Segue no `TODO.md`, na linha da auditoria de sistema da 5.0 |
| herdada da 5.0 (infra, 1ª) | `EXPLAIN` das leituras a mais se a tela ler em polling | Não se aplica: `Aprovar` não faz polling |
| frontend-reviewer, 1ª (1) | Diálogo sem enunciado nem texto das alternativas: caminho para abrir a questão, ou enunciado no contrato | `TODO.md` (dono: Arquiteto). É a divergência da 1ª triagem, em `cenarios.md` §4 "Estados" ("o enunciado não vem"); o RF2 do PRD não o pede; muda contrato |
| frontend-reviewer, 1ª (2) | "Confira abaixo" não aponta para nada no diálogo; sugere "Confira o gabarito de agora, acima, antes de tentar de novo" | `TODO.md` (dono: Arquiteto). A frase é a da tabela de erros de `cenarios.md` §4, linha "prazo ou conexão" |
| frontend-reviewer, 1ª (3) | Releitura que falha com dado em memória fica silenciosa; dizer e oferecer "Tentar de novo" | `TODO.md`. Muda o comportamento da tela (aviso e ação novos) |
| frontend-reviewer, 1ª (4) | Letra minúscula na tabela e maiúscula no diálogo e no quadro | `TODO.md`. A minúscula é anterior à tarefa e vale também no painel do destaque (`Aprovar.tsx`, coluna `gabarito`; `aprovar.ts`, `letraDaAlternativa`), conferida no `e2e/professor-aprovar.spec.ts`; unificar muda a tela inteira |
| frontend-reviewer, 1ª (5) | Rolagem a 1366 × 768: o quadro novo empurra as abas para trás da barra presa; a 360 px a barra e a navegação cobrem parte do quadro | `TODO.md`, junto da linha da rolagem de `Aprovar` (10.0, triagem do Arquiteto): entra no desenho pendente (`techspec.md` §8) |
| frontend-reviewer, 1ª (7) | Quadro escrito à mão repete o tom `info` do `Alert` | `TODO.md`: avaliar na recomposição da área |
| frontend-reviewer, 1ª (8) | Semente da vitrine incoerente, e sem o estado "Corrigir de novo" por gabarito desatualizado | `TODO.md` (dono: Implementador, próxima tarefa com tela): `tools/vitrine/` está fora desta tarefa |
| conformidade-reviewer, 1ª (1) | A frase do `CONFLITO` perdeu "e nada foi aprovado" | `TODO.md` (dono: Arquiteto). O texto é o da tabela de erros de `cenarios.md` §4, linha `CONFLITO` (aprovar) |
| conformidade-reviewer, 1ª (2) | No recorrigido que substitui um aprovado, dizer quem aprovou o lote que continua valendo | `TODO.md` (dono: Arquiteto): a `recorrecao` traz o substituído só pelo id; muda contrato |
| conformidade-reviewer, 1ª (3) | Na validação, citar o e2e da 10.0 junto dos testes da 6.0 para o "nasce pendente" | `TODO.md` (dono: Validador) |
| infra-guardian, 1ª (1) e revisor-geral, 1ª (3) | Restringir o que `recarregarDepoisDoLote` invalida; tirar a leitura "de depois" do alcance | `TODO.md`. Condicional nos dois: hoje são poucas leituras, e nada dispara a releitura com o resultado aberto |
| infra-guardian, 1ª (2) | Se o `POST` passar a recorrigir de forma assíncrona, a leitura de depois deve esperar | Recusada nesta tarefa: a condição não existe hoje, e o revisor diz "não muda nada agora"; fica em `achados/` para a retro |
| privacy-guardian, 1ª | Contagem 1 em turma pequena pode identificar alguém: conferir na retro | `TODO.md` (retro): o contrato é da 6.0 e não leva dado de aluno |
| revisor-geral, 1ª (4) | Confirmar a barra presa sobre a lista aberta e o alvo de toque do botão compacto | Sem mudança própria: o `frontend-reviewer` aprovou (a barra está na recomendação 5 dele; o botão da linha mede cerca de 42 px) |
| tenancy-guardian, test-engineer, revisor-geral, privacy-guardian, infra-guardian e frontend-reviewer, 2ª | Tirar as 14 linhas de "Recomendações sem aplicar" repetidas dentro da tabela "Revisões", ou conferir se foi o hook ou colagem | Recusada nesta tarefa: ninguém edita a seção "Revisões" (`protocolo.md`, item 5), e o hook devolveria as linhas pela cópia em `.processo/revisoes/`. Não contam no commit: `lerRevisoes` só lê linha que começa por data. Na fotografia da 2ª rodada da Mesa (`ff9a497a`) elas já estavam no fim do arquivo, dentro da seção, e ainda não em "Recomendações sem aplicar". `TODO.md` (retro) |
| test-engineer, 2ª (2) | Os dois casos de "dois cliques, uma leitura" protegem a biblioteca; se uma leitura passar a ter dado em memória, o `cancelRefetch: false` precisa de bloco | Sem mudança: o documento já diz, em "Mutações", que não há bloco e por quê; a condição não existe hoje |
| test-engineer, 2ª (3) | `[aria-live="polite"]` com `.first()` no `e2e/professor-gabarito.spec.ts` depende da ordem das regiões; um atributo próprio tiraria a dependência | `TODO.md` |
| revisor-geral, 2ª | `vi.unstubAllGlobals()` dentro do laço em `CorrigirGabarito.test.tsx` (lote decidido entre a correção e a leitura): separar com `it.each` | `TODO.md` |
| frontend-reviewer, 2ª | `Aprovar` rola a 1366 × 768 (998 a 2059 px) | Já no `TODO.md` ("Da correcao-e-atencao, tarefa 10.0, fora dela") e em `cenarios.md` §4b e `techspec.md` §8; o revisor diz que não bloqueia |
| frontend-reviewer, 2ª | Título cortado a 360 px em Atividades da turma ("Estequiometria: lista s..."): deixar quebrar em duas linhas | `TODO.md`: linha de lista que o diff não altera; entra na recomposição da área |
| conformidade-reviewer, 2ª | A frase do `CONFLITO`; quem aprovou o lote que continua valendo; citar na validação "o fluxo inteiro, na volta"; semente da vitrine incoerente | Já no `TODO.md`, na mesma seção (donos: Arquiteto, Validador, Implementador) |
| privacy-guardian, 2ª, e infra-guardian, 2ª | Seguem as da 1ª: contagem 1 em turma pequena; o que `recarregarDepoisDoLote` invalida e a leitura "de depois" | Já no `TODO.md`, na mesma seção |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-02 07:14:27 | 2026-12-02 07:14:48 | `tenancy-guardian` | 1 | APROVADO | a13caa4964f49725f |
| 2026-12-02 07:13:58 | 2026-12-02 07:15:12 | `conformidade-reviewer` | 1 | APROVADO | ae6d6bc58aa4de3da |
| 2026-12-02 07:14:46 | 2026-12-02 07:15:22 | `infra-guardian` | 1 | APROVADO | a5d6bcd3fa1ceae12 |
| 2026-12-02 07:14:36 | 2026-12-02 07:15:30 | `privacy-guardian` | 1 | APROVADO | a6f49b4e348e805ec |
| 2026-12-02 07:14:17 | 2026-12-02 07:15:53 | `revisor-geral` | 1 | APROVADO | ac0524ec836db49d6 |
| 2026-12-02 07:13:48 | 2026-12-02 07:16:14 | `frontend-reviewer` | 1 | APROVADO | acf0629034e8046fd |
| 2026-12-02 07:14:08 | 2026-12-02 07:16:19 | `test-engineer` | 1 | APROVADO | af3f09146356c57cf |
| frontend-reviewer, 1ª (1) | Diálogo sem enunciado nem texto das alternativas: caminho para abrir a questão, ou enunciado no contrato | `TODO.md` (dono: Arquiteto). É a divergência da 1ª triagem, em `cenarios.md` §4 "Estados" ("o enunciado não vem"); o RF2 do PRD não o pede; muda contrato |
| frontend-reviewer, 1ª (2) | "Confira abaixo" não aponta para nada no diálogo; sugere "Confira o gabarito de agora, acima, antes de tentar de novo" | `TODO.md` (dono: Arquiteto). A frase é a da tabela de erros de `cenarios.md` §4, linha "prazo ou conexão" |
| frontend-reviewer, 1ª (3) | Releitura que falha com dado em memória fica silenciosa; dizer e oferecer "Tentar de novo" | `TODO.md`. Muda o comportamento da tela (aviso e ação novos) |
| frontend-reviewer, 1ª (4) | Letra minúscula na tabela e maiúscula no diálogo e no quadro | `TODO.md`. A minúscula é anterior à tarefa e vale também no painel do destaque (`Aprovar.tsx`, coluna `gabarito`; `aprovar.ts`, `letraDaAlternativa`), conferida no `e2e/professor-aprovar.spec.ts`; unificar muda a tela inteira |
| frontend-reviewer, 1ª (5) | Rolagem a 1366 × 768: o quadro novo empurra as abas para trás da barra presa; a 360 px a barra e a navegação cobrem parte do quadro | `TODO.md`, junto da linha da rolagem de `Aprovar` (10.0, triagem do Arquiteto): entra no desenho pendente (`techspec.md` §8) |
| frontend-reviewer, 1ª (7) | Quadro escrito à mão repete o tom `info` do `Alert` | `TODO.md`: avaliar na recomposição da área |
| frontend-reviewer, 1ª (8) | Semente da vitrine incoerente, e sem o estado "Corrigir de novo" por gabarito desatualizado | `TODO.md` (dono: Implementador, próxima tarefa com tela): `tools/vitrine/` está fora desta tarefa |
| conformidade-reviewer, 1ª (1) | A frase do `CONFLITO` perdeu "e nada foi aprovado" | `TODO.md` (dono: Arquiteto). O texto é o da tabela de erros de `cenarios.md` §4, linha `CONFLITO` (aprovar) |
| conformidade-reviewer, 1ª (2) | No recorrigido que substitui um aprovado, dizer quem aprovou o lote que continua valendo | `TODO.md` (dono: Arquiteto): a `recorrecao` traz o substituído só pelo id; muda contrato |
| conformidade-reviewer, 1ª (3) | Na validação, citar o e2e da 10.0 junto dos testes da 6.0 para o "nasce pendente" | `TODO.md` (dono: Validador) |
| infra-guardian, 1ª (1) e revisor-geral, 1ª (3) | Restringir o que `recarregarDepoisDoLote` invalida; tirar a leitura "de depois" do alcance | `TODO.md`. Condicional nos dois: hoje são poucas leituras, e nada dispara a releitura com o resultado aberto |
| infra-guardian, 1ª (2) | Se o `POST` passar a recorrigir de forma assíncrona, a leitura de depois deve esperar | Recusada nesta tarefa: a condição não existe hoje, e o revisor diz "não muda nada agora"; fica em `achados/` para a retro |
| privacy-guardian, 1ª | Contagem 1 em turma pequena pode identificar alguém: conferir na retro | `TODO.md` (retro): o contrato é da 6.0 e não leva dado de aluno |
| revisor-geral, 1ª (4) | Confirmar a barra presa sobre a lista aberta e o alvo de toque do botão compacto | Sem mudança própria: o `frontend-reviewer` aprovou (a barra está na recomendação 5 dele; o botão da linha mede cerca de 42 px) |
| 2026-12-02 07:54:03 | 2026-12-02 07:54:50 | `conformidade-reviewer` | 2 | APROVADO | a73e3e4ff05376a98 |
| 2026-12-04 00:55:48 | 2026-12-04 00:56:03 | `tenancy-guardian` | 2 | APROVADO | a1d7b5d81430d4953 |
| 2026-12-04 00:55:25 | 2026-12-04 00:56:25 | `test-engineer` | 2 | APROVADO | a9ce053e62f3399ee |
| 2026-12-04 00:55:37 | 2026-12-04 00:56:28 | `revisor-geral` | 2 | APROVADO | abd5a1add44a43be4 |
| 2026-12-04 00:56:00 | 2026-12-04 00:56:32 | `privacy-guardian` | 2 | APROVADO | a0bf2d80b75290784 |
| 2026-12-04 00:56:11 | 2026-12-04 00:56:35 | `infra-guardian` | 2 | APROVADO | a24d698b2870c10e9 |
| 2026-12-04 00:55:14 | 2026-12-04 00:56:50 | `frontend-reviewer` | 2 | APROVADO | a4be2f3fd52440fc9 |
