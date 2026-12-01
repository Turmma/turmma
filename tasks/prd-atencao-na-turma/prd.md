# PRD — Atenção na turma

**Status:** aprovado (Joaquim, 23/11/2026, no PRD da F6d); cortado da F6d em 01/12/2026
**Funcionalidade do roadmap:** F6e
**Depende de:** F6d (`correcao-e-atencao`): a ficha mostra as contestações

Cortado do PRD da F6d (`tasks/prd-correcao-e-atencao/prd.md`) em 01/12/2026, pelo Joaquim, na Tech Spec dela, sem mudar
requisito: a F6d inteira dava 14 ou 15 tarefas. Aqui estão os RF5 a RF9 dela e a metade do RF10 que é da AIA do
diagnóstico, renumerados de RF1 a RF6. Indicadores e piso da tela projetada: D88.

## 1. Problema

Depois da correção, a turma aberta mostra o acerto, mas não **quem precisa de ajuda e por quê**. E a aba Hoje, projetada
em sala, diz "1 aluno travou", o que identifica o aluno na frente da turma.

## 2. Objetivo

Em Turmas, o professor vê quem precisa de atenção, com o motivo e com caminho de contestação.

## 3. Fora de escopo

- "Precisa de atenção" para a coordenação; limiares dos sinais do Tutor e do Analista (F9, F12)
- `Nota`, média e boletim (F17, D46)
- Recursos, Mural, Frequência e Ranking da turma (sem fase)

## 4. Papéis envolvidos

| Papel | O que pode fazer | O que não pode |
|---|---|---|
| Professor | ver atenção e ficha do aluno, nas turmas e disciplinas dele | ver o que é de outra disciplina ou de outro professor |
| Aluno | — | ver colegas |
| Coordenação | o que já tem: suspender a função, ler o nominal com finalidade e auditoria | ver atenção de um aluno |

## 5. Requisitos funcionais

| # | Requisito | Como se prova |
|---|---|---|
| RF1 | Em Alunos, "Precisam de atenção" lista em ordem de nome quem cumpre a D88, com o motivo escrito ("Abaixo da metade em EF07MA01: 3 de 8, em 2 atividades"; "Não enviou: Prova de frações"), sem cor vermelha, média ou posição | uma questão só da habilidade não basta; quem envia na segunda chamada sai |
| RF2 | O nome abre a **ficha do aluno**: por habilidade, atividade a atividade (a evolução), o que enviou, o motivo de atenção e as contestações, dizendo de onde vem cada número | sem média, colegas nem Tutor; aluno de outra turma é "não encontrado" |
| RF3 | Hoje ganha a evolução da turma por habilidade, atividade a atividade | a API de Hoje não devolve nome de aluno |
| RF4 | Em Hoje, contagem de 1 ou 2 alunos aparece como "menos de 3" (sinais, acerto, atenção humana); o número exato fica no "Ver quem" e em Alunos | 2 alunos que travaram: "menos de 3" |
| RF5 | Turmas considera só as disciplinas do professor na turma e só correção aprovada | atividade de outra disciplina não entra |
| RF6 | Rascunho das etapas 2 a 6 da AIA do diagnóstico por habilidade, com o que a F6, a F6d e esta fase construíram; o que depende de advogado fica marcado | etapas preenchidas ou marcadas; `conformidade-reviewer` |

## 6. Regras de negócio

- "Precisa de atenção" sai só de correção aprovada e de entrega (D88), nunca de Tutor, tempo ou saída da aba
- Tudo por escola e ano letivo, em turma e disciplina de vínculo confirmado

## 7. Casos de borda

| Caso | Comportamento esperado |
|---|---|
| Aluno faltou | "Não enviou", até enviar na segunda chamada (F6) |
| Aluno transferido | A ficha diz "Saiu da turma"; ele sai de "Precisam de atenção" |
| Professor com duas disciplinas na turma | Turmas mostra as duas, nunca a de outro professor |
| Aluno chegou em maio | Atividade aplicada antes dele não vira "Não enviou" |
| Gabarito corrigido, lote recorrigido esperando a aprovação (F6d) | Vale o diagnóstico aprovado anterior até a nova aprovação |

## 8. Dado pessoal envolvido

| Dado | Titular | Finalidade | Retenção | Já está em `docs/lgpd.md`? |
|---|---|---|---|---|
| Resposta, tentativa, diagnóstico e contestação | aluno | correção e diagnóstico | a do mapa | sim (a contestação entra na F6d) |

"Precisa de atenção" é calculado na leitura, e não é gravado.

## 8b. Risco regulatório

**Alto** (perfil acadêmico individual). "Precisa de atenção" é fato declarado, só para o professor da turma, explicado e
contestável (D57, D60, D88). AIAs: RF6.

## 9. Métricas

- Professores que abrem a ficha do aluno ao menos uma vez por semana

## 10. Perguntas em aberto

1. A etapa 1 da AIA de sinais e alertas (`docs/aia/sinais-e-alertas.md`), que já cobre o "aluno que precisa de atenção",
   ganha o que esta fase construir? Fica para a Tech Spec, que diz se é revisão da AIA ou requisito novo.
