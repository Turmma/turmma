# Tarefa 14.0 — O que o professor gera fica na conversa em que ele pediu

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 4.0, 5.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** grande

## Objetivo

O cartão gera na conversa dele, e a conversa reaberta mostra o que foi criado, com o link. A geração de uma conversa não aparece em outra nem na
página Ferramentas.

## Contexto necessário

- `techspec.md` §4 (o parágrafo do `artefato_gerado` e do `GET /assistente/conversa`), §9 ("A conversa"); `prd.md` RF2, §7
- `cenarios.md` §3: "duas conversas" (a geração), "cartão aberto em Início" e "artefato de turma sem vínculo"
- **Da 2.0:** o `conversaId?` da resposta do `GET /assistente/conversa` sai com a rota
- `.claude/rules/50`; `docs/interface.md` 1.1 e 1.2
- Código: `memoria-do-professor.ts` (o docblock de `CICLO_DA_FERRAMENTA` diz que cartão e Ferramentas "olham o mesmo lugar": deixa de
  valer), `ferramentas/`, `api/ciclo-de-execucao.ts:103` (gerar artefato não relê a conversa)

## Subtarefas

- [x] 14.1 — A geração por conversa, em `createTabStore`; a página Ferramentas tem a dela
- [x] 14.2 — O cartão manda o `conversaId`; o de Início gera sem ele. Levar ao `docs/runbook.md` a ordem de subida da `techspec.md` §7c (`worker-ia` novo antes da API e da web), porque é aqui que a web passa a enviar o `conversaId` (da 4.0)
- [x] 14.3 — Gerar relê a conversa; `artefato_gerado` com o link para a folha em Criados, ou "Você não acompanha mais esta turma." Junto do link, dizer que o material é um rascunho para o professor revisar (`conformidade-reviewer`, 4.0)
- [x] 14.4 — Sai `GET /assistente/conversa` (rota, contrato, testes); `git grep` do caminho em `apps/`, `packages/`, `e2e/`, `docs/`, cada ocorrência trocada ou justificada
- [x] 14.5 — `docs/interface.md` 1.1 e 1.2
- [x] 14.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/areas/professor/assistente/`|alterado|
|`apps/web/src/areas/professor/ferramentas/`|alterado|
|`apps/web/src/api/ciclo-de-execucao.ts`|alterado|
|`packages/shared/src/assistente/conversa.ts`|alterado|
|`packages/shared/src/index.ts`|alterado|
|`packages/shared/src/permissao/matriz.ts`|alterado|
|`apps/api/src/assistente/`|alterado|
|`apps/api/src/atividade/discursiva/sentinela.int.test.ts`|alterado|
|`apps/api/test/volta-da-f6f.int.test.ts`|alterado|
|`e2e/support/assistente.ts`|alterado|
|`e2e/professor-conversa.spec.ts`|alterado|
|`e2e/professor-ferramentas.spec.ts`|alterado|
|`docs/interface.md`|alterado|
|`docs/mvp-contratos.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|Cartão aberto em A|e2e|gera na conversa|corpo com o id de A|`e2e/professor-conversa.spec.ts › o pedido aparece na hora, o Assistente pensa, …`; na rubrica, `e2e/professor-ferramentas.spec.ts › recomeço: o cartão aberto pela conversa começa em branco na segunda pessoa, …`|
|Mesma ferramenta em A e B|e2e|A "Gerando…", B formulário|dois ids|`e2e/professor-conversa-geracao.spec.ts › a mesma ferramenta gerando numa conversa e aberta em outra: …`|
|Página Ferramentas|unidade|geração só dela|outra em curso na conversa|`apps/web/src/areas/professor/ferramentas/Ferramenta.test.tsx › com a mesma ferramenta gerando numa conversa e na que não nasceu, a página abre no formulário, …`|
|`artefato_gerado`|unidade|link; sem id, "Você não acompanha mais esta turma."|os dois na mesma conversa|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › com o id, o título, a ferramenta, o aviso de rascunho e o caminho até a folha, …`|
|Gerar em A e reabrir|unidade|o artefato aparece|menos de 30 s|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › gerar numa conversa, sair e voltar antes de a leitura envelhecer: …`|
|Sai `GET /assistente/conversa`|integração|404, fora da matriz|professora com conversa|`apps/api/src/assistente/assistente.int.test.ts › `GET /v1/assistente/conversa` não existe mais: …`|
|1366×768|e2e|a página não rola|cartão com resultado e `artefato_gerado`|`e2e/professor-conversa.spec.ts › a conversa longa com o cartão e o título de 80 letras: …`|
|360 px|e2e|nada rola de lado|título comprido do artefato|`e2e/professor-conversa.spec.ts › a conversa longa com o cartão e o título de 80 letras: …`|
|Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe|e2e|regras 50 e 70|com link e sem link|`e2e/professor-conversa.spec.ts › a conversa longa com o cartão e o título de 80 letras: …`|
|Segunda pessoa|e2e|não vê a geração da primeira|resposta atrasada, já lida|`e2e/professor-ferramentas.spec.ts › recomeço: o cartão aberto pela conversa começa em branco na segunda pessoa, …`|
|Mesma conversa de novo|unidade|a geração terminada não volta|A, B, A|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › a geração que terminou é da conversa dela: …`|
|Troca de escola|e2e|a geração some|202 de A chega em B|`e2e/professor-conversa-geracao.spec.ts › recomeço da geração: trocar de escola leva o "Gerando…" embora, …`|
|Conversa já expurgada quando o cartão conclui (pedido do Orquestrador; `TODO.md`)|integração|o artefato é gravado, sem erro e sem linha|a conversa apagada do banco, atividade e rubrica|`apps/api/src/artefato/cartao-na-conversa.int.test.ts › a conversa já expurgada quando o cartão conclui: …`|

## Como testar

- Geração e recomeço: `e2e/professor-ferramentas.spec.ts › recomeço: o cartão aberto pela conversa começa em branco na segunda pessoa, …`, com o 202 preso; afirme a
  ausência só depois de `data-202-lido`.
- Peças: `CartaoDeFerramenta.test.tsx`, `CartaoDaRubrica.test.tsx` e `Ferramenta.test.tsx`: revejam o reset de `CICLO_DA_FERRAMENTA`.
- Rota que sai: `assistente.int.test.ts` lê por ela em :50 e :225-280, `sentinela.int.test.ts:92` e `volta-da-f6f.int.test.ts:194` também; troque pela leitura por id.
- Diálogo aberto: não se aplica.
- Comando: `node tools/ci/e2e.ts --manter-ambiente e2e/professor-ferramentas.spec.ts`.
- **Telas:** professora, `/professor/conversa/:id` com o cartão "Gerando…" e com o artefato; `/professor/ferramentas`, "Atividade".

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A Adaptação levar `conversaId` (rota própria). Ano encerrado (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| O cartão aberto em `/conversa` que **já mandou gerar** quando chega o `202` do pedido fica em `/conversa`, e não passa à conversa nascida; "Voltar ao pedido" leva até ele | a geração saiu sem `conversaId` e a resposta dela volta para o lugar de onde saiu; levar o cartão sem ela mostraria o formulário em branco na conversa. Só acontece com o cartão aberto depois de o pedido sair (enviar fecha o cartão) | `cenarios.md` §3, "cartão aberto em Início"; `techspec.md` §9; `docs/interface.md` 1.1 |
| A linha do artefato não conta como fala: o pedido que falhou não reaparece depois dela, e ela não puxa a rolagem; com o cartão aberto, a do que ele gerou é desenhada depois dele | o cartão pode gerar depois de um pedido sem resposta, e a linha nova, entrando antes do cartão, empurrava o resultado para fora da vista (ordem `14_task-r1.md`, item 1) | `cenarios.md` §3, "linha do que o cartão gerou"; `techspec.md` §9; `docs/interface.md` 1.1 |
| Sai o caso de integração "a conversa mais nova do ano letivo anterior não é a conversa em uso", e os que liam "a conversa em uso" passam a ler a lista e a conversa pelo id | "conversa em uso" era o contrato da rota que sai; o que o ano letivo separa na leitura segue provado em `a conversa do ano letivo anterior abre pela leitura por id, só para leitura; …` | `techspec.md` §4 (a rota sai na 14.0); `cenarios.md`: não descreve |
| A §9 ganha a exceção do "Tentar de novo": o do envio que não foi aceito repete como estava | pendência dos revisores da 5.0 para a 14.0 (`TODO.md`); o código não mudou | `techspec.md` §9; `cenarios.md`: não descreve |

## Mutações

`--faltando`: 6 linhas (29 blocos, 2 motivos). O relatório lista só as que mudaram de lugar (2º motivo); os termos do 1º saem da lista pela crase:

- **Termo de estreitamento de tipo, que sem ele não compila:** `conversa === undefined` (e o `conversaId` `undefined` some do JSON), `cartao !== undefined`, `geracaoDoCartao?.etapa === 'concluida'`, `geracaoDoCartao.resultado.tipo === 'artefato'`, `item.tipo === 'mensagem'`, `item.mensagem.tipo === 'artefato_gerado'` e `item.mensagem.artefatoId !== null`. O outro termo de cada linha e a linha inteira têm bloco
- **Linha que só mudou de lugar**, do `map` dentro do JSX para a função `desenhar` (`item.tipo === 'pedido'`, `mensagem.autor === 'usuario'`, `mensagem.tipo`, `aberta` e `escolhida !== undefined`): o corpo é o de antes, e os casos que já existiam o provam

Sem bloco, e fora da lista do relatório: a dependência `[conversa]` do `useCallback` de `useGeracaoDaFerramenta`. Trocá-la por `[]` deixa o caso "passa com ele à conversa que nasce" verde, porque o cartão é **remontado** quando a conversa nasce (ele sai do lugar `nova` num desenho e entra no da conversa no seguinte), e nenhum outro caminho muda a conversa de um cartão montado. Quem a exige é o `react-hooks/exhaustive-deps`

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a outra mostra o formulário
-   return geracoes(`${ferramenta}:${conversa}`)
+   return geracoes(`${ferramenta}`)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/ferramentas/Ferramenta.test.tsx › a página abre no formulário
- export function geracaoDaFerramenta(ferramenta: Ferramenta, conversa: string = NA_PAGINA_DE_FERRAMENTAS): TabStore<CicloDeExecucao<PedidoDeFerramenta>> {
+ export function geracaoDaFerramenta(ferramenta: Ferramenta, conversa: string = CONVERSA_NOVA): TabStore<CicloDeExecucao<PedidoDeFerramenta>> {
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › gera com o id dela
-   const naConversa = conversa === undefined || conversa === CONVERSA_NOVA ? {} : { conversaId: conversa }
+   const naConversa = conversa === undefined ? {} : { conversaId: conversa }
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › gera com o id dela
-   const naConversa = conversa === undefined || conversa === CONVERSA_NOVA ? {} : { conversaId: conversa }
+   const naConversa = {}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a rubrica da conversa também gera com o id dela
-   if (pedido.ferramenta === 'rubrica') return generateRubrica({ ...pedido.parametros, ...naConversa, chaveEnvio })
+   if (pedido.ferramenta === 'rubrica') return generateRubrica({ ...pedido.parametros, chaveEnvio })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o endereço sem entrada nova no histórico
-   if (cartao !== undefined && geracaoDaFerramenta(cartao.ferramenta, CONVERSA_NOVA).read() === undefined) {
+   if (true && geracaoDaFerramenta(cartao!.ferramenta, CONVERSA_NOVA).read() === undefined) {
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o cartão que já mandou gerar
falha: toHaveLength(0)
-   if (cartao !== undefined && geracaoDaFerramenta(cartao.ferramenta, CONVERSA_NOVA).read() === undefined) {
+   if (cartao !== undefined) {
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a geração que terminou é da conversa dela
-   esquecerGeracaoTerminada(cartao.ferramenta, conversa)
+   esquecerGeracaoTerminada(cartao.ferramenta)
```

```mutacao
arquivo: apps/web/src/api/ciclo-de-execucao.ts
teste: apps/web/src/api/ciclo-de-execucao.test.ts › o artefato gerado invalida os artefatos e a conversa
-   if (resultado.tipo === 'artefato') return resultado.entregaId === null ? [ARTEFATOS_QUERY_KEY, CONVERSA_QUERY_KEY] : [ARTEFATOS_QUERY_KEY, CONVERSA_QUERY_KEY, ENTREGAS_QUERY_KEY]
+   if (resultado.tipo === 'artefato') return resultado.entregaId === null ? [ARTEFATOS_QUERY_KEY] : [ARTEFATOS_QUERY_KEY, CONVERSA_QUERY_KEY, ENTREGAS_QUERY_KEY]
```

```mutacao
arquivo: apps/web/src/api/ciclo-de-execucao.ts
teste: apps/web/src/api/ciclo-de-execucao.test.ts › o artefato gerado invalida os artefatos e a conversa
-   if (resultado.tipo === 'artefato') return resultado.entregaId === null ? [ARTEFATOS_QUERY_KEY, CONVERSA_QUERY_KEY] : [ARTEFATOS_QUERY_KEY, CONVERSA_QUERY_KEY, ENTREGAS_QUERY_KEY]
+   if (resultado.tipo === 'artefato') return resultado.entregaId === null ? [ARTEFATOS_QUERY_KEY, CONVERSA_QUERY_KEY] : [ARTEFATOS_QUERY_KEY, ENTREGAS_QUERY_KEY]
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/ArtefatoNaConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o aviso de rascunho e o caminho até a folha
-       {artefatoId === null ? (
+       {false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/conversa.ts
teste: apps/web/src/areas/professor/assistente/conversa.test.ts › não volta a aparecer quando um cartão gera algo depois dele
-   return mensagem.tipo !== 'artefato_gerado'
+   return true
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/conversa.ts
teste: apps/web/src/areas/professor/assistente/conversa.test.ts › quem lê o resultado não é levada embora
-   const ultimo = itens.findLast((item) => item.tipo === 'pedido' || isFala(item.mensagem))
+   const ultimo = itens.findLast((item) => item.tipo === 'pedido' || true)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/conversa.ts
teste: apps/web/src/areas/professor/assistente/conversa.test.ts › carregar as mensagens anteriores não muda o fim da conversa
-   const ultimo = itens.findLast((item) => item.tipo === 'pedido' || isFala(item.mensagem))
+   const ultimo = itens.findLast((item) => false || isFala(item.mensagem))
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › sair e voltar antes de a leitura envelhecer
-   const geracaoDoCartao = useTabStore(geracaoDaFerramenta(cartao?.ferramenta ?? 'atividade_objetiva', chave))
+   const geracaoDoCartao = useTabStore(geracaoDaFerramenta(cartao?.ferramenta ?? 'atividade_objetiva', CONVERSA_NOVA))
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › gera com o id dela
-                   <CartaoDeFerramenta key={`${cartao.ferramenta}-${JSON.stringify(cartao.iniciais)}`} ferramenta={cartao.ferramenta} conversa={chave} iniciais={cartao.iniciais} nivel={2} comIcone aoCancelar={() => cartaoDaConversa(chave).guardar(undefined)} />
+                   <CartaoDeFerramenta key={`${cartao.ferramenta}-${JSON.stringify(cartao.iniciais)}`} ferramenta={cartao.ferramenta} conversa={undefined} iniciais={cartao.iniciais} nivel={2} comIcone aoCancelar={() => cartaoDaConversa(chave).guardar(undefined)} />
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a rubrica da conversa também gera com o id dela
-   if (ferramenta === 'rubrica') return <CartaoDaRubrica conversa={conversa} iniciais={iniciais} aoCancelar={aoCancelar} nivel={nivel} comIcone={comIcone} />
+   if (ferramenta === 'rubrica') return <CartaoDaRubrica iniciais={iniciais} aoCancelar={aoCancelar} nivel={nivel} comIcone={comIcone} />
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › gera com o id dela
-   return <CartaoDoMotor ferramenta={ferramenta} {...(conversa === undefined ? {} : { conversa })} {...(iniciais === undefined ? {} : { iniciais })} {...(aoCancelar === undefined ? {} : { aoCancelar })} nivel={nivel} comIcone={comIcone} />
+   return <CartaoDoMotor ferramenta={ferramenta} {...(iniciais === undefined ? {} : { iniciais })} {...(aoCancelar === undefined ? {} : { aoCancelar })} nivel={nivel} comIcone={comIcone} />
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a rubrica da conversa também gera com o id dela
-   const execucao = useGeracaoDaFerramenta('rubrica', props.conversa)
+   const execucao = useGeracaoDaFerramenta('rubrica', undefined)
```

```mutacao
arquivo: apps/api/src/assistente/artefato-na-conversa.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a conversa já expurgada quando o cartão conclui
-   if (conversa?.anoLetivoId !== requireAnoEmCurso()) return
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/conversa.ts
teste: apps/web/src/areas/professor/assistente/conversa.test.ts › só a linha do que o cartão aberto gerou
-   return item.tipo === 'mensagem' && item.mensagem.tipo === 'artefato_gerado' && item.mensagem.artefatoId !== null && gerados.includes(item.mensagem.artefatoId)
+   return item.tipo === 'mensagem' && item.mensagem.tipo === 'artefato_gerado' && item.mensagem.artefatoId !== null
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/conversa.ts
teste: apps/web/src/areas/professor/assistente/conversa.test.ts › só a linha do que o cartão aberto gerou
-   return item.tipo === 'mensagem' && item.mensagem.tipo === 'artefato_gerado' && item.mensagem.artefatoId !== null && gerados.includes(item.mensagem.artefatoId)
+   return item.tipo === 'mensagem' && item.mensagem.tipo === 'artefato_gerado' && item.mensagem.artefatoId !== null && gerados.includes(item.mensagem.artefatoId as string) === false
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/conversa.ts
teste: e2e/professor-conversa.spec.ts › a conversa longa com o cartão e o título de 80 letras
falha: a linha do artefato tirou o cartão do lugar
-   return item.tipo === 'mensagem' && item.mensagem.tipo === 'artefato_gerado' && item.mensagem.artefatoId !== null && gerados.includes(item.mensagem.artefatoId)
+   return false && item.tipo === 'mensagem' && item.mensagem.tipo === 'artefato_gerado' && item.mensagem.artefatoId !== null && gerados.includes(item.mensagem.artefatoId)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a geração que sobrou de um cartão já fechado
-   if (cartao !== undefined) lugar.guardar({ ...cartao, gerados: [...(cartao.gerados ?? []), artefatoId] })
+   lugar.guardar({ ...cartao, gerados: [...(cartao.gerados ?? []), artefatoId] })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › fica depois dele, também com os campos de volta
-   if (cartao !== undefined) lugar.guardar({ ...cartao, gerados: [...(cartao.gerados ?? []), artefatoId] })
+   if (cartao !== undefined) lugar.guardar({ ...cartao, gerados: [] })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › fica depois dele, também com os campos de volta
-     if (artefatoDoCartao !== undefined) anotarGeradoNoCartao(chave, artefatoDoCartao)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › fica depois dele, também com os campos de volta
-   const depoisDoCartao = (item: ItemDaConversa) => ficaDepoisDoCartao(item, cartao?.gerados ?? [])
+   const depoisDoCartao = (item: ItemDaConversa) => ficaDepoisDoCartao(item, [])
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › fica depois dele, também com os campos de volta
-               {itens.filter(depoisDoCartao).map(desenhar)}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/ArtefatoNaConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o aviso de rascunho e o caminho até a folha
-           <Link to={caminhoDoArtefatoDoProfessor(artefatoId)} aria-label={`Abrir em Criados: ${titulo}`} className={buttonVariants({ variante: 'secundario', tamanho: 'compacto' })}>
+           <Link to={caminhoDoArtefatoDoProfessor(artefatoId)} className={buttonVariants({ variante: 'secundario', tamanho: 'compacto' })}>
```

## Recomendações sem aplicar

- **"Gerar atividade" abre meio coberto a 1366 × 768** (`frontend-reviewer` da 5.0, encaminhada a esta tarefa; segue aberta no `TODO.md`): a área rola e o Tab traz o botão à vista. Resolver pede encolher o cartão ou a barra da caixa desligada, que é desenho da tela, e não desta tarefa

Da 1ª rodada (ordem `14_task-r1.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `conformidade-reviewer` 1ª | O aviso "É um rascunho" é fixo, mesmo depois de a atividade ser revisada e aplicada; e "rascunho" já marca o PDF da versão adaptada que espera aprovação (as duas pedem a mesma troca de texto) | `TODO.md`: o texto atual é o da spec (subtarefa 14.3, "dizer que o material é um rascunho", e a frase literal no `cenarios.md` §3); trocar é mudar a spec, e a linha não conhece o estado do artefato |
| `frontend-reviewer` 1ª | Não trocar de endereço quando o cartão de `/conversa` já mandou gerar e o `202` chega | `TODO.md`: muda comportamento declarado na 1ª linha de "Divergências resolvidas nesta tarefa" e em `docs/interface.md` 1.1 |
| `frontend-reviewer` 1ª | "Gerar atividade" continua meio coberto quando o cartão abre a 1366 × 768 | Já está no `TODO.md` e em "Recomendações sem aplicar" do documento |
| `revisor-geral` 1ª | Gerar numa conversa apagada em outra aba mostra o erro genérico; o `cenarios.md` §3 não prevê o gerar | Tarefa 10.0 (apagar e renomear pela tela), registrada no `TODO.md` |
| `revisor-geral` 1ª | Fotos `mesa14--5` e `mesa14--6` iguais | É da Mesa: a próxima rodada fotografa o resultado no cartão |
| `test-engineer` 1ª | Proposta sem resposta seguida de linha de artefato perde os botões (`propostaQuePergunta`) | `TODO.md`: falta decidir o comportamento antes de escrever o caso |
| `test-engineer` 1ª | Revisores em paralelo na mesma fila de teste dão vermelho falso | `TODO.md`, para a retro: é do processo, não da tarefa |
| `infra-guardian` 1ª | Uma professora sozinha pode ocupar as 4 vagas `ferramenta` da escola gerando em várias conversas | `TODO.md`, para o piloto: acompanhar a espera da fila por escola |

Da 2ª rodada (ordem `14_task-r2.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `frontend-reviewer` 2ª | O e2e prova que o cartão não se move, mas não que ele está dentro da área visível antes de concluir (`comOGerando`) | `TODO.md` |
| `frontend-reviewer` 2ª | "Gerar atividade" abre meio coberto a 1366 × 768 | Já está no documento e no `TODO.md` |
| `infra-guardian` 2ª | `anotarGeradoNoCartao` anexa de novo o mesmo `artefatoId` em `gerados` a cada volta à conversa (inofensivo) | `TODO.md` |
| `revisor-geral` 2ª | A linha pode aparecer acima do cartão por um instante, se a conversa for lida antes de o cartão ler a conclusão (visto no código, não medido) | `TODO.md` |
| `revisor-geral` 2ª | Subtarefas 14.1 a 14.6 seguem com `[ ]` | No fechamento, no documento, antes do commit |
| `test-engineer` 2ª | Falta um caso que feche o cartão, abra outro e confira a ordem da linha | `TODO.md` |
| `test-engineer` 2ª | "Mutações" diz que o `--faltando` lista 14 linhas; o comando devolveu 6 | No fechamento: conferir o número no documento |
| `test-engineer` 2ª | `portao-local.ts` roda o portão inteiro com argumento desconhecido (`--help`) | `TODO.md`, para a retro: é do processo |
| `conformidade-reviewer` 2ª | O aviso "É um rascunho" é fixo | Já está no `TODO.md`, pela 1ª rodada |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-23 07:02:12 | 2026-12-23 07:02:49 | `privacy-guardian` | 1 | APROVADO | a9d1796a178626942 |
| 2026-12-23 07:02:26 | 2026-12-23 07:02:51 | `conformidade-reviewer` | 1 | APROVADO | a1bd25ee0de0343cc |
| 2026-12-23 07:03:38 | 2026-12-23 07:04:24 | `revisor-geral` | 1 | REPROVADO | ad83dc4ce26e60db2 |
| 2026-12-23 07:02:21 | 2026-12-23 07:04:27 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | a594ccc3dd2c6d8f4 |
| 2026-12-23 07:02:36 | 2026-12-23 07:06:43 | `tenancy-guardian` | 1 | APROVADO | a92184f27f12f9a7a |
| 2026-12-23 07:02:45 | 2026-12-23 07:07:22 | `infra-guardian` | 1 | APROVADO | af60b345c8535c39e |
| 2026-12-23 07:02:19 | 2026-12-23 07:08:06 | `test-engineer` | 1 | APROVADO | a766cfc5ea04f70cd |
| 2026-12-23 08:11:05 | 2026-12-23 08:11:18 | `privacy-guardian` | 2 | APROVADO | a10c3b2bdf74d3e0b |
| 2026-12-23 08:11:08 | 2026-12-23 08:11:32 | `conformidade-reviewer` | 2 | APROVADO | ac997abe3bca146cb |
| 2026-12-23 08:11:38 | 2026-12-23 08:12:04 | `tenancy-guardian` | 2 | APROVADO | a80cfbc9cd56ba870 |
| 2026-12-23 08:11:16 | 2026-12-23 08:12:09 | `frontend-reviewer` | 2 | APROVADO | a5a14e0210960cba6 |
| 2026-12-23 08:11:47 | 2026-12-23 08:12:15 | `infra-guardian` | 2 | APROVADO | ac47abdc361bace35 |
| 2026-12-23 08:11:40 | 2026-12-23 08:12:19 | `revisor-geral` | 2 | APROVADO | aa10dc0bb040abc8b |
| 2026-12-23 08:11:16 | 2026-12-23 08:16:01 | `test-engineer` | 2 | APROVADO | aede01125a1d30f48 |
