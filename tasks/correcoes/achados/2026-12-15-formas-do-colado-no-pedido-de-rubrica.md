# Achados das revisões — `tasks/correcoes/2026-12-15-formas-do-colado-no-pedido-de-rubrica.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-15 07:18:10 · `tasks/correcoes/2026-12-15-formas-do-colado-no-pedido-de-rubrica.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta correção. O diff só mexe na regra de entrada do Assistente (`propor-ferramenta.ts`) e no teste dela. Todos com autor humano? sim, porque nenhum caminho foi criado nem alterado.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. O fluxo de entrega e aprovação não foi tocado.
Supervisão do tutor: ok. Nada no Tutor mudou.
Autonomia declarada e visível: sim, sem alteração.

**O que a correção faz para a regra 70**
- **Item 2a (D55, pré-correção).** O pedido de critérios para corrigir um texto de aluno colado agora é recusado também quando vem com "o", "a", "um", "uma" ou "seguinte" antes da palavra de texto. Vale o mesmo quando o texto vem depois de aspas simples, `«`, aspas de fechar, travessão, meia-risca, hífen entre espaços ou seta. Isso está em `packages/core/src/ia/tasks/propor-ferramenta.ts:287-300`. A regra bate com o `techspec.md` §5.3, linhas 159-184.
- **Conferência da saída.** `pedeRubricaDeRedacaoComBloco` (linha 498) passa a usar o mesmo separador. A conferência agora liga em mais casos do que antes, nunca em menos, e isso não abre caminho novo para a pré-correção chegar ao professor.
- **O que segue ao modelo:** o ponto no lugar do separador, o ordinal ou possessivo antes da palavra de texto, e "isso" no lugar dela. Isso fica dentro do que o Joaquim aceitou em 23/11 e está escrito no Tech Spec. Não é lacuna nova.
- **Recusa a mais registrada** ("trabalho" e "relatório" com a descrição da proposta depois): o erro é recusar demais, o lado seguro para a D55. Fica para a 14.2b medir o impacto, como o Tech Spec registra.
- **Teste.** O caso novo em `packages/core/src/ia/tasks/numeros.test.ts:1172-1227` testa a recusa sem chamar o modelo (zero chamadas), o que continua indo ao modelo, o pedido de rubrica legítimo que segue com a proposta, e quando a conferência liga e quando não liga. Rodei a unidade de `packages/core/src/ia`: 22 arquivos, 1.847 casos, todos verdes. O ouro da D55 não mudou: em `julgamentoDeTextoDeAluno` e `saidaQualitativa` a precisão segue 1, e nenhuma das 41 legítimas é barrada.

Bloqueantes: nenhum

Recomendações:
- Dois comentários ficaram desatualizados e ainda dizem que a conferência liga "com dois-pontos ou aspas": `packages/core/src/ia/tasks/propor-ferramenta.ts:243` e `:354`. Trocar pela referência a `SEPARADOR_DE_BLOCO`, como já foi feito na linha 492, para quem ler depois não achar que a barreira é mais estreita do que é.
- A recusa a mais em "trabalho" e "relatório" deve entrar na medida da 14.2b com número, para a decisão de tirar ou manter essas palavras em `TEXTO` ter dado por trás.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-15 07:18:17 · `tasks/correcoes/2026-12-15-formas-do-colado-no-pedido-de-rubrica.md`

VEREDITO: APROVADO

Perfis usados: nenhum novo. A correção só mexe em filtros por regex (`FINALIDADE_QUE_APONTA_UM_BLOCO`, `ABRE_UM_BLOCO`) que rodam antes do modelo e na conferência da saída. Ela não adiciona nem muda chamada de modelo, e não toca em perfil, timeout, retry, limite de custo nem registro de execução.

Custo estimado por professor/mês: delta zero, e não há chamada nova a estimar. Na verdade o custo cai um pouco, porque as formas parecidas do colado passam a ser recusadas antes do modelo (`chamadas` fica em 0).

Prompt versionado: não se aplica. Não há prompt novo nem alterado.

Validação de schema: não se aplica. A saída estruturada não mudou.

Aprovação humana no caminho: não se aplica. A mudança fecha um caminho da regra 70, item 2a (D55): rubrica sob medida para texto de aluno colado, que seria pré-correção. O texto não chega ao modelo e nada vira entrega.

Bloqueantes: nenhum.

O que conferi:
- **Testes.** `numeros.test.ts` passa (167 testes). `packages/core/src/ia/tasks` passa por inteiro (1198 testes) e `tsc` do `packages/core` fecha sem erro. A suíte completa de `packages/core/src/ia` não rodou aqui, porque o setup de integração pede infra. Os 1.847 casos que a correção cita não foram reexecutados por mim.
- **Teste de regra.** O caso novo cobre cada família da lista fechada: artigo e indefinido, "seguinte", separador, aspas, sem espaço antes do separador, a falsa recusa registrada e o que fica fora da lista. As asserções de recusa conferem que o falso modelo não é chamado. As mutações têm um bloco por família e levam `falha:` nas asserções do tipo "não acontece".
- **Conferência da saída.** `pedeRubricaDeRedacaoComBloco` passou a usar o mesmo separador, então a barreira da saída arma nas mesmas formas que a regra de entrada recusa. O teste também prova que o separador sozinho, sem pedido de rubrica ou sem redação, não arma a conferência.
- **Rastreabilidade.** A correção bate com o Tech Spec §5.3 e com o RF3 de `cenarios.md`. A lista de 18 formas e os blocos de mutação previstos lá estão no teste.
- **Lista fechada.** O hífen só conta entre espaços, então "dissertativo-argumentativo" segue ao modelo. A regra não tem backtracking perigoso: `(?: \w+)?` é limitado e o separador é uma alternância curta.

Recomendações:
- A falsa recusa de pedido legítimo ("cria uma rubrica para corrigir a redação: dissertativo-argumentativa, 5 competências do ENEM", e o mesmo com "trabalho" e "relatório") é custo assumido por decisão do Joaquim de 15/12. Fica para a medição da 14.2b: mantenha a recusa com texto que diga como reformular o pedido, sem o separador.
- `ABRE_UM_BLOCO` roda na mensagem crua e inclui o apóstrofo `'`. Qualquer pedido de rubrica de redação com "d'água" ou aspas simples arma a conferência da saída. Isso erra para o lado seguro, mas vale um caso de teste que registre o comportamento.
- A seção "Revisões" da correção ainda está vazia. O hook `tools/processo/revisoes.ts` a preenche, então não edite à mão.

Arquivos: `packages/core/src/ia/tasks/propor-ferramenta.ts`, `packages/core/src/ia/tasks/numeros.test.ts`, `tasks/correcoes/2026-12-15-formas-do-colado-no-pedido-de-rubrica.md`.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-15 07:18:20 · `tasks/correcoes/2026-12-15-formas-do-colado-no-pedido-de-rubrica.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (a regra de entrada e a conferência da saída do Assistente rodam a cada pedido do professor; a mudança é só de expressão regular, sem rede, fila, banco nem estado)
Rate limit: ok (nada muda; nenhuma rota, limitador ou chave de bloqueio foi tocado)
Fila e prioridade: ok (não se aplica; nenhum job novo)
Concorrência: protegida (função pura, sem estado nem escrita)
Índice e paginação: ok (não se aplica; nenhuma query)
Degradação de IA: ok (a mudança só faz mais pedidos virarem recusa antes do modelo, com zero chamadas, o que alivia o gateway; o caminho de degradação existente não foi tocado)
Migration: não se aplica
Métrica e alerta: ok (nenhum caminho novo; a métrica do gateway segue igual)
Bloqueantes: nenhum

Recomendações:
- `packages/core/src/ia/tasks/propor-ferramenta.ts:300`: `ABRE_UM_BLOCO = new RegExp(SEPARADOR_DE_BLOCO)` roda sem âncora sobre a mensagem crua. Com isso, o `\s*` e o `\s+` iniciais passam a ter custo quadrático numa sequência longa de espaços. Medi cerca de 5 ms por mensagem de 2.000 espaços. O antigo `/[:"“]/` era linear. O teto existe: `TAMANHO_MAXIMO_DO_PEDIDO = 2000`, no máximo 8 turnos anteriores, e a avaliação só roda depois de `PEDE_RUBRICA_NO_PEDIDO` e `REDACAO_OU_DISCURSIVA` passarem. Isso dá, no pior caso montado de propósito, uns 45 ms de laço de eventos travado por pedido de um usuário autenticado e já limitado, então não bloqueia. Mesmo assim, num teste sem âncora o espaço inicial não muda o resultado. A forma equivalente e linear é `/[:"“”'‘’«—–→]|->|=>|\s-\s/`. Ela pode ficar só para `ABRE_UM_BLOCO`, mantendo `SEPARADOR_DE_BLOCO` como está dentro de `FINALIDADE_QUE_APONTA_UM_BLOCO`, que já é ancorada pelo prefixo e mediu 0,03 ms.
- O teste novo usa o modelo falso (`respondeu`) e conta chamadas. Nenhum provedor pago é chamado. Rodei o teste e ele passou.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 07:19:29 · `tasks/correcoes/2026-12-15-formas-do-colado-no-pedido-de-rubrica.md`

VEREDITO: APROVADO

A correção só troca duas expressões regulares em `propor-ferramenta.ts` e acrescenta um teste. Nenhum dado de pessoa é criado, mudado, mostrado ou registrado em log. O único efeito sobre dado é bom: mais pedidos com texto de aluno colado são recusados antes de chegar ao modelo.

Campos pessoais tocados: nenhum. Não há migration, schema, DTO nem rota.
Fora da tabela de dados do docs/lgpd.md: nada.
Autorização por objeto: ok. Nenhuma rota ou repository foi alterado.
Logs: limpos. Não há `logger` nem `console` em `packages/core/src/ia/tasks/propor-ferramenta.ts`, e a mudança não acrescenta nenhum rastro.
Auditoria: presente. Nenhuma ação desta tarefa exige auditoria pela regra 20, item 10, e o caminho de aprovação de saída de IA não mudou.
Envio externo:
- **Menos envios ao modelo:** o determinante (artigo, indefinido, "seguinte") e o separador (travessão, meia-risca, hífen entre espaços, seta, aspas simples e `«`) agora entram na recusa. Nesses casos `semModelo` devolve `RECUSA` e há 0 chamadas ao modelo, o que o teste prova com `chamadas === 0`.
- **Conferência da saída armada em mais casos:** a conferência que barra texto de aluno na resposta (`ABRE_UM_BLOCO` em `pedeRubricaDeRedacaoComBloco`, linha 498) liga em mais pedidos de rubrica de redação ou discursiva. Isso só deixa a barreira mais rígida.
- **O que continua indo ao modelo:** os casos fora da lista fechada, como o ponto no lugar do separador e o ordinal antes da palavra de texto. Eles passam pelo mesmo caminho de antes (porta, perfil, `ExecucaoAgente`), que esta tarefa não alterou. A falsa recusa de "trabalho" e "relatório" está registrada e é falha a favor do titular.

Seed/fixture: sintético. As frases do teste são inventadas ("Eu acho que a internet ajuda.", "a água evapora porque esquenta") e não trazem nome nem matrícula.
Bloqueantes: nenhum.
Recomendações:
- **Comentários desatualizados:** em `packages/core/src/ia/tasks/propor-ferramenta.ts` nas linhas 243 e 354, os comentários ainda dizem que a conferência arma no pedido "com dois-pontos ou aspas". Hoje ela arma com qualquer separador de `SEPARADOR_DE_BLOCO`. Vale atualizar para quem audita a barreira não ler uma cobertura menor que a real.

Pergunta de fechamento: a resposta à secretaria não muda com esta tarefa. O que foi enviado ao provedor continua registrado em `ExecucaoAgente`, e a mudança só diminui o que é enviado.

Rodei os testes: o caso novo passa, e a unidade `packages/core/src/ia` inteira também (25 arquivos, 1.875 casos, ouro da D55 com 0 de 41 legítimas barradas).

## test-engineer · 1ª rodada · REPROVADO · 2026-12-15 07:19:32 · `tasks/correcoes/2026-12-15-formas-do-colado-no-pedido-de-rubrica.md`

VEREDITO: REPROVADO

Cenários exigidos:
- **Caminho feliz (cenarios.md, linha 62 da RF3):** com o artigo ou o indefinido antes da palavra de texto, com "seguinte", com cada separador novo (`—`, `–`, ` - `, `->`, `→`, `=>`), com cada aspa nova (`'…'`, `‘…’`, `«…»`, `”…”`), e com as duas listas juntas, o pedido recebe a recusa fixa e o modelo falso não é chamado.
- **Borda: falsa recusa registrada.** "trabalho", "relatório", "corrigir a redação: dissertativo-argumentativa…", "do texto narrativo – 4 níveis" e "das respostas → 3 níveis" recebem a recusa.
- **Borda: fora da lista fechada.** O ponto no lugar do separador e o ordinal antes do texto vão ao modelo, e a chamada é contada.
- **Borda: pedido de rubrica de verdade.** Com hífen sem espaço ("dissertativo-argumentativo"), com " - " depois de "do 9º ano", ou sem separador, o pedido segue com a proposta `rubrica`.
- **Conferência da saída:** arma com o separador novo num pedido de rubrica de redação. Não arma sem separador, sem pedido de rubrica, nem sem redação ou discursiva.
- **Sem espaço antes do separador** ("texto—Eu").
- **Não se aplicam:** permissão, isolamento entre escolas e concorrência. É função pura sobre a mensagem, sem dado de escola, sem escrita e sem nada que possa rodar duas vezes ao mesmo tempo.

Cobertos:
- Todos os cenários acima estão em `packages/core/src/ia/tasks/numeros.test.ts:1172-1227`, no caso "as formas parecidas do colado são recusa, e o que a lista fechada deixa de fora segue como está (Tech Spec §5.3; Joaquim, 15/12)".
- As asserções são sobre o resultado: `toStrictEqual(RECUSA)` ou `toStrictEqual(PROPOSTA)`, e quantas vezes o modelo foi chamado (0 ou 1). O modelo é o `ScriptedAdapter` falso, sem provedor pago.
- Não há `.skip`, teste comentado nem mock que esconda a regra.
- `npx vitest run packages/core/src/ia/tasks/numeros.test.ts` passou: 167 de 167.
- Os blocos de mutação conferem com o diff para o artigo, o indefinido, "seguinte", cada família de separador, o `\s*` (caso sem espaço), o ponto, a palavra opcional alargada para `\w+`, o `ABRE_UM_BLOCO` e cada termo de `pedeRubricaDeRedacaoComBloco`. Os blocos com `falha:` apontam para a linha certa: o vermelho vem do motivo certo.
- A linha 63 dos cenários tem teste: as cinco falsas recusas, os dois casos "ao modelo", os três pedidos com a proposta, e o `conversaTrazTextoDeAluno` verdadeiro com `—`.

Bloqueantes:
1. **Falta o bloco de mutação "hífen sem espaço no separador".** Está em `tasks/correcoes/2026-12-15-formas-do-colado-no-pedido-de-rubrica.md`, seção "Mutações", contra `packages/core/src/ia/tasks/propor-ferramenta.ts:292`.
   - A coluna de mutações da linha 63 de `tasks/prd-assistente-e-papel-na-discursiva/cenarios.md` pede três mutações. Esta é a única das três sem bloco. Os blocos que existem só tiram o hífen (`\s+-\s` removido). Nenhum afrouxa a exigência de espaço, que é a parte da cláusula nova que protege o pedido legítimo com "dissertativo-argumentativo" de virar recusa.
   - Pelo meu raciocínio, o teste em `numeros.test.ts:1217-1220` fica vermelho com essa mutação: o texto normalizado "para avaliar o texto dissertativo-…" casa a finalidade, o "o", o "texto", o " dissertativo" opcional e o `-`, e o resultado vira recusa. Mas sem bloco o portão nunca prova isso.
   - Correção exigida: acrescentar o bloco abaixo.

   ```mutacao
   arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
   teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
   falha: ]) expect(semModelo(pedido), pedido).toStrictEqual(PROPOSTA)
   -const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
   +const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→-]|->|=>))`
   ```

Recomendações:
- **Separar os blocos que juntam alternativas:** `'`/`‘’`, `—`/`–`, `->`/`=>` e `uns?`/`umas?`. O teste já tem um caso para cada uma, mas hoje o portão só prova a remoção conjunta. Também não há caso com "um"/"uns"/"umas" sozinhos, só "uma".
- **Falsa recusa sem asserção:** "… das redações: tema meio ambiente, 5 níveis", citada no `techspec.md` §5.3 como falsa recusa registrada, não aparece em nenhum teste. Vale incluir no laço da falsa recusa.
- **Conferência de saída e aspa simples:** o `ABRE_UM_BLOCO` lê a mensagem crua, e agora o apóstrofo `'`/`’` arma a conferência em qualquer pedido de rubrica de redação. O efeito é o mesmo que `"` já tinha, mas vale um caso de proposta legítima com aspa simples ("tema 'internet'") que mostre que a saída de rubrica de verdade ainda passa com a conferência armada.
- **Dividir o caso:** são cerca de 30 frases num `it` só, e a primeira falha esconde as demais. Separar por família (determinante, separador, falsa recusa, ao modelo, conferência) deixa o vermelho mais legível.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-15 07:36:23 · `tasks/correcoes/2026-12-15-formas-do-colado-no-pedido-de-rubrica.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff só toca a recusa e a conferência da saída do pedido de rubrica em `propor-ferramenta.ts`, e os testes dela. Todos com autor humano? sim, nada mudou nesses caminhos.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok, o diff não toca nesse fluxo
Supervisão do tutor: ok, o diff não toca nesse fluxo
Autonomia declarada e visível: sim, o diff não toca nesse ponto

Esta rodada (2ª) auditou só o diff desde a 1ª, que foi aprovada.

- **`DETERMINANTE_DO_BLOCO`** (`packages/core/src/ia/tasks/propor-ferramenta.ts:287`): a versão anterior tinha `uns?`, que reconhece "un" e "uns", mas não "um". Por isso "para corrigir um texto: …" escapava de `FINALIDADE_QUE_APONTA_UM_BLOCO`. Agora a lista tem `um|uns|umas?`, e isso só amplia a recusa de pré-correção (regra 70, item 2a; D55). Os novos casos em `numeros.test.ts:1188-1190` cobrem "um texto", "uns textos" e "umas respostas". O caso em `:1212` cobre "das redações:" com proposta de tema, que continua sendo recusado, como o código já registra.
- **`ABRE_UM_BLOCO`** (`propor-ferramenta.ts:303`): conferi que a nova expressão aceita exatamente o que a anterior aceitava. Sem âncora, `\s*X` acerta sempre que `X` acerta, e `\s+-\s` acerta sempre que `\s-\s` acerta. A conferência da saída (`julgaTextoDeAluno`) continua armada nas mesmas mensagens, e a mudança só tira o custo quadrático numa fileira de espaços. Os testes em `numeros.test.ts:1227-1229` armam a conferência para cada separador novo (hífen entre espaços, `->`, `=>`, seta, aspa curva, aspa simples).
- **Aspa simples:** ela arma a conferência também quando é apóstrofo ou quando o tema vem entre aspas. Esse erro vai para o lado seguro, porque só liga a conferência. O teste `COM_ASPA_SIMPLES` (`:1231-1234`) mostra que a proposta de rubrica legítima continua recebendo o cartão.
- **Recomendações da 1ª rodada:** os dois comentários (`:243` e `:357`) agora citam `SEPARADOR_DE_BLOCO` em vez de "dois-pontos ou aspas".
- **Testes:** cada letra do separador e do determinante tem uma mutação registrada no documento da correção, e a contagem mostra 29 blocos e 0 linhas faltando. `npx vitest run src/ia/tasks/numeros.test.ts` passou: 167 testes.

Bloqueantes: nenhum

Recomendações:
- `ABRE_UM_BLOCO` (`propor-ferramenta.ts:303`) é uma cópia escrita à mão de `SEPARADOR_DE_BLOCO` (`:293`). Hoje só as mutações uma a uma impedem que as duas fiquem diferentes. Um teste que compare as duas expressões numa lista de amostras, ou um comentário em `:293` dizendo "mudou aqui, muda em `ABRE_UM_BLOCO`", deixaria a duplicação explícita.

## llm-integrator · 2ª rodada · APROVADO · 2026-12-15 07:36:27 · `tasks/correcoes/2026-12-15-formas-do-colado-no-pedido-de-rubrica.md`

VEREDITO: APROVADO

Perfis usados: nenhum novo. A correção só mexe nos reconhecedores de texto, `pedeJulgamentoDeTextoDeAluno` e `pedeRubricaDeRedacaoComBloco`, que rodam antes do modelo e não fazem chamada. A chamada que continua existindo, a que propõe a ferramenta, não muda de perfil.

Custo estimado por professor/mês: sem custo novo. O diff não adiciona chamada de modelo. Dois efeitos pequenos pesam para menos ou para o mesmo: recusar mais cedo evita chamada, e armar a conferência `julgaTextoDeAluno` em mais pedidos de rubrica de redação e discursiva é um filtro de saída que roda localmente, sem modelo.

Prompt versionado: não se aplica. O diff não toca prompt.

Validação de schema: não se aplica. Não há saída de modelo nova.

Aprovação humana no caminho: não se aplica. A mudança só amplia a recusa de pré-correção em redação e discursiva (D55, regra 70 item 2a) e não gera entrega.

Bloqueantes: nenhum.

O que conferi no diff, sem reauditar o que não mudou:
- **`DETERMINANTE_DO_BLOCO`**, `propor-ferramenta.ts:287`: `uns?` virou `um|uns`. A forma antiga casava "un" e "uns", mas não "um". Agora "para corrigir um texto: …" é pego, e "um", "uns" e "umas" estão cobertos.
- **`ABRE_UM_BLOCO`**, linha 303: o literal `/[:"“”'‘’«—–→]|->|=>|\s-\s/` casa o mesmo que `SEPARADOR_DE_BLOCO` sem âncora, porque `\s*` e `\s+` iniciais eram redundantes numa busca não ancorada. Isso tira o risco de tempo quadrático numa fileira de espaços. A barreira que fica, `julgaTextoDeAluno`, segue armada por `pedeRubricaDeRedacaoComBloco` (linha 500).
- **Testes novos**: cobrem os três determinantes indefinidos, a "avaliação das redações" no plural, os seis separadores (hífen, seta, seta dupla, `→`, aspa curva e aspa simples) e a conferência armada com a proposta legítima de aspa simples. Eles provam a regra e não só o status, porque `COM_ASPA_SIMPLES` exige tanto o `true` da conferência quanto a proposta saindo.
- **Execução**: `numeros.test.ts` passou com 167 testes, e o guarda `tools/guardas/discursiva-fora-da-ia.test.ts` passou com 93.
- **SDK de provedor**: não há fora dos adaptadores.

Recomendações:
- O comentário de `SEPARADOR_DE_BLOCO` e o de `ABRE_UM_BLOCO` descrevem a equivalência entre os dois. Um teste que compare os dois sobre uma lista de separadores impediria que um deles mude sozinho. É melhoria, não bloqueia.
- O documento da correção já registra o resto aceito (texto curto colado sem pontuação). Mantenha esse registro atualizado, porque a franqueza dele é o que sustenta a decisão do Joaquim de 23/11.

Arquivos relevantes:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/numeros.test.ts`

## test-engineer · 2ª rodada · APROVADO · 2026-12-15 07:36:50 · `tasks/correcoes/2026-12-15-formas-do-colado-no-pedido-de-rubrica.md`

VEREDITO: APROVADO

**Cenários exigidos:** são os da linha 63 de `cenarios.md`, RF3, todos no mesmo caso:
- Recusa quando antes da palavra de texto vem artigo, indefinido ou "seguinte(s)".
- Recusa com qualquer separador da lista: travessão, meia-risca, hífen entre espaços, seta, aspas simples, `«»`, e também sem espaço antes.
- A falsa recusa registrada.
- Vai ao modelo o que fica fora da lista: o ponto no lugar do separador e o ordinal antes da palavra de texto.
- A proposta de rubrica legítima segue como proposta, inclusive com hífen sem espaço.
- A conferência da saída liga com o separador novo e não liga sem pedido de rubrica ou sem redação.

As três mutações pedidas na linha 63 precisam ter bloco.

**Cobertos:**
- Todos os cenários acima, em `packages/core/src/ia/tasks/numeros.test.ts`, no caso "as formas parecidas do colado são recusa…" (linhas 1172-1238). O caso passa.
- A correção exigida na 1ª rodada foi feita. O bloco "hífen sem espaço no separador" está em `tasks/correcoes/2026-12-15-formas-do-colado-no-pedido-de-rubrica.md`, linhas 184-190, com `falha: expect(semModelo(pedido), pedido).toStrictEqual(PROPOSTA)`.
- Esse bloco fica vermelho pelo motivo certo. A mutação troca `\s+-\s` por `-` dentro de `\s*(...)`, e isso faz "avaliar o texto dissertativo-argumentativo…" (linha 1221) virar recusa. Os casos anteriores não mudam de resultado com ela: os de recusa continuam recusa, e os de "vai ao modelo" não têm hífen nem determinante da lista. Por isso o vermelho cai na asserção de PROPOSTA, e não antes.
- Os blocos separados que recomendei na 1ª rodada entraram: `'` e `‘’`, `—` e `–`, `->` e `=>`, `um`/`uns`/`umas?`. Os casos com "um", "uns" e "umas" sozinhos também, e cada um derruba a sua mutação.
- A falsa recusa "das redações: tema meio ambiente, 5 níveis" está coberta, e o caso da aspa simples com a proposta legítima e a conferência ligada está nas linhas 1232-1234.
- A conferência da saída tem prova nos dois sentidos. Separadores ` - `, ` -> `, ` => `, ` → `, ` “` e ` '` ligam (linhas 1227-1229). Sem pedido de rubrica, ou sem redação, não liga (linhas 1236-1237). As mutações dos dois termos do `&&` e da remoção de `ABRE_UM_BLOCO` têm bloco cada uma.
- A seção diz "--faltando: 0 linhas (29 blocos, 0 motivos)".
- Não há `.skip` nem teste comentado. A IA é o `ScriptedAdapter` com resposta fixa, sem provedor pago.
- Concorrência não se aplica: é uma função pura.

**Bloqueantes:** nenhum.

**Recomendações:**
- A mutação de `ABRE_UM_BLOCO` para `/[:"“]/` (linha 203 do documento) tira de uma vez `”`, `«`, `—`, `–` e `→`. Só `'`, `->`, `=>` e `\s-\s` têm bloco próprio. Os casos da linha 1227 já derrubariam a retirada isolada de `→`. Os de `—`/`–` com espaço só estão em `semModelo`, não na conferência, e não há caso de conferência com `«` ou `”`. Um bloco por caractere, com um caso de conferência para `«` e para `–`, fecharia isso. Não bloqueia: a cláusula como um todo tem bloco.
- Fica registrada a decisão da Mesa de manter tudo em um único `it`, por causa da linha 63 ("no mesmo caso"). Na falha, a mensagem `pedido` ou `abre` de cada `expect` já mostra qual forma caiu.

Arquivos auditados:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/numeros.test.ts`
- `tasks/correcoes/2026-12-15-formas-do-colado-no-pedido-de-rubrica.md`

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-15 07:36:55 · `tasks/correcoes/2026-12-15-formas-do-colado-no-pedido-de-rubrica.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A rodada muda só a regex que separa o pedido de rubrica do texto colado de aluno (`DETERMINANTE_DO_BLOCO`, `ABRE_UM_BLOCO`), dois comentários e os testes. Não há migration, DTO, rota nem coluna nova.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Nenhuma rota ou repository foi tocado.

Logs: limpos. Em `packages/core/src/ia/tasks/propor-ferramenta.ts` não há `logger` nem `console`. A mensagem do professor é lida só pelas regex e não vai para log nenhum.

Auditoria: presente onde já estava. A rodada não cria ação que precise de auditoria.

Envio externo: nada novo vai para fora. Agora mais pedidos ligam a conferência da saída: aspa simples, `-`, `->`, `=>`, `→` e o indefinido `um`. Essa conferência roda no próprio servidor, sem chamar o modelo de novo: `julgaTextoDeAluno` (`propor-ferramenta.ts:798`) recebe o booleano de `conversaTrazTextoDeAluno` (`:511`), e o consumidor é `gerar-rubrica.ts:41`. Ligar a conferência mais vezes só deixa a barreira da D55 mais apertada. Não manda mais dado e não cria chamada nova ao provedor.

Seed/fixture: sintético. Os casos novos de `numeros.test.ts`, como "Eu acho que a internet ajuda." e "a água evapora; a água ferve", são inventados e não trazem nome, matrícula nem contato. Também procurei e-mail, CPF e telefone no documento da correção e no achado, e não há nenhum.

Recomendação da 1ª rodada: feita. Os comentários de `propor-ferramenta.ts:243` e `:357` falam agora de `SEPARADOR_DE_BLOCO` e não mais de "dois-pontos ou aspas". O texto bate com o que `ABRE_UM_BLOCO` (`:303`) faz.

Pergunta de fechamento: a resposta não muda nesta rodada. A tarefa não cria dado guardado nem destino novo para dado de aluno.

Bloqueantes: nenhum.

Recomendações:
- `propor-ferramenta.ts:303`: `ABRE_UM_BLOCO` repete à mão o conjunto de `SEPARADOR_DE_BLOCO` (`:292`). Se um separador entrar em um e não no outro, a conferência deixa de ligar para aquele separador, e o texto de aluno curto passa sem a barreira. A conformidade e o llm-integrator já pediram um teste que compare os dois sobre a mesma lista de separadores; eu reforço o pedido, porque essa barreira é a que protege texto de aluno de virar pré-correção.
