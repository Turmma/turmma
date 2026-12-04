# Achados das revisões — `tasks/prd-atencao-na-turma/1_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-04 15:29:00 · `tasks/prd-atencao-na-turma/1_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma. A tarefa 1.0 não cria migration nem schema de banco.
Queries verificadas: nenhuma. `abaixoDaMetade` e `atividadesDevidas` (`packages/core/src/atividade/atencao.ts`) são funções puras: recebem os dados já lidos e não acessam o banco. Nenhuma recebe `escolaId`. Os schemas de `packages/shared/src/atividade/atencao.ts` descrevem só respostas: não há schema de query nem de corpo, logo nada traz `escolaId` vindo do cliente. Todo id é `z.uuid()`. Na matriz, `atencao_na_turma` dá `turma_vinculada` ao professor e `nunca` à rede, ao coordenador e ao aluno nas três ações. O resultado é o mesmo em `matriz.ts` e em `matriz.expectativa.ts`, e o invariante "rede só `nunca` ou `agregado`" (`matriz.test.ts:34`) segue valendo.
Teste de isolamento: ausente nesta tarefa, e isso é correto aqui, porque não há repository, consulta nem rota. O teste da matriz é efetivo para a regra 10, item 8: ele falha se a rede receber `agregado` ou se a coordenação receber `nominal_auditado`. O teste de isolamento de banco e de rota está previsto para a 3.0 (`apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts`) e cobre escola B, ano trocado e `NAO_ENCONTRADO` igual ao de id inexistente. Os 79 testes dos três arquivos passam.
Bloqueantes: nenhum.
Recomendações:
- O comentário de `packages/core/src/atividade/atencao.ts:4` diz que o escopo (escola, ano, turma, disciplinas) é de quem chama essas funções. Na auditoria da 3.0, vou cobrar que todo dado que chega a `abaixoDaMetade` e `atividadesDevidas` venha de repository com escopo do token. O teste de isolamento dessa tarefa precisa quebrar se a cláusula de `escolaId` ou `anoLetivoId` for removida da consulta que monta esses dados.
- Na 5.0, o `alunoId` da ficha vem da URL. Ele precisa ser conferido contra o vínculo do aluno com a turma, por escola e por ano. A tarefa já lista o caso de `alunoId` de outra escola; vale incluir também o aluno da mesma escola que é de outra turma.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 15:29:02 · `tasks/prd-atencao-na-turma/1_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok (a tarefa não cria rota nem limite)
Fila e prioridade: ok (a tarefa não cria job nem fila)
Concorrência: protegida (nada lê nem grava: são schemas, funções puras e células da matriz)
Índice e paginação: ok (nenhuma query nova; os tetos de saída estão no contrato, com `truncada`, e seguem a techspec §4)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (a tarefa não toca o caminho quente; a medida fica com as rotas, da 3.0 à 7.0)
Bloqueantes: nenhum
Recomendações:
- Os tetos de `/evolucao` e da ficha permitem resposta grande no pior caso. Em `/evolucao` são 60 habilidades × 200 pontos, ou seja, 12.000 objetos, numa tela projetada pelo Chromebook. A ficha pode trazer 60 × 200 atividades, mais 200 entregas e 700 contestações (`packages/shared/src/atividade/atencao.ts:22-25`, `:98-101`, `:127`, `:134`). Quando as rotas forem construídas (3.0 a 7.0), o teste de medida deve incluir o pior caso permitido pelo contrato, além do cenário típico de 45 alunos e 40 atividades. Isso vale para o tamanho da resposta e para o p95. Se a soma for grande demais, os tetos precisam ser revistos.
- Quando as rotas entrarem, o infra-guardian vai conferir três pontos. O primeiro é o `EXPLAIN` com índice começando por `escola_id` nas leituras de acerto e entrega por turma. O segundo é a métrica de latência e de erro das três rotas. O terceiro, se a 7.0 entrar no caminho quente da sala, é a atualização do cenário de carga. A techspec §7c afirma que bastam os índices de hoje, e isso ainda não foi provado com medida.

Rodei os três arquivos de teste da tarefa (`packages/core/src/atividade/atencao.test.ts`, `packages/shared/src/atividade/atencao.test.ts`, `packages/shared/src/permissao/matriz.test.ts`), e os 79 casos passaram.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 15:29:17 · `tasks/prd-atencao-na-turma/1_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As subtarefas 1.1 a 1.4 estão feitas. O `envioDaTentativa`, que é da 2.0, não entrou. Não há banco, rota nem tela.

Aderência à Tech Spec: ok.
- Os nomes e nulos que a §4 não fixava agora estão na `techspec.md`, §4, no parágrafo "Nomes e nulos que a lista acima não escreve", e no `cenarios.md`, §1, no parágrafo depois da tabela.
- A alteração em `matriz.expectativa.ts`, fora dos arquivos previstos, está registrada no `cenarios.md`, §2, e na tabela de divergências da tarefa.
- `abaixoDaMetade` segue a §5.2: só habilidade com código, `atividades ≥ 2`, `total ≥ 4` e `acertos × 2 < total`.
- `atividadesDevidas` segue a §5.3: comparação `>=` com `desde`, segunda chamada ignorada pela data e pelo estado, e a aplicação aberta de antes de `desde` também segura a atividade.
- `estaAberta` decide por `switch` sem `default`, como a armadilha da tarefa pede.

Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)").

Bloqueantes: nenhum.

Recomendações:
1. `packages/shared/src/atividade/atencao.ts:121-128`: a §4 diz que a linha `habilidade: null` de `/evolucao` sai sem `alunosAbaixoDaMetade`, mas o schema aceita os dois juntos. Um `.refine`, ou uma união com dois ramos, faria o contrato garantir isso em vez de deixar para a API da 3.0 a 7.0.
2. `packages/shared/src/atividade/atencao.ts:94-103`: a §5.5 diz que a ficha de quem saiu vem "com o resto vazio, sem número", com `desde: null`. O schema não amarra `saiuDaTurma: true` a listas vazias e `desde` nulo, então uma resposta com número para quem saiu passa no contrato. Amarrar isso no schema fecha o caso da regra 20, item 5, já na fronteira.
3. `packages/shared/src/atividade/atencao.ts:32-35`: `pisoDeTres` recebe número negativo ou fracionário e devolve `'menos_de_3'` ou o próprio valor, que o `contagemProjetadaSchema` recusaria. Hoje quem chama passa sempre uma contagem, mas validar a entrada evita uma resposta que o próprio contrato rejeita.
4. Comentários de `matriz.ts:186-190` e `shared/.../atencao.ts:7`: os dois citam as rotas `GET /v1/turmas/...`, que só existem da 3.0 em diante. O resposta 7 da autoconferência diz que nenhum comentário afirma rota. É o mesmo estilo do `desempenho_da_turma` vizinho, então não bloqueia, mas a autoconferência não confere com o código.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 15:29:18 · `tasks/prd-atencao-na-turma/1_task.md`

VEREDITO: APROVADO

A tarefa 1.0 cria só contratos, duas funções puras e a permissão `atencao_na_turma`. Não grava nada, não chama IA e não lê o banco. Rodei os três arquivos de teste da tarefa: 79 de 79 passam.

Caminhos de escrita em Nota: nenhum. A tarefa não cria escrita em `Nota`, nem por job, seed, importação ou webhook. Todos com autor humano? Não se aplica, porque não há escrita.

Decisão autônoma sobre aluno: ausente.
- `abaixoDaMetade` e `atividadesDevidas` (`packages/core/src/atividade/atencao.ts`) aplicam a regra fixa da D88, sem modelo de IA. Só devolvem dados ao professor e não decidem aprovação, reprovação nem encaminhamento.
- Os contratos (`packages/shared/src/atividade/atencao.ts`) são todos estritos. Não têm nota, média, posição, cor, texto sobre o aluno nem nada do Tutor. Os testes provam que `media`, `posicao` e `cor` são recusados.

Aprovação registrada: ok. Esta tarefa não tem saída de IA que chegue ao aluno. A ficha só mostra o estado da correção (`aprovada` ou `esperando_voce`) e não cria entrega.

Supervisão do tutor: ok. A tarefa não toca o Tutor e os contratos não trazem nenhum dado dele.

Autonomia declarada e visível: sim, sem mudança. A tarefa não cria nem altera agente.

Os itens 7 e 9 da sua lista também estão atendidos:
- **Supervisão não é vigilância (regra 70, item 7):** os dois motivos medem só aprendizagem e entrega: abaixo da metade numa habilidade, e atividade devida que não foi enviada. Não medem tempo ocioso, navegação, humor nem comportamento. A ficha mostra a contestação sem a justificativa da recusa e sem quem decidiu. `/evolucao`, a tela projetada em sala, não tem id nem nome de aluno, e as contagens 1 e 2 não podem ser escritas (o piso de 3).
- **Medir o professor (regra 70, item 8):** a tarefa não cria nenhuma métrica de professor.
- **Matriz de permissão:** só o professor da turma tem acesso, nas três ações. Coordenação, rede e aluno têm `nunca`, o que segue a D34. As 12 células estão testadas uma a uma e repetidas à mão em `matriz.expectativa.ts`.

Bloqueantes: nenhum.

Recomendações:
1. `abaixoDaMetade` confia que quem a chama passa só fatos de lote aprovado; o comentário em `packages/core/src/atividade/atencao.ts:4-5` diz isso. Da 3.0 à 7.0, falta um teste de integração que prove que uma correção ainda esperando o professor não entra nos motivos de atenção nem na `/evolucao`. Sem ele, uma correção de IA não aprovada chegaria à tela do professor como dado sobre o aluno.
2. A regra 70, item 6a, exige a AIA escrita antes de a função entrar. "Precisa de atenção" é alerta sobre aluno e já está citado na etapa 1 de `docs/aia/sinais-e-alertas.md:298`, mas a revisão da AIA é o RF6 de uma tarefa posterior. Ela precisa estar feita antes de as rotas serem liberadas.
3. Em `packages/shared/src/atividade/atencao.ts:100`, `motivos` da ficha não tem limite máximo, ao contrário das outras listas. Não é questão de conformidade; fica para o `infra-guardian` avaliar.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 15:29:26 · `tasks/prd-atencao-na-turma/1_task.md`

**VEREDITO: APROVADO**

Os três testes de unidade da tarefa passam (79 casos). A tarefa só tem código puro: dois arquivos de contrato e regra, a matriz e testes. Não tem banco, rota, log, envio externo nem tela.

**Campos pessoais tocados:** nome do aluno, `alunoId`, acerto por habilidade e por atividade, entrega e contestação (questão e alternativa). Esses campos aparecem só nos contratos de `/atencao` e da ficha, e não se grava nada. O contrato de `/evolucao` não tem id nem nome de aluno: um teste prova que o schema recusa `alunoId` e `nome` na resposta, na habilidade e no ponto. A ficha não leva a justificativa da recusa nem quem decidiu a contestação, como pede a linha de contestação de `docs/lgpd.md`.

**Fora da tabela de dados do docs/lgpd.md:** nenhum campo novo. "Precisa de atenção" é calculado na leitura e não é gravado (techspec §3 e §7). A anotação "calculado na leitura" no mapa de dados está prevista para a tarefa 12.3, e dentro da regra 20, item 1, porque não há migration.

**Autorização por objeto:** ok no que esta tarefa entrega.
- O recurso `atencao_na_turma` ficou com `turma_vinculada` para o professor e `nunca` para coordenação, rede e aluno, nas três ações. As 12 células são testadas uma a uma, em `packages/shared/src/permissao/matriz.test.ts` e na cópia à mão da matriz (`matriz.expectativa.ts`).
- Isso cumpre a D34, e para a coordenação é mais restrito que `desempenho_da_turma`, que ela lê com auditoria.
- A troca de id na URL e a resposta igual para "não encontrado" e "sem permissão" só existem nas rotas, nas tarefas 3.0 a 7.0, e serão auditadas lá.

**Logs:** limpos. Nenhum log ou `console` nos arquivos novos.

**Auditoria:** não se aplica. É leitura do professor da própria turma (regra 20, item 10), e a techspec §7 registra isso.

**Envio externo:** nenhum. Nada vai a provedor, prompt, memória do Tutor ou indicador de professor.

**Seed/fixture:** sintético (`'Aluna Inventada'`, ids fixos).

**Bloqueantes:** nenhum.

**Recomendações** (os itens 1 e 2 reforçam no contrato regras que hoje ficam só com a API das próximas tarefas):
1. `packages/shared/src/atividade/atencao.ts:107-128`: o schema aceita um ponto ou uma habilidade com `alunosCorrigidos: 'menos_de_3'` junto com `acertos` e `total`. Isso deixaria sair o acerto somado de 1 ou 2 alunos na tela projetada, que a §5.6 proíbe. Hoje só a API (tarefas 3.0 a 7.0) segura isso. Um `.superRefine` que recuse `acertos` e `total` quando `alunosCorrigidos` não for um número de 3 ou mais faria o contrato garantir o piso, e não só a API.
2. Mesmo arquivo, linhas 94-103: `fichaDoAlunoResponseSchema` aceita `saiuDaTurma: true` com `porHabilidade`, `entregas`, `motivos` e `contestacoes` preenchidos. A §5.5 manda que o resto venha vazio para quem saiu. Um refine no schema prenderia isso no próprio contrato.
3. Confirmar na revisão da 12.3 que `docs/lgpd.md` passa a dizer "Precisa de atenção: calculado na leitura, nunca gravado", e que a linha da contestação (tarefa 6.0) cita a ficha como mais um lugar onde o professor da turma lê questão e alternativa.
4. Os arrays `motivos` (linhas 49 e 100) não têm `.max()`. Isso não é questão de privacidade, é de teto de resposta, e fica para o `infra-guardian`.

**Pergunta de fechamento:** o código responde. Nada novo é guardado nem enviado, e os fatos lidos (correção, entrega, contestação) já entram no arquivo do titular e no rastro de compartilhamento.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-04 15:30:16 · `tasks/prd-atencao-na-turma/1_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Caminho feliz:** "3 de 8 em 2 atividades entra, com a soma". Os três contratos aceitam a resposta completa.
- **Fronteiras da D88:**
  - menos de 2 atividades;
  - menos de 4 questões;
  - exatamente a metade;
  - 1 de 4, logo dentro do limite;
  - questão sem habilidade;
  - dois alunos ou duas habilidades que não se somam;
  - duas aplicações da mesma atividade contadas como uma.
- **Casos de borda da escola:**
  - aluno que chega no meio do bimestre: aplicação no mesmo instante de `desde` e antes dele;
  - aluno que perdeu a avaliação: segunda chamada aberta, e segunda chamada depois de `desde` com a original antes;
  - adaptada aberta, inclusive a de antes de o aluno entrar;
  - aluno transferido: ficha com `saiuDaTurma` e `desde: null`.
- **Piso de 3:** 0, 1, 2 e 3, e o schema que não aceita 1 nem 2.
- **Permissão:** nove células `nunca` (coordenação, rede e aluno nas três ações) e três `turma_vinculada` do professor.
- **Privacidade e conformidade:** objetos estritos. `/evolucao` sem id nem nome de aluno, ficha sem justificativa nem quem decidiu, `/atencao` sem posição, média ou cor.
- **Isolamento e concorrência:** não se aplicam. São funções puras, sem repository, consulta ou escrita; ficam com a 3.0 em diante.

**Cobertos:**
- Todas as 17 linhas da tabela "Testes que provam a regra" têm teste com o nome citado. A linha com dois itens separados por ponto e vírgula (3 de 8 em 1 atividade; duas aplicações da mesma atividade) tem um teste para cada um.
- `npx vitest run --project unidade` nos três arquivos passou: 79 testes verdes.
- `mutacoes.ts --faltando` não acusa nenhuma linha sem bloco.
- Conferi cada bloco contra o código. Todos chegam à cláusula pelo motivo certo, incluindo os dois lados da segunda chamada e o "a aberta de antes de o aluno entrar também segura a atividade".
- Não há `.skip`, teste comentado, mock, `any` nem IA na tarefa.
- As asserções olham o que a função devolve, com `toEqual` sobre o resultado inteiro, e o `success` de cada schema.

**Bloqueantes:**
1. **Seis campos de data do contrato não têm bloco nem caso de recusa.** O documento afirma, na autoconferência 1, que todo limite tem bloco e que as exceções estão listadas. Estes campos não estão na lista. Se qualquer um deles virar `z.string()`, nenhum teste falha:
   - `packages/shared/src/atividade/atencao.ts:74`: `entregaNaFichaSchema.data`
   - `packages/shared/src/atividade/atencao.ts:76`: `entregaNaFichaSchema.enviadaEm`, a parte que não é nula (só o `.nullable()` tem bloco)
   - `packages/shared/src/atividade/atencao.ts:88`: `contestacaoNaFichaSchema.criadaEm`
   - `packages/shared/src/atividade/atencao.ts:89`: `contestacaoNaFichaSchema.decididaEm`, a parte que não é nula
   - `packages/shared/src/atividade/atencao.ts:97`: `fichaDoAlunoResponseSchema.desde`, a parte que não é nula
   - `packages/shared/src/atividade/atencao.ts:110`: `pontoDaEvolucaoSchema.data`

   Já existem blocos do mesmo tipo para `encerradaEm` e para `atividadeNaHabilidade.data`, o que mostra que o critério é este.

   **Correção exigida:** em `packages/shared/src/atividade/atencao.test.ts`, colocar as recusas da ficha no caso "na ficha, os ids são uuid…" (linhas 137 a 144) e a de `/evolucao` no caso "em /evolucao, o id do ponto é uuid…" (linhas 178 a 182). As recusas são:
   - `comEntrega({ data: 'ontem' })`
   - `comEntrega({ enviadaEm: 'ontem' })`
   - `comContestacao({ criadaEm: 'ontem' })`
   - `comContestacao({ decididaEm: 'ontem' })`
   - `{ ...ficha, desde: 'ontem' }`
   - `comPonto({ data: 'ontem' })`

   Depois, um bloco ` ```mutacao ` para cada campo (`z.iso.datetime()` trocado por `z.string()`) na seção "Mutações" de `tasks/prd-atencao-na-turma/1_task.md`, rodado pelo portão.

**Recomendações (não bloqueiam):**
- **Duas regras de `/evolucao` que o schema aceita violar.** Hoje o contrato aceita um ponto com `alunosCorrigidos: 'menos_de_3'` que ainda traz `acertos` e `total`, e aceita a linha `habilidade: null` com `alunosAbaixoDaMetade`. A spec deixa as duas regras para a API (§5.6 e decisão 4), então isso não bloqueia. Mas uma união discriminada ou um `refine` deixaria o piso de 3 garantido pela estrutura, para a tela projetada não mostrar o acerto de 1 ou 2 alunos. Se ficar na API, a 7.0 precisa de teste com mutação para os dois casos.
- **`ficha.motivos` não tem `.max`** (`packages/shared/src/atividade/atencao.ts:100`). Os outros arrays têm. O tamanho fica limitado pelos tetos de habilidade e de atividade, mas isso não está no contrato.
- **`pisoDeTres` aceita negativo e não inteiro.** `pisoDeTres(-1)` devolve `'menos_de_3'` e `pisoDeTres(3.5)` devolve 3.5, que o próprio schema recusaria. Vale um guarda ou um caso documentando que a entrada é sempre um inteiro ≥ 0.
- **Teste citado com nome curto demais.** Três blocos citam só `› pisoDeTres`, o que casa com qualquer caso do `it.each`. Funciona, mas um nome mais preciso evita que o bloco passe a apontar para outro caso no futuro.

Arquivos auditados:
- packages/shared/src/atividade/atencao.ts
- packages/shared/src/atividade/atencao.test.ts
- packages/core/src/atividade/atencao.ts
- packages/core/src/atividade/atencao.test.ts
- packages/shared/src/permissao/matriz.ts
- packages/shared/src/permissao/matriz.test.ts
- packages/shared/src/permissao/matriz.expectativa.ts
- tasks/prd-atencao-na-turma/1_task.md

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 15:48:15 · `tasks/prd-atencao-na-turma/1_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** esta é a 2ª rodada, então audito só o diff desde a 1ª. A correção exigida era uma recusa e um bloco ` ```mutacao ` para cada um dos seis campos de data do contrato que não tinham nenhum dos dois. Eles estão em `packages/shared/src/atividade/atencao.ts`:
- `entregaNaFichaSchema.data`, na linha 74
- `enviadaEm`, a parte que não é nula, na linha 76
- `contestacaoNaFichaSchema.criadaEm`, na linha 88
- `decididaEm`, a parte que não é nula, na linha 89
- `fichaDoAlunoResponseSchema.desde`, a parte que não é nula, na linha 97
- `pontoDaEvolucaoSchema.data`, na linha 110

**Cobertos:**
- **As seis recusas estão nos casos pedidos.** As cinco da ficha estão em `packages/shared/src/atividade/atencao.test.ts:144-148`, no caso "na ficha, os ids são uuid, o nome não é vazio e cada data é uma data". A de `/evolucao` está na linha 187 do mesmo arquivo, no caso "em /evolucao, o id do ponto é uuid, a data dele é uma data…". Cada uma parte de uma base que o arquivo já prova aceita (`comEntrega`, `comContestacao`, `ficha`, `comPonto`) e troca só a data por `'ontem'`.
- **Os seis blocos estão na seção "Mutações".** Ficam em `tasks/prd-atencao-na-turma/1_task.md:320-368`, e cada um troca `z.iso.datetime()` por `z.string()`. O `teste:` de cada bloco é o começo do nome real do caso.
- **Cada bloco altera uma única linha.** As linhas 74 e 110 do `atencao.ts` são iguais (`data: z.iso.datetime(),`). Os blocos as separam pela linha seguinte: `situacao: z.enum(...)` numa e `alunosCorrigidos` na outra. Os blocos de `enviadaEm`, `criadaEm`, `decididaEm` e `desde` caem em linhas que só aparecem uma vez no arquivo.
- **Nenhuma recusa fica vermelha por outro motivo.** Se fosse assim, a mutação do campo não deixaria o teste vermelho, e o portão já provou que deixa.
- **A contagem bate.** O `--faltando` passou de 96 para 102 blocos, os seis novos.
- **Os testes renomeados continuam citados.** "pisoDeTres com %s alunos é %s" está na tabela (linha 63) e nos três blocos. Nenhum nome antigo ficou no `1_task.md` nem no `cenarios.md`.
- **Os testes passam:** `npx vitest run packages/shared/src/atividade/atencao.test.ts` deu 28 de 28.
- **O resto do diff é texto.** São comentários no topo de `atencao.ts` e em `matriz.ts`, e a autoconferência 7 reescrita. Eles dizem que as rotas são da Tech Spec §4 e não afirmam piso nem corte de teto aplicado pela API. Nenhum muda comportamento.
- **Itens 4 a 6 do checklist:** não há `.skip` nem mock. A tarefa não tem IA, e não tem operação concorrente, porque são funções puras e schemas.

**Bloqueantes:** nenhum.

**Recomendações:**
- Os seis blocos citam o teste por um prefixo curto ("na ficha, os ids são uuid"), que hoje é único no arquivo. Se outro caso da ficha começar com o mesmo texto, a citação passa a ser ambígua; citar o nome inteiro evitaria isso.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 15:48:31 · `tasks/prd-atencao-na-turma/1_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido. O `conferir` deu "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".
Bloqueantes: nenhum.
Recomendações:
- O item 7 dos critérios em `tasks/prd-atencao-na-turma/1_task.md` foi reescrito nesta rodada para caber nos comentários que já estavam escritos. Antes ele dizia que nenhum comentário afirma rota. Agora aceita que o comentário nomeie as rotas, desde que diga que são as rotas da Tech Spec §4. A troca é aceitável. Os comentários de `packages/shared/src/permissao/matriz.ts:187-188` e de `packages/shared/src/atividade/atencao.ts:7` dizem que as rotas vêm da Tech Spec, e nenhum diz que a API já corta teto ou aplica piso. Mesmo assim, fica registrado para a retro: mudar o critério para caber no código é o caminho inverso do certo. Se isso se repetir, deve passar antes pelo dono da tarefa.

O que conferi nesta rodada:
- Os quatro arquivos de código e a `matriz.ts` são iguais ao que estava no snapshot `622f792d`. O único arquivo diferente é o `1_task.md`, e a diferença é a linha que o hook acrescentou na tabela de revisões, com o `test-engineer` da 2ª rodada.
- O diff desta rodada só mexe em quatro coisas:
  - troca o nome de um teste;
  - acrescenta testes de data inválida para `data` e `enviadaEm` da entrega, `criadaEm` e `decididaEm` da contestação, `desde` da ficha e `data` do ponto de `/evolucao`;
  - deixa mais claros os dois comentários de rota citados acima;
  - registra as mutações novas no `1_task.md`.
- Todo campo de data em `packages/shared/src/atividade/atencao.ts`, nas linhas 44, 57, 74, 76, 88, 89, 97 e 110, tem um teste que recusa `'ontem'`. A linha 44, `encerradaEm`, já era coberta pelo teste da linha 91.
- Não entrou código de tarefa futura e não há divergência nova da Tech Spec.
- A rodada anterior não exigiu nenhuma correção.
