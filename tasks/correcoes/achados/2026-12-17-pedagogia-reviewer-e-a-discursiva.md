# Achados das revisões — `tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-17 01:21:07 · `tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md`

```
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
- tools/processo/harness/revisores.test.ts:379: o teste recorta o item 5 com `lista.indexOf(' 5. ')` e `lista.indexOf(' 6. ')` sem conferir se os dois foram achados. Se algum faltar, o `indexOf` devolve -1 e o `slice` pega um trecho errado. O teste continua falhando nesse caso, mas a mensagem de erro não aponta a causa. Vale conferir com `expect(...).toBeGreaterThan(-1)` antes de recortar. Não pesa para infra.
```

A mudança mexe só no texto de um revisor (`.claude/agents/pedagogia-reviewer.md`) e em um teste do harness. Nada disso roda na API, no worker, na sala, na prova ou no gateway de IA, e não há migration. O teste lê arquivos locais e não chama provedor pago. Rodei `tools/processo/harness/revisores.test.ts` e passaram os 70 casos.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-17 01:21:08 · `tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. O diff altera o texto de um revisor (`.claude/agents/pedagogia-reviewer.md`, item 5) e acrescenta um teste em `tools/processo/harness/revisores.test.ts:376-386`. Não há migration, schema, DTO, rota nem dado de pessoa.

Fora da tabela de dados do docs/lgpd.md: nenhum. Não entrou campo novo.

Autorização por objeto: ok. A tarefa não cria rota nem consulta.

Logs: limpos. Não há log novo. O teste só lê o texto do agente e confere trechos dele.

Auditoria: presente. Nenhuma ação da tarefa exige auditoria: não há leitura de dado de aluno, exportação, alteração de nota ou de permissão, nem aprovação de saída de IA.

Envio externo: nenhum. A tarefa não chama provedor de IA.

Seed/fixture: sintético. A tarefa não cria seed nem fixture, e o teste usa apenas o texto do agente.

Bloqueantes: nenhum.

Recomendações: nenhuma da minha regra. Uma observação lateral: o novo item 5 manda o revisor não olhar nada que a IA gere sobre o texto do aluno. Com isso o `pedagogia-reviewer` deixa de ler a produção do aluno em discursiva, e isso também reduz o dado de menor que passa por ele. A mudança está de acordo com a regra 20.

Conferi o arquivo do agente depois da mudança e rodei `revisores.test.ts`: os 70 testes passaram.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-17 01:21:17 · `tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção de processo, sem seção de techspec envolvida. O novo item 5 segue a D55 (`docs/decisoes.md:664`) e o item 2a da regra 70: a IA fica com a rubrica e os critérios antes da aplicação, e nada sobre o texto do aluno entra na revisão do `pedagogia-reviewer`.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Recomendações:
- `.claude/agents/pedagogia-reviewer.md:3`: a descrição do agente ainda diz "Revisa qualidade pedagógica de saída de IA — prova, plano de aula, correção, feedback, tutor" e "tarefa que gera ou corrige conteúdo educacional". Sem a palavra "objetiva", "correção" continua sugerindo correção de qualquer modalidade, que é a leitura que esta correção quis tirar. Basta escrever "correção de objetiva".
- `tools/processo/harness/revisores.test.ts:379`: se `' 6. '` sumir da lista, `lista.indexOf(' 6. ')` devolve -1 e o `slice` corta só o último caractere da lista. As afirmações sobre o item 5 continuam passando, mas sobre o texto que vem depois dele. Isso não esconde a regra, porque as duas verificações `not.toContain` olham a lista inteira. Mesmo assim, vale exigir que os dois índices existam antes de recortar.
- Fora desta correção, como o próprio documento registra: o item 8 de `.claude/agents/conformidade-reviewer.md:29` cita a D46 e diz que a IA "entrega devolutiva formativa" em discursiva, o que contradiz a D55. É uma lista de guardião com veto e com medida gravada, então precisa de tarefa própria. Ela tem que chegar de fato ao Orquestrador na linha "Para o Joaquim"; se ficar só no documento da correção, a contradição continua lá.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-17 01:21:22 · `tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md`

**VEREDITO: APROVADO**

A correção tira do `pedagogia-reviewer` o pedido de avaliar a justificativa de uma nota de discursiva dada pela IA. Isso contrariava a D55 e o item 2a da regra 70. No lugar entra a rubrica e os critérios antes da aplicação, que a D55 permite (`docs/decisoes.md:672-673`). O texto novo também diz que nada gerado pela IA sobre o texto do aluno (nota, conceito, devolutiva, rascunho) entra na revisão. O teste `tools/processo/harness/revisores.test.ts` passou (70 de 70), e o caso novo cobre o título, as frases do item 5 e a falta dos dois textos antigos. O `pedagogia-reviewer` não tem veto (`tools/processo/documento-de-revisao.ts:18`), e as gravações em `__fixtures__/revisores-antes/` não mudaram.

```
Caminhos de escrita em Nota: nenhum neste diff (só texto de revisor e teste) — todos com autor humano? sim (nada muda)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nenhum fluxo de saída de IA mudou)
Supervisão do tutor: ok (os itens 7 e 8 do pedagogia-reviewer não mudaram)
Autonomia declarada e visível: sim (não muda)
Bloqueantes: nenhum
Recomendações:
1. .claude/agents/pedagogia-reviewer.md:21-22 — "se aparecer, é do conformidade-reviewer" pode ser
   entendido como "ignore". Melhor dizer que o revisor aponta o achado com arquivo:linha e cita a D55,
   para ele não sumir caso a tarefa não chame o conformidade-reviewer.
2. .claude/agents/pedagogia-reviewer.md:23-24 (item 6, "Tom. O feedback ao aluno") e :3 (a descrição
   fala em "correção, feedback") — deixar escrito que valem para objetiva, Tutor e material, nunca para
   o texto do aluno em discursiva ou redação.
3. .claude/agents/conformidade-reviewer.md:29 — o meu próprio item 8 cita a D46 e diz "A IA entrega
   devolutiva formativa". A D55 revogou isso (docs/decisoes.md:664-676). Enquanto não for corrigido,
   eu audito pela D55 e pelo item 2a da regra 70. Esse ajuste já está fora desta correção e foi
   mandado ao Joaquim; convém que vire tarefa própria logo, porque é lista de guardião com veto e
   está presa por medida exata.
```

Arquivos auditados:
- .claude/agents/pedagogia-reviewer.md
- tools/processo/harness/revisores.test.ts
- tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md

## test-engineer · 1ª rodada · APROVADO · 2026-12-17 01:21:45 · `tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md`

VEREDITO: APROVADO

**Cenários exigidos**

Esta correção muda o texto de um revisor e acrescenta um teste. Não toca dado de escola, permissão nem concorrência, então isolamento, permissão e carga não se aplicam. O que precisa ser provado:
1. O item 5 do `pedagogia-reviewer` deixa de pedir que se avalie a nota ou a justificativa da nota de discursiva. Esta é a regra da D55 e da regra 70, item 2a.
2. O item 5 passa a tratar da rubrica e dos critérios antes da aplicação.
3. Nada que a IA gere sobre o texto do aluno entra na revisão do `pedagogia-reviewer`.
4. O item cita a D55.
5. O texto antigo não volta em nenhum ponto da lista "O que verificar". O caso de borda é ele voltar fora do item 5.

**Cobertos**

Todos os cinco, por um teste: `tools/processo/harness/revisores.test.ts:376` ("o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva: o item 5 é sobre a rubrica e os critérios (D55, regra 70 item 2a)").
- O teste roda verde (70/70). Contra o texto do HEAD, que não tem o título "Rubrica e critérios de discursiva", ele fica vermelho.
- As seis mutações do documento batem com o `git diff`, e cada uma derruba uma asserção diferente:
  - título
  - "claros e defensáveis antes da aplicação"
  - "Nada gerado pela IA sobre o texto do aluno"
  - "D55", que aparece uma vez só no item
  - as duas frases antigas, reinjetadas no item 6, que caem no `not.toContain` porque ele confere a lista inteira e não só o item 5
- O recorte da lista está bem preso. `secao` para no próximo `## `, o texto colapsa os espaços em branco, e o `' 5. '`/`' 6. '` só aparece no começo dos itens.
- O teste não usa `.skip`, mock nem IA.

**Bloqueantes**

Nenhum.

**Recomendações**

1. Duas cláusulas novas ficam sem teste. Os blocos do documento e o "Confere o título e as três frases" mostram que elas não foram declaradas como presas, mas a regra "cláusula nova sem bloco" pede que eu as registre.
   - **O repasse ao `conformidade-reviewer`** (`.claude/agents/pedagogia-reviewer.md:21-22`): apagar só "se aparecer, é do `conformidade-reviewer`" e manter "(D55)" deixa o teste verde. A 4ª mutação tira só a citação e não chega ao repasse. Se a frase sair, o item manda ignorar a saída da IA, mas não manda mais levar o problema a quem tem o veto. Vale acrescentar `expect(item5).toContain('é do `conformidade-reviewer`')`.
   - **A lista "(nota, conceito, devolutiva, rascunho)"** (`.claude/agents/pedagogia-reviewer.md:21`): apagá-la também deixa o teste verde. "Rascunho" é a pré-correção que a regra 70, item 2a, nomeia. Vale fixar ao menos "devolutiva" e "rascunho".
2. Dois trechos do mesmo arquivo mencionam correção e devolutiva fora do item 5:
   - A `description` (linha 3) ainda diz "correção" sem modalidade.
   - A seção de fotos (linha 35) pede para conferir a "devolutiva" inteira.
   
   Nenhum dos dois se limita à objetiva. Fica para a mesma linha "Para o Joaquim", junto com o item 8 do `conformidade-reviewer`, que o documento já deixa fora desta correção.

**Arquivos**
- `.claude/agents/pedagogia-reviewer.md`
- `tools/processo/harness/revisores.test.ts`
- `tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-17 01:48:44 · `tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção de processo e não tem seção de Tech Spec. O texto novo segue a D55 e o item 2a da regra 70: o revisor deixa de ter uma nota de discursiva para avaliar, e o que a IA gerar sobre o texto do aluno vira achado com `arquivo:linha` e a D55 citada.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

As duas recomendações da 1ª rodada foram feitas:
- **Description com a modalidade:** `.claude/agents/pedagogia-reviewer.md:3` agora diz "correção de objetiva" e "ou corrige objetiva", e o teste confere isso.
- **Os dois marcadores antes do recorte:** `tools/processo/harness/revisores.test.ts:379-383` confere que " 5. " existe e que " 6. " vem depois dele. Se um dos dois sumir, o `indexOf` não corta mais o trecho errado em silêncio: o teste falha.

O item 6 (Tom) e o bloco das fotos agora dizem a modalidade, e o teste prende as três frases novas. As 15 mutações do documento cobrem cada uma das asserções novas.

Recomendações:
- **Sem `arquivo:linha`:** o item 8 do `conformidade-reviewer` ainda cita a D46 e diz "devolutiva formativa" em discursiva. Ficou fora com motivo registrado e vai ao Orquestrador. Basta conferir que isso de fato aparece na linha "Para o Joaquim" do relatório, para não se perder.
- **`tools/processo/harness/revisores.test.ts:390`:** o `expect(item5).toContain('D55')` repete a asserção da linha 392, que já contém "cite a D55". É redundante, mas inofensivo.
- **Dois arquivos fora da lista da tarefa:** o `git status` mostra `tasks/correcoes/achados/indice.md` alterado e `tasks/correcoes/achados/2026-12-17-pedagogia-reviewer-e-a-discursiva.md` novo, e nenhum dos dois está na lista de arquivos desta tarefa. Pelo nome parecem registro de processo. Vale confirmar que entram no mesmo commit de propósito.

## test-engineer · 2ª rodada · REPROVADO · 2026-12-17 01:49:02 · `tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md`

VEREDITO: REPROVADO

Cenários exigidos:
- Caminho feliz: o item 5 do `pedagogia-reviewer` trata de rubrica e critérios de discursiva definidos antes da aplicação, e não de nota nem de justificativa de nota.
- Borda: o texto antigo ("A justificativa explica a nota" ou "Correção de discursiva") volta em qualquer ponto da lista "O que verificar".
- Borda: os marcadores " 5. " e " 6. " somem e o `indexOf` recorta o trecho errado.
- Permissão e escopo: se aparecer algo gerado pela IA sobre o texto do aluno (nota, conceito, devolutiva, rascunho), o revisor aponta o achado com `arquivo:linha` e cita a D55. A decisão é do `conformidade-reviewer`, mas o achado não some se ele não for chamado.
- Ordem da 1ª rodada: a description, o item 6 e o bloco das fotos dizem a modalidade (objetiva ou Tutor), e não mais "correção" ou "devolutiva" soltas.
- Isolamento entre escolas: não se aplica. A tarefa não toca dado de escola.

Cobertos:
- O teste roda verde: `npx vitest run tools/processo/harness/revisores.test.ts` deu 70 de 70.
- As duas correções exigidas na 1ª rodada foram feitas:
  - O repasse ao `conformidade-reviewer` e a lista "(nota, conceito, devolutiva, rascunho)" estão presos por teste.
  - A description, o item 6 e as fotos agora dizem a modalidade.
- A guarda dos marcadores existe (`toBeGreaterThan(-1)` e `toBeGreaterThan(comeco)`), e cada uma tem o seu bloco.
- Há 15 blocos de mutação. Conferi cada um contra o `git diff` e contra a ordem das asserções: todos ficam vermelhos pela asserção certa. No bloco da D55, por exemplo, o `toContain('D55')` vem antes do `cite a D55`, e só existe uma ocorrência da D55 no item 5.
- Não há `.skip`, teste comentado nem mock.

Bloqueantes:
- `.claude/agents/pedagogia-reviewer.md:3`: a cláusula nova "Acionar em tarefa que gera conteúdo educacional ou corrige objetiva" não tem asserção nem bloco de mutação.
  - O teste (`tools/processo/harness/revisores.test.ts:395`) prende só "correção de objetiva, feedback, tutor". Se a frase voltar a "Acionar em tarefa que gera ou corrige conteúdo educacional", o teste continua verde. Esse texto volta a chamar o revisor para tarefa que corrige discursiva, justamente o que a ordem da 1ª rodada mandou tirar.
  - O próprio documento (`tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md:46` e `:52-53`) diz que a description passa a dizer "ou corrige objetiva" e que o teste prende as frases novas da description.
  - Correção exigida: acrescentar `expect(texto).toContain('Acionar em tarefa que gera conteúdo educacional ou corrige objetiva')` e um bloco `mutacao` que reverta a frase para "gera ou corrige conteúdo educacional", com `falha:` apontando essa asserção.

Recomendações:
- `revisores.test.ts:393`: a frase "objetiva, Tutor e material," do item 6 (`pedagogia-reviewer.md:24`) pode sumir sem que o teste perceba, porque só o "nunca o texto do aluno…" está preso. Vale prender o parêntese inteiro, "(objetiva, Tutor e material, nunca o texto do aluno em discursiva ou redação)".
- `revisores.test.ts:386`: o `toContain('D55')` já está contido no `toContain('aponte o achado com \`arquivo:linha\` e cite a D55')`. Dá para manter só a asserção mais longa, ou manter as duas sabendo que a primeira é redundante.
- Fica fora desta tarefa, como combinado: o item 8 de `.claude/agents/conformidade-reviewer.md` (D46 e "devolutiva formativa" em discursiva).

Arquivos:
- .claude/agents/pedagogia-reviewer.md
- tools/processo/harness/revisores.test.ts
- tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md

## test-engineer · 3ª rodada · APROVADO · 2026-12-17 01:57:52 · `tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md`

VEREDITO: APROVADO

Cenários exigidos:
- O item 5 do `pedagogia-reviewer` deixa de pedir a justificativa da nota de discursiva e passa a cobrar a rubrica e os critérios antes da aplicação.
- O item 5 manda apontar, com `arquivo:linha` e citando a D55, qualquer saída da IA sobre o texto do aluno (nota, conceito, devolutiva, rascunho).
- O achado é repassado ao `conformidade-reviewer` e não some se ele não for chamado.
- A `description` diz "correção de objetiva" e a cláusula de acionamento diz "ou corrige objetiva".
- O item 6 vale para "(objetiva, Tutor e material, nunca o texto do aluno em discursiva ou redação)".
- O bloco das fotos fala em "devolutiva de objetiva ou do Tutor".
- Os marcadores " 5. " e " 6. " existem antes de o teste recortar o item 5.
- O texto antigo não volta: "A justificativa explica a nota" e "Correção de discursiva".

Cobertos: todos, no caso `o pedagogia-reviewer não manda avaliar nota nem justificativa de discursiva: o item 5 é sobre a rubrica e os critérios (D55, regra 70 item 2a)` em `tools/processo/harness/revisores.test.ts:376-399`. Rodei o arquivo e os 70 testes passaram.

A correção exigida na 2ª rodada foi feita:
- **A asserção existe.** `expect(texto).toContain('Acionar em tarefa que gera conteúdo educacional ou corrige objetiva')` está na linha 396.
- **O bloco de mutação existe.** Ele está nas linhas 180-186 do documento da correção. Reverte a frase para "gera ou corrige conteúdo educacional" e aponta essa asserção no `falha:`.
- **O bloco fica vermelho pelo motivo certo.** Pelo `grep`, a frase aparece uma única vez no agente, na linha 3, então a mutação apaga a única ocorrência.

A recomendação também foi aplicada:
- **O parêntese inteiro do item 6 está preso.** A asserção está na linha 397.
- **Há dois blocos de mutação para ele**, nas linhas 165-171 (tira o "nunca") e 188-194 (tira "objetiva, Tutor e material, "). Cada um quebra a única ocorrência, que fica na linha 24 do agente.

Cada cláusula nova do `git diff` tem o seu bloco: são 17 blocos, a mesma contagem do cabeçalho, com "faltando: 0". Não há `.skip`, mock nem chamada de IA, e o caso não tem nada concorrente.

Bloqueantes: nenhum.

Recomendações:
- Faltam linhas em branco entre os blocos `mutacao` nas linhas 100/101 e 179/180 do documento. É só forma, já que a contagem dos 17 bate.
- O nome do teste em "Teste que reproduz" (linha 34) é só o começo do nome real do caso, que termina com ": o item 5 é sobre a rubrica e os critérios". Vale escrever o nome inteiro, para quem procurar pelo texto.

## revisor-geral · 3ª rodada · APROVADO · 2026-12-17 01:57:53 · `tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção de processo e não toca a arquitetura. O diff mexe só em `revisores.test.ts` e nos blocos de "Mutações" do documento, como a ordem r2 pede.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Conferi a ordem `.processo/ordens/2026-12-17-pedagogia-reviewer-e-a-discursiva-r2.md` item por item:
- **Item 1 (feito):** `tools/processo/harness/revisores.test.ts:396` agora prende `'Acionar em tarefa que gera conteúdo educacional ou corrige objetiva'`. O documento ganhou o bloco de mutação que volta a frase para "gera ou corrige conteúdo educacional", com `falha:` nessa asserção. Essa mutação deixa intacto "correção de objetiva, feedback, tutor", então só a asserção nova fica vermelha.
- **Item 2 (feito):** `revisores.test.ts:397` prende o parêntese inteiro, `'(objetiva, Tutor e material, nunca o texto do aluno em discursiva ou redação)'`. O bloco antigo, que apaga o "nunca", passou a apontar para a asserção nova. Um bloco novo apaga "objetiva, Tutor e material, ", e com isso a asserção antiga continuaria verde e só a nova pega. A contagem "17 blocos" do cabeçalho de "Mutações" confere.
- A recomendação deixada sem aplicar (`toContain('D55')`) está justificada na tabela "Sem aplicar" da ordem. O item 8 do `conformidade-reviewer` vai como tarefa própria pela linha "Para o Joaquim", como eu pedi na 2ª rodada.

Recomendações:
- `tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md`: entre o bloco `devolutiva de objetiva ou do Tutor` e o bloco `Acionar…` falta a linha em branco. O mesmo acontece entre o bloco `Correção de discursiva` e o `D55`. É só aparência, mas os outros blocos são separados por linha em branco.

Arquivos auditados:
- tools/processo/harness/revisores.test.ts
- .claude/agents/pedagogia-reviewer.md
- tasks/correcoes/2026-12-17-pedagogia-reviewer-e-a-discursiva.md
