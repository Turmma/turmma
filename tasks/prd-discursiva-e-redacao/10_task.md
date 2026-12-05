# Tarefa 10.0 — O texto do aluno só chega ao professor e ao titular

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 8.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `llm-integrator`
**Porte:** grande

## Objetivo

Nenhum código de IA alcança as tabelas da discursiva (guarda), e uma frase sentinela escrita pelo aluno não aparece em nenhuma
entrada de modelo, log, `apresentado` ou relatório; o Tutor não recebe a discursiva nem o lote de `total = 0`; a governança não o
conta como gerado por IA; e o arquivo do titular traz o texto e as correções aprovadas, sem o autor.

## Contexto necessário

- `techspec.md` §7 ("Arquivo do titular"), §7b (a) a (e)
- **A leitura das duas tabelas no arquivo e o caso de `arquivo-do-titular.int.test.ts` entram na 1.0** (`techspec.md` §7,
  "Arquivo do titular", divergência da 1.0 de 05/12): a 10.4 não as reescreve; confere que o arquivo segue certo com as versões
  gravadas pelas rotas da 9.0 e completa o que faltar
- `prd.md` RF10, §6 (as duas primeiras regras), §8, §9
- `cenarios.md` §1 (RF10 a linha do `turno.command`; RF17/D66; §7b(d) a parte da governança), §4 inteira, §5 (arquivo do titular)
- `revisao-spec.md`, rodada 5, a primeira recomendação (o nome da ação de auditoria passa; `from correcao_discursiva` falha); rodada
  2: o import pelo barril `@educa/core`; o arquivo do professor só com o ato
- `.claude/rules/20` (itens 9, 12, 19; D85), `30`, `70` (itens 2a, 4d, 5, 6)
- Código: `tools/guardas/envio-da-tentativa-unico.ts` (o modelo de guarda que lê a árvore e falha quando o alvo some);
  `apps/api/src/tutor/turno.command.ts` (`questaoSemGabarito`, `memoriaDoTrabalho:89`); `packages/shared/src/time/funcoes.ts:48`
  (`fazSozinha` da correção); `docs/aia/correcao-de-objetiva.md` (N5); `packages/core/src/titular/leitura-do-titular.ts:395`
  (`resposta_atividade`, o modelo da entrada)

## Subtarefas

- [ ] 10.1 — `tools/guardas/discursiva-fora-da-ia.ts`, que o teste dela roda sobre a árvore real, como `envio-da-tentativa-unico`: recebe a lista de arquivos e
  falha se um arquivo fora dos permitidos (§7b(a)) importa as tabelas ou `atividade/discursiva/`, também pelo barril, ou escreve
  `resposta_discursiva` ou `correcao_discursiva` em SQL; um caso por pasta proibida, e os processadores de IA de
  `apps/worker/src/processors/` listados pelo que importam de `packages/core/src/ia/`
- [ ] 10.2 — `turno.command`: o número de uma discursiva não vira questão do Tutor; a memória (D66) não traz o lote de `total = 0`
  nem o total 0; o mesmo no histórico do destaque que a API devolve
- [ ] 10.3 — Governança e dossiê: o lote de `total = 0` não conta como gerado por IA; o `fazSozinha` da correção e a AIA N5 dizem
  que, na discursiva, a função só conta e confere o vazio, sem julgar o conteúdo
- [ ] 10.4 — Arquivo do titular: as duas tabelas no do aluno e no da coordenação (toda versão aprovada, a substituída também; a
  pendente como "em validação pelo professor", sem conteúdo; sem `corrigida_por`); no do professor, só o ato
- [ ] 10.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `tools/guardas/discursiva-fora-da-ia.ts` | novo |
| `tools/guardas/discursiva-fora-da-ia.test.ts` | novo |
| `tools/guardas/__fixtures__/discursiva-fora-da-ia/` | novo |
| `apps/api/src/tutor/turno.command.ts` | alterado |
| `apps/api/src/tutor/tutor.int.test.ts` | alterado |
| `apps/api/src/governanca/governanca.int.test.ts` | alterado |
| `apps/api/src/governanca/governanca.repository.ts` | alterado |
| `packages/shared/src/time/funcoes.ts` | alterado |
| `packages/core/src/titular/leitura-do-titular.ts` | alterado |
| `apps/api/test/arquivo-do-titular.int.test.ts` | alterado |
| `apps/api/src/atividade/discursiva/sentinela.int.test.ts` | novo |
| `docs/aia/correcao-de-objetiva.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| guarda, cada pasta proibida: o import da tabela (direto e pelo barril), o de `atividade/discursiva/`, o SQL cru | unidade | falha | o permitido com os três passa | |
| guarda: `'correcao_discursiva.reaberta'` como texto | unidade | passa | `from correcao_discursiva` no mesmo arquivo falha | |
| guarda: o alvo some (tabela renomeada, pasta movida) | unidade | falha, não se cala | | |
| sentinela de ponta a ponta: encerrar, corrigir, aprovar, Tutor numa objetiva, Assistente, relatório da correção, Analista | integração | fora de `execucao_agente.entrada`, do log, do `apresentado` e do relatório | a sentinela está no banco antes | |
| `?questao=4` (discursiva) | integração | o Tutor não recebe questão | `?questao=1` (objetiva) recebe | |
| memória do aluno com a redação aprovada | integração | a entrada do turno sem esse lote nem total 0 | o lote da objetiva entra | |
| histórico do destaque com a redação aprovada | integração | sem o lote de `total = 0` | o lote da objetiva aparece | |
| governança com um lote de `total = 0` aprovado | integração | não conta como gerado por IA | o lote misto conta | |
| arquivo do aluno e da coordenação | integração | texto, aprovada, substituída; a pendente sem conteúdo; sem `corrigida_por` | as versões semeadas no banco (a 9.0 corre ao lado) | |
| arquivo do professor | integração | só o ato, sem aluno, nível nem devolutiva | | |

## Como testar

- Guarda: `tools/guardas/envio-da-tentativa-unico.test.ts › importar, chamar, reexportar… não é cópia` (46) e `› com a função no
  core…` (69), `› o arquivo da função apagado reprova, sem lançar` (74) e `› a tela do aluno apagada reprova…` (102); fixtures na forma mais provável do repositório (pergunta 3).
- Tutor: `apps/api/src/tutor/tutor.int.test.ts › o lote aprovado pela rota da professora entra na memória…` (684);
  `turno.command.test.ts` (`questaoSemGabarito`).
- Governança: `apps/api/src/governanca/governanca.int.test.ts › correcao-e-atencao 2.0: o lote substituído conta…` (162).
- Titular: `apps/api/test/arquivo-do-titular.int.test.ts › o aluno: cada tabela que ele tem aparece…` (518) e `› o ato do professor
  sobre outro aluno entra sem o dado do aluno…` (740).
- Sentinela: `SENTINELA-<uuid>` única por teste; o log capturado como em `apps/api/test/error.int.test.ts`.
- Comando: `npx vitest run tools/guardas/discursiva-fora-da-ia.test.ts` e `npx vitest run --project integracao
  apps/api/src/atividade/discursiva/sentinela.int.test.ts apps/api/test/arquivo-do-titular.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

O que a tela mostra do lote de `total = 0` (14.0, 15.0); "Como estou indo" na tela (15.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
