# Achados das revisões — `tasks/correcoes/2026-12-05-turmas-nao-lida-intermitente.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 01:22:50 · `tasks/correcoes/2026-12-05-turmas-nao-lida-intermitente.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção mexe só em teste, num arquivo e num documento. O único campo da fixture que mudou é o cursor `proxima` da lista de entregas, que passou de `'mais'` para o UUID sintético `id(999)`. Não é dado de pessoa.

Fora da tabela de dados do docs/lgpd.md: nada. A correção não cria campo nem migration.

Autorização por objeto: a correção não toca nisso. Nenhuma rota, repository ou DTO mudou. O caso agora verifica uma regra que já existia: a lista de entregas truncada mostra "Não lida", nunca "Em dia". Isso não mexe em autorização.

Logs: limpos. O diff não acrescenta log, `console` nem saída com dado.

Auditoria: não se aplica. A correção não lê dado de aluno pela coordenação ou pela rede, não exporta, não altera nota nem permissão.

Envio externo: nenhum. O teste usa uma rede falsa (`fakeNetwork`), e não há chamada a provedor de IA.

Seed/fixture: sintético. Os nomes são "Ana Sintética" e "Bruno Sintético", os ids são UUIDs fabricados por `id(n)` e as datas são fictícias. O documento da correção não traz dado de pessoa.

Bloqueantes: nenhum.

Recomendações: nenhuma de privacidade.

Pergunta de fechamento: a correção não muda nada do que o sistema guarda sobre um aluno nem para onde isso é enviado, então a resposta continua a mesma de antes.

Arquivos auditados:
- apps/web/src/areas/professor/turmas/Turmas.test.tsx
- tasks/correcoes/2026-12-05-turmas-nao-lida-intermitente.md

Os demais arquivos modificados na árvore são da tarefa 5.0, listados em "Fora desta correção", e não foram auditados aqui.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 01:23:02 · `tasks/correcoes/2026-12-05-turmas-nao-lida-intermitente.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A correção muda só o teste e nenhuma tela ou contrato, então não há divergência a registrar na `techspec.md` nem no `cenarios.md`.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes: nenhum.

O que conferi:
- **A causa 1 se confirma no código.** O `pageSchema` em `packages/shared/src/estrutura/pagination.ts:26` exige `proxima: z.uuid()`. O `'mais'` de antes fazia a leitura falhar, e o "Não lida" que o caso via era o da falha, não o da lista truncada. Com `id(999)` e a nova asserção (uma leitura só de `/v1/entregas`), o caminho truncado passou a ter prova. A segunda mutação declarada mostra que essa asserção fica vermelha quando o `'mais'` volta.
- **A espera nova continua igual em rigor.** `cartaoDizendo` aceita o cartão ou a região ainda ausentes, porque o `waitFor` repete enquanto o erro se repete. Por isso tirar o `findByRole('region', …)` não perde nenhuma asserção, e nenhuma asserção saiu nem foi enfraquecida.
- **A contagem bate com o documento.** São sete casos em "o que espera em cada turma" mais o de "os estados". O prazo de `2 × PRAZO_DE_TRAVAMENTO_MS` aparece nos dois lugares que o documento cita, e os 30 s seguem o mesmo critério de `tools/ci/unidade-sob-carga.test.ts:66`.
- **Os arquivos da 5.0 ficam de fora.** Eles estão listados em "Fora desta correção" e não entram no diff revisado.

Recomendações:
- `apps/web/src/areas/professor/turmas/Turmas.test.tsx:167` guarda o cartão em `confirmado` antes da espera e o reutiliza na linha 170, enquanto `cartaoDizendo` procura o cartão de novo. Hoje funciona porque o nó do cartão é o mesmo. Ler `cartaoDe('1º A · Matemática')` depois da espera evita depender de a lista não montar o cartão de novo.
- `demorada` (linhas 65 a 67) acrescenta 1,2 s de relógio real a cada execução da unidade. É uma escolha declarada no documento. Se o custo pesar, temporizadores falsos dariam a mesma prova sem a espera real.
- O documento traz duas mutações sobre o próprio arquivo de teste (`Turmas.test.tsx`). Elas provam que a asserção nova e o prazo novo valem alguma coisa, e não uma regra de produto. Fica o registro para a retro decidir se esse tipo de bloco conta como mutação no RF17.

Arquivos revisados:
- `tasks/correcoes/2026-12-05-turmas-nao-lida-intermitente.md`
- `apps/web/src/areas/professor/turmas/Turmas.test.tsx`

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 01:23:11 · `tasks/correcoes/2026-12-05-turmas-nao-lida-intermitente.md`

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

A correção muda só teste: `apps/web/src/areas/professor/turmas/Turmas.test.tsx`, com 25 linhas a mais e 23 a menos. Nenhum arquivo de `apps/*/src` ou `packages/*/src` de produção entra no diff. Ela não mexe em rate limit, fila, gateway de IA, estado em memória, query, migration ou métrica. O teste usa a rede falsa (`fakeNetwork`) e não chama provedor pago. Rodei o arquivo nesta árvore: 27 de 27 verdes, em 5,07 s.

O cursor `id(999)` passa a seguir o contrato, e a nova asserção confere uma única leitura de `/v1/entregas`. Com isso, o caso passa a provar o caminho da lista truncada, e não o da leitura que falhava. O `describe` com `{ timeout: 2 * PRAZO_DE_TRAVAMENTO_MS }` não esbarra em `tools/ci/unidade-sob-carga.test.ts:48`, porque o `Turmas.test.tsx` não está na lista `QUEM_SOBE_PROCESSO`.

Recomendações:
- O documento diz que a espera de 30 s segue "o mesmo critério de `tools/ci/unidade-sob-carga.test.ts`". Esse arquivo, porém, reserva os 30 s para quem sobe processo ou build e diz que "o resto da suíte continua no padrão do Vitest (5 s): unidade lenta de verdade tem de aparecer" (linhas 11-12). Com espera de 30 s e caso de 60 s, este arquivo deixa de acusar uma regressão de lentidão da fila do sino, como uma repetição nova ou uma leitura serializada a mais. Só a repetição das entregas tem asserção própria. Vale corrigir a frase no documento `tasks/correcoes/2026-12-05-turmas-nao-lida-intermitente.md`. Vale também pensar num prazo intermediário (perto de 10 s) ou numa asserção que conte as leituras nos outros casos do selo.
- A tabela "Recomendações sem aplicar" do documento está vazia. Preencha com o que vier dos revisores ou tire a tabela.

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 01:23:43 · `tasks/correcoes/2026-12-05-turmas-nao-lida-intermitente.md`

VEREDITO: APROVADO

**Cenários exigidos.** Esta correção muda só um teste e não toca produto, permissão nem dado de escola. Por isso não cabem aqui o caso de permissão nem o de isolamento. O caso tem três coisas a provar:
- **Caminho feliz:** a turma em dia diz "Em dia".
- **Leitura dos pedidos que falhou:** a turma diz "Não lida", nunca "Em dia".
- **Lista de entregas truncada:** o cursor (`proxima`) vem num formato que o contrato aceita, a lista vem incompleta e a turma diz "Não lida".

Pela regra 80, o caso ainda precisa provar que não depende da velocidade da máquina, ou seja, que passa com a resposta chegando depois de 1 s.

**Cobertos.** Todos os três, e também a regra 80.
- **A lista truncada agora é provada de verdade.** Antes, o `proxima: 'mais'` não passava pelo contrato. O cliente transformava isso em `ApiError(ERRO_INTERNO)` (`apps/web/src/api/client.ts:186`), e esse erro é repetido 1 s depois (`apps/web/src/api/query-client.ts:19`). O "Não lida" que o teste via era o da falha, não o da lista truncada. Com `id(999)` a leitura dá certo e volta incompleta, e o "Não lida" passa a vir de `fila-do-professor.ts:208`.
- **A nova verificação da quantidade de leituras é sólida.** Ela confere que as entregas foram lidas uma vez só (`toHaveLength(1)`), e separa as duas causas sem ambiguidade. Durante a repetição, a consulta continua "carregando", e o "Não lida" da falha só aparece depois da segunda leitura. Não existe leitura automática por tempo, foco ou rede (`QUEUE_QUERY_OPTIONS`, `fila-do-professor.ts:304`), então a contagem não oscila.
- **As três mutações do documento ficam vermelhas pelo motivo certo.** Conferi lendo o código, sem alterar nada.
  1. Tirar o `&& entregas.completa` faz a turma dizer "Em dia", e a espera vence com esse texto.
  2. Voltar o cursor para `'mais'` passa pela espera, porque o "Não lida" da falha aparece, e fica vermelho em `toHaveLength(1)`, com 2 leituras.
  3. Tirar o prazo de `cartaoDizendo` faz a espera padrão de 1 s vencer antes da resposta, que chega em 1,2 s. A leitura das entregas sai dentro do `act` do `render`, então a margem de cerca de 200 ms não depende da máquina.
- **O prazo é provado dentro do próprio teste.** A resposta atrasada (`demorada`) fica no caso e roda com relógio real. Não é preciso pôr a máquina sob carga.
- **Nenhuma verificação saiu ou ficou mais fraca.** Saíram só os `findByRole('region')` que vinham antes das esperas, e `cartaoDe` já falha enquanto a lista não existe, o que faz a espera tentar de novo. Não há `.skip` nem teste comentado. A rede falsa responde por caminho e não esconde a regra. Não há provedor de IA no caminho.
- **Toda espera do selo do sino passa por `cartaoDizendo`.** As 9 do bloco "o que espera em cada turma" e a do caso de estados, linha 169. Os prazos do caso (`2 × PRAZO_DE_TRAVAMENTO_MS`, linhas 186 e 454) cobrem a espera de 30 s.
- **Rodei o arquivo uma vez:** `npx vitest run apps/web/src/areas/professor/turmas/Turmas.test.tsx`, 27 de 27 verdes em 5,0 s.

**Bloqueantes.** Nenhum.

**Recomendações.**
1. `Turmas.test.tsx:120`: a espera do estado de erro, `findByRole('alert', {}, { timeout: 5_000 })`, passa pela repetição de 1 s e tem o mesmo tipo de fragilidade que esta correção tratou. Vale levar ao mesmo critério (`PRAZO_DE_TRAVAMENTO_MS`) numa correção futura, ou registrar na tabela "Recomendações sem aplicar".
2. O custo de uma quebra de verdade mudou. Uma regressão no selo agora leva até 30 s por caso para ficar vermelha, em vez de 1 s. É uma troca aceitável, mas vale uma linha no documento para quem um dia ler um portão demorado.

Arquivos auditados:
- `apps/web/src/areas/professor/turmas/Turmas.test.tsx`
- `tasks/correcoes/2026-12-05-turmas-nao-lida-intermitente.md`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-05 01:33:19 · `tasks/correcoes/2026-12-05-turmas-nao-lida-intermitente.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A correção muda só teste e não toca tela, contrato nem dado, então não há divergência para levar à `techspec.md` nem ao `cenarios.md`.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Esta rodada não tinha correção exigida. Conferi o diff da rodada contra as recomendações da 1ª rodada. Estas foram aplicadas:
- **Cartão lido depois da espera** (`Turmas.test.tsx:167`, que eu tinha recomendado): o caso agora lê `cartaoDe('1º A · Matemática')` depois de `cartaoDizendo`, na linha 168. Nenhuma asserção saiu.
- **Espera do estado de erro** (recomendação 1 do `test-engineer`): a espera da linha 120 passou de 5 s para `PRAZO_DE_TRAVAMENTO_MS`, e o prazo do caso foi para `2 × PRAZO_DE_TRAVAMENTO_MS` (linha 125). Os dois combinam. O comentário da constante, na linha 69, foi atualizado para cobrir a repetição.
- **O custo do prazo maior** (recomendação 2 do `test-engineer` e recomendação do `infra-guardian`): o documento agora explica o que se perde e corrige a frase que atribuía os 30 s ao "mesmo critério" de `tools/ci/unidade-sob-carga.test.ts`.
- **Mutação nova e tabela "Recomendações sem aplicar"**: há um bloco de mutação novo para o estado de erro, e a tabela registra com motivo as três recomendações recusadas.

Recomendações:
- `tasks/correcoes/2026-12-05-turmas-nao-lida-intermitente.md`, seção Mutações: o documento chama de "determinístico" o vermelho da mutação do estado de erro. Só que a repetição sai 1 s depois da primeira falha, e a espera padrão do `findByRole` também é de 1 s, começando quase no mesmo instante. A diferença entre as duas é de poucos milissegundos. Vale descrever como "vermelho por margem curta" ou dar uma prova mais forte (por exemplo, a resposta de erro atrasada com `demorada`).
- Continuam valendo, já registradas na tabela do documento, as recomendações da 1ª rodada sobre o relógio real de `demorada` e sobre as mutações escritas no próprio arquivo de teste (pauta da retro).

Arquivos auditados:
- `apps/web/src/areas/professor/turmas/Turmas.test.tsx`
- `tasks/correcoes/2026-12-05-turmas-nao-lida-intermitente.md`
- `tasks/correcoes/achados/2026-12-05-turmas-nao-lida-intermitente.md`
- `tasks/correcoes/achados/indice.md`

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 01:33:27 · `tasks/correcoes/2026-12-05-turmas-nao-lida-intermitente.md`

VEREDITO: APROVADO

**Cenários exigidos:** esta rodada cobre só o que mudou desde a 1ª rodada, aprovada sem correções exigidas.
1. No caso "erro: a mensagem do catálogo…", a espera do alerta passa de 5 s para 30 s (`PRAZO_DE_TRAVAMENTO_MS`), porque atravessa a repetição de 1 s. O prazo do caso passa a ser o dobro disso.
2. No caso "com as confirmadas: um cartão por turma e disciplina…", o teste agora espera o cartão dizer "1 esperando você" antes de ler o texto dele. Antes lia primeiro.
3. O documento da correção passa a declarar o que se perde com o prazo maior, ganha um quarto bloco de mutação e registra as recomendações da 1ª rodada.

**Cobertos:**
- **Estado de erro** (`apps/web/src/areas/professor/turmas/Turmas.test.tsx:120-125`): o novo bloco de mutação volta a espera ao padrão de 1 s. O vermelho que ela produz vem de um caso que rodou e falhou, e não de erro de carga. O cliente só agenda a repetição de 1 s depois que a primeira leitura falha, ou seja, depois de a espera de 1 s já ter começado. Por isso o prazo da espera vence antes de o alerta aparecer. As asserções do caso continuam todas: o alerta aparece, o código cru `INDISPONIVEL` não aparece, e "Tentar de novo" lê de novo.
- **Cartão por turma e disciplina** (`apps/web/src/areas/professor/turmas/Turmas.test.tsx:167-170`): só mudou a ordem. A espera vem antes de pegar o cartão e de conferir o estado "Confirmado" e o link. Nenhuma asserção saiu nem ficou mais fraca. Como não é condição nova, não precisa de bloco de mutação.
- **Os outros dois prazos de caso** (no `describe` de "o que espera em cada turma" e no caso avulso): o documento declara que não há mutação determinística para eles. A explicação procede: só ficariam vermelhos numa máquina tão lenta que o caso passasse de 5 s.
- **Execução:** rodei o arquivo uma vez nesta árvore, e os 27 casos passaram (27/27).

**Bloqueantes:** nenhum. Não há `.skip`, teste comentado, mock da regra testada nem chamada a provedor pago. Não há cláusula nova sem bloco de mutação.

**Recomendações:**
- Este arquivo segue esperando até 30 s em todos os casos do selo do sino, e isso se afasta do padrão de `tools/ci/unidade-sob-carga.test.ts`. O documento já escreve o custo. Fica para a retro avaliar se compensa contar as leituras nos outros casos do selo, como o infra-guardian sugeriu na 1ª rodada.
