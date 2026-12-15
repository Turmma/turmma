# Achados das revisões — `tasks/correcoes/2026-12-15-troca-de-escola-resposta-atrasada.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-15 17:16:20 · `tasks/correcoes/2026-12-15-troca-de-escola-resposta-atrasada.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A mudança fica só no ajudante de teste `e2e/support/profiles.ts` e no guarda dele, `e2e/guardas.spec.ts`. Não toca `apps/*/src`, `packages/*/src`, seed, job, importação nem webhook. Todos com autor humano? sim (nenhum caminho novo, nenhum alterado).

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok. Nenhum fluxo de saída de IA foi alterado.

Supervisão do tutor: ok. Nenhuma mudança no tutor.

Autonomia declarada e visível: sim. Nada mudou em governança nem nos agentes.

Bloqueantes: nenhum.

O diff faz duas coisas e nada mais:
- `TravaDoCaso.registrar` ganha o argumento `perdidoMs`, e a fixture `travaDoCaso` passa a somar esse tempo ao limite do caso com `testInfo.setTimeout(testInfo.timeout + perdidoMs)` (`e2e/support/profiles.ts:215-216`). As duas chamadas passam o tempo que a primeira tentativa esperou: na tela em `e2e/support/profiles.ts:177` e no `goto` em `e2e/support/profiles.ts:234`.
- Os dois guardas ganham a conferência do novo limite (`e2e/guardas.spec.ts:191` e `e2e/guardas.spec.ts:331`).

Nenhuma asserção de regra foi tirada nem relaxada. O caso da esteira (`e2e/troca-de-escola.spec.ts:343`) continua provando que a lista de A não aparece em B. A correção só devolve a ele o tempo que a trava gastou antes de repetir a carga. `docs/regulacao.md` não foi alterado.

Sobre o item 9 (medir o professor): a anotação e o aviso da esteira levam só o caminho, o projeto e o prazo. Nada nesta tarefa mede o professor nem dá à coordenação acesso a conversa ou indicador.

Recomendações:
- Nenhuma que diga respeito à regra 70. Fica uma observação para o `infra-guardian` e o `test-engineer`: com a soma, o caso que trava ganha até 20 s a mais sem aviso no teste. A visibilidade continua no `::warning` da esteira, e vale conferir se o portão de duração (`tools/ci/duracao-do-e2e.ts`) não passa a ignorar um caso que trave sempre.

Arquivos auditados:
- e2e/support/profiles.ts
- e2e/guardas.spec.ts
- tasks/correcoes/2026-12-15-troca-de-escola-resposta-atrasada.md

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 17:16:21 · `tasks/correcoes/2026-12-15-troca-de-escola-resposta-atrasada.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção mexe só no ajudante de e2e e no guarda dele. A trava agora soma ao teto do caso o tempo perdido na primeira tentativa (`testInfo.setTimeout(testInfo.timeout + perdidoMs)`). Não há migration, entidade, DTO nem nada em `apps/*/src` ou `packages/*/src`.

Fora da tabela de dados do docs/lgpd.md: nada, porque não entra campo novo.

Autorização por objeto: não se aplica. Não há rota nem repository novo. O caso que motivou a correção (`e2e/troca-de-escola.spec.ts:343`, "a lista de A que chega depois da troca não aparece em B") continua com a mesma asserção. Nada foi relaxado e o caso não ganhou `test.slow()`.

Logs: limpos. O único texto que vai para fora é o aviso `::warning` da esteira, que fica público na execução do GitHub, e a anotação do caso. As duas descrições continuam as mesmas: `descricaoDaTrava` (e2e/support/profiles.ts:112) corta `?` e `#`, e `descricaoDaTelaTravada` (mesmo arquivo, linha 154) usa só `pathname`. Assim, o token do convite e o do bilhete continuam fora. O novo argumento `perdidoMs` é um número de milissegundos e não aparece no texto. O guarda que prova esse corte (`e2e/guardas.spec.ts`, `descricaoDaTelaTravada('http://x/coordenacao/painel?token=a#b', 1)`) também continua lá.

Auditoria: não se aplica. A correção não tem leitura de dado de aluno, exportação, nota, permissão nem aprovação de IA.

Envio externo: nenhum. A correção não chama provedor de IA.

Seed/fixture: sintético. A fixture `travaDoCaso` só mexe no teto de tempo e na anotação. Não cria nem carrega dado de pessoa.

Bloqueantes: nenhum.

Recomendações:
- A soma do `perdidoMs` é segura do ponto de vista da regra 20, porque cada caso tem uma única nova tentativa por trava. Quem cuida do tempo é o `infra-guardian` ou o `test-engineer`: vale um deles confirmar que um caso que dispara várias travas não acumula um teto alto a ponto de esconder um caso realmente lento. Isso não é da minha regra e não bloqueia.

Pergunta de fechamento: a correção não muda o que o sistema guarda sobre um aluno nem para onde ele é enviado, então a resposta à secretaria fica como estava antes dela.

Arquivos auditados:
- e2e/support/profiles.ts
- e2e/guardas.spec.ts
- tasks/correcoes/2026-12-15-troca-de-escola-resposta-atrasada.md

## infra-guardian · 1ª rodada · APROVADO · 2026-12-15 17:16:26 · `tasks/correcoes/2026-12-15-troca-de-escola-resposta-atrasada.md`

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
- `e2e/support/profiles.ts:216`: quando `testInfo.timeout` vale `0` (sem teto, como em `--timeout=0` ou numa depuração), `testInfo.setTimeout(testInfo.timeout + perdidoMs)` cria um teto de `perdidoMs` onde antes não havia nenhum. Proteja com `if (testInfo.timeout > 0)` antes de somar.
- O que foi conferido no portão: `tools/ci/duracao-do-e2e.ts:455` usa o menor valor entre o prazo do relatório e o prazo declarado no HEAD. Por isso o teto maior que a trava dá ao caso não afrouxa a régua de metade do prazo, e a frase "mede o mesmo de antes" do documento está correta. O tempo perdido na trava continua contando na duração do caso alterado, como já contava antes.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-15 17:16:38 · `tasks/correcoes/2026-12-15-troca-de-escola-resposta-atrasada.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A correção mexe só no ajudante de e2e e no guarda dele, e não toca arquitetura de produto nem nenhuma seção da `techspec.md`.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

O que conferi:
- **O portão continua medindo o mesmo.** Quando a trava dispara, o novo `testInfo.setTimeout` aumenta o prazo do caso, e esse prazo maior vai para o relatório JSON. Mesmo assim, o portão não fica mais frouxo. `tools/ci/duracao-do-e2e.ts:455` limita o prazo medido a `max(30 s, declarado no HEAD)`, então a afirmação do documento se confirma.
- **As duas travas somam o prazo.** `gotoComNovaTentativa` e `esperarATela` passam pela soma, cada uma com o prazo que a primeira tentativa esperou de fato (`prazoDaNavegacaoMs` e `trava.prazoMs`). A soma é feita uma vez por ocorrência.
- **Os guardas pegam a falta da soma.** Os dois testes novos em `e2e/guardas.spec.ts` comparam com o `testInfo.timeout` medido no próprio caso. Sem o `setTimeout` eles ficam vermelhos, como o documento registra.
- **Nada de produção mudou.** Não há alteração em `apps/*/src` nem em `packages/*/src`, então a linha `**Sem mutação:**` com motivo é suficiente.

Recomendações:
- `e2e/support/profiles.ts:216`: `testInfo.timeout + perdidoMs` quebra quando o prazo é 0, que no Playwright significa sem limite (`--debug`, `PWDEBUG`, `--timeout=0`). Nesse caso a trava impõe um limite de 15 s ou 20 s ao caso. Isso não acontece na esteira nem no portão, só na depuração local. Um `if (testInfo.timeout > 0)` antes da soma evita o problema.
- `e2e/support/profiles.ts:214`: o comentário diz "mais de cem casos de 12 s a 20 s", mas o documento da correção mede 41 casos acima de 12 s na `49615435982`. Os dois números precisam bater, ou o comentário deve tirar a contagem.
- Também em `e2e/support/profiles.ts:211-215`, o comentário da fixture repete a narrativa do incidente (o id da execução, o arquivo e a linha do caso). Isso já está no documento da correção. No código, bastaria a regra ("o prazo da primeira tentativa volta ao teto do caso") com a referência ao documento.

## test-engineer · 1ª rodada · APROVADO · 2026-12-15 17:17:01 · `tasks/correcoes/2026-12-15-troca-de-escola-resposta-atrasada.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Caminho feliz, navegação:** quando o `goto` trava, a primeira tentativa espera o prazo, a segunda carrega, e o teto do caso cresce exatamente esse prazo (`prazoDaNavegacaoMs`).
- **Caminho feliz, tela:** quando a tela fica presa em "Carregando…", a página recarrega uma vez, e o teto do caso cresce exatamente `trava.prazoMs`.
- **Borda, caso que não trava:** o teto continua em 30 s, e a medição do portão (`tools/ci/duracao-do-e2e.ts`) não muda.
- **Borda, cada caminho com o seu prazo:** o `goto` soma o prazo da navegação e a tela soma o da tela. Trocar um pelo outro, ou passar 0, tem que dar vermelho.
- **Borda, falha que não é trava:** um erro de outra natureza, ou um `goto` com `timeout` próprio, não soma nada nem anota nada.
- **Permissão, isolamento e concorrência:** não se aplicam. A mudança é só no ajudante de teste e não toca dado de escola. O `testInfo` é de um caso só, e cada worker roda o seu.

Cobertos:
- **Navegação:** `e2e/guardas.spec.ts:167`, "o goto que não termina no prazo é refeito, termina, anota só o caminho e avisa a esteira". Ganhou `expect(testInfo.timeout).toBe(tetoAntes + PRAZO_ENCURTADO_MS)` (linha 192), e o `tetoAntes` é lido antes do `goto` (linha 170).
- **Tela:** `e2e/guardas.spec.ts:312`, "o Painel preso em Carregando… é recarregado, abre, anota e avisa a esteira". Ganhou `expect(testInfo.timeout).toBe(tetoAntes + PRAZO_DA_TELA_ENCURTADO_MS)` (linha 331).
- **Por que as asserções pegam a regra:** o guarda do `goto` usa 1500 ms e o da tela usa 1000 ms. O prazo padrão da tela (20000) também é diferente do da navegação no guarda do `goto`. Com isso, apagar o `testInfo.setTimeout` (`e2e/support/profiles.ts:216`), passar 0 ou trocar o argumento numa das duas chamadas (`profiles.ts:177` e `profiles.ts:234`) deixa pelo menos uma das asserções vermelha. Comparei isso com o `git diff`: o vermelho descrito no documento (31500 contra 30000, e 31000 contra 30000) é o motivo certo, e o cenário de fato chega à linha nova.
- **Falha que não é trava:** já estava coberta pelos irmãos que não mudaram (linhas 216, 228 e 339).
- **Medição do portão:** conferi `prazoContado` em `tools/ci/duracao-do-e2e.ts:452`. Ele limita o caso sem prazo declarado a 30 s, então o teto maior do caso que travou não afrouxa o limite. O que o documento diz sobre o portão confere.
- **Execução:** rodei os dois casos nos dois projetos (`npx playwright test e2e/guardas.spec.ts -g ...`) e os 4 passaram em 5,7 s.
- **Mutação:** a linha `**Sem mutação:**` cabe aqui. A correção não altera `apps/*/src` nem `packages/*/src`.
- **Resto da auditoria:** não há `.skip`, nem teste comentado, nem mock escondendo a regra. Não há IA envolvida. O prazo vem de uma rota que segura os scripts (1,5 s e 1 s), e não da folga da máquina.

Bloqueantes: nenhum.

Recomendações:
1. **Caso sem teto (`timeout` 0) ganha um teto.** Em `e2e/support/profiles.ts:216`, quando o caso roda sem teto (por exemplo `--debug`, `PWDEBUG`, ou `test.setTimeout(0)`), a soma `testInfo.setTimeout(0 + perdidoMs)` cria um teto de 15 s ou 20 s que antes não existia, e mata a depuração no meio. A correção é condicionar a soma: `if (testInfo.timeout > 0) testInfo.setTimeout(...)`.
2. **O guarda confere o número, não o efeito.** Faltou um caso que prove que o teste sobrevive ao teto de antes. Por exemplo: `test.setTimeout(3_000)`, uma trava de 1,5 s, e depois 2 s de trabalho. Esse caso só passa com a soma. Hoje a prova vale enquanto o Playwright honrar o `setTimeout` no meio do caso, o que ele faz.
3. **Duas travas no mesmo caso.** Não há caso com uma trava no `goto` e outra na tela que confira se as duas somas se acumulam. A leitura do código diz que sim.
4. **Texto do documento.** A seção "Teste que reproduz" cita os guardas só pelo título. Vale pôr também a linha (`guardas.spec.ts:167` e `:312`), para a validação achar os casos mais depressa.

Arquivos:
- e2e/support/profiles.ts
- e2e/guardas.spec.ts
- tasks/correcoes/2026-12-15-troca-de-escola-resposta-atrasada.md

## revisor-geral · 2ª rodada · APROVADO · 2026-12-15 17:38:52 · `tasks/correcoes/2026-12-15-troca-de-escola-resposta-atrasada.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. É uma correção só do ajudante de e2e e do teste que o guarda. Não mexe em produção nem em contrato.

Portão local: carimbo válido ("portão local válido para o código atual", com typecheck, lint, segredo, dependências, unidade e alvo)

Bloqueantes: nenhum

As três recomendações da rodada 1 entraram:
- **Caso sem teto:** o `if (testInfo.timeout > 0)` está em `e2e/support/profiles.ts:214`. Tem caso que o cobre em `e2e/guardas.spec.ts:201`, e o vermelho sem o `if` está descrito no documento ("Test timeout of 1500ms exceeded").
- **Contagem de casos:** o "mais de cem casos" saiu do comentário, e o documento continua com os 41.
- **Comentário da fixture:** traz só a regra e a referência ao documento da correção, sem a narrativa do incidente.

O `finally` que devolve o teto original (`tetoDoCaso`) se justifica pelo portão de duração, e o documento registra por quê.

Recomendações:
- **Sem teto, uma regressão trava a execução em vez de falhar** (`e2e/guardas.spec.ts:205`, `testInfo.setTimeout(0)`). O caso agora roda sem teto. Se a segunda tentativa de `gotoComNovaTentativa` passar a esperar para sempre, o caso fica pendurado até o limite global da execução, ou até o job da esteira cair. Antes ele falhava em 30 s, com a mensagem certa. Há duas saídas:
  - pôr a prova do `timeout` 0 num caso próprio e curto, com a rota liberada logo e um limite de segurança por fora (por exemplo, `Promise.race` com o `goto`);
  - ou conferir se o `playwright.config.ts` define `globalTimeout`.
- **Duas regras no mesmo caso.** Esse caso agora prova duas coisas: que a segunda tentativa não tem prazo próprio e que o caso sem teto continua sem teto. Separar em dois casos deixa claro qual regra caiu quando ele ficar vermelho.
- **Comentário de processo no teste** (`e2e/guardas.spec.ts:203-204`). A frase sobre o portão de duração cabe bem, mas o motivo de processo ("o primeiro portão da rodada 2 caiu por isso") ficou só no documento, e está certo que fique lá. Manter assim.

## test-engineer · 2ª rodada · APROVADO · 2026-12-15 17:39:21 · `tasks/correcoes/2026-12-15-troca-de-escola-resposta-atrasada.md`

VEREDITO: APROVADO

Cenários exigidos (rodada 2, sobre o diff desde a rodada aprovada):
- Caso sem teto (`timeout` 0, como em `--debug` ou `--timeout=0`): a trava não pode criar um teto que não havia.
- O caso sem teto termina com o teto de antes, para o portão de duração medir contra ele.
- Os dois guardas da rodada 1 continuam provando a soma: `guardas.spec.ts:167` (trava do `goto`) e `guardas.spec.ts:315` (trava da tela).
- O que a rodada 1 recomendou tem destino escrito no documento ou no `TODO.md`.

Cobertos:
- **Caso sem teto.** `e2e/guardas.spec.ts:201` zera o teto antes do `goto` e confere `expect(testInfo.timeout).toBe(0)` na linha 215. Se o `if` de `e2e/support/profiles.ts:214` sair, o caso fica vermelho de dois jeitos. O primeiro é o teto de 1,5 s que a trava passa a dar: a segunda navegação só é liberada aos 2,5 s. O segundo é a asserção da linha 215. Nos dois o motivo é o certo. Como a trava da tela usa o mesmo `registrar`, um caso só cobre as duas travas.
- **Teto de volta no fim.** O `finally` da linha 217 põe o teto de antes de volta. O caso dura uns 4 s, bem abaixo dos 30 s, então essa volta não derruba o caso por tempo.
- **O que o caso já provava continua provado.** A segunda tentativa não tem prazo próprio: um prazo de 1,5 s jogaria `TimeoutError`. E é uma tentativa só, pois `documentos()` precisa dar 2.
- **Os dois guardas da rodada 1** não mudaram e seguem com as asserções `tetoAntes + PRAZO_*`.
- **Rodei o bloco** `a primeira carga que trava…` com `npx playwright test e2e/guardas.spec.ts -g "primeira carga que trava"`: 8 de 8 passaram, nos projetos `chromebook` e `celular`, em 8,3 s.
- **Correções da rodada 1:**
  - a do teto zero foi aplicada, com caso próprio;
  - a das linhas dos guardas foi aplicada (`:167`, `:315`, `:201` no documento);
  - a das duas travas no mesmo caso está no `TODO.md`;
  - a de "conferir o número, não o efeito" foi recusada, e o motivo está escrito. Aceito a recusa, porque o guarda já fica vermelho sem a soma.
- Não há `.skip`, teste comentado nem IA nesta correção. Também não há operação concorrente: a regra 80 não se aplica.

Bloqueantes: nenhum.

Recomendações:
1. **Risco de travar a esteira.** Enquanto o teto está zerado, `e2e/guardas.spec.ts:201-215` não tem limite nenhum. A segunda tentativa é `ir(url, opcoes)` sem prazo (`e2e/support/profiles.ts:146`). Se uma regressão em `gotoComNovaTentativa` deixar a navegação presa, o caso fica parado até o `timeout-minutes` do job (45 min, `.github/workflows/ci.yml:133`/`:164`), em vez de cair em segundos. A regra é a mesma do guia: prazo se prova dentro do teste. Uma saída é envolver o `page.goto('/')` num `Promise.race` com um relógio local generoso (por exemplo 10 s) que falha com mensagem própria. Assim o caso continua sem teto do Playwright e não pode travar. Não reprovo por isso, porque o cenário de hoje não trava: a rota solta a segunda navegação aos 2,5 s.
2. **O mesmo caso prova duas regras.** O nome do caso `:201` fala só da segunda tentativa, e agora ele prova também "caso sem teto continua sem teto". Vale separar num caso próprio ou citar a segunda regra no nome. Fica para quando a linha do `TODO.md` das duas travas tocar o arquivo.

Arquivos auditados:
- e2e/guardas.spec.ts
- e2e/support/profiles.ts
- tasks/correcoes/2026-12-15-troca-de-escola-resposta-atrasada.md
- TODO.md
