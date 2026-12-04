# Tarefa 5.0 — `GET /v1/turmas/:id/alunos/:alunoId/ficha`: a ficha do aluno, por habilidade e com as entregas

**Funcionalidade:** atencao-na-turma · **Depende de:** 4.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

A professora lê a ficha de um aluno da turma: por habilidade, atividade a atividade; o que enviou; os motivos. As
contestações e os tetos são da 6.0.

## Contexto necessário

- `techspec.md` §4, §5, §7, §7b; `prd.md` RF2, RF5, §7
- `cenarios.md` §1 (RF2 e o que diz "na ficha"), §2, §3
- `.claude/rules/10`, `20`, `70`
- `apps/api/src/atividade/atencao/` (3.0, 4.0): os fatos e o service, reaproveitados

## Subtarefas

- [ ] 5.1 — No fato (c), o estado do lote, só para a `correcao` da entrega
- [ ] 5.2 — `ficha.service.ts`: `alcanceDe(papel, 'atencao_na_turma', 'ler_ficha')`; §5.5: com `confirmado` e usuário
  ativo, a ficha inteira; só com `encerrado`, ou desativado, `saiuDaTurma: true` e o resto vazio; sem `confirmado` nem
  `encerrado` nesta turma, `NAO_ENCONTRADO`. Entregas desde `desde` (§4). Os motivos pela mesma função de `/atencao`
- [ ] 5.3 — Rota com `IdPipe` nos dois ids e `no-store`; `contestacoes: []` até a 6.0
- [ ] 5.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atencao/atencao.repository.ts` | alterado |
| `apps/api/src/atividade/atencao/ficha.service.ts` | novo |
| `apps/api/src/atividade/atencao/atencao.controller.ts` | alterado |
| `apps/api/src/atividade/atencao/ficha.int.test.ts` | novo |
| `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` | alterado |
| `apps/api/src/atividade/atividade.module.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| atividade a atividade, em ordem de data | integração | título do original, data fora da segunda chamada | adaptada e segunda chamada em outras datas | |
| motivos da ficha e de `/atencao` | integração | iguais | | |
| entregas só desde `desde` | integração | a anterior não aparece | | |
| `enviou` na aberta já enviada; `aberta`; `nao_enviou` | integração | os três estados | | |
| correção `aprovada`, `esperando_voce`, nenhuma | integração | os três | | |
| encerrada com o aluno no tempo | integração | `enviou`, `enviadaEm: null` | correção ativa e suspensa (nenhuma) | |
| papel | integração | `enviou`, `enviadaEm: null` | o banco tem `enviada_em` | |
| limite base há 20 min, extensão vencida de 10 | integração | `enviadaEm` = base + 10 min | mata `limite_base_em` | |
| segunda chamada aberta, original encerrada | integração | entrega `nao_enviou`, não `aberta` | | |
| base vencido há 5 min, pulso parado há 10 min | integração | sem `enviou` | lacuna dentro da tentativa | |
| base vencido há 5 min, pulso parado há 2 min | integração | `enviou`, `enviadaEm` = base | | |
| sinal `travou` e saídas da aba, aluno acima da metade | integração | sem motivo | | |
| transferido | integração | `saiuDaTurma: true`, sem número | tem dado na turma | |
| desativado | integração | idem | | |
| vínculo `encerrado` e outro `pendente` | integração | idem | | |
| `pendente`, `contestado`, `recusado`; aluno de outra turma | integração | `NAO_ENCONTRADO` | | |
| recorrigido pendente | integração | o aprovado anterior; depois o novo, uma vez | | |
| RF5: Física não vê Matemática | integração | nem acerto nem `entregas[]` | um caso por fato; a das duas vê | |
| corrida (`cenarios.md` §3) | integração | `esperando_voce` e a atividade fora de `porHabilidade` | `lock table` no fato (c) | |
| §2: turma da escola B | integração | `NAO_ENCONTRADO` igual | | |
| §2: professora com vínculo encerrado, `pendente`, `contestado` | integração | idem | | |
| §2: escola sem ano em curso | integração | idem | | |
| §2: coordenação, aluno, rede | integração | idem | | |
| §2: `alunoId` de outra escola, de professor, inexistente; ids malformados | integração | idem | | |
| §2: a leitura do vínculo do aluno (§5.5) com os ids da escola B no contexto da A, e com o ano trocado | integração | nada | `segunda-chamada.int.test.ts:425`; no contexto da dona, acha | |
| `no-store` | integração | o cabeçalho | | |

## Como testar

- Montagem: `apps/api/test/atividade.fixture.ts`.
- Corrida: `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`); aprovação por SQL, sem tocar `tentativa_atividade`.
- `pulsoFresco` (`extensao.int.test.ts:110`) antes de cada leitura.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/atencao/`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

As contestações e os tetos (6.0); `/evolucao` (7.0); a tela (10.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 13:56:59 | 2026-12-04 13:58:39 | `test-engineer` | 1 | REPROVADO | a4a3d94794fdf6bcb |
| 2026-12-04 13:59:01 | 2026-12-04 13:59:19 | `test-engineer` | 2 | APROVADO | a9352f1ff8e90aa26 |
