# Tarefa 4.0 — A entrega na segunda chamada aberta pelo limite efetivo

**Funcionalidade:** atencao-na-turma · **Depende de:** 3.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

O aluno cujo limite efetivo venceu numa segunda chamada ainda aberta deixa de aparecer com "Não enviou", como a tela dele
("enviada") e o acompanhamento ("Tempo esgotado") já dizem.

## Contexto necessário

- `techspec.md` §5 passos 1 (fato (c)) e 3, §7b (suspensão), §7c, §12
- `prd.md` §7, borda 1
- `revisao-spec.md`, rodadas 5 a 8: por que a janela da rotina não serve (só grava ao encerrar a aplicação inteira)
- `cenarios.md` §1, as linhas RF1 da segunda chamada aberta
- `.claude/rules/80` (item 6), `10`
- `packages/shared/src/atividade/limite-da-tentativa.ts:65` (`limiteDaTentativa`: o ponto fixo; a queda só soma na parte
  entre o começo da tentativa e o limite)
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:40` (`limiteDaTentativaDoAluno`: o que ler e em
  que transação) e `minha-atividade.repository.ts:324` e `:339` (`extensoes`, `extensoesDas`: filtradas pela sessão do
  aluno; aqui vale de **cada** aluno)
- `packages/core/src/atividade/quedas-da-api.repository.ts` (`leituraDesde`)
- `apps/api/src/atividade/atividade-aplicada/extensao.service.ts:9-18` (o `tempo_esgotado` do acompanhamento)

## Subtarefas

- [ ] 4.1 — No `atencao.repository.ts`, as extensões das aplicações do fato (b), por aluno (as dele e as da turma), com o
  escopo; as quedas e o pulso por `QuedasDaApiRepository.leituraDesde`, na mesma transação, desde a tentativa mais antiga
  aberta
- [ ] 4.2 — No service, o limite de cada tentativa sem `enviada_em` em aplicação aberta por `limiteDaTentativa`, passado a
  `envioDaTentativa` (no lugar do `null` da 3.0)
- [ ] 4.3 — Medida (§7c, §12), com todas as consultas de `/atencao` já feitas: 45 alunos e 40 atividades de 20 questões
  na transação desfeita, `EXPLAIN` de cada consulta pelo `.toSQL()` do repository; o tempo vai na coluna "Caso" (comando,
  data). Acima de 500 ms, índice por `(escola_id, …)`
- [ ] 4.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atencao/atencao.repository.ts` | alterado |
| `apps/api/src/atividade/atencao/atencao.service.ts` | alterado |
| `apps/api/src/atividade/atencao/atencao.int.test.ts` | alterado |
| `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` | alterado |

## Testes que provam a regra

As linhas de `cenarios.md` §1 (RF1, segunda chamada aberta), na lista de `/atencao`. A ficha (`enviadaEm`) é da 5.0.

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| sem extensão, base vencido, pulso fresco | integração | sem `nao_enviou` | mata tirar o limite vencido | |
| base vencido há 20 min, extensão do aluno de 10 | integração | sem `nao_enviou` | o efetivo também venceu | |
| base vencido há 5 min, extensão do aluno de 10 | integração | segue `nao_enviou` | mata comparar com `limite_base_em` | |
| base vencido há 5 min, extensão da turma de 10 | integração | segue | mata ler só a do aluno | |
| base vencido há 5 min, a extensão de **outro** aluno de 10 | integração | não segura este | mata ler a extensão de todos | |
| sem extensão, `iniciada_em` há 20 min, base vencido há 5 min, indisponibilidade fechada de 10 min começando antes do limite | integração | segue | mata não ler as indisponibilidades | |
| sem extensão, `iniciada_em` há 20 min, base vencido há 5 min, pulso parado há 10 min (a lacuna começa dentro da tentativa e antes do limite) | integração | segue; o pulso volta no fim | mata `pulso: null` | |
| sem extensão, `iniciada_em` há 20 min, base vencido há 5 min, pulso parado há 2 min | integração | sai; o pulso volta no fim | mata dar a prova como no tempo com o pulso velho | |
| extensões da aplicação de outra escola e de outro ano | integração | nada, no método novo | escola ou ano trocados | |
| medida 45 × 40 | integração | plano por índice de escola | volume em toda tabela da junção | |

## Como testar

- `pulsoFresco` é local em `apps/api/src/atividade/extensao.int.test.ts:110`: copie e chame antes de cada leitura.
- A extensão pela rota de estender, como em `extensao.int.test.ts` (`estender`).
- Indisponibilidade e pulso são globais: semeie e desfaça no próprio teste, como `apps/api/src/atividade/pulso/pulso.int.test.ts`;
  os arquivos de integração rodam um de cada vez (`fileParallelism: false`).
- `iniciada_em` e `limite_base_em` levados para trás por SQL, depois de `responderProva(…, enviar = false)`; datas pelo banco.
- `EXPLAIN` e volume em transação desfeita: `apps/api/test/semana-itens.int.test.ts:418-474`.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/atencao/`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

A ficha (5.0) mostra o `enviadaEm` = limite efetivo, com estes mesmos fatos.

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
