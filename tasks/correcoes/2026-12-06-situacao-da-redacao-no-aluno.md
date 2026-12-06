# Correção — a lista do aluno diz "acertos por habilidade" na redação e na atividade só de discursiva aprovadas

**Origem:** uso (TODO.md, "Da discursiva-e-redacao, tarefa 14.0 (a tela Aprovar), fora dela": item da 15.0, revisão do Implementador, 06/12/2026).
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`, `test-engineer`, `revisor-geral`, `infra-guardian`
<!-- Os guardiões vieram no PEDIDO do Orquestrador, junto de test-engineer e revisor-geral. O `infra-guardian` não veio no pedido: o comando `revisores` do portão o exige, e entrou aqui por isso. -->

## Sintoma

Na lista "Atividades" do aluno, a atividade só de discursiva ou de redação com a correção aprovada (`com_diagnostico`, `questoes = 0`) diz
"A correção foi aprovada. Abra para ver os seus acertos por habilidade." Ela não tem acerto nem habilidade: o que o aluno abre é a correção de quem dá a aula.

## Fora desta correção

Nada: a árvore estava limpa (o pedido diz "Arquivos da tarefa em curso: nenhum").

## Causa

`detalheDaSituacao` (`apps/web/src/areas/aluno/atividades.ts`) tinha um texto só para `com_diagnostico`, escrito quando toda atividade tinha objetiva. A discursiva-e-redacao
(tarefa 15.0) passou a aprovar atividade sem objetiva e o texto não foi revisto. O dado para decidir já está no contrato: `MinhaAtividade.questoes` conta só as
objetivas (`minhaAtividadeSchema`; a API lê `jsonb_array_length(conteudo -> 'questoes')`) e vale zero na atividade só de discursiva ou de redação. Não precisa de campo novo.

## Teste que reproduz

`apps/web/src/areas/aluno/atividades.test.ts` › `a atividade só de discursiva ou de redação, aprovada, manda ver a correção e não promete devolutiva, acerto nem habilidade`.

## Correção

`detalheDaSituacao`: em `com_diagnostico` com `questoes === 0`, "A correção foi aprovada. Abra para ver a correção de quem dá a aula."; com objetiva, o texto de sempre. O texto **não promete devolutiva**: ela é opcional (a correção só com o nível; a redação em branco que ninguém comentou, `techspec.md:246` e `:59`), e a linha vale para toda atividade aprovada sem objetiva. A constante é `TEXTO_DA_CORRECAO_SEM_OBJETIVA`. Na rodada 1 o `revisor-geral` reprovou o primeiro texto ("ler a devolutiva") por isso.
Só o texto muda: a atividade com objetiva e discursiva segue dizendo "acertos por habilidade", que é verdade para a parte objetiva.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª), frontend-reviewer (1ª), test-engineer (1ª), revisor-geral (1ª) | `resumoDaAtividade` (`atividades.ts:102`) mostra "<disciplina> · 0 questões" na atividade só de discursiva ou de redação, e o ramo `em_andamento` de `detalheDaSituacao` (`atividades.ts:114`) diz "Você respondeu 0 de 0. Dá para continuar de onde parou." Os dois nascem de `questoes` contar só as objetivas | `TODO.md`, item novo que você escreve: muda dois textos de tela fora do sintoma desta correção, e o do "0 de 0" já existia antes dela. Dono: correção própria |
| privacy-guardian (1ª), frontend-reviewer (1ª), conformidade-reviewer (1ª), revisor-geral (1ª) | A vitrine (`tools/vitrine/`) não tem atividade só de discursiva ou de redação aprovada: nenhuma foto mostra o texto novo | `TODO.md`, item novo que você escreve: mexe em `tools/vitrine/`, fora dos arquivos desta correção. No fim da spec o Validador fotografa cada requisito com tela |

## Mutações

--faltando: 1 linhas (1 blocos, 0 motivos)

```mutacao
arquivo: apps/web/src/areas/aluno/atividades.ts
teste: apps/web/src/areas/aluno/atividades.test.ts › a atividade só de discursiva ou de redação, aprovada, manda ver a correção e não promete devolutiva, acerto nem habilidade
falha: expect(detalheDaSituacao(redacao)).toBe(TEXTO_DA_CORRECAO_SEM_OBJETIVA)
  if (atividade.situacao === 'encerrada') return `Quem dá a aula encerrou esta atividade. O que você marcou ficou guardado. ${TEXTO_DA_ESPERA_PELA_CORRECAO}`
- if (atividade.questoes === 0) return TEXTO_DA_CORRECAO_SEM_OBJETIVA
  return 'A correção foi aprovada. Abra para ver os seus acertos por habilidade.'
```

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-06 18:37:54 | 2026-12-06 18:38:03 | `tenancy-guardian` | 1 | APROVADO | a13d62b17d9ef5ae3 |
| 2026-12-06 18:37:57 | 2026-12-06 18:38:18 | `privacy-guardian` | 1 | APROVADO | aec4b045bc952422e |
| 2026-12-06 18:38:11 | 2026-12-06 18:38:19 | `infra-guardian` | 1 | APROVADO | a14b4a111fcf6d4f7 |
| 2026-12-06 18:38:03 | 2026-12-06 18:38:21 | `frontend-reviewer` | 1 | APROVADO | a132523de5b404b29 |
| 2026-12-06 18:38:00 | 2026-12-06 18:38:34 | `conformidade-reviewer` | 1 | APROVADO | ab732f80218a55dd4 |
| 2026-12-06 18:38:06 | 2026-12-06 18:38:46 | `test-engineer` | 1 | APROVADO | ac837da17bb193853 |
| 2026-12-06 18:38:09 | 2026-12-06 18:38:50 | `revisor-geral` | 1 | REPROVADO | af011b3be849f32da |
| 2026-12-06 18:48:43 | 2026-12-06 18:48:52 | `tenancy-guardian` | 2 | APROVADO | a5e9b22b28c5d1470 |
| 2026-12-06 18:48:36 | 2026-12-06 18:48:57 | `revisor-geral` | 2 | APROVADO | ac90a3bdb3bad66bd |
| 2026-12-06 18:48:50 | 2026-12-06 18:49:10 | `privacy-guardian` | 2 | APROVADO | ab483809a9db98db2 |
| 2026-12-06 18:49:04 | 2026-12-06 18:49:20 | `frontend-reviewer` | 2 | APROVADO | a55b84700e7afb4d0 |
| 2026-12-06 18:49:19 | 2026-12-06 18:49:27 | `infra-guardian` | 2 | APROVADO | a13b8a573740cf124 |
| 2026-12-06 18:48:57 | 2026-12-06 18:49:27 | `conformidade-reviewer` | 2 | APROVADO | a7b8d1d9ede166ea3 |
| 2026-12-06 18:49:12 | 2026-12-06 18:49:36 | `test-engineer` | 2 | APROVADO | aa0fa764fc593e85e |
