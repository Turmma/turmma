# Correção — o passo 8, "A retro", não aponta o passo 11 quando a outra spec constrói

**Origem:** validacao.md de specs-em-paralelo, rodada 1, seção 4, "Maiores"
**Subagentes obrigatórios:** `revisor-geral`, `test-engineer`
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados:
     quem corrige não escolhe quem o audita. test-engineer é obrigatório em toda correção, marcado ou não. `revisor-geral`, quando a correção passa
     do limite do passo 5: marque-o aqui. -->

## Sintoma

O item 1 de "A retro, ao lado da próxima spec" (`.claude/skills/seguir/passos/8-validacao-e-pouso.md`) manda abrir a
próxima spec depois do pouso, sem dizer que com a outra spec construindo não se abre andar.

## Fora desta correção

Nada.

## Causa

A tarefa 7.0 reescreveu o passo 8 antes de o `passos/11-duas-specs.md` existir; a 11.0 escreveu a regra no passo 11 ("A retro
e as tarefas pendentes") e não voltou ao passo 8. A parte E do `cenarios.md` pedia o apontamento, e o teste do texto não tinha
termo para ele.

**Mesmo padrão** (texto que manda abrir ou propor a próxima spec), conferido em `.claude/skills/` e `.claude/agents/`: o
`SKILL.md` (a tabela das fases, `sem-retro`, aponta "passo 8, A retro", que agora leva ao 11; o passo 2 manda "propor", que é o
"Propor a seguinte" do passo 11, no índice), o `passos/3-time-e-andar.md` e a `retro/SKILL.md` (só dizem quem roda a retro).
Nenhum outro manda abrir andar.

## Teste que reproduz

`tools/processo/harness/seguir.test.ts` › `as duas specs no texto` › `o repositório de hoje passa`, com o termo novo em
`TEXTO_DAS_DUAS_SPECS`. Vermelho antes da frase: `passos/8-validacao-e-pouso.md não diz "1. Com a outra spec construindo, …"`.

## Correção

O item 1 passa a começar pela condição: com a outra spec construindo, não se abre andar, pula-se o item e vale o passo 11. O
termo do teste começa em `1.`, e por isso segura a frase no item 1; ele vai até o "Senão, abra a próxima spec", e o título da seção apontada é exigido no passo 11. A última linha da parte E do `cenarios.md`, que dizia que
o apontamento não tinha sido escrito, foi atualizada, e o item do `TODO.md` foi marcado.

## Mutações

--faltando: 0 linhas (4 blocos, 0 motivos)

O item 1 volta a mandar abrir a próxima spec sem a condição:

```mutacao
arquivo: .claude/skills/seguir/passos/8-validacao-e-pouso.md
teste: tools/processo/harness/seguir.test.ts › as duas specs no texto
falha: textoDasDuasSpecs(hoje)).toEqual([])
- 1. Com a outra spec construindo, não se abre andar: pule este item (`passos/11-duas-specs.md`, "A retro e as tarefas
-    pendentes"). Senão, abra a próxima spec,
+ 1. Abra a próxima spec,
```

A condição fica, sem o apontamento para o passo 11:

```mutacao
arquivo: .claude/skills/seguir/passos/8-validacao-e-pouso.md
teste: tools/processo/harness/seguir.test.ts › as duas specs no texto
falha: textoDasDuasSpecs(hoje)).toEqual([])
- pule este item (`passos/11-duas-specs.md`, "A retro e as tarefas
+ pule este item ("A retro e as tarefas
```

Apagado o ramo de sempre, o de abrir a próxima spec (ordem r1, item 2):

```mutacao
arquivo: .claude/skills/seguir/passos/8-validacao-e-pouso.md
teste: tools/processo/harness/seguir.test.ts › as duas specs no texto
falha: textoDasDuasSpecs(hoje)).toEqual([])
- pendentes"). Senão, abra a próxima spec,
+ pendentes"). A primeira pendente é
```

A seção apontada muda de nome no passo 11 (ordem r1, item 1):

```mutacao
arquivo: .claude/skills/seguir/passos/11-duas-specs.md
teste: tools/processo/harness/seguir.test.ts › as duas specs no texto
falha: textoDasDuasSpecs(hoje)).toEqual([])
- ### A retro e as tarefas pendentes
+ ### A retro e o que falta
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | "Seguinte aberta e ainda em documentos": a condição é "com a outra spec construindo"; se a atual pousa com a seguinte já aberta, mas em PRD ou Tech Spec, a letra do item cai no "Senão" e manda abrir mais um andar. "Com a outra spec já aberta" cobriria os dois casos, no passo 8, no passo 11 e no termo do teste | `TODO.md`: muda o comportamento descrito e toca o passo 11, fora desta correção |
| revisor-geral (1ª) | "Itens 2 e 5 da mesma seção": pulado o item 1, o item 2 começa por "Com o andar criado" e o item 5 supõe as linhas paradas; dizer no item 1 "pule este item e siga pelos itens 2 e 3" | `TODO.md`, junto com a de cima: a frase também tiraria o item 4 do caminho, e isso muda o comportamento descrito |
| revisor-geral (2ª) | "Linha longa": em `tasks/correcoes/2027-01-02-passo-8-aponta-o-11.md:37`, a frase acrescentada passou muito da largura do resto do documento; basta requebrar o parágrafo | Recusada: é só formatação no documento da própria correção, sem regra que a exija, e a rodada é de revisor que aprovou |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-02 08:25:10 | 2027-01-02 08:25:30 | `test-engineer` | 1 | APROVADO | af4a085c06367657a |
| 2027-01-02 08:25:11 | 2027-01-02 08:25:31 | `revisor-geral` | 1 | APROVADO | a5802edb536a15f4a |
| 2027-01-02 08:33:54 | 2027-01-02 08:34:07 | `test-engineer` | 2 | APROVADO | adb85fab0557413ac |
| 2027-01-02 08:33:56 | 2027-01-02 08:34:12 | `revisor-geral` | 2 | APROVADO | a956e2e32644ebab7 |
