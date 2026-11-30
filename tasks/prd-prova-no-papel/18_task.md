# Tarefa 18.0 — A tela do aluno na prova no papel, e o caminho feliz de ponta a ponta

**Funcionalidade:** prova-no-papel · **Depende de:** 10.0, 16.0, 17.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`, `tenancy-guardian`, `infra-guardian` (os dois últimos, e `test-engineer` e `revisor-geral`, que toda tarefa tem, pela conferência do portão)
**Porte:** pequeno

## Objetivo

Antes da aprovação, o aluno vê "Prova no papel · <dia>", sem "Começar"; depois, o diagnóstico de hoje com a anulada, sem
`comecar` nenhum. E um e2e `chromebook` percorre a prova inteira.

## Contexto necessário

- `techspec.md` §7b, §9 "Aluno"
- `prd.md` RF17
- `cenarios.md` §1 RF17 (as linhas de tela), §5 "Aluno", §6, §7
- `docs/interface.md` §2 (a área do aluno)
- `apps/web/src/areas/aluno/Atividade.tsx`, `atividade.ts` (`provaQueryOptions`), `AntesDeComecar.tsx`, `ProvaEmFoco.tsx`

## Subtarefas

- [x] 18.1 — `ProvaNoPapel` no lugar de `AntesDeComecar` com `modo` `papel_foto`; `provaQueryOptions` só chama `comecar` na
  online com `comecou: false`; a rota de foco digitada volta para a porta
- [x] 18.2 — O resultado: a anulada "Anulada (conta como erro)", a posição do caderno, "Prova no papel · <dia>" no lugar de
  "Você respondeu" e "Enviada em"
- [x] 18.3 — `docs/interface.md` §2; o roteiro da demonstração conferido contra `e2e/roteiro-da-demonstracao.spec.ts`
- [x] 18.4 — O e2e do caminho feliz (§7)
- [x] 18.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/aluno/ProvaNoPapel.tsx` | novo |
| `apps/web/src/areas/aluno/Atividade.tsx`, `apps/web/src/areas/aluno/Atividade.test.tsx`, `apps/web/src/areas/aluno/atividade.ts` | alterados |
| `apps/web/src/areas/aluno/ProvaEmFoco.tsx`, `apps/web/src/areas/aluno/ComoEstouIndo.tsx` | alterados |
| `e2e/aluno-prova-no-papel.spec.ts`, `e2e/prova-no-papel-ponta-a-ponta.spec.ts` | novos |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| antes da aprovação | unidade (tela) | `ProvaNoPapel` com "Prova no papel · <dia>" | — | `Atividade.test.tsx › antes da aprovação: a porta mostra "Prova no papel · 24/11"`; o dia é o da janela (a observação do `privacy-guardian` da 10.0): `Atividade.test.tsx › o dia é o da janela da aplicação` e `› outra janela, outro dia` (a hora da leitura, a versão e o relógio do computador diferentes; 02:30 UTC de 25/11 é 24/11) |
| sem "Começar" | unidade (tela) | — | — | `Atividade.test.tsx › antes da aprovação: a porta mostra "Prova no papel · 24/11"` (`queryByRole('button', { name: 'Começar' })` nulo, sem "Antes de começar"); e2e `aluno-prova-no-papel.spec.ts › antes da aprovação:` |
| lote aprovado: nenhum `POST comecar` | unidade (tela) | — | o pedido contado | `Atividade.test.tsx › lote aprovado: nenhum` (as chamadas contadas: dois `GET prova` e o `GET meu-diagnostico`, nenhum `POST`); `› a tela da atividade, com a porta dizendo papel`; e2e `aluno-prova-no-papel.spec.ts › depois da aprovação:` |
| lote aprovado: o diagnóstico aparece | unidade (tela) | — | — | `Atividade.test.tsx › lote aprovado: nenhum` e `› a prova no papel nunca vai para a tela de foco` (a região "Seu resultado") |
| a online não começada continua chamando `comecar` | unidade; e2e | `Atividade.test.tsx` e `aluno-prova.spec.ts` verdes | — | `Atividade.test.tsx › a online que ainda não começou, sem janela, continua chamando`, e `› a prova online que já começou não chama` (o outro lado: `comecou: true` não chama); `e2e/aluno-prova.spec.ts` inteiro, verde nos dois projetos |
| `/prova` digitada no papel | unidade (tela) | volta para a porta, sem `ProvaAberta` | — | `Atividade.test.tsx › a rota de foco`, antes e depois da aprovação |
| a anulada | unidade (tela) | "Anulada (conta como erro)", não "Ficou em branco" | branco e anulada no mesmo aluno | `Atividade.test.tsx › a anulada diz "Anulada (conta como erro)"`; `atividade.test.ts` (o rótulo); e2e `aluno-prova-no-papel.spec.ts › depois da aprovação:` |
| a posição | unidade (tela) | a do caderno | versão ≠ original | `Atividade.test.tsx › a posição é a do caderno do aluno` (a original 3 é a "Questão 1") |
| "Prova no papel · <dia>" no resultado | unidade (tela) | — | — | `Atividade.test.tsx › o resultado diz "Prova no papel · 24/11"` |
| sem "Você respondeu" nem "Enviada em" | unidade (tela) | — | — | `Atividade.test.tsx › o resultado diz "Prova no papel · 24/11" e não "Você respondeu"`; o outro lado, que a online continua dizendo os dois: `› a enviada diz quando enviou e quantas respondeu` |
| vocabulário no resultado | e2e | `VOCABULARIO_DE_NOTA` | — | `e2e/aluno-prova-no-papel.spec.ts › antes da aprovação:` e `› depois da aprovação:`; `e2e/prova-no-papel-ponta-a-ponta.spec.ts › 6. a aluna entra e vê o resultado` |
| cabe a 1366 × 768 | e2e | `paginaNaoRola` | — | `e2e/aluno-prova-no-papel.spec.ts › o resultado cabe a 1366 × 768 sem a página rolar` |
| 360 px sem rolagem horizontal | e2e (`celular`) | `paginaNaoRola` | — | `e2e/aluno-prova-no-papel.spec.ts › o resultado cabe a 1366 × 768 sem a página rolar e a 360 px sem rolagem horizontal` (`horizontalOverflow` 0), no projeto `celular` |
| alvos de 24 px; `seriousViolations` | e2e | — | — | `e2e/aluno-prova-no-papel.spec.ts › o resultado cabe a 1366 × 768 sem a página rolar` (os alvos e `seriousViolations`); `antes da aprovação:` e `depois da aprovação:` também medem `seriousViolations` |
| recomeço: aluno A, depois B na mesma aba | e2e | o resultado de A não aparece | — | `e2e/aluno-prova-no-papel.spec.ts › a Ana vê o resultado dela e sai; a Bia entra na mesma aba` |
| recomeço: a prova atrasada | e2e | segurada com `page.route`, não troca o aluno | — | `e2e/aluno-prova-no-papel.spec.ts › a prova da Ana que chega atrasada, segurada no caminho, não troca a tela da Bia` |
| caminho feliz `chromebook` | e2e | aplicar no papel, imprimir, ler três fotos (uma com conferência), encerrar, aprovar e o aluno ver | CPU 4× mais lenta, rede reduzida, prazo calculado | `e2e/prova-no-papel-ponta-a-ponta.spec.ts › o caminho feliz da prova no papel (18.0; cenarios §7)`, em seis casos em série (`1.` a `6.`), cada um dentro de metade do prazo de 30 s do runner (o mais lento, 7,3 s, na máquina com o perfil `chromebook`): um caso só não cabe, e o prazo é o do portão (`duracao-do-e2e.ts`), que `test.slow()` não amplia para caso novo |

## Como testar

- `apps/web/src/areas/aluno/Atividade.test.tsx › a tela chama comecar (POST) e só depois lê a prova (GET)…` (o contrário, no papel)
- e2e: `e2e/aluno-prova.spec.ts › antes de começar diz a duração e o aviso da aba…`
- Caminho feliz: o helper de fotos da 15.0 (`e2e/support/professor/folhas.ts`); `test.slow()` com o prazo calculado
- `node tools/ci/e2e.ts --manter-ambiente e2e/prova-no-papel-ponta-a-ponta.spec.ts`
- Telas: `aluno`, `/aluno/atividades/:atividadeAplicadaId` antes e depois da aprovação

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 7: procure "Enviada em" e "Você respondeu" em
`apps/web/src` e no roteiro.

Respondidas por Implementador (30/11), antes de codar e conferidas no fim:

1. **Mutação de cada cláusula**: 32 blocos e 1 motivo em "Mutações", um por termo das condições novas (`!lida.comecou`, `lida.modo === 'papel_foto'`,
   `precisaComecar` e os dois termos dele, os quatro termos de `estaEmProva`, os dois da porta, os ternários da porta, o rótulo da anulada, o
   cartão do fim, a guarda do `Respondendo`, o rótulo do dia, e as linhas que a extração de `CartaoDoFim` e `SemAtividade` moveu, para a complexidade do lint ficar em 10 nas duas funções que cresceram). Cada um foi aplicado à mão, com o teste citado, e ficou vermelho; os cinco
   termos que já existiam e que só os e2e cobriam (os três de `estaEmProva` e os dois ramos da porta) apontam para `ProvaEmFoco.test.tsx`, que
   já abre a porta de verdade.
2. **O texto novo já aparece na tela?** "Prova no papel · <dia>" e "Anulada (conta como erro)": o primeiro só existe nos dois specs novos, e o
   segundo já estava no `professor-conferencia.spec.ts` (lado da professora, outra tela). Os dois specs novos foram rodados isolados, nos dois
   projetos. Rodados também, por citarem a tela do aluno: `aluno-prova`, `aluno-fluxo`, `aluno-atividade` e `roteiro-da-demonstracao` (50 casos verdes).
3. **O que distingue está no teste?** A anulada e o branco no mesmo aluno; a posição com versão ≠ original (a original 3 é a "Questão 1"); o
   dia com a hora da leitura, a versão e o relógio do computador diferentes da janela; a Ana e a Bia no recomeço; o `comecou: true` online
   que não chama `comecar` (o outro lado do `precisaComecar`).
4. **Alguma checagem anterior responde antes?** No e2e, o aluno só vê a prova depois de a API a responder: o caso espera o cartão (`toBeVisible`)
   antes de afirmar a ausência de "Começar" e conta os `POST …/comecar` pelo `page.on('request')` com a tela já pintada. Na unidade, as
   chamadas contadas são as da rede falsa depois de o resultado aparecer.
5. **A asserção olha o resultado?** Sim: texto da tela, contagem de pedidos e endereço final; nenhuma sobre o texto do arquivo. A expressão que
   proíbe "versão", "caderno", "folha" e "lida" usa fronteira de palavra (`\b`): sem ela, "habilidade" casava com "lida".
6. **Guarda nova?** Nenhuma.
7. **Comentário que afirma o que o código não faz?** Procurei "Enviada em" e "Você respondeu": em `apps/web/src` só restam `Atividade.tsx`
   (a online, por trás do `noPapel ?`), `atividades.ts:103` (a lista de Tarefas, da atividade em andamento, que nunca é do papel) e
   `atividade.ts:192` (o docblock de `textoDasRespondidas`); no roteiro (`docs/roteiro-da-demonstracao.md` e
   `e2e/roteiro-da-demonstracao.spec.ts`) não há nenhum dos dois, e o roteiro passou. `docs/interface.md` §2 ganhou o item da prova no
   papel do lado do aluno, e cada frase dele tem o caso: o dia, a rota de foco, a anulada e a ausência de `comecar`.
8. **A divergência cria regra?** Nenhuma divergência: a lista de arquivos da tarefa citava `ProvaEmFoco.tsx` e `ComoEstouIndo.tsx`, que não mudaram,
   e deixava de citar `AntesDeComecar.tsx` (onde mora a porta), `atividades-do-aluno.ts` e `atividades.ts`; está registrado em `techspec.md` §9
   ("A tela do aluno, como construída na 18.0"), que já dizia "no lugar de `AntesDeComecar`".
9. **Qual peça que já existe faz isto?** O dia da escola reaproveita `partesNaEscola`, de `atividades.ts` (a lista de Tarefas); o texto da
   anulada repete o da professora, porque as áreas do aluno e do professor não se importam; o helper de fotos é o da 15.0 (`folhas.ts`) e o
   cliente é o `ProfessoraApiClient`.
10. **Duas ao mesmo tempo?** A prova atrasada da Ana, segurada com `page.route` e `gate()`, e solta depois de a Bia entrar. `comecar` duplicado
    não existe aqui (a tela não o chama no papel).
11. **Isolamento?** Tarefa só de tela, sem repository nem rota nova; o caso de isolamento entre alunos é o do recomeço (o resultado da Ana não
    aparece à Bia), e cada linha da tabela de testes tem o caso na coluna "Caso".
12. **Guardiões**: `privacy-guardian`: o `<dia>` vem só de `janela.abreEm`, `ProvaNoPapel` só recebe título e janela, o aluno não vê a leitura
    nem a versão, e nada novo é logado nem guardado. `conformidade-reviewer`: o aluno vê a correção só depois da aprovação, a anulada conta
    como erro e é dita assim, a tela não fala em nota nem em IA sobre o texto dele (é objetiva) e nenhum campo novo guarda nota. `frontend-reviewer`:
    os quatro estados vêm da porta (carregando, erro e "não encontrado" são os dela); 360 px sem rolagem lateral, alvos e `seriousViolations`
    nos dois projetos; texto em português; sem termo técnico. `achados/indice.md`: li as linhas das tarefas 10.0, 16.0 e 17.0. As que tocam esta: a do `privacy-guardian`
    da 17.0 (a origem da leitura e a pista da anulada são do lote da professora, e a tela do aluno não as mostra: o contrato do aluno não tem `origem`,
    e o e2e do aluno proíbe "Como entrou", "conferida", "lançada à mão" e "sua decisão" com a anulada conferida) e a do `privacy-guardian` da 10.0 (o `<dia>`).

## Fora do escopo desta tarefa

As rotas do aluno (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| nenhuma (só a lista de arquivos) | `AntesDeComecar.tsx`, `atividades-do-aluno.ts`, `atividades.ts`, `fila-de-respostas.ts` (a chave) e `VoltarParaTarefas.tsx` (o link das três telas, pedido na ordem da 1ª rodada) mudam ou nascem sem estar na lista; `ProvaEmFoco.tsx` e `ComoEstouIndo.tsx` não mudam; e `ProvaNoPapel.tsx` mora em `areas/aluno/prova-no-papel/`, e não em `areas/aluno/`, porque a pasta passaria de 25 arquivos de produção (`tools/guardas/tamanho-das-pastas.test.ts`, D81). É a lista, e não a decisão: a Tech Spec já diz "no lugar de `AntesDeComecar`" | `techspec.md` §9, "A tela do aluno, como construída na 18.0" |

## Mutações

--faltando: 0 linhas (35 blocos, 1 motivo)

Termo pré-existente e equivalente: `prova.error instanceof ApiError` (linha do `naoEncontrada` em `SemAtividade`, que só mudou de lugar na extração desta tarefa): `Error` não tem `codigo`, e a guarda só estreita o tipo, de modo que o erro que não é da API cai no outro lado da condição (`codigo` indefinido) igual a antes; nenhum caso alcança a diferença sem fabricar um erro comum com `codigo`.

```mutacao
arquivo: apps/web/src/api/atividades-do-aluno.ts
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx
-if (!lida.comecou || lida.modo === 'papel_foto') throw new ProvaNaoComecou()
+if (lida.modo === 'papel_foto') throw new ProvaNaoComecou()
```

```mutacao
arquivo: apps/web/src/api/atividades-do-aluno.ts
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-if (!lida.comecou || lida.modo === 'papel_foto') throw new ProvaNaoComecou()
+if (!lida.comecou) throw new ProvaNaoComecou()
```

```mutacao
arquivo: apps/web/src/api/atividades-do-aluno.ts
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-return !porta.comecou && porta.modo === 'online_objetiva'
+return porta.modo === 'online_objetiva'
```

```mutacao
arquivo: apps/web/src/api/atividades-do-aluno.ts
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-return !porta.comecou && porta.modo === 'online_objetiva'
+return !porta.comecou
```

```mutacao
arquivo: apps/web/src/api/atividades-do-aluno.ts
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-if (precisaComecar(porta)) await comecarProva(atividadeAplicadaId)
+if (true) await comecarProva(atividadeAplicadaId)
```

```mutacao
arquivo: apps/web/src/api/atividades-do-aluno.ts
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-if (precisaComecar(porta)) await comecarProva(atividadeAplicadaId)
+if (false) await comecarProva(atividadeAplicadaId)
```

```mutacao
arquivo: apps/web/src/areas/aluno/AntesDeComecar.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-return dados.modo === 'online_objetiva' && dados.tempo.limiteEm !== null && dados.enviadaEm === null && dados.estado === 'aberta'
+return dados.tempo.limiteEm !== null && dados.enviadaEm === null && dados.estado === 'aberta'
```

```mutacao
arquivo: apps/web/src/areas/aluno/AntesDeComecar.tsx
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx
-return dados.modo === 'online_objetiva' && dados.tempo.limiteEm !== null && dados.enviadaEm === null && dados.estado === 'aberta'
+return dados.modo === 'online_objetiva' && dados.enviadaEm === null && dados.estado === 'aberta'
```

```mutacao
arquivo: apps/web/src/areas/aluno/AntesDeComecar.tsx
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx
-return dados.modo === 'online_objetiva' && dados.tempo.limiteEm !== null && dados.enviadaEm === null && dados.estado === 'aberta'
+return dados.modo === 'online_objetiva' && dados.tempo.limiteEm !== null && dados.estado === 'aberta'
```

```mutacao
arquivo: apps/web/src/areas/aluno/AntesDeComecar.tsx
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx
-return dados.modo === 'online_objetiva' && dados.tempo.limiteEm !== null && dados.enviadaEm === null && dados.estado === 'aberta'
+return dados.modo === 'online_objetiva' && dados.tempo.limiteEm !== null && dados.enviadaEm === null
```

```mutacao
arquivo: apps/web/src/areas/aluno/AntesDeComecar.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-if (!dados.comecou && dados.modo === 'papel_foto') return <ProvaNoPapel antes={dados} />
+if (dados.modo === 'papel_foto') return <ProvaNoPapel antes={dados} />
```

```mutacao
arquivo: apps/web/src/areas/aluno/AntesDeComecar.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-if (!dados.comecou && dados.modo === 'papel_foto') return <ProvaNoPapel antes={dados} />
+if (!dados.comecou) return <ProvaNoPapel antes={dados} />
```

```mutacao
arquivo: apps/web/src/areas/aluno/AntesDeComecar.tsx
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx
-if (!dados.comecou) return dados.janela === null ? <Atividade atividadeAplicadaId={atividadeAplicadaId} porta={dados} /> : <AntesDeComecar antes={dados} />
+if (!dados.comecou) return <Atividade atividadeAplicadaId={atividadeAplicadaId} porta={dados} />
```

```mutacao
arquivo: apps/web/src/areas/aluno/AntesDeComecar.tsx
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx
-return estaEmProva(dados) ? <Redirect to={caminhoDaProvaDoAluno(atividadeAplicadaId)} replace /> : <Atividade atividadeAplicadaId={atividadeAplicadaId} porta={dados} />
+return <Atividade atividadeAplicadaId={atividadeAplicadaId} porta={dados} />
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-if (questao.anulada === true) return ROTULO_DA_ANULADA
+if (questao.anulada === undefined) return ROTULO_DA_ANULADA
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-return questao.alternativa === null ? 'Ficou em branco' : 'Para rever'
+return questao.alternativa === null ? 'Para rever' : 'Ficou em branco'
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-{questao.correta ? <StatusBadge familia="ok">Você acertou</StatusBadge> : <StatusBadge familia="info">{rotuloDaQuestaoErrada(questao)}</StatusBadge>}
+{questao.correta ? <StatusBadge familia="ok">Você acertou</StatusBadge> : <StatusBadge familia="info">Para rever</StatusBadge>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-const fase = noPapel ? 'encerrada' : faseDaAtividade(prova)
+const fase = faseDaAtividade(prova)
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-<Card titulo={noPapel ? rotuloDaProvaNoPapel(porta.janela) : prova.enviadaEm === null ? 'Quem dá a aula encerrou esta atividade' : 'Atividade enviada'} className="flex flex-col gap-2">
+<Card titulo={prova.enviadaEm === null ? 'Quem dá a aula encerrou esta atividade' : 'Atividade enviada'} className="flex flex-col gap-2">
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-{noPapel ? (
+{false ? (
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-{prova.enviadaEm === null ? '' : `Enviada em ${formatDayAndTime(prova.enviadaEm)}. `}
+{prova.enviadaEm !== null ? '' : `Enviada em ${formatDayAndTime(prova.enviadaEm)}. `}
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-{porta.modo !== 'papel_foto' && faseDaAtividade(dados) === 'respondendo' ? (
+{faseDaAtividade(dados) === 'respondendo' ? (
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-{porta.modo !== 'papel_foto' && faseDaAtividade(dados) === 'respondendo' ? (
+{porta.modo !== 'papel_foto' ? (
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/atividade.test.ts
-return janela === null ? 'Prova no papel' : `Prova no papel · ${diaNaEscola(janela.abreEm)}`
+return janela !== null ? 'Prova no papel' : `Prova no papel · ${diaNaEscola(janela.abreEm)}`
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-{perdidas !== undefined && (
+{false && (
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-{perdidas !== undefined && (
+{true && (
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-const naoEncontrada = prova.error instanceof ApiError && prova.error.codigo === ErrorCode.NAO_ENCONTRADO
+const naoEncontrada = prova.error instanceof ApiError
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-{prova.isPending ? (
+{false ? (
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-) : naoEncontrada ? (
+) : false ? (
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-if (prova.data === undefined) return <SemAtividade prova={prova} />
+if (prova.data === undefined) return null
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-{perdidas !== undefined && (
+{(
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-{perdidas !== undefined && (
-<p role="alert" className="rounded-controle bg-erro-cx p-3 break-words text-erro">
-{perdidas}
-</p>
-)}
+{perdidas !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-cliente.setQueryData<ProvaResponse>(provaQueryKey(provaId), (lida) => (lida === undefined ? lida : { ...lida, enviadaEm: enviada.enviadaEm }))
+cliente.setQueryData<ProvaResponse>(provaQueryKey(provaId), (lida) => lida)
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-if (encerradaNoServidor) void cliente.invalidateQueries({ queryKey: provaQueryKey(atividadeAplicadaId) })
+if (false) void cliente.invalidateQueries({ queryKey: provaQueryKey(atividadeAplicadaId) })
```

```mutacao
arquivo: apps/web/src/areas/aluno/fila-de-respostas.ts
teste: apps/web/src/areas/aluno/Atividade.test.tsx
-cliente.setQueryData<ProvaResponse>(provaQueryKey(atividadeAplicadaId), (prova) => (prova === undefined ? prova : provaComRespostaSalva(prova, salva)))
+cliente.setQueryData<ProvaResponse>(provaQueryKey(atividadeAplicadaId), (prova) => prova)
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | A tela diz "O resultado aparece aqui depois que quem dá a aula aprovar a correção." ao aluno ausente, depois da aprovação, quando o resultado dele nunca virá; o contrato da prova não começada não traz `estado`, e a tela não distingue o ausente | `TODO.md`, para o Arquiteto: muda texto de tela e `docs/interface.md` §2, que na 18.0 diz que as três situações veem a mesma tela; texto de tela não é meu nem do Implementador decidir |
| frontend-reviewer (1ª) | `TEXTO_DA_PROVA_NO_PAPEL` diz "na sala", e a prova aplicada fora da sala não é "na sala"; sugestão do revisor: "Esta prova é feita no papel. Não há o que responder aqui." | `TODO.md`, junto com a linha de cima (a mesma decisão de texto, no mesmo arquivo `atividade.ts` e na mesma seção de `docs/interface.md`); o texto "na sala" está escrito em `docs/interface.md` §2 e nos testes, e mudá-lo é decisão de texto |
| conformidade-reviewer (1ª) | `e2e/support/atividade-db.ts:229` aprova o lote com corpo `{}`; deixar no docblock que o helper não substitui a prova da D56 | Recusada: o arquivo não é da tarefa (helper que já existia, de teste), a recomendação mesma diz que não bloqueia, e quem prova a D56 é o caso 5 do caminho feliz |
| infra-guardian (1ª) | Anotar na validação que a prova online já começada deixou de mandar `POST comecar` ao reabrir a tela, e a carga real fica um pouco abaixo da do cenário k6 | `TODO.md`, para o Validador: é nota de validação, não de código; `infra/k6/prova-online.js` chama a API direto e não muda |
| privacy-guardian (1ª) | Levar o texto da anulada (`ROTULO_DA_ANULADA`, repetido em `aprovar.ts` e `painel-no-papel.ts`) para `@educa/shared` | `TODO.md`: as áreas do aluno e do professor não se importam (autoconferência 9), e `@educa/shared` é o lugar de uma tarefa que toque as duas; mudar o pacote compartilhado não cabe em poucas linhas |
| frontend-reviewer (1ª) | Quando a vitrine ganhar a prova no papel, fotografar a tela do aluno na próxima revisão visual | `TODO.md`: seed da vitrine (`tools/vitrine/escola.ts`), fora desta tarefa; o Validador fotografa a tela |
| test-engineer (1ª) | A linha "lote aprovado: nenhum `POST comecar`" da tabela de testes prova o `!porta.comecou`, e o termo `modo === 'online_objetiva'` de `precisaComecar` só é alcançado por um estado montado à mão; o texto da linha poderia dizer isso | Recusada: é só o texto de uma linha da tabela da tarefa, sem efeito em teste nem em código; o termo `modo === 'online_objetiva'` de `precisaComecar` tem o próprio bloco em "Mutações", com o caso `a prova online que já começou…` |
| revisor-geral (2ª) | `Atividade.test.tsx`, caso "outra janela, outro dia": as duas janelas rodam num `for` com `cleanup()`; se a primeira falhar, a mensagem não diz qual; usar `it.each` ou pôr o `dia` na mensagem | Recusada: só a legibilidade da falha de um caso que já prova as duas janelas, e aplicar caducaria seis revisores por isso |
| revisor-geral (2ª) | docblock de `provaQueryKey` em `atividades-do-aluno.ts` numa linha só, muito longa | Recusada: só forma de comentário; os docblocks vizinhos já são desse tamanho |
| test-engineer (2ª) | e2e da leitura atrasada da Ana: a anotação diz se a resposta chegou ou foi abortada; se for sempre "abortada" na esteira, o título deve dizer só isso | Nota para o Validador, que olha a anotação em algumas execuções da esteira; sem mudança agora (a asserção sobre a tela da Bia vale nos dois casos). Também em `TODO.md` |
| test-engineer (2ª) | `provaQueryKey` não tem caso próprio | Recusada: os três blocos de "Mutações" que passam por ela a cobrem, como o próprio revisor diz |
| privacy, conformidade, frontend, infra (2ª) | O aluno ausente, o texto "na sala", a constante da anulada em `@educa/shared`, a nota do k6 e a foto da vitrine | Já estão no `TODO.md`, vindas da ordem `.processo/ordens/18_task-r1.md` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 10:25:31 | 2026-11-30 10:25:57 | `tenancy-guardian` | 1 | APROVADO | ab07977ed3264b75a |
| 2026-11-30 10:25:33 | 2026-11-30 10:26:04 | `infra-guardian` | 1 | APROVADO | ae94bae430d3961d1 |
| 2026-11-30 10:25:24 | 2026-11-30 10:26:06 | `privacy-guardian` | 1 | APROVADO | abe1f5ef150985916 |
| 2026-11-30 10:25:26 | 2026-11-30 10:26:28 | `conformidade-reviewer` | 1 | APROVADO | a48b34b3aabbf3791 |
| 2026-11-30 10:25:29 | 2026-11-30 10:26:34 | `frontend-reviewer` | 1 | APROVADO | a19f10d280fb84006 |
| 2026-11-30 10:25:38 | 2026-11-30 10:26:36 | `revisor-geral` | 1 | APROVADO | a83f6711ede6865a4 |
| 2026-11-30 10:25:36 | 2026-11-30 10:28:36 | `test-engineer` | 1 | APROVADO | ad76c031013e600b4 |
| 2026-11-30 11:00:08 | 2026-11-30 11:00:29 | `privacy-guardian` | 2 | APROVADO | a2475f4d384f1b5bd |
| 2026-11-30 11:00:13 | 2026-11-30 11:00:32 | `conformidade-reviewer` | 2 | APROVADO | a448fae86f856dc57 |
| 2026-11-30 11:00:19 | 2026-11-30 11:00:34 | `frontend-reviewer` | 2 | APROVADO | ade1ba41a10971d77 |
| 2026-11-30 11:00:24 | 2026-11-30 11:00:39 | `tenancy-guardian` | 2 | APROVADO | ab8f216bb706902b4 |
| 2026-11-30 11:00:30 | 2026-11-30 11:01:00 | `infra-guardian` | 2 | APROVADO | ad33ce58c000c56d1 |
| 2026-11-30 11:00:40 | 2026-11-30 11:01:06 | `revisor-geral` | 2 | APROVADO | a667cf55c3ed4cb97 |
| 2026-11-30 11:00:35 | 2026-11-30 11:01:17 | `test-engineer` | 2 | APROVADO | a1e0734e5bf0630ff |
