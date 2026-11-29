# Tarefa 8.0 — O Tutor da turma trava só no dia e no horário da prova no papel

**Funcionalidade:** prova-no-papel · **Depende de:** 2.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`
**Porte:** pequeno
**Por que são quatro guardiões:** a lista é a do caminho, não escolha minha: todo arquivo de `apps/` pede os quatro (`OS_QUATRO`, em `tools/processo/guardioes-por-caminho.ts`), e o `portao-local.ts revisores` acrescentou `tenancy-guardian` e `privacy-guardian` ao que o documento trazia.

## Objetivo

Com a prova no papel aberta, o Tutor da turma pausa entre `abre_em` e `fecha_em`, e volta a responder depois do
`fecha_em`, mesmo com a prova ainda aberta e com tentativa lida (que não tem `limite_base_em`).

## Contexto necessário

- `techspec.md` §7c, linha "Tutor"
- `prd.md` §6 ("O dia e o horário da prova travam o Tutor da turma só durante a prova")
- `cenarios.md` §1, a linha "Tutor"
- `apps/api/src/tutor/tutor.repository.ts`: `#quemTrava`, que hoje usa `limiteDaTentativa` por aluno

## Subtarefas

- [x] 8.1 — `#quemTrava` com a prova no papel: a janela da aplicação, sem ler o limite da tentativa
- [x] 8.2 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/tutor/tutor.repository.ts` | alterado |
| `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| prova no papel aberta, dentro da janela | integração | `TUTOR_PAUSADO_EM_AVALIACAO` | — | `dentro da janela trava a turma da prova, e só ela: o aluno da outra turma da escola segue livre, e o da turma da prova é travado pela rota` |
| depois do `fecha_em`, aberta, com tentativa lida | integração | o Tutor responde | tentativa `papel` sem `limite_base_em`; `encerrada_em` nulo | `depois do \`fecha_em\` o Tutor responde, mesmo com a aplicação ainda aberta e a tentativa lida (sem \`limite_base_em\`); com o fim adiante, a mesma prova trava` |
| prova no papel de amanhã | integração | responde | — | `a prova no papel de amanhã não trava; aberta há um minuto, trava` |
| só a turma da prova trava | integração | o aluno de outra turma da escola segue livre | duas turmas | o mesmo caso da primeira linha (o aluno da outra turma: `titulosDaTrava` vazio e `202` pela rota) |
| a extensão que sobrou na aplicação do papel não estica a janela | integração | o Tutor responde depois do `fecha_em` | extensão da turma plantada por SQL, com a mesma extensão numa prova online da outra turma segurando o aluno dela | `a extensão de tempo não existe no papel: a que sobrou na aplicação não estica a janela, e a mesma extensão numa prova online da outra turma segura o aluno dela` |
| a prova vencida e ainda aberta não esconde a que está na janela | integração | trava pela segunda | duas provas no papel na turma, a de menor id já fechada | `duas provas no papel abertas na turma: a primeira por id já fechou e a aplicação segue aberta, a segunda está na janela, e o Tutor trava pela segunda` |
| a prova no papel vencida não esconde a online da turma | integração | trava pela online | papel de menor id, vencido e aberto, ao lado de uma online na janela | `a prova no papel já fechada, ainda aberta e de menor id não esconde a prova online da mesma turma que está na janela` |
| isolamento: a prova no papel da B não é alcançada no contexto da A | integração | `undefined` com a escola ou o ano trocados | escola e ano da B lidos no contexto da A, e o inverso | `a prova no papel da B, na janela, lida no contexto da A com a turma, o aluno e o ano da B, não é alcançada; a B, no contexto dela, a alcança` |

## Como testar

- Copie `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts › depois do fim efetivo, destrava, mesmo com a aplicação ainda
  aberta…` e `› dentro da janela trava a turma, e só ela…`, aplicando com `modo: 'papel_foto'` pela rota da 2.0
- A tentativa lida por SQL (`envio = 'papel'`, iniciada e enviada), como os checks da 1.0 exigem
- `npx vitest run --project integracao apps/api/src/tutor/tutor-trava-da-prova.int.test.ts`

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 4: sem a tentativa lida, o caso depois do
`fecha_em` passa pelo motivo errado.

Respostas (plano):

1. Três cláusulas e um campo: o `modo` no `select` da consulta, o `if (candidata.modo === 'papel_foto')`, o `if (agora < fechaEm)` e o `continue`; cada uma tem o bloco em "Mutações".
2. Não há texto novo na tela.
3. O caso do papel usa duas turmas (aluno da 2ºC livre) e, no da extensão, a mesma extensão numa prova online da 2ºC, que segura o aluno dela: sem o controle, o caso passaria também com o papel lendo a extensão. O caso `dentro da janela trava a turma da prova…` **não distingue o ramo novo**: o caminho online também travaria a turma na janela. Ele vale como caminho feliz e como prova da rota (`409` e `202`); quem distingue o ramo são o da extensão, o do `fecha_em` e os das duas provas.
4. O caminho até a linha: a tentativa lida e o `fecha_em` passado vêm do SQL e da rota da 2.0, e o caso confere que a aplicação segue `aberta` antes de afirmar que o Tutor destrava (não é o `encerrada_em`). Antes desta tarefa o `limiteDaTentativa` já devolvia `null` sem `limite_base_em`; o que a ramificação muda é não ler a extensão da turma, as quedas e a lacuna do pulso (duas consultas a menos por turno, no caminho quente) e ignorar uma extensão que sobre na aplicação.
5. As asserções olham o que o aluno obtém: o título da trava, o `409 TUTOR_PAUSADO_EM_AVALIACAO` e o `202` pela rota.
6. Não há guarda nova.
7. O comentário do repository diz o que o código faz (a janela, sem tentativa, extensão nem queda); não há texto novo em `docs/`.
8. Nenhuma divergência.
9. Reaproveita `consultaDasAvaliativasAbertas`, `criarAtividade`, `rotasDaAtividade` e o `semear`/`estendeu` do arquivo.
10. Não há operação concorrente nova: a conferência só lê.
11. Todo id que a consulta recebe vem do contexto; o isolamento do arquivo (`o escopo (regra 10)`) segue como está, porque a tarefa não mexe em cláusula de escopo. Cada linha da tabela tem o caso na coluna "Caso".
12. `conformidade-reviewer`: o Tutor continua travado na prova e supervisionado, e a janela do papel não guarda limite, extensão nem tempo do aluno (D66, regra 70 item 4d). `infra-guardian`: o caminho quente do Tutor perde duas leituras no papel e mantém a medida `tutor.trava.duracao`. O `achados/indice.md` não tem linha sobre o Tutor.

## Fora do escopo desta tarefa

Qualquer mudança na prova online: os casos de hoje do arquivo seguem verdes.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| nenhuma | — | — |

## Mutações

```mutacao
arquivo: apps/api/src/tutor/tutor.repository.ts
teste: apps/api/src/tutor/tutor-trava-da-prova.int.test.ts › a extensão de tempo não existe no papel
falha: titulosDaTrava(a, doPapel)).toBeUndefined()
-        modo: atividadeAplicada.modo,
         fechaEm: atividadeAplicada.fechaEm,
```

```mutacao
arquivo: apps/api/src/tutor/tutor.repository.ts
teste: apps/api/src/tutor/tutor-trava-da-prova.int.test.ts › a extensão de tempo não existe no papel
falha: titulosDaTrava(a, doPapel)).toBeUndefined()
-      if (candidata.modo === 'papel_foto') {
+      if (candidata.modo === 'papel_inexistente') {
```

```mutacao
arquivo: apps/api/src/tutor/tutor.repository.ts
teste: apps/api/src/tutor/tutor-trava-da-prova.int.test.ts › depois do `fecha_em` o Tutor responde
falha: titulosDaTrava(a, aluno)).toBeUndefined()
-        if (candidata.agora.getTime() < candidata.fechaEm.getTime()) return { titulo: candidata.titulo }
+        if (candidata.agora.getTime() < candidata.fechaEm.getTime() + 24 * 60 * 60_000) return { titulo: candidata.titulo }
```

```mutacao
arquivo: apps/api/src/tutor/tutor.repository.ts
teste: apps/api/src/tutor/tutor-trava-da-prova.int.test.ts › duas provas no papel abertas na turma
falha: toBe(tituloDe.get(segunda))
         if (candidata.agora.getTime() < candidata.fechaEm.getTime()) return { titulo: candidata.titulo }
-        continue
+        return undefined
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (1ª) | A pausa vale também para o aluno da turma que ficou sem folha e espera a segunda chamada; deixar o comportamento registrado na 9.0 | Tarefa 9.0 (segunda chamada no papel): é ela que trata do convocado. Dizer no contexto de `9_task.md` que o Tutor da turma já está pausado na janela, para ninguém ler como falha |
| privacy-guardian (1ª), revisor-geral (1ª) | Trocar o `encerrarNoPapel` do teste (marca `educa.encerra_papel` por SQL) pela rotina de encerrar quando ela existir, para não haver dois jeitos de encerrar a prova no papel | Tarefa 7.0 (7.1, "O encerrar do papel, com o `set_config` e a ordem de travas"). Os revisores escreveram "6.0", mas a 6.0 é o lançar à mão; o comentário do teste (`a rotina de encerrar é da 6.0`) cita a mesma tarefa, e quem tocar nele na 7.0 corrige o número |
| infra-guardian (1ª) | Registrar que a prova no papel vencida e ainda aberta volta na consulta a cada turno até a rotina encerrá-la, e que a demora para encerrar não pesa no Tutor | Tarefa 7.0 (a rotina que encerra), no `runbook` se ela mexer em alerta de vencida |
| infra-guardian (1ª) | O cenário de carga do Tutor não tem turma com prova no papel aberta; incluir se a 6.0 ou a 9.0 mexerem nesta consulta | Tarefa 9.0, a única das duas que pode mexer na consulta (a 6.0 não toca o Tutor); a mudança desta tarefa só tira leituras |
| revisor-geral (1ª) | Conferir que o plano do `EXPLAIN` continua no índice `(escola_id, turma_id, id)` com o `modo` no `select` | Recusada: o caso `a consulta principal de cada turno (as provas abertas da turma) desce pela turma, no índice da atividade aplicada…` (`describe('a latência (regra 80, item 10)'`) já lê o `.toSQL()` desta consulta, e o `test-engineer` rodou os 28 casos do arquivo, verdes |
| test-engineer (2ª) | Um bloco a mais em "Mutações", com a mesma troca do `continue` e `teste:` no caso misto (papel vencido + online na janela) | Recusada: o `continue` já tem o bloco do caso das duas provas no papel, e o próprio revisor conferiu que a troca deixa o caso misto vermelho; o portão não ganha cláusula nova a provar |
| test-engineer (2ª) | Mensagem própria no `expect(papel < online)` (`'o papel precisa vir antes por id'`) | Recusada: o caso já falha antes de afirmar, com o comentário da linha anterior dizendo por quê, e o revisor registra que não é risco |
| revisor-geral (2ª) | `expect(papel < online)` depende de o `uuidv7()` seguir a ordem de criação; se inverter, o teste falha com clareza | Sem ação: a regra 40 já registra o limite do v7, e o caso nunca passa em falso |
| revisor-geral (2ª) | O comentário de `#quemTrava` cita os checks `atividade_aplicada_papel_avaliativa_com_janela` e `atividade_aplicada_janela_inteira`; renomear um exige atualizar o comentário | Sem ação: a migration que renomear um check já é revisada com o `grep` do nome; o `revisor-geral` confirmou que os dois existem nas migrations 0068 e 0070 |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 08:58:16 | 2026-11-29 08:58:40 | `tenancy-guardian` | 1 | APROVADO | a01194e79d92a2332 |
| 2026-11-29 08:58:14 | 2026-11-29 08:58:40 | `conformidade-reviewer` | 1 | APROVADO | a81d0a49dcad355af |
| 2026-11-29 08:58:17 | 2026-11-29 08:58:41 | `privacy-guardian` | 1 | APROVADO | ae487d8703824602c |
| 2026-11-29 08:58:19 | 2026-11-29 08:58:43 | `revisor-geral` | 1 | APROVADO | abc50109684bc741e |
| 2026-11-29 08:58:15 | 2026-11-29 08:58:52 | `infra-guardian` | 1 | APROVADO | aa6364447c35bf4f3 |
| 2026-11-29 08:58:18 | 2026-11-29 08:59:28 | `test-engineer` | 1 | APROVADO | aab9f0add16d101fe |
| 2026-11-29 09:16:05 | 2026-11-29 09:16:42 | `revisor-geral` | 2 | APROVADO | a27699e7b8b07e8d0 |
| 2026-11-29 09:15:56 | 2026-11-29 09:16:59 | `test-engineer` | 2 | APROVADO | aec6a208c12c16315 |
