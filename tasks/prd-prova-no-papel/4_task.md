# Tarefa 4.0 — O PDF dos cadernos e das folhas, sem gabarito, com o QR opaco e o limite por instância, usuário e escola

**Funcionalidade:** prova-no-papel · **Depende de:** 3.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

`GET …/papel/cadernos.pdf` devolve, em ordem alfabética, o caderno de cada aluno na versão dele e a folha com o QR do
código, sem gabarito, explicação nem versão, cedendo o event loop e dentro dos três limites da §7c.

## Contexto necessário

- `techspec.md` §4 (`cadernos.pdf`), §5.3, §7c (quente, limite, métrica), §11 (00.4 e 80.3)
- `prd.md` RF2, RF3
- `cenarios.md` §1 RF2, RF3, c:84 e c:87 (PDF), c:88, c:90; §2; §4, as linhas do PDF
- `apps/api/src/artefato/pdf-do-artefato.ts`: `pdfkit`, rodapé de IA
- `packages/core/src/rate-limit/school-semaphore.ts`: token, validade e o seguro em memória
- `packages/shared/src/atividade/folha.ts` (2.0), a geometria do leitor também
- **Dependências do `apps/api`, que a 2.0 não instalou** (o knip, em `tools/guardas/knip.test.ts`, recusa dependência declarada sem uso, e nada na 2.0 as importa): `npm install -w apps/api --save-exact qrcode-generator@2.0.4`, e `npm install -w apps/api --save-exact --save-dev jsqr@1.4.0 pdf-parse@2.4.5`. Entram com o primeiro arquivo que as importa, e `apps/api/package.json` e `package-lock.json` entram nos "Arquivos previstos" desta tarefa

## Subtarefas

- [ ] 4.1 — `cadernos-em-pdf.ts`: recebe as questões sem `gabarito` nem `explicacao`; caderno e folha por aluno, com
  `setImmediate` entre eles, pela função de ceder injetada
- [ ] 4.2 — A rota: o alcance da 3.0; folhas ativas; `?alunoId=`; `attachment` e `no-store`
- [ ] 4.3 — Os limites, nesta ordem: instância (2, configurável), `rl:pdf:u:{usuarioId}` 1, `rl:pdf:e` 3 por escola;
  a recusa devolve as já tomadas, o mesmo `finally` solta as três; `429 PDF_OCUPADO` com o motivo
- [ ] 4.4 — Métricas `prova_papel.pdf.duracao`, `.pdf.atraso_event_loop`, `.pdf.recusa`; a medida de dois PDFs de 45 alunos
- [ ] 4.5 — O desvio da §11 (síncrono enquanto couber) em `docs/arquitetura.md`
- [ ] 4.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/package.json`, `package-lock.json` | alterados: `qrcode-generator` 2.0.4, e `jsqr` 1.4.0 e `pdf-parse` 2.4.5 como dev (vieram da 2.2, que não os instalou: ver "Contexto necessário") |
| `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.ts`, `apps/api/src/atividade/prova-no-papel/cadernos-em-pdf.test.ts` | novos |
| `apps/api/src/atividade/prova-no-papel/limite-do-pdf.ts`, `apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts` | novos |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts`, `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`, `apps/api/src/atividade/prova-no-papel/prova-no-papel.module.ts` | alterados |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts` | alterado |
| `docs/arquitetura.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| o texto do PDF (`pdf-parse`) sem a `explicacao`, "gabarito" nem "versão" | integração | nada disso chega ao papel | explicação de texto único; duas versões | |
| o gerador recebe questões sem `gabarito` | integração | o corte antes dele | gerador espionado | |
| ordem alfabética | integração | — | alunos semeados fora da ordem e do id | |
| `?alunoId=` | integração | só aquele aluno | três alunos | |
| `attachment` e `no-store` | integração | o download não fica em cache | — | |
| rodapé de IA | integração | o do artefato | — | |
| mesma versão | integração | mesma sequência de enunciados | — | |
| versões diferentes com embaralhar | integração | sequências diferentes | semente fixa | |
| o QR pelo `jsqr` sobre a matriz do `qrcode-generator` | integração | conteúdo = `codigo`, exato | — | |
| a função de ceder | unidade | n − 1 chamadas para n alunos | n = 3 e n = 1 | |
| dois do mesmo usuário, instância em 2 | integração | `429`, motivo usuário | gerador falso que espera uma promessa | |
| com o primeiro segurando, outra escola | integração | `200` | a vaga da instância voltou | |
| quatro professores da escola, instância em 10 | integração | três `200`, o quarto `429` escola | — | |
| três de escolas diferentes | integração | o terceiro `429` instância | — | |
| depois de um que terminou, e de um que falhou | integração | `200` nos dois casos | tetos em 1; o gerador falso lança | |
| a instância recusa | integração | `429`; aberta, o mesmo usuário `200` | — | |
| a escola recusa | integração | outra escola `200`; o quarto, quando um termina, `200` | instância em 4 | |
| a vaga vence e outra a ocupa | integração | o `finally` do primeiro não solta a do segundo | validade curta injetada | |
| virada do ano com a prova aberta | integração | `404` | a aplicação do ano anterior | |
| métricas | unidade | rótulo só `escola_id` | lido do registro de métricas | |
| log da recusa e da falha | integração | sem nome, matrícula, código nem `professorId` | o nome não cabe num UUID | |
| aplicação da B; os três vínculos; `alunoId` de outra turma; `alunoId` da B; sem ano em curso | integração | `404`, um caso cada | todo id da B no contexto da A | |
| coordenação | integração | `403` | — | |
| [C] dois PDFs de 45 alunos | medida | duração e atraso do event loop | acima de 2 s ou 100 ms: triagem (§7c) | |

## Como testar

- Texto do PDF: `apps/api/src/artefato/pdf-do-artefato.test.ts › a atividade de 20 questões sai bem abaixo de dois segundos…`
- Semáforo: `packages/core/src/rate-limit/school-semaphore.test.ts › devolver a vaga a libera…` e `› a vaga que ninguém
  devolve vence…`
- O teto da instância injetado pela configuração, não por `vi.mock` do semáforo
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/cadernos.int.test.ts`
- A medida vai na coluna "Caso", com a máquina e a data

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 1: a ordem dos três limites e cada devolução
na recusa são cláusulas, cada uma com bloco.

## Fora do escopo desta tarefa

As telas do PDF (12.0); só os convocados na segunda chamada (9.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
