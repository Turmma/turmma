# Tarefa 10.0 — A ficha do aluno, em `Sheet`, pelos dois caminhos

**Funcionalidade:** atencao-na-turma · **Depende de:** 6.0, 9.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`, `conformidade-reviewer`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

O nome do aluno, nas duas seções de Alunos, abre a ficha dele num `Sheet`, com as quatro seções e de onde vem cada número.

## Contexto necessário

- `techspec.md` §9 ("Ficha do aluno", "Altura"), §4, §5 passo 5
- `prd.md` RF2, §7 (borda 2)
- `cenarios.md` §4 (as linhas da ficha e a troca de escola), §4b
- `.claude/rules/50` (item 7), `20` (itens 5, 9), `70` (item 7)
- `apps/web/src/components/ui/overlays/Sheet.tsx` (`aoFechar`, `focoDeReserva`); uso em `areas/aluno/contestacao/Contestar.tsx:48`
- `apps/web/src/components/SeletorDeEscola.tsx:70` e D87: a troca da escola ativa
- Da 6.0 (`conformidade-reviewer`), em `FichaDoAluno`: a contestação aparece como fato, sem texto que sugira consequência e
  sem parecer motivo de atenção

## Subtarefas

- [ ] 10.1 — `apps/web/src/areas/professor/turmas/api/ficha.ts`: `useFichaDoAluno(turmaId, alunoId)`, chave sob
  `DESEMPENHO_QUERY_KEY`, schema da 1.0
- [ ] 10.2 — `FichaDoAluno.tsx`: as quatro seções da §9 e os textos de `cenarios.md` §4 (Ficha); `truncada`, a linha do corte
- [ ] 10.3 — O nome vira botão "Abrir a ficha de <nome>" nas duas seções; o aluno aberto fica no estado da página, nunca
  no endereço
- [ ] 10.4 — Ao fechar, o foco volta ao nome; com ele fora da tela, ao título da seção. A escola trocada no seletor fecha a
  ficha
- [ ] 10.5 — `docs/interface.md` 1.7, a ficha
- [ ] 10.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/turmas/api/ficha.ts` | novo |
| `apps/web/src/areas/professor/turmas/FichaDoAluno.tsx` | novo |
| `apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx` | novo |
| `apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx` | alterado |
| `apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx` | alterado |
| `apps/web/src/areas/professor/turmas/textos-da-atencao.ts` | alterado |
| `e2e/professor-turma-alunos.spec.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| aberta por "Precisam de atenção" e por "Por aluno" | componente | o mesmo `Sheet`; o endereço não muda | mata abrir por parâmetro de busca | `FichaDoAluno.test.tsx` › "o nome abre a ficha em "Precisam de atenção" e em "Por aluno": o mesmo painel, lido pelo id do aluno, e o endereço não muda"; "cada aluno tem a sua ficha: a de "Por aluno" é a do aluno da linha" |
| carregando | componente | "Carregando a ficha…" dentro do `Sheet` | | `FichaDoAluno.test.tsx` › "carregando: "Carregando a ficha…" dentro do painel, sem número e sem erro" |
| com dado | componente | as quatro seções, a linha da origem, "Prova de frações, 12/11: 2 de 4" | | `FichaDoAluno.test.tsx` › "com dado: a linha de onde vêm os números e as quatro seções, em ordem, com cada atividade da habilidade"; "a questão sem habilidade fica à parte, como "Sem habilidade", com a explicação, sem código inventado"; "`truncada`: a linha do corte, com os três tetos"; "as contestações: cada situação escrita como fato, a aberta sem data de resposta, sem família de cor de pendência nem de erro" |
| entrega `enviou` com `enviadaEm: null` (papel) | componente | sem hora inventada | | `FichaDoAluno.test.tsx` › "as entregas: sem hora inventada no envio sem hora (o papel), "Não enviou", a ainda aberta, e a correção que espera o professor sem sugerir resultado" |
| saiu da turma | componente | "Saiu da turma", sem número | | `FichaDoAluno.test.tsx` › "saiu da turma: só "Saiu da turma", sem número, seção nem linha de origem" |
| sem correção aprovada | componente | o texto, e as entregas aparecem | mata "0 de 0" | `FichaDoAluno.test.tsx` › "sem correção aprovada: diz isso, sem "0 de 0", e as entregas aparecem" |
| sem contestação | componente | "Nenhuma contestação" | | `FichaDoAluno.test.tsx` › "sem motivo, sem entrega e sem contestação: cada seção diz o que não há, sem lista vazia" |
| erro | componente | dentro do `Sheet`, com "Tentar de novo"; a lista continua | | `FichaDoAluno.test.tsx` › "erro: dentro do painel, com "Tentar de novo", e a aba continua; tentar de novo relê com o foco no painel e mostra a ficha" |
| fechar | componente | o foco volta ao nome; fora da tela, ao título | mata foco no `body` | `FichaDoAluno.test.tsx` › "ao fechar, o foco volta ao nome que a abriu, nas duas seções"; "com o nome fora de "Precisam de atenção", o foco vai ao título dessa seção"; "com a linha fora de "Por aluno", o foco vai ao título dessa seção"; "com a seção "Por aluno" inteira fora da tela, o foco vai ao título do acesso, e não ao `body`" |
| escola trocada com a ficha aberta (D87) | componente | a ficha fecha | | `AlunosDaTurma.test.tsx` › "a escola trocada no seletor com a ficha aberta a fecha (D87; atencao-na-turma, 10.0)"; a turma trocada: `FichaDoAluno.test.tsx` › "outra turma na aba fecha a ficha, sem pedir o aluno da primeira na segunda" |
| recomeço: abrir outro aluno com a ficha do primeiro a caminho | componente | não mostra o primeiro | resposta segurada | `FichaDoAluno.test.tsx` › "recomeço: fechada a ficha do primeiro ainda a caminho, abrir outro aluno não mostra o primeiro, e a leitura dele é abortada" |
| dois alunos com o mesmo nome | componente | o segundo nome abre a ficha do segundo id | mata abrir pelo nome | `FichaDoAluno.test.tsx` › "dois alunos com o mesmo nome: o segundo nome abre a ficha do segundo id" |
| fechar depois de um clique que não foca o botão (Safari) | componente | o foco volta ao nome | mata foco no título da seção | `FichaDoAluno.test.tsx` › "no clique que não foca o botão, o do Safari, ao fechar o foco volta ao nome mesmo assim" |
| recomeço: a segunda professora na mesma aba | e2e | nada da ficha da primeira no cache | `professor-sino.spec.ts:268` | `professor-sino.spec.ts` › "recomeço: a segunda professora da mesma escola, na mesma aba, não herda o sino, as turmas nem as contagens da anterior" (a primeira abre e fecha uma ficha) |
| recomeço: com a ficha aberta, a aprovação invalida a chave e a releitura falha | componente | o erro dentro do `Sheet`, sem os números velhos | | `FichaDoAluno.test.tsx` › "com a ficha aberta, a aprovação do lote a relê, e a releitura que falha tira os números velhos e mostra o erro; tentar de novo diz que tenta, num pedido só" |
| recomeço: a mesma entrada de novo | — | não se aplica: a ficha não tem endereço nem token | | não se aplica; abrir de novo depois de fechar lê outra vez, no caso "o nome abre a ficha em "Precisam de atenção" e em "Por aluno": o mesmo painel, lido pelo id do aluno, e o endereço não muda" |
| vocabulário proibido com a ficha aberta | e2e | `VOCABULARIO_DE_NOTA`, sem ranking | | `professor-turma-alunos.spec.ts` › "o nome em "Precisam de atenção" abre a ficha, com as quatro seções e de onde vêm os números; nada dela vai ao endereço nem ao armazenamento, e fechada ela sai do cache" |
| sem média, colegas, Tutor | componente | nada disso | | `FichaDoAluno.test.tsx` › "sem média, colegas nem Tutor, e sem palavra de nota ou de posição" |
| e2e pelos dois caminhos e com o transferido | e2e | API real, semente sintética | `chromebook` e `celular` | `professor-turma-alunos.spec.ts` › "o nome em "Precisam de atenção" abre a ficha, com as quatro seções e de onde vêm os números; nada dela vai ao endereço nem ao armazenamento, e fechada ela sai do cache"; "o nome em "Por aluno" abre a ficha de quem se transferiu, que diz só "Saiu da turma", e o foco volta ao nome" |
| 360 × 800 e 1366 × 768 | e2e | sem rolagem de lado; 44 px no nome e no fechar; só o painel rola | `boundingBox`, `scrollWidth` | `professor-turma-alunos.spec.ts` › "${String(largura)} × ${String(altura)} com a ficha aberta: sem rolagem de lado, o nome e o "Fechar" com 44 px, e só o painel rola" |
| nada da ficha em `localStorage`, `sessionStorage` nem no endereço | e2e | regra 20 | | `professor-turma-alunos.spec.ts` › "o nome em "Precisam de atenção" abre a ficha, com as quatro seções e de onde vêm os números; nada dela vai ao endereço nem ao armazenamento, e fechada ela sai do cache"; no componente, `FichaDoAluno.test.tsx` › "o nome abre a ficha em "Precisam de atenção" e em "Por aluno": o mesmo painel, lido pelo id do aluno, e o endereço não muda" |
| acessibilidade | e2e | `seriousViolations` vazio com a ficha aberta | | `professor-turma-alunos.spec.ts` › "com a ficha aberta, a tela não tem violação grave de acessibilidade" |

## Como testar

- `Sheet`: `apps/web/src/components/ui/overlays/Sheet.test.tsx`.
- Componente: `AlunosDaTurma.test.tsx` (a rede falsa) e o caso de foco de `TurmaHoje.test.tsx` ("Ver quem").
- E2E: `e2e/professor-turma-alunos.spec.ts` › "a lista não fica na memória da aba…" (~156) e "360 px…" (~225).
- Comandos: `npx vitest run --project unidade apps/web/src/areas/professor/turmas/`;
  `node tools/ci/e2e.ts --manter-ambiente e2e/professor-turma-alunos.spec.ts`.
- Telas: `professora`, `/professor/turmas/:id?aba=alunos`, clique em "Abrir a ficha de <nome>" (o com motivo, e o
  transferido em "Por aluno").

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

Hoje (11.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| Textos que a spec não dava: o título do painel, os vazios das seções, o envio, a correção, a situação de cada contestação, a linha do `desde` e a linha do corte | a §9 e `cenarios.md` §4 fixam só parte deles, e seção sem texto ficaria em branco | `techspec.md` §9, "Fixado na 10.0"; `cenarios.md` §4, "Na ficha (10.0, …)"; `docs/interface.md` 1.7 |
| `SectionHeader` ganhou `refDoTitulo` (`Page.tsx`) e `format.ts` ganhou `formatDayAndMonth`, fora dos arquivos previstos | o foco precisa chegar ao título da seção, e a data da atividade é dia e mês | `techspec.md` §9, "Fixado na 10.0"; `cenarios.md`: não descreve; `docs/interface.md` 10.2 |
| A ficha fecha também ao trocar de turma, e sem a seção de origem o foco vai ao título "Acesso dos alunos" | a ficha pediria o aluno de uma turma na outra, e o foco cairia no `body` | `techspec.md` §9, "Fixado na 10.0"; `cenarios.md` §4, "Na ficha (10.0, …)" |
| A releitura da ficha que falha tira os números, ao contrário da lista de atenção, que fica | é a linha de recomeço desta tarefa: número que não se conseguiu reler não fica como atual | `techspec.md` §9, "Fixado na 10.0"; `cenarios.md` §4, "Na ficha (10.0, …)" |
| Em "Precisam de atenção", "Tentar de novo" leva o foco ao título e aproveita a leitura no ar, e a releitura da senha provisória também | recomendações da 9.0 deixadas para esta tarefa | `techspec.md` §9, "Fixado na 10.0"; `cenarios.md` §4, "Na ficha (10.0, …)" |
| O e2e chega ao transferido em "Por aluno" pelos acertos simulados, com o id que a semente `atencao-db.ts` passa a devolver; a acessibilidade é um caso à parte | a lista de nomes da API não traz o transferido, e o caso único passava de metade do prazo | `techspec.md` §9, "Fixado na 10.0"; `cenarios.md` §4b |
| A linha da origem passa a "Das correções aprovadas nas suas disciplinas nesta turma, neste ano letivo", e o vazio das entregas a "Nenhuma atividade das suas disciplinas desde então"; "Atividades desde que entrou na turma" fica | "desde que o aluno entrou" prometia no alto um corte que o acerto de quem saiu e voltou não tem; decidida pelo Arquiteto depois da 1ª rodada | `techspec.md` §9, "Ficha do aluno" e "Fixado na 10.0"; `cenarios.md` §4, linha "Ficha, com dado" e "Na ficha (10.0, …)"; `docs/interface.md` 1.7 |

## Mutações

--faltando: 0 linhas (60 blocos, 0 motivos)

```mutacao
arquivo: apps/web/src/areas/professor/turmas/textos-da-atencao.ts
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › com dado: a linha de onde vêm os números e as quatro seções
 export const TEXTO_DA_FICHA_QUE_CARREGA = 'Carregando a ficha…'
-export const ORIGEM_DA_FICHA = 'Das correções aprovadas nas suas disciplinas nesta turma, neste ano letivo'
+export const ORIGEM_DA_FICHA = 'Das correções aprovadas nas suas disciplinas, desde que o aluno entrou na turma'
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/textos-da-atencao.ts
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › sem motivo, sem entrega e sem contestação
 export const TITULO_DAS_ENTREGAS = 'O que enviou'
-export const TEXTO_SEM_ENTREGA = 'Nenhuma atividade das suas disciplinas desde então'
+export const TEXTO_SEM_ENTREGA = 'Nenhuma atividade das suas disciplinas desde que o aluno entrou na turma'
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › outra turma na aba fecha a ficha, sem pedir o aluno da primeira na segunda
   // A ficha é da turma em que foi aberta: com outra turma na aba, ela sai, e não pede o aluno de uma na outra.
-  if (ficha !== undefined && ficha.turmaId !== turmaId) definirFicha(undefined)
+  if (ficha !== undefined && false) definirFicha(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › o nome abre a ficha em "Precisam de atenção" e em "Por aluno": o mesmo painel, lido pelo id do aluno, e o endereço não muda
   // A ficha é da turma em que foi aberta: com outra turma na aba, ela sai, e não pede o aluno de uma na outra.
-  if (ficha !== undefined && ficha.turmaId !== turmaId) definirFicha(undefined)
+  if (ficha !== undefined) definirFicha(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › o nome abre a ficha em "Precisam de atenção" e em "Por aluno": o mesmo painel, lido pelo id do aluno, e o endereço não muda
   // A ficha é da turma em que foi aberta: com outra turma na aba, ela sai, e não pede o aluno de uma na outra.
-  if (ficha !== undefined && ficha.turmaId !== turmaId) definirFicha(undefined)
+  if (ficha === null || ficha.turmaId !== turmaId) definirFicha(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › a escola trocada no seletor com a ficha aberta a fecha
   // A escola trocada no seletor (D87), ou o fim da sessão, fecha a ficha: a pessoa e a escola seguintes não a herdam.
-  useEffect(() => aoTrocarDeSessao(() => definirFicha(undefined)), [])
+  useEffect(() => aoTrocarDeSessao(() => undefined), [])
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › o nome abre a ficha em "Precisam de atenção" e em "Por aluno": o mesmo painel, lido pelo id do aluno, e o endereço não muda
 
-      {ficha === undefined ? null : (
+      {ficha !== null ? null : (
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › com o nome fora de "Precisam de atenção", o foco vai ao título dessa seção
           aoFechar={() => definirFicha(undefined)}
-          focoDeReserva={() => ((ficha.secao === 'atencao' ? tituloDaAtencao : tituloDosAlunos).current ?? tituloDoAcesso.current)?.focus()}
+          focoDeReserva={() => ((tituloDosAlunos).current ?? tituloDoAcesso.current)?.focus()}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › com a linha fora de "Por aluno", o foco vai ao título dessa seção
           aoFechar={() => definirFicha(undefined)}
-          focoDeReserva={() => ((ficha.secao === 'atencao' ? tituloDaAtencao : tituloDosAlunos).current ?? tituloDoAcesso.current)?.focus()}
+          focoDeReserva={() => ((tituloDaAtencao).current ?? tituloDoAcesso.current)?.focus()}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › com a seção "Por aluno" inteira fora da tela, o foco vai ao título do acesso, e não ao `body`
           aoFechar={() => definirFicha(undefined)}
-          focoDeReserva={() => ((ficha.secao === 'atencao' ? tituloDaAtencao : tituloDosAlunos).current ?? tituloDoAcesso.current)?.focus()}
+          focoDeReserva={() => ((ficha.secao === 'atencao' ? tituloDaAtencao : tituloDosAlunos).current  ?? null)?.focus()}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › no clique que não foca o botão, o do Safari, ao fechar o foco volta ao nome mesmo assim
   function open(evento: MouseEvent<HTMLButtonElement>): void {
-    evento.currentTarget.focus()
+    void evento
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/textos-da-atencao.ts
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › com dado: a linha de onde vêm os números e as quatro seções, em ordem, com cada atividade da habilidade
 export function textoDoAcertoNaAtividade({ titulo, data, acertos, total }: { readonly titulo: string; readonly data: string; readonly acertos: number; readonly total: number }): string {
-  return `${textoDaAtividade(titulo, data)}: ${[String(acertos), 'de', String(total)].join(ESPACO_FIXO)}`
+  return `${textoDaAtividade(titulo, data)}: ${[String(acertos), 'de', String(total)].join(' ')}`
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › o nome abre a ficha em "Precisam de atenção" e em "Por aluno": o mesmo painel, lido pelo id do aluno, e o endereço não muda
       <StatusAnnouncement texto={aviso} />
-      <PrecisamDeAtencao leitura={atencao} titulo={tituloDaAtencao} aoAbrirAFicha={(alunoId, nome) => openFicha(alunoId, nome, 'atencao')} />
+      <PrecisamDeAtencao leitura={atencao} titulo={tituloDaAtencao} aoAbrirAFicha={(alunoId, nome) => undefined} />
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › com a linha fora de "Por aluno", o foco vai ao título dessa seção
             colunas={[
-              { chave: 'nome', titulo: 'Aluno', celula: (linha) => <NomeQueAbreAFicha nome={linha.nome} aoAbrir={() => openFicha(linha.usuarioId, linha.nome, 'alunos')} /> },
+              { chave: 'nome', titulo: 'Aluno', celula: (linha) => <NomeQueAbreAFicha nome={linha.nome} aoAbrir={() => openFicha(linha.usuarioId, linha.nome, 'atencao')} /> },
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › erro: o texto da falha e "Tentar de novo", sem o vazio, e "Por aluno" continua com dado; tentar de novo relê, o erro sai e a lista aparece
       {leitura.isPending && <LoadingState rotulo={TEXTO_DA_ATENCAO_QUE_CARREGA} />}
-      {leitura.isError && leitura.data === undefined && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} tentando={leitura.isFetching} aoTentarDeNovo={retry} />}
+      {false && leitura.data === undefined && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} tentando={leitura.isFetching} aoTentarDeNovo={retry} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › a releitura que falha com a lista na tela não tira a lista nem põe o erro no lugar
       {leitura.isPending && <LoadingState rotulo={TEXTO_DA_ATENCAO_QUE_CARREGA} />}
-      {leitura.isError && leitura.data === undefined && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} tentando={leitura.isFetching} aoTentarDeNovo={retry} />}
+      {leitura.isError && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} tentando={leitura.isFetching} aoTentarDeNovo={retry} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › erro: o texto da falha e "Tentar de novo", sem o vazio, e "Por aluno" continua com dado; tentar de novo relê, o erro sai e a lista aparece
       {leitura.isPending && <LoadingState rotulo={TEXTO_DA_ATENCAO_QUE_CARREGA} />}
-      {leitura.isError && leitura.data === undefined && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} tentando={leitura.isFetching} aoTentarDeNovo={retry} />}
+      {leitura.isError && leitura.data === undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › "Tentar de novo" leva o foco ao título da seção, que fica quando o botão sai da tela
     // O botão sai da tela com a nova tentativa: o foco vai para o título da seção, que fica.
-    titulo.current?.focus()
+    undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › a releitura da atenção que a senha provisória pede aproveita a que já está no ar: um pedido só
             // Quem saiu da turma sai também de "Precisam de atenção": o aviso diz que a lista foi atualizada.
-            void atencao.refetch({ cancelRefetch: false })
+            void atencao.refetch()
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › erro: o texto da falha e "Tentar de novo", sem o vazio, e "Por aluno" continua com dado; tentar de novo relê, o erro sai e a lista aparece
     titulo.current?.focus()
-    void leitura.refetch({ cancelRefetch: false })
+    undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › erro: o texto da falha e "Tentar de novo", sem o vazio, e "Por aluno" continua com dado; tentar de novo relê, o erro sai e a lista aparece
       {leitura.isError && leitura.data === undefined && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} tentando={leitura.isFetching} aoTentarDeNovo={retry} />}
-      {leitura.data !== undefined && <QuemPrecisa dados={leitura.data} aoAbrirAFicha={aoAbrirAFicha} />}
+      {leitura.data !== null && <QuemPrecisa dados={leitura.data} aoAbrirAFicha={aoAbrirAFicha} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › com dado: a regra, os alunos na ordem da API, cada motivo em lista e em texto, sem cor de erro, sem controle e sem linha de corte; fica acima de "Por aluno"
       {leitura.isError && leitura.data === undefined && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} tentando={leitura.isFetching} aoTentarDeNovo={retry} />}
-      {leitura.data !== undefined && <QuemPrecisa dados={leitura.data} aoAbrirAFicha={aoAbrirAFicha} />}
+      {leitura.data !== undefined && false && <QuemPrecisa dados={leitura.data} aoAbrirAFicha={aoAbrirAFicha} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › ao fechar, o foco volta ao nome que a abriu, nas duas seções
       {leitura.isError && leitura.data === undefined && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} tentando={leitura.isFetching} aoTentarDeNovo={retry} />}
-      {leitura.data !== undefined && <QuemPrecisa dados={leitura.data} aoAbrirAFicha={aoAbrirAFicha} />}
+      {leitura.data !== undefined && <QuemPrecisa dados={leitura.data} aoAbrirAFicha={() => undefined} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › com dado: a regra, os alunos na ordem da API, cada motivo em lista e em texto, sem cor de erro, sem controle e sem linha de corte; fica acima de "Por aluno"
       {dados.alunos.length === 0 && <EmptyState titulo={TITULO_SEM_NINGUEM_EM_ATENCAO} descricao={TEXTO_SEM_NINGUEM_EM_ATENCAO} />}
-      {dados.alunos.length > 0 && <ListaDeQuemPrecisa alunos={dados.alunos} aoAbrirAFicha={aoAbrirAFicha} />}
+      {dados.alunos.length > 99 && <ListaDeQuemPrecisa alunos={dados.alunos} aoAbrirAFicha={aoAbrirAFicha} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › ao fechar, o foco volta ao nome que a abriu, nas duas seções
       {dados.alunos.length === 0 && <EmptyState titulo={TITULO_SEM_NINGUEM_EM_ATENCAO} descricao={TEXTO_SEM_NINGUEM_EM_ATENCAO} />}
-      {dados.alunos.length > 0 && <ListaDeQuemPrecisa alunos={dados.alunos} aoAbrirAFicha={aoAbrirAFicha} />}
+      {dados.alunos.length > 0 && <ListaDeQuemPrecisa alunos={dados.alunos} aoAbrirAFicha={() => undefined} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › carregando: "Carregando a ficha…" dentro do painel, sem número e sem erro
       <div ref={miolo} tabIndex={-1} className="flex min-w-0 flex-col gap-6">
-        {ficha.isPending && <LoadingState rotulo={TEXTO_DA_FICHA_QUE_CARREGA} />}
+        {false && <LoadingState rotulo={TEXTO_DA_FICHA_QUE_CARREGA} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › erro: dentro do painel, com "Tentar de novo", e a aba continua; tentar de novo relê com o foco no painel e mostra a ficha
         {ficha.isPending && <LoadingState rotulo={TEXTO_DA_FICHA_QUE_CARREGA} />}
-        {ficha.isError && <ErrorState erro={ficha.error} tentando={ficha.isFetching} aoTentarDeNovo={retry} />}
+        {false && <ErrorState erro={ficha.error} tentando={ficha.isFetching} aoTentarDeNovo={retry} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › erro: dentro do painel, com "Tentar de novo", e a aba continua; tentar de novo relê com o foco no painel e mostra a ficha
         {ficha.isPending && <LoadingState rotulo={TEXTO_DA_FICHA_QUE_CARREGA} />}
-        {ficha.isError && <ErrorState erro={ficha.error} tentando={ficha.isFetching} aoTentarDeNovo={retry} />}
+        {ficha.isError && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › erro: dentro do painel, com "Tentar de novo", e a aba continua; tentar de novo relê com o foco no painel e mostra a ficha
     // O botão sai da tela quando a releitura responde: o foco vai antes para o conteúdo do painel.
-    miolo.current?.focus()
+    undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › com a ficha aberta, a aprovação do lote a relê, e a releitura que falha tira os números velhos e mostra o erro; tentar de novo diz que tenta, num pedido só
     miolo.current?.focus()
-    void ficha.refetch({ cancelRefetch: false })
+    void ficha.refetch()
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › carregando: "Carregando a ficha…" dentro do painel, sem número e sem erro
       <div ref={miolo} tabIndex={-1} className="flex min-w-0 flex-col gap-6">
-        {ficha.isPending && <LoadingState rotulo={TEXTO_DA_FICHA_QUE_CARREGA} />}
+        {ficha.isPending && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › carregando: "Carregando a ficha…" dentro do painel, sem número e sem erro
         {ficha.isError && <ErrorState erro={ficha.error} tentando={ficha.isFetching} aoTentarDeNovo={retry} />}
-        {!ficha.isError && ficha.data !== undefined && <Conteudo dados={ficha.data} />}
+        {!ficha.isError && ficha.data !== null && <Conteudo dados={ficha.data} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › `truncada`: a linha do corte, com os três tetos
       </Secao>
-      {dados.truncada && <p className="t-apoio text-sutil">{TEXTO_DO_CORTE_DA_FICHA}</p>}
+      {dados.truncada && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › com dado: a linha de onde vêm os números e as quatro seções, em ordem, com cada atividade da habilidade
       <p className="t-apoio font-semibold break-words text-tinta">{titulo}</p>
-      {apoio !== undefined && <p className="t-apoio break-words text-apoio">{apoio}</p>}
+      {apoio !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › com a ficha aberta, a aprovação do lote a relê, e a releitura que falha tira os números velhos e mostra o erro; tentar de novo diz que tenta, num pedido só
         {ficha.isError && <ErrorState erro={ficha.error} tentando={ficha.isFetching} aoTentarDeNovo={retry} />}
-        {!ficha.isError && ficha.data !== undefined && <Conteudo dados={ficha.data} />}
+        {ficha.data !== undefined && <Conteudo dados={ficha.data} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › carregando: "Carregando a ficha…" dentro do painel, sem número e sem erro
         {ficha.isError && <ErrorState erro={ficha.error} tentando={ficha.isFetching} aoTentarDeNovo={retry} />}
-        {!ficha.isError && ficha.data !== undefined && <Conteudo dados={ficha.data} />}
+        {!ficha.isError && ficha.data !== undefined && false}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › saiu da turma: só "Saiu da turma", sem número, seção nem linha de origem
 function Conteudo({ dados }: { readonly dados: FichaDoAlunoResponse }) {
-  if (dados.saiuDaTurma) return <p className="t-cartao text-tinta">{TEXTO_DE_QUEM_SAIU}</p>
+  if (false) return <p className="t-cartao text-tinta">{TEXTO_DE_QUEM_SAIU}</p>
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › com dado: a linha de onde vêm os números e as quatro seções, em ordem, com cada atividade da habilidade
       </Secao>
-      <Secao titulo={TITULO_DAS_ENTREGAS} apoio={dados.desde === null ? undefined : textoDesde(dados.desde)}>
+      <Secao titulo={TITULO_DAS_ENTREGAS} apoio={undefined}>
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › `truncada`: a linha do corte, com os três tetos
       </Secao>
-      {dados.truncada && <p className="t-apoio text-sutil">{TEXTO_DO_CORTE_DA_FICHA}</p>}
+      {false && <p className="t-apoio text-sutil">{TEXTO_DO_CORTE_DA_FICHA}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › com dado: a linha de onde vêm os números e as quatro seções, em ordem, com cada atividade da habilidade
       </Secao>
-      {dados.truncada && <p className="t-apoio text-sutil">{TEXTO_DO_CORTE_DA_FICHA}</p>}
+      {!dados.truncada && <p className="t-apoio text-sutil">{TEXTO_DO_CORTE_DA_FICHA}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › com dado: a linha de onde vêm os números e as quatro seções, em ordem, com cada atividade da habilidade
     <section aria-labelledby={id} className="flex min-w-0 flex-col gap-2">
-      <SectionHeader id={id} nivel={3} titulo={titulo} {...(apoio === undefined ? {} : { apoio })} />
+      <SectionHeader id={id} nivel={3} titulo={titulo}  />
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › a questão sem habilidade fica à parte, como "Sem habilidade", com a explicação, sem código inventado
       <p className="t-apoio font-semibold break-words text-tinta">{titulo}</p>
-      {apoio !== undefined && <p className="t-apoio break-words text-apoio">{apoio}</p>}
+      {false && <p className="t-apoio break-words text-apoio">{apoio}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › sem motivo, sem entrega e sem contestação: cada seção diz o que não há, sem lista vazia
 function Motivos({ motivos }: { readonly motivos: FichaDoAlunoResponse['motivos'] }) {
-  if (motivos.length === 0) return <SemNada texto={TEXTO_SEM_MOTIVO} />
+  if (false) return <SemNada texto={TEXTO_SEM_MOTIVO} />
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › sem correção aprovada: diz isso, sem "0 de 0", e as entregas aparecem
   // Sem lote aprovado não há número nenhum a mostrar, nem "0 de 0".
-  if (habilidades.length === 0) return <SemNada texto={TEXTO_SEM_CORRECAO_NA_FICHA} />
+  if (false) return <SemNada texto={TEXTO_SEM_CORRECAO_NA_FICHA} />
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › a questão sem habilidade fica à parte, como "Sem habilidade", com a explicação, sem código inventado
       {habilidades.map(({ habilidade, acertos, total, atividades }) => {
-        const codigo = habilidade?.codigo ?? ROTULO_SEM_HABILIDADE
+        const codigo = habilidade?.codigo ?? 'EF00XX00'
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › a questão sem habilidade fica à parte, como "Sem habilidade", com a explicação, sem código inventado
         return (
-          <FichaItem key={codigo} titulo={`${codigo}: ${String(acertos)} de ${String(total)}`} apoio={habilidade?.descricao ?? EXPLICACAO_SEM_HABILIDADE}>
+          <FichaItem key={codigo} titulo={`${codigo}: ${String(acertos)} de ${String(total)}`} apoio={habilidade?.descricao ?? ''}>
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › sem motivo, sem entrega e sem contestação: cada seção diz o que não há, sem lista vazia
 function Entregas({ entregas }: { readonly entregas: FichaDoAlunoResponse['entregas'] }) {
-  if (entregas.length === 0) return <SemNada texto={TEXTO_SEM_ENTREGA} />
+  if (false) return <SemNada texto={TEXTO_SEM_ENTREGA} />
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › sem motivo, sem entrega e sem contestação: cada seção diz o que não há, sem lista vazia
 function Contestacoes({ contestacoes }: { readonly contestacoes: FichaDoAlunoResponse['contestacoes'] }) {
-  if (contestacoes.length === 0) return <SemNada texto={TEXTO_SEM_CONTESTACAO} />
+  if (false) return <SemNada texto={TEXTO_SEM_CONTESTACAO} />
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/ficha.ts
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › o nome abre a ficha em "Precisam de atenção" e em "Por aluno": o mesmo painel, lido pelo id do aluno, e o endereço não muda
     queryKey: [...DESEMPENHO_QUERY_KEY, 'ficha', turmaId, alunoId],
-    queryFn: ({ signal }) => authedGet(`/v1/turmas/${encodeURIComponent(turmaId)}/alunos/${encodeURIComponent(alunoId)}/ficha`, fichaDoAlunoResponseSchema, signal),
+    queryFn: ({ signal }) => authedGet(`/v1/turmas/${encodeURIComponent(turmaId)}/alunos/${encodeURIComponent(turmaId)}/ficha`, fichaDoAlunoResponseSchema, signal),
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/ficha.ts
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › recomeço: fechada a ficha do primeiro ainda a caminho, abrir outro aluno não mostra o primeiro, e a leitura dele é abortada
     queryKey: [...DESEMPENHO_QUERY_KEY, 'ficha', turmaId, alunoId],
-    queryFn: ({ signal }) => authedGet(`/v1/turmas/${encodeURIComponent(turmaId)}/alunos/${encodeURIComponent(alunoId)}/ficha`, fichaDoAlunoResponseSchema, signal),
+    queryFn: ({ signal }) => authedGet(`/v1/turmas/${encodeURIComponent(turmaId)}/alunos/${encodeURIComponent(alunoId)}/ficha`, fichaDoAlunoResponseSchema),
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/ficha.ts
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › com a ficha aberta, a aprovação do lote a relê, e a releitura que falha tira os números velhos e mostra o erro; tentar de novo diz que tenta, num pedido só
   return useQuery({
-    queryKey: [...DESEMPENHO_QUERY_KEY, 'ficha', turmaId, alunoId],
+    queryKey: ['solta', 'ficha', turmaId, alunoId],
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/ficha.ts
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › o nome abre a ficha em "Precisam de atenção" e em "Por aluno": o mesmo painel, lido pelo id do aluno, e o endereço não muda
     queryFn: ({ signal }) => authedGet(`/v1/turmas/${encodeURIComponent(turmaId)}/alunos/${encodeURIComponent(alunoId)}/ficha`, fichaDoAlunoResponseSchema, signal),
-    gcTime: 0,
+    gcTime: 300_000,
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/textos-da-atencao.ts
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › as entregas: sem hora inventada no envio sem hora
   switch (situacao) {
-    case 'enviou':
+    case 'enviou_nunca' as 'enviou':
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/textos-da-atencao.ts
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › as entregas: sem hora inventada no envio sem hora
     case 'enviou':
-      return enviadaEm === null ? 'Enviou' : `Enviou em ${formatDayAndTime(enviadaEm)}`
+      return `Enviou em ${formatDayAndTime(enviadaEm ?? '2026-01-01T00:00:00.000Z')}`
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/textos-da-atencao.ts
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › as entregas: sem hora inventada no envio sem hora
       return enviadaEm === null ? 'Enviou' : `Enviou em ${formatDayAndTime(enviadaEm)}`
-    case 'nao_enviou':
+    case 'nunca' as 'nao_enviou':
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/textos-da-atencao.ts
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › as entregas: sem hora inventada no envio sem hora
       return 'Não enviou'
-    case 'aberta':
+    case 'nunca' as 'aberta':
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/textos-da-atencao.ts
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › as entregas: sem hora inventada no envio sem hora
 export function textoDaEntrega(entrega: Pick<EntregaNaFicha, 'situacao' | 'enviadaEm' | 'correcao'>): string {
-  return [textoDoEnvio(entrega), ...(entrega.correcao === null ? [] : [TEXTO_DA_CORRECAO[entrega.correcao]])].join(' · ')
+  return [textoDoEnvio(entrega), ...([])].join(' · ')
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/textos-da-atencao.ts
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › as contestações: cada situação escrita como fato, a aberta sem data de resposta, sem família de cor de pendência nem de erro
 export function textoDoAndamentoDaContestacao({ situacao, criadaEm, decididaEm }: Pick<ContestacaoNaFicha, 'situacao' | 'criadaEm' | 'decididaEm'>): string {
-  const resposta = decididaEm === null ? '' : `, respondida em ${formatDayAndMonth(decididaEm)}`
+  const resposta = ''
```

```mutacao
arquivo: apps/web/src/components/ui/Page.tsx
teste: apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx › com o nome fora de "Precisam de atenção", o foco vai ao título dessa seção
       <div className="min-w-0">
-        <Titulo {...(id === undefined ? {} : { id })} {...(refDoTitulo === undefined ? {} : { ref: refDoTitulo, tabIndex: -1 })} className="text-base leading-snug font-semibold break-words text-tinta">
+        <Titulo {...(id === undefined ? {} : { id })} {...(refDoTitulo === undefined ? {} : { ref: refDoTitulo })} className="text-base leading-snug font-semibold break-words text-tinta">
```

```mutacao
arquivo: apps/web/src/format.ts
teste: apps/web/src/format.test.ts › o dia e o mês de um instante, sem ano nem hora
 export function formatDayAndMonth(iso: string): string {
-  return diaEMes.format(new Date(iso))
+  return dia.format(new Date(iso))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| frontend-reviewer (1ª) | A linha da origem diz "desde que o aluno entrou na turma", e o acerto de quem saiu e voltou não é cortado pelo `desde` | DIVERGÊNCIA ao Orquestrador (RF2; techspec §4 "Fixado na 5.0" e §9) |
| revisor-geral (1ª) | O apoio "Atividades desde que entrou na turma, em 05/12." repete a linha da origem | vai na mesma DIVERGÊNCIA (texto fixado em techspec §9 "Fixado na 10.0") |
| conformidade-reviewer e frontend-reviewer (1ª) | "Por que está em atenção" na ficha de quem não está em atenção; um título neutro acompanharia melhor o vazio | `TODO.md` (Produto): muda texto de tela fixado em techspec §9 e em `cenarios.md`, e nenhum dos dois bloqueou |
| infra-guardian e revisor-geral (1ª) | A ficha é relida ao voltar o foco à janela: decidir o `refetchOnWindowFocus` e registrar as leituras esperadas por professor quando a ficha entrar no cenário de carga | `TODO.md` (Infra e operação): muda comportamento |
| frontend-reviewer (1ª) | Quando a ficha responde "Saiu da turma" para um nome de "Precisam de atenção", as listas por trás não são relidas | `TODO.md` (Produto): muda comportamento |
| frontend-reviewer (1ª) | Cabeçalho do `Sheet` sem respiro vertical com nome longo (`py-2`) | `TODO.md` (Marca e interface): `Sheet.tsx` não é tocado pela tarefa |
| revisor-geral (1ª) | Dois alvos de foco aninhados: o `div` com `tabIndex={-1}` dentro do miolo do `Sheet` | `TODO.md` (Marca e interface): exige mudar o contrato do `Sheet`, que a tarefa não toca |
| frontend-reviewer (1ª) | A 360 px a barra de baixo mostra "FERRAMEN..." e o topo corta o nome da escola | `TODO.md` (Marca e interface): casca, fora da tarefa |
| tenancy-guardian (1ª) | E2E que abra a ficha com `alunoId` de outra escola ou turma pela tela | recusada: a tela não recebe `alunoId` da pessoa nem do endereço, e o servidor é coberto por `atencao-isolamento.int.test.ts`; o revisor a chama de cobertura extra |
| infra-guardian (1ª) | E2E de abrir e fechar várias vezes sem leituras em paralelo | recusada: `FichaDoAluno.test.tsx`, o caso de recomeço, prova que fechar aborta a leitura no ar, com mutação do `signal` |
| privacy-guardian (1ª) | Não reaproveitar `NomeQueAbreAFicha` em tela de coordenação ou de rede sem rever a matriz | recusada: o componente é local de `AlunosDaTurma.tsx`, não exportado; não há o que mudar |
| privacy-guardian (1ª) | Juntar a foto da ficha do transferido, se a vitrine passar a chegar a ela | recusada: com a API de verdade a lista de nomes não traz o transferido (techspec §9 "Fixado na 10.0"); há caso de componente e e2e |
| conformidade-reviewer (1ª) | Incluir `aprovado\|reprovado\|recupera` na expressão que proíbe vocabulário | recusada: o próprio revisor a deixa como cobertura extra para a validação, e ela pediria exceção para "Correção aprovada" |
| frontend-reviewer (2ª) | A 360 px o placar ainda quebra na linha do motivo ("3 de / 8"): usar o `ESPACO_FIXO` também em `textoDoMotivo` (`textos-da-atencao.ts`) e no título "EF07MA01: 3 de 8" (`FichaDoAluno.tsx`) | `TODO.md` (Marca e interface): nada fica cortado, e quem recomendou não bloqueou |
| test-engineer (2ª) | O caso dos homônimos não pega a busca por nome na lista crua da API (`lidos.find`): inverter a semente para `[ANA, outraAna]` ou clicar nos dois botões e exigir os dois ids | `TODO.md` (atencao-na-turma, dívida de teste) |
| test-engineer (2ª) | Falta o caso de homônimos em "Precisam de atenção", que tem o seu próprio `aoAbrirAFicha` | `TODO.md` (atencao-na-turma, dívida de teste) |
| infra-guardian (2ª) | Levar ao item do `refetchOnWindowFocus` que voltar o foco à janela ou remontar a aba também relê `/atencao`; no cenário de carga, contar `/atencao` e a ficha juntas | `TODO.md` (Infra e operação), no item da 10.0 que já está lá |
| infra-guardian (2ª) | A consulta `AtencaoRepository.acertos` com estatística velha (cerca de 900 ms contra `statement_timeout` de 2 s) precisa de dono com data antes do piloto | `TODO.md`: o item da 6.0 já está aberto |
| conformidade-reviewer (2ª) | "Por que está em atenção" na ficha de quem não está em atenção | já no `TODO.md` (item da 10.0, dono: Arquiteto) |
| revisor-geral (2ª) | Renomear a função local `open` de `NomeQueAbreAFicha` para `abrir` | recusada: `docs/guia-do-desenvolvedor.md`, "Método e função" (D81): o verbo técnico vai em inglês |
| revisor-geral (2ª) | Tirar o comentário do `ESPACO_FIXO`, que repete a constante | recusada: o comentário diz o porquê no próprio código (a 360 px o "2 de 4" não se parte), e não só o que a constante vale |
| privacy-guardian (2ª) | E2E em WebKit para o fechar da ficha no Safari | recusada: `playwright.config.ts` não tem projeto WebKit (só `chromebook` e `celular`, e a recomendação é condicional a ele); há caso de componente do clique sem foco |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 05:31:59 | 2026-12-05 05:32:33 | `tenancy-guardian` | 1 | APROVADO | ade18d79268428e25 |
| 2026-12-05 05:32:10 | 2026-12-05 05:32:33 | `infra-guardian` | 1 | APROVADO | a10f8fbeea73dac7b |
| 2026-12-05 05:31:39 | 2026-12-05 05:32:43 | `privacy-guardian` | 1 | APROVADO | a2899609a61ad2fd2 |
| 2026-12-05 05:31:49 | 2026-12-05 05:32:44 | `conformidade-reviewer` | 1 | APROVADO | a0f5483528431d083 |
| 2026-12-05 05:31:29 | 2026-12-05 05:33:36 | `frontend-reviewer` | 1 | APROVADO | a66e0202a8916fe47 |
| 2026-12-05 05:32:30 | 2026-12-05 05:33:38 | `revisor-geral` | 1 | APROVADO | ada12d4556e16e9a1 |
| 2026-12-05 05:32:20 | 2026-12-05 05:34:06 | `test-engineer` | 1 | APROVADO | a1218eb909539bf4e |
| 2026-12-05 06:11:48 | 2026-12-05 06:12:25 | `privacy-guardian` | 2 | APROVADO | a0ee27b365b081378 |
| 2026-12-05 06:12:00 | 2026-12-05 06:12:34 | `conformidade-reviewer` | 2 | APROVADO | ab9f50ab53e7aa5d7 |
| 2026-12-05 06:12:11 | 2026-12-05 06:12:35 | `tenancy-guardian` | 2 | APROVADO | a1e5e6fe748da6ed1 |
| 2026-12-05 06:12:22 | 2026-12-05 06:12:38 | `infra-guardian` | 2 | APROVADO | ad1babc374178ad50 |
| 2026-12-05 06:11:37 | 2026-12-05 06:12:59 | `frontend-reviewer` | 2 | APROVADO | ab039ecffa2f3d431 |
| 2026-12-05 06:12:45 | 2026-12-05 06:13:26 | `revisor-geral` | 2 | APROVADO | aff2504a82ba88012 |
| 2026-12-05 06:12:33 | 2026-12-05 06:14:15 | `test-engineer` | 2 | APROVADO | ad0ad3b32463529e5 |
