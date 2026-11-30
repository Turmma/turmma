# Tarefa 13.0 — Lançar à mão e desfazer, por aluno, no painel

**Funcionalidade:** prova-no-papel · **Depende de:** 6.0, 12.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `infra-guardian`
**Porte:** pequeno

## Objetivo

Do painel, o professor lança as letras de um aluno numa folha de baixo, na numeração do caderno dele, e desfaz a leitura
com confirmação; por cima de leitura, a tela pergunta antes de trocar.

## Contexto necessário

- `techspec.md` §9 "Painel no papel" (lançar à mão, desfazer)
- `prd.md` RF12; caso de borda "Colegas trocaram de folha"
- `cenarios.md` §5 "Por aluno", "Lançar à mão"; §6
- `docs/interface.md` 1.9 (12.0): conferir contra a tela; diferença vira divergência
- `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx` (12.0)

## Subtarefas

- [x] 13.1 — `LancarAMao` na folha de baixo: uma linha por posição, A a D, "Em branco", "Anulada (conta como erro)"; o
  `409` vira "<nome> já tem respostas (lida). Trocar pelas suas?" e confirmar manda `substituir`
- [x] 13.2 — "Desfazer leitura" com a confirmação do §5
- [x] 13.3 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx`, `apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx` | novos |
| `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx`, `apps/web/src/areas/professor/prova-no-papel/api.ts` | alterados |
| `e2e/professor-lancar-a-mao.spec.ts` | novo |
| `apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts` (o hook), `apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts` (os textos) | novo, alterado (divergência 5) |
| `e2e/support/atividade-db.ts` (`criarAtividadeNoBanco` com `questoes`, `lerFolhaDe`), `docs/interface.md`, `techspec.md`, `cenarios.md` | alterados |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| carregando, erro, com dado | unidade (tela) | um caso cada | — | `LancarAMao.test.tsx › com dado: uma linha por posição do caderno, com A, B, C, D, "Em branco" e "Anulada (conta como erro)", nenhuma marcada, e o nome do aluno clicado`; `LancarAMao.test.tsx › carregando: com o pedido no ar, "Salvando…", o botão e as opções desligados, e nenhum erro`; `LancarAMao.test.tsx › o erro de salvar diz "Não foi possível salvar. Tente de novo em instantes." na folha, que fica aberta com as marcas, e o salvar seguinte o tira` |
| uma linha por posição do caderno | unidade (tela) | o PUT leva a `posicao` do caderno | versão ≠ ordem original | `LancarAMao.test.tsx › o PUT leva a posição do caderno de cada linha e as letras escolhidas, sem `substituir`; o `204` fecha a folha e relê a lista` (D, A, C: uma permutação mudaria o corpo; a versão a tela nunca vê, e a conta é do `lancamento.int.test.ts` da 6.0); `LancarAMao.test.tsx › "Em branco" e "Anulada (conta como erro)" vão como `branco` e `anulada``; `LancarAMao.test.tsx › salvar com uma questão sem marca não manda pedido: diz "Marque uma opção em cada questão.", aponta a questão e leva o foco a ela` |
| por cima de leitura | e2e | o `409` vira a pergunta; confirmar manda `substituir` | — | `professor-lancar-a-mao.spec.ts › por cima de uma leitura: o `409` vira a pergunta com o nome e a situação, e só ao confirmar sai o pedido com `substituir`; a lista passa a dizer "Lançada à mão"`; na unidade, `LancarAMao.test.tsx › o `409` vira "<nome> já tem respostas (lida). Trocar pelas suas?", e só ao confirmar sai o segundo pedido, com as mesmas marcas e `substituir``, `LancarAMao.test.tsx › quem foi lançado à mão diz "(lançada à mão)"; a lista relida que já não o tem lido diz a frase sem o que está entre parênteses`, `LancarAMao.test.tsx › "Cancelar" na pergunta não manda o segundo pedido e deixa a folha aberta, com as marcas`, `LancarAMao.test.tsx › um `409` também ao trocar não abre outra pergunta: a pergunta diz "Não foi possível salvar. Tente de novo em instantes."` |
| "Desfazer leitura" confirma | e2e | o DELETE só depois | — | `professor-lancar-a-mao.spec.ts › "Desfazer leitura" confirma antes: o DELETE só sai ao confirmar, a lista volta a "Falta ler", e o foco vai ao cartão que perdeu o botão` (a rede contada: `page.on('request')`); na unidade, `LancarAMao.test.tsx › confirma antes: nenhum DELETE sai até confirmar, o efeito diz "As respostas de <nome> saem. A folha pode ser lida de novo.", e ao confirmar a lista é relida`, `LancarAMao.test.tsx › o clique duplo em confirmar manda um DELETE só` |
| erro de salvar; erro de desfazer | unidade (tela) | "Não foi possível salvar…", um caso cada | — | `LancarAMao.test.tsx › o erro de salvar diz "Não foi possível salvar. Tente de novo em instantes." na folha, que fica aberta com as marcas, e o salvar seguinte o tira`; `LancarAMao.test.tsx › o erro de desfazer diz "Não foi possível salvar. Tente de novo em instantes." no diálogo, que fica aberto, e confirmar de novo funciona`; `LancarAMao.test.tsx › o erro do "Trocar pelas minhas" fica na pergunta, e a folha não repete o aviso` |
| foco preso e devolvido ao fechar | e2e | ao "Lançar à mão" do aluno certo | — | `professor-lancar-a-mao.spec.ts › o foco fica preso na folha e volta ao "Lançar à mão" do aluno certo, e não ao do outro`; na unidade, `LancarAMao.test.tsx › depois de desfazer, o foco vai ao cartão do aluno, que perdeu o botão; sem cartão (o aluno saiu da turma), vai à reserva do painel` |
| 360 px: rola dentro da folha de baixo | e2e (`celular`) | a página não rola | 20 questões | `professor-lancar-a-mao.spec.ts › com 20 questões a folha rola por dentro, o "Salvar" fica à vista e a página não rola nem de lado (360 px: folha de baixo)` (roda nos dois projetos, e a medida é a de cada um) |
| 360 px sem rolagem horizontal | e2e (`celular`) | `paginaNaoRola` | — | o mesmo caso das 20 questões (`horizontalOverflow` e `paginaNaoRola`), e `professor-lancar-a-mao.spec.ts › com 45 alunos e a folha aberta, a página não rola nem de lado` |
| cabe a 1366 × 768 | e2e | `soOPainelDaAbaRola`, com a folha aberta | 45 alunos | `professor-lancar-a-mao.spec.ts › com 45 alunos e a folha aberta, a página não rola nem de lado` (`paginaNaoRola`, e o miolo da folha rola no caso das 20 questões: divergência 4) |
| alvos de 24 px; `seriousViolations`; foco visível | e2e | — | — | `professor-lancar-a-mao.spec.ts › alvos de 24 px, foco visível e sem violação séria de acessibilidade, com a folha aberta; o texto não fala em nota nem em versão` |
| recomeço: falha, e abrir para outro aluno | e2e | as marcas e o erro do anterior saem | — | `professor-lancar-a-mao.spec.ts › uma falha e abrir para outro aluno: as marcas e o erro do anterior saem`; na unidade, `LancarAMao.test.tsx › abrir para outro aluno depois de uma falha: as marcas e o erro do anterior saem` |
| recomeço: reabrir o mesmo aluno | e2e | mostra o gravado | — | `professor-lancar-a-mao.spec.ts › reabrir o mesmo aluno mostra o gravado`; na unidade, `LancarAMao.test.tsx › reabrir o mesmo aluno mostra o que o painel gravou, e o desfazer o esquece` (o gravado é o que este painel gravou: divergência 2) |
| recomeço: o salvar atrasado | e2e | a folha fechada não reabre com ele | `page.route` | `professor-lancar-a-mao.spec.ts › o salvar atrasado: com a folha fechada, a resposta que chega não a reabre, e a lista mostra o que foi gravado`; na unidade, `LancarAMao.test.tsx › o salvar atrasado: com a folha fechada, a resposta que chega não a reabre, nem abre a pergunta`, `LancarAMao.test.tsx › o salvar atrasado que dá certo, com a folha fechada, relê a lista e não reabre nada`, `LancarAMao.test.tsx › o DELETE atrasado, com a confirmação já fechada: relê a lista e não fecha a confirmação de outro aluno aberta nesse meio tempo` |
| recomeço: segunda pessoa | e2e | o cache da anterior não aparece | — | `professor-lancar-a-mao.spec.ts › a segunda pessoa na mesma aba, sem recarregar: a folha dela abre vazia e o nome da primeira não aparece` |
| quem tem o botão: lançar à mão (com folha) e desfazer (com respostas) | unidade (tela) | `lida` e `manual` desfazem; `falta` não; `sem_folha` não lança; encerrada, nenhum dos dois | os dois estados com respostas, e a prova encerrada | `LancarAMao.test.tsx › só quem tem respostas (lida ou lançada à mão) tem "Desfazer leitura", e só quem tem folha tem "Lançar à mão"; encerrada, nenhum dos dois`; `LancarAMao.test.tsx › encerrada a prova, o cartão não oferece lançar à mão nem desfazer` |
| o "Trocar" no ar | unidade (tela) | a pergunta diz "Trocando…"; a folha por trás continua com "Salvar" | — | `LancarAMao.test.tsx › com o "Trocar pelas minhas" no ar, a pergunta diz "Trocando…" e a folha por trás continua com "Salvar"` |
| clique duplo em "Salvar" | unidade (tela) | um PUT só | — | `LancarAMao.test.tsx › o clique duplo em "Salvar" manda um pedido só` |

## Como testar

- Folha de baixo: `apps/web/src/areas/professor/turmas/PainelDaContestacao.tsx`, com `e2e/professor-turmas.spec.ts › a
  contestação abre num painel: ao lado no computador, folha de baixo a 360 px…`
- Recomeço: `apps/web/src/areas/professor/atividades/Estender.test.tsx › abrir o diálogo de novo começa outro pedido…`
- `node tools/ci/e2e.ts --manter-ambiente e2e/professor-lancar-a-mao.spec.ts`
- Telas: `professora`, a turma aberta, `text=Atividades`, a prova no papel, "Lançar à mão" num aluno lido; e "Desfazer leitura"

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 5: o "nenhum DELETE antes de confirmar" se lê com a
rede contada.

1. **Mutação de cada cláusula:** a seção "Mutações" tem um bloco por termo de cada condição do diff: o `409` que vira a pergunta (os dois termos, mais o `ApiError`, que vai com o motivo), a resposta atrasada (`isAtual`, com a folha de outro aluno aberta no meio), as duas falhas (a da folha e a da troca, cada termo), o "Desfazer leitura" só de quem tem respostas (os dois termos e o ternário), a pergunta só com marcas, o `salvando` da folha (os dois termos), o `confirmando` e a `falha` de cada diálogo, a situação da frase, as três frases da troca, o foco devolvido (o cartão e a reserva), a trava de clique de cada pedido (o `has` e o `add`), o recomeço (os quatro passos), o que o painel lembra e esquece, a linha sem marca (a condição, o aviso, o "falta marcar", o foco, o `id` da primeira opção), a lista de posições, o desligamento da folha (botão, `fieldset`, os dois textos), e a rota de cada pedido. Mais as quatro condições do `PainelNoPapel` da 12.0, que só ganharam uma prop.
2. **Texto na tela:** os textos novos são "Lançar à mão", "Desfazer leitura", "Trocar pelas minhas", "Trocando…", "Desfazendo…", "Marque uma opção em cada questão." e "falta marcar". `grep -rln` por eles em `apps/web/src`, `e2e/` e `docs/interface.md` só acha os arquivos desta tarefa e `PainelNoPapel.test.tsx`/`professor-painel-no-papel.spec.ts` (12.0), que contam os botões do cartão e foram rodados com a tela nova. Nenhum texto saiu de `apps/web/src`.
3. **O que distingue está no teste:** a versão do caderno nunca chega à tela, então o que distingue a posição é a letra por questão (D, A, C: uma troca de ordem mudaria o corpo); quatro situações na lista (`falta`, `lida`, `manual`, `sem_folha`) e a prova aberta e a encerrada; duas folhas (Ana e Bia) com um pedido de uma no ar enquanto a outra abre; o `409` com a situação `lida` e a `manual` (a frase muda).
4. **Checagem anterior que responde antes:** a API (6.0) já recusa o corpo fora do estrito, a posição fora do caderno, o aluno de outra turma (`404`) e o `substituir` ausente (`409`); a tela não repete a conta e não a disfarça: o `409` é a pergunta, e qualquer outro erro é "Não foi possível salvar…". O e2e cria a prova e a leitura pela API.
5. **A asserção olha o resultado:** o `DELETE` só depois de confirmar se lê da rede contada (`page.on('request')` e a rede falsa), e não do texto; o "Trocando…" se lê com a gravação segurada; o foco se lê com `toBeFocused` no cartão certo e no `Lançar à mão` do aluno certo, não no do outro.
6. **Guarda nova:** nenhuma. As existentes reprovaram `ehOutrasMarcas`, `abrir*`, `fechar*`, `salvar` e `enviar` (`verbo-de-mercado` e `nome-de-mercado`: hoje `isOutrasMarcas`, `open*`, `close*`, `save` e `send`), a função de 80 linhas da folha (virou `QuestaoRow` e o hook, em `lancamento-no-papel.ts`) e a complexidade do e2e e de `atividade-db.ts`.
7. **Comentário que afirma o que o código não faz:** conferi o docblock de `LancarAMao`, de `useLancamentoNoPapel`, de `api.ts` e o de `AcoesDaLinha` depois da última mudança. O texto novo de `docs/interface.md` 1.9 diz só o que `LancarAMao.test.tsx` e o spec provam.
8. **A divergência registrada:** são seis, na tabela abaixo, e as decisões estão em `techspec.md` §9 ("como construído na 13.0") e em `cenarios.md` §5. Nenhuma baixa critério.
9. **Peça que já existe:** o `Sheet`, o `ConfirmDialog`, o `Button`, `authedRequest` e `EMPTY_BODY`, o `folhasQueryOptions`, os tipos `LancarRespostasRequest` e `MarcaGravada` de `packages/shared`, o padrão do "pedido com número" da `Estender`. Nova: só o hook `useLancamentoNoPapel` e a folha.
10. **Corrida:** o clique duplo em "Salvar" e em "Desfazer leitura" manda um pedido só (a trava por número de pedido, antes de o botão desligar); o salvar e o `DELETE` atrasados não mexem na tela de quem abriu outra folha; a segunda pessoa na mesma aba não vê o que a primeira lançou (a chave da lista leva a pessoa).
11. **Isolamento:** a tarefa não cria tabela, consulta nem rota; o isolamento dos dois pedidos é da 6.0. Do lado do cliente: o `alunoId` da rota é o da lista da turma, e o `404` da API (aluno de outra turma) cai em "Não foi possível salvar…" sem dizer o que existe.
12. **Guardiões:** `privacy-guardian` (o nome do aluno só na tela, nunca em URL ou log; o que o painel lembra fica na memória e sai com ele; nenhum texto novo guarda dado de pessoa); `conformidade-reviewer` (nenhuma palavra de nota, conceito ou pontuação; o lançamento à mão não é correção por IA; "Anulada (conta como erro)" diz o efeito antes; a troca por cima de leitura é decisão do professor, com confirmação); `frontend-reviewer` (os quatro estados, o alvo de 44 e 24 px medido, 360 px sem rolagem lateral, o foco preso e devolvido, o axe, o erro em português e a confirmação antes de desfazer e de trocar).

## Fora do escopo desta tarefa

"Encerrar e corrigir" (17.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| 1. "Reabrir o mesmo aluno mostra o gravado" é **o que este painel gravou** para ele, e não uma leitura do servidor | A API (6.0) não tem leitura das marcas de um aluno, e o corpo do `409` não é aberto por esta tela (`ApiError` não o carrega e `client.ts` é de outras tarefas). O servidor continua sendo quem confere: marcas diferentes voltam como a pergunta de trocar | `techspec.md` §9 "Lançar à mão e desfazer, como construído na 13.0" |
| 2. O "carregando" da folha de lançar é o **salvar** ("Salvando…") | A folha não lê nada do servidor: as questões vêm da aplicação já na tela. Não há leitura para esperar | `techspec.md` §9 (mesmo parágrafo) e `cenarios.md` §5 |
| 3. Nenhuma linha começa marcada, e salvar com linha sem marca diz **"Marque uma opção em cada questão."** (e "falta marcar" na linha) | A comparação de marcas da API é por conjunto de posições: uma marca "em branco" sem escolha seria uma resposta inventada. "Em branco" é uma opção, e a tela exige uma escolha em cada linha | `cenarios.md` §5 "Lançar à mão" e `docs/interface.md` 1.9 |
| 4. O e2e de 1366 × 768 mede a página com a folha aberta (`paginaNaoRola`) e o miolo da folha rolando por dentro, e não `soOPainelDaAbaRola` | O `soOPainelDaAbaRola` mede o `tabpanel` da aba, que fica parado atrás da folha | `techspec.md` §9 (mesmo parágrafo) |
| 5. Arquivos que o plano não listava: `lancamento-no-papel.ts` (o hook), `painel-no-papel.ts` (os textos) e `e2e/support/atividade-db.ts` (`questoes` na prova e `lerFolhaDe`) | O hook não cabia no limite de linhas do componente; os textos da 12.0 já moravam em `painel-no-papel.ts`; o e2e precisa de uma leitura pela API para ter o que trocar e de uma prova com 20 questões | `techspec.md`: nada a mudar (a divergência é só sobre os arquivos desta tarefa) |
| 6. A frase da pergunta diz "(lida)" ou "(lançada à mão)" pela **situação da lista relida**, e fica sem o parêntese quando a lista não a diz | O corpo do `409` não é aberto (divergência 1); a frase nunca afirma o que não sabe | `techspec.md` §9 e `docs/interface.md` 1.9 |

## Mutações

Cada bloco tira **um termo** da condição (a ferramenta conta assim) e o teste citado tem de cair. Os testes de tela da folha e do desfazer são de
`LancarAMao.test.tsx`; os da lista e do painel já existentes (12.0), de `PainelNoPapel.test.tsx`.

**Termos sem bloco, com o motivo.** Em `lancamento-no-papel.ts:17`, `erro instanceof ApiError` não tem mutante que um teste alcance: `authedRequest` só lança `ApiError`, ou o `TypeError` de rede, e tirar o termo faz a linha ler
`erro.codigo` de algo que não tem, o que dá `undefined` e o mesmo `false`. É a defesa de um erro que não é da API, e o termo que decide, `erro.codigo === ErrorCode.LEITURA_DIFERENTE`, tem bloco abaixo.

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o erro de salvar diz "Não foi possível salvar. Tente de novo em instantes." na folha, que fica aberta com as marcas, e o salvar seguinte o tira
-  return erro instanceof ApiError && erro.codigo === ErrorCode.LEITURA_DIFERENTE
+  return erro instanceof ApiError
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › reabrir o mesmo aluno mostra o que o painel gravou, e o desfazer o esquece
 onSuccess: async (_vazio, { pedido: deste, alunoId, marcas }) => {
-lembrar(alunoId, marcas)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o salvar atrasado que dá certo, com a folha fechada, relê a lista e não reabre nada
 await cliente.invalidateQueries({ queryKey: chaveDasFolhas })
-if (isAtual(deste)) aoConcluir()
+aoConcluir()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o salvar atrasado: com a folha fechada, a resposta que chega não a reabre, nem abre a pergunta
-if (!isAtual(deste) || !isOutrasMarcas(erro)) return
+if (!isOutrasMarcas(erro)) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o erro de salvar diz "Não foi possível salvar. Tente de novo em instantes." na folha, que fica aberta com as marcas, e o salvar seguinte o tira
-if (!isAtual(deste) || !isOutrasMarcas(erro)) return
+if (!isAtual(deste)) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › a lista relida que já não o tem lido diz a frase sem o que está entre parênteses
 // A situação que a pergunta diz ("lida", "lançada à mão") vem da lista: relida agora, ela já traz a de quem gravou por cima.
-void cliente.invalidateQueries({ queryKey: chaveDasFolhas })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o erro de salvar diz "Não foi possível salvar. Tente de novo em instantes." na folha, que fica aberta com as marcas, e o salvar seguinte o tira
 aoPerguntar(marcas)
 },
 onSettled: (_vazio, _erro, { pedido: deste }) => {
-soltar(deste)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o erro de desfazer diz "Não foi possível salvar. Tente de novo em instantes." no diálogo, que fica aberto, e confirmar de novo funciona
 if (isAtual(deste)) aoConcluir()
 },
 onSettled: (_vazio, _erro, { pedido: deste }) => {
-soltar(deste)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › reabrir o mesmo aluno mostra o que o painel gravou, e o desfazer o esquece
-esquecer(alunoId)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › reabrir o mesmo aluno mostra o que o painel gravou, e o desfazer o esquece
 const depois = new Map(antes)
-depois.delete(alunoId)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o DELETE atrasado, com a confirmação já fechada: relê a lista e não fecha a confirmação de outro aluno aberta nesse meio tempo
 await cliente.invalidateQueries({ queryKey: folhasQueryOptions(aplicadaId).queryKey })
-if (isAtual(deste)) aoConcluir()
+aoConcluir()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › vai à reserva do painel
-if (linha?.isConnected === true) linha.focus()
+if (linha !== undefined) linha.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › vai à reserva do painel
 if (linha?.isConnected === true) linha.focus()
-else reserva()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o salvar atrasado: com a folha fechada, a resposta que chega não a reabre, nem abre a pergunta
 function recomecar(): void {
-pedido.current += 1
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › abrir para outro aluno depois de uma falha: as marcas e o erro do anterior saem
 pedido.current += 1
-lancar.reset()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › reabrir a confirmação depois de um erro de desfazer: o erro saiu
 lancar.reset()
-desfazer.reset()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › "Cancelar" na pergunta não manda o segundo pedido e deixa a folha aberta, com as marcas
 desfazer.reset()
-definirTrocando(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o clique duplo em "Salvar" manda um pedido só
 function save(aluno: AlunoDoLancamento, marcas: readonly MarcaGravada[], substituir: boolean): void {
-if (trava.current.has(pedido.current)) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o clique duplo em "Salvar" manda um pedido só
 if (trava.current.has(pedido.current)) return
-trava.current.add(pedido.current)
 lancar.mutate({ pedido: pedido.current, alunoId: aluno.alunoId, marcas, substituir })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o clique duplo em confirmar manda um DELETE só
 function confirmarDesfazer(aluno: AlunoDoLancamento): void {
-if (trava.current.has(pedido.current)) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o clique duplo em confirmar manda um DELETE só
 if (trava.current.has(pedido.current)) return
-trava.current.add(pedido.current)
 desfazer.mutate({ pedido: pedido.current, alunoId: aluno.alunoId })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › carregando: com o pedido no ar, "Salvando…", o botão e as opções desligados, e nenhum erro
-falhaDaFolha: pedidoQueFalhou?.substituir === false && !isOutrasMarcas(lancar.error),
+falhaDaFolha: !isOutrasMarcas(lancar.error),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › e só ao confirmar sai o segundo pedido, com as mesmas marcas e `substituir`
-falhaDaFolha: pedidoQueFalhou?.substituir === false && !isOutrasMarcas(lancar.error),
+falhaDaFolha: pedidoQueFalhou?.substituir === false,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o erro do "Trocar pelas minhas" fica na pergunta, e a folha não repete o aviso
-falhaDaFolha: pedidoQueFalhou?.substituir === false && !isOutrasMarcas(lancar.error),
+falhaDaFolha: pedidoQueFalhou !== undefined && !isOutrasMarcas(lancar.error),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › e só ao confirmar sai o segundo pedido, com as mesmas marcas e `substituir`
-falhaDaTroca: pedidoQueFalhou?.substituir === true,
+falhaDaTroca: pedidoQueFalhou !== undefined,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/lancamento-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › carregando: com o pedido no ar, "Salvando…", o botão e as opções desligados, e nenhum erro
-const pedidoQueFalhou = lancar.isError ? lancar.variables : undefined
+const pedidoQueFalhou = lancar.variables
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › e só quem tem folha tem "Lançar à mão"; encerrada, nenhum dos dois
-const comRespostas = aluno.situacao === 'lida' || aluno.situacao === 'manual'
+const comRespostas = aluno.situacao === 'lida'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › e só quem tem folha tem "Lançar à mão"; encerrada, nenhum dos dois
-const comRespostas = aluno.situacao === 'lida' || aluno.situacao === 'manual'
+const comRespostas = aluno.situacao === 'manual'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › e só quem tem folha tem "Lançar à mão"; encerrada, nenhum dos dois
-const desfazer = comRespostas ? (
+const desfazer = true ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › encerrada a prova, o cartão não oferece lançar à mão nem desfazer
 const aluno = lancamento.lancando
-if (aluno === undefined) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › encerrada a prova, o cartão não oferece lançar à mão nem desfazer
 const aluno = lancamento.desfazendo
-if (aluno === undefined) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › com o "Trocar pelas minhas" no ar, a pergunta diz "Trocando…" e a folha por trás continua com "Salvar"
-salvando={lancamento.lancar.isPending && lancamento.trocando === undefined}
+salvando={lancamento.lancar.isPending}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › carregando: com o pedido no ar, "Salvando…", o botão e as opções desligados, e nenhum erro
-salvando={lancamento.lancar.isPending && lancamento.trocando === undefined}
+salvando={lancamento.trocando === undefined}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › reabrir o mesmo aluno mostra o que o painel gravou, e o desfazer o esquece
-gravadas={lancamento.gravadas.get(aluno.alunoId) ?? []}
+gravadas={[]}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o PUT leva a posição do caderno de cada linha e as letras escolhidas, sem `substituir`; o `204` fecha a folha e relê a lista
-aoSalvar={(marcas) => lancamento.save(aluno, marcas, false)}
+aoSalvar={(marcas) => lancamento.save(aluno, marcas, true)}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › e só ao confirmar sai o segundo pedido, com as mesmas marcas e `substituir`
-aoConfirmar={() => lancamento.save(aluno, marcasDaTroca, true)}
+aoConfirmar={() => lancamento.save(aluno, marcasDaTroca, false)}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › com o "Trocar pelas minhas" no ar, a pergunta diz "Trocando…" e a folha por trás continua com "Salvar"
-confirmando={lancamento.lancar.isPending}
+confirmando={false}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › um `409` também ao trocar não abre outra pergunta: a pergunta diz "Não foi possível salvar. Tente de novo em instantes."
-{...(lancamento.falhaDaTroca ? { falha: TEXTO_DO_ERRO_AO_SALVAR } : {})}
+{...({})}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o erro de desfazer diz "Não foi possível salvar. Tente de novo em instantes." no diálogo, que fica aberto, e confirmar de novo funciona
-{...(lancamento.desfazer.isError ? { falha: TEXTO_DO_ERRO_AO_SALVAR } : {})}
+{...({})}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o clique duplo em confirmar manda um DELETE só
-confirmando={lancamento.desfazer.isPending}
+confirmando={false}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › a lista relida que já não o tem lido diz a frase sem o que está entre parênteses
-const situacao = dados?.alunos.find((folha) => folha.alunoId === aluno.alunoId)?.situacao
+const situacao = undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › e só ao confirmar sai o segundo pedido, com as mesmas marcas e `substituir`
-marcasDaTroca === undefined ? null : (
+false ? null : (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › carregando: com o pedido no ar, "Salvando…", o botão e as opções desligados, e nenhum erro
-<Button type="submit" form={formulario} disabled={salvando}>
+<Button type="submit" form={formulario}>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › carregando: com o pedido no ar, "Salvando…", o botão e as opções desligados, e nenhum erro
-<fieldset disabled={salvando} className="flex min-w-0 flex-col gap-3">
+<fieldset className="flex min-w-0 flex-col gap-3">
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › carregando: com o pedido no ar, "Salvando…", o botão e as opções desligados, e nenhum erro
-{salvando ? 'Salvando…' : 'Salvar'}
+{'Salvar'}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › carregando: com o pedido no ar, "Salvando…", o botão e as opções desligados, e nenhum erro
-{salvando ? 'Salvando as respostas…' : ''}
+{''}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › salvar com uma questão sem marca não manda pedido: diz "Marque uma opção em cada questão.", aponta a questão e leva o foco a ela
-{faltou && <Alerta texto={TEXTO_DE_MARCAR_CADA_QUESTAO} />}
+{<Alerta texto={TEXTO_DE_MARCAR_CADA_QUESTAO} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › salvar com uma questão sem marca não manda pedido: diz "Marque uma opção em cada questão.", aponta a questão e leva o foco a ela
-{faltou && <Alerta texto={TEXTO_DE_MARCAR_CADA_QUESTAO} />}
+{faltou}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › carregando: com o pedido no ar, "Salvando…", o botão e as opções desligados, e nenhum erro
-{falhou && <Alerta texto={TEXTO_DO_ERRO_AO_SALVAR} />}
+{<Alerta texto={TEXTO_DO_ERRO_AO_SALVAR} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o erro de salvar diz "Não foi possível salvar. Tente de novo em instantes." na folha, que fica aberta com as marcas, e o salvar seguinte o tira
-{falhou && <Alerta texto={TEXTO_DO_ERRO_AO_SALVAR} />}
+{falhou}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › reabrir o mesmo aluno mostra o que o painel gravou, e o desfazer o esquece
-const [escolhas, definirEscolhas] = useState<ReadonlyMap<number, MarcaDaFolha>>(() => new Map(gravadas.map(({ posicao, marca }) => [posicao, marca])))
+const [escolhas, definirEscolhas] = useState<ReadonlyMap<number, MarcaDaFolha>>(() => new Map())
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › nenhuma marcada, e o nome do aluno clicado
-checked={escolhida === marca}
+checked={marca === 'A'}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › salvar com uma questão sem marca não manda pedido: diz "Marque uma opção em cada questão.", aponta a questão e leva o foco a ela
-faltaMarcar={faltou && !escolhas.has(posicao)}
+faltaMarcar={!escolhas.has(posicao)}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › salvar com uma questão sem marca não manda pedido: diz "Marque uma opção em cada questão.", aponta a questão e leva o foco a ela
-faltaMarcar={faltou && !escolhas.has(posicao)}
+faltaMarcar={faltou}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › salvar com uma questão sem marca não manda pedido: diz "Marque uma opção em cada questão.", aponta a questão e leva o foco a ela
 function escolher(posicao: number, marca: MarcaDaFolha): void {
-definirFaltou(false)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › salvar com uma questão sem marca não manda pedido: diz "Marque uma opção em cada questão.", aponta a questão e leva o foco a ela
-if (alvo instanceof HTMLElement) alvo.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › salvar com uma questão sem marca não manda pedido: diz "Marque uma opção em cada questão.", aponta a questão e leva o foco a ela
-{...(indice === 0 ? { id: idDaPrimeira } : {})}
+{...(indice === 1 ? { id: idDaPrimeira } : {})}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › salvar com uma questão sem marca não manda pedido: diz "Marque uma opção em cada questão.", aponta a questão e leva o foco a ela
-if (marca === undefined) {
+if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › salvar com uma questão sem marca não manda pedido: diz "Marque uma opção em cada questão.", aponta a questão e leva o foco a ela
-<legend className="px-1 font-medium">{faltaMarcar ? `${rotulo} · falta marcar` : rotulo}</legend>
+<legend className="px-1 font-medium">{rotulo}</legend>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › nenhuma marcada, e o nome do aluno clicado
-return Array.from({ length: questoes }, (_, indice) => indice + 1)
+return Array.from({ length: questoes + 1 }, (_, indice) => indice + 1)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › e só ao confirmar sai o segundo pedido, com as mesmas marcas e `substituir`
-const como = situacao === 'lida' ? ' (lida)' : situacao === 'manual' ? ' (lançada à mão)' : ''
+const como = false ? ' (lida)' : situacao === 'manual' ? ' (lançada à mão)' : ''
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › a lista relida que já não o tem lido diz a frase sem o que está entre parênteses
-const como = situacao === 'lida' ? ' (lida)' : situacao === 'manual' ? ' (lançada à mão)' : ''
+const como = situacao === 'lida' ? ' (lida)' : false ? ' (lançada à mão)' : ''
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › a lista relida que já não o tem lido diz a frase sem o que está entre parênteses
-const como = situacao === 'lida' ? ' (lida)' : situacao === 'manual' ? ' (lançada à mão)' : ''
+const como = situacao === 'lida' ? ' (lida)' : ' (lançada à mão)'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/api.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › o PUT leva a posição do caderno de cada linha e as letras escolhidas, sem `substituir`; o `204` fecha a folha e relê a lista
-return authedRequest(`${doPapel(atividadeAplicadaId)}/alunos/${encodeURIComponent(alunoId)}/respostas`, EMPTY_BODY, { metodo: 'PUT', corpo })
+return authedRequest(`${doPapel(atividadeAplicadaId)}/alunos/${encodeURIComponent(alunoId)}/resposta`, EMPTY_BODY, { metodo: 'PUT', corpo })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/api.ts
teste: apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx › confirma antes: nenhum DELETE sai até confirmar, o efeito diz "As respostas de <nome> saem. A folha pode ser lida de novo.", e ao confirmar a lista é relida
-return authedRequest(`${doPapel(atividadeAplicadaId)}/alunos/${encodeURIComponent(alunoId)}/respostas`, EMPTY_BODY, { metodo: 'DELETE' })
+return authedRequest(`${doPapel(atividadeAplicadaId)}/alunos/${encodeURIComponent(alunoId)}/resposta`, EMPTY_BODY, { metodo: 'DELETE' })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › a turma sem alunos diz isso
-{dados.alunos.length > 0 && <ListaDeFolhas alunos={dados.alunos} aberta={aplicada.estado === 'aberta'} impressao={impressao} lancamento={lancamento} />}
+{<ListaDeFolhas alunos={dados.alunos} aberta={aplicada.estado === 'aberta'} impressao={impressao} lancamento={lancamento} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › a situação de cada aluno é texto
-{dados.alunos.length > 0 && <ListaDeFolhas alunos={dados.alunos} aberta={aplicada.estado === 'aberta'} impressao={impressao} lancamento={lancamento} />}
+{dados.alunos.length > 0}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › a situação de cada aluno é texto
-{dados !== undefined && <DadosDoPapel aplicada={aplicada} dados={dados} impressao={impressao} lancamento={lancamento} />}
+{dados !== undefined}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › carregando, o painel diz que lê
-{dados !== undefined && <DadosDoPapel aplicada={aplicada} dados={dados} impressao={impressao} lancamento={lancamento} />}
+{<DadosDoPapel aplicada={aplicada} dados={dados} impressao={impressao} lancamento={lancamento} />}
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| frontend-reviewer (1ª) | Erro de salvar fora da vista: com 20 questões a 360 px o alerta fica no fim do miolo que rola, e o "Salvar" no rodapé fixo; levar o alerta ao rodapé ou rolá-lo para a vista | `TODO.md`: muda o desenho da folha, e o revisor aprovou; o leitor de tela a lê na hora |
| frontend-reviewer (1ª) | "1 lidas · 3 faltam": concordância em `textoDasContagens`, `painel-no-papel.ts:52` (12.0) | `TODO.md`: muda o texto e os testes da 12.0, fora do que esta tarefa prova |
| frontend-reviewer (1ª) | Botões compactos da linha ("Lançar à mão", "Desfazer leitura", "Reimprimir") com 36 px; 44 px no celular | `TODO.md`: decisão de desenho do cartão (12.0); o piso de 24 px está medido e passa |
| frontend-reviewer (1ª), privacy-guardian (1ª), test-engineer (1ª), revisor-geral (1ª), conformidade-reviewer (1ª) | O Esc fecha o painel de baixo junto com a folha (`Sheet`/`Dialog` compartilhados) | Já registrado no `TODO.md`, com o Arquiteto como dono |
| conformidade-reviewer (1ª) | Texto "Os alunos estão respondendo… e o Assistente corrige", de `AtividadesDaTurma.tsx:56`, não é verdade na prova no papel (correção do lote sem IA, D83) | Tarefa 17.0 ("Encerrar e corrigir"): o arquivo não está no diff desta tarefa |
| tenancy-guardian (1ª) | O mapa `gravadas` guardar as marcas só por `alunoId`; pôr o `usuarioId` na chave ou limpar quando a pessoa muda | `TODO.md`: muda o hook; hoje é provado pelo e2e da segunda pessoa |
| tenancy-guardian (1ª) | Não criar mensagem própria para o `404` | Registro, sem ação: o código já cumpre (regra 10, item 6) |
| infra-guardian (1ª) | Fechar a folha e o diálogo ao receber o `204`, relendo a lista por trás | `TODO.md`: muda o comportamento (hoje espera a releitura) |
| infra-guardian (1ª) | Medir a lista das folhas com uma turma de 45 alunos no cenário de carga | Registro: entra quando o painel entrar no cenário de carga |
| revisor-geral (1ª) | `trocando` só é limpo na próxima abertura (`recomecar`); limpar no `aoConcluir` | `TODO.md`: não tem efeito na tela hoje; muda o hook |
| revisor-geral (1ª) | Cancelar a pergunta com a troca no ar deixa a folha aberta, com o servidor já gravado | `TODO.md`, para o Arquiteto: dizer se é esperado (uma linha na techspec) ou defeito é decisão de desenho, não minha |
| revisor-geral (1ª) | Nomes de teste cortados nos blocos de "Mutações": confirmar que a ferramenta casa nome parcial | Recusada: a ferramenta de mutações já foi provada pelo portão (`node tools/processo/mutacoes.ts --faltando`, e o `test-engineer` a rodou); se não casasse, o portão reprovaria |
| test-engineer (1ª) | O e2e da segunda pessoa usa outra escola, turma e aplicação; um caso com outra pessoa na mesma aplicação provaria o "esquece ao sair" | `TODO.md`: exige montar uma segunda sessão na mesma escola, mais que poucas linhas |
| test-engineer (2ª), infra-guardian (2ª) | O prazo de 4 s do e2e do salvar atrasado (`PRAZO_DA_RELEITURA_MS`, `professor-lancar-a-mao.spec.ts:261`) é justo e fraco: pode ficar instável com a máquina cheia, e a atualização automática de 15 s pode cair na janela por acaso; parar o relógio com `page.clock` ou esperar a resposta do PUT antes do GET (infra: subir para 6 a 8 s se a esteira oscilar) | `TODO.md`: só vale mexer se a esteira oscilar; a releitura já está provada na unidade (`lancamento-no-papel.ts`, bloco de mutação) |
| test-engineer (2ª) | Os três casos novos (mesmo nome, `404`, clique duplo em "Trocar pelas minhas") não estão na tabela de testes nem nas autoconferências 10 e 11 da tarefa | Validador, que confere a tabela contra o código no fim da spec; os testes existem e passam (28 de 28) |
| test-engineer (2ª) | O "não reabre" do e2e do salvar atrasado não pode falhar ali, porque nada no e2e reabre a folha | Registro, sem ação: a prova está na unidade (`o salvar atrasado: com a folha fechada, a resposta que chega não a reabre, nem abre a pergunta`) |
| conformidade-reviewer (2ª) | O texto "o Assistente corrige" de `AtividadesDaTurma.tsx:56` não é verdade na prova no papel (D83) | Tarefa 17.0, como na 1ª rodada; lembrete de que precisa pousar lá |
| frontend-reviewer (2ª), tenancy-guardian (2ª), infra-guardian (2ª), revisor-geral (2ª) | O erro de salvar fora da vista, a concordância "1 lidas", os botões de 36 px, o mapa `gravadas` por `alunoId`, fechar no `204` e o segundo e2e de pessoa | Já em `TODO.md` desde a ordem da 1ª rodada |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 04:30:20 | 2026-11-30 04:31:02 | `frontend-reviewer` | 1 | APROVADO | a72b335db0aa160b6 |
| 2026-11-30 04:30:06 | 2026-11-30 04:31:06 | `privacy-guardian` | 1 | APROVADO | a97ef8d4121d94b6b |
| 2026-11-30 04:30:40 | 2026-11-30 04:31:14 | `tenancy-guardian` | 1 | APROVADO | ac5f943a6048d0988 |
| 2026-11-30 04:30:13 | 2026-11-30 04:31:14 | `conformidade-reviewer` | 1 | APROVADO | a222de265d8b1e74c |
| 2026-11-30 04:30:47 | 2026-11-30 04:31:28 | `infra-guardian` | 1 | APROVADO | a61d41c36a85b2345 |
| 2026-11-30 04:30:33 | 2026-11-30 04:32:08 | `revisor-geral` | 1 | APROVADO | ac8ba6e400aaa91dd |
| 2026-11-30 04:30:27 | 2026-11-30 04:32:52 | `test-engineer` | 1 | APROVADO | a3b55ad38322624de |
| 2026-11-30 04:54:32 | 2026-11-30 04:54:47 | `frontend-reviewer` | 2 | APROVADO | a2a6b0ae635af7a0d |
| 2026-11-30 04:54:37 | 2026-11-30 04:54:55 | `infra-guardian` | 2 | APROVADO | a8e618825ec59fc07 |
| 2026-11-30 04:54:29 | 2026-11-30 04:54:59 | `privacy-guardian` | 2 | APROVADO | a43ee31fc80dbf570 |
| 2026-11-30 04:54:36 | 2026-11-30 04:55:00 | `tenancy-guardian` | 2 | APROVADO | a7cd50ea222834620 |
| 2026-11-30 04:54:34 | 2026-11-30 04:55:04 | `revisor-geral` | 2 | APROVADO | a548701842b22c10d |
| 2026-11-30 04:54:30 | 2026-11-30 04:55:06 | `conformidade-reviewer` | 2 | APROVADO | a3b45cc526095effb |
| 2026-11-30 04:54:33 | 2026-11-30 04:55:42 | `test-engineer` | 2 | APROVADO | af63efda20ef5296e |
