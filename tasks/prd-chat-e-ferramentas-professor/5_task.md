# Tarefa 5.0 — Cada conversa abre no próprio endereço, com o pedido e o cartão dela

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 12.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

O pedido feito em Início abre `/professor/conversa/:id`, e a conversa reaberta traz as mensagens e propostas dela. O pedido no ar e o
cartão de uma nunca aparecem em outra.

## Contexto necessário

- `techspec.md` §9 ("A conversa", "Textos desmentidos"), §7c ("Erro que não diz se gravou"); `prd.md` RF1, RF2
- `cenarios.md` §3: as linhas "Conversa nova", "Início" e, de "Conversa", duas conversas (pedido e cartão), aba, carregando e não
  encontrada
- `.claude/rules/50`; `docs/interface.md` 1.1 e 11.5
- Código: `memoria-do-professor.ts`, `Conversa.tsx`, `Home.tsx`, `CaixaDoAssistente.tsx`, `api/tab-store.ts`,
  `api/ciclo-de-execucao.ts`
- **Da 2.0:** o `conversaId` do `202` guardado com a `chaveEnvio` e o lido do `GET /assistente/conversa` são provisórios (`techspec.md` §9, "Até a 5.0"): saem, trocados pelo endereço
- A geração (`CICLO_DA_FERRAMENTA`) e o `conversaId` no gerar são da 14.0. A API não muda aqui: corre ao lado da 3.0 e da 4.0

## Subtarefas

- [x] 5.1 — `/conversa/:id` e `/conversa` (a que não nasceu), com a troca de endereço no `202`; sem pedido nem cartão, Início
- [x] 5.2 — O ciclo do pedido e o cartão por conversa, em `createTabStore`
- [x] 5.3 — A leitura pelo id e os estados; a aba sempre "Conversa com o Assistente", o `h1` à vista com o título
- [x] 5.4 — "Voltar ao pedido" em Início; saem "Nenhuma conversa ainda" e "Abrir a conversa com o Assistente": `git grep` dos dois em `apps/`, `e2e/`, `docs/`, cada ocorrência trocada ou justificada (o `git grep` voltou vazio)
- [x] 5.5 — `paths.ts:15,248`, `Home.tsx:100`, `routes.tsx:43`; `docs/interface.md:109-112`, `:1323`, `:2534` (o `h1` só para leitor de tela) e 1.1
- [x] 5.6 — O passo 2 do roteiro da demonstração contra `e2e/roteiro-da-demonstracao.spec.ts`
- [x] 5.7 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/areas/professor/assistente/`|alterado|
|`apps/web/src/areas/professor/inicio/Home.tsx`|alterado|
|`apps/web/src/areas/professor/inicio/Home.test.tsx`|alterado|
|`apps/web/src/areas/professor/routes.tsx`|alterado|
|`apps/web/src/areas/titulo-das-telas.test.tsx`|alterado|
|`apps/web/src/components/ui/Page.tsx`|alterado|
|`apps/web/src/paths.ts`|alterado|
|`e2e/support/assistente.ts`|alterado|
|`e2e/support/seed.ts`|alterado|
|`e2e/a2-assistente.spec.ts`|alterado|
|`e2e/professor-conversa.spec.ts`|alterado|
|`e2e/professor-ferramentas.spec.ts`|alterado|
|`e2e/professor-lugares.spec.ts`|alterado|
|`e2e/professor-sino.spec.ts`|alterado|
|`docs/interface.md`|alterado|
|`docs/roteiro-da-demonstracao.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|Enviar em Início|e2e|§3 pedido no ar: "pensando" em `/conversa`|foco na caixa, 202 preso|`e2e/professor-conversa.spec.ts › o pedido aparece na hora, o Assistente pensa, …`|
|Chega o 202|e2e|endereço vira `/conversa/:id`|`history.length` igual|`e2e/professor-conversa.spec.ts › o pedido aparece na hora, o Assistente pensa, …`|
|202 depois de sair|e2e|não navega; o pedido passa à conversa nascida|"Voltar ao pedido" some|`e2e/professor-conversa.spec.ts › o `202` que chega depois de ela sair não muda o endereço, …`|
|Segundo pedido antes do 202|unidade|o primeiro não toma o lugar|duas chaves, 202 invertidos|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › segundo pedido antes do `202`, e chega primeiro o `202` …`|
|Falha antes do 202|unidade|"Tentar de novo", pedido à vista|mesma `chaveEnvio`|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › falha antes do `202`: o pedido à vista em `/conversa`, …`|
|Falha depois do 202|unidade|"Tentar de novo" continua na conversa do `202`|chave nova, mesma `conversaId`; nenhuma conversa a mais|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › falha depois do `202`: "Tentar de novo" continua na conversa dele, …`|
|Pedido do Início recusado antes do `202` (da 2.0, `frontend-reviewer`)|unidade|há caminho de volta à conversa anterior, sem novo pedido nem recarga|a anterior escondida pelo pedido recusado|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › recusado antes do `202`, a conversa anterior volta pelo endereço dela …`|
|Pedido com a conversa carregando ou em erro (da 2.0, `revisor-geral` e `frontend-reviewer`)|unidade|a caixa não abre outra conversa em silêncio|`GET` preso; `GET` com erro|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › leva o `conversaId` do endereço com a conversa carregando e com a leitura em erro`|
|`CONVERSA_DE_ANO_ENCERRADO` (da 2.0, `frontend-reviewer`)|unidade|a frase "comece uma nova" vem com a ação de começar|envio em conversa de ano encerrado|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › a conversa de um ano que acabou: …`|
|Cartão aberto em Início|e2e|fica em `/conversa` e gera|corpo sem `conversaId`|`e2e/professor-conversa.spec.ts › o cartão aberto em Início fica em `/conversa` e gera sem `conversaId``|
|`/conversa` sem nada|e2e|vai a Início, foco na caixa|recarregar; "Cancelar"|`e2e/professor-conversa.spec.ts › sem pedido nem cartão, "Cancelar" e a recarga levam ao Início, …`; `apps/web/src/areas/professor/assistente/Conversa.test.tsx › `/conversa` sem pedido nem cartão vai ao Início …`|
|"Voltar ao pedido"|unidade|só com pedido ou cartão|sem os dois, nenhum link|`apps/web/src/areas/professor/inicio/Home.test.tsx › "Voltar ao pedido" só com um pedido ou um cartão esperando …`|
|Pedido e cartão em A, abre B|e2e|B livre|A guarda, ao voltar|`e2e/professor-conversa.spec.ts › o pedido no ar e o cartão de uma conversa não aparecem em outra, …`|
|Carregando; erro|unidade|os textos do §3|nova leitura traz a conversa|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › carregando: a conversa ainda não veio, …`; `› erro: a mensagem do catálogo, …`|
|Não encontrada|e2e|alheia, de outra escola, apagada, inexistente: "Começar uma nova"|quatro telas iguais|`e2e/professor-conversa.spec.ts › a conversa da colega, a de outra escola, a apagada e a que nunca existiu dão a mesma tela`; `› a conversa que não existe oferece só "Começar uma nova", …`|
|Envio com `NAO_ENCONTRADO`|unidade|relê antes de trocar a tela|turma perdida: frase de hoje|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › o envio recusado com `NAO_ENCONTRADO` relê a conversa …`|
|Aba e `h1`|e2e|aba fixa; `h1` com o título|título com nome inventado|`e2e/professor-conversa.spec.ts › a conversa dela abre com o título no `h1`, e a aba não o leva`|
|Consulta da execução falha depois do 202|unidade|"Tentar de novo" continua na conversa que nasceu|mesma `chaveEnvio`; nenhum endereço a mais|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › a consulta da execução falha depois do `202`: …`|
|"Só conversar" numa conversa|unidade|o pedido leva o `conversaId` do endereço|corpo do `POST`|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › "Só conversar" manda o pedido ao Assistente e não abre cartão`|
|"Está demorando" (`techspec.md` §9)|unidade|conta do envio, e não do `202`|`202` faltando 5 s para o limiar; relógio falso|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › o "está demorando" conta de quando o pedido saiu, …`|
|`/conversa/nova`|unidade|o endereço não alcança o pedido da que não nasceu|pedido guardado na que não nasceu; `GET` preso|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › o endereço `/conversa/nova` não alcança o pedido …`|
|"Voltar ao pedido" com o pedido falho|unidade|o foco continua na caixa (regra 50, item 11)|sem cartão|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › quem volta ao pedido que falhou por "Voltar ao pedido" continua na caixa`|
|Chegada à conversa pelo endereço|unidade|o foco só vai à caixa com pedido no ar ou falho; com o resultado de um cartão à vista, fica no cartão|sem pedido; pedido falho com o cartão concluído|`apps/web/src/areas/professor/assistente/Conversa.test.tsx › quem abre uma conversa sem pedido no ar nem falho …`; `› com o pedido falho e o resultado de um cartão à vista, …`|
|Pedido de foco do Início sem turma confirmada|unidade|não sobra para a visita seguinte|duas visitas, a primeira sem caixa|`apps/web/src/areas/professor/inicio/Home.test.tsx › o pedido de foco é desta chegada: …`|
|Cartão que abre com mensagens acima (1366×768)|e2e|começa no topo do que rola|conversa mais alta que a janela|`e2e/professor-conversa.spec.ts › a conversa longa com o cartão e o título de 80 letras: …`|
|1366×768|e2e|a página não rola, e a caixa fica no pé da janela|conversa longa e cartão|`e2e/professor-conversa.spec.ts › a conversa longa com o cartão e o título de 80 letras: …`|
|360 px|e2e|nada rola de lado|título de 80 letras|`e2e/professor-conversa.spec.ts › a conversa longa com o cartão e o título de 80 letras: …`|
|Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe|e2e|regras 50 e 70|em cada estado|`e2e/professor-conversa.spec.ts › carregando e em erro, a tela não rola, …`; `› o `202` que chega depois …` (pensando); `› o cartão aberto em Início …`; `› o pedido no ar e o cartão …`; `› a conversa longa …`; `› a conversa da colega …` (não encontrada)|
|Segunda pessoa|e2e|não vê o pedido nem o cartão|resposta atrasada, já lida|`e2e/professor-conversa.spec.ts › a segunda professora, na mesma aba, não encontra o pedido nem o cartão …`; `e2e/professor-sino.spec.ts › recomeço: a segunda professora da mesma escola, …`|
|Mesma conversa de novo|e2e|nada duplica|A, Início, A|`e2e/professor-conversa.spec.ts › o pedido no ar e o cartão de uma conversa não aparecem em outra, voltam com ela, e abrir a mesma de novo não duplica nada`|
|Troca de escola|e2e|conversa e cartão somem|202 de A chega em B|`e2e/professor-conversa.spec.ts › recomeço do pedido de rubrica: trocar de escola …`|

## Como testar

- Fluxo e recomeço: `e2e/professor-conversa.spec.ts › o pedido aparece na hora, o Assistente pensa, …` e `› recomeço do pedido de rubrica: …`; afirme a
  ausência só depois de `data-202-lido`.
- Histórico: `e2e/professor-artefato.spec.ts › recomeço: o endereço com a aba abre nela, …`.
- Falhas: `Conversa.test.tsx › erro: a mensagem do catálogo, …`, com `memoryLocation`.
- Apoio: `mockAssistenteApi` ganha as rotas por id e a `conversaId` nos 202.
- Mudam: os casos de `professor-conversa`, `professor-ferramentas:560`, `professor-sino:252`, `Conversa.test.tsx`, `Home.test.tsx:146`; o
  `professor-lugares:70` passaria sem provar, porque `/conversa` leva a Início.
- Comando: `node tools/ci/e2e.ts --manter-ambiente e2e/professor-conversa.spec.ts`; rode também `a2-assistente` e `roteiro-da-demonstracao`.
- Diálogo aberto: não se aplica (10.0).
- **Telas:** professora, `/professor/nova-conversa`, "Enviar"; o atalho "Atividade"; `/professor/conversa/:id`.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A geração por conversa e o artefato (14.0). Renomear, apagar e ano encerrado (10.0). A lista (6.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A conversa do professor passa a rolar **por dentro** do `md` para cima, com a caixa embaixo | a linha "1366×768: a página não rola" da tabela; a página rolava (a conversa longa inteira, e 33 px só com o cartão aberto em `/conversa`). É o mesmo miolo de "O que o Assistente fez" (`useTopoDoMiolo`) | `techspec.md` §9, "A conversa cabe na janela"; `cenarios.md` §3, "Conversa, cabe na janela"; `docs/interface.md`, o parágrafo da barra de baixo |

## Os 4 vermelhos de `professor-ferramentas` no celular (1º portão da correção `2026-12-22-e2e-decima-quarta-fatia`)

**Causa: troca de rede na máquina durante o e2e (interface do Docker ou endereço do provedor), e não o código da 5.0.** O Chromium aborta
os pedidos em voo (`net::ERR_NETWORK_CHANGED`), os pedaços `.js` sob demanda não chegam e a tela não monta no prazo.

- **Prova** (23/12/2026, 03:01:55, `--repeat-each 3 --workers 2`, 263 de 264): `a2-assistente.spec.ts:140` no celular caiu com 73 pedidos
  abortados, todos iniciados às 03:01:55, o segundo em que o `journalctl` registra a troca do IPv6 do `enp14s0`, sem contêiner nenhum.
- **Com os 4 casos** (02:05 a 02:11): os 5 specs do portão, 6 trabalhadores, com um contêiner descartável reiniciado a cada 6 s (60 vezes;
  o IPv6 também trocou nessa janela): 60 vermelhos e 28 verdes, 1445 abortos, com os casos 198, 285 (saudação ausente) e 374 (botão
  ausente) no mesmo erro e na mesma duração do 1º portão; o 499 passou. Antes dela: 88 de 88 e 264 de 264 (`--repeat-each 3 --workers 6`).
- **No 1º portão:** dentro da corrida há uma troca, às 00:03:04: o `educa-teste-1-postgres-1`, de outra linha, reiniciou. Os traços daquela
  corrida se perderam: a ligação com ela é o horário e o sintoma idêntico.
- O conserto é do processo, fora desta tarefa: `TODO.md`, "Da chat-e-ferramentas-professor, tarefa 5.0".

## Mutações

`--faltando`: 41 linhas (73 blocos, 4 motivos). Os motivos das que ficam sem bloco:

- **Linha que só mudou de recuo** ao entrar no miolo que rola (os estados, a lista, as mensagens, o cartão, os avisos, a caixa): a condição é a de antes, e a de `hasNextPage` só perdeu o `!outraConversa`, que saiu junto com a leitura da "conversa mais recente"
- **Termo de estreitamento de tipo** (`ciclo?.etapa === 'falhou'` antes de `ciclo.erro`, e o ternário `conversa.data === undefined ? [] : …` de `lidas`): sem ele não compila; o bloco da linha inteira prova o outro termo
- **`if` cujo corpo o bloco tira** (`nascida`, `semMotivo`, `naoExiste`, o link "Voltar ao pedido" com os dois termos, o "Carregando"): o bloco muda a constante da condição ou a linha que ela protege
- **`if (!mostraLista) return`**: sem a lista não há cartão para focar (a `ref` é nula) nem cartão fechado para devolver o foco; a constante `mostraLista` tem um bloco por termo

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › de uma conversa não aparecem na outra
- read: () => mapa.read()?.[chave],
+ read: () => Object.values(mapa.read() ?? {})[0],
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › troca o endereço sem entrada nova no histórico
- guardar: (valor) => mapa.guardar({ ...mapa.read(), [chave]: valor }),
+ guardar: (valor) => mapa.guardar({ [chave]: valor }),
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › depois de a sessão mudar
- if (ENVIOS_DA_SESSAO.read()?.includes(chaveEnvio) !== true) return
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › troca o endereço sem entrada nova no histórico
- ENVIOS_DA_SESSAO.guardar([...(ENVIOS_DA_SESSAO.read() ?? []), chaveEnvio])
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › e o pedido passa à conversa que nasceu
- cicloDaConversa(conversaId).guardar({ etapa: 'esperando', pedido, chaveEnvio, desde, execucaoId })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o primeiro não toma o lugar do segundo
- if (nova.read()?.chaveEnvio !== chaveEnvio) return
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › troca o endereço sem entrada nova no histórico
- CONVERSA_NASCIDA.guardar(conversaId)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › passa com ele à conversa que nasce
- cartaoDaConversa(conversaId).guardar(cartaoDaConversa(CONVERSA_NOVA).read())
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › passa com ele à conversa que nasce
- cartaoDaConversa(CONVERSA_NOVA).guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › depois de o `202` chegar com ela fora
- nova.guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › um pedido novo fica em
- CONVERSA_NASCIDA.guardar(undefined)
  ENVIOS_DA_SESSAO.guardar([...(ENVIOS_DA_SESSAO.read() ?? []), chaveEnvio])
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › um cartão aberto pelo atalho fica em
  esquecerGeracaoTerminada(cartao.ferramenta)
- CONVERSA_NASCIDA.guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/api/assistente.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › de uma conversa não aparecem na outra
- queryKey: [...CONVERSA_QUERY_KEY, conversaId],
+ queryKey: [...CONVERSA_QUERY_KEY],
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › de uma conversa não aparecem na outra
- const chave = conversaId ?? CONVERSA_NOVA
+ const chave = CONVERSA_NOVA
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › troca o endereço sem entrada nova no histórico
- const tela = conversaId === nascidaAqui ? CONVERSA_NOVA : conversaId
+ const tela = conversaId
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › de uma conversa não aparecem na outra
- const tela = conversaId === nascidaAqui ? CONVERSA_NOVA : conversaId
+ const tela = CONVERSA_NOVA
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › troca o endereço sem entrada nova no histórico
- definirNascidaAqui(id)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › troca o endereço sem entrada nova no histórico
- navegar(caminhoDaConversaDoProfessor(id), { replace: true })
+ navegar(caminhoDaConversaDoProfessor(id))
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › troca o endereço sem entrada nova no histórico
- const conversa = useInfiniteQuery({ ...conversaDoAssistenteQueryOptions(chave), enabled: conversaId !== undefined })
+ const conversa = useInfiniteQuery({ ...conversaDoAssistenteQueryOptions(chave) })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a conversa apagada, alheia ou inexistente
- const naoExiste = codigoDoErro(conversa.error) === ErrorCode.NAO_ENCONTRADO
+ const naoExiste = false
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o envio recusado por outro motivo não relê
- const recusadoSemAchar = ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.NAO_ENCONTRADO
+ const recusadoSemAchar = ciclo?.etapa === 'falhou'
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › antes de haver conversa: a frase, sem leitura nenhuma
- if (conversaId !== undefined && recusadoSemAchar) void reler()
+ if (recusadoSemAchar) void reler()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › relê a conversa antes de trocar a tela
- if (conversaId !== undefined && recusadoSemAchar) void reler()
+ if (conversaId !== undefined) void reler()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › relê a conversa antes de trocar a tela
- if (conversaId !== undefined && recusadoSemAchar) void reler()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › com a conversa carregando e com a leitura em erro
- const startNestaConversa = (pedido: PedidoDaConversa) => iniciar(conversaId === undefined ? pedido : { ...pedido, conversaId })
+ const startNestaConversa = (pedido: PedidoDaConversa) => iniciar(pedido)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › um cartão aberto pelo atalho fica em
- const semMotivo = ciclo === undefined && cartao === undefined
+ const semMotivo = ciclo === undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › troca o endereço sem entrada nova no histórico
- const semMotivo = ciclo === undefined && cartao === undefined
+ const semMotivo = cartao === undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › com dado: o `log` com o nome de sempre
- if (conversaId !== undefined) return
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › troca o endereço sem entrada nova no histórico
- CONVERSA_NASCIDA.guardar(undefined)
  aoNascer(nascida)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › troca o endereço sem entrada nova no histórico
  CONVERSA_NASCIDA.guardar(undefined)
- aoNascer(nascida)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › vai ao Início no mesmo lugar do histórico
- navegar(PROFESSOR_ROUTES.novaConversa, { replace: true })
+ navegar(PROFESSOR_ROUTES.novaConversa)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › vai ao Início no mesmo lugar do histórico
- FOCAR_A_CAIXA.guardar(true)
  navegar(PROFESSOR_ROUTES.novaConversa, { replace: true })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › leva ao Início com o foco pedido
  function comecarNova(): void {
- FOCAR_A_CAIXA.guardar(true)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › um cartão aberto pelo atalho fica em
- const mostraLista = conversaId === undefined || conversa.data !== undefined || pendente !== undefined
+ const mostraLista = conversa.data !== undefined || pendente !== undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › com dado: o `log` com o nome de sempre
- const mostraLista = conversaId === undefined || conversa.data !== undefined || pendente !== undefined
+ const mostraLista = conversaId === undefined || pendente !== undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › com a conversa carregando e com a leitura em erro
- const mostraLista = conversaId === undefined || conversa.data !== undefined || pendente !== undefined
+ const mostraLista = conversaId === undefined || conversa.data !== undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › um cartão aberto pelo atalho fica em
- {conversaId !== undefined && conversa.isPending && pendente === undefined && <LoadingState rotulo="Carregando a conversa…" />}
+ {conversa.isPending && pendente === undefined && <LoadingState rotulo="Carregando a conversa…" />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › carregando: a conversa ainda não veio
- {conversaId !== undefined && conversa.isPending && pendente === undefined && <LoadingState rotulo="Carregando a conversa…" />}
+ {conversaId !== undefined && pendente === undefined && <LoadingState rotulo="Carregando a conversa…" />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › com a conversa carregando e com a leitura em erro
- {conversaId !== undefined && conversa.isPending && pendente === undefined && <LoadingState rotulo="Carregando a conversa…" />}
+ {conversaId !== undefined && conversa.isPending && <LoadingState rotulo="Carregando a conversa…" />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › com dado: o `log` com o nome de sempre
- <Page titulo={titulo ?? 'Conversa com o Assistente de ensino'} largura="conversa" tituloSoParaLeitor={titulo === undefined}>
+ <Page titulo={titulo ?? 'Conversa com o Assistente de ensino'} largura="conversa" tituloSoParaLeitor>
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o envio recusado por outro motivo não relê
- {ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.CONVERSA_DE_ANO_ENCERRADO && (
+ {ciclo?.etapa === 'falhou' && (
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a conversa apagada, alheia ou inexistente
- if (naoExiste) telaQueNaoExiste.current?.querySelector('button')?.focus()
+ if (naoExiste) telaQueNaoExiste.current?.querySelector('button')
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › com a turma e o que o Assistente entendeu
- openCartaoNaConversa(chave, cartaoDaProposta(mensagem.proposta))
+ openCartaoNaConversa(CONVERSA_NOVA, cartaoDaProposta(mensagem.proposta))
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o cartão que abre recebe o foco
- <CartaoDeFerramenta key={`${cartao.ferramenta}-${JSON.stringify(cartao.iniciais)}`} ferramenta={cartao.ferramenta} iniciais={cartao.iniciais} nivel={2} comIcone aoCancelar={() => cartaoDaConversa(chave).guardar(undefined)} />
+ <CartaoDeFerramenta key={`${cartao.ferramenta}-${JSON.stringify(cartao.iniciais)}`} ferramenta={cartao.ferramenta} iniciais={cartao.iniciais} nivel={2} comIcone aoCancelar={() => cartaoDaConversa(CONVERSA_NOVA).guardar(undefined)} />
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › abaixo da recusa, a linha e o botão abrem
- {ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.SEM_MATERIAL_DA_SERIE && <AtalhoDaRubrica conversa={chave} pedido={ciclo.pedido} />}
+ {ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.SEM_MATERIAL_DA_SERIE && <AtalhoDaRubrica conversa={CONVERSA_NOVA} pedido={ciclo.pedido} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o cartão da Rubrica abre pelo menu
- <CaixaDoAssistente turmas={turmas} turma={turma} conversa={chave} start={startNestaConversa} respondendo={emCurso(ciclo)} desligada={suspensa || cartaoOcupaATela} />
+ <CaixaDoAssistente turmas={turmas} turma={turma} conversa={CONVERSA_NOVA} start={startNestaConversa} respondendo={emCurso(ciclo)} desligada={suspensa || cartaoOcupaATela} />
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: e2e/professor-conversa.spec.ts › a conversa longa com o cartão e o título de 80 letras
falha: toBeLessThanOrEqual(1)
- <div ref={miolo} className="flex min-w-0 flex-col gap-4 md:-mb-8 md:max-h-[calc(100dvh-var(--topo-do-painel,12rem))]">
+ <div className="flex min-w-0 flex-col gap-4 md:-mb-8 md:max-h-[calc(100dvh-var(--topo-do-painel,12rem))]">
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o primeiro não toma o lugar do segundo
- lugar.guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/inicio/Home.test.tsx › com dado: a caixa com a turma
- if (pedido.current) caixa.current?.querySelector('textarea')?.focus()
+ caixa.current?.querySelector('textarea')?.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › vai ao Início no mesmo lugar do histórico
- useEffect(() => FOCAR_A_CAIXA.guardar(undefined), [])
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › vai ao Início no mesmo lugar do histórico
- if (pedido.current) caixa.current?.querySelector('textarea')?.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › vai ao Início no mesmo lugar do histórico
- }, [temCaixa])
+ }, [])
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/inicio/Home.test.tsx › só com um pedido ou um cartão esperando
- {(ciclo !== undefined || cartao !== undefined) && (
+ {cartao !== undefined && (
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/inicio/Home.test.tsx › só com um pedido ou um cartão esperando
- {(ciclo !== undefined || cartao !== undefined) && (
+ {ciclo !== undefined && (
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o primeiro não toma o lugar do segundo
- respondendo={false}
+ respondendo={respondendo}
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › um cartão aberto pelo atalho fica em
- conversa={CONVERSA_NOVA}
+ conversa="outra"
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o pedido enviado do Início fecha o cartão
- cartaoDaConversa(conversa).guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o cartão da Rubrica abre pelo menu
- openCartaoNaConversa(conversa, { ferramenta: daFerramenta, iniciais: iniciaisDoPedido(daFerramenta, pedido, turma.valor) })
+ openCartaoNaConversa('outra', { ferramenta: daFerramenta, iniciais: iniciaisDoPedido(daFerramenta, pedido, turma.valor) })
```

```mutacao
arquivo: apps/web/src/areas/professor/routes.tsx
teste: e2e/professor-conversa.spec.ts › a conversa da colega, a de outra escola, a apagada
- <Route path={`${PROFESSOR_ROUTES.conversaAberta}?`}>{(parametros) => <Conversa conversaId={parametros.conversaId} />}</Route>
+ <Route path={`${PROFESSOR_ROUTES.conversaAberta}?`}>{(parametros) => <Conversa conversaId={undefined} />}</Route>
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › conta de quando o pedido saiu
- cicloDaConversa(conversaId).guardar({ etapa: 'esperando', pedido, chaveEnvio, desde, execucaoId })
+ cicloDaConversa(conversaId).guardar({ etapa: 'esperando', pedido, chaveEnvio, desde: Date.now(), execucaoId })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › "Só conversar" manda o pedido
- if (escolha === 'conversa' && !startNestaConversa(pedidoDeSoConversar(mensagem.proposta))) return
+ if (escolha === 'conversa' && !iniciar(pedidoDeSoConversar(mensagem.proposta))) return
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a consulta da execução falha depois do
- if (ciclo?.etapa === 'falhou' && ciclo.execucaoId !== undefined) startNestaConversa(ciclo.pedido)
+ if (ciclo?.etapa === 'falhou') startNestaConversa(ciclo.pedido)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › não alcança o pedido da conversa que não nasceu
- export const CONVERSA_NOVA = ''
+ export const CONVERSA_NOVA = 'nova'
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › continua na caixa
- const chegouComPedido = useRef(emCurso(ciclo) || (ciclo?.etapa === 'falhou' && cartao === undefined))
+ const chegouComPedido = useRef(emCurso(ciclo))
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/inicio/Home.test.tsx › o pedido de foco é desta chegada
- useEffect(() => FOCAR_A_CAIXA.guardar(undefined), [])
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: e2e/professor-conversa.spec.ts › a conversa longa com o cartão e o título de 80 letras
falha: toBeLessThanOrEqual(8)
- <section ref={secaoDoCartao} tabIndex={-1} aria-label={`Ferramenta ${ferramentaDoCatalogo(cartao.ferramenta).nome}`} className="min-w-0 scroll-mt-20 md:scroll-mt-0 rounded-cartao border-2 border-borda bg-superficie p-4 lg:p-5">
+ <section ref={secaoDoCartao} tabIndex={-1} aria-label={`Ferramenta ${ferramentaDoCatalogo(cartao.ferramenta).nome}`} className="min-w-0 scroll-mt-20 rounded-cartao border-2 border-borda bg-superficie p-4 lg:p-5">
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: e2e/professor-conversa.spec.ts › carregando e em erro, a tela não rola
falha: not.toMatch
- {conversaId !== undefined && conversa.isPending && pendente === undefined && <LoadingState rotulo="Carregando a conversa…" />}
+ {conversaId !== undefined && conversa.isPending && pendente === undefined && <><LoadingState rotulo="Carregando a conversa…" /><p>nota 10</p></>}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: e2e/professor-conversa.spec.ts › carregando e em erro, a tela não rola
falha: expect(await acoesCheias(page)).toBe(0)
- {conversaId !== undefined && conversa.isPending && pendente === undefined && <LoadingState rotulo="Carregando a conversa…" />}
+ {conversaId !== undefined && conversa.isPending && pendente === undefined && <><LoadingState rotulo="Carregando a conversa…" /><Button>Enviar de novo</Button></>}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: e2e/professor-conversa.spec.ts › carregando e em erro, a tela não rola
falha: document.documentElement.clientHeight)).toBeLessThanOrEqual(0)
- <div ref={miolo} className="flex min-w-0 flex-col gap-4 md:-mb-8 md:max-h-[calc(100dvh-var(--topo-do-painel,12rem))]">
+ <div ref={miolo} className="min-h-[150vh] flex min-w-0 flex-col gap-4 md:-mb-8 md:max-h-[calc(100dvh-var(--topo-do-painel,12rem))]">
```

```mutacao
arquivo: apps/web/src/components/ui/ai/QueueAlert.tsx
teste: e2e/professor-conversa.spec.ts › carregando e em erro, a tela não rola
falha: toBe(cheias)
- <Button variante="secundario" onClick={aoTentarDeNovo}>
+ <Button onClick={aoTentarDeNovo}>
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o campo da caixa é o mesmo, com o foco
- const chegouComPedido = useRef(emCurso(ciclo) || (ciclo?.etapa === 'falhou' && cartao === undefined))
+ const chegouComPedido = useRef(ciclo?.etapa === 'falhou' && cartao === undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › não é levada à caixa
- const chegouComPedido = useRef(emCurso(ciclo) || (ciclo?.etapa === 'falhou' && cartao === undefined))
+ const chegouComPedido = useRef(emCurso(ciclo) || cartao === undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o foco fica no cartão
- const chegouComPedido = useRef(emCurso(ciclo) || (ciclo?.etapa === 'falhou' && cartao === undefined))
+ const chegouComPedido = useRef(emCurso(ciclo) || ciclo?.etapa === 'falhou')
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian 1ª, revisor-geral 1ª, frontend-reviewer 1ª, test-engineer 1ª | Pedido do Início substituído por outro e depois recusado antes do `202` some sem aviso nem "Tentar de novo" (e o caso de teste que fixe o esperado) | `TODO.md`. Lidos `prd.md` RF1 e `cenarios.md` §3: "pedido no ar" só trata o `202` do primeiro, e "falha antes do `202`" o pedido que está na tela. Avisar pede desenho e texto que a spec não tem |
| infra-guardian 1ª | Recarregar `/conversa/:id` com a execução em curso não mostra "pensando" nem relê | `TODO.md`: a limitação vem de antes, e o revisor pede tarefa própria |
| infra-guardian 1ª | `infra/k6/justica-entre-escolas.js`: o cenário não lê `GET /assistente/conversas/:id/mensagens` | `TODO.md`: arquivo que a tarefa não toca |
| privacy-guardian 1ª | Aviso de "não escreva nome de aluno" na caixa de pedido, agora que o título aparece grande | `TODO.md`, avaliar junto da 10.0: texto de tela novo |
| frontend-reviewer 1ª | Rolagem interna também condicionada à altura (celular deitado) | `TODO.md`: `cenarios.md` §3, "cabe na janela", fixa a regra do `md` para cima |
| frontend-reviewer 1ª | Sem a lista, quem sai de `/conversa/:id` só volta pelo histórico; "Voltar ao pedido" abaixo da dobra a 360 × 740 | Tarefa 6.0 (a lista); a spec não vai à `develop` sem ela |
| frontend-reviewer 1ª | "Ver mensagens anteriores" que falha não diz nada | `TODO.md`: já era assim |
| frontend-reviewer 1ª | Caixa desligada com o cartão toma quase metade da tela no celular | `TODO.md`: já era assim |
| frontend-reviewer 1ª | Duas conversas com a mesma ferramenta dividem o "Gerando…" e o resultado | Tarefa 14.0 |
| frontend-reviewer 2ª | `Conversa.tsx:227` e `:278`: a 1366 × 768, numa conversa com título, "Gerar atividade" abre meio coberto (vai de 565 a 609 px, e a barra começa em 590); a área rola e o Tab traz o botão à vista | `TODO.md`, para a 14.0, que mexe no cartão dentro da conversa. Não bloqueia, pelo revisor |
| frontend-reviewer 2ª | `e2e/professor-conversa.spec.ts:499`: `oCartaoAbreNoTopo` usa só `toBeLessThanOrEqual(8)` e passa também se o cartão rolar além do topo; comparar o valor absoluto | `TODO.md`, para a 14.0, que altera esse spec |
| frontend-reviewer 2ª | A 360 px a barra de baixo mostra "FERRAMEN…" e o topo corta o nome da escola em "Colég…" | `TODO.md`: é da casca, fora desta tarefa |
| revisor-geral 2ª | `Conversa.tsx`: os comentários das linhas 171 e 175 dizem a mesma coisa; deixar na 175 só por que o cartão aberto fica de fora (`cartao === undefined`) | `TODO.md`, para a 14.0, que altera o arquivo |
| revisor-geral 2ª | `techspec.md` §9, "A conversa à vista é a do endereço": falta a exceção do "Tentar de novo" depois de a consulta da execução falhar, que repete a mesma `chaveEnvio` sem `conversaId` (`Conversa.tsx:137-140`); a 14.0 vai ler | `TODO.md`, para a 14.0 |
| test-engineer 2ª | `Conversa.test.tsx`, caso do `/conversa/nova`: a limpeza `cicloDaConversa('nova').guardar(undefined)` não roda se uma asserção falhar antes; pôr `'nova'` em `CONVERSAS`, que o `beforeEach` limpa | `TODO.md`, para a 14.0, junto do arquivo |
| test-engineer 2ª | Pedido do Início substituído e recusado continua sem caso que fixe o esperado | Já está no `TODO.md`; o teste nasce com o desenho do aviso |
| privacy-guardian 2ª | O aviso na caixa de pedido deve usar a mesma frase do cartão, que inclui a condição do aluno; o item do `TODO.md` só fala em nome | Completar o item que já está no `TODO.md` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-23 04:23:07 | 2026-12-23 04:23:54 | `tenancy-guardian` | 1 | APROVADO | aea9d1ffd2034a359 |
| 2026-12-23 04:22:53 | 2026-12-23 04:24:00 | `conformidade-reviewer` | 1 | APROVADO | af0d2160b10c99308 |
| 2026-12-23 04:22:47 | 2026-12-23 04:24:08 | `privacy-guardian` | 1 | APROVADO | ab027230846543733 |
| 2026-12-23 04:23:14 | 2026-12-23 04:24:42 | `infra-guardian` | 1 | APROVADO | a813870b5f52f3edb |
| 2026-12-23 04:23:28 | 2026-12-23 04:25:14 | `revisor-geral` | 1 | APROVADO | a792441976e48c07b |
| 2026-12-23 04:23:00 | 2026-12-23 04:25:57 | `frontend-reviewer` | 1 | APROVADO | a0784ad8b73a8692e |
| 2026-12-23 04:23:21 | 2026-12-23 04:26:20 | `test-engineer` | 1 | REPROVADO | aead1075e96334bfb |
| 2026-12-23 05:10:01 | 2026-12-23 05:10:33 | `privacy-guardian` | 2 | APROVADO | a40c42a062b9ff31d |
| 2026-12-23 05:10:10 | 2026-12-23 05:10:40 | `conformidade-reviewer` | 2 | APROVADO | a0c7250d22dc02419 |
| 2026-12-23 05:10:28 | 2026-12-23 05:10:58 | `tenancy-guardian` | 2 | APROVADO | ae2e2ca010529811d |
| 2026-12-23 05:10:36 | 2026-12-23 05:11:04 | `infra-guardian` | 2 | APROVADO | ae927d6c4b9146171 |
| 2026-12-23 05:10:49 | 2026-12-23 05:11:26 | `test-engineer` | 2 | APROVADO | a192180a645139b83 |
| 2026-12-23 05:10:57 | 2026-12-23 05:11:45 | `revisor-geral` | 2 | APROVADO | afccee7cf77be63a1 |
| 2026-12-23 05:10:19 | 2026-12-23 05:12:15 | `frontend-reviewer` | 2 | APROVADO | a4286110389987626 |
