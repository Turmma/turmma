# Correção — a vitrine não abre o lote aprovado: o `apresentado` semeado é inválido e o `GET …/correcao` responde 500

**Origem:** TODO.md, "Da correcao-e-atencao, tarefa 3.0, fora dela" (frontend-reviewer, rodada 1, 01/12): foto da tela Aprovar com a API em 500.
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `infra-guardian`
<!-- Os três primeiros vieram no PEDIDO do Orquestrador; test-engineer é obrigatório em toda correção. Os três últimos acrescentados pelo caminho que `portao-local.ts revisores` pede
     (a semente de e2e e de `tools/vitrine` escreve em tabela de domínio). -->

## Sintoma

Na escola cheia da vitrine, abrir a correção de um lote **aprovado** (`GET /v1/atividades-aplicadas/:id/correcao`) responde 500: `ZodError` em `validacaoParaATela`
(`apps/api/src/atividade/correcao/correcao.service.ts`), que lê `validacao_do_lote.apresentado` com `loteApresentadoSchema.parse`. A foto da tela Aprovar, tirada
com a API nesse estado, mostrou "Carregando a correção…" em vez do erro com o que fazer.

## Fora desta correção

nada

## Causa

1. **A semente.** `e2e/support/governanca.ts › loteAprovado` (que monta a escola cheia da vitrine) grava `apresentado = { resumo: { alunos: 1, enviadas: 1 }, destaques: [] }`,
   um resumo de antes de o contrato ganhar `alunosDaTurma`, `corrigidos`, `questoes`, `mediaDeAcertos`, `distribuicao`, `porHabilidade` e `porQuestao`. O banco não confere o JSON do
   `apresentado` (só a leitura, pelo schema estrito), então a linha entrou e só a leitura quebra. É a semente, não o produto: o único caminho que grava `apresentado` em produção é
   `aprovarLote`, que passa o objeto por `loteApresentadoSchema.parse` **antes** de gravar.
2. **Dado real não é alcançado.** Os campos que a F6 e a F6d acrescentaram ao `apresentado` (`saidaDaAbaMostrada`, `origemDasRespostas`, `recorrecao`, `anuladas`, `quaseTodosAcertaram`) são todos
   opcionais no contrato, e a 3.0 não tornou nenhum obrigatório: o lote aprovado antes continua lendo. Nenhum lote gravado pelo produto dá esse 500.
3. **A tela.** O `Aprovar` já mostra `ErrorState` com a mensagem e "Tentar de novo" quando a leitura falha (`Aprovar.tsx`, `dados === undefined`); o que a foto pegou foi o intervalo da nova
   tentativa automática do `shouldRetry`, que repete `ERRO_INTERNO` uma vez, um segundo depois (`query-client.ts`), e só então mostra o erro. O teste existente do estado de erro usa 429, que não repete;
   o de 500 não tinha prova. Sem mudança de código na tela.

A cópia da mesma semente em `apps/api/test/escola-tutor.fixture.ts` (`RESUMO_SINTETICO`) é de fixture de teste de integração, que ninguém abre pela tela: fica como está, e vai para o TODO.

## Teste que reproduz

- `tools/vitrine/escola.int.test.ts › o lote aprovado da escola cheia tem o apresentado que o contrato lê` — lê `validacao_do_lote.apresentado` da escola montada e passa por `loteApresentadoSchema`.
- `apps/web/src/areas/professor/atividades/Aprovar.test.tsx › Revisar a correção: os estados › erro 500: depois da nova tentativa automática, a mensagem e "Tentar de novo", e não fica em "Carregando…"` — prova a tela, com relógio falso: uma leitura, o "Carregando…" até `RETRY_DELAY_MS`, a segunda leitura e só então o alerta (verde antes e depois: é a prova que faltava, não um vermelho).

## Correção

`e2e/support/governanca.ts`: o `apresentado` do lote aprovado passa a ser montado por `apresentadoDoLote(porHabilidade)`, com o resumo completo da lista de quatro questões (duas por habilidade) e um
corrigido, só número e código, sem nome de aluno. O `destaques` continua vazio. O retorno é tipado por `LoteApresentado` (import só de tipo: a semente roda no `node` da vitrine, que não carrega o `packages/shared` como valor,
por causa dos imports `.js`); o `parse` do contrato é do teste da vitrine.

**O que o resumo semeado não é.** Ele passa pelo contrato, mas não é o que a tela calcula ao vivo: `GET …/correcao` monta o resumo das respostas da tentativa, e a semente grava a `tentativa_atividade` sem respostas, então a aba
Resumo mostra, na vitrine, "3 de 4 questões" e a tabela "Por questão" mostra 0 acertos e 1 em branco em cada questão. Em produção os dois saem da mesma função e não divergem. Fica no TODO.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

Nenhuma linha de produção com condição: o diff é semente de e2e, teste de integração e teste de tela. Um bloco prova que o teste da vitrine depende do resumo completo:

```mutacao
arquivo: e2e/support/governanca.ts
teste: tools/vitrine/escola.int.test.ts › o lote aprovado da escola cheia tem o apresentado que o contrato lê: a tela Aprovar não responde 500 na vitrine
       alunosDaTurma: 1,
-      corrigidos: 1,
       questoes: 4,
```

Segundo bloco: o teste da tela depende de o `shouldRetry` repetir o `ERRO_INTERNO` (sem a repetição o alerta aparece antes do prazo e o teste cai na linha de "ainda sem erro").

```mutacao
arquivo: apps/web/src/api/query-client.ts
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › erro 500: depois da nova tentativa automática, a mensagem e "Tentar de novo", e não fica em "Carregando…"
falha: expect(screen.queryByRole('alert')).toBeNull()
-  return erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO || erro.codigo === ErrorCode.TEMPO_ESGOTADO || erro.codigo === ErrorCode.ERRO_INTERNO
+  return erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO || erro.codigo === ErrorCode.TEMPO_ESGOTADO
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (1ª), revisor-geral (1ª), frontend-reviewer (1ª), test-engineer (1ª), privacy-guardian (1ª) | **Resumo incoerente na vitrine:** a aba Resumo mostra "3 de 4 questões" e "3 acertos: 1 aluno", e a tabela "Por questão" mostra "0 de 1", "em branco 1" nas quatro questões, porque `GET …/correcao` monta o resumo ao vivo das respostas e a semente grava a `tentativa_atividade` sem respostas. | `TODO.md`, com dono Arquiteto, antes da validação da F6d (a foto da validação mostra isso). Não é barata: semear respostas muda o dado que outros specs de e2e leem da escola cheia (`areas`, `painel-da-coordenacao` e os que usam `governanca.ts`) e pede conferir cada um. Não é bloqueante nem produto: no caminho de produção o `apresentado` e a tela saem da mesma função. |
| conformidade-reviewer (1ª), infra-guardian (1ª) | `RESUMO_SINTETICO` de `apps/api/test/escola-tutor.fixture.ts` com o mesmo `apresentado` inválido | Já está no `TODO.md` (entrada da correção, com dono). |
| frontend-reviewer (1ª) | Bloco de mutação só prova o resumo completo através do schema | O revisor o aceita ("aceitável, já que não há linha de produção com condição"): nada a aplicar. |
| infra-guardian (1ª) | `parse` do `loteApresentadoSchema` na semente, antes do `insert` | Não coube: o `governanca.ts` roda no `node` da vitrine, que não carrega `packages/shared` como valor (`ERR_MODULE_NOT_FOUND` nos imports `.js`). Coube o tipo `LoteApresentado`; o `parse` fica no teste da vitrine, que roda no vitest. |
| revisor-geral (2ª) | O `afterEach` do arquivo poderia chamar `vi.useRealTimers()` para todos os testes, em vez de um `try/finally` em cada teste com relógio falso (há outro na linha 486). "É só organização." | Revisor aprovou: a recomendação não entra em ordem de rodada que ele não reprovou. `TODO.md`, linha própria (dono: quem tocar `Aprovar.test.tsx`). |
| revisor-geral (3ª), test-engineer (3ª) | O teste do 500 ainda usa `shouldAdvanceTime: true`, então a folga continua vindo do tempo real, só que de 500 ms em vez de 100 ms. Se voltar a falhar de vez em quando: ligar o relógio falso sem `shouldAdvanceTime` só nesse trecho e avançar também no `findByText` e no `waitFor`, ou injetar o `retryDelay`. | `TODO.md`, junto da linha do `afterEach(() => vi.useRealTimers())` em `Aprovar.test.tsx` (dono: quem tocar o arquivo). Os dois revisores aprovam a folga de meio prazo. |
| revisor-geral (3ª), test-engineer (3ª) | O comentário de `Aprovar.test.tsx:168` é longo; bastaria dizer que a metade do prazo ainda está antes da nova tentativa. | Recusada: é só redação de comentário, e mexer em `Aprovar.test.tsx` agora caduca de novo os dois revisores de teste. |
| revisor-geral (3ª) | A troca do `try/finally` por `afterEach(() => vi.useRealTimers())` | Já está no `TODO.md` com dono (a linha do revisor-geral, 2ª). |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-01 22:55:38 | 2026-12-01 22:55:51 | `tenancy-guardian` | 1 | APROVADO | acbbd6593702bee99 |
| 2026-12-01 22:55:20 | 2026-12-01 22:55:53 | `privacy-guardian` | 1 | APROVADO | a314b9a303a89bd70 |
| 2026-12-01 22:55:42 | 2026-12-01 22:55:59 | `infra-guardian` | 1 | APROVADO | a2aac68d36a611441 |
| 2026-12-01 22:55:35 | 2026-12-01 22:56:20 | `revisor-geral` | 1 | APROVADO | a4327228eb810a664 |
| 2026-12-01 22:55:27 | 2026-12-01 22:56:21 | `frontend-reviewer` | 1 | APROVADO | a6aba20058ceb7de3 |
| 2026-12-01 22:55:23 | 2026-12-01 22:56:22 | `conformidade-reviewer` | 1 | APROVADO | a617fc50ba7ef9d7f |
| 2026-12-01 22:55:31 | 2026-12-01 22:57:05 | `test-engineer` | 1 | APROVADO | ad21fd42219aa7485 |
| 2026-12-01 23:09:30 | 2026-12-01 23:09:53 | `revisor-geral` | 2 | APROVADO | ab09c5cdec3a55acd |
| 2026-12-01 23:09:26 | 2026-12-01 23:10:24 | `test-engineer` | 2 | REPROVADO | a01a4be121f50a470 |
| 2026-12-01 23:19:52 | 2026-12-01 23:20:10 | `revisor-geral` | 3 | APROVADO | a50ea4d4d5a52c725 |
| 2026-12-01 23:19:48 | 2026-12-01 23:20:18 | `test-engineer` | 3 | APROVADO | abb8eafda39effd69 |
