# Correção — A fala "As discursivas de … estão corrigidas", no balão com o selo IA, pode ser lida como se a IA tivesse corrigido

**Origem:** `tasks/prd-agentes/validacao.md`, seção 6, e `TODO.md` (agentes, tarefas 6.0 e 7.0, `conformidade-reviewer`)
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `conformidade-reviewer`, `frontend-reviewer`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`

## Sintoma

Na conversa "O que o Assistente fez", a redação (atividade sem objetiva) com todas as discursivas corrigidas saía assim, num balão do
"Assistente · correção de objetiva" com o selo IA:

> As discursivas de "…" da turma 7ºA estão corrigidas. Nada chega aos alunos antes da sua aprovação.

## Fora desta correção

Nada (o pedido não tinha arquivo de tarefa em curso).

## Causa

`falaDaEntrega` (`apps/web/src/areas/professor/artefatos/entregas.ts`), da discursiva-e-redacao 14.0, usava a voz passiva. Dita pelo
Assistente, a frase não diz quem corrigiu, e a D55 proíbe que a IA corrija discursiva e redação. O teste de unidade prendia a própria
frase passiva.

**Mesmo padrão:** procurei "corrigid" nos textos de `apps/web/src/areas/professor/`. As outras falas sobre discursiva já dizem de quem é
a correção ("esperam a sua correção", "Você corrigiu as discursivas, resposta por resposta", "As discursivas são suas, corrigidas por
você", "Corrigidas por <nome>"). "Todas corrigidas" (`corrigir.ts`) é rótulo de lista, sem selo IA e sem voz do Assistente. Nada mais
entra.

**O que continua aberto, e não é desta correção:** na entrega já decidida a API manda `pendentes: 0` (Tech Spec da discursiva-e-redacao,
§4). Na redação **rejeitada** com discursiva sem correção a fala continua afirmando que tudo foi corrigido, como antes, e agora diz que
foi a professora. É a linha do `TODO.md` da discursiva-e-redacao 14.0 (`revisor-geral`, dono Arquiteto): pede texto novo na Tech Spec.

## Teste que reproduz

`apps/web/src/areas/professor/artefatos/entregas.test.ts › a redação toda corrigida diz que foi a professora quem corrigiu…`. Vermelho
antes da correção (2 casos: o novo e o que prendia a frase antiga), verde depois (19 de 19).

## Correção

A frase passou a ser "Você corrigiu as discursivas de "…" da turma …. Nada chega aos alunos antes da sua aprovação.", no mesmo jeito de
`QUEM_CORRIGIU_SEM_OBJETIVA`, da tela Aprovar. O comentário de `falaDaEntrega` diz a regra. O teste prende a frase inteira, com o
nome da turma e sem ele. A Tech Spec da discursiva-e-redacao (§4, "Como a contagem chega à fala e à fila") foi atualizada com a frase
nova; o `cenarios.md` dela não fixa a frase.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer 1ª | A redação rejeitada com discursiva sem correção não tem teste que prenda o comportamento de hoje; a tarefa que implementar o texto novo precisa de um caso com `pendentes: 0` em entrega rejeitada | `TODO.md`, na linha da discursiva-e-redacao 14.0 sobre `falaDaEntrega` (dono: Arquiteto) |
| conformidade-reviewer 1ª | Na redação rejeitada com discursiva sem correção, a fala afirma "Você corrigiu …", o que não é verdade | `TODO.md`, mesma linha (já registrado); pede texto novo na Tech Spec |
| revisor-geral 1ª; frontend-reviewer 1ª | A entrega já aprovada ainda diz "Nada chega aos alunos antes da sua aprovação" | `TODO.md`, mesma linha (já registrado) |
| frontend-reviewer 1ª | "Você corrigiu" quando quem corrigiu foi outra pessoa (professor substituto; `corrigidasPor` admite mais de uma) | `TODO.md`, novo na mesma linha (dono: Arquiteto): muda texto e comportamento; `Aprovar.tsx` já usa a mesma forma |
| conformidade-reviewer 1ª; frontend-reviewer 1ª | O balão de lote só de redação ou discursiva segue com "Assistente · correção de objetiva" e o selo IA (`docs/interface.md:837` tira os dois da tela do lote sem objetiva) | `TODO.md` (dono: Arquiteto): anterior a esta correção, fora do diff, e muda o que a tela mostra |
| revisor-geral 1ª | O `not.toContain('estão corrigidas')` repete o que o `toBe` já garante | Recusada: a asserção nomeia a regra da D55 no caso e é a linha `falha:` do primeiro bloco de mutação, que o test-engineer conferiu |

## Mutações

--faltando: 0 linhas (2 blocos, 0 motivos)

A fala volta à voz passiva:

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › a redação toda corrigida diz que foi a professora quem corrigiu
falha: not.toContain('estão corrigidas')
-    if (discursivas.pendentes === 0) return `Você corrigiu as discursivas de "${entrega.titulo}"${daTurma(nomeDaTurma)}. Nada chega aos alunos antes da sua aprovação.`
+    if (discursivas.pendentes === 0) return `As discursivas de "${entrega.titulo}"${daTurma(nomeDaTurma)} estão corrigidas. Nada chega aos alunos antes da sua aprovação.`
```

O Assistente passa a dizer que foi ele:

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › a redação toda corrigida diz que foi a professora quem corrigiu
falha: toBe('Você corrigiu as discursivas de
-    if (discursivas.pendentes === 0) return `Você corrigiu as discursivas de "${entrega.titulo}"${daTurma(nomeDaTurma)}. Nada chega aos alunos antes da sua aprovação.`
+    if (discursivas.pendentes === 0) return `Corrigi as discursivas de "${entrega.titulo}"${daTurma(nomeDaTurma)}. Nada chega aos alunos antes da sua aprovação.`
```

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-18 10:35:08 | 2026-12-18 10:35:14 | `tenancy-guardian` | 1 | APROVADO | a23cc1856ba5d17b4 |
| 2026-12-18 10:35:13 | 2026-12-18 10:35:23 | `infra-guardian` | 1 | APROVADO | a9d146b99e65bf30e |
| 2026-12-18 10:35:10 | 2026-12-18 10:35:33 | `privacy-guardian` | 1 | APROVADO | abd14b5d17cb8ac49 |
| 2026-12-18 10:35:03 | 2026-12-18 10:35:38 | `conformidade-reviewer` | 1 | APROVADO | a32375fc629c79baf |
| 2026-12-18 10:34:58 | 2026-12-18 10:35:41 | `test-engineer` | 1 | APROVADO | a16da4ae4f65359e4 |
| 2026-12-18 10:35:05 | 2026-12-18 10:35:42 | `frontend-reviewer` | 1 | APROVADO | a298641b681f4a452 |
| 2026-12-18 10:35:00 | 2026-12-18 10:35:44 | `revisor-geral` | 1 | REPROVADO | a781242f9b2aadffa |
| 2026-12-18 10:45:03 | 2026-12-18 10:45:23 | `test-engineer` | 2 | APROVADO | a10ddb19d4073279a |
| 2026-12-18 10:45:10 | 2026-12-18 10:45:30 | `revisor-geral` | 2 | APROVADO | ae7d1fc06f206636d |
