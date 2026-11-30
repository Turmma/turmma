# Achados das revisões — `tasks/correcoes/2026-11-30-escola-montada-500-na-esteira.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-30 07:31:09 · `tasks/correcoes/2026-11-30-escola-montada-500-na-esteira.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma. Não há migration nem schema novo, e a correção altera só arquivo de teste.
Queries verificadas: nenhuma. Nenhum repository, rota ou query de `apps/*/src` ou `packages/*/src` foi tocado.
Teste de isolamento: presente e efetivo. Não muda na lógica: o helper `criado` em `apps/api/test/escola-montada.int.test.ts:453-459` ganhou só uma mensagem de diagnóstico. A asserção `toBe(status)` continua estrita. Não há retentativa nem tolerância a 500, então nenhuma varredura transversal do arquivo foi enfraquecida.
Bloqueantes: nenhum.
Recomendações:
- `apps/api/test/escola-montada.int.test.ts:456`: o `filter(...).slice(-3)` roda também quando o status está certo, em todas as chamadas de `criado` do `beforeAll`. Não muda nada no isolamento. Se quiser poupar trabalho, monte a mensagem só quando o status divergir.
- O texto da mensagem junta o corpo e as linhas `http.erro` das mais recentes de `linhasDeLog`. Se o buffer acumular erros esperados de chamadas anteriores, pode atribuir a causa à chamada errada. O `linhasDeLog.length = 0` em `:762` só zera depois da montagem. Vale prefixar cada linha com a rota, ou filtrar pelo `status: 500`, quando o vermelho voltar na esteira.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-30 07:31:16 · `tasks/correcoes/2026-11-30-escola-montada-500-na-esteira.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É correção só de teste e não toca arquitetura. A causa está registrada no documento como "não se sabe", e nada a afirma.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

O diff faz o que o documento promete e nada além disso. A asserção de `criado` continua exigindo o status: não há nova tentativa nem folga para 500. A única diferença é que a mensagem da falha passa a trazer o corpo da resposta e as três últimas linhas `http.erro` do log desta execução. `linhasDeLog` é a lista entregue a `subirApi` no `beforeAll` (`apps/api/test/escola-montada.int.test.ts:448` e `:628`), então já tem conteúdo quando `montar` roda. A leitura não muda o que o teste da linha `:788` e seguintes verifica.

Recomendações:
- `apps/api/test/escola-montada.int.test.ts:455`: o comentário cita o número da execução da esteira (46385700180), que perde o sentido com o tempo. Esse histórico cabe no documento da correção. No código basta dizer por que a mensagem leva o log.
- `apps/api/test/escola-montada.int.test.ts:456`: o filtro varre `linhasDeLog` em toda chamada, inclusive quando dá certo. Hoje o custo é desprezível. Se a lista crescer, dá para montar a mensagem só quando o status vier diferente.
- `tasks/correcoes/2026-11-30-escola-montada-500-na-esteira.md`: a correção só diagnostica, e a causa do 500 continua aberta. Quando o 500 voltar na esteira, convém abrir uma correção nova já com a exceção que a mensagem vai trazer, para o caso não ser dado como resolvido.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-30 07:31:16 · `tasks/correcoes/2026-11-30-escola-montada-500-na-esteira.md`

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
- O 500 continua sem causa conhecida. Esta correção só faz a próxima falha mostrar o erro. Quando o vermelho voltar na esteira com a linha `http.erro`, abra uma correção da causa e não marque esta como resolvida. Pode valer uma linha no `TODO.md` ou na vigia apontando para o run 46385700180.
- `apps/api/test/escola-montada.int.test.ts:456`: o filtro de `linhasDeLog` e o `JSON.stringify` rodam em toda chamada de `criado`, inclusive nas que dão certo. O custo é desprezível no `beforeAll`, mas montar a mensagem só quando `lida.status !== status` deixa mais claro que isso é diagnóstico e não asserção.
- As três linhas `http.erro` são as mais recentes do arquivo, não as do pedido em questão. Hoje isso funciona porque o `beforeAll` é sequencial e o logger grava na hora, dentro do mesmo processo (`apps/api/test/test-api.ts:34`). Se `montar` passar a rodar em paralelo, filtrar pelo caminho ou pelo id da requisição evita mostrar o erro de outro pedido.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-30 07:31:22 · `tasks/correcoes/2026-11-30-escola-montada-500-na-esteira.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção mexe só em arquivo de teste: `apps/api/test/escola-montada.int.test.ts:455-457`. Não cria campo, migration, DTO, rota nem log de produção.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Nenhuma rota nem repository mudou.

Logs: limpos. O código não ganhou nenhum log novo. A mensagem da asserção junta duas coisas:
- o corpo da resposta, que no caminho de erro é o envelope tipado do `AllExceptionsFilter`, sem pilha;
- as três últimas linhas `http.erro` que o próprio teste capturou em `linhasDeLog`. Essas linhas saem de `packages/core/src/error/all-exceptions.filter.ts:64` e `:68` e levam evento, status, código e `summarizeError`.

Esse texto só aparece na saída da esteira, quando o teste falha. Todo o dado que pode chegar ali é sintético: `sentinela-matricula-…`, nomes `livre <sufixo>`, `NOME_NA_LISTA` e e-mail no domínio de teste. A varredura de log sem dado pessoal (`:762-791`) continua igual: ela esvazia `linhasDeLog` antes e não depende de `criado`.

Auditoria: não se aplica, porque nenhuma ação auditável foi criada ou alterada.

Envio externo: nenhum.

Seed/fixture: sintético. A montagem usa `randomUUID`, `matriculaNova()` e constantes de teste.

Bloqueantes: nenhum.

Recomendações:
- A asserção sempre leva junto o corpo da resposta, inclusive quando o status errado for de sucesso, como um 200 no lugar de 201. Hoje isso não traz risco, porque o dado é sintético. Se o padrão for copiado para teste que usa dado de fixture menos óbvio, convém pôr o corpo na mensagem só quando `status >= 400`. Assim a mensagem nunca carrega um DTO de sucesso com nome ou matrícula.
- O repositório é público, então o log da esteira também é. Vale deixar escrito no `docs/guia-do-desenvolvedor.md` que mensagem de asserção com corpo ou log só pode ser usada em teste com dado sintético. Fica registrado para a retro e não bloqueia esta correção.

Pergunta de fechamento: esta correção não muda o que o sistema guarda sobre o aluno nem para onde envia, então a resposta continua a mesma de antes.

## test-engineer · 1ª rodada · APROVADO · 2026-11-30 07:32:29 · `tasks/correcoes/2026-11-30-escola-montada-500-na-esteira.md`

VEREDITO: APROVADO

**Cenários exigidos:** esta correção não muda nenhuma regra de negócio. Só altera o helper `criado` de `apps/api/test/escola-montada.int.test.ts:453-459`, para que um status errado traga na mensagem o corpo da resposta e as últimas linhas `http.erro` do log da API. Por isso, o que precisa ser provado é:
- **Caminho feliz:** com a API respondendo certo, o arquivo segue verde e nenhuma asserção ficou mais frouxa.
- **Falha:** um status errado continua derrubando o `beforeAll`. Não há retentativa nem tolerância a 500, e a mensagem passa a trazer a exceção.
- **Dado pessoal:** a mensagem vai para o log público da esteira e não pode levar dado pessoal.

**Cobertos:**
- **Caminho feliz:** rodei `npx vitest run apps/api/test/escola-montada.int.test.ts` em `educa-teste-2` e passaram 78 de 78. A asserção `expect(lida.status, …).toBe(status)` é a mesma de antes, só com a mensagem. O status esperado continua exato, sem tolerância.
- **Falha:** o 500 continua vermelho. Não há `try/catch`, retentativa, `.skip` nem mock.
- **A linha de log já está lá quando a resposta chega:** `subirApi` (`apps/api/test/test-api.ts:34`) grava o log de forma síncrona em `linhasDeLog`. Outros testes já leem `http.erro` logo depois da resposta e dependem disso (`lancamento.int.test.ts:503`, `leituras.int.test.ts:451`, `tutor.int.test.ts:259`).
- **Contexto da falha da esteira:** no `beforeAll`, o primeiro pedido é o `POST /v1/anos-letivos`, sem nenhum erro registrado antes. Com isso, o `slice(-3)` traz o erro desse pedido.
- **Dado pessoal:** o log da API só leva ids (regra 20, item 9), e o corpo de erro é o envelope tipado. Os dados do arquivo são sintéticos (`sentinela-*`).
- **Mutação:** a linha `**Sem mutação:**` está justificada, porque o diff não toca `apps/*/src` nem `packages/*/src`.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Erros de pedidos anteriores podem aparecer na mensagem.** Em `escola-montada.int.test.ts:456`, `linhasDeLog.filter(…).slice(-3)` lê o log inteiro desde o último esvaziamento, que fica em `:762`. Quando `criado` roda dentro de um caso, depois de pedidos com 404 ou 409 esperados, a mensagem pode trazer erros desses pedidos e não do que falhou. O documento fala em "desta execução", mas o código não separa por pedido. O padrão de `lancamento.int.test.ts:500-503` resolve isso: guardar `const antes = linhasDeLog.length` antes do `await resposta` e filtrar `linhasDeLog.slice(antes)`. No cenário da esteira, que é o primeiro pedido do `beforeAll`, o problema não aparece. Por isso fica como recomendação.
2. **A causa do 500 continua sem dono.** A correção é só diagnóstica e o arquivo ainda pode cair na esteira pela mesma causa. Vale deixar no `TODO.md`, ou na retro, que o próximo vermelho desse arquivo vira a correção da causa, usando a mensagem nova.
3. **O texto do diagnóstico não tem teste automatizado.** A prova foi manual e feita uma vez (ano 1999, desfeito depois), o que basta para um ajuste de helper de teste. Um caso que forçasse um 4xx e conferisse a mensagem tornaria a garantia permanente, mas seria custo extra para pouco ganho.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 07:43:56 · `tasks/correcoes/2026-11-30-escola-montada-500-na-esteira.md`

**VEREDITO: APROVADO**

**Escopo:** respeitado. Só o helper `criado` do teste mudou, mais o documento e os achados que o hook escreveu. Nada em `apps/*/src` nem em `packages/*/src`.

**Aderência à Tech Spec:** ok. É uma correção de teste e não muda a arquitetura. O documento deixa a causa do 500 em aberto e não afirma nenhuma.

**Portão local:** carimbo válido. Cobre typecheck, lint, segredo, dependências, unidade e alvo.

**Bloqueantes:** nenhum.

**Correções desta rodada:** as quatro foram aplicadas, todas em `apps/api/test/escola-montada.int.test.ts`.
- **(a) Só o log do pedido:** `antes` é lido antes do primeiro `await`, e a mensagem usa só o log de depois (`slice(antes)`, linhas 454 e 462).
- **(b) Diagnóstico só no erro:** a mensagem só é montada quando o status vem diferente do esperado (linhas 458-460).
- **(c) Corpo só de erro:** o corpo da resposta só entra quando o status é 400 ou maior (linha 461).
- **(d) Comentário:** não cita mais o número da run.

A minha recomendação 3 (abrir correção da causa quando o 500 voltar) ficou registrada na tabela "Recomendações sem aplicar", com destino. É aceitável.

**Recomendações:**
1. **O texto promete mais do que o código entrega.** O comentário da linha 456 e a seção "Correção" do documento dizem que a mensagem traz o erro "deste pedido". Mas o `montar` roda em paralelo, uma vez por rota (`Promise.all` na linha 769). Então o `linhasDeLog.slice(antes)` também pega linhas `http.erro` de pedidos de outras escolas que estejam em voo ao mesmo tempo. Num 500 que derruba várias escolas juntas, a mensagem pode juntar exceções de pedidos diferentes. Para diagnóstico isso não atrapalha. Ajuste o texto para "as que o log ganhou durante este pedido", ou filtre a linha pelo id da requisição, se o log tiver um.
2. **Espaço solto no começo da mensagem.** Quando o status diverge mas fica abaixo de 400 (200 contra 201, por exemplo), a mensagem começa com um espaço vazio (linha 461). É cosmético.

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 07:44:37 · `tasks/correcoes/2026-11-30-escola-montada-500-na-esteira.md`

VEREDITO: APROVADO

**Cenários exigidos:** esta correção só muda o diagnóstico de um helper de teste. Não cria nem altera regra de negócio, então não há cenário de domínio, permissão ou isolamento novo para provar. O que ela precisa garantir:
- a asserção sobre o status continua igual: um 500 ainda derruba o arquivo, sem retentativa e sem tolerância;
- a mensagem traz só o erro do pedido que falhou;
- quando o status vem certo, nenhum diagnóstico é montado;
- o corpo de um sucesso (DTO) nunca entra na mensagem.

**Cobertos:**
- **(a) feita.** `antes = linhasDeLog.length` é lido de forma síncrona antes do `await` (`apps/api/test/escola-montada.int.test.ts:454`). Nesse momento o pedido ainda não pode ter chegado ao servidor. O logger roda no mesmo processo e grava em `linhasDeLog.push` (`apps/api/test/test-api.ts:34`), então a linha `http.erro` já existe quando a resposta é lida. O `slice(antes)` pega as linhas certas.
- **(b) feita.** O diagnóstico só é montado quando `lida.status !== status`; no caso certo ele fica `undefined` (linhas 458-460).
- **(c) feita.** O corpo só entra quando o status é `>= 400` (linha 461).
- **(d) feita.** O comentário não traz mais o número da run (linhas 456-457).
- A asserção `expect(lida.status, diagnostico).toBe(status)` (linha 465) continua igual. Não há `.skip`, mock nem tolerância nova.
- A recomendação 2 da rodada anterior (causa do 500) tem destino escrito, e a recusa da 3 tem motivo. As duas estão na tabela "Recomendações sem aplicar" do documento. Nenhuma das duas era bloqueante.
- `**Sem mutação:**` se sustenta: o diff não toca `apps/*/src` nem `packages/*/src`.
- Rodei `npx vitest run apps/api/test/escola-montada.int.test.ts` a partir da raiz: 78 de 78 passaram.

**Bloqueantes:** nenhum.

**Recomendações:**
1. O documento diz que a mensagem traz "as deste pedido, não as de pedidos anteriores". O "não as anteriores" está certo, mas não é exato dizer que vêm só as deste pedido. Na linha 769, `Promise.all(ROTAS_DA_A1.map(() => montar()))` roda vários `montar()` ao mesmo tempo, e cada um chama `criado`. Assim, o `slice(antes)` de um pedido pode trazer a linha `http.erro` de um pedido paralelo de outra escola. Isso não engana o diagnóstico, porque um erro paralelo também derruba o arquivo. Se quiserem precisão, dá para filtrar também pela rota, ou ajustar a frase para "as que o log ganhou durante este pedido".
2. Mantenho o que ficou da rodada anterior: a causa do 500 continua sem correção, e o documento já registra isso.
