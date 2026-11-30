# Achados das revisões — `tasks/correcoes/2026-11-30-eslint-ignora-processo.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-30 05:41:28 · `tasks/correcoes/2026-11-30-eslint-ignora-processo.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. Esta correção não cita nenhuma seção da Tech Spec e não muda a arquitetura: só ignora no lint uma pasta que o git já ignora.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum
Recomendações:
- Hoje `'.processo/**'` só vale para a `.processo/` da raiz, e é ali que o `.gitignore:26` e o carimbo a põem, então está certo. Se um dia algum workspace criar a sua própria `.processo/`, o padrão passa a ser `'**/.processo/**'`. Não há motivo para mudar agora.
- O comentário do teste em `tools/guardas/guardas.test.ts:1127-1129` repete o motivo que já está em `eslint.config.mjs:59-60`. O teste pode deixar só a data e o sintoma, porque o motivo fica no ignore.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-30 05:41:33 · `tasks/correcoes/2026-11-30-eslint-ignora-processo.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção muda só configuração de ferramenta: uma entrada nova nos `ignores` do `eslint.config.mjs`, uma exceção nominal em `tools/guardas/filtros-casam.test.ts` (com o mínimo dos `ignores` passando de 8 para 9) e um teste novo em `tools/guardas/guardas.test.ts`.
Fora da tabela de dados do docs/lgpd.md: nada. Não há migration, schema nem campo novo.
Autorização por objeto: ok. A correção não cria nem muda rota, repository ou query.
Logs: limpos. Não há log novo, e o código do produto continua passando pelo lint. O próprio teste confere que `apps/api/src/main.ts`, `tools/processo/…`, `tasks/processo/…` e `processo/…` sem o ponto continuam varridos, então as guardas `log-sem-dado-pessoal` e `log-sem-conteudo-montado` seguem valendo onde roda código do produto.
Auditoria: não se aplica. Nenhuma ação da regra 20, item 10, é tocada.
Envio externo: nenhum.
Seed/fixture: sintético. O teste novo usa só caminhos de arquivo fictícios (`.processo/ordens/conferir-rodada.ts`, `.processo/vitrine/foto.mjs`), sem dado de pessoa.
Bloqueantes: nenhum.
Recomendações:
- O ignore cobre só `.processo/` na raiz. Isso basta, porque é a única pasta assim que o `.gitignore` cobre (linha 26, que eu confirmei com `git check-ignore`). Também não abre caminho para código de produção escapar do lint, porque o que fica ali nunca é versionado nem publicado.
- O comentário novo no `eslint.config.mjs` diz que a pasta guarda "fotos da vitrine". Vale o time manter a regra 20, item 17, também ali: as fotos da `tools/vitrine/` saem só de seed sintético, nunca de dado real, mesmo fora do git. Isso não muda com esta correção; fica só como lembrete para a retro.

Arquivos auditados:
- eslint.config.mjs
- tools/guardas/filtros-casam.test.ts
- tools/guardas/guardas.test.ts
- tasks/correcoes/2026-11-30-eslint-ignora-processo.md

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-30 05:41:33 · `tasks/correcoes/2026-11-30-eslint-ignora-processo.md`

VEREDITO: APROVADO

A correção não toca nenhum fluxo da regra 70. Ela muda só a configuração do lint e dois testes de guarda.

Caminhos de escrita em Nota: nenhum criado nem alterado. A tarefa não toca schema, repository, job, seed, importação nem webhook. Todos com autor humano? Sim, porque nada mudou.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. Nenhum fluxo de saída de IA foi alterado.
Supervisão do tutor: ok. O tutor não foi tocado.
Autonomia declarada e visível: sim. Nada mudou em `governanca`.

O que conferi:
- `eslint.config.mjs`: entra `'.processo/**'` em `ignores`. A pasta está no `.gitignore` (`.gitignore:25`) e `git ls-files .processo` não lista nenhum arquivo. Por isso o ignore não pode esconder código do produto que vai para produção. As guardas do ESLint que protegem a regra 70 continuam valendo em todo código versionado.
- `tools/guardas/guardas.test.ts:1130`: o teste prova que o ignore não pega mais do que deve. `tools/processo/…`, `tools/processo.ts`, `tasks/processo/…`, `processo/…` sem o ponto e `apps/api/src/main.ts` continuam passando pelo lint.
- `tools/guardas/filtros-casam.test.ts:53` e `:227`: a exceção nominal tem motivo escrito, e o mínimo de ignores sobe de 8 para 9, de acordo com a lista nova.
- `docs/regulacao.md` e a regra 70 não citam `.processo/`, então não há nada a atualizar.

Bloqueantes: nenhum

Recomendações:
- O comentário do `.gitignore` em `.gitignore:24` descreve `.processo/` só como "carimbo do portão local". Hoje a pasta também guarda ordens da Mesa, fotos da vitrine e scripts temporários. Vale alinhar esse texto com o comentário novo do `eslint.config.mjs`. É só texto e não bloqueia.

## test-engineer · 1ª rodada · APROVADO · 2026-11-30 05:42:07 · `tasks/correcoes/2026-11-30-eslint-ignora-processo.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** um script `.ts` ou `.mjs` deixado em `.processo/` (como `ordens/` ou `vitrine/`) não entra no lint.
- **Borda 1, ignore largo demais:** os vizinhos de nome parecido continuam varridos (`tools/processo/…`, `tools/processo.ts`, `tasks/processo/…`, `processo/…` sem o ponto).
- **Borda 2:** o código do produto continua varrido.
- **Borda 3:** a segunda passada do `npm run lint` (`tools/guardas/lint.ts`, só as guardas) também ignora a pasta.
- **Borda 4:** a conferência de `filtros-casam` aceita um item de `ignores` que não casa nenhum arquivo da base, porque a pasta não é versionada.
- **Permissão e isolamento:** não se aplicam. A correção mexe só na configuração do lint e não toca dado de escola.

**Cobertos:**
- **Caminho feliz:** `tools/guardas/guardas.test.ts:1130-1131`, no caso "o lint ignora .processo/, e o que está ao lado dele continua varrido". Ele confere com o `eslint.isPathIgnored` real, sobre o `eslint.config.mjs` da raiz (linha 22), sem mock.
- **Bordas 1 e 2:** `guardas.test.ts:1132-1134`, os cinco vizinhos com `toBe(false)`. Trocar o padrão por `**/processo/**` também deixaria o teste vermelho, por causa de `tools/processo/hook-revisoes.ts`.
- **Borda 3:** coberta pela própria configuração. `tools/guardas/eslint-das-guardas.ts:19` usa `overrideConfigFile` com o mesmo `eslint.config.mjs`, então herda o ignore.
- **Borda 4:** `tools/guardas/filtros-casam.test.ts:53` registra a exceção nominal com o motivo, e a linha 227 sobe o mínimo de 8 para 9.
- **Mutações:** o `git diff` tem uma única cláusula nova, `'.processo/**'`, e ela tem o seu bloco. Sem a linha, o teste citado fica vermelho pelo motivo certo: a primeira asserção dá `false` em vez de `true`. Também falharia o mínimo de 9 em `filtros-casam`. Não fiz a mutação aqui, como pede o processo; o documento registra o vermelho no HEAD e o portão vai prová-la.
- **Testes rodados:** `guardas.test.ts -t processo` passou (1 caso) e `filtros-casam.test.ts` passou (36 de 36).
- **Restrições do processo:** não há `.skip` nem teste comentado. Não há IA nem operação concorrente envolvida.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **O Vitest tem o mesmo buraco.** Em `vitest.config.ts:13`, a lista `ignorados` não inclui `.processo/**`. Os projetos de unidade e de integração usam `include: ['**/*.test.{ts,tsx}']` e `['**/*.int.test.ts']` (linhas 62 e 77). Então um arquivo `*.test.ts` deixado pela Mesa em `.processo/` seria coletado pelo `npm run test` do portão de outra linha: é a mesma causa, em outra ferramenta. O documento diz "Fora desta correção: Nada". Vale estender o ignore e o teste, ou registrar no `TODO.md`. O `depcruise` (lista explícita de pastas) e o `tsc` (`include` de `tools`) já ficam de fora da pasta.
2. **O mínimo de `filtros-casam` é só um piso.** A mudança de 8 para 9 só pega se o número de itens diminuir. O teste que de fato prova a regra é o de `guardas.test.ts`, e está bem citado no bloco de mutação; isto fica só como observação.

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 05:51:13 · `tasks/correcoes/2026-11-30-eslint-ignora-processo.md`

VEREDITO: APROVADO

**Cenários exigidos:** os mesmos da 1ª rodada.
- Caminho feliz: um arquivo dentro de `.processo/` é ignorado pelo lint.
- Borda: subpastas diferentes de `.processo/` (`ordens/`, `vitrine/`).
- Borda: vizinhos de nome parecido continuam sendo varridos (`tools/processo/`, `tools/processo.ts`, `tasks/processo/`, `processo/` na raiz sem ponto).
- Contagem da fonte de ignores conferida pela guarda dos filtros.
- Não se aplicam: permissão, isolamento entre escolas e concorrência, porque a mudança é só na configuração do lint e não toca dado de escola.

**Cobertos:** todos, como na 1ª rodada.
- Desde a rodada aprovada, o código mudou num ponto só, o comentário em `tools/guardas/guardas.test.ts:1127-1128`. O comentário novo diz só o que aconteceu e remete o motivo ao `eslint.config.mjs`. O motivo continua escrito em `eslint.config.mjs:59-61`.
- As asserções do teste não mudaram. Ele continua quebrando se o ignore `.processo/**` sair, porque as duas primeiras expectativas viram `false`. Também quebra se o ignore ficar largo demais, porque os vizinhos deixariam de ser varridos.
- Rodei `npx vitest run tools/guardas/guardas.test.ts -t "o lint ignora .processo"` e o teste passou. Os 335 "skipped" vêm do filtro `-t`: não há `.skip` no código.
- `tools/guardas/filtros-casam.test.ts` não mudou desde a rodada aprovada. Ele continua com a exceção nominal de `.processo/**` e com a contagem 9.
- No `TODO.md` só entraram as duas recomendações da 1ª rodada, com dono. Não muda teste nem regra.

**Correções exigidas na rodada anterior:** nenhuma.

**Bloqueantes:** nenhum.

**Recomendações:** nenhuma nova. As da 1ª rodada já estão no `TODO.md`: o mesmo buraco do `.processo/` existe no `vitest.config.ts:13`, e o comentário do `.gitignore:24` precisa ser alinhado.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 05:51:16 · `tasks/correcoes/2026-11-30-eslint-ignora-processo.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (a correção não tem Tech Spec própria. O ignore continua restrito ao ESLint, como o documento declara.)
Portão local: carimbo válido. O `conferir` responde "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".
Bloqueantes: nenhum.

Nesta rodada conferi três pontos:
- **Comentário do teste novo:** em `tools/guardas/guardas.test.ts:1127-1128` ficaram só a data e o sintoma, com a indicação de que o motivo está em `eslint.config.mjs`. A recomendação da 1ª rodada foi aplicada sem mudar o que o teste faz.
- **Entradas do `TODO.md`:** as duas recomendações que não entraram na correção estão em `TODO.md`, ao fim do arquivo. Uma é o buraco do Vitest, que ignora `.processo/**` no ESLint mas não no `vitest.config.ts:13`. A outra é o comentário do `.gitignore:24`. Cada uma traz o motivo e um dono, e as duas batem com a tabela "Recomendações sem aplicar" do documento da correção.
- **Recusas na tabela:** as recomendações que não viraram mudança estão justificadas. A troca para `'**/.processo/**'` foi recusada porque a pasta só existe na raiz, e as demais são sem ação ou ficam para a retro.

Recomendações: nenhuma nova. A do Vitest continua valendo como risco real: um `*.test.ts` deixado em `.processo/` entra no `npm run test` de outra linha. Ela já está no `TODO.md`, para o Orquestrador decidir se vira uma correção própria logo.
