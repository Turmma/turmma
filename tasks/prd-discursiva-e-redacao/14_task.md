# Tarefa 14.0 — Tela Aprovar: "Faltam N", o diálogo com as contagens e "Rever correção"

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 9.0, 13.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `frontend-reviewer`
**Porte:** grande

## Objetivo

Em Aprovar, a professora vê quantas discursivas faltam junto do botão travado, confirma a aprovação num diálogo que mostra o que
vai para o registro da validação, e, depois de aprovado, revê a correção de um aluno com uma confirmação que diz o que acontece;
a entrega no feed e a fila do início dizem quantas discursivas esperam.

## Contexto necessário

- `techspec.md` §4, o parágrafo "Como a contagem chega à fala e à fila" (divergência da 14.4: o campo `discursivas` em
  `entregaSchema`, `pendentesPorAplicacao` no `CorrecaoRepository`, `EntregaService.list`, os textos; acrescenta à 14.4
  `packages/shared/src/assistente/entrega.ts`, `apps/api/src/entrega/entrega.service.ts` e `.repository.ts`,
  `apps/api/src/atividade/correcao/correcao.repository.ts` e `apps/api/src/entrega/entrega.int.test.ts`)
- `techspec.md` §4 (`aprovar-lote`, `discursivasPendentes`), §5.6, §5.7, §7b(d), §9 (a linha "Aprovar" e o parágrafo "Textos que
  a mudança desmente")
- `prd.md` RF11, RF15, RF16, §6 (sem `Nota`)
- `cenarios.md` §1 (RF11 a fala e a fila; RF15 o diálogo, os seis itens e o erro; RF16 "Rever correção"; RF17 "a de Aprovar não
  mostra '0 de 0'"), §6 (Aprovar)
- `.claude/rules/50` (item 8: o botão desligado diz por quê), `70` (itens 1, 3; D56)
- `TODO.md`, o item do Tutor pausado em `aprovar.ts` ("Dono: a próxima tarefa que tocar `aprovar.ts`")
- Código: `apps/web/src/areas/professor/atividades/aprovar.ts` (`ContadorDosDestaques`, por volta da 143; `EFEITO_DE_ENCERRAR`;
  `AVISO_DA_PROVA_ABERTA`), `Aprovar.tsx`, `corrigir-de-novo.ts` (o "Corrigir de novo" da objetiva, que não muda de nome);
  `apps/web/src/areas/professor/artefatos/entregas.ts` (`falaDaEntrega`); `apps/web/src/areas/professor/inicio/fila-do-professor.ts`;
  `AtividadesDaTurma.tsx:146` ("Atividade é só objetiva")

## Subtarefas

- [x] 14.1 — "Faltam N discursivas" junto do botão travado (o número vem da API); o diálogo de aprovar com turma, avaliação,
  corrigidas, em branco, se foi às cegas e quem corrigiu, lidos da rota; o erro "Não foi possível aprovar. Nada foi publicado.
  Tente de novo em instantes.", sem marcar aprovado antes da resposta
- [x] 14.2 — "Rever correção" por aluno e questão, depois da aprovação: a confirmação diz o aluno (ou "Resposta 7"), a questão,
  que ele segue lendo a versão anterior e que o lote volta a esperar; só então chama `reabrir`; teclado e foco de volta ao botão
- [x] 14.3 — O lote de `total = 0`: sem resumo de acerto, sem "0 de 0" e sem a assinatura da correção por IA; a parte discursiva
  com a assinatura do professor
- [x] 14.4 — `falaDaEntrega` e `fila-do-professor.ts` dizem quantas discursivas esperam; os textos desmentidos (`EFEITO_DE_ENCERRAR`,
  o comentário de `AtividadesDaTurma.tsx`, o Tutor pausado do `TODO.md`), com a busca do texto antigo em `apps/web/src`, `e2e/` e
  `docs/`
- [x] 14.5 — `docs/interface.md`, "Discursiva e redação" e §1.4: a Parte A de Aprovar; o roteiro da demonstração conferido contra
  `e2e/roteiro-da-demonstracao.spec.ts` no passo de aprovar
- [x] 14.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/atividades/Aprovar.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/aprovar.ts` | alterado |
| `apps/web/src/areas/professor/atividades/Aprovar.test.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/aprovar.test.ts` | alterado |
| `apps/web/src/areas/professor/atividades/ReverCorrecao.tsx` | novo |
| `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx` | alterado |
| `apps/web/src/areas/professor/artefatos/entregas.ts` | alterado |
| `apps/web/src/areas/professor/artefatos/entregas.test.ts` | alterado |
| `apps/web/src/areas/professor/inicio/fila-do-professor.ts` | alterado |
| `apps/web/src/areas/professor/inicio/fila-do-professor.test.ts` | alterado |
| `e2e/professor-aprovar.spec.ts` | alterado |
| `docs/interface.md` | alterado |
| `docs/roteiro-da-demonstracao.md` | alterado |
| `TODO.md` | alterado |
| `apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx` | alterado (o efeito de encerrar sem objetiva) |
| `apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx` | alterado |
| `e2e/professor-aplicacao.spec.ts` | alterado (o texto do Tutor pausado) |
| `packages/shared/src/assistente/entrega.ts` | alterado (divergência da 14.4: o campo `discursivas`) |
| `apps/api/src/entrega/entrega.service.ts` e `entrega.repository.ts` | alterado (idem) |
| `apps/api/src/atividade/correcao/correcao.repository.ts` | alterado (`pendentesPorAplicacao`) |
| `apps/api/src/entrega/entrega.int.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| uma pendente; três | unidade de tela | "Falta 1 discursiva"; "Faltam 3 discursivas", junto do botão desligado (o texto fixado no `docs/interface.md`) | a conta vem da API, não do cliente | `Aprovar.test.tsx › Revisar a correção: o que falta das discursivas…` (`com %j esperando…`), `aprovar.test.ts › "Falta 1 discursiva" e "Faltam 3 discursivas"` |
| o diálogo | unidade de tela e integração | os seis itens, iguais ao `apresentado` que o service grava | tirar um item deixa vermelho | `Aprovar.test.tsx › o diálogo mostra a atividade, quantas discursivas…`, `aprovar.test.ts › o resumo do diálogo traz as quatro linhas…`; o `apresentado` é do service (7.0, 9.0) |
| erro ao aprovar | unidade de tela e e2e | a frase; o lote segue pendente na tela **enquanto o pedido está no ar** (o pedido é seguro e só solto com 500), com a barra de aprovação presente e sem "Validação registrada" | marcar aprovado antes da resposta (o padrão otimista) deixa vermelho, porque o caso olha a tela com o pedido no ar | `Aprovar.test.tsx › a aprovação que falha por motivo desconhecido…`; e2e `a falha que a tela não conhece diz que nada foi publicado…` |
| "Corrigidas por" fora do diálogo | unidade de tela | a região "Questões discursivas" diz quem corrigiu, sem o id de quem saiu da escola, e não leva assinatura nem selo de IA | apagar a linha, ou a condição `corrigidas > 0`, deixa vermelho | `Aprovar.test.tsx › a região "Questões discursivas" diz quem corrigiu…` |
| rejeitar o lote sem objetiva | unidade e unidade de tela | o diálogo não fala em diagnóstico, gabarito nem aba Resumo, e manda corrigir a resposta em "Questões discursivas"; o lote com objetiva segue com o texto de sempre | voltar ao texto único deixa vermelho | `aprovar.test.ts › o diálogo de rejeitar do lote sem objetiva…`, `Aprovar.test.tsx › o diálogo de rejeitar não fala em diagnóstico…` |
| a lista lê a contagem sem quadrática | integração | o `EXPLAIN (ANALYZE)` das duas leituras de `pendentesPorAplicacao`, com a escola nova fora da estatística e 4 mil correções e 4 mil respostas da mesma escola inseridas depois do `analyze`: entram por índice com a escola, e os buffers das duas leituras ficam abaixo de 20 mil (a junção amarrada à linha de fora lia 119 mil só na correção) | a junção por resposta deixa o teto estourado | `entrega.int.test.ts › o \`EXPLAIN (ANALYZE)\` da contagem da página…` |
| "Rever correção" | unidade de tela | a confirmação com os quatro itens antes de chamar `reabrir` | chamar direto deixa vermelho | `Aprovar.test.tsx › a confirmação diz o aluno, a questão…` |
| a confirmação | e2e | teclado; o foco volta ao botão | | e2e `"Rever correção": a confirmação antes de qualquer pedido, o foco de volta ao botão…` |
| redação (`total = 0`) | unidade de tela | sem "0 de 0", sem resumo nem assinatura da IA | a mista mostra o resumo da objetiva | `Aprovar.test.tsx › não mostra "0 de 0", resumo de acerto…` e `a atividade mista segue com o resumo…`; e2e `a redação, sem objetiva…` |
| `falaDaEntrega` e a fila do início | unidade | "N discursivas esperam" | a em branco não conta | `entregas.test.ts › com discursiva, o Assistente só diz que corrigiu…`, `fila-do-professor.test.ts › a correção com discursiva esperando diz quantas…`, `entrega.int.test.ts › as discursivas na lista…` |
| texto antigo | busca | `grep` em `apps/web/src`, `e2e/` e `docs/` | | `grep` feito: o texto antigo do Tutor pausado só sobrou em `tasks/` (histórico) e em `AtividadesDaTurma.tsx:70-71`, que é o da prova aberta, outro assunto; `Atividade é só objetiva` saiu de `docs/interface.md` |
| estados; 1366 × 768 (`paginaNaoRola`); 360 px; vocabulário de nota | e2e | | | e2e `aprovar a correção com discursivas (14.0)`, nos dois projetos. **A página de Aprovar rola** (é um documento, desde a 11.5): mede-se a barra presa com o botão à janela, os 44 px e a rolagem de lado; ver "Recomendações sem aplicar" |
| recomeço, um caso cada: (1) outra professora na mesma aba; (2) o mesmo `/aprovar/:id` colado de novo; (3) a aprovação atrasada (`page.route`) com o diálogo aberto; (4) a lista relida depois de "Rever correção" | e2e | nada da anterior; o diálogo fecha | | e2e `recomeço (1)` a `(4)`: o (4) é o `"Rever correção"`, que relê o lote |

## Como testar

- `e2e/professor-aprovar.spec.ts › o botão de aprovar fica desligado até o último destaque…` (152) e `› rejeitar a correção exige
  justificativa…` (293); `apps/web/src/areas/professor/atividades/Aprovar.test.tsx › com dado…` (202).
- Peças: `e2e/support/professor/aprovar.ts`, `e2e/support/atividade-db.ts`, `VOCABULARIO_DE_NOTA`.
- Comando: `npx vitest run apps/web/src/areas/professor/`; `node tools/ci/e2e.ts --manter-ambiente e2e/professor-aprovar.spec.ts
  e2e/roteiro-da-demonstracao.spec.ts`.
- Armadilha (pergunta 2): o texto novo pode já existir em `e2e/`; rode os specs que o contam.
- **Telas** (`professora`): `/aprovar/:atividadeAplicadaId` com uma pendente, o diálogo aberto, aprovado com "Rever correção" e a
  confirmação, e a redação de `total = 0`. Mockup: nenhum.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas depois de codar.

1. **Mutação de cada cláusula.** A seção "Mutações" tem um bloco por cláusula de regra do diff (lista no texto de lá); as que ficaram de fora estão nomeadas, uma a uma, com o porquê.
2. **O texto novo já aparece na tela?** `grep -rn` em `apps/web/src`, `e2e/` e `docs/` por "Rever correção", "Reabrir a correção", "Faltam", "Falta 1 discursiva", "esperam a sua correção", "Você corrigiu as discursivas" e "Nada foi publicado": só os arquivos desta tarefa e os spec novos; o `e2e/professor-aplicacao.spec.ts` (o Tutor pausado) foi trocado junto com o texto, e o `e2e/professor-aprovar.spec.ts` rodou nos dois projetos (18 verdes).
3. **"O que distingue" no teste.** "Falta 1" contra "Faltam 3"; as questões somadas contra uma só; a em branco que não conta; a mista que mostra o resumo contra a redação que não mostra; "Ninguém ainda" contra a lista de nomes e a pessoa que saiu; cancelar contra confirmar (nenhum `PUT` antes); um clique contra dois; a lista que só é lida quando a questão se abre; a fala da mista contra a da redação.
4. **Alguma checagem anterior responde antes?** Os casos esperam o carregamento (`findByRole`, `waitFor`, o `PUT` contado na rede falsa) antes de qualquer ausência: o "0 de 0" só some depois de a barra de aprovação aparecer; o diálogo de rever só se afirma sem `PUT` depois de ele estar aberto; no e2e, `toBeHidden` e `toHaveCount(0)` esperam a leitura terminar.
5. **A asserção olha o resultado?** O texto que a professora lê, o corpo do `PUT` (`reabrir`, os níveis, a devolutiva) e a ausência de pedido; nenhuma sobre nome de função ou classe.
6. **Guarda nova.** Nenhuma regra de lint, teste estrutural nem trava de pasta nasce aqui.
7. **Comentário que afirma o que o código não faz.** Revi o docblock de `Aprovar.tsx` (a seção das discursivas e a de rever), o de `ReverCorrecao.tsx`, os de `aprovar.ts` e o de `entregas.ts`; `docs/interface.md` (§1.10 Parte C, §1.4) diz o que a tela faz, com o caso que o prova (tabela acima). A Tech Spec §4 e o `cenarios.md` §1 dizem o campo `discursivas`.
8. **Divergência.** Uma só, o campo `discursivas` da lista de entregas (abaixo), triada pelo Arquiteto, com `techspec.md` §4, `cenarios.md` §1 e `docs/interface.md` já alterados. O `prd.md` não diz o contrário (RF11 pede "quantas esperam" na fala e na fila).
9. **Qual peça já existe.** `ConfirmDialog` (a família `oficial`, `resumo` em pares, `efeito`, `falha`, `focoDeReserva`), `SectionHeader`, `EmptyState`, `ErrorState`, `LoadingState`, `SECONDARY_LINK_CLASSES`, `corrigirRespostaDiscursiva`/`respostasDaDiscursivaQueryOptions` (13.0), `recarregarDepoisDoLote`, `isSalvamentoIncerto` e `AVISO_DE_SALVAMENTO_INCERTO`, `AUTOR_QUE_SAIU`, `formatNumber`, o `AssistenteApiMock` (sem rota nova: as duas da 13.0 bastaram) e `CorrecaoRepository` (a conta nova mora ao lado de `discursivasPendentes`, com o mesmo predicado `discursivaEscrita`).
10. **Operação em paralelo e ordem forçada.** O um-por-vez do "Reabrir a correção" (`decidindo` como a aprovação, mutado com o botão desligado enquanto no ar), a aprovação que responde depois de a professora sair (e2e 3), a lista relida depois de reabrir (e2e 4) e a conta da lista em **duas leituras de uma tabela cada** (as escritas das aplicações da página e as respostas já corrigidas), cruzadas em memória, sem N+1 e **sem junção por resposta**: a junção amarrada à linha de fora, com a escola nova fora da estatística, lia 3,25 milhões de buffers (regra 80, itens 7 e 8; o `EXPLAIN (ANALYZE)` está na tabela acima).
11. **Isolamento entre escolas.** O `pendentesPorAplicacao` aplica `escolaId` e `anoLetivoId` na leitura das escritas e `escolaId` e `anoLetivoId` na das correções (regra 10, itens 2 e 3). O caso `a contagem por aplicação só alcança a escola e o ano do contexto…` prova cada cláusula da leitura das escritas sozinha (a escola de fora com o ano de dentro, e o contrário), e o bloco de mutação de cada uma a remove. As da leitura das correções só subtraem do que as escritas já trouxeram, então o resultado não as separa: a da escola é presa pelo `EXPLAIN` (sem ela o plano não entra por índice com `escola_id`), e a do ano não tem bloco (a aplicação já fixa o ano, e o caso não consegue separar o que a aplicação já separa). A tela não tem endpoint novo; o cache de `Rever correção` é `gcTime: 0`.
12. **"O que verificar" dos guardiões.** `privacy-guardian`: nome de aluno só depois do lote revelado, nunca o `ref` nem o id na tela; a lista da questão só se lê quando a professora a abre; nada de aluno no console; só número sai na lista de entregas. `conformidade-reviewer`: nenhum campo vem preenchido, a IA não corrige nem sugere (a redação não tem assinatura nem selo), o registro da validação (D56) traz as quatro contas lidas do servidor, o lote reaberto volta a esperar a aprovação e o aluno segue lendo a versão aprovada. `frontend-reviewer`: os quatro estados, 360 px, teclado e foco, 44 px, o botão desligado diz por quê, a ação oficial mostra o que vai acontecer.
13. **Medida que sustenta um número.** Nenhuma medida de desempenho nasce aqui. A conta da lista é feita por duas leituras de uma tabela, com os índices de escopo, e o `EXPLAIN (ANALYZE)` do caso novo mede os buffers com a escola fora da estatística (a tabela de testes).

## Fora do escopo desta tarefa

Corrigir (13.0); o resultado do aluno (15.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A lista de entregas (`GET /v1/entregas`) não trazia a contagem de discursivas, e a 14.4 (`falaDaEntrega` e a fila do início) não tinha de onde ler "quantas esperam": o `entregaSchema` ganha `discursivas?: { objetivas, pendentes }` (só no lote de correção de atividade com discursiva), calculado no `EntregaService.list` por `CorrecaoRepository.pendentesPorAplicacao` (**duas** leituras de uma tabela para a página inteira, cruzadas em memória, sem N+1, sem junção por resposta, sem aluno nem texto) e `objetivas`/`discursivas` do lote lidos do `conteudo` por `jsonb_array_length` | detalhe, opção (a), triada pelo Arquiteto depois da `DIVERGÊNCIA` do Implementador; a alternativa (ler `GET …/correcao` de cada lote) faria N chamadas na fila do sino | `techspec.md` §4 ("Como a contagem chega à fala e à fila"), `cenarios.md` §1 RF11, `docs/interface.md` (o sino e §1.10, Parte C); só número, sem campo pessoal novo, e por isso o mapa de dados da LGPD não muda |
| A conta da lista saiu de uma consulta agregada com `not exists` para duas leituras de uma tabela cada, cruzadas em memória (rodada 1, infra-guardian) | a junção amarrada à linha de fora, com a escola nova fora da estatística, lia 523 ms e 3,25 milhões de buffers; o contrato (`discursivas` na lista, só número) não muda, só o desenho da conta | `techspec.md` §4 (a frase da leitura ajustada); `cenarios.md`: não descreve (o RF11 fala do contrato, não da consulta) |

## Mutações

--faltando: 75 linhas (60 blocos)

Os blocos prendem as cláusulas de regra desta tarefa: a soma que a barra diz ("Falta 1" e "Faltam 3", vinda da API e nunca contada nos alunos), o porquê do botão desligado nos três casos (só destaques, as duas coisas, só discursivas), o lote sem objetiva (sem "0 de 0", sem acerto médio, sem aba de resumo, o efeito de aprovar e o de encerrar), as quatro linhas do diálogo e o resumo curto da atividade sem objetiva (o botão que conta as discursivas corrigidas, o cartão "Discursivas corrigidas", as abas que somem, o nome de quem saiu, "Ninguém ainda", "Não se aplica", às cegas), o erro que diz que nada foi publicado, a seção "Rever correção" só no lote aprovado e o que o pedido de `reabrir` leva (`reabrir: true` e a correção como está), o um-pedido-só, a lista da questão que só é lida quando se abre, a fala da entrega e o detalhe da fila (a em branco não conta, o singular), o vocabulário (nenhum texto novo diz nota) e, na API, o campo `discursivas` (só na atividade com discursiva), o predicado da contagem (a escrita, ainda sem correção) e o escopo da escola.

As outras linhas são, na maioria: (a) apresentação sob condição, que os casos de tela percorrem nos dois lados sem prender uma cláusula cada (o `&&` e o `?:` de JSX de que o bloco já troca a condição inteira, o texto do contador "Tudo pronto" contra "Tudo aberto", a coluna "Acertos" da aba Outras, as linhas das três abas (Destaques, Outras, Resumo), que só mudaram de recuo ao entrarem no `{!semObjetiva && (…)}` e que os casos da 11.5 e da 13.0 já percorrem, o `?:` do rótulo "Esconder as respostas"/"Escolher a resposta", o ramo do vazio e o do erro da lista da questão, o `Link` "Corrigir" da resposta que ainda espera); (b) a ordem de nome da lista de "Rever correção" (`localeCompare` e o desempate por `ordem`), que é só apresentação e que nenhuma regra pede; (c) o aviso de salvamento incerto do pedido de `reabrir` (`isSalvamentoIncerto`): a tela diz "Não sabemos se foi salvo" e relê a lista, que é a mesma conduta do salvar da 13.0 (que tem o bloco dela); (d) o `limite` do schema `discursivas` em `entrega.ts` (`nonnegative`), que a API sempre respeita; e (e) na API, defesa em profundidade que não muda o resultado porque a página de entregas só entrega ao repository ids que o próprio `EntregaRepository` alcançou: o `estado === 'pendente'` repetido no `aplicacoes` e no `discursivasDaEntrega`, o `tipo` do lote antes do `atividadeAplicadaId`, e as cláusulas de escola e ano da leitura das correções (`corrigidasDasAplicacoes`: o `escolaId` é preso pelo `EXPLAIN`, e o `anoLetivoId` não tem bloco, porque a aplicação já fixa o ano). A guarda da lista vazia do `pendentesPorAplicacao` **tem bloco**: o caso `a contagem por aplicação só alcança a escola…` conta as leituras e afirma que a lista vazia não lê nada. O `escolaId` e o `anoLetivoId` da leitura das escritas têm um bloco cada, e o caso os separa: escola de fora com o ano de dentro, e o contrário.

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o lote sem objetiva não tem "0 de 0"
-  if (correcao.total === 0) return ''
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › "Falta 1 discursiva" e "Faltam 3 discursivas"
-  return Object.values(pendentes ?? {}).reduce((soma, quantas) => soma + quantas, 0)
+  return Object.values(pendentes ?? {}).reduce((soma, quantas) => soma + 1, 0)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › "Falta 1 discursiva" e "Faltam 3 discursivas"
-  return quantas === 1 ? 'Falta 1 discursiva' : `Faltam ${formatNumber(quantas)} discursivas`
+  return quantas === 0 ? 'Falta 1 discursiva' : `Faltam ${formatNumber(quantas)} discursivas`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › "Falta 1 discursiva" e "Faltam 3 discursivas"
-  const discursivas = faltamDiscursivas === 0 ? undefined : textoDasDiscursivasQueFaltam(faltamDiscursivas)
+  const discursivas = faltamDiscursivas === 1 ? undefined : textoDasDiscursivasQueFaltam(faltamDiscursivas)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › "Falta 1 discursiva" e "Faltam 3 discursivas"
-  if (correcao.podeAprovar) return { texto, discursivas, porQue: undefined }
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › "Falta 1 discursiva" e "Faltam 3 discursivas"
-  if (faltam > 0 && faltamDiscursivas > 0) return { texto, discursivas, porQue: `Abra ${destaquesQueFaltam} e corrija as discursivas que faltam para liberar a aprovação.` }
+  if (faltam > 0 || faltamDiscursivas > 0) return { texto, discursivas, porQue: `Abra ${destaquesQueFaltam} e corrija as discursivas que faltam para liberar a aprovação.` }
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › "Falta 1 discursiva" e "Faltam 3 discursivas"
-  if (faltam > 0) return { texto, discursivas, porQue: `Abra ${destaquesQueFaltam} para liberar a aprovação.` }
+  if (faltam >= 0) return { texto, discursivas, porQue: `Abra ${destaquesQueFaltam} para liberar a aprovação.` }
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › "Falta 1 discursiva" e "Faltam 3 discursivas"
-  if (faltamDiscursivas > 0) return { texto, discursivas, porQue: 'Corrija as discursivas que faltam para liberar a aprovação.' }
+  if (faltamDiscursivas > 3) return { texto, discursivas, porQue: 'Corrija as discursivas que faltam para liberar a aprovação.' }
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › "Rever correção": só se reabre
-  return resposta.correcao === undefined ? resposta.emBranco : resposta.correcao.aprovada
+  return resposta.correcao === undefined ? false : resposta.correcao.aprovada
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › "Rever correção": só se reabre
-  return resposta.correcao === undefined ? resposta.emBranco : resposta.correcao.aprovada
+  return resposta.correcao === undefined ? resposta.emBranco : true
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › "Rever correção": só se reabre
-  return resposta.correcao.aprovada ? 'Aprovada' : 'Reaberta: espera a sua correção'
+  return !resposta.correcao.aprovada ? 'Aprovada' : 'Reaberta: espera a sua correção'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › "Rever correção": só se reabre
-  return resposta.aluno?.nome ?? `Resposta ${String(resposta.ordem)}`
+  return `Resposta ${String(resposta.ordem)}`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o lote sem objetiva não tem "0 de 0"
-  return correcao.resumo.questoes === 0
+  return correcao.resumo.questoes !== 0
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o resumo do diálogo traz as quatro linhas
-  return listaDePessoas.format(corrigidasPor.map((pessoa) => pessoa.nome ?? AUTOR_QUE_SAIU))
+  return listaDePessoas.format(corrigidasPor.map((pessoa) => pessoa.nome))
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o resumo do diálogo traz as quatro linhas
-  if (corrigidasPor.length === 0) return 'Ninguém ainda'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o resumo do diálogo traz as quatro linhas
-        { rotulo: 'Destaques abertos', valor: total === 0 ? 'Nenhum para abrir' : `${String(correcao.destaquesAbertos)} de ${String(total)}` },
+        { rotulo: 'Destaques abertos', valor: total === 1 ? 'Nenhum para abrir' : `${String(correcao.destaquesAbertos)} de ${String(total)}` },
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o resumo do diálogo traz as quatro linhas
-  if (discursivas === undefined) return base
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o resumo do diálogo traz as quatro linhas
-    { rotulo: 'Correção às cegas', valor: discursivas.cega ? 'Sim, todas sem o nome do aluno' : discursivas.corrigidas === 0 ? 'Não se aplica' : 'Não, ao menos uma com o nome à vista' },
+    { rotulo: 'Correção às cegas', valor: !discursivas.cega ? 'Sim, todas sem o nome do aluno' : discursivas.corrigidas === 0 ? 'Não se aplica' : 'Não, ao menos uma com o nome à vista' },
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o resumo do diálogo traz as quatro linhas
-    { rotulo: 'Correção às cegas', valor: discursivas.cega ? 'Sim, todas sem o nome do aluno' : discursivas.corrigidas === 0 ? 'Não se aplica' : 'Não, ao menos uma com o nome à vista' },
+    { rotulo: 'Correção às cegas', valor: discursivas.cega ? 'Sim, todas sem o nome do aluno' : discursivas.corrigidas === 1 ? 'Não se aplica' : 'Não, ao menos uma com o nome à vista' },
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o lote sem objetiva não tem "0 de 0"
-  if (correcao.discursivas === undefined) return EFEITO_DE_APROVAR_O_LOTE
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o lote sem objetiva não tem "0 de 0"
-  return semObjetivas(correcao) ? EFEITO_DE_APROVAR_O_LOTE_SO_DISCURSIVAS : EFEITO_DE_APROVAR_O_LOTE_COM_DISCURSIVAS
+  return semObjetivas(correcao) ? EFEITO_DE_APROVAR_O_LOTE_COM_DISCURSIVAS : EFEITO_DE_APROVAR_O_LOTE_SO_DISCURSIVAS
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o lote sem objetiva não tem "0 de 0"
-  return semObjetivas(correcao) ? ABAS_DA_CORRECAO.filter((aba) => aba.id !== 'resumo') : ABAS_DA_CORRECAO
+  return semObjetivas(correcao) ? ABAS_DA_CORRECAO.filter((aba) => aba.id === 'resumo') : ABAS_DA_CORRECAO
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o lote sem objetiva não tem "0 de 0"
-  return abas.find((aba) => aba.id === valor)?.id ?? 'destaques'
+  return abas.find((aba) => aba.id === valor)?.id ?? 'resumo'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o lote sem objetiva não tem "0 de 0"
-  if (semObjetivas(correcao)) {
+  if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o resumo do diálogo traz as quatro linhas
-  return semObjetivas(correcao) ? (correcao.discursivas?.corrigidas ?? 0) : correcao.resumo.corrigidos
+  return correcao.resumo.corrigidos
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o resumo do diálogo traz as quatro linhas
-  const base: [ConfirmDialogRow, ...ConfirmDialogRow[]] = semObjetivas(correcao)
+  const base: [ConfirmDialogRow, ...ConfirmDialogRow[]] = false
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › não mostra "0 de 0", resumo de acerto
-      {!semObjetiva && (
+      {true && (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › não mostra "0 de 0", resumo de acerto
-              {!semObjetiva && <span className="font-medium text-tinta">{contador.texto}. </span>}
+              {<span className="font-medium text-tinta">{contador.texto}. </span>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › nenhum texto novo fala em nota
-export const EFEITO_DE_REVER_A_CORRECAO = 'Você muda o nível e a devolutiva na tela de correção, e a versão anterior não se apaga. Fica registrado que você reabriu esta correção, com a data e a hora.'
+export const EFEITO_DE_REVER_A_CORRECAO = 'Você muda o nível e a nota na tela de correção, e a versão anterior não se apaga. Fica registrado que você reabriu esta correção, com a data e a hora.'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx › a atividade sem objetiva não diz que o Assistente corrige
-  return aplicada.questoes === 0 ? EFEITO_DE_ENCERRAR_SEM_OBJETIVA : EFEITO_DE_ENCERRAR
+  return aplicada.questoes === 1 ? EFEITO_DE_ENCERRAR_SEM_OBJETIVA : EFEITO_DE_ENCERRAR
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › com discursiva, o Assistente só diz que corrigiu
-  return pendentes === 1 ? '1 discursiva espera a sua correção' : `${formatNumber(pendentes)} discursivas esperam a sua correção`
+  return pendentes === 2 ? '1 discursiva espera a sua correção' : `${formatNumber(pendentes)} discursivas esperam a sua correção`
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › com discursiva, o Assistente só diz que corrigiu
-  if (discursivas === undefined) return `Corrigi "${entrega.titulo}"${daTurma(nomeDaTurma)}. O diagnóstico só chega aos alunos depois que você revisar os destaques e aprovar.`
+  if (false) return `Corrigi "${entrega.titulo}"${daTurma(nomeDaTurma)}. O diagnóstico só chega aos alunos depois que você revisar os destaques e aprovar.`
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › com discursiva, o Assistente só diz que corrigiu
-  if (discursivas.objetivas === 0) {
+  if (discursivas.objetivas === 1) {
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › com discursiva, o Assistente só diz que corrigiu
-    if (discursivas.pendentes === 0) return `As discursivas de "${entrega.titulo}"${daTurma(nomeDaTurma)} estão corrigidas. Nada chega aos alunos antes da sua aprovação.`
+    if (discursivas.pendentes === 1) return `As discursivas de "${entrega.titulo}"${daTurma(nomeDaTurma)} estão corrigidas. Nada chega aos alunos antes da sua aprovação.`
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › com discursiva, o Assistente só diz que corrigiu
-  if (discursivas.pendentes === 0) return `${objetivas} O diagnóstico só chega aos alunos depois que você revisar os destaques e aprovar.`
+  if (discursivas.pendentes === 1) return `${objetivas} O diagnóstico só chega aos alunos depois que você revisar os destaques e aprovar.`
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/fila-do-professor.ts
teste: apps/web/src/areas/professor/inicio/fila-do-professor.test.ts › a correção com discursiva esperando diz quantas no detalhe
-  return pendentes === 0 ? entrega.titulo : `${entrega.titulo} · ${textoDasDiscursivasQueEsperam(pendentes)}`
+  return pendentes < 0 ? entrega.titulo : `${entrega.titulo} · ${textoDasDiscursivasQueEsperam(pendentes)}`
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/fila-do-professor.ts
teste: apps/web/src/areas/professor/inicio/fila-do-professor.test.ts › a correção com discursiva esperando diz quantas no detalhe
-  const pendentes = entrega.discursivas?.pendentes ?? 0
+  const pendentes = entrega.discursivas?.pendentes ?? 1
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a aprovação que falha por motivo desconhecido
-  const falha = !falhaNaoTratada ? undefined : decisao === 'aprovar' ? FALHA_AO_APROVAR : errorMessage(decidir.error)
+  const falha = !falhaNaoTratada ? undefined : errorMessage(decidir.error)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › não mostra "0 de 0", resumo de acerto
-        {semObjetiva ? (
+        {false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › Faltam 3 discursivas
-              {contador.discursivas !== undefined && <span data-discursivas-que-faltam="" className="font-medium text-tinta">{contador.discursivas}. </span>}
+              {false && <span data-discursivas-que-faltam="" className="font-medium text-tinta">{contador.discursivas}. </span>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › cada discursiva tem a linha dela
-      {dados.discursivasPendentes !== undefined && pendente && (
+      {dados.discursivasPendentes !== undefined && !pendente && (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o lote ainda pendente não mostra "Rever correção"
-      {dados.discursivasPendentes !== undefined && dados.entrega.estado === 'aprovada' && (
+      {dados.discursivasPendentes !== undefined && dados.entrega.estado !== 'rejeitada' && (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o diálogo mostra a atividade, quantas discursivas
-          efeito={efeitoDeAprovarOLote(dados)}
+          efeito={efeitoDeAprovarOLote({ ...dados, discursivas: undefined })}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › o servidor que recusa por discursiva pendente
-  [ErrorCode.DISCURSIVAS_PENDENTES]: 'Ainda há discursiva esperando a sua correção. A tela foi atualizada: corrija o que falta e aprove de novo.',
+  [ErrorCode.CONFLITO_X]: 'Ainda há discursiva esperando a sua correção. A tela foi atualizada: corrija o que falta e aprove de novo.',
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ReverCorrecao.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a confirmação diz o aluno, a questão
-      corrigirRespostaDiscursiva(atividadeAplicadaId, numero, resposta.ref, { niveis: resposta.correcao?.niveis ?? null, devolutiva: resposta.correcao?.devolutiva ?? null, reabrir: true }),
+      corrigirRespostaDiscursiva(atividadeAplicadaId, numero, resposta.ref, { niveis: resposta.correcao?.niveis ?? null, devolutiva: resposta.correcao?.devolutiva ?? null, reabrir: false }),
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ReverCorrecao.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a confirmação diz o aluno, a questão
-      corrigirRespostaDiscursiva(atividadeAplicadaId, numero, resposta.ref, { niveis: resposta.correcao?.niveis ?? null, devolutiva: resposta.correcao?.devolutiva ?? null, reabrir: true }),
+      corrigirRespostaDiscursiva(atividadeAplicadaId, numero, resposta.ref, { niveis: null, devolutiva: resposta.correcao?.devolutiva ?? null, reabrir: true }),
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ReverCorrecao.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › cancelar não grava nada e o clique duplo
-    if (alvo === undefined || decidindo.current) return
+    if (alvo === undefined) return
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ReverCorrecao.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a confirmação diz o aluno, a questão
-  const respostas = useQuery({ ...respostasDaDiscursivaQueryOptions(atividadeAplicadaId, numero), enabled: aberta })
+  const respostas = useQuery({ ...respostasDaDiscursivaQueryOptions(atividadeAplicadaId, numero), enabled: true })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a região "Questões discursivas" diz quem corrigiu
-          {dados.discursivas !== undefined && dados.discursivas.corrigidas > 0 && <p className="min-w-0 text-sm break-words text-sutil">Corrigidas por {textoDeQuemCorrigiu(dados.discursivas.corrigidasPor)}.</p>}
+          {dados.discursivas !== undefined && dados.discursivas.corrigidas > 99 && <p className="min-w-0 text-sm break-words text-sutil">Corrigidas por {textoDeQuemCorrigiu(dados.discursivas.corrigidasPor)}.</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › a confirmação diz o aluno, a questão
-      {dados.discursivasPendentes !== undefined && pendente && (
+      {dados.discursivasPendentes !== undefined && (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o diálogo de rejeitar do lote sem objetiva
-  return semObjetivas(correcao) ? EFEITO_DE_REJEITAR_O_LOTE_SO_DISCURSIVAS : EFEITO_DE_REJEITAR_O_LOTE
+  return false ? EFEITO_DE_REJEITAR_O_LOTE_SO_DISCURSIVAS : EFEITO_DE_REJEITAR_O_LOTE
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o diálogo de rejeitar do lote sem objetiva
-  return semObjetivas(correcao) ? AVISO_DA_REJEICAO_DO_LOTE_SO_DISCURSIVAS : AVISO_DA_REJEICAO_DO_LOTE
+  return false ? AVISO_DA_REJEICAO_DO_LOTE_SO_DISCURSIVAS : AVISO_DA_REJEICAO_DO_LOTE
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › o detalhe do destaque do lote sem objetiva
-  const partes = [motivosDoDestaque(destaque), acertosDoAluno(destaque)].filter((parte) => parte !== '')
+  const partes = [motivosDoDestaque(destaque), acertosDoAluno(destaque)]
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/entrega/entrega.int.test.ts › a redação traz `objetivas: 0`; a versão adaptada e o lote só de objetivas não trazem o campo
-  if (lida.tipo !== 'lote_de_correcao' || lida.atividadeAplicadaId === null || (lida.discursivasDoLote ?? 0) === 0) return undefined
+  if (lida.tipo !== 'lote_de_correcao' || lida.atividadeAplicadaId === null) return undefined
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/entrega/entrega.int.test.ts › o lote pendente da mista traz quantas objetivas ela tem
-      .where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), inArray(respostaDiscursiva.atividadeAplicadaId, [...atividadeAplicadaIds]), discursivaEscrita))
+      .where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), inArray(respostaDiscursiva.atividadeAplicadaId, [...atividadeAplicadaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/entrega/entrega.int.test.ts › a contagem por aplicação só alcança a escola e o ano do contexto
-      .where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), inArray(respostaDiscursiva.atividadeAplicadaId, [...atividadeAplicadaIds]), discursivaEscrita))
+      .where(and(eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), inArray(respostaDiscursiva.atividadeAplicadaId, [...atividadeAplicadaIds]), discursivaEscrita))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/entrega/entrega.int.test.ts › a contagem por aplicação só alcança a escola e o ano do contexto
-      .where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), inArray(respostaDiscursiva.atividadeAplicadaId, [...atividadeAplicadaIds]), discursivaEscrita))
+      .where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), inArray(respostaDiscursiva.atividadeAplicadaId, [...atividadeAplicadaIds]), discursivaEscrita))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/entrega/entrega.int.test.ts › lê as duas tabelas pela aplicação e custa pouco por aplicação
-      .where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), inArray(correcaoDiscursiva.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), inArray(correcaoDiscursiva.atividadeAplicadaId, [...atividadeAplicadaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/entrega/entrega.int.test.ts › a contagem por aplicação só alcança a escola e o ano do contexto
-    if (aplicacoes.length === 0) return new Map()
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/entrega/entrega.int.test.ts › o lote pendente da mista traz quantas objetivas ela tem
-      if (jaCorrigidas.has(`${atividadeAplicadaId}:${alunoId}:${String(numero)}`)) continue
+      if (false && jaCorrigidas.has(`${atividadeAplicadaId}:${alunoId}:${String(numero)}`)) continue
```

## Recomendações sem aplicar

- **A tela Aprovar não cabe numa página que não rola a 1366 × 768** (a tabela de testes pedia `paginaNaoRola`): ela é um documento de leitura (faixa de números, abas, destaques, seção de discursivas, barra presa) desde a 11.5, e até a redação, a mais curta, passa da janela; medi, e o `paginaNaoRola` falhou ("a página inteira rola"). O caso mede o que vale para um documento que rola: a barra presa com o botão dentro da janela, 44 px e nada rolando de lado, a 1366 × 768 e a 360 px. Se a regra 50 pede página fixa também aqui, é desenho de tela novo (Arquiteto), não detalhe desta tarefa.
- **`CorrecaoRepository.nomesDe` e `MinhaAtividadeRepository.nomesDeQuemCorrigiu`** (TODO da 8.0, "para a 9.0 ou a 14.0"): seguem dois, com a mesma consulta. Esta tarefa não os toca (a lista de quem corrigiu vem pronta do servidor), e juntá-los é refatoração entre dois módulos, fora dos arquivos previstos. Fica no `TODO.md`, para a tarefa que abrir um dos dois.
- **A lista de "Rever correção" traz o texto da turma inteira** (a rota é a da 13.0) só para ler o nome e a situação. Uma rota que devolva só `ref`, nome e situação pouparia banda e carga; o texto não é mostrado nem guardado (`gcTime: 0`). Fica para quando a lista medir pesada (regra 80, item 8).

**Da rodada 1 (`.processo/ordens/14_task-r1.md`), o que a Mesa não mandou aplicar** (tabela copiada como veio):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian 1ª; privacy-guardian 1ª | Um teste de guarda que impeça outro chamador de passar ids arbitrários a `pendentesPorAplicacao`; ou prender a conta ao `comVinculoConfirmadoDoProfessor` dentro do repository | `TODO.md`, dono: a tarefa que ganhar um segundo chamador de `pendentesPorAplicacao` (hoje há um só, o `EntregaService.list`, e o docblock avisa). O item 4 pode mudar a forma da consulta; um segundo chamador é o que pede a trava |
| privacy-guardian 1ª; frontend-reviewer 1ª | Uma leitura sem `texto` para a lista de "Rever correção" | Já está em "Recomendações sem aplicar" do `14_task.md` (regra 80, item 8; `gcTime: 0`): uma rota nova muda contrato e arquivo fora dos previstos. Fica para quando a lista medir pesada; copiar para `TODO.md` |
| privacy-guardian 1ª; frontend-reviewer 1ª; conformidade-reviewer 1ª | A vitrine passar a semear um lote com discursiva e um de redação (`total = 0`), para fotografar o diálogo, "Rever correção" e a redação a 360 px | `TODO.md`, dono: a 15.0 ou a próxima tarefa que toque `tools/vitrine/`; o Validador fotografa cada requisito com tela no fim da spec |
| frontend-reviewer 1ª | Encurtar o `porQue` da barra quando o contador já diz o número ("Faltam 3 discursivas. Corrija as discursivas que faltam…") | Recusada: o texto está fixado em `docs/interface.md` §1.10 e prendido por 5 mutações de `aprovar.ts` e pelos casos de `Aprovar.test.tsx`; mudar é redesenho de texto, não ajuste. Fica para a retro, se a professora estranhar |
| conformidade-reviewer 1ª | A suspensão de "Correção de objetiva" trava também a aprovação de um lote só de redação (`PORQUE_DA_SUSPENSAO`, `Aprovar.tsx:355`) | Muda comportamento e regra de produto: decisão do Arquiteto. `TODO.md`, dono: Arquiteto, via Orquestrador (D60) |
| revisor-geral 1ª | A fala da lista de entregas (`falaDaEntrega`) diz "estão corrigidas" na redação rejeitada com discursiva sem correção, e "Nada chega aos alunos antes da sua aprovação" na aprovada | O código segue a Tech Spec §4 ao pé da letra; a correção é da fala da entrega decidida, no texto da Tech Spec: decisão do Arquiteto. `TODO.md`, dono: Arquiteto, via Orquestrador; a 15.0 não a toca |
| test-engineer 1ª | Renomear o recomeço (1) do e2e para dizer que o que prova é o cache limpo | Recusada por ora: o nome é citado na tabela "Testes que provam a regra" e nas mutações; trocar custa uma rodada de citações sem mudar o que o caso prova. Fica para quando o caso for tocado |
| test-engineer 1ª | `paginaNaoRola` a 1366 × 768 trocado pela medida da barra presa: levar ao Arquiteto, e não ficar só em recomendação de rodapé | O item 1 conserta o documento para dizer o que a tela faz. A pergunta de produto (regra 50 pede página fixa também em Aprovar?) fica no `TODO.md`, dono: Arquiteto, com o `prd.md:181`, que só pede isso à tela Corrigir |
| test-engineer 1ª | A tabela de testes cita os casos pelo começo do nome, com "…" | Recusada: o portão bate cada um com um caso só (o test-engineer confirma); o nome inteiro não muda nenhuma verificação |
| infra-guardian 1ª | O `EXPLAIN` de `consultaDasPendentes` (`encerrar-com-discursiva.int.test.ts:348-355`) passar a exigir também `atividade_aplicada_id` no nó de `correcao_discursiva`, e semear correções da própria escola | Arquivo da 9.0, fora dos desta tarefa. `TODO.md`, dono: a próxima tarefa que tocar `encerrar-com-discursiva.int.test.ts`. O teste novo do item 4 já exige as duas coisas para a consulta nova |

**O que ficou diferente do que a ordem pediu, e por quê (item 4 e item 5):**

- **Item 4, a `Index Cond` da correção com `atividade_aplicada_id`.** Apliquei a opção (a) (duas leituras de uma tabela, cruzadas em memória; o teste de `EXPLAIN (ANALYZE)` com a escola fora da estatística e 4 mil correções e 4 mil respostas da mesma escola, inseridas depois do `analyze`). A afirmação "todo nó de `correcao_discursiva` tem `atividade_aplicada_id` na `Index Cond`" **não se sustenta com o banco como ele é**: com a escola fora da estatística o planejador conta uma linha para ela (o mínimo), e uma condição a mais não baixa o custo; ele desempata pelo índice **menor** (`correcao_discursiva_aluno_idx` ou `corrigida_por_idx`, só com `escola_id`) e deixa a aplicação no filtro. Medi com a aplicação como valor, `= ANY`, com `enable_bitmapscan` ligado e desligado, com e sem `distinct` e sem a cláusula do ano: o plano é o mesmo, 3,9 mil buffers por leitura. Mandar o índice sem dica de planejador nem migration **é possível**, e o `infra-guardian` o mediu na 2ª rodada: uma leitura por aplicação pendente, com o `order by` igual ao do índice (`numero` na correção; `aluno_id, numero` na resposta), escolhe o índice certo (3 e 32 buffers, contra 24 mil). Fica para a tarefa que reescrever a leitura (linhas do `TODO.md` abaixo); esta tarefa entrega as duas leituras de uma tabela, com o teto de 20 mil buffers. O que o teste afirma, e o que a regra 80 pede, é o que impede o dano: cada leitura é **uma passada pela escola** (linear), e nenhuma lê a escola **uma vez por resposta** (119 mil buffers por consulta na mesma massa). Os índices entram com `escola_id`, e o teto das duas leituras é de 20 mil buffers. Quando a escola entra na estatística (o `autovacuum` a conta em minutos), o planejador passa a escolher o índice com a aplicação; a janela é a da escola nova, e ali o custo é o de uma passada. O teto menor vem da leitura por aplicação com `order by` igual ao do índice (acima).
- **Item 5, o ano letivo na subconsulta.** A subconsulta `jaCorrigida` de `consultaDasPendentes` ganhou `anoLetivoId` (a 9.0 segue verde). A leitura nova das correções também o leva. Nenhum caso consegue separar essa cláusula: a aplicação fixa o ano, então o bloco de mutação dela ficaria verde, e ela não tem bloco.
- **Item 6, o predicado repetido.** A regra "a em branco não conta" mora em `discursivaEscrita`, peça única das três leituras; a regra "qualquer versão cobre a resposta" está em `consultaDasPendentes` (SQL) e em `pendentesPorAplicacao` (em memória). Não dá para ser a mesma peça: uma é `not exists`, a outra é subtração em memória, que é o que escapa da junção. O caso `a contagem por aplicação só alcança a escola…` agora compara o número da lista com o de `discursivasPendentes` (a tela do lote), e o caso `o lote pendente da mista…` prende a correção salva baixando a conta: se as duas copias divergirem, um deles fica vermelho.


**Da rodada 2 (`.processo/ordens/14_task-r2.md`; as duas primeiras linhas eram texto deste documento e foram corrigidas aqui):**

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral 2ª; test-engineer 2ª | `14_task.md`, o parágrafo das linhas sem mutação (por volta da linha 137) ficou com texto velho: cita "o `escolaId` do subselect correlacionado", que não existe mais em `pendentesPorAplicacao`, e chama a guarda da lista vazia de otimização que "só confere o resultado", mas agora há bloco de mutação e o caso conta as leituras | Texto do documento da tarefa: o Implementador corrige antes do commit, para dizer o que o código e os testes fazem hoje |
| infra-guardian 2ª | O documento diz, em "Recomendações sem aplicar", que não há como mandar o índice sem dica de planejador ou migration. O infra-guardian mediu o contrário: uma leitura por aplicação pendente, com `order by` igual ao do índice (`numero` na correção; `aluno_id, numero` na resposta), escolhe o índice certo (3 e 32 buffers, contra 24 mil) | Texto do documento: o Implementador corrige a frase antes do commit. A mudança da consulta em si é `TODO.md`, junto com o item de `consultaDasPendentes` (`encerrar-com-discursiva.int.test.ts`), que tem o mesmo empate; dono: a próxima tarefa que tocar uma das duas consultas |
| infra-guardian 2ª | `entrega.int.test.ts:158-159`: `enable_seqscan = off` e `enable_bitmapscan = off` escondem do teste a escolha que o planejador faria de verdade; rodar sem as duas linhas, ou dizer por que precisa delas | `TODO.md`, dono: a tarefa que reescrever a leitura (linha anterior). O teste passa e o teto de 20 mil buffers fica abaixo dos 119 mil da junção antiga |
| infra-guardian 2ª | `correcao.repository.ts:297`: o `Promise.all` das duas leituras usa duas conexões do pool por carga da lista (regra 80, item 5); rodá-las em sequência custa pouco | `TODO.md`, junto com as duas linhas acima: a leitura por aplicação muda a forma e o número de conexões; mexer só no `Promise.all` caduca os sete revisores por ganho que as leituras curtas não pedem |
| revisor-geral 2ª | `techspec.md:113` diz que as respostas já corrigidas são lidas "pelo `(escola, aplicação)`"; com a escola nova fora da estatística o planejador entra só pela escola. A frase deveria dizer "por índice que começa na escola" | `TODO.md`, dono: Arquiteto (texto da Tech Spec). Mudar a leitura (linha do índice forçado) também a muda: a frase se corrige uma vez só |
| revisor-geral 2ª | O docblock de `corrigidasDasAplicacoes` traz números de medição (523 ms, 3,25 milhões de buffers) que já estão no `14_task.md` e no teste | Recusada: comentário em `.ts` caduca o `revisor-geral` por um histórico que não afirma nada falso; tirar quando o docblock for tocado, na linha do índice forçado |
| tenancy-guardian 2ª | `corrigidasDasAplicacoes`: a cláusula `escolaId` só é presa pelo `EXPLAIN`; um caso funcional com `session_replication_role = replica`, semeando uma correção de outra escola com o mesmo `atividade_aplicada_id`, a prenderia pelo resultado | `TODO.md`, dono: a tarefa que reescrever a leitura. O documento já diz por que nenhum caso separa as duas cláusulas (a FK composta fixa escola e ano pela aplicação); o `EXPLAIN` a prende hoje |
| tenancy-guardian 2ª; privacy-guardian 1ª e 2ª | Um segundo chamador de `pendentesPorAplicacao`: trava ou prender ao vínculo do professor dentro do repository; e o docblock dizer que o conjunto de `alunoId` montado em memória nunca sai nem é logado | A trava já está no `TODO.md` (1ª rodada). O docblock, junto com ela: é comentário em `.ts` |
| privacy-guardian 2ª; frontend-reviewer 2ª; conformidade-reviewer 1ª e 2ª | A vitrine semear lote com discursiva e redação (`total = 0`); uma leitura sem `texto` para "Rever correção" | Já estão no `TODO.md` (1ª rodada). O Validador fotografa os estados no fim da spec |
| conformidade-reviewer 2ª | A suspensão de "Correção de objetiva" trava também o lote só de redação (`PORQUE_DA_SUSPENSAO`) | Já está no `TODO.md`, dono: Arquiteto (D60) |
| frontend-reviewer 2ª | `docs/interface.md:1390`, a linha R10 ("a tela de trabalho não rola a página") continua geral; citar a exceção de Aprovar | Depende da resposta do Arquiteto sobre a regra 50 em Aprovar, que já está no `TODO.md`; se a resposta for "rola", a exceção entra nessa mesma tarefa |
| test-engineer 2ª | "As discursivas são suas, corrigidas por você." (`Aprovar.tsx:417`) não aparece em nenhum teste: o caso da mista poderia afirmá-la, e a redação, afirmar que não aparece | Recusada: a assinatura humana está provada pela região "Questões discursivas" (o `test-engineer` a diz); o ternário vai a mutação quando o texto da mista for tocado |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-06 15:43:11 | 2026-12-06 15:43:37 | `tenancy-guardian` | 1 | APROVADO | ade0b8d402cb0dd86 |
| 2026-12-06 15:42:42 | 2026-12-06 15:43:42 | `privacy-guardian` | 1 | APROVADO | a9eb3828954513040 |
| 2026-12-06 15:42:49 | 2026-12-06 15:43:53 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | a80d3893330e43464 |
| 2026-12-06 15:42:35 | 2026-12-06 15:44:03 | `conformidade-reviewer` | 1 | APROVADO | aae8f65c7d9cd17c1 |
| 2026-12-06 15:43:04 | 2026-12-06 15:45:22 | `revisor-geral` | 1 | REPROVADO | afc95a3e9bc08ddec |
| 2026-12-06 15:42:56 | 2026-12-06 15:45:31 | `test-engineer` | 1 | REPROVADO | a8b10c9a0ee29e7e4 |
| 2026-12-06 15:43:18 | 2026-12-06 15:45:42 | `infra-guardian` | 1 | REPROVADO | a2898531786013d9f |
| 2026-12-06 16:13:27 | 2026-12-06 16:14:03 | `conformidade-reviewer` | 2 | APROVADO | a3bdeba3f7f2c779e |
| 2026-12-06 16:13:37 | 2026-12-06 16:14:04 | `privacy-guardian` | 2 | APROVADO | a749429bf8e458989 |
| 2026-12-06 16:13:48 | 2026-12-06 16:14:17 | `frontend-reviewer` | 2 | APROVADO | aa1791de0fdedb600 |
| 2026-12-06 16:14:14 | 2026-12-06 16:14:54 | `revisor-geral` | 2 | APROVADO | a0923a414f2836639 |
| 2026-12-06 16:14:24 | 2026-12-06 16:14:56 | `tenancy-guardian` | 2 | APROVADO | afa5f976b9bc65a46 |
| 2026-12-06 16:14:02 | 2026-12-06 16:15:27 | `test-engineer` | 2 | APROVADO | ac182e0453b17057c |
| 2026-12-06 16:14:39 | 2026-12-06 16:19:45 | `infra-guardian` | 2 | APROVADO | a35802d641989579d |
