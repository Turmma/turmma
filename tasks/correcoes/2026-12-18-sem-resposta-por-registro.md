# Correção — a supervisão do Tutor decide "sem resposta" por lista de inclusão, e todo código de erro novo nasce escondido dela

**Origem:** retrospectiva da F11 (agentes), P1 (`TODO.md`, "Da retrospectiva da F11"; `tasks/prd-agentes/retro.md`, causa 2)
**Subagentes obrigatórios:** `conformidade-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`

## Sintoma

`SEM_RESPOSTA_DO_TUTOR` (`packages/shared/src/tutor/passageiros.ts`) é a lista dos códigos que contam como pergunta que o
Tutor não respondeu (`semRespostaHoje`, `ultimasTrocas`; regra 70, item 4; D8, D47). Código de erro novo fica fora dela sem
ninguém decidir: a pergunta cortada some do que o professor vê, e o caso "nenhum outro código de erro conta"
(`apps/api/src/tutor/sem-resposta.int.test.ts`) aprova isso, porque calcula "os outros" a partir da própria lista. Foi o furo
da 8.0 da agentes.

## Fora desta correção

nada

## Causa

A F11 (agentes, 8.0) criou `LIMITE_DA_EXECUCAO` e a supervisão filtrava por uma lista do que conta (`PASSAGEIROS`, copiada para
`SEM_RESPOSTA_DO_TUTOR`): quem cria código não é obrigado a passar por ela. Os outros registros por código
(`MENSAGENS_DE_ERRO`, `HTTP_STATUS_BY_CODE`) já são `Record<ErrorCode, …>` e cobram a decisão na compilação; este não era.

**Mesmo padrão** (lista de inclusão por código). Esta é a única consulta que filtra `execucao_agente.erro` por lista
(`grep -rn "execucaoAgente.erro" apps/*/src packages/*/src`: ela e a leitura da execução, que só devolve o código). Os
demais conjuntos por `ErrorCode` escolhem texto, reação de tela ou rótulo de métrica (`PASSAGEIROS`, os `Partial<Record<ErrorCode, …>>`
da web e do `ops`, `CODIGOS_QUE_PASSAM_SOZINHOS`, `MATERIAL_FORA_DE_USO`, `CODIGOS_QUE_MUDAM_*`, `RESULTADO_DO_ERRO`): código novo cai no
caso genérico, e nada some do que o professor vê. Ficam como estão. O caso de unidade prende que todo passageiro conta.

## Teste que reproduz

**Antes da correção**, com um código temporário `CODIGO_DE_PROVA` no `ErrorCode` (mais a mensagem e o status, que os `Record`
existentes exigiram): `npm run typecheck` saiu 0 e `passageiros.test.ts` passou 7 de 7. Ninguém cobrava a decisão. O código
temporário foi retirado.

`packages/shared/src/tutor/passageiros.test.ts` › "SEM_RESPOSTA_POR_CODIGO: a decisão, código a código…": os 3 casos vermelhos
antes (o registro não existia), 10 de 10 depois.

## Correção

- `SEM_RESPOSTA_POR_CODIGO: Readonly<Record<ErrorCode, 'sem_resposta' | 'nao_conta'>>` em `passageiros.ts`: código novo não
  compila sem decisão. `SEM_RESPOSTA_DO_TUTOR` passa a ser derivado dele, e a consulta não muda.
- A classificação dos 53 códigos de hoje repete o comportamento anterior: `sem_resposta` são os 9 de `PASSAGEIROS` e o
  `LIMITE_DA_EXECUCAO`. Nada muda no que o professor vê.
- `sem-resposta.int.test.ts`: o caso "nenhum outro código de erro conta" calculava "os outros" pela própria lista. Saiu, e
  entraram dois: cada código do catálogo gravado sozinho soma só se o registro o marca `sem_resposta`; os `nao_conta` juntos
  não contam e não fazem o aluno aparecer.
- Comentários, `docs/mvp-contratos.md`, `docs/aia/tutor.md`, a Tech Spec da reengenharia-continuacao e o `TODO.md`.

## Mutações

--faltando: 0 linhas (5 blocos, 0 motivos)

Código sem decisão no registro (o que um código novo seria):

```mutacao
arquivo: packages/shared/src/tutor/passageiros.ts
teste: packages/shared/src/tutor/passageiros.test.ts › todo código do catálogo tem uma decisão
falha: toEqual(Object.values(ErrorCode).sort())
-  NAO_ENCONTRADO: 'nao_conta',
```

Decisão trocada:

```mutacao
arquivo: packages/shared/src/tutor/passageiros.ts
teste: packages/shared/src/tutor/passageiros.test.ts › contam como sem resposta só os passageiros
falha: expect(contam.map(([codigo]) => codigo).sort()).toEqual(
-  NAO_ENCONTRADO: 'nao_conta',
+  NAO_ENCONTRADO: 'sem_resposta',
```

A lista derivada não segue o registro:

```mutacao
arquivo: packages/shared/src/tutor/passageiros.ts
teste: packages/shared/src/tutor/passageiros.test.ts › a lista que a consulta usa sai do registro
falha: === 'sem_resposta').sort())
-export const SEM_RESPOSTA_DO_TUTOR: readonly ErrorCode[] = Object.values(ErrorCode).filter((codigo) => SEM_RESPOSTA_POR_CODIGO[codigo] === 'sem_resposta')
+export const SEM_RESPOSTA_DO_TUTOR: readonly ErrorCode[] = Object.values(ErrorCode).filter((codigo) => SEM_RESPOSTA_POR_CODIGO[codigo] !== 'sem_resposta')
```

A consulta deixa um código `sem_resposta` de fora:

```mutacao
arquivo: apps/api/src/tutor/supervisao.repository.ts
teste: apps/api/src/tutor/sem-resposta.int.test.ts › cada código do catálogo, gravado sozinho
falha: toEqual(Object.values(ErrorCode).filter
-      .where(and(eq(execucaoAgente.escolaId, mensagemTutor.escolaId), eq(execucaoAgente.id, mensagemTutor.execucaoId), eq(execucaoAgente.estado, 'falhou'), inArray(execucaoAgente.erro, [...SEM_RESPOSTA_DO_TUTOR])))
+      .where(and(eq(execucaoAgente.escolaId, mensagemTutor.escolaId), eq(execucaoAgente.id, mensagemTutor.execucaoId), eq(execucaoAgente.estado, 'falhou'), inArray(execucaoAgente.erro, SEM_RESPOSTA_DO_TUTOR.slice(1))))
```

A consulta não filtra por código:

```mutacao
arquivo: apps/api/src/tutor/supervisao.repository.ts
teste: apps/api/src/tutor/sem-resposta.int.test.ts › os códigos nao_conta do registro
falha: semRespostaHoje: 0 })
-      .where(and(eq(execucaoAgente.escolaId, mensagemTutor.escolaId), eq(execucaoAgente.id, mensagemTutor.execucaoId), eq(execucaoAgente.estado, 'falhou'), inArray(execucaoAgente.erro, [...SEM_RESPOSTA_DO_TUTOR])))
+      .where(and(eq(execucaoAgente.escolaId, mensagemTutor.escolaId), eq(execucaoAgente.id, mensagemTutor.execucaoId), eq(execucaoAgente.estado, 'falhou')))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `revisor-geral` (1ª) | `tasks/prd-agentes/techspec.md:88`, item (h), ainda define `SEM_RESPOSTA_DO_TUTOR = [...PASSAGEIROS, LIMITE_DA_EXECUCAO]`; acrescentar a remissão a esta correção | `TODO.md`: arquivo que a correção não toca; o conjunto é o mesmo |
| `revisor-geral` (1ª) | `.claude/skills/criar-techspec/SKILL.md:68` cita só `SEM_RESPOSTA_DO_TUTOR`; a decisão agora se toma em `SEM_RESPOSTA_POR_CODIGO` | `TODO.md`: arquivo do processo, que a correção não toca |
| `revisor-geral` (1ª) | Retirar de `passageiros.test.ts` o caso "a lista que a consulta usa sai do registro" e a última asserção do caso anterior | Recusada: o bloco 3 de "Mutações" prova a composição por esse caso, e o `test-engineer` o conta como cobertura do cenário 3; retirar asserção não ganha nada |
| `conformidade-reviewer` (1ª) | O produto confirmar, antes de liberar o Tutor ao piloto, que a pergunta cortada por `TUTOR_PAUSADO_EM_AVALIACAO` depois de o modelo responder fica fora do que o professor vê | `TODO.md`, como decisão de produto (o registro na AIA é o item 3 da ordem) |
| `infra-guardian` (1ª) | `IA_ORCAMENTO_ESGOTADO`, `LIMITE_DIARIO_DO_TUTOR` e `PACOTE_DO_TUTOR_ESGOTADO` como `nao_conta`: se encerrarem a execução depois do `202`, a pergunta some da supervisão | `TODO.md`: mudar a classificação muda o que o professor vê, fora desta correção; comportamento anterior a ela |
| `revisor-geral` (2ª) | `docs/aia/tutor.md:425`: a limitação nova cita só `TUTOR_PAUSADO_EM_AVALIACAO`. A pergunta aceita e depois recusada pelo freio no worker (`LIMITE_DIARIO_DO_TUTOR`, `PACOTE_DO_TUTOR_ESGOTADO`) também some do que o professor vê; uma frase na AIA deixaria a limitação completa | `TODO.md`, junto da linha do freio desta correção (`infra-guardian` 1ª): a AIA é completada quando a decisão for tomada |
| `revisor-geral` (2ª) | `apps/api/src/tutor/supervisao.repository.ts:217-219`: o docblock cita só três dos códigos `nao_conta`; remeter à lista explicada em `passageiros.ts` evita que as duas se afastem | `TODO.md`: a próxima tarefa que tocar `supervisao.repository.ts` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-22 10:27:56 | 2026-12-22 10:28:14 | `tenancy-guardian` | 1 | APROVADO | ad4fcf481b85fb8db |
| 2026-12-22 10:27:58 | 2026-12-22 10:28:25 | `privacy-guardian` | 1 | APROVADO | af8e55c3f907be674 |
| 2026-12-22 10:27:54 | 2026-12-22 10:28:32 | `revisor-geral` | 1 | APROVADO | a533984f5a9ba251f |
| 2026-12-22 10:28:00 | 2026-12-22 10:29:37 | `infra-guardian` | 1 | APROVADO | a6f59471a01d15009 |
| 2026-12-22 10:27:52 | 2026-12-22 10:31:35 | `test-engineer` | 1 | APROVADO | a08a580ee94a7ec69 |
| 2026-12-22 10:31:36 | 2026-12-22 10:31:39 | `test-engineer` | 2 | APROVADO | a08a580ee94a7ec69 |
| 2026-12-22 10:27:50 | 2026-12-22 10:32:13 | `conformidade-reviewer` | 1 | APROVADO | ac30f37c2fe55fca2 |
| 2026-12-22 10:48:08 | 2026-12-22 10:48:32 | `revisor-geral` | 2 | APROVADO | a4d47cec4d3c86160 |
| 2026-12-22 10:48:05 | 2026-12-22 10:48:39 | `test-engineer` | 3 | APROVADO | ac749b6457cf9b3f1 |
