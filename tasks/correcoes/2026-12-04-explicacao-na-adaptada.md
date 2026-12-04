# Correção — a versão adaptada pedida depois da correção do gabarito herda a explicação da IA escrita para o gabarito anterior

**Origem:** `tasks/prd-correcao-e-atencao/validacao.md`, rodada 1, maior M1. Decisão do Joaquim: corrigir agora.
**Subagentes obrigatórios:** `test-engineer`, `conformidade-reviewer`, `tenancy-guardian`, `pedagogia-reviewer`, `revisor-geral`, `privacy-guardian`, `infra-guardian`, `llm-integrator`
<!-- `conformidade-reviewer`, `tenancy-guardian` e `pedagogia-reviewer` vieram do PEDIDO do Orquestrador; `test-engineer` é obrigatório em toda correção; `revisor-geral`, porque a correção altera mais de 5 arquivos fora de `tasks/`; `privacy-guardian` e `infra-guardian` vieram do `portao-local.ts revisores`, que lista quem o caminho pede; `llm-integrator` veio da DEVOLUÇÃO da Mesa: `conferencia.ts` e `adaptacao.command.ts` mudam o que vai ao modelo e o que se grava da saída dele, e a tarefa 9.0, que criou o trecho, o exigiu. -->

## Sintoma

Um professor corrige o gabarito da questão 2 de B para C. Depois, a atividade é adaptada. A versão adaptada nasce com o
gabarito C e com a explicação que o modelo escreveu para B, sem marca. No `meu-diagnostico` da aplicação da adaptada o
gabarito lido é igual ao do artefato dela, então a regra da Tech Spec §5.7 não omite nada: o aluno lê a resposta C ao
lado de uma explicação que defende B. Contradiz o critério de pronto "a explicação escrita pela IA nunca aparece ao lado
de um gabarito que ela contradiz".

## Fora desta correção

Nada.

## Causa

Tarefa 9.0 (`atividadeNoGabaritoEfetivo`, `apps/api/src/artefato/conferencia.ts`): a atividade ia ao modelo com o
gabarito efetivo e **com a explicação do original**, e `AdaptarAtividadeCommand.concluir` gravava a explicação que o
modelo devolvesse. Os leitores comparam o gabarito lido com o do artefato **adaptado**, que já nasce no efetivo, e por
isso não alcançam o caso. A exceção estava declarada na Tech Spec §5.7 e §7b e no `TODO.md` (9.0).

## Teste que reproduz

`apps/api/src/atividade/correcao/explicacao.int.test.ts` › "pedida depois da correção, a versão adaptada nasce sem a
explicação escrita para o gabarito anterior: nem a professora nem o aluno a leem ao lado do novo"

## Correção

Na adaptação (`apps/api/src/artefato/conferencia.ts` e `adaptacao.command.ts`), a questão que **não está mais no
gabarito do modelo** perde a explicação, e no lugar dela é gravada a frase fixa "O gabarito desta questão foi corrigido
por um professor da escola, e a explicação escrita pela IA para o gabarito anterior foi retirada."
(`semAExplicacaoDoGabaritoAnterior`). Vale nos dois pontos:

- no que vai ao modelo (`atividadeNoGabaritoEfetivo`): a explicação antiga não é enviada, e o modelo não a repete;
- no que se grava (`concluir`): o que o modelo devolver como explicação daquela questão é trocado pela frase, porque
  ninguém conferiu texto nenhum contra o gabarito novo.

O critério é o gabarito, o mesmo da Tech Spec §5.7: a questão corrigida e **devolvida** à alternativa do modelo fica com
a explicação, que foi escrita para ela. A professora lê a frase na versão que vai aprovar, e o aluno a lê no lugar da
explicação, com a citação (D6). Sem mudança de contrato, de esquema, de tela ou de prompt, e sem migration:
`explicacao` continua obrigatória no conteúdo, e o código anterior lê a versão gravada. As versões adaptadas gravadas
antes desta correção não são reescritas (só há dado sintético).

Documentos que declaravam a exceção e passaram a dizer o que o código faz: `techspec.md` §5.7 e §7b, `cenarios.md`
(RF2), `docs/aia/correcao-de-objetiva.md` (R6) e `TODO.md` (9.0, as duas linhas).

## Mutações

--faltando: 0 linhas (4 blocos, 0 motivos).

A explicação que sai da questão em outro gabarito:

```mutacao
arquivo: apps/api/src/artefato/conferencia.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › pedida depois da correção, a versão adaptada nasce sem a explicação escrita para o gabarito anterior: nem a professora nem o aluno a leem ao lado do novo
-  return { ...conteudo, questoes: conteudo.questoes.map((questao, indice) => (questao.gabarito === original.questoes[indice]?.gabarito ? questao : { ...questao, explicacao: EXPLICACAO_RETIRADA })) }
+  return { ...conteudo, questoes: conteudo.questoes.map((questao, indice) => (questao.gabarito === original.questoes[indice]?.gabarito ? questao : questao)) }
```

Só a questão em outro gabarito a perde:

```mutacao
arquivo: apps/api/src/artefato/conferencia.ts
teste: apps/api/src/atividade/correcao/explicacao.int.test.ts › a questão que a professora corrigiu e devolveu ao gabarito do modelo fica com a explicação: ela foi escrita para ele
-  return { ...conteudo, questoes: conteudo.questoes.map((questao, indice) => (questao.gabarito === original.questoes[indice]?.gabarito ? questao : { ...questao, explicacao: EXPLICACAO_RETIRADA })) }
+  return { ...conteudo, questoes: conteudo.questoes.map((questao) => ({ ...questao, explicacao: EXPLICACAO_RETIRADA })) }
```

A explicação antiga não vai ao modelo:

```mutacao
arquivo: apps/api/src/artefato/conferencia.ts
teste: apps/api/src/artefato/artefato.int.test.ts › a explicação da questão corrigida não vai ao modelo, e a que ele escrever no lugar não é gravada; a das outras é a dele
falha: expect(recebido).toEqual
-  return semAExplicacaoDoGabaritoAnterior(original, { ...original, questoes: comOGabarito(original.questoes, gabaritoEfetivo(gabaritoDoArtefato(original.questoes), correcoes)) })
+  return { ...original, questoes: comOGabarito(original.questoes, gabaritoEfetivo(gabaritoDoArtefato(original.questoes), correcoes)) }
```

A explicação que o modelo escrever no lugar não é gravada:

```mutacao
arquivo: apps/api/src/artefato/adaptacao.command.ts
teste: apps/api/src/artefato/artefato.int.test.ts › a explicação da questão corrigida não vai ao modelo, e a que ele escrever no lugar não é gravada; a das outras é a dele
falha: expect(adaptada.questoes.map((questao) => questao.explicacao)).toEqual
-    const conteudo = semAExplicacaoDoGabaritoAnterior(doModelo, adaptada.data)
+    const conteudo = adaptada.data
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª), infra-guardian (1ª), conformidade-reviewer (1ª), revisor-geral (1ª), llm-integrator (1ª) | Importar `EXPLICACAO_RETIRADA` nos dois testes de integração, em vez de repetir a frase | Recusada: o literal prende o texto que o aluno lê (test-engineer 1ª; o conformidade-reviewer aceita o literal com comentário). O comentário entra pelo item 3 |
| conformidade-reviewer (1ª) | Foto da versão adaptada pendente, no celular, quando a vitrine tiver artefato com gabarito corrigido | `TODO.md`, linha já aberta (correcao-e-atencao, 9.0, frontend-reviewer, rodada 1: "A vitrine ter um artefato com gabarito corrigido") |
| revisor-geral (1ª) | Levar a constante para `packages/shared`: a frase vive na API e em `apps/web/src/areas/aluno/atividades.ts` | `TODO.md` (linha nova): toca a web e `packages/shared`, fora desta correção |
| revisor-geral (1ª) | A frase sob o rótulo "Explicação:" na tela da professora; o `pedagogia-reviewer` pode querer conferir | Sem ação própria: o `pedagogia-reviewer` conferiu na mesma rodada, e o que ele pediu está nas linhas abaixo |
| pedagogia-reviewer (1ª) | Reescrever a frase para o aluno do 6º ano (sugestão dele em `achados/`) | `TODO.md` (linha nova, dono: Arquiteto, antes do piloto): muda o texto que professora e aluno leem e o que se grava |
| pedagogia-reviewer (1ª) | No caso inverso, não rotular o aviso fixo como "(escrita para o gabarito anterior)", com teste desse caminho | `TODO.md` (linha nova, dono: Arquiteto): muda tela, em `ConteudoDoArtefato.tsx`, fora desta correção |
| pedagogia-reviewer (1ª) | Unificar a redação com a frase de `textoDoGabaritoCorrigido` (atividade original, com data) | `TODO.md`, na mesma linha da reescrita da frase |
| pedagogia-reviewer (1ª) | Questão sem explicação, e sem caminho para a professora escrever a própria antes de aprovar | `TODO.md` (linha nova): decisão de produto |
| llm-integrator (1ª) | Quando entrar o modelo real, avaliar um caso com a frase fixa na entrada | `TODO.md` (linha nova): não há modelo real hoje |

## Revisões
| 2026-12-04 07:56:12 | 2026-12-04 07:56:29 | `tenancy-guardian` | 1 | APROVADO | aeb0760bcef6b81e6 |
| 2026-12-04 07:56:20 | 2026-12-04 07:56:36 | `infra-guardian` | 1 | APROVADO | a50d502e156f819f1 |
| 2026-12-04 07:56:18 | 2026-12-04 07:56:37 | `privacy-guardian` | 1 | APROVADO | aff10534fd1821c0d |
| 2026-12-04 07:56:10 | 2026-12-04 07:56:56 | `conformidade-reviewer` | 1 | APROVADO | a16c9213cd37f9ad6 |
| 2026-12-04 07:56:16 | 2026-12-04 07:56:58 | `revisor-geral` | 1 | APROVADO | aa5f80eabd68ce22c |
| 2026-12-04 07:56:08 | 2026-12-04 07:57:29 | `test-engineer` | 1 | APROVADO | a94b7ca66be7fc528 |
| 2026-12-04 07:56:22 | 2026-12-04 07:57:35 | `llm-integrator` | 1 | APROVADO | a7137b1b6afb42460 |
| 2026-12-04 07:56:14 | 2026-12-04 07:57:37 | `pedagogia-reviewer` | 1 | APROVADO | a0cba53d39af15b57 |
| 2026-12-04 08:07:34 | 2026-12-04 08:07:51 | `revisor-geral` | 2 | APROVADO | ae767ca8324cca077 |
| 2026-12-04 08:07:31 | 2026-12-04 08:08:13 | `test-engineer` | 2 | APROVADO | a97a1c88fe11ee130 |
