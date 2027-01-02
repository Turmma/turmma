# Achados das revisões — `tasks/prd-specs-em-paralelo/7_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · REPROVADO · 2027-01-02 04:09:38 · `tasks/prd-specs-em-paralelo/7_task.md`

```
VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em §5.4 e RF10.13 (o `conferir` não manda validar de novo quando a develop renomeou o arquivo da spec). As cinco divergências declaradas no 7_task.md estão na techspec.md e no cenarios.md.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
```

**Bloqueantes**

1. `tools/processo/pouso.ts:193`, usado em `:311`: o `conferir` libera o pouso de código que o Validador não viu.
   - **O que está errado:** o `git diff --name-only` detecta renomeação por padrão e lista só o nome novo. O conjunto `dela` (`:310`) tem o nome antigo. Se a `develop` renomeia e altera um arquivo que a spec também mudou, o git junta os dois lados sem conflito, mas a interseção sai vazia.
   - **Prova:** rodei uma sonda com `andaresDoPouso`. A spec altera `apps/web/grande.ts` e é validada; depois a `develop` altera outra linha do mesmo arquivo.

     | O que a `develop` fez | Resposta do `conferir` |
     |---|---|
     | Só alterou | `RECUSADO: … (apps/web/grande.ts): valide de novo` |
     | Renomeou para `novo-nome.ts` e alterou | código 0, `spec/exemplo pode pousar` |

     No segundo caso, `novo-nome.ts` tem as mudanças dos dois lados. A spec X8 renomeia por onda, então o caso é real neste repositório.
   - **Correção exigida:**
     - Usar `--no-renames` no diff da linha 193. Na sonda, com a opção, o diff lista também `apps/web/grande.ts`, e a interseção passa a achá-lo.
     - Acrescentar um caso em `pouso.test.ts`, junto dos do RF10.13, em que a `develop` renomeia e altera um arquivo da spec. Ele deve exigir código 1 e o "valide de novo".
     - Declarar no `7_task.md` o bloco de mutação que tira o `--no-renames`.

**Recomendações**

- **Mesma causa em `pouso.ts:97`:** o `git show --name-only` também detecta renomeação. Código renomeado para `.md` contaria como só documento. Usar `--no-renames` ali também.
- **`tools/processo/estado.ts:181-188`:** a função nova entrou entre o comentário do `lerValidacao` e a função. O texto sobre ressalva aceita ficou solto acima do `rodadaQueVale`. Devolvê-lo ao `lerValidacao`.
- **`pouso.ts:80`:** o `git fetch` não tem prazo, e o `gh` tem 30 s. No `trazer` da spec ele roda com a trava do quadro na mão, então uma rede que não responde segura o encontro.
- **`pouso.ts:319` e `:341`:** `conferir` e `validar` ignoram a falha do `fetch` sem avisar, e o `trazer` avisa. O "pode pousar" pode sair sobre um `origin/develop` velho.
- **`pouso.ts:162`:** o carimbo sem GitHub é comparado com a data do commit, não com a hora em que ele chegou à branch. Um encontro por avanço simples (`linhas.ts:765`) pode trazer um commit de linha anterior ao carimbo, que nunca passou por aquele portão. Li isso no código, não reproduzi.
- **`pouso.ts:301-313`:** o `conferir` não acusa código da própria spec commitado depois do "Commit validado". A §5.4 não pede, e a `validar/SKILL.md` deixa isso com o Orquestrador. Um aviso evitaria depender da memória dele.

## infra-guardian · 1ª rodada · APROVADO · 2027-01-02 04:11:16 · `tasks/prd-specs-em-paralelo/7_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (ferramenta de processo local; nada em apps/, packages/, infra/, .github/ ou migration)
Rate limit: não se aplica
Fila e prioridade: não se aplica
Concorrência: protegida (a vez é lida e gravada sob `flock`; o `pegar` confere de novo com a vez na mão; C5, C6, C8 e C12 forçam a ordem). Ressalva de nome igual na recomendação 1
Índice e paginação: não se aplica
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: não se aplica
Bloqueantes: nenhum
```

Rodei `pouso.test.ts`, `pouso.int.test.ts` e `textos-do-pouso.test.ts`: 104 casos verdes em 13 s. Não refiz as mutações declaradas em `7_task.md`. Nenhum teste chama o GitHub nem provedor pago.

**Recomendações** (todas em `tools/processo/`):

1. **`pouso.ts:335`, vez comparada só pelo nome.** `spec/exemplo` e `correcao/exemplo` têm a mesma `dona`.
   - Na sonda, os dois `pegar` saíram com 0, e o segundo trocou o commit do primeiro.
   - O `soltar --pousou` da avulsa (linhas 409-410) também marcaria a spec como pousada e apagaria as reservas de decisão dela.
   - Não bloqueia porque a convenção data o slug (`correcao/<AAAA-MM-DD>-<slug>`). Nada no código exige essa data.
   - Correção: guardar o tipo ou a branch na vez, ou recusar slug sem data em `alvoDe`.

2. **`pouso.ts:319` e `:341`, falha do `git fetch` ignorada.** Em `conferir` e `validar`, se o `fetch` falha e o `gh` responde, o comando segue com o `origin/develop` antigo, sem aviso.
   - Na sonda, com o remoto inacessível, o `conferir` disse "pode pousar: a develop está no HEAD".
   - Se a `develop` andou, o push é recusado por não ser avanço simples, mas só depois de a `develop` local já ter recebido o pouso.
   - Correção: pôr no texto o mesmo aviso que o `trazer` já dá.

3. **`pouso.ts:80`, `fetch` sem prazo.** O `gh` tem 30 s, o `git fetch` não tem nenhum. No `trazer` ele roda com a trava do quadro na mão: uma rede que pendura segura os encontros da spec até a trava deles vencer (15 min). Dê um prazo também ao `fetch`.

4. **`pouso.ts:390` e `:351`, commit lido depois da conferência.** O `HEAD` gravado na vez é lido depois do `conferir`. Um commit feito no andar nesse intervalo fica gravado sem ter sido conferido. Leia o `HEAD` antes e recuse se ele mudou.

5. **`estado.ts:185-188`, comentário fora do lugar.** O bloco de documentação do `lerValidacao` ficou em cima de `rodadaQueVale`. Devolva-o à função dele.

## test-engineer · 1ª rodada · REPROVADO · 2027-01-02 04:14:56 · `tasks/prd-specs-em-paralelo/7_task.md`

VEREDITO: REPROVADO

O código atual está certo nos dois pontos abaixo. O que falta é o teste que os prove. Sondei as cláusulas numa cópia fora da árvore e não alterei nenhum arquivo do repositório. Depois da rodada, `tasks/prd-specs-em-paralelo/achados/` aparece alterada no `git status`, e não foi por mim.

**Cenários exigidos:** as 24 linhas da tabela da tarefa: RF6.24, RF9.17, RF10.1 a 10.5, RF10.7 a 10.16, RF11.5, C5, C6, C8, C12, Parte A e Parte E. Permissão aqui é "só a dona solta a vez". Isolamento entre escolas não se aplica, porque a tarefa não toca dado de escola.

**Cobertos:**
- Cada linha da tabela tem teste com o nome citado, e todos passam: 127 de unidade (três arquivos) e 20 de processo.
- As corridas C5, C6, C8 e C12 usam processos em paralelo, com a ordem forçada por trava ou arquivo-sinal.
- Não há `.skip`, teste comentado nem provedor pago. O `gh` falso substitui só o que está fora.
- O `--faltando` só lista o preparo de teste (14 linhas), como o documento diz.
- RF10.10 e RF10.7 têm teste, mas com os furos abaixo.

**Bloqueantes:**

1. **A "soma verde" não está provada quando o código da spec já estava verde antes do merge.**
   - **Onde:** `tools/processo/pouso.ts:97` (`--diff-merges=first-parent`) e `tools/processo/pouso.test.ts:429-446` (RF10.10).
   - **O que está errado:** tirei essa opção na cópia, e os 63 testes de `pouso.test.ts` e os 20 de `pouso.int.test.ts` continuaram verdes. Sem ela, o merge limpo da `develop` conta como "só documento", e vale o verde antigo do commit da spec. O `validar` então dá a vez com a esteira da soma ainda rodando, que é o que a tarefa existe para impedir. O teste não vê porque `recebeu()` nunca declara verde o commit da spec antes do merge.
   - **Por que o bloco não aparece:** a cláusula não tem mutação, e o `--faltando` não a acusa por não ser uma condição.
   - **Correção exigida:** em `recebeu()`, chamar `m.esteira(m.spec)` logo depois do commit de `apps/web/exemplo.ts` e antes do `naDevelop`. Acrescentar o bloco de mutação que tira `'--diff-merges=first-parent', `, citando o RF10.10. Com essa linha, o código atual passa e a mutação cai (`expected +0 to be 1`).

2. **A exigência de esteira verde na correção avulsa não tem teste.**
   - **Onde:** `tools/processo/pouso.ts:322` e `tools/processo/pouso.int.test.ts:157-159` (RF10.7).
   - **O que está errado:** a `techspec.md` §5.4 diz que, na avulsa, "o `conferir` exige verde sobre a soma". Na cópia, fiz a exigência valer só para a spec, e tudo continuou verde. Nenhum caso pede o pouso de uma avulsa sem a esteira verde. Como o `trazer` só avisa na avulsa, o `conferir` é a única barreira antes da `develop`.
   - **Correção exigida:** no RF10.7, entre o commit do conserto e o `m.esteira(andar)`, rodar `pegar` e exigir código 1 com o motivo `a esteira da correcao/um está`. Acrescentar o bloco que troca `somaSemVerde(raiz, alvo.branch, opcoes) ??` por uma versão só para `alvo.tipo === 'spec'`. Com isso, o código atual passa e a mutação cai.

**Recomendações:**
- **`pouso.ts:103`, `--first-parent` do `git log`:** também sobrevive à remoção. Pela leitura, o efeito é recusar à toa, e não liberar. Vale um caso: um merge só de documento por cima do código verde da spec, com código mais novo na `develop`.
- **`pouso.ts:81` e `pouso.ts:192`:** os filtros `existe` de `foraDaDevelop` e `!daDevelop(pai)` são provados pelos testes (a sonda derrubou 1 e 4 casos), mas não têm bloco. Acrescente-os.
- **`estado.ts:183-188`:** o comentário sobre as ressalvas aceitas, que era do `lerValidacao`, ficou acima de `rodadaQueVale`. Devolva-o à função dele.
- **"Em todos" da parte A** (registro ilegível, pasta de andar que sumiu, trava não obtida): os dois últimos são provados só em `maquina.test.ts`. Um caso de `pegar` com o `maquina.json` ilegível valeria a pena, porque `pouso.ts:373` o lê antes da trava e trata como vez livre, e a recusa só vem depois.
- **`pouso.test.ts:187`:** o caso do `gh` que não responde testa o `conferir`, mas está no `describe('trazer')`.

Sondas: `/tmp/claude-1000/s/123255550375/scratchpad/test-engineer-r1/sonda.mjs` e `/tmp/claude-1000/s/123255550375/scratchpad/test-engineer-r1/sonda2.mjs`.

## infra-guardian · 2ª rodada · APROVADO · 2027-01-02 04:41:57 · `tasks/prd-specs-em-paralelo/7_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (ferramenta de processo local; nada em apps/, packages/, infra/, .github/ ou migration)
Rate limit: não se aplica
Fila e prioridade: não se aplica
Concorrência: protegida (o diff não muda a leitura e a gravação da vez sob a trava, nem a segunda conferência do pegar)
Índice e paginação: não se aplica
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: não se aplica
Bloqueantes: nenhum
```

Auditei o diff desde a 1ª rodada, que não tinha correção exigida por mim. Rodei `pouso.test.ts`, `pouso.int.test.ts`, `estado.test.ts` e `textos-do-pouso.test.ts`: 152 casos verdes. Não refiz as mutações declaradas em `7_task.md`. Nenhum teste chama o GitHub nem provedor pago.

**Situação das recomendações da 1ª rodada**
- **Aviso de falha do `fetch`:** feito no `conferir` e no `validar`, mas não chega ao `pegar` quando ele dá certo (recomendação 1).
- **Comentário do `lerValidacao`:** feito.
- **Prazo do `fetch`, vez comparada só pelo nome e `HEAD` lido depois do `conferir`:** registrados no `TODO.md`, com dono e motivo. Aceito.

**Recomendações**

1. **`tools/processo/pouso.ts:408`: o `pegar` que dá certo descarta o aviso.**
   - **O que acontece:** o texto de sucesso é montado do zero, sem o que veio em `depois.texto`.
   - **Prova:** na sonda, com o remoto inacessível e o `gh` respondendo, o `conferir` avisou "não consegui buscar a develop do GitHub". O `pegar` respondeu só "A vez do pouso é de exemplo, no commit 6e9d823.", com código 0.
   - **Por que importa:** o `pegar` é o último comando antes do pouso, e é nele que o aviso mais serve.
   - **Por que não bloqueia:** a `techspec.md` §5.4 pede o aviso só no `conferir` e no `validar`. Se a `develop` do GitHub andou, o push é recusado por não ser avanço simples.
   - **Correção:** levar os avisos da segunda conferência para o texto de sucesso, com um caso em `pouso.test.ts`.

2. **`tools/processo/pouso.ts:415`: o `soltar --pousou` também ignora a falha do `fetch`.** Ele pode recusar com "faça o push antes" quando o problema é a rede. Isso vem da leitura do código, não reproduzi. Usar o mesmo aviso na recusa.

Sonda: `/tmp/claude-1000/s/123255550375/scratchpad/infra-guardian-r2/sonda.mjs`.

## revisor-geral · 2ª rodada · REPROVADO · 2027-01-02 04:42:43 · `tasks/prd-specs-em-paralelo/7_task.md`

```
VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em §5.4 e RF10.13 (a renomeação trazida antes da validação ainda escapa do "valide de novo"). As divergências declaradas no 7_task.md estão na techspec.md e no cenarios.md.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
```

**Correções da 1ª rodada:** as três foram feitas (o `--no-renames` em `pouso.ts:199`, o caso em `pouso.test.ts` e o bloco de mutação). A sonda da 1ª rodada agora recusa. Mas a correção que exigi cobre só a renomeação que chega **depois** da validação. O mesmo furo continua aberto na outra ordem, que não vi naquela rodada.

**Bloqueantes**

1. **`tools/processo/pouso.ts:316-317`: o `conferir` ainda libera o pouso de código que o Validador não viu, quando a renomeação da `develop` entrou antes da validação.**
   - **O que está errado:** `dela` sai do `git log --no-merges --name-only`, então guarda só o nome que o arquivo tinha no commit da spec. Se um `trazer` anterior renomeou o arquivo, o código da spec passa a viver no nome novo, que nunca entra em `dela`. Quando a `develop` altera esse arquivo depois da validação, o diff lista só o nome novo e a interseção sai vazia.
   - **Prova** (sonda com `andaresDoPouso`): a spec altera `apps/web/grande.ts`, a `develop` o renomeia para `novo.ts`, e a spec faz `trazer` e é validada. Depois a `develop` altera `novo.ts`, e a spec faz `trazer` de novo.

     | Ordem | Resposta do `conferir` |
     |---|---|
     | Renomeou e alterou depois da validação | código 1, "valide de novo" |
     | Renomeou antes da validação e alterou depois | código 0, `spec/exemplo pode pousar` |

     No segundo caso, o `novo.ts` do HEAD tem a linha da spec e a da `develop` juntas.
   - **Por que é real aqui:** o passo 8 manda trazer a `develop` mais de uma vez na vida da spec, e a X8 renomeia por onda.
   - **Correção exigida:**
     - Incluir em `dela` os nomes atuais dos arquivos da spec. Um jeito é somar os arquivos que diferem entre a `develop` e o HEAD, com `git diff --no-renames --name-only <ref> HEAD`. Com a `develop` local e a do GitHub diferentes, conte só o que difere das duas, para não incluir arquivo alheio. Mantenha o `git log` atual.
     - Acrescentar em `pouso.test.ts` o caso da segunda linha da tabela, exigindo código 1 e "valide de novo" com o nome novo. Acrescentar também o par negativo: mesma renomeação antes da validação, e depois só um arquivo alheio, com código 0.
     - Declarar no `7_task.md` o bloco de mutação que tira essa soma, e citar o caso na linha do RF10.13.
     - Ajustar a frase da `techspec.md` §5.4 ("o nome antigo conta"): contam o nome antigo e o atual.
   - **Testado numa cópia fora da árvore:** com essa soma, as duas ordens recusam, o par negativo passa, e 67 dos 68 casos de `pouso.test.ts` seguem verdes. O que cai é o da renomeação depois da validação, só pelo texto: a mensagem passa a listar os dois nomes (`apps/web/grande.ts, apps/web/renomeado.ts`). Ajuste a asserção para exigir `apps/web/grande.ts` na lista, senão a mutação do `--no-renames` de `:199` deixa de ser pega.

**Recomendações:** nenhuma nova. As da 1ª rodada foram aplicadas ou estão no `TODO.md` com motivo, dono e data.

Sonda: `/tmp/claude-1000/s/123255550375/scratchpad/revisor-geral-r2/sonda.ts`. Cópia com o conserto testado: `tools/processo/pouso.ts`.

## test-engineer · 2ª rodada · REPROVADO · 2027-01-02 04:44:46 · `tasks/prd-specs-em-paralelo/7_task.md`

VEREDITO: REPROVADO

As duas correções da 1ª rodada foram feitas e provam o que deviam. A primeira, porém, do jeito que eu mesmo a pedi, tirou a força de um caso vizinho: a isenção para merge só de documento ficou sem teste. O código de produção está certo; falta ajustar o teste e acrescentar um bloco de mutação.

**Cenários exigidos:** as 24 linhas da tabela da tarefa, as duas correções da 1ª rodada e o que o diff acrescentou (renomeação, aviso sem `fetch`, `--first-parent`, registro ilegível). Isolamento entre escolas não se aplica, porque a tarefa não toca dado de escola.

**Cobertos:**
- **Correção 1, feita:** sem o `--diff-merges=first-parent`, o RF10.10 cai com `expected +0 to be 1`.
- **Correção 2, feita:** com a exigência de verde só para a spec, o RF10.7 cai porque a avulsa recebe a vez.
- **Testes atuais:** 132 de unidade (três arquivos) e 20 de processo, todos verdes.
- **Cláusulas novas:** todas têm bloco de mutação. Reproduzi só as das duas correções; as outras eu li.
- **`--faltando`:** lista só as 14 linhas de preparo de teste, como o documento diz.
- **Proibições:** nenhum `.skip`, teste comentado ou provedor pago no que li.

**Bloqueantes:**

1. **A isenção "recebeu só documento, parte sem a esteira" não tem mais teste que a prove.**
   - **Onde:** `tools/processo/pouso.test.ts:473-481` e `:494-497`; a regra está em `tools/processo/pouso.ts:351`.
   - **O que está errado:**
     - A `techspec.md` §5.4 só exige a esteira no `validar` "se a spec recebeu **código** dela por merge".
     - Agora `recebeu()` declara verde o commit da spec. Com um merge só de documento, esse verde continua valendo, e o caso passa com ou sem a isenção.
     - Antes da correção não havia esse verde, e por isso o caso dependia da isenção.
   - **Prova:** na cópia, troquei `ehSoDocumento(trazidoDaDevelop(raiz)) ? null` por `trazidoDaDevelop(raiz).length === 0 ? null`. Os 68 testes de `pouso.test.ts` e os 20 de `pouso.int.test.ts` continuaram verdes. O bloco que já existe para essa linha exige a esteira sempre, e quem o derruba é o RF10.11, sem passar pelo merge de documento.
   - **Correção exigida:**
     - Dar a `recebeu()` um segundo parâmetro, `estado: 'verde' | 'rodando' = 'verde'`, e usar `m.esteira(m.spec, estado)`.
     - No caso "a spec que recebeu só documento parte sem a esteira", chamar `recebeu('docs/novo.md', 'rodando')`.
     - Acrescentar este bloco ao `7_task.md` e atualizar a contagem de blocos da seção:

     ```mutacao
     arquivo: tools/processo/pouso.ts
     teste: tools/processo/pouso.test.ts › a spec que recebeu só documento parte sem a esteira
     -const vermelho = ehSoDocumento(trazidoDaDevelop(raiz)) ? null : somaSemVerde(raiz, alvo.branch, opcoes)
     +const vermelho = trazidoDaDevelop(raiz).length === 0 ? null : somaSemVerde(raiz, alvo.branch, opcoes)
     ```

   - **Já conferido:** com essa mudança no teste, o código atual passa (68 e 20 verdes) e a mutação cai com `expected 1 to be +0`. O RF10.10 não muda, porque segue com o padrão `verde`.

**Recomendações:** nenhuma.

Não alterei nenhum arquivo do repositório. A sonda está em `/tmp/claude-1000/s/123255550375/scratchpad/test-engineer-r2/sonda.mjs`.

## infra-guardian · 3ª rodada · APROVADO · 2027-01-02 05:35:35 · `tasks/prd-specs-em-paralelo/7_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (ferramenta de processo local; nada em apps/, packages/, infra/ ou migration)
Rate limit: não se aplica
Fila e prioridade: não se aplica
Concorrência: protegida (o diff não muda a gravação da vez sob a trava nem a segunda conferência do pegar; C5, C6, C8 e C12 verdes)
Índice e paginação: não se aplica
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: não se aplica
Bloqueantes: nenhum
Recomendações: nenhuma nova
```

**O que auditei:** o diff desde a 2ª rodada, que não tinha correção exigida por mim. Em produção ele só acrescenta `arquivosDaSpec` e o uso dela em `semValidacaoQueValha` (`tools/processo/pouso.ts:306-329`). A função só lê o git local: não chama a rede, não grava no registro e não toma trava.

**Testes:** rodei `pouso.test.ts`, `pouso.int.test.ts`, `estado.test.ts` e `textos-do-pouso.test.ts`, com 160 casos verdes. Não refiz as mutações declaradas em `7_task.md`. Nos casos novos do diff, o `gh` é o falso, e nenhum chama provedor pago.

**Recomendações anteriores:** seguem abertas as duas da 2ª rodada, o aviso de falha do `fetch` perdido no `pegar` que dá certo e a falha do `fetch` ignorada no `soltar --pousou`. Ambas estão no `TODO.md` e no `7_task.md`, com dono e motivo. Aceito.

## revisor-geral · 3ª rodada · APROVADO · 2027-01-02 05:36:00 · `tasks/prd-specs-em-paralelo/7_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (a frase da §5.4 sobre renomeação descreve o que o código faz; as divergências da tabela do 7_task.md estão na techspec.md e no cenarios.md)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações: uma (abaixo)
```

**Correções exigidas na 2ª rodada, no texto do diagnóstico do Arquiteto: todas feitas**
- **Arquivos da spec:** `arquivosDaSpec` (`tools/processo/pouso.ts:307-313`) soma os nomes dos commits aos que diferem no HEAD. Só conta o que difere de todas as `develop` existentes. O `git log` ganhou `--no-renames`.
- **Testes:** estão lá o caso da renomeação antes da validação, o par negativo com as duas `develop` divergentes e o da resolução à mão. O caso antigo agora exige os dois nomes.
- **`7_task.md`:** os casos estão citados no RF10.13. Os 16 blocos de mutação novos foram declarados, e a contagem de 160 confere. O `--faltando` lista só as 14 linhas de preparo de teste que o documento explica.
- **`techspec.md` §5.4:** a frase diz que contam os dois nomes.

**O que rodei**

Repeti a sonda da 2ª rodada, sem mudança, contra o código atual:

| Ordem | Antes | Agora |
|---|---|---|
| Renomeou e alterou depois da validação | código 1 | código 1, com os dois nomes |
| Renomeou antes da validação e alterou depois | código 0 | código 1, "valide de novo", com o nome novo |
| Renomeou antes; depois, só arquivo alheio | não testado | código 0 |

- **Unidade:** `pouso.test.ts`, `textos-do-pouso.test.ts` e `estado.test.ts`, 140 casos verdes.
- **Processo:** `pouso.int.test.ts`, 20 casos verdes.
- **Mutações:** não as refiz.

**Recomendação**
- **`tasks/prd-specs-em-paralelo/cenarios.md:150` (RF10.13):** a linha não cita a renomeação, que causou duas reprovações. Vale acrescentar "pelo nome de então e pelo de agora" e a mutação "contar só os nomes dos commits". Não bloqueia, porque o texto atual não contradiz o código e a regra está na `techspec.md` §5.4.
