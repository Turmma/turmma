# Tarefa 2.0 — A atividade gera até três discursivas com rubrica e a página do material

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 1.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `llm-integrator`, `pedagogia-reviewer`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

A ferramenta Atividade recebe `discursivas` (0 a 3) e grava, além das objetivas, discursivas com rubrica de até 4 × 4 e a página de um trecho entregue, conferidas como a Tech Spec §8 manda; a edição, a adaptação e o PDF mantêm a `citacao`.

## Contexto necessário

- `techspec.md` §3 (o esquema do modelo), §5.1, §7b (a conferência de nota passa a rodar na rubrica da atividade), §8 (o peso, a conferência da saída)
- `prd.md` RF1, §7
- `cenarios.md` §1 RF1 (todas), §4 (a sentinela, só a atividade)
- `.claude/rules/30` (prompt versionado, saída conferida), `40`, `70` (item 2a)
- Código: `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts` (teto 6.000, `levaTextoDeAluno: false`); `packages/core/src/ia/prompts/gerar-atividade-objetiva.ts`; `apps/api/src/artefato/ferramentas.command.ts` e `conferencia.ts` (`anularHabilidadesForaDaSecao`); `apps/api/src/artefato/adaptacao.command.ts`, `pdf-do-artefato.ts`; `packages/core/src/ia/tasks/propor-ferramenta.ts` (`atribuiNotaOuConceito`)
- Da 1.0: o contrato de escrita já aceita `citacao`, e `discursivasDoRecorte` (`apps/api/src/artefato/artefato.service.ts`) recusa **qualquer** uma com `ENTRADA_INVALIDA`. No `PUT`, troque a recusa pela conferência "igual a uma já gravada no artefato"; no `POST a-mao`, a recusa fica. O caso está em `discursiva-a-mao.int.test.ts` ("a `citacao` no corpo…")

## Subtarefas

- [x] 2.1 — A tarefa recebe `discursivas`, e o prompt (versão nova) pede as discursivas com rubrica e página
- [x] 2.2 — A conferência da saída: a contagem (a mais é inválida), o esquema estreito da rubrica, nomes, a lista fechada de juízo (constante nomeada), `atribuiNotaOuConceito` nos níveis, página dos trechos, limite, cópia de trecho longo
- [x] 2.3 — O comando confere citação e habilidade das discursivas como das objetivas
- [x] 2.4 — `PUT /v1/artefatos/:id/discursivas` só mantém a `citacao` igual a uma do artefato; a adaptação e o PDF a copiam
- [x] 2.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts` | alterado |
| `packages/core/src/ia/prompts/gerar-atividade-objetiva.ts` | alterado |
| `packages/core/src/ia/prompts/prompts-caracterizados.test.ts` | alterado |
| `packages/core/src/ia/tasks/conteudo.test.ts` | alterado |
| `packages/core/src/ia/tasks/tarefas.test.ts` | alterado |
| `apps/api/src/artefato/ferramentas.command.ts` | alterado |
| `apps/api/src/artefato/conferencia.ts` | alterado |
| `apps/api/src/artefato/conferencia.test.ts` | alterado |
| `apps/api/src/artefato/artefato.service.ts` | alterado |
| `apps/api/src/artefato/adaptacao.command.ts` | alterado |
| `apps/api/src/artefato/pdf-do-artefato.ts` | alterado |
| `apps/api/src/artefato/pdf-do-artefato.test.ts` | alterado |
| `apps/api/src/artefato/artefato.int.test.ts` | alterado |
| `apps/api/src/artefato/discursiva-a-mao.int.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF1 "`quantidade: 3, discursivas: 2`" | integração | as cinco gravadas, com página, habilidade ou null e rubrica | contagens diferentes nas duas listas | `artefato.int.test.ts`, "pede 3 objetivas e 2 discursivas" |
| §1 RF1 "página fora dos trechos" | integração | `IA_SAIDA_INVALIDA`, nada gravado | a objetiva certa e a discursiva errada no mesmo lote | `artefato.int.test.ts`, "a discursiva que cita página fora dos trechos" |
| §1 RF1 "habilidade fora da seção" | integração | `habilidade: null` e `ia.habilidade_anulada` só com ids | o enunciado não aparece no log | `apps/api/test/geracao-pela-secao.int.test.ts`, "na discursiva vale o mesmo" |
| §1 RF1 "rubrica 5 × 4 ou descrição de 241" | unidade e integração | o esquema do modelo é mais estreito; o `PUT` grava a mesma | a mesma rubrica nos dois caminhos | `conteudo.test.ts`, "a rubrica do modelo é mais estreita que a do contrato"; `discursiva-a-mao.int.test.ts`, "a rubrica que o esquema do modelo recusa" |
| §1 RF1 limite, cópia, nível vazio ou repetido, "esforço", "120 pontos" | unidade, uma linha cada | a conferência roda na atividade | o resto da saída é válido | `conteudo.test.ts`, "a conferência recusa %s, e só ele" (uma linha cada), "cita a página e tem o limite na faixa do formato" (limite e nível vazio) e "29 palavras seguidas do material" |
| §1 RF1 "Mais discursivas que as pedidas" | unidade | a contagem das discursivas | sem `discursivas` e 1 devolvida; 1 pedida e 2 devolvidas | `conteudo.test.ts`, "a contagem: a discursiva não pedida" |
| §1 RF1 teto 6.000 e saída truncada | unidade | o teto não sobe; JSON parcial não vale | o JSON cortado no meio de uma discursiva | `tarefas.test.ts`, "o teto de saída segue 6.000" e "a resposta cortada no meio de uma discursiva" |
| saída fora do esquema | unidade | o texto que não é JSON e a discursiva sem rubrica são `IA_SAIDA_INVALIDA`, contados | não somem da conta | `tarefas.test.ts`, "o texto que não é JSON e a discursiva sem rubrica" e "a resposta que é só null" |
| §1 RF1 "Editar a discursiva gerada" | integração, `discursiva-a-mao.int.test.ts` | o `PUT` mantém a `citacao` igual | a diferente de todas é `ENTRADA_INVALIDA` | "editar a discursiva gerada mantém a página" |
| §1 RF1 "A versão adaptada e o PDF" | integração | as duas cópias levam a `citacao` | a página afirmada, não só o campo | `artefato.int.test.ts`, "a versão adaptada e o PDF dos dois" |
| §1 "Borda", a geração | integração | `conversa_e_ferramentas` suspensa: `FUNCAO_SUSPENSA`, sem execução | o pedido com `discursivas: 2` | `artefato.int.test.ts`, "o pedido com discursivas é FUNCAO_SUSPENSA" |
| §4, a sentinela na geração da atividade | integração | o texto do aluno não está no pedido da geração com discursivas | a sentinela já está no banco, numa discursiva da mesma turma | `apps/api/src/atividade/discursiva/sentinela.int.test.ts`, "a Atividade com discursivas rodaram de verdade" |

Sem concorrência nova: o clique duplo da geração já está em `artefato.int.test.ts:823`.

## Como testar

- Geração com o falso: `apps/api/src/artefato/artefato.int.test.ts` (a geração da atividade com a citação entregue); troque o falso para devolver as discursivas.
- Edição da `citacao`: `apps/api/src/artefato/discursiva-a-mao.int.test.ts`.
- Saída truncada e tetos: `packages/core/src/ia/tasks/tarefas.test.ts`.
- Comando: `npx vitest run packages/core/src/ia/tasks/` e `npx vitest run --project integracao apps/api/src/artefato/`.
- Armadilha: a busca do texto no log usa valor que não cabe num UUID.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A rubrica do cartão (3.0 e 4.0). A tela (9.0). As amostras no Ollama (14.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| A discursiva gerada é sempre `discursiva`, com a `citacao` obrigatória; a redação não é gerada | A redação vem sozinha, e a atividade gerada tem ao menos uma objetiva | `techspec.md` §8, "O que a atividade fixou"; `cenarios.md` §1 RF1, "A discursiva gerada é só `discursiva`" |
| Cópia de trecho longo = 30 palavras seguidas | A §8 não dá o número; uma frase do material tem de 10 a 25, e citá-la para comentar tem de passar | `techspec.md` §8, "O que a atividade fixou"; `cenarios.md` §1 RF1, "Cópia de trecho longo" |
| A lista de juízo leva o adjetivo das quatro palavras, sem "dedicado" | "um parágrafo dedicado à conclusão" fala do texto | `techspec.md` §8, "O que a atividade fixou"; `cenarios.md` §1 RF1, "A lista de juízo leva o adjetivo" |
| A conferência de nota roda no nome e na descrição do nível, não no nome do critério | É no nível que a nota se escreve, o mesmo alcance da isenção do cartão | `techspec.md` §8, "O que a atividade fixou", e §7b; `cenarios.md` §1 RF1, "a conferência de nota roda no nome e na descrição" |
| O teto de entrada da atividade subiu de 31.300 para 32.000 | O esquema de saída e a instrução vão na mensagem de sistema e cresceram | `techspec.md` §8, "O que a atividade fixou"; `cenarios.md` §1 RF1, "O pior pedido da atividade" |
| `adaptacao.command.ts`, previsto como alterado, não mudou | Ele já copia a discursiva inteira, com a `citacao`; o caso de integração e o bloco provam | `techspec.md` §5.1; `cenarios.md` §1 RF1, "A versão adaptada e o PDF" |
| Pedagogia, rodada 1 (bloqueantes 1 e 2): a spec fica | A lista de juízo é fechada pela §8, e a conferência de nota roda nos níveis da atividade pela §7b (resposta do Joaquim à pergunta 1). Fica como observação: falso positivo de conteúdo ("esforço" em máquinas simples, "3/10", "2 pontos de vista"), corrigido na repetição. Vai para a retro | `techspec.md` §7b e §8; `cenarios.md` §1 RF1, "demonstra esforço" e "120 pontos", sem mudança |

## Mutações

`--faltando: 0 linhas (51 blocos, 4 motivos)`

Sem bloco, com o motivo: `typeof bruto !== 'object'` e `Array.isArray(bruto)` (sem o termo, o valor que não é objeto vira um
objeto de índices ou vazio, que o esquema recusa do mesmo jeito); `item.habilidade !== null` (é a guarda de tipo do
`.codigo`; o bloco que a troca por `?.` mostra o que ela protege); `Array.isArray(discursivas)` (é a guarda de tipo do
`.length`: sem ela, a resposta comum, sem o campo, lança).

Também sem bloco, porque mutadas sobreviveriam: as cláusulas de esquema `.max(MAXIMO_DE_DISCURSIVAS_GERADAS)` da lista de
saída (`conteudoDeAtividadeGeradaSchema`), o `.min(2)` dos níveis e o `.min(1)` dos critérios no esquema estreito, e o
`.trim().min(1)` da descrição em `nivelGeradoSchema`. A contagem do `conferir` e o `conteudoDoArtefatoSchema.safeParse` do
`saveArtefato` cobrem o mesmo caso. A diferença é onde se recusa: sem esses limites, a recusa vem na gravação, sem a
repetição em que o modelo recebe os problemas de volta.

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência de nota não alcança o nome do critério
- const atribuiNotaNosNiveis = (rubrica: Rubrica): boolean => rubrica.criterios.some((criterio) => criterio.niveis.some((nivel) => atribuiNotaOuConceito(nivel.nome) || atribuiNotaOuConceito(nivel.descricao)))
+ const atribuiNotaNosNiveis = (rubrica: Rubrica): boolean => rubrica.criterios.some((criterio) => atribuiNotaOuConceito(criterio.nome) || criterio.niveis.some((nivel) => atribuiNotaOuConceito(nivel.nome) || atribuiNotaOuConceito(nivel.descricao)))
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a entrada da tarefa aceita de 0 a 3 discursivas
falha: toBe(false)
-   discursivas: z.number().int().min(0).max(MAXIMO_DE_DISCURSIVAS_GERADAS).optional(),
+   discursivas: z.number().int().optional(),
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a rubrica do modelo é mais estreita que a do contrato
falha: expect(vale(comRubrica(...maior))).toBe(false)
- const nivelGeradoSchema = nivelDaRubricaSchema.extend({ descricao: z.string().trim().min(1).max(240) })
+ const nivelGeradoSchema = nivelDaRubricaSchema
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a rubrica do modelo é mais estreita que a do contrato
falha: expect(vale(comRubrica(...maior))).toBe(false)
- const criterioGeradoSchema = criterioDaRubricaSchema.extend({ niveis: z.array(nivelGeradoSchema).min(2).max(4) })
+ const criterioGeradoSchema = criterioDaRubricaSchema.extend({ niveis: z.array(nivelGeradoSchema).min(2).max(6) })
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a rubrica do modelo é mais estreita que a do contrato
falha: expect(vale(comRubrica(...maior))).toBe(false)
- const rubricaGeradaSchema = z.strictObject({ criterios: z.array(criterioGeradoSchema).min(1).max(4) })
+ const rubricaGeradaSchema = z.strictObject({ criterios: z.array(criterioGeradoSchema).min(1).max(6) })
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › cita a página e tem o limite na faixa do formato
falha: toBe(false)
-   formato: z.literal('discursiva'),
    rubrica: rubricaGeradaSchema,
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › cita a página e tem o limite na faixa do formato
falha: toBe(false)
    rubrica: rubricaGeradaSchema,
-   citacao: citacaoSchema,
```

```mutacao
arquivo: packages/shared/src/assistente/conteudo.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › cita a página e tem o limite na faixa do formato
falha: toBe(false)
-   if (limiteDeCaracteres < MINIMO_DO_LIMITE_DE_CARACTERES[formato] || limiteDeCaracteres > MAXIMO_DO_LIMITE_DE_CARACTERES[formato]) recusar('limiteDeCaracteres', 'limite fora do formato')
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/tarefas.test.ts › o teto de saída segue 6.000 com as discursivas
  export const gerarAtividadeObjetiva = defineTask({
    nome: 'gerar_atividade_objetiva',
    funcao: 'conversa_e_ferramentas',
    perfil: 'padrao',
    esquemaDeEntrada: atividadeObjetivaInputSchema,
    esquemaDeSaida: conteudoDeAtividadeGeradaSchema,
    prompt: PROMPT_GERAR_ATIVIDADE_OBJETIVA,
-   maximoDeTokensDeSaida: 6000,
+   maximoDeTokensDeSaida: 9000,
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/teto-de-entrada.test.ts › gerar_atividade_objetiva: o pior pedido cabe no teto
-   maximoDeTokensDeEntrada: 32000,
+   maximoDeTokensDeEntrada: 31300,
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › 29 palavras seguidas do material são citação
- export const PALAVRAS_SEGUIDAS_DE_UMA_COPIA = 30
+ export const PALAVRAS_SEGUIDAS_DE_UMA_COPIA = 29
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa o enunciado que copia 30 palavras
- export const PALAVRAS_SEGUIDAS_DE_UMA_COPIA = 30
+ export const PALAVRAS_SEGUIDAS_DE_UMA_COPIA = 31
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › o falso devolve as discursivas pedidas
-     return janela.length === PALAVRAS_SEGUIDAS_DE_UMA_COPIA && materiais.some((material) => material.includes(` ${janela.join(' ')} `))
+     return materiais.some((material) => material.includes(` ${janela.join(' ')} `))
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › 29 palavras seguidas do material são citação
-     return janela.length === PALAVRAS_SEGUIDAS_DE_UMA_COPIA && materiais.some((material) => material.includes(` ${janela.join(' ')} `))
+     return janela.length === PALAVRAS_SEGUIDAS_DE_UMA_COPIA
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa a nota no nome do nível
- const atribuiNotaNosNiveis = (rubrica: Rubrica): boolean => rubrica.criterios.some((criterio) => criterio.niveis.some((nivel) => atribuiNotaOuConceito(nivel.nome) || atribuiNotaOuConceito(nivel.descricao)))
+ const atribuiNotaNosNiveis = (rubrica: Rubrica): boolean => rubrica.criterios.some((criterio) => criterio.niveis.some((nivel) => atribuiNotaOuConceito(nivel.descricao)))
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa a pontuação na descrição do nível
- const atribuiNotaNosNiveis = (rubrica: Rubrica): boolean => rubrica.criterios.some((criterio) => criterio.niveis.some((nivel) => atribuiNotaOuConceito(nivel.nome) || atribuiNotaOuConceito(nivel.descricao)))
+ const atribuiNotaNosNiveis = (rubrica: Rubrica): boolean => rubrica.criterios.some((criterio) => criterio.niveis.some((nivel) => atribuiNotaOuConceito(nivel.nome)))
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa a página fora dos trechos
-   if (!citacaoVeioDosTrechos(item.citacao, trechos)) problemas.push(`${onde}: a citação aponta para a página ${item.citacao.pagina}, que não está nos trechos recebidos. Cite só material e página que vieram nos dados.`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › o falso devolve as discursivas pedidas
-   if (item.habilidade !== null && !codigos.has(item.habilidade.codigo)) problemas.push(`${onde}: a habilidade precisa ser uma das recebidas, copiada como veio, ou null.`)
+   if (!codigos.has(item.habilidade?.codigo ?? '')) problemas.push(`${onde}: a habilidade precisa ser uma das recebidas, copiada como veio, ou null.`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa a habilidade que não veio
-   if (item.habilidade !== null && !codigos.has(item.habilidade.codigo)) problemas.push(`${onde}: a habilidade precisa ser uma das recebidas, copiada como veio, ou null.`)
+   if (item.habilidade !== null && codigos.size < 0) problemas.push(`${onde}: a habilidade precisa ser uma das recebidas, copiada como veio, ou null.`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa o enunciado que copia 30 palavras
-     if (copiaTrechoLongo(discursiva.enunciado, materiais)) problemas.push(`${onde}: o enunciado copia um trecho longo do material. Escreva a pergunta com as suas palavras.`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa a pontuação na descrição do nível
-     if (atribuiNotaNosNiveis(discursiva.rubrica)) problemas.push(`${onde}: a rubrica não tem nota, pontos nem conceito. Descreva o que o texto apresenta em cada nível.`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › sem discursiva pedida, o campo nem existe
falha: not.toHaveProperty('discursivas')
      .flatMap((indice) => fatos[indice] ?? [])
-     .slice(0, entrada.discursivas ?? 0)
+     .slice(0, entrada.discursivas ?? 1)
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/tarefas.test.ts › a resposta que é só null também é IA_SAIDA_INVALIDA
-     if (typeof bruto !== 'object' || bruto === null || Array.isArray(bruto)) return bruto
+     if (typeof bruto !== 'object' || Array.isArray(bruto)) return bruto
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a lista vazia de discursivas é
-     if (Array.isArray(discursivas) && discursivas.length === 0) campos.delete('discursivas')
+     if (Array.isArray(discursivas)) campos.delete('discursivas')
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › sem discursiva pedida, o campo nem existe
-       instrucao: `Monte uma atividade com ${entrada.quantidade} questões objetivas sobre o tema pedido, a partir dos trechos do material. Questões discursivas pedidas: ${entrada.discursivas ?? 0}.`,
+       instrucao: `Monte uma atividade com ${entrada.quantidade} questões objetivas sobre o tema pedido, a partir dos trechos do material. Questões discursivas pedidas: ${entrada.discursivas ?? 1}.`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa a página fora dos trechos
-     const discursivas = saida.discursivas ?? []
+     const discursivas: DiscursivaGerada[] = []
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a contagem: a discursiva não pedida
-     if (discursivas.length > (entrada.discursivas ?? 0)) problemas.push(`Foram pedidas ${entrada.discursivas ?? 0} questões discursivas: não devolva mais que isso.`)
+     if (discursivas.length > (entrada.discursivas ?? 1)) problemas.push(`Foram pedidas ${entrada.discursivas ?? 0} questões discursivas: não devolva mais que isso.`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › sem discursiva pedida, o campo nem existe
falha: not.toHaveProperty('discursivas')
-     return { tipo: 'atividade_objetiva', titulo: cortar(`Atividade — ${entrada.tema}`, 160), questoes, ...(discursivas.length === 0 ? {} : { discursivas }) }
+     return { tipo: 'atividade_objetiva', titulo: cortar(`Atividade — ${entrada.tema}`, 160), questoes, discursivas }
```

```mutacao
arquivo: packages/core/src/ia/rubrica-gerada.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa a preguiça no plural
- const JUIZO_SOBRE_A_PESSOA = new RegExp(String.raw`\b(${PALAVRAS_DE_JUIZO_SOBRE_A_PESSOA.join('|')})s?\b`)
+ const JUIZO_SOBRE_A_PESSOA = new RegExp(String.raw`\b(${PALAVRAS_DE_JUIZO_SOBRE_A_PESSOA.join('|')})\b`)
```

```mutacao
arquivo: packages/core/src/ia/rubrica-gerada.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa dois critérios com o mesmo nome
- const repete = (textos: readonly string[]): boolean => new Set(textos.map(normalize)).size !== textos.length
+ const repete = (textos: readonly string[]): boolean => new Set(textos).size !== textos.length
```

```mutacao
arquivo: packages/core/src/ia/rubrica-gerada.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa dois critérios com o mesmo nome
-   if (repete(rubrica.criterios.map((criterio) => criterio.nome))) problemas.push(`${onde}: dois critérios da rubrica têm o mesmo nome.`)
```

```mutacao
arquivo: packages/core/src/ia/rubrica-gerada.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa dois níveis com o mesmo nome
-   if (rubrica.criterios.some((criterio) => repete(criterio.niveis.map((nivel) => nivel.nome)))) problemas.push(`${onde}: dois níveis do mesmo critério têm o mesmo nome.`)
```

```mutacao
arquivo: packages/core/src/ia/rubrica-gerada.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa dois níveis com a mesma descrição
-   if (rubrica.criterios.some((criterio) => repete(criterio.niveis.map((nivel) => nivel.descricao)))) problemas.push(`${onde}: dois níveis do mesmo critério têm a mesma descrição.`)
```

```mutacao
arquivo: packages/core/src/ia/rubrica-gerada.ts
teste: packages/core/src/ia/tasks/conteudo.test.ts › a conferência recusa o esforço na descrição
-   if (textos.some((texto) => JUIZO_SOBRE_A_PESSOA.test(normalize(texto)))) problemas.push(`${onde}: a rubrica descreve o que o texto apresenta, e não fala de esforço, capricho, dedicação nem preguiça de quem escreveu.`)
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.command.ts
teste: apps/api/src/artefato/artefato.int.test.ts › pede 3 objetivas e 2 discursivas
-         quantidade: lido.parametros.quantidade ?? QUESTOES_PADRAO_POR_ATIVIDADE,
+         quantidade: QUESTOES_PADRAO_POR_ATIVIDADE,
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.command.ts
teste: apps/api/src/artefato/artefato.int.test.ts › pede 3 objetivas e 2 discursivas
-         discursivas: lido.parametros.discursivas ?? 0,
+         discursivas: 0,
```

```mutacao
arquivo: apps/api/src/artefato/conferencia.ts
teste: apps/api/src/artefato/conferencia.test.ts › a questão sem habilidade não conta como anulada
-       if (habilidade === null) return item
-       // Sem página citada não há seção de onde a habilidade possa ter vindo.
-       const oficial = citacao === undefined ? undefined : doTrecho(citacao).find((daPagina) => daPagina.codigo === habilidade.codigo)
+       const oficial = citacao === undefined ? undefined : doTrecho(citacao).find((daPagina) => daPagina.codigo === habilidade?.codigo)
```

```mutacao
arquivo: apps/api/src/artefato/conferencia.ts
teste: apps/api/src/artefato/conferencia.test.ts › a discursiva segue a mesma regra da objetiva
-       const oficial = citacao === undefined ? undefined : doTrecho(citacao).find((daPagina) => daPagina.codigo === habilidade.codigo)
+       const oficial = citacao === undefined ? habilidade : doTrecho(citacao).find((daPagina) => daPagina.codigo === habilidade.codigo)
```

```mutacao
arquivo: apps/api/src/artefato/conferencia.ts
teste: apps/api/src/artefato/conferencia.test.ts › a questão com a habilidade da seção da página que cita fica como está
-       if (oficial !== undefined) return { ...item, habilidade: { codigo: oficial.codigo, descricao: oficial.descricao } }
```

```mutacao
arquivo: apps/api/src/artefato/conferencia.ts
teste: apps/api/src/artefato/conferencia.test.ts › a discursiva segue a mesma regra da objetiva
-     return { conteudo: { ...conteudo, questoes, ...(discursivas === undefined ? {} : { discursivas }) }, anuladas }
+     return { conteudo: { ...conteudo, questoes, ...(discursivas === undefined ? {} : {}) }, anuladas }
```

```mutacao
arquivo: apps/api/src/artefato/conferencia.ts
teste: apps/api/src/artefato/artefato.int.test.ts › a discursiva que cita página fora dos trechos
  export function citacoesDoConteudo(conteudo: ConteudoDoArtefato): Citacao[] {
    if (conteudo.tipo === 'atividade_objetiva') {
-     return [...conteudo.questoes.map((questao) => questao.citacao), ...(conteudo.discursivas ?? []).flatMap((discursiva) => (discursiva.citacao === undefined ? [] : [discursiva.citacao]))]
+     return conteudo.questoes.map((questao) => questao.citacao)
```

```mutacao
arquivo: apps/api/src/artefato/conferencia.ts
teste: apps/api/src/artefato/conferencia.test.ts › as citações do conteúdo são as das objetivas e as das discursivas
-     return [...conteudo.questoes.map((questao) => questao.citacao), ...(conteudo.discursivas ?? []).flatMap((discursiva) => (discursiva.citacao === undefined ? [] : [discursiva.citacao]))]
+     return [...conteudo.questoes.map((questao) => questao.citacao), ...(conteudo.discursivas ?? []).map((discursiva) => discursiva.citacao as Citacao)]
```

```mutacao
arquivo: apps/api/src/artefato/conferencia.ts
teste: apps/api/src/artefato/conferencia.test.ts › a mesma citação é o mesmo material
- export const mesmaCitacao = (a: Citacao, b: Citacao): boolean => a.materialId === b.materialId && a.pagina === b.pagina && a.trecho === b.trecho
+ export const mesmaCitacao = (a: Citacao, b: Citacao): boolean => a.pagina === b.pagina && a.trecho === b.trecho
```

```mutacao
arquivo: apps/api/src/artefato/conferencia.ts
teste: apps/api/src/artefato/conferencia.test.ts › a mesma citação é o mesmo material
- export const mesmaCitacao = (a: Citacao, b: Citacao): boolean => a.materialId === b.materialId && a.pagina === b.pagina && a.trecho === b.trecho
+ export const mesmaCitacao = (a: Citacao, b: Citacao): boolean => a.materialId === b.materialId && a.trecho === b.trecho
```

```mutacao
arquivo: apps/api/src/artefato/conferencia.ts
teste: apps/api/src/artefato/conferencia.test.ts › a mesma citação é o mesmo material
- export const mesmaCitacao = (a: Citacao, b: Citacao): boolean => a.materialId === b.materialId && a.pagina === b.pagina && a.trecho === b.trecho
+ export const mesmaCitacao = (a: Citacao, b: Citacao): boolean => a.materialId === b.materialId && a.pagina === b.pagina
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › as discursivas viram uma atividade sem objetiva
-   if (escritas.some(({ citacao }) => citacao !== undefined && !gravadas.some((gravada) => mesmaCitacao(gravada, citacao)))) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+   if (escritas.some(({ citacao }) => !gravadas.some((gravada) => mesmaCitacao(gravada, citacao)))) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › editar a discursiva gerada mantém a página
-   if (escritas.some(({ citacao }) => citacao !== undefined && !gravadas.some((gravada) => mesmaCitacao(gravada, citacao)))) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+   if (escritas.some(({ citacao }) => citacao !== undefined)) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › no corpo é ENTRADA_INVALIDA nas duas rotas
-   if (escritas.some(({ citacao }) => citacao !== undefined && !gravadas.some((gravada) => mesmaCitacao(gravada, citacao)))) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/artefato/artefato.service.ts
teste: apps/api/src/artefato/discursiva-a-mao.int.test.ts › editar a discursiva gerada mantém a página
-       const discursivas = await discursivasDoRecorte(new BnccRepository(tx), recorte, pedido.discursivas, citacoesDoConteudo(conteudo))
+       const discursivas = await discursivasDoRecorte(new BnccRepository(tx), recorte, pedido.discursivas, [])
```

```mutacao
arquivo: apps/api/src/artefato/adaptacao.command.ts
teste: apps/api/src/artefato/artefato.int.test.ts › a versão adaptada e o PDF dos dois levam a página
-     return this.#saveVersao(tx, origem, { ...objetivas, ...(doModelo.discursivas === undefined ? {} : { discursivas: doModelo.discursivas }) }, execucaoId)
+     return this.#saveVersao(tx, origem, { ...objetivas, ...(doModelo.discursivas === undefined ? {} : { discursivas: doModelo.discursivas.map(({ citacao: _citacao, ...resto }) => resto) }) }, execucaoId)
```

```mutacao
arquivo: apps/api/src/artefato/pdf-do-artefato.ts
teste: apps/api/src/artefato/pdf-do-artefato.test.ts › a discursiva que cita o material sai com a página dela
-       ...(discursiva.citacao === undefined ? [] : [[fonteDaCitacao(discursiva.citacao, fontes), { ...estilos.fonteCitada, depois: 8 }] as const]),
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian 1ª | Caso com material de outra escola no teste da adaptação e do PDF | Retro, como o revisor escreveu; a cobertura vem de `fontesDosMateriais` |
| infra-guardian 1ª | Pedidos com `discursivas` na `FASE=sala` do teste de carga | `TODO.md` |
| conformidade-reviewer 1ª, llm-integrator 1ª | Texto de governança citando a discursiva e a rubrica | Tarefa 4.0 (subtarefa 4.3) |
| conformidade-reviewer 1ª | Rótulo de IA na rubrica que chega à folha e à tela | Tarefa 9.0 |
| llm-integrator 1ª | Tratar `discursivas: null` como ausente | `TODO.md`, medir na 14.0: muda o que a conferência aceita |
| llm-integrator 1ª | Medir o pior caso do teto de saída (5 objetivas e 3 discursivas 4 × 4) | Tarefa 14.0 (subtarefa 14.3) |
| pedagogia-reviewer 1ª | No falso, fatos diferentes dos das objetivas e o termo na rubrica | `TODO.md`: muda a saída do falso |
| pedagogia-reviewer 1ª | "Seu texto" passa a conferência | `TODO.md`: muda o que a conferência aceita |
| pedagogia-reviewer 1ª | O editor da web devolver a `citacao` ao salvar | Tarefa 9.0 (subtarefa 9.3) |
| pedagogia-reviewer 1ª | Formas verbais na lista de juízo ("esforçou", "caprichou", "se dedicou") | Retro: muda a lista fechada (resposta do Arquiteto à divergência) |
| pedagogia-reviewer 1ª, llm-integrator 1ª | Nível chamado "A", "1", "Insuficiente" ou "Excelente" passa a conferência | Recusada (resposta do Arquiteto): o nível é a escala que o professor usa para lançar; o prompt já pede nome descritivo |
| privacy-guardian 2ª | Que `gravadas` nunca vem do cliente só a revisão garante | Retro, como o revisor escreveu |
| tenancy-guardian 2ª, revisor-geral 2ª | Caso no `PUT` com a citação de uma objetiva de outro artefato | Recusada: o caso "outro material" do mesmo teste já manda material da escola B e espera `ENTRADA_INVALIDA` |
| conformidade-reviewer 2ª | O nome do critério escapa da conferência de nota, e o prompt diz que a rubrica não tem pontos | Retro, junto da observação da pedagogia; o alcance é o da §8 |
| conformidade-reviewer 2ª | Conferir o rótulo de IA da rubrica na folha e na tela | Tarefa 9.0 |
| infra-guardian 2ª | Escrever a reserva de ~38.000 no `docs/infra.md` §5.3 e §5.4 | Tarefa 3.0 (subtarefa 3.4) |
| infra-guardian 2ª | Pedidos com `discursivas` na `FASE=sala` | Já está no `TODO.md` |
| llm-integrator 2ª | Retorno antecipado em `problemasDasDiscursivas` com a lista vazia | `TODO.md` |
| llm-integrator 2ª | Medir com modelo real a repetição entre discursiva e objetiva e o nome dos níveis | Tarefa 14.0 |
| pedagogia-reviewer 2ª | Prompt e mensagem de repetição dizerem o que escrever no lugar (número por extenso, "força aplicada") | Tarefa 14.0: medir antes de mexer no prompt |
| pedagogia-reviewer 2ª | Na 3.0, a lista de juízo não rodar no nome de critério ou de nível escrito pelo professor | Tarefa 3.0 (resposta do Arquiteto à divergência) |
| pedagogia-reviewer 2ª | Medir quantas atividades falham pelos falsos positivos e levar o número ao Joaquim | Tarefa 14.0 |
| pedagogia-reviewer 2ª | "pontuação" com algarismo entra nos falsos positivos conhecidos; "esforçou", "caprichou", "se dedicou" e descrição que fala de "o aluno" | Retro |
| revisor-geral 2ª | Subir a versão do prompt para `.2` | Recusada: o `llm-integrator`, a quem o revisor deixou a decisão, aprovou `2026-12-13.1` com o hash novo |
| revisor-geral 2ª | O prompt diz "Ótimo" e a tabela de recusadas diz "Excelente"; duas linhas em branco no `TODO.md` | Recusada: cosmético, não muda o que se confere |
| test-engineer 2ª | Teste de uma linha para cada cláusula de esquema sem bloco de mutação | `TODO.md`, para a validação |
| test-engineer 2ª | Afirmar que ao menos uma discursiva gerada traz habilidade não nula | `TODO.md` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-13 04:47:09 | 2026-12-13 04:47:58 | `privacy-guardian` | 1 | APROVADO | acc997f8f8f1fac19 |
| 2026-12-13 04:47:20 | 2026-12-13 04:48:02 | `tenancy-guardian` | 1 | APROVADO | a93c96223beab9489 |
| 2026-12-13 04:47:23 | 2026-12-13 04:48:21 | `infra-guardian` | 1 | APROVADO | a68710ba01c874341 |
| 2026-12-13 04:47:05 | 2026-12-13 04:48:23 | `conformidade-reviewer` | 1 | APROVADO | aec0e6e04608ee28f |
| 2026-12-13 04:47:31 | 2026-12-13 04:48:56 | `revisor-geral` | 1 | APROVADO | a21da24efa7c40d1b |
| 2026-12-13 04:47:16 | 2026-12-13 04:49:11 | `pedagogia-reviewer` | 1 | AJUSTES NECESSÁRIOS | a2472c2b5d60274ce |
| 2026-12-13 04:47:12 | 2026-12-13 04:50:06 | `llm-integrator` | 1 | APROVADO | afaa54f7b6c83e544 |
| 2026-12-13 04:47:27 | 2026-12-13 04:50:20 | `test-engineer` | 1 | APROVADO | af224a6c7ddc97c43 |
| 2026-12-13 05:08:44 | 2026-12-13 05:09:06 | `privacy-guardian` | 2 | APROVADO | a1cff2290b0edd980 |
| 2026-12-13 05:08:39 | 2026-12-13 05:09:09 | `conformidade-reviewer` | 2 | APROVADO | a5731053e258b875b |
| 2026-12-13 05:09:02 | 2026-12-13 05:09:23 | `tenancy-guardian` | 2 | APROVADO | ad7bbb56f8b6264a1 |
| 2026-12-13 05:09:07 | 2026-12-13 05:09:37 | `infra-guardian` | 2 | APROVADO | a256c5dcc9532608e |
| 2026-12-13 05:08:48 | 2026-12-13 05:09:46 | `llm-integrator` | 2 | APROVADO | a4830ecb95d605c04 |
| 2026-12-13 05:08:57 | 2026-12-13 05:10:10 | `pedagogia-reviewer` | 2 | APROVADO | a21bd73f1d09d5d80 |
| 2026-12-13 05:09:16 | 2026-12-13 05:10:28 | `revisor-geral` | 2 | APROVADO | a0ee43b59b48bd093 |
| 2026-12-13 05:09:11 | 2026-12-13 05:11:08 | `test-engineer` | 2 | APROVADO | ac6a1029ff4bcb731 |
