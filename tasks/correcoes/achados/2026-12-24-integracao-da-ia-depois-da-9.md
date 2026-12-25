# Achados das revisões — `tasks/correcoes/2026-12-24-integracao-da-ia-depois-da-9.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-24 23:17:00 · `tasks/correcoes/2026-12-24-integracao-da-ia-depois-da-9.md`

VEREDITO: APROVADO

**Escopo:** respeitado. O diff mexe só nos dois arquivos de teste e no documento. O log do run 51697687556 (job "integração 2/3") traz exatamente os três vermelhos descritos (3 falhas em 1966), com as mesmas asserções.

**Aderência à Tech Spec:** ok. A correção segue o `cenarios.md` da F7, linha 65 (RF7, "cabem no pior caso de 600") e a §6 (ordem do `semModelo`). O caso de integração ficou com o mesmo tratamento do par de unidade, `packages/core/src/ia/limite-da-execucao.test.ts:166-170`. Nenhuma decisão nova que precisasse ir para a `techspec.md` ou o `cenarios.md`.

Também conferi no código estas afirmações do documento:
- A mensagem nova tem 9 palavras antes dos dois-pontos, e a antiga tinha 11. O limite é 10.
- `packages/core/src/ia/llm-gateway.ts` valida o `esquemaDeEntrada` antes de consultar o `semModelo`. Por isso os casos de 601 caracteres, 600 letras em NFC e 600 emojis do `assistente.int.test.ts` seguem provando o que dizem.
- `tarefaComLimite` copia a tarefa inteira. O caso "com um passo a menos" passa pela mesma asserção e pela mesma retirada da regra.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

**Bloqueantes:** nenhum

**Recomendações:**
- `apps/api/src/ia/limite-da-execucao.int.test.ts:363-366`: o comentário, a retirada do `semModelo` e a asserção `nome === 'propor_ferramenta'` agora estão copiados em dois arquivos. Foi essa falta de sincronia que causou o defeito. Um auxiliar comum junto de `piorEntradaDaTarefa` faria a próxima regra sem modelo mudar um lugar só.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-24 23:18:15 · `tasks/correcoes/2026-12-24-integracao-da-ia-depois-da-9.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum. A correção não cria nem altera caminho; a busca por insert/update em `nota` e por `lancadaPor` em apps, packages, infra e tools não achou nada — todos com autor humano? não se aplica
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nenhum fluxo de aprovação mudou)
Supervisão do tutor: ok (o Tutor não mudou)
Autonomia declarada e visível: sim (inalterada pela correção)
Bloqueantes: nenhum
Recomendações: duas, abaixo
```

**O que conferi**

- **Só teste mudou.** Nada de produção foi alterado: `respostaSemModelo` continua na frente do modelo em `packages/core/src/ia/tasks/propor-ferramenta.ts:271`. A ordem dela é a mesma: recusa da D55, cartão da Rubrica, texto colado.
- **A retirada da regra fica no teste.** Em `apps/api/src/ia/limite-da-execucao.int.test.ts:365-367`, o `semModelo` sai de uma cópia da tarefa, só para medir o limite de passos e de custo.
    - A linha 366 exige que a regra responda o pior pedido do `propor_ferramenta` e de nenhuma outra tarefa. Se a regra parar de responder ali, o teste cai.
    - As conferências de saída da D55 (`conferir` e `reservaQuandoInvalida`) continuam na cópia.
- **A D55 segue provada onde já era.** A regra de texto colado é coberta por `apps/api/src/assistente/texto-colado.int.test.ts` e `packages/core/src/ia/tasks/texto-colado.test.ts`, que não mudaram.
- **A privacidade da conversa do professor segue provada** (regra 70, item 8). Em `apps/api/src/ia/ia.int.test.ts:1070`, a mensagem nova tem 9 palavras antes dos dois-pontos, abaixo das 10 do detector, e por isso volta ao modelo. O nome fictício, a condição e a palavra marcada continuam nela, e as asserções não foram afrouxadas.

**Testes**

- **Primeira execução:** 10 falhas em 96, nenhuma nos três casos desta correção. Logo depois havia outro `vitest` rodando os mesmos dois arquivos neste andar.
- **Segunda execução, sozinho:** `Tests 96 passed (96)`, com a árvore igual. A interferência entre execuções é a explicação provável, mas não a provei. As falhas não contam contra a correção.
- **Não reexecutei** as três mutações do documento.

**Recomendações (não bloqueiam)**

1. **Consumo na resposta sem modelo:** `texto-colado.int.test.ts` lê só a `origem` da linha `regra_fixa`. Vale afirmar ali também que `entrada` e `saida` são nulas. O texto colado pode ser de aluno, e o caso de `ia.int.test.ts` agora cobre só a chamada ao modelo. O código já protege os dois caminhos, em `packages/core/src/ia/llm-gateway.ts:340`.
2. **Revisores em paralelo:** as execuções de integração do mesmo andar usaram o mesmo ambiente (`educa-teste-3`). Vale uma trava ou um ambiente por execução, para que um vermelho falso não vire reprovação.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-24 23:18:35 · `tasks/correcoes/2026-12-24-integracao-da-ia-depois-da-9.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum. A correção só mexe em teste; não muda código de produção, DTO, rota, migration nem prompt. Os casos passam por `consumo_ia`, `execucao_agente` e `mensagem_agente`, que já existiam.

**Fora da tabela de dados do docs/lgpd.md:** nada. As linhas 70 e 109 já cobrem a conversa do professor e a `entrada`/`saida` nulas na proposta de ferramenta.

**Autorização por objeto:** ok, sem rota nova ou alterada.

**Logs:** limpos.
- A asserção nova em `limite-da-execucao.int.test.ts` compara só um booleano, então uma falha não imprime o conteúdo da mensagem.
- O documento diz que a instrumentação temporária que registrava mensagens não ficou na árvore. O `git status` confirma: nenhum arquivo de produção está alterado.

**Auditoria:** não se aplica, nenhuma ação auditável mudou.

**Envio externo:** nenhum. Os dois arquivos usam adaptador falso, e o caso do consumo segue exigindo `origem: 'falso'` e `envio_externo: false`. Tirar o `semModelo` vale só para a cópia da tarefa dentro do teste; no produto, o texto colado continua sem ir ao modelo.

**Seed/fixture:** sintético. "Enzo, que tem dislexia" é inventado e já estava no caso. Mantê-lo é certo: é o conteúdo sensível que o teste prova não ser copiado para o consumo.

**O que conferi:**
- **A prova de privacidade continua valendo.** A mensagem nova tem 9 palavras antes dos dois-pontos, abaixo das 10 do texto colado, e volta ao modelo. O caso ainda exige `entrada` e `saida` nulas, a palavra marcada fora de `consumo_ia` e `execucao_agente`, e uma única ocorrência em `mensagem_agente`.
- **Testes:** rodei os dois arquivos duas vezes.
  - Na primeira, 7 dos 96 casos falharam, todos em `limite-da-execucao.int.test.ts`. Nenhum é dos três desta correção.
  - Outros revisores rodavam os mesmos arquivos naquele momento. Repeti sem outra execução em curso e deu `96 passed (96)`. A disputa pelo ambiente de teste é a causa provável, mas não a isolei.
- **Mutações:** não executei as três do documento.

**Pergunta de fechamento:** a resposta não muda com esta correção. O registro do que foi guardado e para onde foi enviado segue igual.

**Bloqueantes:** nenhum

**Recomendações:**
- `apps/api/src/assistente/texto-colado.int.test.ts:59`: o caso lê só a `origem` da linha de consumo. O texto colado é o que mais pode trazer redação de aluno, então vale conferir ali também `entrada` e `saida` nulas. Hoje isso já é garantido pelo check do banco e pelo código comum do gateway (`packages/core/src/ia/llm-gateway.ts:340`), por isso não bloqueia.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-24 23:18:56 · `tasks/correcoes/2026-12-24-integracao-da-ia-depois-da-9.md`

```
VEREDITO: APROVADO
Caminho quente tocado: IA (só nos testes; nenhum arquivo de produção mudou)
Rate limit: ok (inalterado)
Fila e prioridade: ok (inalterada; a mesma `FILA_DA_TAREFA` do teste)
Concorrência: protegida (nenhuma operação nova)
Índice e paginação: ok (nenhuma query de produto nova)
Degradação de IA: ok (inalterada)
Migration: não se aplica
Métrica e alerta: ok (nada novo no caminho quente; o teste segue conferindo `ia.execucao.no_limite`)
Bloqueantes: nenhum
Recomendações: uma, abaixo
```

**O que conferi**

- **Limite por execução:** segue provado para todas as tarefas do catálogo. Em `apps/api/src/ia/limite-da-execucao.int.test.ts:362-367`, o `semModelo` sai só de uma cópia da tarefa dentro do teste. As asserções de número de passos, de gasto entre 90% e 100% do limite e de corte com um passo a menos não foram afrouxadas.
- **Regra sem modelo:** a linha 366 exige que ela responda o pior pedido só em `propor_ferramenta`. Se outra tarefa passar a pular o modelo no pior caso, o teste cai.
- **Gateway:** em `packages/core/src/ia/llm-gateway.ts:373`, a resposta de regra vem depois da validação do esquema e da suspensão, e antes do orçamento e da chamada ao modelo. O texto colado não gasta a cota do provedor às 10h.
- **Provedor pago:** nenhum. Os dois arquivos usam adaptador falso ou roteirizado.
- **Teste de carga:** não precisa mudar, porque o comportamento de produção é o mesmo.

**Testes**

- **1ª execução:** 10 falhas em 96, nenhuma nos três casos da correção. Outros revisores rodavam os mesmos arquivos no mesmo ambiente (`educa-teste-3`).
- **2ª execução, sem outro `vitest` ativo:** `Tests 96 passed (96)`, com os mesmos dois arquivos de teste. A disputa pelos jobs na mesma fila é a causa provável, mas não a isolei.
- **Mutações:** não executei as três do documento.

**Recomendação (não bloqueia)**

- **Ambiente de teste por execução:** execuções de integração simultâneas no mesmo andar dividem o Postgres e o Redis, e três revisores desta rodada viram vermelho falso. Vale uma trava por andar ou um prefixo de fila por execução, em trabalho próprio, para que isso não vire reprovação indevida nem esconda uma falha real.

## test-engineer · 1ª rodada · APROVADO · 2026-12-24 23:19:34 · `tasks/correcoes/2026-12-24-integracao-da-ia-depois-da-9.md`

VEREDITO: APROVADO

**Cenários exigidos**

A correção mexe só em teste, então exigi os três casos vermelhos do sintoma e a regra que cada um prova:
1. A conversa do professor não é copiada para o consumo quando a chamada vai ao modelo.
2. No pior caminho de cada uma das nove tarefas, todas as chamadas saem e o gasto fica entre 90% e 100% do limite.
3. Com um passo a menos no limite, o mesmo caminho é cortado antes da última chamada.
4. Nenhum outro teste ficou verde sem medir nada por causa da regra do texto colado.

Permissão, isolamento e concorrência não se aplicam: nenhum código de produção mudou, e os casos que já existiam nos dois arquivos seguem intactos.

**Cobertos**

- **Item 1:** `apps/api/src/ia/ia.int.test.ts:1068`.
  - A mensagem nova tem 9 palavras antes dos dois-pontos, e o detector só age a partir de 10 (`PALAVRAS_DO_TRECHO_COLADO`, em `packages/core/src/conformidade/d55.ts`).
  - A asserção `origem: 'falso'` prova que ela chegou ao modelo. `entrada: null`, `saida: null` e a busca pela palavra marcada provam a regra.
- **Itens 2 e 3:** `apps/api/src/ia/limite-da-execucao.int.test.ts:363-367`.
  - Tirar o `semModelo` não esconde a regra testada, que é o limite. O caminho da regra pelo processador é provado em `apps/api/src/assistente/texto-colado.int.test.ts`.
  - A asserção `toBe(nome === 'propor_ferramenta')` fica vermelha se a regra do Assistente deixar de responder ou se a de outra tarefa passar a responder.
- **Item 4:** o documento varreu `assistente`, `ia`, `governanca`, `artefato` e a volta da F7.
  - Li também as mensagens ao Assistente em `volta-da-f6f`, `expurgo-da-conversa`, `leitura-por-serie`, `entrega` e `sentinela`. Todas são curtas e sem separador, e nenhuma cai no detector.
  - Não conferi as mensagens dos e2e.
- **Mutações:** li os três blocos contra o código e cada um chega à asserção que cita. Não os reexecutei. O `--faltando` não lista nenhuma linha.
- **Resto:** não há `.skip`, teste comentado nem provedor pago.

**Execução dos testes**

- Sem outra execução visível em paralelo, os dois arquivos deram `Tests 96 passed (96)`.
- Antes disso tive duas rodadas vermelhas, com 9 falhas e depois 1, em casos diferentes a cada vez. Nenhuma foi em um dos três casos corrigidos.
- Nas duas, outros revisores rodavam os mesmos arquivos ao mesmo tempo, sobre os mesmos contêineres (`educa-teste-3`). Os logs deles mostram o mesmo padrão.
- Atribuo as falhas a essa disputa, porque somem quando a execução roda sozinha. Não isolei o mecanismo, e o diff não toca nesses casos.

**Bloqueantes:** nenhum

**Recomendações**

- `apps/api/src/ia/ia.int.test.ts:1070`: a mensagem está a uma palavra do limite do detector. Uma frase mais curta, que mantenha o nome e a dislexia, evita que o caso volte a cair se alguém a editar. A asserção de `origem` acusaria a queda.
- `apps/api/src/ia/limite-da-execucao.int.test.ts:363-366` e `packages/core/src/ia/limite-da-execucao.test.ts:166-169`: o mesmo trecho está copiado nos dois. Um auxiliar junto de `piorEntradaDaTarefa` evitaria repetir a falta de sincronia que causou este defeito.
- Processo: vários revisores rodando os mesmos testes de integração no mesmo ambiente produzem vermelho falso. Vale levar à retro uma execução por vez ou um ambiente por revisor.

## test-engineer · 2ª rodada · APROVADO · 2026-12-24 23:29:59 · `tasks/correcoes/2026-12-24-integracao-da-ia-depois-da-9.md`

VEREDITO: APROVADO

Auditei só o diff desde a 1ª rodada e o que ele afeta. A 1ª rodada não exigiu correção.

**Cenários exigidos:**
1. A conversa do professor que chega ao modelo não é copiada para o consumo.
2. O pior caminho do `propor_ferramenta` é medido com as chamadas ao modelo acontecendo, e com um passo a menos o limite barra.
3. A regra sem modelo responde o pior pedido do `propor_ferramenta` e de nenhuma outra tarefa.

Permissão, isolamento e concorrência não se aplicam: a correção só mexe em teste, sem rota, query ou regra nova.

**Cobertos:**
- **Cenário 1:** `ia.int.test.ts`, "a conversa do professor não é copiada para o consumo…".
  - A mensagem nova tem 5 palavras antes dos dois-pontos e 4 depois. O limite do detector é 10 (`d55.ts:355`), e ela também fica fora dos outros critérios de texto colado.
  - Rodei o caso e ele passou (1 passou, 64 filtrados pelo `-t`). A asserção `origem: 'falso'` prova que a chamada foi ao modelo.
  - Continuam as asserções de `entrada` e `saida` nulas, da ausência da palavra marcada no consumo e na execução, e da presença dela em `mensagem_agente`.
- **Cenários 2 e 3:** `limite-da-execucao.int.test.ts` não mudou desde a rodada aprovada, e não o rodei de novo.
- **Mutações:** os três blocos continuam válidos, porque a troca da frase não muda o que eles alteram nem o teste citado. Não há código de produção no diff, então não falta bloco. Não executei as mutações: a prova delas é do portão.
- **Outras checagens:** o diff não tem `.skip`, teste comentado nem mock que esconda a regra, e a IA é o adaptador falso.
- **Recomendações da 1ª rodada:** o auxiliar comum e o consumo da resposta por regra estão no `TODO.md`, com dono. O das integrações simultâneas já estava lá (`TODO.md:6330`, dono Arquiteto).

**Bloqueantes:** nenhum

**Recomendações:** nenhuma nova

Arquivos relevantes:
- `apps/api/src/ia/ia.int.test.ts`
- `apps/api/src/ia/limite-da-execucao.int.test.ts`
- `packages/core/src/conformidade/d55.ts`
- `tasks/correcoes/2026-12-24-integracao-da-ia-depois-da-9.md`
- `TODO.md`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-24 23:30:03 · `tasks/correcoes/2026-12-24-integracao-da-ia-depois-da-9.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações: nenhuma nova
```

**O que conferi nesta rodada**

- **Mensagem do caso:** em `apps/api/src/ia/ia.int.test.ts:1071`, a nova frase tem 5 palavras antes dos dois-pontos e 4 depois. O detector age a partir de 10 (`PALAVRAS_DO_TRECHO_COLADO`, em `packages/core/src/conformidade/d55.ts:355`). O nome, a dislexia e a palavra marcada continuam nela, e nenhuma asserção foi afrouxada. `origem: 'falso'` segue exigindo que a mensagem chegue ao modelo.
- **Documento da correção:** a contagem de palavras foi atualizada e bate com o código.
- **Recomendações da 1ª rodada:** duas foram para o `TODO.md`, com dono. A terceira, sobre revisores em paralelo, já estava registrada em `TODO.md:6330`, como o documento afirma.
- **Resto da árvore:** `limite-da-execucao.int.test.ts` não mudou desde a rodada aprovada, e nenhum arquivo de produção está alterado.

Não reexecutei os testes nem as mutações; usei o carimbo do portão.
