# Tarefa 2.0 — Contratos e matriz; o professor escreve à mão e edita até aplicar ou adaptar

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 1.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `llm-integrator`
**Porte:** grande

## Objetivo

O professor escreve à mão uma redação ou discursivas, ou as acrescenta a uma atividade gerada, e edita até aplicar ou adaptar;
a adaptação as copia sem o modelo. Todos os contratos da F6c ficam em `packages/shared`.

## Contexto necessário

- `techspec.md` §3 (conteúdo), §4 (todas as linhas: os contratos são todos daqui), §5.1, §7b(d) (a última frase), §11 (60.1)
- `prd.md` RF1, RF2, RF3a, RF4, RF7 (a rubrica fixa), §6
- `cenarios.md` §1 (RF1 a RF4, RF7 "o `PUT` é `CONFLITO`"), §2 (as duas rotas de escrita), §3 ("Edição × aplicar",
  "Edição × adaptação")
- `.claude/rules/10`, `70` (2a, 3), `30` (a adaptação chama modelo)
- Código: `apps/api/src/artefato/artefato.service.ts` (`lockArtefatoParaTrocar`, o modelo da trava e da recusa);
  `artefato.repository.ts:108-120` (`lockParaTrocar`); `adaptacao.command.ts` e
  `conferencia.ts` (`exigirAdaptacaoFiel`); `atividade-aplicada.repository.ts:273` (o `aplicar` e o vínculo);
  `packages/shared/src/permissao/matriz.ts:144-170`

## Subtarefas

- [ ] 2.1 — `packages/shared/src/assistente/conteudo.ts`: `discursivas`, `rubrica`, `questoes` com `min(0)`, total de 1 a 20,
  a `redacao` sozinha, `textoMotivador` só na redação, os limites da §3; a função
  que conta caracteres por pontos de código, que a API (5.0) e o web (12.0) usam
- [ ] 2.2 — Os contratos de todas as rotas da §4 (entrada e saída, inclusive `apresentado.discursivas`, `discursivasPendentes`
  e as `discursivas` de `meu-diagnostico`); os erros `TEXTO_ACIMA_DO_LIMITE`, `NIVEL_INVALIDO`, `DISCURSIVAS_PENDENTES` e
  `MODO_INVALIDO`, com a frase; as ações novas da matriz, uma por rota nova, e o `matriz.test.ts`
- [ ] 2.3 — `POST /v1/artefatos/a-mao` e `PUT /v1/artefatos/:id/discursivas`, com o artefato `for update`, o alcance da troca de
  habilidade, o total conferido também na rota, `CONFLITO` se aplicado ou adaptado; o artefato à mão sem `AgentSignature` na
  resposta (o que o web lê para não mostrar o selo)
- [ ] 2.4 — O `aplicar` e o `concluir` da adaptação travam o artefato `for update`; a adaptação copia as discursivas do artefato
  relido sob a trava, sem mandá-las ao modelo; a atividade à mão aplica sem entrega, a adaptada segue exigindo a aprovada
- [ ] 2.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/shared/src/assistente/conteudo.ts` | alterado |
| `packages/shared/src/assistente/discursiva.test.ts` | novo |
| `packages/shared/src/atividade/discursiva.ts` | novo |
| `packages/shared/src/atividade/correcao.ts` `packages/shared/src/atividade/prova.ts` `packages/shared/src/atividade/atividade-aplicada.ts` | alterado |
| `packages/shared/src/errors/error-code.ts` `packages/shared/src/errors/messages.ts` `packages/shared/src/index.ts` | alterado |
| `packages/shared/src/permissao/matriz.ts` `packages/shared/src/permissao/matriz.expectativa.ts` `packages/shared/src/permissao/matriz.test.ts` | alterado |
| `apps/api/src/artefato/artefato.controller.ts` `apps/api/src/artefato/artefato.service.ts` | alterado |
| `apps/api/src/artefato/artefato.repository.ts` `apps/api/src/artefato/adaptacao.command.ts` | alterado |
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts` | alterado |
| `apps/api/src/artefato/discursiva-a-mao.int.test.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| 3 objetivas e 2 discursivas; 21 no total; 0 e 0 | unidade | RF1 | `max(20)` só em `questoes` passa 21 | |
| limite 1.500, 1.501, 99; redação 5.000 e 5.001 | unidade | RF1, RF2 | os dois lados | |
| a função de contagem | unidade | um emoji conta 1; 1.500 emojis passam, 1.501 recusados; acento composto ("e" + acento) conta como a §3 decide, escrito no teste | contar `length` deixa vermelho | |
| redação com objetiva; redação com 2 itens | unidade | RF2 | | |
| rubrica 0 e 7 critérios; nível com 1 e 7; 5 × 6 de "0" a "200" | unidade | RF4 | | |
| rota: 15 objetivas e `PUT` de 6 discursivas | integração | a soma conferida na rota | 15 e 5 passam | |
| rota: redação num artefato com objetivas | integração | recusa | | |
| rota: `textoMotivador` numa discursiva comum | integração | recusa | | |
| `PUT` antes de aplicar; depois de aplicar; depois de adaptar | integração | RF3a, RF7 | nada muda nos dois `CONFLITO` | |
| `PUT` num plano de aula | integração | recusa | | |
| adaptada de uma mista | integração | discursivas iguais | o adaptador falso não recebe nenhum enunciado de discursiva | |
| gerada com a adaptada pendente, com discursiva acrescentada | integração | aplicar segue recusado | a à mão aplica sem entrega | |
| edição × aplicar, nas duas ordens | integração | a trava | `esperarNaTrava` no `for update` do artefato | |
| edição × adaptação, nas duas ordens | integração | copia as novas; ou `CONFLITO` | copiar do lido no `preparar` deixa vermelho | |
| isolamento das duas rotas, cada caso de `cenarios.md` §2 e o colega da mesma turma | integração | 404 igual, nada gravado | | |
| o sinal de escrito à mão na resposta | integração | o à mão marcado | o gerado com discursiva acrescentada, não | |
| log da escrita | integração | só ids, sem enunciado nem rubrica; ou nenhum log novo, dito no plano | | |
| matriz | unidade | as ações novas, `nunca` nos outros papéis | | |

## Como testar

- Modelo inteiro: `apps/api/test/troca-de-habilidade.int.test.ts` — `› o artefato já aplicado é CONFLITO…` (283), `› …versão
  adaptada… é CONFLITO` (293), `› P6a…` (444) e `› P6b…` (465) para as corridas, e os casos 225, 234, 246 para o isolamento.
- Adaptação: `apps/api/src/artefato/artefato.int.test.ts › a adaptação leva ao modelo só o que foi pedido…` (528).
- Montagem: `apps/api/test/atividade.fixture.ts` (`criarAtividade`, `criarVersaoAdaptada`, `aplicarAtividade`).
- Corrida: `apps/api/test/write-block-trigger.ts` (`esperarNaTrava`; o padrão não contém `for update`).
- Comando: `npx vitest run --project integracao apps/api/src/artefato/discursiva-a-mao.int.test.ts` e
  `npx vitest run packages/shared/src/assistente/discursiva.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

PDF (3.0); aplicar e a prova (4.0); as rotas de 5.0 a 9.0, que usam os contratos daqui; a tela (11.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
