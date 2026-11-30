# Tarefa 16.0 — Conferência da dúvida e as duas leituras do `409`

**Funcionalidade:** prova-no-papel · **Depende de:** 15.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

A folha com dúvida abre a conferência com o recorte da linha, e só o professor escolhe a letra, "Em branco" ou "Anulada";
a folha já lida com outras marcas mostra as duas leituras, e "Usar a nova" manda `substituir`.

## Contexto necessário

- `techspec.md` §5.4, §7b (a conferência é a validação humana), §9 "Leitura"
- `prd.md` RF8, RF11
- `cenarios.md` §1 RF11 (e2e); §5 "Conferência", "Duas leituras"; §6
- `docs/interface.md` 1.9 (12.0): conferir contra a tela; diferença vira divergência
- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx` e `fila-de-envio.ts` (15.0)
- **O recorte da 14.0** (`QuestaoLida.recorte`, RGBA, chega à thread principal por `postMessage`): fica só na memória, por folha: o de uma questão sai quando ela é resolvida, e o resto sai quando a folha sobe, é largada (lida de novo sem dúvida) ou é recusada, ou quando a leitura termina (`techspec.md` §9 (b)); nunca vira `toDataURL` em
  atributo, URL ou armazenamento do navegador (privacy-guardian); e a letra que o professor confirma é a única que vira resposta corrigida (conformidade-reviewer)

## Subtarefas

- [x] 16.1 — `Conferencia`: o recorte com nome acessível, as seis escolhas e "Confirmar"; a questão escolhida vai com
  `conferida: true`, as outras `false`
- [x] 16.2 — `DuasLeituras`: "Esta folha já foi lida com outras marcas.", lado a lado (empilhadas a 360 px), "Ficar com a
  anterior" e "Usar a nova"
- [x] 16.3 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx`, `apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx` | novos |
| `apps/web/src/areas/professor/prova-no-papel/DuasLeituras.tsx`, `apps/web/src/areas/professor/prova-no-papel/DuasLeituras.test.tsx` | novos |
| `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx` | alterado |
| `e2e/professor-conferencia.spec.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| o recorte e as seis escolhas | unidade (tela) | os textos do §5 | — | `apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › as seis escolhas, nesta ordem` |
| confirmar | unidade (tela) | `conferida: true` só na questão conferida | duas questões, uma conferida | `apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › a letra lida e o branco lido saem`; `apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › confirmar a única dúvida sobe a folha inteira`; `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › confirmar a única dúvida sobe a folha`; `e2e/professor-conferencia.spec.ts › a folha com dúvida abre o recorte com as seis escolhas` |
| nome do recorte | unidade (tela) | "Questão 7 da folha de <nome>" | — | `apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › o recorte tem nome acessível` |
| o recorte nunca vira texto, URL nem arquivo | unidade (tela) | nem `toDataURL`, nem `toBlob`, nem URL de objeto, nem `<img>`; nada em `localStorage` e `sessionStorage` | — | `apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › a imagem nunca vira texto, URL nem arquivo`; `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › confirmar a única dúvida sobe a folha`; `e2e/professor-conferencia.spec.ts › a folha com dúvida abre o recorte com as seis escolhas` |
| foco preso e devolvido ao fechar | e2e | — | — | `e2e/professor-conferencia.spec.ts › o foco fica preso na conferência`; `apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › fechada, devolve o foco a quem a abriu` |
| erro ao confirmar | unidade (tela) | "Não foi possível salvar…" | — | `apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › o erro de gravar diz`; `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a API que não grava diz` |
| depois do `409`, as duas leituras | e2e | "Esta folha já foi lida com outras marcas." | as marcas do `409` na posição do caderno | `e2e/professor-conferencia.spec.ts › depois do 409, a anterior e a nova`; `apps/web/src/areas/professor/prova-no-papel/DuasLeituras.test.tsx › a frase, o aluno e as duas leituras`; `apps/web/src/api/client.test.ts › o 409 leva as marcas gravadas` |
| "Usar a nova" | e2e | o `PUT` leva `substituir: true` | — | `e2e/professor-conferencia.spec.ts › "Usar a nova" manda o PUT com`; `apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › "Usar a nova" manda as mesmas marcas com` |
| "Ficar com a anterior" | e2e | nenhum `PUT` | contado na rede | `e2e/professor-conferencia.spec.ts › "Ficar com a anterior" não manda PUT nenhum`; `apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › "Ficar com a anterior" não manda nada` |
| botões da conferência | e2e | 44 px, cada um | `ALVO_DE_TOQUE_PRINCIPAL_PX` | `e2e/professor-conferencia.spec.ts › as escolhas e os botões têm 44 px`; `e2e/professor-conferencia.spec.ts › depois do 409, a anterior e a nova` |
| 360 px: conferência em uma coluna; as duas leituras empilhadas | e2e (`celular`) | um caso cada | — | `e2e/professor-conferencia.spec.ts › as escolhas e os botões têm 44 px`; `e2e/professor-conferencia.spec.ts › depois do 409, a anterior e a nova` |
| 360 px sem rolagem horizontal | e2e (`celular`) | `paginaNaoRola` | — | `e2e/professor-conferencia.spec.ts › as escolhas e os botões têm 44 px`; `e2e/professor-conferencia.spec.ts › depois do 409, a anterior e a nova` |
| cabe a 1366 × 768 | e2e | `paginaNaoRola` | com a conferência aberta | `e2e/professor-conferencia.spec.ts › as escolhas e os botões têm 44 px` |
| `seriousViolations` | e2e | — | — | `e2e/professor-conferencia.spec.ts › as escolhas e os botões têm 44 px`; `e2e/professor-conferencia.spec.ts › depois do 409, a anterior e a nova` |
| recomeço: falha com a conferência aberta | e2e | o erro sai ao abrir a próxima | — | `e2e/professor-conferencia.spec.ts › recomeço: a falha de gravar com a conferência aberta` |
| recomeço: a próxima conferência | e2e | o recorte e a escolha da anterior não sobram | duas folhas com dúvida | `e2e/professor-conferencia.spec.ts › recomeço: a falha de gravar com a conferência aberta`; `e2e/professor-conferencia.spec.ts › a folha com duas dúvidas abre a segunda`; `apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › duas dúvidas: a primeira confirmada não manda nada` |
| recomeço: segunda pessoa | e2e | nada da anterior | — | `e2e/professor-conferencia.spec.ts › recomeço: quem sai da leitura com a folha em conferência`; `apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › a leitura que acaba leva o recorte da memória`; `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a sessão que troca com a conferência aberta` |
| recomeço: o `409` atrasado | e2e | não abre as duas leituras sobre outra folha | `page.route` | `e2e/professor-conferencia.spec.ts › recomeço: o 409 que chega depois de a conferência fechar`; `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o 409 que chega depois de a conferência fechar`; `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a troca que termina depois de a janela fechar` |
| a regra da conferência e da troca, sem DOM | unidade | só o professor escolhe; só a questão resolvida sai `conferida`; `anulada` só como escolha; a leitura que acaba leva tudo | duas questões em dúvida; duas folhas, uma "Lida" e outra "diferente" | `apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts` (o arquivo) |
| as marcas do `409` chegam ao erro e só valem se forem marcas | unidade | `ApiError.marcas` do envelope do `LEITURA_DIFERENTE`; o que não é marca vira "sem marcas" | uma por forma errada | `apps/web/src/api/client.test.ts › as marcas do LEITURA_DIFERENTE` |
| a validação à mão e o `marcaGravadaSchema` não se separam | unidade | `marcaGravada` do `client.ts` aceita e recusa o mesmo que o schema do `shared`, na mesma marca | uma marca válida e uma recusada por forma (letra, posição, tipo), com o teto do `shared` | `apps/web/src/api/client.test.ts › a validação do cliente e o `marcaGravadaSchema` concordam` |

## Como testar

- O helper de fotos da 15.0 (`e2e/support/professor/folhas.ts`) com uma folha de meia-lua (`generateFotoDeTeste`, 14.0)
- Foco preso: `apps/web/src/areas/professor/atividades/Estender.test.tsx`
- `node tools/ci/e2e.ts --manter-ambiente e2e/professor-conferencia.spec.ts`
- Telas: `professora`, "Ler folhas", uma foto com dúvida (a conferência) e a mesma folha com outras marcas (as duas leituras)

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 3: duas questões na folha, senão `conferida` em
todas passa.

Respostas do Implementador (30/11), antes de codar e conferidas depois:

1. **Mutações**: a seção "Mutações" tem um bloco por termo de cada condição nova (`client.ts`, `Conferencia.tsx`, `DuasLeituras.tsx`, `LeituraDeFolhas.tsx`, `conferencia-de-folhas.ts`, `leitura-de-folhas.ts`), o ternário e o `disabled` do JSX, e o motivo escrito do que fica sem bloco. O mutante que só derruba a renderização por exceção foi trocado por um que cai pela asserção (o `recorte` ao contrário, a janela que nunca abre).
2. **Texto na tela**: "Conferir", "Ver as duas leituras", "Leitura anterior mantida", "Escolha uma opção." e "Duas leituras" são novos; `grep -rln` em `e2e/` só os acha em `professor-conferencia.spec.ts`. "Não foi possível salvar. Tente de novo em instantes." já existia (`TEXTO_DO_ERRO_AO_SALVAR`). O spec da 15.0 foi rodado isolado depois de a tela ganhar os botões.
3. **O segundo dado**: a folha de teste tem três questões e **uma** em dúvida (a 1 ou a 2 ou a 3, conforme o caso), e outra com duas dúvidas; `conferida` sai `true` só na resolvida (`conferencia-de-folhas.test.ts`, `professor-conferencia.spec.ts`). Duas folhas, uma "Lida" e outra "diferente", para `usarANova` (`!estaDiferente`). Duas folhas com dúvida para o recomeço.
4. **Checagem anterior que responde antes**: a `Conferencia` só confirma com o recorte à vista e com a posição que é a primeira que falta; os casos de "descartada" cobrem cada guarda separada, e o e2e roda contra a API real (o `409` é o da API, não um `page.route`, menos no caso do `409` atrasado, que precisa segurar a resposta).
5. **Asserção de ausência**: "nenhum PUT" no e2e conta a rede com a tela parada (`await expect(...)` antes, `waitForTimeout(500)` depois no "Ficar com a anterior"); o "sem duas leituras sobre outra conferência" espera a linha da folha da Ana mostrar o botão "Ver as duas leituras" (o positivo) antes de negar o diálogo.
6. **Guarda nova**: nenhuma guarda de lint nem teste estrutural nesta tarefa.
7. **Comentários e docs**: o texto de `docs/interface.md` 1.9 e o parágrafo "Como construídas na 16.0" da techspec foram escritos olhando a tela feita; cada frase tem o caso que a prova na tabela acima. O docblock do `Conferencia.tsx` diz o que o código faz (sem recorte não há escolha; "Fechar" livre).
8. **Divergências**: as três linhas da tabela abaixo; a que muda uma regra (o `409` guardado em `ApiError.marcas`) tem teste próprio (`client.test.ts`) e está na techspec §9. O PRD não diz o contrário (RF11 pede as duas leituras lado a lado).
9. **Peça que já existe**: `Sheet` (painel e foco), `Button`, `OPCOES_DO_LANCAMENTO` e `TEXTO_DO_ERRO_AO_SALVAR` (13.0), `desfechoDoErro` (fila-de-envio). Nada copiado. Os auxiliares do e2e da 15.0 foram movidos para `e2e/support/professor/leitura.ts` e importados pelos dois specs.
10. **Duas ao mesmo tempo e fora de ordem**: duplo clique em "Confirmar" (`duas confirmações seguidas`) e em "Usar a nova" (`duas trocas ao mesmo tempo`) têm teste; o `409` que chega depois de a janela fechar tem a resposta segurada (`page.route` no e2e, promessa solta no jsdom), nos dois sentidos (conferência e duas leituras).
11. **Isolamento entre escolas**: sem repository nem migration, só tela; o isolamento dos `PUT` é o da 9.0 e já tem o caso. A coluna "Caso" da tabela tem o caso de cada linha, aberto e conferido.
12. **Guardiões**: `privacy-guardian` (o recorte só em memória, só pintado, nunca `toDataURL`, URL nem armazenamento; o `409` e as marcas não vão a log; nenhum nome nem código em armazenamento: `registrosDoNavegador` no e2e), `conformidade-reviewer` (só o professor escolhe; nenhum campo guarda proposta de IA; `anulada` só como escolha dele; a validação é a que a 9.0 registra) e `frontend-reviewer` (quatro estados, 44 px, 360 px, foco preso e devolvido, estado em texto e não só em cor, "Fechar" sempre livre). `achados/indice.md` foi lido: as linhas da 13.0 e 15.0 sobre foco devolvido e `409` atrasado viraram os casos de recomeço.

## Fora do escopo desta tarefa

A calibração do que vai à conferência (19.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| `apps/web/src/api/client.ts` (e o `client.test.ts`) mudam: `ApiError` ganha `marcas`, lidas à mão do envelope do `LEITURA_DIFERENTE` | A tela precisa das marcas que a API já tem para pôr a leitura anterior ao lado da nova (RF11); o `ApiError` só levava o código. Lidas sem o `zod`, para o primeiro carregamento não crescer (regra 50, item 1). Arquivo fora de "Arquivos previstos" | `techspec.md` §9 "A conferência e as duas leituras, como construídas na 16.0" (d) |
| A regra da conferência e da troca mora em `conferencia-de-folhas.ts` (novo), e `leitura-de-folhas.ts` só a monta; `marcasDaLeitura` passou a usar `marcasConferidas` | `createLeituraDeFolhas` passava do teto de 80 linhas por função do lint, e a regra nova (recorte, escolha, troca) tem lógica própria, provada sem DOM em `conferencia-de-folhas.test.ts`. Dois arquivos fora de "Arquivos previstos" | `techspec.md` §9 (b) |
| "Conferir" e "Ver as duas leituras" são botões da **linha** da folha, e a janela só abre por eles; o `409` da folha que a fila mandou não abre as duas leituras sozinho | A fila manda a folha sem a professora olhar, e uma janela que abre sozinha tomaria o foco no meio da leitura; a linha já diz "Esta folha já foi lida com outras marcas." e oferece o botão. O `409` da **confirmação** (a professora está na janela) abre as duas leituras na hora. Estado novo `mantida`: "Leitura anterior mantida: <nome>", conta como lida | `techspec.md` §9 (a) e (c); `docs/interface.md` 1.9; `cenarios.md` §5 (as linhas "Leitura", "Conferência" e "Duas leituras (`409`)") |
| Os auxiliares do e2e da 15.0 (`montarEscola`, `folhasDe`, `leiturasEnviadas`, `abrirALeitura`, `registrosDoNavegador` e os outros) foram para `e2e/support/professor/leitura.ts` | Os dois specs (15.0 e 16.0) montam a mesma escola; copiar 60 linhas seria a duplicação que o revisor pediria para tirar. O spec da 15.0 só mudou os imports | a coluna "Caso" desta tarefa |

## Mutações

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › uma posição que não é inteira
-const posicaoDoCaderno = (valor: unknown): valor is number => typeof valor === 'number' && Number.isInteger(valor) && valor >= 1 && valor <= MAXIMO_DE_QUESTOES_POR_ATIVIDADE
+const posicaoDoCaderno = (valor: unknown): valor is number => typeof valor === 'number' && valor >= 1 && valor <= MAXIMO_DE_QUESTOES_POR_ATIVIDADE
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › uma posição fora do caderno
-const posicaoDoCaderno = (valor: unknown): valor is number => typeof valor === 'number' && Number.isInteger(valor) && valor >= 1 && valor <= MAXIMO_DE_QUESTOES_POR_ATIVIDADE
+const posicaoDoCaderno = (valor: unknown): valor is number => typeof valor === 'number' && Number.isInteger(valor) && valor <= MAXIMO_DE_QUESTOES_POR_ATIVIDADE
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › acima do teto
-const posicaoDoCaderno = (valor: unknown): valor is number => typeof valor === 'number' && Number.isInteger(valor) && valor >= 1 && valor <= MAXIMO_DE_QUESTOES_POR_ATIVIDADE
+const posicaoDoCaderno = (valor: unknown): valor is number => typeof valor === 'number' && Number.isInteger(valor) && valor >= 1
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › um item que não é objeto
-const marcaGravada = (item: unknown): item is MarcaGravada => typeof item === 'object' && item !== null && 'posicao' in item && 'marca' in item && posicaoDoCaderno(item.posicao) && marcaDaFolhaConhecida(item.marca)
+const marcaGravada = (item: unknown): item is MarcaGravada => item !== null && 'posicao' in item && 'marca' in item && posicaoDoCaderno(item.posicao) && marcaDaFolhaConhecida(item.marca)
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › um item nulo
-const marcaGravada = (item: unknown): item is MarcaGravada => typeof item === 'object' && item !== null && 'posicao' in item && 'marca' in item && posicaoDoCaderno(item.posicao) && marcaDaFolhaConhecida(item.marca)
+const marcaGravada = (item: unknown): item is MarcaGravada => typeof item === 'object' && 'posicao' in item && 'marca' in item && posicaoDoCaderno(item.posicao) && marcaDaFolhaConhecida(item.marca)
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › uma posição fora do caderno
-const marcaGravada = (item: unknown): item is MarcaGravada => typeof item === 'object' && item !== null && 'posicao' in item && 'marca' in item && posicaoDoCaderno(item.posicao) && marcaDaFolhaConhecida(item.marca)
+const marcaGravada = (item: unknown): item is MarcaGravada => typeof item === 'object' && item !== null && 'posicao' in item && 'marca' in item && marcaDaFolhaConhecida(item.marca)
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › uma marca que a folha não conhece
-const marcaGravada = (item: unknown): item is MarcaGravada => typeof item === 'object' && item !== null && 'posicao' in item && 'marca' in item && posicaoDoCaderno(item.posicao) && marcaDaFolhaConhecida(item.marca)
+const marcaGravada = (item: unknown): item is MarcaGravada => typeof item === 'object' && item !== null && 'posicao' in item && 'marca' in item && posicaoDoCaderno(item.posicao)
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › o corpo é um texto
-const objetoErro = (corpo: unknown): object | undefined => (typeof corpo === 'object' && corpo !== null && 'erro' in corpo && typeof corpo.erro === 'object' && corpo.erro !== null ? corpo.erro : undefined)
+const objetoErro = (corpo: unknown): object | undefined => (corpo !== null && 'erro' in corpo && typeof corpo.erro === 'object' && corpo.erro !== null ? corpo.erro : undefined)
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › o corpo é nulo
-const objetoErro = (corpo: unknown): object | undefined => (typeof corpo === 'object' && corpo !== null && 'erro' in corpo && typeof corpo.erro === 'object' && corpo.erro !== null ? corpo.erro : undefined)
+const objetoErro = (corpo: unknown): object | undefined => (typeof corpo === 'object' && 'erro' in corpo && typeof corpo.erro === 'object' && corpo.erro !== null ? corpo.erro : undefined)
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › o `erro` é um texto
-const objetoErro = (corpo: unknown): object | undefined => (typeof corpo === 'object' && corpo !== null && 'erro' in corpo && typeof corpo.erro === 'object' && corpo.erro !== null ? corpo.erro : undefined)
+const objetoErro = (corpo: unknown): object | undefined => (typeof corpo === 'object' && corpo !== null && 'erro' in corpo && corpo.erro !== null ? corpo.erro : undefined)
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › o `erro` é nulo
-const objetoErro = (corpo: unknown): object | undefined => (typeof corpo === 'object' && corpo !== null && 'erro' in corpo && typeof corpo.erro === 'object' && corpo.erro !== null ? corpo.erro : undefined)
+const objetoErro = (corpo: unknown): object | undefined => (typeof corpo === 'object' && corpo !== null && 'erro' in corpo && typeof corpo.erro === 'object' ? corpo.erro : undefined)
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › o corpo não tem `erro`
-if (erro === undefined || !('codigo' in erro) || erro.codigo !== ErrorCode.LEITURA_DIFERENTE || !('marcas' in erro)) return undefined
+if (!('codigo' in erro) || erro.codigo !== ErrorCode.LEITURA_DIFERENTE || !('marcas' in erro)) return undefined
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › marcas no envelope de outro código
-if (erro === undefined || !('codigo' in erro) || erro.codigo !== ErrorCode.LEITURA_DIFERENTE || !('marcas' in erro)) return undefined
+if (erro === undefined || !('codigo' in erro) || !('marcas' in erro)) return undefined
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › marcas que não são lista
-return Array.isArray(erro.marcas) && erro.marcas.every(marcaGravada) ? erro.marcas : undefined
+return erro.marcas.every(marcaGravada) ? erro.marcas : undefined
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › uma marca que a folha não conhece
-return Array.isArray(erro.marcas) && erro.marcas.every(marcaGravada) ? erro.marcas : undefined
+return Array.isArray(erro.marcas) ? erro.marcas : undefined
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › o 409 leva as marcas gravadas
-if (!resposta.ok) throw new ApiError(codigoDaResposta(corpoDaResposta, resposta.status), esperaDaResposta(resposta), undefined, undefined, marcasDoEnvelope(corpoDaResposta))
+if (!resposta.ok) throw new ApiError(codigoDaResposta(corpoDaResposta, resposta.status), esperaDaResposta(resposta), undefined, undefined, undefined)
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/api/client.test.ts › o 409 leva as marcas gravadas
-if (!resposta.ok) throw new ApiError(codigoDaResposta(corpoDaResposta, resposta.status), esperaDaResposta(resposta), undefined, undefined, marcasDoEnvelope(corpoDaResposta))
+if (resposta.ok) throw new ApiError(codigoDaResposta(corpoDaResposta, resposta.status), esperaDaResposta(resposta), undefined, undefined, marcasDoEnvelope(corpoDaResposta))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › gravando: o botão
-<Button type="submit" form={formulario} disabled={salvando || recorte === undefined} className="min-h-11">
+<Button type="submit" form={formulario} disabled={recorte === undefined} className="min-h-11">
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › sem o recorte não há o que conferir
-<Button type="submit" form={formulario} disabled={salvando || recorte === undefined} className="min-h-11">
+<Button type="submit" form={formulario} disabled={salvando} className="min-h-11">
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › gravando: o botão
-{salvando ? 'Salvando…' : 'Confirmar'}
+{'Confirmar'}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › uma folha com mais de uma dúvida diz qual é
-if (ordem > 1) titulo.current?.focus()
+if (ordem > 2) titulo.current?.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › sem escolher não confirma
-if (escolhida === undefined) {
+if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › com uma dúvida só
-{total > 1 ? ` · ${String(ordem)} de ${String(total)}` : ''}
+{true ? ` · ${String(ordem)} de ${String(total)}` : ''}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › sem o recorte não há o que conferir
-{recorte === undefined ? (
+{recorte !== undefined ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › gravando: o botão
-<fieldset disabled={salvando || recorte === undefined} className="flex min-w-0 flex-col gap-1 rounded-controle border-2 border-borda p-3">
+<fieldset disabled={recorte === undefined} className="flex min-w-0 flex-col gap-1 rounded-controle border-2 border-borda p-3">
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › sem o recorte não há o que conferir
-<fieldset disabled={salvando || recorte === undefined} className="flex min-w-0 flex-col gap-1 rounded-controle border-2 border-borda p-3">
+<fieldset disabled={salvando} className="flex min-w-0 flex-col gap-1 rounded-controle border-2 border-borda p-3">
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › gravando: o botão
-{salvando ? 'Salvando as respostas…' : ''}
+{''}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › as seis escolhas, nesta ordem
-{faltou && <Alerta texto={TEXTO_DE_ESCOLHER_UMA_OPCAO} />}
+{true && <Alerta texto={TEXTO_DE_ESCOLHER_UMA_OPCAO} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › sem escolher não confirma
-{faltou && <Alerta texto={TEXTO_DE_ESCOLHER_UMA_OPCAO} />}
+{false && <Alerta texto={TEXTO_DE_ESCOLHER_UMA_OPCAO} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › as seis escolhas, nesta ordem
-{falhou && <Alerta texto={TEXTO_DO_ERRO_AO_SALVAR} />}
+{true && <Alerta texto={TEXTO_DO_ERRO_AO_SALVAR} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › o erro de gravar
-{falhou && <Alerta texto={TEXTO_DO_ERRO_AO_SALVAR} />}
+{false && <Alerta texto={TEXTO_DO_ERRO_AO_SALVAR} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › sem escolher não confirma
-useEffect(() => void alerta.current?.scrollIntoView?.({ block: 'nearest' }), [])
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/DuasLeituras.tsx
teste: apps/web/src/areas/professor/prova-no-papel/DuasLeituras.test.tsx › a frase, o aluno
-{difere && <span className="text-sutil"> · diferente</span>}
+{false && <span className="text-sutil"> · diferente</span>}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/DuasLeituras.tsx
teste: apps/web/src/areas/professor/prova-no-papel/DuasLeituras.test.tsx › que as duas leituras têm igual
-{difere && <span className="text-sutil"> · diferente</span>}
+{true && <span className="text-sutil"> · diferente</span>}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/DuasLeituras.tsx
teste: apps/web/src/areas/professor/prova-no-papel/DuasLeituras.test.tsx › a frase, o aluno
-{difere && <span className="text-sutil"> · diferente</span>}
+{difere && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/DuasLeituras.tsx
teste: apps/web/src/areas/professor/prova-no-papel/DuasLeituras.test.tsx › gravando, os dois botões
-{salvando ? 'Salvando…' : 'Usar a nova'}
+{'Usar a nova'}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/DuasLeituras.tsx
teste: apps/web/src/areas/professor/prova-no-papel/DuasLeituras.test.tsx › a frase, o aluno
-{falhou && (
+{true && (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/DuasLeituras.tsx
teste: apps/web/src/areas/professor/prova-no-papel/DuasLeituras.test.tsx › de gravar a troca
-{falhou && (
+{false && (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a folha com dúvida oferece
-if (linha.estado === 'conferir') {
+if (linha.estado === 'lida') {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a folha sem dúvida que a fila mandou
-if (linha.estado === 'diferente') {
+if (linha.estado === 'lida') {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a folha lida de novo sem dúvida com a conferência aberta
-if (semConferencia) aoFechar()
+if (false) aoFechar()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o 409 que chega depois de a conferência fechar
-if (!viva.current) return
+if (false) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a API que não grava diz
 if (!viva.current) return
 setSalvando(false)
-if (desfecho === 'erro') setFalhou(true)
+if (false) setFalhou(true)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o 409 depois da conferência abre
-else if (desfecho === 'diferente') aoAbrir('duas')
+else if (false) aoAbrir('duas')
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › as duas leituras fecham quando a folha deixa
-if (semLeituras) aoFechar()
+if (false) aoFechar()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › "Usar a nova" que falha diz o erro
 // Sem `viva`: o `aoFechar` desta janela só fecha a própria abertura, e o `setState` de uma tela que já saiu não faz nada.
 setSalvando(false)
-if (desfecho === 'erro') setFalhou(true)
+if (false) setFalhou(true)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a troca que termina depois de a janela fechar
-const fechar = useCallback((numero: number): void => definirAberta((atual) => (atual?.abertura === numero ? undefined : atual)), [])
+const fechar = useCallback((numero: number): void => definirAberta((atual) => (undefined)), [])
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a folha com dúvida oferece
-{aberta !== undefined && (
+{false && (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › confirmar a única dúvida
-return props.aberta.tipo === 'conferencia' ? <ConferenciaDaTela {...props} /> : <DuasLeiturasDaTela {...props} />
+return props.aberta.tipo !== 'conferencia' ? <ConferenciaDaTela {...props} /> : <DuasLeiturasDaTela {...props} />
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › a letra lida e o branco lido
-if (questao.leitura.resultado !== 'conferencia') {
+if (questao.leitura.resultado === 'sem') {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › a letra lida e o branco lido
-marcas.push({ posicao: questao.posicao, marca: questao.leitura.resultado === 'letra' ? questao.leitura.letra : 'branco', conferida: false })
+marcas.push({ posicao: questao.posicao, marca: 'branco', conferida: false })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › sem escolha deixa a folha sem corpo
-if (escolhida === undefined) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › sem as marcas no envelope
-if (anterior === undefined || nova === undefined || nome === undefined || !contexto.estaDiferente(codigo)) return undefined
+if (nova === undefined || nome === undefined || !contexto.estaDiferente(codigo)) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › deixa de ter duas leituras
-if (anterior === undefined || nova === undefined || nome === undefined || !contexto.estaDiferente(codigo)) return undefined
+if (anterior === undefined || nova === undefined || nome === undefined) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › duas trocas ao mesmo tempo
-if (contexto.encerrada() || marcas === undefined || nome === undefined || contexto.gravando.has(codigo) || !contexto.estaDiferente(codigo)) return 'descartada'
+if (contexto.encerrada() || marcas === undefined || nome === undefined || !contexto.estaDiferente(codigo)) return 'descartada'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › só a folha que está "diferente" troca
-if (contexto.encerrada() || marcas === undefined || nome === undefined || contexto.gravando.has(codigo) || !contexto.estaDiferente(codigo)) return 'descartada'
+if (contexto.encerrada() || marcas === undefined || nome === undefined || contexto.gravando.has(codigo)) return 'descartada'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › a troca no ar e a API em 503
 } catch (erro) {
-if (contexto.encerrada()) return 'descartada'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › deixou de ser desta prova
-if (desfechoDoErro(erro) !== 'fora_da_prova') return 'erro'
+if (true) return 'erro'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › "Usar a nova" que falha não grava
-if (desfechoDoErro(erro) !== 'fora_da_prova') return 'erro'
+if (false) return 'erro'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › não está "diferente" não troca nem mantém
-if (contexto.encerrada() || nome === undefined || !contexto.estaDiferente(codigo)) return
+if (contexto.encerrada() || nome === undefined) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › a folha com dúvida mostra a questão em foco
-if (resto.leitura.resultado === 'conferencia') {
+if (resto.leitura.resultado === 'sem') {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › ninguém escolhe sem ver
-if (recorte !== undefined) recortes.set(resto.posicao, recorte)
+recortes.set(resto.posicao, recorte as never)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › a confirmação no ar e a API em 409 ou em 503
 function desfechoDoErroDaConferencia(codigo: string, nome: string, erro: unknown): DesfechoDaConfirmacao {
-if (contexto.encerrada()) return 'descartada'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › a troca que estava no ar não marca nada
 return 'fora_da_prova'
 } finally {
 contexto.gravando.delete(codigo)
 }
-if (contexto.encerrada()) return 'descartada'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › a folha que a API recusou na confirmação
-if (desfecho !== 'diferente' && desfecho !== 'fora_da_prova') return 'erro'
+if (desfecho !== 'fora_da_prova') return 'erro'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › a folha que deixou de ser desta prova
-if (desfecho !== 'diferente' && desfecho !== 'fora_da_prova') return 'erro'
+if (desfecho !== 'diferente') return 'erro'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › a leitura que acaba com o PUT no ar
 return desfechoDoErroDaConferencia(codigo, nome, erro)
 } finally {
 contexto.gravando.delete(codigo)
 }
-if (contexto.encerrada()) return 'descartada'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › só a questão em foco se confirma
-if (contexto.encerrada() || pendente === undefined || nome === undefined || contexto.gravando.has(codigo) || pendente.faltam[0] !== posicao || !pendente.recortes.has(posicao)) return 'descartada'
+if (contexto.encerrada() || nome === undefined || contexto.gravando.has(codigo) || pendente.faltam[0] !== posicao || !pendente.recortes.has(posicao)) return 'descartada'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › duas confirmações seguidas
-if (contexto.encerrada() || pendente === undefined || nome === undefined || contexto.gravando.has(codigo) || pendente.faltam[0] !== posicao || !pendente.recortes.has(posicao)) return 'descartada'
+if (contexto.encerrada() || pendente === undefined || nome === undefined || pendente.faltam[0] !== posicao || !pendente.recortes.has(posicao)) return 'descartada'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › só a questão em foco se confirma
-if (contexto.encerrada() || pendente === undefined || nome === undefined || contexto.gravando.has(codigo) || pendente.faltam[0] !== posicao || !pendente.recortes.has(posicao)) return 'descartada'
+if (contexto.encerrada() || pendente === undefined || nome === undefined || contexto.gravando.has(codigo) || !pendente.recortes.has(posicao)) return 'descartada'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › ninguém escolhe sem ver
-if (contexto.encerrada() || pendente === undefined || nome === undefined || contexto.gravando.has(codigo) || pendente.faltam[0] !== posicao || !pendente.recortes.has(posicao)) return 'descartada'
+if (contexto.encerrada() || pendente === undefined || nome === undefined || contexto.gravando.has(codigo) || pendente.faltam[0] !== posicao) return 'descartada'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › duas dúvidas: a primeira confirmada
-if (pendente.faltam.length > 1) {
+if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
 },
-...(agendar === undefined ? {} : { agendar }),
+...({}),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
 },
 ...(agendar === undefined ? {} : { agendar }),
-...(sortear === undefined ? {} : { sortear }),
+...({}),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
 publish,
-...(agendar === undefined ? {} : { agendar }),
+...({}),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
 publish,
 ...(agendar === undefined ? {} : { agendar }),
-...(sortear === undefined ? {} : { sortear }),
+...({}),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
 const novas = comOEstadoDosEnvios(linhas(), fila.estadoDe)
-if (novas !== undefined) publish(novas)
+if (true) publish(novas)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a folha recusada
-if (doEnvio === 'recusada') return daCamera
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
-return doEnvio === 'esperando' || doEnvio === 'enviando' || repetida
+return doEnvio === 'enviando' || repetida
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
-return doEnvio === 'esperando' || doEnvio === 'enviando' || repetida
+return doEnvio === 'esperando' || repetida
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
-return doEnvio === 'esperando' || doEnvio === 'enviando' || repetida
+return doEnvio === 'esperando' || doEnvio === 'enviando'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
-lidas: linhas.filter((linha) => linha.estado === 'lida' || linha.estado === 'mantida').length,
+lidas: linhas.filter((linha) => linha.estado === 'mantida').length,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › "Ficar com a anterior" não manda nada
-lidas: linhas.filter((linha) => linha.estado === 'lida' || linha.estado === 'mantida').length,
+lidas: linhas.filter((linha) => linha.estado === 'lida').length,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
-emConferencia: linhas.filter((linha) => linha.estado === 'conferir' || linha.estado === 'diferente').length,
+emConferencia: linhas.filter((linha) => linha.estado === 'diferente').length,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
-emConferencia: linhas.filter((linha) => linha.estado === 'conferir' || linha.estado === 'diferente').length,
+emConferencia: linhas.filter((linha) => linha.estado === 'conferir').length,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
-naoEnviadas: linhas.filter((linha) => linha.estado === 'nao_enviada' || linha.estado === 'recusada').length,
+naoEnviadas: linhas.filter((linha) => linha.estado === 'recusada').length,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
-naoEnviadas: linhas.filter((linha) => linha.estado === 'nao_enviada' || linha.estado === 'recusada').length,
+naoEnviadas: linhas.filter((linha) => linha.estado === 'nao_enviada').length,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
-if (foto === undefined && linhas[0]?.estado === estado && linhas[0].aviso === aviso) return undefined
+if (linhas[0]?.estado === estado && linhas[0].aviso === aviso) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
-if (foto === undefined && linhas[0]?.estado === estado && linhas[0].aviso === aviso) return undefined
+if (foto === undefined && linhas[0].aviso === aviso) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
-if (foto === undefined && linhas[0]?.estado === estado && linhas[0].aviso === aviso) return undefined
+if (foto === undefined && linhas[0]?.estado === estado) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
-const mantidas = foto === undefined ? linhas.filter((linha) => linha.estado !== 'dica') : linhas
+const mantidas = true ? linhas.filter((linha) => linha.estado !== 'dica') : linhas
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
-return [{ id, estado, ...(aviso === undefined ? {} : { aviso }), ...(foto === undefined ? {} : { foto }) }, ...mantidas]
+return [{ id, estado, ...({}), ...(foto === undefined ? {} : { foto }) }, ...mantidas]
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
-return [{ id, estado, ...(aviso === undefined ? {} : { aviso }), ...(foto === undefined ? {} : { foto }) }, ...mantidas]
+return [{ id, estado, ...(aviso === undefined ? {} : { aviso }), ...({}) }, ...mantidas]
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › só a folha que está "diferente" troca
-estaDiferente: (codigo) => linhas.some((linha) => linha.codigo === codigo && linha.estado === 'diferente'),
+estaDiferente: (codigo) => linhas.some((linha) => linha.estado === 'diferente'),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › só a folha que está "diferente" troca
-estaDiferente: (codigo) => linhas.some((linha) => linha.codigo === codigo && linha.estado === 'diferente'),
+estaDiferente: (codigo) => linhas.some((linha) => linha.codigo === codigo),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
 const novas = comOAviso(linhas, proximoId++, estado, foto, aviso)
-if (novas !== undefined) publish(novas)
+if (true) publish(novas)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › a câmera que lê a folha enquanto ela é gravada
-if (contexto.gravando.has(codigo)) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a folha lida de novo sem dúvida com a conferência aberta
 }, [semConferencia, aoFechar])
-if (atual === undefined) return null
+if (false) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › as duas leituras fecham quando a folha deixa de estar
 }, [semLeituras, aoFechar])
-if (atual === undefined) return null
+if (false) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a mesma folha de novo
-if (deveEsperar(fila.estadoDe(codigo), assinaturas.get(codigo) === assinatura, foto === undefined)) return
+if (false) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › sem escolher não confirma
-{faltou && <Alerta texto={TEXTO_DE_ESCOLHER_UMA_OPCAO} />}
+{faltou && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › o erro de gravar
-{falhou && <Alerta texto={TEXTO_DO_ERRO_AO_SALVAR} />}
+{falhou && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/DuasLeituras.tsx
teste: apps/web/src/areas/professor/prova-no-papel/DuasLeituras.test.tsx › de gravar a troca diz
-{falhou && (
-<p role="alert" className="min-w-0 rounded-controle bg-erro-cx p-3 break-words text-erro">
-{TEXTO_DO_ERRO_AO_SALVAR}
-</p>
-)}
+{falhou && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a folha com dúvida oferece
-{aberta !== undefined && (
-<JanelaDaLeitura key={aberta.abertura} leitura={leitura} aberta={aberta} aoFechar={() => fechar(aberta.abertura)} aoAbrir={(tipo) => abrir(tipo, aberta.codigo)} focoDeReserva={focoDeReserva} />
-)}
+{aberta !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › o navegador sem contexto 2D do canvas
-if (contexto === null || contexto === undefined) return
+if (contexto === undefined) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
teste: apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx › o navegador sem contexto 2D do canvas
-if (contexto === null || contexto === undefined) return
+if (contexto === null) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a folha com dúvida oferece
-if (linha.codigo === undefined) return null
+if (true) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts › confirmar a única dúvida sobe a folha inteira
-if (marcas === undefined) throw new InvariantException('folha conferida sem escolha em todas as dúvidas')
+if (true) throw new InvariantException('folha conferida sem escolha em todas as dúvidas')
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a mesma folha de novo
-if (doEnvio === undefined) throw new InvariantException('folha na fila sem marcas')
+if (true) throw new InvariantException('folha na fila sem marcas')
```

**Sem bloco.** Cada termo abaixo foi tirado à mão (e a linha inteira, nas três que são só um `if`), com os testes da pasta rodando, e a mutação ficou **verde**: o termo não muda o comportamento, por um destes motivos.

- **Guarda de tipo repetida por outro termo da mesma linha** (`client.ts`). `(valor: unknown): valor is number => typeof valor === 'number'` repete o `Number.isInteger` que vem logo depois, que recusa o que não é número. `'posicao' in item`, `'marca' in item`, `'erro' in corpo`, `!('codigo' in erro)` e `!('marcas' in erro)` só estreitam o tipo para o `tsc`: sem eles o campo lido é `undefined`, e o termo seguinte da linha (`posicaoDoCaderno`, `marcaDaFolhaConhecida`, `isCodigoDeErro`, `erro.codigo !== ErrorCode.LEITURA_DIFERENTE`, `Array.isArray`) recusa o `undefined` do mesmo jeito. Os casos de forma ruim de `client.test.ts` valem com e sem eles.
- **Guarda de tipo do `ApiError`** (`conferencia-de-folhas.ts:88`). `erro instanceof ApiError`, `erro.codigo === ErrorCode.LEITURA_DIFERENTE` e `erro.marcas !== undefined` só decidem se há `marcas` para guardar, e o `ApiError` só carrega `marcas` quando o envelope é o do `LEITURA_DIFERENTE` (o `client.test.ts` prova que o de outro código as ignora): um erro de outra natureza não tem `marcas` e `guardarAnterior` não guarda nada, com o termo ou sem ele.
- **O nome da folha e as marcas vêm da mesma lista que deu o código** (`nome === undefined`, `nova === undefined`, `marcas === undefined`, `pendente === undefined`, `posicao === undefined`). O `Map.get` devolve `T | undefined` (`noUncheckedIndexedAccess`) e o `tsc` exige o estreitamento, mas nenhuma folha chega à conferência ou às duas leituras sem nome na lista nem sem as marcas que a leitura pôs; os casos que montam a tela sem uma delas (a folha que sai da lista, a sessão que troca) já caem no termo `contexto.encerrada()` ou em `estaDiferente`, que ficam cobertos pelos blocos acima. **O `pendente === undefined` só é redundante em `conferencia()`** (`pendente?.faltam[0]` já dá `posicao === undefined` quando não há conferência); em `confirmar` o mesmo termo **tem bloco** (o da linha `if (contexto.encerrada() || nome === undefined || contexto.gravando.has(codigo) || …`, vermelho em "só a questão em foco se confirma").
- **`contexto.encerrada()` na entrada de `usarANova`, `ficarComAAnterior` e `confirmar`** repete o que `encerrar` já fez: ele esvazia `marcasPorCodigo`, as conferências e as trocas, e os outros termos da linha leem exatamente isso (`marcas === undefined` e `!contexto.estaDiferente(codigo)` e, em `confirmar`, o `pendente === undefined`, que tem o bloco próprio acima). O `encerrada()` **depois** do `await`, que é o que decide a troca no ar, tem os blocos próprios acima.
- **Invariante que o código não alcança**: `if (marcas === undefined) throw new InvariantException('folha conferida sem escolha em todas as dúvidas')` (`send` só roda com a escolha de todas as dúvidas, porque `confirmar` só chega a ele na última), `if (doEnvio === undefined) throw new InvariantException('folha na fila sem marcas')` (a folha só entra na fila com marcas) e `if (linha.codigo === undefined) return null` (só as linhas `conferir` e `diferente` têm botão, e as duas têm código). São o que o `tsc` pede no lugar de um `!`. Os três blocos de polaridade (`if (true) …`) acima ficam vermelhos e provam que o ramo normal passa por elas; que elas disparem não tem caso, porque nenhum estado as monta.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| frontend-reviewer (1ª) | "1 lidas" fica errado no singular (`leitura-de-folhas.ts:55`) | `TODO.md`. O texto é da 15.0 e está citado em `docs/interface.md`, no `cenarios.md` §5 e em e2e da 15.0 e da 16.0 (`1 lidas · 0 em conferência · 0 não enviadas`); mexer é mudar texto de tela em vários specs |
| frontend-reviewer (1ª) | Mostrar o nome da prova em "Duas leituras" | `TODO.md`. A tela de leitura não carrega o título da prova hoje; ler o RF11 do PRD antes de decidir (se pedir, vira tarefa) |
| frontend-reviewer (1ª) | Fotografar "Leitura anterior mantida" | Validador. Fotografa cada requisito com tela no fim da spec |
| frontend-reviewer (1ª) | "Sem câmera. Escolha as fotos…" na foto | Recusada: é o ambiente do teste (sem câmera), o texto é o do `cenarios.md` §5 e o código trata a câmera negada |
| conformidade-reviewer (1ª) | Marcar na "Leitura nova" a questão "conferida por você" | `TODO.md`. É texto de tela novo; o requisito de produto (RF11 e `cenarios.md` §5) não pede |
| conformidade-reviewer (1ª) | Caso que prove `conferida: true` mantido em "Usar a nova" | Recusada: já existe, `conferencia-de-folhas.test.ts › "Usar a nova" depois da conferência manda a folha conferida: `conferida: true` só na questão que o professor resolveu` |
| infra-guardian (1ª) | `ApiError.espera` desabilita "Confirmar" e "Usar a nova" no `429`/`503` | `TODO.md`. Muda comportamento da tela; a 17.0 e a 18.0 (carga da manhã de segunda) são o lugar de decidir |
| infra-guardian (1ª) | "Ficar com a anterior": a ausência de `PUT` provada com `waitForTimeout(500)` | `TODO.md`. Trocar por uma ação que gere requisição exige redesenhar o caso; a ausência tem o positivo antes dela |
| tenancy-guardian (1ª) | `ApiError` com objeto de opções no lugar de cinco argumentos | `TODO.md`. Refatoração do construtor usado em todo o `apps/web`, fora desta tarefa |
| test-engineer (1ª) | Caso com dois alunos homônimos: cada botão abre o recorte da folha certa | `TODO.md`. A escolha é pelo código; o PRD (`prd.md:94`) diz "O código distingue; a tela mostra o nome como a lista da turma", e o nome acessível igual entre homônimos fica para o Arquiteto decidir |
| revisor-geral (1ª) | A linha da folha com duas dúvidas mostra "Confira 2 questões" depois da primeira confirmada | `TODO.md`. Muda comportamento (ou escreve em `docs/interface.md` 1.9 que `<n>` é o total); decisão de produto, não de ordem |
| revisor-geral (2ª) | `cenarios.md` §1 RF11, linha nova: dizer na própria linha que "integração (5.0)" é só referência e não pede teste novo na 16.0 | `TODO.md`. Redação de uma linha de documento; o caso da 5.0 existe e está citado |
| test-engineer (2ª) | `16_task.md:63`: a citação do caso tem crases dentro de um trecho de código, e o Markdown quebra o trecho em três | `TODO.md`. O texto bate com o nome do caso; é só formatação |
| test-engineer (2ª) | Vitest de dentro de `apps/web` dá 27 vermelhos porque o `@educa/shared` resolve pelo `dist` velho (29/11); da raiz passa | Retro. Escrever como rodar o teste isolado (da raiz) ou reconstruir o `dist`; o portão roda da raiz |
| test-engineer (2ª) | As recomendações da 1ª rodada em `TODO.md` (dois homônimos, entre elas) continuam valendo | Já com destino na ordem `16_task-r1.md` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 06:55:43 | 2026-11-30 06:56:07 | `tenancy-guardian` | 1 | APROVADO | ab31fd95e703be9f5 |
| 2026-11-30 06:55:35 | 2026-11-30 06:56:09 | `frontend-reviewer` | 1 | APROVADO | a0b00c2b95708e548 |
| 2026-11-30 06:55:30 | 2026-11-30 06:56:12 | `conformidade-reviewer` | 1 | APROVADO | aaf688a808b4435d2 |
| 2026-11-30 06:55:46 | 2026-11-30 06:56:19 | `infra-guardian` | 1 | APROVADO | ad2d7952ef7795829 |
| 2026-11-30 06:55:25 | 2026-11-30 06:56:25 | `privacy-guardian` | 1 | APROVADO | aa09fffa989255f9b |
| 2026-11-30 06:55:41 | 2026-11-30 06:57:34 | `revisor-geral` | 1 | REPROVADO | acf0ea677d3c53547 |
| 2026-11-30 06:55:38 | 2026-11-30 06:58:36 | `test-engineer` | 1 | APROVADO | a2525ab073036ccaa |
| 2026-11-30 07:21:26 | 2026-11-30 07:21:44 | `revisor-geral` | 2 | APROVADO | adf3be6170ea4ecba |
| 2026-11-30 07:21:35 | 2026-11-30 07:22:33 | `test-engineer` | 2 | APROVADO | af2c081623b766b0d |
