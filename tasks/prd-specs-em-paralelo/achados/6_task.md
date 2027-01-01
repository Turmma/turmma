# Achados das revisões — `tasks/prd-specs-em-paralelo/6_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2027-01-01 12:33:39 · `tasks/prd-specs-em-paralelo/6_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum criado ou alterado (sem mudança em apps/, packages/, docs/, .claude/ ou CLAUDE.md); todos com autor humano? não se aplica, não reauditei os caminhos que já existiam
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok, nenhum fluxo de saída de IA foi tocado
Supervisão do tutor: ok, não tocada
Autonomia declarada e visível: sim, inalterada; a tarefa não cria agente nem chama modelo
Bloqueantes: nenhum
Recomendações: duas, abaixo
```

**O que a tarefa afeta na regra 70.** Ela não muda o produto, mas muda como se juntam documentos que guardam a norma. O `docs/decisoes.md` traz a D55, a D47 e a D57, e o `docs/lgpd.md` traz o mapa de dados.

- **Junção automática:** só se resolve sozinho o trecho em que os dois lados apenas inseriram. A mesma linha alterada pelos dois, ou alterada por um e apagada pelo outro, vira conflito com a base à vista. Isso está provado em `juncao-de-documento.int.test.ts`, RF11.2.
- **Número de decisão ou dado repetido:** vira conflito com as duas linhas marcadas (RF11.3, RF11.4 e RF9.17).
- **Falha do driver:** deixa conflito, nunca um lado dado por resolvido (RF11.7).
- **`docs/regulacao.md` e as regras de `.claude/rules/`:** ficam fora do driver e seguem no merge comum do git.
- **Teto da base:** o hook só recusa e pede para encurtar, não corta texto. As regras 10, 20 e 70 continuam obrigatórias na base pelo `harness/base-fixa.test.ts`.

**O que rodei:** os três arquivos de teste novos e o `harness/base-fixa.test.ts`, com 82 testes passando. O `base-fixa.ts` no índice atual saiu 0, sem aviso. Não rodei `harness/instalacao.test.ts` nem `harness/guardioes.test.ts`; só li o diff deles.

Um comando meu foi barrado pelo hook do processo, porque incluía a leitura do `core.hooksPath`. Não insisti. Por isso não confirmei se o driver está gravado no `git config` deste checkout.

**Recomendações**

1. **Duas revisões da mesma decisão entram caladas.** O ponto é `tools/processo/git-hooks/juncao-de-documento.ts`, funções `resolverInsercoes` e `chaves`.
   - Se duas specs inserem, cada uma, um parágrafo "Revista em…" sob a mesma decisão (a D55, por exemplo), os dois entram sem conflito, mesmo que se contradigam. O parágrafo não tem chave que o driver confira. Concluí isso lendo o código, sem rodar uma sonda.
   - O RF11 aceita esse comportamento, por isso não bloqueia. Vale escrever o limite no cabeçalho do driver e mostrar esse caso a quem revisa o merge, talvez na impressão do mapa da tarefa 7.0.
2. **A mensagem do teto pode sugerir encurtar uma proibição.** Em `tools/processo/base-fixa.ts`, `julgarBaseFixa` diz "Encurte o CLAUDE.md ou uma regra". Seria bom lembrar, ali ou no comentário, que os itens das regras 10, 20 e 70 não saem do texto. O texto atual é o da parte D do `cenarios.md`, então a mudança começa por lá.

## privacy-guardian · 1ª rodada · REPROVADO · 2027-01-01 12:34:06 · `tasks/prd-specs-em-paralelo/6_task.md`

```
VEREDITO: REPROVADO
Campos pessoais tocados: nenhum. A tarefa mexe na junção do documento que contém o mapa de dados.
Fora da tabela de dados do docs/lgpd.md: nenhum
Autorização por objeto: ok (não há rota nem consulta)
Logs: limpos (o hook imprime só contagem de bytes; o driver, só o texto do erro)
Auditoria: presente (não se aplica: nenhuma ação auditável nova)
Envio externo: nenhum
Seed/fixture: sintético (trechos só com o tipo do dado; e-mail em exemplo.invalid)
Bloqueantes: 1, abaixo
Recomendações: 1, abaixo
```

## Bloqueante

**O mesmo dado entra duas vezes no mapa, sem conflito, quando quem chega traz a linha e mais um texto depois dela.**

**Onde:** `tools/processo/git-hooks/juncao-de-documento.ts:57-58`, com a conferência de chave na linha 84.

**O que está errado:** `resolverInsercoes` junta `deLa` e `daqui` sem olhar a estrutura do trecho.
- Se os dois inserem no fim da tabela e o lado que chega traz uma linha mais um parágrafo ou uma seção, a linha de cá cai depois desse texto, fora da tabela.
- Ali `tabela === null`, e a linha é lida como cabeçalho de uma tabela nova, com chave `null`. A repetição não é contada, e o driver sai com 0.

**Como reproduzi:** merge de git real, com o `docs/lgpd.md` desta árvore e inserção no fim do mapa (depois da linha 133). O merge saiu com 0 e nenhuma marca de conflito:

```
| Turno preferido | aluno | de la | idem | idem |

Paragrafo novo sobre o turno.
| Turno preferido | aluno | daqui | idem | idem |
```

Com dados diferentes dos dois lados, a linha de cá (`| Sala | ...`) também sai da tabela, calada. O dado pessoal novo fica sem titular, finalidade e retenção legíveis no mapa.

**O que viola:**
- O §6 do `prd.md`: "a junção nunca apaga nem duplica linha do mapa de dados sem ninguém ver".
- O RF11.3, que exige conflito para o mesmo dado inserido no mesmo ponto.
- O próprio cabeçalho do driver, que promete impedir isso.

O fim do mapa, seguido de parágrafo, é o ponto natural de inserção de duas specs. Os 47 testes de processo passam porque nenhum insere linha e texto no mesmo trecho.

**Correção exigida:**
1. O driver não pode dar por resolvida uma junção que tire uma linha de tabela da tabela em que o lado dela a pôs. Uma saída é manter o conflito quando o trecho de inserção tem linha de tabela num lado e, em algum dos lados, também linha que não é de tabela. Outra é conferir, no resultado, que cada linha inserida continua sob o mesmo título e cabeçalho.
2. Testes em `juncao-de-documento.int.test.ts`, com o bloco de mutação de cada um:
   - o mesmo dado, com um parágrafo ou seção depois dele num dos lados;
   - dados diferentes, na mesma situação;
   - as duas ordens, com o texto extra em quem chega e no lado de cá.

## Recomendação

- **Chave já repetida num dos lados:** ela deixa de ser conferida (`repetidas`, `dosLados.every(... <= 1)`), e uma nova cópia passa calada. É o que a `techspec.md` §5.3 define, e hoje nenhuma chave do mapa se repete, então não há efeito atual. Comparar a contagem do resultado com a maior dos dois lados cobriria o caso.

## Conferido e correto

- O driver que falha, ou que não carrega, deixa conflito em vez de dar um lado por resolvido.
- A linha alterada pelos dois lados fica em conflito, com a base visível.
- `git-hooks/` continua pedindo o `privacy-guardian`.

**Pergunta de fechamento:** a tarefa não muda o que o sistema guarda nem para onde envia. O risco está no documento que sustenta essa resposta, e é o do bloqueante.

As sondas estão em `/tmp/claude-1000/s/383569990896/scratchpad/privacy-guardian-r1/` (`sonda.py` e `real.py`). Não editei nenhum arquivo do repositório.

## revisor-geral · 1ª rodada · REPROVADO · 2027-01-01 12:34:23 · `tasks/prd-specs-em-paralelo/6_task.md`

VEREDITO: **REPROVADO**

**Escopo:** respeitado. `_journal.json`, impressão do mapa e `registrar-decisao` ficaram de fora, como o documento manda.

**Aderência à Tech Spec:** divergência em §5.3, na conferência do "documento inteiro" (bloqueante abaixo). A premissa de drivers da §12 foi provada e atualizada.

**Portão local:** carimbo válido ("portão local válido para o código atual", código 0).

## Bloqueantes

**1. `tools/processo/git-hooks/juncao-de-documento.ts:154` (função `repetidas`): a conferência de repetição ignora o lado que chega dentro de um conflito.**

A leitura do resultado usa só `trecho.daqui`. Uma chave que está apenas em `trecho.deLa` nunca é contada. Se a mesma chave entrou em outro ponto do documento pelo lado daqui, essa cópia fica sem marca.

Reproduzi com o `docs/lgpd.md` do HEAD, chamando o driver direto:
- O lado daqui altera a linha "Turma, série, disciplina" e insere `| Turno de estudo | … grade longe |` dez linhas abaixo.
- O lado que chega insere `| Turno de estudo | … grade junto |` logo depois da linha alterada.

| Direção do merge | Cópia distante |
|---|---|
| chave do conflito no lado daqui | marcada como "repetida neste documento depois do merge" |
| chave do conflito no lado que chega | **sem marca nenhuma** |

- **Por que bloqueia:**
  - O arquivo sai em conflito, mas só no trecho da linha alterada. Quem o resolve mantendo as duas linhas, que é a resolução natural, grava o mesmo dado duas vezes no mapa da LGPD, sem aviso.
  - É o que o `prd.md` §6 proíbe ("nunca apaga nem duplica linha do mapa de dados sem ninguém ver").
  - A §5.3 e o RF11.3 pedem as duas marcadas.
  - O caso de teste "a linha que ficou no conflito também conta" cobre só a direção que funciona.
  - O comentário da função justifica a leitura por um lado só com a linha que os dois alteraram. Ele não diz que o outro lado fica sem conferência.
- **Correção exigida:**
  - Contar também as chaves do lado `deLa` dos conflitos, sem contar em dobro a linha que os dois alteraram. Uma saída é ler o resultado duas vezes, uma com cada lado do conflito, e unir as posições repetidas.
  - Acrescentar o caso espelhado ao `juncao-de-documento.int.test.ts`, com a mutação que volta a ler só `daqui`.
  - Corrigir o comentário da função.

## Recomendações

- **Linha idêntica sem chave é duplicada em silêncio.** Se os dois lados inserem no mesmo ponto um bloco que começa com a mesma linha de texto, ela sai duas vezes, com código 0. Exemplo: "Comum sem chave." seguida de "Daqui." num lado e de "De la." no outro. Tirar o prefixo e o sufixo comuns do trecho resolve. Se não for feito, declare nos limites do cabeçalho.
- **Campo dentro de cerco de código não tem chave.** O `docs/modelo-de-dados.md` tem 20 blocos cercados, onde ficam as entidades. Se as duas specs inserem a mesma entidade com textos diferentes, as duas entram sem conflito. Segue a §5.3, mas o cabeçalho só diz que "o cerco de código é o de três crases ou tis". Vale dizer a consequência.

## infra-guardian · 1ª rodada · APROVADO · 2027-01-01 12:34:32 · `tasks/prd-specs-em-paralelo/6_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (só git hooks, driver de merge, `prepare` e testes; a imagem de produção usa `npm ci --ignore-scripts` e não roda o `prepare`)
Rate limit: ok (não se aplica)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida (cada execução usa só os temporários que o git lhe dá; não há estado compartilhado)
Índice e paginação: ok (sem query)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica)
Bloqueantes: nenhum

Recomendações:
1. **Documento em CRLF: conflito dado por resolvido.** `tools/processo/git-hooks/juncao-de-documento.ts:53-65`.
   - **O que acontece:** com base e os dois lados em CRLF, o `git merge-file` escreve os marcadores com `\r`, e a comparação exata não os reconhece. Na sonda, a mesma linha alterada pelos dois saiu com código 0 e os marcadores de 32 caracteres no texto. O git fecharia o merge assim, contra o RF11.2.
   - **Por que não bloqueia:** hoje não é alcançável. Os cinco documentos têm zero `\r`, e com a base em LF o driver acusou conflito (saída 1).
   - **Correção sugerida:** aceitar o `\r` final ao comparar o marcador, ou lançar erro quando o `merge-file` sai diferente de 0 e nenhum conflito foi lido. Incluir o caso de teste.
2. **Texto comum duplicado sem aviso.** Mesmo arquivo, linhas 69-70. Se os dois inserem no mesmo ponto trechos com um parágrafo igual e uma linha diferente, o parágrafo entra duas vezes, com saída 0. Linha de tabela, título e `D<n>` são conferidos; prosa não. Declarar nos "Limites" do cabeçalho.

Verificação:
- Os 196 testes dos seis arquivos da tarefa passaram.
- `base-fixa.ts` saiu 0 no índice atual.
- `ci:conferir-entregas` saiu sem recusa nos 23 commits, mas **não confirmei** que o driver esteja configurado neste checkout.
- Não refiz os merges antigos do histórico com o driver ligado, porque o hook do processo barrou o comando e não o contornei. Pela leitura de `tools/ci/conferir-entregas.ts`, isso não deve reprovar o CI: o driver só atinge os cinco documentos, e a conferência cobra código.
- A sonda do CRLF chamou o driver direto, sem um `git merge` completo, pois o hook também barrou os commits de sonda.

## test-engineer · 1ª rodada · REPROVADO · 2027-01-01 12:34:50 · `tasks/prd-specs-em-paralelo/6_task.md`

```
VEREDITO: REPROVADO
```

**Cenários exigidos:** RF9.17 (só a parte do merge), RF11.1 a 11.4, 11.6 a 11.9, RF12.1 a 12.5, RF12.7 e o texto da Parte D.

**Cobertos:** todas as linhas da tabela têm teste citado pelo nome, e o RF12.7 tem o número na subtarefa 6.5.
- Rodei os seis arquivos de teste: 196 de 196 verdes.
- Não há `.skip` nem mock que esconda regra. O node falso só prova a chamada, e os merges e commits são de git real.
- `--faltando` confere com o documento: 2 linhas, as duas com motivo aceitável.
- Isolamento entre escolas, permissão, concorrência e provedor de IA não se aplicam: não há query, rota nem estado compartilhado.

**Bloqueantes:**

1. **`tools/processo/git-hooks/juncao-de-documento.ts:44`: o `lado = 'daqui'` que reabre cada conflito não tem teste nem bloco de mutação.**
   - **Prova:** numa cópia fora da árvore, tirei a linha e o `juncao-de-documento.int.test.ts` continuou verde, 35 de 35.
   - **Por que passa:** nenhum caso tem dois trechos do `merge-file` no mesmo documento.
   - **Efeito:** sem a linha, a partir do segundo trecho o texto daqui cai no lado "de lá". Na sonda, o conflito saiu com `<<<<<<< daqui` vazio e `g1` e `g2` juntos embaixo do `=======`. Quem aceitasse um dos lados decidiria errado. Duas mudanças no mesmo documento é o caso comum entre duas specs.
   - **Correção exigida:** um caso com dois trechos no mesmo documento (inserção dos dois, depois a mesma linha alterada pelos dois). Ele confere por inteiro o que fica em cada lado do segundo. Junto, o bloco de mutação que tira essa linha.

2. **`tools/processo/git-hooks/juncao-de-documento.ts:113` e `juncao-de-documento.int.test.ts:242`: o dado repetido só é marcado quando a cópia em conflito está do lado daqui.**
   - **Regra:** a §5.3 e o RF11.3 pedem conflito "com as duas marcadas". A leitura usa só `trecho.daqui`, e o teste cobre só essa direção.
   - **Prova:** na sonda inversa, o lado que chega troca `Nota` por `Turno`, o daqui altera `Nota` e insere outro `Turno` longe. O merge sai em conflito, mas o `Turno` distante fica sem marca.
   - **Efeito:** quem resolver aceitando a linha de lá grava o mesmo dado duas vezes no mapa de `docs/lgpd.md`, sem aviso. É o que o cabeçalho do driver diz impedir (regra 20).
   - **Correção exigida:** conferir a repetição também com o lado `deLa` dos conflitos, sem contar duas vezes a linha que os dois alteraram. Acrescentar o teste na direção inversa, com a sua mutação.

**Recomendações:**
- `juncao-de-documento.ts:26`: trocar `TAMANHO_INTERNO` de 32 para 7 também deixa os 35 testes verdes. Um documento com uma linha `=======` dentro de um conflito provaria o motivo do comentário.
- `juncao-de-documento.ts:163`: o `readFileSync(deLa)` do caminho de falha não tem bloco, só o de `daqui`. O `toBe` exato do teste já o pega; falta declarar a mutação.
- `docs/modelo-de-dados.md`: as entidades ficam dentro de cerco de código, que a conferência de chave ignora. A mesma entidade inserida pelas duas specs, com texto diferente, entra duas vezes sem conflito. O desenho só fala de tabela, título e `D<n>`, então vale escrever esse efeito nos "Limites" do cabeçalho.
- Inserções no mesmo ponto com uma linha comum fora de tabela repetem essa linha sem aviso. Na sonda, `igual/x` e `igual/y` viraram `igual/y/igual/x`. Vale entrar nos "Limites" também.
- O critério do RF11 no `prd.md` pede "os dois casos em cada documento", e o RF11.2 só roda em `docs/lgpd.md`. O driver é o mesmo e os atributos são testados, mas um `it.each` nos cinco fecharia o critério ao pé da letra.

**Arquivos relevantes:**
- `tools/processo/git-hooks/juncao-de-documento.ts`
- `tools/processo/juncao-de-documento.int.test.ts`
- `tasks/prd-specs-em-paralelo/6_task.md`

Não alterei nenhum arquivo da árvore. As sondas estão em `/tmp/claude-1000/s/383569990896/scratchpad/test-engineer-r1/`.

## tenancy-guardian · 2ª rodada · APROVADO · 2027-01-01 13:12:48 · `tasks/prd-specs-em-paralelo/6_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma. A tarefa não cria nem altera schema ou migration, e `apps/` e `packages/` não têm alteração.

Queries verificadas: nenhuma. `tools/processo/base-fixa.ts` e os arquivos de `tools/processo/git-hooks/` não acessam banco, rota nem dado de escola. O diff da 1ª para a 2ª rodada só muda o driver de junção de documentos, os testes dele, um comentário e papéis da spec.

Teste de isolamento: ausente, e não se aplica. Não há módulo de domínio, repository, query nem endpoint novo.

Correções exigidas na rodada anterior: nenhuma a conferir.

Bloqueantes: nenhum

Recomendações:
- Fora do escopo de tenancy: em `tasks/prd-specs-em-paralelo/6_task.md`, seção "Mutações", o bloco "já se repetia num dos lados" que troca `every` por `some` ficou com `dosLados.some((lado) => (dele.get(chave) ?? 0) <= 1)`. O `dele` não existe ali, então a mutação quebra por `ReferenceError` e não prova a troca. Use `dosLados.some((dele) => ...)`. Achei isso lendo o diff; não rodei a mutação.

## conformidade-reviewer · 2ª rodada · APROVADO · 2027-01-01 13:13:16 · `tasks/prd-specs-em-paralelo/6_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum no diff. A tarefa só tem ferramenta de processo (driver de merge, medida da base fixa, hooks, testes e papéis da spec). Todos com autor humano? sim, nada mudou.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. Nenhum fluxo de saída de IA foi tocado.
Supervisão do tutor: ok, sem mudança
Autonomia declarada e visível: sim, sem mudança

Bloqueantes: nenhum

Conferência da rodada 2:
- **Correções exigidas na 1ª rodada:** nenhuma. As duas partes da minha recomendação foram atendidas:
  - O limite das duas "Revista em" contraditórias está declarado no cabeçalho de `tools/processo/git-hooks/juncao-de-documento.ts`.
  - A pendência de mostrar esses trechos a quem revisa o merge está no `TODO.md`, com dono.
- **Junção dos documentos:** a mudança só acrescenta conflito, nunca resolução silenciosa. Passam a parar em conflito:
  - o texto que tiraria uma linha da tabela dela;
  - a cópia que só existe no lado que chega;
  - o documento em CRLF.

  A mesma decisão (`D<n>`) inserida pelos dois lados continua virando conflito. Isso protege a D55 e as demais decisões que a regra 70 cita.
- **Regras 10, 20 e 70:** `tools/processo/harness/base-fixa.test.ts` continua exigindo que as três fiquem sempre carregadas e acusa item numerado que some. O teto de 40.000 B não abre caminho para cortar a regra 70 sem aviso.
- **Testes:** rodei os cinco arquivos afetados, com 199 testes aprovados. Não rodei as mutações.

Recomendações:
- `tools/processo/base-fixa.ts`, comentário de `julgarBaseFixa`: ele diz que o teste "acusa o item que sai". O teste confere só o número do item, então um item da regra 70 esvaziado, mas com o número mantido, passaria. Vale declarar esse limite no comentário. A mensagem de recusa ("Encurte o CLAUDE.md ou uma regra") também pode avisar que os itens das regras 10, 20 e 70 não se cortam, porque é ela que a pessoa lê na hora.

## infra-guardian · 2ª rodada · APROVADO · 2027-01-01 13:13:33 · `tasks/prd-specs-em-paralelo/6_task.md`

VEREDITO: APROVADO

Caminho quente tocado: nenhum. O diff não altera `apps/`, `packages/`, `infra/`, `.github/` nem `compose.yaml`.
Rate limit: não se aplica
Fila e prioridade: não se aplica
Concorrência: protegida. O driver não guarda estado entre execuções e trabalha só nos temporários que o git entrega.
Índice e paginação: não se aplica
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: não se aplica

Correções exigidas na 1ª rodada: nenhuma a conferir. O documento inteiro em CRLF, tratado nesta rodada, agora vira conflito e tem teste.

Testes: rodei os seis arquivos de teste afetados, com 213 testes aprovados. Não rodei as mutações.

Bloqueantes: nenhum

Recomendações:
- **Conflito dado por resolvido em documento com fim de linha misto:** `tools/processo/git-hooks/juncao-de-documento.ts`, no fim de `juntarPeloGit`.
  - **Causa:** a checagem nova só falha quando nenhum conflito foi lido. Se a primeira linha do documento é CRLF e há trechos em LF, o `merge-file` escreve umas marcas com `\r` e outras sem.
  - **Sonda:** um trecho em LF com inserção dos dois lados foi resolvido, e um conflito real em CRLF passou por texto. O driver saiu com 0 e deixou as marcas de 32 sinais no documento.
  - **Por que não bloqueia:** os cinco documentos têm zero `\r` hoje, os dois lados continuam no arquivo e nada disso chega à produção.
  - **Correção sugerida:** comparar o número de conflitos lidos com `saida.status` (o git satura em 127) e lançar erro se diferirem. Outra saída é recusar entrada com `\r`. Acrescentar o caso misto ao teste de CRLF.
- **Mutação que não prova o que diz:** `tasks/prd-specs-em-paralelo/6_task.md`, seção "Mutações", no bloco que troca `every` por `some`. Ficou `dosLados.some((lado) => (dele.get(chave) ?? 0) <= 1)`. `dele` não existe ali, então ela quebra por `ReferenceError`. Trocar `(lado)` por `(dele)`.

As sondas estão em `/tmp/claude-1000/s/383569990896/scratchpad/infra-guardian-r2/mix/` e `/tmp/claude-1000/s/383569990896/scratchpad/infra-guardian-r2/mix2/`. O caso que falha é o `mix2`.

## test-engineer · 2ª rodada · REPROVADO · 2027-01-01 13:13:44 · `tasks/prd-specs-em-paralelo/6_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:** as duas correções da 1ª rodada, o RF11.10 (novo), a falha do `merge-file` (CRLF e byte nulo) e um bloco de mutação válido para cada cláusula nova ou reescrita. Permissão, isolamento entre escolas e IA não se aplicam: a tarefa não tem query, rota nem modelo. Concorrência também não, porque o git chama o driver um arquivo por vez.

**Cobertos:** rodei `juncao-de-documento.int.test.ts` e `base-fixa.int.test.ts`, e passaram 64 de 64.
- **Correção 1, feita.** O caso `o segundo trecho do documento começa no lado daqui` compara o documento inteiro por igualdade. O bloco que tira `lado = 'daqui'` existe.
- **Correção 2, feita.** `repetidas` agora lê o documento com cada lado do conflito. O caso `a cópia que só está no lado que chega` cobre a direção inversa, e cada direção tem a sua mutação. A linha que os dois alteraram não conta duas vezes: o RF11.2 exige que o rótulo de repetida não apareça.
- **RF11.10.** Cinco casos de conflito são comparados por inteiro, e três são vizinhos: dois que se juntam e o mesmo dado marcado. Cada termo de `tiraDaTabela` tem bloco.
- **CRLF, sete sinais de igual e a linha alterada nos cinco documentos.** Todos têm asserção sobre o conteúdo. Cada item da tabela de testes que mudou nesta rodada tem o seu teste.
- Não há `.skip`, teste comentado nem mock que esconda a regra. O git e o driver são os de verdade.

**Bloqueantes:**
1. **`tasks/prd-specs-em-paralelo/6_task.md:629`: o bloco de mutação `every` → `some` fica vermelho pelo motivo errado.**
   - **O que está errado:** ao renomear o parâmetro de `lado` para `dele`, a linha `+` ficou pela metade: `dosLados.some((lado) => (dele.get(chave) ?? 0) <= 1)`. O nome `dele` não existe ali.
   - **Prova:** rodei a mutação numa cópia fora da árvore. O driver morre com `ReferenceError: dele is not defined`, cai no `catch` e devolve os dois arquivos inteiros entre marcas. O teste `já se repetia num dos lados` fica vermelho por essa quebra, e não pela troca. O portão aceita porque o erro acontece no processo do driver, e não na carga do teste.
   - **Efeito:** o documento dá como provado que a repetição precisa ser nova nos dois lados, mas essa mutação nunca foi exercida.
   - **Correção exigida:** trocar a linha `+` por `const nova = (noResultado.get(chave) ?? 0) > 1 && dosLados.some((dele) => (dele.get(chave) ?? 0) <= 1)` e rodar o portão de novo. O teste não precisa mudar: com a mutação corrigida, a sonda marcou as duas linhas `Nota` e saiu com 1, então o caso atual a derruba pelo motivo certo.

**Recomendações:**
- `tools/processo/juncao-de-documento.int.test.ts:335`: no caso da direção inversa, conferir também que o rótulo de repetida aparece uma vez só e que o conflito guarda a linha `comoTurno` do lado de lá. Hoje só a cópia distante é conferida.
- `mutacoes.ts` não percebe a mutação que quebra por erro de execução dentro de um processo filho. Vale um item no `TODO.md`, ou pôr `falha:` nos blocos do driver cujo vermelho pode vir do `catch`.

## privacy-guardian · 2ª rodada · APROVADO · 2027-01-01 13:13:48 · `tasks/prd-specs-em-paralelo/6_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum. A tarefa mexe em ferramenta de processo, sem alteração em `docs/`, `apps/` ou `packages/`.
**Fora da tabela de dados do docs/lgpd.md:** nenhum.
**Autorização por objeto:** ok (não se aplica, não há rota).
**Logs:** limpos. O driver escreve só a falha no stderr, e o hook da base fixa imprime só bytes.
**Auditoria:** presente (não se aplica, nenhuma ação sobre dado de pessoa).
**Envio externo:** nenhum.
**Seed/fixture:** sintético. Os trechos de teste têm só o tipo do dado.

**Correções exigidas na 1ª rodada: feitas**

1. **O driver não tira mais a linha da tabela.** `tiraDaTabela`, em `tools/processo/git-hooks/juncao-de-documento.ts:64`, mantém o conflito quando o trecho daqui começa em linha de tabela e o de quem chega tem texto.
   - Rodei o driver sobre o `docs/lgpd.md` desta árvore, no fim do mapa (linha 133) e no meio dele.
   - Com parágrafo ou seção em quem chega, ou texto nos dois lados, a saída é 1, com cada lado inteiro entre as marcas. Vale para o mesmo dado e para dados diferentes.
   - Com o texto só do lado daqui, o mesmo dado sai com as duas linhas marcadas. Dados diferentes entram os dois, dentro da tabela.
   - Só um parágrafo em quem chega, no documento real: a linha daqui continua na tabela e o parágrafo fica depois.
2. **Os testes cobrem os casos pedidos.** Estão em `tools/processo/juncao-de-documento.int.test.ts:261-297`: mesmo dado e dados diferentes, parágrafo e seção, as duas ordens. Há blocos de mutação para `tiraDaTabela`.

Rodei `juncao-de-documento.int.test.ts` e `base-fixa.int.test.ts`: 64 testes verdes. Não rodei as mutações nem os testes de unidade. A conferência da repetição agora lê os dois lados de cada conflito, o que fecha mais um caminho de cópia calada.

**Bloqueantes:** nenhum.

**Recomendações:**

- **Conferir o número de conflitos lidos** (`juncao-de-documento.ts:57`). A falha só é acusada quando nenhum conflito foi lido.
  - Num documento com fim de linha misto (parte CRLF, parte LF), o driver saiu com 0 e deixou no arquivo um conflito não resolvido, com as marcas de 32 caracteres.
  - Nada se apaga, as duas versões ficam visíveis, e hoje nenhum dos cinco documentos tem CR. Por isso não bloqueia.
  - Basta comparar a quantidade de conflitos lidos com `saida.status` (que para em 127) e falhar também com `status` nulo. Esse caso era coberto pela checagem `> 127`, removida nesta rodada.
- **Corrigir a mutação da linha 629 de `tasks/prd-specs-em-paralelo/6_task.md`.** Ela diz `some((lado) => (dele.get(...)`, e `dele` não existe ali. Isso gera um `ReferenceError`, que o `catch` do driver transforma em conflito. O teste fica vermelho por esse erro, e não pela troca de `every` por `some`. O certo é `some((dele) => ...)`.

## revisor-geral · 2ª rodada · APROVADO · 2027-01-01 13:13:59 · `tasks/prd-specs-em-paralelo/6_task.md`

VEREDITO: **APROVADO**

**Escopo:** respeitado.

**Aderência à Tech Spec:** ok. As duas divergências declaradas no `6_task.md` estão na `techspec.md` §5.3. A da tabela também está no `cenarios.md`, RF11.10.

**Portão local:** carimbo válido ("portão local válido para o código atual", código 0).

**Correções exigidas na 1ª rodada: as três foram feitas**
- **Leitura dos dois lados:** `repetidas` lê o resultado uma vez com cada lado do conflito e une as posições. Repeti a minha sonda sobre o `docs/lgpd.md`: a cópia distante agora sai marcada nas duas direções do merge.
- **Teste e mutação:** o caso espelhado está em `juncao-de-documento.int.test.ts` ("a cópia que só está no lado que chega do conflito também conta"), com o bloco que volta a ler só `daqui`. Rodei o arquivo: 52 de 52 verdes.
- **Comentário da função:** corrigido, e confere com o código.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Chave repetida em dois conflitos diferentes não ganha aviso de repetição.**
   - **Onde:** `tools/processo/git-hooks/juncao-de-documento.ts:125`.
   - **O que acontece:** se uma cópia está só no lado daqui de um conflito e a outra só no lado que chega de outro, nenhuma das duas leituras vê as duas juntas. Confirmei com sonda.
   - **Por que não bloqueia:** as duas linhas ficam à vista, cada uma dentro do seu conflito, e o merge não fecha sozinho.
   - **Sugestão:** declarar o caso nos "Limites" do cabeçalho.
2. **Um bloco de mutação fica vermelho pelo motivo errado.**
   - **Onde:** `tasks/prd-specs-em-paralelo/6_task.md:629`, o bloco que troca `every` por `some`.
   - **O que está errado:** ele declara o parâmetro `lado`, mas usa `dele`. Isso dá `ReferenceError`, que o `catch` do driver transforma em conflito. O teste falha por essa queda, e não pela regra.
   - **Sugestão:** trocar para `some((dele) => …)`. Pela leitura, o teste citado também pegaria a mutação correta.

## revisor-geral · 3ª rodada · APROVADO · 2027-01-01 13:47:45 · `tasks/prd-specs-em-paralelo/6_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. As duas divergências registradas no `6_task.md` estão na `techspec.md` §5.3. A da linha de tabela também está no RF11.10 do `cenarios.md`. A do CRLF é mecanismo do driver, e o documento declara que os cenários não a descrevem.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Conferência do diff desde a 2ª rodada (não havia correção exigida a este revisor):
- **Código de produção:** nenhum arquivo mudou. O diff só toca `TODO.md`, `6_task.md` e `juncao-de-documento.int.test.ts`.
- **Blocos de mutação:** os dois que quebravam por erro de escrita (`else if` da marca `>` e `every` → `some`) agora são código válido e mudam só a condição que dizem mudar. O bloco novo, que tira o `conflito = null`, corresponde às linhas 51 e 52 do driver.
- **Parágrafo sobre o `catch`** (`6_task.md:129-132`): confere com o código. Li o driver para isso; não rodei as mutações de novo.
- **Asserções novas** (`juncao-de-documento.int.test.ts:336-338`): exigem uma única marca de repetição e o conflito inteiro, com a base. São coerentes com `repetidas` e `marcar`.
- **Recomendações da 2ª rodada:** estão todas na tabela do `6_task.md`, com destino, e no `TODO.md`, com dono.

Recomendações: nenhuma nova. Seguem no `TODO.md` a contagem de conflitos contra `saida.status` (fim de linha misto) e a declaração, nos "Limites" do driver, da chave repetida em dois conflitos diferentes.

## test-engineer · 3ª rodada · APROVADO · 2027-01-01 13:47:52 · `tasks/prd-specs-em-paralelo/6_task.md`

**VEREDITO: APROVADO** (3ª rodada, só sobre o diff desde a 2ª)

**Correção exigida na 2ª rodada: feita.**
- O bloco `every` → `some` (`tasks/prd-specs-em-paralelo/6_task.md:641`) agora usa `dosLados.some((dele) => ...)`.
- Apliquei a mutação numa cópia fora da árvore, com um caso reduzido equivalente ao teste `o que já se repetia num dos lados não é conflito do merge`.
- O driver marcou as duas linhas `Nota` e saiu com 1, sem passar pelo `catch`. Sem a mutação, sai com 0 e sem marca. O teste fica vermelho pelo motivo certo.

**Cenários exigidos neste diff**
- A repetição só conta se for nova nos dois lados.
- O fim do conflito é lido, e a leitura volta ao texto comum depois dele.
- A cópia que só está no lado que chega marca só a linha de longe.

**Cobertos**
- **Repetição nova nos dois lados:** coberta pelo teste e pela mutação corrigida, como acima.
- **Bloco `else if (false)`:** a sintaxe foi corrigida. O vermelho vem da guarda do `merge-file` ("sem conflito que se leia"), que é efeito da cláusula tirada. O documento declara isso.
- **Bloco novo, sem `conflito = null`:** o mutante deixa em conflito o que deveria juntar e sai com 1, sem exceção. O caso `cada uma uma vez` o derruba.
- **`tools/processo/juncao-de-documento.int.test.ts:337-338`:** as asserções novas conferem o resultado: uma só marca de repetida e o conflito inteiro, com a base.
- **Código de produção:** não mudou nesta rodada, então não há cláusula nova sem bloco.
- **Execução:** `npx vitest run tools/processo/juncao-de-documento.int.test.ts` passou com 52 de 52, sem `.skip` e sem mock que esconda a regra.
- **Permissão, isolamento entre escolas, IA e concorrência:** não se aplicam. Não há query nem chamada de IA, e o git chama o driver um arquivo por vez.

Não rodei o portão da tarefa. Minha prova das mutações é a sonda nos três blocos alterados, e não a corrida completa do `mutacoes.ts`.

**Bloqueantes:** nenhum.

**Recomendações:** nenhuma nova. A da 2ª rodada, sobre o `mutacoes.ts` não perceber erro de execução em processo filho, está registrada no `TODO.md` com dono.
