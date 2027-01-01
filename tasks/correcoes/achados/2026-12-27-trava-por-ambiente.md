# Achados das revisões — `tasks/correcoes/2026-12-27-trava-por-ambiente.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2027-01-01 03:50:41 · `tasks/correcoes/2026-12-27-trava-por-ambiente.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (correção sem techspec; bate com o item M2 da retro da F7 no TODO.md)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Recomendações** (nenhuma bloqueia). Os caminhos são relativos a ``.

1. **`tools/testes/trava-do-ambiente.ts:80`: o sinal mandado ao grupo solta a trava com a corrida ainda viva.**
   - O `flock` e o `cat` ficam no mesmo grupo de processos da corrida. Um `SIGINT` no grupo mata os dois antes de ela acabar.
   - Reproduzi com um processo que trata o `SIGINT` e leva 500 ms para sair: nesse intervalo a trava já estava livre. A sonda está em `/tmp/claude-1000/s/866585768713/scratchpad/revisor-geral-r1/sonda.ts`. Não testei com o Vitest de verdade.
   - Nessa janela, outra corrida pode entrar e, com `EDUCA_BANCO_NOVO=1`, derrubar o banco.
   - O dano é pequeno, porque a corrida afetada já está sendo cancelada. No terminal, o primeiro Ctrl+C do Vitest parece ser lido como tecla, sem virar sinal.
   - Abrir o dono com `detached: true` deve resolver, porque a entrada fechada continua encerrando os dois. Se não for mudar, escreva o limite no cabeçalho do arquivo: hoje só o comentário de `tools/ci/fixtures/toma-a-trava.ts` fala dele.

2. **`TODO.md:5315`: a linha editada ficou errada.**
   - Ela diz que o `ws` 8.21.3 da raiz serve ao `socket.io-client` e ao `socket.io-adapter`.
   - No `package-lock.json:10561`, o `socket.io-adapter` já tem o seu próprio `ws` 8.23.4. Tire o `socket.io-adapter` da frase e reveja a condição "quando o `socket.io-adapter` aceitar `^8.23`".

3. **`TODO.md`: o diff leva linhas da correção `2026-12-27-ws-alta-no-audit`.** O documento desta correção já declara isso. Diga também no corpo do commit, para o histórico não atribuir essas linhas à trava.

4. **`tasks/correcoes/2026-12-27-trava-por-ambiente.md`, seção "Correção": falta o limite do e2e e da vitrine.** O README e o `TODO.md` dizem que os dois não tomam a trava, mas o documento não. Uma linha apontando o item do `TODO.md` evita ler a correção como cobertura completa do ambiente.

## test-engineer · 1ª rodada · REPROVADO · 2027-01-01 03:51:04 · `tasks/correcoes/2026-12-27-trava-por-ambiente.md`

VEREDITO: REPROVADO

Um bloqueante, com dois casos no mesmo arquivo. A regra da trava está bem provada. O problema é que dois testes dependem de o segundo processo subir em menos de 2 s.

**Cenários exigidos**
Aluno, permissão e escola não se aplicam: é infraestrutura de teste, e o isolamento aqui é entre ambientes.
1. A segunda corrida no mesmo ambiente espera, avisa que espera e só entra depois.
2. Com o ambiente livre, não fala de espera e solta na hora.
3. A trava se solta quando a corrida falha, sai sem chamar o `soltar` ou morre com `kill -9`, também com um filho ainda vivo.
4. Quem morre esperando não fica com a vez.
5. Quem roda por dentro passa: a segunda `globalSetup` e as corridas das mutações. Um dono herdado que não vale não passa.
6. Dono que morre antes da hora, dono lento para sair, trava que não abre e máquina sem `flock`.
7. O `globalSetup` toma a trava antes do primeiro `docker`, em `integracao` e em `infra`, e a solta se a subida falhar.
8. O portão toma a trava antes da primeira mutação de integração ou de infra, e não a toma na de unidade.

**Cobertos**
- Todos os oito têm teste com asserção sobre o resultado. A concorrência usa processos e `flock` de verdade, com sobreposição real.
- **Testes:** rodei os três arquivos e os 113 casos passam. Não há `.skip` nem chamada a provedor de IA. O mock da trava em `integracao.setup.test.ts` é legítimo, porque a trava real tem teste próprio.
- **Mutações:** conferi os 24 blocos contra o diff, por leitura, e cada um chega à cláusula que cita. O `--faltando` lista só `argumentos[0] ?? ''`, que já tem motivo escrito.
- **Duas `globalSetup`:** conferi no Vitest instalado que elas rodam em sequência e encerram na ordem inversa. A corrida com os dois projetos não trava em si mesma.

**Bloqueantes**
1. `tools/testes/trava-do-ambiente.test.ts:85-90` e `:137-140`: teste que depende de máquina folgada.
   - **O que está errado:** nos casos "a segunda corrida no mesmo ambiente diz que espera…" e "quem morre esperando não fica com a vez…", `a` segura a trava por 2.000 ms fixos. O `node` de `b` precisa subir, carregar o `.ts` e sondar o `flock` nesse intervalo. Se demorar mais, `a` já soltou, `b` nunca escreve o aviso e o `esperar` estoura sem defeito nenhum na trava.
   - **Corrida na asserção:** na linha 90, `not.toContain('b entrou')` também falha se `a` sair entre o aviso e a leitura do diário.
   - **Já aconteceu aqui:** `tasks/correcoes/2026-11-08-fila-de-carga-sem-relogio.md` registra um caso da fila de carga que caiu no portão pela mesma causa, com janela maior (2,5 s). O segundo processo subiu 224 ms tarde. Estes casos rodam na unidade, em paralelo com builds.
   - **Correção exigida:** `a` só solta quando o teste mandar, e não por tempo. Por exemplo, uma opção da fixture `tools/ci/fixtures/toma-a-trava.ts` que espera um arquivo de sinal, com teto abaixo dos 30 s do caso. O teste cria o sinal depois de ver o aviso de `b` e de afirmar que `b` não entrou. No segundo caso, depois de matar `b`. As mutações que citam o primeiro caso (`resolver()` no lugar do `stdout.once`, `!ocupada` e a linha "a vez chegou") precisam continuar vermelhas.

**Recomendações**
- `tools/testes/trava-do-ambiente.ts:49`, o `dono.stdin.on('error', …)`: não tem bloco nem motivo no documento. Numa cópia sem essa linha, com a trava que não abre, houve 2 exceções não tratadas em 30 tentativas. Ela é necessária, mas o teste só a pegaria às vezes. Registrar isso em "Sem bloco".
- `tools/testes/trava-do-ambiente.ts:41-43`, o `catch` que devolve `false`: o caso "a trava que não abre é erro" já o prova pela mensagem. Vale um bloco, por exemplo trocando `return false` por `throw`.
- `tools/testes/trava-do-ambiente.ts:52`, o `dono.once('error', rejeitar)`: só dispara se o `flock` sumir entre a sondagem e o `spawn`. Basta citar o motivo no documento.
- O `SIGINT` em quem espera só foi conferido à mão. O caso "quem morre esperando" usa `SIGKILL`. Um caso com `SIGINT` custaria pouco depois de a fixture aceitar o sinal.

Não editei nenhum arquivo do repositório. Minha sonda está em `/tmp/claude-1000/s/866585768713/scratchpad/test-engineer-r1/sem-handler.ts`.

## infra-guardian · 1ª rodada · APROVADO · 2027-01-01 03:51:05 · `tasks/correcoes/2026-12-27-trava-por-ambiente.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (só ferramenta de teste e portão local; nada em `apps/`, `packages/`, `infra/` ou `.github/`)
Rate limit: ok (não se aplica, nenhum endpoint)
Fila e prioridade: ok (não se aplica ao BullMQ; não achei impasse com a fila de carga, porque o portão pega a fila e depois a trava, e o `vitest` digitado à mão só pega a trava)
Concorrência: protegida entre corridas do Vitest (`flock` tomado antes do primeiro `docker`, com teste de processos reais). Restam os cruzamentos das recomendações 1 e 2, que já existiam.
Índice e paginação: ok (não se aplica, nenhuma query)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica)

Conferido nesta rodada:
- `tools/testes`, `portao-local.test.ts` e `fila-de-carga.test.ts` passaram: 153 casos em 8 arquivos.
- O carimbo do portão vale para o código atual.
- Não rodei a integração contra o compose, nem reproduzi os cruzamentos abaixo; eles saem da leitura do código.

Bloqueantes: nenhum

Recomendações:
1. **`ci:integracao` e `ci:infra` derrubam o ambiente fora da trava** (`tools/ci/compose.ts:208-215`).
   - O Vitest solta a trava ao acabar, e só depois o script roda `down --volumes`. Quem esperava no mesmo ambiente pega a vez e perde o banco logo em seguida.
   - Na esteira não acontece, porque cada job tem a sua máquina. Na máquina local, o `README.md` e o `docs/runbook.md` oferecem esses comandos.
   - Correção: tomar a trava em `executarTestesComInfra`, do `up` ao `down`; o `globalSetup` de dentro passa pelo pid herdado. Se ficar para depois, registrar no `TODO.md` junto do e2e e da vitrine, e ressalvar no `README.md:70`, que hoje só cita esses dois.
2. **O `stop` dos workers que o portão faz também fica fora da trava** (`tools/processo/sequencia-do-portao.ts`, `passosDoAlvo` e `sequenciaDoPortao`).
   - Ele pode parar os workers de uma corrida de `infra` em curso no mesmo ambiente.
   - Antes das mutações, o `stop` vem antes da espera. Se quem segurava a trava deixar workers de pé, a mutação de integração é recusada por `recusarJobDePe`. O ideal é tomar a trava e só então parar os workers.
3. **Ctrl-C no terminal chega ao `flock` e ao `cat` junto com o Vitest** (`tools/testes/trava-do-ambiente.ts:72`). A trava pode se soltar um pouco antes de a corrida interrompida terminar. Basta registrar isso no comentário do arquivo.

## revisor-geral · 2ª rodada · APROVADO · 2027-01-01 04:04:58 · `tasks/correcoes/2026-12-27-trava-por-ambiente.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É correção sem `techspec.md`, e o código segue o que o documento dela descreve.
Portão local: carimbo válido ("portão local válido para o código atual: typecheck, lint, segredo, dependencias, unidade, alvo")
Bloqueantes: nenhum

Auditei o diff desde a 1ª rodada e conferi os dez itens da ordem r1:
- **Itens 1 a 3 e 5 a 10:** aplicados.
- **Item 4:** só se cumpre no commit, e o documento já registra a obrigação.
- **`ws` no `TODO.md` (item 3):** a frase agora bate com o `package-lock.json`. O `engine.io-client` 6.6.6 pede `~8.21.0`, e o `socket.io-adapter` já tem o 8.23.4 próprio.
- **Mutações (itens 7 a 9):** são 25 blocos. O `--faltando` acusa só a linha `argumentos[0] ?? ''`, que tem motivo escrito.
- **`trava-do-ambiente.test.ts` (itens 1 e 10):** rodei o arquivo sozinho uma vez, e os 15 casos passaram.

Recomendações:
1. **Commit:** o corpo precisa dizer que as linhas do `ws` e do `bullmq` no `TODO.md` são da correção `2026-12-27-ws-alta-no-audit`.
2. **O `up` da esteira também fica fora da trava:** em `tools/ci/compose.ts`, o `executarTestesComInfra` roda o `up` antes de o Vitest tomar a trava. O README e a seção "Correção" do documento citam só o `down`. O item do `TODO.md` já pede a trava "do `up` ao `down`", então basta tratar os dois juntos quando ele for feito.

## infra-guardian · 2ª rodada · APROVADO · 2027-01-01 04:05:04 · `tasks/correcoes/2026-12-27-trava-por-ambiente.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (ferramenta de teste e portão local; nada de apps/ nem packages/)
Rate limit: ok (não se aplica)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida (flock por projeto compose, com teste contra processos reais)
Índice e paginação: ok (não se aplica)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica)
Bloqueantes: nenhum
Recomendações: nenhuma nova
```

Base do veredito:

- **Correções exigidas:** a 1ª rodada não tinha bloqueante meu. As duas recomendações que fiz estão no `TODO.md`, com dono, e no documento da tarefa, com motivo. São o `down` de `executarTestesComInfra` e o `stop` dos workers do portão, ambos fora da trava. A descrição do `down` confere com `tools/ci/compose.ts:208`. O limite também está no `README.md`.
- **Diff desde a 1ª rodada:** em `tools/testes/trava-do-ambiente.ts` só mudou comentário. O resto é teste, fixture e documentação.
- **Testes:** rodei `trava-do-ambiente.test.ts` e `integracao.setup.test.ts` três vezes seguidas, com 28 de 28 verdes em cada uma. Não sobrou `flock` da trava em execução. Não rodei a integração completa nem as mutações nesta rodada.
- **Linha do `ws` no `TODO.md`:** confere com o `package-lock.json`. Só o `engine.io-client` ainda pede `~8.21.0`.
