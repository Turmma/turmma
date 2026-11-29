# Tarefa 12.0 — Painel no papel: contagens, lista, imprimir e reimprimir

**Funcionalidade:** prova-no-papel · **Depende de:** 4.0
**Subagentes obrigatórios:** `privacy-guardian`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

Na turma aberta, a prova no papel tem o painel ao lado de "Na turma": "<n> lidas · <n> faltam", a lista por aluno, "Imprimir
cadernos" e, por aluno, imprimir (sem folha) ou reimprimir com confirmação.

## Contexto necessário

- `techspec.md` §9 "Painel no papel"
- `prd.md` RF2, RF4, RF14
- `cenarios.md` §5 "Painel", "PDF", "Por aluno"; §6
- `docs/interface.md` 1.7 (a turma aberta: a página não rola, rola o painel da aba)
- `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx` (onde entra o `Acompanhamento`, linha 336) e
  `Acompanhamento.tsx`, o molde de estados

## Subtarefas

- [x] 12.1 — `PainelNoPapel` ao lado de "Na turma": estados e textos do §5; o estado de cada aluno em texto
- [x] 12.2 — "Imprimir cadernos" e imprimir ou reimprimir por aluno, com os estados do PDF e os `429` pelo motivo
- [x] 12.3 — O endereço da leitura em `paths.ts` e o botão "Ler folhas" que leva a ele (a tela é da 15.0)
- [x] 12.4 — `docs/interface.md` 1.8 (nova), "Prova no papel": o painel, o lançamento à mão, a leitura, a conferência e as
  duas leituras, pelo `cenarios.md` §5 e §6 (escrita como **1.9**: ver "Divergências")
- [x] 12.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx`, `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx` | novos |
| `apps/web/src/areas/professor/prova-no-papel/api.ts`, `api.test.ts`, `painel-no-papel.ts`, `painel-no-papel.test.ts`, `impressao-no-papel.ts` | novos |
| `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx`, `prova-online.ts` | alterados |
| `apps/web/src/areas/professor/artefatos/api/artefatos.ts`, `apps/web/src/api/client.ts` | alterados (o `motivo` do `PDF_OCUPADO` e o pedido de PDF genérico) |
| `apps/web/src/paths.ts` | alterado |
| `e2e/professor-painel-no-papel.spec.ts` | novo |
| `e2e/support/atividade-db.ts`, `e2e/support/seed.ts` | alterados (aplicar no papel; alunos sem credencial para a turma de 45) |
| `docs/interface.md`, `tasks/prd-prova-no-papel/techspec.md`, `tasks/prd-prova-no-papel/cenarios.md` | alterados |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
Siglas: `U` é `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx`; `E` é `e2e/professor-painel-no-papel.spec.ts` (nos dois projetos, `chromebook` e `celular`). A rede do `U` é falsa; a peça, o cliente de consultas e o cliente HTTP são os de verdade, e o `E` é contra a API real.

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| carregando | unidade (tela) | — | — | `U` › carregando, o painel diz que lê… |
| vazio "Imprima os cadernos…" | unidade (tela) | só com a leitura terminada e sem erro | — | `U` › "Imprima os cadernos e, depois da prova…" só com a leitura terminada e nada lido (e o mesmo em `E` › as contagens, a situação…) |
| erro "Não foi possível carregar as folhas…" | unidade (tela) | o vazio não aparece junto | — | `U` › com falha e sem leitura…; e › a releitura que falha, com a lista já na tela (a lista fica, o erro não aparece) |
| "<n> lidas · <n> faltam" | unidade (tela) | os números de `contagens` | lidas ≠ faltam | `U` › "<n> lidas · <n> faltam" são os números de `contagens`; `painel-no-papel.test.ts` › "<n> lidas · <n> faltam" usa os dois números |
| sem folha, falta, lida, à mão, em texto | unidade (tela) | nunca só cor | os quatro na lista | `U` › a situação de cada aluno é texto…; `E` › as contagens, a situação… (Falta ler e Sem folha, com a API) |
| "Imprimir caderno" só para `sem_folha` | unidade (tela) | — | — | o mesmo caso de `U` (os quatro na lista) |
| turma sem alunos | unidade (tela) | "Esta turma ainda não tem alunos." | — | `U` › a turma sem alunos diz isso… |
| PDF gerando | unidade (tela) | — | — | `U` › "Imprimir cadernos" pede o PDF de todos… |
| `429` do usuário | unidade (tela) | "Seu PDF ainda está sendo gerado…" | — | `U` › o `429` do usuário diz… (o `motivo` passa pelo cliente HTTP: `assistente-e-entregas.test.ts` › o envelope com um código…) |
| `429` da escola, e da instância | unidade (tela) | "Muitos PDFs sendo gerados agora…", um caso cada | — | `U` › o `429` da escola / da instancia diz… (`it.each`) |
| erro do PDF | unidade (tela) | "Não foi possível gerar o PDF…" | — | `U` › o erro do PDF diz… |
| "Reimprimir" confirma "A folha atual de <nome> deixa de valer." | e2e | o POST só depois | duas "Ana Souza": o nome do aluno clicado | `E` › "Reimprimir" confirma antes e só então grava…; e `U` › dois alunos com o mesmo nome… |
| erro de reimprimir | unidade (tela) | "Não foi possível salvar…" | — | `U` › o erro de reimprimir diz…; `U` › o erro de "Imprimir caderno"…; `E` › a lista relida com o "Reimprimir" aberto… (a prova encerrada recusa) |
| depois da reimpressão, o código novo | e2e | a lista relê | — | `E` › "Reimprimir" confirma antes e só então grava… (o código da lista relida difere do anterior) |
| cabe a 1366 × 768 | e2e | `soOPainelDaAbaRola` | turma de 45 alunos | `E` › com 45 alunos, o painel cabe… (a página não rola, e o miolo do painel ao lado rola por dentro: ver "Divergências") |
| 360 px sem rolagem horizontal | e2e (`celular`) | idem | — | o mesmo caso, no projeto `celular` |
| 44 px em "Imprimir cadernos"; 24 px no resto | e2e | medido, não pela classe | — | o mesmo caso (`boundingBox` de "Imprimir cadernos" e "Ler folhas", e de "Reimprimir") |
| foco visível; `seriousViolations`; vocabulário | e2e | — | — | `E` › as contagens, a situação… (axe e vocabulário) e › com 45 alunos… (foco) |
| recomeço: segunda pessoa na mesma aba | e2e | a lista da anterior não aparece | a `queryKey` com a aplicação e a sessão | `E` › a segunda pessoa na mesma aba, sem recarregar…; `api.test.ts` › a chave leva a pessoa da sessão |
| recomeço: resposta atrasada | e2e | o `GET folhas` de outra prova, segurado, não troca a lista | `page.route` | `E` › a resposta atrasada de outra prova não troca a lista…; `api.test.ts` › a chave leva a aplicação |
| recomeço: lista recarregada com "Reimprimir" aberto | e2e | a confirmação não troca de aluno; o erro sai ao reabrir | — | `E` › a lista relida com o "Reimprimir" aberto…; `U` › a lista relida com a confirmação aberta não a troca de aluno… |
| recomeço: a mesma entrada | e2e | voltar ao painel relê as contagens | — | `E` › a mesma entrada: fechar o painel e abrir de novo relê as contagens… |
| a releitura de 15 s (acréscimo) | unidade (tela) | a prova aberta relê, a encerrada não | aberta × encerrada | `U` › a releitura de 15 s |
| a aba usa o painel no papel (acréscimo) | unidade (tela) | `Prova no papel` no lugar de `Acompanhar`, sem ler o acompanhamento | prova online × papel | `AtividadesDaTurma.test.tsx` › a prova no papel tem o painel… |

## Como testar

- Estados: `apps/web/src/areas/professor/atividades/Acompanhamento.test.tsx › com falha e sem leitura, a mensagem…`
- e2e: `e2e/professor-prova.spec.ts › acompanha cada aluno…`; `soOPainelDaAbaRola` e `VOCABULARIO_DE_NOTA` de
  `e2e/support/professor/scenario.ts`; `ALVO_DE_TOQUE_PRINCIPAL_PX` de `e2e/support/checks.ts`
- `node tools/ci/e2e.ts --manter-ambiente e2e/professor-painel-no-papel.spec.ts`
- Armadilha: `soOPainelDaAbaRola` só passa com o painel rolando por dentro; a cena tem 45 alunos
- Telas: `professora`, a turma aberta (`apps/web/src/paths.ts`), `text=Atividades`, a prova no papel aplicada

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 5: a ausência do vazio se lê depois da resposta.

1. **Mutação de cada cláusula:** a seção "Mutações" tem um bloco por termo de cada condição do diff: os estados da leitura (carregando, erro só sem leitura, o dado), a releitura de 15 s (aberta e encerrada), o desligamento de "Imprimir cadernos" (os dois termos), "Ler folhas" só aberta, as três linhas de aviso (PDF, "Gerando…", salvar), o convite, a turma sem alunos, a ação da linha (aberta, sem folha), o foco na linha e o foco que não vai à linha pela confirmação, a gravação que fecha o diálogo e baixa o PDF depois da releitura, a trava do clique duplo e a que solta, os `reset`s, o `ocupado`, a chave (aplicação, pessoa, `?? null`, `gcTime`), o caminho (`/papel`, `/reimpressao`, a consulta do `alunoId`), o `motivo` do envelope e o pedido de PDF genérico, e a escolha do painel na aba. Os três termos sem mutante que um teste alcance (`artefatos.ts:120`) têm o motivo escrito lá. O `--faltando` está em zero.
2. **Texto na tela:** os textos novos são de `painel-no-papel.ts` e do JSX. `grep -rln` por "Prova no papel", "Imprimir cadernos", "Falta ler", "Sem folha", "Gerando o PDF", "Seu PDF ainda", "Reimprimir" e "Ler folhas" em `apps/web/src`, `e2e/` e `docs/interface.md` só acha os arquivos desta tarefa (a peça, os testes, o spec novo, `paths.ts` e a 1.9). Nenhum texto saiu de `apps/web/src`: a prova no papel só deixa de mostrar o `Acompanhamento` (a escolha é por `modo`), e o `professor-prova.spec.ts` o conta na prova online.
3. **O que distingue está no teste:** duas "Ana Souza" (só uma tem folha) para o nome e o POST do aluno clicado; quatro situações na mesma lista; lidas ≠ faltam; uma aluna que entra depois e fica "Sem folha"; a prova aberta e a encerrada (o link, as ações e a releitura mudam); a segunda pessoa e a segunda prova com a resposta segurada.
4. **Checagem anterior que responde antes:** o painel só abre pelo endereço da atividade da turma da professora, e o e2e a cria pela API (aplicar no papel, com a janela aberta) em vez de herdar de outro arquivo. A prova encerrada é gravada no banco com a marca que o gatilho da 3.0 pede (`educa.encerra_papel`), porque o "Encerrar" do papel é da 17.0 (a API responde `500` hoje, e o caso não pode depender dela). O dublê de rede lança o envelope que a API lança (`PDF_OCUPADO` com `motivo`; `ERRO_INTERNO`).
5. **A asserção olha o resultado:** a ausência do erro depois da releitura que falha só vale com o diálogo já fechado (ele fecha depois da releitura): o caso espera `queryByRole('alertdialog')` e só então lê. O "Imprimir cadernos" desligado é lido depois do `waitFor` (o estado da mutação chega fora do `act`). A releitura de 15 s usa o relógio falso com `shouldAdvanceTime`, e o caso da prova encerrada vale pelo salto de 46 s sem uma segunda leitura. No e2e, o `page.clock.fastForward` espera a tela parar (a lista e a confirmação já estão nela) e a resposta da releitura vem por `waitForResponse`. O "antes" é lido com a tela parada.
6. **Guarda nova:** nenhuma. As existentes reprovaram `abrirReimpressao` (`verbo-de-mercado`, hoje `openReimpressao`), o `MOTIVOS_DO_PDF_OCUPADO` sem uso em `client.ts` e as três funções acima de 10 de complexidade, que viraram componentes.
7. **Comentário que afirma o que o código não faz:** conferi o docblock do `PainelNoPapel`, do `useImpressaoNoPapel` e de `api.ts` depois da última mudança (o span "Tentando de novo…" saiu: sem leitura, ler de novo volta ao carregando, e ele nunca aparecia). O texto novo de `docs/interface.md` 1.9 diz só o que o `PainelNoPapel.test.tsx` e o `E` provam; o que é de outra tarefa (lançar à mão, a leitura, a conferência, as duas leituras) está marcado com a tarefa que o constrói.
8. **A divergência registrada:** são seis, na tabela abaixo, e as decisões estão em `techspec.md` §9 e `cenarios.md` §6, fora de tabela. Nenhuma baixa critério. `grep -rn "1\\.8" tasks/prd-prova-no-papel/*.md` acha `13_task.md:17`, `15_task.md:18`, `16_task.md:17`, `17_task.md:17` e `17_task.md:24`, e `tasks.md:75` e `:141`: são documentos de outras tarefas, que o Orquestrador edita, e o relatório avisa. O `prd.md` não cita a numeração.
9. **Peça que já existe:** o `Sheet`, o `ConfirmDialog`, o `StatusBadge`, o `SectionHeader` e o `LoadingState`; o pedido de PDF do artefato (`baixarPdf`, hoje genérico) e o `saveArquivo`; `alunosDoAcompanhamento` (ordem de nome e "(1 de 2)"), generalizada, e não copiada; `INTERVALO_DO_ACOMPANHAMENTO_MS` (15 s); `ATIVIDADES_QUERY_KEY` e `quemEstaNaSessao`. Nova: só o hook `useImpressaoNoPapel`, que nenhuma outra tela tem.
10. **Corrida:** o clique duplo manda um pedido só (a trava vale antes de o botão desligar) e o caso o prova com os dois cliques no mesmo instante e a gravação segurada; a resposta atrasada de outra prova é segurada com `page.route` e solta depois de a segunda estar na tela; a lista relida com o diálogo aberto tem o relógio falso; a segunda pessoa na mesma aba tem a lista dela segurada enquanto a tela diz "Carregando".
11. **Isolamento:** a tarefa não cria tabela, consulta nem rota (a API é da 4.0, e o isolamento dela está lá). O que é do lado do cliente: a chave leva a pessoa e a aplicação, e a lista sai da memória com o painel (`gcTime: 0`), e os dois têm bloco e caso.
12. **Guardiões:** `privacy-guardian` (o nome do aluno só na tela, nunca em URL ou log; o código da folha não aparece, e o teste o procura; o PDF não é guardado; `gcTime: 0`); `frontend-reviewer` (os quatro estados, o alvo de 44 e 24 px medido, 360 px sem rolagem lateral, o foco, o axe, o erro em português e a confirmação antes de reimprimir). O `achados/indice.md` da funcionalidade foi lido: as duas linhas da 11.0 que citam `apps/web` (`AplicacaoDoArtefato.tsx` e `aprovar.ts`) são do formulário de aplicar, e não do painel.

## Fora do escopo desta tarefa

Lançar à mão e desfazer (13.0); a tela de leitura (15.0); "Encerrar e corrigir" (17.0). A 1.8 escrita aqui é conferida pela
13.0, 15.0 e 16.0.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| A seção nova de `docs/interface.md` é a **1.9**, e não a 1.8 | A 1.8 já é "A Semana" (F2b), citada pelo código; `12_task.md` e `tasks.md` a chamam de "1.8 (nova)" | `docs/interface.md` 1.9; `techspec.md` §9 ("O painel no papel, como construído na 12.0"). As tarefas 13.0, 15.0, 16.0 e 17.0 e o `tasks.md` (linhas 75 e 141) ainda dizem 1.8: o Orquestrador as corrige, e o relatório avisa |
| O painel mora no `Sheet` da atividade, no lugar de "Acompanhar", e não ao lado de "Na turma" | O código real da turma aberta (`AtividadesDaTurma.tsx`) abre a atividade num painel ao lado (folha de baixo a 360 px) e não tem "Na turma" na aba | `techspec.md` §9; `cenarios.md` §6 |
| `soOPainelDaAbaRola` é medido como "a página não rola e o miolo do painel rola por dentro" | O `tabpanel` da aba não muda com o painel aberto, então o helper mediria o que nunca rola; com 45 alunos o que rola é o miolo do `Sheet` | `techspec.md` §9; `cenarios.md` §6; `E` › com 45 alunos… |
| A lista é relida a cada 15 s com a prova aberta e a janela à vista | A leitura das folhas acontece em outra tela ou aparelho (RF14), e o painel não podia mostrar contagem parada; o mesmo intervalo do acompanhamento da online | `techspec.md` §9; `cenarios.md` §6; `interface.md` 1.9 |
| `ApiError` ganha o campo `motivo`, e o pedido de PDF do artefato vira `baixarPdf(caminho, nomePadrao)` | O `429` diz de quem é o limite no envelope (`motivo`), e a tela precisa dele para escolher a frase; o PDF dos cadernos usa o mesmo pedido (a sessão no cabeçalho, nunca na URL) | `techspec.md` §9; `4_task.md` (o `motivo` no envelope) |
| `paths.ts` ganha a rota `/ler-folhas/:atividadeAplicadaId` sem tela registrada | A 12.0 só precisa do endereço para o link "Ler folhas"; a tela e o registro em `routes.tsx` são da 15.0 | `techspec.md` §9; `15_task.md` |

## Mutações

--faltando: 0 linhas (60 blocos, 3 motivos)

Cada bloco tira **um termo** da condição (a ferramenta conta assim) e o teste citado tem de cair. Os testes de tela são de
`PainelNoPapel.test.tsx` (`U`), os do cliente, de `api.test.ts` e `painel-no-papel.test.ts`, e a aba, de `AtividadesDaTurma.test.tsx`.

**Termos sem bloco, com o motivo.** Em `artefatos.ts:120`, `typeof erro === 'object'`, `erro !== null` e `'codigo' in erro` não têm mutante que um teste alcance: tirar qualquer um deles faz a linha ler `erro.codigo` de algo que não tem
(ou lançar `TypeError` dentro do `try`), e o `catch` e o `isCodigoDeErro(erro.codigo)` já mandam a resposta para o `status`, que é o mesmo resultado. É a defesa de um `JSON` que não é o envelope, e o termo que decide, `isCodigoDeErro(erro.codigo)`, tem bloco abaixo.

**Estados da leitura** (`PainelNoPapel.tsx`)

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › com falha e sem leitura
-      {folhas.isPending && <LoadingState rotulo="Carregando as folhas da prova…" />}
+      {<LoadingState rotulo="Carregando as folhas da prova…" />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › carregando, o painel diz que lê
-      {folhas.isPending && <LoadingState rotulo="Carregando as folhas da prova…" />}
+      {folhas.isPending}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › carregando, o painel diz que lê
-      {folhas.isError && folhas.data === undefined && <ErroDasFolhas folhas={folhas} />}
+      {folhas.data === undefined && <ErroDasFolhas folhas={folhas} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › a releitura que falha, com a lista já na tela
-      {folhas.isError && folhas.data === undefined && <ErroDasFolhas folhas={folhas} />}
+      {folhas.isError && <ErroDasFolhas folhas={folhas} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › com falha e sem leitura
-      {folhas.isError && folhas.data === undefined && <ErroDasFolhas folhas={folhas} />}
+      {folhas.isError && folhas.data === undefined}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › a situação de cada aluno é texto
-      {dados !== undefined && <DadosDoPapel aplicada={aplicada} dados={dados} impressao={impressao} />}
+      {dados !== undefined}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › carregando, o painel diz que lê
-      {dados !== undefined && <DadosDoPapel aplicada={aplicada} dados={dados} impressao={impressao} />}
+      {<DadosDoPapel aplicada={aplicada} dados={dados} impressao={impressao} />}
```

**A releitura de 15 s**

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › com a prova aberta, a lista é relida a cada 15 s
-  const folhas = useQuery({ ...folhasQueryOptions(aplicada.id), ...(aberta ? { refetchInterval: INTERVALO_DO_ACOMPANHAMENTO_MS, refetchIntervalInBackground: false } : {}) })
+  const folhas = useQuery({ ...folhasQueryOptions(aplicada.id), ...(aberta ? {} : {}) })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › com a prova encerrada, a lista não é relida sozinha
-  const folhas = useQuery({ ...folhasQueryOptions(aplicada.id), ...(aberta ? { refetchInterval: INTERVALO_DO_ACOMPANHAMENTO_MS, refetchIntervalInBackground: false } : {}) })
+  const folhas = useQuery({ ...folhasQueryOptions(aplicada.id), ...({ refetchInterval: INTERVALO_DO_ACOMPANHAMENTO_MS, refetchIntervalInBackground: false }) })
```

**Contagens, convite, lista e ações** (`PainelNoPapel.tsx`)

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › pede o PDF de todos
-        <Button disabled={impressao.ocupado || !haFolhaParaImprimir(contagens)} onClick={impressao.imprimirTodos}>
+        <Button disabled={!haFolhaParaImprimir(contagens)} onClick={impressao.imprimirTodos}>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › sem nenhuma folha ativa
-        <Button disabled={impressao.ocupado || !haFolhaParaImprimir(contagens)} onClick={impressao.imprimirTodos}>
+        <Button disabled={impressao.ocupado} onClick={impressao.imprimirTodos}>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › leva ao endereço da leitura da aplicação
-        {aplicada.estado === 'aberta' && <LerFolhas atividadeAplicadaId={aplicada.id} />}
+        {<LerFolhas atividadeAplicadaId={aplicada.id} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › leva ao endereço da leitura da aplicação
-        {aplicada.estado === 'aberta' && <LerFolhas atividadeAplicadaId={aplicada.id} />}
+        {aplicada.estado === 'aberta'}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › pede o PDF de todos
-        {impressao.pdf.isPending ? 'Gerando o PDF…' : ''}
+        {impressao.pdf.isPending ? '' : ''}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › pede o PDF de todos
-      {impressao.pdf.isError && <AvisoDeErro texto={textoDoErroDoPdf(impressao.pdf.error)} />}
+      {<AvisoDeErro texto={textoDoErroDoPdf(impressao.pdf.error)} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › do usuário diz
-      {impressao.pdf.isError && <AvisoDeErro texto={textoDoErroDoPdf(impressao.pdf.error)} />}
+      {impressao.pdf.isError}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › pede o PDF de todos
-      {impressao.reimprimir.isError && impressao.reimprimindo === undefined && <AvisoDeErro texto={TEXTO_DO_ERRO_AO_SALVAR} />}
+      {impressao.reimprimindo === undefined && <AvisoDeErro texto={TEXTO_DO_ERRO_AO_SALVAR} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › o erro de reimprimir diz
-      {impressao.reimprimir.isError && impressao.reimprimindo === undefined && <AvisoDeErro texto={TEXTO_DO_ERRO_AO_SALVAR} />}
+      {impressao.reimprimir.isError && <AvisoDeErro texto={TEXTO_DO_ERRO_AO_SALVAR} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › que não abre diálogo, fica ao lado da lista
-      {impressao.reimprimir.isError && impressao.reimprimindo === undefined && <AvisoDeErro texto={TEXTO_DO_ERRO_AO_SALVAR} />}
+      {impressao.reimprimir.isError && impressao.reimprimindo === undefined}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › a turma sem alunos diz isso
-  if (dados.alunos.length === 0) return <p className="min-w-0 text-sm break-words text-sutil">{TEXTO_DA_TURMA_SEM_ALUNOS}</p>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › só com a leitura terminada e nada lido
-  if (!nadaFoiLido(dados.contagens)) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › leva ao endereço da leitura da aplicação
-  if (!aberta) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › a situação de cada aluno é texto
-  if (aluno.situacao === 'sem_folha') {
+  if (aluno.situacao !== 'sem_folha') {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › cria a folha, relê a lista
-        if (elemento !== null) impressao.linhas.current.set(folha.aluno.alunoId, elemento)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › confirma antes, e o pedido só sai ao confirmar
-  if (aluno === undefined) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › o erro de reimprimir diz
-      {...(impressao.reimprimir.isError ? { falha: TEXTO_DO_ERRO_AO_SALVAR } : {})}
+      {...{ falha: TEXTO_DO_ERRO_AO_SALVAR }}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › a turma sem alunos diz isso
-      {dados.alunos.length > 0 && <ListaDeFolhas alunos={dados.alunos} aberta={aplicada.estado === 'aberta'} impressao={impressao} />}
+      {<ListaDeFolhas alunos={dados.alunos} aberta={aplicada.estado === 'aberta'} impressao={impressao} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › a situação de cada aluno é texto
-      {dados.alunos.length > 0 && <ListaDeFolhas alunos={dados.alunos} aberta={aplicada.estado === 'aberta'} impressao={impressao} />}
+      {dados.alunos.length > 0}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › cria a folha, relê a lista
-      <Button variante="secundario" tamanho="compacto" aria-label={`Imprimir caderno de ${nomeNaTela}`} disabled={impressao.ocupado} onClick={() => impressao.refazerAFolha(aluno.alunoId, true)}>
+      <Button variante="secundario" tamanho="compacto" aria-label={`Imprimir caderno de ${nomeNaTela}`} disabled={impressao.ocupado} onClick={() => impressao.refazerAFolha(aluno.alunoId, false)}>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › confirma antes, e o pedido só sai ao confirmar
-      aoConfirmar={() => impressao.refazerAFolha(aluno.alunoId, false)}
+      aoConfirmar={() => impressao.refazerAFolha(aluno.alunoId, true)}
```

**O PDF e a reimpressão** (`impressao-no-papel.ts`)

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › cria a folha, relê a lista
-      if (focarNaLinha) linhas.current.get(alunoId)?.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › confirma antes, e o pedido só sai ao confirmar
-      if (focarNaLinha) linhas.current.get(alunoId)?.focus()
+      linhas.current.get(alunoId)?.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › cria a folha, relê a lista
-      await cliente.invalidateQueries({ queryKey: folhasQueryOptions(aplicada.id).queryKey })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › cria a folha, relê a lista
-      pdf.mutate(alunoId)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › confirma antes, e o pedido só sai ao confirmar
-      definirReimprimindo(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › que não abre diálogo, fica ao lado da lista
-    onSettled: () => (trava.current = false),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › o clique duplo em confirmar
-    if (trava.current) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › o erro de reimprimir diz
-    reimprimir.reset()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › pede o PDF de todos
-  return { pdf, reimprimir, reimprimindo, definirReimprimindo, linhas, refazerAFolha, imprimirTodos, openReimpressao, ocupado: pdf.isPending || reimprimir.isPending }
+  return { pdf, reimprimir, reimprimindo, definirReimprimindo, linhas, refazerAFolha, imprimirTodos, openReimpressao, ocupado: reimprimir.isPending }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › o clique duplo em confirmar
-  return { pdf, reimprimir, reimprimindo, definirReimprimindo, linhas, refazerAFolha, imprimirTodos, openReimpressao, ocupado: pdf.isPending || reimprimir.isPending }
+  return { pdf, reimprimir, reimprimindo, definirReimprimindo, linhas, refazerAFolha, imprimirTodos, openReimpressao, ocupado: pdf.isPending }
```

**Textos e contagens** (`painel-no-papel.ts`)

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › outro código da API e o que não é erro da API
-  if (!(erro instanceof ApiError) || erro.codigo !== 'PDF_OCUPADO') return TEXTO_DO_ERRO_DO_PDF
+  if (erro.codigo !== 'PDF_OCUPADO') return TEXTO_DO_ERRO_DO_PDF
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › outro código da API e o que não é erro da API
-  if (!(erro instanceof ApiError) || erro.codigo !== 'PDF_OCUPADO') return TEXTO_DO_ERRO_DO_PDF
+  if (!(erro instanceof ApiError)) return TEXTO_DO_ERRO_DO_PDF
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › o limite da escola e o da instância dizem um minuto
-  return erro.motivo === 'usuario' ? TEXTO_DO_PDF_DO_USUARIO : TEXTO_DO_PDF_DA_ESCOLA
+  return TEXTO_DO_PDF_DO_USUARIO
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › o limite do próprio usuário diz para esperar
-  return erro.motivo === 'usuario' ? TEXTO_DO_PDF_DO_USUARIO : TEXTO_DO_PDF_DA_ESCOLA
+  return TEXTO_DO_PDF_DA_ESCOLA
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › nada foi lido só quando
-  return contagens.lidas === 0 && contagens.manuais === 0
+  return contagens.manuais === 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › nada foi lido só quando
-  return contagens.lidas === 0 && contagens.manuais === 0
+  return contagens.lidas === 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › "<n> lidas · <n> faltam" usa os dois números
-  return `${String(lidas)} lidas · ${String(faltam)} faltam`
+  return `${String(faltam)} lidas · ${String(lidas)} faltam`
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › há o que imprimir quando algum aluno tem folha ativa
-  return contagens.alunos - contagens.semFolha > 0
+  return contagens.alunos - contagens.semFolha >= 0
```

**O cliente** (`api.ts`, `artefatos.ts`, `AtividadesDaTurma.tsx`)

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/api.ts
teste: apps/web/src/areas/professor/prova-no-papel/api.test.ts › a chave leva a aplicação
-    queryKey: [...ATIVIDADES_QUERY_KEY, 'papel-folhas', quemEstaNaSessao()?.usuarioId ?? null, atividadeAplicadaId],
+    queryKey: [...ATIVIDADES_QUERY_KEY, 'papel-folhas', quemEstaNaSessao()?.usuarioId ?? null],
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/api.ts
teste: apps/web/src/areas/professor/prova-no-papel/api.test.ts › a chave leva a pessoa da sessão
-    queryKey: [...ATIVIDADES_QUERY_KEY, 'papel-folhas', quemEstaNaSessao()?.usuarioId ?? null, atividadeAplicadaId],
+    queryKey: [...ATIVIDADES_QUERY_KEY, 'papel-folhas', atividadeAplicadaId],
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/api.ts
teste: apps/web/src/areas/professor/prova-no-papel/api.test.ts › sem sessão a chave ainda existe
-    queryKey: [...ATIVIDADES_QUERY_KEY, 'papel-folhas', quemEstaNaSessao()?.usuarioId ?? null, atividadeAplicadaId],
+    queryKey: [...ATIVIDADES_QUERY_KEY, 'papel-folhas', quemEstaNaSessao()?.usuarioId ?? 'ninguem', atividadeAplicadaId],
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/api.ts
teste: apps/web/src/areas/professor/prova-no-papel/api.test.ts › sem sessão a chave ainda existe
-    gcTime: 0,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/api.ts
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › pede o PDF de todos
-const doPapel = (atividadeAplicadaId: string): string => `${CAMINHO}/${encodeURIComponent(atividadeAplicadaId)}/papel`
+const doPapel = (atividadeAplicadaId: string): string => `${CAMINHO}/${encodeURIComponent(atividadeAplicadaId)}/papeis`
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/api.ts
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › confirma antes, e o pedido só sai ao confirmar
-  return authedRequest(`${doPapel(atividadeAplicadaId)}/folhas/${encodeURIComponent(alunoId)}/reimpressao`, reimpressaoResponseSchema, { metodo: 'POST', corpo: {} })
+  return authedRequest(`${doPapel(atividadeAplicadaId)}/folhas/${encodeURIComponent(alunoId)}/reimpressoes`, reimpressaoResponseSchema, { metodo: 'POST', corpo: {} })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/api.ts
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › cria a folha, relê a lista
-  const consulta = alunoId === undefined ? '' : `?alunoId=${encodeURIComponent(alunoId)}`
+  const consulta = ''
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/api/artefatos.ts
teste: apps/web/src/areas/professor/assistente/api/assistente-e-entregas.test.ts › o envelope com um código que o catálogo não conhece
-      if (typeof erro === 'object' && erro !== null && 'codigo' in erro && isCodigoDeErro(erro.codigo)) {
+      if (typeof erro === 'object' && erro !== null && 'codigo' in erro) {
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/api/artefatos.ts
teste: apps/web/src/areas/professor/assistente/api/assistente-e-entregas.test.ts › o envelope com um código que o catálogo não conhece
-        const motivo = 'motivo' in erro ? MOTIVOS_DO_PDF_OCUPADO.find((candidato) => candidato === erro.motivo) : undefined
+        const motivo = undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/api/artefatos.ts
teste: apps/web/src/areas/professor/assistente/api/assistente-e-entregas.test.ts › vai com o token no cabeçalho, nunca na URL
-  return baixarPdf(`${CAMINHO_DOS_ARTEFATOS}/${encodeURIComponent(id)}/pdf`, nomeDoArquivoPdf(titulo))
+  return baixarPdf(`${CAMINHO_DOS_ARTEFATOS}/${encodeURIComponent(id)}/pdfs`, nomeDoArquivoPdf(titulo))
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/api/artefatos.ts
teste: apps/web/src/areas/professor/assistente/api/assistente-e-entregas.test.ts › com o token recusado, renova a sessão uma vez
-  return { arquivo: pedido.resultado, nome: pedido.nome ?? nomePadrao }
+  return { arquivo: pedido.resultado, nome: pedido.nome ?? 'arquivo.pdf' }
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › a prova no papel tem o painel
-  if (aplicada.modo === 'papel_foto') return <PainelNoPapel aplicada={aplicada} focoDeReserva={focoDeReserva} />
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` (1ª) | `e2e/support/seed.ts` › `colocarAlunosNaTurmaNoBanco`: "cada chamada cria uma conta e uma "Coordenação sintética" nova na escola… Vale reaproveitar uma coordenadora por escola" | `TODO.md` (apoio de teste; muda o fixture que as outras tarefas do e2e usam) |
| `frontend-reviewer` (1ª) | `PainelNoPapel.tsx:117-121`: com a prova encerrada e nada lido, o convite ainda diz "…depois da prova, leia as folhas." | Texto é o de `cenarios.md` §5 ("vazio"), e texto novo é do Arquiteto. A prova encerrada com nada lido é a tela que muda na 17.0 ("Encerrar e corrigir"): o caso entra lá |
| `frontend-reviewer` (1ª) | `PainelNoPapel.tsx:83`: "Imprimir cadernos" desligado não diz por quê | Texto novo fora de `cenarios.md` §5; fica para o Validador, que vê a tela, e para o Arquiteto decidir o texto. `TODO.md` |
| `frontend-reviewer` (1ª) | Reimpressão grava e o PDF falha: a tela diz "Não foi possível gerar o PDF" e não que a folha nova já existe; sem "Baixar de novo" por aluno | Muda comportamento e texto de tela (cenarios.md §5 "PDF"). `TODO.md`, e o Validador confere a tela |
| `frontend-reviewer` (1ª) | Sem virtualização da lista: registrar o limite assumido | Recusada: a turma tem dezenas de alunos, e o e2e mede 45 (cenarios.md §5 "cabe a 1366 × 768"); sem RF que peça mais |
| `privacy-guardian` (1ª) | Tirar o `codigo` de `folhaNaListaSchema` (o painel não o usa) | Contrato da 4.0 (`packages/shared/src/atividade/prova-no-papel.ts`), fora do que esta tarefa toca. `TODO.md`, a ser decidido junto com a 15.0, que também lê a lista |
| `privacy-guardian` (1ª) | Aviso de apagar o PDF do aparelho perto de "Imprimir cadernos" | Texto novo. A 15.0 já terá o aviso "Apague-as do aparelho…"; o Arquiteto decide se repete aqui |
| `privacy-guardian` (1ª), `revisor-geral` (1ª) | `tasks.md` (linhas 75 e 141) e as tarefas 13.0, 15.0, 16.0 e 17.0 ainda dizem "1.8" | Documentos de outras tarefas; o Orquestrador os edita (já está na divergência da 12.0, e o relatório avisa) |
| `conformidade-reviewer` (1ª) | A auditoria das duas leituras (16.0/17.0) precisa responder "quem conferiu a leitura" (D56) | Tarefas 16.0 e 17.0, que constroem a troca de leitura e o encerramento |
| `infra-guardian` (1ª) | A releitura de 15 s é carga nova e contínua: entrar no cenário de carga com o número de painéis abertos por escola | Cenário de carga da funcionalidade (15.0 ou 17.0, quando a prova no papel entrar nele) |
| `infra-guardian` (1ª) | O PDF é gerado dentro do request (4.0): conferir que o `infra-guardian` aceitou isso na 4.0 | Não é diff desta tarefa; fica para o Validador conferir na 4.0 |
| `revisor-geral` (1ª) | `PainelNoPapel.tsx:108`: o erro de gravar reaparece ao lado da lista depois de "Cancelar" | Muda comportamento, e o `docs/interface.md` 1.9 o descreve assim; o `frontend-reviewer` aprovou a tela. O Validador vê a tela e decide |
| `revisor-geral` (1ª) | `openReimpressao` é o único verbo em inglês; conferir `refazerAFolha` e `imprimirTodos` na guarda `verbo-de-mercado` | Recusada: o portão local passou com a guarda (carimbo válido), e `refazerAFolha` e `imprimirTodos` são verbos de domínio em português (X8) |
| `test-engineer` (1ª) | Segunda pessoa na mesma aba: o e2e usa outra escola e outra prova, e passaria sem a pessoa na chave | Recusada: a pessoa na chave tem bloco em "Mutações" e o caso de `api.test.ts` › "a chave leva a pessoa da sessão", que cai ao tirá-la |
| `test-engineer` (1ª) | `professor-painel-no-papel.spec.ts:147`: `painel.locator('[tabindex="0"]').first()` pega qualquer elemento com `tabindex` | Recusada: o próprio revisor diz que "errar aqui deixa o teste vermelho, não falso verde"; um seletor próprio pediria um atributo novo no componente |
| `revisor-geral` (2ª) | `docs/interface.md` 1.9 (o PDF) diz "nenhum botão de imprimir aceita outro clique", e o docblock de `impressao-no-papel.ts` admite o clique duplo em "Imprimir cadernos": alinhar o documento ao comentário, ou pôr a trava em `imprimirTodos` | `TODO.md`: a trava muda comportamento (e pede bloco em "Mutações"), e a frase é a do documento que o Validador confere com a tela |
| `test-engineer` (2ª) | O `catch` do e2e da resposta atrasada não roda no Chromium (o Playwright engole o erro do pedido cancelado), e `desfecho` fica `'entregue'`; saídas: tirar o try/catch ou observar `page.on('requestfailed')` | `TODO.md`: o caso continua correto (o título aceita os dois desfechos) e a regra tem prova em `api.test.ts` › "a chave leva a aplicação" |
| `test-engineer` (2ª) | As asserções negativas do mesmo caso (`not.toContainText('Fantasma Antigo')`) passam cedo, antes de a página processar a resposta; esperar um sinal da página | `TODO.md`: já era assim antes desta rodada, o diff não piorou; o `api.test.ts` prova a chave |
| `revisor-geral` (2ª) | Sem caso de dois cliques no mesmo `act` para a frase nova do docblock (dois cliques mandam dois pedidos) | Recusada: o comentário só descreve o que o código não faz (não há trava), e o comportamento é o da 1ª rodada |
| `test-engineer` (2ª) | A frase "nenhum botão aceita outro clique" também em `docs/interface.md` 1.9 | O mesmo item da primeira linha desta tabela |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 18:46:44 | 2026-11-29 18:47:17 | `tenancy-guardian` | 1 | APROVADO | a565495eb1c9cf039 |
| 2026-11-29 18:46:34 | 2026-11-29 18:47:22 | `frontend-reviewer` | 1 | APROVADO | ac17ec6c641e7946b |
| 2026-11-29 18:46:31 | 2026-11-29 18:47:24 | `privacy-guardian` | 1 | APROVADO | a92092e0eb4a96b7f |
| 2026-11-29 18:46:48 | 2026-11-29 18:47:32 | `conformidade-reviewer` | 1 | APROVADO | afae66da0717f5704 |
| 2026-11-29 18:46:51 | 2026-11-29 18:47:52 | `infra-guardian` | 1 | APROVADO | a0025e24f4160467a |
| 2026-11-29 18:46:41 | 2026-11-29 18:47:57 | `revisor-geral` | 1 | APROVADO | aee3d7ebd53fe4220 |
| 2026-11-29 18:46:38 | 2026-11-29 18:50:09 | `test-engineer` | 1 | APROVADO | a9d3b8c28801d9478 |
| 2026-11-29 19:19:37 | 2026-11-29 19:20:16 | `revisor-geral` | 2 | APROVADO | a6d39c23e5c8f4f19 |
| 2026-11-29 19:19:29 | 2026-11-29 19:22:19 | `test-engineer` | 2 | APROVADO | a84b71bcd310d280f |
