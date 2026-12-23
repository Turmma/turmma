# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/4_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-23 01:22:42 · `tasks/prd-chat-e-ferramentas-professor/4_task.md`

VEREDITO: **APROVADO**

**Tabelas verificadas:** nenhuma tabela, coluna ou migration nova.
- `mensagem_agente`, `execucao_agente`, `artefato` e `thread_agente` já têm `escolaId` e `anoLetivoId`. As FKs de `mensagem_agente` para thread e execução são compostas por escola e ano.
- `conversaId` fica no `jsonb` de `execucao_agente.entrada`, sem FK. É relido no escopo da sessão, no `POST` e na conclusão.
- Os ids de entrada são validados como UUID.

**Queries verificadas:**
- **`ArtefatoRepository.alcancados`:** usa o mesmo `#noAlcance()` de `porId` (escola, ano em curso e vínculo confirmado na turma e na disciplina).
- **`ConversaRepository.propria`, `anteriores` (com `soFalas`) e `saveDoAgente`:** escola e dono vêm do contexto. `soFalas` só restringe.
- **`exigirDoAnoEmCurso`:** confere o dono e a conversa apagada antes do ano. A conversa alheia de ano encerrado responde 404, nunca 409.
- **`anotarNaConversa`:** relê dono, conversa apagada e ano com trava, na transação da conclusão. Se não bate, não grava a linha nem revela o motivo.
- **`POST /v1/ferramentas/:ferramenta/gerar` e `/rubrica/gerar`:** não aceitam `escolaId`. O `conversaId` do corpo é conferido por objeto antes da turma e do material, sem criar execução quando recusa.
- **Leitura da conversa:** o artefato fora do alcance sai com `artefatoId: null` e o título já gravado na conversa do próprio dono.
- **`@Unscoped()`:** nenhum uso novo.
- **Camada de rede:** nenhuma consulta nova.
- **SQL do runbook:** os `update` sem escola são procedimento administrativo com o sistema parado. A junção das conversas continua particionada por escola, ano, pessoa e agente.

**Teste de isolamento:** presente e efetivo, em `apps/api/src/artefato/cartao-na-conversa.int.test.ts`. A análise das cláusulas foi por leitura; não apliquei mutações.
- **Sem a cláusula de dono:** a colega e a professora da escola B, com turma e material válidos, receberiam 202 e criariam execução, e o teste quebra. Na conversa de ano encerrado, receberiam 409 em vez de 404, e o teste também quebra.
- **Sem `#noAlcance()` em `alcancados`:** o caso do vínculo encerrado quebra.
- **Execução:** rodei esse arquivo e o `volta-da-f7.int.test.ts` (22 casos passaram), e a guarda `repositories-com-escopo` (51 passaram).

**Bloqueantes:** nenhum.

**Recomendações:**
- `apps/api/src/artefato/cartao-na-conversa.int.test.ts:254`: incluir na chamada direta de `alcancados` o id de um artefato da escola B e o de uma colega. Hoje a recusa é provada só por vínculo encerrado e por ano.
- `apps/api/src/artefato/cartao-na-conversa.int.test.ts:306`: o subcaso da coordenação não distingue a cláusula de dono, porque sem vínculo a conferência da turma já daria 404. Quem prova esse papel é o caso de ano encerrado (linha 320). Vale um comentário no teste.

## privacy-guardian · 1ª rodada · REPROVADO · 2026-12-23 01:23:15 · `tasks/prd-chat-e-ferramentas-professor/4_task.md`

VEREDITO: REPROVADO

Não achei vazamento. O bloqueante é um defeito na eliminação do titular: apagar um aluno pode deixar ilegível a conversa do professor.

**Campos pessoais tocados:**
- `mensagem_agente.conteudo` do tipo `artefato_gerado` guarda o id do artefato, a ferramenta e o título. O título vem do tema do professor e pode trazer nome de aluno.
- `execucao_agente.entrada.conversaId` guarda só um id.
- Nenhum campo proibido para aluno.

**Fora da tabela de dados do docs/lgpd.md:** nada. As linhas "Conversa do professor com o chat" e "Execução de agente" cobrem os dois campos, com finalidade e retenção.

**Autorização por objeto:** ok.
- `exigirDoAnoEmCurso` confere dono e conversa apagada antes do ano. A conversa alheia, mesmo de ano encerrado, responde `NAO_ENCONTRADO`, sem execução.
- O `concluir` relê a conversa com trava, dono e ano.
- `alcancados` usa o mesmo `#noAlcance()` de `porId`, então `artefatoId` sai nulo quando o professor não alcança o artefato.

**DTO de saída:** explícito e estrito, sem dono, execução nem escola.

**Logs:** limpos. O diff não traz log novo, e há um caso com sentinela no tema.

**Auditoria:** presente no que a regra exige. Nenhuma ação nova pede registro, e a conversa segue fora do alcance da coordenação. No arquivo do titular, a versão da coordenação não lê `entrada` nem a conversa.

**Envio externo:** nenhum dado novo.
- O `conversaId` fica fora de `parametros` e não vai ao modelo.
- A linha do artefato sai dos turnos antes do `limit`.
- O registro em `execucao_agente` e `consumo_ia` não muda.

**Seed/fixture:** sintético.

**Fotos da tela:** o prompt não trouxe nenhuma.

**Bloqueantes:**

1. **`packages/shared/src/assistente/conversa.ts:137`** (usado na leitura pelas linhas 150 e 164, e por `apps/api/src/assistente/assistente.service.ts:38`). A eliminação de um aluno pode tornar ilegível a conversa do professor.
   - **O que está errado:** a linha gravada tem `titulo` de até 160 caracteres, e a leitura recusa acima de 160.
     - A troca de nome da eliminação põe `[nome removido]` (15 caracteres) no lugar do nome, e em coluna `jsonb` não corta (`packages/core/src/titular/troca-de-nome.ts:204`). O corte em 160 só existe para `artefato.titulo`.
     - Um nome completo com menos de 15 caracteres alonga o título. O caso é alcançável: o tema aceita 300 caracteres, e a geração corta "Atividade — <tema>" em 160.
   - **Como confirmei:** rodei o `cortar`, o `padraoDoNome` e o esquema reais, com o `regexp_replace` no Postgres de teste. O tema citava "Ana Souza". O título foi de 159 para 165 caracteres, e a leitura falhou com `too_big`. Não rodei o caminho completo pela rota.
   - **Efeito:** `paraATela` valida a página inteira. Pelo código, uma linha dessas derruba `GET /v1/assistente/conversas/:id/mensagens` e `GET /v1/assistente/conversa`. Dura até a mensagem expirar (12 meses por padrão). Antes da 4.0 nada gravava essa linha.
   - **Correção exigida:** a leitura precisa aceitar o título que a troca alongou. Há dois caminhos:
     - manter o teto só na gravação, sem ele em `conteudoDaMensagemDoAgenteSchema` nem na forma de saída;
     - cortar em 160 dentro da troca de nome, também para o `titulo` desse `jsonb`.
   - **Teste exigido:** um título de 155 a 160 caracteres com nome curto, a troca de nome e as duas leituras respondendo 200 com `[nome removido]`. O caso de 161 letras em `packages/shared/src/assistente/assistente.test.ts:237` e o bloco de mutação do `max` acompanham a escolha.

**Recomendações:**
- **Mesmo defeito em campos anteriores a esta tarefa:** `artefato.conteudo.titulo` (160), `proposta.parametros.tema` (300) e o texto do professor (2000) também são `jsonb` trocado sem corte e lido com teto. Vale um item no `TODO.md`, ou resolver tudo de uma vez na troca de nome.
- **`docs/lgpd.md`, linha da conversa:** o título do artefato também é cortado (em 160) e pode deixar um nome parcial que a troca não acha. O texto hoje diz isso só do título da conversa.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-23 01:25:24 · `tasks/prd-chat-e-ferramentas-professor/4_task.md`

```
VEREDITO: REPROVADO
Escopo: respeitado (a web fora dos "Arquivos previstos" está declarada nas divergências)
Aderência à Tech Spec: ok (as duas divergências estão em techspec.md §5 e em cenarios.md §1 e §2)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
```

**Bloqueantes:**

1. **`packages/shared/src/assistente/conversa.ts:137`: eliminar um aluno pode deixar ilegível a conversa do professor.**
   - **Origem do achado:** é o mesmo bloqueante do `privacy-guardian`. Vi o achado dele antes de fechar o meu e o confirmei só por leitura do código, sem reproduzir.
   - **O que está errado:** o `titulo` do `artefato_gerado` tem teto de 160 na gravação, na leitura (linha 150) e na saída (linha 164).
     - A troca de nome da eliminação alcança `mensagem_agente.conteudo` como `jsonb`, sem `limite` (`packages/core/src/titular/troca-de-nome.ts:57`), e esse ramo do `#trocar` não corta.
     - `[nome removido]` é mais longo que um nome curto. Um título perto de 160, tirado do tema, passa do teto.
   - **Efeito:** `lida()` (`apps/api/src/assistente/assistente.service.ts:38`) faz `parse` de cada linha da página. Uma linha dessas derruba `GET /v1/assistente/conversa` e `GET /v1/assistente/conversas/:id/mensagens` até ela expirar. Antes da 4.0 nada gravava essa linha, então o defeito passa a existir aqui.
   - **Correção exigida:** a leitura e a saída precisam aceitar o título que a troca alongou. Há dois caminhos:
     - deixar o teto só na gravação;
     - cortar esse `titulo` em 160 dentro da troca de nome.
   - **Teste exigido:** título de 155 a 160 caracteres com nome curto, a troca de nome rodada, e as duas leituras em 200 com `[nome removido]`. Ajuste também o caso "fora da forma" de `assistente.test.ts` e o bloco de mutação do `max`. Se a escolha mudar a forma da §3 ou da §4, registre na `techspec.md` e no `cenarios.md`.

**Recomendações:**

- **`tasks/prd-chat-e-ferramentas-professor/cenarios.md` §4, "Conferência depois":** a lista não cita "0 `conversaId` em `execucao_agente.entrada`", que o runbook e o teste já conferem.
- **`apps/api/src/assistente/conversa.repository.ts`, docblock de `saveDoAgente`:** diz só "A resposta do Assistente", e agora o método grava também a linha do artefato, que a própria tarefa define como não sendo fala.
- **`apps/api/src/assistente/assistente.service.ts:50`:** o teste `typeof currentContext()?.anoLetivoId !== 'string'` pede um comentário para ser entendido. Uma função com nome (por exemplo, `temAnoEmCurso()`) deixaria a regra legível.

**Nota de processo:** rodei `portao-local.ts --help` para ver as opções, e o comando ficou na fila da trava de carga como se fosse uma execução do portão. Encerrei só os meus processos, antes de pegarem a trava. O portão da tarefa 13.0, no andar l2, seguiu rodando. Conferi o carimbo de novo depois, e ele continua válido.

## test-engineer · 1ª rodada · APROVADO · 2026-12-23 01:26:02 · `tasks/prd-chat-e-ferramentas-professor/4_task.md`

```
VEREDITO: APROVADO
```

**Cenários exigidos:** as 25 linhas da tabela da 4.0, as linhas (4.0) de `cenarios.md` §1 e §2, e os passos 2 e 4 da volta (§4).

**Cobertos:** todos, com caso citado pelo nome e asserção sobre o que ficou gravado.
- **Caminho feliz:** atividade, plano e rubrica com `conversaId`, com duas conversas abertas. Sem `conversaId`, atividade e rubrica gravam só o artefato.
- **Borda escolar:**
  - virada de ano
  - nenhum ano em curso
  - conversa que muda de ano entre o `202` e a conclusão
  - vínculo encerrado em X com Y aberto
  - artefato renomeado depois de gravado
- **Permissão e isolamento:** colega, coordenação e escola B recebem `NAO_ENCONTRADO`, sem execução nem consumo. Na conversa alheia de ano encerrado, nunca 409. Na apagada, a linha segue no banco.
- **Concorrência de verdade:** quatro cliques em `Promise.all`; apagar × concluir e concluir × concluir com ordem forçada por `WriteBlockTrigger`. O job reentregue também está coberto.
- **IA e dado pessoal:** adaptador falso em tudo. O `conversaId` não chega ao modelo nem ao artefato, a linha do artefato não vira turno, e o log não traz tema nem título.
- **Volta:** o esquema de antes da F7 está fixado no teste, e cada resto é conferido sozinho.

**Mutações contra o diff:** toda cláusula nova tem bloco ou motivo escrito. O `--faltando` lista 5 linhas, e os 5 motivos se sustentam. Nos blocos que segui no código, o cenário chega à cláusula. Não repeti as mutações, porque o portão já as provou. Não há `.skip` nem mock que esconda a regra.

**O que rodei:**

| Execução | Resultado |
|---|---|
| Unidade: contratos, shared e web do assistente | 139 verdes |
| Integração: `cartao-na-conversa` e `volta-da-f7` | 22 verdes |
| Integração: `assistente.int.test.ts` e `apps/api/src/artefato` | 267 verdes na segunda rodada |

Duas rodadas de integração ficaram vermelhas, uma com 17 falhas e outra com 3. Na de 3, outro revisor rodava o mesmo arquivo na pilha `educa-teste-1`. Os sintomas são de job atendido pelo worker do outro processo: modelo do teste nunca chamado e log sem o id. Os mesmos arquivos passaram depois sem mudança na árvore, então atribuo as falhas à pilha compartilhada, e não à tarefa.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Reenvio depois de apagar.** `ferramentas.service.ts` confere a conversa antes de reconhecer o reenvio. A mesma `chaveEnvio`, repetida depois de a conversa ser apagada ou o ano virar, responde 404 ou 409, embora a execução exista e o artefato esteja em Criados. É coerente com o envio, mas não está em `cenarios.md` nem tem teste. Vale uma linha e um caso.
2. **`conversaId` malformado.** Falta um caso curto provando que um valor que não é UUID é recusado nas duas rotas de gerar, sem execução.
3. **Log da rubrica.** O caso do log só exercita a atividade. Incluir a rubrica, com sentinela no enunciado, cobriria o segundo `concluir`, que tem código próprio.
4. **Revisão em paralelo.** Os revisores disputam a mesma fila de teste, e isso gera vermelho falso. Vale levar à retro: uma pilha por revisor ou uma trava de execução.

Arquivos centrais da auditoria:
- `apps/api/src/artefato/cartao-na-conversa.int.test.ts`
- `apps/api/test/volta-da-f7.int.test.ts`
- `apps/api/src/artefato/ferramentas.service.ts`
- `apps/api/src/assistente/artefato-na-conversa.ts`

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-23 01:27:46 · `tasks/prd-chat-e-ferramentas-professor/4_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum. Não há entidade nem escrita de Nota no código — todos com autor humano? sim (não se aplica)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok
Supervisão do tutor: ok (a tarefa não toca o tutor)
Autonomia declarada e visível: sim (não muda nesta tarefa)
Bloqueantes: nenhum
Recomendações: duas, no fim
```

**O que conferi**

- **Nota:** no código de produção, `lancadaPor` só aparece em comentário, em `packages/shared/src/importacao/contratos.ts`. A tarefa não abre caminho novo por job, importação ou webhook.
- **Aprovação:**
  - O cartão grava um rascunho do professor e, na mesma transação, a linha que aponta para ele na conversa. Nada chega ao aluno por aqui.
  - Aplicar o material à turma continua sendo um ato humano registrado.
  - A Adaptação não recebe `conversaId`, e a entrega dela segue nascendo pendente.
- **Discursiva e redação (D55):**
  - `enunciadoPedeJuizo` continua antes de agendar a rubrica, e o pedido recusado não cria execução.
  - A linha gravada tem só o id do artefato, a ferramenta e o título; o da rubrica é "Questão discursiva de <disciplina>". Não há campo de nota, conceito nem devolutiva.
  - Ela não vai ao modelo nos turnos seguintes.
- **Autoria da linha:** nenhum modelo consegue escrever `artefato_gerado`. O esquema de saída do Assistente só aceita texto e proposta (`packages/core/src/ia/tasks/propor-ferramenta.ts:70`).
- **Marca de IA:** a web mostra a linha dentro de `AIMessage`, com a função e o selo "IA", e há teste disso.
- **Auditoria:** o artefato continua ligado à execução que o gerou. A volta descrita no runbook tira só o `conversaId` do pedido e troca o conteúdo da linha, sem tocar em artefato, entrega nem auditoria.
- **Conversa do professor (D45, D64):**
  - Colega, coordenação e escola B recebem `NAO_ENCONTRADO`, também em conversa de ano encerrado.
  - O arquivo do titular na versão da coordenação não traz a `entrada`, onde fica o `conversaId`.
  - A governança não expõe nenhum dos dois, e não há métrica nova por professor.

**Testes**

- **Integração:** a suíte nova passou (20 de 20). O conjunto maior, com volta da F7, assistente, governança, entrega e artefato, passou com 369 de 369.
- **Unidade:** 287 de 287.
- **Falha descartada:** a primeira execução do conjunto maior teve 21 falhas; as que vi eram `IA_SAIDA_INVALIDA` na adaptação. A suíte de entrega passou sozinha em seguida, e o conjunto inteiro passou quando não havia outro vitest rodando. A causa provável é outro revisor usando o mesmo ambiente de teste, mas não a confirmei.

O prompt não trouxe fotos da tela. Avaliei a mudança da web pelo código e pelo teste.

**Recomendações (não bloqueiam)**

1. **`apps/api/src/artefato/cartao-na-conversa.int.test.ts`:** acrescentar a rubrica com `conversaId` da própria professora e enunciado que pede juízo do texto do aluno. O esperado é `JULGAMENTO_DE_TEXTO_DE_ALUNO`, sem execução e sem linha na conversa. O código já faz isso, mas nenhum caso junta as duas coisas.
2. **`apps/web/src/areas/professor/assistente/Conversa.tsx:189`, para a tarefa 14.0:** quando a linha ganhar o link, dizer que o material é um rascunho para o professor revisar. "Criado em Criados" não conta que falta a decisão dele antes de ir à turma.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-23 01:30:59 · `tasks/prd-chat-e-ferramentas-professor/4_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: IA (gerar pelo cartão, fila `ferramenta`) e leitura da conversa do professor
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações: quatro, abaixo
```

**O que sustenta o veredito**
- **Rate limit:** `this.limite.count()` continua sendo a primeira linha das duas rotas de gerar, antes da conferência da conversa.
- **Fila e IA:** nada demorado entrou no request. A linha da conversa entra na transação curta do `concluir`, depois do modelo. O caminho do gateway não mudou.
- **Clique duplo e job repetido:** protegidos pelo índice único da chave de envio e por `mensagem_agente_uma_por_execucao`.
- **Corridas:** apagar × concluir e concluir × concluir são serializadas por `for no key update`, com teste de ordem forçada.
- **Turnos:** `soFalas` filtra antes do `limit`. O `check` do banco garante que `tipo` nunca é nulo, então nenhuma fala some.
- **Testes:** `cartao-na-conversa.int.test.ts` passou, 20 de 20.
  - Quatro rodadas anteriores tiveram de 1 a 5 falhas, em casos que variavam.
  - Outros revisores rodavam vitest no mesmo ambiente 1, e outro worker pegava o job antes do modelo de teste.
  - Na rodada que passou, um deles ainda estava ativo.
  - `volta-da-f7.int.test.ts` passou.

**Medida com a escola fora da estatística**

Usei um Postgres descartável, com as migrations reais e 5 escolas analisadas. A escola nova tinha 2.480 vínculos, 12 mil artefatos e 120 mil mensagens.

| Consulta | Com estatística | Sem estatística |
|---|---|---|
| `alcancados`, 100 ids (teto da página) | 0,4 ms | 17,8 ms, 125 mil buffers |
| `anteriores` com `soFalas` | 0,07 ms | 23,8 ms, pelo índice `(escola_id, id)` |

O pior caso é limitado pela página e não pede correção agora. O desvio de `anteriores` é anterior à tarefa e já está escrito no docblock.

**Recomendações**
1. **`apps/api/src/artefato/artefato.repository.ts:119` (`alcancados`):** sem estatística, o plano varre os vínculos confirmados da escola para cada artefato. Registre a medida no docblock, como em `anteriores`. Outra saída é ler os vínculos do professor uma vez e cruzar por turma e disciplina.
2. **`packages/shared/src/time/execucao.ts:95-99`:** o `strictObject` do worker anterior recusa `conversaId`, e a execução termina `falhou` com `NAO_ENCONTRADO`. Hoje a web não o envia (isso é da 14.0). Escreva na Tech Spec §7c que o `worker-ia` novo sobe antes da API e da web.
3. **`packages/shared/src/assistente/conversa.ts:137`:** o `privacy-guardian` já abriu bloqueante sobre o teto de 160 no `titulo` lido. A leitura valida a página inteira, então uma linha acima do teto derruba a conversa toda. Não repeti a prova dele. A correção é a exigida lá.
4. **Processo:** revisores em paralelo no mesmo ambiente de teste geram falha falsa nos casos que usam `fila.comModelo`. Vale um ambiente por revisor ou uma trava.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-23 01:36:55 · `tasks/prd-chat-e-ferramentas-professor/4_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: IA (gerar pelo cartão, fila `ferramenta`) e leitura da conversa do professor
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações: as quatro da resposta anterior, sem mudança
```

A notificação era só o fim da espera em segundo plano pela rodada de testes que já relatei (20 de 20 em `cartao-na-conversa.int.test.ts`). Ela não traz resultado novo.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-23 02:26:33 · `tasks/prd-chat-e-ferramentas-professor/4_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova nem migration no diff. As tocadas por query são `thread_agente`, `mensagem_agente`, `artefato` e `execucao_agente`. Os ids são UUID e `conversaId` é validado com `z.uuid()` nas duas rotas de gerar.

**Queries verificadas:**
- **`ArtefatoRepository.alcancados`:** usa `#noAlcance()`, com escola e ano do contexto e vínculo confirmado na turma e na disciplina do próprio artefato. Nesta rodada só mudou o docblock.
- **`ConversaRepository.propria` e `anteriores`:** escola e dono vêm da sessão.
- **`saveDoAgente`:** passa por `#exigirDono`, com escola, ano e dono do contexto. Nesta rodada só mudou o docblock.
- **`exigirDoAnoEmCurso`:** confere dono e exclusão antes do ano. A conversa alheia, de qualquer ano, responde `NAO_ENCONTRADO`.
- **`anotarNaConversa`:** relê a conversa com trava na transação que conclui a execução.
- **`hasAnoEmCurso`:** é só a extração da condição anterior, com o mesmo comportamento.
- **Entrada do cliente:** nenhum endpoint recebe `escolaId`. O `conversaId` do corpo só vale depois da conferência de dono.
- **`@Unscoped()`:** não aparece nos módulos `assistente` e `artefato`. Nada da camada de rede foi tocado.

**Diff desde a rodada 1:**
- Tirar o teto do `titulo` na leitura não muda o alcance. O `artefatoId` continua nulo quando o professor não alcança o artefato.
- O reenvio da mesma chave passa pela conferência da conversa e não revela conversa apagada.
- Não havia correção exigida.
- O conteúdo dos arquivos na árvore é idêntico ao do snapshot auditado.

**Teste de isolamento:** presente e efetivo, por leitura do código; não executei a suíte.
- Sem a cláusula de dono em `#daDona()`, caem os casos "gerar na conversa de outra pessoa" e "de ano encerrado é NAO_ENCONTRADO", para a colega, a coordenação e a escola B.
- Sem `#noAlcance()` em `alcancados`, cai o caso do vínculo. Ele agora pede também o artefato de uma colega de outra disciplina e o da escola B.

**Bloqueantes:** nenhum

**Recomendações:**
- `apps/api/src/artefato/cartao-na-conversa.int.test.ts:277`: o artefato da escola B já é barrado pelo ano e pelo vínculo. O caso prova o alcance como um todo, mas não a cláusula `escolaId` sozinha, que é defesa em profundidade. Vale dizer isso no comentário da linha 273, como foi feito para a coordenação nas linhas 330 e 331.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-23 02:26:57 · `tasks/prd-chat-e-ferramentas-professor/4_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum criado ou alterado nesta tarefa. A geração pelo cartão grava só `artefato` e uma linha em `mensagem_agente` — todos com autor humano? sim (nada escreve em Nota)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. O artefato segue em Criados com `entregaId: null`; a linha na conversa não o entrega ao aluno. A exceção do tutor (D47) não se estendeu a outro agente
Supervisão do tutor: ok (o diff não toca o Tutor)
Autonomia declarada e visível: sim (sem agente novo nem mudança de nível; quem gera é o professor, pelo cartão)
Bloqueantes: nenhum
Recomendações:
- O aviso de que o material é um rascunho para o professor revisar foi destinado à 14.0 na tabela de `4_task.md:538`, mas `14_task.md` não o menciona. Anote-o lá (na 14.3, que cria o link), para não se perder.
```

**O que conferi nesta rodada**
- **Escopo:** a 1ª rodada não exigiu correção. Auditei o diff entre as rodadas e o que ele afeta. O código atual é igual ao do diff, inclusive nos três arquivos ainda não versionados.
- **Título sem teto (`packages/shared/src/assistente/conversa.ts:132`):** não muda nada na regra 70. Nenhum modelo escreve a linha `artefato_gerado`: quem a grava é a conclusão da geração. Ela continua fora dos turnos enviados ao modelo.
- **Selo de IA:** na web, a linha segue dentro de `AIMessage`, marcada como IA do Assistente de ensino.
- **D55:** `enunciadoPedeJuizo` continua antes do agendamento da rubrica (`apps/api/src/artefato/ferramentas.service.ts:63`). O caso novo afirma que a recusa vale também com `conversaId`: 422, sem execução e sem linha na conversa.
- **Conversa do professor (item 8):** nada a abre à coordenação. O caso novo do `alcancados` afirma que artefato de colega e de outra escola não aparece.
- **Reenvio da mesma chave:** depois de apagar a conversa ou da virada do ano, o pedido é recusado. A execução e o artefato anteriores ficam, e a auditoria não perde o que a IA gerou.

**Testes:** rodei `assistente.test.ts` e `Conversa.test.tsx`, com 71 casos passando. Os de integração (`cartao-na-conversa.int.test.ts`) eu li e não rodei, para não disputar o ambiente com os outros revisores. O prompt não trouxe fotos da tela.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-23 02:27:06 · `tasks/prd-chat-e-ferramentas-professor/4_task.md`

VEREDITO: APROVADO

**Correção exigida na rodada 1: feita**
- O `titulo` do `artefato_gerado` não tem mais teto na leitura (`packages/shared/src/assistente/conversa.ts:137`). A forma de saída (linha 164) herda o mesmo campo, então também ficou sem teto. O limite de 160 continua no artefato, ao nascer.
- O teste exigido está em `apps/api/src/artefato/cartao-na-conversa.int.test.ts:249`. Ele usa um título de 158 caracteres com "Ana Souza" e roda a `TrocaDeNome` real, que leva o título a 164. As duas leituras abrem com `[nome removido]`.
- O caso de unidade e os blocos de mutação acompanham a escolha.
- Rodei os dois arquivos: `assistente.test.ts` com 41 de 41 e `cartao-na-conversa.int.test.ts` com 24 de 24. Não rodei os blocos de mutação.

**Campos pessoais tocados:** o título do artefato na linha `artefato_gerado` de `mensagem_agente.conteudo`, que pode trazer nome de aluno escrito pelo professor, e o `conversaId` em `execucao_agente.entrada`. O diff não traz campo novo.

**Fora da tabela de dados do `docs/lgpd.md`:** nada. A linha da conversa do professor agora também diz que o corte em 160 pode deixar um nome parcial, que a troca não acha.

**Autorização por objeto:** ok.
- `alcancados` passou a ser provado com o artefato de uma colega e o de outra escola, e só devolve o da própria professora.
- Conversa alheia ou apagada responde `NAO_ENCONTRADO`, também no reenvio com a mesma chave.
- `conversaId` que não é id é recusado com 400 nas duas rotas, sem criar execução.

**Logs:** limpos. A sentinela agora cobre também a conclusão da rubrica.

**Auditoria:** presente onde a regra exige. O diff não cria ação auditável. A troca de nome na conversa do professor segue sem entrada por linha, como já estava declarado.

**Envio externo:** nada novo. A linha do artefato gerado não entra nos turnos enviados ao modelo.

**Seed/fixture:** sintético.

**Bloqueantes:** nenhum.

**Recomendações:**
- **`TODO.md:221`, lista incompleta:** faltam dois tetos da mesma leitura, o texto da resposta do Assistente (8000) e o texto da proposta (1000), ambos em `packages/shared/src/assistente/conversa.ts`.
- **`TODO.md:221`, efeito e prazo:** vale escrever que uma linha recusada derruba a página inteira da conversa, e não só a linha. Também sugiro resolver antes da primeira eliminação em escola real. O defeito é anterior a esta tarefa e está registrado, por isso não bloqueia.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-23 02:27:18 · `tasks/prd-chat-e-ferramentas-professor/4_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (as três divergências estão na techspec.md §4 e §5 e no cenarios.md §1 e §2)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações: duas, abaixo
```

**Correção exigida na 1ª rodada: feita.** Conferi por leitura do código e pelo carimbo. Não rodei os testes de novo.
- **Teto do título:** `packages/shared/src/assistente/conversa.ts:137` ficou sem `max`. A leitura e a saída usam o mesmo esquema, então as duas aceitam o título alongado. Quem limita a 160 na gravação continua sendo o conteúdo do artefato.
- **Teste exigido:** `apps/api/src/artefato/cartao-na-conversa.int.test.ts:249` grava um título de 158, roda a `TrocaDeNome` real e chega a 164. As duas leituras respondem 200 com `[nome removido]`.
- **Ajustes pedidos:** o caso "fora da forma" de `assistente.test.ts` e o bloco de mutação do `max` foram atualizados.
- **Registro:** a mudança está na `techspec.md` §4, no `cenarios.md` §1 e na tabela de divergências.

As três recomendações que fiz na 1ª rodada também foram aplicadas.

**Recomendações (não bloqueiam):**
1. **`tasks/prd-chat-e-ferramentas-professor/techspec.md:148`, linha "Subida":** a ordem "`worker-ia` novo antes da API e da web" só está na Tech Spec. Quem faz o deploy lê o `docs/runbook.md`, que não a menciona. Vale escrever o passo lá até a 14.0, quando a web passa a mandar o `conversaId`.
2. **`TODO.md`, item "A troca de nome alonga textos em `jsonb`":** a lista não cita os textos do Assistente na mesma coluna, que também são lidos com teto: `texto` (8000) e `proposta_de_ferramenta.texto` (1000), em `conversa.ts:123-124`. O defeito é anterior a esta tarefa. Sem eles no item, a correção futura pode sair incompleta.

## infra-guardian · 3ª rodada · APROVADO · 2026-12-23 02:27:49 · `tasks/prd-chat-e-ferramentas-professor/4_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: IA (gerar pelo cartão, fila `ferramenta`) e leitura da conversa do professor
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações: duas, abaixo
```

**O que conferi no diff desta rodada**
- **Título sem teto na leitura** (`packages/shared/src/assistente/conversa.ts`): só a conclusão da geração grava essa linha, com o título já limitado a 160 pelo artefato. A resposta continua limitada pela página. Um título alongado pela troca de nome não derruba mais a conversa, e há teste nas duas rotas de leitura.
- **`hasAnoEmCurso` e `alcancados`:** nenhuma mudança de comportamento nem de consulta. A medida sem estatística está no docblock, como recomendei.
- **Reenvio da mesma chave** depois de apagar a conversa ou da virada do ano: responde 404 ou 409, e nada novo é criado. Há teste.
- **Ordem de subida:** a Tech Spec agora diz que o `worker-ia` novo sobe antes da API e da web, como recomendei.

**Testes**
- **`cartao-na-conversa.int.test.ts`:** passou inteiro (24 de 24) nas duas rodadas em que não vi outro vitest rodando.
- **Falhas em duas rodadas anteriores:** foram 2 e 4 casos, que variaram. Na de 4, outro processo rodava o mesmo arquivo neste andar. Na de 2, não registrei os processos, mas o sintoma era o mesmo: job atendido por outro worker. Atribuo as falhas à pilha compartilhada, não à tarefa.
- **`volta-da-f7.int.test.ts`:** passou (2 de 2).
- **`assistente.test.ts`:** passou (41 de 41).

**Recomendações**
1. **`tasks/prd-chat-e-ferramentas-professor/techspec.md:148`:** a ordem de subida só está escrita na Tech Spec, e não achei script de deploy em `infra/scripts` nem em `.github/workflows` que a imponha. Leve-a ao `docs/runbook.md` ou à tarefa 14.0, que é quando a web passa a enviar o `conversaId`.
2. **Processo:** a falha falsa por revisores na mesma pilha se repetiu nesta rodada. Já está destinada à retro da F7.

## test-engineer · 2ª rodada · APROVADO · 2026-12-23 02:28:57 · `tasks/prd-chat-e-ferramentas-professor/4_task.md`

```
VEREDITO: APROVADO
```

Auditei o diff da rodada 1 para a 2 e o que ele afeta. A minha 1ª rodada não tinha correção exigida. Conferi também o teste do bloqueante do `privacy-guardian` e do `revisor-geral`.

**Cenários exigidos:** as quatro linhas "Rodada 1" da tabela, as duas linhas novas de `cenarios.md` §1 e as recomendações da rodada anterior sobre teste.

**Cobertos:** todos, com caso citado pelo nome e asserção sobre o que ficou gravado.
- **Título alongado pela troca de nome:** o caso gera pela rota, confere 158 letras gravadas, roda a `TrocaDeNome` real e lê 164 nas duas leituras, com `[nome removido]`. Com teto de 160 de volta, ele falha.
- **Mesma chave depois de apagar ou da virada:** 404 e 409, com contagens iguais e os dois artefatos ainda no banco. Se o reenvio pulasse a conferência da conversa, a resposta seria 202 e o caso cairia.
- **`conversaId` que não é id:** 400 nas duas rotas, sem execução. Há um bloco de mutação por esquema.
- **Rubrica com pedido de juízo dentro da conversa:** 422, sem execução e sem linha gravada.
- **Log da rubrica:** a sentinela no enunciado cobre o segundo `concluir`. O caso exige o id das duas execuções no log, então não passa com log vazio.
- **`alcancados`:** agora recebe também o artefato de uma colega de outra disciplina e o da escola B.

**Mutações contra o diff:** toda cláusula nova tem bloco: o título sem teto, `hasAnoEmCurso` e os dois `z.uuid()`. O `--faltando` lista 5 linhas, as mesmas 5 com motivo escrito no documento. O bloco do antigo `max` virou o inverso, provado pela rota. Li os blocos e não apliquei mutação. Não há `.skip`, `.only` nem mock que esconda a regra.

**O que rodei**

| Execução | Resultado |
|---|---|
| Unidade: `assistente.test.ts` e `contracts.test.ts` | 71 verdes |
| Integração: `assistente.int.test.ts` e `volta-da-f7.int.test.ts` | 124 verdes |
| Integração: `cartao-na-conversa.int.test.ts`, 1ª e 2ª vez | 2 e 4 falhas |
| O mesmo arquivo, com a pilha livre | 24 de 24 verdes |

**As falhas vêm da pilha compartilhada, pelo que observei.**
- Os casos que falharam mudaram de uma vez para outra.
- Logo depois da 2ª vez, o Redis da fila de `educa-teste-1` tinha outra bancada de IA ligada. Era outro processo rodando este mesmo arquivo, neste mesmo andar.
- O `job_registro` é um só, então o worker de uma execução pega o job da outra.
- Não vi quem estava ligado durante a 1ª vez; ali a causa é inferida pelo mesmo sintoma.
- Esperei a pilha ficar sem outra bancada, repeti o comando sem mudar nada, e tudo passou.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Processo, para a retro (já registrada no documento):** a colisão se repetiu nesta rodada. Uma trava por pilha de teste, como a `/tmp/educa-carga.lock` do portão, evitaria o vermelho falso entre revisores.
2. **`apps/api/src/artefato/cartao-na-conversa.int.test.ts:368`:** o caso da mesma chave só exercita a atividade. Repetir com a rubrica cobriria a outra rota. Não bloqueia, porque a ordem da conferência nela já é provada em "a conversa é conferida antes da turma e do material".

Arquivos centrais desta rodada:
- `apps/api/src/artefato/cartao-na-conversa.int.test.ts`
- `packages/shared/src/assistente/assistente.test.ts`
- `packages/shared/src/assistente/conversa.ts`
- `tasks/prd-chat-e-ferramentas-professor/4_task.md`
