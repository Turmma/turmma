# Tarefa 2.0 — O professor aplica no papel com 1 a 4 versões, e cada aluno ativo recebe a folha

**Funcionalidade:** prova-no-papel · **Depende de:** 1.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

Aplicar com `modo: 'papel_foto'` grava, numa transação, as versões, a distribuição equilibrada e uma folha com código
opaco por aluno ativo; o dia muda só sem tentativa. Os contratos de todas as rotas e a matriz saem daqui.

## Contexto necessário

- `techspec.md` §2, §3 (`codigo`), §4 (todas as rotas: os contratos são desta tarefa), §5.1, §6, §7c (ordem das travas)
- `prd.md` RF1; casos de borda "Feriado no dia"
- `cenarios.md` §1 RF1, c:72, c:73, c:83; §2; §4 "janela × leitura", "aplicar duas vezes"
- `apps/api/src/atividade/minha-atividade/ordem-da-prova.ts`: `sortearOrdem`, reaproveitado
- `apps/api/src/atividade/atividade-aplicada/`: o `aplicar` e o `PATCH /janela` de hoje

## Subtarefas

- [ ] 2.1 — `packages/shared`: `modo`, `versoes`, `ENVIOS_DA_TENTATIVA` com `papel`, os schemas `strict` da §4 (o refinamento de
  `anulada` só com `conferida`), `anuladas` opcional no lote gravado, `folha.ts` (marcas de 8 mm, QR de 25 mm, até 20
  linhas) e as ações `imprimir`, `ler_folha`, `lancar`, `desfazer`, `ver_folhas` na matriz
- [ ] 2.2 — Dependências, com versão fixa: `qrcode-generator` (api), `jsqr` 1.4.0 (web; dev na api), `pdf-parse` e `jpeg-js` (dev)
- [ ] 2.3 — `aplicar` no papel: as validações por campo; ordens, distribuição em rodízio e folhas na mesma transação; o
  código de 12 caracteres base32 de Crockford de `crypto.randomBytes`
- [ ] 2.4 — `PATCH /janela` só sem tentativa, sob a trava; tempo adicional e extensão recusados no papel
- [ ] 2.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/shared/src/atividade/prova-no-papel.ts`, `packages/shared/src/atividade/folha.ts`, `packages/shared/src/atividade/prova-no-papel.test.ts` | novos |
| `packages/shared/src/atividade/atividade-aplicada.ts`, `packages/shared/src/atividade/correcao.ts`, `packages/shared/src/index.ts` | alterados |
| `packages/shared/src/permissao/matriz.ts`, `packages/shared/src/permissao/matriz.expectativa.ts` | alterados |
| `apps/api/package.json`, `apps/web/package.json`, `package-lock.json` | alterados |
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts`, `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts`, `apps/api/src/atividade/atividade-aplicada/extensao.service.ts` | alterados |
| `apps/api/src/atividade/prova-no-papel/distribuicao.ts`, `apps/api/src/atividade/prova-no-papel/distribuicao.test.ts`, `apps/api/src/atividade/prova-no-papel/codigo-da-folha.ts` | novos |
| `apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts` | novo |
| `apps/api/test/atividade.fixture.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| sorteio em turmas de 7, 30 e 45, com 1 a 4 versões | unidade | maior − menor ≤ 1 | as 12 combinações, sementes variadas | |
| 4 versões e 30 alunos | unidade | 8, 8, 7, 7 | — | |
| código | unidade | 12 caracteres de Crockford | 1.000 sem repetir, sem `I`, `L`, `O`, `U` | |
| aplicar com 3 versões | integração | três versões, uma folha por aluno ativo | folhas = alunos ativos | |
| falha na última folha | integração | nada fica gravado | gatilho de teste que lança no último INSERT | |
| aluno com vínculo encerrado | integração | sem folha | ativo noutra turma da escola | |
| `400` por campo: `duracaoMin`; sem janela; `avaliativa = false`; `versoes` 0; `versoes` 5; online com `versoes`; `versoes > 1` sem embaralhar; artefato não objetivo | integração | um caso por campo | o resto do corpo válido; 4 versões passa | |
| versão única, sem embaralhar | integração | a ordem original | questões fora da ordem do id | |
| duas versões com embaralhar | integração | ordens diferentes | questão **e** alternativa | |
| duas aplicações, versão única, mesmo aluno | integração | códigos diferentes | o código determinístico daria o mesmo | |
| feriado: `PATCH /janela` sem tentativa | integração | muda | — | |
| `PATCH /janela` com tentativa do papel | integração | recusado | uma tentativa por SQL | |
| janela × leitura | integração | o `PATCH` depois: recusado | a leitura por SQL segura o `FOR SHARE`; `WriteBlockTrigger` | |
| aplicar duas vezes, em paralelo | integração | uma aplicação, um jogo de folhas | contar folhas, não só aplicações | |
| tempo adicional; extensão no papel | integração | recusados, um caso cada | na online passam | |
| schemas: `imagem` no PUT; `envio: 'papel'`; validação sem `anuladas`; `anulada` com `conferida: false` | unidade | `strict`, enum, opcional, refinamento | o corpo válido passa | |
| matriz: as cinco ações | unidade | professor `turma_vinculada`; aluno, coordenação e rede `nunca` | uma linha por ação | |
| `folha.ts` | unidade | 20 linhas cabem em A4 com margem | 21 não cabe | |
| isolamento: artefato ou turma da B | integração | `404`, nada gravado | ids da B no contexto da A | |
| vínculo na turma, noutra disciplina | integração | `404` | o vínculo confirmado existe | |
| coordenação e aluno no POST | integração | `403` | — | |

## Como testar

- Aplicar: `apps/api/src/atividade/prova-online.int.test.ts › a avaliativa nova sem janela é ENTRADA_INVALIDA…`, com
  `aplicarAtividade` e `janelaAberta` (`apps/api/test/atividade.fixture.ts`)
- Embaralhar: `apps/api/src/atividade/embaralhamento.int.test.ts › sorteio fixo, dois alunos…` (o sorteador injetável)
- Isolamento: `prova-online.int.test.ts › aluno de outra turma, de outra escola, inexistente…`
- Corridas: `WriteBlockTrigger` (`apps/api/test/write-block-trigger.ts`)
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts`

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 10: o padrão de `esperarNaTrava` não leva o
`for share` que o bloco tira.

## Fora do escopo desta tarefa

Rotas de `/papel/*` (3.0 em diante); a tela de aplicar (11.0). O contrato da §4 é daqui: quem muda um depois registra a
divergência.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
