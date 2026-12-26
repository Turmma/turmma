# Achados das revisões — `tasks/correcoes/2026-12-23-gitleaks-historico-acima-do-prazo.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-23 03:14:14 · `tasks/correcoes/2026-12-23-gitleaks-historico-acima-do-prazo.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma. O diff não tem migration nem schema; nada em `apps/` ou `packages/` mudou.

Queries verificadas: nenhuma. O diff não tem repository, endpoint, DTO, consulta agregada nem `@Unscoped()`. As guardas de escopo, como `tools/guardas/repositories-com-escopo.test.ts`, não foram tocadas.

Teste de isolamento: não se aplica, porque a correção não cria módulo nem acesso a dado de escola. Nenhum teste de isolamento foi removido ou afrouxado. O caso que saiu só varria segredo no histórico do git. Essa varredura continua na etapa `etapaSegredos` da esteira e em `etapasDoSegredo` no portão local.

Rodei os dois casos novos, um em `scripts.test.ts` e um em `gitleaks.int.test.ts`, e ambos passaram. Não executei as mutações do documento.

Bloqueantes: nenhum

Recomendações:
- `tools/ci/scripts.test.ts:180-188`: o caso fixa a montagem da raiz e tudo o que vem depois da imagem, mas não os `--env` de antes dela. Um `GIT_DIR` a mais ali poderia desviar a varredura sem reprovar o caso. Comparar a lista inteira de argumentos fecharia isso. Não é tema de isolamento entre escolas e não bloqueia.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-23 03:14:32 · `tasks/correcoes/2026-12-23-gitleaks-historico-acima-do-prazo.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum. O diff só altera dois arquivos de teste e o documento da correção; `apps/*/src`, `packages/*/src`, schema, DTO e log de aplicação não mudam.

**Fora da tabela de dados do docs/lgpd.md:** nada a incluir.

**Autorização por objeto:** ok (não se aplica, não há rota nem consulta nova).

**Logs:** limpos. O caso novo imprime a saída do gitleaks quando falha, mas os argumentos vêm de `argumentosGitleaks`, que mantém `--redact`. O token é aleatório, gerado a cada execução.

**Auditoria:** presente onde a regra exige; esta correção não cria ação auditável.

**Envio externo:** nenhum. O gitleaks roda com `--network none` e o repositório montado só para leitura.

**Seed/fixture:** sintético. O segredo falso fica em repositório temporário, e a pasta é apagada no `afterEach`. O log da esteira citado no documento traz só contagem de commits, bytes e tempo.

**A retirada do caso não abre furo de segredo:**
- **Esteira:** o job `verificar` faz checkout com `fetch-depth: 0` e roda `ci:verificar`, que inclui `etapaSegredos` sobre a raiz, sem corte de histórico.
- **Portão local:** `guarda:segredo` passa o gitdir do andar. Rodei neste andar: `2051 commits scanned`, `no leaks found`. Os arquivos ainda sem commit, incluindo o documento da correção, também passaram.
- **Casos novos:** rodei os dois e ambos passaram. O do andar cobre o verde falso com "0 commits scanned", que o caso antigo deixava passar.
- **Mutações:** não executei as do documento; li os blocos, e eles correspondem ao código atual.

**Bloqueantes:** nenhum

**Recomendações:**
- `tools/guardas/gitleaks.int.test.ts:309-320`: guardar o token numa variável e acrescentar `expect(saida).not.toContain(token)`. O segredo fora do log já é provado nas linhas 182 e 219 pelos mesmos argumentos; aqui ficaria provado também no caminho do andar.

## test-engineer · 1ª rodada · APROVADO · 2026-12-23 03:16:18 · `tasks/correcoes/2026-12-23-gitleaks-historico-acima-do-prazo.md`

VEREDITO: APROVADO

**Cenários exigidos:**
1. A guarda `segredo` da esteira varre o histórico inteiro do repositório de verdade, sem argumento que corte o que é varrido.
2. Num andar (`git worktree`), a guarda do portão local lê os commits de verdade e reprova um segredo já apagado.
3. Nenhum caso com prazo fixo depende do tamanho do repositório.
4. O que o caso removido garantia continua provado em outro lugar.

Permissão, isolamento entre escolas, concorrência e IA não se aplicam: só mudaram testes e o documento.

**Cobertos:**
- **1:** `scripts.test.ts:180` escreve à mão os argumentos depois da imagem, confere a pasta montada e que a etapa está em `ETAPAS_DE_GUARDA`.
- **2:** `gitleaks.int.test.ts:309` roda o gitleaks de verdade sobre uma árvore de trabalho real. Exige código 1 e o caminho do arquivo. Sem o gitdir, sairia 0 e o caso ficaria vermelho.
- **3:** o caso saiu, e nenhum outro do arquivo varre `raizRepositorio`.
- **4:**
  - `esteira.test.ts:547` exige `fetch-depth: 0` no `verificar`.
  - `scripts.test.ts:160` e `:214` provam que o `ci:verificar` roda o gitleaks e fica vermelho quando ele falha.
  - `scripts.test.ts:198` prova que o `guarda:segredo` do portão usa a mesma imagem.
- **Mutações:** os três blocos alcançam a cláusula que citam, pelo motivo certo (conferido por leitura; não as reapliquei). `--faltando` não lista nada.
- **Execução:** rodei os dois arquivos alterados e `etapas-do-segredo.test.ts`: 53 de 53 verdes. Não há `.skip`, teste comentado nem mock que esconda a regra.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **A "Causa" do documento está errada para o job que falhou; corrija antes do commit** (linhas 21 a 32).
   - O log da `integração 1/3` mostra `fetch-depth: 1`. O caso varria **um** commit, com a árvore inteira, e não os 2046 do histórico, que são do job `verificar`.
   - Repeti a varredura num clone de um commit só, com 2 CPUs: `1 commits scanned`, 119,33 MB em 1m1s, também acima dos 60 s. O clone era do HEAD do repositório principal, não do `927eea1`.
   - O que pesa ali é o tamanho da árvore versionada e a CPU. "O trabalho cresce a cada commit" e "ela só levou o histórico ao ponto" não explicam essa falha, e a tabela mede outro cenário.
   - Remover o caso continua certo, e com mais motivo: na esteira ele nunca leu o histórico, apesar do nome. Por isso não bloqueio.
2. **Mesmo ajuste no comentário de `gitleaks.int.test.ts:16-17`.** "O histórico só cresce" repete a causa errada. Sugestão: "a varredura do repositório inteiro, mesmo num checkout de um commit, passa do prazo de um caso".
3. **Acompanhar os 119 MB da árvore.** O custo da guarda `segredo` parece vir mais do conteúdo versionado do que do número de commits. Vale registrar para a retro, sem ampliar esta correção.

Não editei nenhum arquivo do repositório, e apaguei o clone temporário que criei para a medição.

**Arquivos relevantes:**
- `tasks/correcoes/2026-12-23-gitleaks-historico-acima-do-prazo.md`
- `tools/guardas/gitleaks.int.test.ts`
- `tools/ci/scripts.test.ts`
- `.github/workflows/ci.yml`

## revisor-geral · 1ª rodada · APROVADO · 2026-12-23 03:18:09 · `tasks/correcoes/2026-12-23-gitleaks-historico-acima-do-prazo.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (correção avulsa, sem techspec nem divergência declarada; nenhum código de produção ou de guarda mudou)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Recomendações**

1. **A "Causa" está errada quanto ao que a esteira varria.** O remédio continua certo, mas o registro e um comentário permanente ficam falsos. Vale corrigir se houver outra rodada.
   - **O que o documento diz:** o caso rodava "sobre o histórico inteiro", e o job `verificar` "fez a mesma varredura", com 2046 commits.
   - **O que o log mostra:** o job `integração 1/3` da run 51228544336 faz checkout com `fetch-depth: 1` (`git fetch ... --depth=1`). Em `.github/workflows/ci.yml`, só o `verificar` tem `fetch-depth: 0`. Na esteira, o caso lia **1 commit**, a árvore inteira como um diff só.
   - **O que medi:** num clone raso do `927eea1`, com a mesma imagem, o gitleaks leu `1 commits scanned`, 121,59 MB.

     | CPUs | Duração |
     |---|---|
     | 12 | 23,8 s |
     | 2 | 61,6 s |
     | 1 | 122 s |

   - **Consequência:** o que estourou os 60 s foi o tamanho da árvore e a CPU do runner, não o número de commits. O caso não conferia o histórico nem no andar (0 commits) nem na esteira (1 commit), o que reforça a retirada.
   - **Onde ajustar:**
     - `tasks/correcoes/2026-12-23-gitleaks-historico-acima-do-prazo.md`: a frase final do "Sintoma", a "Causa" (a tabela mede outra carga, com 2050 commits) e a evidência em "Teste que reproduz".
     - `tools/guardas/gitleaks.int.test.ts:16-17`: o comentário "o histórico só cresce e a varredura passa do prazo de um caso (esteira 51228544336)". Sugestão: "a varredura cresce com o repositório e passa do prazo de um caso; e na integração o checkout é raso, só com o último commit".

2. **O falso verde do andar continua possível no `ci:verificar` rodado à mão.** `etapaSegredos` (`tools/ci/etapas-de-guarda.ts:55-59`) não passa o gitdir da árvore. Pela leitura do código, `npm run ci:verificar` num andar cai no mesmo "0 commits scanned" com saída 0; não executei esse caminho. O portão local e a esteira não são afetados. O "Mesmo padrão" do documento só procurou em testes. Basta uma linha no `TODO.md` com dono.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-23 03:19:20 · `tasks/correcoes/2026-12-23-gitleaks-historico-acima-do-prazo.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança só mexe em testes da esteira e no documento da correção.
Rate limit: ok (não tocado)
Fila e prioridade: ok (não tocado)
Concorrência: protegida (nenhuma operação nova)
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum código novo no caminho quente e nenhum alerta novo)
Bloqueantes: nenhum

Recomendações:

1. **A causa escrita no documento está errada para a esteira.**
   - **O que diz hoje:** a seção "Causa" de `tasks/correcoes/2026-12-23-gitleaks-historico-acima-do-prazo.md` e o comentário em `tools/guardas/gitleaks.int.test.ts:16-17` dizem que o caso varria o histórico inteiro e que ele "só cresce".
   - **O que o log mostra:** o job `integração` faz checkout raso. A run 51228544336 registra `fetch-depth: 1` e `fetch ... --depth=1`, e o `.github/workflows/ci.yml` não define `fetch-depth` nesse job. O caso lia **um commit só, com a árvore inteira**.
   - **Medida:** repeti a varredura num clone raso local. Deu `1 commits scanned`, 121,65 MB e 61,4 s com 2 CPUs (31,2 s com 4, 24,4 s com 12). O que passou do prazo foi o tamanho da árvore.
   - **O que não é comparável:** a frase "o job `verificar` fez a mesma varredura" e a tabela de CPUs sobre 2050 commits medem outra coisa.
   - **Efeito:** a correção continua certa, e o motivo fica mais forte. O caso nunca varreu o histórico na esteira, então tirá-lo não perde cobertura. Vale corrigir o texto e o comentário, para ninguém procurar o crescimento no lugar errado.

2. **A guarda `segredo` da esteira não avisa quando fica lenta.** Ela levou 54,6 s na run citada e cresce com a árvore e com o histórico. O job `verificar` levou uns 7 min de um teto de 15, então há folga hoje.

O que conferi:
- **Testes:** `tools/guardas/gitleaks.int.test.ts` passou com 17 de 17 em 11 s, e `tools/ci/scripts.test.ts` com 32 de 32.
- **Esteira:** o job `verificar` tem `fetch-depth: 0` e roda `ETAPAS_DE_GUARDA`, que inclui `etapaSegredos`. A varredura do histórico de verdade continua lá.
- **Portão local:** `npm run guarda:segredo` neste andar leu 2051 commits e saiu verde.
- **Defeito do andar:** a chamada antiga, sem o gitdir, deu `fatal: not a git repository`, `0 commits scanned` e código 0. O caso novo do andar cobre isso.

Não reapliquei os três blocos de mutação do documento.

Arquivos auditados:
- `tasks/correcoes/2026-12-23-gitleaks-historico-acima-do-prazo.md`
- `tools/ci/scripts.test.ts`
- `tools/guardas/gitleaks.int.test.ts`
- `tools/ci/etapas-de-guarda.ts`
- `tools/ci/etapas-do-segredo.ts`
- `tools/ci/verificar.ts`
- `.github/workflows/ci.yml`

## test-engineer · 2ª rodada · APROVADO · 2026-12-23 03:56:15 · `tasks/correcoes/2026-12-23-gitleaks-historico-acima-do-prazo.md`

VEREDITO: APROVADO

**Cenários exigidos** (os da 1ª rodada, mais o que o diff acrescentou):
1. A guarda `segredo` da esteira varre a raiz inteira, sem argumento que corte ou desvie a varredura.
2. Num andar, a guarda do portão local lê os commits de verdade e reprova um segredo já apagado.
3. O segredo achado no andar não aparece na saída.
4. Nenhum caso com prazo fixo depende do tamanho do repositório.

Permissão, isolamento entre escolas, concorrência e IA não se aplicam: só mudaram testes e documentos.

**Cobertos:**
- **1:** `scripts.test.ts:180` agora compara a lista inteira de argumentos, escrita à mão. Isso pega também um `GIT_DIR` antes da imagem, que a versão anterior deixava passar.
- **2 e 3:** `gitleaks.int.test.ts:310` roda o gitleaks real sobre uma árvore de trabalho real. Exige código 1, o caminho do arquivo e a ausência do token. O `--verbose` imprime o achado, então a asserção do token falharia sem o `--redact`.
- **4:** nenhum caso do arquivo varre `raizRepositorio`.
- **Correções da 1ª rodada:** não havia bloqueante, e as recomendações foram atendidas. A "Causa", o "Sintoma" e o comentário de `gitleaks.int.test.ts:16-18` descrevem agora o checkout de um commit só. O peso da árvore versionada foi para o `TODO.md`, com dono.
- **Mutações:** as duas cláusulas novas têm bloco. Pela leitura, os cinco blocos chegam à asserção que citam, pelo motivo certo; não os reapliquei. O `--faltando` não lista nada.
- **Execução:** rodei os dois arquivos alterados, com 49 de 49 verdes em 14,7 s. No diff não há `.skip`, teste comentado nem mock que esconda a regra.

**Bloqueantes:** nenhum.

**Recomendações:**
- **Texto da linha 56 do documento da correção:** "continua crescendo com o histórico" ficou da versão antiga. O `TODO.md` diz que a árvore versionada parece pesar mais que o número de commits. Sugestão: "continua crescendo com o repositório". Não justifica outra rodada.

**Arquivos relevantes:**
- `tasks/correcoes/2026-12-23-gitleaks-historico-acima-do-prazo.md`
- `tools/ci/scripts.test.ts`
- `tools/guardas/gitleaks.int.test.ts`
- `tools/ci/etapas-de-guarda.ts`
- `tools/ci/etapas-do-segredo.ts`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-23 03:56:18 · `tasks/correcoes/2026-12-23-gitleaks-historico-acima-do-prazo.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (correção avulsa, sem techspec; nenhum código de produção ou de guarda mudou)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

A 1ª rodada não exigiu correção. As recomendações dela que o diff diz ter aplicado foram aplicadas:
- **Causa:** o "Sintoma", a "Causa" e o comentário do teste agora dizem que a integração lia um commit só. A medida com 2 CPUs (62,1 s) bate com a que fiz na 1ª rodada (61,6 s).
- **Testes:** a lista inteira de argumentos está escrita à mão, e o token é conferido fora da saída no caso do andar.
- **`TODO.md`:** as duas pendências entraram com dono.

**Recomendações**

1. **O comentário de `tools/ci/scripts.test.ts:182-183` está errado em parte.** Ele diz que o `GIT_DIR` a mais e o `--log-opts` "passariam em todo caso de fixture".
   - Para um corte como `--log-opts=-n 50`, a frase procede, porque os repositórios das fixtures têm um ou dois commits.
   - Para um `GIT_DIR` fixo dentro de `argumentosGitleaks`, que é o que a quarta mutação do documento aplica, não procede. As fixtures usam a mesma função, o git não acharia o repositório e a varredura sairia com 0 commits e código 0. Os casos que exigem código 1 ficariam vermelhos.
   - A frase só vale para o `GIT_DIR` posto direto em `etapaSegredos`. Sugestão: limitar "passariam em todo caso de fixture" ao corte do histórico.
   - Concluí isso pela leitura do código, sem executar: o hook de commit barrou a sonda, que criava um commit num repositório temporário, e não a refiz.

2. **O documento da correção ainda aponta o histórico como o que cresce.** A linha 56 diz que "a guarda da esteira continua crescendo com o histórico". A "Causa" corrigida e o `TODO.md` dizem que pesa mais a árvore versionada. Trocar por "com o repositório" alinha os três.

Não reapliquei as cinco mutações nem rodei os testes de novo. Conferi que `--faltando` não lista nada.

**Arquivos relevantes**
- `tools/ci/scripts.test.ts`
- `tools/guardas/gitleaks.int.test.ts`
- `tasks/correcoes/2026-12-23-gitleaks-historico-acima-do-prazo.md`
- `TODO.md`
