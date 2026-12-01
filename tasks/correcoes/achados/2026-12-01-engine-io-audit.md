# Achados das revisões — `tasks/correcoes/2026-12-01-engine-io-audit.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-01 08:22:48 · `tasks/correcoes/2026-12-01-engine-io-audit.md`

VEREDITO: APROVADO

Escopo: respeitado
Aderência à Tech Spec: ok. Esta é uma correção sem seção na `techspec.md`. Só o lock mudou: nenhum `package.json` nem a guarda do `npm audit` em `tools/ci/etapas-de-guarda.ts` foi alterado, como o documento descreve.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

O que conferi:
- **Lock:** o diff de `package-lock.json` sobe só o `engine.io` (6.6.10 → 6.6.13) e acrescenta a entrada `node_modules/engine.io/node_modules/ws` (8.23.1). O `ws` 8.21.3 da raiz ficou como estava.
- **Cópia única:** o lock tem só uma entrada `node_modules/engine.io`. O caso de teste, que lê esse caminho, cobre então toda a árvore atual.
- **Mutação:** o bloco de mutação do documento quebra o caso novo. Com a versão 6.6.10, a comparação cai em `correcao >= 12` falso.

Recomendações:
- `tools/ci/dependencias.test.ts:61-64`: a comparação de versão está escrita à mão, com `||` e `&&` encadeados, e custa a ler. Se `semver` já estiver na árvore, `semver.gte(versao, '6.6.12')` diz a mesma coisa em uma linha. Se não estiver, um auxiliar com nome (`versaoNoMinimo`) deixa a regra legível. Não esconde bug: a lógica está correta para 6.6.x, 6.7+ e 7+.
- `tools/ci/dependencias.test.ts:56`: o caso só vê `node_modules/engine.io`. Se uma dependência futura trouxer uma cópia aninhada, por exemplo `node_modules/x/node_modules/engine.io`, ela escapa do teste. O `npm audit` da esteira continua pegando esse caso, então é só cobertura extra: percorrer as chaves do lock que terminam em `/engine.io`.

## test-engineer · 1ª rodada · APROVADO · 2026-12-01 08:22:58 · `tasks/correcoes/2026-12-01-engine-io-audit.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** o lock fixa o `engine.io` numa versão corrigida (6.6.12 ou mais), e o caso fica verde.
- **Regressão:** se o lock voltar para a 6.6.10, o caso fica vermelho, pela comparação de versão.
- **Ausência:** se o `engine.io` sumir do lock, o caso falha com mensagem própria e não passa calado.
- **Permissão, isolamento, concorrência, IA:** não se aplicam. A correção toca só o lock e um teste de `tools/ci/`, sem dado de escola, rota, operação concorrente ou provedor.

**Cobertos:**
- **Caminho feliz:** `tools/ci/dependencias.test.ts:59` (`o lock fixa o engine.io em 6.6.12 ou mais`). Rodei o arquivo: 15 de 15 verdes com o lock novo.
- **Regressão:** o bloco de mutação do documento troca 6.6.13 por 6.6.10 em `package-lock.json`. Com isso a segunda asserção (`:65`) fica vermelha porque o caso rodou e falhou, não por erro de carga. O caso testa a cláusula certa.
- **Ausência:** coberta pela asserção `toMatch(EXATA)` em `:63`.
- **Mutações:** o lock tem uma única entrada `node_modules/engine.io` (linha 6948). Nenhuma cópia aninhada escapa do caminho que o teste lê. O diff não tem cláusula nova com condição em código de produção (`apps/*/src` e `packages/*/src` ficaram intactos), então "--faltando: 0" está correto.
- **Proibições:** sem `.skip`, sem teste comentado, sem mock. O teste lê o lock real e não usa rede.
- **Documento × testes:** o documento cita um único teste, pelo nome, e ele existe com esse nome.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Só o `engine.io` hoisted é checado.** `tools/ci/dependencias.test.ts:61` lê apenas `node_modules/engine.io`. Se um dia aparecer uma cópia aninhada (`node_modules/x/node_modules/engine.io`), ela escapa. Hoje não há nenhuma, e o `npm audit` da esteira cobre isso. Se quiserem fechar, basta percorrer as chaves do lock que terminam em `/engine.io`.
2. **A comparação de versão é feita à mão** (`:64`) e não tem caso na fronteira 6.6.11 / 6.6.12. A lógica está certa pela leitura e a mutação prova o lado vulnerável. Se houver `semver` disponível na raiz, usar `semver.gte(versao, '6.6.12')` deixa a intenção mais clara.
3. **Os testes do modo sala não rodam no portão desta correção.** A troca leva o `engine.io` de 6.6.10 para 6.6.13 e o `ws` dele de ~8.21 para 8.23.1. O portão roda a unidade inteira, mas os testes de integração só quando a árvore os altera, então `apps/realtime/test/*.int.test.ts` fica para a esteira. O risco é baixo (patch e minor), mas vale olhar o veredito da esteira nesses testes antes de dar a correção por fechada. Isso é da alçada do `infra-guardian`; deixo registrado.
4. **O caso fica permanente no arquivo.** Ele continua útil como trava contra regressão do lock. Na retro, vale decidir se casos assim, um por advisory, ficam ou se o `npm audit` da esteira basta como guarda única.

Arquivos auditados:
- tasks/correcoes/2026-12-01-engine-io-audit.md
- tools/ci/dependencias.test.ts
- package-lock.json

## infra-guardian · 1ª rodada · APROVADO · 2026-12-01 08:23:26 · `tasks/correcoes/2026-12-01-engine-io-audit.md`

VEREDITO: APROVADO
Caminho quente tocado: sala (somente a dependência transitiva `engine.io` do `apps/realtime`, sem mudança de código)
Rate limit: ok (não mudou)
Fila e prioridade: ok (não se aplica, nenhum job tocado)
Concorrência: protegida (nenhuma operação nova)
Índice e paginação: ok (não se aplica, nenhuma query nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (as métricas `realtime.conexoes` do `apps/realtime/src/redis-adapter.ts` não mudaram)
Bloqueantes: nenhum

O que conferi:
- O diff é só o lock: `engine.io` sai da 6.6.10 e vai para a 6.6.13, e o `ws` aninhado fica em 8.23.1. O `socket.io` continua em 4.8.3, dentro da faixa `~6.6.0`. Nenhum `package.json` mudou.
- O `node_modules` instalado confere com o lock: 6.6.13, 8.23.1 e 4.8.3.
- `npm audit --audit-level=high --omit=dev` devolve `found 0 vulnerabilities`.
- `tools/ci/dependencias.test.ts` passou, 15 de 15. A cláusula nova cai com o lock antigo, como mostra a mutação da tarefa.
- Os testes do modo sala (`apps/realtime/test/system.int.test.ts` e `apps/realtime/test/metrics.int.test.ts`, contra Redis e Postgres de teste) passaram, 42 de 42. Com o `engine.io` novo, o handshake, o adapter Redis entre instâncias e as métricas continuam funcionando.

Recomendações:
- Ficam duas versões do `ws` na árvore: a 8.23.1 dentro do `engine.io` e a 8.21.3 na raiz, usada pelo `socket.io-client` e pelo `socket.io-adapter`. Não é defeito. Vale juntar as duas quando o `socket.io-adapter` aceitar `^8.23`, para não ter duas versões do mesmo parser de WebSocket.
- O caso novo em `tools/ci/dependencias.test.ts` prende só este alerta. Ele não substitui o `npm audit` da esteira, e o comentário do teste já diz isso. Não precisa virar padrão para cada alerta futuro.

Arquivos auditados:
- `package-lock.json`
- `tools/ci/dependencias.test.ts`
- `tasks/correcoes/2026-12-01-engine-io-audit.md`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-01 08:43:01 · `tasks/correcoes/2026-12-01-engine-io-audit.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção sem seção na `techspec.md`. O diff desta rodada mexe só em `tools/ci/dependencias.test.ts`, no documento e no `TODO.md`. O lock é o mesmo da 1ª rodada.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

As duas recomendações da 1ª rodada foram aplicadas:
- **Comparação de versão legível:** a comparação escrita à mão virou o auxiliar `versaoNoMinimo`, com a constante `VERSAO_CORRIGIDA_DO_ENGINE_IO` (`tools/ci/dependencias.test.ts:59-68`). Cinco casos testam a fronteira (`:71-79`): 6.6.11 e 6.5.99 recusadas; 6.6.12, 6.7.0 e 7.0.0 aceitas.
- **Cópias aninhadas:** o caso do lock agora percorre toda chave igual a `node_modules/engine.io` ou terminada em `/node_modules/engine.io` (`:82`). Ele exige ao menos uma cópia e confere cada uma. O sufixo `/node_modules/engine.io` não pega `engine.io-client` nem `engine.io-parser`.
- **Mutações:** os três blocos do documento estão em `tasks/correcoes/2026-12-01-engine-io-audit.md:49-67`.
  - Topo em 6.6.10.
  - Cópia aninhada vulnerável. O bloco insere uma chave com vírgula antes de `engine.io-client`, então o JSON continua válido e a falha vem da asserção, não de erro de carga.
  - Fronteira em 6.6.11.

  Cada um ataca uma cláusula diferente do caso.
- **`TODO.md`:** a linha nova do `ws` duplicado tem dono e momento. Bate com a tabela "Recomendações sem aplicar".

Recomendações:
- `tasks/correcoes/2026-12-01-engine-io-audit.md:30`: o texto cita a mensagem de falha antiga (`engine.io 6.6.10 no lock: ...`). Hoje a mensagem começa pela chave do lock: `node_modules/engine.io 6.6.10 no lock: o alerta vale até 6.6.11`. Basta atualizar a citação.
- `tools/ci/dependencias.test.ts:63-64`: as letras `a/b/c` e `x/y/z` dizem menos que `maior/menor/correcao`, o nome que o código anterior já usava. É só legibilidade.

Arquivos auditados:
- tools/ci/dependencias.test.ts
- tasks/correcoes/2026-12-01-engine-io-audit.md
- TODO.md (o trecho do diff)

## test-engineer · 2ª rodada · APROVADO · 2026-12-01 08:43:11 · `tasks/correcoes/2026-12-01-engine-io-audit.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o diff desde a 1ª (`.processo/ordens/diff-r2.txt`) e o arquivo como está na árvore.

Cenários exigidos:
- **Caminho feliz:** todo `engine.io` do lock está em 6.6.12 ou mais.
- **Regressão no topo:** com o lock de volta na 6.6.10, o caso fica vermelho.
- **Cópia aninhada vulnerável:** pedida na recomendação 1 da 1ª rodada, deve ser pega.
- **Fronteira 6.6.11 / 6.6.12:** pedida na recomendação 2. A 6.6.11 é recusada e a 6.6.12 é aceita, também com troca de menor e de maior versão.
- **Ausência:** se o lock não trouxer nenhum `engine.io`, o caso falha com mensagem própria.
- **Permissão, isolamento, concorrência, IA:** não se aplicam. O diff toca só o lock, um teste de `tools/ci/`, o `TODO.md` e o documento.

Cobertos:
- **Rodei o arquivo:** `npx vitest run tools/ci/dependencias.test.ts` dá 20 de 20 verdes. Eram 15; saiu 1 caso e entraram 6 (os 5 de fronteira e o caso novo do lock).
- **Caminho feliz e regressão no topo:** `tools/ci/dependencias.test.ts:81` (`o lock fixa todo engine.io, o do topo e cópia aninhada, em 6.6.12 ou mais`). O 1º bloco de mutação (6.6.13 para 6.6.10) prova o caso.
- **Cópia aninhada:** o filtro em `:82` (`=== 'node_modules/engine.io' || endsWith('/node_modules/engine.io')`) é provado pelo 2º bloco.
  - O bloco insere `node_modules/engine.io-client/node_modules/engine.io` com a 6.6.10 antes da linha 6968 do lock. Conferi o lock: a entrada anterior fecha com `},`, então o JSON continua válido e o vermelho vem do caso, não de erro de carga.
  - Se o `|| endsWith(...)` for removido, esse bloco passa a ficar verde. A cláusula tem, portanto, um bloco que a prova.
- **Fronteira:**
  - No lock, o 3º bloco (6.6.13 para 6.6.11) prova a fronteira.
  - No auxiliar, `:71-79` testa `versaoNoMinimo` com cinco casos: 6.6.11 e 6.5.99 dão falso; 6.6.12, 6.7.0 e 7.0.0 dão verdadeiro.
  - Trocar `>=` por `>` em `:67` derruba o caso 6.6.12. Inverter a comparação de menor ou de maior derruba 6.5.99, 6.7.0 ou 7.0.0.
- **Ausência:** a asserção `toBeGreaterThan(0)` em `:83` cobre o lock sem `engine.io`. A asserção `toMatch(EXATA)` em `:86`, antes da comparação, recusa versão com sufixo (`6.6.12-rc.1`), em que `Number` daria `NaN`.
- **Documento e testes:** os dois nomes citados em "Teste que reproduz" existem com esse texto, e o `teste:` dos três blocos (`o lock fixa todo engine.io`) é o começo do nome do caso. O "--faltando: 0" continua certo: nenhum `apps/*/src` nem `packages/*/src` foi tocado, e o auxiliar novo é código de teste.
- **Proibições:** não há `.skip` nem teste comentado, e nada é simulado. O teste lê o lock real, sem rede e sem provedor.
- **`TODO.md`:** a linha nova sobre as duas versões do `ws` corresponde à recomendação 1 do `infra-guardian`, e a tabela "Recomendações sem aplicar" a registra com destino.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. As recomendações 3 e 4 da 1ª rodada estão registradas em "Recomendações sem aplicar", com destino.

Arquivos auditados:
- tools/ci/dependencias.test.ts
- tasks/correcoes/2026-12-01-engine-io-audit.md
- package-lock.json (linhas 6946-6969)
- TODO.md (o trecho do diff)
