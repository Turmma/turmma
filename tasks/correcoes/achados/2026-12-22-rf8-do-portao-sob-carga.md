# Achados das revisões — `tasks/correcoes/2026-12-22-rf8-do-portao-sob-carga.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-22 14:09:13 · `tasks/correcoes/2026-12-22-rf8-do-portao-sob-carga.md`

VEREDITO: APROVADO

O diff só muda prazos em arquivos de teste de `tools/`, uma asserção de relógio e o documento da correção. Não toca produto, IA, nota, tela, prompt nem auditoria.

- **Caminhos de escrita em Nota:** nenhum criado ou alterado. Todos com autor humano? Sim, no que esta correção alcança; não reauditei os caminhos que já existiam.
- **Decisão autônoma sobre aluno:** ausente.
- **Aprovação registrada:** ok, nenhum fluxo de saída de IA foi tocado.
- **Supervisão do tutor:** ok, não foi tocada.
- **Autonomia declarada e visível:** sim, não foi tocada.

**O que conferi:**
- Nenhum teste foi removido, pulado ou isolado. A única asserção alterada é a de `tools/processo/mutacoes.test.ts`, de `< 3_000` para `< 5_500`.
- O limite novo ainda separa a espera injetada da do padrão. `ESPERA_ATE_SIGKILL_MS` vale 5 000 ms e o prazo do caso é de 500 ms, então com a espera do padrão a corrida não volta antes de 5 500 ms.
- As checagens da regra 70 seguem iguais. Em `tools/guardas/guardas.test.ts` só mudou o prazo do grupo de tamanho com catraca, e `tools/guardas/discursiva-fora-da-ia.test.ts` não foi alterado.
- Rodei `tools/ci/unidade-sob-carga.test.ts` e `tools/guardas/discursiva-fora-da-ia.test.ts`: 122 de 122 passaram. Não refiz as medições sob cota de CPU nem as mutações do documento.

**Bloqueantes:** nenhum.

**Recomendações:**
- O comentário acima de `CASOS_COM_PRAZO_PROPRIO`, em `tools/ci/unidade-sob-carga.test.ts`, diz que o prazo anterior era "240 s e 60 s". Um dos três casos novos, "fica vermelho com produção sem bloco", vinha de 30 s. Vale ajustar o texto.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-22 14:11:23 · `tasks/correcoes/2026-12-22-rf8-do-portao-sob-carga.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. O diff só tem arquivos de teste de `tools/` e o documento da correção; nada roda na API, no worker, na fila ou no banco.
Rate limit: ok (não se aplica)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida (nenhuma operação de produto tocada)
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum código no caminho quente)
Bloqueantes: nenhum
Recomendações:
- `tools/processo/portao-local.test.ts:337`: o `timeout: 60_000` do processo filho é igual ao novo prazo do `describe` (linha 308). Se o filho travar, o caso cai por prazo do Vitest ou pelo status do filho, sem distinção clara. Um prazo de caso maior que o do filho daria o diagnóstico certo.
- `tasks/correcoes/2026-12-22-rf8-do-portao-sob-carga.md`: o documento registra que o prazo do Vitest não interrompe um `spawnSync` travado. Nos arquivos que ainda não passam `timeout` ao filho, quem corta é o `timeout-minutes` do job na esteira; no portão local, nada corta. Vale pôr `timeout` no `spawnSync` dos ajudantes, em trabalho próprio.

O que conferi:
- **Testes:** os 12 arquivos alterados passam nesta árvore, com a carga da máquina perto de 10: 422 casos em nove arquivos e 1.155 nos outros três. Não repeti a medição sob cota de CPU nem rodei as mutações; esses números são os do documento.
- **Limite de relógio:** em `tools/processo/mutacoes.test.ts:2033`, o `< 5_500` continua separando a espera injetada da do padrão. `ESPERA_ATE_SIGKILL_MS` é 5.000 e o prazo da corrida é 500, então com o padrão ela não volta antes de 5.500 ms.
- **Guarda:** `tools/ci/unidade-sob-carga.test.ts` cobre todos os `describe` que ganharam prazo e os três casos de 180 s.

## test-engineer · 1ª rodada · SEM VEREDITO · 2026-12-22 14:12:34 · `tasks/correcoes/2026-12-22-rf8-do-portao-sob-carga.md`

Sigo quando a medição terminar.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-22 14:15:16 · `tasks/correcoes/2026-12-22-rf8-do-portao-sob-carga.md`

VEREDITO: APROVADO

**Escopo:** respeitado. Só arquivos de teste e o documento, sem código de produção e sem invadir outra tarefa.

**Aderência à Tech Spec:** ok. A correção não cita Tech Spec e não há divergência a registrar.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo), conferido no começo e no fim da revisão.

**Bloqueantes:** nenhum.

**Recomendações:**

1. **Premissa do corte de 250 ms** (`tasks/correcoes/2026-12-22-rf8-do-portao-sob-carga.md`, "O mesmo padrão no repositório"). O documento diz que, abaixo de 250 ms, o caso não chega a 5 s "nem com 20 vezes mais tempo".
   - Medi razões maiores na cota de 7%. Em `hook-portao.test.ts`, "portão que lança com o hook de pé" foi de 134 ms para 3.601 ms (27 vezes). O próprio RF8 deu cerca de 22 vezes.
   - Com 22 vezes, um caso de 230 ms já passa de 5 s, então o corte não garante o que afirma. Troque a frase pela medição.
   - Rodei parte do que o corte deixou de fora e nada caiu: `vigia.test.ts` e `fila-de-carga.test.ts` inteiros, e o primeiro `describe` de `hook-portao.test.ts`.

2. **Folga curta em casos que sobem processo e seguem nos 5 s do padrão.** Na mesma cota passaram, mas perto do limite:
   - `tools/processo/vigia.test.ts`: 4.200 ms em "com o time trabalhando e a limpeza em dia" e 4.100 ms em "sem arquivo antes, cria só a feita".
   - `tools/processo/hook-portao.test.ts:73`: até 3.601 ms.
   - São os próximos candidatos à mesma intermitência. Vale declarar `{ timeout: 60_000 }` e incluí-los em `QUEM_SOBE_PROCESSO`.

3. **Comentário velho em `tools/processo/revisoes.test.ts:630`.** Ele ainda justifica o prazo por "passam dos 5 s do padrão", mas o caso foi a 180 s porque passou de 60 s na cota.

4. **`QUEM_SOBE_PROCESSO` é uma lista manual** (`tools/ci/unidade-sob-carga.test.ts:48`). Um `describe` novo que suba processo sem prazo não fica vermelho, e foi assim que o `scripts.test.ts` escapou. Uma guarda que derive a lista de quem chama `spawnSync` ou `execFileSync` fecharia a classe. É trabalho próprio, para o `TODO.md`.

**Aviso à Mesa:** por erro meu num comando, a unidade inteira rodou com um trabalhador por pouco mais de três minutos, perto das 14:10, até eu encerrar. Depois rodei três arquivos na cota de 7%. Tempo medido por outro revisor nesse intervalo pode ter saído inflado. Não editei nenhum arquivo do repositório.

## test-engineer · 2ª rodada · APROVADO · 2026-12-22 14:17:35 · `tasks/correcoes/2026-12-22-rf8-do-portao-sob-carga.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- O prazo próprio de quem sobe processo fica vermelho se for tirado, em qualquer máquina.
- O RF8 e os outros casos que caíram passam sob carga, sem perder asserção.
- O limite de relógio alterado em `mutacoes.test.ts` ainda separa a espera injetada da do padrão.
- Permissão, isolamento entre escolas, concorrência e IA não se aplicam: o diff só tem arquivos de teste de `tools/` e o documento.

**Cobertos:**
- **Prazo dos `describe`:** os 14 que ganharam `{ timeout: 60_000 }` estão em `QUEM_SOBE_PROCESSO`. Sem a declaração, a expressão não casa e `not.toBeNull()` falha. É o vermelho que a primeira mutação declara, pelo motivo certo.
- **Casos de 180 s:** os três de `revisoes.test.ts` estão em `CASOS_COM_PRAZO_PROPRIO`, com o mínimo de 180 s.
- **Limite `< 5_500`:** com a espera do padrão, a corrida leva pelo menos 500 + 5 000 ms mais a partida do Node, então o caso fica vermelho. A segunda mutação cita a linha 721 de `mutacoes.ts`, que existe como escrita.
- **Asserções:** nenhuma saiu, e não há `.skip`, teste comentado nem mock novo.
- **Execução, com a máquina livre:** os quatro arquivos centrais deram 879 de 879. `tools/ci`, `tools/guardas`, `tools/processo`, `tools/renomear` e `architecture.test.ts`, com um trabalhador, deram 3 566 de 3 566, sem pulados.
- **O que não refiz:** as corridas na cota de 7% e as mutações. Nesses dois pontos vale o que o documento e o portão registram.

**Bloqueantes:** nenhum

**Recomendações:**
1. **Corte de 250 ms** (documento, linhas 27 e 28). A frase "não chega a 5 s nem com 20 vezes mais tempo" não fecha com as medidas do próprio documento. O RF8 foi de 287 ms para 6,2 s (21,6 vezes) e, na seção Estabilidade, para 7,0 a 8,1 s (24 a 28 vezes). O corte seguro fica perto de 180 ms.
   - Entre os arquivos que sobem processo, o que achei nessa faixa sem prazo é `tools/processo/vigia.test.ts` (linhas 239, 299 e 403), com casos de 202 a 247 ms na minha medição.
   - O documento diz que `vigia` passou na cota, mas não diz quais casos rodaram. Não provei que algum cai.
   - Sugiro declarar `{ timeout: 60_000 }` nesses três `describe`, incluí-los na lista e corrigir a frase.
2. **Caso que foi de 30 s para 60 s** (`tools/processo/revisoes.test.ts:655`). Nenhuma guarda o cobre: se voltar a `30_000`, o prazo do `it` vence o do `describe` e nada fica vermelho. Basta tirar o prazo do `it`, que herda os 60 s, ou incluí-lo em `CASOS_COM_PRAZO_PROPRIO`.
3. **Alcance da prova na cota** (documento, linhas 36 e 66). "Os dez arquivos que tinham caído passam na mesma cota" contradiz a ressalva de que os casos de 5 s ou mais de `guardas` e `esteira` não rodaram nela. Sugiro escrever "os casos que tinham caído".
4. **Limite de relógio** (`tools/processo/mutacoes.test.ts:2033`). Ele ainda depende da partida do Node, com cerca de 4,7 s de folga. Se voltar a cair, o caminho é conferir o argumento de espera passado ao supervisor, e não subir o número: acima de 5 500 ms ele deixa de separar as duas esperas.

Arquivos relevantes:
- `tasks/correcoes/2026-12-22-rf8-do-portao-sob-carga.md`
- `tools/ci/unidade-sob-carga.test.ts`
- `tools/processo/vigia.test.ts`
- `tools/processo/revisoes.test.ts`
- `tools/processo/mutacoes.test.ts`
- Tempos medidos por caso: `/tmp/claude-1000/s/588406814378/scratchpad/test-engineer-r1/tempos.json`

## test-engineer · 3ª rodada · APROVADO · 2026-12-22 14:27:33 · `tasks/correcoes/2026-12-22-rf8-do-portao-sob-carga.md`

VEREDITO: APROVADO

Auditei o diff desde a 2ª rodada e o que ele afeta. A 2ª rodada não deixou correção exigida.

**Cenários exigidos:**
- Tirar ou reduzir o prazo de um `describe` que sobe processo deixa a guarda vermelha, inclusive no quarto `describe` do `hook-portao`, novo nesta rodada.
- No `portao-local`, o prazo do caso é maior que o do processo filho.
- Os três casos de 180 s do `revisoes.test.ts` têm prazo próprio guardado.
- A espera até o SIGKILL continua separando a injetada (300 ms) da do padrão (5 s).
- Permissão, isolamento e concorrência de domínio não se aplicam: só mudaram arquivos de teste de ferramenta e documentos.

**Cobertos:** todos.
- **`hook-portao`:** o `describe` "o hook do portão que não carrega bloqueia o Bash" entrou em `QUEM_SOBE_PROCESSO`, com bloco de mutação próprio. Sem o prazo, a declaração não é achada e o caso falha em `not.toBeNull()`.
- **`portao-local`:** o caso "o prazo do caso é maior que o do processo filho" lê os dois números na fonte (120 s e 60 s). Com o `describe` de volta a 60 s, a comparação estrita falha, pelo motivo que o bloco declara. Se o `timeout` do filho sumir, a asserção anterior também falha.
- **`revisoes.test.ts`:** o caso que perdeu o prazo próprio herda os 60 s do `describe`, que está na guarda.
- **Regra 40:** não há `.skip`, teste comentado, mock que esconda regra nem provedor pago no diff.
- **O que rodei, com a máquina livre:** `unidade-sob-carga.test.ts`, 31 de 31; `hook-portao.test.ts` e `portao-local.test.ts`, 164 de 164. Não refiz a medição na cota de 7% nem as mutações, que são do portão.

**Bloqueantes:** nenhum.

**Recomendações:**
- `tasks/correcoes/2026-12-22-rf8-do-portao-sob-carga.md:60` diz "A segunda mutação abaixo prova que o caso continua vermelho com a espera do padrão". Com os dois blocos novos, ela passou a ser a quarta. Melhor citá-la pelo arquivo (`tools/processo/mutacoes.ts`) do que pela ordem.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-22 14:27:37 · `tasks/correcoes/2026-12-22-rf8-do-portao-sob-carga.md`

VEREDITO: APROVADO

**Escopo:** respeitado. O diff desde a 1ª rodada só mexe em arquivos de teste de `tools/`, no documento da correção e no `TODO.md`. Nenhuma produção foi tocada.

**Aderência à Tech Spec:** ok. A correção não cita Tech Spec e não há divergência a registrar.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

**Bloqueantes:** nenhum.

**Recomendações da 1ª rodada, conferidas por leitura:**
- **Corte de 250 ms:** a frase falsa saiu. O documento agora diz que o corte não garante que o caso fique abaixo de 5 s.
- **`tools/processo/hook-portao.test.ts:73`:** ganhou `{ timeout: 60_000 }`, entrou em `QUEM_SOBE_PROCESSO` e tem bloco de mutação.
- **Comentário de `tools/processo/revisoes.test.ts:630`:** corrigido.
- **`vigia.test.ts` e guarda derivada:** foram para o `TODO.md`, com dono, e estão em "Recomendações sem aplicar" com o motivo.

**Recomendações novas (só texto e robustez):**
1. **Referência velha no documento** (`tasks/correcoes/2026-12-22-rf8-do-portao-sob-carga.md`, "Correção", item do `mutacoes.test.ts`). Ele diz "A segunda mutação abaixo prova", mas com os dois blocos novos essa mutação passou a ser a quarta. Cite-a pelo arquivo (`tools/processo/mutacoes.ts`), e não pela posição.
2. **Medição atribuída a mais no `TODO.md`** (seção "Da correção rf8-do-portao-sob-carga"). O item diz que os três `describe` de `vigia.test.ts` (linhas 239, 299 e 403) levaram de 4,1 a 4,2 s. Na 1ª rodada citei esses tempos para dois casos, e nenhum deles é do `describe` da linha 403. Escreva que dois casos chegaram a esse tempo e que os três `describe` seguem sem prazo.
3. **Guarda presa à formatação** (`tools/ci/unidade-sob-carga.test.ts:87`). A expressão que acha o prazo do processo filho exige `encoding: 'utf8',` na linha logo antes de `timeout`. Reordenar as opções do `spawnSync` deixa o caso vermelho sem defeito. Ele falha para o lado seguro, então não bloqueia.

Não refiz as corridas na cota de 7% nem as mutações, e não conferi os novos números de multiplicação do tempo (12, 23 e 73 vezes). Nesses pontos vale o que o documento registra.
