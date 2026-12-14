# Achados das revisões — `tasks/correcoes/2026-12-13-revisoes-simultaneas-sob-carga.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-13 21:38:58 · `tasks/correcoes/2026-12-13-revisoes-simultaneas-sob-carga.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção mexe só na trava de arquivo dos documentos do processo (`comTrava`). Ela está em `tools/processo/caducidade.ts` e muda o tempo de espera, o `statSync` com `throwIfNoEntry: false` e o `rmSync` com `force`. Não toca schema, migration, DTO, rota, repository nem envio para provedor de IA.

Fora da tabela de dados do docs/lgpd.md: nada. Nenhum campo novo.

Autorização por objeto: não se aplica. Nenhum endpoint mudou.

Logs: limpos. A única mensagem nova ou alterada é `trava presa em ${trava}`. Ela leva o caminho do documento do processo (por exemplo `…/9_task.md.trava`), que é um arquivo de tarefa do repositório e não guarda dado de pessoa. Ela vai para o `stderr` do hook pelo `registrar`.

Auditoria: não se aplica. Nenhuma ação da regra 20, item 10, foi tocada.

Envio externo: nenhum.

Seed/fixture: sintético. O arquivo `tools/processo/trava.test.ts` cria documentos vazios em `mkdtempSync(tmpdir())` com nomes `documento-N.md` e os remove no `afterAll`. Não há dado de pessoa.

Bloqueantes: nenhum.

Recomendações: nenhuma da minha regra. O limite que o próprio documento da correção registra (duas esperas que removem a trava nova uma da outra) é de concorrência no processo e não expõe dado pessoal. Cabe ao `test-engineer` e ao `revisor-geral`.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-13 21:39:08 · `tasks/correcoes/2026-12-13-revisoes-simultaneas-sob-carga.md`

VEREDITO: APROVADO

Esta correção não toca a regra 70. O que mudou é a trava de arquivo (`comTrava`) que os hooks de processo usam para gravar o documento de revisão, o índice de achados e o instantâneo de conteúdo. Só arquivos de `tools/processo/` a importam. As duas funções com nome parecido em `apps/web/src/api/sessao.ts` e `apps/web/src/operacao/api/sessao.ts` se chamam `comTravaDeRenovacao`, são outras e não mudaram. Nenhum código do produto (`apps/api`, `apps/web`, `packages/`) e nenhum `docs/regulacao.md` mudou.

Caminhos de escrita em Nota: nenhum nesta correção. A tarefa não cria, altera nem exercita escrita em `Nota` — todos com autor humano? sim (não se aplica)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nenhum fluxo de saída de IA mudou)
Supervisão do tutor: ok (o tutor não mudou)
Autonomia declarada e visível: sim (a declaração e a tela de governança não mudaram)

O que conferi nos três arquivos:
- **`tools/processo/caducidade.ts`:** muda o tempo de espera da trava (10 s passa a 60 s, mais que os 30 s a partir dos quais a trava conta como abandonada). Também lê a trava com `statSync(..., { throwIfNoEntry: false })` e remove a abandonada com `rmSync(..., { force: true })`. Nada disso grava dado de pessoa, chama IA ou mexe em nota, devolutiva, discursiva ou redação.
- **`tools/processo/trava.test.ts`:** usa só pastas temporárias e arquivos `documento-N.md` vazios. Não tem dado pessoal, nem sintético.
- **`tasks/correcoes/2026-12-13-revisoes-simultaneas-sob-carga.md`:** não traz pedido de nota, pré-correção ou decisão sobre aluno.

A correção ajuda a regra 70 de forma indireta. Antes, sob carga, um revisor podia sair com status 0 e sem a linha dele na tabela; com isso, uma revisão obrigatória, a minha inclusive, podia sumir do registro da tarefa. Agora a espera é maior que o prazo da trava abandonada, e esse caminho fica fechado.

Bloqueantes: nenhum

Recomendações:
- O limite que a própria tarefa declara continua: duas esperas que veem a mesma trava abandonada no mesmo instante ainda podem remover uma a trava nova da outra. Vale registrar no `TODO.md`, ou como item da retro, que uma revisão perdida desse jeito some do portão sem erro. Isso pede um hook morto e duas chamadas coladas; a carga sozinha não o produz.

Arquivos auditados:
- tools/processo/caducidade.ts
- tools/processo/trava.test.ts
- tasks/correcoes/2026-12-13-revisoes-simultaneas-sob-carga.md

## infra-guardian · 1ª rodada · APROVADO · 2026-12-13 21:39:32 · `tasks/correcoes/2026-12-13-revisoes-simultaneas-sob-carga.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: não se aplica. A mudança é só na ferramenta do processo de revisão (`tools/processo/`). Não toca API, worker, fila nem banco.
Fila e prioridade: ok, não se aplica
Concorrência: protegida. `statSync(..., { throwIfNoEntry: false })` e `rmSync(..., { force: true })` fecham as duas corridas de `ENOENT`. A espera de 60 s agora passa do prazo de 30 s, então a trava abandonada é retomada em vez de derrubar quem espera. Rodei `trava.test.ts` (5 de 5) e `revisoes-nao-se-perdem.test.ts` com `revisoes.test.ts` (370 de 370), e tudo passou.
Índice e paginação: não se aplica
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: não se aplica
Bloqueantes: nenhum
Recomendações:
- `tools/processo/caducidade.ts:205` e `:212`: o "Limite que fica" da tarefa fala só de hook morto, mas a trava também é tomada de um dono vivo. O dono não renova a data da trava enquanto roda `acao()`. Se ele passar de 30 s (o `git` dentro da trava, com a máquina a 2% de CPU, chega perto disso), quem espera remove a trava e entra junto com ele, e os dois escrevem ao mesmo tempo. Depois, o `rmdirSync(trava)` no `finally` do primeiro dono apaga a trava do segundo, ou lança `ENOENT` se ela já tiver sumido. Isso já existia antes e é ferramenta de processo, não de produção. Vale registrar esse caso no limite, ou guardar um token de dono dentro da trava e conferir esse token antes de soltá-la.
- `tools/processo/trava.test.ts`: nenhum caso cobre o dono vivo que segura a trava além de 30 s sem renovar a data dela. Um caso assim deixaria o limite acima documentado no próprio teste.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-13 21:39:35 · `tasks/correcoes/2026-12-13-revisoes-simultaneas-sob-carga.md`

VEREDITO: REPROVADO

Escopo: respeitado. A correção mexe só em `comTrava` e no teste novo, como o documento pede.

Aderência à Tech Spec: ok. É uma correção do ferramental do processo e não depende de nenhuma seção da `techspec.md`.

Portão local: carimbo válido. O `conferir` saiu com código 0 e cobre typecheck, lint, segredo, dependências, unidade e alvo.

Bloqueantes:

1. **A nova espera de 60 s faz quem espera tomar a trava de um dono que ainda está vivo. Isso traz de volta a perda de linha que a correção quer evitar.**
   - Onde: `tools/processo/caducidade.ts:186-204`.
   - O problema: a trava só é julgada abandonada pela idade (`dono.mtimeMs` com mais de 30 s). Nenhum código de produção atualiza a data da trava enquanto o dono trabalha: `utimes` só existe no teste.
   - O que roda dentro dela é lento sob carga. Em `documento-de-revisao.ts:508-545`, dentro da trava do documento, roda `alteracoesDeCodigo(raiz, arquivosAlterados(raiz))`, que chama `git`, mais as travas do instantâneo e do índice.
   - Antes, quem esperava desistia aos 10 s e quase nunca chegava aos 30 s. Agora toda espera chega lá. Se o dono passa de 30 s com a máquina carregada, quem espera apaga a trava viva e entra. Aí acontece uma de duas coisas:
     - os dois leem e gravam o mesmo documento juntos, e uma linha de revisão se perde;
     - o `rmdirSync(trava)` no `finally` do dono (linha 212) apaga a trava nova de quem entrou, e um terceiro entra junto. Ou o `rmdirSync` lança `ENOENT`, e o `registrar` engole o erro.
   - É o mesmo sintoma da correção, só que a uma carga um pouco maior. Pelas medições do próprio documento, a 2% de um núcleo os seis hooks levam 92 s, uns 15 s cada. A folga até os 30 s é pequena.
   - O documento não declara esse limite. A seção "Limite que fica" fala só de duas esperas diante de uma trava já abandonada.
   - O comentário da linha 186, "Depois disto a trava é de um hook que morreu", afirma algo que o código não garante.
   - Correção exigida: julgar a trava abandonada pelo dono e não só pela idade. Por exemplo, gravar o PID dentro da trava e considerá-la abandonada só quando `process.kill(pid, 0)` falha, deixando a idade como reserva para a trava sem PID. Incluir um caso em `trava.test.ts` com um dono vivo que passa de 30 s **sem** atualizar a data da trava e exigir que ninguém a tome. Se a escolha for não corrigir agora, o limite precisa estar escrito na seção "Limite que fica", com a carga em que aparece, e o comentário da linha 186 precisa ser corrigido. Do jeito que está, a correção fica parcial e esconde isso.

2. **O teste modela um "dono vivo" que a produção não tem.**
   - Onde: `tools/processo/trava.test.ts:43` (`renovar`) e o caso "desiste, com \"trava presa\", do dono que continua vivo".
   - O problema: o caso só passa porque atualiza a data da trava a cada leitura do relógio, e nenhum dono real faz isso. Sem `renovar`, o mesmo cenário tomaria a trava aos 30 s em vez de desistir. A guarda "a espera ainda tem fim" vale para um dono que não existe.
   - Correção exigida: o caso precisa representar o dono como ele é na produção, junto com a correção do item 1. Se o item 1 adotar o PID, o dono vivo é o PID do próprio processo do teste, sem data atualizada.

Recomendações:
- `tools/processo/trava.test.ts:13-16`: o mock de `node:fs` inteiro para trocar só o `statSync` funciona. Vale um comentário de uma linha explicando que ele existe por causa do caso "solta no instante de conferir a idade", porque o `afterEach(vi.restoreAllMocks)` depende disso.
- O documento poderia dizer quanto tempo cada dono fica na trava sob cota (só a soma dos seis está lá). É esse número que diz se o item 1 aparece na prática.

## test-engineer · 1ª rodada · APROVADO · 2026-12-13 21:39:56 · `tasks/correcoes/2026-12-13-revisoes-simultaneas-sob-carga.md`

VEREDITO: APROVADO

**Cenários exigidos** (correção de processo, sem dado de escola: o isolamento não se aplica):
- **Caminho feliz:** quem espera toma a trava quando o dono vivo a solta, mesmo depois de 10 s.
- **Borda, trava abandonada:** a trava de um hook morto há pouco é retomada depois dos 30 s, sem desistir antes.
- **Borda, dono solta a trava na hora errada:** ele a solta entre a tentativa de criar e a conferência da idade, e isso não vira `ENOENT`.
- **Borda, outra espera chega antes:** outra espera remove primeiro a trava abandonada, e isso não vira `ENOENT`.
- **A espera tem fim:** quem espera um dono que continua ativo desiste com "trava presa", sem tomar a trava dele.
- **Concorrência de verdade:** os cinco revisores e o commit ao mesmo tempo.

**Cobertos:**
- **Os cinco primeiros cenários:** um caso cada em `tools/processo/trava.test.ts`. Rodei o arquivo e os 5 passaram em 1,9 s.
- **Cada causa tem o seu teste:**
  - A espera curta tem dois: "espera o dono vivo por mais de dez segundos…" e "retoma a trava que um hook morto largou…".
  - O `existsSync` seguido de `statSync` tem "a trava solta no instante de conferir a idade…".
  - O `rmdirSync` tem "a trava abandonada que outra espera removeu primeiro…".
- **Os seis blocos de mutação chegam à cláusula pelo motivo certo.** Conferi cada um contra o código:
  - A espera de 10 s lança "trava presa" quando se passaram uns 11 s, antes dos 30 s.
  - O prazo da abandonada em 1 s faz retomar com uns 2 s passados, e a asserção `toBeGreaterThan(30_000)` falha.
  - O `dono!` dá `TypeError`.
  - O `existsSync` antes do `rmSync` toma a trava do dono vivo, e o `toThrow` falha.
  - O `rmdirSync` lança `ENOENT` na segunda leitura do relógio, que já vem depois do `statSync`.
  - O `statSync` sem `throwIfNoEntry` lança `ENOENT`.
  - `--faltando` dá 0. A única linha nova com condição é a 204 de `caducidade.ts`, e o terceiro bloco a cobre.
- **Asserções sobre o resultado:** o valor devolvido por `acao`, a trava removida, o tempo passado acima de 30 s e a mensagem de erro.
- **Independente da carga:** o relógio é o `Date.now` do teste e a corrida acontece num ponto marcado. O único tempo real é o `Atomics.wait` de 50 ms por volta, uns 0,8 s no pior caso.
- **Sem `.skip` e sem provedor de IA.** O mock de `node:fs` só deixa passar a chamada real e injeta a corrida, sem esconder a regra.
- **A concorrência com processos em paralelo continua em `revisoes-nao-se-perdem.test.ts`**, sem alteração.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Risco que a espera de 60 s aumenta e o "Limite que fica" não cita.** Está em `tools/processo/caducidade.ts:204` e `:212`. O dono nunca renova a data da trava enquanto roda `acao`. Se `acao` passar de 30 s numa máquina muito lenta, quem espera trata a trava como abandonada e a toma de um dono ativo. Os dois escrevem juntos, e o `rmdirSync` do `finally` do primeiro lança `ENOENT` ou remove a trava do segundo. Com a espera de 10 s, quem chegava no começo desistia antes disso. Com 60 s, toda espera longa chega lá. O limite cabe por escrito no documento. Se um dia acontecer, a correção é renovar a data da trava durante `acao` ou fazer o `finally` tolerar a trava já removida.
2. **O teste não modela um dono ativo como a produção.** Em `tools/processo/trava.test.ts:43` e `:74`, o teste representa o dono ativo renovando a data da trava a cada leitura do relógio, o que a produção não faz. O caso "desiste… do dono que continua vivo" prova que a espera tem fim, mas em produção só se chega a "trava presa" com donos novos em sequência. Um comentário no teste evita a leitura errada.
3. **Nomes encurtados nos blocos.** Dois blocos citam o caso pelo começo do nome ("a trava solta no instante de conferir a idade", sem "é tomada, sem erro"). O portão aceitou. Citar o nome inteiro facilita a busca.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-13 22:33:22 · `tasks/correcoes/2026-12-13-revisoes-simultaneas-sob-carga.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff mexe só na ferramenta de processo (`tools/processo/caducidade.ts`, `comTrava`), no teste dela (`tools/processo/trava.test.ts`), no `.gitignore` e no documento da correção. Não alcança `Nota`, job, seed, importação nem webhook do produto. Todos com autor humano? sim, nada mudou.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Nenhum fluxo de saída de IA foi tocado.

Supervisão do tutor: ok. Nada no Tutor foi tocado.

Autonomia declarada e visível: sim, sem mudança. Nada foi tocado em governança nem em `docs/agentes.md`.

Bloqueantes: nenhum.

O que confiro do diff:
- A trava agora guarda o pid de quem a tem, em `<documento>.trava/dono`. Quem espera só a remove quando esse processo não existe mais. Sem pid gravado, a trava é retomada depois de 30 s; com pid vivo, depois de 10 min. A espera foi para 60 s.
- O `.gitignore` ganhou `*.trava/`.
- É só a ferramenta que grava as linhas de revisão nos documentos de `tasks/`. Não mexe em nota, discursiva ou redação (D55), auditoria do produto, indicador de professor nem supervisão de aluno.
- O `pid` gravado é do hook local. Não é dado de pessoa e não sai da máquina.
- `docs/regulacao.md` não mudou nesta rodada.
- A rodada anterior não exigiu correções, então não há nada pendente a conferir.

Recomendações: nenhuma da regra 70.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-13 22:33:35 · `tasks/correcoes/2026-12-13-revisoes-simultaneas-sob-carga.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É correção de ferramenta do processo, sem seção da Tech Spec envolvida. A mudança de desenho (o pid no lugar da idade) está registrada na seção "Causa" e na seção "Correção" do próprio documento.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

As duas correções exigidas na 1ª rodada foram feitas:
1. Agora a trava guarda quem a tem: o arquivo `dono` com o pid, gravado em `tools/processo/caducidade.ts:240`. `estaAbandonada` (`caducidade.ts:216-224`) só a remove quando:
   - o processo do pid não existe mais;
   - não há pid gravado e a trava passou de 30 s;
   - o pid está vivo, mas a trava passou de 10 min.

   O comentário enganoso da linha 186 saiu. Os novos limites estão na seção "Limite que fica": pid só na mesma máquina, e pid reaproveitado segurando a trava por até 10 min.
2. O caso "não a toma quando ele passa dos 30 s sem tocar nela" (`tools/processo/trava.test.ts:93-98`) monta o dono como ele é em produção: o pid do próprio teste e a data da trava parada, sem `utimes` e sem `renovar`. O relógio passa dos 60 s, e o teste exige `trava presa`.

Recomendações:
- `caducidade.ts:206-213`: `process.kill(pid, 0)` responde que um processo zumbi está vivo. Um hook morto que o processo pai ainda não recolheu segura a trava até a reserva de 10 min. Vale uma linha na seção "Limite que fica", junto com o caso do pid reaproveitado.
- `caducidade.ts:234`: com o pid, a disputa entre duas esperas que julgam a mesma trava morta acontece logo que o dono morre, sem esperar os 30 s de antes. Isso já está declarado como limite, mas o texto "já era assim" deixa de fora que agora essa janela chega mais cedo.
- `trava.test.ts:37`: `morto()` usa o pid de um processo que acabou de sair. Se o sistema reaproveitar esse número durante o caso, o teste falha sem motivo real. É raro e não bloqueia.

Arquivos:
- tools/processo/caducidade.ts
- tools/processo/trava.test.ts
- tasks/correcoes/2026-12-13-revisoes-simultaneas-sob-carga.md

## infra-guardian · 2ª rodada · APROVADO · 2026-12-13 22:33:36 · `tasks/correcoes/2026-12-13-revisoes-simultaneas-sob-carga.md`

VEREDITO: APROVADO

Caminho quente tocado: nenhum (só `tools/processo/`, o hook de revisão do processo; nada roda na API, no worker nem no web)

Rate limit: ok (não se aplica, nenhum endpoint mudou)

Fila e prioridade: ok (não se aplica, nenhum job mudou)

Concorrência: protegida no que a correção promete. A trava agora sabe quem é o dono pelo pid gravado nela, e não mais pela idade. Quem espera não toma mais a trava de um dono vivo e lento, e isso é o que a 1ª rodada pedia. A janela que sobra, em que duas esperas julgam a mesma trava abandonada ao mesmo tempo (`tools/processo/caducidade.ts:235`), já existia antes, está escrita em "Limite que fica" e só acontece com um hook morto mais duas chamadas coladas.

Índice e paginação: ok (não se aplica, nenhuma query nova)

Degradação de IA: não se aplica

Migration: não se aplica

Métrica e alerta: ok (não se aplica, nada no caminho quente)

Bloqueantes: nenhum

Recomendações:
- `tools/processo/caducidade.ts:235`: dá para fechar a janela entre `estaAbandonada` e `rmSync`. Quem espera renomeia a trava abandonada para um nome único (`rename` é atômico) e só depois a remove. Assim uma segunda espera nunca apaga a trava nova que a primeira acabou de criar.
- `tools/processo/caducidade.ts:243`: o `finally` remove a trava sem conferir de quem ela é. Se um dono passar dos 10 min e outro hook tomar a trava, o `finally` do primeiro apaga a trava do segundo. O caso é raro. A correção é conferir, antes do `rmSync`, se o arquivo `dono` ainda guarda o próprio `process.pid`.
- `tools/processo/trava.test.ts:349`: o caso "a do dono que morreu" usa o pid de um processo que acabou de sair. Se o sistema reaproveitar esse número entre o `spawnSync` e o `kill(pid, 0)`, o teste falha às vezes. É improvável, mas um pid fora da faixa (por exemplo `2**22 + 1`) não tem esse risco.

## test-engineer · 2ª rodada · APROVADO · 2026-12-13 22:33:58 · `tasks/correcoes/2026-12-13-revisoes-simultaneas-sob-carga.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Caminho feliz:** o dono grava o próprio pid na trava, a solta no fim e a solta também quando a ação lança.
- **Dono vivo e lento:**
  - quem espera passa dos 10 s e toma a trava quando o dono a solta;
  - um dono vivo que passa dos 30 s sem renovar a data não perde a trava. Esse é o achado do `revisor-geral` na 1ª rodada;
  - o processo de outro usuário (`EPERM`) conta como vivo.
- **Trava abandonada:**
  - a de um pid morto é retomada na hora;
  - a sem pid é retomada só depois dos 30 s, sem quem espera desistir antes;
  - o arquivo `dono` vazio vale como sem dono;
  - um pid vivo com mais de 10 min foi reaproveitado e a trava é retomada.
- **Corridas em ponto marcado:**
  - a trava é solta entre o `mkdirSync` recusado e o `statSync`;
  - a abandonada já foi removida por outra espera.
- **Repositório:** `*.trava/` fica fora do commit.
- **Concorrência de verdade (regra 80):** cinco revisores e um commit em paralelo, em `revisoes-nao-se-perdem.test.ts`, que não mudou.
- **Isolamento entre escolas:** não se aplica. É ferramenta do processo e não toca dado de escola.

Cobertos: todos. `npx vitest run tools/processo/trava.test.ts` passou 12 de 12.
- **Os 14 blocos de mutação contra o diff:** cada termo de condição novo de `estaAbandonada`, `donoDaTrava` e `estaVivo` tem bloco, e os dois termos de `!estaVivo(dono) || idade > TRAVA_VELHA_MS` têm um bloco cada.
- **Os blocos chegam à cláusula pelo motivo certo:**
  - sem a leitura do pid, o vivo é roubado e o `toThrow` falha;
  - sem o `force`, o `rmSync` dá `ENOENT`;
  - sem `if (!pasta)`, dá `TypeError` em `pasta.mtimeMs`;
  - com `return pid`, o arquivo vazio vira pid 0, que o sinal acha vivo, e o caso sai com `trava presa`.
- **Achado da 1ª rodada:** o caso "não a toma quando ele passa dos 30 s sem tocar nela" monta o dono como ele é em produção, com o pid gravado e a data parada. Contra a correção da 1ª rodada ele fica vermelho.
- **Tempo:** o relógio é o do teste, então nenhum caso depende da carga da máquina. Não há `.skip`, teste comentado nem provedor de IA. O `mock` do `statSync` só cria a corrida e não esconde a regra.

Bloqueantes: nenhum.

Recomendações:
- `tools/processo/trava.test.ts:349`: `morto()` usa o pid de um `node` que acabou de sair e supõe que o número não foi reaproveitado. A chance de isso falhar é desprezível, mas vale um comentário. Outra opção é conferir com `process.kill(pid, 0)` antes de usar o número.
- `tools/processo/trava.test.ts:162`: o comentário "a primeira leitura é a do começo da espera" fala das leituras de `Date.now`, não das de `statSync` do caso anterior. Dizer "leitura do relógio" deixaria isso claro.
- Ficou registrado como limite, e não tem teste: duas esperas que julgam a mesma trava abandonada no mesmo instante. Se a fila de hooks crescer, cabe um caso com dois processos de verdade e um dono morto.

Arquivos auditados:
- `tools/processo/caducidade.ts`
- `tools/processo/trava.test.ts`
- `.gitignore`
- `tasks/correcoes/2026-12-13-revisoes-simultaneas-sob-carga.md`
