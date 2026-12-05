# Tarefa 1.0 — O banco guarda a resposta e a correção da discursiva, e recusa o que a D55 proíbe

**Funcionalidade:** discursiva-e-redacao · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

A `0075` cria `resposta_discursiva` e `correcao_discursiva`, e o banco recusa correção sem pessoa da equipe, mudança na
aprovada, validação com discursiva pendente e duas pendentes da mesma resposta; expurgo e eliminação as apagam em cascata.

## Contexto necessário

- `techspec.md` §3, §7 (linhas "Campos novos" e "Retenção"), §7b(c), §7c ("Índices", "Migration e volta")
- `prd.md` §6, §8
- `cenarios.md` §1 (RF15: gatilho e FK composta; RF16: imutável), §3 ("Índice parcial"), §4 (terceira linha), §5 (quatro
  primeiras linhas)
- `revisao-spec.md`, rodada 5, recomendações 2 e 3
- `.claude/rules/10` (1, 2), `20` (1, 15, 16), `70` (2a), `80` (8, 9)
- Código: `packages/core/drizzle/0023_mvp_restricoes.sql` (o gatilho de autor `correcao_destaque_aberto_por_da_equipe`); a
  `0049` (preenchimento no `migrar`); `packages/core/src/db/schema/resposta-atividade.ts` (FK composta para a
  tentativa, `on delete cascade`); `packages/core/src/retencao/expurgo-da-escola.repository.ts:41`

## Subtarefas

- [ ] 1.1 — Schema das duas tabelas e das colunas `mostrar_rubrica`, `correcao_cega` e `semente_da_cega`; exportação no barril
- [ ] 1.2 — `0075`: tabelas, FK compostas, índices pela escola, o único parcial, o índice único novo em `validacao_do_lote`; o
  check de `correcao` com `total = 0` e a semente nos passos da §3 (`NOT VALID` e `VALIDATE`, com o comentário da trava)
- [ ] 1.3 — Os três gatilhos da §3. O de imutável recusa `update` e `delete` da aprovada e deixa passar o `delete` sem a
  tentativa (a cascata); o comentário diz isso
- [ ] 1.4 — `classificacao.ts`: as duas em `trabalho_do_aluno`, pelo `aluno_id`
- [ ] 1.5 — `mvp-tables.int.test.ts`: `devolutiva` só em `correcao_discursiva`, pelo nome; as tabelas novas nas listas
- [ ] 1.6 — `docs/lgpd.md` ("Resposta de avaliação" sem o "sem texto"; o texto; nível e devolutiva com autor e hora,
  `corrigida_por` sem FK); `docs/modelo-de-dados.md`; `TODO.md`: tolerância ou pouso antes da primeira escola real (§7c)
- [ ] 1.7 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/db/schema/discursiva.ts` | novo |
| `packages/core/src/db/schema/atividade-aplicada.ts` | alterado |
| `packages/core/src/index.ts` | alterado |
| `packages/core/drizzle/0075_discursiva_e_redacao.sql` | novo |
| `packages/core/drizzle/meta/` | novo e alterado |
| `packages/core/src/db/schema/discursiva.int.test.ts` | novo |
| `packages/core/src/db/migracao-f6c.int.test.ts` | novo |
| `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` | alterado |
| `packages/shared/src/privacidade/classificacao.ts` | alterado |
| `apps/worker/test/expurgo-da-escola.int.test.ts` | alterado |
| `apps/api/test/ciclo-de-vida.int.test.ts` | alterado |
| `docs/lgpd.md` `docs/modelo-de-dados.md` `TODO.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `corrigida_por` nulo; um aluno | integração | gatilho da equipe | o professor passa | |
| `update` e `delete` na aprovada, com a tentativa | integração | imutável | a pendente muda e sai | |
| validação com resposta não vazia sem correção | integração | gatilho da validação | só espaços e sem linha não pedem | |
| `validacao_id` de outra escola; de outra aplicação | integração | FK composta | a da mesma passa | |
| duas pendentes da mesma resposta | integração | 23505 | duas aprovadas de versões diferentes passam | |
| texto de 5.001 | integração | check do texto | 5.000 passa | |
| `numero` 0 e 21 | integração | check do número | 1 e 20 passam | |
| `correcao` com `total = 0` | integração | check novo | negativo recusado | |
| insert antigo em `atividade_aplicada`, sem semente | integração | herda o default | | |
| aplicação de antes da `0075` | integração | ganha semente, encerra, muda a janela | duas antigas, sementes diferentes | |
| `NOT VALID` validados no fim; nenhuma coluna sai | integração | só expande | | |
| expurgo com aprovada, substituída e pendente | integração | somem com a tentativa | o mesmo aluno noutro ano fica; a escola B fica | |
| eliminação com as três versões | integração | somem na transação | as do colega ficam | |
| índices das duas tabelas | integração | começam pela escola | | |
| `devolutiva` em outra tabela do MVP | integração | recusada | | |

## Como testar

- Restrições: `packages/core/src/db/schema/prova-no-papel.int.test.ts › cada check que a migration cria está no schema…` (153) e
  `› os onze checks… NOT VALID ficam validados…` (191); dado antigo: `correcao-e-atencao.int.test.ts › o lote que o código
  anterior grava…` (236).
- Migration sobre dado de antes: `packages/core/src/db/migracao-f4b.int.test.ts` (o `scratch` por `statement-breakpoint`, 184).
- Expurgo: `apps/worker/test/expurgo-da-escola.int.test.ts › o ano vencido apaga a contestação com a tentativa…` (738).
  Eliminação: `apps/api/test/ciclo-de-vida.int.test.ts › a correção do gabarito… eliminar o aluno…` (481).
- Comando: `npx vitest run --project integracao packages/core/src/db/schema/discursiva.int.test.ts packages/core/src/db/migracao-f6c.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

Contratos e rotas (2.0 em diante); arquivo do titular (10.0); runbook da volta (6.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
