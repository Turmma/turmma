# Tarefa 3.0 — A Operação suspende e retoma uma função numa escola, com auditoria "Turmma"

**Funcionalidade:** agentes · **Depende de:** 2.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

As rotas `/v1/operacao/escolas/:id/funcoes` leem, suspendem e retomam a suspensão da Turmma numa escola, com motivo de lista
fechada; cada uma audita na escola (o autor lido como "Turmma") e na Operação (o apelido), e a da coordenação segue independente:
nenhuma das duas retoma a outra.

## Contexto necessário

- `techspec.md` §4 (as linhas da escola), §5 "Suspensão" itens 1, 2 e 5 (na escola), §6, §7, §7c ("Corridas")
- `prd.md` RF8, RF10, RF13, §4 (Operação e Coordenador), §6 (motivo de lista fechada), §8
- `cenarios.md` §2 (RF8 linhas 6 e 7, RF10, RF13 na escola), §3 (linha 3), §4 (corridas na mesma escola e retomar × retomar)
- `.claude/rules/10` (itens 3, 6, 9), `20` (itens 4, 9, 10), `70` (item 6)
- Código: `apps/api/src/operacao/painel/painel.controller.ts`, `painel.service.ts`, `painel.repository.ts` (guard, segundo fator,
  `rl:op`, o autor conferido na transação, `@Unscoped` "painel do operador"); `apps/api/src/governanca/governanca.repository.ts:258`
  (`suspender` com `onConflictDoNothing`) e `:271` (`retomar` com `returning`); `packages/core/src/auditoria/acoes.ts:963`
  (`funcao.suspensa`); `packages/core/src/auditoria/auditoria.repository.ts:58` (`listDaEscola`)
- Da 1.0: a cerca do `architecture.test.ts` ganha aqui o escritor, `SuspensaoPelaTurmmaRepository`. As rotas em todas são da 4.0

## Subtarefas

- [ ] 3.1 — Os contratos estritos em `packages/shared/src/operacao/funcoes.ts` (os da 4.0 também, já aqui) e no `contracts.test.ts`;
  nenhum leva `suspensa_por` da coordenação
- [ ] 3.2 — `SuspensaoPelaTurmmaRepository` e o módulo `apps/api/src/operacao/funcoes/`: o `GET` e os dois `POST` da escola, o mesmo
  `NAO_ENCONTRADO` para escola que não existe, chave fora do catálogo e retomar o que não está suspenso
- [ ] 3.3 — Suspender e retomar numa transação, com `on conflict do nothing` e `returning`, auditando só com a linha
- [ ] 3.4 — As ações `funcao.suspensa_pela_turmma` e `funcao.retomada_pela_turmma`; `autorParaAEscola`, e `listDaEscola` por ela
- [ ] 3.5 — `docs/lgpd.md` (a linha do operador na auditoria diz que o apelido não sai para a escola); `TODO.md`: o dossiê da F12 lê
  por `autorParaAEscola`
- [ ] 3.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/shared/src/operacao/funcoes.ts` | alterado |
| `packages/shared/src/operacao/funcoes.test.ts` | alterado |
| `packages/shared/src/index.ts` | alterado |
| `packages/core/src/auditoria/acoes.ts` | alterado |
| `packages/core/src/auditoria/acoes-por-alvo.ts` | alterado |
| `packages/core/src/auditoria/autor-para-a-escola.ts` | novo |
| `packages/core/src/auditoria/autor-para-a-escola.test.ts` | novo |
| `packages/core/src/auditoria/auditoria.repository.ts` | alterado |
| `packages/core/src/index.ts` | alterado |
| `apps/api/src/operacao/funcoes/funcoes.controller.ts` | novo |
| `apps/api/src/operacao/funcoes/funcoes.service.ts` | novo |
| `apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts` | novo |
| `apps/api/src/operacao/operacao.module.ts` | alterado |
| `apps/api/test/operacao-funcoes.int.test.ts` | novo |
| `apps/api/test/operacao-isolamento.int.test.ts` | alterado |
| `apps/api/test/contracts.test.ts` | alterado |
| `apps/api/test/architecture.test.ts` | alterado |
| `docs/lgpd.md` | alterado |
| `TODO.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| suspende a ferramenta em A | integração | `POST` de A recusa | B conclui | |
| a `pendente` de A, de antes | integração | falha sem modelo | chamadas = 0 | |
| `GET` da escola A | integração | três linhas, sem quem | três vigentes, mesma função | |
| o mesmo, com B suspensa | integração | nada de B | A sem nenhuma | |
| motivo fora da lista | integração | `ENTRADA_INVALIDA` | "incidente grave" | |
| corpo com autor ou campo a mais | integração | `ENTRADA_INVALIDA` | | |
| desafio sem segundo fator; sessões de escola | integração | rota inexistente | lista inclui as rotas novas | |
| acima do `rl:op` | integração | 429, nada suspenso | outro operador, mesmo IP, segue | |
| operador desativado durante a escrita | integração | 401, nada gravado | | |
| escola inexistente ou id não UUID, `GET` e `POST` | integração | `NAO_ENCONTRADO`, nunca 500 | corpo da escola sem suspensão | |
| chave fora do catálogo | integração | `NAO_ENCONTRADO` | corpo da chave válida | |
| retomar o não suspenso | integração | `NAO_ENCONTRADO` | coordenação vigente | |
| só a da coordenação; Operação retoma | integração | `NAO_ENCONTRADO` | | |
| as duas; coordenação retoma | integração | a da Turmma segue | | |
| as duas; Operação retoma | integração | a outra segue | | |
| só a da Turmma; coordenação retoma | integração | `NAO_ENCONTRADO` | | |
| suspender em A | integração | auditoria em A, com apelido | | |
| retomar duas vezes, em sequência | integração | a segunda não audita | | |
| `autorParaAEscola` | unidade | "Turmma", nunca o apelido | apelido sem "Turmma" | |
| coordenação lê a auditoria | integração | "Turmma" | apelido buscado no JSON | |
| contrato da Operação | `contracts.test.ts` | estrito, sem `suspensa_por` | | |
| escola sem ano em curso | integração | `GET` e `POST` funcionam | | |
| suspender × suspender, mesma escola | integração | uma linha, uma auditoria | a primeira segura | |
| retomar × retomar | integração | uma auditoria; outra `NAO_ENCONTRADO` | a primeira segura | |
| cerca: escritor e `@Unscoped` de `funcoes` | unidade | com justificativa | método a mais reprova | |
| log de suspender e retomar | integração | só ids, função, motivo | busca o apelido | |

## Como testar

- Suspender e retomar: `apps/api/src/governanca/governanca.int.test.ts › suspender grava a suspensão vigente com quem suspendeu…` e
  `› retomar fecha a vigente com quem retomou e audita…`; a API do painel sobe com `subirApiDoPainel`, o erro com `esperarErro`
  (`apps/api/test/painel.fixture.ts`).
- Segundo fator, 429 e E11: `apps/api/test/painel-escrita.int.test.ts › acima do rl:op do operador, 429 LIMITE_EXCEDIDO com
  Retry-After…` e `› pelo painel, com o desativar segurando a linha…` (`segurarODesativar`).
- `NAO_ENCONTRADO`: `painel-escrita.int.test.ts › escola e rede inexistentes, e id que não é UUID, são NAO_ENCONTRADO…`.
- Corrida: `WriteBlockTrigger` e `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`), como em `painel-escrita.int.test.ts ›
  POST /escolas: o mesmo, esperando nos índices do id e do slug`.
- Comando: `npx vitest run --project integracao apps/api/test/operacao-funcoes.int.test.ts`.
- Armadilha: no isolamento, todo id é da escola B, lido no contexto da A.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

As rotas em todas (4.0). A tela da aba Funções (12.0). O que a Governança mostra (5.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
