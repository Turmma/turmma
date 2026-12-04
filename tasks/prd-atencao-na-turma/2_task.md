# Tarefa 2.0 — A entrega lida por uma função só: `envioDaTentativa` no `packages/core`

**Funcionalidade:** atencao-na-turma · **Depende de:** 1.0
**Subagentes obrigatórios:** `infra-guardian`, `conformidade-reviewer`, `tenancy-guardian`, `privacy-guardian`
**Porte:** pequeno

## Objetivo

`envioDaTentativa` sai de `minha-atividade.service.ts` para o `packages/core`, sem mudar o que o aluno vê, para que a
atenção e a ficha (3.0, 4.0) digam "enviou" exatamente quando a tela do aluno diz "enviada".

## Contexto necessário

- `techspec.md` §5 passo 3 (a entrega) e §7b (a suspensão)
- `prd.md` §7, borda 1
- `revisao-spec.md`, rodadas 4 a 6: por que a entrega é esta função, e não `quemEnviou` nem a janela da rotina
- `.claude/rules/80` (item 6: o relógio da prova é o do servidor; a queda não conta como tempo do aluno)
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:40-68`: `limiteDaTentativaDoAluno`, `venceu`,
  `envioDaTentativa` e o docblock que diz os quatro casos
- `packages/shared/src/atividade/limite-da-tentativa.ts`: `limiteDaTentativa` (o limite efetivo, que fica onde está)

## Subtarefas

- [x] 2.1 — `packages/core/src/atividade/envio-da-tentativa.ts`: `envioDaTentativa(tentativa, estado, limite)` e
  `venceu`, com o docblock, **sem mudar o corpo**. Os tipos que ela pede (`EnvioDaTentativa` do `shared`, o estado da
  aplicação) vêm do `shared`, não de `apps/api`. Exportar no `packages/core/src/index.ts`
- [x] 2.2 — `minha-atividade.service.ts` importa do `core` e apaga a cópia
- [x] 2.3 — Teste estrutural: nenhum arquivo de `apps/` define `function envioDaTentativa` (a regra é uma função só)
- [x] 2.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/atividade/envio-da-tentativa.ts` | novo |
| `packages/core/src/atividade/envio-da-tentativa.test.ts` | novo |
| `packages/core/src/index.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` | alterado |
| `tools/guardas/envio-da-tentativa-unico.test.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| tentativa `envio = 'papel'` com `enviada_em` gravado | unidade | `{ enviadaEm: null, envio: 'papel' }` | a hora do banco existe e não sai | `envio-da-tentativa.test.ts › a da prova no papel diz papel e não diz a hora que o banco tem` |
| com `enviada_em` e `envio` nulo | unidade | `envio: 'aluno'`, a hora do banco | mata tirar o `?? 'aluno'` | `envio-da-tentativa.test.ts › a enviada sem outro envio na linha é a do aluno, com a hora do banco`; `› a enviada continua enviada depois do encerramento e do limite`; `› a enviada diz o envio que a linha guarda` |
| sem `enviada_em`, aplicação encerrada | unidade | `envio: 'encerramento'`, `enviadaEm: null` | o limite também venceu, e o encerramento vem antes | `envio-da-tentativa.test.ts › sem envio na aplicação encerrada é o encerramento, sem hora, mesmo com o limite vencido` |
| sem `enviada_em`, aberta, limite efetivo vencido | unidade | `enviadaEm` = o limite recebido, `envio: 'limite'` | o limite recebido é diferente do `limiteBaseEm` da tentativa | `envio-da-tentativa.test.ts › sem envio, aberta e com o limite vencido, a hora é o limite recebido, e não o limite base da tentativa`; `› aberta, 1 ms depois do limite já foi enviada` |
| aberta, `agora` igual ao limite | unidade | ainda não enviada | mata `>=` em `venceu` | `envio-da-tentativa.test.ts › aberta, no instante do limite ainda não foi enviada` |
| aberta, sem limite (`null`) | unidade | não enviada | | `envio-da-tentativa.test.ts › aberta e sem limite não foi enviada`; `› sem limite nada vence` |
| a tela do aluno igual | integração | `prova-online-aluno.int.test.ts` e `extensao.int.test.ts` verdes sem mudança | | os dois arquivos inteiros, sem mudança; `prova-online-aluno.int.test.ts › um minuto antes do limite grava; depois dele é TEMPO_ESGOTADO, sem linha; a vencida sem envio lê` |
| guarda: um `function envioDaTentativa` em `apps/api/src/…` | unidade | a guarda acusa | fixture com a cópia | `envio-da-tentativa-unico.test.ts › declaracao.ts é acusado, na linha da declaração`; `› nenhum arquivo de apps/ tem a sua cópia da entrega` |
| guarda: a cópia como `const envioDaTentativa = (…) =>` | unidade | a guarda acusa (quem contorna é acusado) | | `envio-da-tentativa-unico.test.ts › arrow.ts é acusado, na linha da declaração`, e as outras formas do mesmo `it.each` (expressão nomeada, método, método `#`, método de objeto literal, membro da classe, propriedade com arrow ou função); o vizinho legítimo em `› importar, chamar, reexportar, desestruturar e citar o nome não é cópia`; a pasta em `› a leitura alcança todo .ts e .tsx de apps/` |
| guarda: `packages/core/src/atividade/envio-da-tentativa.ts` some | unidade | a guarda reprova (o alvo não existe) | | `envio-da-tentativa-unico.test.ts › o arquivo da função apagado reprova, sem lançar`; a função renomeada, sem `export`, só reexportada ou trocada por tipo, e a tela do aluno sem o import, nos dois `it.each` de `o alvo some`; `› a função e a tela do aluno estão onde a guarda espera` |

## Como testar

- Unidade: copie a tabela de casos de `packages/shared/src/atividade/limite-da-tentativa.test.ts`; as datas são
  `new Date(...)` fixas, sem relógio de parede.
- Guarda: copie a forma de `tools/guardas/executor-so-na-bancada.test.ts` (varre arquivos e tem fixture de violação em
  `tools/guardas/__fixtures__/`); a exclusão é por caminho a partir da raiz.
- Comandos: `npx vitest run --project unidade packages/core/src/atividade/envio-da-tentativa.test.ts`;
  `npx vitest run --project unidade tools/guardas/envio-da-tentativa-unico.test.ts`;
  `npx vitest run --project integracao apps/api/src/atividade/prova-online-aluno.int.test.ts apps/api/src/atividade/extensao.int.test.ts`.
- Armadilha: o estado da aplicação é uma união; decida por `switch` sem `default` se mexer na forma.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

1. **Mutações:** cada condição e termo da função e da guarda tem bloco, mais a fiação (o import no serviço do aluno e a cópia posta de volta nele).
2. **Texto na tela:** nenhum; a tarefa não tem tela.
3. **O que distingue:** cada linha da tabela tem o segundo dado. Na guarda, a fixture mais provável é a cópia como era no serviço, e o vizinho legítimo (`legitimo.ts`) tem `import type` seguido do import real, reexportação, desestruturação e o nome em texto e em comentário. A exclusão é por caminho: `apps/api/src/dist/` é lida.
4. **Checagem anterior:** função pura; cada caso chega à cláusula pelo estado, pelo envio e pelo limite que passa. Na guarda, o pré-filtro por texto não responde antes: toda fixture cita o nome.
5. **Resultado:** as asserções olham o que a função devolve e o que a guarda acusa (arquivo e linha). A tela do aluno se prova pelos testes de integração, sem mudança.
6. **Guarda nova:** uma fixture por forma de declarar; falha quando a função some do arquivo dela ou a tela do aluno deixa de importá-la. Limite declarado no cabeçalho: cópia com outro nome passa.
7. **Comentários:** o docblock veio com a função; as referências ganharam o nome da spec de origem, e "a rotina que a grava de verdade é a 6.0" virou o encerramento (`registrarVencidas`), que fora da pasta daquela spec se lê.
8. **Divergência:** na tabela abaixo.
9. **Peça que já existe:** movida, não copiada. `EnvioDaTentativa` e `EstadoDeAtividadeAplicada` do `shared`; a leitura por AST segue `tools/guardas/escopo-dos-repositories.ts`.
10. **Concorrência:** nenhuma operação: nada lê nem grava.
11. **Isolamento:** nenhum repository nem consulta mudou. Coluna "Caso" preenchida.
12. **Guardiões:** `infra`: relógio do banco como antes, sem consulta nova, sem rota. `conformidade`: sem nota nem decisão sobre aluno; a regra de "enviou" é a mesma. `tenancy` e `privacy`: o serviço do aluno só troca a origem da função; sem DTO, log nem consulta nova. `achados/indice.md`: o limite recebido diferente do base (revisão da spec) está na tabela.
13. **Medida:** nenhum número da spec nesta tarefa.

## Fora do escopo desta tarefa

Ler extensões, quedas e pulso de cada aluno (4.0). `limiteDaTentativa` não muda.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| `envioDaTentativa` fica em `envio-da-tentativa.ts`, e não em `atencao.ts` | é o arquivo que os "Arquivos previstos" desta tarefa nomeiam; o mapa de módulos dizia `atencao.ts` | `techspec.md` §2, a linha de `atencao.ts`; `cenarios.md` §1, RF1, só diz `packages/core` |
| Arquivos fora dos previstos: a regra da guarda em `tools/guardas/envio-da-tentativa-unico.ts`, as fixtures e a linha dela no `docs/guia-do-desenvolvedor.md`. A guarda também exige o import do `core` na tela do aluno | o precedente que a tarefa manda copiar separa a regra do teste; o import é a linha do `cenarios.md` | `cenarios.md` §1, RF1, a linha "`minha-atividade.service.ts` importa `envioDaTentativa` do `packages/core`, sem cópia local"; `techspec.md` §2, a mesma linha |

## Mutações

--faltando: 40 linhas (47 blocos, 3 motivos)

Sem bloco: a reexportação de `packages/core/src/index.ts` (guarda de compilação) e o tipo `TentativaDoEnvio`. Os três termos sem bloco que os tire puramente:

- `limite !== null`: em `venceu`, o primeiro bloco o troca por `?? 0` (tirado sem troca, o `getTime` lançaria); em `envioDaTentativa` é repetido, porque `venceu(null)` já é falso, e só estreita o tipo.
- `(no) => ts.isFunctionDeclaration(no)`: o bloco "trocada por um tipo com o mesmo nome" o tira, com a conversão de tipo que o resto da linha passa a pedir.
- `ts.isImportSpecifier(no)`: o bloco "com o nome como import padrão" o tira, com a mesma conversão.

```mutacao
arquivo: packages/core/src/atividade/envio-da-tentativa.ts
teste: packages/core/src/atividade/envio-da-tentativa.test.ts › sem limite nada vence
falha: toBe(false)
-   return limite !== null && agora.getTime() > limite.getTime()
+   return agora.getTime() > (limite?.getTime() ?? 0)
```

```mutacao
arquivo: packages/core/src/atividade/envio-da-tentativa.ts
teste: packages/core/src/atividade/envio-da-tentativa.test.ts › no instante do limite ainda não foi enviada
falha: 'aberta', AGORA)
-   return limite !== null && agora.getTime() > limite.getTime()
+   return limite !== null
```

```mutacao
arquivo: packages/core/src/atividade/envio-da-tentativa.ts
teste: packages/core/src/atividade/envio-da-tentativa.test.ts › no instante do limite ainda não foi enviada
falha: 'aberta', AGORA)
-   return limite !== null && agora.getTime() > limite.getTime()
+   return limite !== null && agora.getTime() >= limite.getTime()
```

```mutacao
arquivo: packages/core/src/atividade/envio-da-tentativa.ts
teste: packages/core/src/atividade/envio-da-tentativa.test.ts › a da prova no papel diz papel
-   if (tentativa.envio === 'papel') return { enviadaEm: null, envio: 'papel' }
```

```mutacao
arquivo: packages/core/src/atividade/envio-da-tentativa.ts
teste: packages/core/src/atividade/envio-da-tentativa.test.ts › a enviada sem outro envio na linha é a do aluno
-   if (tentativa.enviadaEm !== null) return { enviadaEm: tentativa.enviadaEm, envio: tentativa.envio ?? 'aluno' }
```

```mutacao
arquivo: packages/core/src/atividade/envio-da-tentativa.ts
teste: packages/core/src/atividade/envio-da-tentativa.test.ts › a enviada sem outro envio na linha é a do aluno
-   if (tentativa.enviadaEm !== null) return { enviadaEm: tentativa.enviadaEm, envio: tentativa.envio ?? 'aluno' }
+   if (tentativa.enviadaEm !== null) return { enviadaEm: tentativa.enviadaEm, envio: tentativa.envio }
```

```mutacao
arquivo: packages/core/src/atividade/envio-da-tentativa.ts
teste: packages/core/src/atividade/envio-da-tentativa.test.ts › a enviada diz o envio que a linha guarda
-   if (tentativa.enviadaEm !== null) return { enviadaEm: tentativa.enviadaEm, envio: tentativa.envio ?? 'aluno' }
+   if (tentativa.enviadaEm !== null) return { enviadaEm: tentativa.enviadaEm, envio: 'aluno' }
```

```mutacao
arquivo: packages/core/src/atividade/envio-da-tentativa.ts
teste: packages/core/src/atividade/envio-da-tentativa.test.ts › sem envio na aplicação encerrada é o encerramento
-   if (estado === 'encerrada') return { enviadaEm: null, envio: 'encerramento' }
```

```mutacao
arquivo: packages/core/src/atividade/envio-da-tentativa.ts
teste: packages/core/src/atividade/envio-da-tentativa.test.ts › no instante do limite ainda não foi enviada
falha: 'aberta', AGORA)
-   if (limite !== null && venceu(limite, tentativa.agora)) return { enviadaEm: limite, envio: 'limite' }
+   if (limite !== null) return { enviadaEm: limite, envio: 'limite' }
```

```mutacao
arquivo: packages/core/src/atividade/envio-da-tentativa.ts
teste: packages/core/src/atividade/envio-da-tentativa.test.ts › a hora é o limite recebido
-   if (limite !== null && venceu(limite, tentativa.agora)) return { enviadaEm: limite, envio: 'limite' }
+   if (limite !== null && venceu(limite, tentativa.agora)) return { enviadaEm: tentativa.agora, envio: 'limite' }
```

```mutacao
arquivo: packages/core/src/atividade/envio-da-tentativa.ts
teste: apps/api/src/atividade/prova-online-aluno.int.test.ts › um minuto antes do limite grava; depois dele é TEMPO_ESGOTADO
-   if (limite !== null && venceu(limite, tentativa.agora)) return { enviadaEm: limite, envio: 'limite' }
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › a função e a tela do aluno estão onde a guarda espera
falha: alvosQueSumiram(raizRepositorio)
- import { QuedasDaApiRepository, DomainException, envioDaTentativa, GabaritoRepository, gabaritoCorrigidoEm, gabaritoDoArtefato, gabaritoDoLote, gabaritoEfetivo, requestSessao, venceu, type Database, type DatabaseTransaction } from '@educa/core'
+ import { QuedasDaApiRepository, DomainException, GabaritoRepository, gabaritoCorrigidoEm, gabaritoDoArtefato, gabaritoDoLote, gabaritoEfetivo, requestSessao, venceu, type Database, type DatabaseTransaction } from '@educa/core'
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › nenhum arquivo de apps/ tem a sua cópia da entrega
falha: copiasDaEntrega(arquivos)
- function situacao(lida: MinhaAtividadeLida, vencida: boolean): SituacaoDaMinhaAtividade {
+ function envioDaTentativa(): void {}
+ function situacao(lida: MinhaAtividadeLida, vencida: boolean): SituacaoDaMinhaAtividade {
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a lista do aluno acompanha a situação
-   if (lida.enviadaEm !== null || vencida) return 'enviada'
+   if (vencida) return 'enviada'
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-online-aluno.int.test.ts › a lista conta como vencida a tentativa em andamento sem extensão
-   if (lida.enviadaEm !== null || vencida) return 'enviada'
+   if (lida.enviadaEm !== null) return 'enviada'
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › metodo-privado.ts é acusado
- const NOMES_DA_COPIA: ReadonlySet<string | undefined> = new Set([NOME_DA_FUNCAO, `#${NOME_DA_FUNCAO}`])
+ const NOMES_DA_COPIA: ReadonlySet<string | undefined> = new Set([NOME_DA_FUNCAO])
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › propriedade-com-arrow.ts é acusado
- const ehFuncao = (valor: ts.Expression): boolean => ts.isArrowFunction(valor) || ts.isFunctionExpression(valor)
+ const ehFuncao = (valor: ts.Expression): boolean => ts.isFunctionExpression(valor)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › propriedade-com-funcao.ts é acusado
- const ehFuncao = (valor: ts.Expression): boolean => ts.isArrowFunction(valor) || ts.isFunctionExpression(valor)
+ const ehFuncao = (valor: ts.Expression): boolean => ts.isArrowFunction(valor)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › declaracao.ts é acusado
-   if (ts.isFunctionDeclaration(no) || ts.isFunctionExpression(no)) return temONome(no.name)
+   if (ts.isFunctionExpression(no)) return temONome(no.name)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › expressao-nomeada.ts é acusado
-   if (ts.isFunctionDeclaration(no) || ts.isFunctionExpression(no)) return temONome(no.name)
+   if (ts.isFunctionDeclaration(no)) return temONome(no.name)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › arrow.ts é acusado
-   if (ts.isVariableDeclaration(no) || ts.isMethodDeclaration(no) || ts.isPropertyDeclaration(no)) return temONome(no.name)
+   if (ts.isMethodDeclaration(no) || ts.isPropertyDeclaration(no)) return temONome(no.name)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › metodo.ts é acusado
-   if (ts.isVariableDeclaration(no) || ts.isMethodDeclaration(no) || ts.isPropertyDeclaration(no)) return temONome(no.name)
+   if (ts.isVariableDeclaration(no) || ts.isPropertyDeclaration(no)) return temONome(no.name)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › membro-da-classe.ts é acusado
-   if (ts.isVariableDeclaration(no) || ts.isMethodDeclaration(no) || ts.isPropertyDeclaration(no)) return temONome(no.name)
+   if (ts.isVariableDeclaration(no) || ts.isMethodDeclaration(no)) return temONome(no.name)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › importar, chamar, reexportar, desestruturar e citar o nome não é cópia
falha: fixtureComo('legitimo.ts'
-   if (ts.isPropertyAssignment(no)) return temONome(no.name) && ehFuncao(no.initializer)
+   if (ts.isPropertyAssignment(no)) return ehFuncao(no.initializer)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › importar, chamar, reexportar, desestruturar e citar o nome não é cópia
falha: fixtureComo('legitimo.ts'
-   if (ts.isPropertyAssignment(no)) return temONome(no.name) && ehFuncao(no.initializer)
+   if (ts.isPropertyAssignment(no)) return temONome(no.name)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › declaracao.ts é acusado
-   if (!arquivo.texto.includes(NOME_DA_FUNCAO)) return []
+   if (arquivo.texto.includes(NOME_DA_FUNCAO)) return []
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › declaracao.ts é acusado
-     if (declaraACopia(no)) copias.push(`${arquivo.caminho}:${String(fonte.getLineAndCharacterOfPosition(no.getStart(fonte)).line + 1)}`)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › trocada por um tipo com o mesmo nome
-   fonte.statements.some((no) => ts.isFunctionDeclaration(no) && temONome(no.name) && no.modifiers?.some((modificador) => modificador.kind === ts.SyntaxKind.ExportKeyword) === true)
+   fonte.statements.some((no) => temONome((no as ts.FunctionDeclaration).name) && (no as ts.FunctionDeclaration).modifiers?.some((modificador) => modificador.kind === ts.SyntaxKind.ExportKeyword) === true)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › a função renomeada no arquivo dela reprova
-   fonte.statements.some((no) => ts.isFunctionDeclaration(no) && temONome(no.name) && no.modifiers?.some((modificador) => modificador.kind === ts.SyntaxKind.ExportKeyword) === true)
+   fonte.statements.some((no) => ts.isFunctionDeclaration(no) && no.modifiers?.some((modificador) => modificador.kind === ts.SyntaxKind.ExportKeyword) === true)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › a função sem export no arquivo dela reprova
-   fonte.statements.some((no) => ts.isFunctionDeclaration(no) && temONome(no.name) && no.modifiers?.some((modificador) => modificador.kind === ts.SyntaxKind.ExportKeyword) === true)
+   fonte.statements.some((no) => ts.isFunctionDeclaration(no) && temONome(no.name))
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › com o import de um subcaminho do core
- const DO_CORE = /^@educa\/core$/u
+ const DO_CORE = /^@educa\/core/u
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › com o import de outro lugar
-     .some((declaracao) => DO_CORE.test((declaracao.moduleSpecifier as ts.StringLiteral).text) && declaracao.importClause?.isTypeOnly !== true && trazAFuncao(declaracao))
+     .some((declaracao) => declaracao.importClause?.isTypeOnly !== true && trazAFuncao(declaracao))
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › com o import só de tipo
-     .some((declaracao) => DO_CORE.test((declaracao.moduleSpecifier as ts.StringLiteral).text) && declaracao.importClause?.isTypeOnly !== true && trazAFuncao(declaracao))
+     .some((declaracao) => DO_CORE.test((declaracao.moduleSpecifier as ts.StringLiteral).text) && trazAFuncao(declaracao))
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › a tela do aluno sem o import reprova
-     .some((declaracao) => DO_CORE.test((declaracao.moduleSpecifier as ts.StringLiteral).text) && declaracao.importClause?.isTypeOnly !== true && trazAFuncao(declaracao))
+     .some((declaracao) => DO_CORE.test((declaracao.moduleSpecifier as ts.StringLiteral).text) && declaracao.importClause?.isTypeOnly !== true)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › com o nome como import padrão
- const trazAFuncao = (no: ts.Node): boolean => (ts.isImportSpecifier(no) && !no.isTypeOnly && temONome(no.propertyName ?? no.name)) || ts.forEachChild(no, trazAFuncao) === true
+ const trazAFuncao = (no: ts.Node): boolean => (!(no as ts.ImportSpecifier).isTypeOnly && temONome((no as ts.ImportSpecifier).propertyName ?? (no as ts.ImportSpecifier).name)) || ts.forEachChild(no, trazAFuncao) === true
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › com o nome só de tipo no import
- const trazAFuncao = (no: ts.Node): boolean => (ts.isImportSpecifier(no) && !no.isTypeOnly && temONome(no.propertyName ?? no.name)) || ts.forEachChild(no, trazAFuncao) === true
+ const trazAFuncao = (no: ts.Node): boolean => (ts.isImportSpecifier(no) && temONome(no.propertyName ?? no.name)) || ts.forEachChild(no, trazAFuncao) === true
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › com a função no core e a tela do aluno a importando de lá
- const trazAFuncao = (no: ts.Node): boolean => (ts.isImportSpecifier(no) && !no.isTypeOnly && temONome(no.propertyName ?? no.name)) || ts.forEachChild(no, trazAFuncao) === true
+ const trazAFuncao = (no: ts.Node): boolean => (ts.isImportSpecifier(no) && !no.isTypeOnly && temONome(no.name)) || ts.forEachChild(no, trazAFuncao) === true
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › com a função no core e a tela do aluno a importando de lá
- const trazAFuncao = (no: ts.Node): boolean => (ts.isImportSpecifier(no) && !no.isTypeOnly && temONome(no.propertyName ?? no.name)) || ts.forEachChild(no, trazAFuncao) === true
+ const trazAFuncao = (no: ts.Node): boolean => (ts.isImportSpecifier(no) && !no.isTypeOnly && temONome(no.propertyName ?? no.name))
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › o arquivo da função apagado reprova, sem lançar
falha: not.toThrow()
-   return existsSync(completo) && cumpre(arvoreDe({ caminho, texto: readFileSync(completo, 'utf8') }))
+   return cumpre(arvoreDe({ caminho, texto: readFileSync(completo, 'utf8') }))
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › a função renomeada no arquivo dela reprova
-   return existsSync(completo) && cumpre(arvoreDe({ caminho, texto: readFileSync(completo, 'utf8') }))
+   return existsSync(completo)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › o arquivo da função apagado reprova, sem lançar
-   if (!arquivoCumpre(raiz, CAMINHO_DA_FUNCAO, exportaAFuncao)) sumidos.push(CAMINHO_DA_FUNCAO)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › a tela do aluno sem o import reprova
-   if (!arquivoCumpre(raiz, CAMINHO_DO_ALUNO, importaDoCore)) sumidos.push(CAMINHO_DO_ALUNO)
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › a leitura alcança todo .ts e .tsx de apps/
- const GERADAS = /^apps\/[^/]+\/(?:dist|node_modules)$/u
+ const GERADAS = /\/(?:dist|node_modules)$/u
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › a leitura alcança todo .ts e .tsx de apps/
-       if (GERADAS.test(caminho)) continue
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › a leitura alcança todo .ts e .tsx de apps/
-       if (entrada.isDirectory()) percorrer(caminho)
+       if (entrada.isDirectory()) continue
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › a leitura alcança todo .ts e .tsx de apps/
-       else if (/\.tsx?$/u.test(entrada.name)) lidos.push({ caminho, texto: readFileSync(join(raiz, caminho), 'utf8') })
+       else if (/\.ts$/u.test(entrada.name)) lidos.push({ caminho, texto: readFileSync(join(raiz, caminho), 'utf8') })
```

```mutacao
arquivo: tools/guardas/envio-da-tentativa-unico.ts
teste: tools/guardas/envio-da-tentativa-unico.test.ts › a leitura alcança todo .ts e .tsx de apps/
-       else if (/\.tsx?$/u.test(entrada.name)) lidos.push({ caminho, texto: readFileSync(join(raiz, caminho), 'utf8') })
+       else lidos.push({ caminho, texto: readFileSync(join(raiz, caminho), 'utf8') })
```

## Recomendações sem aplicar

Da ordem da 1ª rodada; as cinco recomendações dela foram aplicadas.

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `privacy-guardian` 1ª | Quando 3.0 e 4.0 usarem a função, olhar na revisão se nenhum dos dois volta a calcular "enviou" por conta própria | Tarefas 3.0 (3.2) e 4.0 (4.2), que usam `envioDaTentativa` |
| `privacy-guardian` 1ª | A linha 140 do serviço do aluno chama `venceu(lida.limiteBaseEm, lida.agora)` com o limite base | Recusada: já era assim; é a pré-filtragem de `#vencidasSemEnvio`, cujo docblock diz que a extensão e a queda só andam o limite para a frente, e quem decide é o limite efetivo, nas linhas 150-151 |
| `conformidade-reviewer` 1ª | Na 3.0 e na 4.0, `envio = 'limite'` e `'encerramento'` aparecem ao professor como fato da entrega, sem virar sinal de comportamento nem soma por aluno | Tarefas 3.0 e 4.0, que têm o `conformidade-reviewer` entre os obrigatórios |
| `conformidade-reviewer` 1ª | O docblock cita `registrarVencidas`, e nenhuma guarda confere o nome | Recusada nesta tarefa: o nome citado existe hoje (`packages/core/src/atividade/encerramento.repository.ts:125`); o revisor a deixa para a retro, que lê `achados/` |
| `infra-guardian` 1ª | A atenção deve chamar `venceu` sempre com o limite efetivo de `limiteDaTentativa`, nunca com o base | Tarefa 4.0 (4.2) |
| `revisor-geral` 1ª | O caso que passa `limiteBaseEm` no objeto é documental, e o nome do teste promete mais do que a função consegue errar | Recusada: "Não é defeito", nas palavras do revisor; a diferença entre base e efetivo se prova em quem chama (linha seguinte) |
| `test-engineer` 1ª | A integração do limite base vencido com extensão precisa afirmar `enviadaEm` = base + 10 min | Tarefa 5.0, a ficha: a linha "limite base há 20 min, extensão vencida de 10" já pede isso; a lista é a 4.0 |
| `test-engineer` 1ª | `venceu` é exportado, e uma cópia local dele em `apps/` passaria pela guarda | `TODO.md` |
| `infra-guardian` 2ª | A pré-filtragem na linha 140 do serviço continua correta; na 4.0, a atenção chama `venceu` só com o limite efetivo de `limiteDaTentativa` | Tarefa 4.0 (4.2) |
| `infra-guardian` 2ª | As rotas da atenção (3.0, 4.0 e 7.0) precisam de métrica de latência e de erro, e do cenário de carga | `TODO.md`, item já registrado: "(atencao-na-turma, 1.0, infra-guardian, 1ª) Métrica de latência e erro das três rotas" |
| `conformidade-reviewer` 2ª | Na 3.0 e na 4.0, `envio = 'limite'` e `'encerramento'` chegam ao professor como fato da entrega, sem virar sinal de comportamento nem soma por aluno (regra 70, item 7; D88) | Tarefas 3.0 e 4.0, que têm o `conformidade-reviewer` entre os obrigatórios |
| `test-engineer` 2ª | O bloco de mutação cita `a lista do aluno acompanha a situação` por um prefixo do nome; citar o nome inteiro ou um prefixo mais longo | Recusada: nas palavras do revisor, o prefixo "hoje é único no arquivo" |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 16:20:46 | 2026-12-04 16:21:02 | `tenancy-guardian` | 1 | APROVADO | a91bc712e92ec9a71 |
| 2026-12-04 16:20:48 | 2026-12-04 16:21:09 | `privacy-guardian` | 1 | APROVADO | a3606655387a02013 |
| 2026-12-04 16:20:43 | 2026-12-04 16:21:09 | `conformidade-reviewer` | 1 | APROVADO | ad36c26d5ad16282a |
| 2026-12-04 16:20:41 | 2026-12-04 16:21:18 | `infra-guardian` | 1 | APROVADO | afe607e03263ffff0 |
| 2026-12-04 16:20:52 | 2026-12-04 16:21:36 | `revisor-geral` | 1 | APROVADO | ae803c1f2e0c54582 |
| 2026-12-04 16:20:50 | 2026-12-04 16:22:10 | `test-engineer` | 1 | APROVADO | a71c7ce9c4c44a8ee |
| 2026-12-04 16:38:16 | 2026-12-04 16:38:29 | `infra-guardian` | 2 | APROVADO | a89e0ea1de9fc79d4 |
| 2026-12-04 16:38:22 | 2026-12-04 16:38:35 | `tenancy-guardian` | 2 | APROVADO | a45bc9eb698e1af35 |
| 2026-12-04 16:38:19 | 2026-12-04 16:38:37 | `conformidade-reviewer` | 2 | APROVADO | a248d0324550f1b47 |
| 2026-12-04 16:38:26 | 2026-12-04 16:38:41 | `privacy-guardian` | 2 | APROVADO | aa818de4a17c78dd8 |
| 2026-12-04 16:38:32 | 2026-12-04 16:38:49 | `revisor-geral` | 2 | APROVADO | a298aafd2bc200572 |
| 2026-12-04 16:38:29 | 2026-12-04 16:39:01 | `test-engineer` | 2 | APROVADO | a11bba690dfe4340d |
