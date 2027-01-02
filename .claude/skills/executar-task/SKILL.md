---
name: executar-task
description: Procedimento do Implementador — execução de UMA única tarefa
argument-hint: <caminho do N_task.md>
user-invocable: false
---

Você implementa **uma única tarefa**. Não avança para outras. Quem roda isto é o Implementador
(`.claude/agents/implementador.md`), no andar da spec, a pedido do Orquestrador (`/seguir`, D78).

Você provavelmente está começando com contexto limpo, e isso é de propósito: contexto
acumulado de tarefas anteriores faz improvisar. Por isso o passo 1 não é opcional.

Tarefa alvo: `$ARGUMENTS`

## 1. Contexto — pular isto invalida a tarefa

Leia, nesta ordem:

1. O `N_task.md` da tarefa, inteiro
2. O que a seção "Contexto necessário" dele aponta: as seções da `techspec.md`, os requisitos do
   `prd.md`, as regras de `.claude/rules/` (cada uma explica o porquê, e o porquê é o que permite
   decidir os casos que a regra não previu) e o código. A Tech Spec inteira, só quando o documento
   não aponta seção: lê-la toda é começar com a janela cheia
3. O teste que a seção "Como testar" manda copiar, **antes** de escrever o seu: copiar o padrão que
   funciona é o que evita horas de tentativa
4. `docs/glossario.md`, para todo nome novo que a tarefa cria no código, no banco ou na tela
5. A skill `receitas-de-codigo`, quando a tarefa cria endpoint, tabela, job, chamada de IA, tela ou teste de isolamento: ela
   aponta a seção do guia, o exemplo real e as travas

O que é o produto está no `CLAUDE.md`, que já está no seu contexto. O `estado.md` da pasta é o diário
do Orquestrador: não é seu, nem para ler nem para editar.

## 2. Planejar antes de codar

Escreva um plano curto: arquivos a criar ou alterar, interfaces, e a lista de testes que
vão provar a regra.

Se o plano contradisser a Tech Spec, **PARE e envie ao Orquestrador que veio no `PEDIDO` o `/seguir DIVERGÊNCIA de Implementador`**,
com `Motivo: desenho`, a seção da Tech Spec e o que o plano pede (o formato está em
`.claude/agents/implementador.md`): quem tria é o Arquiteto. Não decida
arquitetura sozinho: a Tech Spec foi escrita por alguém que olhou o sistema inteiro, e você
está vendo um pedaço.

<critical>Divergência se registra; critério de aceite não se baixa. Baixar a régua é decisão de quem é dono da
tarefa, nunca de quem implementa, e a saída nunca é **editar o documento para acomodar o resultado** (reescrever a
linha de um cenário depois da medição, desligar um limite). O que diverge vai para a seção "Divergências resolvidas
nesta tarefa" do `N_task.md`, com o motivo, e, antes dos revisores, entra na `techspec.md`, no `cenarios.md` e no
documento que a seção 11 aponta, com o texto do código. Editar `.md` não caduca rodada nem carimbo, com uma exceção: o
`docs/runbook.md`, que a guarda `alerta-tem-runbook` lê, conta como código e caduca os dois
(`DOCUMENTO_QUE_UMA_SUITE_LE`, em `tools/processo/caducidade.ts`).</critical>

### Autoconferência antes de codar

O `test-engineer` é quem mais reprova, e cada reprovação custa uma rodada nova. Responda no plano, por escrito, as
treze perguntas da seção "Autoconferência" do `N_task.md`. Documento criado antes de 24/10/2026 pode não a ter: use a
do modelo, `.claude/skills/criar-tasks/task-template.md`. O caso que originou cada pergunta está em
`docs/processo-licoes.md`.

A primeira pergunta tem formato próprio, que o portão lê: cada cláusula do diff ganha um bloco na seção "Mutações".

````
```mutacao
arquivo: apps/api/src/<módulo>/<nome>.repository.ts
teste: apps/api/test/<nome>.int.test.ts › <nome do caso>
  .where(and(
-   eq(tabela.escolaId, escolaId),
    eq(tabela.id, id),
```
````

Linha que começa com `-` sai, com `+` entra, e com espaço é contexto: fica, e serve para o trecho existir uma vez só
no arquivo. Cláusula que só vale no celular (o ramo de toque, o menu de baixo) acrescenta ao cabeçalho a linha
`projeto: celular`; ela só vale para teste de e2e, e sem ela o caso roda no `chromebook`, onde essa cláusula não é
alcançada. O portão da tarefa aplica cada bloco, roda o teste citado, exige vermelho e restaura
(`tools/processo/mutacoes.ts`). O vermelho tem de vir de um caso que falhou: trecho que deixa o arquivo com erro de sintaxe, ou
o módulo sem carregar, é recusado como erro de carga. Troque-o por código válido.

Vermelho não basta: tem de ser o da cláusula. Toda asserção negativa (`not.toContain`, `not.toMatch`, `not.toBe`, `toHaveLength(0)`
e as que provam que algo não acontece) leva no cabeçalho do bloco a linha `falha: <trecho da linha do expect>` (por exemplo
`falha: not.toContain('insertAuditoria')`; se o `expect` se quebra em várias linhas, a pilha aponta a do matcher, e é o trecho dela que se copia): a corrida lê no relatório a linha do arquivo de teste em que o caso caiu e recusa o bloco
com "vermelho em outra asserção" se o trecho não está nela, e recusa o trecho que não existe no arquivo de teste. É o que pega
o caso que cai no `expect` positivo, antes da negativa, e deixa o bloco passar (cinco reprovações da X8). Se a recusa vier, a
mutação deixou de passar pelas asserções anteriores: troque-a por uma que as deixe verdes, não o trecho de `falha:`. Sem a linha,
vale o vermelho de qualquer caso, e então o `expect` que caiu se lê à mão, rodando o caso mutado uma vez, isolado. "Sem mutação" só vale com o
`--faltando` vazio e sem trava achada (pela ferramenta da spec ou pelo anexo de travas dela). E a prova que a tabela cita, um
caso ou uma ferramenta, tem de ler os arquivos da linha: abra o que ela lê antes de citá-la.

Antes de pedir a rodada, rode `node tools/processo/mutacoes.ts --faltando <documento>`: cada linha que ele lista ganha bloco
em "Mutações", ou a meia linha do motivo, e o começo de "Mutações" leva a linha `--faltando: <n> linhas (<n> blocos, <n>
motivos)`. Vale para o código de `tools/` também. Na X4, a 4.0 e a 6.0 reprovaram por linha que ele já apontava. **O
`--faltando` é o piso, não a lista**: ele lê também `infra/scripts/` e a migration `.sql` (`CHECK (`, `TRIGGER`, `WHEN (`, `REFERENCES`), o `.for(` e o ternário de
dentro de `${…}`, o `return` e a arrow sem chaves com comparação, o limite do zod em `packages/shared/src` e, na produção, a transformação de texto ou de lista (`.normalize(`, `.trim(`, `.filter(` e parecidas, sem o `.map` e o `.join`) e o decorador que muda a resposta ou a guarda (`@Header`, `@UseGuards`, `@RequirePermissao`); a linha com vários termos (`and(eq(a), eq(b))`, `a && b`, `a || b`) sai **um item por termo**, e
o termo só deixa a lista com um bloco que o **tire e deixe os outros** (trocar a linha inteira, ou citá-la como contexto, não o alcança) ou
com um motivo na seção "Mutações" cuja crase seja **igual** ao termo (de três caracteres ou mais); a linha de SQL ou de Lua em template string (`sql`, `execute(`, `query(`,
`eval(`, `defineCommand`, `redis.call`) também é listada, sem condição de TypeScript. O `and(` ou o `or(` que abre e fecha em linhas diferentes
(`.where(`, `and(`, `eq(t.escolaId, escolaId),`, cada um na sua: a cláusula de escopo da regra 10) sai **um item por argumento**, com a linha do
argumento (o de várias linhas é um item só), e o argumento só deixa a lista com um bloco que o tire e deixe os irmãos, que moram em outras
linhas, ou com o motivo de crase igual ao argumento. O bloco casa o argumento pelo **texto**: o que tira `eq(t.escolaId, escolaId),` de uma consulta
tira da lista o argumento igual de todas as outras do arquivo (o mesmo vale para o termo), e a cláusula de escopo da regra 10 pede um bloco por consulta, conferido à mão.
Ele ainda **não vê** (a) o SQL em template sem
etiqueta e fora de `execute(` e `query(`, (b) o `&&` dentro de um `and(` como grupo à parte, (c) o `&&` e o `||` com os operandos em linhas
diferentes (`t.escolaId === escolaId &&` numa linha e o resto na de baixo é cláusula de escopo que escapa), (d) o ternário (`return x ? a && b : c` deixa o `x ?` no primeiro termo),
(e) a linha sem condição que protege (a chamada que confere antes, a fiação de uma guarda, o campo zod), (f) o `or(` de dentro com o primeiro argumento
na linha da abertura e o modelo de texto com crase aninhada dentro de `${}`. Esses a pergunta 1 da autoconferência lista à mão: na F2c foram 8 reprovações do `test-engineer` por
cláusula que ele não listava, a maioria de termo e de SQL ou Lua, que agora saem da ferramenta. E cada linha da
tabela de testes ganha o caso na coluna "Caso" (pergunta 11); documento sem a coluna leva a lista "linha → caso" no plano.
Na tela a lista é longa (175, 113 e 75 linhas na 11.0, na 12.0 e na 14.0 da F6c), e o que ficou sem bloco foi justamente
o que importava. Toda linha que decide o que a tela diz ou deixa fazer ganha bloco: o botão que some ou se desliga, a
frase da D55 na confirmação, a contagem, a seção que aparece, o limite do formulário. Depois de aplicar uma ordem, rode o
`--faltando` de novo: o filtro de ano da 7.0 entrou na rodada 2 sem bloco. Confira à mão o que ele não vê: o `!` como
valor (`discursivasEmBranco: !escreveram.has(id)`, 6.0) e a soma (`+ textosNaoSalvos(...)`, 12.0).

## 3. Implementar

- Uma subtarefa por vez, marcando `[ ]` → `[x]` conforme avança
- Teste junto com o código, nunca depois. Teste escrito depois testa o que o código faz,
  não o que ele deveria fazer
- Sem `any`, sem `TODO` deixado para trás, sem teste comentado
- Vocabulário do glossário no código e no banco
- Lote retido (`*-retido-*.json`, `RETIDOS.json`, `docs/aia/ouro-retido/`) se inspeciona só pela forma (`jq 'keys'`,
  `jq length`), nunca pelo conteúdo: o texto que passa pelo terminal entra no contexto do modelo e contamina o lote (13.0 da F5b)
- Descobriu que a Tech Spec está errada: PARE e envie `/seguir DIVERGÊNCIA de Implementador`, com
  `Motivo: desenho`. Não improvise.
- Renomear peça que o documento não nomeia (fora do mapa, da adenda aprovada ou dos arquivos previstos) também é
  `DIVERGÊNCIA` de desenho, nunca "colisão" resolvida no próprio commit.

## 4. Portão da tarefa

<critical>O portão não é ferramenta de depuração. Enquanto um teste seu não passa, rode SÓ ele,
quantas vezes precisar; o portão roda uma vez, com os testes da tarefa já verdes: ele leva uns 30 minutos,
e cada tentativa de acertar um e2e por ele soma isso.</critical>

### Enquanto implementa: o teste isolado

```bash
npx vitest run --project unidade <arquivo.test.ts>
npx vitest run --project integracao <arquivo.int.test.ts>      # sobe o compose de teste
node tools/ci/e2e.ts --manter-ambiente e2e/<arquivo>.spec.ts                               # constrói a web, sobe o ambiente e roda só esse arquivo (entra na fila de carga sozinho)
flock /tmp/educa-carga.lock npx playwright test e2e/<arquivo>.spec.ts                      # de novo, com o ambiente de pé e só o spec alterado
```

**A fila de carga é do comando.** Cada linha tem o seu ambiente, mas a máquina é uma só: o e2e de duas
linhas ao mesmo tempo estoura os 30 s. O `portao-local.ts` e o `tools/ci/e2e.ts`
tomam o `flock /tmp/educa-carga.lock` sozinhos (`tools/ci/fila-de-carga.ts`): quem chega espera a vez e
avisa que está esperando, e você não digita `flock` neles. Só o `npx playwright test` direto, que não
passa por eles, continua com `flock /tmp/educa-carga.lock` na frente. **Nunca escreva laço de espera
com `pgrep`**: o padrão casa com a linha de comando do próprio laço, e o laço não sai. O hook recusa o `until` ou o `while` com `pgrep -f`, em
qualquer ponto, da condição ao `done` (o `|| break` do corpo e o `$( )` também), e diz o que fazer: esperar a notificação do segundo plano ou
usar `kill -0 <pid>` (`until grep -q fim log || ! kill -0 <pid>; do sleep 5; done`). O laço escrito dentro de `sh -c '…'` o hook não vê.

**O portão mede os casos de e2e que a tarefa alterou.** Caso de e2e cujas linhas o diff tocou e que passa de **metade do prazo** dele na máquina
deixa o portão vermelho, antes das mutações e sem carimbo: o runner da esteira leva perto do dobro e o prazo é 30 s, o que dá **15 s**.
O caso que já declarava `test.slow()` (90 s) ou
`test.setTimeout(n)` no HEAD é medido contra a metade desse prazo, também quando muda de arquivo; o prazo que você põe agora **não conta**
(`test.slow()` num caso novo, ou num que o HEAD tinha sem prazo, mede 15 s do mesmo jeito), e só `test.slow()` e `test.setTimeout(n)`
de corpo de caso são lidos. O caso lento que você não tocou não conta, e a mensagem diz arquivo, linha, projeto, segundos e limite. Olhe a duração que o `list` do Playwright já imprime no e2e isolado, e encurte antes do portão (semeie o dado
pela API em vez de pela tela, tire a espera que não prova nada) ou divida o caso. Dois avisos: o relatório só é lido quando a corrida passa,
então e2e vermelho reprova o portão pela falha e não diz quais casos estavam lentos; e um caso perto do limite oscila de uma corrida para
outra, por isso confira o isolado com folga (uns 12 s para o de 15 s), e não no limite.

**O portão puxa os testes de integração da migration.** Migration alterada que cria, apaga ou refaz índice, gatilho ou check soma aos alvos
os `*.int.test.ts` de `apps/`, `packages/` e `infra/` que escrevem na tabela por SQL direto (`update`, `insert into`), os que fazem `EXPLAIN`
sobre ela e os que citam o número da migration que a nova substitui, e escreve `▶ <arquivo> entra nos alvos: <motivo>`. Rode esses testes
isolados antes do portão: o gatilho novo recusa a linha que um teste que você não alterou grava. O `CREATE TABLE` com `CHECK` embutido não
puxa nada, e a leitura do SQL tem limites escritos no cabeçalho de `tools/processo/migrations-puxam-testes.ts`.

**O portão roda também o e2e que cita um texto que a sua tarefa tirou da web.** Texto removido de `apps/web/src` (um título, um
rótulo, um aviso, um `data-testid`) que algum `e2e/*.spec.ts` ainda cita, sem diferenciar maiúscula, põe esse spec nos alvos, mesmo
que você não o tenha alterado; o portão escreve `▶ e2e/<arquivo> entra nos alvos: cita "<texto>"`. Rode esse spec isolado antes do
portão e **atualize o texto no e2e**: o spec entra para rodar, e o caso lento que já estava lá não é cobrado de você (a duração só vale
para o caso que o diff tocou). Limites: o portão não acha (i) o spec que cita só um **pedaço** do texto removido (tirar "Governança da
escola" não puxa o spec que procura `/governança/i`), (ii) o texto de JSX que continua na linha de baixo começando em minúscula, nem o
template que atravessa linhas, e (iii) o texto citado só num ajudante de `e2e/support/`, que não puxa os specs que o importam. Ao
contrário, o texto só conta como tirado quando **nenhum** `apps/web/src/**/*.{ts,tsx}` (menos os `.test`) ainda o tem: o que sai de um arquivo e
continua em outro não puxa spec; o
spec que o procurava justamente na tela trocada cai na esteira. Troca de texto da tela: procure você mesmo, com `grep -rn` em `e2e/`, o pedaço que o e2e usa.

**Mudou a estrutura de uma tela** (tirou um título, um cartão, um item da navegação, ou levou um texto para outro elemento)? Rode
isolados, antes do portão, os specs de jornada que passam por ela: `e2e/casca.spec.ts`, `e2e/escola-montada.spec.ts`,
`e2e/aluno-fluxo.spec.ts` (aluno), `e2e/professor-lugares.spec.ts` e `e2e/acesso-da-turma.spec.ts` (professor) e
`e2e/roteiro-da-demonstracao.spec.ts`. Eles procuram por papel e lugar
(`getByRole('heading', { name })`, a lista de navegações), não por texto removido, e o portão não os puxa: na X4, os três
caíram só na esteira (o W12 pela 2.0, o Tutor pausado pela 3.0, o W1 pela correção do Eu).
Mudou uma tarefa de IA (`packages/core/src/ia/tasks/`) ou o que ela devolve? Rode `apps/api/src/ia/ia.int.test.ts` e
`apps/api/src/ia/limite-da-execucao.int.test.ts`. Na F7, a 9.0, a 16.0 e a 18.0 deixaram sete esteiras vermelhas assim.

Mudou código da web ou da API depois de subir o ambiente do e2e: repita o comando do
`tools/ci/e2e.ts`, que reconstrói. Comando que passa de dois minutos roda em segundo plano
(`run_in_background`), e você espera a notificação do fim; não use `sleep`. Espere a notificação do próprio comando em
segundo plano, não um `fim` escrito no log: se o processo morre, o `echo` depois dele não roda e ninguém avisa (na F6b, o
portão da 13.0 morreu às 23:39 e a espera durou até 03:15). Se precisar esperar por arquivo, a condição de saída inclui o
processo: `until grep -q fim log || ! kill -0 <pid>`.

### Tarefa com tela: olhe a tela antes do portão

Com o e2e da tarefa verde e o ambiente de pé, veja o que você fez. O teste prova que a tela funciona;
só olhando se vê texto cortado, bloco desalinhado, barra de abas que quebra, tela vazia em branco e
celular espremido. Entregar tela sem ter olhado é entregar pela metade: a Mesa fotografa as mesmas
telas, e o que você não viu volta como ordem de correção, com um ciclo a mais.

```bash
node tools/vitrine/vitrine.ts mostrar || node tools/vitrine/vitrine.ts montar   # as escolas sintéticas, cheia e vazia
node tools/vitrine/vitrine.ts foto <coordenacao|professora|aluno> <endereço da tela>… [--clicar 'text=<aba ou botão>']
node tools/vitrine/vitrine.ts foto <papel> <endereço da tela>… --vazia           # a mesma tela, sem dado nenhum
```

O endereço é o da área mais o da tela (`/coordenacao/…`, `/professor/…`, `/aluno/…`). O comando faz a
entrada sozinho, abre cada endereço e grava a página inteira em `.processo/vitrine/`, no computador
(1366 px) e no celular (360 px); página comprida sai em pedaços, e o que foi clicado entra no nome do
arquivo. Leia **cada** arquivo com a ferramenta de leitura, como imagem, e corrija antes do portão o
que o `frontend-reviewer` reprovaria (a lista está em `.claude/agents/frontend-reviewer.md`, "É
bloqueante o que se vê e se mede"). O comando termina com as **telas cuja página rola a 1366 × 768**
(a altura medida passa de 768 px): se o PRD diz que só o miolo rola, tela nessa lista é defeito seu, e
você a vê antes da Mesa.

A foto mostra o que o último `tools/ci/e2e.ts` construiu: mudou a web depois dele, reconstrua antes de
fotografar. A vitrine usa o banco de teste: não fotografe com teste rodando. Se a foto falhar, siga e
diga o erro na linha "Telas vistas" do relatório; não é motivo de `STATUS: FALHA`.

**Duas tentativas seguidas no mesmo teste sem entender a causa: pare de tentar.** Leia o erro
inteiro, um teste vizinho que já passa e o helper que ele usa (`e2e/support/`,
`apps/api/test/`). Se a terceira também falhar, não insista: envie o relatório do passo 7 com
`STATUS: FALHA`, dizendo o teste, o erro e o que você já tentou. Quem retoma recebe isso como contexto
e, na segunda falha, um diagnóstico do Arquiteto com o ponto exato.

### Com os testes da tarefa verdes: o portão, uma vez

```bash
node tools/processo/portao-local.ts --tarefa tasks/prd-<funcionalidade>/<N>_task.md
```

Ele roda os tipos, o lint, as duas guardas da esteira que não são teste (segredo commitado e
dependência com falha grave), a **unidade inteira**, os testes de integração, de e2e e de infra **que
a árvore alterou** e, por fim, **as mutações do documento** (cerca de dois minutos, mais o tempo desses
testes), e grava o carimbo em `.processo/portao.json`. Mexeu na seção "Mutações" depois dele, o
carimbo deixa de valer para ela.

Plano do Postgres (`EXPLAIN`) colado no documento da tarefa pode reprovar a guarda de segredo: ela lê
`Key: <valor>` como chave. As linhas `Sort Key`, `Group Key` e parecidas com nome de coluna já têm
exceção no `.gitleaks.toml`; outra linha que reprove sem ser segredo é `DIVERGÊNCIA`, com
`Motivo: portão`, e não se resolve apagando o plano. Para incluir um teste que você não alterou mas a tarefa pode ter quebrado
(o do módulo que usa o que você mexeu), passe o arquivo:
`node tools/processo/portao-local.ts --tarefa apps/api/test/<outro>.int.test.ts`.

**Lista fechada.** Alguns testes enumeram tudo o que existe de um tipo, e ficam vermelhos quando a
tarefa cria mais um: as rotas de um módulo, as métricas com `escola_id`, os arquivos que podem tocar
uma tabela, as ações de auditoria, as permissões. Eles não estão entre os alvos, porque você não
alterou o arquivo deles. Se a tarefa criou rota, métrica, permissão, ação de auditoria, tabela, ou
arquivo que lê tabela de outro módulo, procure quem enumera os vizinhos que já existiam, atualize a
lista nesta tarefa e passe o arquivo ao portão:

```bash
grep -rln "<um vizinho que já existia: a rota irmã, a métrica irmã, o arquivo irmão>" --include='*.test.ts' apps packages infra e2e
```

Se entrar na lista parece contrariar a regra que o teste cita, não atualize: é `DIVERGÊNCIA`, com
`Motivo: desenho`. Os que costumam ficar vermelhos: `apps/api/test/retencao.int.test.ts`,
`apps/api/src/assistente/assistente.int.test.ts` e `infra/test/metricas.int.test.ts`.

**Quem usa o que mudou.** Mudou contrato de rota, esquema ou constante de `packages/shared`, a assinatura de uma peça do
`core` ou um limite que outro caminho alcança: procure quem a usa e rode isolados os testes achados que você não alterou.
O portão só roda os que a árvore alterou. Na F2, a 8.0 trocou o contrato da lista e derrubou quatro specs de e2e que sobem a
lista pela tela, e o teto de 100 da 16.0 quebrou o caso de 501 da 10.0, que a validação pegou. **Acrescentar também conta**:
serviço no compose, rota, botão numa lista de ações, campo no retorno de um repository. O teste que confere o conjunto inteiro
(o inventário) quebra com o acréscimo. Dois deles o portão já roda sozinho quando o diff toca o inventariado
(`tools/processo/inventarios-do-portao.ts`): `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` com qualquer arquivo de
`packages/core/drizzle/`, e `tools/ci/compose.int.test.ts` com `infra/compose.yml`. Os outros continuam à mão: o mesmo
`tools/ci/compose.int.test.ts` quando você mexe no que ele lê além do `infra/compose.yml` (o `.env.example` e os estágios
`FROM … AS` dos Dockerfiles), `apps/api/test/convite.int.test.ts` (rotas com
"convite"), `ACOES_DO_ESTADO` em `e2e/professores.spec.ts`, o `toEqual` do retorno no `*.repository.int.test.ts`. Na F2c, foram
quatro vermelhos da esteira (1.0, 3.0, 10.0, 19.0) e a reprovação da 7.0 (cinco e2e da regra antiga). Campo novo
obrigatório num formulário quebra quem o percorre em `e2e/support/` (`professor-flow.ts`, na 7.0 da F4); e o teste que
escreveu a constante como número fica com o valor antigo (9.0 da F4): importe a constante.

```bash
grep -rl "<o nome que mudou>" --include='*.test.ts' --include='*.test.tsx' --include='*.spec.ts' apps packages infra e2e
```

**O catálogo.** Peça de `components/ui` nova, ou com prop nova, ganha a linha na `docs/interface.md` 10.2 no commit da
tarefa, como o `DaySelector` na 6.0 da F2b. O "não edite" do Contexto vale para a seção da tela, não para o catálogo da peça
que você mudou (na 7.0 da F2b, o `contadorAnunciado` do `Textarea` ficou fora e voltou como menor da validação).

O e2e inteiro e a suíte de infra inteira **não** rodam no portão da tarefa. Rodam na esteira do
GitHub, que o push do seu commit dispara e ninguém espera (D79): o que a tarefa quebrar fora dos alvos
aparece ali uma tarefa depois, e volta como correção. A consequência é sua: antes do commit, a regra
da tarefa só é provada pelos testes que estão entre os alvos.

Spec de e2e criado ou alterado roda também repetido, com os trabalhadores da esteira, sobre o
ambiente de pé: `flock /tmp/educa-carga.lock npx playwright test <specs da tarefa> --repeat-each 3 --workers 2`
(o `npx playwright test` direto: o `tools/ci/e2e.ts` ainda não repassa essas opções e roda a suíte inteira). A máquina roda o
e2e com 6 trabalhadores e a esteira com 2: uma ordem de entrega que só a máquina lenta produz passa em portão local.

**O hook bloqueia o commit sem carimbo mais novo que a última alteração.** Mexeu em qualquer arquivo
depois do portão, rode de novo: agora custa minutos.

Falhou algum, conserte. Não prossiga com teste vermelho, não desabilite teste, não use `.skip`.
Teste vermelho é informação. Se o que falha está **fora** dos arquivos da tarefa (um teste de outro
módulo, a auditoria de dependências), não conserte aqui: envie `/seguir DIVERGÊNCIA de Implementador`,
com `Motivo: portão`, e encerre o turno.

Enquanto um teste de integração ou de e2e roda, nada mais usa o banco de teste: nem outro agente, nem
outro comando seu em paralelo.

## 5. Revisão

<critical>A tarefa não fecha sem os revisores obrigatórios. Não é recomendação: o hook
`tools/processo/hook-revisoes.ts` registra cada rodada na seção "Revisões" do `N_task.md` e
BLOQUEIA o commit enquanto algum revisor obrigatório não tiver uma rodada que valha para o
código atual, com APROVADO nos que têm veto.</critical>

Obrigatórios são os marcados no `N_task.md` **mais `test-engineer` e `revisor-geral`, que toda
tarefa tem**, marcados ou não.

**Quem chama os revisores é a Mesa de revisão, não você**
(`.claude/skills/revisar-tarefa/SKILL.md`). Ela monta o prompt de cada um a partir da árvore, chama
na ordem certa e devolve o resultado. Quem implementa não escreve o prompt de quem o revisa (D78).

O `N_task.md` se muda com Edit. Script que reescreve o arquivo (python com `open(..., 'w')`, `sed -i`, `>`) não passa pelo
gancho do `Write`: na X6 cortou a seção "Revisões" da 2.0, da 7.0 e da 10.0 (`s = s[:i] + tabela`), e a rodada perdida só
ficou no `achados/`.

Antes de pedir, para cada linha de "Divergências resolvidas", procure a palavra do código no `techspec.md` e no
`cenarios.md` (`grep -n`). Não achou: a decisão entra lá agora, na seção que a coluna "Onde está na spec" cita (o aviso
crítico do passo 2). Com `cenarios.md` na pasta da spec, a linha que não o cita nessa coluna, nem diz `cenarios.md: não descreve`, deixa o portão
vermelho, com a linha, antes de qualquer suíte. Na F2, a 3.0, a 5.0, a 8.0 (quatro linhas) e a 10.0 reprovaram no `revisor-geral` por divergência que só
existia no documento da tarefa. A linha nova da `techspec.md` entra fora de qualquer tabela, com linha em branco antes e
depois (a 3.0 da F5a tirou uma rota da tabela da §4).

Essa conferência vale **antes de cada rodada**, a primeira e as seguintes, com mais cinco:

- cada caso citado na tabela "Testes que provam a regra" está no arquivo com esse nome (`grep -F` do começo do nome) e
  prova o que a linha diz, **tudo** o que ela diz: a linha com "e" (dois valores, duas condições) tem asserção para cada
  um. O nome que afirma ordem ou "só" tem a asserção da ordem, ou `toEqual`, e não `toMatchObject`, que aceita campo a
  mais. O item do "Contexto necessário" que diz o que acontece quando duas coisas se encontram (a vaga única dos dois PDFs)
  vira linha da tabela. Na F6f, a 4.0, a 8.0, a 11.0 e a 14.0 reprovaram com o caso existente provando metade da linha.
  Caso renomeado ou dividido numa rodada leva a linha junto (na F4, a 6.0 e a 8.0 reprovaram por isso);
- na guarda por lista de palavras ou expressão regular, cada alternativa e cada palavra tem um caso que fica vermelho
  quando ela sai. O `--faltando` vê a linha da expressão uma vez só, e um bloco qualquer a satisfaz: rode
  `node tools/processo/mutacoes.ts --alternativas <documento>`, que lista, de cada expressão regular e lista de palavras que
  o diff tocou, as alternativas de nível de topo e as palavras que nenhum bloco tira. Só conta o bloco que **remove** aquela,
  sem reescrevê-la nem mexer no resto: `conceitos?` trocado por `conceito` não a tira, e os parênteses do grupo ficam. O item repetido em dois lugares precisa
  de um bloco para cada um. Cada uma listada ganha o caso e o bloco, ou fica no documento com o motivo. Ele não vê a lista escrita de outro jeito
  (`new Set(['a', 'b'])`, chaves de objeto, array tipado, `.split(/ /)`; o cabeçalho de `tools/processo/alternativas.ts` diz o
  que lê): essa se confere à mão. Na F6f, o `test-engineer` reprovou por isso na 3.0 (r5 e r6), na 10.0 (r4) e em quatro correções;
- cada linha de "Recomendações sem aplicar" com destino `TODO.md` está no `TODO.md` da árvore (na F4, a 12.0 reprovou, e a
  5.0, a 7.0 e a 9.0 deixaram o trabalho para o Orquestrador);
- a rodada que mudou um texto, um nome ou uma regra (a da ordem de correção também) procura o termo antigo com
  `grep -rn` no `techspec.md`, no `cenarios.md`, no próprio `N_task.md` (tabela, Autoconferência, Divergências), em
  `docs/` (`interface.md`, `lgpd.md`, `runbook.md`, `infra.md`) e nos comentários do código. A linha
  `cenarios.md: não descreve` só vale com esse `grep` vazio. O critério da tabela que a medida não cumpre (o
  `paginaNaoRola` da 14.0 da F6c) é `DIVERGÊNCIA`, nunca recomendação nem frase nova em `docs/`. Na F4, a 1.0 e a 2.0
  reprovaram por isso. Na F6c, a 7.0, a 8.0 (duas rodadas) e a 14.0, e as duas escaladas da spec foram isso;
- a frase nova de documento ou de comentário que afirma um fato do repositório ("hoje nenhum código recusa", "falta o
  caso que prove", "nenhum outro spec usa esta função", "a 4.0 é anterior à 8.0") leva na Autoconferência o comando que
  a conferiu e o que ele devolveu: o `grep -rn` do comportamento nos testes, e não só do nome; o `grep` da função nos
  outros specs; o `git merge-base --is-ancestor`. A frase que outra tarefa deixou apontando para esta como futura
  ("chega na 12.0", "a partir da 6.0") passa a dizer o que vale agora. Na F11, a 1.0 e a 13.0 (duas vezes) reprovaram por
  frase assim, ela estava no centro da 9.0 e da 12.0, e três menores da validação foram frase que ficou para trás.

Rode `node tools/processo/portao-local.ts revisores <documento>`. Quem a linha "Revisores obrigatórios" traz e a
"Subagentes obrigatórios" não, acrescente com Edit: é o caminho que pede, não escolha sua. O bloco "Atenção" tem de sair
vazio. Na F5a, onze rodadas foram devolvidas por um dos dois.

Com o portão local verde, peça a rodada e **encerre o turno**
(`.claude/skills/seguir/protocolo.md`, item 2). O nome da Mesa veio no pedido do Orquestrador:

```
PEDIDO de Implementador
Tarefa: tasks/prd-<funcionalidade>/<N>_task.md
Rodada: primeira | nova, depois da ordem <arquivo>
Orquestrador: <o nome que veio no pedido dele>
```

### O que volta

- **`RELATÓRIO` com "APROVADO por todos":** a aprovação é final. Se a linha "Sem aplicar" aponta um
  arquivo, copie a tabela dele para "Recomendações sem aplicar" do `N_task.md`, como está, junto da seção "Sem aplicar" de
  **cada** ordem anterior deste documento (`.processo/ordens/<documento>-r<n>.md`), e cada linha com destino `TODO.md`
  vai agora ao `TODO.md`, na seção "Da <funcionalidade>, tarefa N.0", no mesmo commit: a conferência antes de cada rodada
  não alcança a tabela que chega com a aprovação (na F5a, a 6.0 e a 7.0 deixaram 25 linhas de fora). Depois siga
  para o passo 6. Quem decide o que se aplica e o destino do resto é a Mesa, não você.
- **`ORDEM DE CORREÇÃO` só com recomendações:** os revisores aprovaram, e a Mesa escolheu as
  recomendações baratas a aplicar. Aplique como qualquer ordem, rode o portão da tarefa e peça rodada
  nova: ela chama só quem caducou.
- **`ORDEM DE CORREÇÃO` com bloqueantes** (e, quase sempre, recomendações junto): abra o arquivo que
  ela aponta (`.processo/ordens/…`) e atenda **item por item**. Cada item traz o arquivo, o trecho como
  está hoje e o que o revisor exigiu, com as palavras dele; o código e o teste da correção são seus.
  Não amplie e não refatore o que a ordem não cita. Cláusula que entra por causa da ordem ganha o seu
  bloco em "Mutações", como qualquer outra. Antes de pedir a rodada, rode o `--faltando` de novo e, para cada mudança de
  comportamento da correção, procure com `grep` quem mais chama a função que mudou: na F6b, a 15.0 corrigiu o reenvio
  para a foto escolhida e a câmera, que chama o mesmo `receber` a cada 250 ms, virou rajada; a 4.0 trocou a espera por
  uma constante sem bloco. As duas escaladas da spec nasceram da correção da 1ª rodada. Depois rode o portão local e
  peça rodada nova.
- **`DEVOLUÇÃO`:** a rodada não começou. Faça o que a mensagem pede (quase sempre, rodar o portão com
  as suítes que ela cita) e peça a rodada de novo.
- **Item que não dá para aplicar** (não se aplica ao código, contradiz outro item, ou só se atende
  baixando um critério de aceite): não improvise. Envie `/seguir DIVERGÊNCIA de Implementador`, com
  `Motivo: ordem`, e encerre o turno.

### Caducidade

Mexeu em código depois de uma aprovação, a aprovação caducou, e o hook diz de quem na hora do
commit. A caducidade segue o que o revisor audita: mudança **só em arquivo de teste** (`*.test.ts`,
`*.spec.ts`, `test/`, `e2e/`, `__fixtures__/`) caduca só `test-engineer` e `revisor-geral`; mudança
**só em comentário** de `.ts`/`.tsx` caduca só o `revisor-geral`, salvo comentário com diretiva
(`MARCAS_DE_DIRETIVA`, em `tools/processo/caducidade.ts`); qualquer outra caduca todos. O carimbo não
tem exceção: mudou qualquer coisa, o portão da tarefa roda de novo. Por isso, na correção pedida pelo
`test-engineer`, mexa só no teste sempre que a ordem permitir.

**Não edite a seção "Revisões" nem nada dentro de `achados/`.** Quem escreve é o hook.

## 6. Conferência final

Antes do commit, com todos os revisores terminados:

```bash
node tools/processo/portao-local.ts conferir tasks/prd-<funcionalidade>/<N>_task.md
```

Carimbo inválido: rode o portão local de novo. Se ele mexer em código (formatação, snapshot),
volte ao passo 5 e peça à Mesa a rodada de quem o hook apontar.

## 7. Conclusão

Só depois de tudo verde e de a Mesa responder "APROVADO por todos":

- Marque a tarefa e as subtarefas dela `[x]` em `tasks.md`, e leve o `tasks.md` no commit (na F4b, 14 subitens ficaram em
  `[ ]` com as 13 tarefas feitas)
- **Faça o commit da tarefa na branch do seu checkout** (a da linha, `spec/<funcionalidade>--l<n>`,
  D79). Stage apenas os arquivos desta tarefa, incluindo o `N_task.md` com a seção "Revisões", a
  `techspec.md` e o `cenarios.md` quando uma
  divergência os mudou, e, se o hook os escreveu, `achados/<N>_task.md` e `achados/indice.md`, nunca
  `git add -A`.
  O `achados/indice.md` é da pasta, não da tarefa: se outro trabalho registrou rodada enquanto esta
  corria, a linha dele vem junto. **Leve assim.** O arquivo é só acrescentado, então a linha extra
  entra um commit mais cedo e nada se perde; tirá-la à mão perderia o registro dela.
  Veio um `achados-revisoes.md` de volta num merge (branch aberta antes de 22/09/2026)? Rode
  `node tools/processo/separar-achados.ts` antes do commit: ele separa e acumula, sem apagar o que
  já está em `achados/`. Ele mexe em mais coisa que a sua tarefa, e o stage acompanha: prepare a
  **deleção** do `achados-revisoes.md` e a pasta `achados/` **inteira**, não só o arquivo da tarefa
  — sem isso o commit vai sem a deleção e sem os blocos dos outros documentos.
  Mensagem no padrão `<Verbo> <o quê> (tarefa N.0)`, por exemplo
  `Implementa reivindicação de nome pelo link da sala (tarefa 4.0)`, com a linha
  `Revisões: <revisor> <veredito> (<n>ª rodada), ...` no corpo. Um commit por tarefa, nunca
  `--amend` em commit existente, nunca `--no-verify`.
  **A mensagem vai num arquivo, por `git commit -F <arquivo>`.** O hook procura `Revisões:` no começo de uma
  linha, e vários `-m` a deixam no meio do comando. Escreva a mensagem antes (na pasta de rascunho da sessão, ou
  em `.processo/`) e passe o caminho: o arquivo existe antes do comando do commit (`protocolo.md`, item 4).
  Antes do commit, `git diff --cached --name-only` confere com a lista dos arquivos da tarefa (um
  `git add` que falha num caminho errado não prepara nada daquele comando). Depois do commit e antes
  do push, `git show --stat HEAD` e `git status --short`: nada da tarefa pode ter ficado de fora. Se
  ficou e o commit ainda não foi enviado, `git reset --soft HEAD~1`, prepare de novo e refaça
- **Commit bloqueado pelo hook:** a mensagem diz qual revisor falta, reprovou ou caducou.
  Resolva o que ela aponta, pedindo à Mesa a rodada que falta. Não contorne: o hook também bloqueia
  commit que leva código de `apps/`, `packages/`, `infra/` ou `e2e/` sem `(tarefa N.0)` nem
  `(correção <slug>)`
- **Faça o push logo depois do commit**, para a branch do seu checkout: `git push -u origin HEAD`. Nunca
  para a `develop`: quem pousa é o Joaquim.
  O push dispara a esteira, e você não espera por ela: quem lê o veredito é o Orquestrador, ao fechar
  a tarefa seguinte (D79)
- Envie o relatório ao Orquestrador que veio no `PEDIDO` (`.claude/skills/seguir/protocolo.md`, item 2), começando por
  `/seguir RELATÓRIO de <seu nome>`, e encerre o turno:

```
/seguir RELATÓRIO de <seu nome>
Tarefa: tasks/prd-<funcionalidade>/<N>_task.md
STATUS: SUCESSO | FALHA
Modelo: <o seu, como aparece no cabeçalho do terminal>
Commit e push: <hash> em spec/<funcionalidade>
Revisões: <a mesma linha do commit, com todas as rodadas de cada revisor obrigatório>
Telas vistas: sim, por mim e pela Mesa (<quantas fotos>) | não (<o erro>) | a tarefa não tem tela
Motivo da falha: <se houver, com o arquivo a abrir>
Para o Joaquim: <cada linha nova do TODO.md com dono Joaquim, ou documento que contradiz decisão dele | nenhuma>
```

Contradição entre o código e um documento que registra decisão do Joaquim (a AIA, `docs/mvp-rapido.md`, `docs/lgpd.md`)
vai na linha `Para o Joaquim:`, além do `TODO.md`. Na F6d, a 13.0 deixou no `TODO.md` a AIA que dizia o contrário do
código, e ela só chegou a ele como o M2 da validação.

`STATUS: FALHA` é para quando você não consegue concluir e não é caso de `DIVERGÊNCIA`: diga o que
ficou feito, o que falta e o arquivo a abrir. O trabalho fica na árvore, sem descartar nada.

Sem dump de código. Sem histórico de raciocínio. Quem lê o relatório é o Orquestrador, e ele só
precisa saber se pode seguir. O que foi implementado, os testes e o portão ele confere nos
arquivos.
