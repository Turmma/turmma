# Achados das revisões — `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-23 15:22:49 · `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md`

```
VEREDITO: APROVADO
Tabelas verificadas: nenhuma nova nem alterada. O diff não tem migration nem schema.
Queries verificadas: nenhuma nova nem alterada. Nada mudou em apps/api, apps/worker nem packages.
  Conferi também:
  - Recusa por tamanho no servidor (apps/api/src/assistente/assistente.service.ts, #exigirNoTamanho):
    vem antes de qualquer consulta, e o rótulo da escola sai do contexto autenticado. O cliente
    não manda escolaId.
  - Memória da aba (memoria-do-professor.ts, recusadoJaDevolvido): guarda só a chaveEnvio, um UUID
    aleatório, por conversa. Usa createTabStore, que se esvazia pelo gancho aoTrocarDeSessao, o
    mesmo do ciclo e do cartão. Não vai a localStorage, ao endereço nem à API.
  - 422 que chega depois da troca de sessão: recusarEnvio devolve o estado atual quando a
    chaveEnvio não é a do pedido no ar, então o texto da escola anterior não é regravado.
Teste de isolamento: presente e efetivo (anterior a esta tarefa; esta não cria módulo, query nem
  endpoint, e por isso não exige um novo). Avaliado por leitura, não executei a suíte.
  - assistente.int.test.ts, "antes também da turma e da conversa": turma e conversa de outra escola
    e ids inexistentes recebem o mesmo 422. Quebra se a recusa passar para depois da busca.
  - Conversa.test.tsx, "o `202` que chega depois de a sessão mudar" e "a mesma conta que troca de
    escola": provam que a memória da aba se esvazia. Quebram sem o gancho de troca de sessão.
Bloqueantes: nenhum
Recomendações:
- apps/web/src/areas/professor/assistente/Conversa.test.tsx: falta um caso de troca de escola com um
  422 MENSAGEM_LONGA_DEMAIS na memória da aba, provando que a caixa da outra escola nasce vazia e que
  cicloDaConversa e recusadoJaDevolvido ficam sem valor. Hoje a garantia vem do mecanismo genérico de
  createTabStore, sem caso próprio para o texto recusado.
```

## revisor-geral · 1ª rodada · APROVADO · 2026-12-23 15:23:20 · `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md`

VEREDITO: APROVADO

**Escopo:** respeitado. Os três sintomas do documento foram corrigidos. O caso "ela escreveu outra coisa com o pedido no ar" ficou como estava, à espera da decisão do Joaquim.

**Aderência à Tech Spec:** ok. `techspec.md` §9 e as linhas do RF7 em `cenarios.md` continuam verdadeiras. A consequência da marca está declarada no documento e não contraria o RF7.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo). Conferi no começo e no fim da revisão. Não rodei os testes nem as mutações de novo.

**Bloqueantes:** nenhum.

**Recomendações:** as duas primeiras são leitura do código, sem execução.

1. **A frase corrigida volta quando ela sai da conversa e retorna.** `recusaDitaNaCaixa` é um `useState` de `TelaDaConversa` (`apps/web/src/areas/professor/assistente/Conversa.tsx:121`), que é remontada pela `key` da linha 98.
   - Depois de passar de 600, encurtar, sair e voltar, a falha reaparece na conversa. É o mesmo tipo de causa do sintoma 1: estado que morre com a tela enquanto o ciclo fica na memória da aba.
   - O documento diz que a frase "não volta quando o excesso é apagado", o que só vale com a tela montada.
   - Sugestão: guardar essa marca ao lado de `recusadoJaDevolvido`, com um caso de remontagem, ou limitar a frase do documento.

2. **Frase de recusa com a caixa vazia.** Se ela sai sem mexer no texto devolvido e volta, vê "O pedido passou de 600 caracteres… Resuma o pedido", mas o texto não está na caixa nem na conversa (`CaixaDoAssistente.tsx:84` e `Conversa.tsx:318`).
   - O documento declara a perda do texto, mas não que a frase continua sozinha. O teste "montada de novo, a caixa não recebe outra vez…" fixa esse comportamento.
   - Sugestão: não repetir a falha quando o texto já voltou e a caixa foi montada de novo. Se for decisão de produto, juntar ao item do Joaquim no `TODO.md`.

3. **Nome `vista`** (`CaixaDoAssistente.tsx:82`). Não diz do que se trata. `recusaTratada` deixaria mais clara a diferença entre "já vi esta recusa" e "o texto voltou", que é o centro da correção.

**Fotos:** li todas as fotos listadas, nas duas escolas, no computador e no celular.
- O contador mostra "48.001 de 600 caracteres".
- Com 601 caracteres depois do 422, a frase aparece uma vez só, dentro da caixa.
- Depois de encurtar o texto, nenhuma frase fica na tela.
- Nada aparece além do que a tarefa pediu.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-23 15:23:26 · `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md`

VEREDITO: APROVADO
Tela vista: sim (20 fotos lidas, cheia e vazia, a 1366 e a 360 px)
Estados: ok. A correção não mexe em carregando, vazio nem no `ErrorState`, que conferi pelo código. Nas fotos, o Início vazio convida e a recusa diz o que fazer.
Acessibilidade: ok. Depois do 422, acima de 600 fica um `role="alert"` só, junto do campo e ligado a ele por `aria-describedby` e `aria-invalid`. O foco continua na caixa e o anel aparece nas fotos.
Chromebook fraco: ok. Nada rola a 1366 × 768, nem com 48.001 caracteres. A contagem a mais por tecla em `CaixaDoAssistente` é desprezível.
Celular: ok para o que a tarefa mudou. Não há rolagem horizontal nas fotos, o enviar continua com 44 px, e o contador mostra "48.001 de 600" sem quebrar. Não rodei o e2e do projeto `celular`.
Ação oficial protegida: sim (a tarefa não tem ato oficial).
Bloqueantes: nenhum.

Os três sintomas aparecem corrigidos. O separador de milhar e o alerta único se veem nas fotos, e o "texto não volta outra vez" confirmei pelo código e pelos casos novos de `Conversa.test.tsx`, que não rodei.

Recomendações:

1. **O texto recusado agora pode se perder** (`apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx:82-91`).
   - A marca é gravada assim que o texto volta, mesmo que ela não tenha mexido nele. Se ela for a Ferramentas procurar o cartão Rubrica, que a própria frase indica, e voltar, a caixa está vazia.
   - A conversa também não mostra o pedido (`conversa.ts:44-46`), então ela lê "Resuma o pedido" sem ter o que resumir. Antes da correção o texto voltava.
   - O arquivo da tarefa registra isso como consequência escolhida e o caso é raro, porque a caixa já barra acima de 600. Por isso não bloqueia.
   - Sugestão: gravar a marca na primeira vez que ela mexe no texto devolvido (no `aoMudar`). Quem apagou continua sem recebê-lo de volta, e o texto intocado permanece, como pede o RF7. O caso "a recusa que chegou com ela fora da conversa devolve o texto… uma vez" precisaria mudar junto.

2. **A frase escondida volta ao remontar** (`apps/web/src/areas/professor/assistente/Conversa.tsx:120-121`).
   - `recusaDitaNaCaixa` é estado da tela. Quem passou de 600, encurtou, saiu e voltou vê a recusa antiga de novo, com a caixa vazia.
   - Se o item 1 for feito, vale guardar essa informação na memória da aba, ao lado de `recusadoJaDevolvido`.

3. **Vistos nas fotos, anteriores a esta tarefa e já no `TODO.md`:**
   - a 360 px, acima de 600, a caixa toma quase a tela e cobre as mensagens (fica para a tarefa 9.0);
   - o nome da escola aparece cortado no topo ("Colég…");
   - a barra de baixo mostra "FERRAMEN…".

## test-engineer · 1ª rodada · REPROVADO · 2026-12-23 15:24:35 · `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md`

VEREDITO: REPROVADO

Uma cláusula nova está sem prova: a marca "já voltou" vale por pedido, e nenhum teste falha se ela passar a valer para sempre naquela conversa. O código está certo; falta o teste.

Rodei `Conversa.test.tsx` e `PromptInput.test.tsx`: 130 de 130 verdes. O `--faltando` deu 0 linhas. Não rodei o e2e, só li `e2e/professor-conversa-pedido-longo.spec.ts`. Das fotos, abri duas: `cheia-recusa-601--celular.png` (uma frase só, junto do campo) e `cheia-inicio-48001--computador.png` ("48.001 de 600 caracteres").

**Cenários exigidos:**
1. Depois do 422 o texto volta. Apagado por ela, não volta na mesma caixa nem na caixa montada de novo.
2. A recusa que chega com ela fora da conversa devolve o texto uma vez.
3. O recusado que não voltou, porque ela escrevia outro, continua disponível.
4. **Um segundo pedido recusado, com `chaveEnvio` nova, devolve o texto dele, na mesma caixa e depois de remontar.**
5. Há um só `role="alert"` acima de 600, tanto passando do limite depois do 422 quanto com o 422 chegando já acima. A frase não volta quando ela encurta o texto.
6. A falha do pedido seguinte volta a ser dita na conversa.
7. O contador usa separador de milhar.
8. Apagar a conversa limpa a marca.
9. Troca de escola e de pessoa na mesma aba (isolamento e permissão): a correção não toca API nem dado de escola. O que se aplica é a memória da aba, que o `createTabStore` esvazia na troca de sessão.

**Cobertos:** 1, 2, 3, 5, 6, 7 e 8, com asserção sobre o resultado. O 9 está nos dois casos "recomeço" do e2e. Não há `.skip`, teste comentado nem provedor pago; o mock é só o da rede. As corridas usam resposta presa e liberada, sem depender de prazo.

**Bloqueantes:**

1. **Cenário 4 sem teste** — `apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx:83-84`, com o caso em `apps/web/src/areas/professor/assistente/Conversa.test.tsx:2102`.
   - **O que está errado:** a marca agora sobrevive à caixa, então comparar pela `chaveEnvio` é o que impede a primeira recusa de calar todas as seguintes. Os blocos do documento só removem as comparações inteiras; nenhum prova que elas são por chave.
   - **Como confirmei:** apliquei duas mutações em memória, no transform do Vitest, sem alterar arquivo da árvore. As duas passaram com 136 de 136 verdes em `Conversa.test.tsx` e `Home.test.tsx`:
     - linha 84: `recusadoJaDevolvido(conversa).read() !== recusa.chaveEnvio` vira `recusadoJaDevolvido(conversa).read() === undefined`
     - linha 83: `recusa.chaveEnvio !== vista?.chaveEnvio` vira `vista === undefined`
   - **Consequência:** com qualquer uma delas, a professora encurta o texto, envia, é recusada de novo e perde o que escreveu, contra o RF7. O caso "a recusa seguinte, de um pedido novo, volta a ser dita na conversa" passa por esse caminho, mas só confere o alerta.
   - **Correção exigida:**
     - (a) Nesse caso, ou em um novo, conferir que a caixa traz o texto do segundo pedido, usando um texto diferente do primeiro para a asserção distinguir os dois.
     - (b) Um caso com remontagem: primeira recusa devolvida, sair e voltar, enviar outro pedido, segunda recusa, e o texto do segundo na caixa.
     - (c) Declarar as duas mutações acima na seção "Mutações". O caso (b) sozinho não mata a da linha 83, porque a caixa remontada nasce com `vista` vazia; quem a mata é o (a).

**Recomendações:**
- `Conversa.tsx:121`: `recusaDitaNaCaixa` é `useState` e morre com a tela, o mesmo padrão da causa 1. Quem passou de 600, encurtou, saiu e voltou vê a frase antiga de novo na conversa. Vale decidir se é o desejado e registrar no documento, ou provar com um caso.
- O Início e `/conversa` dividem o lugar `CONVERSA_NOVA`, e portanto a marca. Se o 422 chega com ela no Início, o texto volta lá, sem a frase, e a caixa de `/conversa` depois fica vazia com a frase. Não há caso em `Home.test.tsx` para essa ida e volta.
- `Conversa.test.tsx:2088`: conferir também que o texto novo, acima de 600, continua na caixa depois da recusa.

**Arquivos:**
- `apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx`
- `apps/web/src/areas/professor/assistente/Conversa.tsx`
- `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md`
- Sonda, para repetir com `MUT=marcaPorExistencia` ou `MUT=vistaPorExistencia`: `/tmp/claude-1000/s/585119299863/scratchpad/test-engineer-r1/sonda.config.mjs`

## test-engineer · 2ª rodada · APROVADO · 2026-12-23 20:21:30 · `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md`

VEREDITO: APROVADO

A correção exigida na 1ª rodada foi feita nas três partes.

**Correção exigida (cenário 4), item a item:**
- **(a) Feito.** "a recusa seguinte, de um pedido novo, devolve o texto dele e volta a ser dita na conversa" agora usa um segundo texto (`SEGUNDO`), diferente do primeiro, e confere que é ele que está na caixa (`Conversa.test.tsx:2117`).
- **(b) Feito.** "depois de sair e voltar, a recusa de um pedido novo devolve o texto dele" confere a caixa vazia na volta e, depois da segunda recusa, o texto do segundo pedido (`:2130-2132`).
- **(c) Feito.** As duas mutações estão na seção "Mutações".

**O que rodei:**
- `Conversa.test.tsx`, `PromptInput.test.tsx` e `Home.test.tsx`: 155 de 155 verdes.
- As duas mutações que passavam na 1ª rodada, de novo em memória e sem tocar na árvore. Cada uma derruba os casos (a) e (b) pelo motivo certo: `expected '' to be 'monta um plano de aula…'`. Sem mutação, os 14 casos do bloco passam.
- `mutacoes.ts --faltando`: nenhuma linha listada, de acordo com o documento.
- Não rodei o e2e nem repeti os outros 15 blocos de mutação. Não reabri as fotos: na tela, o código só mudou `vista` para `recusaTratada`.

**Cenários exigidos:**
1. O texto volta depois do 422 e, apagado por ela, não volta outra vez, nem na caixa montada de novo.
2. A recusa que chega com ela fora da conversa devolve o texto uma vez.
3. O recusado que não voltou, porque ela escrevia outro, continua disponível.
4. Um segundo pedido recusado devolve o texto dele, na mesma caixa e depois de remontar.
5. Há um só `role="alert"` acima de 600, e a frase não volta quando ela encurta o texto com a tela montada.
6. A falha do pedido seguinte volta a ser dita na conversa.
7. O contador usa separador de milhar.
8. Apagar a conversa limpa a marca.
9. Trocar de escola na mesma aba não leva o pedido nem a marca (isolamento).

**Cobertos:** os nove.
- O 9 ganhou caso próprio, que confere o pedido e a marca presentes antes da troca e ausentes depois.
- A recomendação da 1ª rodada, conferir que o texto acima de 600 continua na caixa depois da recusa, também foi atendida.
- A correção não cria rota nem regra de permissão, então não cabe caso de permissão novo.
- No que li do diff não há `.skip`, teste comentado nem provedor pago. O mock é só o da rede.

**Bloqueantes:** nenhum.

**Recomendações:**
- `Conversa.test.tsx`, caso da troca de escola: o `queryByRole('alert')` nulo no Início não prova nada, porque o Início nunca mostra a falha do pedido. Quem prova o caso são as duas leituras da memória da aba. Para o alerta valer, abrir também `/professor/conversa` depois da troca.
- Documento da correção, "Teste que reproduz": citar pelo nome os dois casos novos, o de sair e voltar com pedido novo e o da troca de escola.
- Documento, tabela de recomendações: "(item 5)" não aponta para nada no próprio documento.

As três pendências de comportamento da 1ª rodada estão no `TODO.md`, com o Joaquim como dono: a frase antiga que volta ao remontar, o texto não mexido que se perde ao sair, e a marca dividida entre o Início e `/conversa`.

**Arquivos:**
- `apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx`
- `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md`
- Sonda, para repetir com `MUT=marcaPorExistencia` ou `MUT=vistaPorExistencia`: `/tmp/claude-1000/s/585119299863/scratchpad/test-engineer-r2/sonda.config.mjs`

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-23 20:21:34 · `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md`

VEREDITO: APROVADO
Tela vista: sim (20 fotos lidas, cheia e vazia, a 1366 e a 360 px)
Estados: ok. A rodada não mexe em carregando, vazio nem erro. Nas fotos, o Início vazio convida e a recusa diz o que fazer.
Acessibilidade: ok. Com 601 caracteres depois do 422 há uma frase só, junto do campo, e o foco continua visível na caixa. Depois de encurtar o texto, a frase sai e o enviar volta a ficar ativo.
Chromebook fraco: ok. Nada rola a 1366 × 768, e o código de produção desta rodada só muda o nome de uma variável.
Celular: ok. Não há rolagem horizontal nas fotos, e o contador mostra "48.001 de 600" inteiro. Com 48.001 caracteres a página tem 1050 px e rola só na vertical. Não rodei o e2e do projeto `celular`.
Ação oficial protegida: sim (a tarefa não tem ato oficial).
Bloqueantes: nenhum
Recomendações: nenhuma nova. O que apontei na 1ª rodada está registrado no `TODO.md`, com dono Joaquim: o texto devolvido e não mexido se perde ao sair e voltar, e a frase antiga reaparece na conversa. A caixa que toma quase a tela a 360 px também já está lá, para a tarefa 9.0.

A 1ª rodada não tinha correção exigida. Conferi o diff desta rodada:
- Em `apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`, `vista` virou `recusaTratada`, sem mudar o comportamento e sem sobra do nome antigo.
- `apps`, `packages` e `e2e` na árvore são iguais ao snapshot `75f8bc9f`.
- `Conversa.test.tsx` e `PromptInput.test.tsx` passaram, 132 de 132.
- O texto novo em `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md` sobre a frase voltar ao sair e retornar bate com o código.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-23 20:21:49 · `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum nesta correção. A busca por insert/update em tabela de nota e por
  `Nota.aprovar` em apps, packages e tools não achou nada. — todos com autor humano? sim (não há caminho a reprovar)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. A correção não cria nem altera saída de IA, entrega ou aprovação; o 422 mostrado é
  recusa de pedido da professora.
Supervisão do tutor: ok. Nada do Tutor mudou. O `PromptInput` é compartilhado, mas o contador e a frase só
  existem na variante do professor.
Autonomia declarada e visível: sim (não muda aqui; não reauditei a tela da coordenação)
Bloqueantes: nenhum
Recomendações: nenhuma nova
```

**Rodada 2**
- **Correções exigidas:** eu não tinha exigido nenhuma na 1ª rodada.
- **O que mudou em `apps/`:** a variável `vista` virou `recusaTratada`, com a mesma lógica, e entraram casos novos em `Conversa.test.tsx`. O código da árvore é o mesmo do diff auditado.
- **Limite:** auditei por leitura; não rodei os testes nem as mutações.

**Medir o professor (D45, D64)**
- `recusadoJaDevolvido` guarda só a `chaveEnvio`, na memória da aba.
- A marca não vai à API nem à coordenação e não conta recusas por professora.
- `esquecerConversa` a limpa, e o caso novo de troca de escola confere que ela some.

**Discursiva e redação (D55)**
- A frase de recusa manda a professora ao cartão Rubrica para "rubrica de enunciado próprio". Isso é critério antes da aplicação, que a D55 permite.
- Nenhum campo, texto ou tela sugere nota, conceito ou devolutiva sobre texto de aluno.

**Fotos (li as 20, escola cheia e vazia, no computador e no celular)**
- O selo "IA" aparece ao lado de "Assistente de ensino" no Início.
- "O Assistente é uma IA e pode errar · Nada chega à turma sem você aprovar" aparece no Início e na conversa. No celular, com 48.001 caracteres, a frase fica abaixo da dobra e se chega a ela rolando. O selo continua visível no topo.
- Nenhuma foto mostra nota ou sugestão de nota, nada que induza uso, nem saída dificultada ("Sair" está sempre à vista).

Os itens que esperam decisão do Joaquim no `TODO.md` (texto devolvido que se perde e frase que volta ao remontar) são de usabilidade e não tocam a regra 70.

Arquivos auditados:
- `apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`
- `apps/web/src/areas/professor/assistente/Conversa.tsx`
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx`
- `apps/web/src/areas/professor/assistente/memoria-do-professor.ts`
- `apps/web/src/components/ui/ai/PromptInput.tsx`

## infra-guardian · 2ª rodada · APROVADO · 2026-12-23 20:21:56 · `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (só apps/web; API, fila, gateway de IA e migration não mudaram)
Rate limit: ok (inalterado)
Fila e prioridade: ok. O 422 sai em #exigirNoTamanho (apps/api/src/assistente/assistente.service.ts:158),
  a primeira checagem do pedido, antes do limite.
Concorrência: protegida. O pedido continua com uma chaveEnvio por envio. O 422 atrasado de um pedido já
  substituído é descartado em recusarEnvio (apps/web/src/api/ciclo-de-execucao.ts:53).
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (a contagem de recusas por escola continua no servidor; nenhum alerta novo)
Bloqueantes: nenhum
Recomendações: nenhuma nova. As da 1ª rodada estão no TODO.md com dono ou têm o destino no documento da correção.
```

**O que mudou desde a 1ª rodada:**
- **Código:** só a renomeação de `vista` para `recusaTratada`, sem mudança de comportamento.
- **Testes:** dois casos novos, um caso renomeado que passou a conferir o texto do segundo pedido, e uma asserção a mais. Os casos novos são "depois de sair e voltar, a recusa de um pedido novo devolve o texto dele" e o da troca de escola.
- **Correções exigidas:** eu não tinha exigido nenhuma.

**Estado em memória (item 5):** `recusadoJaDevolvido` fica na aba do navegador, guarda só a `chaveEnvio` e se esvazia na troca de sessão. Duas instâncias da API não são afetadas. A correção não acrescenta nenhuma requisição ao servidor.

**Verificação:**
- **Testes rodados:** `Conversa.test.tsx`, `Home.test.tsx` e `PromptInput.test.tsx`, com 155 de 155 verdes.
- **Não rodei:** o e2e e as mutações do documento.
- **Fotos:** abri só duas, `cheia-recusa--computador.png` e `cheia-recusa-601--celular.png`. As duas mostram a frase uma vez só. As demais ficam com o `frontend-reviewer`.

**Arquivos:**
- `apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`
- `apps/web/src/areas/professor/assistente/memoria-do-professor.ts`
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-23 20:23:11 · `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md`

VEREDITO: APROVADO

**Escopo:** respeitado. O diff desde a 1ª rodada traz a renomeação `vista` → `recusaTratada`, os casos de teste, os blocos de mutação e os itens do `TODO.md`. Nenhum comportamento novo.

**Aderência à Tech Spec:** ok. `techspec.md` linha 180 e as linhas do RF7 em `cenarios.md` continuam verdadeiras. A tensão com "o texto fica na caixa" (`prd.md` linha 53) está declarada no documento e no `TODO.md`, com dono.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo). Não rodei os testes nem as mutações.

**Bloqueantes:** nenhum.

**Recomendações da 1ª rodada:**
- **Nome `vista`:** aplicada.
- **A frase volta ao remontar a tela:** o documento agora limita a afirmação a "com a tela montada", e a mudança de comportamento foi para o `TODO.md`.
- **Frase de recusa com a caixa vazia:** foi para o `TODO.md`, na mesma decisão do texto que se perde ao sair e voltar.

**Recomendações novas:**
1. `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md:40-42`: a lista de guardas não cita dois casos que entraram nesta rodada. São "depois de sair e voltar, a recusa de um pedido novo devolve o texto dele", que só aparece no bloco de mutação, e "a mesma conta que troca de escola depois da recusa…", que não aparece em lugar nenhum. Vale citar os dois.

**Fotos:** li as 20, nas duas escolas, no computador e no celular.
- O contador mostra "48.001 de 600 caracteres".
- Com 601 caracteres depois do 422, a frase aparece uma vez só, dentro da caixa.
- Com o texto encurtado, nenhuma frase fica na tela.
- Nada aparece além do que a tarefa pediu.

**Um erro meu na revisão:** rodei `portao-local.ts --help`, que não existe como ajuda, e o comando entrou na fila do portão. Encerrei só os meus dois processos, que ainda esperavam atrás do portão da l3, e não mexi no da l3. Conferi de novo depois disso: o carimbo segue válido.

**Arquivos** (em ``):
- `apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`
- `apps/web/src/areas/professor/assistente/Conversa.tsx`
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx`
- `tasks/correcoes/2026-12-23-recusa-por-tamanho-na-caixa.md`
