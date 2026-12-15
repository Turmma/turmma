# Tarefa 13.0 — Tela do aluno: o resultado da discursiva no papel

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 8.0, 12.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`, `conformidade-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `infra-guardian`
**Porte:** pequeno

## Objetivo

O aluno vê, na prova no papel, "Sua resposta está na folha que você entregou.", a rubrica com o nível e a devolutiva, e "Você não respondeu esta questão." na em branco, sem "0 de 0".

## Contexto necessário

- `techspec.md` §4 (`meu-diagnostico`), §9 (Aluno)
- `prd.md` RF5
- `cenarios.md` §6 (Resultado do aluno; os leitores: `Atividade.tsx` do aluno, "Prova no papel · 2 discursivas")
- `.claude/rules/50` (tela), `docs/interface.md` (a seção "Discursiva e redação"); a 1366 × 768 sem a página rolar (`paginaNaoRola`, `e2e/support/coordenacao.ts`), 360 px sem rolagem lateral, alvos de 44 px, `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts`)
- Código: `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx`

## Subtarefas

- [x] 13.1 — O resultado com `texto` nulo, o nível, a devolutiva; em branco; nenhum "0 de 0"
- [x] 13.2 — `docs/interface.md`
- [x] 13.3 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx` | alterado |
| `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` | alterado |
| `apps/web/src/areas/aluno/Atividade.tsx` | alterado |
| `e2e/aluno-prova-no-papel.spec.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §6 Resultado do aluno | unidade de tela | os textos da linha do §6: a frase da folha, o nível marcado, a devolutiva, "Corrigida por" | o `texto` nulo contra o `texto: ""` da online: só o nulo ganha a frase e o "Sua resposta" | `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` › `com o texto nulo`, `o texto vazio não é o nulo`; `e2e/aluno-prova-no-papel.spec.ts` › `"Sua resposta está na folha que você entregou."` |
| em branco e nível sem devolutiva | unidade de tela | "Você não respondeu esta questão." sem a frase da folha e sem rubrica; o nível sem devolutiva mostra só o nível | a em branco no papel tem `texto` nulo, como a respondida: só `emBranco` as separa | `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` › `e não a frase da folha`, `o nível sem devolutiva mostra só o nível` |
| `texto: null` | unidade de tela | sem bloco de resposta vazio | `null` difere de `""`; a seção tem um parágrafo só, o da frase | `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` › `com o texto nulo`, `o texto vazio não é o nulo` |
| a pendente | unidade de tela | a versão que a API não manda não aparece: só a frase da folha | `correcao: null` com `texto` nulo e `emBranco` falso (a aprovação reaberta ou ainda não feita) | `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` › `a versão que a API não manda` |
| o leitor `Atividade.tsx` | unidade de tela e e2e | o título do cartão do fim conta as discursivas ("Prova no papel · 24/11 · 2 discursivas"), nunca "0 de 0", "Você respondeu" nem "Enviada em"; sem discursiva, o título é o rótulo de sempre | total de objetivas zero com duas discursivas; a prova sem o campo `discursivas`; uma redação sozinha e a redação com outra discursiva | `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` › `só de discursivas, o diagnóstico tem total zero`, `uma redação só diz`, `a mista no papel`; `apps/web/src/areas/aluno/atividade.test.ts` › `o título do cartão do fim conta as discursivas`; `e2e/aluno-prova-no-papel.spec.ts` › `"Sua resposta está na folha que você entregou."` |
| recomeço | e2e | o segundo aluno no mesmo computador, sem recarregar, com a resposta atrasada do primeiro presa | a leitura do `meu-diagnostico` da Ana presa e solta depois de a Bia estar com o resultado dela na tela, com devolutivas diferentes | `e2e/aluno-prova-no-papel.spec.ts` › `recomeço: a leitura do resultado da Ana` |
| estados | unidade de tela | carregando, vazio (a espera da aprovação) e erro | o `404` do diagnóstico é a espera, e o `429` é o erro com "Tentar de novo" que traz o resultado | `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` › `carregando, aguardando a aprovação e erro` |
| 360 px, 1366 × 768, 44 px, `VOCABULARIO_DE_NOTA` | e2e e unidade de tela | a página não rola a 1366 × 768, nada rola de lado a 360 px, o "Voltar" tem 44 px, nenhum vocabulário de nota | a rubrica 6 × 6 (a maior que a tela aceita) nas duas discursivas da Bia, que abre as duas rubricas (a segunda da Ana está em branco e não mostra rubrica); `VOCABULARIO_DE_NOTA` sobre o texto do `main` e, na unidade, sobre o resultado inteiro | `e2e/aluno-prova-no-papel.spec.ts` › `com a rubrica no teto (6 × 6)`, `"Sua resposta está na folha que você entregou."`; `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` › `só de discursivas, o diagnóstico tem total zero` |

## Como testar

- Unidade: `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx`.
- E2E: `e2e/aluno-prova-no-papel.spec.ts`; peças em `e2e/support/aluno.ts` (`mockAlunoApi`).
- Comando: `npx vitest run apps/web/src/areas/aluno/discursiva/` e `node tools/ci/e2e.ts --manter-ambiente e2e/aluno-prova-no-papel.spec.ts`.
- **Telas** (`aluno`): `/atividades/:atividadeAplicadaId` da prova no papel aprovada, com nível, sem devolutiva e em branco. Mockup: nenhum.

## Autoconferência

As treze perguntas, respondidas antes de codar e conferidas depois do código.

1. **Mutação de cada cláusula.** Cada linha de produção do diff tem bloco em "Mutações" (o `--faltando` abre a seção): o `texto === null`, os três ramos do "Sua resposta"/"Seu texto" (o rótulo, o título e o parágrafo), a ordem do `emBranco` antes da folha, a frase fixa, o `length === 0` e os dois termos do `soRedacao` do título do cartão, o singular da contagem e o `?? []` do cartão. O `item.texto === null` não tem mutante equivalente: `texto` nunca é `undefined` no contrato.
2. **O texto novo já aparece na tela?** `grep -rln` de "Sua resposta está na folha" e "Seu texto" em `e2e/` e `apps/web/src`: só `e2e/aluno-prova-no-papel.spec.ts` (os casos novos), os testes de unidade da pasta do aluno e `docs/interface.md` citam (os `docs/aia/ouro*` têm "Seu texto" em outro sentido); nenhum outro spec de e2e conta "Seu texto", e rodei a pasta `apps/web/src/areas/aluno/` inteira na unidade (530 casos verdes).
3. **"O que distingue" está no teste?** Sim: o `texto` nulo contra o `""`, a em branco contra a respondida (as duas com `texto` nulo), o `correcao: null` contra a aprovada, a prova sem o campo `discursivas` contra a com duas, a redação sozinha contra a redação com outra discursiva, e na recomeço a devolutiva da Ana contra a da Bia.
4. **Alguma checagem anterior responde antes?** No e2e, a prova só de discursivas precisa de `encerrar` (o lote nasce) e de uma discursiva lançada por aluno antes do `aprovar`: sem isso a rota `meu-diagnostico` responde `404` e o caso ficaria no "aguardando" sem provar o resultado; o `lancarAMaoDe(…, [])` marca a presença, como a 12.0. Na unidade, o caso do `404` lê a mensagem de espera, e não a ausência do resultado sozinha.
5. **A asserção olha o resultado?** As ausências (`queryByRole … toBeNull`, `not.toContain('na folha')`) vêm depois do positivo na mesma cena (a seção achada com `findByRole`, o parágrafo único da seção e os parágrafos do cartão conferidos por `toEqual`); o "sem bloco vazio" é o conteúdo exato dos `p` da seção, e não a ausência de um elemento. A asserção antiga `queryByText(/0 de 0/)` da porta (11.0, recomendação do `test-engineer`) passa a olhar o texto da página inteira (`\d+ de \d+`).
6. **Guarda nova?** Nenhuma: não se aplica.
7. **Comentário que afirma o que o código não faz?** Conferi o docblock de `FALA_DA_RESPOSTA_NA_FOLHA` e o de `tituloDoCartaoDoPapel` (atividade.ts) e o de `RespostaDoAluno`; `grep` de "Seu texto" e "0 de 0" em `apps/web/src/areas/aluno` e `docs/interface.md`: cada ocorrência é a do online, ou a do "nunca".
8. **A divergência cria regra e diz a verdade?** Uma linha, escrita no `techspec.md` §9 (Aluno) e no `cenarios.md` §6 antes dos revisores (o primeiro desenho, uma linha a mais no cartão, fez a página rolar 32 px a 1366 × 768 no e2e, e a contagem foi para o título); o `prd.md` (RF5) não fala do cartão, e não diz o contrário.
9. **Peça que já existe?** `FALA_DA_DISCURSIVA_EM_BRANCO`, `textoDeQuemCorrigiu`, `tituloDaDiscursiva` e `formatQuantity` vêm de `atividade.ts` e de `format.ts`; a frase e a contagem novas moram ao lado delas, e a tela as importa.
10. **Operação em paralelo?** A resposta atrasada de um aluno que chega depois de outro estar na tela é o caso de recomeço do e2e (a leitura do `meu-diagnostico` presa com `page.route` e solta depois); o resto é leitura sem escrita.
11. **Isolamento e coluna "Caso".** Tela, sem repository novo: o isolamento do `meu-diagnostico` é o da 8.0. Cada linha da tabela tem o caso que a prova.
12. **Guardiões.** `frontend-reviewer`: os estados (carregando, aguardando, erro), 360 px, 1366 × 768, alvo de 44 px no "Voltar", a frase em texto e não em cor; `conformidade-reviewer`: a IA não escreveu nada na seção (nenhuma assinatura de função nem selo), a devolutiva é da professora e nada é somado (`VOCABULARIO_DE_NOTA`); `privacy-guardian`: a tela não guarda nem pede o texto do aluno, só mostra o que a API manda.
13. **Medida que sustenta número da spec?** Não depende de medida: os 44 px e o "não rola" são os do `e2e` (a rubrica 6 × 6, o pior caso).

## Arquivos além dos previstos

| Arquivo | Porquê |
|---|---|
| `apps/web/src/areas/aluno/atividade.ts` e `atividade.test.ts` | a frase da folha e o título do cartão com a contagem moram ao lado das falas que já existem (`FALA_DA_DISCURSIVA_EM_BRANCO`) |
| `apps/web/src/areas/aluno/Atividade.test.tsx` | a asserção da 11.0 que não falhava em caso algum (`queryByText(/0 de 0/)`), recomendação do `test-engineer` destinada a esta tarefa |
| `e2e/support/atividade-db.ts` | `lancarDiscursivaDe` ganha a devolutiva (opcional), para o recomeço distinguir a Ana da Bia |
| `tasks/prd-assistente-e-papel-na-discursiva/techspec.md` e `cenarios.md` | a divergência, antes dos revisores |

## Fora do escopo desta tarefa

Nenhum endpoint: o `meu-diagnostico` é da 8.0.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| O cartão do fim da prova no papel soma ao rótulo a contagem das discursivas, no mesmo título ("Prova no papel · <dia> · 2 discursivas"), com o dia mantido | A linha do `cenarios.md` §6 diz "Prova no papel · 2 discursivas" sem dizer o que sai do dia; o rótulo com o dia é o da 18.0 (`docs/interface.md` seção 2) e some-lo tirava o dia que o aluno já via. A contagem entra no título, e não em linha nova: uma linha a mais fez a página rolar 32 px a 1366 × 768 (`e2e/aluno-prova-no-papel.spec.ts`, rubrica 6 × 6) | `techspec.md` §9 (Aluno), "Prova no papel · 24/11 · 2 discursivas"; `cenarios.md` §6, linhas "Leitores da estrutura estendida" e "Resultado do aluno"; `docs/interface.md` seção 2 (a prova no papel, do lado do aluno) |

## Mutações

`--faltando: 0 linhas (16 blocos, 0 motivos)`

Os blocos rodam na unidade: os de `atividade.ts` no `atividade.test.ts`, e os da tela no `ResultadoDaDiscursiva.test.tsx` (que também abre o `Atividade.tsx` do aluno, o cartão do fim). Os casos de e2e provam o mesmo na tela real, mas não são o vermelho de nenhum bloco.

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/atividade.test.ts › a frase da folha é a do cenário
- export const FALA_DA_RESPOSTA_NA_FOLHA = 'Sua resposta está na folha que você entregou.'
+ export const FALA_DA_RESPOSTA_NA_FOLHA = 'Sua resposta ficou na folha.'
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/atividade.test.ts › o título do cartão do fim conta as discursivas
-   if (discursivas.length === 0) return rotulo
+   if (discursivas.length === 99) return rotulo
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/atividade.test.ts › o título do cartão do fim conta as discursivas
-   const soRedacao = discursivas.length === 1 && discursivas[0]?.formato === 'redacao'
+   const soRedacao = discursivas[0]?.formato === 'redacao'
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/atividade.test.ts › o título do cartão do fim conta as discursivas
-   const soRedacao = discursivas.length === 1 && discursivas[0]?.formato === 'redacao'
+   const soRedacao = discursivas.length === 1
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/atividade.test.ts › o título do cartão do fim conta as discursivas
-   return `${rotulo} · ${soRedacao ? '1 redação' : formatQuantity(discursivas.length, 'discursiva', 'discursivas')}`
+   return `${rotulo} · ${formatQuantity(discursivas.length, 'discursiva', 'discursivas')}`
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/atividade.test.ts › o título do cartão do fim conta as discursivas
-   return `${rotulo} · ${soRedacao ? '1 redação' : formatQuantity(discursivas.length, 'discursiva', 'discursivas')}`
+   return `${rotulo} · ${soRedacao ? '1 redação' : formatQuantity(discursivas.length, 'discursivas', 'discursivas')}`
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › uma redação só diz
-   const titulo = noPapel ? tituloDoCartaoDoPapel(porta.janela, prova.discursivas ?? []) : prova.enviadaEm === null ? 'Quem dá a aula encerrou esta atividade' : 'Atividade enviada'
+   const titulo = noPapel ? tituloDoCartaoDoPapel(porta.janela, prova.discursivas ?? [{ formato: 'discursiva' }]) : prova.enviadaEm === null ? 'Quem dá a aula encerrou esta atividade' : 'Atividade enviada'
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › só de discursivas, o diagnóstico tem total zero
-   const titulo = noPapel ? tituloDoCartaoDoPapel(porta.janela, prova.discursivas ?? []) : prova.enviadaEm === null ? 'Quem dá a aula encerrou esta atividade' : 'Atividade enviada'
+   const titulo = noPapel ? tituloDoCartaoDoPapel(porta.janela, []) : prova.enviadaEm === null ? 'Quem dá a aula encerrou esta atividade' : 'Atividade enviada'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › com o texto nulo
-   const naFolha = item.texto === null
+   const naFolha = item.texto !== null
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › o texto vazio não é o nulo
-   const naFolha = item.texto === null
+   const naFolha = item.texto === null || item.texto === ''
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › com o texto nulo
-     <section aria-label={naFolha ? 'Sua resposta' : 'Seu texto'} className="flex min-w-0 flex-col gap-1">
+     <section aria-label="Seu texto" className="flex min-w-0 flex-col gap-1">
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › com o texto nulo
-       <h5 className="text-sm font-semibold text-sutil">{naFolha ? 'Sua resposta' : 'Seu texto'}</h5>
+       <h5 className="text-sm font-semibold text-sutil">Seu texto</h5>
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › o texto vazio não é o nulo
-       <h5 className="text-sm font-semibold text-sutil">{naFolha ? 'Sua resposta' : 'Seu texto'}</h5>
+       <h5 className="text-sm font-semibold text-sutil">Sua resposta</h5>
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › e não a frase da folha
-       {item.emBranco ? (
+       {item.emBranco && !naFolha ? (
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › com o texto nulo
-       ) : naFolha ? (
+       ) : false ? (
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › com o texto nulo
-         <p className="min-w-0 break-words text-tinta">{FALA_DA_RESPOSTA_NA_FOLHA}</p>
+         <p className="min-w-0 break-words text-tinta">{FALA_DA_DISCURSIVA_EM_BRANCO}</p>
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | `e2e/aluno-prova-no-papel.spec.ts`: `montarCenaDeDiscursivas` repete quase linha a linha o `montarCena`; juntar as duas num `montarCena` com parâmetros | Não é barata (refatora duas funções de setup do e2e, usadas em nove casos, sem mudar comportamento): `TODO.md`, para a tarefa futura que tocar `e2e/aluno-prova-no-papel.spec.ts` |
| frontend-reviewer (1ª) | "Corrigida por Professora sintética 1e5c8600" é nome de dado sintético do e2e; em produção sai o nome real | Sem ação: o próprio revisor diz que não é defeito |
| frontend-reviewer (1ª) | Incluir na vitrine uma prova no papel aprovada, com discursivas, para a validação refotografar | `TODO.md`, na entrada "(Telas do aluno, 3.0) A vitrine cheia semeia atividade aplicada" (`tools/vitrine/` está fora desta tarefa); a Mesa não pôde fotografar a tela nesta rodada e o Validador, no fim da spec, vai precisar dela: o Orquestrador deve saber antes da validação |
| frontend-reviewer (1ª) | Carregando e erro não aparecem em foto nem em e2e visual | Recusada: o próprio revisor conferiu os dois pelo caso `carregando, aguardando a aprovação e erro`, e a tela é só leitura; não bloqueia |
| frontend-reviewer (1ª) | Sem throttling de CPU e de rede nesta rodada; a rubrica de 6 critérios gera página longa a 360 px | Sem ação: informativo (tela de leitura sem imagem; rolagem vertical normal) |
| privacy-guardian (1ª) | A chave de `meuDiagnosticoQueryOptions` não traz o aluno; anotar para a retro se a limpeza do cache no logout tem teste de unidade, e não só o e2e de recomeço | Retro da spec (D86): o e2e `recomeço: a leitura do resultado da Ana` já prova a troca de conta; a limpeza em si é da casca do aluno, não desta tarefa |
| tenancy-guardian (1ª) | O recomeço prova isolamento só entre alunos da mesma escola; com mudança futura no cache, vale um caso com escolas diferentes | Recusada: a tarefa não mexe no cache e o isolamento entre escolas é o da 8.0; vale para a tarefa futura que mexer no cache da troca de sessão |
| conformidade-reviewer (1ª) | Com redação e outra discursiva, o título "· 2 discursivas" esconde a redação; decidir se vira "1 redação e 1 discursiva" | Recusada: o `cenarios.md` §6 e o `techspec.md` §9 já fixam o título (divergência resolvida na seção própria deste documento); o revisor diz que não fere a regra 70. Se produto quiser outro texto, é decisão de spec, e não de correção |
| infra-guardian (1ª) | nenhuma | — |
| test-engineer (2ª) | `e2e/aluno-prova-no-papel.spec.ts`: a ausência de `[data-assinatura]` e `[data-selo-ia]` vale para o resultado inteiro, certa só porque a prova da cena não tem objetiva; se a cena ganhar objetiva, restringir o seletor aos itens `[data-discursiva-corrigida]`; um comentário no caso evitaria a surpresa | Sem aplicar: o próprio revisor diz que vale só se a cena ganhar objetiva, e `montarCenaDeDiscursivas` cria a prova com 0 objetivas por construção; fica para a tarefa futura que mexer nessa cena (a do `TODO.md` que junta `montarCena` e `montarCenaDeDiscursivas`) |
| frontend-reviewer (2ª) | A vitrine sem prova no papel aprovada com discursivas; o título "· 2 discursivas" esconde a redação; nome sintético em "Corrigida por"; rubrica de 6 critérios gera página longa a 360 px | Repetem a 1ª rodada, que já tem destino acima (o da vitrine está no `TODO.md`, dono: Orquestrador, antes da validação da spec) |
| privacy-guardian, conformidade-reviewer, tenancy-guardian, revisor-geral, infra-guardian (2ª) | nenhuma nova | — |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 04:45:52 | 2026-12-15 04:46:09 | `infra-guardian` | 1 | APROVADO | a2d9a3fbe5c2cdcb5 |
| 2026-12-15 04:45:43 | 2026-12-15 04:46:09 | `frontend-reviewer` | 1 | APROVADO | a1769ff7bd144d5bb |
| 2026-12-15 04:45:42 | 2026-12-15 04:46:09 | `privacy-guardian` | 1 | APROVADO | a2f3b00db9731b262 |
| 2026-12-15 04:45:50 | 2026-12-15 04:46:10 | `tenancy-guardian` | 1 | APROVADO | ae021b921497a2d12 |
| 2026-12-15 04:45:44 | 2026-12-15 04:46:18 | `conformidade-reviewer` | 1 | APROVADO | a64213e917c04f1ee |
| 2026-12-15 04:45:48 | 2026-12-15 04:46:20 | `revisor-geral` | 1 | APROVADO | a263960155c864e5d |
| 2026-12-15 04:45:46 | 2026-12-15 04:47:27 | `test-engineer` | 1 | APROVADO | ac125e702cb1c2622 |
| 2026-12-15 05:07:30 | 2026-12-15 05:07:47 | `frontend-reviewer` | 2 | APROVADO | adb5a712dd99cdcbc |
| 2026-12-15 05:07:29 | 2026-12-15 05:07:48 | `privacy-guardian` | 2 | APROVADO | a75da256bc10e34dc |
| 2026-12-15 05:07:34 | 2026-12-15 05:07:50 | `conformidade-reviewer` | 2 | APROVADO | ae5f7aabe5a712862 |
| 2026-12-15 05:07:46 | 2026-12-15 05:07:56 | `tenancy-guardian` | 2 | APROVADO | ad1b6252a7902548b |
| 2026-12-15 05:07:50 | 2026-12-15 05:07:58 | `infra-guardian` | 2 | APROVADO | a71a9c7b246eff546 |
| 2026-12-15 05:07:42 | 2026-12-15 05:08:06 | `revisor-geral` | 2 | APROVADO | ae7e6f94568ab7b00 |
| 2026-12-15 05:07:38 | 2026-12-15 05:08:18 | `test-engineer` | 2 | APROVADO | adc1e03ccca6f7520 |
