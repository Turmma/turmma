# Correção — na tela de aplicar no papel, versões acima das ordens que o embaralhar permite saem como falha geral do diálogo, e não como erro do campo "Versões"

**Origem:** uso (pedido do Orquestrador, a 11.0 de `prova-no-papel`): `AplicacaoDoArtefato.tsx` aplicava no papel com 1 questão e 2 versões, ou 2 questões e 3 versões, só com "Embaralhar questões"; a conferência da tela não sabe quantas questões a atividade tem, o pedido saía, e a API recusa com `ENTRADA_INVALIDA` sem campo, que a tela não sabia dizer (Tech Spec §4, última frase, e §5, passo 1).
**Subagentes obrigatórios:** `frontend-reviewer`, `test-engineer`, `revisor-geral`, `conformidade-reviewer`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
<!-- Os quatro primeiros vieram no PEDIDO do Orquestrador. `revisor-geral` também pelo limite do passo 5 de `corrigir`: a correção altera mais de 5 arquivos fora de `tasks/`. Os três últimos entram porque `portao-local.ts revisores` os pede pelo caminho dos arquivos alterados (`packages/shared/src/`, `apps/web/src/`), não porque a correção mexa em banco, em dado de pessoa ou em fila: ela é só a conferência de um campo do formulário e uma função pura. -->

## Sintoma

Na tela de aplicar à turma, "No papel", numa atividade de uma questão: "Versões" = 2 e só "Embaralhar questões" marcado. A tela não aponta erro, o pedido sai, e o diálogo mostra só a falha geral da API (`ENTRADA_INVALIDA`), sem dizer qual campo nem o que fazer. O mesmo com 2 questões e 3 ou 4 versões. Sem "Embaralhar alternativas", o número de ordens possíveis é n! (1 com uma questão, 2 com duas) e as versões têm de ser distintas entre si (Tech Spec §5, passo 1).

## Fora desta correção

Nada: não há tarefa em curso na árvore (o pedido diz "nenhum").

## Causa

`conferirAProvaNoPapel` (`prova-online.ts`) confere o formulário com `camposInvalidosDaProva` (a conferência compartilhada com a API), e essa conferência só olhava o intervalo de 1 a 4 e o "algum embaralhar com mais de uma versão". Ela não tinha de onde tirar o número de questões, e a tela também não o passava. A regra "versões acima das ordens distintas" é da Tech Spec desde 29/11, e a 3.0 a pôs na API (`ordensPossiveis`, em `distribuicao.ts`); a 11.0 construiu a tela antes, e a conferência da tela ficou sem ela.

## Teste que reproduz

- `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › onde a turma faz a prova (prova-no-papel, 11.0; RF1) › versões acima das ordens que o embaralhar permite (1 questão, 2 versões, só as questões embaralhadas) são erro do campo "Versões" antes do pedido; marcar as alternativas resolve e o pedido sai`: vermelho antes (`aria-invalid` ausente em "Versões", e o pedido saía), verde depois.
- `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › … › versões acima das ordens que o embaralhar permite: escolher menos versões também resolve, o erro sai e o pedido leva a versão nova` (o outro caminho do mesmo erro; verde desde que o primeiro caso ficou verde).
- `apps/web/src/areas/professor/atividades/prova-online.test.ts › … › com o número de questões da atividade, as versões acima das ordens que o embaralhar permite são erro do campo das versões, e nenhum pedido sai (techspec §5, passo 1)`, e `packages/shared/src/atividade/prova-no-papel.test.ts › … › com o número de questões, as versões acima das ordens distintas que o embaralhar permite são do campo `versoes`…`: vermelhos antes (a função e o texto não existiam; a conferência devolvia o pedido), verdes depois.

## Correção

A decisão do Arquiteto (29/11, `.processo/ordens/triagem-versoes-acima-das-ordens.md`, na `techspec.md` §4 e §5, passo 1): **a conta e a recusa têm um lugar só, o `packages/shared`**, com a semântica da 3.0 e sem teto (com `versoes` até 4, o número cheio é inócuo).

- `packages/shared/src/atividade/atividade-aplicada.ts`: `ordensPossiveis(questoes, embaralhar)` (n! só com as questões embaralhadas, 24 por questão com as alternativas, 1 sem embaralhar nada; a da 3.0, movida para cá) e o campo opcional `questoes` na conferência (`camposInvalidosDasVersoes`, extraída de `camposInvalidosDaProvaNoPapel` pelo limite de complexidade do lint): com ele, no papel, `versoes` acima das ordens é recusado como `versoes` (depois da conferência do embaralhar, para o erro de "sem embaralhar" continuar sendo do embaralhar). Sem `questoes`, a conferência é a de sempre. Exportada em `index.ts`.
- `apps/api/src/atividade/prova-no-papel/distribuicao.ts`: apaga a `ordensPossiveis` e o `fatorial` da 3.0 e importa a do `@educa/shared` (`ordensDasVersoes` continua recusando com `InvariantException` o que o aplicar já tinha recusado). O caso de `ordensPossiveis` de `distribuicao.test.ts` foi para o teste do `shared`.
- `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts`: a recusa do aplicar passa a ser `camposInvalidosDaProva({ ...pedido, questoes: alvo.questoes })`, com as questões do artefato lido com escopo (nunca as do corpo), no lugar da conta própria; o teste de integração da 3.0 (`aplicar-no-papel.int.test.ts › mais versões que ordens distintas`) já prova a recusa e a gravação de nada.
- `prova-online.ts`: `TEXTO_DAS_VERSOES_ACIMA_DAS_ORDENS` ("Esta prova tem poucas questões para tantas versões. Embaralhe também as alternativas ou escolha menos versões."), e `conferirAProva(formulario, questoes?)` o passa à conferência compartilhada; o erro cai no campo "Versões", antes do pedido.
- `AplicacaoDoArtefato.tsx`: passa `artefato.conteudo.questoes.length`.
- Os dois testes antigos de tela e o caso de e2e que aplicavam no papel com 2 ou 3 versões e só as questões embaralhadas, numa atividade de 1 e de 2 questões, passam a marcar também as alternativas: eram o caso do defeito.
- `docs/interface.md`: a frase da prova no papel. `techspec.md` §4 e §5 e `9_task.md` (Contexto necessário): a decisão do Arquiteto, levada neste commit.

## Mutações

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › com o número de questões, as versões acima das ordens distintas
  if (prova.versoes > 1 && !prova.embaralhar.questoes && !prova.embaralhar.alternativas) return ['embaralhar']
-  if (prova.questoes !== undefined && prova.versoes > ordensPossiveis(prova.questoes, prova.embaralhar)) return ['versoes']
  return []
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › com o número de questões, as versões acima das ordens distintas
-  if (prova.questoes !== undefined && prova.versoes > ordensPossiveis(prova.questoes, prova.embaralhar)) return ['versoes']
+  if (prova.versoes > ordensPossiveis(prova.questoes, prova.embaralhar)) return ['versoes']
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › com o número de questões, as versões acima das ordens distintas
-  if (prova.questoes !== undefined && prova.versoes > ordensPossiveis(prova.questoes, prova.embaralhar)) return ['versoes']
+  if (prova.questoes !== undefined && prova.versoes >= ordensPossiveis(prova.questoes, prova.embaralhar)) return ['versoes']
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › com o número de questões, as versões acima das ordens distintas
-  return (embaralhar.questoes ? fatorial(questoes) : 1) * (embaralhar.alternativas ? fatorial(ALTERNATIVAS_POR_QUESTAO) ** questoes : 1)
+  return (embaralhar.questoes ? 1 : 1) * (embaralhar.alternativas ? fatorial(ALTERNATIVAS_POR_QUESTAO) ** questoes : 1)
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › com o número de questões, as versões acima das ordens distintas
-  return (embaralhar.questoes ? fatorial(questoes) : 1) * (embaralhar.alternativas ? fatorial(ALTERNATIVAS_POR_QUESTAO) ** questoes : 1)
+  return (embaralhar.questoes ? fatorial(questoes) : 1) * (embaralhar.alternativas ? 1 : 1)
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › com o número de questões, as versões acima das ordens distintas
-  return (embaralhar.questoes ? fatorial(questoes) : 1) * (embaralhar.alternativas ? fatorial(ALTERNATIVAS_POR_QUESTAO) ** questoes : 1)
+  return (embaralhar.questoes ? fatorial(questoes) : 1) * (embaralhar.alternativas ? fatorial(ALTERNATIVAS_POR_QUESTAO) : 1)
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › com o número de questões, as versões acima das ordens distintas
  let produto = 1
-  for (let fator = 2; fator <= n; fator += 1) produto *= fator
+  for (let fator = 2; fator < n; fator += 1) produto *= fator
  return produto
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › de 1 a 4 versões, inteiras
- if (!versoesValidas(prova.versoes)) return ['versoes']
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › o corpo do papel válido passa, de 1 a 4 versões
- if (prova.versoes > 1 && !prova.embaralhar.questoes && !prova.embaralhar.alternativas) return ['embaralhar']
+ if (!prova.embaralhar.questoes && !prova.embaralhar.alternativas) return ['embaralhar']
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › de 1 a 4 versões, inteiras
- if (prova.versoes > 1 && !prova.embaralhar.questoes && !prova.embaralhar.alternativas) return ['embaralhar']
+ if (prova.versoes > 1 && !prova.embaralhar.alternativas) return ['embaralhar']
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › de 1 a 4 versões, inteiras
- if (prova.versoes > 1 && !prova.embaralhar.questoes && !prova.embaralhar.alternativas) return ['embaralhar']
+ if (prova.versoes > 1 && !prova.embaralhar.questoes) return ['embaralhar']
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › mais versões que ordens distintas
-      if (camposInvalidosDaProva({ ...pedido, questoes: alvo.questoes }).length > 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+      if (camposInvalidosDaProva({ ...pedido }).length > 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/prova-no-papel/aplicar-no-papel.int.test.ts › mais versões que ordens distintas
-      if (camposInvalidosDaProva({ ...pedido, questoes: alvo.questoes }).length > 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+      if (camposInvalidosDaProva({ ...pedido, questoes: alvo.questoes }).length > 1) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/distribuicao.ts
teste: apps/api/src/atividade/prova-no-papel/distribuicao.test.ts › mais versões que ordens possíveis
-  if (versoes > ordensPossiveis(total, embaralhar)) throw new InvariantException('mais versões que ordens possíveis')
+  if (false) throw new InvariantException('mais versões que ordens possíveis')
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/prova-online.ts
teste: apps/web/src/areas/professor/atividades/prova-online.test.ts › com o número de questões da atividade
-  const recusados = camposInvalidosDaProva({ ...prova, questoes })
+  const recusados = camposInvalidosDaProva(prova)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/prova-online.ts
teste: apps/web/src/areas/professor/atividades/prova-online.test.ts › as versões fora de 1 a 4
-  if (recusados.includes('versoes')) erros.versoes = camposInvalidosDaProva(prova).includes('versoes') ? TEXTO_DA_VERSAO_FORA : TEXTO_DAS_VERSOES_ACIMA_DAS_ORDENS
+  if (recusados.includes('versoes')) erros.versoes = TEXTO_DAS_VERSOES_ACIMA_DAS_ORDENS
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/prova-online.ts
teste: apps/web/src/areas/professor/atividades/prova-online.test.ts › com o número de questões da atividade
-  if (recusados.includes('versoes')) erros.versoes = camposInvalidosDaProva(prova).includes('versoes') ? TEXTO_DA_VERSAO_FORA : TEXTO_DAS_VERSOES_ACIMA_DAS_ORDENS
+  if (recusados.includes('versoes')) erros.versoes = TEXTO_DA_VERSAO_FORA
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/prova-online.ts
teste: apps/web/src/areas/professor/atividades/prova-online.test.ts › com o número de questões da atividade
-export function conferirAProva(formulario: FormularioDaProva | FormularioDaAplicacao, questoes?: number): { readonly erros: ErrosDaProva; readonly pedido?: PedidoDaProva } {
-  if ('modo' in formulario && formulario.modo === 'papel_foto') return conferirAProvaNoPapel(formulario, questoes)
+export function conferirAProva(formulario: FormularioDaProva | FormularioDaAplicacao, _questoes?: number): { readonly erros: ErrosDaProva; readonly pedido?: PedidoDaProva } {
+  if ('modo' in formulario && formulario.modo === 'papel_foto') return conferirAProvaNoPapel(formulario, undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/prova-online.ts
teste: apps/web/src/areas/professor/atividades/prova-online.test.ts › a duração e o tempo adicional que o formulário guarda não entram
-  if ('modo' in formulario && formulario.modo === 'papel_foto') return conferirAProvaNoPapel(formulario, questoes)
+  if ('modo' in formulario) return conferirAProvaNoPapel(formulario, questoes)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › versões acima das ordens que o embaralhar permite
-  const conferida = conferirAProva(formulario, artefato.conteudo.tipo === 'atividade_objetiva' ? artefato.conteudo.questoes.length : undefined)
+  const conferida = conferirAProva(formulario)
```

Sem bloco, com motivo: `'modo' in formulario`: a condição só estreita o tipo do TypeScript (`FormularioDaProva` não tem `modo`); sem ela, `formulario.modo` seria `undefined` em tempo de execução e a comparação seguinte daria o mesmo `false`, sem efeito observável.

Sem bloco, com motivo: `artefato.conteudo.tipo === 'atividade_objetiva'`: a condição só estreita o tipo do TypeScript (`conteudo` é uma união); o componente devolve `null` logo depois para o artefato que não é atividade objetiva, e nenhum caso renderiza `AplicacaoDoArtefato` com outro tipo, então trocá-la por `true` não tem efeito observável nos testes.

## Recomendações sem aplicar

Da ordem `.processo/ordens/2026-11-29-versoes-acima-das-ordens-na-tela-r2.md` (a da 1ª rodada, a divergência, está toda aqui; a linha de `TODO.md` é o Orquestrador quem registra, como a ordem diz).

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| frontend-reviewer 1ª e 2ª, revisor-geral 1ª e 2ª | `prova-online.ts`: `camposInvalidosDaProva` roda duas vezes só para escolher o texto do erro | recusada: o motivo está no documento da correção e os dois revisores o aceitam ("o custo é desprezível e a correção já registrou o motivo de não mexer") |
| frontend-reviewer 1ª e 2ª | `ALTERNATIVAS_POR_QUESTAO = 4` é piso: se a atividade passar a aceitar questão com menos de 4 alternativas, a conta com "Embaralhar alternativas" deixa de ser garantida | recusada: hoje a atividade objetiva tem sempre 4 (a constante é a mesma da conta); vira item se o PRD pedir questão com menos |
| frontend-reviewer 2ª | fotografar na validação a atividade de 1 questão, 2 versões, só "Embaralhar questões", a 360 px | destino: a validação do Validador (a vitrine não tem atividade objetiva) |
| infra-guardian 1ª | `break` em `ordensPossiveis` ao passar do teto | recusada: a função não tem mais teto e o laço é linear em questões, dá `Infinity` e nunca `NaN` (infra-guardian 2ª) |
| test-engineer 1ª e 2ª | um caso de tela com 2 questões e 3 versões; "escolher menos versões resolve" | recusada: a tela só repassa `questoes.length`, a unidade de `prova-online.test.ts` cobre o caso de 2 questões, e o de "menos versões" está nos dois testes de tela (test-engineer 2ª: "os dois caminhos que resolvem o erro" cobertos) |
| tenancy-guardian 2ª | um caso de integração que prove que `questoes` enviado no corpo do aplicar é recusado | `TODO.md` (o Orquestrador registra): é teste de integração em `apps/api` fora da correção; hoje o `strictObject` garante e o teste fixaria |
| revisor-geral 2ª | `3_task.md` linha 30 e as mutações das linhas 445 e 508-523 ainda apontam `ordensPossiveis` em `distribuicao.ts` e a conta antiga do service | destino: nota do Arquiteto na `3_task.md` (tarefa já pousada, e o "Revisões" é do hook); o Implementador diz que não tocou nesses blocos |
| conformidade, frontend, test-engineer, tenancy, infra, privacy 1ª e 2ª | a 3.0 passar `questoes` no aplicar da API, do artefato lido com escopo, com teste que prove a recusa de 1 questão com 2 versões | feito nesta correção (`atividade-aplicada.service.ts`) e coberto por `aplicar-no-papel.int.test.ts › mais versões que ordens distintas` |
| revisor-geral 3ª | `prova-no-papel.test.ts:153`: o comentário diz "como no papel que recusaria 2 versões", mas o caso online não leva `versoes`; escrever "o mesmo corpo, no papel e com 2 versões, seria recusado", ou tirar a comparação | sem aplicar: uma palavra de comentário; o Implementador pode acertá-la no commit sem pedir rodada, e o hook não a cobra (comentário em arquivo de teste) |
| test-engineer 3ª | o caso online não manda `versoes`: sozinho não prova que a conta de ordens não vale para a online (`undefined > …` dá `false`) | recusada: na online `versoes` presente já é recusado (`versoes` na linha 119 de `atividade-aplicada.ts`), então a conta não tem como pesar; o revisor diz que não bloqueia |
| test-engineer 3ª | a asserção `questoes: 171` não separa `Infinity` de `NaN`; quem garante o "nunca `NaN`" é `ordensPossiveis(171, …) toBe(Infinity)` | recusada: a linha que o garante está no mesmo caso; vira item se alguém mexer nela |
| revisor-geral 3ª | segue de pé: a nota do Arquiteto na `3_task.md` e o caso de integração com `questoes` no corpo do aplicar | já têm destino na tabela do documento (Arquiteto; `TODO.md`) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 10:54:07 | 2026-11-29 10:54:27 | `frontend-reviewer` | 1 | APROVADO | a383f9819f4b8d7ca |
| 2026-11-29 10:54:14 | 2026-11-29 10:54:36 | `conformidade-reviewer` | 1 | APROVADO | a2b5b3ae099049c73 |
| 2026-11-29 10:54:16 | 2026-11-29 10:54:40 | `tenancy-guardian` | 1 | APROVADO | a8e38f8a1dc0c4cb7 |
| 2026-11-29 10:54:18 | 2026-11-29 10:54:42 | `privacy-guardian` | 1 | APROVADO | a0982d9fdb1715982 |
| 2026-11-29 10:54:20 | 2026-11-29 10:54:43 | `infra-guardian` | 1 | APROVADO | a956681cfbcf01834 |
| 2026-11-29 10:54:12 | 2026-11-29 10:55:26 | `revisor-geral` | 1 | REPROVADO | ab290157da55ec6c9 |
| 2026-11-29 10:54:09 | 2026-11-29 10:55:43 | `test-engineer` | 1 | APROVADO | aaab92244e4be50e5 |
| 2026-11-29 14:32:26 | 2026-11-29 14:32:44 | `frontend-reviewer` | 2 | APROVADO | a80722a9a9066d176 |
| 2026-11-29 14:32:31 | 2026-11-29 14:33:05 | `conformidade-reviewer` | 2 | APROVADO | a23cddd2c77cd8d78 |
| 2026-11-29 14:32:36 | 2026-11-29 14:33:08 | `tenancy-guardian` | 2 | APROVADO | a441d1496efe7cdce |
| 2026-11-29 14:32:41 | 2026-11-29 14:33:09 | `privacy-guardian` | 2 | APROVADO | a7e59d5827418c89f |
| 2026-11-29 14:32:16 | 2026-11-29 14:33:11 | `revisor-geral` | 2 | APROVADO | ae339c542b1954662 |
| 2026-11-29 14:32:21 | 2026-11-29 14:33:19 | `test-engineer` | 2 | APROVADO | a36379f8b739d55ba |
| 2026-11-29 14:32:46 | 2026-11-29 14:34:00 | `infra-guardian` | 2 | APROVADO | abfaf6af0bdaec251 |
| 2026-11-29 14:46:41 | 2026-11-29 14:47:09 | `revisor-geral` | 3 | APROVADO | a62670b44d3c8a6f3 |
| 2026-11-29 14:46:32 | 2026-11-29 14:47:14 | `test-engineer` | 3 | APROVADO | adab741d70a57e4a6 |
