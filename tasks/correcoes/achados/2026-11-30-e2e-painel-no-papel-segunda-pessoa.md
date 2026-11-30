# Achados das revisões — `tasks/correcoes/2026-11-30-e2e-painel-no-papel-segunda-pessoa.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-11-30 02:21:47 · `tasks/correcoes/2026-11-30-e2e-painel-no-papel-segunda-pessoa.md`

VEREDITO: APROVADO
Tela vista: não. A correção só mexe em specs de e2e, num ajudante de `e2e/support` e na unidade dele. Nada em `apps/` nem em `packages/`, então não há tela nova nem alterada para fotografar.
Estados: ok. Não se aplica, porque nenhuma tela mudou.
Acessibilidade: não se aplica. As asserções de teclado, foco, contraste e alvo de toque dos quatro specs ficaram como estavam.
Chromebook fraco: preservado. Os assets continuam sendo servidos direto, sem a rede do perfil. A CPU ×4 e a rede lenta seguem valendo para as chamadas à API e a tela. O `maxRetries` só repete `ECONNRESET`, até 3 vezes.
Celular: não se aplica. O caso do projeto `celular` que caiu na esteira deve ficar estável com o ajudante.
Ação oficial protegida: não se aplica. Nenhuma ação oficial foi tocada.

Conferi o diff dos quatro specs (`e2e/aluno-prova.spec.ts`, `e2e/professor-leitura-de-folhas.spec.ts`, `e2e/professor-painel-no-papel.spec.ts`, `e2e/professor-prova.spec.ts`). Em cada um, as únicas mudanças são o import novo e a troca da linha do `page.route('**/assets/**', …)` por `servirOsAssetsDireto(page)`. O que cada caso espera ou clica não mudou.

Também procurei por `assets/**` em `e2e/` e `tools/`. O único resultado é o próprio ajudante, `e2e/support/assets-diretos.ts:27`, então não sobrou nenhuma cópia do handler antigo.

**Bloqueantes:** nenhum.

**Recomendações:**
- A unidade `tools/ci/assets-diretos-no-e2e.test.ts` prova a repetição do pedido, mas nada impede que um spec novo volte a usar `page.route('**/assets/**', …)` direto. Um guarda simples por grep em `e2e/*.spec.ts` fecharia isso. Não bloqueia.
- O comentário de `e2e/aluno-prova.spec.ts` e o de `e2e/professor-prova.spec.ts` continuam corretos depois da troca. Vale só confirmar na validação que o texto "como em `aluno-prova.spec.ts`" ainda aponta para o lugar certo.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-30 02:21:51 · `tasks/correcoes/2026-11-30-e2e-painel-no-papel-segunda-pessoa.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção só troca, em quatro specs de e2e, a linha que serve `/assets/**` por um ajudante com `maxRetries`. Também cria o ajudante (`e2e/support/assets-diretos.ts`) e a unidade dele (`tools/ci/assets-diretos-no-e2e.test.ts`). Nenhum campo novo, nenhuma migration, nada em `apps/` nem em `packages/`.

Fora da tabela de dados do docs/lgpd.md: nada, porque não há campo novo.

Autorização por objeto: não se aplica. Nenhuma rota nem endpoint foi criado ou alterado. O handler intercepta só os pedaços estáticos do bundle (`**/assets/**`), não chamadas à API. A sessão e as chamadas autenticadas dos casos continuam pelo caminho de antes.

Logs: limpos. O ajudante e a unidade não escrevem log. O conteúdo que a unidade serve é o literal `export default 1`, de um servidor local em `127.0.0.1:0`.

Auditoria: não se aplica. Não há leitura de dado de aluno, exportação, nota, permissão nem aprovação de saída de IA.

Envio externo: nenhum. O `request.newContext()` da unidade fala só com o servidor local que ela mesma sobe e desliga no `afterEach`. O `route.fetch` dos specs vai ao servidor web do próprio e2e.

Seed/fixture: sintético. Os nomes nos specs ("Ana Souza", "Bia Lima") já existiam antes e são fictícios, e a correção não acrescenta nenhum.

Bloqueantes: nenhum.

Recomendações: nenhuma da regra 20.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-30 02:22:00 · `tasks/correcoes/2026-11-30-e2e-painel-no-papel-segunda-pessoa.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo, nenhum alterado. A correção só troca, nos quatro specs de e2e, a linha `page.route('**/assets/**', …)` por `servirOsAssetsDireto(page)`, e cria o ajudante e a unidade dele. Nada em `apps/`, em `packages/` nem nos seeds e jobs. Todos com autor humano? sim, porque os caminhos que já existiam não foram mexidos.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Nenhum fluxo de saída de IA foi tocado, e o que os casos esperam continua igual.

Supervisão do tutor: ok. O tutor não foi tocado.

Autonomia declarada e visível: sim. Nada mudou na governança nem na declaração de autonomia.

Bloqueantes: nenhum.

Recomendações:
- O ajudante `e2e/support/assets-diretos.ts` serve só os `/assets/**` direto, e a rede do perfil continua valendo para a API. Nenhum caso que prova a regra 70 perdeu o que verifica: a aprovação, o lançamento e a leitura da folha continuam passando pela API com a rede do perfil.
- A árvore tem dois arquivos que a sua lista não traz: `tasks/correcoes/achados/indice.md`, alterado, e `tasks/correcoes/achados/2026-11-30-e2e-painel-no-papel-segunda-pessoa.md`, novo. Estão em `tasks/`, parecem registro de revisão e não afetam a regra 70. Ainda assim, confira se eles entram nesta tarefa.

Não há fotos da tela, e a correção não muda nenhuma tela.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-30 02:22:05 · `tasks/correcoes/2026-11-30-e2e-painel-no-papel-segunda-pessoa.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (a correção mexe só em e2e e em `tools/ci/`, e não diverge de nada na `techspec.md`)
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

O que conferi:
- Não sobrou nenhuma outra linha que sirva `**/assets/**` no e2e. A única agora é a do ajudante, em `e2e/support/assets-diretos.ts:27`.
- Os outros `rota.fetch()` sem `maxRetries` (`pedidos.spec.ts`, `estrutura.spec.ts` e outros) interceptam chamadas à API para provar comportamento. Não servem assets, e ficar fora desta correção é coerente com a causa descrita.
- O ajudante só importa tipos do Playwright, como o comentário dele diz. A importação de `request` em tempo de execução fica na unidade, e o carimbo mostra que a unidade passou.

Recomendações:
1. `e2e/support/assets-diretos.ts:12`: o nome `TENTATIVAS_DO_ASSET` não bate com o valor. A constante guarda repetições, e o total de pedidos é `1 + TENTATIVAS_DO_ASSET`, como a própria unidade precisa escrever (`tools/ci/assets-diretos-no-e2e.test.ts`, segundo caso). `REPETICOES_DO_ASSET` deixaria a conta legível sem o comentário.
2. `e2e/support/assets-diretos.ts:25`: o comentário "Vale para as páginas abertas depois de chamado" está errado. O `page.route` só vale para a página recebida, e uma página ou contexto novo não fica coberto. Sugiro "Vale para os pedidos desta página feitos depois de chamado".
3. `e2e/support/assets-diretos.ts:3-9`: o bloco de comentário repete a causa que o documento da correção já registra. Uma linha com a esteira de origem e o porquê do `maxRetries` bastaria.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-30 02:22:07 · `tasks/correcoes/2026-11-30-e2e-painel-no-papel-segunda-pessoa.md`

```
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
- Os outros `rota.fetch()` sem `maxRetries` em e2e/professor-prova.spec.ts:221, e2e/professores-envio.spec.ts:397 e :587, e2e/grade-e-calendario.spec.ts:205, e2e/pedido-do-titular.spec.ts:301, e2e/operacao-escolas.spec.ts:418, e2e/acesso-da-turma.spec.ts:1129, e2e/analista.spec.ts:282, e2e/estrutura.spec.ts:596 e e2e/operacao-uso.spec.ts:404 interceptam a chamada à API, não asset. Mesmo assim, passam pelo mesmo cliente keep-alive e podem dar o mesmo `socket hang up`. Repetir ali não é seguro: são chamadas que podem mudar dados, e repetir esconderia corrida da aplicação. Fica registrado para a retro, como risco de flake: medir antes de mexer.
```

Escopo conferido: a tarefa só mexe em teste. Nada muda em `apps/` nem em `packages/`, e nenhum código de produção, migration, fila, gateway de IA ou rota de request foi tocado. Não sobrou nenhum outro handler `**/assets/**` além do ajudante novo, que repete só o `ECONNRESET` e no máximo 3 vezes. Ele não engole o erro, e o segundo caso da unidade prova isso. A unidade `tools/ci/assets-diretos-no-e2e.test.ts` usa um servidor HTTP local, não chama provedor pago e entra no `vitest.config.ts`, que exclui só `e2e/**` e `tools/ci/fixtures/**`.

## test-engineer · 1ª rodada · APROVADO · 2026-11-30 02:22:14 · `tasks/correcoes/2026-11-30-e2e-painel-no-papel-segunda-pessoa.md`

VEREDITO: APROVADO

Cenários exigidos:
- Caminho feliz: o asset chega à página mesmo quando o primeiro pedido cai com `ECONNRESET` / `socket hang up`.
- Borda 1: o servidor derruba todos os pedidos. O erro precisa aparecer depois de um número limitado de tentativas, sem ser engolido e sem repetir para sempre.
- Borda 2: os quatro specs que tinham o mesmo handler ficam corrigidos juntos, e nenhum spec fica com a linha antiga.
- Permissão, isolamento e concorrência entre escolas: não se aplicam. A correção é só da infraestrutura de e2e e não toca dado, rota nem tela.

Cobertos:
- O caminho feliz é coberto por `tools/ci/assets-diretos-no-e2e.test.ts` › "o primeiro pedido derrubado pelo servidor não derruba o asset…". O servidor HTTP é real e destrói o socket. O cliente é o real do Playwright, criado com `request.newContext()`. O teste confere três coisas: o status 200, o corpo entregue e que o servidor recebeu exatamente 2 pedidos. Nada falso esconde o `maxRetries`, porque as opções são repassadas ao `contexto.fetch` de verdade.
- A borda 1 é coberta por "o servidor que derruba sempre não é engolido…". O teste exige a rejeição com `socket hang up|ECONNRESET`, que nada tenha sido entregue e que o servidor tenha recebido `1 + TENTATIVAS_DO_ASSET` pedidos. Isso prova o limite e a recusa de esconder o erro.
- A borda 2 foi conferida com `grep` em `e2e/`. O padrão `'**/assets/**'` só aparece agora em `e2e/support/assets-diretos.ts:27`. O `git diff` mostra os quatro specs trocando a linha por `servirOsAssetsDireto(page)`, e nenhuma asserção dos casos mudou.
- Bloco de mutação: tirar o `maxRetries` volta ao comportamento da esteira. O primeiro caso cai em `resolves.toBeUndefined()` com `socket hang up`, e o segundo também cai, porque o servidor recebe 1 pedido e o teste espera 4. A cláusula nova (`maxRetries`) tem bloco, e o vermelho vem da cláusula, não de erro de carga.
- Rodei `npx vitest run tools/ci/assets-diretos-no-e2e.test.ts`, e os 2 testes passaram em 2,48 s. O tempo não depende de máquina folgada: a espera entre tentativas é a do Playwright, de 100, 200 e 400 ms, cerca de 0,7 s no total e longe do prazo do caso. Não há `.skip`, teste comentado, `any` nem chamada a provedor de IA.

Bloqueantes: nenhum.

Recomendações:
- Hoje nada impede que um spec novo volte a escrever o handler antigo, sem o `maxRetries`. Uma guarda curta em `tools/ci/`, que recuse `page.route('**/assets/**'` em `e2e/*.spec.ts` fora de `e2e/support/assets-diretos.ts`, fecharia isso. Pode ir para o `TODO.md` ou para a retro.
- A unidade simula o socket destruído num pedido novo. A falha da esteira foi outra: o servidor fechou uma conexão ociosa que o cliente estava reaproveitando. As duas dão o mesmo erro, `ECONNRESET`, que é o que o `maxRetries` repete, então a prova vale. Mesmo assim, vale uma linha no comentário do teste dizendo que a condição foi reproduzida pelo erro, e não pela corrida do keep-alive.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 02:47:53 · `tasks/correcoes/2026-11-30-e2e-painel-no-papel-segunda-pessoa.md`

VEREDITO: APROVADO

Escopo: respeitado. Desde a 1ª rodada, o diff só aplica as três recomendações. Os dois arquivos acrescentados são o destino da recomendação que ficou sem aplicar, uma linha no `TODO.md`, e a seção "Recomendações sem aplicar" no documento da correção. Nada mudou em `apps/` nem em `packages/`.

Aderência à Tech Spec: ok. A correção é de e2e e não toca a arquitetura.

Portão local: carimbo válido para o código atual (typecheck, lint, segredo, dependências, unidade, alvo).

Bloqueantes: nenhum.

Conferência das correções da 1ª rodada:
1. **Nome da constante.** `REPETICOES_DO_ASSET` está aplicado no ajudante (`e2e/support/assets-diretos.ts:10` e `:19`), no import e na asserção `1 + REPETICOES_DO_ASSET` da unidade (`tools/ci/assets-diretos-no-e2e.test.ts:6` e `:81`), e no documento da correção, inclusive no bloco `mutacao`. O nome antigo só sobra nos arquivos de `tasks/correcoes/achados/`, que são o registro das rodadas e não estão em revisão.
2. **Comentário de `servirOsAssetsDireto`.** Agora diz o alcance certo: só os pedidos desta página, feitos depois da chamada.
3. **Cabeçalho do ajudante.** Ficou curto e remete a causa ao documento da correção. O parágrafo novo da unidade descreve com exatidão o que ela reproduz: o erro, não a corrida do keep-alive.

Os quatro specs continuam chamando `servirOsAssetsDireto(page)`, e não sobra nenhum `page.route('**/assets/**'` fora do ajudante.

Recomendações: nenhuma nova. A guarda em `tools/ci/` contra um `page.route('**/assets/**'` fora do ajudante ficou registrada no `TODO.md`, com o motivo.

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 02:47:59 · `tasks/correcoes/2026-11-30-e2e-painel-no-papel-segunda-pessoa.md`

VEREDITO: APROVADO

Cenários exigidos (os mesmos da 1ª rodada, conferidos contra o diff da r2):
- **Caminho feliz:** o primeiro pedido do asset tem o socket derrubado, o ajudante repete e entrega a resposta 200 com o corpo certo.
- **Borda, servidor que derruba sempre:** o erro sai e não é engolido. O asset não é entregue, e o número de pedidos fica preso em `1 + REPETICOES_DO_ASSET`.
- **Borda, o próprio erro:** o `ECONNRESET` é reproduzido com o cliente real do Playwright (`request.newContext()`) contra um servidor HTTP de verdade. Não há `fetch` falso.
- **Mutação:** com o `maxRetries` tirado de `entregarOAsset`, o primeiro caso fica vermelho.
- **Permissão e isolamento:** não se aplicam. A correção não toca dado de escola nem rota, só um ajudante de e2e.

Cobertos:
- **Rename sem sobra.** `TENTATIVAS_DO_ASSET` passou a `REPETICOES_DO_ASSET` no ajudante (`e2e/support/assets-diretos.ts:10` e `:19`), no teste (`tools/ci/assets-diretos-no-e2e.test.ts:6` e `:81`) e no documento da correção. O nome antigo só aparece em `tasks/correcoes/achados/indice.md`, que é do hook. Em `e2e/`, `tools/` e no documento da correção não sobrou nenhum.
- **Bloco de mutação válido.** A linha `-` do bloco ```mutacao bate letra por letra com `assets-diretos.ts:19`, então a mutação continua aplicável. A troca não acrescenta cláusula nova, porque a lógica não mudou.
- **Asserções que medem o resultado.** Elas conferem o status, o corpo, `entregue()` indefinido e a contagem de pedidos no servidor. Nada mede só "rodou".
- **Recomendação da 1ª rodada aplicada.** O comentário de abertura do teste (`assets-diretos-no-e2e.test.ts:13-14`) agora diz que a unidade reproduz o erro (`ECONNRESET`), e não a corrida do keep-alive. A guarda em `tools/ci/` foi para o `TODO.md` como item próprio, com motivo e dono.
- **Teste rodado nesta rodada.** `npx vitest run tools/ci/assets-diretos-no-e2e.test.ts` passou nos 2 casos, em 2,43 s.
- **Proibições.** Não há `.skip`, teste comentado, `any`, mock que esconda a regra nem chamada a provedor pago.
- **Concorrência.** Não se aplica. O cenário é repetição de um pedido que falhou, e não duas operações ao mesmo tempo.

Bloqueantes: nenhum.

Recomendações:
- O caso feliz confere `servidor.pedidos()` com `2` fixo (`assets-diretos-no-e2e.test.ts:73`). Está certo, porque é um derrubado e uma repetição, e não depende da constante. Só vale um comentário curto se alguém um dia mudar `subir(1)`.
