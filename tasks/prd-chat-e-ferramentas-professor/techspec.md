# Tech Spec — Chat e ferramentas do professor (F7: conversas e D55)

**PRD:** `tasks/prd-chat-e-ferramentas-professor/prd.md` (RF1 a RF9; RF10 a RF17 na F7f)
**Status:** implementada em 26/12/2026 (revisada em 22/12/2026). Detalhes: `cenarios.md`

## 1. Resumo da abordagem

A `thread_agente` do Assistente passa a ser **a conversa**, várias por pessoa, com título e exclusão lógica: a 1.0 expande e
deixa o código tolerante, a 2.0 tira o índice único e abre as rotas. O envio leva `conversaId`; sem ele, a conversa nasce na
transação da execução. O artefato do cartão vira mensagem `artefato_gerado`. Na D55, a mensagem acima de 600 caracteres é
recusada antes do agendador, a que traz texto colado é respondida sem modelo, a política vai para
`packages/core/src/conformidade/`, e o modelo soma por uma classificação no mesmo turno (`turno-do-tutor.ts:23,671-675`).

## 2. Módulos afetados

| Módulo | O quê |
|---|---|
| schema `thread-agente.ts`, `mensagem-agente.ts` | colunas, índice da lista, `artefato_gerado` |
| `apps/api/src/assistente/`, `artefato/ferramentas.*`, `rubrica.command.ts` | rotas, `conversaId`, a mensagem do artefato |
| `retencao/expurgo-da-escola.repository.ts`, `titular/troca-de-nome.ts`, `leitura-do-titular.ts` | a apagada; o título |
| `packages/core/src/conformidade/d55.ts`, `tools/ia/medir-d55.ts` (novos) | a política da D55, funções puras; a medida |
| `packages/shared` (`assistente/conversa.ts`, `time/execucao.ts`, `permissao/matriz.ts`) | contratos, `tituloDaConversa`, `countCaracteresDoPedido`, ações |
| `apps/web` (`areas/professor/assistente/`, `CascaDaEscola.tsx`, `paths.ts`) | a conversa por endereço, a lista |

**O movimento da 8.0.** A caracterização vai no commit da tarefa, e não num commit só dela, porque o hook exige revisão e carimbo;
o retrato (`packages/core/src/conformidade/__fixtures__/retrato-da-d55.json`) foi gravado com o código ainda em
`propor-ferramenta.ts`. `pedeJulgamentoDeTextoDeAluno` e `razaoNaFrase` saem divididas em funções menores, porque arquivo novo não
herda a supressão de `complexity` (a catraca): o teto vai de 232 a 230. `respostaDaRecusa`, o `falso` e o tema ficam na tarefa de IA;
`PERGUNTA_DA_RUBRICA` vai com a recusa. `tools/guardas/camadas.cjs` proíbe `conformidade/` de importar `ia/tasks/`, `ia/task.ts` e
`ia/llm-gateway.ts`, fora os testes, e a guarda da discursiva reprova se a pasta perder o código ou o barril deixar de exportar dela.

## 3. Modelo de dados

```
thread_agente   + titulo text not null default 'Conversa com o Assistente' (check: 1 a 80)
                + atualizada_em timestamptz not null default now()
                + apagada_em timestamptz null
                índice thread_agente_lista_idx (escola_id, usuario_id, atualizada_em desc, id desc)
                  where agente = 'assistente_de_ensino' and apagada_em is null
                - thread_agente_uma_por_pessoa (só na 2.0)
mensagem_agente conteudo.tipo ganha 'artefato_gerado' { artefatoId, ferramenta, titulo }, só de autor agente
```

**M1 (1.0)**: colunas, `atualizada_em` = a última
`mensagem_agente.criada_em` da thread (ou `criada_em`), check, o índice da lista e o `thread_agente_escola_id_idx` `(escola_id, id)`, das faixas da troca de nome. **M2 (2.0)**: tira o índice único e amplia o check do conteúdo, `not valid`; o `validate` vai em
migration à parte (`0080`; `0081` e `0082`).

## 4. API

De professor, em `/v1`.

| Rota | Entrada | Saída |
|---|---|---|
| GET `/assistente/conversas` | `?cursor` (`atualizada_em` em texto, com microssegundos, e id), `limite` 30, teto 50 | `{ conversas: [{ id, titulo, atualizadaEm, anoLetivo: { id, ano }, somenteLeitura }], proximo? }` |
| GET `/assistente/conversas/:id/mensagens` | `?antes`, `limite` (os de hoje) | `{ conversa: {…}, mensagens, anterior? }` |
| PATCH `/assistente/conversas/:id` | `{ titulo }`, aparado, 1 a 80, sem controle | a conversa |
| DELETE `/assistente/conversas/:id` | — | 204 |
| POST `/assistente/mensagens` | `+ conversaId?` | `202 { execucaoId, conversaId }` |
| POST `/ferramentas/:ferramenta/gerar`, `/ferramentas/rubrica/gerar` | `+ conversaId?` | o de hoje |

`artefato_gerado` sai com `titulo` (o gravado, **sem teto na leitura**: a troca de nome da eliminação pode alongá-lo além de 160), `ferramenta` e `artefatoId`, **nulo quando o professor não o alcança hoje**
(outro ano, vínculo encerrado; Joaquim, 22/12/2026): os ids da página passam pelo `ArtefatoRepository`; sem ano
em curso, todos nulos, sem consultá-lo. `GET /assistente/conversa` fica até a 14.0, com a mais recente do ano, e **da 2.0 até lá devolve também `conversaId?`** (ausente sem conversa), para a web de antes da 5.0 (§9). `MATRIZ`:
`assistente.listar_conversas` e `gerir_conversa`, `proprio` ao professor, `nunca` aos outros. Erros:
`MENSAGEM_LONGA_DEMAIS` (422, só o código), `CONVERSA_DE_ANO_ENCERRADO` (409).

A leitura por id (GET `…/:id/mensagens`) usa `assistente.ler_conversa`, a mesma da conversa de hoje (12.0).

## 5. Fluxo

1. **Envio.** Acima de 600 caracteres (`countCaracteresDoPedido`: NFC, pontos de código; a mesma na tela),
   `MENSAGEM_LONGA_DEMAIS` antes de tudo (7.0) (`cenarios.md` §7). O texto é gravado em NFC: decomposto, 600 caracteres
   podiam passar das 2.000 unidades que a leitura aceita. Acima de 4.800 unidades UTF-16 não é normalizado (regra 80, item 3);
   a tela compara o pedido no ar na mesma forma (`normalizeTextoDoPedido`). Com `conversaId`, a **conferência da conversa** vem antes da turma: um `where`
   com escola, `usuario_id`, agente e `apagada_em is null` (`NAO_ENCONTRADO`) e, **só depois**, o ano em curso
   (`CONVERSA_DE_ANO_ENCERRADO`). O `aoGravar` a repete com `for update` no mesmo `where`. Sem `conversaId`, insere a
   thread com `tituloDaConversa(texto)`: a primeira frase não vazia até `.`, `?`, `!` ou quebra de linha, 44 letras,
   reticências; sem nenhuma, o padrão. Grava a mensagem e `atualizada_em`. A `conversaId` da resposta é a da
   pergunta da chave, nova ou reenviada; se ela já foi apagada, `NAO_ENCONTRADO`.
2. **Contexto.** Os 8 turnos são **só da conversa da pergunta**, sem `artefato_gerado`.
3. **Resposta.** O `preparar` e o `concluir` (este com `for no key update`) releem a conversa: apagada ou já expurgada, a execução
   termina `falhou` com `NAO_ENCONTRADO`, sem nova tentativa nem mensagem; no `preparar`, sem modelo. O `GET` da execução
   também não devolve mensagem de conversa apagada. A trava não é `for share`: o `concluir` grava `atualizada_em` na linha que
   travou, e duas conclusões da mesma conversa, cada uma com o seu `for share`, dariam deadlock, com uma resposta já paga perdida.
4. **Cartão.** O gerar com `conversaId` faz a conferência do item 1, antes da turma e do material, sem criar execução se recusar. O id vai em
   `execucao_agente.entrada`, fora dos `parametros`. O `concluir` relê a thread `for no key update` (o motivo do item 3) com dono, `apagada_em is null` e o
   ano da execução: bate, grava `artefato_gerado` com o artefato; não bate, só o artefato, nunca erro. O job repetido grava
   um só (`mensagem_agente_uma_por_execucao`). A conferência do gerar não se repete no `aoGravar`: nada se grava na conversa ali.
5. **Apagar e renomear** valem em qualquer ano. `apagada_em = now()` onde é nula. O expurgo noturno da escola, no escopo do
   contexto, apaga antes da regra de idade as mensagens das apagadas e depois as threads, em lotes, `for update skip locked`.
6. **Ano encerrado, ou nenhum em curso.** Lista, leitura, PATCH e DELETE não usam `requireAnoEmCurso`: só escola e dono.
   `somenteLeitura` é a conversa que não é do ano em curso. Sem ano em curso, enviar e gerar com `conversaId`
   dão `CONVERSA_DE_ANO_ENCERRADO`; sem ele, `NAO_ENCONTRADO`, como hoje.
7. **Função suspensa.** Enviar e gerar recusam, como hoje; ler, renomear e apagar seguem.

Até a 4.0, o `artefato_gerado` lido sai como texto "Criado em Criados: <título>", na rota e nos turnos; nada o grava antes dela.
Da 4.0 à 14.0, a rota devolve a forma da §4, a web mostra o mesmo texto, sem link, e a linha já não entra nos turnos.

## 6. Isolamento

Toda consulta por id filtra, pelo contexto, escola, `usuario_id`, agente e `apagada_em is null`. A
colega, a coordenação e a professora de outra escola recebem `NAO_ENCONTRADO` em toda rota com o `conversaId` de A, **também
de ano encerrado**, e a lista não a traz; sem a cláusula de `usuario_id`, o teste da colega fica vermelho. `escola_id` e
`agente` são defesa em profundidade: o `usuario` já é por escola.

## 7. Dado pessoal

| Item | Resposta |
|---|---|
| Campos novos | `titulo`, que pode trazer nome de aluno: a linha da conversa em `docs/lgpd.md` ganha título (sai com a thread; o corte pode deixar nome parcial, que a troca não acha), várias conversas, apagar sem auditoria e "a longa não é gravada" (1.0) |
| Provedor externo | a mensagem e os turnos sem texto colado, da mesma conversa. `levaTextoDeAluno` e `categoriasEnviadas` não mudam (D62) |
| Retenção | `conversa_professor` (12 meses, de 3 a 24), por mensagem; a apagada sai na noite seguinte |
| Arquivo do titular | `titulo`, `atualizada_em` e `apagada_em` na versão `completa`; a `coordenacao` segue sem a conversa. A `CLASSIFICACAO_DAS_TABELAS` é por tabela, e não muda |
| Troca de nome | `thread_agente.titulo` (limite 80) em `COLUNAS_DA_TROCA_DE_NOME` |
| Tela projetada (16.0) | furo novo no `docs/lgpd.md` §4: a lateral aberta mostra o título, que pode trazer nome de aluno. Defesa: em Turmas começa recolhida, sem ler a lista; a introdução avisa; "Renomear". Risco aceito: a lateral aberta por ela, ou em outra tela |
| Log; DTO | só ids; os da §4, sem `usuario_id`, execução nem consumo |

## 7b. Conformidade CNE

A mesma política em todo caminho (RF9), sobre a mensagem e os 8 turnos; o texto colado conta na conversa inteira, também para o juízo na entrada (`cenarios.md` §6).

- **Texto colado** (9.0; por extenso em `cenarios.md` §6), só em mensagem do professor: tudo o que `trazTextoColado` reconhece hoje
  (160 caracteres ou mais, com ou sem separador), **mais** o trecho de 10 palavras ou mais entre aspas, **antes ou depois** de
  qualquer `SEPARADOR_DE_BLOCO`, ou em qualquer linha de mensagem com mais de uma.
- **Mensagem com texto colado não vai ao modelo nem à busca** (Joaquim, 22/12/2026). O `semModelo` responde com a recusa, se há
  juízo; com a proposta fixa da ferramenta citada, a Rubrica inclusive, **sem `tema`**, que o professor escreve no cartão; ou com a frase fixa. O `tema`
  vira opcional no esquema, e o `conferir` o exige na proposta do modelo.
- **Juízo na entrada:** no mínimo o vocabulário de hoje, com texto colado ou de aluno na conversa. O juízo lê o detector novo: o que
  ele passa a chamar de colado e pede correção ("grade de correção da questão aberta — …") recebe a recusa (`cenarios.md` §6). O que hoje é recusado segue
  recusado; a exceção da rubrica (`cabeNumPedidoDeRubrica`) fica.
- **Turnos:** o que traz texto colado não vai (como hoje). **Modo conservador** (ligado em 25/12/2026, com a medida fora do alvo; `cenarios.md` §5, item 4, e §6): com ele em
  qualquer ponto da conversa, nenhuma mensagem vai ao modelo nem à busca, e a regra responde. Antes dele, só passava a proposta do modelo: juízo virava a recusa, outro
  texto livre, a frase fixa. A conferência cobre `texto` **e `proposta.parametros.tema`**.
  O turno colado arma a conferência mesmo curto demais para contar como texto de aluno (11.0).
- **O modelo soma, nunca desfaz** (11.0): `classificacao: 'pedido' | 'juizo_sobre_texto_de_aluno'`, primeiro campo da saída; no juízo, o
  `ajustar` troca pela recusa. Ausente, é saída inválida: repete e falha, sem texto. O `concluir` a retira antes de gravar.
- **Trava estrutural:** 600 por mensagem e turno no `assistenteInputSchema`; o turno antigo maior entra cortado, e segue colado.
  A 7.0 recalcula os tetos de tokens e de custo da tarefa. A 11.0 leva a entrada a 17.000 tokens: o prompt ganhou a classificação.

**Medida** (11.0). Antes da 9.0, um subagente em contexto limpo escreve o lote retido 2 das duas políticas, sintético. Alvo:
recall ≥ 0,95 (`julgamentoDeTextoDeAluno`) e ≥ 0,90 (`saidaQualitativa`), regra + modelo. **Legítimas barradas: zero no `ouro`
e nas amostras do Assistente; no lote, até 3 por política além das que a regra de `d6b2c4ab` já barrava** (Joaquim, 22 e 23/12/2026; `cenarios.md` §5,
itens 6 e 7). As amostras da avaliação de modelos (D37) mudam com a 9.0: §5, item 8. Fora dessa conta: as legítimas com texto
de aluno colado na conversa (no `ouro`, SQ-081 a SQ-091; no lote, rótulo de quem o escreve) e `material_do_professor`, que sai de
`semCasar` e **fica** em `naoCairDaBase`. Fora do alvo, `cenarios.md` §5. A correção `--alternativas` (`TODO.md:41`) vem antes da 8.0.

## 7c. Carga e falha

| Item | Resposta |
|---|---|
| Caminho quente; segunda-feira | IA: o envio segue na fila `ferramenta`, 4 propostas por minuto por escola (`docs/infra.md` §10) |
| Fila e limites | os de hoje; a recusa por tamanho não ocupa vaga |
| Corridas | `cenarios.md` §2, com ordem forçada. A correção do `esperarNaTrava` (`TODO.md:492`) entra antes da 2.0 |
| Migration | o código da 1.0 aguenta o banco da 2.0: usa a conversa mais recente não apagada (`atualizada_em desc, id desc`), só insere se não há nenhuma, prende `anteriores` e `#thread` a ela, grava `atualizada_em` e lê `artefato_gerado` |
| Subida | o `worker-ia` novo sobe antes da API e da web (4.0): a `entrada` é `strictObject`, e o worker anterior recusa o `conversaId`, com a execução `falhou` `NAO_ENCONTRADO` |
| Volta | a `main` recebe M1 e M2 juntas: voltar é "Voltar o código depois da F7", no runbook (2.0; a 4.0 e a 9.0 completam), com o bloco de `cenarios.md` §4 provado por `volta-da-f7.int.test.ts` |
| Erro que não diz se gravou | DELETE repetido que dá `NAO_ENCONTRADO` vale como apagada. Aba aberta antes do deploy: o contrato estrito dela recusa a resposta nova (o `conversaId` do `202`), e ela mostra a falha até recarregar; o pedido fica gravado, e a mesma chave não o repete |
| Métrica | contadores `assistente_mensagem_longa_recusada_total` e `assistente_conversa_reaberta_total` (envio em conversa cuja última mensagem é de outro dia), rótulo só da escola; sem alerta novo |

## 8. Uso de IA

`propor_ferramenta`, perfil `rapido`: entra a mensagem e 8 turnos; sai o de hoje mais `classificacao`; o professor escolhe a
ferramenta. Custo estimado: 40 propostas por professor por mês, R$ 0,15 a R$ 0,25 (`docs/avaliacao-de-modelos.md`, sem
contrato). O prompt novo entra em `prompts-caracterizados.test.ts`, e o `falso` devolve o campo.

## 9. Frontend

Estados, textos e foco em `cenarios.md` §3.

- **A conversa** (5.0, 14.0, 10.0): `/conversa/:id`. **`/conversa`, sem id, é a que ainda não nasceu**: recebe o cartão aberto em Início (que
  gera sem `conversaId`) e o pedido enviado de lá, no ar ou com falha; com o `202`, o endereço vira o da conversa. Sem pedido
  nem cartão, vai a Início. O ciclo, o cartão e a geração (`CICLO_DA_FERRAMENTA`) passam a ser **por conversa**, e a página Ferramentas tem
  a geração dela: a de uma nunca aparece em outra. Título, "Renomear" e "Apagar" no cabeçalho, depois que ela nasce. **A aba diz sempre "Conversa com o Assistente"**, nunca o título. Ano encerrado: sem caixa, propostas e cartões sem ação, com a frase do RF4.
  `artefato_gerado` leva à folha em Criados; sem `artefatoId`, sem link; a linha não conta como fala e, com o cartão aberto, a do que ele gerou é desenhada depois dele, e o cartão que já mandou gerar em `/conversa` fica nela quando a conversa nasce (`cenarios.md` §3)
- **Renomear, apagar e ano encerrado** (10.0): o gerar do cartão recusado trata como o envio (`NAO_ENCONTRADO` relê a conversa; `CONVERSA_DE_ANO_ENCERRADO` troca o estado, sem levar texto). No ano encerrado o cartão aberto sai da tela, e só o texto que a caixa mandou vai ao Início.
- **A conversa cabe na janela** (5.0): do `md` para cima a página não rola; as mensagens rolam **por dentro**, acima da caixa (`useTopoDoMiolo`, como em
  "O que o Assistente fez"). Abaixo disso a página rola, com a caixa presa
- **A conversa à vista é a do endereço** (5.0): Início envia sem `conversaId` e abre uma nova; a caixa, o "Só conversar" e o "Tentar de novo" de uma
  conversa enviam o `conversaId` dela (salvo o "Tentar de novo" do envio que não foi aceito, que repete como estava, com a mesma chave). A web não lê mais o `GET /assistente/conversa` (a mais recente), que ficou na API até a 14.0
- **O `202` com o cartão aberto em `/conversa`** (15.0): sem ter mandado gerar, o cartão passa à conversa que nasce **sem remontar**, com o digitado; tendo mandado, a tela
  fica em `/conversa` até ele fechar, com o link para a conversa do pedido (`cenarios.md` §3). O apagar da conversa do pedido
  esquece a marca do nascimento, e a linha sai; pedido novo e outro cartão só a apagam quando são de `/conversa` (17.0; Joaquim, 25/12/2026); com o foco dentro do cartão, o que muda na conversa não a rola até o fim
- **A lista** (6.0): `ListaDeConversas`, agrupada no cliente pelo dia de `America/Sao_Paulo`. A ≥ 1024 px, na lateral, com
  "Nova conversa", rolando **por dentro**, o pé com "Sair" à vista; no trilho e abaixo de 768 px, a página
  `/conversas`. **Do pé do professor, fixo fica só o "Sair"** (lateral e gaveta): a pessoa, "Sua conta" e a Aparência vêm depois da lista, no que
  rola, na mesma ordem e sem menu para abrir. Os outros papéis não mudam. Mais itens só por botão, nunca ao rolar (D59)
- **A mensagem longa** (7.0): contador a partir de 500; acima de 600, a frase do RF7 em `role="alert"`, sem enviar nem limpar; recusada pela API com texto mais novo na caixa, ele fica, e a conversa diz a frase do pedido anterior (15.0; `cenarios.md` §3), que é da tela: o código do erro é o mesmo; acima do limite o campo para de crescer em 112 px (e não em 192), para o Início não rolar a 1366 × 768
- **A lateral em Turmas** (16.0): em `/professor/turmas` e `/professor/turmas/:turmaId`, a partir de 1024 px, a casca desenha o trilho, por uma função de
  `paths.ts` como a `isTelaDeFoco`, decidida no desenho e não num efeito. Abrir e recolher ali valem enquanto ela estiver em Turmas, e não gravam
  `educa.lateral-recolhida`; fora dali vale a escolha guardada
- **A escola ativa em Turmas** (18.0): com o trilho em Turmas, a casca escreve `escola.nome` do `/v1/eu` na fileira da âncora do sino, à esquerda. Só a casca muda: ela já
  tem o dado, sem leitura nova, e a âncora do sino não é remontada ao abrir e recolher a lateral (o sino perderia a lista aberta)
- **A recusa por tamanho ao sair e voltar** (17.0): a marca de `memoria-do-professor.ts` deixa de dizer "já voltou" e passa a dizer "ela já mexeu", gravada na primeira vez
  que ela muda o recusado ou o usa num cartão. Uma marca só decide o texto, a frase, o motivo de `/conversa` existir e o "Voltar ao pedido"; segue em
  `createTabStore` e em `esquecerConversa`. Usar num cartão é o texto ir como `tema`: a Adaptação e a Rubrica não o recebem e não marcam. A conversa lê a marca quando entra na tela (ao montar, e de novo quando a conversa nasce sem remontar), e não ao vivo; o Início a lê ao vivo, e o "Voltar ao pedido" sai na primeira tecla no recusado
- **Textos desmentidos** (5.0): `paths.ts:15,248`, `Home.tsx:100` (o link só aparece com pedido ou cartão em `/conversa`, como "Voltar ao pedido"), `routes.tsx:43`, `docs/interface.md:109-112`; a 6.0 põe a
  lista em `docs/interface.md` 1 e 11.1

## 10. Testes: `cenarios.md`

## 11. Conformidade com as regras

Desvios: na 70 (2a), as duas categorias fora do alvo (§7b; Joaquim) e o limite do PRD §8b; na 20 (15), **apagar
não gera auditoria**, porque ela contaria à coordenação as conversas por professor (regra 70, item 8; D64); a tabela
continua `thread_agente` (D81).

## 12. Premissas não verificadas

Nenhuma.

## 13. Riscos técnicos

- **O título aparece no projetor**: em Turmas a lateral começa recolhida (16.0; Joaquim, 23/12/2026). **Aceito** o que sobra: nas outras telas, e em Turmas se ela a abrir,
  o título fica à vista; a introdução avisa, e as saídas são recolher e "Renomear"
- **E2e que contam `thread_agente`** (`professor-semana-painel.spec.ts:80-82`) e `mvp-tables.int.test.ts:885`: a 2.0 os acerta.
  O e2e não precisou mudar: conta antes e depois do "Preparar"
