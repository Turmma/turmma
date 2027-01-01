# Achados das revisões — `tasks/prd-specs-em-paralelo/revisao-spec.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · REPROVADO · 2027-01-01 02:47:36 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

VEREDITO: REPROVADO

**Tabelas verificadas:** nenhuma tabela nova de domínio (§3). `maquina.json` e `linhas.jsonl` guardam spec, tarefa, caminho e pergunta de parada, sem dado de escola. Conferi também `packages/core/drizzle/`: 83 entradas no diário, com `when`, `idx` e número crescentes e cadeia de snapshots íntegra. A guarda de ordem nasce verde.

**Queries verificadas:** nenhuma query, rota ou repository (§6). Confirmei em `drizzle-orm/pg-core/dialect.js` a premissa da §5.2: o migrador só compara o `when` com o da última aplicada e pula calado o que for menor.

**Teste de isolamento:** ausente para a soma das migrations. Para rota e repository, não se aplica. O caso de banco do RF9 é efetivo contra a migration pulada: tirar o ajuste do `when` o derruba. Nenhum caso prova que o banco resultante tem as restrições que o código declara.

| Item | Situação na Tech Spec |
|---|---|
| 1. `escolaId` e `anoLetivoId` | Não se aplica |
| 2. Escopo pelo token | Não se aplica |
| 3. `escolaId` vindo do cliente | Não se aplica |
| 4. Teste efetivo | Garante a ordem e a migration pulada (§5.2, `cenarios.md` B, RF9). Não garante o conteúdo da soma (bloqueante 1) |
| 5. Não revelar existência | Não se aplica |
| 6. UUID | Não se aplica |
| 7. Camada rede | Não se aplica |
| 8. `@Unscoped()` | Não se aplica |
| Migration pulada calada | Garante: guarda na §5.2; `conferir` com a `develop` no HEAD e esteira verde na §5.4. `esteira.ts` já conta o merge da `develop` como código |
| Número e faixa | Garante (§5.2): reserva, faixa cruzada e faixa abaixo da última da `develop` |
| Snapshot refeito | Não garante (bloqueante 1) |

**Bloqueantes:**

1. **§5.2 (`migrations.ts juntar`) e §6; `cenarios.md` B, RF9, "depois do `juntar`, `db:gerar` responde que não há mudança".**

   **O que está errado:** o `juntar` refaz o último snapshot a partir do código, e a guarda compara esse snapshot com o mesmo código. Depois do `juntar`, a quarta condição é verdadeira por construção. Ela não diz nada sobre o que os `.sql` criam no banco.

   Isso atinge o caminho normal. Com migration nas duas specs, o último snapshot nunca tem o esquema da outra, a guarda sempre reprova e o `juntar` sempre roda. Dois buracos ficam verdes:
   - **Esquema sem SQL.** Uma coluna `escola_id`, uma FK composta ou um único está no código sem migration, por `db:gerar` esquecido ou por conflito de schema resolvido à mão. Hoje o próximo `db:gerar` o geraria. Depois do `juntar`, o snapshot o dá por criado e nenhum `db:gerar` volta a acusá-lo.
   - **A última migration desfaz a da outra.** As duas specs refazem a mesma restrição com `DROP CONSTRAINT` e `ADD CONSTRAINT`, cada uma com a expressão inteira. Os `.sql` são arquivos diferentes, e o git não vê conflito entre eles. A renumerada roda por último e apaga o que a outra pôs.
     - Já há precedente: `auditoria_escola_ou_operacao_global`, o check que decide quando `escola_id` pode ser nulo, foi refeito na `0052` e na `0079`.
     - Com função de gatilho (`CREATE OR REPLACE FUNCTION`, `0071`, `0073`, `0077`) é pior, porque ela nem aparece no snapshot.

   O repositório só tem comparações pontuais entre banco e schema, restrição a restrição. Não há comparação geral que pegue esses casos. A frase da §6 "a guarda reprova" não cobre, portanto, o risco que ela mesma nomeia, o banco sem restrição de escola.

   **Correção exigida:**
   - (a) A §5.2 e a §6 passam a exigir um teste de integração permanente, na esteira. Ele aplica todas as migrations num banco vazio e compara o resultado com o esquema do código: tabelas, colunas e nulidade, FKs, únicos, índices e a expressão dos checks. Diferença reprova. A Tech Spec escolhe o mecanismo. O `pushSchema` de `drizzle-kit/api` existe na versão instalada, mas precisa provar que enxerga mudança na expressão de check.
   - (b) O `juntar` recusa, ou lista para decisão, quando uma migration própria e uma que veio da `develop` refazem a mesma restrição, função ou gatilho. O (a) não vê função nem gatilho.
   - (c) `cenarios.md` B, RF9, ganha três casos com mutação: FK composta com `escola_id` no código sem `.sql`, vermelha mesmo depois do `juntar`; o mesmo check refeito pelas duas specs, vermelho; a mesma função de gatilho refeita pelas duas, recusada pelo `juntar`.

**Recomendações:**

- **§5.2, cadeia de snapshots:** o primeiro snapshot próprio e o da `develop` nascem com o mesmo `prevId`. Dizer que o `juntar` também acerta `prevId` e `idx`, e acrescentar um caso com duas migrations próprias. Os casos de hoje só falam do último snapshot.
- **§5.2, banco do andar:** se a migration própria já tem `when` maior que a da `develop` e foi aplicada no ambiente de teste, a da `develop` é pulada calada ali, com a guarda verde. Mandar recriar esse banco depois do `trazer` ou do `juntar`.
- **§5.2, valor do `when`:** dizer como é calculado. Um valor no futuro faz a próxima migration gerada nascer menor.
- **§5.2, referências ao número antigo:** testes `migracao-*.int.test.ts`, `docs/runbook.md` e comentários citam a migration pelo nome. O `juntar` deve listar onde o nome antigo ainda aparece.

## privacy-guardian · 1ª rodada · REPROVADO · 2027-01-01 02:47:49 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

VEREDITO: **REPROVADO** (1 bloqueante)

**Campos pessoais tocados:** nenhum. Não há tabela, rota, log ou DTO de produto (§3, §6, §7).
**Fora da tabela de dados do docs/lgpd.md:** nada. A spec não cria campo.
**Autorização por objeto:** não se aplica, porque não há rota nem query.
**Logs:** limpos no desenho. `linhas.jsonl` guarda quando, dono, linha, evento, tarefa e motivo (§3).
**Auditoria:** não se aplica, porque nenhuma ação sobre dado de titular existe aqui.
**Envio externo:** nenhum dado de pessoa. O `gh` só lê a esteira e o `maestri` é local.
**Seed/fixture:** sintético. Falta escrever o recorte da "saída real" (recomendação 2).

## Item a item

| Item | Situação | Seção |
|---|---|---|
| A mesma linha do mapa alterada pelos dois lados vira conflito | Garantido | §5.3; `cenarios.md` B, RF11 |
| Linha apagada num lado e alterada no outro | Garantido: conflito | §5.3; RF11 |
| Driver ausente ou que falha não escolhe um lado calado | Garantido por caso de teste; a premissa está declarada | §12; RF11 |
| **Mesmo dado inserido pelos dois lados em pontos diferentes do mapa** | **Não garantido** | **§5.3 (bloqueante 1)** |
| Arquivos da máquina fora do git e sem dado de pessoa | Garantido: ficam em `<git-common-dir>/educa/`, que nenhum commit alcança | §3, §7 |
| Guarda de segredo no histórico | Garantido: só o prazo muda, e o estouro deixa o job vermelho. A imagem, as regras e o `--redact` não mudam. O `fetch-depth: 0` do `verificar` já tem teste (`tools/ci/esteira.test.ts:549`) | §7c; RF14 |
| Ensaios em repositório público | Garantido: specs de mentira, repositório temporário, sem rede | `cenarios.md`, abertura; PRD §8 |
| Retenção, eliminação, IA, convite, bucket | Não se aplica | — |

## Bloqueantes

**1. Techspec §5.3 (e `cenarios.md` B, RF11): duas versões do mesmo dado entram caladas no mapa da LGPD quando as inserções não caem no mesmo ponto.**

**O que está errado.** O desenho só compara a chave (primeira célula, título ou `D<n>`) dentro do trecho que o `git merge-file` marca como conflito. Inserções em pontos diferentes são juntadas limpas, e o driver nunca olha para elas.

Reproduzi com o `docs/lgpd.md` real:
- Um lado inseriu `| Dado de ensaio | aluno | finalidade A | idem | 30 dias |`. O outro inseriu a mesma primeira célula, com `finalidade B` e `5 anos`.
- Com as linhas 40 posições distantes, `git merge-file --diff3` saiu com código 0, sem marca, com as duas versões no arquivo.
- Com **uma única linha** do mapa entre elas, o resultado foi o mesmo.

**Por que bloqueia:**
- É o caso comum: cada spec insere a linha ao lado do dado parente, não num ponto fixo.
- Contradiz o RF11 ("nunca duas versões caladas") e a regra de negócio do PRD §6 ("nunca apaga nem duplica linha do mapa de dados sem ninguém ver").
- Ninguém vê depois. O `conferir` só manda validar de novo quando a `develop` trouxe código (§5.4), e o RF10 diz que "só documento" não revalida.
- O mapa com duas finalidades ou duas retenções para o mesmo dado é o que se mostra a uma secretaria ou à ANPD.

**Correção exigida:**
- **Na §5.3:** a conferência de chave vale para o **documento resultante inteiro**, e não só para o trecho em conflito. Chave que não estava repetida em nenhum dos lados e aparece repetida na mesma tabela (ou mesmo título, ou mesmo `D<n>`), com texto diferente, é conflito à vista, com código diferente de zero. O escopo é por tabela, porque o `docs/interface.md` já repete primeira célula em tabelas diferentes.
- **Na §5.3, definir a chave do mapa de dados.** A primeira célula do `docs/lgpd.md` é um parágrafo (até 5.881 caracteres na linha 110), e duas specs quase nunca a escreveriam igual. A chave precisa ser o nome do dado, antes do primeiro `(`, `:` ou `;`. Conferi que hoje esse recorte não repete em nenhuma linha do mapa.
- **No `cenarios.md`, RF11, dois casos com trecho real do `docs/lgpd.md`:**
  - mesma chave inserida em pontos distantes e com uma linha no meio, com texto diferente: conflito. Mutação: conferir só o trecho em conflito;
  - mesmo nome de dado com parêntese diferente: conflito. Mutação: usar a célula inteira como chave.

## Recomendações

1. **§5.4:** quando o `trazer` juntar o `docs/lgpd.md` sozinho, imprimir as linhas do mapa que entraram de cada lado. Quem conduz o pouso lê o que foi somado, já que documento não revalida.
2. **`cenarios.md`, abertura:** dizer que a "saída real" do `gh` e do `maestri` entra na fixture recortada aos campos que o código lê, sem autor, e-mail, caminho da máquina ou id de terminal. As fixtures de hoje já estão limpas, e o repositório é público.
3. **§9:** o `vigia-pre-run` que entra no repositório traz hoje caminhos fixos de `/home/joaquimdp`. Derivar de `$HOME` e do `git`. Não há segredo nele.
4. **§2:** declarar o `privacy-guardian` para `tools/processo/juncao-de-documento.ts` e para o `.gitattributes`. Em `tools/processo/guardioes-por-caminho.ts`, o primeiro cai no resto de `tools/`, que só pede guardião se o texto citar a regra, e o segundo não é contado como código. Trocar ali o driver por `merge=union` desligaria a proteção sem revisor.
5. **RF11:** um caso que leia o `.gitattributes` real e confira que os cinco documentos usam o driver `documento`. O ensaio em repositório temporário não prova isso sozinho.
6. **§7:** dizer que `pergunta` e `motivo` são texto livre e não levam dado de pessoa nem segredo, e quando o `linhas.jsonl` é limpo, já que ele só acrescenta.
7. **§7c:** a fórmula `13 + ⌈commits × 0,06 s⌉ minutos` mistura segundos e minutos. Escrever a conversão. Com os 2.623 commits de hoje, ela dá os 16 minutos citados.

## infra-guardian · 1ª rodada · REPROVADO · 2027-01-01 02:49:01 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

Auditei o desenho lendo `linhas.ts`, `fila-de-carga.ts`, `esteira.ts`, `compose.ts`, `ci.yml`, o migrador do Drizzle e o `drizzle-kit` instalado. Não rodei suíte nem portão e não alterei arquivo.

## Item a item

| Item | Situação na Tech Spec |
|---|---|
| 1. Rate limit | Não se aplica: nada roda em produção (§7c) |
| 2. Demorado em request | Não se aplica |
| 3. Fila e prioridade | Garante a soma de três linhas e a avulsa na frente (§5.1, itens 1 e 2). A prioridade da atual falha no caminho normal (bloqueante 2) |
| 4. Gateway de IA | Não se aplica (§8) |
| 5. Estado compartilhado | Implícito: cópia de quadro em outro andar vale como quadro (bloqueante 1) |
| 6. Concorrência | A ordem fila → quadro → máquina bate com o código de hoje e não fecha ciclo. O `encontro` não segura a máquina durante a verificação, e a renomeação atômica permite ler o quadro alheio sem a trava dele. Faltam os bloqueantes 3 e 4 |
| 7. Índice e paginação | Não se aplica: nenhuma query |
| 8. Prova online | Não se aplica |
| 9. Migrations (§5.2) | Garante `when`, número, `.sql` e último snapshot. O diário de hoje já cumpre a ordem: 83 entradas, todas crescentes. Falta a cadeia `prevId` (bloqueante 6) |
| 10. Métrica e alerta | Não se aplica. O `tempo` e o `linhas.jsonl` cobrem a medida do processo |
| 11. Teste | Garante as corridas com ordem forçada, nas duas ordens (`cenarios.md`, parte C). Faltam os casos dos bloqueantes |
| Estados (§7c) | `flock` solto na morte do processo: correto. Falta `paradas` na tabela, e a saída de `specs` não tem comando (bloqueante 5) |
| Esteira (§7c) | As contas fecham: 190 fica abaixo de 197 (60% de 45 min), e o prazo do `verificar` dá 16 min com 2.623 commits. `medir` que falha deixa a execução vermelha |

## Resposta

```
VEREDITO: REPROVADO
Caminho quente tocado: nenhum (processo, esteira e ferramenta de migration)
Rate limit: não se aplica
Fila e prioridade: problema (bloqueante 2)
Concorrência: corrida em techspec §5.4 (pegar) e §7c (quem pega a trava)
Índice e paginação: não se aplica
Degradação de IA: não se aplica
Migration: bloqueante (§5.2, cadeia de snapshots)
Métrica e alerta: não se aplica
```

**Bloqueantes:**

1. **§1, §3 e §5.1: quadro copiado vira linha ocupada sem saída.**
   - **Errado:** "ocupada" é a linha com trabalho em qualquer quadro de qualquer andar. O filtro "só vale se é o da branch" está escrito só para `avulsa.json`. O Maestri copia `.processo/linhas.json`, e o comentário de `baseDoConferir` em `linhas.ts` diz que o andar de correção nascido da spec traz o quadro dela. Essa cópia congela a linha como ocupada. O `encontro` da spec não a limpa, e `abandonar` naquele andar é recusado por `contextoDe`.
   - **Correção:** só vale o quadro cujo `spec` é a branch do próprio andar. Acrescentar o caso em `cenarios.md` (RF5), com mutação.

2. **§5.1 e §7c: a seguinte vira "a atual" no caminho normal.**
   - **Errado:** `construcaoDesde` é gravado na primeira `partida`, e "spec com quadro e sem registro conta como a mais antiga". O quadro nasce no `abrir`, que vem sempre antes da `partida`. Entre os dois, `b` passa na frente de `a`: a partida de `b` pula o item 5, e a de `a` pode ser recusada por ele. O mesmo ocorre se o processo morre entre gravar o quadro e gravar o registro.
   - **Correção:** registrar a spec no `abrir`, sob a trava da máquina e antes do quadro, ou tratar a sem registro como a mais nova quando já existe uma registrada. Acrescentar o caso "`b` só abriu a linha" e o da morte entre as duas gravações.

3. **§5.4: `pegar` confere e depois pega a vez, sem trava entre os dois.**
   - **Errado:** o `conferir` lê o GitHub e não cabe numa trava de milissegundos. Entre o `conferir` de `b` e a vez, `a` pode pousar e soltar. `b` fica com a vez e uma conferência velha, e pousa uma soma que a esteira não viu (RF10). A corrida "`pegar` duas vezes" da parte C não cobre isso.
   - **Correção:** com a vez na mão, conferir de novo que a `develop` local e a do GitHub são ancestrais do HEAD, e soltar a vez se não forem. Acrescentar a corrida "pouso de `a` entre o `conferir` e o `pegar` de `b`".

4. **§7c: a Tech Spec não diz que trava cada comando pega, e uma frase induz ao erro.**
   - **Errado:** "quem só solta linha não a pega" alcança `avulsa --soltar`, que também tira da `espera`. Isso é ler, mudar e gravar `maquina.json`. Sem trava, desfaz a partida, a espera ou a vez gravada no mesmo instante. `pouso.ts soltar` e `maquina.ts parada` também gravam ali e ficam implícitos. O `trazer` faz merge no andar da spec, onde o `encontro` avança a branch sob a trava do quadro, e a spec não diz que ele a pega.
   - **Correção:** uma tabela comando → travas. Toda gravação de `maquina.json` fica sob a da máquina, e o `trazer` sob a do quadro da spec. Acrescentar a corrida `avulsa --soltar` com `partida`, e `trazer` com `encontro`.

5. **§3 e §7c: estados sem saída definida.**
   - **Errado, `paradas[]`:** ela não está na tabela e é chaveada por terminal. Terminal recriado depois de a máquina reiniciar (PRD §7, e já ocorrido no `estado.md` em 27/12) pode vir com outro id. Aí ninguém limpa a parada antiga, e o térreo segue bloqueado. A limpeza, a vigia e `specs[].terminalId` usam o mesmo id, e a estabilidade dele não está nas premissas da §12.
   - **Errado, `specs`:** a linha diz "sai: pouso" sem dizer que comando tira a spec. Se for o `soltar`, desistir da vez sem pousar apaga `construcaoDesde` e troca a atual.
   - **Correção:** pôr `paradas` na tabela e chaveá-la pela spec, ou dar `--limpa <spec>` de qualquer terminal. Dizer como o Orquestrador recriado reassume o registro. Separar "soltar depois do pouso" de "desistir da vez".

6. **§5.2: o `juntar` não refaz a cadeia `prevId`, e a guarda não a confere.**
   - **Errado:** depois do merge, a primeira migration própria e a primeira da `develop` têm o mesmo `prevId`. O `drizzle-kit generate` acusa "collision", não gera nada e **sai com 0** (`prepareMigrationFolder`, em `drizzle-kit/bin.cjs`). O `juntar` refaz só o último snapshot (`cenarios.md`, parte A). Com duas ou mais migrations próprias, e o exemplo da reserva tem três, a primeira segue colidindo e o `db:gerar` para calado. As quatro condições da guarda ficam verdes.
   - **Correção:** o `juntar` encadeia `id` e `prevId` de todas as próprias. A guarda exige `prevId` igual ao `id` do snapshot anterior. O `db:gerar` recusa quando o `drizzle-kit` sai com 0 sem gerar nem dizer "sem mudança". O caso de integração usa duas migrations próprias.

**Recomendações:**

- **§5.2, banco de teste da linha:** o ambiente `n` passa de uma spec à outra com o volume da anterior. Só a integração do portão começa com banco novo. O e2e sozinho e o `vitest` à mão podem pular migration, ou reaplicar a que o `juntar` renumerou. Sugiro derrubar o volume quando a linha muda de spec e depois do `juntar`. A esteira protege o pouso.
- **§5.4, `trazer`:** dizer o que ele faz com a esteira da `develop` ausente (push recém-feito) e com o GitHub fora do ar, que hoje só o `conferir` responde. Ler a `develop` com `situacaoDoFechamento`, para um commit só de documento não segurar o merge.
- **§5.1, item 2:** avulsa em `espera` cujo andar não existe mais deveria ser ignorada, como a spec. O aviso de linha solta deveria citar também quem espera.
- **§5.1, item 5:** a conta das tarefas que a atual "pode começar agora" deve tirar as que colidem com o que a seguinte tem em curso. Sem isso, a linha fica reservada para tarefa que não parte.
- **§7c, esteira:**
  - Com o `medir`, cada push pede 24 jobs, e não 23.
  - O `medir` precisa de `timeout-minutes` e `fetch-depth: 0`.
  - Confira se o gitleaks varre todas as refs; se varre, conte os commits com `--all`.
  - Meça de novo os 13 min fixos com o ensaio do RF19 dentro do `verificar`.
- **§5.3, driver de documento:** a chave repetida só é comparada dentro do mesmo trecho. Duas inserções com a mesma chave em pontos diferentes de `docs/lgpd.md` entram as duas, caladas.

## test-engineer · 1ª rodada · REPROVADO · 2027-01-01 02:49:01 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

VEREDITO: REPROVADO

O desenho é sólido e a maior parte dos RF tem caso com mutação. Faltam, porém, cenários para cláusulas que a própria Tech Spec cria. Em três pontos (B1, B2 e B3), o texto da spec contradiz o requisito ou o próprio cenário. Não rodei suíte nem portão e não alterei arquivo.

**Cenários exigidos:** RF1 a RF19, os oito casos de borda da seção 7 do PRD e as corridas da parte C.

**Cobertos**

| Situação | Itens |
|---|---|
| Garantidos | RF1, RF2 (evidência), RF3, RF4, RF5, RF13, RF18 (exceto a vigia, B12) |
| Parciais | RF6 (B1, B2), RF7 (B2), RF8 (falta no ensaio, B13), RF9 (B6, B7), RF10 (B8), RF11 (B5), RF12 (B7), RF14 (B9), RF15 (B10), RF16 (B11), RF17 (B12), RF19 (B13) |
| Seção 7, cobertos | a candidata que depende da atual (critério do RF1), a atual parada por resposta (`segurar tudo`), a avulsa com três ocupadas, a validação no meio do pouso da outra, a esteira da `develop` vermelha |
| Seção 7, sem cenário ou parciais | máquina reiniciada, nenhuma candidata longe da atual, a seguinte que pousa primeiro (B4) |
| Não se aplica | isolamento por query, IA, aluno, carga de produção |

**Bloqueantes** (seções da `techspec.md` e partes do `cenarios.md`)

- **B1. A correção da atual não tem prioridade na regra, e o cenário dela não chega à cláusula** (§5.1, itens 2, 4 e 5; parte B, RF6, "correção da validação").
  - O item 5 só olha tarefas do plano (`distribuir`). Com tudo concluído em `a`, nada recusa a partida de `b`.
  - A mutação "apagar `construcaoDesde`" não prova isso.
  - Também não está dito se os itens 2 e 5 valem para `partida <n> correcao:<slug>`. O PRD só põe a avulsa na frente de *tarefa nova*.
  - Correção: dizer como `a` declara que espera linha para correção, e quais itens valem para correção. Criar um caso por cláusula.

- **B2. Linha parada à toa: a tarefa pronta de `a` que colide com uma em curso de `b`** (§5.1, item 5).
  - O `distribuir` sobre o plano de `a` diz que ela "pode começar", mas o item 4 a recusaria. Assim `b` é recusada e a linha fica vazia, contra o RF6 ("a linha que ela não consegue usar").
  - Correção: descontar o que colide com o que está em curso em `b`. Caso: a única pronta de `a` colide com a tarefa em curso de `b`, e outra tarefa livre de `b` parte.
  - Falta também o RF7 nos dois sentidos: `a` recusada por colidir com tarefa em curso de `b`. Aplicar o item 4 só à seguinte passaria hoje.

- **B3. Nas corridas, a ordem forçada não serve a quatro linhas da tabela, e três mutações cairiam pelo motivo errado** (parte C; §7c).
  - **Sem a trava da máquina:** "quem só solta linha não a pega" (§7c), então encontro e liberação nunca aparecem como a segunda espera em `/proc/locks`. O método não vale para "liberação de tarefa em `a`" nem para "encontro de `a` e partida de `b`". As duas últimas linhas (`SIGKILL` e verificação correndo) também precisam de método próprio escrito.
  - **Motivo errado:** nas mutações "sem a trava" (partida, avulsa, `pegar`), o teste espera por duas esperas que nunca surgem e cai por prazo, não pelo resultado. A mutação deve ser "lê o estado antes de pegar a trava", que dá a linha às duas.
  - **Mutação sem ordem:** "gravar o quadro sem renomear" abre uma janela de microssegundos e não cai de forma confiável. Usar "solta a linha antes de a spec avançar", com o encontro preso por `EDUCA_ENCONTRO_SOB_A_TRAVA`, que já existe.
  - **Nas duas ordens:** lançar o segundo comando só depois de ver o primeiro na fila.

- **B4. Três casos da seção 7 do PRD sem cenário.**
  - **Máquina reinicia ou Orquestrador morre:** só há o `SIGKILL` da trava. Falta: a linha segue ocupada, com dono no quadro dos dois andares, até o comando soltá-la. O §7c diz que "andar que não existe é ignorado", o que soltaria calada uma linha em uso. Definir e testar.
  - **Nenhuma candidata longe da atual:** falta o texto no passo 11.
  - **A seguinte pousa primeiro:** falta o caso de `a` recusada no `conferir` até trazer a `develop`. O ensaio só cobre a ordem contrária.

- **B5. O driver de documento tem duas cláusulas sem caso, e uma delas perde linha do mapa de dados calada** (§5.3; RF11; regra 20).
  - **Um lado altera e o outro insere no mesmo trecho:** os casos atuais têm os dois lados alterando ou apagando. Trocar "os dois só inseriram" por "um dos dois só inseriu" passaria verde e perderia a alteração.
  - **Mesma chave inserida em pontos diferentes:** o git junta limpo e ficam duas versões caladas. O PRD proíbe duplicar linha sem ninguém ver. Conferir a chave no arquivo inteiro e criar o caso.

- **B6. Migrations: o que é novo no §5.2 não tem caso** (RF9).
  - `db:gerar` renumerando para o próximo da reserva; sem spec, o maior mais um; e reserva esgotada, cujo comportamento nem está definido.
  - O driver do `_journal.json`: ordem, cada entrada uma vez, e falha do driver. Hoje só o ensaio passa por ele.
  - `juntar` recusado quando a migration própria já está na `develop`. Sem essa recusa, um banco migrado a rodaria de novo.
  - Quem chama a conferência de faixa cruzada: a guarda na esteira não enxerga os outros andares.

- **B7. O teto e o número de D no merge não têm caso** (§2, `pre-merge-commit`; RF12 e RF9).
  - É o caso típico de duas specs: cada uma cabe, e a soma passa de 40.000 B. O `pre-commit` não roda em merge limpo.
  - Casos: merge limpo acima do teto, recusado; e `D<n>` igual com títulos diferentes, vinda por merge, recusada.
  - Falta ainda o caso de texto da segunda metade do RF12: decisão só de processo entra na linha que as agrupa, na `registrar-decisao`.

- **B8. Pouso: falta uma corrida, o conflito e quem chama o comando** (§5.4; RF10).
  - `b` passa no `conferir`, `a` pousa e solta a vez, e `b` pega a vez com conferência velha. Dizer que `pegar` confere a `develop` de novo já com a vez na mão, e criar a corrida.
  - `trazer` com conflito (aborta, código 4, lista os arquivos, árvore intacta) é parada do Joaquim e não tem caso. O mesmo vale para árvore suja e para esteira da `develop` ainda correndo.
  - Nenhum caso de texto prova que o passo 8 chama `conferir` antes da validação e `pegar`/`soltar` no pouso. Sem isso, a recusa do RF10 não acontece.

- **B9. A régua de duração pode ser contornada** (§7c; RF14).
  - O RF14 diz "como já vale no e2e", e lá o prazo aumentado no mesmo diff não conta: só vale o do HEAD (`duracao-do-e2e.ts`). A spec grava o prazo corrente.
  - Caso: o teste lento que ganha prazo maior na própria tarefa continua vermelho.

- **B10. Recusas da parte A sem caso na parte B:**
  - `avulsa` fora de `correcao/<slug>`, com outra linha livre, e `--soltar` sem linha nem espera;
  - `segurar` com motivo vazio ou tarefa inexistente, concluída ou em curso, e `soltar` do que não estava segurado;
  - `tempo` sem registro e com intervalo ilegível;
  - `lista.ts` com ciclo ou dependência que não existe (RF15);
  - `juntar` com `drizzle/` alterado, e `pouso.ts soltar` sem a vez;
  - `maquina.json` ilegível (recusa e não recria) e trava não obtida em 30 s.

- **B11. O RF16 pede "o que a segurou", e o caso só soma minutos.**
  - Afirmar o motivo de cada intervalo parado (presa por dependência, por arquivo, `segurando`), inclusive quando ele muda no meio do intervalo.

- **B12. Vigia e relatórios** (§9; RF17 e RF18).
  - "Olha só os pares das linhas da sua spec" deixa de fora o `Arquiteto` e o `Validador`, que hoje contam (`nomesDoTime`). Com uma spec só em validação, a vigia acordaria o Orquestrador a cada 30 min, o que piora o RF18.
  - Casos: só o `Validador` ou só o `Arquiteto` da spec trabalhando, não acorda; o `vigia-pre-run` acha o terminal certo para cada rotina.
  - "Relatório de cada linha entregue ao Orquestrador dela" só tem caso para o que a `partida` imprime. Falta o caso de texto de que Implementador, Mesa, Arquiteto e Validador respondem ao nome que veio no `PEDIDO`.

[… 22 linhas cortadas]

## revisor-geral · 1ª rodada · REPROVADO · 2027-01-01 02:49:52 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

VEREDITO: REPROVADO
Escopo: incompleto. RF3, RF6, RF17 e RF18 têm partes sem desenho. Nada invade tarefa futura.
Aderência à Tech Spec: a spec contradiz o PRD e o `cenarios.md` em dois pontos (B2 e B4). O que ela afirma sobre o código de hoje confere:
- 989 B de folga na base fixa e 23.999 B por tarefa;
- 23 jobs por push e limite de 197 casos por fatia;
- o salto do migrador por `when`;
- a primeira tabela da seção de dependências;
- o `vigia-pre-run` fora do git e preso ao primeiro andar.

Portão local: não se aplica (revisão de spec, sem código). Não rodei suíte nem portão. O `conferir`, que só lê, responde "nunca passou nesta árvore", o que é esperado.

## Bloqueantes

**B1. §3 e §5.1: quadro copiado conta como linha ocupada.**
- "Ocupada" vale para "qualquer quadro" de `git worktree list`. O Maestri copia o `.processo/linhas.json` para o andar que nasce da spec. O comentário de `baseDoConferir`, em `linhas.ts`, diz isso do andar de correção, e o `abrir` só apaga a cópia no andar de linha.
- A spec trata a cópia só no `avulsa.json`. Um `linhas.json` copiado prende a linha para sempre, e o `abandonar` recusa rodar naquele andar.
- **Correção:** o quadro só conta se `quadro.spec` é a branch do worktree que o guarda. Acrescentar o caso e a mutação ao RF5.

**B2. §5.4 contradiz o RF18 (e o RF10).**
- O `conferir` exige esteira verde antes de toda validação. Hoje, com uma spec só, a esteira do último commit corre enquanto o Validador trabalha (passo 8 e `validar/SKILL.md`). O desenho acrescenta a espera da esteira a toda spec que corre sozinha.
- O RF10 pede isso só de quem pousa depois.
- **Correção:** exigir a esteira verde antes da validação só quando a `develop` andou desde a abertura ou o último `trazer`. No pouso, exigir sempre. Criar o caso "uma spec só, `develop` parada, esteira correndo: valida".

**B3. §3 e §9: o Orquestrador não sabe qual é a spec dele.**
- `specs[]` só nasce na primeira `partida`. Durante toda a escrita da seguinte (RF1 a RF3), nada liga o `Orquestrador 2` à spec dele.
- Depois do `/clear`, o `contexto-inicial.sh` manda ler "o andar ativo", e o passo 2 do `/seguir` supõe um andar `spec/*` só. Com dois, ele pode ler o diário da outra e mexer nela.
- "A vigia olha só os pares das linhas" deixa de fora o `Arquiteto` e o `Validador`, que `vigia.ts` olha hoje. Na escrita, ela acordaria sempre com "ninguém trabalhando".
- Faltam ainda dois desenhos: o terminal recriado, com outro `terminalId` (borda "um Orquestrador morre"), e quem liga os pares, o Validador e o Arquiteto ao segundo Orquestrador. Sem ligação não há relatório nem `maestri list`.
- **Correção:** registrar o dono na abertura do andar, separado de `construcaoDesde`. Fazer o início de sessão dizer a spec e o caminho, definir quais terminais cada vigia olha por fase, regravar o dono ao recriar o terminal e listar as ligações.

**B4. §9 contradiz o `cenarios.md`, RF18 ("`vigia.test.ts` passa sem mudar o que afirma").**
- Esse teste afirma `.processo/limpeza.json` no térreo e `routine run Limpa o Orquestrador` no texto dos passos 6 e 9, e herda o ambiente de quem o roda. Gravar por `MAESTRI_TERMINAL_ID` o quebra, e só dentro do Maestri.
- O comando da limpeza mora no `6-tarefa.md`, lido a cada tarefa, com 1 byte de folga. "Texto novo vai ao passo 11" não resolve: o passo 6 muda, e a linha do passo 11 na tabela do `SKILL.md` também conta nos 24.000 B.
- **Correção:** dizer o nome do arquivo e da rotina do primeiro Orquestrador e o que vale sem a variável. Dizer também o que sai dos três arquivos para caber, e corrigir o cenário do RF18.

**B5. §2: passos e documentos que supõem uma spec só e não estão listados.** A tabela diz só "skills `seguir`, `criar-tasks`, `retro`, `registrar-decisao`".
- Fora da lista:
  - `validar/SKILL.md`: "o merge da `develop` pede só a esteira" contradiz a §5.4;
  - `vigia/SKILL.md`: "andar ativo";
  - `.claude/agents/arquiteto.md`: a espera do `retro.md` e o papel do `Arquiteto 2`;
  - `docs/runbook.md`, "Esteira vermelha no e2e": manda acrescentar fatia à mão em quatro lugares;
  - `docs/guia-do-desenvolvedor.md` e `README.md`: `db:gerar`.
- Dentro do `seguir`, sem dizer o que muda:
  - `SKILL.md`, passo 2: a correção vem antes de tudo;
  - passo 3: "Uma spec ou uma correção avulsa por vez";
  - passo 7: `disable "Vigia do processo"` desligaria a vigia do outro;
  - passo 8: a retro abre a próxima spec, e o pouso corre sem a vez;
  - passo 10: a avulsa usa sempre o par 1;
  - `protocolo.md`, itens 3 e 4, e `time.md`.
- `avulsa`, `segurar`, `trazer`, `conferir`, `pegar`, `soltar` e `parada` não têm passo que os chame nem teste do texto. O `criar-tasks` exige isso de comando de processo.
- **Correção:** tabela arquivo, trecho e mudança no `cenarios.md`, com o termo que o teste de texto lê.

**B6. RF3 só tem uma linha de tabela (§2), sem desenho.**
- O `estado.ts` lê uma raiz só. O `tasks.md` da atual está no andar dela, e não na branch da seguinte. Lendo só a própria branch, o caso "todas concluídas, sem retro: recusa" nunca acontece.
- "Com `estado.md`, sem `retro.md` e sem tarefa pendente" também pega a spec que ainda não tem `tasks.md`. Duas specs em escrita se recusariam uma à outra, sem saída.
- **Correção:** dizer o que se lê de qual andar e o que se lê da branch. Trocar a condição por "tem `tasks.md` com todas as tarefas concluídas, ou está pousada". Criar o caso da spec sem `tasks.md` e fazer a saída trazer o caminho dos achados.

**B7. §5.1: a correção da atual não tem prioridade (RF6).**
- O item 5 só protege **tarefa** pronta da atual. A correção de esteira vermelha ou de validação reprovada não fica registrada antes da `partida`. Com as três linhas ocupadas, a seguinte retoma a linha que soltar.
- O caso do `cenarios.md` ("a correção parte antes de tarefa de `b`") não sai de nenhum dos cinco itens.
- **Correção:** a correção de dentro da spec que não acha linha entra em `espera`, como a avulsa. O item 2 passa a contá-la. Definir a ordem entre ela e a avulsa.

**B8. §5.1 e §5.2: o banco do ambiente `n` passa de uma spec para a outra.**
- O `integracao.setup.ts` só recria o banco com `EDUCA_BANCO_NOVO=1`. O teste isolado e as mutações rodam sem isso.
- Com a linha alternando entre as specs, a migration da seguinte com `when` menor é pulada calada nesse banco. É o salto que o RF9 quer impedir, e a guarda do diário não o vê. O mesmo vale depois do `juntar`, que muda o `when` de migration já aplicada.
- **Correção:** a `partida` ou a `avulsa` que troca o dono da linha, e o `juntar`, deixam o ambiente marcado para recomeçar do zero. Criar o caso com banco.

## Recomendações

- **§5.1, quadro:** "Partem agora" deve aplicar os cinco itens. Hoje ele vem só do `distribuir` da própria spec, e o `vigia-pre-run` acorda por essa linha: a seguinte acordaria a cada 30 min por tarefa que a `partida` recusa.
- **§5.4, `trazer`:**
  - dizer o que faz quando o `pre-merge-commit` recusa (base acima do teto na soma): o git deixa o merge aberto;
  - dizer o que faz com o GitHub fora do ar;
  - pegar a trava do quadro, para não mover a spec durante um encontro.
- **§5.2, `juntar`:** atualizar também a linha `Migrations reservadas` e as citações do arquivo renomeado. Há testes que leem migration pelo nome, como `atividade.int.test.ts:375`.
- **§5.2 e §5.3, drivers:** definir a ordem por lado do merge, porque o encontro também passa por eles. Provar que o merge resolvido pelo driver passa no `ci:conferir-entregas` e no `linhas.ts conferir`, que usam `--remerge-diff`.
- **§5.3, número de D no `pre-commit`:** o PRD (§3) só abre exceção no hook para RF12 a RF14. Registrar lá a exceção do RF9.
- **§7c, censo:** sem nenhum job de e2e (o `medir` falhou), a lista de fatias fica vazia, e o `every` do `e2eVerde` responderia verde. Criar o caso.
- **§2, `prepare`:** o `instalacao.test.ts` afirma o texto exato do script. Listar a mudança.
- **§12:** a premissa dos dois terminais Maestro sustenta o RF17 e só seria provada na 11.0, de 12. Prová-la antes de gerar as tarefas.
[… 3 linhas cortadas]

## privacy-guardian · 2ª rodada · APROVADO · 2027-01-01 02:57:15 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

VEREDITO: **APROVADO** (2ª rodada, revisão de spec; nenhum bloqueante)

**Campos pessoais tocados:** nenhum. Não há tabela, rota, DTO ou log de produto (§3, §6, §7).
**Fora da tabela de dados do docs/lgpd.md:** nada.
**Autorização por objeto:** não se aplica, porque não há rota nem query.
**Logs:** limpos no desenho. `linhas.jsonl` guarda dono, linha, evento e tarefa, por 90 dias. `pergunta` e `motivo` são declarados sem dado de pessoa nem segredo (§7).
**Auditoria:** não se aplica, porque nenhuma ação sobre dado de titular existe aqui.
**Envio externo:** nenhum dado de pessoa. O `gh` só lê a esteira.
**Seed/fixture:** sintético. A saída real de `gh` e `maestri` entra recortada, sem autor, e-mail, caminho ou id de terminal. O banco recriado é só o de teste, e o módulo recusa outro endereço.

**Bloqueante da 1ª rodada: resolvido no desenho**

| Exigido | Onde está |
|---|---|
| Conferir a chave no documento inteiro, por tabela, título ou `D<n>` | §5.3: chave que não se repetia em nenhum dos lados e agora se repete vira conflito, com as duas marcadas |
| Chave do mapa é o nome do dado | §5.3: primeira célula até o primeiro `(`, `:` ou `;`. Conferi de novo: nenhuma chave se repete no `docs/lgpd.md` de hoje. No `docs/interface.md` só `A` e `B` se repetem, e já se repetiam antes, então não dão falso conflito |
| Caso de inserção distante e com uma linha no meio | `cenarios.md` B, RF11, com a mutação "conferir só o trecho em conflito" |
| Caso do mesmo nome com parêntese diferente | `cenarios.md` B, RF11, com a mutação "usar a célula inteira" |

**Recomendações da 1ª rodada:** as sete estão escritas.
- A lista das linhas do mapa no `trazer` está na §7 e na parte A.
- A fixture recortada está na abertura do `cenarios.md`.
- O `vigia-pre-run` sem caminho de usuário está no RF17.
- O `privacy-guardian` na junção e no `.gitattributes` está na §2.
- A leitura do `.gitattributes` real está no RF11.
- O texto livre e a limpeza em 90 dias estão na §7 e no RF16.
- A fórmula do prazo está na §7c, e a conta fecha: 2.623 commits dão 16 min, e 4.000 dão 17.

**Bloqueantes:** nenhum. As correções não criaram bloqueante novo para a regra 20.

**Recomendações:**
1. **`cenarios.md:114`, "clone sem ele: conflito comum".**
   - Isso só vale para inserções no mesmo ponto. Sem o driver configurado, o git usa a junção de texto padrão, e duas versões do mesmo dado em pontos distantes entram caladas. Afirmo isso pelo comportamento do git e pelo `git merge-file` da 1ª rodada; não executei de novo.
   - O caso real é o X9 pousar e ninguém rodar o `prepare` depois.
   - Sugestão: o `trazer` recusa quando o driver não está no `git config`, ou o `conferir` repete a checagem de chave no `docs/lgpd.md`, como já faz com `D<n>`. Incluir o caso com inserções distantes.
2. **§5.3, normalizar a chave.** Tirar `**`, espaço sobrando e diferença de maiúscula antes de comparar. O mapa já tem nomes em negrito (`**Tempo adicional**`, `**Contestação de questão**`), e uma spec com negrito e outra sem passariam como dados diferentes.
3. **`cenarios.md` B, faltam dois casos.** Um prova que o `trazer` imprime as linhas que entraram no `docs/lgpd.md`. O outro prova que o `guardioes-por-caminho.ts` pede o `privacy-guardian` para `juncao-de-documento.ts` e para o `.gitattributes`. Hoje os dois estão prometidos na Tech Spec sem teste que os segure.

Não rodei suíte nem portão e não alterei arquivo do repositório. Um comando meu, um ensaio de junção em repositório temporário, foi recusado pelo hook por trocar o `core.hooksPath`. Não insisti, e segui só com leitura.

## tenancy-guardian · 2ª rodada · REPROVADO · 2027-01-01 02:57:53 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

VEREDITO: **REPROVADO** (1 bloqueante novo)

**Tabelas verificadas:** nenhuma tabela nova (§3). Li as 83 migrations de `packages/core/drizzle/`. Não há RLS, view, enum nem domínio, então colunas, restrições, índices, gatilhos e funções cobrem o que existe hoje.

**Queries verificadas:** nenhuma query, rota ou repository de produto. O preparo do banco só lê `drizzle.__drizzle_migrations` no ambiente do próprio checkout e recusa outro endereço.

**Teste de isolamento:** presente e efetivo no desenho para restrição, coluna e índice. Para função e gatilho, a única defesa determinística não tem critério de passagem (bloqueante abaixo).

| Exigido na 1ª rodada | Situação |
|---|---|
| (a) Teste permanente do banco das migrations contra o esquema do código | Resolvido: §5.2, defesa 2; §6 |
| (b) `juntar` recusa o mesmo objeto refeito pelas duas specs | Recusa, mas sem saída definida |
| (c) Três casos com mutação | Resolvido: `cenarios.md` B, RF9, linhas da FK composta, do check refeito e do `juntar` recusa |
| Recomendações: `prevId` de todas, banco recriado, valor do `when`, nomes antigos | Atendidas |

O arquivo de diferenças aceitas não abre buraco: guarda os dois textos, reprova diferença nova e sobra, e mora em `packages/`, que pede os quatro guardiões. A recriação do banco também está correta: `juntar` muda o `created_at`, e editar o `.sql` muda o `hash`.

**Bloqueantes:**

1. **`tasks/prd-specs-em-paralelo/techspec.md:93-95`, `cenarios.md:27` e, na parte B, a linha do RF9 "`juntar` recusa": a recusa por objeto refeito não tem como ser satisfeita.**

   **O que está errado:**
   - A condição é "uma própria e uma que chegou refazem a mesma restrição, índice, função ou gatilho". O remédio escrito é "a própria passa a levar a soma".
   - Depois da soma, a própria continua refazendo o mesmo objeto. Lido como está, o `juntar` recusa para sempre, e nenhum caso da parte B o prova passando.
   - O caso é comum. `auditoria_rotina_so_nas_acoes` é criada ou refeita em quatro migrations (`0036`, `0056`, `0060`, `0069`), e `auditoria_escola_ou_operacao_global` em três (`0029`, `0052`, `0079`). Há funções refeitas na `0023`, `0071`, `0073` e `0077`.

   **Por que toca o isolamento:**
   - Restrição que perdeu a soma ainda fica vermelha na defesa 2. Função e gatilho não, porque só existem nas migrations e a referência deles é a linha do arquivo de diferenças.
   - Se as duas specs mudam essa linha, o merge dá conflito. Resolvido com o texto só da própria, banco e arquivo batem, e tudo fica verde sem o que a outra pôs.
   - Ali o `juntar` é a única defesa. Sem critério escrito, quem implementa inventa um desvio, ou quem usa renumera à mão e pula a checagem. As funções que exigem usuário e equipe da mesma escola (`exigir_usuario_da_escola`, `exigir_equipe_da_escola`) são desse tipo.

   **Correção exigida:**
   - (a) Dizer na §5.2 e na parte A quando o `juntar` aceita. Exemplo: a própria declara no `.sql`, por objeto, qual migration da `develop` ela somou, e o `juntar` só passa se a declaração citar a última que refez aquele objeto. Outro mecanismo serve, desde que seja conferível e fique no diff que os revisores leem.
   - (b) Acrescentar ao RF9 os casos com mutação: soma declarada passa; sem declaração, recusa; declaração que cita migration anterior à última que refez o objeto, recusa.

**Recomendações:**

- **§5.2, conteúdo do último snapshot:** o texto diz que o `juntar` refaz número, `when`, `id` e `prevId`, mas não diz mais que refaz o conteúdo do último snapshot. A guarda e o caso "`db:gerar` responde que não há mudança" dependem disso.
- **§5.2, faixa depois do `juntar`:** se uma avulsa pousa com migration, a atual renumerada pode cair na faixa reservada da outra spec, e o `conferir` recusa. Mandar o `juntar` pular a faixa aberta da outra.
- **Parte A, diferenças aceitas:** a chave do objeto deve levar a tabela, porque nome de restrição só é único dentro dela. Nas colunas, dizer que se comparam tipo, nulidade e valor padrão.
- **Parte A, diferenças aceitas:** registrar o motivo de cada linha no próprio arquivo, para a revisão de uma linha nova não depender da memória da sonda.

## test-engineer · 2ª rodada · REPROVADO · 2027-01-01 02:59:09 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

VEREDITO: REPROVADO

Das 13 exigências da 1ª rodada, 11 estão resolvidas. B3 e B13 estão resolvidas só em parte: quatro mutações não derrubam o caso pelo resultado. Há também oito cláusulas da Tech Spec sem caso. Todas as correções cabem em linhas do `cenarios.md`. Não rodei suíte nem portão e não alterei arquivo.

**Cenários exigidos:** RF1 a RF19, os casos de borda da seção 7 do PRD, as corridas da parte C, o ensaio do RF19 e um caso por cláusula nova da Tech Spec.

**Cobertos** (linhas do `cenarios.md`)

| Exigência | Situação |
|---|---|
| B1, correção da atual | Resolvido: linhas 77 e 78; §5.1 "Correção" |
| B2, colisão que prendia a linha; RF7 nos dois sentidos | Resolvido: 72 e 83 |
| B3, corridas | **Parcial:** ordem e mutação corrigidas, menos nas linhas 174 e 181 |
| B4, reinício, sem candidata, a seguinte pousa antes | Resolvido: 56, 68, 69 e 106 |
| B5, driver de documento | Resolvido: 110 e 111 |
| B6, migrations | Resolvido: 89 a 91 e 94 |
| B7, teto e D no merge | Resolvido: 100, 118 e 120 |
| B8, pouso | Resolvido: 107, 108 e 177 |
| B9, prazo do HEAD | Resolvido: 127 |
| B10, recusas da parte A | Resolvido pela linha 148, com a recomendação 1 |
| B11, motivo do intervalo parado | Resolvido: 134 |
| B12, vigia e relatórios | Resolvido: 138 a 140, 142 e 146 |
| B13, ensaio | **Parcial:** as etapas cobrem RF5 a RF11, mas as mutações das etapas 1 e 3 não servem |

**Bloqueantes**

**1. Mutações que não derrubam o caso pelo resultado** (`tasks/prd-specs-em-paralelo/cenarios.md`)

- **1a. Linha 155, ensaio, etapa 1: "`abrir` de `b` sem gravar o registro".**
  - Pela §5.1, quadro sem registro vale como o mais novo. Então `b` continua a seguinte, as linhas contam igual e o ensaio inteiro fica verde.
  - Correção: trocar por "`abrir` de `a` sem gravar `construcaoDesde`". Aí `b` vira a atual e a etapa 3 cai.
- **1b. Linha 157, ensaio, etapa 3: "`encontro` sem reler a espera".**
  - Na parte A (linha 19), o `encontro` só pega a trava do quadro e não lê a espera. Quem decide é a partida, e a mutação não tem onde ser aplicada.
  - Correção: usar "a que recebe linha não sai da `espera`", que recusa a partida seguinte. A alternativa é dizer na parte A que o `encontro` lê a espera e afirmar o texto dele.
- **1c. Linhas 174 e 181, corridas: o comando mutado não entra na fila da trava.**
  - Na 174, a mutação "gravar sem a trava" contradiz a regra da linha 168. O teste espera ver o comando em `/proc/locks`, e a mutação cai por prazo. Correção: "ler antes da trava", com a partida primeiro na fila, sendo ela a de uma correção que sai da `espera`.
  - Na 181, o `trazer` sem trava também nunca aparece na fila. Correção: escrever que o teste espera o `trazer` **entrar na fila ou terminar** antes de soltar o sinal. Assim o que cai é o HEAD final sem os dois trabalhos.
- **1d. Linha 76, duas correções em espera.**
  - Com uma linha livre, "contar a espera inteira" também recusa a segunda, e o resultado escrito não muda.
  - Correção: afirmar também que **a primeira recebe a linha**. Acrescentar a mutação "ignorar a espera para quem já está nela", que é a que deixa a segunda passar.

**2. Cláusulas da Tech Spec sem caso** (`tasks/prd-specs-em-paralelo/techspec.md`; cada item precisa de caso e mutação)

- **2a. §7c, linhas 159 e 160, GitHub fora do ar.**
  - O `trazer` segue, e o `conferir` exige o portão completo local. Nenhum caso cobre isso.
  - A parte A (linhas 28 e 30) só diz que esteira ausente recusa. Falta separar "o `gh` não respondeu" de "não há execução".
  - Casos: `gh` com erro, o `trazer` segue; `conferir` sem carimbo local recusa, e com ele passa.
- **2b. §7c, linha 152, "andar apagado não conta" na `espera`.** Sem essa cláusula, uma correção cujo andar foi desfeito segura uma linha das duas specs para sempre. Caso: avulsa em espera, andar removido, e a tarefa parte.
- **2c. §5.1, linhas 73 e 74, "quadro sem registro vale como o mais novo".** A linha 67 só prova que ele conta nas linhas. Caso: `a` registrada e `b` com quadro e sem registro; `a` é a atual. Mutação: tratá-lo como o mais antigo.
- **2d. §5.1, linha 74, "o encontro diz qual Orquestrador avisar".** Também faltava na 1ª versão, e eu não apontei. Sem isso, a linha solta por uma spec só chega à outra pela vigia. Caso: o encontro de `b` com tarefa de `a` pronta cita o Orquestrador de `a`.
- **2e. §7c, linha 154, vez presa.** Faltam o aviso depois de 1 h e a saída por comando de qualquer andar, que é o que destrava a vez quando um Orquestrador morre. Dizer também qual comando dá o aviso.
- **2f. §5.3, linha 107, título repetido.** Os casos provam a chave de tabela (111) e o `D<n>` (100). Tirar "ou título" da conferência passa verde, e o `docs/modelo-de-dados.md` é organizado por títulos. Caso: a mesma seção inserida pelos dois em pontos distantes é conflito.
- **2g. §2, linha 30, e §7, linha 138, proteção do mapa da LGPD.** Faltam dois casos:
  - o `guardioes-por-caminho.ts` pede o `privacy-guardian` para o `juncao-de-documento.ts` e para o `.gitattributes`;
  - o `trazer` imprime as linhas que entraram no `docs/lgpd.md`.
- **2h. §5.2, item 3 (linha 91), quem chama o `banco-do-ambiente`.** A linha 98 prova o módulo, mas nenhum caso prova que o `integracao.setup.ts` e o `tools/ci/e2e.ts` o chamam. Sem a chamada, a migration volta a ser pulada calada. Caso: um por chamador, com a mutação de tirar a chamada.

**Recomendações**

1. **Linha 148 ("todos"):** ao gerar as tarefas, abrir essa linha em um caso e uma mutação por recusa. Nomear o `validar` sem a `develop` no HEAD, que é a prova escrita do RF10 no PRD.
2. **Linha 79:** `b` precisa partir antes de `a`, e depois `a` ter tarefa pronta. Só com "`b` abriu", a mutação deixa as duas sem registro, e o resultado depende do desempate, que a spec não define.
3. **Linha 94:** incluir o índice refeito pelas duas, que a §5.2 lista. Nas linhas 96 e 97, nomear a mutação "tirar os gatilhos".
4. **§5.2 e parte A, linha 30:** a Tech Spec diz que o `pouso.ts conferir` recusa faixa cruzada, e a parte A não lista essa recusa.
5. **Linha 178:** escrever "ler o `tasks.md` de `a` na branch de `b`". "Fora da branch" é ambíguo, e a leitura do disco não cairia nessa corrida.
6. **Linha 182:** dizer qual comando fica preso com a trava da máquina, que dura milissegundos. Um `git` falso no `PATH`, chamado sob ela, serve.
7. **RF12:** faltam um caso do aviso de folga abaixo de cinco linhas e um de commit que só altera `.claude/rules/`.
8. **Ensaio:** na etapa 4, pedir os dois números de D antes de qualquer spec escrever o seu no disco. Na etapa 7, dizer quem põe a linha nova na `develop` depois da etapa 6; a avulsa da etapa 3 serve.
9. **Linha 105:** acrescentar a mutação para o arquivo alheio ("mandar validar sempre que veio código").
10. **Correção pedida duas vezes:** um caso em que a mesma correção já em `espera` pede de novo, sem duplicar nem perder o lugar.
11. **`trazer`:** um caso em que o último commit da `develop` é só documento, sobre código verde, e o merge acontece.

## infra-guardian · 2ª rodada · REPROVADO · 2027-01-01 02:59:12 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

```
VEREDITO: REPROVADO
Caminho quente tocado: nenhum (processo, esteira e ferramenta de migration)
Rate limit: não se aplica
Fila e prioridade: ok
Concorrência: corrida em tasks/prd-specs-em-paralelo/techspec.md:118 (pouso da avulsa fora da vez)
Índice e paginação: não se aplica
Degradação de IA: não se aplica
Migration: compatível (cadeia prevId resolvida no desenho; o diário de hoje, 83 entradas, já cumpre a guarda)
Métrica e alerta: não se aplica
```

Li também `linhas.ts`, `compose.ts`, `fila-de-carga.ts`, `integracao.setup.ts`, `migrate.ts`, o `git diff HEAD` e a ajuda do `maestri floor land`. Não rodei suíte nem portão e não alterei arquivo.

**Os seis bloqueantes da 1ª rodada**

| # | Situação |
|---|---|
| 1. Quadro copiado | Resolvido (§3, `techspec.md:45`; caso em `cenarios.md:65`) |
| 2. A seguinte virar a atual | Resolvido (§5.1, `techspec.md:73`; caso em `cenarios.md:79`) |
| 3. `pegar` com conferência velha | Resolvido entre duas specs (`techspec.md:118`, `cenarios.md:177`). Reaberto pela avulsa: bloqueante 1 |
| 4. Travas por comando | Resolvido. A ordem fila → Q → M não fecha ciclo: nenhum comando com M na mão pede Q, e o `encontro` não pega M |
| 5. Estados sem saída | Parcial: `paradas` e `soltar --pousou` ok; a saída da vez do pouso se contradiz. Bloqueante 2 |
| 6. Cadeia `prevId` | Resolvido (§5.2, `techspec.md:86` e `93`; casos em `cenarios.md:88`, `90`, `92` e `93`) |

**Bloqueantes:**

1. **`techspec.md:111-119` (§5.4) e `cenarios.md:210`: a correção avulsa pousa sem tomar a vez.**
   - **Errado:** a versão anterior da §5.4 dizia "A avulsa usa a mesma vez", e a frase saiu nesta rodada. O passo 10 só manda pedir a linha e soltá-la no pouso. Com dois Orquestradores, um pousa a avulsa entre o `pegar` de `b`, que já conferiu com a vez na mão, e o `land` de `b`. A `develop` passa a ter uma soma que nenhuma esteira viu. É a corrida do meu bloqueante 3, por outro ator, e contraria o RF10 ("o pouso é um de cada vez").
   - **Correção:**
     - Devolver a regra à §5.4: a avulsa usa `pegar` e `soltar`, com `dona` igual ao slug.
     - Dizer o que o `conferir` exige num andar `correcao/<slug>`.
     - Pôr os dois comandos na linha do passo 10 da parte E, com o termo no teste.
     - Acrescentar o caso na parte C: avulsa e spec pedindo a vez, com uma recusada.

2. **`techspec.md:154-155` (§7c) contra `cenarios.md:31-32` (parte A): a vez do pouso pode ficar sem saída.**
   - **Errado:**
     - A §7c diz que a vez "sai por comando de qualquer andar", mas a parte A recusa "`soltar` sem a vez", e o comando não recebe de quem é a vez.
     - O caso é do caminho normal. O `soltar --pousou` vem depois do push (`cenarios.md:108`), e o `maestri floor land` tem `--keep-floor`, o que indica que por padrão desfaz o andar. O comando roda então no térreo, na `develop`, sem spec para deduzir.
     - Se ele recusa, `b` segue com a vez e em `specs`, e a outra spec não pousa.
     - O `dono --tirar` também não serve de saída: a linha dele recusa quando "a spec não tem andar".
   - **Correção:**
     - `soltar` e `soltar --pousou` recebem a dona (`pouso.ts soltar <func|slug> [--pousou]`) e funcionam no térreo, com ou sem o andar dela.
     - A recusa passa a ser "a vez não é de <dona>". Escrever o mesmo para `validar --fim`.
     - `dono --tirar` aceita spec sem andar e solta também a vez e a espera dela.
     - Spec sem andar nunca conta como a atual.
     - Casos: `soltar --pousou` no térreo com o andar já desfeito, inclusive na etapa 5 do ensaio, e vez presa de spec cujo andar sumiu.

**Recomendações:**

- **`abrir`, `cenarios.md:17`:** "M só para gravar" deixa ler que o item 1 é conferido antes da trava. Diga que a conferência e a gravação do quadro ficam na mesma posse de M, com a corrida `abrir` de `b` e `partida` de `a` na mesma linha. O `abrir` da seguinte também deveria obedecer aos itens 2 e 5: hoje ele ocupa a última linha durante o `npm ci`, à frente da atual e da espera.
- **`maquina.json`:**
  - Exigir gravação por renomeação, como `gravarQuadro`. O quadro e o `encontro` o leem sem M, e arquivo pela metade é recusa em todos os comandos.
  - A recusa por arquivo ilegível ou por pasta sumida deve dizer a saída (`git worktree prune`, no segundo caso). O `floor delete` já respondeu timeout e apagou assim mesmo.
  - Definir o desempate de dois quadros sem registro. Como "o mais novo" vale para os dois, cada um pode esperar o outro.
- **Recriação do banco, `cenarios.md:48`:**
  - Dizer que cai o projeto compose inteiro, com os volumes. O e2e deixa API e worker de pé, presos ao banco antigo, e a fila do Redis guarda job dele.
  - Dizer que banco vazio, sem a tabela do Drizzle, é prefixo.
  - O ambiente 0 é dividido pelos dois andares de spec e pelo térreo, e não tem dono. A recriação automática pode apagar o banco no meio da validação da outra. Recusar no 0 enquanto a vez do Validador for de outra.
- **`espera`:** um caso para o mesmo slug pedido duas vezes, que mantém a posição e não duplica. Outro para a morte entre gravar o quadro e tirar da espera: quem já tem linha não conta.
- **`segurando[]`:** o `gravarLinha` de hoje regrava só `spec` e `linhas`, e apagaria o campo na partida seguinte. Acrescentar o caso "segurar, partir outra, continua segurada".
- **`linhas.jsonl`:** é "só acrescenta", mas registro de mais de 90 dias sai. Dizer quem poda e sob que trava: o `encontro` acrescenta sem M, e a poda pode perder a linha dele.
- **`parada`:** dizer se o `maestri floor status` roda com M na mão. Ele fala com programa externo, e a posse prometida é de milissegundos. Fora da trava, duas paradas podem se publicar fora de ordem.
- **Reserva de migration:** avulsa sem spec pega "o maior mais um", que cai na faixa da atual. O `juntar` empurra as próprias e pode entrar na faixa da outra, e o `conferir` recusa. Mandar os dois pularem faixa aberta.
- **Parte A:** falta a linha do `linhas.ts fechar` (Q), que apaga o quadro.

## revisor-geral · 2ª rodada · REPROVADO · 2027-01-01 02:59:33 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

VEREDITO: REPROVADO
Escopo: incompleto. RF3, RF10 e RF17 ainda têm trechos sem desenho. Nada invade tarefa futura.
Aderência à Tech Spec: Tech Spec, cenários e PRD ainda se contradizem em quatro pontos (abaixo). Nenhuma correção mudou o texto de um critério de aceite. Uma cláusula que sustentava o RF10 saiu sem registro (N4).
Portão local: não se aplica (spec sem código). O `conferir` responde "nunca passou nesta árvore", o que é esperado. Não rodei suíte nem portão.

**Situação dos bloqueantes da 1ª rodada**

| Item | Situação |
|---|---|
| B1, quadro copiado | Resolvido (§3, §5.1, cenários RF5) |
| B2, esteira antes da validação | Resolvido (§5.4, cenários RF10 e RF18) |
| B3, o Orquestrador e a spec dele | Parcial, ver N1 |
| B4, limpeza e nomes | Parcial, ver N2 |
| B5, skills, papéis e documentos | Parcial, ver N5 |
| B6, RF3 | Parcial, ver N3 |
| B7, correção da atual | Resolvido (`espera`, item 2) |
| B8, banco do ambiente | Resolvido (§5.2, defesa 3) |

## Bloqueantes

**N1. `cenarios.md:203`: depois do primeiro pouso, um Orquestrador assume a spec do outro.**
- O passo 2 diz "com dois andares `spec/*`, a funcionalidade é a do seu registro; **com um, como hoje**". Hoje, um andar só quer dizer "é a minha".
- Quando `a` pousa, `soltar --pousou` a tira do registro e sobra o andar de `b`. O `Orquestrador` passa pelo `/clear`, lê o passo 2 e assume `b`, que é do `Orquestrador 2`. Com `b` pousando antes, acontece o inverso.
- Todo par de specs termina nesse estado. Ele viola o RF17 e o §4 do PRD ("não pode mexer em linha, andar ou `estado.md` da outra").
- **Correção:**
  - Decidir pelo dono registrado, e não pela contagem de andares. Andar com outro dono não é seu; andar sem dono vale como hoje.
  - Dizer o que faz o Orquestrador cuja spec pousou (retro, esteira da `develop`, próxima spec) e o que o início de sessão mostra a ele.
  - Criar o caso "`a` pousou e só `b` está aberta: o terminal de `a` não recebe `b`", nos dois sentidos.

**N2. `cenarios.md:206` contra `techspec.md:179-181`: a limpeza do `Orquestrador 2` limpa o primeiro.**
- A parte E manda deixar o texto da limpeza do passo 6 "como está". Esse texto grava em `limpeza.json` e roda `maestri routine run "Limpa o Orquestrador"`, que é a rotina do primeiro.
- O `SKILL.md` diz que, por tarefa, bastam ele, o `protocolo.md` e o passo 6. A variante com `2` só aparece no passo 11, que ninguém manda ler a cada tarefa. O início de sessão diz só a spec e o andar.
- Resultado: o `Orquestrador 2` digita `/clear` no outro terminal e nunca limpa o próprio. O caso do RF17 (`cenarios.md:137`) só olha o arquivo, e não pega isso.
- **Correção:**
  - Dar ao `Orquestrador 2` o comando dele onde ele o lê a cada tarefa: uma linha no passo 6, fora do bloco `bash`, ou o aviso de início de sessão.
  - Criar o caso que confere qual rotina é disparada por cada dono.

**N3. `techspec.md:123-124` e `cenarios.md:60`: o RF3 não diz de onde sai "pousada".**
- As duas fontes declaradas são o andar da outra e a branch de quem pede. Depois do pouso, `a` saiu do registro e o andar dela pode não existir.
- A branch de `b` nasceu antes do pouso e não tem `tasks/prd-a/`. Conferi na `develop`: a pasta da X9 também não está lá, porque só chega no pouso.
- Sem outra fonte, o comando não acha spec nenhuma e responde "pode". É a sequência normal entre o pouso e a retro, e o PRD manda recusar.
- **Correção:**
  - Ler as specs pousadas da `develop` (`estado.md` sem `retro.md` na branch de quem pede).
  - Fixar no caso da linha 60 que o andar de `a` foi apagado e que a branch de `b` não tem a pasta de `a`. Mutação: olhar só a branch e os andares.

**N4. `techspec.md:111-119`: a correção avulsa deixou de tomar a vez do pouso.**
- A versão anterior dizia "A avulsa usa a mesma vez". A frase saiu, e a "Rodada 1" não registra a mudança. O passo 10 da parte E (`cenarios.md:210`) também não chama `pegar`.
- Sequência: `b` pega a vez e confere; o outro Orquestrador pousa uma avulsa e faz o push; `b` pousa sobre uma `develop` que não conferiu. A soma entra sem esteira, contra "o pouso é um de cada vez" (RF10).
- **Correção:**
  - Devolver a regra à §5.4 e definir `conferir`, `pegar` e `soltar` para `correcao/<slug>`.
  - Pôr os comandos no passo 10, com o termo do teste.
  - Criar o caso "avulsa tenta pousar com a vez de `b`: recusada", e o inverso.

**N5. `cenarios.md`, parte E: três lugares ainda supõem uma spec só.**
- **`retro/SKILL.md:26`:** manda publicar `maestri floor status "Arquiteto 2: …"` no térreo, e a linha 215 da parte E só troca o `tempo`. A retro de `a` corre enquanto o outro Arquiteto pergunta sobre `b`, e o status dela apaga a parada dele. Isso contradiz o caso do RF17 em `cenarios.md:143`.
- **O mesmo arquivo:** prende a retro ao terminal `Arquiteto 2`. O PRD (§4) a dá ao Arquiteto que ficou livre.
- **Papéis:** `cenarios.md:142` testa que Implementador, Mesa, Arquiteto e Validador respondem ao nome do `PEDIDO`, mas a parte E não lista os arquivos.
  - `implementador.md`, `validador.md` e `corrigir/SKILL.md:164` dizem só "ao Orquestrador".
  - O Validador e os pares atendem as duas specs, então o relatório pode ir ao errado.
- **Correção:** acrescentar essas linhas à parte E, com o termo de cada teste: `maquina.ts parada` na `retro`, e "o nome que veio no `PEDIDO`" nos papéis e no `corrigir`.

## Recomendações

- **Orçamento dos 24.000 B (`cenarios.md:204`):** o parágrafo que sai libera 334 B, e a folga hoje é de 1 B. Nesse espaço precisam caber a linha do passo 11, a regra do dono, as mudanças do `protocolo.md`, o `PEDIDO de comando` e a correção do N2. Indique já um segundo corte.
- **`abrir` (`cenarios.md:17`):**
  - "M só para gravar" não diz que a conferência da linha livre é feita com a trava na mão. Falta a corrida de dois `abrir` na mesma linha.
  - O `abrir` da seguinte não obedece à espera nem à prioridade da atual, e prende a linha durante o `npm ci`.
- **`techspec.md:30`:** pedir o `privacy-guardian` na junção muda o que o hook do commit exige, e o §3 do PRD só abre exceção para RF12 a RF14. Registre a exceção.
- **GitHub fora do ar:** na §7c o `trazer` segue, e na parte A a esteira ausente é recusa. Diga como se distinguem e crie o caso.
- **Vigia:** "com uma spec só, o time todo" faz a vigia de `b` contar o Arquiteto da retro de `a` como alguém trabalhando.
- **`README.md`, "Como o fluxo funciona":** ainda descreve um time de cinco caixas e uma tarefa por vez.
- **`docs/processo-sem-maestri.md`:** não diz como registrar o dono sem `MAESTRI_TERMINAL_ID`.
- **`techspec.md:195`:** cita a tarefa 6.0, mas a lista de tarefas saiu do texto.

Arquivos lidos para estes achados, em ``:
- `tasks/prd-specs-em-paralelo/`: `prd.md`, `techspec.md`, `cenarios.md`, `revisao-spec.md`
- `.claude/skills/`: `seguir/`, `retro/SKILL.md`, `corrigir/SKILL.md`
- `.claude/agents/` e `.claude/hooks/contexto-inicial.sh`
- `tools/processo/`: `linhas.ts`, `vigia.ts`, `estado.ts`

## tenancy-guardian · 3ª rodada · APROVADO · 2027-01-01 03:02:44 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

VEREDITO: **APROVADO**

**Tabelas verificadas:** nenhuma tabela nova (`techspec.md` §3). Reli o SQL de `packages/core/drizzle/` só para ver as formas de refazer restrição, índice, função e gatilho em uso hoje.

**Queries verificadas:** nenhuma query, rota ou repository de produto. O preparo do banco só lê `drizzle.__drizzle_migrations`, no ambiente do próprio checkout, e recusa outro endereço.

**Teste de isolamento:** presente e efetivo, no desenho. Restrição, coluna e índice caem na defesa 2 do §5.2. Função e gatilho caem no `juntar`, que agora tem critério de passagem e de recusa.

| Exigido na 2ª rodada | Situação |
|---|---|
| (a) Quando o `juntar` aceita objeto refeito pelas duas | Resolvido. O §5.2 e a parte A aceitam com `-- soma: <objeto> de <migration>` no `.sql`, citando a última que o refez. A linha fica no diff que os revisores leem. |
| (b) Casos com mutação | Resolvido em `cenarios.md:109-110`. Sem `-- soma:`, recusa. Citando a última, passa. Citando uma anterior, ou outro objeto, recusa. A mutação "aceitar qualquer declaração" derruba os dois últimos. |
| Recomendações da 2ª rodada | Atendidas: conteúdo do último snapshot, faixa da outra spec pulada, chave com a tabela, o que se compara na coluna e o motivo por linha. |

As correções não criaram bloqueante novo para a regra 10:
- O `juntar` não é pulado em silêncio. Migration que chega da `develop` deixa o `prevId` da própria errado, e a guarda do diário reprova até ele rodar.
- Se outra migration refizer o mesmo objeto num `trazer` seguinte, a soma antiga deixa de citar a última, e o `juntar` volta a recusar.

**Bloqueantes:** nenhum

**Recomendações** (para o documento da tarefa de migrations):

- **§5.2, "uma que chegou":** definir como o `juntar` descobre quais chegaram. Ele roda depois do merge, quando o merge-base já é a própria `develop`. Calculado por ali, o conjunto sai vazio e a recusa nunca dispara. O `prevId` da primeira própria, ainda não refeito, diz de onde ela partiu. Vale um caso com merge de verdade, e não só com a lista pronta.
- **`cenarios.md:27`, o que conta como "refazer":** dizer que inclui `DROP` sem recriar e `RENAME`. As migrations `0048`, `0068` e `0072` refazem índice criando com outro nome e renomeando. A defesa 2 ainda pega o índice, mas a remoção de função ou gatilho que a outra spec refez só é pega pelo `juntar`.
- **`-- soma: <objeto>`:** levar a tabela no nome de restrição e de gatilho, como já faz a chave das diferenças aceitas, porque esses nomes só são únicos dentro da tabela.
- **§6:** citar também a recusa do `juntar`. Para função e gatilho, é ela que protege, e o texto só cita as defesas 1 e 2.

Arquivos auditados:
- `tasks/prd-specs-em-paralelo/techspec.md`
- `tasks/prd-specs-em-paralelo/cenarios.md`

## infra-guardian · 3ª rodada · REPROVADO · 2027-01-01 03:03:48 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

Os dois bloqueantes da 2ª rodada estão resolvidos. As correções desta rodada deixaram dois estados sem saída; o segundo vem da minha própria recomendação sobre o `abrir`.

```
VEREDITO: REPROVADO
Caminho quente tocado: nenhum (processo, esteira e ferramenta de migration)
Rate limit: não se aplica
Fila e prioridade: problema (a correção em `espera` não consegue abrir a linha que é dela)
Concorrência: protegida (ordem fila → Q → M sem ciclo; conferência e gravação na mesma posse)
Índice e paginação: não se aplica
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: não se aplica
Bloqueantes: 2, abaixo
Recomendações: 5, abaixo
```

Conferi por leitura, também contra `linhas.ts`, `compose.ts` e os passos 3, 6, 8 e 10. Não rodei suíte nem portão e não alterei arquivo.

## O que eu exigi na 2ª rodada

| Item | Situação |
|---|---|
| Avulsa na vez do pouso | Resolvido: `techspec.md:119`, `cenarios.md:30-31`, `122`, `205`, `241`. Falta como ela traz a `develop` (bloqueante 1) |
| Saída da vez com a dona | Resolvido: `techspec.md:117` e `156`, `cenarios.md:29`, `31`, `32`, `123`, `124`, `188` |
| `abrir` sob a trava | Corrida resolvida (`cenarios.md:17`, `203`). O item 2 aplicado a ele criou o bloqueante 2 |
| Gravação por renomeação | Resolvido (`cenarios.md:36-38`) |
| Recriação do banco do ambiente | Resolvido (`cenarios.md:55-59`, `115`). O ambiente 0 é o projeto `educa-teste`, separado do de desenvolvimento |
| `linhas.jsonl` | Resolvido: grava e poda sob M (`cenarios.md:42-43`) |

## Bloqueantes

**1. `techspec.md:112` e `119`, `cenarios.md:28`, `30` e `241`: a avulsa que conserta a `develop` vermelha pode não ter como pousar.**
- **Errado:**
  - O `conferir` da avulsa passou a exigir a `develop` local e a do GitHub no HEAD. Nenhum texto diz como ela traz a `develop`: o §5.4 e o passo 10 só citam `conferir`, `pegar` e `soltar`.
  - Se for pelo `trazer`, ele recusa com a esteira da `develop` vermelha. Sequência:
    1. `a` pousa e a `develop` fica vermelha.
    2. A correção abre o andar dela.
    3. O Arquiteto faz na `develop` o commit da retro, como fez na F7 (`0101cf3d`, `0c0e9e6c`).
    4. O `conferir` recusa a avulsa, porque falta a `develop`, e o `trazer` também, porque ela está vermelha.
  - `b` também não traz a `develop` até ela ficar verde, então tudo para. A única saída é um merge à mão que nenhum passo descreve.
  - A etapa 7 do ensaio depende disso: a avulsa da etapa 3 pousa depois de `a`.
- **Correção:**
  - Dizer no §5.4 e na parte A que `trazer` vale em `correcao/<slug>` e que ali a esteira vermelha da `develop` avisa e não recusa. O `conferir` já exige a esteira verde sobre a soma.
  - Pôr o `trazer` no passo 10 da parte E e no caso de texto de `cenarios.md:132`.
  - Acrescentar o caso: `develop` vermelha com commit de documento novo; a avulsa traz e pousa, e a spec segue recusada. Mutação: a mesma recusa para as duas.

**2. `techspec.md:59-62`, `cenarios.md:17` e `93`: a correção da atual em `espera` não consegue a linha que ela ainda não abriu.**
- **Errado:**
  - A `partida` recusa linha que não está aberta no quadro da spec (`tools/processo/linhas.ts:571`), e a spec só abre linha conforme precisa.
  - Caso: `a` abriu as linhas 1 e 2, e a 3 é de `b`. Uma correção de `a` entra em `espera`, e a 3 se solta.
    - `partida 3 correcao:x` recusa, porque a linha não está aberta.
    - `abrir 3` recusa pelo item 2: há uma linha livre e uma correção em espera. O comando não recebe de quem é o pedido, e o texto não trata a dona da espera.
  - A linha fica parada, e nenhuma tarefa de `a` ou de `b` a leva. Com três correções de `a` em espera, as três livres não bastam, e o `abrir` recusa sempre.
  - O único desvio é o `--desistir`, que perde o lugar. Isso contraria o PRD §7 ("espera a primeira que terminar, na frente de tarefa nova").
- **Correção:**
  - No item 2, o `abrir` da spec que tem correção em `espera` conta só quem está à frente da primeira correção dela.
  - Dizer que a `partida` de correção em linha não aberta também entra em `espera` quando não há linha livre. Se houver, a recusa manda abrir.
  - Dois casos:
    - Correção de `a` em 1º, linha 3 livre e nunca aberta por `a`: `abrir` e `partida` passam. Mutação: contar a espera inteira no `abrir`.
    - Avulsa em 1º e correção de `a` em 2º, com uma linha livre: o `abrir` de `a` é recusado. Mutação: ignorar a espera para quem está nela.

## Recomendações

- **`pegar` de novo pela mesma dona:** dizer que confere outra vez e regrava o commit. Se o processo morre entre tomar a vez e conferir, ela fica com um commit que ninguém conferiu.
- **`abrir` recusado:** dizer que `construcaoDesde` só é gravado depois que os itens 1, 2 e 5 passam.
- **`parada`:** o `maestri floor status` roda sob M por até 5 s, e a §7c promete posse de milissegundos. Acertar o texto da §7c.
- **`techspec.md:42`:** "só acrescenta" contradiz a poda de 90 dias. Trocar por "grava e poda sob M".
- **Commit na `develop` com a vez do pouso tomada:** retro e decisão entram na `develop` local sem a vez. Dizer no passo 11 que esperam o `soltar`, ou que o `land` confere antes se a ponta da `develop` ainda é a que o `pegar` viu.

## test-engineer · 3ª rodada · REPROVADO · 2027-01-01 03:03:52 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

VEREDITO: REPROVADO

Os doze itens da 2ª rodada (1a a 1d, 2a a 2h) foram atendidos. O 1b traz uma ressalva, e o 2d ficou coberto pela metade. As mutações novas derrubam o caso pelo resultado. Restam três cláusulas escritas sem caso, e a primeira também tem um furo de desenho. Cada uma se resolve com uma linha no `cenarios.md`; a primeira pede também um campo na §3. Não rodei suíte nem portão e não alterei arquivo.

**Cenários exigidos:** os itens 1a a 1d e 2a a 2h, e um caso com mutação por cláusula nova da Tech Spec e da parte A.

**Cobertos** (linhas do `cenarios.md`)

| Item | Situação |
|---|---|
| 1a, ensaio, etapa 1 | Resolvido (184): sem `construcaoDesde`, `a` vale como a mais nova, e a etapa 3 cai |
| 1b, ensaio, etapa 3 | Resolvido com ressalva (186): a mutação cai, mas só na etapa 8 (recomendação 1) |
| 1c, corridas | Resolvido (199, 204 e 212). No `linhas.ts` de hoje, o `trazer` sem trava faz o `--ff-only` do encontro falhar, e o HEAD final fica sem um dos trabalhos |
| 1d, duas em espera | Resolvido (86): cada uma das duas mutações derruba uma metade do caso |
| 2a, GitHub fora do ar | Resolvido (28, 30 e 120) |
| 2b, espera com andar apagado | Resolvido (88) |
| 2c, quadro sem registro | Resolvido (92) |
| 2d, encontro diz quem avisar | **Parcial** (94): só para tarefa pronta (bloqueante 1) |
| 2e, vez presa | Resolvido (123, 124 e 128) |
| 2f, título repetido | Resolvido (136) |
| 2g, mapa da LGPD | Resolvido (137 e 140). A tabela atual já pede os quatro guardiões para `tools/processo/git-hooks/` |
| 2h, quem chama o `banco-do-ambiente` | Resolvido (116) |
| Cláusulas novas: `-- soma:`, `abrir` com os itens 1, 2 e 5, vez da avulsa, pousada no registro, `segurando` preservado, faixa pulada | Com caso e mutação (109 a 111, 93, 122, 205, 95, 166 e 77) |

**Bloqueantes:**

1. **`tasks/prd-specs-em-paralelo/cenarios.md:19` e `techspec.md:37-38` e `74`: o encontro "lê a espera e diz quem avisar", sem caso e sem o dado para isso.**
   - **Errado:**
     - A linha 94 só prova a tarefa pronta. Tirar a leitura da espera passa verde.
     - `espera[]` guarda `slug`, `dona (avulsa | funcionalidade)` e `desde`. Para a avulsa, nada diz qual Orquestrador a pediu, então o encontro não tem quem citar.
     - Sem o aviso, a correção que "recebe a primeira que terminar" não sabe que a linha se soltou.
   - **Correção:**
     - Gravar em `espera[]` o nome do Orquestrador que pediu.
     - Criar o caso: avulsa pedida pelo Orquestrador de `a` em espera, e o encontro de `b` cita o slug e esse Orquestrador. Repetir com a correção da atual.
     - Mutação: não ler a espera.

2. **`cenarios.md:19`: "Sem a trava M em 30 s, avisa que o registro se perdeu, e não desfaz nada", sem caso.**
   - **Errado:**
     - É a exceção à regra geral das linhas 36 e 37, em que trava não obtida é recusa. A linha 177 só manda criar caso para recusa.
     - Quem aplicar a regra geral ao encontro o faz sair com 1 depois de a spec já ter avançado, e nenhum teste acusa.
   - **Correção:**
     - Criar o caso em `processo`, com a trava da máquina presa pelo teste e o prazo encurtado: a spec avança, a linha se solta, e a saída traz o aviso.
     - Mutação: tratar como recusa.

3. **`cenarios.md:34`: o `maestri floor status` roda com a trava da máquina na mão, com prazo de 5 s, sem caso.**
   - **Errado:**
     - Sem o prazo, um `maestri` que não responde prende a trava, e todo comando das duas specs recusa em 30 s. Nenhum caso cai se o prazo sair.
     - A `techspec.md:149` ainda promete "posse de milissegundos".
   - **Correção:**
     - Criar o caso com o `maestri` falso que não responde: a `parada` termina no prazo, a pergunta fica no `maquina.json`, e o comando seguinte obtém a trava.
     - Mutação: tirar o prazo.
     - Citar na §7c a exceção da `parada`.

**Recomendações:**

1. **Linha 186:** pela linha 41, quem já tem linha não conta na espera. Por isso a mutação não muda a etapa 3 e só cai no "nenhuma espera" da etapa 8. Afirmar na etapa 3 que a `espera` gravada ficou vazia, ou escrever "(a etapa 8 cai)".
2. **Linha 188:** `b` ainda não foi validada, e o `conferir` já a recusaria sem a vez de `a`. Afirmar que o motivo é a vez.
3. **Linha 204:** dizer que há linha livre para a correção mesmo com a avulsa na frente (duas livres, ou a correção em 1º). Senão a partida é recusada, e não há o que gravar.
4. **Linha 208:** dizer que o `gh` falso responde depois de o primeiro `conferir` já ter olhado a `develop`. Senão é ele que recusa, e a mutação sobrevive.
5. **Linha 140:** nomear a mutação do `guardioesDe` (tirar `git-hooks/` da tabela). `merge=union` só prova o `.gitattributes`.
6. **Linha 31:** incluir um caso em que `--pousou` apaga só as reservas de D da spec dela. Mutação: apagar todas.
7. **`validar` com o GitHub fora do ar**, em spec que recebeu código da `develop`: a §7c só fala de `trazer` e `conferir`. Dizer se o carimbo do portão completo vale ali.
8. **Linha 177:** trocar "cada recusa da parte A" por "cada recusa e cada efeito", para a lista de tarefas herdar também o desempate pelo nome da spec (linha 40) e a queda do projeto do compose com os volumes (linha 56).

Arquivos relevantes:
- `tasks/prd-specs-em-paralelo/cenarios.md`
- `tasks/prd-specs-em-paralelo/techspec.md`
- `tools/processo/linhas.ts`
- `tools/processo/guardioes-por-caminho.ts`

## revisor-geral · 3ª rodada · REPROVADO · 2027-01-01 03:03:57 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

VEREDITO: REPROVADO
Escopo: respeitado. Nada invade tarefa futura. O RF3 ainda tem uma condição errada (abaixo).
Aderência à Tech Spec: divergência em §5.5, que contradiz o PRD (RF3 e RF18) e o critério que o processo já usa. No resto, PRD, Tech Spec e cenários concordam, salvo os ajustes das recomendações.
Portão local: não se aplica (spec sem código). Não rodei suíte nem portão, como pedido.

**Situação das exigências da 2ª rodada**

| Item | Situação |
|---|---|
| N1, Orquestrador assume a spec do outro | Resolvido: §9, `cenarios.md:166` e `:234` decidem pelo dono registrado, nos dois sentidos |
| N2, limpeza do `Orquestrador 2` | Resolvido: §9, `cenarios.md:165` e `:237` |
| N3, de onde sai "pousada" | Parcial, ver o bloqueante |
| N4, avulsa e a vez do pouso | Resolvido: §5.4, `cenarios.md:30-31`, `:122`, `:205` e `:241` |
| N5, parte E supondo uma spec só | Resolvido no que foi exigido: `cenarios.md:246`, `:249` e `:250`. Sobra uma recomendação |

## Bloqueantes

**`techspec.md:123-125` (§5.5) e `cenarios.md:67-70`: pela regra escrita, `--pode-gerar-tarefas` recusa para sempre, em toda spec.**
- **O que está errado:** a regra diz que a pousada se lê na `develop`, que só não conta a spec "sem `tasks.md`", e que "toda concluída, ou pousada, recusa até a retro chegar".
- **Prova:** na `develop`, `tasks/prd-fundacao-tecnica/` (F0) tem `tasks.md` com 16 de 16 concluídas e não tem `retro.md` nem `estado.md`. Ela nunca terá retro, então nenhum `criar-tasks` parte, nem com uma spec só.
- **O processo de hoje já evita isso:** o laço do `criar-tasks` exige `estado.md`, e `tools/processo/estado.ts:345` comenta que as antigas sem `retro.md` (o F0) não voltam à fila. O N3 pedia esse critério ("`estado.md` sem `retro.md` na branch de quem pede"), e ele ficou de fora.
- **Ler "pousada" pelo registro não resolve.** A spec sai do `maquina.json` quando a retro chega à `develop` (`cenarios.md:41-42`). Se a branch de quem pede ainda não a recebeu, o comando responderia "pode" sem a retro.
- **Correção exigida:**
  - Escrever na §5.5 que pousada é a pasta da `develop` com `estado.md` e sem `retro.md` na branch de quem pede, e que pasta sem `estado.md` não conta.
  - Criar na parte B (RF3) o caso "spec antiga na `develop`, toda concluída, sem `estado.md` e sem `retro.md`: não trava". Mutação: tirar a condição do `estado.md`.
  - Criar o caso "retro já na `develop` e ainda fora da branch de `b`, com `a` fora do registro: recusa". Mutação: decidir pelo registro.

## Recomendações

- **`arquiteto.md` na parte E (`cenarios.md:249-250`):** a linha 171 testa que o Arquiteto responde ao nome do `PEDIDO`, mas a parte E só lista essa mudança para os outros papéis. O arquivo diz "ao Orquestrador" nas linhas 53, 69, 95, 131 e 141. Inclua-o, e também `executar-task/SKILL.md:39` e `:462`.
- **`validar --fim` no passo 8 (`cenarios.md:132` e `:239`):** nenhum texto manda chamá-lo. Sem ele, a vez do Validador fica presa depois da primeira validação. Ponha o comando no passo 8 e no teste do texto.
- **Como a avulsa traz a `develop` (`cenarios.md:28` e `:241`):** o `conferir` dela exige a `develop` no HEAD, mas o passo 10 não cita `trazer`, que usa a trava do quadro da spec. Diga se ele vale em `correcao/<slug>`.
- **`dono` depois do pouso (`cenarios.md:32`, contra a §7c):** "registrar spec sem andar" é recusa. Diga que regravar a spec pousada já registrada passa sem andar, para o terminal recriado antes da retro.
- **RF3 e "O que falhou":** o PRD manda o `criar-tasks` ler os achados e "O que falhou" da atual. A §5.5 e `cenarios.md:25` e `:67` só dão o caminho dos achados. Inclua o `estado.md` do andar da outra.
- **Corte no passo 6 (`cenarios.md:235`):** sem as linhas de `recruit` e `connect`, a primeira abertura das linhas 2 e 3 perde a instrução. `tools/processo/harness/seguir.test.ts` proíbe o passo 6 de citar o passo 3. Diga no índice do `SKILL.md` que a primeira abertura das linhas 2 e 3 entra pelo passo 3.
- **`techspec.md:27`:** `contexto-inicial.sh` mora em `.claude/hooks/`, e não em `tools/processo/`, como o cabeçalho da tabela dá a entender.

Arquivos dos achados, em ``:
- `tasks/prd-specs-em-paralelo/prd.md`, `techspec.md` e `cenarios.md`
- `tasks/prd-fundacao-tecnica/tasks.md`
- `tools/processo/estado.ts` e `tools/processo/harness/seguir.test.ts`
- `.claude/skills/criar-tasks/SKILL.md`, `.claude/skills/executar-task/SKILL.md` e `.claude/agents/arquiteto.md`

## revisor-geral · 4ª rodada · APROVADO · 2027-01-01 03:06:22 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

VEREDITO: APROVADO
Escopo: respeitado. Nada invade tarefa futura, e os 19 RF têm caso ou evidência nomeada.
Aderência à Tech Spec: ok. PRD, Tech Spec e cenários concordam, salvo a frase da recomendação 1, que o parágrafo seguinte e um caso de teste já desfazem.
Portão local: não se aplica (spec sem código). O `conferir` responde "nunca passou nesta árvore". Não rodei suíte nem portão, como pedido.
Bloqueantes: nenhum.

**O bloqueante da 3ª rodada está resolvido**

| Exigência | Situação |
|---|---|
| Pousada é a pasta da `develop` com `estado.md`; a retro se lê na branch de quem pede | Escrito em `techspec.md:122-124` |
| Spec antiga sem `estado.md` nem `retro.md` não trava | `cenarios.md:74`, com a mutação pedida |
| Retro já na `develop` e fora da branch de `b`, com `a` fora do registro: recusa | `cenarios.md:73`, com a mutação pedida |

Conferi a regra contra a `develop` de hoje. Toda pasta com `estado.md` já tem `retro.md`, e a F0 (16 de 16 concluídas, sem os dois arquivos) fica de fora. O comando não trava para sempre, nem com uma spec só.

As sete recomendações da 3ª rodada também entraram:
- `arquiteto.md` e `executar-task` na parte E;
- `validar --fim` no passo 8;
- `trazer` na avulsa;
- `dono` da spec pousada;
- "O que falhou" no RF3;
- a primeira abertura das linhas pelo passo 3;
- o caminho do `contexto-inicial.sh`.

**Recomendações:**

1. **`techspec.md:60`, item 2 do §5.1, diz mais do que deve.**
   - A exceção vale "para a spec que tem correção na espera". Ao pé da letra, uma **tarefa** nova de `a` também passaria na frente da fila quando `a` tem correção em 1º lugar.
   - Isso contraria as linhas 68-69 ("à frente de tarefa nova das duas"), o PRD §7 e `cenarios.md:93`, que recusa essa tarefa.
   - Não bloqueia, porque a intenção está escrita na mesma seção e o caso da linha 93 a prova.
   - Texto sugerido, com o mesmo número de palavras (a spec está em 2.000): "(no `abrir` da spec com correção na espera, à frente da primeira dela)".

2. **`cenarios.md:18` e `:20`: falta o caso em que há linha livre, mas ela já é de quem está na frente.**
   - As duas linhas só põem a correção em `espera` quando não há "nenhuma livre".
   - Com uma linha livre e outra correção em 1º, a que chega é recusada, e o texto não diz que ela entra na fila. Ela perderia a ordem de chegada.
   - A recusa do comando `avulsa` também não cita o item 2 do §5.1.
   - Diga "sem linha livre para ela (§5.1, item 2), entra em `espera`" nas duas, e inclua esse pedido no caso da linha 91.

3. **`cenarios.md:255`: o passo 9 tem o mesmo bloco de limpeza do passo 6.**
   - `.claude/skills/seguir/passos/9-vigia-e-contexto.md:36` também grava `limpeza.json` e chama a rotina "Limpa o Orquestrador".
   - A parte E só dá o arquivo e a rotina do `Orquestrador 2` no passo 6. Quem seguir o passo 9 limparia o primeiro Orquestrador, contra o RF17.
   - Ponha a mesma linha no passo 9, ou faça o passo 9 apontar para o bloco do passo 6, e estenda o teste da linha 178 aos dois arquivos.

4. **`cenarios.md:145`: falta o `trazer` no teste do passo 8.** A parte E (`:254`) lista seis comandos para esse passo, e o caso de texto só cita cinco.

Arquivos dos achados, em ``:
- `tasks/prd-specs-em-paralelo/techspec.md`
- `tasks/prd-specs-em-paralelo/cenarios.md`
- `.claude/skills/seguir/passos/9-vigia-e-contexto.md`

## infra-guardian · 4ª rodada · APROVADO · 2027-01-01 03:06:27 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

Os dois bloqueantes da 3ª rodada foram resolvidos. As correções não criaram corrida nem trava fora de ordem. Sobraram três recomendações, e a 1 deve virar caso de teste na tarefa do `pouso.ts`.

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (processo, esteira e ferramenta de migration)
Rate limit: não se aplica
Fila e prioridade: ok
Concorrência: protegida (fila de carga → Q → M, sem ciclo; conferência e gravação na mesma posse)
Índice e paginação: não se aplica
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: não se aplica
Bloqueantes: nenhum
Recomendações: 3, abaixo
```

Conferi só por leitura, da spec e de `tools/processo/linhas.ts` e `tools/ci/conferir-entregas.ts`. Não rodei suíte nem portão e não alterei arquivo.

Tentei provar a recomendação 1 num repositório de rascunho. Os hooks bloquearam os dois comandos, primeiro pelo `git push` e depois pelo `git commit`, e não contornei. Ela vem só da leitura do código.

## O que eu exigi na 3ª rodada

| Item | Situação |
|---|---|
| `trazer` no andar da avulsa | Resolvido (`techspec.md:117`; `cenarios.md:28`, `136`, `145` e `256`). Com a `develop` vermelha, a avulsa traz, prova verde sobre a soma e pousa, e a spec segue recusada |
| Linha que a spec com correção na espera ainda não abriu | Resolvido (`techspec.md:60`; `cenarios.md:18`, `92` e `93`). A correção em 1º abre a linha e parte; com a avulsa na frente, o `abrir` é recusado |
| `pegar` repetido, `construcaoDesde`, posse na `parada`, poda do `linhas.jsonl`, commit na `develop` com a vez tomada | Resolvidos (`cenarios.md:31`, `17`, `94`, `42-43` e `257`; `techspec.md:148`) |

Enquanto a spec abre a linha para a correção dela, a linha conta como ocupada e a correção segue na espera. Ninguém a toma nesse intervalo.

## Recomendações

1. **`tools/processo/linhas.ts:637` e `701`, com `cenarios.md:154`: o `linhas.ts conferir` recusa a avulsa que trouxe código da `develop`.**
   - **Causa:** em `correcao/<slug>`, o merge é comparado com o primeiro pai. O código que o `trazer` trouxe aparece como commit sem `(correção <slug>)` no título. Na spec e na linha isso não ocorre, porque ali vale o `--remerge-diff`.
   - **Quando aparece:** no caminho comum, não, porque o passo 10 roda o `conferir` ao receber o `RELATÓRIO`, antes do `trazer`. Aparece se a soma ficar vermelha e a avulsa precisar de uma segunda correção: o `conferir` do novo `RELATÓRIO` recusa sempre.
   - **Ajuste:** usar o `--remerge-diff` também em `correcao/`, como já faz o `ci:conferir-entregas`.
   - **Teste:** o caso 154 já exige que o merge passe no `linhas.ts conferir`. Falta dizer que ele roda em `spec/` e em `correcao/`, com código vindo da `develop`. Mutação: manter a comparação com o primeiro pai na avulsa.

2. **`techspec.md:60`: o parêntese do item 2 deveria dizer a que comando se aplica.**
   - **Problema:** lido ao pé da letra, ele também vale para a `partida` de tarefa. Com a correção de `a` em 1º e uma linha livre, uma tarefa de `a` passaria na frente dela e da avulsa que viesse atrás. Isso contraria a `techspec.md:68`.
   - **Texto sugerido:** no `abrir`, conta quem está à frente da primeira correção da spec; na `partida` de correção, quem está à frente daquele slug; na de tarefa, a espera inteira.
   - **Caso que falta:** correção de `a` em 1º, avulsa em 2º e uma linha livre já aberta por `a`; a tarefa de `a` é recusada. O caso 93 só cobre a avulsa em 1º.

3. **Passo 10 da parte E (`cenarios.md:256`): `develop` vermelha por dois defeitos.** Cada avulsa só pousa com a soma verde, então duas avulsas separadas se prendem uma à outra. Dizer em uma linha que os dois consertos vão na mesma avulsa.

## test-engineer · 4ª rodada · REPROVADO · 2027-01-01 03:06:55 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

VEREDITO: REPROVADO

Os três bloqueantes da 3ª rodada estão resolvidos. Há um bloqueante novo, criado pela correção do item 2 da §5.1, e ele se resolve com uma frase na Tech Spec e uma linha no `cenarios.md`. Conferi por leitura, também contra `linhas.ts`, `estado.ts` e a árvore da `develop`. Não rodei suíte nem portão e não alterei arquivo.

**Cenários exigidos:** os três casos da 3ª rodada, os casos novos desta rodada com mutação que os derrube, e um caso por cláusula nova da Tech Spec.

**Cobertos** (linhas do `cenarios.md`)

| Item | Situação |
|---|---|
| Bloqueante 1, o encontro lê a espera e diz quem avisar | Resolvido: campo `orquestrador` em `espera[]` (`techspec.md:36`) e caso na 103, com avulsa e com correção de `a` |
| Bloqueante 2, registro de tempo perdido | Resolvido (104) |
| Bloqueante 3, prazo da `parada` | Resolvido (186), com a exceção na §7c (`techspec.md:148`) |
| Recomendações 1 a 6 e 8 da 3ª rodada | Atendidas (201, 203, 219, 223, 153, 137 e 192) |
| Recomendação 7, `validar` sem GitHub | Atendida na parte A (29); falta na §7c |
| §5.5, pousada com `estado.md` | Coberta (72 a 74). Na `develop`, só a F0 tem `tasks.md` sem `retro.md`, e ela não tem `estado.md`: a regra não trava ninguém |
| §5.4, `trazer` da avulsa com a `develop` vermelha | Coberto (136), nos dois sentidos |
| §5.1, a correção consegue abrir a linha dela | Coberto (92); "abrir recusado não grava" está na 94 |
| `juntar` depois de um merge de verdade | Coberto (121) |
| §5.1, item 2, aplicado à **tarefa** da spec que tem correção na espera | **Sem prova segura** (bloqueante 1) |

**Bloqueantes:**

1. **`techspec.md:60` e `cenarios.md:93`: pela letra do item 2, uma tarefa nova de `a` passa na frente da correção da própria `a`.**
   - **Errado:**
     - O parêntese "para a spec que tem correção na espera, à frente da primeira dela" vale para qualquer pedido da spec, inclusive partida de tarefa.
     - Exemplo: a correção de `a` está em 1º, há uma linha livre e `a` já a abriu. Para uma tarefa de `a`, quem está na frente é zero, e ela leva a linha.
     - Isso contraria o PRD §7 e a `techspec.md:68` ("à frente de tarefa nova das duas").
     - A segunda metade do caso da linha 93 deveria pegar isso, mas herda o estado "avulsa em 1º, correção em 2º, uma linha livre". Ali a tarefa é recusada mesmo com o erro, por causa da avulsa.
     - A mutação citada cai já na primeira metade (o `abrir`), então o portão também não acusa.
   - **Correção:**
     - Na §5.1, item 2: a conta reduzida vale só para o `abrir` e para a partida da própria correção. Partida de tarefa conta a espera inteira.
     - No `cenarios.md`, separar em caso próprio: correção de `a` em 1º, sem avulsa, uma linha livre já aberta por `a`. A tarefa de `a` é recusada, e a correção parte.
     - Mutação: aplicar à tarefa a conta da correção.

**Recomendações:**

1. **Linha 216:** se `a` pede uma tarefa pronta, `b` é recusada pelo item 5 nas duas ordens, com ou sem trava. A mutação só muda o motivo da recusa. Fazer `a` pedir uma correção, sem tarefa pronta; aí cada ordem dá um vencedor. A trava da partida já se prova na 217.
2. **Linha 218:** dizer que há duas linhas livres. Com uma só, `b` cai pelo item 5, e a mutação sobrevive.
3. **Linha 18:** "sem linha livre" deixa um buraco. Com a avulsa em 1º e uma linha livre que `a` não abriu, a `partida` manda abrir, o `abrir` recusa, e a correção não entra na espera. Trocar por "sem linha que ela possa usar".
4. **Linha 20:** dizer de onde a `avulsa` tira o Orquestrador que grava, e o que grava quando o terminal não tem registro.
5. **Linha 120:** nomear a mutação do "mesmo nome noutra tabela" (comparar sem a tabela). "Aceitar qualquer declaração" não a isola.
6. **Linha 121:** incluir o `RENAME`, que a linha 49 passou a contar como refazer.
7. **`techspec.md:160`:** citar o `validar` ao lado do `conferir` com o GitHub fora do ar, como já diz a linha 29 do `cenarios.md`.
8. **Linha 203:** dizer na parte A que o `pegar` olha a vez antes do `conferir`. Sem essa ordem, `b`, ainda sem validação, é recusada por outro motivo.

Arquivos relevantes:
- `tasks/prd-specs-em-paralelo/techspec.md`
- `tasks/prd-specs-em-paralelo/cenarios.md`
- `tasks/prd-specs-em-paralelo/prd.md`
- `tools/processo/linhas.ts`

## test-engineer · 5ª rodada · APROVADO · 2027-01-01 03:08:10 · `tasks/prd-specs-em-paralelo/revisao-spec.md`

VEREDITO: APROVADO

O bloqueante da 4ª rodada está resolvido, e os casos que entraram caem com a mutação citada. Conferi só por leitura, também contra `tools/processo/linhas.ts` e o PRD. Não rodei suíte nem portão e não alterei arquivo.

**Cenários exigidos:** o caso da tarefa de `a` com a correção de `a` em 1º, a regra escrita na §5.1, e mutação efetiva em cada caso novo desta rodada.

**Cobertos** (linhas do `cenarios.md`, salvo dito)

| Item | Situação |
|---|---|
| Bloqueante: §5.1, item 2 | Resolvido. `techspec.md:60` diz que a tarefa conta todos, e só a correção, e o `abrir` para ela, contam quem está à frente. Concorda com a `techspec.md:68` e com o PRD §7 |
| 94: correção de `a` em 1º, sem avulsa, linha já aberta por `a` | A mutação derruba. Com a conta da correção, a tarefa vê zero à frente e parte, e o caso exige recusa. Não há avulsa que mascare |
| 92 e 93: `abrir` com a correção em 1º e em 2º | Cada mutação cai só no seu caso: contar a espera inteira recusa o 92, e ignorá-la libera o 93 |
| 95: correção que chega atrás da avulsa com uma linha livre | A mutação derruba: a correção só seria recusada, sem entrar na fila |
| 122 e 123: `-- soma:` e `RENAME` | Mutações próprias ("comparar sem a tabela", "não contar `RENAME`") |
| 157: `linhas.ts conferir` na avulsa que trouxe código | A mutação derruba. É o comportamento de hoje (`linhas.ts:637` e `:701`), que cobraria da avulsa o código da `develop` |
| 147 e 181: `trazer` no passo 8, limpeza nos passos 6 e 9 | Cobertos, com mutação |
| 219, 221 e 222: corridas com o estado inicial dito | Cada ordem dá um resultado próprio, e a mutação cai pelo resultado |
| Ordem do `pegar` (31), Orquestrador da avulsa (20), `validar` sem GitHub (`techspec.md:161`) | Atendidos |

**Bloqueantes:** nenhum.

**Recomendações** (para o documento das tarefas; não pedem rodada nova):

1. **`cenarios.md:17` e `techspec.md:60`: o `abrir <n> <checkout>` não recebe para que é a linha.** A Tech Spec fala no "`abrir` para ela" sem dizer como o comando sabe. Basta uma frase: se a spec tem correção na espera, o `abrir` conta quem está à frente da primeira dela; senão, a espera inteira.
2. **Linha 95:** falta o sentido inverso, com a correção de `a` em 1º, uma linha livre e a avulsa chegando. É outro comando (`avulsa`, linha 20), e a mutação da 95 não o alcança. Hoje só a linha 195, que é genérica, o cobre.
3. **Linha 157:** incluir o parecido que continua recusado, que é o merge na avulsa com resolução à mão em código e sem marca. Mutação: pular todo merge. Sem ele, quem dispensar os merges da conferência passa no teste.
4. **Linha 181:** afirmar o passo 6 e o passo 9 em separado, para que tirar a linha de um só já derrube o teste.

Arquivos relevantes:
- `tasks/prd-specs-em-paralelo/techspec.md`
- `tasks/prd-specs-em-paralelo/cenarios.md`
- `tools/processo/linhas.ts`
