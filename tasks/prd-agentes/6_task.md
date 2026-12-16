# Tarefa 6.0 — A adaptação pendente com a função suspensa só se rejeita

**Funcionalidade:** agentes · **Depende de:** 2.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `tenancy-guardian`, `infra-guardian`, `frontend-reviewer`
**Porte:** grande

## Objetivo

Com a adaptação suspensa, pela coordenação ou pela Turmma, aprovar a versão adaptada pendente responde `FUNCAO_SUSPENSA` e nada
grava; rejeitar segue; retomada a função, volta a se aprovar; a já aprovada continua valendo. Na tela do professor, Aprovar some,
Rejeitar fica, e o aviso não diz quem suspendeu.

## Contexto necessário

- `techspec.md` §5 "Suspensão" item 4, §7b (a última frase), §7c ("Corridas"), §9 ("Professor"), §13 (a janela residual)
- `prd.md` RF14, §4 (Professor), §6 (a última regra)
- `cenarios.md` §2 (RF14, as duas linhas), §4 ("Aprovar a adaptação × suspender")
- `.claude/rules/70` (item 3), `80` (item 7), `50` (itens 5 e 8)
- Código: `apps/api/src/entrega/entrega.service.ts:94` (`decidir`) e o docblock de `:59`, que hoje diz o contrário;
  `apps/api/src/entrega/entrega.int.test.ts:410` (o caso que prova o contrário, a reescrever) e `apps/api/src/artefato/artefato.int.test.ts:1178`
  (aprova a adaptação pendente com a função suspensa: também a reescrever); `packages/core/src/ia/suspensao.ts`
  (`exigirFuncaoAtiva`); `apps/web/src/areas/professor/artefatos/entregas.ts:79` (`avisoDaFuncaoSuspensa`, que hoje diz "continua esperando a sua decisão") e `:129` (`decideAqui`);
  `apps/web/src/areas/professor/assistente/Time.tsx:340`
- Da 1.0: `SuspensaoRepository` já lê as duas tabelas; o caso "pela Turmma" insere a linha por SQL. O texto "suspensa nesta escola" nos
  outros avisos é da 7.0: aqui só o da adaptação pendente

## Subtarefas

- [ ] 6.1 — `decidir`: na aprovação de `versao_adaptada`, `select … for update` da entrega e depois
  `exigirFuncaoAtiva(new SuspensaoRepository(tx), 'adaptacao')` na mesma conexão; rejeitar não consulta; o docblock acompanha
- [ ] 6.2 — A tela: com a adaptação suspensa (o `suspensa` do time), Aprovar some e Rejeitar fica; o aviso "Esta função está suspensa nesta
  escola: a versão adaptada só pode ser rejeitada"
- [ ] 6.3 — `docs/interface.md`, a entrega do Assistente no Time; busca pelo texto antigo ("continua esperando a sua decisão", "continua podendo ser
  aprovad") em `apps/web/src`, `e2e/` e `docs/`, com cada ocorrência trocada ou justificada
- [ ] 6.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/entrega/entrega.service.ts` | alterado |
| `apps/api/src/entrega/entrega.repository.ts` | alterado |
| `apps/api/src/entrega/entrega.int.test.ts` | alterado |
| `apps/api/src/artefato/artefato.int.test.ts` | alterado |
| `apps/web/src/areas/professor/artefatos/entregas.ts` | alterado |
| `apps/web/src/areas/professor/artefatos/entregas.test.ts` | alterado |
| `apps/web/src/areas/professor/assistente/Time.tsx` | alterado |
| `apps/web/src/areas/professor/assistente/Time.test.tsx` | alterado |
| `e2e/professor-entregas.spec.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| adaptação suspensa pela coordenação: aprovar | integração | `FUNCAO_SUSPENSA`; nada gravado nem auditado | caso de `entrega.int.test.ts` reescrito | |
| o mesmo, suspensa pela Turmma na escola | integração | a porta decide | sem linha da coordenação | |
| o mesmo, suspensa pela Turmma em todas | integração | | só a linha global | |
| rejeitar com a função suspensa | integração | grava, com justificativa | a mesma suspensão | |
| retomada a função, aprovar | integração | grava | a entrega recusada antes | |
| a aprovada antes da suspensão | integração | continua aplicável | aplicada com a função suspensa | |
| outra função suspensa | integração | não segura a aprovação | `conversa_e_ferramentas` | |
| adaptação suspensa em B | integração | A aprova | coordenação e Turmma, mesma função | |
| o caso de `artefato.int.test.ts:1178` reescrito | integração | a pendente só se rejeita | hoje ele aprova | |
| aprovar × suspender, entrega travada por terceira conexão | integração | a aprovação espera e recusa | padrão sem `for update` | |
| suspensão depois da leitura da aprovação | integração | fica aprovada (janela da §13) | | |
| a pendente com a adaptação suspensa | unidade de tela | sem Aprovar; Rejeitar fica | com a função ativa, os dois | |
| o aviso da suspensa | unidade de tela | "suspensa nesta escola: … só pode ser rejeitada" | não diz quem | |
| a professora rejeita a suspensa | e2e `chromebook` e `celular` | aviso, sem Aprovar, rejeita | sem suspensão, Aprovar aparece | |
| 1366 × 768 e 360 px, com o aviso | e2e | `paginaNaoRola`; nada rola de lado | | |
| estados do Time | unidade de tela | os de hoje; aviso só com a leitura | | |
| suspensa com a tela aberta, aprovar | unidade de tela | erro no item; relê; Aprovar some | | |
| a professora de B na aba da de A | e2e | não vê o aviso de A | B sem suspensão | |
| não se aplicam | — | mesma entrada e resposta atrasada (sem link); log | | |

## Como testar

- API: reescreva `apps/api/src/entrega/entrega.int.test.ts › a entrega pendente de uma função suspensa continua na lista…` (l. 410) e
  copie a forma de `apps/api/src/atividade/correcao/correcao.int.test.ts › com a função suspensa na escola o lote pendente não se
  aprova, e nada é gravado; rejeitar continua valendo`.
- Corrida: uma terceira conexão segura `for update` na entrega; `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`) com um
  padrão que só a aprovação casa, e a asserção é o estado no banco, não o prazo.
- Tela: `Time.test.tsx`; o pedido preso com `rede.segurar()`, como em `apps/web/src/areas/professor/atividades/Aprovar.test.tsx`.
- e2e: `e2e/professor-entregas.spec.ts › Aprovar mostra o que vai acontecer antes de confirmar…`, nos projetos `chromebook` e `celular`.
- Comando: `npx vitest run --project integracao apps/api/src/entrega/entrega.int.test.ts`.
- Telas: `professora`, `/professor/time/assistente` (`apps/web/src/paths.ts:25`), a entrega de adaptação pendente com a adaptação suspensa.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

Os outros textos que dizem quem suspendeu e a guarda (7.0). O texto da Governança (5.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
