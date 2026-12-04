# Tarefa 1.0 — A regra da D88, o piso de 3 e a permissão, em código puro

**Funcionalidade:** atencao-na-turma · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

Os contratos das três rotas, a regra da D88 (`abaixoDaMetade`, `atividadesDevidas`), o piso de 3 (`pisoDeTres`) e o
recurso `atencao_na_turma` na matriz passam a existir, testados, para a API e a tela usarem.

## Contexto necessário

- `techspec.md` §1 (a atividade como unidade), §2, §4 (contratos, contagem projetada), §5 passos 2 e 3, §7b
- `prd.md` RF1, RF4, RF5 e §7 (bordas 1 e 4)
- `cenarios.md` §1 (as linhas de unidade), §2 (a matriz)
- `.claude/rules/10` (item 8), `20` (item 4), `70` (itens 2 e 7), `60` (item 11)
- `packages/shared/src/atividade/desempenho.ts`: o contrato vizinho, para o estilo (`strict`, contagens)
- `packages/shared/src/permissao/matriz.ts`: `desempenho_da_turma` (linha ~185 e os blocos por papel)

## Subtarefas

- [x] 1.1 — `packages/shared/src/atividade/atencao.ts`: `MINIMO_DE_ATIVIDADES_NA_HABILIDADE` (2),
  `MINIMO_DE_QUESTOES_NA_HABILIDADE` (4), `PISO_DA_TELA_PROJETADA` (3); `pisoDeTres(n)` (0 → 0; 1 e 2 → `'menos_de_3'`;
  ≥ 3 → n); `contagemProjetadaSchema`; os schemas das três rotas da §4, `.strict()`, com `truncada`. Exportar no
  `packages/shared/src/index.ts`
- [x] 1.2 — `matriz.ts`: recurso `atencao_na_turma`, ações `ler`, `ler_ficha`, `ler_evolucao`; professor
  `turma_vinculada`; coordenador, rede e aluno `nunca`
- [x] 1.3 — `packages/core/src/atividade/atencao.ts`: `abaixoDaMetade` (§5.2: por aluno e habilidade **com código**,
  `atividades ≥ 2`, `total ≥ 4`, `acertos × 2 < total`) e `atividadesDevidas` (§5.3: a atividade é devida quando alguma
  aplicação dela **fora das segundas chamadas** foi aplicada em ou depois de `desde` e nenhuma delas está aberta).
  Recebem dados, não leem banco. Exportar no `packages/core/src/index.ts`
- [x] 1.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/shared/src/atividade/atencao.ts` | novo |
| `packages/shared/src/atividade/atencao.test.ts` | novo |
| `packages/shared/src/index.ts` | alterado |
| `packages/shared/src/permissao/matriz.ts` | alterado |
| `packages/shared/src/permissao/matriz.test.ts` | alterado |
| `packages/core/src/atividade/atencao.ts` | novo |
| `packages/core/src/atividade/atencao.test.ts` | novo |
| `packages/core/src/index.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `abaixoDaMetade`: 3 de 8 em 2 atividades | unidade | entra | 2 atividades, não 1 | `packages/core/src/atividade/atencao.test.ts` › 3 de 8 em 2 atividades entra, com a soma |
| 3 de 8 em **1** atividade | unidade | não entra | mata `atividades ≥ 1` | idem › 3 de 8 em 1 atividade não entra; duas aplicações da mesma atividade contam como 1 atividade |
| 1 de 3 em 2 (3 questões) | unidade | não entra | mata `total ≥ 3` | idem › 1 de 3 em 2 atividades não entra: são só 3 questões |
| 2 de 4 em 2 | unidade | não entra (exatamente a metade) | mata `<=` | idem › 2 de 4 em 2 atividades não entra: é exatamente a metade |
| 1 de 4 em 2 | unidade | entra | o lado de dentro da fronteira | idem › 1 de 4 em 2 atividades entra |
| 0 de 6 em 3, código nulo | unidade | não vira motivo | mata tirar o filtro do nulo | idem › a questão sem habilidade não vira motivo: 0 de 6 em 3 atividades |
| `atividadesDevidas`: aplicada no mesmo instante de `desde` | unidade | devida (borda 4) | mata `>` no lugar de `>=` | idem › aplicada no mesmo instante em que o aluno entrou é devida |
| aplicada antes de `desde` | unidade | não devida | | idem › aplicada antes de o aluno entrar não é devida |
| original encerrada e adaptada aberta | unidade | não devida | mata ignorar a adaptada aberta | idem › original encerrada e adaptada aberta não é devida |
| original encerrada e segunda chamada aberta | unidade | devida (borda 1) | mata contar a segunda chamada como aberta | idem › original encerrada e segunda chamada aberta é devida |
| segunda chamada aplicada depois de `desde`, original antes | unidade | não devida | mata contar a data da segunda chamada | idem › segunda chamada aplicada depois de o aluno entrar, com a original antes, não torna devida |
| `pisoDeTres` 0, 1, 2, 3 | unidade | 0, `menos_de_3`, `menos_de_3`, 3 | mata `< 2` | `packages/shared/src/atividade/atencao.test.ts` › pisoDeTres com %s alunos é %s |
| `contagemProjetadaSchema` com 1 e com 2 | unidade | recusa | mata `z.number()` sem piso | idem › contagemProjetadaSchema recusa 1 e 2 |
| schema de `/evolucao` com `alunoId` ou `nome` | unidade | recusa (`strict`) | mata tirar o `.strict()` | idem › o schema de /evolucao recusa `%s` na resposta, na habilidade e no ponto |
| schema da ficha com `media` | unidade | recusa | | idem › o schema da ficha recusa `media` na resposta, no aluno, na habilidade, na atividade, na entrega e na contestação |
| schema de `/atencao` com `posicao`, `media` ou `cor` | unidade | recusa | | idem › o schema de /atencao recusa `%s` na resposta, no aluno e nos dois motivos |
| matriz: as nove células `nunca` (coordenador, rede, aluno × três ações) e as três `turma_vinculada` | unidade | a permissão | mata `nominal_auditado` à coordenação ou `agregado` à rede | `packages/shared/src/permissao/matriz.test.ts` › F6e, 1.0: `atencao_na_turma` é só do professor… |

## Como testar

- Função pura: copie `packages/core/src/atividade/situacao-da-contestacao.test.ts` (casos em tabela).
- Matriz: `packages/shared/src/permissao/matriz.test.ts`, os casos de `desempenho_da_turma`; acrescente as nove células,
  uma asserção por célula.
- Comando: `npx vitest run --project unidade packages/core/src/atividade/atencao.test.ts packages/shared/src/atividade/atencao.test.ts packages/shared/src/permissao/matriz.test.ts`.
- Armadilha (retro da F6d, causa 1): o `estado` da aplicação é uma união; decida por `switch` sem `default`, não por
  `!== 'aberta'`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

1. **Mutações:** cada condição, termo, limite, objeto estrito, enum e célula da matriz tem bloco; o que não tem está no começo de "Mutações".
2. **Texto na tela:** nenhum; a tarefa não tem tela.
3. **O que distingue:** cada linha da tabela tem o segundo dado, e entraram o aluno, a habilidade e a atividade que não se somam, e a adaptada aberta de antes de o aluno entrar.
4. **Checagem anterior:** funções puras; cada recusa de schema parte de um valor que o mesmo arquivo prova aceito.
5. **Resultado:** as asserções olham o que a função devolve e o que o schema aceita.
6. **Guarda nova:** nenhuma.
7. **Comentários:** dizem contrato e regra. Os da matriz e do topo de `shared/src/atividade/atencao.ts` nomeiam as rotas da Tech Spec §4, que esta tarefa não cria (são da 3.0 à 7.0), e o dizem como rotas da Tech Spec; nenhum afirma corte de teto ou piso aplicado pela API.
8. **Divergência:** só detalhe de contrato que a §4 não fixava; está na tabela e na §4.
9. **Peça que já existe:** `habilidadeSchema`, `acertoPorHabilidadeSchema`, `questaoContestadaSchema`, `alternativaContestadaSchema`, `SITUACOES_DA_CONTESTACAO` e `EstadoDeAtividadeAplicada`, importados. O `alunosAbaixoDaMetade` do desempenho é outra regra (sem os mínimos da D88) e não mudou.
10. **Concorrência:** nenhuma operação: nada lê nem grava.
11. **Isolamento:** sem repository nem consulta; o escopo dos fatos é da 3.0. Coluna "Caso" preenchida.
12. **Guardiões:** `tenancy`: rede `nunca`, sem consulta nova. `privacy`: DTOs estritos, `/evolucao` sem id nem nome de aluno, ficha sem justificativa nem quem decidiu, sem log. `conformidade`: sem nota, média, posição ou cor; só correção e entrega (D88); coordenação `nunca`. `infra`: sem fila, migration, rota nem consulta; os tetos de saída estão no contrato. `achados/indice.md`: a linha do schema de `/atencao` (10ª rodada do `test-engineer`) está na tabela.
13. **Medida:** nenhum número medido nesta tarefa.

## Fora do escopo desta tarefa

Banco e rotas (3.0 a 7.0); `envioDaTentativa` (2.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| Nomes e nulos de `entregas[]` e `contestacoes[]`, `desde: null` em quem saiu, `habilidade: null` aceita na ficha e ao menos um motivo por aluno em `/atencao` | a §4 não escrevia os campos, e o contrato precisa deles | `techspec.md` §4, "Nomes e nulos que a lista acima não escreve"; `cenarios.md` §1, o parágrafo dos contratos, depois da tabela |
| `matriz.expectativa.ts` alterado, fora dos arquivos previstos | a expectativa é a cópia à mão da matriz (RF17), e a célula nova entra nas duas | `cenarios.md` §2, a linha das nove células |

## Mutações

--faltando: 32 linhas (102 blocos, 1 motivo)

Os blocos de contrato trocam o objeto estrito por `z.object`, ou o limite por um mais frouxo, e rodam o caso que prova os dois lados. Sem bloco: as reexportações de
`packages/shared/src/index.ts` e `packages/core/src/index.ts` (guarda de compilação); os tipos (`z.infer`); `saiuDaTurma` e `truncada` (booleanos sem limite); os
`titulo`, `acertos` e `total` que reusam `tituloSchema`, `acertosSchema` e `totalSchema` (o limite é o do bloco de cada um); o `habilidade` nulo da ficha, herdado
de `acertoPorHabilidadeSchema`; o `switch` sem `default` de `estaAberta` (um estado novo na união não compila).

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › a questão sem habilidade não vira motivo
falha: toEqual([])
-     if (fato.codigo === null) continue
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › 3 de 8 em 2 atividades entra
-     const doAluno = porAluno.get(fato.alunoId) ?? new Map<string, SomaDaHabilidade>()
+     const doAluno = new Map<string, SomaDaHabilidade>()
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › 3 de 8 em 2 atividades entra
-     const soma = doAluno.get(fato.codigo) ?? { acertos: 0, total: 0, atividades: new Set<string>() }
+     const soma = { acertos: 0, total: 0, atividades: new Set<string>() }
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › não soma dois alunos
falha: toEqual([])
-     const doAluno = porAluno.get(fato.alunoId) ?? new Map<string, SomaDaHabilidade>()
-     porAluno.set(fato.alunoId, doAluno)
+     const doAluno = porAluno.get('') ?? new Map<string, SomaDaHabilidade>()
+     porAluno.set('', doAluno)
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › não soma duas habilidades
falha: toEqual([])
-     const soma = doAluno.get(fato.codigo) ?? { acertos: 0, total: 0, atividades: new Set<string>() }
-     doAluno.set(fato.codigo, soma)
+     const soma = doAluno.get('') ?? { acertos: 0, total: 0, atividades: new Set<string>() }
+     doAluno.set('', soma)
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › 3 de 8 em 2 atividades entra
-     soma.acertos += fato.acertos
+     soma.acertos = fato.acertos
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › 3 de 8 em 2 atividades entra
-     soma.total += fato.total
+     soma.total = fato.total
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › duas aplicações da mesma atividade contam como 1 atividade
falha: toEqual([])
-     soma.atividades.add(fato.atividadeId)
+     soma.atividades.add(`${fato.atividadeId}-${soma.total}`)
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › 3 de 8 em 1 atividade não entra
falha: toEqual([])
-           habilidade.atividades >= MINIMO_DE_ATIVIDADES_NA_HABILIDADE &&
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › 3 de 8 em 1 atividade não entra
falha: toEqual([])
- export const MINIMO_DE_ATIVIDADES_NA_HABILIDADE = 2
+ export const MINIMO_DE_ATIVIDADES_NA_HABILIDADE = 1
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › são só 3 questões
falha: toEqual([])
-           habilidade.total >= MINIMO_DE_QUESTOES_NA_HABILIDADE &&
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › são só 3 questões
falha: toEqual([])
- export const MINIMO_DE_QUESTOES_NA_HABILIDADE = 4
+ export const MINIMO_DE_QUESTOES_NA_HABILIDADE = 3
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › é exatamente a metade
falha: toEqual([])
-           habilidade.acertos * 2 < habilidade.total,
+           habilidade.acertos * 2 <= habilidade.total,
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › marca por aluno e por habilidade
-           habilidade.acertos * 2 < habilidade.total,
+           true,
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › aberta não é devida
falha: toEqual([])
-     case 'aberta':
-       return true
+     case 'aberta':
+       return false
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › aplicada no mesmo instante em que o aluno entrou é devida
-     case 'encerrada':
-       return false
+     case 'encerrada':
+       return true
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › original encerrada e segunda chamada aberta é devida
-     if (aplicacao.segundaChamadaDe !== null) continue
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › segunda chamada aplicada depois de o aluno entrar
falha: toEqual([])
-     if (aplicacao.segundaChamadaDe !== null) continue
+     if (aplicacao.segundaChamadaDe !== null && estaAberta(aplicacao.estado)) continue
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › aplicada no mesmo instante em que o aluno entrou é devida
-     if (aplicacao.aplicadaEm.getTime() >= desde.getTime()) aplicadasDesde.add(aplicacao.atividadeId)
+     if (aplicacao.aplicadaEm.getTime() > desde.getTime()) aplicadasDesde.add(aplicacao.atividadeId)
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › aplicada antes de o aluno entrar não é devida
falha: toEqual([])
-     if (aplicacao.aplicadaEm.getTime() >= desde.getTime()) aplicadasDesde.add(aplicacao.atividadeId)
+     aplicadasDesde.add(aplicacao.atividadeId)
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › original encerrada e adaptada aberta não é devida
falha: toEqual([])
-     if (estaAberta(aplicacao.estado)) abertas.add(aplicacao.atividadeId)
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › a aberta de antes de o aluno entrar também segura a atividade
falha: toEqual([])
-     if (estaAberta(aplicacao.estado)) abertas.add(aplicacao.atividadeId)
+     if (estaAberta(aplicacao.estado) && aplicacao.aplicadaEm >= desde) abertas.add(aplicacao.atividadeId)
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › aberta não é devida
falha: toEqual([])
-   return new Set([...aplicadasDesde].filter((atividadeId) => !abertas.has(atividadeId)))
+   return new Set(aplicadasDesde)
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › pisoDeTres com 0 alunos é 0
falha: toBe(projetada)
-   if (alunos === 0) return 0
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › pisoDeTres com 3 alunos é 3
falha: toBe(projetada)
-   return alunos < PISO_DA_TELA_PROJETADA ? 'menos_de_3' : alunos
+   return alunos <= PISO_DA_TELA_PROJETADA ? 'menos_de_3' : alunos
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › pisoDeTres com 2 alunos é menos_de_3
falha: toBe(projetada)
- export const PISO_DA_TELA_PROJETADA = 3
+ export const PISO_DA_TELA_PROJETADA = 2
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › na ficha, os ids são uuid
falha: comEntrega({ data: 'ontem' })
-   data: z.iso.datetime(),
+   data: z.string(),
    situacao: z.enum(SITUACOES_DA_ENTREGA_NA_FICHA),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › na ficha, os ids são uuid
falha: comEntrega({ enviadaEm: 'ontem' })
-   enviadaEm: z.iso.datetime().nullable(),
+   enviadaEm: z.string().nullable(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › na ficha, os ids são uuid
falha: comContestacao({ criadaEm: 'ontem' })
-   criadaEm: z.iso.datetime(),
+   criadaEm: z.string(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › na ficha, os ids são uuid
falha: comContestacao({ decididaEm: 'ontem' })
-   decididaEm: z.iso.datetime().nullable(),
+   decididaEm: z.string().nullable(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › na ficha, os ids são uuid
falha: desde: 'ontem'
-   desde: z.iso.datetime().nullable(),
+   desde: z.string().nullable(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › em /evolucao, o id do ponto é uuid
falha: comPonto({ data: 'ontem' })
-   data: z.iso.datetime(),
+   data: z.string(),
    alunosCorrigidos: contagemProjetadaSchema,
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › contagemProjetadaSchema recusa 1 e 2
falha: toBe(false)
- export const contagemProjetadaSchema = z.union([z.literal(0), z.number().int().min(PISO_DA_TELA_PROJETADA), z.literal('menos_de_3')])
+ export const contagemProjetadaSchema = z.union([z.literal(0), z.number().int(), z.literal('menos_de_3')])
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › contagemProjetadaSchema aceita 0, 3
falha: toBe(false)
- export const contagemProjetadaSchema = z.union([z.literal(0), z.number().int().min(PISO_DA_TELA_PROJETADA), z.literal('menos_de_3')])
+ export const contagemProjetadaSchema = z.union([z.literal(0), z.number().min(PISO_DA_TELA_PROJETADA), z.literal('menos_de_3')])
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › contagemProjetadaSchema aceita 0, 3
falha: toBe(true)
- export const contagemProjetadaSchema = z.union([z.literal(0), z.number().int().min(PISO_DA_TELA_PROJETADA), z.literal('menos_de_3')])
+ export const contagemProjetadaSchema = z.union([z.number().int().min(PISO_DA_TELA_PROJETADA), z.literal('menos_de_3')])
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › contagemProjetadaSchema aceita 0, 3
falha: toBe(true)
- export const contagemProjetadaSchema = z.union([z.literal(0), z.number().int().min(PISO_DA_TELA_PROJETADA), z.literal('menos_de_3')])
+ export const contagemProjetadaSchema = z.union([z.literal(0), z.number().int().min(PISO_DA_TELA_PROJETADA)])
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › em /atencao, os ids são uuid
falha: naoEnviou, titulo: ''
- const tituloSchema = z.string().min(1)
+ const tituloSchema = z.string()
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o motivo de habilidade exige a habilidade
falha: acertos: -1
- const acertosSchema = z.number().int().nonnegative()
+ const acertosSchema = z.number().int()
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o motivo de habilidade exige a habilidade
falha: total: 0
- const totalSchema = z.number().int().min(1)
+ const totalSchema = z.number().int()
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o schema de /atencao recusa
falha: comMotivo({ ...abaixo, ...mais })
-   z.strictObject({ tipo: z.literal('abaixo_da_metade'), habilidade: habilidadeSchema, acertos: acertosSchema, total: totalSchema, atividades: z.number().int().min(1) }),
+   z.object({ tipo: z.literal('abaixo_da_metade'), habilidade: habilidadeSchema, acertos: acertosSchema, total: totalSchema, atividades: z.number().int().min(1) }),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o motivo de habilidade exige a habilidade
falha: habilidade: null
-   z.strictObject({ tipo: z.literal('abaixo_da_metade'), habilidade: habilidadeSchema, acertos: acertosSchema, total: totalSchema, atividades: z.number().int().min(1) }),
+   z.strictObject({ tipo: z.literal('abaixo_da_metade'), habilidade: habilidadeSchema.nullable(), acertos: acertosSchema, total: totalSchema, atividades: z.number().int().min(1) }),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o motivo de habilidade exige a habilidade
falha: atividades: 0
-   z.strictObject({ tipo: z.literal('abaixo_da_metade'), habilidade: habilidadeSchema, acertos: acertosSchema, total: totalSchema, atividades: z.number().int().min(1) }),
+   z.strictObject({ tipo: z.literal('abaixo_da_metade'), habilidade: habilidadeSchema, acertos: acertosSchema, total: totalSchema, atividades: z.number().int() }),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o schema de /atencao recusa
falha: comMotivo({ ...naoEnviou, ...mais })
-   z.strictObject({ tipo: z.literal('nao_enviou'), atividadeId: z.uuid(), titulo: tituloSchema, encerradaEm: z.iso.datetime() }),
+   z.object({ tipo: z.literal('nao_enviou'), atividadeId: z.uuid(), titulo: tituloSchema, encerradaEm: z.iso.datetime() }),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › em /atencao, os ids são uuid
falha: atividadeId: 'p1'
-   z.strictObject({ tipo: z.literal('nao_enviou'), atividadeId: z.uuid(), titulo: tituloSchema, encerradaEm: z.iso.datetime() }),
+   z.strictObject({ tipo: z.literal('nao_enviou'), atividadeId: z.string(), titulo: tituloSchema, encerradaEm: z.iso.datetime() }),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › em /atencao, os ids são uuid
falha: encerradaEm: 'ontem'
-   z.strictObject({ tipo: z.literal('nao_enviou'), atividadeId: z.uuid(), titulo: tituloSchema, encerradaEm: z.iso.datetime() }),
+   z.strictObject({ tipo: z.literal('nao_enviou'), atividadeId: z.uuid(), titulo: tituloSchema, encerradaEm: z.string() }),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o schema de /atencao recusa
falha: comAtencao(mais)
- export const alunoEmAtencaoSchema = z.strictObject({ alunoId: z.uuid(), nome: z.string().min(1), motivos: z.array(motivoDeAtencaoSchema).min(1) })
+ export const alunoEmAtencaoSchema = z.object({ alunoId: z.uuid(), nome: z.string().min(1), motivos: z.array(motivoDeAtencaoSchema).min(1) })
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › em /atencao, os ids são uuid
falha: alunoId: 'aluno-1'
- export const alunoEmAtencaoSchema = z.strictObject({ alunoId: z.uuid(), nome: z.string().min(1), motivos: z.array(motivoDeAtencaoSchema).min(1) })
+ export const alunoEmAtencaoSchema = z.strictObject({ alunoId: z.string(), nome: z.string().min(1), motivos: z.array(motivoDeAtencaoSchema).min(1) })
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › em /atencao, os ids são uuid
falha: comAtencao({ nome: '' })
- export const alunoEmAtencaoSchema = z.strictObject({ alunoId: z.uuid(), nome: z.string().min(1), motivos: z.array(motivoDeAtencaoSchema).min(1) })
+ export const alunoEmAtencaoSchema = z.strictObject({ alunoId: z.uuid(), nome: z.string(), motivos: z.array(motivoDeAtencaoSchema).min(1) })
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › só entra na lista quem tem ao menos um motivo
falha: motivos: [] }
- export const alunoEmAtencaoSchema = z.strictObject({ alunoId: z.uuid(), nome: z.string().min(1), motivos: z.array(motivoDeAtencaoSchema).min(1) })
+ export const alunoEmAtencaoSchema = z.strictObject({ alunoId: z.uuid(), nome: z.string().min(1), motivos: z.array(motivoDeAtencaoSchema) })
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o schema de /atencao recusa
falha: { ...atencao, ...mais }
- export const atencaoDaTurmaResponseSchema = z.strictObject({ alunos: z.array(alunoEmAtencaoSchema).max(MAXIMO_DE_ALUNOS_NA_ATENCAO), truncada: z.boolean() })
+ export const atencaoDaTurmaResponseSchema = z.object({ alunos: z.array(alunoEmAtencaoSchema).max(MAXIMO_DE_ALUNOS_NA_ATENCAO), truncada: z.boolean() })
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › a lista vai até 200 alunos
falha: vezes(201, emAtencao)
- export const atencaoDaTurmaResponseSchema = z.strictObject({ alunos: z.array(alunoEmAtencaoSchema).max(MAXIMO_DE_ALUNOS_NA_ATENCAO), truncada: z.boolean() })
+ export const atencaoDaTurmaResponseSchema = z.strictObject({ alunos: z.array(alunoEmAtencaoSchema), truncada: z.boolean() })
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o schema da ficha recusa
falha: ...atividadeNaHabilidade, ...mais
- export const atividadeNaHabilidadeSchema = z.strictObject({ id: z.uuid(), titulo: tituloSchema, data: z.iso.datetime(), acertos: acertosSchema, total: totalSchema })
+ export const atividadeNaHabilidadeSchema = z.object({ id: z.uuid(), titulo: tituloSchema, data: z.iso.datetime(), acertos: acertosSchema, total: totalSchema })
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › na ficha, os ids são uuid
falha: ...atividadeNaHabilidade, id: 'p1'
- export const atividadeNaHabilidadeSchema = z.strictObject({ id: z.uuid(), titulo: tituloSchema, data: z.iso.datetime(), acertos: acertosSchema, total: totalSchema })
+ export const atividadeNaHabilidadeSchema = z.strictObject({ id: z.string(), titulo: tituloSchema, data: z.iso.datetime(), acertos: acertosSchema, total: totalSchema })
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › na ficha, os ids são uuid
falha: data: 'ontem'
- export const atividadeNaHabilidadeSchema = z.strictObject({ id: z.uuid(), titulo: tituloSchema, data: z.iso.datetime(), acertos: acertosSchema, total: totalSchema })
+ export const atividadeNaHabilidadeSchema = z.strictObject({ id: z.uuid(), titulo: tituloSchema, data: z.string(), acertos: acertosSchema, total: totalSchema })
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o schema da ficha recusa
falha: comHabilidadeNaFicha(mais)
- export const habilidadeNaFichaSchema = z.strictObject({ ...acertoPorHabilidadeSchema.shape, atividades: z.array(atividadeNaHabilidadeSchema).max(MAXIMO_DE_ATIVIDADES_NA_ATENCAO) })
+ export const habilidadeNaFichaSchema = z.object({ ...acertoPorHabilidadeSchema.shape, atividades: z.array(atividadeNaHabilidadeSchema).max(MAXIMO_DE_ATIVIDADES_NA_ATENCAO) })
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › a ficha vai até 60 habilidades
falha: vezes(201, atividadeNaHabilidade)
- export const habilidadeNaFichaSchema = z.strictObject({ ...acertoPorHabilidadeSchema.shape, atividades: z.array(atividadeNaHabilidadeSchema).max(MAXIMO_DE_ATIVIDADES_NA_ATENCAO) })
+ export const habilidadeNaFichaSchema = z.strictObject({ ...acertoPorHabilidadeSchema.shape, atividades: z.array(atividadeNaHabilidadeSchema) })
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o schema da ficha recusa
falha: comEntrega(mais)
- export const entregaNaFichaSchema = z.strictObject({
+ export const entregaNaFichaSchema = z.object({
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › na ficha, os ids são uuid
falha: comEntrega({ atividadeId: 'p1' })
  export const entregaNaFichaSchema = z.strictObject({
-   atividadeId: z.uuid(),
+   atividadeId: z.string(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › a entrega e a contestação só aceitam os valores das listas
falha: situacao: 'atrasada'
-   situacao: z.enum(SITUACOES_DA_ENTREGA_NA_FICHA),
+   situacao: z.string(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › a entrega e a contestação só aceitam os valores das listas
falha: correcao: 'pendente'
-   correcao: z.enum(CORRECOES_DA_ENTREGA_NA_FICHA).nullable(),
+   correcao: z.string().nullable(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › aceita a linha sem habilidade, a entrega sem hora
falha: enviadaEm: null, correcao: null
-   correcao: z.enum(CORRECOES_DA_ENTREGA_NA_FICHA).nullable(),
+   correcao: z.enum(CORRECOES_DA_ENTREGA_NA_FICHA),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › aceita a linha sem habilidade, a entrega sem hora
falha: enviadaEm: null, correcao: null
-   enviadaEm: z.iso.datetime().nullable(),
+   enviadaEm: z.iso.datetime(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › a contestação da ficha não leva a justificativa
falha: justificativa:
- export const contestacaoNaFichaSchema = z.strictObject({
+ export const contestacaoNaFichaSchema = z.object({
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › na ficha, os ids são uuid
falha: comContestacao({ atividadeId: 'p1' })
  export const contestacaoNaFichaSchema = z.strictObject({
-   atividadeId: z.uuid(),
+   atividadeId: z.string(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › a entrega e a contestação só aceitam os valores das listas
falha: questao: 0
-   questao: questaoContestadaSchema,
+   questao: z.number(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › a entrega e a contestação só aceitam os valores das listas
falha: alternativa: 4
-   alternativa: alternativaContestadaSchema,
+   alternativa: z.number(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › a entrega e a contestação só aceitam os valores das listas
falha: situacao: 'cancelada'
-   situacao: z.enum(SITUACOES_DA_CONTESTACAO),
+   situacao: z.string(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › aceita a ficha inteira e a de quem saiu da turma
-   decididaEm: z.iso.datetime().nullable(),
+   decididaEm: z.iso.datetime(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o schema da ficha recusa
falha: { ...ficha, ...mais }
- export const fichaDoAlunoResponseSchema = z.strictObject({
+ export const fichaDoAlunoResponseSchema = z.object({
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o schema da ficha recusa
falha: ...aluno, ...mais
-   aluno: z.strictObject({ id: z.uuid(), nome: z.string().min(1) }),
+   aluno: z.object({ id: z.uuid(), nome: z.string().min(1) }),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › na ficha, os ids são uuid
falha: ...aluno, id: 'aluno-1'
-   aluno: z.strictObject({ id: z.uuid(), nome: z.string().min(1) }),
+   aluno: z.strictObject({ id: z.string(), nome: z.string().min(1) }),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › na ficha, os ids são uuid
falha: ...aluno, nome: ''
-   aluno: z.strictObject({ id: z.uuid(), nome: z.string().min(1) }),
+   aluno: z.strictObject({ id: z.uuid(), nome: z.string() }),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › aceita a ficha inteira e a de quem saiu da turma
-   desde: z.iso.datetime().nullable(),
+   desde: z.iso.datetime(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › a ficha vai até 60 habilidades
falha: vezes(61, habilidadeNaFicha)
-   porHabilidade: z.array(habilidadeNaFichaSchema).max(MAXIMO_DE_HABILIDADES_NA_ATENCAO),
+   porHabilidade: z.array(habilidadeNaFichaSchema),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › a ficha vai até 60 habilidades
falha: vezes(201, entrega)
-   entregas: z.array(entregaNaFichaSchema).max(MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
+   entregas: z.array(entregaNaFichaSchema),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › a ficha vai até 60 habilidades
falha: vezes(701, contestacao)
-   contestacoes: z.array(contestacaoNaFichaSchema).max(MAXIMO_DE_CONTESTACOES_NA_FICHA),
+   contestacoes: z.array(contestacaoNaFichaSchema),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o schema de /evolucao recusa
falha: comPonto(mais)
- export const pontoDaEvolucaoSchema = z.strictObject({
+ export const pontoDaEvolucaoSchema = z.object({
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › em /evolucao, o id do ponto é uuid
falha: comPonto({ id: 'p1' })
  export const pontoDaEvolucaoSchema = z.strictObject({
-   id: z.uuid(),
+   id: z.string(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › nenhuma contagem de alunos de /evolucao aceita 1 ou 2
falha: comPonto({ alunosCorrigidos: alunos })
    data: z.iso.datetime(),
-   alunosCorrigidos: contagemProjetadaSchema,
+   alunosCorrigidos: z.number(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o schema de /evolucao recusa
falha: comLinha(mais)
- export const habilidadeNaEvolucaoSchema = z.strictObject({
+ export const habilidadeNaEvolucaoSchema = z.object({
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › aceita a habilidade com a soma e os pontos
-   habilidade: habilidadeSchema.nullable(),
+   habilidade: habilidadeSchema,
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › nenhuma contagem de alunos de /evolucao aceita 1 ou 2
falha: comLinha({ alunosCorrigidos: alunos })
    habilidade: habilidadeSchema.nullable(),
-   alunosCorrigidos: contagemProjetadaSchema,
+   alunosCorrigidos: z.number(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › nenhuma contagem de alunos de /evolucao aceita 1 ou 2
falha: comLinha({ alunosAbaixoDaMetade: alunos })
-   alunosAbaixoDaMetade: contagemProjetadaSchema.optional(),
+   alunosAbaixoDaMetade: z.number().or(z.string()).optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › aceita a habilidade com a soma e os pontos
-   alunosAbaixoDaMetade: contagemProjetadaSchema.optional(),
+   alunosAbaixoDaMetade: contagemProjetadaSchema,
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › aceita a habilidade com a soma e os pontos
    alunosCorrigidos: contagemProjetadaSchema,
-   acertos: acertosSchema.optional(),
-   total: totalSchema.optional(),
+   acertos: acertosSchema,
+   total: totalSchema,
  })
  export type PontoDaEvolucao = z.infer<typeof pontoDaEvolucaoSchema>
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › aceita a habilidade com a soma e os pontos
    alunosAbaixoDaMetade: contagemProjetadaSchema.optional(),
-   acertos: acertosSchema.optional(),
-   total: totalSchema.optional(),
+   acertos: acertosSchema,
+   total: totalSchema,
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › /evolucao vai até 60 habilidades
falha: vezes(201, ponto)
-   atividades: z.array(pontoDaEvolucaoSchema).max(MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
+   atividades: z.array(pontoDaEvolucaoSchema),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › o schema de /evolucao recusa
falha: { ...evolucao, ...mais }
- export const evolucaoDaTurmaResponseSchema = z.strictObject({
+ export const evolucaoDaTurmaResponseSchema = z.object({
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › em /evolucao, o id do ponto é uuid
falha: lotesAprovados: -1
-   lotesAprovados: z.number().int().nonnegative(),
+   lotesAprovados: z.number().int(),
```

```mutacao
arquivo: packages/shared/src/atividade/atencao.ts
teste: packages/shared/src/atividade/atencao.test.ts › /evolucao vai até 60 habilidades
falha: vezes(61, habilidadeDaTurma)
-   porHabilidade: z.array(habilidadeNaEvolucaoSchema).max(MAXIMO_DE_HABILIDADES_NA_ATENCAO),
+   porHabilidade: z.array(habilidadeNaEvolucaoSchema),
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › F6e, 1.0
falha: MATRIZ.coordenador.atencao_na_turma.ler)
  desempenho_da_turma: { ler: 'nominal_auditado' },
- atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
+ atencao_na_turma: { ler: 'nominal_auditado', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › F6e, 1.0
falha: MATRIZ.coordenador.atencao_na_turma.ler_ficha)
  desempenho_da_turma: { ler: 'nominal_auditado' },
- atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
+ atencao_na_turma: { ler: 'nunca', ler_ficha: 'nominal_auditado', ler_evolucao: 'nunca' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › F6e, 1.0
falha: MATRIZ.coordenador.atencao_na_turma.ler_evolucao)
  desempenho_da_turma: { ler: 'nominal_auditado' },
- atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
+ atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'nominal_auditado' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › F6e, 1.0
falha: MATRIZ.rede.atencao_na_turma.ler)
  desempenho_da_turma: { ler: 'nunca' },
- atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
+ atencao_na_turma: { ler: 'agregado', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
  tutor: { enviar_mensagem: 'nunca', ler_conversa: 'nunca', ler_memoria: 'nunca' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › F6e, 1.0
falha: MATRIZ.rede.atencao_na_turma.ler_ficha)
  desempenho_da_turma: { ler: 'nunca' },
- atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
+ atencao_na_turma: { ler: 'nunca', ler_ficha: 'agregado', ler_evolucao: 'nunca' },
  tutor: { enviar_mensagem: 'nunca', ler_conversa: 'nunca', ler_memoria: 'nunca' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › F6e, 1.0
falha: MATRIZ.rede.atencao_na_turma.ler_evolucao)
  desempenho_da_turma: { ler: 'nunca' },
- atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
+ atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'agregado' },
  tutor: { enviar_mensagem: 'nunca', ler_conversa: 'nunca', ler_memoria: 'nunca' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › F6e, 1.0
falha: MATRIZ.aluno.atencao_na_turma.ler)
  desempenho_da_turma: { ler: 'nunca' },
- atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
+ atencao_na_turma: { ler: 'proprio', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
  tutor: { enviar_mensagem: 'proprio', ler_conversa: 'proprio', ler_memoria: 'proprio' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › F6e, 1.0
falha: MATRIZ.aluno.atencao_na_turma.ler_ficha)
  desempenho_da_turma: { ler: 'nunca' },
- atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
+ atencao_na_turma: { ler: 'nunca', ler_ficha: 'proprio', ler_evolucao: 'nunca' },
  tutor: { enviar_mensagem: 'proprio', ler_conversa: 'proprio', ler_memoria: 'proprio' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › F6e, 1.0
falha: MATRIZ.aluno.atencao_na_turma.ler_evolucao)
  desempenho_da_turma: { ler: 'nunca' },
- atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
+ atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'proprio' },
  tutor: { enviar_mensagem: 'proprio', ler_conversa: 'proprio', ler_memoria: 'proprio' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › F6e, 1.0
falha: MATRIZ.professor.atencao_na_turma.ler)
- atencao_na_turma: { ler: 'turma_vinculada', ler_ficha: 'turma_vinculada', ler_evolucao: 'turma_vinculada' },
+ atencao_na_turma: { ler: 'unidade', ler_ficha: 'turma_vinculada', ler_evolucao: 'turma_vinculada' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › F6e, 1.0
falha: MATRIZ.professor.atencao_na_turma.ler_ficha)
- atencao_na_turma: { ler: 'turma_vinculada', ler_ficha: 'turma_vinculada', ler_evolucao: 'turma_vinculada' },
+ atencao_na_turma: { ler: 'turma_vinculada', ler_ficha: 'unidade', ler_evolucao: 'turma_vinculada' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: packages/shared/src/permissao/matriz.test.ts › F6e, 1.0
falha: MATRIZ.professor.atencao_na_turma.ler_evolucao)
- atencao_na_turma: { ler: 'turma_vinculada', ler_ficha: 'turma_vinculada', ler_evolucao: 'turma_vinculada' },
+ atencao_na_turma: { ler: 'turma_vinculada', ler_ficha: 'turma_vinculada', ler_evolucao: 'unidade' },
```

## Recomendações sem aplicar

A tabela da `.processo/ordens/1_task-r2.md`, que substitui a da `1_task-r1.md` e traz as linhas dela.

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | Na 3.0, todo dado de `abaixoDaMetade` e `atividadesDevidas` vem de repository com escopo do token, e o teste de isolamento quebra sem a cláusula de escola ou ano | Tarefa 3.0 (3.1 e o caso "§2 repository com escola ou ano trocados") |
| tenancy-guardian (1ª) | Na 5.0, conferir o `alunoId` da URL contra o vínculo do aluno com a turma, com o caso do aluno de outra turma da mesma escola | Tarefa 5.0 (a tabela dela já lista "aluno de outra turma" → `NAO_ENCONTRADO`) |
| infra-guardian (1ª) | O teste de medida inclui o pior caso permitido pelo contrato (ficha e `/evolucao`), em tamanho de resposta e p95; revisar os tetos se for grande demais | `TODO.md` (a medida da 4.3 é a de `/atencao`, 45 × 40) |
| infra-guardian (1ª) | `EXPLAIN` com índice por `escola_id`, métrica de latência e erro das três rotas, e cenário de carga se a 7.0 entrar no caminho quente da sala | `EXPLAIN` de `/atencao`: tarefa 4.0 (4.3). Métrica das três rotas e cenário de carga: `TODO.md` |
| conformidade-reviewer (1ª) | Teste de integração de que correção esperando o professor não entra nos motivos nem em `/evolucao` | Motivos: tarefa 3.0 (caso "um lote aprovado e um pendente"). `/evolucao`: `TODO.md`, para a 7.0, cuja tabela não lista o caso |
| conformidade-reviewer (1ª) | A AIA revisada antes de as rotas serem liberadas | Tarefa 12.0 (12.1 e 12.2) |
| conformidade-reviewer (1ª), privacy-guardian (1ª), test-engineer (1ª) | `motivos` sem `.max()` (em `/atencao` e na ficha) | `TODO.md`: o teto muda o contrato, e a lista de tetos da Tech Spec §4 não tem um para `motivos` |
| revisor-geral (1ª), privacy-guardian (1ª), test-engineer (1ª) | O schema de `/evolucao` recusar `acertos` e `total` com menos de 3 corrigidos, e `alunosAbaixoDaMetade` na linha `habilidade: null` | Muda o contrato. Tarefa 7.0 (7.2 e 7.3; casos "ponto com 2 corrigidos; com 3", "habilidade com um ponto de 2" e "questões sem habilidade"), com mutação para os dois casos, como o test-engineer pede |
| revisor-geral (1ª), privacy-guardian (1ª) | A ficha com `saiuDaTurma: true` exigir listas vazias e `desde` nulo no schema | Muda o contrato. Tarefa 5.0 (5.2; caso "transferido": `saiuDaTurma: true`, sem número) |
| revisor-geral (1ª), test-engineer (1ª) | `pisoDeTres` validar ou documentar entrada negativa ou não inteira | Recusada: a guarda muda o comportamento da função, e quem a chama passa uma contagem de alunos (Tech Spec §5, passo 6: "`pisoDeTres` em toda contagem") |
| privacy-guardian (1ª) | `docs/lgpd.md` dizer "calculado na leitura, nunca gravado", e a linha da contestação citar a ficha | Tarefa 12.0 (12.3) e tarefa 6.0 (a linha da contestação) |
| test-engineer (2ª) | Os seis blocos novos citarem o nome inteiro do teste, e não o prefixo | Recusada: o próprio revisor registra que o prefixo "na ficha, os ids são uuid" hoje é único no arquivo |
| revisor-geral (2ª) | O item 7 da autoconferência foi reescrito para caber nos comentários já escritos; se repetir, passar antes pelo dono da tarefa | Retrospectiva da funcionalidade: o revisor aceitou a troca e a registrou "para a retro" |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 15:28:33 | 2026-12-04 15:29:00 | `tenancy-guardian` | 1 | APROVADO | a810cd36999b32499 |
| 2026-12-04 15:28:40 | 2026-12-04 15:29:02 | `infra-guardian` | 1 | APROVADO | af8ca17f79d78a8af |
| 2026-12-04 15:28:44 | 2026-12-04 15:29:17 | `revisor-geral` | 1 | APROVADO | aa58bdeb5ba67abf8 |
| 2026-12-04 15:28:38 | 2026-12-04 15:29:18 | `conformidade-reviewer` | 1 | APROVADO | ac1095976f8dc3c24 |
| 2026-12-04 15:28:35 | 2026-12-04 15:29:26 | `privacy-guardian` | 1 | APROVADO | aa9f949364960235f |
| 2026-12-04 15:28:42 | 2026-12-04 15:30:16 | `test-engineer` | 1 | REPROVADO | a3946eaebc52a08e1 |
| 2026-12-04 15:47:42 | 2026-12-04 15:48:15 | `test-engineer` | 2 | APROVADO | ad4f96a2c1275671a |
| 2026-12-04 15:48:09 | 2026-12-04 15:48:31 | `revisor-geral` | 2 | APROVADO | a0ef8ca7e3a01dee2 |
