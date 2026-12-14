# Achados das revisões — `tasks/correcoes/2026-12-14-infra-compose-build-eof.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-14 08:12:22 · `tasks/correcoes/2026-12-14-infra-compose-build-eof.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A mudança fica só no utilitário de teste `composeAssincronoOuFalha`, que sobe os contêineres das suítes de integração, e no teste dele. Nenhum schema, migration, DTO, rota, repository ou envio para provedor de IA foi tocado.

Fora da tabela de dados do docs/lgpd.md: nenhum campo novo.

Autorização por objeto: não se aplica. A mudança não cria nem altera rota.

Logs: limpos. A única saída nova é a mensagem do `Error`, montada com os argumentos do `docker compose` e o que o Docker escreveu, em `tools/testes/compose.ts`. Ela só existe quando os testes rodam e não leva dado de pessoa. O texto do Docker usado no teste é a saída da execução 49221189998 da esteira: nome de serviço, contexto do build e a linha do erro, sem nada de pessoa.

Auditoria: não se aplica. Nenhuma das ações que a regra 20 obriga a auditar foi tocada.

Envio externo: nenhum. Só o `docker` local é chamado, e no teste até ele é falso: só o `spawn` é substituído.

Seed/fixture: sintético. O teste em `tools/testes/compose.test.ts` usa como dado apenas a saída do Docker e nomes de serviço (`api-1`, `despachante-2`, a lista `SERVICOS_INFRA`).

Pergunta de fechamento: não muda. A mudança não acrescenta dado guardado nem destino de envio. A nova tentativa só volta a subir Postgres, Redis, storage e oidc-falso do ambiente de teste, conforme `SERVICOS_INFRA` em `tools/ci/compose.ts:133`, e o banco efêmero que ela religa é o mesmo que as suítes já usavam.

Bloqueantes: nenhum.

Recomendações: nenhuma da regra 20. Para a revisão de infra, não para esta auditoria: a mensagem de erro repete a saída inteira da última tentativa. Hoje isso é inofensivo, mas se um dia uma suíte subir contêiner com dado de seed no `--wait`, vale conferir que o log de healthcheck do serviço não imprime dado de seed.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-14 08:12:28 · `tasks/correcoes/2026-12-14-infra-compose-build-eof.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- A mudança só toca a ferramenta de teste (`tools/testes/compose.ts:48-71`). Não muda request, fila, IA, migration nem código de produção, e o cenário de carga não precisa mudar.
- A nova tentativa vale só para `up`, e só quando a saída traz a frase de daemon perdido. Para que ela não esconda erro de verdade, há teste para build quebrado (`failed to solve`), para subida que passou mas traz a frase na saída, para comando que não é `up` e para o daemon que não volta nas voltas permitidas. Rodei `tools/testes/compose.test.ts`: 10 de 10 verdes. O teste usa só um `spawn` falso e não chama provedor pago.
- No pior caso, as voltas somam 5 × (5 s + `up` da infra + `up --build`), tudo dentro do `beforeAll` de 900 s (`infra/test/alertas.int.test.ts:87`). Se outra suíte de `infra/test` subir com `--build` e um `beforeAll` mais curto, o estouro aparece como timeout do hook, e não como a mensagem com a saída da última volta. Convém conferir os timeouts de `metricas`, `jobs`, `alerta-da-eliminacao` e `alerta-de-classificacao-atrasada`.
- Uma limitação continua sem cobertura, e a tarefa a declara: reinício do daemon fora de um `up` por essa função, como entre dois arquivos ou dentro de `recriarDoZero`, continua vermelho. Vale um item no `TODO.md`: pôr `restart` nos serviços do compose de teste, ou religar a infra no `globalSetup` de cada arquivo.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-14 08:12:52 · `tasks/correcoes/2026-12-14-infra-compose-build-eof.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A correção mexe só no suporte de teste de infra (`tools/testes/`) e não toca a arquitetura do produto. O documento não declara divergência.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

O retry só vale para o `up`, e o build quebrado de verdade (`failed to solve`) não entra nele. O `--faltando` não aponta nenhuma linha nova de produção sem bloco de mutação. O `beforeAll` do `alertas.int.test.ts` tem 900 s de prazo, que cobrem as cinco voltas.

Recomendações:
- `tools/testes/compose.ts:69-73`: se o `up` de `SERVICOS_INFRA` falhar por outro motivo (um `unhealthy`, por exemplo), o laço para e o erro sai como `docker compose up --detach --build --wait api-1 … falhou`, mas com a saída do `up` da infra. Na esteira isso faz procurar a falha no serviço errado. Vale dizer no erro qual comando falhou de fato, por exemplo guardando os argumentos do último comando executado.
- `tools/testes/compose.ts:56,68`: nenhum caso prova a espera de 5 s antes de cada volta. Com a espera em 0 e o `setTimeout` removido, a suíte continua verde, porque o `advanceTimersByTimeAsync(120_000)` engole qualquer valor. É a parte da correção que dá tempo ao daemon para voltar. Fica com o `test-engineer` decidir se merece um caso: a subida ainda pendente antes de os 5 s passarem.
- Efeito colateral a registrar no "O que não cobre": quando o daemon cai num `up` feito no meio de um caso, a nova volta religa toda a `SERVICOS_INFRA`. Isso inclui serviço que o caso parou de propósito, como o `redis-fila` em `infra/test/jobs.int.test.ts:148` e o `redis-cache` no ensaio de alertas. Só acontece quando o daemon cai, mas pode mudar o estado que o caso montou sem ninguém ver.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-14 08:12:54 · `tasks/correcoes/2026-12-14-infra-compose-build-eof.md`

VEREDITO: REPROVADO

Cenários exigidos:
- Caminho feliz: o `up --build` perde o daemon, a infra volta e a subida se repete.
- O daemon ainda não voltou na primeira volta (`Cannot connect`).
- Um build quebrado de verdade (`failed to solve`) não se repete.
- Uma subida que passou não se repete, mesmo que a frase do erro apareça na saída.
- Um comando que não é `up` não se repete.
- O daemon nunca volta: o erro estoura depois das 5 voltas, com a saída da última.
- A espera de 5 s antes de cada nova volta.
- Permissão e isolamento entre escolas não se aplicam: é ferramenta de teste, sem dado de escola.
- Concorrência não se aplica: o `up` repetido não tem efeito a mais, e a correção não cria operação paralela nova.

Cobertos: os seis primeiros, um teste para cada, em `tools/testes/compose.test.ts`, no bloco `composeAssincronoOuFalha: o daemon do Docker que cai no meio da subida`. Rodei o arquivo: 10 de 10 verdes.

Conferi os 8 blocos de mutação contra o `git diff`. Cada um ficaria vermelho pela asserção certa:
- As duas metades do regex: o teste 1 casa só com a linha `target …`, o teste 2 só com `Cannot connect`.
- Os três termos do `break`.
- O `if (resultado.codigo === 0)` antes de repetir a subida.
- A troca da subida da infra por `{codigo:0}`.
- O `<=` do laço, que daria 5 chamadas em vez de 6 e perderia a linha "última volta".

Só o `spawn` é falso, que é o que está fora. Não há `.skip`, nem teste comentado, nem chamada de IA.

Bloqueantes:
- **A espera de 5 s não tem teste nem bloco de mutação.** Ela está em `tools/testes/compose.ts:68`:
  `await new Promise((resolver) => setTimeout(resolver, ESPERA_PELO_DAEMON_MS))`
  - É cláusula nova e o documento a declara ("com 5 s antes de cada uma"). É ela que dá ao daemon tempo de voltar; sem ela, as 5 voltas acabam em menos de um segundo e a correção não serve na esteira.
  - Apagar a linha deixa os seis casos verdes, porque o `subir` em `compose.test.ts:152` adianta 120 s de uma vez e não separa as voltas.
  - **Correção exigida:** um caso que adianta 4.999 ms e confere que só houve `[SUBIR_TUDO]`, depois adianta 1 ms e confere `SUBIR_A_INFRA`. Acrescentar ao documento o bloco ` ```mutacao ` correspondente, que apaga a linha 68 ou zera `ESPERA_PELO_DAEMON_MS`, citando esse caso pelo nome.

Recomendações:
- A linha `--faltando: 5 linhas (8 blocos, 0 motivos)` em `tasks/correcoes/2026-12-14-infra-compose-build-eof.md:48` parece sobra da saída da ferramenta e contradiz os blocos logo abaixo, três dos quais têm `falha:`. Tirar, ou trocar pela saída atual.
- Falta um caso em que a infra religada falha por outro motivo (por exemplo `unhealthy`). Hoje o laço para e o erro sai com o cabeçalho `docker compose up --detach --build … falhou` e a saída da subida da infra. Um caso fixaria esse comportamento, e talvez valha dizer na mensagem que foi a infra que falhou.
- O `^` do regex não tem mutação; sem ele o teste segue verde. É menor: só deixaria casar a mesma frase no meio de uma linha.
- O documento diz "dez vezes seguidas, 10 de 10" para um arquivo de 10 casos. Vale deixar claro se são 10 execuções do arquivo ou 10 casos verdes.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-14 08:31:16 · `tasks/correcoes/2026-12-14-infra-compose-build-eof.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. O diff desta rodada muda só a infraestrutura de teste: a nova tentativa de `composeAssincronoOuFalha` em `tools/testes/compose.ts`, quatro casos novos em `tools/testes/compose.test.ts`, mais texto em `TODO.md` e no arquivo da tarefa. Não há migration, entidade, DTO nem endpoint.

Fora da tabela de dados do docs/lgpd.md: nada, porque não entra campo novo.

Autorização por objeto: não se aplica, porque nenhuma rota foi criada ou mudada.

Logs: limpos. A única mudança de saída é o texto do erro, que agora traz o último comando executado (`comando.join(' ')`) em vez do comando pedido, junto com `resultado.saida`, como antes. É a saída do `docker compose up` do ambiente de teste, ou seja, log de build e estado de contêiner, que só aparece no processo de teste ou da CI e nunca vai para a API nem para o cliente.

Auditoria: não se aplica, porque a mudança não lê dado de aluno, não exporta, não altera nota nem permissão e não aprova saída de IA.

Envio externo: nenhum.

Seed/fixture: sintético. As fixtures novas são só linhas de erro do Docker (`container educa-teste-storage-1 is unhealthy`, `target api-1: failed to solve`, `failed to receive status: rpc error`), sem dado de pessoa.

Bloqueantes: nenhum.

Recomendações: nenhuma de LGPD. O item novo no `TODO.md` (o reinício do daemon fora de um `up` continua sem cobertura) é de infraestrutura e não envolve dado pessoal.

Pergunta de fechamento: o diff não muda o que o sistema guarda sobre um aluno nem para onde isso é enviado, então a resposta ao pedido da secretaria continua igual à da rodada 1, que foi aprovada.

Correções exigidas na rodada anterior: nenhuma, então não havia o que conferir.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-14 08:31:17 · `tasks/correcoes/2026-12-14-infra-compose-build-eof.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança fica só em `tools/testes/compose.ts`, um utilitário da suíte de infra, que nunca roda em produção.
Rate limit: não se aplica
Fila e prioridade: não se aplica
Concorrência: protegida. É uma função sequencial de teste e não tem o padrão "busca, verifica, grava".
Índice e paginação: não se aplica
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: não se aplica
Bloqueantes: nenhum

O que conferi nesta rodada, no diff r2:
- Em `tools/testes/compose.ts:65-79`, a falha da infra religada agora faz `continue`. Assim, o daemon ainda caído gasta outra volta, e um `unhealthy` sai do laço e estoura com o comando da infra. O erro passa a citar o último comando que rodou, como a correção descreve. O `up` pedido só se repete depois que a infra sobe.
- Os quatro casos novos de `tools/testes/compose.test.ts:164-210` fecham as mutações sem cobertura que a 1ª rodada deixou: a espera de 5 s, com relógio falso, o comando citado no erro nos dois sentidos e a âncora `^` da regex. Rodei o arquivo e os 14 casos passaram, sem chamar provedor pago.
- O que a correção ainda não cobre está declarado no texto da tarefa e registrado no `TODO.md`, com dono: o reinício do daemon fora de um `up` e a infra religada desfazendo o serviço que um caso parou de propósito. É só no ambiente de teste e não afeta a produção.

Recomendações:
- Em `tasks/correcoes/2026-12-14-infra-compose-build-eof.md:131-158`, os quatro blocos `mutacao` novos estão depois da tabela de "Revisões". Essa seção é do hook e diz "Não edite à mão". Os blocos devem ir para a seção "Mutações", junto dos outros oito, para o hook não reescrevê-los nem misturá-los com a tabela.

## revisor-geral · 2ª rodada · REPROVADO · 2026-12-14 08:31:35 · `tasks/correcoes/2026-12-14-infra-compose-build-eof.md`

**VEREDITO: REPROVADO**

**Escopo:** respeitado. O diff da 2ª rodada só mexe na correção do daemon perdido, no texto do documento e numa entrada do `TODO.md`.

**Aderência à Tech Spec:** ok. Não há spec própria por ser correção. O que o documento agora diz bate com o código. Se a infra religada falhar, o erro nomeia o `up` da infra. Se a nova tentativa do `up` pedido falhar, o erro nomeia o comando pedido. O efeito colateral de religar um serviço que o caso parou de propósito está declarado em "O que não cobre".

**Portão local:** carimbo válido. O `conferir` respondeu: "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".

**Bloqueantes:**
- `tasks/correcoes/2026-12-14-infra-compose-build-eof.md:131-158`
  - **O que está errado:** os quatro blocos `mutacao` novos foram escritos à mão dentro da seção `## Revisões`, depois da tabela. O próprio texto da seção diz que ela é do hook e não se edita à mão. O hook acrescenta cada rodada no fim do arquivo (`acrescentarRevisao`, `tools/processo/documento-de-revisao.ts:289`) e pressupõe que essa seção seja a última (`documento-de-revisao.ts:135-137`). Do jeito que está, a próxima linha que o hook gravar (a desta rodada, a do `test-engineer`) cai depois do último bloco de código, separada da tabela e sem cabeçalho. O documento fica quebrado.
  - **Correção exigida:** mover os quatro blocos (os casos "cada volta espera 5 s", "infra religada que falha por outro motivo", "subida repetida que falha estoura com o comando pedido" e "a frase do daemon no meio de uma linha") para `## Mutações`, antes de `## Revisões`. A tabela tem de ficar como a última coisa do arquivo, e as linhas dela não podem ser alteradas.

**Recomendações:**
- `tasks/correcoes/2026-12-14-infra-compose-build-eof.md:55`: a frase "As 5 linhas são as que a ferramenta lista sem os blocos; com eles, não sobra nenhuma" contradiz a linha anterior, `--faltando: 5 linhas (12 blocos…)`, que já conta os blocos. Ou atualizar a saída do `--faltando`, ou dizer quais são as 5 linhas e por que ficam de fora.
- `tools/testes/compose.ts:65`: o comentário cabe na docstring da função, logo acima, que já explica a volta da infra. Assim a função não fica com dois lugares de explicação.

## test-engineer · 2ª rodada · APROVADO · 2026-12-14 08:31:50 · `tasks/correcoes/2026-12-14-infra-compose-build-eof.md`

VEREDITO: APROVADO

Cenários exigidos: a correção que pedi na 1ª rodada, que é provar a espera de 5 s antes de cada nova volta. Também as cláusulas novas do diff da rodada 2:
- o `continue` quando a infra religada falha;
- a variável `comando`, que dá o nome do comando no erro;
- a âncora `^` da regex `DAEMON_PERDIDO`.

Cobertos:
- **A espera de 5 s (a correção exigida foi feita).** O caso `cada volta espera 5 s antes de chamar o \`docker\` de novo` está em `tools/testes/compose.test.ts:164`. Ele adianta 4.999 ms e confere que só houve `[SUBIR_TUDO]`; adianta mais 1 ms e confere `SUBIR_A_INFRA`; depois repete o mesmo controle na segunda volta. O bloco ` ```mutacao ` que apaga a linha da espera cita esse caso, com `falha: toEqual([SUBIR_TUDO])`. Sem a espera, ou com `ESPERA_PELO_DAEMON_MS` zerado, as chamadas acontecem todas dentro dos 4.999 ms e o primeiro `toEqual` cai, ou seja, cai pelo motivo certo.
- **O `continue` (`compose.ts:73`).** O bloco que o apaga cita `daemon que ainda não voltou gasta outra volta…`. Sem o `continue`, a subida pedida rodaria logo depois do `DAEMON_FORA` e a sequência esperada `[SUBIR_TUDO, SUBIR_A_INFRA, SUBIR_A_INFRA, SUBIR_TUDO]` quebraria.
- **`comando = [...infra]` (`compose.ts:71`).** A mutação para `argumentos` cai em `o build que perde o daemon religa a infra…`, porque a sequência de chamadas muda.
- **`comando = argumentos` (`compose.ts:74`).** A mutação que apaga a linha cai em `subida repetida que falha estoura com o comando pedido…`: o erro passaria a nomear o `up` da infra, e o `toContain` do comando pedido falha.
- **O erro com `comando` (`compose.ts:78`).** A troca por `argumentos` cai em `infra religada que falha por outro motivo…`. O texto de `SUBIR_TUDO` não contém o de `SUBIR_A_INFRA`, então o `toContain` falha de verdade.
- **A âncora `^` (`compose.ts:52`).** Sem ela, o caso `a frase do daemon no meio de uma linha do log…` passa a tentar de novo: o `docker` falso registra a segunda chamada e `toEqual([SUBIR_TUDO])` cai.
- **Execução.** `npx vitest run tools/testes/compose.test.ts` deu 14 de 14 verdes.
- **Higiene dos testes.** Não há `.skip` nem teste comentado. O mock é só do `spawn`, que é coisa de fora, e a regra fica em `composeAssincronoOuFalha`, que não é mockada. O prazo é provado com relógio falso, sem depender de máquina folgada.
- **Contagem de blocos.** O `mutacoes.ts` lê os blocos no documento inteiro (regex `BLOCO` global), então os quatro blocos novos entram na contagem ("12 blocos").

Bloqueantes: nenhum

Recomendações:
- **Os quatro blocos novos estão no lugar errado.** Em `tasks/correcoes/2026-12-14-infra-compose-build-eof.md:131-158` eles ficaram depois da tabela da seção "Revisões", e não dentro de "## Mutações".
  - O `acrescentarRevisao` (`tools/processo/documento-de-revisao.ts:289`) acrescenta cada linha nova no fim do arquivo. A próxima rodada vai cair depois dos blocos e partir a tabela em duas.
  - A leitura continua funcionando: `lerRevisoes` pega as linhas com `|` do título até o fim, e `BLOCO` é global. É só organização do documento.
  - Sugestão: mover os quatro blocos para logo antes de "## Revisões", com Edit só nesse trecho.
- **Linhas `falha:`.** Os blocos de `compose.ts:52`, de `:71`, de `:74`, do erro em `:78` e do laço não têm a linha `falha:`. Hoje todos caem pelo motivo certo, mas com ela o portão garantiria qual `expect` tem de cair.
- **Contagem desatualizada.** "Vermelho antes: 3 casos" (`:27`) ainda fala da primeira versão. Os casos novos da rodada 2 são provados pelos blocos, e vale dizer isso em uma linha para quem fizer a validação.

## revisor-geral · 3ª rodada · APROVADO · 2026-12-14 08:41:57 · `tasks/correcoes/2026-12-14-infra-compose-build-eof.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção da esteira, sem seção na `techspec.md`, e o código continua igual ao que o documento descreve em "Correção".
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

A correção que a 2ª rodada exigiu foi feita. Os quatro blocos `mutacao` estão agora em `## Mutações` (`tasks/correcoes/2026-12-14-infra-compose-build-eof.md:117-144`):
- "cada volta espera 5 s"
- "infra religada que falha por outro motivo"
- "subida repetida que falha estoura com o comando pedido"
- "a frase do daemon no meio de uma linha"

`## Revisões` voltou a ser a última seção do arquivo (linhas 156-175). As seis linhas da 1ª rodada não mudaram em nada, e as seis da 2ª rodada vêm depois delas, no fim do arquivo, onde o hook escreve.

O diff desta rodada traz mais três mudanças. Conferi as três e nenhuma bloqueia:
- **`compose.ts`:** o comentário de dentro de `composeAssincronoOuFalha` passou para o JSDoc da função (`tools/testes/compose.ts:58-64`). Só o comentário mudou, nenhuma linha de código.
- **Seção `## Recomendações sem aplicar`:** é a seção do template (`.claude/skills/criar-tasks/task-template.md:273`). A única linha que manda algo para o `TODO.md` é a do `infra-guardian` (1ª), e o item está mesmo no `TODO.md`, na seção "Infra e operação".
- **Parágrafo de "Mutações":** foi reescrito e agora diz quais são as 5 linhas e quais blocos as cobrem.

Recomendações:
- `tasks/correcoes/2026-12-14-infra-compose-build-eof.md:53-56`: a linha `--faltando: 5 linhas (12 blocos, 0 motivos)` e a frase logo abaixo ("a ferramenta não lista nenhuma") parecem dizer o contrário uma da outra para quem lê sem contexto. Vale dizer que a linha é a saída da ferramenta sem os blocos, ou tirá-la.
