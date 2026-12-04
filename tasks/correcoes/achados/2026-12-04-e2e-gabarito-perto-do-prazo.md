# Achados das revisões — `tasks/correcoes/2026-12-04-e2e-gabarito-perto-do-prazo.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 09:47:35 · `tasks/correcoes/2026-12-04-e2e-gabarito-perto-do-prazo.md`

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
- Os outros specs da área do professor que medem entre 11 e 13 s pela mesma primeira carga, e que não estão na lista desta correção, podem receber o mesmo `loadUnthrottled` antes de chegarem à faixa de dois terços do prazo. Hoje eles só entram quando o censo os aponta, um a um.

A mudança é só de teste e está em `e2e/professor-gabarito.spec.ts:41-52`. O produto não muda, nenhuma chamada vai a provedor pago (a API é a simulada na página) e não há cenário de carga a atualizar. A rede do perfil volta no `finally` de `e2e/support/profiles.ts:244-253`, então o que cada caso faz com a página aberta continua sob o perfil.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 09:47:39 · `tasks/correcoes/2026-12-04-e2e-gabarito-perto-do-prazo.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum mudou. A tarefa altera só um arquivo de teste, `e2e/professor-gabarito.spec.ts`. Nenhum código de produção, repository, job, seed, importação ou webhook foi tocado. Todos com autor humano? sim, porque nada nesta tarefa grava `Nota`.

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok. O fluxo "aprova e depois corrige o gabarito" continua com o professor aprovando, e nenhuma asserção dele saiu, entrou ou mudou.

Supervisão do tutor: ok. O tutor não entra nesta tarefa.

Autonomia declarada e visível: sim. A tarefa não altera nada disso.

Bloqueantes: nenhum.

O que conferi:
- **O que mudou:** em `noResumo` (`e2e/professor-gabarito.spec.ts:41-52`), a entrada, o `goto` e a espera pelo botão da questão 2 passaram para dentro do `loadUnthrottled`. Esse helper (`e2e/support/profiles.ts:244-253`) só tira o limite de rede do perfil durante o carregamento e o devolve no `finally`. Ele não toca em dado, permissão nem resposta da API simulada.
- **As checagens da D55 continuam no arquivo, todas fora do trecho alterado:** a de que nada na tela fala em nota (`not.toContainText(VOCABULARIO_DE_NOTA)`, nas linhas 95, 100 e 238). Elas rodam depois de `noResumo`, com a página já aberta e de novo sob o limite de rede do perfil, então continuam valendo do mesmo jeito.

Recomendações:
- Nenhuma de conformidade. Uma observação para a retro: o próprio arquivo da tarefa registra que tirar o `loadUnthrottled` não deixa nenhum teste vermelho, porque o problema é de prazo e não de regra. A prova dele é a medição de tempo, o que é aceitável numa correção só de teste.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 09:47:40 · `tasks/correcoes/2026-12-04-e2e-gabarito-perto-do-prazo.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A correção mexe só no teste e não toca o produto. Ela usa o `loadUnthrottled`, de `e2e/support/profiles.ts`, como fizeram as correções `2026-11-06` e `2026-11-22`.
Portão local: carimbo válido. A conferência devolveu "portão local válido para o código atual", cobrindo typecheck, lint, segredo, dependências, unidade e alvo.
Bloqueantes: nenhum

Recomendações:
- `e2e/professor-gabarito.spec.ts:46`: o comentário é longo e repete o que o `loadUnthrottled` e o documento da correção já dizem. Basta manter a primeira parte: nenhum caso afirma quanto tempo a tela leva para carregar.
- O documento cita os casos por número de linha (`:157` e `:222`). Esses números mudam a qualquer edição do arquivo. O bloco de mutação já usa o nome do caso, e as próximas medições podem fazer o mesmo.

O que conferi no diff:
- Nenhuma asserção saiu, entrou ou mudou.
- Só a carga inicial ficou sem o limite de rede: a entrada pela API, o `goto` e a espera do botão da questão 2. O `finally` do `loadUnthrottled` devolve a rede do perfil logo depois.
- O "Carregando o gabarito…" do primeiro caso continua sob a rede do perfil e preso pelo `gate`. Por isso a mudança não deixa de exercitar esse estado.
- O nome do caso citado no bloco de mutação bate com o do arquivo.

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 09:47:55 · `tasks/correcoes/2026-12-04-e2e-gabarito-perto-do-prazo.md`

VEREDITO: APROVADO

**Cenários exigidos:** esta correção só mexe no teste. Ela tira a primeira carga da tela de aprovar da rede limitada do perfil, nos seis casos de `e2e/professor-gabarito.spec.ts`, porque passavam de dois terços do prazo de 30 s. Como nenhuma regra muda, nenhum cenário de domínio novo é exigido. Duas coisas precisam valer:
- todas as asserções dos seis casos continuam como estavam;
- tudo o que o caso faz com a página já aberta continua sob a rede do perfil.

**Cobertos:**
- **Nenhuma asserção saiu, entrou ou mudou.** O `git diff` só põe o `abrirJaEntrando` e a espera do botão da questão 2 dentro de `loadUnthrottled`, em `e2e/professor-gabarito.spec.ts:47-50`, e acrescenta o import na linha 9.
- **A rede do perfil volta antes de os casos agirem na página.** O `finally` de `loadUnthrottled` (`e2e/support/profiles.ts:248-252`) devolve a rede do perfil. Cliques, diálogo, releitura do lote, axe, encaixe na tela e o `irPara` de ida e volta da linha 142 a 144 correm todos com a rede limitada.
- **Nenhum caso depende da rede limitada na primeira carga.** O único estado de carregando conferido é o "Carregando o gabarito…" da linha 78. Ele é segurado pelo `gate()` e aparece depois de o diálogo abrir, já com a rede do perfil de volta.
- **A primeira carga da tela de aprovar continua testada sob o perfil em outro arquivo.** `e2e/professor-aprovar.spec.ts` (linhas 36, 50, 115, 121, 139, 160, 244 e 301) abre a tela com `irPara`, sem `loadUnthrottled`. Assim a regra 50.1 continua com um e2e que exercita a tela na rede limitada.
- **O bloco de mutação confere.** A linha com `-` existe uma única vez no arquivo, na linha 49, com o mesmo recuo de quatro espaços. Trocar a questão 2 pela 3 pede um botão que o lote não tem: a espera estoura e o caso cai depois de rodar, não por erro de carga. O documento admite que tirar o `loadUnthrottled` não deixa nenhum teste vermelho, porque o que ele resolve é prazo e não regra, e põe a medida no lugar da prova. Como nenhum arquivo de `apps/*/src` ou `packages/*/src` mudou, a regra RF17 não se aplica.
- **O prazo se prova pela medida, sem pôr a máquina sob carga.** O documento traz o antes e o depois e o resultado com `--repeat-each 10 --workers 2`: 120 de 120 verdes, o mais lento a 4,0 s. O portão da tarefa já reprova o caso tocado que passar de metade do prazo (`tools/ci/duracao-do-e2e.ts`). Não rodei o e2e: ele precisa da aplicação no ar, e a regra pede não carregar a máquina para ver prazo.
- **O restante está limpo.** Não há `.skip`, teste comentado nem `any`. Nenhum mock novo esconde regra: a API simulada na página já existia. Não há chamada de IA, e nada nesta correção pede teste de concorrência.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Na seção "Causa" de `tasks/correcoes/2026-12-04-e2e-gabarito-perto-do-prazo.md`, vale uma linha dizendo que a primeira carga de `/professor/aprovar` sob a rede do perfil continua coberta por `e2e/professor-aprovar.spec.ts`. Assim a validação não precisa procurar isso para descartar uma perda de cobertura.
2. O bloco de mutação só prova que a espera dentro de `loadUnthrottled` continua sendo feita. O documento já diz isso. Fica o registro, para a retro, de que neste tipo de correção a medida antes e depois é a única prova.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 09:56:37 · `tasks/correcoes/2026-12-04-e2e-gabarito-perto-do-prazo.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção só de teste e não toca a arquitetura.
Portão local: carimbo válido. `conferir` diz: "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".
Bloqueantes: nenhum
Recomendações: nenhuma nova. A rodada 1 não exigiu correção, e o que mudou desde ela está certo:

- **Comentário encurtado** em `e2e/professor-gabarito.spec.ts:46`. Continua verdadeiro. A espera dentro de `loadUnthrottled` segue sendo a do botão da questão 2. Fora dela, o que o caso faz roda sob o perfil completo de rede e de CPU, porque `loadUnthrottled` (`e2e/support/profiles.ts:244`) devolve a rede do perfil no `finally`.
- **Parágrafo novo da tarefa**, que diz que a primeira carga de `/professor/aprovar` sob a rede do perfil continua coberta por `e2e/professor-aprovar.spec.ts`. Conferi e confere. Esse spec entra por `entrar` (`e2e/support/professor/scenario.ts`): `page.goto('/entrar')`, depois `entrarPorEmail`, sem `loadUnthrottled`. Depois navega com `irPara`, que faz `pushState` mais `popstate` e não usa `goto`. O pedaço da tela é baixado dentro da aplicação, com a rede do perfil ligada. No arquivo inteiro não há nenhum `loadUnthrottled`.
- **Entrada nova no `TODO.md`** e tabela de "Recomendações sem aplicar". Cada recomendação da rodada 1 tem um destino: a do infra-guardian foi para o `TODO.md`, porque os arquivos são de fora desta correção. A recusa da sugestão do revisor-geral sobre citar os casos por número de linha tem motivo escrito e é aceitável.
