# Tarefa 8.0 — Hoje: "menos de 3" nos sinais e na atenção humana

**Funcionalidade:** atencao-na-turma · **Depende de:** 1.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`, `conformidade-reviewer`, `tenancy-guardian`, `infra-guardian`
**Porte:** pequeno

## Objetivo

Na aba Hoje, projetada em sala, o aviso de atenção humana e as falas dos grupos de sinais dizem "Menos de 3 alunos…"
quando são 1 ou 2, e o número exato fica só no "Ver quem".

## Contexto necessário

- `techspec.md` §9 ("Piso (RF4)" e "O texto que a mudança desmente"), decisão 3 do cabeçalho (os sinais seguem com o nome
  para o "Ver quem")
- `prd.md` RF4, §1
- `cenarios.md` §1 (RF4, a linha de Hoje) e §4
- `.claude/rules/50` (texto e estados), `20` (item 5), `70` (itens 4 e 7)
- `apps/web/src/areas/professor/turmas/sinais.ts:44-72` (`falaDoGrupo`, `tituloDaAtencaoHumana`, `textoDaAtencaoHumana`)
  e onde a `TurmaHoje.tsx` os chama (linhas ~121 e ~187)
- `pisoDeTres` (`packages/shared`, 1.0)

## Subtarefas

- [x] 8.1 — `tituloDaAtencaoHumana`: 1 ou 2 → "Menos de 3 alunos precisam de um adulto"; 3 ou mais, o número; o
  `textoDaAtencaoHumana` com 1 ou 2 fala no plural, sem dizer quantos
- [x] 8.2 — `falaDoGrupo`: 1 ou 2 → "Menos de 3 alunos travaram…" (e os outros verbos no plural), pelo `pisoDeTres`
- [x] 8.3 — O "Ver quem" e o painel do Tutor continuam com o número exato e os nomes
- [x] 8.4 — O texto antigo: `grep -rn 'Um aluno precisa de um adulto\|1 aluno' e2e/ docs/ apps/web/src` e cada
  ocorrência trocada ou justificada: `e2e/professor-tutor.spec.ts:91`, `docs/fluxos.md:151` ("e que dois pediram")
- [x] 8.5 — `docs/interface.md` 1.7, a parte de Hoje que fala dos sinais e da atenção humana
- [x] 8.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/turmas/sinais.ts` | alterado |
| `apps/web/src/areas/professor/turmas/sinais.test.ts` | alterado |
| `apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx` | alterado |
| `e2e/professor-tutor.spec.ts` | alterado |
| `docs/fluxos.md` | alterado |
| `docs/interface.md` | alterado |
| `apps/web/src/areas/professor/turmas/TurmaHoje.tsx` | alterado |
| `apps/web/src/areas/professor/turmas/Turma.test.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/aprovar.test.ts` | alterado |
| `docs/roteiro-da-demonstracao.md` | alterado |
| `TODO.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| atenção humana com 1, 2 e 3 alunos | unidade | "Menos de 3…" nos dois primeiros; "3 alunos…" | mata o número cru no título | `sinais.test.ts` › RF4: o título do aviso de 1 e de 2 alunos diz "Menos de 3", e o de 3 diz o número · `TurmaHoje.test.tsx` › três alunos: o aviso diz o número |
| o texto da atenção humana com 1 | unidade | não diz "o aluno" nem "um aluno" | | `sinais.test.ts` › o que fazer fala no plural, sem dizer quantos são nem o que foi dito · `TurmaHoje.test.tsx` › recém-aberta, com sinal de atenção de %s (o caso `um aluno`) |
| grupo de 1, 2 e 3 (`travou`, `resposta_pronta`, `duvida_repetida`) | unidade | "Menos de 3 alunos travaram…"; "3 alunos…" | os três verbos | `sinais.test.ts` › RF4: o grupo de 1 e de 2 alunos em "%s" sai como "Menos de 3", e o de 3 com o número |
| Hoje com 2 alunos de atenção humana | unidade (componente) | o aviso diz "Menos de 3"; o "Ver quem" mostra os 2 nomes | o positivo do nome na mesma cena | `TurmaHoje.test.tsx` › RF4: com dois alunos, o aviso e a fala do grupo dizem "Menos de 3", sem nome; o "Ver quem" diz o número exato e mostra os dois nomes · `sinais.test.ts` › o título do painel "Ver quem" diz o número exato, no singular e no plural |
| Hoje sem nome no DOM antes do "Ver quem" | unidade (componente) | o caso de `TurmaHoje.test.tsx:229` segue verde com 2 | | `TurmaHoje.test.tsx` › recém-aberta, com sinal de atenção de %s (o caso `dois alunos`) |
| dois alunos com o mesmo nome na atenção humana | unidade (componente) | o aviso diz "Menos de 3"; o "Ver quem" diz 2 e mostra as duas linhas | conta por id, e a lista não junta nomes iguais | `TurmaHoje.test.tsx` › dois alunos com o mesmo nome contam dois |
| e2e de Hoje com 1 aviso e um grupo de 2 | e2e | "Menos de 3 alunos precisam de um adulto"; "Menos de 3 alunos travaram na questão 4…"; o título do painel fora da página antes do "Ver quem" | `professor-tutor.spec.ts:91` | `professor-tutor.spec.ts` › a atenção humana está no alto de Hoje, sem painel aberto |
| cabe a 1366 × 768 sem a página rolar; 360 × 800 sem rolagem de lado; vocabulário proibido | e2e | regra 50 | `soOPainelDaAbaRola`, `VOCABULARIO_DE_NOTA` | `professor-tutor.spec.ts` › a atenção humana está no alto de Hoje, sem painel aberto (`horizontalOverflow`, `soOPainelDaAbaRola`, `VOCABULARIO_DE_NOTA`; projetos `chromebook` e `celular`) |

## Como testar

- Unidade: os casos de `sinais.test.ts` ("o grupo é dito sem nome de ninguém, no singular e no plural"): troque o
  singular pelo "Menos de 3".
- Componente: `TurmaHoje.test.tsx` › "recém-aberta, com sinal de atenção…" (linha ~229), com dois sinais de atenção.
- E2E: `e2e/professor-tutor.spec.ts` (o caso da linha ~88, `comSinaisEUso`); `irPara`, `soOPainelDaAbaRola`,
  `VOCABULARIO_DE_NOTA` em `e2e/support/professor/scenario.ts`.
- Comandos: `npx vitest run --project unidade apps/web/src/areas/professor/turmas/sinais.test.ts apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx`;
  `node tools/ci/e2e.ts --manter-ambiente e2e/professor-tutor.spec.ts`.
- Autoconferência 2: procure em `e2e/` cada texto novo e rode isolados os specs que o contam.
- Telas: `professora`, `/professor/turmas/:id?aba=hoje` (`apps/web/src/paths.ts`), com um sinal de atenção humana semeado; o
  aviso no alto e o "Ver quem".

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

"Acerto por habilidade" e a contagem abaixo da metade (11.0, por `/evolucao`).

## Busca do texto antigo (8.4)

`grep -rn 'Um aluno precisa de um adulto\|1 aluno' e2e/ docs/ apps/web/src`, depois da mudança, e a busca pelas outras
formas (`dois pediram`, `aluno travou`, `aluno pediu`, `aluno repetiu`, `precisa de um adulto`).

Trocado: `e2e/professor-tutor.spec.ts` (o aviso), `docs/fluxos.md` ("e que dois pediram"), `docs/roteiro-da-demonstracao.md`
("1 aluno pediu a resposta pronta…", passo 5), `docs/interface.md` 1.7, `TurmaHoje.test.tsx` e `Turma.test.tsx`.

O que sobra, e por quê:

| Onde | Por que fica |
|---|---|
| `sinais.ts` e `sinais.test.ts` (`Um aluno precisa de um adulto`), `docs/interface.md` 1.7 (o painel) | é o título do painel "Ver quem", com o número exato (8.3) |
| `sinais.ts`, comentário de `quantosNaTelaProjetada` (`1 aluno travou`) | cita a fala que o piso impede |
| `docs/roteiro-da-demonstracao.md` (a pergunta sobre suspender os sinais), `textos-da-governanca.ts` e o teste dele (`o aviso de que um aluno precisa de um adulto`) | nomeiam o aviso na tela da coordenação e na fala; não são o texto de Hoje nem dizem contagem de uma turma |
| `1 aluno` em `importar-alunos`, `escola-por-planilha`, `lista-da-turma`, `professor-painel-no-papel`, `professor-prova`, `professor-aplicacao` (e2e); em `aprovar`, `prova-online`, `painel-no-papel`, `SegundaChamada`, `AtividadesDaTurma`, `EncerramentoDaAtividade`, `previa-da-planilha`, `ImportarPlanilha`, `ListaDaTurma`, `Escolas` (web); `docs/interface.md` (prova no papel) | outras telas (planilha, prova, papel, correção, operação), nenhuma projetada em sala nem da aba Hoje |

## Divergências resolvidas nesta tarefa

Nenhuma.

## Mutações

--faltando: 0 linhas (13 blocos, 0 motivos)

Sem bloco: as asserções novas do e2e (`VOCABULARIO_DE_NOTA`, `horizontalOverflow`, `soOPainelDaAbaRola`, o grupo de 2 e o título do painel fora da página) não têm cláusula nova no código; provam na tela o layout e as cláusulas que os blocos abaixo já matam na unidade e no componente.

```mutacao
arquivo: apps/web/src/areas/professor/turmas/sinais.ts
teste: apps/web/src/areas/professor/turmas/sinais.test.ts › RF4: o título do aviso de 1 e de 2 alunos
-  return contagem === 'menos_de_3' ? `Menos de ${String(PISO_DA_TELA_PROJETADA)}` : String(contagem)
+  return String(alunos)
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/sinais.ts
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › três alunos: o aviso diz o número
falha: name: '3 alunos precisam de um adulto'
-  return contagem === 'menos_de_3' ? `Menos de ${String(PISO_DA_TELA_PROJETADA)}` : String(contagem)
+  return `Menos de ${String(PISO_DA_TELA_PROJETADA)}`
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/sinais.ts
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › RF4: com dois alunos
-  return `${quantosNaTelaProjetada(alunos)} alunos precisam de um adulto`
+  return `${String(alunos)} alunos precisam de um adulto`
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/sinais.ts
teste: apps/web/src/areas/professor/turmas/sinais.test.ts › RF4: o grupo de 1 e de 2 alunos
-  return `${quantosNaTelaProjetada(grupo.alunos)} alunos ${VERBO_DO_GRUPO[grupo.tipo]} ${onde}.`
+  return `${String(grupo.alunos)} alunos ${VERBO_DO_GRUPO[grupo.tipo]} ${onde}.`
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/sinais.ts
teste: apps/web/src/areas/professor/turmas/sinais.test.ts › o título do painel
-  return alunos > 1 ? `${String(alunos)} alunos precisam de um adulto` : 'Um aluno precisa de um adulto'
+  return alunos > 0 ? `${String(alunos)} alunos precisam de um adulto` : 'Um aluno precisa de um adulto'
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/sinais.ts
teste: apps/web/src/areas/professor/turmas/sinais.test.ts › o título do painel
-  return alunos > 1 ? `${String(alunos)} alunos precisam de um adulto` : 'Um aluno precisa de um adulto'
+  return alunos > 2 ? `${String(alunos)} alunos precisam de um adulto` : 'Um aluno precisa de um adulto'
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/sinais.ts
teste: apps/web/src/areas/professor/turmas/sinais.test.ts › o que fazer fala no plural
falha: not.toMatch
-export const TEXTO_DA_ATENCAO_HUMANA = 'O Tutor parou a conversa e mostrou a cada um como falar com um adulto. O que foi dito não aparece aqui: procure cada aluno pessoalmente, ou a coordenação.'
+export const TEXTO_DA_ATENCAO_HUMANA = 'O Tutor parou a conversa e mostrou ao aluno como falar com um adulto. O que foi dito não aparece aqui: procure cada aluno pessoalmente, ou a coordenação.'
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/sinais.ts
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › recém-aberta, com sinal de atenção de
falha: not.toMatch(/\b(o|ao|um) aluno
-export const TEXTO_DA_ATENCAO_HUMANA = 'O Tutor parou a conversa e mostrou a cada um como falar com um adulto. O que foi dito não aparece aqui: procure cada aluno pessoalmente, ou a coordenação.'
+export const TEXTO_DA_ATENCAO_HUMANA = 'O Tutor parou a conversa e mostrou ao aluno como falar com um adulto. O que foi dito não aparece aqui: procure cada aluno pessoalmente, ou a coordenação.'
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › RF4: com dois alunos
-          <section data-atencao-humana="" aria-label={tituloDaAtencaoHumana(alunosQuePrecisam)} className="flex min-w-0 flex-col gap-2 rounded-cartao border border-pendente bg-pendente-cx p-4">
+          <section data-atencao-humana="" aria-label={tituloDaAtencaoHumanaNoPainel(alunosQuePrecisam)} className="flex min-w-0 flex-col gap-2 rounded-cartao border border-pendente bg-pendente-cx p-4">
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › RF4: com dois alunos
               <HeartHandshake aria-hidden="true" size={18} strokeWidth={1.75} className="shrink-0" />
-              {tituloDaAtencaoHumana(alunosQuePrecisam)}
+              {tituloDaAtencaoHumanaNoPainel(alunosQuePrecisam)}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › RF4: com dois alunos
-              {tituloDaAtencaoHumanaNoPainel(alunosQuePrecisam)}
+              {tituloDaAtencaoHumana(alunosQuePrecisam)}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › RF4: com dois alunos
falha: not.toContain('2 alunos')
             {horaDoAviso !== undefined && <p className="min-w-0 text-sm break-words text-tinta">{textoDaHoraDoAviso(horaDoAviso)}</p>}
-            <p className="min-w-0 text-sm break-words text-tinta">{TEXTO_DA_ATENCAO_HUMANA}</p>
+            <p className="min-w-0 text-sm break-words text-tinta">{tituloDaAtencaoHumanaNoPainel(alunosQuePrecisam)}</p>
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › dois alunos com o mesmo nome contam dois
-  const alunosQuePrecisam = new Set(atencao.map((sinal) => sinal.aluno.id)).size
+  const alunosQuePrecisam = new Set(atencao.map((sinal) => sinal.aluno.nome)).size
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer, privacy-guardian, frontend-reviewer, revisor-geral (1ª) | No painel "Ver quem", com um aluno só, o título está no singular e o texto do que fazer no plural; o singular poderia voltar só ali | `TODO.md` (anotar neste ciclo): muda o texto que a tela mostra, e não é só arrumação. A 8.1 pede o `textoDaAtencaoHumana` no plural com 1 ou 2; o número exato no painel (RF4, 8.3) já está no título |
| tenancy-guardian, revisor-geral (1ª); conformidade-reviewer (1ª, 2ª recomendação) | Escrever na techspec §9 que o piso de 3 é só de tela e a API manda a contagem exata e os nomes; se valer para outro consumidor, ir para a API | Recusada: a decisão 3 do cabeçalho da techspec já registra que a leitura dos sinais continua com o nome, para o "Ver quem", e a §9 diz que o painel mostra o número exato; o RF4 trata só do que aparece em Hoje. A `techspec.md` não é arquivo desta tarefa; o registro fica em `achados/8_task.md` |
| infra-guardian, revisor-geral (1ª) | Registrar na retro que o caso do e2e passou a entrar pela API para caber nos 15 s | Nada a mudar no código: o registro está em `achados/8_task.md`, que a retro lê |
| privacy-guardian (1ª) | `falaDoGrupo` com `alunos: 0` escreveria "0 alunos…": caso de unidade ou tipo que exclua o zero | Recusada: o contrato já exclui o zero (`packages/shared/src/tutor/sinal.ts`, `grupoDeSinaisSchema`: `alunos: z.number().int().min(1)`) |
| revisor-geral (1ª) | `tituloDaAtencaoHumanaNoPainel` com condição `alunos === 1` explícita | Recusada: muda a saída da função para 0, que não chega à tela (`TurmaHoje.tsx`, o painel só desenha o bloco com `atencao.length > 0`) |
| test-engineer (1ª) | Teste de unidade de `tituloDaAtencaoHumana(0)` | Recusada: não há caminho que chegue lá (o próprio revisor aponta "o aviso some quando não há sinal de atenção"); o teste fixaria um texto que a tela nunca mostra |
| privacy-guardian, frontend-reviewer (1ª) | "Acerto por habilidade", na mesma aba, ainda mostra contagem crua | Tarefa 11.0 (techspec §9, `detalheDaHabilidade`) |
| frontend-reviewer (1ª) | A 360 px a barra de baixo mostra "FERRAMEN…" | Já está em `TODO.md` (X3, "Barra de baixo a 360 px corta FERRAMEN…"); é da casca, fora do diff |
| revisor-geral (2ª) | A lista do "Ver quem" mostra uma linha por aviso, e o título conta alunos: um aluno com dois avisos aparece em duas linhas sob "Um aluno precisa de um adulto"; confirmar se a lista não deveria agrupar por aluno (vem de antes desta tarefa) | `TODO.md` (dono: Arquiteto) |
| revisor-geral (2ª) | A 360 px a barra de baixo cobre um trecho do conteúdo de Hoje na foto da escola vazia | Recusada: o `frontend-reviewer` (2ª), que leu as mesmas fotos, registrou que a barra no meio das fotos compridas é efeito da captura de página inteira, e que a 360 px nada fica cortado no miolo |
| conformidade-reviewer, privacy-guardian, frontend-reviewer, test-engineer (2ª) | Título no singular e texto no plural no painel "Ver quem" com um aluno só | Já está em `TODO.md` (anotado no ciclo da 1ª ordem); nada a acrescentar |
| frontend-reviewer, revisor-geral (2ª) | Corte de "FERRAMEN…" na barra de baixo a 360 px | Já está em `TODO.md`; é da casca, fora do diff |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 17:24:38 | 2026-12-04 17:24:52 | `tenancy-guardian` | 1 | APROVADO | a2d2b8696891d8435 |
| 2026-12-04 17:24:43 | 2026-12-04 17:24:56 | `infra-guardian` | 1 | APROVADO | af802e783ce6a9b2b |
| 2026-12-04 17:24:33 | 2026-12-04 17:25:14 | `conformidade-reviewer` | 1 | APROVADO | acfa805c60fc5c3c9 |
| 2026-12-04 17:24:28 | 2026-12-04 17:25:16 | `privacy-guardian` | 1 | APROVADO | a5ff1810d1de06347 |
| 2026-12-04 17:24:23 | 2026-12-04 17:25:34 | `frontend-reviewer` | 1 | APROVADO | a5abe6f911b019c81 |
| 2026-12-04 17:24:53 | 2026-12-04 17:25:48 | `revisor-geral` | 1 | APROVADO | ac10d0fc1319b8f26 |
| 2026-12-04 17:24:48 | 2026-12-04 17:25:53 | `test-engineer` | 1 | APROVADO | aa7392ab3fcac1e21 |
| 2026-12-04 18:10:12 | 2026-12-04 18:10:32 | `privacy-guardian` | 2 | APROVADO | aa222f0322c094836 |
| 2026-12-04 18:10:25 | 2026-12-04 18:10:34 | `tenancy-guardian` | 2 | APROVADO | a723e7fadac830915 |
| 2026-12-04 18:10:31 | 2026-12-04 18:10:42 | `infra-guardian` | 2 | APROVADO | a3d0b546ebf377ca1 |
| 2026-12-04 18:10:19 | 2026-12-04 18:10:44 | `conformidade-reviewer` | 2 | APROVADO | a64d2a62ebe75ff7b |
| 2026-12-04 18:10:06 | 2026-12-04 18:10:47 | `frontend-reviewer` | 2 | APROVADO | a41de15544f0c0ef7 |
| 2026-12-04 18:10:37 | 2026-12-04 18:11:09 | `test-engineer` | 2 | APROVADO | a035ed5157b509beb |
| 2026-12-04 18:10:43 | 2026-12-04 18:11:11 | `revisor-geral` | 2 | APROVADO | a4eb6ffa8bd1733af |
