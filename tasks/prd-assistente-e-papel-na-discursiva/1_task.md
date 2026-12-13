# Tarefa 1.0 — Os contratos da F6f e o banco que recusa aprovar o papel com discursiva sem lançamento

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`, `privacy-guardian`
**Porte:** grande

## Objetivo

Os contratos da Tech Spec §3 e §4 existem em `packages/shared`, os leitores de hoje aceitam o formato novo, e a 0077 faz o banco recusar validar um lote no papel com discursiva sem lançamento.

## Contexto necessário

- `techspec.md` §3 (menos a 0078), §4, §7c ("Migration e volta")
- `prd.md` RF1, RF2, RF3, RF5, §7
- `cenarios.md` §1 (as linhas de esquema; RF5, o insert em `validacao_do_lote`), §2 ("parâmetros da atividade"), §3 ("Gatilho × descarte")
- `.claude/rules/10`, `70` (itens 1 e 2a), `80`
- Código: `packages/core/drizzle/0075_discursiva_e_redacao.sql` (o gatilho, linhas 95–109); `packages/shared/src/permissao/matriz.ts` (o bloco da prova no papel)

## Subtarefas

- [x] 1.1 — Os esquemas da §3: `citacao?`, `discursivas` e o peso, a união da proposta, `parametrosDaRubricaSchema`, `marcas: []`, todos estritos
- [x] 1.2 — Os contratos da §4: o `GET` e o `PUT` do lançamento, `discursivas?` nas folhas, `texto` nulo no `meu-diagnostico`, `JULGAMENTO_DE_TEXTO_DE_ALUNO`
- [x] 1.3 — A matriz: `discursivas.pdf` em `imprimir`, o `GET` do lançamento em `ver_folhas`, o `PUT` em `lancar`, a rota da rubrica
- [x] 1.4 — Os leitores de hoje compilam e leem o dado novo (a proposta `rubrica`, a `citacao`), sem mudar o que mostram
- [x] 1.5 — Migration `0077` e `docs/modelo-de-dados.md`
- [x] 1.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/shared/src/assistente/conteudo.ts` | alterado |
| `packages/shared/src/assistente/conversa.ts` | alterado |
| `packages/shared/src/assistente/rubrica.ts` | novo |
| `packages/shared/src/assistente/assistente.test.ts` | alterado |
| `packages/shared/src/assistente/discursiva.test.ts` | alterado |
| `packages/shared/src/atividade/prova-no-papel.ts` | alterado |
| `packages/shared/src/atividade/prova.ts` | alterado |
| `packages/shared/src/errors/error-code.ts` | alterado |
| `packages/shared/src/errors/messages.ts` | alterado |
| `packages/shared/src/permissao/matriz.ts` | alterado |
| `packages/shared/src/permissao/matriz.expectativa.ts` | alterado |
| `packages/shared/src/index.ts` | alterado |
| `packages/core/drizzle/0077_discursiva_no_papel.sql` | novo |
| `packages/core/drizzle/meta/_journal.json` | alterado |
| `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts` | alterado |
| `docs/modelo-de-dados.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF1 "O peso" | unidade | `quantidade + 5 × discursivas ≤ 20`, o problema em `quantidade` | 5+3 passa, 6+3 recusa, 15+1 passa | `packages/shared/src/assistente/assistente.test.ts › cada discursiva pesa 5 no teto de 20…` e `› o pedido de gerar leva o mesmo peso e continua estrito` |
| §1 RF1 "A `quantidade` ausente conta o padrão 5" | unidade | o padrão entra na conta; `discursivas` ausente vale 0 | `{ discursivas: 4 }`: `too_big` em `['discursivas']`, código e caminho afirmados | `assistente.test.ts › a \`quantidade\` ausente conta o padrão 5…` (os dois problemas: o teto das discursivas e o peso, que só passa de 20 porque o padrão 5 entra); `discursivas` ausente valendo 0, `› cada discursiva pesa 5…` (20 objetivas passam) |
| §1 RF2 "Redação sem gênero…" | unidade | os `refine` da rubrica | discursiva sem gênero passa; 3 nomes e `niveis: 4` recusa | `assistente.test.ts › a discursiva passa sem gênero nem critérios; a redação sem gênero é recusada`, `› os nomes dos níveis são tantos quantos os níveis…`, `› o enunciado vai até 1.200…`, `› o gênero vai até 80…` |
| §2 "parâmetros da atividade" | unidade | `escolaId` e `anoLetivoId` recusados nos três esquemas | sem o campo, passa | `assistente.test.ts › o pedido de gerar leva o mesmo peso e continua estrito` (atividade), `› escola e ano não vêm do cliente…` (rubrica) e `› a proposta de rubrica leva só a turma e a disciplina…` (proposta) |
| a união da proposta | unidade | a `rubrica` leva só `turmaId` e `disciplinaId` | a `rubrica` com `enunciado` recusa; a geradora com `discursivas` passa | `assistente.test.ts › a proposta de rubrica leva só a turma e a disciplina…`; o leitor da web, `apps/web/src/areas/professor/assistente/conversa.test.ts › a de rubrica, que ainda não tem cartão na tela, não abre nada` |
| os contratos | unidade | `texto: null` no `meu-diagnostico`; `niveis: null` no `PUT` | ausente difere de `null` | `packages/shared/src/assistente/discursiva.test.ts › no diagnóstico do papel o texto é nulo; sem o campo, é recusado`; `packages/shared/src/atividade/prova-no-papel.test.ts › o \`PUT\` aceita \`niveis\` nulo como em branco…`, `› o lançamento lido tem nível…`, `› a tela não recebe texto do aluno…`, `› a lista de folhas aceita a prova sem objetiva…` |
| §1 RF5 "Uma discursiva sem lançamento", no banco | integração, insert direto | o ramo `papel_foto` recusa a validação | mista q=3, d=2 com a **5** faltando; com ela lançada, passa | `packages/core/src/db/schema/discursiva.int.test.ts › na mista, cada discursiva de cada aluno do lote pede o lançamento…` e `› na mista, a primeira discursiva também é pedida…`; a leitura por chave, `› com outras provas no papel na mesma escola, o ramo lê a aplicação e o artefato do lote…`; com a prova aplicada e encerrada pela rota, `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › no papel, com a prova aplicada, as objetivas lançadas e encerradas pela rota e o resto por SQL…` |
| borda: redação e quem faltou | integração | q=0, d=1 bloqueia; sem `correcao`, não bloqueia | a versão noutra aplicação não conta | `discursiva.int.test.ts › na redação (nenhuma objetiva), a única discursiva bloqueia…`; quem faltou, `aprovar-com-discursiva.int.test.ts › no papel, com a prova aplicada…` |
| regressão do ramo online | integração | a 0075 segue recusando a pendência online | a mesma pendência no modo online | `discursiva.int.test.ts › resposta escrita sem correção segura a validação…` e `› a prova no papel só de objetivas valida sem lançamento nenhum, e a online com discursiva que ninguém escreveu também` |
| §3 "Gatilho × descarte" | integração, `esperarNaTrava` | o `FOR SHARE` do ramo | o descarte espera e é recusado, as duas transações abertas | `discursiva.int.test.ts › a versão que liberou a validação fica travada até o commit: o descarte espera a aprovação e é recusado` |
| matriz | unidade | as rotas novas só do professor da turma | coordenação, rede e aluno negados | `packages/shared/src/permissao/matriz.test.ts › as rotas novas da discursiva (rubrica, \`discursivas.pdf\`, o \`GET\` e o \`PUT\` do lançamento) são só do professor da turma` |

Sem log novo nem saída de modelo.

## Como testar

- Esquemas: `packages/shared/src/assistente/assistente.test.ts` (o estrito, linha 112) e `discursiva.test.ts`.
- Gatilho: `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › … uma discursiva pendente…` (149), com a aplicação no papel montada por `apps/api/test/atividade.fixture.ts` e insert direto (o papel com discursiva só aplica na 5.0).
- Corrida: `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`), sem `for share` no padrão.
- Comando: `npx vitest run packages/shared/src/` e `npx vitest run --project integracao apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts`.
- Armadilha: valor novo na união muda quem decide por exclusão (`grep -rn "\.ferramenta ==="`).

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

As rotas e os comandos (2.0 a 10.0): aqui só os contratos e a matriz. A 0078 é da 3.0.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| Os casos do gatilho ficam em `packages/core/src/db/schema/discursiva.int.test.ts`, além do de `aprovar-com-discursiva.int.test.ts`; o descarte que espera usa um ajudante local, não o `esperarNaTrava` | O banco de teste não reaplica uma migration já aplicada: a mutação da `0077` só alcança um banco montado na hora, que é o desse arquivo. `packages` não importa de `apps` | `techspec.md` §3; `cenarios.md`, fim do §1 |
| `citacao` entra também no contrato de escrita (`discursivaEscritaSchema`), e o serviço a recusa em qualquer corpo | 2.0 e 9.0 não mexem em `packages/shared`; aceitar sem conferir gravaria página inventada até o `PUT` conferir contra o artefato. Anotado na 2_task | `techspec.md` §3; `cenarios.md`, fim do §1 |
| `marcas: []` passa no contrato e o serviço recusa em qualquer prova | A condição "só sem objetiva" é da 6.0; sem a recusa agora, a lista vazia criaria tentativa sem resposta. Anotado na 6_task | `techspec.md` §3; `cenarios.md`, fim do §1 |
| `correcaoCega` de `aplicarAtividadeRequestSchema` perde o padrão `true` (o banco continua gravando `true` na online) | Com o padrão no contrato, a 5.0 não distingue o ausente do `true`, que no papel é recusado, e ela não toca `packages/shared`. Três asserções de contrato que esperavam o padrão mudaram (`atividade.test.ts`, `prova-online.test.ts`, `discursiva.test.ts`). Anotado na 5_task | `techspec.md` §4; `cenarios.md`, fim do §1 |
| `questoes` de `folhasResponseSchema` passa a aceitar 0 (o caso `questoesZero` de `prova-no-papel.test.ts` virou `questoesNegativa`) | Na prova só de discursivas ou de redação não há linha de folha, e a 6.0 não toca `packages/shared` | `techspec.md` §4; `cenarios.md`, fim do §1 |
| A matriz não ganha célula nem `matriz.expectativa.ts` e `prova.ts` mudam | As quatro rotas novas usam ações que já existem; o `texto` nulo é de `discursiva.ts` | `techspec.md` §4; `cenarios.md`, fim do §1 |

## Mutações

`--faltando: 0 linhas (45 blocos, 3 motivos)`

Sem bloco, com o motivo (são cinco cláusulas de escopo do ramo do papel que nenhum teste distingue, porque a chave já é
única e a FK prende a escola e o ano): `a."escola_id" = NEW."escola_id" AND a."ano_letivo_id" = NEW."ano_letivo_id"`,
`art."escola_id" = NEW."escola_id" AND art."ano_letivo_id" = NEW."ano_letivo_id"` e `d."escola_id" = NEW."escola_id"`
(regra 10: estão para a leitura descer pelo índice do escopo).

```mutacao
arquivo: packages/core/drizzle/0077_discursiva_no_papel.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › o ramo lê a aplicação e o artefato do lote
- WHERE a."escola_id" = NEW."escola_id" AND a."ano_letivo_id" = NEW."ano_letivo_id" AND a."id" = NEW."atividade_aplicada_id";
+ WHERE a."escola_id" = NEW."escola_id" AND a."ano_letivo_id" = NEW."ano_letivo_id";
```

```mutacao
arquivo: packages/core/drizzle/0077_discursiva_no_papel.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › o ramo lê a aplicação e o artefato do lote
- SELECT art."conteudo" INTO conteudo_do_artefato FROM "artefato" art WHERE art."escola_id" = NEW."escola_id" AND art."ano_letivo_id" = NEW."ano_letivo_id" AND art."id" = aplicacao."artefato_id";
+ SELECT art."conteudo" INTO conteudo_do_artefato FROM "artefato" art WHERE art."escola_id" = NEW."escola_id" AND art."ano_letivo_id" = NEW."ano_letivo_id";
```

```mutacao
arquivo: packages/core/drizzle/0077_discursiva_no_papel.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › na mista, cada discursiva de cada aluno do lote pede o lançamento
- objetivas := jsonb_array_length(conteudo_do_artefato -> 'questoes');
+ objetivas := 0;
```

```mutacao
arquivo: packages/core/drizzle/0077_discursiva_no_papel.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › na mista, cada discursiva de cada aluno do lote pede o lançamento
  WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."aluno_id" = do_lote."aluno_id" AND d."numero" = posicao
  FOR SHARE;
  IF NOT FOUND THEN
- RAISE EXCEPTION 'há discursiva do lote sem a correção do professor' USING ERRCODE = 'check_violation', CONSTRAINT = 'validacao_do_lote_discursivas_corrigidas', TABLE = TG_TABLE_NAME;
+ NULL;
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/shared/src/assistente/discursiva.test.ts › a discursiva gravada e a escrita levam a página do material, ou nenhuma; a citação incompleta é recusada
  /** A página do material de onde a IA tirou a questão (assistente-e-papel-na-discursiva; RF1, RF2). Ausente na escrita à mão e na rubrica sem trecho do material. */
- citacao: citacaoSchema.optional(),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › a `quantidade` ausente conta o padrão 5
    turmaId: z.uuid(),
    disciplinaId: z.uuid(),
    tema: z.string().trim().min(1).max(TAMANHO_MAXIMO_DO_TEMA),
    quantidade: z.number().int().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE).optional(),
-   discursivas: z.number().int().min(0).max(MAXIMO_DE_DISCURSIVAS_GERADAS).optional(),
+   discursivas: z.number().int().min(0).optional(),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › a `quantidade` ausente conta o padrão 5
-   const peso = (parametros.quantidade ?? QUESTOES_PADRAO_POR_ATIVIDADE) + PESO_DA_DISCURSIVA_NA_GERACAO * (parametros.discursivas ?? 0)
+   const peso = (parametros.quantidade ?? 0) + PESO_DA_DISCURSIVA_NA_GERACAO * (parametros.discursivas ?? 0)
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › cada discursiva pesa 5 no teto de 20
falha: toEqual([{ code: 'custom', path: ['quantidade'] }])
- export const PESO_DA_DISCURSIVA_NA_GERACAO = 5
+ export const PESO_DA_DISCURSIVA_NA_GERACAO = 4
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › cada discursiva pesa 5 no teto de 20
-   if (peso > MAXIMO_DE_ITENS_NA_ATIVIDADE) contexto.addIssue({ code: 'custom', path: ['quantidade'], message: 'as discursivas e as objetivas passam do teto da geração' })
+   if (peso >= MAXIMO_DE_ITENS_NA_ATIVIDADE) contexto.addIssue({ code: 'custom', path: ['quantidade'], message: 'as discursivas e as objetivas passam do teto da geração' })
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › a proposta de rubrica leva só a turma e a disciplina
falha: toBe(false)
- z.strictObject({ ferramenta: z.literal('rubrica'), parametros: z.strictObject({ turmaId: z.uuid(), disciplinaId: z.uuid() }) }),
+ z.strictObject({ ferramenta: z.literal('rubrica'), parametros: z.object({ turmaId: z.uuid(), disciplinaId: z.uuid() }) }),
```

```mutacao
arquivo: packages/shared/src/assistente/artefato.ts
teste: packages/shared/src/assistente/assistente.test.ts › o pedido de gerar leva o mesmo peso e continua estrito
falha: toBe(false)
- export const gerarComFerramentaRequestSchema = parametrosDeFerramentaSchema.safeExtend({ chaveEnvio: idempotencyKeySchema })
+ export const gerarComFerramentaRequestSchema = z.strictObject({ ...parametrosDeFerramentaSchema.shape, chaveEnvio: idempotencyKeySchema })
```

```mutacao
arquivo: packages/shared/src/assistente/rubrica.ts
teste: packages/shared/src/assistente/assistente.test.ts › escola e ano não vêm do cliente
falha: toBe(false)
- .strictObject({
+ .object({
    turmaId: z.uuid(),
    disciplinaId: z.uuid(),
```

```mutacao
arquivo: packages/shared/src/assistente/rubrica.ts
teste: packages/shared/src/assistente/assistente.test.ts › o gênero vai até 80
falha: toBe(false)
- criterios: z.array(criterioDaRubricaSchema.shape.nome).min(1).max(MAXIMO_DE_CRITERIOS_DA_RUBRICA).optional(),
+ criterios: z.array(criterioDaRubricaSchema.shape.nome).min(0).max(MAXIMO_DE_CRITERIOS_DA_RUBRICA).optional(),
```

```mutacao
arquivo: packages/shared/src/assistente/rubrica.ts
teste: packages/shared/src/assistente/assistente.test.ts › o gênero vai até 80
falha: toBe(false)
- niveis: z.number().int().min(MINIMO_DE_NIVEIS_DO_CRITERIO).max(MAXIMO_DE_NIVEIS_DO_CRITERIO),
+ niveis: z.number().int().min(1).max(MAXIMO_DE_NIVEIS_DO_CRITERIO),
```

```mutacao
arquivo: packages/shared/src/assistente/rubrica.ts
teste: packages/shared/src/assistente/assistente.test.ts › o enunciado vai até 1.200
falha: toEqual([false, false, false])
-   if (parametros.enunciado.length > MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA[parametros.formato]) recusar('enunciado', 'enunciado acima do teto do formato')
```

```mutacao
arquivo: packages/shared/src/assistente/rubrica.ts
teste: packages/shared/src/assistente/assistente.test.ts › a discursiva passa sem gênero nem critérios
-   if (parametros.formato === 'redacao' && parametros.genero === undefined) recusar('genero', 'a redação tem gênero')
+   if (parametros.genero === undefined) recusar('genero', 'a redação tem gênero')
```

```mutacao
arquivo: packages/shared/src/assistente/rubrica.ts
teste: packages/shared/src/assistente/assistente.test.ts › a discursiva passa sem gênero nem critérios
-   if (parametros.formato === 'redacao' && parametros.genero === undefined) recusar('genero', 'a redação tem gênero')
+   if (parametros.formato === 'redacao') recusar('genero', 'a redação tem gênero')
```

```mutacao
arquivo: packages/shared/src/assistente/rubrica.ts
teste: packages/shared/src/assistente/assistente.test.ts › a discursiva passa sem gênero nem critérios
-   if (parametros.nomesDosNiveis !== undefined && parametros.nomesDosNiveis.length !== parametros.niveis) recusar('nomesDosNiveis', 'um nome para cada nível')
+   if (parametros.nomesDosNiveis === undefined || parametros.nomesDosNiveis.length !== parametros.niveis) recusar('nomesDosNiveis', 'um nome para cada nível')
```

```mutacao
arquivo: packages/shared/src/assistente/rubrica.ts
teste: packages/shared/src/assistente/assistente.test.ts › os nomes dos níveis são tantos quantos os níveis
-   if (parametros.nomesDosNiveis !== undefined && parametros.nomesDosNiveis.length !== parametros.niveis) recusar('nomesDosNiveis', 'um nome para cada nível')
+   if (parametros.nomesDosNiveis !== undefined) recusar('nomesDosNiveis', 'um nome para cada nível')
```

```mutacao
arquivo: packages/shared/src/assistente/rubrica.ts
teste: packages/shared/src/assistente/assistente.test.ts › escola e ano não vêm do cliente
falha: toBe(false)
- export const gerarRubricaRequestSchema = parametrosDaRubricaSchema.safeExtend({ chaveEnvio: idempotencyKeySchema })
+ export const gerarRubricaRequestSchema = z.strictObject({ ...parametrosDaRubricaSchema.shape, chaveEnvio: idempotencyKeySchema })
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a posição vai de 1 a 20 e não se repete
    .array(z.strictObject({ posicao: posicaoNoCadernoSchema, marca: marcaDaFolhaSchema }))
-   .refine(semPosicaoRepetida),
+   .min(1)
+   .refine(semPosicaoRepetida),
  substituir: z.boolean().default(false),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a lista de folhas aceita a prova sem objetiva
falha: toBe(false)
- discursivas: z.strictObject({ lancadas: z.number().int().nonnegative(), total: z.number().int().min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE) }).optional(),
+ discursivas: z.strictObject({ lancadas: z.number().int().nonnegative(), total: z.number().int().min(0).max(MAXIMO_DE_ITENS_NA_ATIVIDADE) }).optional(),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a lista de folhas aceita a prova sem objetiva
- questoes: z.number().int().min(0).max(MAXIMO_DE_LINHAS_DA_FOLHA),
+ questoes: z.number().int().min(1).max(MAXIMO_DE_LINHAS_DA_FOLHA),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › o lançamento lido tem nível
falha: toBe(false)
- export const correcaoDaDiscursivaNoPapelSchema = correcaoDiscursivaSchema.pick({ niveis: true, devolutiva: true, aprovada: true }).extend({ versao: z.number().int().min(1) })
+ export const correcaoDaDiscursivaNoPapelSchema = correcaoDiscursivaSchema.pick({ niveis: true, devolutiva: true, aprovada: true }).extend({ versao: z.number().int().min(0) })
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a tela não recebe texto do aluno
falha: toBe(false)
- aluno: z.strictObject({ id: z.uuid(), nome: z.string().min(1) }),
+ aluno: z.strictObject({ id: z.uuid(), nome: z.string() }),
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a tela não recebe texto do aluno
falha: toBe(false)
- .array(z.strictObject({ numero: z.number().int().min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE), questao: questaoParaCorrigirSchema, correcao: correcaoDaDiscursivaNoPapelSchema.optional() }))
+ .array(z.strictObject({ numero: z.number().int().min(1), questao: questaoParaCorrigirSchema, correcao: correcaoDaDiscursivaNoPapelSchema.optional() }))
```

```mutacao
arquivo: packages/shared/src/atividade/prova-no-papel.ts
teste: packages/shared/src/atividade/prova-no-papel.test.ts › a tela não recebe texto do aluno
falha: toBe(false)
    .array(z.strictObject({ numero: z.number().int().min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE), questao: questaoParaCorrigirSchema, correcao: correcaoDaDiscursivaNoPapelSchema.optional() }))
-   .max(MAXIMO_DE_ITENS_NA_ATIVIDADE),
+   ,
```

```mutacao
arquivo: packages/shared/src/atividade/discursiva.ts
teste: packages/shared/src/assistente/discursiva.test.ts › no diagnóstico do papel o texto é nulo
  /** Nulo na prova no papel: a resposta está na folha, e o texto não entra no sistema (assistente-e-papel-na-discursiva; RF5). */
- texto: z.string().nullable(),
+ texto: z.string(),
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/assistente/discursiva.test.ts › aplicar traz a rubrica à mostra por padrão
- correcaoCega: z.boolean().optional(),
+ correcaoCega: z.boolean().default(true),
```

```mutacao
arquivo: packages/core/src/error/domain.exception.ts
teste: packages/core/src/error/domain.exception.test.ts › o enunciado que pede julgamento de texto de aluno é 422
- JULGAMENTO_DE_TEXTO_DE_ALUNO: 422,
+ JULGAMENTO_DE_TEXTO_DE_ALUNO: 500,
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › a `citacao` no corpo é ENTRADA_INVALIDA nas duas rotas
- if (escritas.some((escrita) => escrita.citacao !== undefined)) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › o corpo fora do contrato é `400` e nada é gravado
- if (pedido.marcas.length === 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/conversa.ts
teste: apps/web/src/areas/professor/assistente/conversa.test.ts › a de rubrica, que ainda não tem cartão na tela, não abre nada
falha: toBeUndefined()
- if (proposta.ferramenta === 'rubrica') return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/conversa.ts
teste: apps/web/src/areas/professor/assistente/conversa.test.ts › a da atividade abre com a turma, o tema e a quantidade entendidos
- return { ferramenta, iniciais: { turma: valorDoContexto(parametros.turmaId, parametros.disciplinaId), tema: parametros.tema, ...(parametros.quantidade === undefined ? {} : { quantidade: parametros.quantidade }) } }
+ return { ferramenta, iniciais: { turma: valorDoContexto(parametros.turmaId, parametros.disciplinaId), tema: parametros.tema, quantidade: parametros.quantidade } }
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › só "Usar a ferramenta" abre o cartão
- if (cartaoNovo !== undefined) openCartaoNaConversa(cartaoNovo)
+ if (cartaoNovo === undefined) openCartaoNaConversa(cartaoNovo)
```

```mutacao
arquivo: packages/core/drizzle/0077_discursiva_no_papel.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › na mista, cada discursiva de cada aluno do lote pede o lançamento
- CREATE OR REPLACE FUNCTION "exigir_discursivas_do_lote_corrigidas"() RETURNS trigger LANGUAGE plpgsql AS $$
+ CREATE OR REPLACE FUNCTION "exigir_discursivas_do_lote_corrigidas_sem_gatilho"() RETURNS trigger LANGUAGE plpgsql AS $$
```

```mutacao
arquivo: packages/core/drizzle/0077_discursiva_no_papel.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › a prova no papel só de objetivas valida sem lançamento nenhum
- IF aplicacao."modo" = 'papel_foto' THEN
+ IF aplicacao."modo" IS NOT NULL THEN
```

```mutacao
arquivo: packages/core/drizzle/0077_discursiva_no_papel.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › a prova no papel só de objetivas valida sem lançamento nenhum
- discursivas := coalesce(jsonb_array_length(conteudo_do_artefato -> 'discursivas'), 0);
+ discursivas := jsonb_array_length(conteudo_do_artefato -> 'discursivas');
```

```mutacao
arquivo: packages/core/drizzle/0077_discursiva_no_papel.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › a única discursiva bloqueia
- SELECT c."aluno_id" FROM "correcao" c WHERE c."escola_id" = NEW."escola_id" AND c."entrega_id" = NEW."entrega_id"
+ SELECT c."aluno_id" FROM "correcao" c WHERE c."escola_id" = NEW."escola_id"
```

```mutacao
arquivo: packages/core/drizzle/0077_discursiva_no_papel.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › na mista, a primeira discursiva também é pedida
- FOR posicao IN objetivas + 1 .. objetivas + discursivas LOOP
+ FOR posicao IN objetivas + 2 .. objetivas + discursivas LOOP
```

```mutacao
arquivo: packages/core/drizzle/0077_discursiva_no_papel.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › na mista, cada discursiva de cada aluno do lote pede o lançamento
- FOR posicao IN objetivas + 1 .. objetivas + discursivas LOOP
+ FOR posicao IN objetivas + 1 .. objetivas + discursivas - 1 LOOP
```

```mutacao
arquivo: packages/core/drizzle/0077_discursiva_no_papel.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › a única discursiva bloqueia
- WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."aluno_id" = do_lote."aluno_id" AND d."numero" = posicao
+ WHERE d."escola_id" = NEW."escola_id" AND d."aluno_id" = do_lote."aluno_id" AND d."numero" = posicao
```

```mutacao
arquivo: packages/core/drizzle/0077_discursiva_no_papel.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › na mista, cada discursiva de cada aluno do lote pede o lançamento
- WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."aluno_id" = do_lote."aluno_id" AND d."numero" = posicao
+ WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."numero" = posicao
```

```mutacao
arquivo: packages/core/drizzle/0077_discursiva_no_papel.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › na mista, a primeira discursiva também é pedida
- WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."aluno_id" = do_lote."aluno_id" AND d."numero" = posicao
+ WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."aluno_id" = do_lote."aluno_id"
```

```mutacao
arquivo: packages/core/drizzle/0077_discursiva_no_papel.sql
teste: packages/core/src/db/schema/discursiva.int.test.ts › a versão que liberou a validação fica travada até o commit: o descarte espera a aprovação
falha: toBe(false)
  WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."aluno_id" = do_lote."aluno_id" AND d."numero" = posicao
- FOR SHARE;
+ ;
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` 1ª | teste de esquema das chaves compostas `atividade_aplicada → artefato` e `validacao_do_lote → atividade_aplicada`, "se ainda não existir um" | recusada: já existe, em `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` (as duas FKs nas linhas 107 e 152; provadas em 463, 634 e 646) |
| `tenancy-guardian` 1ª; `test-engineer` 1ª | teste de troca de id e de permissão por objeto das rotas novas; vínculo confirmado na rubrica | tarefas 4.0 (`rubrica/gerar`) e 7.0 (`GET`/`PUT` do lançamento) |
| `conformidade-reviewer` 1ª | não somar níveis num total nem mostrar o nome do nível como pontuação | tarefas 12.0 (tela do lançamento) e 13.0 (tela do aluno) |
| `conformidade-reviewer` 1ª | a rubrica gerada entra pendente, com aprovação registrada e rejeição | tarefa 4.0 |
| `infra-guardian` 1ª | recusar `marcas` vazia antes da transação | recusada: muda a ordem das recusas (hoje o id de outra escola cai no "não encontrado" antes de olhar a lista, como o `tenancy-guardian` registrou), e a 6.0 passa a precisar da leitura, como o próprio revisor diz |
| `privacy-guardian` 1ª | registrar os dois esquemas do lançamento em `contracts.test.ts`, com `aluno.nome` declarado | tarefa 7.0 |
| `privacy-guardian` 1ª | `docs/lgpd.md`: o `enunciado` do cartão Rubrica vai ao provedor | tarefa 4.0 |
| `privacy-guardian` 1ª | `docs/lgpd.md`: no papel, `cega` é sempre `false` e a origem é a folha | tarefa 8.0 |
| `revisor-geral` 1ª | a proposta `rubrica` mostraria o botão sem abrir o cartão | tarefa 10.0 |
| `revisor-geral` 1ª | `discursivas` aceito em `plano_de_aula`: recusar ou ignorar de propósito, com teste | tarefa 2.0 |
| `revisor-geral` 1ª | ajudante único para `atePararNaTravaOuTerminar` e `esperarNaTrava` | recusada por ora: o revisor a condiciona a um terceiro caso, que não existe |
| `test-engineer` 1ª | trocar o insert direto pelo fluxo real quando a rota existir (o nome é o item 3) | tarefa 8.0 |
| `tenancy-guardian` 2ª | caso com artefato de outro ano letivo para provar `art."ano_letivo_id"` | recusada: a FK `atividade_aplicada_artefato_do_ano_da_escola_fk` impede o estado (já provada em `mvp-tables.int.test.ts`, linha 634), e a cláusula está em "Sem bloco" com esse motivo |
| `tenancy-guardian` 2ª | recusa tipada quando o artefato não é encontrado (`conteudo_do_artefato IS NULL`) | recusada: as FKs impedem o estado, e o gatilho já falha fechado |
| `test-engineer` 2ª | variante, entre outras provas, com só a discursiva 5 de um aluno faltando | recusada: a contagem `q`/`d` é provada por "na mista, cada discursiva…", e a leitura por chave, pelo caso novo |
| `test-engineer` 2ª | citar o caso nos blocos `mutacao` pelo começo do nome | recusada: o trecho citado alcança o caso, e o revisor registra que o comportamento não muda |
| `infra-guardian` 2ª | teste de esquema ou guarda para as duas premissas do gatilho (artefato aplicado não muda; `papel_foto` é o único modo de papel) | `TODO.md` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-13 03:14:24 | 2026-12-13 03:15:11 | `tenancy-guardian` | 1 | APROVADO | a3ee74f5087a38ba0 |
| 2026-12-13 03:14:29 | 2026-12-13 03:15:23 | `conformidade-reviewer` | 1 | APROVADO | a3cb821c891595836 |
| 2026-12-13 03:14:35 | 2026-12-13 03:15:35 | `infra-guardian` | 1 | APROVADO | a9c384829159adf6e |
| 2026-12-13 03:14:40 | 2026-12-13 03:15:42 | `privacy-guardian` | 1 | APROVADO | ac30106a18849e05d |
| 2026-12-13 03:14:52 | 2026-12-13 03:16:20 | `revisor-geral` | 1 | APROVADO | a432a35beb6c97efc |
| 2026-12-13 03:14:46 | 2026-12-13 03:16:55 | `test-engineer` | 1 | REPROVADO | a28db520bc85a8d78 |
| 2026-12-13 03:33:34 | 2026-12-13 03:34:01 | `tenancy-guardian` | 2 | APROVADO | a13eba5bb6301dd2d |
| 2026-12-13 03:33:18 | 2026-12-13 03:34:03 | `test-engineer` | 2 | APROVADO | a187e92409b7d1ea6 |
| 2026-12-13 03:33:49 | 2026-12-13 03:34:18 | `conformidade-reviewer` | 2 | APROVADO | a1bdf475303f9e439 |
| 2026-12-13 03:34:04 | 2026-12-13 03:34:28 | `infra-guardian` | 2 | APROVADO | aa67079eaa1d8d8af |
| 2026-12-13 03:34:20 | 2026-12-13 03:34:40 | `privacy-guardian` | 2 | APROVADO | a5051d4c56d6c7182 |
| 2026-12-13 03:34:35 | 2026-12-13 03:35:06 | `revisor-geral` | 2 | APROVADO | a4463a13883e0be30 |
