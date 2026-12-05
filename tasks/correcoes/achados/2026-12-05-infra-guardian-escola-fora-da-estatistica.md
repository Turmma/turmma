# Achados das revisões — `tasks/correcoes/2026-12-05-infra-guardian-escola-fora-da-estatistica.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 18:12:19 · `tasks/correcoes/2026-12-05-infra-guardian-escola-fora-da-estatistica.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok (não se aplica: a correção muda só o texto do revisor, a gravação dele e um comentário de teste)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida (não se aplica)
Índice e paginação: ok. O item 7 agora pede a medida com a escola fora da estatística. A frase em `.claude/agents/infra-guardian.md` é a mesma do `TODO.md`, palavra por palavra.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica)
Bloqueantes: nenhum. `tools/processo/harness/revisores.test.ts` passa (67 de 67). A gravação `__fixtures__/revisores-antes/infra-guardian.verificar.md` é igual à seção "O que verificar" do agente. A frase removida, testada como mutação declarada, derruba o caso RF21. A exceção ficou registrada no comentário do topo do teste, do mesmo jeito que a da 4.0.
Recomendações:
- Em `.claude/agents/infra-guardian.md:33`, a linha "medida com a escola fora da estatística, ou é escrita em leituras de" é curta e a quebra não segue a largura das outras linhas. O texto está certo; o problema é só de aparência. Se for ajustar, a gravação precisa ser regravada junto, e a exceção já registrada cobre isso.
- Em `tools/processo/harness/revisores.test.ts:7`, a linha do comentário ficou bem mais longa que as outras. Dá para quebrá-la em duas ou três para manter a leitura do cabeçalho.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 18:12:20 · `tasks/correcoes/2026-12-05-infra-guardian-escola-fora-da-estatistica.md`

VEREDITO: APROVADO

A correção mexe só no texto do processo. Ela acrescenta uma frase sobre medir o desempenho de consultas com junção, sem tocar em banco, endpoint, log, armazenamento de arquivos, IA nem seed. Nenhum dado de pessoa passa pelas mudanças.

Campos pessoais tocados: nenhum
Fora da tabela de dados do docs/lgpd.md: nada
Autorização por objeto: não se aplica, nenhuma rota nova ou alterada
Logs: limpos, nenhum log acrescentado
Auditoria: não se aplica, nenhuma ação que a regra 20 item 10 exige
Envio externo: nenhum
Seed/fixture: sintético. A fixture alterada (`tools/processo/harness/__fixtures__/revisores-antes/infra-guardian.verificar.md`) é uma cópia do texto do revisor e não contém dado de pessoa.
Bloqueantes: nenhum
Recomendações:
- `.claude/agents/infra-guardian.md`, item 7: a frase nova pede uma medida "com a escola fora da estatística". Pela regra 20 item 17, essa medida precisa ser feita com uma escola sintética, criada só para o teste, nunca com cópia do banco de produção. Uma vírgula a mais, como "medida em escola sintética recém-criada, fora da estatística", deixaria isso explícito. Para isso valer, a mesma frase precisa entrar também na fixture de antes e na exceção registrada no comentário do topo de `revisores.test.ts`. Como acréscimo esse texto não bloqueia, porque o item 17 já vale para qualquer revisor.

Pergunta de fechamento: a correção não muda o que o sistema guarda sobre um aluno nem para onde isso é enviado. A resposta à secretaria de educação continua a mesma de antes.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 18:12:20 · `tasks/correcoes/2026-12-05-infra-guardian-escola-fora-da-estatistica.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção de processo, sem `techspec.md` citada. O texto acrescentado é, palavra por palavra, a frase do item M1 em `TODO.md`. A gravação e o comentário do topo do teste mudaram como o item pede, do mesmo jeito que a exceção da 4.0 de nomes-de-mercado.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

O que conferi:
- O texto novo do item 7 de `.claude/agents/infra-guardian.md` é igual ao de `tools/processo/harness/__fixtures__/revisores-antes/infra-guardian.verificar.md`, e a gravação não mudou em mais nada.
- Procurei outras cópias da frase do item 7 no repositório e não há. Nenhuma ficou para trás.
- O M2 (`AtencaoRepository.acertos`) continua aberto. A correção não avançou sobre ele.
- O bloco de mutação no documento da tarefa tira justamente a frase "Medida só com `analyze` não prova esse caso.", e a conferência RF21 pega essa remoção.

Recomendações:
- A quebra de linha do trecho novo ficou irregular, com uma linha curta ("medida com a escola fora da estatística, ou é escrita em leituras de"). É só estética. Se mudar, o agente e a gravação têm de mudar juntos, ou o RF21 falha.
- O comentário do topo de `tools/processo/harness/revisores.test.ts` (linha 7) virou uma linha muito longa com duas exceções. Uma lista curta das regravações permitidas (data, origem, o que mudou) seria mais fácil de ler e aguentaria a próxima exceção.

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 18:12:32 · `tasks/correcoes/2026-12-05-infra-guardian-escola-fora-da-estatistica.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Caminho feliz:** o item 7 da lista "O que verificar" do `infra-guardian` traz a frase nova, igual à da gravação.
- **Frase tirada do agente:** se a frase sair do agente, o teste fica vermelho, e pelo motivo certo, a lista diferente da gravada.
- **Gravação regravada:** a nova versão só pode mudar o item 7, sem nada a mais.
- **Texto da frase:** o que entrou no agente é o mesmo do item M1 do `TODO.md`, palavra por palavra.
- **Fora do caso:** isolamento entre escolas, concorrência e IA não se aplicam. A correção muda o texto de um revisor, não código, banco nem dado de pessoa.

Cobertos:
- **Caminho feliz:** `tools/processo/harness/revisores.test.ts:419`, "os de hoje são os de antes, e a conferência compara oito textos". Rodei e passaram 67 de 67. A conferência compara a lista do agente com a gravação, texto contra texto (`revisores.test.ts:201`).
- **Frase tirada do agente:** o bloco de mutação do documento tira "Medida só com `analyze` não prova esse caso." do agente. Com isso a lista deixa de bater com a gravação e o caso da linha 419 cai em `expect(falhas).toEqual([])`, que é a cláusula em questão. A seção "Mutações" confere com o `git diff`: a mudança de código conta 0 linhas e há um bloco para a única cláusula nova.
- **Gravação regravada:** pelo diff de `tools/processo/harness/__fixtures__/revisores-antes/infra-guardian.verificar.md`, só o item 7 mudou, com as mesmas linhas do agente. A exceção ficou registrada no comentário do topo de `revisores.test.ts`, como a da 4.0 de `nomes-de-mercado`.
- **Texto da frase:** conferi o que entrou em `.claude/agents/infra-guardian.md` contra o item M1 do `TODO.md`, e é igual.
- **Gravação encurtada ou item a mais:** os casos de `revisores.test.ts:425` e `:434` continuam cobrindo isso.
- Não há `.skip`, teste comentado nem mock.

Bloqueantes: nenhum.

Recomendações:
- O vigia é a comparação com a gravação. Se alguém regravar a gravação e o agente juntos, a frase pode sair sem que nada fique vermelho. Isso já valia antes, mas cada exceção a "nunca regravada" deixa o risco maior. Uma asserção curta de que a lista do `infra-guardian` contém "fora da estatística" e "`analyze`" prenderia o M1 sem depender da gravação.
- Em `.claude/agents/infra-guardian.md`, linhas 31 a 35, a quebra das linhas ficou irregular: "ou é escrita em leituras de" termina curta. Isso é só aparência, e a gravação precisa repetir a mesma quebra.

Arquivos:
- .claude/agents/infra-guardian.md
- tools/processo/harness/revisores.test.ts
- tools/processo/harness/__fixtures__/revisores-antes/infra-guardian.verificar.md
- tasks/correcoes/2026-12-05-infra-guardian-escola-fora-da-estatistica.md

## revisor-geral · 2ª rodada · APROVADO · 2026-12-05 18:24:18 · `tasks/correcoes/2026-12-05-infra-guardian-escola-fora-da-estatistica.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção de processo e não cita `techspec.md`. O diff desta rodada só refaz a quebra de linha do item 7, igual no agente e na gravação. Ele também transforma as exceções do comentário do topo numa lista e acrescenta um caso que lê só o agente. Esse caso era a recomendação do `test-engineer` na 1ª rodada, e o documento da correção registra o caso em "Teste que prova" e em "Correção".
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

O que conferi nesta rodada:
- O item 7 em `.claude/agents/infra-guardian.md` e em `tools/processo/harness/__fixtures__/revisores-antes/infra-guardian.verificar.md` tem o mesmo texto e a mesma quebra de linha. Só a largura mudou. Isso atende as recomendações de quebra irregular da 1ª rodada (infra, revisor-geral e test-engineer).
- O caso novo em `tools/processo/harness/revisores.test.ts:431` lê só o agente e normaliza os espaços. Assim ele cai também quando o agente e a gravação perdem a frase juntos. Os dois blocos de mutação novos cortam uma frase cada um, e cada corte atinge um `toContain` diferente.
- Nos blocos de mutação, o campo `teste:` traz o nome do caso sem o sufixo "(M1 da retro da F6e)". `mutacoes.ts` filtra pelo nome do caso, e esse trecho está contido no nome completo, então o caso é encontrado. O carimbo com "alvo" é válido para a árvore atual.
- O comentário do topo agora traz uma lista com as duas regravações, e cada uma diz exatamente o que mudou. Isso atende a recomendação da 1ª rodada.

Recomendações:
- `tools/processo/harness/revisores.test.ts:7`: a linha do comentário continua bem mais longa que as outras, porque junta o fim de (2) com o começo de (3). Basta quebrar em "abaixo." para manter a largura do cabeçalho.
- Nos dois blocos novos de "Mutações", o campo `teste:` pode trazer o nome completo do caso, com "(M1 da retro da F6e)". Assim o bloco aponta sem ambiguidade para o caso, se um dia aparecer outro com nome parecido.

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 18:24:36 · `tasks/correcoes/2026-12-05-infra-guardian-escola-fora-da-estatistica.md`

VEREDITO: APROVADO

Cenários exigidos:
- Caminho feliz: o item 7 da lista "O que verificar" do `infra-guardian` traz a frase do M1, igual à gravação.
- Frase tirada só do agente: a comparação RF21 cai.
- Frase tirada do agente e da gravação ao mesmo tempo: na 1ª rodada nenhum teste cobria esse caso, e era a minha recomendação.
- Gravação regravada só no item 7, com a exceção registrada no comentário do topo.
- Isolamento, permissão, concorrência e IA: não se aplicam. A mudança é só no texto de um revisor, sem código, banco ou dado de pessoa.

Cobertos:
- Frase tirada só do agente: o caso "os de hoje são os de antes, e a conferência compara oito textos" e o 1º bloco de mutação, que caem em `expect(falhas).toEqual([])`.
- Frase tirada do agente e da gravação juntos: o caso novo "a lista do infra-guardian pede a medida com a escola fora da estatística (M1 da retro da F6e)", em `tools/processo/harness/revisores.test.ts:431`. Ele lê só o agente, por `agente(hoje, 'infra-guardian')`, e junta os espaços antes de comparar, então uma nova quebra de linha não o derruba. Tem duas asserções, uma para cada metade da frase.
- Os blocos de mutação 2 e 3 do documento derrubam cada um a sua asserção. O `falha:` de cada bloco cita um trecho que existe no arquivo de teste. O `teste:` usa um pedaço do nome do caso, que `tools/processo/mutacoes.ts` aceita (`-t`).
- Seção "Mutações" contra o diff: são 0 linhas de produção e 3 blocos. O caso novo é teste, não cláusula de produção, e por isso não precisava de bloco próprio. Ainda assim tem dois.
- Gravação: o diff dela é o mesmo do agente, só uma nova quebra de linha no item 7. A frase "nunca regravada" saiu do comentário do topo. No lugar entrou uma lista das regravações, cada uma com a sua origem.
- Rodei `npx vitest run tools/processo/harness/revisores.test.ts`: 68 de 68 passam. Eram 67, e o novo é o 68º.
- Não há `.skip`, teste comentado nem mock.

Bloqueantes: nenhum.

Recomendações:
- O caso novo prova que a frase está no item 7 da lista, mas não que ela está dentro do item 7. Se a frase fosse movida para o item 8, ele continuaria verde. Só a comparação com a gravação pegaria isso, e só enquanto a gravação não mudar junto. O risco é baixo e não bloqueia.

Arquivos:
- tools/processo/harness/revisores.test.ts
- .claude/agents/infra-guardian.md
- tools/processo/harness/__fixtures__/revisores-antes/infra-guardian.verificar.md
- tasks/correcoes/2026-12-05-infra-guardian-escola-fora-da-estatistica.md
