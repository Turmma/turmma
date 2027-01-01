# Achados das revisões — `tasks/correcoes/2026-12-27-ws-alta-no-audit.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## test-engineer · 1ª rodada · APROVADO · 2027-01-01 03:27:32 · `tasks/correcoes/2026-12-27-ws-alta-no-audit.md`

VEREDITO: APROVADO

**Cenários exigidos**
1. Caminho feliz: toda cópia de produção do `ws` no lock está fora da faixa dos alertas high (8.23.4 ou mais).
2. Borda: a última versão alertada (8.23.3) é recusada e a primeira corrigida (8.23.4) é aceita.
3. Borda: a comparação é numérica, com 8.22.99 recusado e 8.24.0 aceito.
4. Borda: cada uma das duas cópias aninhadas (`engine.io` e `socket.io-adapter`) conta sozinha, e a cópia `dev` fica fora, como no `--omit=dev`.
5. Ponta a ponta: o `npm audit` da esteira passa.

Permissão, isolamento e concorrência não se aplicam: o diff é só o lock e um caso de teste.

**Cobertos: todos**
- **1 e 4:** `o lock fixa todo ws de produção, o do topo e cópia aninhada, em 8.23.4 ou mais` (`tools/ci/dependencias.test.ts:108`). O teste falha se não houver cópia de produção, então não passa vazio.
- **2 e 3:** tabela de `a comparação de versão: %s no mínimo de 8.23.4 é %s` (linhas 99 a 106).
- **5:** rodei `npm audit --audit-level=high --omit=dev` e passou, com 3 moderados, como diz o documento. O `npm ls ws` mostra 8.23.4 instalado nas duas cópias de produção e 8.21.3 só sob o `socket.io-client`.
- **Execução:** o arquivo de teste passou, 25 de 25. Não há `.skip`, mock nem chamada a provedor de IA nele.
- **Mutações, conferidas por leitura contra o diff:**
  - Os blocos 1 e 2 voltam cada cópia de produção a 8.23.3 e caem na asserção de versão, não no filtro `dev`.
  - Os blocos 3 e 4 movem a constante para cada lado da fronteira e são pegos pelos casos 8.23.3 e 8.23.4.
- **`--faltando`:** lista 11 linhas, todas em arquivos da correção `trava-por-ambiente`. Nenhuma é desta, como o documento declara.

Não rodei de novo a integração do `apps/realtime` (26 de 26): esse número é o do documento.

**Bloqueantes:** nenhum

**Recomendações**
- `TODO.md:5312` ainda diz que o `ws` dentro do `engine.io` está em 8.23.1. Atualizar para 8.23.4 quando o `TODO.md` for editado; hoje ele pertence à outra correção em curso.

Arquivos relevantes:
- tools/ci/dependencias.test.ts
- package-lock.json
- tasks/correcoes/2026-12-27-ws-alta-no-audit.md
- TODO.md

## revisor-geral · 1ª rodada · APROVADO · 2027-01-01 03:27:33 · `tasks/correcoes/2026-12-27-ws-alta-no-audit.md`

VEREDITO: APROVADO

Escopo: respeitado. O `package-lock.json` sobe só as duas cópias de produção do `ws`. Nenhum `package.json` nem guarda mudou.
Aderência à Tech Spec: ok. É uma correção sem Tech Spec própria e não traz decisão nova. A faixa `^8.23.0` do `engine.io` e do `socket.io-adapter` já alcança o 8.23.4, como o documento afirma.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo). Rodei `npm audit --audit-level=high --omit=dev` e o código foi 0, com os 3 moderados que o documento declara. O `npm ls ws` mostra 8.23.4 instalado nas duas cópias de produção. Não rodei a integração do `apps/realtime` (26 de 26): esse número é do documento.

Bloqueantes: nenhum.

Recomendações:
- **Causa incompleta sobre a cópia `dev`:** `tasks/correcoes/2026-12-27-ws-alta-no-audit.md`, seção "Causa", diz que o `node_modules/ws` 8.21.3 é "só de desenvolvimento". O `TODO.md:890-892` registra que a imagem `web` leva essa cópia, porque o `infra/docker/servico.Dockerfile` roda `npm ci` sem `--omit=dev`. O uso ali é só como cliente e a pendência já tem dono. Basta citar esse item, para ninguém concluir que o 8.21.3 não chega a nenhuma imagem.
- **Versão escrita à mão em textos do teste:** `tools/ci/dependencias.test.ts:98,104,108,116` repete "8.23.4" e "8.23.3" em vez de montar os textos com `VERSAO_CORRIGIDA_DO_WS`. A recomendação foi recusada na `2026-12-01-ws-audit` por ser só rótulo. Esta correção precisou reescrever os quatro textos, e a próxima subida vai precisar de novo.

## infra-guardian · 1ª rodada · APROVADO · 2027-01-01 03:27:34 · `tasks/correcoes/2026-12-27-ws-alta-no-audit.md`

VEREDITO: **APROVADO**
Caminho quente tocado: sala (biblioteca WebSocket do `apps/realtime`; nenhum código nosso muda)
Rate limit: ok (não alterado)
Fila e prioridade: ok (não alterada)
Concorrência: protegida (nenhuma operação nova)
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum código novo nosso a medir)
Bloqueantes: nenhum

Recomendações:
- **Alertas moderados do `bullmq`:** `npm audit --omit=dev` ainda acusa 3 moderados sob o `bullmq`, que é a fila de produção: `cron-parser` (GHSA-r9w7-75q6-r884) e `semver` (GHSA-rfgr-cjwv-66j6). Não os encontrei no `TODO.md` nem em `docs/*.md`. Registrar com dono. O npm só oferece a correção pelo `bullmq` 6.9.13, fora da faixa declarada, então pede correção própria com os testes do despachante e do worker.

Conferido nesta rodada:
- `npm audit --audit-level=high --omit=dev` termina com código 0.
- `tools/ci/dependencias.test.ts` passa, 25 de 25.
- As duas cópias de produção instaladas são 8.23.4 e idênticas entre si.
- Comparei o código do `ws` 8.23.1 com o 8.23.4. No servidor mudam a gestão de buffers na leitura dos frames, o fechamento ao exceder o payload e cabeçalhos de resposta HTTP de erro. Nenhum limite padrão muda, e `maxHttpBufferSize` segue em 64 KB (`apps/realtime/src/redis-adapter.ts:52`).
- Não reexecutei a integração do `apps/realtime`; os 26 de 26 são o que o documento da correção relata.
- A cópia `dev` 8.21.3 e a imagem `web` fora da guarda já estão no `TODO.md` (linhas 887 e 890).

Arquivos revisados:
- `package-lock.json`
- `tools/ci/dependencias.test.ts`
- `tasks/correcoes/2026-12-27-ws-alta-no-audit.md`
