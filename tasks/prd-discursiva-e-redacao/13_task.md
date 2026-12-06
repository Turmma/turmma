# Tarefa 13.0 — Tela Corrigir: questão por questão, às cegas

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 7.0, 12.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** grande

## Objetivo

A partir de Aprovar, a professora corrige uma questão discursiva por vez: abre na primeira resposta pendente, lê "Resposta 7"
(sem nome, na cega) e o texto, marca um nível por critério, escreve a devolutiva e vai à próxima, numa tela de trabalho que cabe
a 1366 × 768 sem a página rolar.

## Contexto necessário

- `techspec.md` §4 (as duas rotas do professor: `ordem`, `revelada`, `aluno`), §5.5, §9 (a linha "Corrigir" e o primeiro
  parágrafo)
- `prd.md` RF12, RF13, RF14
- `techspec.md` §4, o parágrafo "A questão que a tela Corrigir mostra" (divergência da 13.0, 06/12): a 13.0 acrescenta `questao` a `respostasDiscursivasResponseSchema` (`packages/shared/src/atividade/discursiva.ts`) e ao `read` de `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts` (o `discursivaDoNumero` já a acha), e acerta quem monta a resposta: `packages/shared/src/assistente/discursiva.test.ts:269` e `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts`, com o caso novo do `cenarios.md` §1 (RF12, `questao`)
- `cenarios.md` §1 (RF12 "Com 3 corrigidas, a tela abre na 4ª"), §6 (Corrigir e a medida da tela de trabalho)
- `revisao-spec.md`, rodada 1 (frontend: estados e textos de erro; alvos de toque e anúncios) e rodada 2 (44 px; D87)
- `.claude/rules/50`, `20` (item 4: a tela não guarda o nome na cega), `70` (2a)
- `docs/interface.md`, a seção "Discursiva e redação" (da 11.0) e §1.4 (Aprovar nota)
- Código: `apps/web/src/areas/professor/atividades/Aprovar.tsx` (de onde se chega; a casca da tela de trabalho e o "Tentar de
  novo"); `apps/web/src/paths.ts` (`PROFESSOR_ROUTES.aprovar`, o modelo da rota nova)

## Subtarefas

- [x] 13.1 — Rota nova (`PROFESSOR_ROUTES`, por exemplo `/corrigir/:atividadeAplicadaId/:numero`) e o acesso a partir de Aprovar,
  por questão
- [x] 13.2 — A tela: "Resposta 7", "7 de 32", em branco ("sem resposta", sem rubrica para marcar), a rubrica com rádios num
  `fieldset` por critério, a devolutiva com contador, "Salvar e ir para a próxima" preso embaixo (44 px); abre na primeira
  pendente; devolutiva vazia com nível avisa, sem travar; revelado, com o nome
- [x] 13.3 — A 1366 × 768 a página não rola, o texto e a rubrica rolam por dentro; a 360 px, só rolagem vertical
- [x] 13.4 — Estados: carregando, vazio ("Nenhuma resposta nesta questão"), erro ("pode ter gravado", com o texto mantido), com
  dado; a troca de escola (D87) sai da tela
- [x] 13.5 — `docs/interface.md`, "Discursiva e redação": a Parte A de Corrigir
- [x] 13.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/paths.ts` | alterado |
| `apps/web/src/areas/professor/routes.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/Corrigir.tsx` | novo |
| `apps/web/src/areas/professor/atividades/corrigir.ts` | novo |
| `apps/web/src/areas/professor/atividades/Corrigir.test.tsx` | novo |
| `apps/web/src/areas/professor/atividades/corrigir.test.ts` | novo |
| `apps/web/src/areas/professor/atividades/api/discursivas.ts` | novo |
| `apps/web/src/areas/professor/atividades/Aprovar.tsx` | alterado |
| `e2e/professor-corrigir.spec.ts` | novo |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| 3 corrigidas | unidade de tela | abre na 4ª | abrir sempre na 1ª deixa vermelho `Corrigir.test.tsx › abre na 4ª quando 3 estão corrigidas…`; `corrigir.test.ts › a primeira que espera correção; com três corrigidas, a quarta` |
| devolutiva vazia com nível | unidade de tela | o aviso, e salva | `Corrigir.test.tsx › devolutiva vazia com os níveis marcados avisa, e salva sem travar…` |
| em branco | unidade de tela | sem rádios, devolutiva aceita | `Corrigir.test.tsx › em branco: "Sem resposta", nenhum rádio…` |
| cega | unidade de tela | "Resposta 7", nenhum nome na árvore | revelada traz o nome `Corrigir.test.tsx › cega: "Resposta 7", e nenhum nome…`; e2e `às cegas: nenhum nome nem id…` |
| "Salvar e ir para a próxima" | unidade de tela | salva e mostra a seguinte; o foco vai ao começo dela | `Corrigir.test.tsx › "Salvar e ir para a próxima" grava a resposta aberta…`; e2e `salvar e ir para a próxima…` |
| erro ao salvar | unidade de tela | "pode ter gravado", o texto da devolutiva fica | `Corrigir.test.tsx › erro ao salvar: diz que pode ter gravado…` |
| erro preso à resposta que falhou | unidade de tela | na outra resposta o alerta não aparece; ao voltar, o alerta e o rascunho estão lá | tirar a `ref` do `erroDaResposta` deixa vermelho `Corrigir.test.tsx › o erro do salvar é da resposta que falhou…` |
| dois cliques seguidos em "Salvar e ir para a próxima" | unidade de tela | um `PUT` só | `Corrigir.test.tsx › dois cliques seguidos em "Salvar e ir para a próxima" mandam um pedido só` |
| releitura com o salvar no ar | unidade de tela | a correção entra sobre a lista de agora e não desfaz a que já estava lá | `Corrigir.test.tsx › a lista relida com o salvar no ar não desfaz a correção…` |
| estados: carregando, vazio ("Nenhuma resposta nesta questão"), erro, com dado | e2e | o vazio só com a leitura terminada e sem erro | e2e `carregando, erro, o vazio só com a leitura terminada e, com dado, a primeira que espera…` |
| redação de 5.000 e rubrica 5 × 6, 1366 × 768 | e2e | `scrollHeight <= innerHeight`, o botão visível | tirar o `overflow` do miolo deixa vermelho e2e `a redação de 5.000 caracteres com a rubrica 5 × 6 cabe…` (projeto `chromebook`) |
| a mesma, 360 px (`celular`) | e2e | `scrollWidth <= 360` | o mesmo e2e (projeto `celular`) |
| 44 px no botão e nos rádios | e2e | | e2e `os alvos de toque têm 44 px…` |
| recomeço, um caso cada: (1) outra professora na mesma aba; (2) o mesmo endereço da questão colado de novo; (3) o salvar atrasado (`page.route`) depois de ir à próxima; (4) a lista relida com a resposta aberta | e2e | a resposta anterior não volta; o foco não fica no que sumiu | e2e `recomeço (1)`, `(2)`, `(3)` e `(4)`; unidade `Corrigir.test.tsx › a lista relida sem a resposta aberta…` e `o salvar que volta depois de a professora sair da tela…` |
| a troca de escola (D87) | e2e | sai da tela | e2e `a troca de escola (D87) tira a tela da correção…`; unidade `o salvar que volta depois de a escola trocar…` |
| vocabulário de nota | e2e | ausente | e2e (`not.toContainText(VOCABULARIO_DE_NOTA)` nos casos de estados e de tamanho); unidade `Corrigir: nada de nota` |

## Como testar

- Tela de trabalho: `e2e/professor-aprovar.spec.ts › carregando, erro e a correção que não existe…` (27) e a medida de
  `soOPainelDaAbaRola` (`e2e/support/professor/scenario.ts:112`); `paginaNaoRola` (`e2e/support/coordenacao.ts`).
- Estados e erro: `apps/web/src/areas/professor/atividades/Aprovar.test.tsx › erro 500: depois da nova tentativa automática…`
  (161).
- Peças: `e2e/support/professor/aprovar.ts` (`abrirODestaque`), `e2e/support/atividade-db.ts` (`criarAtividadeNoBanco`,
  `encerrarNoBanco`), `ProfessoraApiClient`.
- Comando: `npx vitest run apps/web/src/areas/professor/atividades/Corrigir.test.tsx`;
  `node tools/ci/e2e.ts --manter-ambiente e2e/professor-corrigir.spec.ts`.
- **Telas** (`professora`): Corrigir, a partir de `/aprovar/:atividadeAplicadaId` → "Corrigir" na questão 4; estados cega, em
  branco, revelada, vazio e erro. Mockup: nenhum.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

1. **Mutação de cada cláusula.** A seção "Mutações" tem um bloco por cláusula de regra do diff: a resposta em que a tela abre (a primeira que espera, a em branco que não espera), o nível 0 que conta, o teto da devolutiva por pontos de código, quando há o que salvar, o pedido da em branco, cada termo do aviso da devolutiva vazia, a falha que não diz se gravou, a resposta que sai da lista, o foco, o salvar que chega depois de a professora sair e depois de a escola trocar (um bloco por guarda), a cega e a revelação do nome, o 404 como "não disponível", e na API e no contrato a `questao` (gênero, texto motivador, número que não é discursiva, pisos). As que não têm bloco estão na linha-resumo `--faltando` e no motivo dela.
2. **O texto novo já aparece na tela?** `grep -rln` em `e2e/` por "Resposta do aluno", "Texto da resposta", "Devolutiva para o aluno", "Salvar e ir para a próxima", "Deixar para depois", "Nenhuma resposta nesta questão", "Questões discursivas" e "Voltar para a correção": só o spec novo e o `Aprovar.test.tsx`. "Corrigir" sozinho aparece em outros e2e (`Corrigir nome`, `Corrigir de novo`, `Corrigir o e-mail`, `Corrigir o gabarito`) com `exact` ou outro nome acessível, e a seção nova usa `aria-label="Corrigir a questão N"`, que nenhum deles casa. Nenhum texto saiu da tela: `Aprovar.tsx` só ganhou a seção.
3. **"O que distingue" no teste.** A 4ª e não a 1ª (3 corrigidas); a cega contra a revelada (o nome só com todas corrigidas, por lote); o nível 0 contra "nada marcado"; 1.500 e 1.501, 3.000 e 3.001, e o emoji que conta 1; a em branco sem níveis contra a escrita; o salvar que volta com a tela montada contra o que volta depois de sair; a resposta que sai da lista contra a que continua; a questão 5 e não a 4 na `questao`.
4. **Alguma checagem anterior responde antes?** Os casos esperam a resposta (`findByRole`, `waitFor`, o `PUT` contado na rede falsa) antes de qualquer ausência: o nome não aparece só depois de o título da resposta aparecer; o `PUT` atrasado é segurado por uma promessa e liberado depois de a tela sair; o e2e usa `gate`.
5. **A asserção olha o resultado?** O que a professora vê (título, posição, texto, aviso, foco), o corpo do `PUT` (`niveis`, `devolutiva`) e a rota que o `wouter` registra; nenhuma sobre nome de função. O e2e confere `scrollHeight`, `scrollWidth` e a altura de cada alvo.
6. **Guarda nova.** Nenhuma regra de lint, teste estrutural nem trava de pasta nasce nesta tarefa.
7. **Comentário que afirma o que o código não faz.** Revi o cabeçalho de `Corrigir.tsx`, o de `corrigir.ts` e o de `api/discursivas.ts`; `docs/interface.md` (§1.10, Parte B) diz o que a tela faz, com o caso que o prova (tabela acima). A Tech Spec §4 e o `cenarios.md` §1 dizem a `questao`.
8. **Divergência.** Uma só, a `questao` no `GET …/respostas` (abaixo), decidida pelo Arquiteto, com `techspec.md` §4 e `cenarios.md` §1 já alterados. O `prd.md` não diz o contrário (RF12 pede enunciado e rubrica ao lado da resposta).
9. **Qual peça já existe.** `Page`, `StickyFooter`, `Button`, `EmptyState`, `ErrorState` e `LoadingState`, `countCaracteres` e `MAXIMO_DA_DEVOLUTIVA`, `isSalvamentoIncerto`, `formatNumber` e `formatQuantity`, `aoTrocarDeSessao`, o `AssistenteApiMock` (ganhou as duas rotas, em vez de uma à parte no spec) e `paginaNaoRola`.
10. **Operação em paralelo e ordem forçada.** O um-por-vez do salvar (o botão desligado e o `salvandoAgora`), o salvar que responde depois de a tela sair ou de a escola trocar (`ativa` e `geracao`), a lista relida com a resposta aberta (e2e 4) e o salvar atrasado (e2e 3), os dois com a resposta segurada.
11. **Isolamento entre escolas.** Não se aplica: a tela não cria tabela, repository nem endpoint novo; a `questao` sai do `conteudo` da aplicação que o `read` já lê com o escopo da escola (a rota é da 7.0, com o isolamento dela). O que isola aqui é o cache (`gcTime: 0`), esvaziado na troca de escola, com caso de e2e (outra professora na mesma aba e a troca de escola).
12. **"O que verificar" dos guardiões.** `privacy-guardian`: na cega nenhum nome nem id de aluno na árvore, no cache nem no console, e o rascunho só em memória do componente, nunca em `localStorage`, `sessionStorage` ou URL; `questao` sem dado de aluno. `conformidade-reviewer`: nenhum campo vem preenchido, a tela não fala em nota e não leva selo de IA, a devolutiva vazia avisa e não trava, o aprovado só é lido. `frontend-reviewer`: os quatro estados, 1366 × 768 sem rolar a página, 360 px sem rolar de lado, alvos de 44 px, `fieldset` por critério, foco no título ao trocar de resposta, erro que diz o que fazer.
13. **Medida que sustenta um número.** Nenhuma medida de desempenho nasce aqui. A altura do contêiner (`100dvh − 13rem`) foi calibrada contra o e2e a 1366 × 768, que media 20 px de sobra com 11 rem: a sobra da casca (título, `pt-5` e `pb-8` do `main`, âncora do sino) é o que os 13 rem descontam; os tetos da devolutiva (1.500 e 3.000) são os da 5.0.

## Fora do escopo desta tarefa

"Faltam N", o diálogo e "Rever correção" (14.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| O `GET …/respostas` não trazia a questão (enunciado, rubrica, formato, limite): a tela Corrigir não tinha de onde ler a rubrica para os rádios nem o enunciado, e o `GET …/correcao` não leva o `artefatoId`. A 13.0 acrescenta `questao` à resposta (`packages/shared`, `apps/api`) | decidida pelo Arquiteto (opção (a), dentro da 13.0): lida do `conteudo` que o `read` já carrega, sem consulta nova, com a rubrica sempre (o `mostrarRubrica` é só do aluno) e sem habilidade | `techspec.md` §4 (a linha do `GET` e o parágrafo "A questão que a tela Corrigir mostra"); `cenarios.md` §1 (RF12, `questao`) |

## Mutações

--faltando: 53 linhas (60 blocos). Os 60 blocos prendem as cláusulas de regra: a resposta em que a tela abre (a primeira que espera, e a em branco que não espera), o que a professora marcou (o nível 0 conta, a rubrica sem critério não está completa, a em branco não tem nível), o teto da devolutiva por pontos de código (1.500 e 3.000, o emoji, o corte), quando há o que salvar, o que o pedido leva (níveis nulos na em branco, devolutiva nula quando vazia), o aviso da devolutiva vazia (um bloco por termo), a falha que não diz se gravou e o conflito, "Faltam N" no singular, o número da questão (1 a 20), a resposta que sai da lista (o aviso e a primeira pendente), o foco que acompanha a resposta, o salvar que chega depois de a professora sair da tela e depois de a escola trocar (um bloco por guarda), a releitura que revela o nome, "Deixar para depois" e a última resposta, a cega e o nome, o vazio só com a leitura terminada, o 404 como "não disponível", o número do endereço que não chama a API, o que a redação mostra e a discursiva não, a seção de Aprovar, na API o `genero`, o `textoMotivador` e o número que não é de discursiva, e no contrato o piso do enunciado, do gênero, do texto motivador e do limite.
As outras 53 linhas são, na maioria, (a) apresentação sob condição de que os casos de tela percorrem os dois lados sem prender uma cláusula cada: o `&&` e o `?:` de JSX de que o bloco já troca a condição inteira (a lista segue listando o elemento depois do `&&`, o `(`), as classes do rádio marcado e o `Check`, o `?:` do rótulo do botão principal e o do texto do rodapé, a frase da em branco e a da cega; (b) valor-padrão e proteção contra `undefined` (`?? 0`, `?? undefined`, `?? ''`, `rascunhos[atual.ref] ?? rascunhoDaResposta`, `if (atual === undefined || questao === undefined) return`, o `lida === undefined ? lida` do `setQueryData`, `respostas === undefined`), cujo mutante quebra por `TypeError` e não prova a cláusula; (c) a classe `lg:` do contêiner, que é de tamanho de janela, e o que prova é o `paginaNaoRola` do e2e (tirar o `overflow` do miolo o deixa vermelho), fora do que o portão muta; (d) equivalências: o `faltaMarcar || devolutivaLonga` da guarda do `saveEIr` (o botão já fica desligado, e clicar num botão desligado não chama nada), o `lista.respostas.length === 0` da `TelaDeTrabalho` (sem resposta não há `atual`, e a guarda do `atual` já leva ao vazio), o `salvandoAgora.current` (o botão já fica desligado com o pedido no ar, e o ref só fecha a janela entre o clique e a renderização), o `anterior.current !== undefined && refAberta !== undefined` do foco (na primeira abertura o foco no título é inofensivo e o `refAberta` indefinido não chega a esse ponto), o `devolutivaLonga` do `desligado` (o `limitarADevolutiva` corta no `onChange`, e o texto nunca passa do teto; o `textarea` não leva `maxLength`, de propósito, porque ele conta unidades UTF-16 e o teto é em pontos de código). O `.trim()` do `semDevolutiva` e o `erro.codigo === CONFLITO` têm bloco, e saíram desta lista. O `test-engineer` diz quais pedir.

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › a em branco não espera nada, e sem pendente a tela abre na primeira da lista
-  return !resposta.emBranco && resposta.correcao === undefined
+  return resposta.correcao === undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › a primeira que espera correção; com três corrigidas, a quarta
-  return !resposta.emBranco && resposta.correcao === undefined
+  return !resposta.emBranco
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › a em branco não espera nada, e sem pendente a tela abre na primeira da lista
-  return posicao === -1 ? 0 : posicao
+  return posicao
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › abre com o que já está gravado, ou com nada marcado; a em branco não tem nível
-    niveis: resposta.emBranco ? [] : questao.rubrica.criterios.map((_, indice) => gravados?.[indice] ?? null),
+    niveis: questao.rubrica.criterios.map((_, indice) => gravados?.[indice] ?? null),
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › abre com o que já está gravado, ou com nada marcado; a em branco não tem nível
-    niveis: resposta.emBranco ? [] : questao.rubrica.criterios.map((_, indice) => gravados?.[indice] ?? null),
+    niveis: resposta.emBranco ? [] : questao.rubrica.criterios.map((_, indice) => gravados?.[indice] ?? 0),
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › a rubrica só está completa com um nível em cada critério, e o nível 0 conta
-  return rascunho.niveis.length > 0 && rascunho.niveis.every((nivel) => nivel !== null)
+  return rascunho.niveis.length > 0 && rascunho.niveis.every((nivel) => nivel)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › a rubrica só está completa com um nível em cada critério, e o nível 0 conta
-  return rascunho.niveis.length > 0 && rascunho.niveis.every((nivel) => nivel !== null)
+  return rascunho.niveis.every((nivel) => nivel !== null)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › 1.500 na discursiva e 3.000 na redação, por pontos de código: o emoji conta 1 e o que passa não entra
-  return countCaracteres(devolutiva) <= MAXIMO_DA_DEVOLUTIVA[questao.formato]
+  return countCaracteres(devolutiva) < MAXIMO_DA_DEVOLUTIVA[questao.formato]
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › 1.500 na discursiva e 3.000 na redação, por pontos de código: o emoji conta 1 e o que passa não entra
-  return countCaracteres(texto) <= teto ? texto : Array.from(texto).slice(0, teto).join('')
+  return countCaracteres(texto) <= teto ? texto : Array.from(texto).slice(0, teto + 1).join('')
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › a resposta escrita só salva com a rubrica completa; a em branco, com devolutiva ou com correção anterior
-  if (!resposta.emBranco) return rubricaCompleta(rascunho)
+  if (!resposta.emBranco) return true
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › a resposta escrita só salva com a rubrica completa; a em branco, com devolutiva ou com correção anterior
-  return !semDevolutiva(rascunho) || resposta.correcao !== undefined
+  return !semDevolutiva(rascunho)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › a resposta escrita só salva com a rubrica completa; a em branco, com devolutiva ou com correção anterior
-  return !semDevolutiva(rascunho) || resposta.correcao !== undefined
+  return resposta.correcao !== undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › o pedido leva um nível por critério e a devolutiva nula quando vazia; na em branco, níveis nulos
-  return { niveis: resposta.emBranco ? null : rascunho.niveis.flatMap((nivel) => (nivel === null ? [] : [nivel])), devolutiva: semDevolutiva(rascunho) ? null : rascunho.devolutiva }
+  return { niveis: rascunho.niveis.flatMap((nivel) => (nivel === null ? [] : [nivel])), devolutiva: semDevolutiva(rascunho) ? null : rascunho.devolutiva }
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › o pedido leva um nível por critério e a devolutiva nula quando vazia; na em branco, níveis nulos
-  return { niveis: resposta.emBranco ? null : rascunho.niveis.flatMap((nivel) => (nivel === null ? [] : [nivel])), devolutiva: semDevolutiva(rascunho) ? null : rascunho.devolutiva }
+  return { niveis: resposta.emBranco ? null : rascunho.niveis.flatMap((nivel) => (nivel === null ? [] : [nivel])), devolutiva: rascunho.devolutiva }
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › devolutiva vazia com os níveis marcados avisa; sem os níveis, ou na em branco, não avisa
-  return !resposta.emBranco && rubricaCompleta(rascunho) && semDevolutiva(rascunho) ? 'Sem devolutiva: o aluno verá só os níveis que você marcou. Você pode salvar assim.' : undefined
+  return !resposta.emBranco && semDevolutiva(rascunho) ? 'Sem devolutiva: o aluno verá só os níveis que você marcou. Você pode salvar assim.' : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › devolutiva vazia com os níveis marcados avisa; sem os níveis, ou na em branco, não avisa
-  return !resposta.emBranco && rubricaCompleta(rascunho) && semDevolutiva(rascunho) ? 'Sem devolutiva: o aluno verá só os níveis que você marcou. Você pode salvar assim.' : undefined
+  return !resposta.emBranco && semDevolutiva(rascunho) ? 'Sem devolutiva: o aluno verá só os níveis que você marcou. Você pode salvar assim.' : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › devolutiva vazia com os níveis marcados avisa; sem os níveis, ou na em branco, não avisa
-  return !resposta.emBranco && rubricaCompleta(rascunho) && semDevolutiva(rascunho) ? 'Sem devolutiva: o aluno verá só os níveis que você marcou. Você pode salvar assim.' : undefined
+  return !resposta.emBranco && rubricaCompleta(rascunho) ? 'Sem devolutiva: o aluno verá só os níveis que você marcou. Você pode salvar assim.' : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › a falha que não diz se gravou manda salvar de novo; as outras dizem a frase do catálogo
-  if (isSalvamentoIncerto(erro)) return TEXTO_DO_SALVAMENTO_INCERTO
+  if (false) return TEXTO_DO_SALVAMENTO_INCERTO
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › a falha que não diz se gravou manda salvar de novo; as outras dizem a frase do catálogo
-  if (erro instanceof ApiError && erro.codigo === ErrorCode.CONFLITO) return 'A correção mudou desde que você abriu esta resposta. Volte à correção e abra de novo.'
+  if (erro instanceof ApiError && erro.codigo === ErrorCode.NAO_ENCONTRADO) return 'A correção mudou desde que você abriu esta resposta. Volte à correção e abra de novo.'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › quantas esperam, em português
-  return pendentes === 0 ? 'Todas corrigidas' : pendentes === 1 ? 'Falta 1 resposta' : `Faltam ${formatNumber(pendentes)} respostas`
+  return pendentes === 0 ? 'Nenhuma' : pendentes === 1 ? 'Falta 1 resposta' : `Faltam ${formatNumber(pendentes)} respostas`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › quantas esperam, em português
-  return pendentes === 0 ? 'Todas corrigidas' : pendentes === 1 ? 'Falta 1 resposta' : `Faltam ${formatNumber(pendentes)} respostas`
+  return pendentes === 0 ? 'Todas corrigidas' : pendentes === 1 ? 'Faltam 1 respostas' : `Faltam ${formatNumber(pendentes)} respostas`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › o número da questão vai de 1 a 20 e sem enfeite
-  return /^([1-9]|1\d|20)$/.test(texto) ? Number(texto) : undefined
+  return /^([1-9]|1\d|2\d)$/.test(texto) ? Number(texto) : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a atividade só de objetivas não tem a seção
-      {dados.discursivasPendentes !== undefined && (
+      {(
         <section aria-label="Questões discursivas" className="flex min-w-0 flex-col gap-2">
           <SectionHeader titulo="Questões discursivas" apoio="A correção delas é sua, resposta por resposta. O Assistente não corrige nem sugere nível." />
           <ul className="m-0 flex min-w-0 list-none flex-col divide-y-2 divide-borda overflow-hidden rounded-cartao border-2 border-borda bg-superficie p-0">
-            {Object.entries(dados.discursivasPendentes)
+            {Object.entries(dados.discursivasPendentes ?? {})
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/api/discursivas.ts
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › abre na 4ª quando 3 estão corrigidas
-const caminhoDasRespostas = (atividadeAplicadaId: string, numero: number): string => `${CAMINHO}/${encodeURIComponent(atividadeAplicadaId)}/discursivas/${String(numero)}/respostas`
+const caminhoDasRespostas = (atividadeAplicadaId: string, numero: number): string => `${CAMINHO}/${encodeURIComponent(atividadeAplicadaId)}/discursivas/1/respostas`
```
```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › traz a questão pedida
-  return { formato, enunciado, ...(genero === undefined ? {} : { genero }), ...(textoMotivador === undefined ? {} : { textoMotivador }), limiteDeCaracteres, rubrica }
+  return { formato, enunciado, ...({ genero: genero ?? 'x' }), ...(textoMotivador === undefined ? {} : { textoMotivador }), limiteDeCaracteres, rubrica }
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › traz a questão pedida
-  return { formato, enunciado, ...(genero === undefined ? {} : { genero }), ...(textoMotivador === undefined ? {} : { textoMotivador }), limiteDeCaracteres, rubrica }
+  return { formato, enunciado, ...(genero === undefined ? {} : { genero }), ...({ textoMotivador: textoMotivador ?? 'x' }), limiteDeCaracteres, rubrica }
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts › com a aplicação aberta, o `GET` e o `PUT` respondem o 404 do inexistente, e o corpo não leva o texto; encerrada, os dois respondem
-      if (discursiva === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+      if (false) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
       const revelada = (await this.#semCorrecao(tx, id)) === 0
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a resposta para corrigir: a ordem começa em 1, o aluno tem id e nome, e a correção tem nível de 0 em diante, de 1 a 6 deles, e devolutiva não vazia
-  enunciado: z.string().min(1),
+  enunciado: z.string(),
   genero: z.string().min(1).optional(),
   textoMotivador: z.string().min(1).optional(),
   limiteDeCaracteres: z.number().int().positive(),
   rubrica: rubricaSchema,
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a resposta para corrigir: a ordem começa em 1, o aluno tem id e nome, e a correção tem nível de 0 em diante, de 1 a 6 deles, e devolutiva não vazia
-  genero: z.string().min(1).optional(),
+  genero: z.string().optional(),
   textoMotivador: z.string().min(1).optional(),
   limiteDeCaracteres: z.number().int().positive(),
   rubrica: rubricaSchema,
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a resposta para corrigir: a ordem começa em 1, o aluno tem id e nome, e a correção tem nível de 0 em diante, de 1 a 6 deles, e devolutiva não vazia
-  textoMotivador: z.string().min(1).optional(),
+  textoMotivador: z.string().optional(),
   limiteDeCaracteres: z.number().int().positive(),
   rubrica: rubricaSchema,
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a resposta para corrigir: a ordem começa em 1, o aluno tem id e nome, e a correção tem nível de 0 em diante, de 1 a 6 deles, e devolutiva não vazia
-  limiteDeCaracteres: z.number().int().positive(),
+  limiteDeCaracteres: z.number().int().nonnegative(),
   rubrica: rubricaSchema,
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a lista relida sem a resposta aberta leva à primeira que espera, diz isso, leva o foco ao título dela e não carrega o que estava escrito
-  if (respostas.length > 0 && abertaNaLista === undefined) {
+  if (respostas.length > 0 && abertaNaLista === undefined && refAberta === undefined) {
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a lista relida sem a resposta aberta leva à primeira que espera, diz isso, leva o foco ao título dela e não carrega o que estava escrito
-    if (refAberta !== undefined) definirAvisoDeSaida(true)
+    if (refAberta !== undefined) definirAvisoDeSaida(false)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › "Salvar e ir para a próxima" grava a resposta aberta, mostra a seguinte sem o que foi marcado na anterior, e leva o foco ao título dela
-    if (anterior.current !== undefined && refAberta !== undefined && anterior.current !== refAberta) titulo.current?.focus()
+    if (anterior.current !== undefined && refAberta !== undefined && anterior.current === refAberta) titulo.current?.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › o salvar que volta depois de a professora sair da tela não leva a tela a lugar nenhum
-      if (!p.vida.ativa.current || p.vida.geracao.current !== dosAlunos) return
+      if (p.vida.geracao.current !== dosAlunos) return
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › o salvar que volta depois de a escola trocar não grava o que a professora via, nem a leva à próxima
-      if (!p.vida.ativa.current || p.vida.geracao.current !== dosAlunos) return
+      if (!p.vida.ativa.current) return
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › "Salvar e ir para a próxima" grava a resposta aberta, mostra a seguinte sem o que foi marcado na anterior, e leva o foco ao título dela
-    if (depois !== undefined && !depois.respostas.some(esperaCorrecao)) void cliente.invalidateQueries({ queryKey: chave })
+    if (depois !== undefined) void cliente.invalidateQueries({ queryKey: chave })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a resposta já aprovada não se muda por aqui: rádios e devolutiva fechados, e o botão só segue
-    if (!p.estado.vaiSalvar) return p.irParaAProxima()
+    if (!p.estado.vaiSalvar) return
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a última resposta salva e volta à correção, no lugar de ir para uma próxima que não existe
-        <Button variante="secundario" disabled={salvar.isPending || posicao === 0} onClick={() => openResposta(respostas[posicao - 1]?.ref)}>
+        <Button variante="secundario" disabled={salvar.isPending} onClick={() => openResposta(respostas[posicao - 1]?.ref)}>
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a última resposta salva e volta à correção, no lugar de ir para uma próxima que não existe
-        {!ultima && (
+        {(
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › erro ao salvar: diz que pode ter gravado, deixa o que foi escrito e a resposta aberta, e salvar de novo grava
-      {erro !== undefined && (
+      {false && (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a resposta já aprovada não se muda por aqui: rádios e devolutiva fechados, e o botão só segue
-        {estado.aprovada ? TEXTO_DA_APROVADA : estado.aviso}
+        {estado.aviso}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › cega: "Resposta 7", e nenhum nome, id de aluno nem a frase de revelar em nenhum lugar da tela; revelada, o nome vem com a resposta
-        lista.cega &&
+        !lista.cega &&
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › cega: "Resposta 7", e nenhum nome, id de aluno nem a frase de revelar em nenhum lugar da tela; revelada, o nome vem com a resposta
-      {aluno !== undefined ? (
+      {false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › o número do endereço que não é de questão não chama a API
-  const leitura = useQuery({ ...respostasDaDiscursivaQueryOptions(atividadeAplicadaId, numero ?? 0), enabled: numero !== undefined })
+  const leitura = useQuery({ ...respostasDaDiscursivaQueryOptions(atividadeAplicadaId, numero ?? 0), enabled: true })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a redação mostra o tema, o gênero e o texto motivador, recolhidos; a discursiva, só o enunciado
-        {questao.genero !== undefined && (
+        {false && (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a discursiva não mostra gênero nem texto motivador
-        {questao.genero !== undefined && (
+        {true && (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a redação mostra o tema, o gênero e o texto motivador, recolhidos; a discursiva, só o enunciado
-        {questao.textoMotivador !== undefined && <p className="min-w-0 text-base leading-relaxed break-words whitespace-pre-wrap text-apoio">{questao.textoMotivador}</p>}
+        {false && <p className="min-w-0 text-base leading-relaxed break-words whitespace-pre-wrap text-apoio">{questao.textoMotivador}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a redação mostra o tema, o gênero e o texto motivador, recolhidos; a discursiva, só o enunciado
-      <summary className="min-h-11 cursor-pointer py-2 text-base font-semibold text-tinta">{redacao ? 'Tema e texto motivador' : 'Enunciado'}</summary>
+      <summary className="min-h-11 cursor-pointer py-2 text-base font-semibold text-tinta">{'Enunciado'}</summary>
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › o que foi marcado numa resposta e não salvo fica com ela quando a professora vai e volta
-  const posicao = respostas.indexOf(atual)
+  const posicao = respostas.indexOf(atual) + 1
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a última resposta salva e volta à correção, no lugar de ir para uma próxima que não existe
-    if (ref === undefined) navegar(caminhoDaCorrecaoDoProfessor(atividadeAplicadaId))
+    if (false) navegar(caminhoDaCorrecaoDoProfessor(atividadeAplicadaId))
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a lista relida sem a resposta aberta leva à primeira que espera, diz isso, leva o foco ao título dela e não carrega o que estava escrito
-      {aberta.avisoDeSaida && (
+      {false && (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a correção que não existe
-  return erro instanceof ApiError && erro.codigo === ErrorCode.NAO_ENCONTRADO
+  return erro instanceof ApiError && erro.codigo === ErrorCode.CONFLITO
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a resposta já aprovada não se muda por aqui: rádios e devolutiva fechados, e o botão só segue
-  const vaiSalvar = !aprovada && haOQueSalvar(resposta, rascunho)
+  const vaiSalvar = haOQueSalvar(resposta, rascunho)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a resposta escrita só salva com um nível em cada critério, e diz o que falta
-  const faltaMarcar = !aprovada && !resposta.emBranco && !rubricaCompleta(rascunho)
+  const faltaMarcar = !aprovada && !resposta.emBranco && false
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a resposta escrita só salva com um nível em cada critério, e diz o que falta
-  if (estado.faltaMarcar) return 'Marque um nível em cada critério para salvar.'
+  if (false) return 'Marque um nível em cada critério para salvar.'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a redação mostra o tema, o gênero e o texto motivador, recolhidos; a discursiva, só o enunciado
-  if (questao?.formato === 'redacao') return 'Corrigir a redação'
+  if (questao?.formato === 'redacao') return 'Corrigir a questão'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › a lista relida com o salvar no ar não desfaz a correção
-    cliente.setQueryData<Lista>(chave, (lida) => (lida === undefined ? lida : { ...lida, respostas: comACorrecao(lida.respostas, alvo.ref, salva) }))
+    cliente.setQueryData<Lista>(chave, (lida) => (lida === undefined ? lida : { ...lida, respostas: comACorrecao(p.respostas, alvo.ref, salva) }))
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Corrigir.tsx
teste: apps/web/src/areas/professor/atividades/Corrigir.test.tsx › o erro do salvar é da resposta que falhou
-  return salvar.isError && salvar.variables?.ref === ref ? salvar.error : undefined
+  return salvar.isError ? salvar.error : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir.ts
teste: apps/web/src/areas/professor/atividades/corrigir.test.ts › o pedido leva um nível por critério e a devolutiva nula quando vazia
-const semDevolutiva = (rascunho: Rascunho): boolean => rascunho.devolutiva.trim() === ''
+const semDevolutiva = (rascunho: Rascunho): boolean => rascunho.devolutiva === ''
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian 1ª (1), conformidade-reviewer 1ª (1), frontend-reviewer 1ª | Semear na vitrine uma atividade discursiva encerrada, para fotografar os estados cega, em branco e revelada, cheia e vazia, nos dois tamanhos (incluindo o rodapé a 360 px) | `TODO.md`: tarefa de vitrine, fora da 13.0 (`tools/vitrine/`). Até lá o Validador fotografa |
| privacy-guardian 1ª (2) | `page.on('console')` no e2e da cega contra o nome e o id sintéticos | `TODO.md`: nenhum código desta tarefa escreve em console (confirmado pelo guardião); é reforço |
| privacy-guardian 1ª (3) | Manter a frase do 404 única, nunca separada por motivo | Nada a aplicar: já é assim (`corrigir.ts`); fica dito no item 11 |
| conformidade-reviewer 1ª (3), revisor-geral 1ª | A 14.0 conferir "Rever correção" e o diálogo sem campo de nota, e "Faltam N discursivas" sem contradizer "Faltam N respostas" | Tarefa 14.0 (`tasks/prd-discursiva-e-redacao/14_task.md`) |
| tenancy-guardian 1ª | `not.toContain` do enunciado da escola B no corpo do 404, em `discursiva-isolamento.int.test.ts` | Recusada: o arquivo é da 7.0 e não está nesta tarefa; o corpo é comparado inteiro com o do inexistente, que já cobre o campo `questao` |
| infra-guardian 1ª (1) | `refetchOnWindowFocus: false` com `staleTime` curto em `api/discursivas.ts` | `TODO.md`: muda o comportamento da leitura; avaliar com medida |
| infra-guardian 1ª (2) | A lista não é paginada | Nada a aplicar: vem da 7.0, limitada por `MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA` |
| frontend-reviewer 1ª | `lg:h-[calc(100dvh-13rem)]` sem altura mínima, em janela baixa | `TODO.md`: muda a medida que o `paginaNaoRola` do e2e paga; precisa de foto da tela de trabalho |
| revisor-geral 1ª | `porqueDoBotao` tem o ramo "A devolutiva passou do teto." que a tela não alcança | Recusada: o ramo acompanha `estado.devolutivaLonga`, que o botão principal também usa (`Corrigir.tsx:341`); fica como defesa |
| revisor-geral 1ª | O título da aba (`usePageTitle`) repete `tituloDaTela` | Recusada: o título da aba não leva o número da questão, e `tituloDaTela` leva; não são a mesma frase |
| test-engineer 1ª (1) | e2e do recomeço (4): reler com a Resposta 1 ainda pendente e afirmar que a 2 continua aberta, com rascunho e sem aviso | `TODO.md`: reescrita de caso de e2e, fora do que é barato |
| test-engineer 1ª (2) | e2e do recomeço (3): afirmar pelo `queryCache` que nenhum texto de aluno fica depois do salvar atrasado, e alinhar o texto da linha (3) | `TODO.md`, junto com o anterior |
| test-engineer 1ª (3) | e2e do recomeço (2): depois de reabrir, ir à Resposta 2 e conferir a devolutiva vazia | `TODO.md`, junto com os dois anteriores |
| test-engineer 2ª (1) | `salvandoAgora.current` (item (d) da seção "Mutações") provavelmente não é equivalente: o caso de clique duplo exercita a janela entre o clique e a renderização; se for, ganha bloco e sai da lista de equivalências | `TODO.md`: o Implementador confere se o segundo clique chega ao botão ainda ligado, e então pede o bloco; não muda código nem contrato |
| test-engineer 2ª (2) | Citar na tabela "Testes que provam a regra" os três casos novos (erro preso à resposta, clique duplo, releitura com o salvar no ar) | Aplicado nesta edição |
| test-engineer 2ª (3) | Os três casos de recomeço do e2e | Já em `TODO.md` (1ª rodada) |
| revisor-geral 2ª | Tipar o parâmetro de `erroDaResposta` pelo `ReturnType` do `useMutation` | `TODO.md`: refino de tipo, sem efeito no comportamento |
| tenancy-guardian 2ª | Pôr a escola ativa na chave `chaveDasRespostas` (`api/discursivas.ts:15`) | Para a validação: hoje a trava de geração e a limpeza do cache da casca já protegem a troca de escola (D87) |
| privacy-guardian 2ª | Caso de teste de que `comACorrecao` não acrescenta `aluno` quando o salvar não o traz | `TODO.md`: hoje provado pelo e2e da cega |
| frontend-reviewer 2ª | Conferir na foto da tela de trabalho que o link "Voltar para a correção" chega a 24 px de área de toque | Validador, junto das fotos dos estados que a vitrine ainda não tem (já em `TODO.md`) |
| infra-guardian 2ª | Medir as leituras quando a professora volta à aba; a releitura de `aplicarNaLista` pode vir antes do fim | Já em `TODO.md` (`refetchOnWindowFocus`); a leitura a mais não traz risco |
| conformidade-reviewer 2ª | Fotografar o estado de trabalho (cega, em branco, revelada, aprovada); a 14.0 conferir "Rever correção" sem campo de nota | `TODO.md` (vitrine) e tarefa 14.0, já registrados |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-06 12:37:53 | 2026-12-06 12:38:46 | `privacy-guardian` | 1 | APROVADO | a7a2cd3dd11320455 |
| 2026-12-06 12:37:59 | 2026-12-06 12:38:48 | `conformidade-reviewer` | 1 | APROVADO | a9989a230d680fa76 |
| 2026-12-06 12:38:14 | 2026-12-06 12:38:49 | `tenancy-guardian` | 1 | APROVADO | a5eced5c2422abb0e |
| 2026-12-06 12:38:17 | 2026-12-06 12:38:49 | `infra-guardian` | 1 | APROVADO | acf3bd878e591265a |
| 2026-12-06 12:38:05 | 2026-12-06 12:39:14 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | ad4e16b1257550422 |
| 2026-12-06 12:38:11 | 2026-12-06 12:39:21 | `revisor-geral` | 1 | REPROVADO | acdac1aa454bfbefa |
| 2026-12-06 12:38:08 | 2026-12-06 12:41:49 | `test-engineer` | 1 | APROVADO | aafd00387ec2f9b01 |
| 2026-12-06 13:07:21 | 2026-12-06 13:07:40 | `frontend-reviewer` | 2 | APROVADO | a838f04a482f73006 |
| 2026-12-06 13:07:29 | 2026-12-06 13:07:54 | `revisor-geral` | 2 | APROVADO | a219be5403d4703c1 |
| 2026-12-06 13:07:45 | 2026-12-06 13:08:15 | `privacy-guardian` | 2 | APROVADO | a2adb86e5a4d8c914 |
| 2026-12-06 13:08:00 | 2026-12-06 13:08:19 | `tenancy-guardian` | 2 | APROVADO | a61cd869afbfc347e |
| 2026-12-06 13:08:06 | 2026-12-06 13:08:23 | `infra-guardian` | 2 | APROVADO | a2233c46bcc28d58f |
| 2026-12-06 13:07:54 | 2026-12-06 13:08:23 | `conformidade-reviewer` | 2 | APROVADO | a019c2a347367cca3 |
| 2026-12-06 13:07:36 | 2026-12-06 13:08:43 | `test-engineer` | 2 | APROVADO | a9ef9e808fe5a24d6 |
