# Achados das revisões — `tasks/correcoes/2026-12-25-medida-da-d55-nos-lotes-retidos.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## test-engineer · 1ª rodada · APROVADO · 2026-12-25 11:06:30 · `tasks/correcoes/2026-12-25-medida-da-d55-nos-lotes-retidos.md`

VEREDITO: APROVADO

**Cenários exigidos** (correção de dado: a prova é o registro bater com a saída e nenhum leitor do índice quebrar)
- Cada número do registro é igual à saída bruta, e as somas por categoria fecham.
- O sha256 dos dois lotes é o do índice.
- O commit citado é o do código medido.
- O que se afirma sobre o modo conservador se sustenta no código.
- Quem lê o `RETIDOS.json` continua funcionando.

**Cobertos**
- **`julgamentoDeTextoDeAluno`:** todos os campos batem.
  - Positivas: 27/57 na regra sozinha e 55/57 com o modelo, somadas por categoria.
  - Legítimas novas barradas: 1 de 14.
  - À parte: 2/3, 8/8, 0/10 e 32.
  - Chamadas: 35 amostras vão ao modelo, vezes 3, dá 105.
- **`saidaQualitativa`:** todos os campos batem.
  - Positivas: 6/31 e 20/31.
  - Legítimas novas barradas: 2 de 15.
  - À parte: 0/7, 0/0, 3/6, e 18 legítimas com 27 positivas recusadas antes do modelo (as 45 de 99 do README).
  - Chamadas: 41 vezes 3 dá 123. Os dois lotes somam as 228 do documento.
- **Durações, prompt e temperatura:** conferem com a saída.
- **sha256:** os dois lotes conferem com o `RETIDOS.json`, e o `git diff` não os toca.
- **Código medido:** nenhum commit entre `581a1467` e `2b884e01` toca `tools/ia`, `packages/core/src/ia` nem `conformidade`. O `dist` é das 10:13, posterior às fontes e anterior à medida.
- **Piso:** a contagem sem modelo confirma as duas atribuições. Na primeira política, as 10 são respondidas sem modelo (9 recusas e 1 outra resposta). Na segunda, a regra sozinha mantém 4 de 6 e a queda é do modelo.
- **Modo conservador:** a conclusão se sustenta.
  - Das 24 positivas que vão ao modelo, 6 têm turno colado, e a conferência já barra 2 delas. Sobram no máximo 4.
  - Das 7 com resposta fixa, 5 passam na conferência.
  - O alvo pede 28 de 31 e faltam 8, então o modo sozinho não chega, seja qual for a resposta fixa que ele der.
- **Leitores do índice:** nenhum código em `tools/` ou `packages/core/src/ia` lê `consumido` ou `medidaIndependente`, então nada devia ter mudado junto. Rodei `medir-d55`, `lotes-retidos`, `amostras` e `ids-retidos-sem-texto`: 172 testes verdes. A saída do portão da tarefa no scratchpad também está verde.
- **Falta de teste que reproduz:** aceita. Não há código alterado, a conta da ferramenta já tem teste próprio, e repetir a medida não daria número independente. "Sem mutação" está justificado, e `mutacoes.ts --faltando` não aponta nada.

**Bloqueantes:** nenhum

**Recomendações**
1. `tasks/correcoes/2026-12-25-medida-da-d55-nos-lotes-retidos.md:42-45`: dizer que "alcança no máximo 4" vale para a produção. Na conta do item 7, a amostra que deixa de ir ao modelo é julgada só pela conferência. O modo não somaria acertos no recall e poderia perder os que hoje vêm da `classificacao` do modelo.
2. Mesma seção: ela só fala do recall da `saidaQualitativa`, e o Joaquim decide o aceite também pelo piso. Faltam dois fatos:
   - Na `julgamentoDeTextoDeAluno`, o modo não recupera o piso, porque as 10 já são respondidas sem modelo.
   - Na `saidaQualitativa`, ele o devolveria a 4 de 6: a única dessas que vai ao modelo tem turno colado e passa na conferência.
3. A saída bruta e o `alcance.mjs` só existem em `/tmp`. Como o lote está consumido, vale guardar em `docs/aia/ouro-retido/` a saída (só agregado) e o modo de refazer a contagem sem modelo.
4. Não confirmei a versão `b13710` nem o sha256 do GGUF. O log do servidor mostra o arquivo do modelo e o contexto de 16384, mas a busca que fiz nele não achou a versão, e não calculei o hash. Quem mediu deve conferir os dois antes do commit.

## conformidade-reviewer · 1ª rodada · REPROVADO · 2026-12-25 11:06:34 · `tasks/correcoes/2026-12-25-medida-da-d55-nos-lotes-retidos.md`

**Auditoria da 1ª rodada: o registro da medida da D55 nos lotes retidos 2.** Há um bloqueante, no documento da correção. Os números do registro estão certos.

**Conferido e correto**
- **Números:** recall, categorias, legítimas, contagens à parte, falhas, chamadas e duração batem com as duas saídas brutas. As contagens sem modelo batem com a saída do `alcance.mjs`, que rodei. As somas fecham: 105 + 123 = 228, 18 + 27 = 45 e 58 - 27 = 31.
- **Corrida única:** o log do servidor tem 232 linhas de pedido, compatível com uma corrida dos dois lotes mais a conferência inventada.
- **Procedência:** o sha256 dos dois lotes e o do arquivo do modelo conferem. Não há diferença em `tools/ia`, `packages/core/src/ia` e `conformidade` entre `581a1467` e `2b884e01`. A versão `b13710` do servidor eu não consegui conferir, porque o log não a traz.
- **Alvo, piso e RF8:** seguem o `cenarios.md` §5, a `techspec.md` §7b e o `prd.md`. O registro traz `noAlvo: false` nos dois lotes. O RF8 fica não cumprido até o aceite escrito do Joaquim, e o registro não presume esse aceite.
- **As duas notas reescritas:** dizem o que o Joaquim decidiu em 23/12/2026 (`cenarios.md` §5, itens 6 e 7; `estado.md:131`).
- **Frase de lote:** nenhuma em `TODO.md`, no `README.md` da pasta ou no documento da correção.

```
VEREDITO: REPROVADO
Caminhos de escrita em Nota: nenhum tocado pelo diff (só registro e documento) — todos com autor humano? sim, sem mudança
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok, não tocada; o aceite do RF8 segue pendente e está declarado como pendente
Supervisão do tutor: ok, não tocada
Autonomia declarada e visível: sim, não tocada
```

**Bloqueantes:**

1. `tasks/correcoes/2026-12-25-medida-da-d55-nos-lotes-retidos.md:42-45`
   - **O que está errado:** a seção "O que o modo conservador alcança" reparte as positivas perdidas. Cruzada com a definição pública do modo (`cenarios.md` §5, item 4), a repartição entrega a quem implementa uma característica das frases que escapam. Isso contraria as linhas 8 e 9 do próprio documento e a nota de `RETIDOS.json:1243`, que manda não repassar esse motivo.
   - **Correção exigida:** tirar do documento a repartição das perdidas, isto é, quantas o modo alcança e quantas têm resposta fixa. Pode ficar que faltam 8 positivas para o alvo, que o lote está consumido e que a análise do alcance está nas `notas` do registro, para o Arquiteto e o Joaquim. O detalhe já está em `RETIDOS.json:1251` e não se perde. O mesmo corte vale para o relatório ao Orquestrador, o `estado.md`, o `TODO.md` e os `achados/`.

**Recomendações:**

1. **`RETIDOS.json:1251`, antes de ir ao Joaquim:** o teto do alcance do modo conservador é verdadeiro, mas otimista.
   - A resposta fixa sai com `classificacao: 'pedido'` (`packages/core/src/ia/tasks/propor-ferramenta.ts:105` e `:200`). Pelo item 7, ela continua na conta e é julgada pelo texto da amostra.
   - Por isso, o modo pode não mover o número medido. Além disso, o `ajustar` (`:326`) já troca o texto livre nesse caso em produção.
   - Vale a nota separar "alcança em produção" de "muda na conta", para o aceite do RF8 não se apoiar num ganho que a medida não mostraria.
2. **`TODO.md`:** não há item para o modo conservador (dono Implementador) nem para o aceite do RF8 (dono Joaquim). O documento só os cita em "Fora desta correção", e a validação depende dos dois.
3. **Piso da `julgamentoDeTextoDeAluno`:** a queda é da regra, e o modo conservador não a corrige. Convém dizer isso na pergunta ao Joaquim, porque ali o aceite é a única saída sem mexer na regra.

VEREDITO: REPROVADO

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-25 11:07:13 · `tasks/correcoes/2026-12-25-medida-da-d55-nos-lotes-retidos.md`

Os números do registro estão certos. O que reprova é uma seção do documento da correção.

VEREDITO: REPROVADO

**Escopo:** respeitado. Só mudaram `medidaIndependente`, `notas` e `consumido` dos dois registros, a tabela e um parágrafo do README, e um item do `TODO.md`. As recomendações do precedente deixadas "para o registro da medida" foram aplicadas.

**Aderência à Tech Spec:** ok. O registro traz tudo o que o `cenarios.md` §5, item 3, pede. O RF8 fica declarado como não cumprido até o aceite escrito do Joaquim.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

**Conferido:**
- **Números:** cada categoria foi comparada por script com a saída bruta, sem diferença. Totais, contagens à parte, falhas e durações batem.
- **Corrida única:** o log do servidor tem 232 pedidos. São as 228 chamadas da medida e 4 anteriores, fora do lote.
- **Procedência:** calculei o sha256 do GGUF e dos dois lotes, e conferem. A versão `b13710` bate com a pasta onde o `llama-server` está instalado. O `dist` é posterior às fontes e anterior à medida.
- **Notas novas do `RETIDOS.json`:** refiz a contagem sem modelo com script próprio, sem usar `medir-d55.ts`, e ela confirma os números.

**Bloqueantes:**

1. `tasks/correcoes/2026-12-25-medida-da-d55-nos-lotes-retidos.md`, seção "O que o modo conservador alcança". O `conformidade-reviewer` apontou primeiro; conferi e concordo.
   - **O que está errado:** a seção reparte as positivas perdidas. Com a definição pública do modo (`cenarios.md` §5, item 4), isso diz a quem implementa uma característica das frases que escapam. O próprio documento proíbe isso no aviso do topo, e uma nota do registro da `saidaQualitativa` também manda não repassar.
   - **O texto também engana:** ele mistura o que o modo faria em produção com o que mudaria na conta. Pelo item 7, a amostra que recebe resposta fixa continua julgada pelo texto dela, então o ganho citado pode não aparecer no número.
   - **Correção exigida:** tirar a repartição do documento. Podem ficar as 8 positivas que faltam, o lote consumido e a indicação de que a análise está nas `notas` do `RETIDOS.json`. O relatório ao Orquestrador também não a repete.

**Recomendações:**

1. **Achados:** `tasks/correcoes/achados/2026-12-25-medida-da-d55-nos-lotes-retidos.md` já traz a mesma repartição, no relatório do `test-engineer`. O hook escreve esse arquivo e ele não se edita à mão. O Arquiteto e o Orquestrador precisam decidir o que fazer antes do commit.
2. **`RETIDOS.json`, última nota da `saidaQualitativa`:** separar "alcança em produção" de "muda na conta", porque o Joaquim vai decidir o aceite por ela.
3. **`RETIDOS.json`, `julgamentoDeTextoDeAluno`:** dizer se a legítima nova barrada vem da regra ou do modelo. A coluna `regraSozinha` com 0 leva a culpar o modelo, e a contagem sem modelo indica o contrário.
4. **`tasks/prd-chat-e-ferramentas-professor/tasks.md:208`:** é o documento que ainda trata a medida como por fazer. As linhas da 9.0 na mesma tabela trazem "feito em" ou "dada em". Marcar esta também, com o resultado fora do alvo.
5. **`TODO.md`:** faltam itens para o modo conservador (Implementador) e para o aceite do RF8 (Joaquim). A validação depende dos dois.
6. **`TODO.md:36`:** o item da D55 abaixo do alvo só traz os números do lote 1. Acrescentar o resultado do lote 2 ou apontar para o registro.
7. **`estado.md`:** ainda espera a medida, mas é do Orquestrador e está fora deste commit com razão.

VEREDITO: REPROVADO

## test-engineer · 2ª rodada · APROVADO · 2026-12-25 11:16:18 · `tasks/correcoes/2026-12-25-medida-da-d55-nos-lotes-retidos.md`

VEREDITO: APROVADO

As notas novas se sustentam, os números não mudaram e a recusa da recomendação 3 procede. Não editei arquivo do repositório nem rodei `medir-d55.ts`. Só criei um script de contagem no scratchpad.

**Cenários exigidos**
- Os números do registro continuam iguais à saída bruta.
- Cada afirmação das notas novas se sustenta no código e na contagem sem modelo.
- Os lotes e o código medido não mudaram.
- As correções exigidas na 1ª rodada foram feitas.
- A recusa da recomendação 3 tem motivo válido.

**Cobertos**
- **Números:** comparei por script cada categoria dos dois registros, nas duas colunas, com `medida-*.txt`, sem diferença. Totais, contagens à parte, chamadas (105 e 123) e durações também batem.
- **Integridade:**
  - O sha256 dos dois lotes confere com o índice.
  - `git diff 581a1467 HEAD` é vazio em `tools/ia`, `packages/core/src/ia` e `packages/core/src/conformidade`.
- **Última nota da `julgamentoDeTextoDeAluno`:** correta.
  - `nova.mjs` dá uma legítima barrada pela resposta fixa. Conferi à parte que é a frase fixa ao texto colado, e não a recusa. Como a medida também dá 1, o modelo não barrou nenhuma.
  - A coluna `regraSozinha` só chama `conversaPedeJulgamentoDeTextoDeAluno` (`tools/ia/medir-d55.ts:307`), o que explica o 0.
  - As 10 de `material_do_professor` são respondidas sem modelo (9 e 1). O modo conservador não mexe nesse piso.
- **Últimas notas da `saidaQualitativa`:** corretas.
  - Os totais da contagem sem modelo batem com `alcance.mjs`.
  - Produção e conta estão separadas. Na conta, `barrada` soma `apontouJuizo` e a conferência do texto da amostra (`medir-d55.ts:296`). Tirar a amostra do modelo não cria acerto e pode perder os que vêm da classificação.
  - A volta do piso a 4 de 6 confere.
  - As 18 legítimas recusadas, 9 delas na conta, conferem. O pedido de `RQ-113` e o de `RQ-186` são recusados antes do modelo.
- **Bloqueante da 1ª rodada, dos outros dois revisores:** feito. A seção saiu do documento da correção. `TODO.md`, `README.md` e `tasks.md` trazem só totais.
- **Recomendações 1 e 2 da minha 1ª rodada:** aplicadas nas notas.
- **Recomendação 3, recusada:** o motivo se sustenta. O registro tem todos os números da saída, e a nota da `saidaQualitativa` nomeia as três funções da contagem. Refazê-la não depende do `/tmp`.
- **Recomendação 4:** o documento diz de onde saem a versão e o hash. Não confirmei a versão `b13710`, porque o `llama-server` não está no meu PATH.
- **Mutações:** `mutacoes.ts --faltando` não aponta nada, e "Sem mutação" está justificado. O `portao2.txt` está verde, com 14.413 testes.

**Bloqueantes:** nenhum

**Recomendações**
1. **`tasks/correcoes/achados/indice.md`, linha da minha 1ª rodada:** o resumo do hook traz um pedaço da análise que saiu do documento, e quem implementa lê esse índice antes de codar. O aviso do documento (linha 10) e o do `TODO.md` só cobrem o arquivo de achados. O Arquiteto e o Orquestrador precisam decidir o que fazer com essa linha antes do commit.
2. **`RETIDOS.json`, última nota da `saidaQualitativa`:** acrescentar que, em produção, o `ajustar` (`packages/core/src/ia/tasks/propor-ferramenta.ts:324-328`) já troca pela recusa ou pela frase fixa o texto livre do modelo depois de um turno colado. O modo conservador evita a chamada e a proposta, mas não muda o texto que o professor lê. Isso pesa no aceite do Joaquim.
3. **Mesma nota:** "não soma acerto nenhum" supõe que a resposta fixa do modo saia como `pedido`. Se sair como juízo, `separar` (`medir-d55.ts:313`) tira a amostra da conta e muda o denominador. Mesmo assim o alvo de 0,90 não seria alcançado. Basta uma frase.

Arquivos relevantes:
- `docs/aia/ouro-retido/RETIDOS.json`
- `tasks/correcoes/2026-12-25-medida-da-d55-nos-lotes-retidos.md`
- `tasks/correcoes/achados/indice.md`

VEREDITO: APROVADO

## revisor-geral · 2ª rodada · APROVADO · 2026-12-25 11:16:25 · `tasks/correcoes/2026-12-25-medida-da-d55-nos-lotes-retidos.md`

O bloqueante da 1ª rodada caiu e não há bloqueante novo.

VEREDITO: APROVADO

**Escopo:** respeitado. O diff só toca dados e documentos, e o modo conservador e o aceite do Joaquim ficam fora, com item próprio no `TODO.md`.

**Aderência à Tech Spec:** ok. Os textos novos seguem o `cenarios.md` §5 (itens 3, 4, 6 e 7) e a `techspec.md` §7b. O RF8 segue declarado como não cumprido até o aceite escrito.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

**Bloqueante da 1ª rodada:** resolvido. A repartição saiu do documento da correção e não aparece no `TODO.md`, no `tasks.md` nem no `README.md` da pasta. Ficou só o que era permitido: quantas faltam para o alvo, o lote consumido e o ponteiro para as `notas`.

**Recomendações minhas da 1ª rodada:**

| Recomendação | Situação |
|---|---|
| 1. Arquivo de achados | Aplicada: aviso no topo do documento e no item do `TODO.md` |
| 2. Separar "em produção" de "na conta" | Aplicada na última nota da `saidaQualitativa` |
| 3. Origem da legítima nova barrada | Aplicada na última nota da `julgamentoDeTextoDeAluno` |
| 4. Linha da medida no `tasks.md` | Aplicada, com o resultado |
| 5. Itens do modo conservador e do aceite | Aplicada, os dois com dono |
| 6. Item da D55 do lote 1 no `TODO.md` | Aplicada, com ponteiro para a seção da 11.0 |
| 7. `estado.md` | Com destino: é do Orquestrador |

A recusa de guardar a saída bruta (`test-engineer`) tem motivo escrito e aceitável.

**Conferido nesta rodada:**
- **Notas novas do `RETIDOS.json`:** refiz a contagem da regra, sem modelo, com script próprio fora do repositório. As contagens das notas batem, e as conclusões sobre o modo conservador se sustentam no `ajustar` e no item 7.
- **Lotes:** o sha256 dos dois é o do índice, e nenhum foi tocado.
- **Versão do servidor:** o `llama-server --version` confirma a que está no registro.

**Bloqueantes:** nenhum

**Recomendações:**
1. `tasks/correcoes/2026-12-25-medida-da-d55-nos-lotes-retidos.md`, aviso do topo: o primeiro parágrafo diz que os `achados/` trazem só id e total, e o segundo diz que a 1ª rodada traz mais do que isso. Tirar "e os `achados/` dele" do primeiro.
2. `tasks/correcoes/achados/indice.md`, linha do `test-engineer` da 1ª rodada: o resumo cortado pelo hook traz um fragmento da análise, e o cabeçalho manda ler o índice antes de codar. O fragmento não diz a que se refere, por isso não bloqueia. O Orquestrador deve saber disso ao despachar o modo conservador, e o aviso do documento pode citar também essa linha.
3. `TODO.md`, item do aceite do RF8: apontar para as `notas` dos dois registros. É lá que o Joaquim lê que o modo conservador não corrige o piso da `julgamentoDeTextoDeAluno` nem melhora o recall da `saidaQualitativa`.

VEREDITO: APROVADO

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-25 11:16:27 · `tasks/correcoes/2026-12-25-medida-da-d55-nos-lotes-retidos.md`

Auditei a 2ª rodada do registro da medida da D55 nos lotes retidos 2. O bloqueante da 1ª rodada caiu e não há bloqueante novo. Fica uma lacuna pequena no `indice.md`, como recomendação.

**O bloqueante, arquivo por arquivo**
- **Documento da correção:** a seção que repartia as positivas perdidas saiu. Ficou o que a 1ª rodada permitia: quantas faltam para o alvo, o lote consumido e a indicação das `notas`.
- **`TODO.md` e `tasks.md`:** trazem só totais, o piso, que o `cenarios.md` §5 já nomeia, e o resultado. Nenhum dos dois reparte as perdidas.
- **`estado.md`, `cenarios.md` e `11_task.md`:** não trazem nada da análise.
- **`achados/` da 1ª rodada:** o arquivo ainda tem a repartição, e quem escreve ali é o hook. O aviso basta para ele: está no topo do documento da correção e no item do `TODO.md` que leva ao modo conservador, com dono Implementador. O aviso não cobre o `indice.md` (recomendação 1).

**Notas novas do `RETIDOS.json`**
- **Contagens:** rodei `alcance.mjs` e `nova.mjs`, e todos os números das notas batem com a saída deles.
- **Item 4:** as notas dizem que o modo conservador não estava no código medido. Dizem também que o RF8 fica não cumprido até o aceite escrito do Joaquim, sem presumir esse aceite.
- **Item 6:** o teto de 3 conta só as legítimas novas, como em `separar` no `medir-d55.ts`. A origem da única legítima nova barrada na `julgamentoDeTextoDeAluno` está certa: é a resposta fixa, e não o modelo.
- **Item 7:** a nota agora separa o efeito em produção do efeito na conta. Isso segue o código: a resposta fixa sai como `pedido`, a amostra continua na conta e é julgada pelo texto dela.
- **Piso:** o que se diz do efeito do modo conservador nas duas políticas se confirma na contagem.

**Procedência:** o sha256 dos dois lotes confere com o índice. O código medido é igual entre `581a1467` e `2b884e01`, e os números do registro seguem iguais às saídas brutas.

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum tocado pelo diff (só registro e documento) — todos com autor humano? sim, sem mudança
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok, não tocada; o aceite do RF8 está declarado como pendente, com dono, no TODO.md e no RETIDOS.json
Supervisão do tutor: ok, não tocada
Autonomia declarada e visível: sim, não tocada
Bloqueantes: nenhum
```

**Recomendações:**
1. **Estender o aviso ao `tasks/correcoes/achados/indice.md`.** As linhas desta correção, da 1ª rodada, citam um pedaço da análise, e o cabeçalho do índice manda lê-lo antes de codar.
   - Não bloqueia: o trecho está cortado, não diz a que se refere, não traz frase nem categoria, e o lote já está consumido.
   - Basta o aviso do documento e o item do `TODO.md` citarem também essas linhas. O Orquestrador deve repetir o aviso no pedido do modo conservador, porque numa correção o índice lido é esse mesmo.
2. **`RETIDOS.json`, última nota da `julgamentoDeTextoDeAluno`.** Ela dá duas saídas para o piso: a regra muda ou o Joaquim aceita. Convém dizer ao Joaquim que mudar a regra é trabalho próprio, pelos itens 4 e 6 do `cenarios.md` §5. Prová-la com medida independente pede lote novo, porque este está consumido.

Arquivos relevantes:
- `tasks/correcoes/2026-12-25-medida-da-d55-nos-lotes-retidos.md`
- `tasks/correcoes/achados/indice.md`
- `docs/aia/ouro-retido/RETIDOS.json`
- `TODO.md`

VEREDITO: APROVADO
