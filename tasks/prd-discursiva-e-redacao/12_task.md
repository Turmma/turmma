# Tarefa 12.0 — Tela do aluno: responder a discursiva e a redação

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 5.0, 11.0
**Subagentes obrigatórios:** `privacy-guardian`, `infra-guardian`, `frontend-reviewer`
**Porte:** grande

## Objetivo

O aluno escreve a discursiva e a redação na atividade e na prova, com contador, rubrica recolhível e "Resposta salva" só com a
confirmação; nada confirmado nem digitado se perde na queda de rede ou no F5; sem "Pedir ajuda ao Tutor" na discursiva.

## Contexto necessário

- `techspec.md` §5.3, §7 (o espelho), §7c ("Erro que não diz se gravou"), §9 ("Aluno")
- `prd.md` RF8, RF9, RF10, §7
- `cenarios.md` §1 (RF8 e RF9 de tela e de cadência; "Colar texto"; RF10), §5 (o espelho), §6 (Aluno)
- `.claude/rules/20` (a linha "Escolha pendente da prova no navegador" do `docs/lgpd.md`), `50`, `70` (4b, 7), `80` (6)
- Código: `apps/web/src/api/espelho-da-fila.ts` (cabeçalho, `dono`, `saveEspelho`); `espelhoDaFilaSchema`
  (`packages/shared/src/atividade/prova.ts:111`); `apps/web/src/areas/aluno/fila-de-respostas.ts`; `ProvaEmFoco.tsx` (o
  `agora` do servidor); `Atividade.tsx` ("Pedir ajuda ao Tutor")

## Subtarefas

- [ ] 12.1 — Campo sem `onPaste`, contador pela função da 2.0, `maxLength`, "Salvando…", "Resposta salva", o aviso de não
  salvo; rubrica recolhível (se a prova a traz); redação com tema, gênero e motivador
- [ ] 12.2 — A cadência da §5.3 pelo relógio do servidor; a `sequencia` maior relê e avisa; `TEMPO_ESGOTADO` diz que vale o
  último texto salvo
- [ ] 12.3 — O espelho com o texto não confirmado (§7); revê a linha do `docs/lgpd.md`, o cabeçalho e o esquema
- [ ] 12.4 — Sem "Pedir ajuda ao Tutor" no item discursivo
- [ ] 12.5 — `docs/interface.md`, "Discursiva e redação": a Parte A do aluno
- [ ] 12.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/aluno/RespostaDiscursiva.tsx` | novo |
| `apps/web/src/areas/aluno/resposta-discursiva.ts` | novo |
| `apps/web/src/areas/aluno/resposta-discursiva.test.ts` | novo |
| `apps/web/src/areas/aluno/RespostaDiscursiva.test.tsx` | novo |
| `apps/web/src/areas/aluno/Atividade.tsx` | alterado |
| `apps/web/src/areas/aluno/ProvaEmFoco.tsx` | alterado |
| `apps/web/src/areas/aluno/fila-de-respostas.ts` | alterado |
| `apps/web/src/api/espelho-da-fila.ts` | alterado |
| `apps/web/src/api/espelho-da-fila.test.ts` | alterado |
| `packages/shared/src/atividade/prova.ts` | alterado |
| `e2e/aluno-discursiva.spec.ts` | novo |
| `docs/interface.md` | alterado |
| `docs/lgpd.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| 60 s digitando sem parar, relógio falso | unidade | no máximo 6 `PUT`, ao menos 3 em 30 s | | |
| parar | unidade | grava aos 3 s | aos 2,9 s ainda não | |
| sair do item, enviar, `pagehide`, `visibilitychange` | unidade | gravam na hora, dentro dos 10 s | um caso por evento | |
| último minuto, relógio do cliente 2 min adiantado e 2 min atrasado | unidade | a cada 5 s, pelo servidor | | |
| texto 5 s antes do limite | unidade | grava antes do limite | | |
| espelho a cada segundo de pausa | unidade | antes da gravação | | |
| espelho: confirmar; outro `dono`; "Sair"; suspensão; recusa definitiva; acima de 5.000 | unidade | apaga; o esquema recusa | a sessão vencida do mesmo `dono` mantém | |
| espelho nunca em `localStorage` nem na URL | unidade | | | |
| duas abas: `sequencia` maior na resposta | unidade de tela | relê e avisa, sem "Resposta salva" | | |
| `TEMPO_ESGOTADO` | unidade de tela | "vale o último texto salvo" | | |
| contador e `maxLength` | unidade de tela | "faltam N caracteres"; não passa do limite | | |
| 1.500 emojis | unidade de tela | a mesma função de contagem do `packages/shared` que a API usa (5.0) | o 1.501º não entra | |
| colar | unidade de tela | sem aviso, só o `PUT` | | |
| "Pedir ajuda ao Tutor" | unidade de tela e e2e | ausente na discursiva | presente na objetiva | |
| queda de rede (`page.route` aborta) | e2e | sem "Resposta salva"; a rota volta, sobe; recarregar mantém o texto | | |
| estados: carregando, erro, com dado (o vazio não se aplica: a prova sempre tem item) | e2e | | | |
| 1366 × 768: a página não rola (`paginaNaoRola`), o campo e a rubrica rolam por dentro (tela de foco, `docs/interface.md` §11.2) | e2e | redação de 5.000 com a rubrica aberta | | |
| 360 px sem rolar de lado; 44 px | e2e | | | |
| vocabulário de nota (`VOCABULARIO_DE_NOTA`) | e2e | ausente, também na rubrica de "0" a "200" | | |
| recomeço, um caso cada: (1) outro aluno na mesma aba, sem reload; (2) a mesma prova aberta de novo pelo endereço; (3) o `PUT` atrasado da questão anterior (`page.route`); (4) a falha ao gravar com a rubrica aberta | e2e | nada do anterior; o aviso da falha sai quando grava | | |

## Como testar

- Fila e queda: `apps/web/src/areas/aluno/respostas.test.ts › a gravação que falha NÃO tira a escolha da fila…` (36);
  `ProvaEmFoco.test.tsx › a rede cai…` (186) e `› o computador 10 min adiantado…` (110); `e2e/aluno-prova.spec.ts › a rede cai…`
  (147) e `e2e/aluno-atividade.spec.ts:244`.
- Espelho: `apps/web/src/api/espelho-da-fila.test.ts` (30, 78, 144, 166, 174).
- Peças: `e2e/support/aluno.ts` (`provaDa`, `mockAlunoApi`), `e2e/support/aluno-api.ts`.
- Comando: `npx vitest run apps/web/src/areas/aluno/ apps/web/src/api/espelho-da-fila.test.ts`;
  `node tools/ci/e2e.ts --manter-ambiente e2e/aluno-discursiva.spec.ts`.
- **Telas** (`aluno`): `/atividades/:atividadeAplicadaId` na discursiva; `/prova/:atividadeAplicadaId` na redação, rubrica aberta
  e fechada, "Resposta salva", sem conexão. Mockup: nenhum.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

O resultado do aluno (15.0); o `PUT` (5.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
