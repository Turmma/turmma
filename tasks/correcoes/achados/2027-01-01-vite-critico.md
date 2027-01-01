# Achados das revisões — `tasks/correcoes/2027-01-01-vite-critico.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## test-engineer · 1ª rodada · APROVADO · 2027-01-01 10:44:13 · `tasks/correcoes/2027-01-01-vite-critico.md`

VEREDITO: APROVADO

**Cenários exigidos** (correção de versão no lock; permissão, isolamento, concorrência e IA não se aplicam, porque nenhum código de produção, rota, query ou job mudou):
1. Toda cópia de `ws` no lock, de produção e de desenvolvimento, em 8.23.4 ou mais.
2. `vite`, `cross-spawn`, `undici` e `parse5` na primeira versão fora dos alertas, ou acima.
3. Borda: a cópia aninhada também conta, e um pacote de nome parecido (`xws`, `ws-extra`) não conta.
4. Borda: a comparação de versão nos limites (8.22.99, 8.23.3, 8.23.4, 8.24.0).
5. Borda: pacote que some do lock ou versão sem formato exato não passa em silêncio.
6. A imagem `web` serve por `vite preview`, e não pelo servidor de desenvolvimento.

**Cobertos:** os seis.
- **1 a 5:** estão em `tools/ci/dependencias.test.ts`, com asserção sobre a versão. Rodei o arquivo: 30 de 30 verdes.
- **Testes citados:** os cinco da seção "Teste que reproduz" existem com o nome citado. As versões antigas do lock (vistas no diff) ficam abaixo de cada mínimo, então os cinco falhariam com elas.
- **6:** o `CMD` exato está preso em `tools/ci/dockerfile.test.ts:85-91`, que já existia. Li esse teste e não o rodei.
- **Mutações:** sete blocos conferidos contra o diff por leitura, sem reaplicar. Cada pacote tem o seu, e os dois termos de `copiasNoLock` também. Cada um chega à asserção certa. O `--faltando` não lista nada.
- **Ponta a ponta:** `npm audit --audit-level=high` com dev mostra só 19 moderados, nenhum alto nem crítico, como o documento diz. O lock tem uma cópia só de cada um dos cinco pacotes.
- **Proibidos:** não há `.skip`, teste comentado, mock nem provedor pago.

Não refiz o build, o `size-limit`, a imagem `web` nem os 66 e2e. Para esses vale o que o documento registra.

**Bloqueantes:** nenhum

**Recomendações:**
- **`tools/ci/dependencias.test.ts:113`:** o nome diz "de produção e de desenvolvimento", mas o lock agora tem um só `ws`, sem a marca `dev`. Se alguém recolocasse o filtro `dev !== true` nesse caso, ele continuaria verde. Para prender a intenção, pôr `dev: true` numa das cópias do lock fabricado da linha 136 cobre um filtro posto dentro de `copiasNoLock`.
- **`tools/ci/dependencias.test.ts:81-89, 113-121 e 140-148`:** o mesmo laço aparece três vezes, e o caso do `engine.io` ainda repete o filtro à mão. Dá para usar `copiasNoLock` ali e juntar tudo numa tabela só.

Arquivos relevantes:
- `tools/ci/dependencias.test.ts`
- `tools/ci/dockerfile.test.ts`
- `package-lock.json`
- `tasks/correcoes/2027-01-01-vite-critico.md`

## revisor-geral · 1ª rodada · APROVADO · 2027-01-01 10:44:24 · `tasks/correcoes/2027-01-01-vite-critico.md`

VEREDITO: APROVADO
Escopo: respeitado. São só as versões dos pacotes alertados, o lock, o teste que lê o lock e o `TODO.md`.
Aderência à Tech Spec: ok. É correção sem seção de Tech Spec e sem divergência a reportar.
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

Conferi nesta árvore:
- `npm audit --audit-level=high` com dev sai com código 0, e restam 19 moderados.
- `npm ls --all` não acusa pacote inválido.
- As versões do lock cabem nas faixas pedidas por `eslint`, `jsdom` e `engine.io-client`.

Não refiz o build, o `size-limit`, a imagem `web` nem o e2e que o documento declara.

Recomendações:
- **`TODO.md:890`**: o item foi marcado `[x]`, mas a parte principal dele continua aberta. O título diz que o `npm audit --omit=dev` não cobre a imagem `web`, e o próprio texto de encerramento confirma que "a guarda segue em `--omit=dev`". Com o item fechado, essa lacuna fica sem dono. Melhor manter aberto com a parte da versão resolvida, ou abrir um item novo só para a guarda, com dono e momento.
- **`TODO.md:2195-2199`**: o título em negrito ainda diz "`vite` 8.3.0 com alta", embora a nota do fim diga que só resta o `vitest`. Reescrever o título para o que sobrou (`vitest` 5.0.0, moderada).
- **`tools/ci/dependencias.test.ts` (caso do `engine.io`)**: ele repete à mão o filtro que virou `copiasNoLock`. Usar a função nova também ali. Os laços do caso do `ws` e do `it.each` são quase idênticos, e o `ws` poderia ser mais uma linha da tabela.
- **`tasks/correcoes/2027-01-01-vite-critico.md`, "Correção"**: o `@rolldown/binding-wasm32-wasi` entra no lock como pacote novo, com três dependências aninhadas em `@emnapi`, duas delas beta. O texto só fala dos binários que subiram. Vale uma linha dizendo que é opcional e só para `wasm32`.

## infra-guardian · 1ª rodada · APROVADO · 2027-01-01 10:44:46 · `tasks/correcoes/2027-01-01-vite-critico.md`

VEREDITO: APROVADO
Caminho quente tocado: deploy (dependências da imagem `web`; no `realtime`, o `ws` segue em 8.23.4, só muda de lugar no lock)
Rate limit: ok (não tocado)
Fila e prioridade: ok (não tocadas)
Concorrência: protegida (nenhuma operação nova)
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum código novo no caminho quente)

Bloqueantes: nenhum

Recomendações:
- `TODO.md:890`: o item foi fechado, mas a guarda de dependências continua sem ver o que só a imagem `web` instala. O próprio texto do item admite isso. Abrir um item próprio, com dono, para a guarda cobrir essa imagem. Sem ele, o próximo alerta alto no `vite` que serve a escola só aparece se alguém rodar o audit à mão.

O que conferi:
- **Instalação de produção:** rodei o `npm ci --omit=dev --workspace` do Dockerfile em cópia limpa para `api`, `realtime`, `worker` e `despachante`. Os quatro instalam sem erro, com um só `ws` 8.23.4 e sem `vite`, `rolldown`, `undici`, `parse5` nem `cross-spawn` no topo do `node_modules`.
- **Audit:** `npm audit --audit-level=high` com dev sai com código 0, e restam 19 moderados. Três deles também estão em produção, sob o `bullmq`, e já estão no `TODO.md`.
- **Testes:** `tools/ci/dependencias.test.ts` e `tools/ci/dockerfile.test.ts`, 39 de 39 verdes.
- **Build e preview:** o build com o `vite` 8.3.8 passa. No `vite preview`, `/@vite/client` e `/@fs/etc/passwd` respondem 200 `text/html`, como a raiz. Com a API fora do ar, o proxy de `/v1` responde 502 e o processo continua de pé.
- **Não refeito:** a imagem Docker `web`, o `size-limit` e os 66 testes de ponta a ponta. Para esses vale o registro da tarefa.

## revisor-geral · 2ª rodada · APROVADO · 2027-01-01 10:55:03 · `tasks/correcoes/2027-01-01-vite-critico.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (correção sem seção de Tech Spec e sem divergência a reportar)
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum
Recomendações: nenhuma nova

A 1ª rodada não deixou correção exigida. As quatro recomendações que fiz nela foram atendidas:
- **Guarda que não vê a imagem `web`:** ganhou item próprio no `TODO.md`, com dono e momento ("antes do staging"), e o item fechado aponta para ele.
- **Item do `vitest` no `TODO.md`:** o título agora traz só o que resta, `vitest` 5.0.0 com moderada.
- **`tools/ci/dependencias.test.ts`:** `engine.io` e `ws` viraram linhas da tabela única, e todos passam por `copiasNoLock`. Nenhuma asserção se perdeu: cópia presente, versão exata e mínimo continuam cobrados, e os casos de limite da comparação ficaram.
- **`@rolldown/binding-wasm32-wasi`:** está descrito no documento, e o lock confirma que é opcional, de desenvolvimento e só para `wasm32`.

No lock há uma única cópia de cada um dos seis pacotes da tabela, todas no mínimo exigido ou acima. Li os blocos de mutação novos, que batem com o código atual, mas não os reapliquei. Também não refiz o `npm audit`, o build, a imagem `web` nem o e2e nesta rodada.

Arquivos relevantes:
- `tools/ci/dependencias.test.ts`
- `TODO.md`
- `package-lock.json`
- `tasks/correcoes/2027-01-01-vite-critico.md`
