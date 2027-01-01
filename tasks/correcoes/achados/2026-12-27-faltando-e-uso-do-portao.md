# Achados das revisões — `tasks/correcoes/2026-12-27-faltando-e-uso-do-portao.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-27 11:12:07 · `tasks/correcoes/2026-12-27-faltando-e-uso-do-portao.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum. O diff altera só ferramenta de processo (`tools/processo/`), os testes dela e texto de regra e de skill. Não há migration, DTO, rota, repository nem tela.
**Fora da tabela de dados do docs/lgpd.md:** nada a acrescentar.
**Autorização por objeto:** ok, não se aplica. Nenhuma rota ou consulta mudou. Os decoradores de guarda aparecem só como nomes numa lista de reconhecimento de texto; nenhum foi posto ou tirado de controller.
**Logs:** limpos.
- O `--faltando` passa a imprimir também linhas de código-fonte com transformação ou decorador, com arquivo e número de linha. É código do repositório, não dado de execução.
- O erro novo do `portao-local.ts` devolve só o argumento digitado e o texto de uso, sem stack trace.

**Auditoria:** não se aplica. Nenhuma leitura de dado de aluno, exportação, nota, permissão ou aprovação de IA foi tocada.
**Envio externo:** nenhum. O argumento desconhecido sai com código 2 antes da fila de carga e de qualquer suíte.
**Seed/fixture:** sintético. Os testes usam trechos de código inventados e um repositório temporário com `t@exemplo.com`, apagado no fim.

**Pergunta de fechamento** (tudo o que se guarda sobre um aluno e para onde foi): a correção não altera o que o sistema guarda nem envia, então a resposta do código continua a mesma de antes. Não reauditei o arquivo do titular.

**Fotos da tela:** não vieram no prompt, e a tarefa não tem tela.

**Efeito na regra 20:** positivo. A remoção de um `@Header('Cache-Control', 'no-store')`, de um `@RequirePermissao` ou de um `@UseGuards` sem teste que a prove passa a ter a linha listada quando ela é nova na produção. Conferi os decoradores usados em `apps/api/src`: os de guarda e de limite de uso estão cobertos, inclusive os `@…RateLimit` da casa.

Não rodei os testes nem as mutações. O veredito vem da leitura do diff, dos dois scripts no trecho alterado e das buscas no repositório.

**Bloqueantes:** nenhum.

**Recomendações:**
- `tools/processo/mutacoes.ts`, `DECORADORES_DA_GUARDA`: avaliar incluir `Unscoped`. Há dois usos em `apps/api/src`, e a linha nova com ele marca consulta fora do escopo da escola. Hoje ela não sai no `--faltando`, embora já tenha guarda própria em `tools/guardas/repositories-com-escopo.test.ts` e em `architecture.test.ts`. A decisão cabe mais ao `tenancy-guardian`.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-27 11:12:39 · `tasks/correcoes/2026-12-27-faltando-e-uso-do-portao.md`

```
VEREDITO: APROVADO
Tabelas verificadas: nenhuma nova ou alterada; o diff não tem schema nem migration
Queries verificadas: nenhuma nova ou alterada; o diff não toca repository, endpoint, DTO nem mensagem de erro da API. Só mudam tools/processo/ e texto de processo (regra 40, dois SKILL/template)
Teste de isolamento: não se aplica, porque não há módulo, query nem rota nova. Nenhum teste de isolamento existente foi alterado
Bloqueantes: nenhum
Recomendações:
- tools/processo/mutacoes.ts, DECORADORES_DA_GUARDA: o @Unscoped( ficou fora da lista, embora seja o decorador da casa que declara a query sem escopo (81 usos). Na sonda, condicoesDaLinha devolve [] para uma linha com @Unscoped('...') em arquivo de repository, e devolve 'decorador' para @UseGuards. Incluir com o seu caso e o seu bloco, ou escrever no comentário por que fica fora. Não bloqueia: o --faltando só informa, e o @Unscoped continua cobrado por tools/guardas/repositories-com-escopo.test.ts e apps/api/test/architecture.test.ts, que não mudaram.
```

- **Os itens da auditoria:** os 8 não têm superfície neste diff.
- **Testes:** rodei `mutacoes.test.ts` e `portao-local.test.ts`, com 665 casos verdes. Não rodei os 56 blocos de mutação.
- **Chamadas ao portão:** as que encontrei em `.claude/` e `tools/` usam só `--tarefa`, `--e2e`, `--infra`, `conferir` e `revisores`, com documento ou teste. Nenhuma passa a ser recusada pela nova checagem de argumento.
- **Árvore durante a auditoria:** `tasks/correcoes/achados/indice.md` e `tasks/correcoes/achados/2026-12-27-faltando-e-uso-do-portao.md` apareceram alterados enquanto eu auditava. Não são meus e não os auditei.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-27 11:12:39 · `tasks/correcoes/2026-12-27-faltando-e-uso-do-portao.md`

```
VEREDITO: APROVADO
Escopo: respeitado (as partes (a) e (b) do item M1/M4 do TODO.md, mais os três textos que descrevem o --faltando)
Aderência à Tech Spec: ok (correção sem techspec; confere com as propostas M1 e M4 da retro da F7)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Recomendações**

1. **O portão ainda ignora alguns argumentos em silêncio.** O comentário de `tools/processo/portao-local.ts:113` e a seção "Correção" dizem que o que o script ignoraria vira `argumento desconhecido`. Pela leitura do filtro (linhas 117-119), não é bem assim. Continuam passando sem efeito nem aviso:
   - `--tarefa --e2e` e `--tarefa --infra`: `suitesDoPortao` (`tools/processo/sequencia-do-portao.ts:86`) descarta as duas bandeiras quando há `--tarefa`. É o caso que mais engana, porque a pessoa acha que o e2e inteiro rodou.
   - O segundo documento `.md`: `documentoDasMutacoes` (linha 148) usa só o primeiro.
   - Uma pasta ou um arquivo que existe mas não é teste (`apps`, `tools/processo/mutacoes.ts`): `existsSync` aceita, e nenhum dos filtros de teste de `alvosDoPortao` o escolhe.

   Recuse essas formas, ou limite a frase do comentário e do documento ao que o filtro pega.

2. **A contagem de casos vermelhos está desatualizada no documento.** `tasks/correcoes/2026-12-27-faltando-e-uso-do-portao.md:33` diz 43 casos, 6 deles do portão. O caso "o teste por caminho absoluto…" (`tools/processo/portao-local.test.ts:359`) também exige a mensagem nova, que o script antigo não imprimia. São 7 do portão e 44 no total.

3. **O nome do caso no teste é indireto.** Em `tools/processo/portao-local.test.ts:361`, o arquivo do caso "o teste por caminho absoluto" é um `.txt` obtido por `.replace(/md$/, 'txt')` sobre o caminho do documento. Um caminho `.int.test.ts` escrito direto diria o que o caso prova.

4. **A frase da regra 40 ficou longa demais.** `.claude/rules/40-testes.md:138-141` junta em um período só o que o `--faltando` lista, os arquivos que lê, as exclusões e o alcance da exigência. Separe em duas frases: o que lista e onde lê.

**O que não executei:** tentei provar a recomendação 1 num repositório de sonda, e o hook recusou o comando por conter `git commit`. Não contornei. Ela vem da leitura do código. Não alterei nenhum arquivo do repositório.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-27 11:13:33 · `tasks/correcoes/2026-12-27-faltando-e-uso-do-portao.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
1. O `@Header` da 3.0 e o `.normalize` da 9.0 saem no `--faltando`.
2. Cada palavra das quatro listas tem o seu caso.
3. Nome parecido, texto entre aspas, comentário, `.map` e `.join` não entram.
4. As duas formas valem só na produção: não em `tools/`, `infra/scripts/`, em teste ou sem arquivo.
5. O bloco que cita a linha a tira da lista.
6. Argumento desconhecido imprime o uso, sai 2 e não roda o portão. Vale para `--help`, bandeira, comando errado, documento sem `--tarefa`, documento ou teste inexistente e caminho absoluto de teste.
7. Todo argumento legítimo continua passando: as três bandeiras, o documento relativo e absoluto, e o **teste extra que existe**.

Permissão, isolamento, IA e concorrência não se aplicam: a correção não toca dado de escola.

**Cobertos:** 1 a 6, e o 7 menos o teste extra que existe.
- `mutacoes.test.ts` e `portao-local.test.ts`: 665 verdes.
- `revisoes`, `fila-de-carga`, `e2e-que-cita-literal`, `duracao-do-e2e` e `divergencias`: 525 verdes.
- `--faltando` e `--alternativas` saem vazios.
- Li os 56 blocos contra o diff: a conta bate e nenhum me pareceu vermelho pelo motivo errado. Não os rodei de novo.
- Não há `.skip` nem mock que esconda a regra.

**Bloqueantes:**

1. **`tools/processo/portao-local.test.ts:369`: nenhum teste prova que o portão aceita um teste extra que existe.**
   - **O que está errado:** o caso "--tarefa com documento absoluto e teste que existe" passa `tasks/prd-x/cenarios.md`, que é um `.md` e não um teste. Os outros caminhos fora de `.md` (`sumiu.int.test.ts` e o `.txt` absoluto) só provam a recusa. O ramo que aceita `join(raiz, argumento)`, em `tools/processo/portao-local.ts:118`, fica sem prova.
   - **Prova:** numa cópia fora da árvore, troquei a condição por `!(daTarefa && argumento.endsWith('.md') && existsSync(resolve(raiz, argumento)))`. Com ela, todo `--tarefa doc.md apps/api/test/x.int.test.ts` seria recusado. Mesmo assim, os 16 casos do portão como processo e os 355 de `revisoes.test.ts` e `fila-de-carga.test.ts` ficaram verdes.
   - **Por que importa:** é o uso documentado (`--tarefa [documento.md] [testes...]`), e a correção pode quebrá-lo sem ninguém ver.
   - **Correção exigida:**
     - Criar no repositório de teste um arquivo real, como `apps/api/test/existe.int.test.ts`, e passá-lo por caminho relativo com `--tarefa` e o documento.
     - Exigir que não saia "argumento desconhecido" e que o portão comece (`▶ `).
     - Acrescentar em "Mutações" o bloco com a troca acima, apontando para esse caso.

**Recomendações:**
- **Argumentos ainda ignorados em silêncio:** o comentário de `portao-local.ts:113` e a "Correção" dizem que o que o script ignoraria vira desconhecido. Ainda passam calados um segundo `.md`, um arquivo que existe e não é teste (`tools/processo/mutacoes.ts`), uma pasta, e `--e2e` ou `--infra` junto de `--tarefa`. Recusar esses casos ou ajustar a frase.
- **Parada antes da fila de carga:** nenhum teste prova essa ordem. Com a fila livre, a checagem depois de `garantirFilaDeCarga()` pode passar igual (não rodei essa troca). Um caso com a fila ocupada provaria.
- **`@Unscoped()`:** desliga o escopo de escola (regra 10, item 9) e não está em `DECORADORES_DA_GUARDA`. Incluir, ou escrever por que fica de fora.

Arquivos:
- tools/processo/portao-local.ts
- tools/processo/portao-local.test.ts
- tasks/correcoes/2026-12-27-faltando-e-uso-do-portao.md
- Cópia com a sonda: /tmp/claude-1000/s/992934951331/scratchpad/test-engineer-r1/copia

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-27 11:25:54 · `tasks/correcoes/2026-12-27-faltando-e-uso-do-portao.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum. O diff desta rodada altera só `tools/processo/`, os testes, o texto da regra 40 e o documento da correção.
**Fora da tabela de dados do docs/lgpd.md:** nada a acrescentar.
**Autorização por objeto:** ok, não se aplica. Nenhuma rota, DTO, repository ou tela mudou. `Unscoped` entra só como nome numa lista de reconhecimento de texto, e nenhum decorador foi posto ou tirado de código de produção.
**Logs:** limpos. O erro do `portao-local.ts` continua devolvendo só o argumento digitado e o uso, sem stack trace.
**Auditoria:** não se aplica. Nenhuma ação que a regra 20 manda auditar foi tocada.
**Envio externo:** nenhum.
**Seed/fixture:** sintético. O arquivo de teste novo é vazio, e o arquivo de trava fica no repositório temporário.

**Correções exigidas na rodada anterior:** nenhuma minha. A recomendação que deixei foi aplicada: `Unscoped` está em `DECORADORES_DA_GUARDA` (`tools/processo/mutacoes.ts`), com caso no teste e bloco de mutação. O padrão alcança as formas de `@Unscoped(` que encontrei em `apps/*/src` e `packages/*/src`, inclusive a que quebra a linha depois do parêntese.

**Pergunta de fechamento:** a correção não muda o que o sistema guarda sobre um aluno nem para onde envia. Não reauditei o arquivo do titular.

**Fotos da tela:** não vieram, e a tarefa não tem tela.

**O que conferi e o que não rodei:** li o diff inteiro e o trecho alterado do script. Os arquivos da árvore são iguais aos do commit do diff. Não rodei os testes nem as mutações.

**Bloqueantes:** nenhum.

**Recomendações:**
- `tools/processo/portao-local.test.ts`, caso "a recusa vem antes da fila de carga" (fora da regra 20, pela leitura): o `finally` usa `process.kill(-(dono.pid ?? 0), 'SIGKILL')`. Se o `flock` não existir na máquina, `dono.pid` vem vazio e o sinal vai para o grupo do próprio processo de teste. Isso derrubaria a corrida em vez de mostrar a falha. Melhor só matar quando houver `pid`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-27 11:26:22 · `tasks/correcoes/2026-12-27-faltando-e-uso-do-portao.md`

VEREDITO: APROVADO

A correção exigida na 1ª rodada foi feita, e nada do que mudou desde então ficou sem teste que o prove. Rodei `portao-local.test.ts` e `mutacoes.test.ts`: 668 casos verdes. O `--faltando` no documento não aponta nenhuma linha sem bloco. Não apliquei as mutações: conferi os blocos novos lendo o código.

**Cenários exigidos:**
1. O teste extra que existe, por caminho relativo, com `--tarefa` e o documento, é aceito e o portão começa (exigência da 1ª rodada).
2. Há um bloco de mutação com a troca que passava verde, apontando para esse caso (exigência da 1ª rodada).
3. O teste que existe, mas vem por caminho absoluto, é recusado.
4. A recusa vem antes da fila de carga.
5. `@Unscoped` entra na lista de decoradores, com caso e mutação próprios.

Permissão e isolamento entre escolas não se aplicam: a mudança é só em ferramenta de processo e não toca dado de escola.

**Cobertos:** os cinco.
- **1 e 2:** `tools/processo/portao-local.test.ts:369` cria `apps/api/test/existe.int.test.ts` e exige que não saia "argumento desconhecido" e que saia `▶ `. Com a mutação declarada, esse caminho vira desconhecido e o caso falha pelo motivo certo.
- **3:** a linha 359 agora usa um teste real, e não mais um `.txt`. Trocar `join` por `resolve` faria o caso falhar.
- **4:** a linha 378 ocupa a trava com um processo que não é antepassado do script, então o atalho "já está na fila" não esconde a regra. O `CI: ''` evita o atalho da esteira. Com a mutação, o filho espera a vez, o prazo o derruba e a saída deixa de ser 2.
- **5:** o caso existe na lista de decoradores, e a forma `@Unscoped(` é a que o código de produção usa.

Não há `.skip`, teste comentado nem mock escondendo a regra. Nenhum teste chama provedor de IA.

**Bloqueantes:** nenhum

**Recomendações:**
- **`tools/processo/portao-local.test.ts:394`:** se o `flock` não existir na máquina, `dono.pid` é `undefined`. O `process.kill(-(dono.pid ?? 0), 'SIGKILL')` vira então `kill(0)` e mata o grupo de processos do próprio Vitest. O `fila-de-carga.ts` trata a falta do `flock` como caso previsto. Melhor só matar quando houver `pid` e falhar com mensagem clara.
- **`tools/processo/portao-local.test.ts:384` e `:388`:** o `vi.waitFor` usa o prazo padrão de 1 s, e o processo filho tem 15 s, contra os 60 s dos outros casos. Subir o primeiro para uns 10 s dá folga na máquina carregada sem enfraquecer a prova.
- **`tools/processo/portao-local.test.ts:392`:** exigir também `argumento desconhecido: --help` na saída de erro e a saída padrão vazia. Assim o caso não depende só do código 2.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-27 11:26:35 · `tasks/correcoes/2026-12-27-faltando-e-uso-do-portao.md`

VEREDITO: APROVADO

Escopo: respeitado. A rodada só mexeu no que as recomendações da 1ª e o bloqueante do `test-engineer` pediam.
Aderência à Tech Spec: ok. É uma correção sem techspec, e confere com as partes (a) e (b) do item M1 e M4 da retro da F7 em `TODO.md:3149`.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo; 59 mutações).
Bloqueantes: nenhum.

**Correções exigidas da 1ª rodada:** o meu veredito não tinha nenhuma. As quatro recomendações foram atendidas:
- **Argumentos ainda ignorados:** a frase do comentário e a do documento agora dizem o que o filtro pega e o que ainda passa (`tools/processo/portao-local.ts:113-115`).
- **Contagem de casos vermelhos:** 38 da lista e 8 do portão. Bate com os casos dos testes.
- **Caso do caminho absoluto:** usa um `.int.test.ts` real, em vez do `.txt` derivado.
- **Regra 40:** o que o `--faltando` lista e onde ele lê estão em frases separadas.

**O que conferi rodando:**
- `mutacoes.test.ts` e `portao-local.test.ts`: 668 casos verdes.
- A medida do documento no diff da F7: 33 linhas de transformação e 6 de decorador que antes não saíam. Confere.
- `--faltando` do documento: nenhuma linha sem bloco. São 59 blocos, como declarado.
- Não rodei as mutações de novo; elas vêm do carimbo.

**Recomendações:**
1. **`tools/processo/portao-local.test.ts`, no `finally` do caso "a recusa vem antes da fila de carga":** `process.kill(-(dono.pid ?? 0), 'SIGKILL')` é perigoso em máquina sem `flock`.
   - Ali o `spawn` falha, `dono.pid` fica indefinido e a chamada vira `kill(0)`. Isso mata o grupo do próprio Vitest, e quem o iniciou no mesmo grupo, sem mensagem.
   - `tools/ci/fila-de-carga.ts` prevê essa máquina ("sem o flock nesta máquina").
   - Só mate quando `dono.pid !== undefined`, e trate o evento `error` do `spawn`. Vem da leitura do código; não reproduzi.
2. **`TODO.md:3149`:** o item M1 e M4 segue `[ ]`. Marque-o como feito, com o nome da correção, no commit que a fecha, como os itens anteriores.
3. **`tasks/correcoes/2026-12-27-faltando-e-uso-do-portao.md`, seção "Correção":** a linha que ganhou o `@Unscoped` ficou bem mais longa que as vizinhas. Requebre-a.

A sonda da medida está em `/tmp/claude-1000/s/992934951331/scratchpad/revisor-geral-r2/medir.ts`. Não alterei nenhum arquivo do repositório.
