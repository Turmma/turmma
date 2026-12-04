# Tarefa 2.0 — A entrega lida por uma função só: `envioDaTentativa` no `packages/core`

**Funcionalidade:** atencao-na-turma · **Depende de:** 1.0
**Subagentes obrigatórios:** `infra-guardian`, `conformidade-reviewer`
**Porte:** pequeno

## Objetivo

`envioDaTentativa` sai de `minha-atividade.service.ts` para o `packages/core`, sem mudar o que o aluno vê, para que a
atenção e a ficha (3.0, 4.0) digam "enviou" exatamente quando a tela do aluno diz "enviada".

## Contexto necessário

- `techspec.md` §5 passo 3 (a entrega) e §7b (a suspensão)
- `prd.md` §7, borda 1
- `revisao-spec.md`, rodadas 4 a 6: por que a entrega é esta função, e não `quemEnviou` nem a janela da rotina
- `.claude/rules/80` (item 6: o relógio da prova é o do servidor; a queda não conta como tempo do aluno)
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:40-68`: `limiteDaTentativaDoAluno`, `venceu`,
  `envioDaTentativa` e o docblock que diz os quatro casos
- `packages/shared/src/atividade/limite-da-tentativa.ts`: `limiteDaTentativa` (o limite efetivo, que fica onde está)

## Subtarefas

- [ ] 2.1 — `packages/core/src/atividade/envio-da-tentativa.ts`: `envioDaTentativa(tentativa, estado, limite)` e
  `venceu`, com o docblock, **sem mudar o corpo**. Os tipos que ela pede (`EnvioDaTentativa` do `shared`, o estado da
  aplicação) vêm do `shared`, não de `apps/api`. Exportar no `packages/core/src/index.ts`
- [ ] 2.2 — `minha-atividade.service.ts` importa do `core` e apaga a cópia
- [ ] 2.3 — Teste estrutural: nenhum arquivo de `apps/` define `function envioDaTentativa` (a regra é uma função só)
- [ ] 2.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/atividade/envio-da-tentativa.ts` | novo |
| `packages/core/src/atividade/envio-da-tentativa.test.ts` | novo |
| `packages/core/src/index.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` | alterado |
| `tools/guardas/envio-da-tentativa-unico.test.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| tentativa `envio = 'papel'` com `enviada_em` gravado | unidade | `{ enviadaEm: null, envio: 'papel' }` | a hora do banco existe e não sai | |
| com `enviada_em` e `envio` nulo | unidade | `envio: 'aluno'`, a hora do banco | mata tirar o `?? 'aluno'` | |
| sem `enviada_em`, aplicação encerrada | unidade | `envio: 'encerramento'`, `enviadaEm: null` | o limite também venceu, e o encerramento vem antes | |
| sem `enviada_em`, aberta, limite efetivo vencido | unidade | `enviadaEm` = o limite recebido, `envio: 'limite'` | o limite recebido é diferente do `limiteBaseEm` da tentativa | |
| aberta, `agora` igual ao limite | unidade | ainda não enviada | mata `>=` em `venceu` | |
| aberta, sem limite (`null`) | unidade | não enviada | | |
| a tela do aluno igual | integração | `prova-online-aluno.int.test.ts` e `extensao.int.test.ts` verdes sem mudança | | |
| guarda: um `function envioDaTentativa` em `apps/api/src/…` | unidade | a guarda acusa | fixture com a cópia | |
| guarda: a cópia como `const envioDaTentativa = (…) =>` | unidade | a guarda acusa (quem contorna é acusado) | | |
| guarda: `packages/core/src/atividade/envio-da-tentativa.ts` some | unidade | a guarda reprova (o alvo não existe) | | |

## Como testar

- Unidade: copie a tabela de casos de `packages/shared/src/atividade/limite-da-tentativa.test.ts`; as datas são
  `new Date(...)` fixas, sem relógio de parede.
- Guarda: copie a forma de `tools/guardas/executor-so-na-bancada.test.ts` (varre arquivos e tem fixture de violação em
  `tools/guardas/__fixtures__/`); a exclusão é por caminho a partir da raiz.
- Comandos: `npx vitest run --project unidade packages/core/src/atividade/envio-da-tentativa.test.ts`;
  `npx vitest run --project unidade tools/guardas/envio-da-tentativa-unico.test.ts`;
  `npx vitest run --project integracao apps/api/src/atividade/prova-online-aluno.int.test.ts apps/api/src/atividade/extensao.int.test.ts`.
- Armadilha: o estado da aplicação é uma união; decida por `switch` sem `default` se mexer na forma.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

Ler extensões, quedas e pulso de cada aluno (4.0). `limiteDaTentativa` não muda.

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
