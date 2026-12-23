# Tarefa 4.0 — O que o cartão gera aparece na conversa em que nasceu

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 3.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

Gerar pelo cartão com `conversaId` grava, junto com o artefato, a mensagem que aponta para ele. A conversa o mostra sem link quando a
professora não o alcança mais.

## Contexto necessário

- **Da 1.0:** `conteudoDaMensagemDoAgenteSchema` (`packages/shared/src/assistente/conversa.ts`) lê o `artefato_gerado` e o **transforma em texto** "Criado em Criados: <título>". A 4.0 troca a transformação pela forma que a rota devolve (4.4) e tira o `artefato_gerado` dos turnos (`turnoAnterior`, em `proposta.command.ts`, que hoje o levaria como texto do Assistente).
- `techspec.md` §4 (o parágrafo do `artefato_gerado`), §5 (itens 2, 4 e 6), §6
- `prd.md` RF2, RF4, §7 (virada do ano, vínculo encerrado)
- `cenarios.md` §1 e §2: as linhas (4.0); §4, passos 2 e 4
- `.claude/rules/` 60 e 80 (item 7)
- Código: `ferramentas.service.ts` (`generate`, `generateRubrica`), `ferramentas.command.ts` (`saveArtefato`),
  `rubrica.command.ts` (`concluir`), `artefato.repository.ts` (`#noAlcance` chama `requireAnoEmCurso`: sem ano em curso, não o
  consulte), `shared/time/execucao.ts` (a entrada é `strictObject`)
- A Adaptação tem rota própria e não leva `conversaId`

## Subtarefas

- [ ] 4.1 — `conversaId?` nas duas rotas de gerar: a conferência da 2.0 antes da turma e do material, sem execução se recusar
- [ ] 4.2 — O id em `execucao_agente.entrada`, fora de `parametros`
- [ ] 4.3 — `concluir` relê a thread `for no key update` (a trava da 3.0; dono, não apagada, ano da execução): bate, grava `artefato_gerado` na mesma transação; não bate, só o artefato, sem erro
- [ ] 4.4 — A leitura devolve `titulo`, `ferramenta` e `artefatoId`, nulo fora do alcance; `artefato_gerado` não vira turno
- [ ] 4.5 — Runbook: passos 2 e 4 da volta, com a conferência, e `volta-da-f7.int.test.ts`
- [ ] 4.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/shared/src/assistente/conversa.ts`|alterado|
|`packages/shared/src/assistente/rubrica.ts`|alterado|
|`packages/shared/src/time/execucao.ts`|alterado|
|`apps/api/src/artefato/`|alterado|
|`apps/api/src/assistente/`|alterado|
|`apps/api/test/contracts.test.ts`|alterado|
|`apps/api/test/volta-da-f7.int.test.ts`|alterado|
|`docs/runbook.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF2: cartão com `conversaId`|integração|artefato e `artefato_gerado` na conversa certa|duas conversas||
|RF2: cartão sem `conversaId`|integração|só o artefato|conversa aberta existe||
|RF2: rubrica, com e sem|integração|o mesmo dos dois|`gerar_rubrica`||
|RF2: leitura|integração|`titulo`, `ferramenta`, `artefatoId`|título gravado na mensagem||
|RF1: turno|integração|`artefato_gerado` não vai ao falso|envio depois de gerar||
|RF2: vínculo em X encerrado, Y aberto|permissão|X nulo e `GET` 404; Y abre|os dois na mesma conversa||
|RF2: `concluir` desfeito|integração|nem artefato nem mensagem|execução encerrada no meio||
|RF2: job repetido|integração|um artefato, uma mensagem|reentrega depois de concluir||
|Clique duplo em gerar|concorrência|uma execução, uma mensagem|`Promise.all`, mesma chave||
|RF4: ano encerrado|integração|409, sem execução|conversa própria||
|RF4: thread muda de ano|integração|artefato sem mensagem, sem erro|thread sem mensagem||
|RF4: sem ano, gerar|integração|com id, 409; sem, `NAO_ENCONTRADO`|nenhum ano aberto||
|RF4: sem ano, abrir|integração|`artefatoId: null`, sem falhar|conversa com artefato||
|RF4: depois da virada|integração|`null`, artefato no banco|ano novo aberto||
|RF5: gerar em conversa alheia|isolamento|`NAO_ENCONTRADO`, sem execução|colega, coordenação, B||
|RF5: alheia de ano encerrado|isolamento|nunca 409|as três pessoas||
|RF3: gerar na apagada|integração|`NAO_ENCONTRADO`, sem execução|linha ainda no banco||
|Ordem da conferência|integração|conversa antes de turma e material|alheia e série sem material||
|§2: apagar × concluir o cartão|concorrência|artefato fica, sem mensagem|DELETE preso depois do update||
|§2: concluir × concluir, dois cartões|concorrência|duas `concluida`, um `artefato_gerado` de cada|mesma conversa; `for share` daria deadlock||
|`conversaId` no pedido|integração|fora do que vai ao modelo e ao artefato|entrada do falso||
|Saída com `artefato_gerado`|contrato|chaves exatas da §4|chave a mais recusada||
|Log do gerar|integração|ids, nunca o título|sentinela no tema||
|§4: volta, passo 2|integração|vira o texto fixo; o esquema antigo lê|esquema fixado no teste||
|§4: volta, passo 4|integração|`conversaId` sai de `entrada`, o resto fica|execução com e sem||

## Como testar

- **Gerar:** `apps/api/src/artefato/ferramentas-rubrica.int.test.ts › quatro cliques com a mesma chave…` e `o job entregue de novo sobre a execução concluída…`; acrescente o `conversaId`.
- **Vínculo:** `artefato.int.test.ts › a professora de Física, com o vínculo de Química encerrado…`. **Desfeito:** nele, `a versão adaptada e a entrega nascem juntas…`.
- **Corrida:** `discursiva-a-mao.int.test.ts › a edição que chegou primeiro segura…`, com `Promise.race`.
- **Volta:** complete `apps/api/test/volta-da-f7.int.test.ts` (2.0).
- **Apoio:** `montarAnoAnterior`, `copiarArtefatoParaOAnoAnterior`.
- **Comando:** `npx vitest run --project integracao <arquivo>`.
- **Armadilha:** `#noAlcance()` do `ArtefatoRepository` chama `requireAnoEmCurso()`: sem ano, a leitura inteira cairia.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A tela (14.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
