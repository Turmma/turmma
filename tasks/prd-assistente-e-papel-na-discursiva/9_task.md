# Tarefa 9.0 — Tela Ferramentas: o cartão Rubrica, "Discursivas" na Atividade e a página citada no Artefato

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 4.0
**Subagentes obrigatórios:** `frontend-reviewer`, `conformidade-reviewer`, `privacy-guardian`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

O professor pede a rubrica pelo cartão novo em Ferramentas › Corrigir e escolhe 0 a 3 discursivas na Atividade; o artefato mostra o selo de IA, a página citada ou "Rubrica sem página do material", e o editor mantém a `citacao`.

## Contexto necessário

- `techspec.md` §3 (os campos do cartão), §9 (Ferramentas, Artefato), §11 (30.12)
- `prd.md` RF1, RF2, §7
- `cenarios.md` §6 (Ferramentas › Rubrica, Ferramentas › Atividade, Artefato; os textos desmentidos: o rótulo "Atividade"; os leitores de `citacao`)
- `.claude/rules/50` (tela), `docs/interface.md` (a seção "Discursiva e redação"); a 1366 × 768 sem a página rolar (`paginaNaoRola`, `e2e/support/coordenacao.ts`), 360 px sem rolagem lateral, alvos de 44 px, `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts`)
- Código: `apps/web/src/areas/professor/ferramentas/Ferramentas.tsx`, `Ferramenta.tsx`, `CartaoDeFerramenta.tsx`, `ferramentas.ts`; `apps/web/src/areas/professor/artefatos/Artefato.tsx`, `EditorDeDiscursivas.tsx`; `packages/shared/src/assistente/conversa.ts` (`NOME_DA_FERRAMENTA`)

## Subtarefas

- [x] 9.1 — O cartão Rubrica: campos, avisos fixos, a recusa fixa em `role="alert"`, gerando e a falha, a suspensão, só a escola ativa (D87)
- [x] 9.2 — "Discursivas" na Atividade, com o aviso do peso; o rótulo "Atividade" (`grep -rn "Atividade objetiva" apps/web/src e2e docs`, cada ocorrência trocada ou justificada)
- [x] 9.3 — Artefato: o selo, a página citada, "Rubrica sem página do material"; o editor mantém a `citacao`
- [x] 9.4 — `docs/interface.md` (Parte A de Ferramentas e Artefato); o roteiro da demonstração conferido contra `e2e/roteiro-da-demonstracao.spec.ts`
- [x] 9.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/ferramentas/` | alterado |
| `apps/web/src/areas/professor/artefatos/Artefato.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx` | alterado |
| `apps/web/src/areas/professor/artefatos/Artefato.test.tsx` | alterado |
| `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx` | alterado |
| `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx` | alterado |
| `packages/shared/src/assistente/conversa.ts` | alterado |
| `e2e/professor-ferramentas.spec.ts` | alterado |
| `e2e/professor-artefato.spec.ts` | alterado |
| `e2e/roteiro-da-demonstracao.spec.ts` | alterado |
| `e2e/support/assistente.ts` | alterado |
| `docs/interface.md` | alterado |
| `docs/roteiro-da-demonstracao.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §6 Ferramentas › Rubrica | unidade de tela e e2e | campos, avisos com o texto exato, recusa em `role="alert"`, gênero exigido, gerando e falha, suspensa, D87 |  | `CartaoDaRubrica.test.tsx`: "os três avisos fixos, com o texto exato, antes dos campos", "o pedido de juízo no enunciado: a recusa fixa em role=\"alert\"…", "a redação exige o gênero…", "gerando: o pedido recolhido diz a turma…", "suspensa pela coordenação…", "D87: a seleção só tem as turmas com vínculo confirmado…", "duas disciplinas na mesma turma: o professor escolhe qual, e vão o disciplinaId e o resumo da escolhida"; `e2e/professor-ferramentas.spec.ts`: "os avisos fixos; o pedido de juízo é recusado em role=\"alert\"…"; o cartão aberto pelo menu da Conversa: `Conversa.test.tsx`: "o cartão da Rubrica abre pelo menu só com a turma…", "aberto pelo menu, a tela para no começo do cartão…", e `e2e/professor-ferramentas.spec.ts`: "recomeço: o cartão aberto pela conversa começa em branco na segunda pessoa…" (`toBeInViewport`) |
| §6 Ferramentas › Atividade | unidade de tela | "Discursivas" de 0 a 3 e o aviso do peso |  | `CartaoDeFerramenta.test.tsx`: "\"Discursivas\" fica ao lado de \"Questões\", diz o peso…"; `ferramentas.test.ts`: "o peso: cada discursiva vale cinco objetivas…", "o campo \"Discursivas\" vai de 0 a 3 e começa em zero" |
| §6 Artefato | unidade de tela | selo, página citada, "Rubrica sem página do material" |  | `Artefato.test.tsx`: "com página: a assinatura da IA com o selo…", "gerada sem trecho do material…", "a escrita à mão não tem página para faltar…"; `EditorDeDiscursivas.test.tsx`: "a discursiva escrita à mão na atividade gerada não diz…"; `ConteudoDoArtefato.test.tsx`: "no artefato do cartão Rubrica, sem objetiva…"; `e2e/professor-artefato.spec.ts`: "com página: o selo, a página citada…", "sem trecho do material…" |
| o editor reenvia a `citacao` | unidade de tela | o `PUT` leva a `citacao` |  | `EditorDeDiscursivas.test.tsx`: "o PUT leva a citacao que a geração gravou…", "a discursiva sem citacao vai sem o campo…" |
| erros sem código cru | unidade de tela | `IA_SAIDA_INVALIDA`, `FUNCAO_SUSPENSA`, `LIMITE_EXCEDIDO` com `Retry-After` |  | `CartaoDaRubrica.test.tsx`: "a execução que falha na saída do modelo…", "a função suspensa no meio do caminho…", "o limite de pedidos (429 com Retry-After)…" |
| estados | unidade de tela | carregando, vazio (sem turma com disciplina), erro; o foco no alerta depois do `422` |  | `CartaoDaRubrica.test.tsx`: "carregando: diz que carrega…", "vazio: sem turma confirmada…", "erro: a mensagem do catálogo sem o código…", "o pedido de juízo no enunciado…" (o foco no alerta) |
| recomeço | e2e | segunda pessoa; a mesma entrada vinda da Conversa; o estado atrasado da execução anterior preso; recusa e correção: o alerta sai |  | `e2e/professor-ferramentas.spec.ts`: "recomeço: o cartão aberto pela conversa começa em branco na segunda pessoa…" e "os avisos fixos; o pedido de juízo é recusado… corrigido, o alerta sai…" |
| clique duplo em "Gerar" | unidade de tela | um `POST` com a mesma `chaveEnvio` |  | `CartaoDaRubrica.test.tsx`: "clique duplo em \"Gerar\": um POST só, com uma chaveEnvio" |
| 1366 × 768 e 360 px | e2e | `paginaNaoRola` com a rubrica 6 × 6; sem rolagem lateral; 44 px |  | `e2e/professor-ferramentas.spec.ts`: "com seis critérios e seis níveis, a 1366 × 768 a página não rola…"; `e2e/professor-artefato.spec.ts`: "com página: o selo… a rubrica de 6 × 6 sem rolar de lado…" |
| `VOCABULARIO_DE_NOTA` | unidade de tela | o rótulo "Atividade" e o selo | o aviso do cartão diz "não dá nota" por desenho: ali, o texto exato | `Artefato.test.tsx`: "com página: a assinatura da IA com o selo…"; `e2e/professor-artefato.spec.ts`: "com página: o selo…"; `CartaoDaRubrica.test.tsx`: "os três avisos fixos, com o texto exato…" |
| §6 o rótulo "Atividade" | unidade | `grep` vazio da frase antiga |  | `ferramentas.test.ts`: "tem só as quatro ferramentas que existem…"; `grep -rn "Atividade objetiva" apps/web/src e2e` vazio (o que sobra no repositório está em "Divergências") |

## Como testar

- E2E: `e2e/professor-ferramentas.spec.ts › cada cartão abre o formulário da ferramenta dele…` (92), `› a função suspensa tem o selo no cartão…` (110), `› recomeço: a professora seguinte entra na mesma aba…` (153).
- Unidade: `apps/web/src/areas/professor/ferramentas/Ferramenta.test.tsx` e `Ferramentas.test.tsx`.
- Comando: `npx vitest run apps/web/src/areas/professor/ferramentas/ apps/web/src/areas/professor/artefatos/` e `node tools/ci/e2e.ts --manter-ambiente e2e/professor-ferramentas.spec.ts`.
- Armadilha (retro da F6c, causa 3): a ausência só depois da resposta que poderia trazê-la; e o texto "Atividade objetiva" em `toHaveCount` de outros specs.
- **Telas** (`professora`): `/professor/ferramentas`, `text=Rubrica` (o formulário, a recusa, gerando); `text=Atividade` (o campo Discursivas); o artefato gerado, com e sem página. Mockup: nenhum.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A proposta na Conversa (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| As categorias de Ferramentas ficam lado a lado (3 colunas a partir de 1280 px, 2 a partir de 768, 1 abaixo), e não uma embaixo da outra | Com a quarta categoria ("Corrigir") o catálogo passava a rolar a 1366 × 768 (852 px de altura) | `cenarios.md` §6, "Disposição"; `techspec.md` §9; `docs/interface.md` 1.2 |
| Campos numéricos em sequência do motor de ferramentas dividem a linha a partir de 640 px ("Questões" e "Discursivas") | Com "Discursivas" embaixo de "Questões", o botão "Gerar atividade" saía da tela a 1366 × 768 | `cenarios.md` §6, "Disposição"; `techspec.md` §9; `docs/interface.md` 1.2 e 10.2 |
| "atividade objetiva" em minúscula continua nas telas de governança, nos comentários e no plano de aula que o adaptador falso escreve (`gerar-plano-de-aula.ts`, e o `pdf-do-artefato.test.ts` que o imita) | Ali não é o nome da ferramenta: é a atividade de questões objetivas, que é o que a correção automática alcança. O nome da ferramenta, com maiúscula, saiu de `apps/web/src` e `e2e` | `cenarios.md` §6, "Disposição" (depois de "Textos desmentidos") |
| A resposta do chat do adaptador falso e a proposta de ferramenta da Conversa seguem como estavam | São da tarefa 10.0 ("A proposta na Conversa"), fora do escopo desta | `cenarios.md` §6, "Textos desmentidos" |
| "Rubrica sem página do material" sai só no artefato do cartão Rubrica; a discursiva escrita à mão acrescentada a ele também a diz | Na atividade com objetivas a sem página é a escrita à mão; no artefato do cartão o conteúdo não guarda a origem de cada discursiva | `cenarios.md` §6, "Rubrica sem página do material"; `techspec.md` §9; `docs/interface.md` 1.10 |

## Mutações

`--faltando: 0 linhas (126 blocos, 0 motivos)`

`typeof discursivas === 'number'` e `typeof quantidade === 'number'` só estreitam o tipo: o motor entrega número nos dois campos, e sem a condição o resultado é o mesmo.
`pedidas > 0`: sem discursiva, o teto de `maximoDeObjetivas(0)` é o do próprio campo, e quem passa dele já é recusado antes; o caso "o peso" cobra a frase genérica nos 21.

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx
- if (conteudo.tipo !== 'atividade_objetiva') return conteudo.citacoes
+ if (conteudo.tipo === 'atividade_objetiva') return conteudo.citacoes
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › as fontes contam a página citada pela discursiva
- return [...conteudo.questoes.map((questao) => questao.citacao), ...(conteudo.discursivas ?? []).flatMap((discursiva) => (discursiva.citacao === undefined ? [] : [discursiva.citacao]))]
+ return [...conteudo.questoes.map((questao) => questao.citacao)]
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › no documento aberto a discursiva é do editor
falha: expect(doResumo()).toHaveLength(0)
- {resto.resumido &&
+ {true &&
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › o resumo mostra cada discursiva
- (conteudo.discursivas ?? []).map((discursiva, indice) => (
+ [].concat().map((discursiva, indice) => (
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › o resumo mostra cada discursiva
- {discursiva.citacao !== undefined && <CitationChip citacao={discursiva.citacao} materiais={resto.materiais} />}
+ {false && <CitationChip citacao={discursiva.citacao} materiais={resto.materiais} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › na redação o enunciado é o "Tema:"
falha: expect(await lida(discursiva())).not.toContain('Tema:')
- {redacao && <span className="font-medium">Tema: </span>}
+ {true && <span className="font-medium">Tema: </span>}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › na redação o enunciado é o "Tema:"
- {redacao && <span className="font-medium">Tema: </span>}
+ {redacao && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
teste: apps/web/src/areas/professor/artefatos/Artefato.test.tsx › com página: a assinatura da IA
- {citacao !== undefined && (
- <>
- {' '}
- <CitationChip citacao={citacao} materiais={materiais} />
- </>
- )}
+ {citacao !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
teste: apps/web/src/areas/professor/artefatos/Artefato.test.tsx › com página: a assinatura da IA
- {citacao !== undefined && (
+ {false && (
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
teste: apps/web/src/areas/professor/artefatos/Artefato.test.tsx › com página: a assinatura da IA
- {citacao !== undefined && <PageThumbnail citacao={citacao} materiais={materiais} />}
+ {false && <PageThumbnail citacao={citacao} materiais={materiais} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
teste: apps/web/src/areas/professor/artefatos/Artefato.test.tsx › com página: a assinatura da IA
- {citacao !== undefined && <PageThumbnail citacao={citacao} materiais={materiais} />}
+ {citacao !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
teste: apps/web/src/areas/professor/artefatos/Artefato.test.tsx › com página: a assinatura da IA
falha: expect(screen.queryByText('Rubrica sem página do material')).toBeNull()
- {citacao === undefined && dizSemPagina && (
+ {dizSemPagina && (
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › a discursiva escrita à mão na atividade gerada
falha: expect(screen.queryByText('Rubrica sem página do material')).toBeNull()
- {citacao === undefined && dizSemPagina && (
+ {citacao === undefined && (
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
teste: apps/web/src/areas/professor/artefatos/Artefato.test.tsx › gerada sem trecho do material
- {citacao === undefined && dizSemPagina && (
- <p data-sem-pagina="" className="min-w-0 text-sm break-words text-sutil">
- {TEXTO_DA_RUBRICA_SEM_PAGINA}
- </p>
- )}
+ {citacao === undefined && dizSemPagina && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o PUT leva a citacao que a geração gravou
  habilidade: discursiva.habilidade === null ? null : { codigo: discursiva.habilidade.codigo, descricao: discursiva.habilidade.descricao },
- ...(discursiva.citacao === undefined ? {} : { citacao: discursiva.citacao }),
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o PUT leva a citacao que a geração gravou
  habilidade: discursiva.habilidade?.codigo ?? null,
- ...(discursiva.citacao === undefined ? {} : { citacao: discursiva.citacao }),
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o cartão da Adaptação abre pelo menu sem o texto da caixa
- if (id === 'adaptacao' || id === 'rubrica') openCartao(id, '')
+ if (id === 'rubrica') openCartao(id, '')
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o cartão da Rubrica abre pelo menu só com a turma
- if (id === 'adaptacao' || id === 'rubrica') openCartao(id, '')
+ if (id === 'adaptacao') openCartao(id, '')
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a discursiva sem gênero, sem critérios
- if (pedido.ferramenta === 'rubrica') return generateRubrica({ ...pedido.parametros, chaveEnvio })
+ if (pedido.ferramenta === 'rubrica') return generateRubrica({ chaveEnvio })
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › os critérios: entram até seis
- onChange={(evento) => mudar(rascunho.criterios.map((outro) => (outro.chave === criterio.chave ? { ...outro, nome: evento.target.value } : outro)))}
+ onChange={(evento) => mudar(rascunho.criterios.map((outro) => ({ ...outro, nome: evento.target.value })))}
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › tirar o primeiro critério
- mudar(rascunho.criterios.filter((outro) => outro.chave !== criterio.chave))
+ mudar(rascunho.criterios.slice(0, -1))
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › os critérios: entram até seis
falha: expect(screen.queryByLabelText('Critério 7')).toBeNull()
- if (cabeOutroCriterio(rascunho.criterios)) mudar([...rascunho.criterios, criterioNovo()])
+ if (true) mudar([...rascunho.criterios, criterioNovo()])
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › os níveis vão de 2 a 6
- onChange={(evento) => aoMudar({ ...rascunho, nomes: rascunho.nomes.map((outro, indice) => (indice === posicao ? evento.target.value : outro)) })}
+ onChange={(evento) => aoMudar({ ...rascunho, nomes: rascunho.nomes.map((outro, indice) => evento.target.value) })}
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › o formato troca o rótulo do enunciado
- if (marcada) aoMudar({ ...rascunho, formato })
+ if (!marcada) aoMudar({ ...rascunho, formato })
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › o formato troca o rótulo do enunciado
- rotulo={redacao ? 'Gênero' : 'Gênero (opcional)'}
+ rotulo="Gênero"
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › o pedido de juízo no enunciado
- if (agora.falhou) return antes.falhou ? undefined : 'falha'
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › os três avisos fixos
- if (antes.estado === agora.estado) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › pronto: o resultado entra embaixo do pedido
- if (agora.estado === 'formulario') return 'titulo'
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › gerando: o pedido recolhido diz a turma
- return antes.estado === 'formulario' ? 'recolhido' : undefined
+ return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › gerando: o pedido recolhido diz a turma
- if (alvo !== undefined) ({ titulo, recolhido, falha })[alvo].current?.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › o enunciado vazio não sai
- const alvo = Array.from(formulario?.querySelectorAll<HTMLElement>('[data-campo]') ?? []).find((elemento) => elemento.dataset['campo'] === campo)
+ const alvo = Array.from(formulario?.querySelectorAll<HTMLElement>('[data-campo]') ?? []).find(() => true)
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a redação exige o gênero
- {pendencias.length > 0 ? `Para gerar, confira: ${pendencias.map((pendencia) => pendencia.rotulo).join(', ')}.` : ''}
+ {false ? `Para gerar, confira: ${pendencias.map((pendencia) => pendencia.rotulo).join(', ')}.` : ''}
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › "Cancelar" existe só quando o cartão pode ser fechado
falha: expect(screen.queryByRole('button', { name: 'Cancelar' })).toBeNull()
- {aoCancelar !== undefined && (
+ {true && (
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › "Cancelar" existe só quando o cartão pode ser fechado
- {aoCancelar !== undefined && (
- <Button variante="secundario" onClick={aoCancelar}>
- Cancelar
- </Button>
- )}
+ {aoCancelar !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › pronto: o resultado entra embaixo do pedido
- const concluida = ciclo?.etapa === 'concluida' ? ciclo : undefined
+ const concluida = undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › pronto: o resultado entra embaixo do pedido
- const artefato = concluida?.resultado.tipo === 'artefato' ? concluida.resultado : undefined
+ const artefato = concluida?.resultado.tipo !== 'artefato' ? concluida.resultado : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › pronto: o resultado entra embaixo do pedido
- const estado: EtapaDoCartao = gerando ? 'gerando' : artefato !== undefined ? 'pronto' : 'formulario'
+ const estado: EtapaDoCartao = gerando ? 'gerando' : 'formulario'
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › o pedido de juízo no enunciado
- return { estado, artefato, erro: ciclo?.etapa === 'falhou' ? ciclo.erro : undefined }
+ return { estado, artefato, erro: undefined }
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a turma do pedido que abriu o cartão
- if (iniciais?.turma !== undefined) return iniciais.turma
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › os critérios: entram até seis
- return turmas.length === 1 ? (turmas[0]?.valor ?? '') : ''
+ return ''
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › os três avisos fixos
falha: expect(screen.getByRole('alert').textContent).toBe('')
- const pendencias: readonly Pendencia[] = tentou ? conferirRubrica(rascunho).pendencias : []
+ const pendencias: readonly Pendencia[] = conferirRubrica(rascunho).pendencias
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a redação exige o gênero
- const erroDe = (campo: string) => pendencias.find((pendencia) => pendencia.campo === campo)?.mensagem
+ const erroDe = (campo: string) => pendencias.find((pendencia) => pendencia.campo !== campo)?.mensagem
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › na conversa o cartão leva o ícone
falha: expect(screen.getByRole('heading', { level: 2, name: 'Rubrica' }).querySelector('svg')).not.toBeNull()
- const icone = comIcone ? <IconeDeFerramenta ferramenta="rubrica" tamanho={32} /> : undefined
+ const icone = false ? <IconeDeFerramenta ferramenta="rubrica" tamanho={32} /> : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a recusa sai também quando o novo pedido
falha: expect(document.querySelector('[data-falha-do-pedido]')).toBeNull()
  // A recusa do pedido anterior não fica ao lado do que falta agora.
- limpar()
+ void 0
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › gerando: o pedido recolhido diz a turma
- return resumoDaRubrica(parametros, turma?.rotulo ?? '')
+ return resumoDaRubrica(parametros, '')
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › gerando: o pedido recolhido diz a turma
- {estado === 'formulario' ? (
+ {true ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › pronto: o resultado entra embaixo do pedido
- {artefato !== undefined && <ResultadoDaFerramenta artefatoId={artefato.artefatoId} entregaId={artefato.entregaId} funcao={item.funcao} />}
+ {false && <ResultadoDaFerramenta artefatoId={artefato.artefatoId} entregaId={artefato.entregaId} funcao={item.funcao} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › pronto: o resultado entra embaixo do pedido
- {artefato !== undefined && <ResultadoDaFerramenta artefatoId={artefato.artefatoId} entregaId={artefato.entregaId} funcao={item.funcao} />}
+ {artefato !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › pronto: o resultado entra embaixo do pedido
- {estado === 'pronto' ? `${item.nome}: geração concluída. O resultado está logo abaixo do pedido.` : ''}
+ {false ? `${item.nome}: geração concluída. O resultado está logo abaixo do pedido.` : ''}
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a geração que demora avisa
falha: expect(document.querySelector('[data-aviso-fila="demora"]')).toBeNull()
- {demorando && <QueueAlert situacao="demora" />}
+ {estado === 'gerando' && <QueueAlert situacao="demora" />}
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a geração que demora avisa
falha: expect(document.querySelector('[data-aviso-fila="demora"]')).not.toBeNull()
- {demorando && <QueueAlert situacao="demora" />}
+ {demorando && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › o pedido de juízo no enunciado
- {erro !== undefined && (
+ {false && (
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › o pedido de juízo no enunciado
- {erro !== undefined && (
- <div ref={falha} tabIndex={-1} className="min-w-0">
- <FalhaDoPedido erro={erro} funcao={item.funcao} aoTentarDeNovo={repetir} />
- </div>
- )}
+ {erro !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › suspensa pela coordenação
- if (funcaoSuspensa(time.data, item.funcao)) return <AvisoDeSuspensao funcao={item.funcao} />
+ if (false) return <AvisoDeSuspensao funcao={item.funcao} />
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › erro: a mensagem do catálogo
- if (vinculos.isError) return <ErrorState erro={vinculos.error} tentando={vinculos.isFetching} aoTentarDeNovo={() => void vinculos.refetch({ cancelRefetch: false })} />
+ if (false) return <ErrorState erro={vinculos.error} tentando={vinculos.isFetching} aoTentarDeNovo={() => void vinculos.refetch({ cancelRefetch: false })} />
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › carregando: diz que carrega
- if (vinculos.data === undefined) return <LoadingState rotulo="Carregando a ferramenta…" />
+ if (vinculos.data === undefined) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › vazio: sem turma confirmada
- if (turmas.length === 0)
+ if (false)
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › os três avisos fixos
- if (ferramenta === 'rubrica') return <CartaoDaRubrica iniciais={iniciais} aoCancelar={aoCancelar} nivel={nivel} comIcone={comIcone} />
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › "Discursivas" fica ao lado de "Questões"
- return <CartaoDoMotor ferramenta={ferramenta} {...(iniciais === undefined ? {} : { iniciais })} {...(aoCancelar === undefined ? {} : { aoCancelar })} nivel={nivel} comIcone={comIcone} />
+ return <CartaoDoMotor ferramenta={ferramenta} {...(aoCancelar === undefined ? {} : { aoCancelar })} nivel={nivel} comIcone={comIcone} />
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/Ferramentas.tsx
teste: apps/web/src/areas/professor/ferramentas/Ferramentas.test.tsx › sem nenhuma suspensa
falha: expect(screen.queryByText('Suspensa pela coordenação')).toBeNull()
- {suspensa(item.funcao) && (
- <span className="mt-1 flex">
- <StatusBadge familia="info">Suspensa pela coordenação</StatusBadge>
- </span>
- )}
+ {true && <StatusBadge familia="info">Suspensa pela coordenação</StatusBadge>}
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/ferramentas.ts
teste: apps/web/src/areas/professor/ferramentas/ferramentas.test.ts › o peso: cada discursiva vale cinco objetivas
- return `Com ${String(discursivas)} ${discursivas === 1 ? 'discursiva' : 'discursivas'}, até ${String(maximoDeObjetivas(discursivas))} objetivas. Diminua as questões ou as discursivas.`
+ return `Com ${String(discursivas)} ${'discursivas'}, até ${String(maximoDeObjetivas(discursivas))} objetivas. Diminua as questões ou as discursivas.`
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/ferramentas.ts
teste: apps/web/src/areas/professor/ferramentas/ferramentas.test.ts › o plano de aula não leva quantidade nem discursivas
- const pedidas = atividade && typeof discursivas === 'number' ? discursivas : 0
+ const pedidas = typeof discursivas === 'number' ? discursivas : 0
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/ferramentas.ts
teste: apps/web/src/areas/professor/ferramentas/ferramentas.test.ts › o peso: cada discursiva vale cinco objetivas
- if (pedidas > 0 && typeof quantidade === 'number' && quantidade > maximoDeObjetivas(pedidas)) return { ok: false, problema: textoDoPesoEstourado(pedidas) }
+ if (pedidas > 0 && typeof quantidade === 'number') return { ok: false, problema: textoDoPesoEstourado(pedidas) }
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/ferramentas.ts
teste: apps/web/src/areas/professor/ferramentas/ferramentas.test.ts › com discursivas pedidas elas vão no corpo
- const parametros = parametrosDeFerramentaSchema.safeParse({ ...contexto, tema: valores['tema'], ...(atividade ? { quantidade } : {}), ...(pedidas > 0 ? { discursivas: pedidas } : {}) })
+ const parametros = parametrosDeFerramentaSchema.safeParse({ ...contexto, tema: valores['tema'], ...(atividade ? { quantidade } : {}), ...{ discursivas: pedidas } })
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/ferramentas.ts
teste: apps/web/src/areas/professor/ferramentas/ferramentas.test.ts › RF3: a Rubrica recebe só a turma da caixa
- if (ferramenta === 'rubrica') return turma === undefined ? {} : { turma }
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › o formato troca o rótulo do enunciado
- export const rotuloDoEnunciadoDaRubrica = (formato: FormatoDaDiscursiva): string => (formato === 'redacao' ? 'Tema da redação' : 'Enunciado da questão')
+ export const rotuloDoEnunciadoDaRubrica = (formato: FormatoDaDiscursiva): string => 'Enunciado da questão'
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › os critérios: entram até seis
falha: expect(screen.queryByLabelText('Critério 7')).toBeNull()
- export const cabeOutroCriterio = (criterios: readonly CriterioDigitado[]): boolean => criterios.length < MAXIMO_DE_CRITERIOS_DA_RUBRICA
+ export const cabeOutroCriterio = (criterios: readonly CriterioDigitado[]): boolean => criterios.length <= MAXIMO_DE_CRITERIOS_DA_RUBRICA
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › os critérios: entram até seis
- const comparavel = (texto: string): string => texto.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR')
+ const comparavel = (texto: string): string => texto.trim().normalize('NFD').toLocaleLowerCase('pt-BR')
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › os critérios: entram até seis
- const nome = comparavel(nomes[posicao] ?? '')
+ const nome = (nomes[posicao] ?? '')
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › os critérios: entram até seis
- return nomes.slice(0, posicao).some((outro) => comparavel(outro) === nome)
+ return false
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › com mais de uma turma, nada vem escolhido
- if (readContexto(rascunho.turma) === undefined) pedir('turma', 'Turma e disciplina', 'Escolha uma opção em "Turma e disciplina".')
+ if (false) pedir('turma', 'Turma e disciplina', 'Escolha uma opção em "Turma e disciplina".')
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › o enunciado vazio não sai
- if (enunciado === '') pedir('enunciado', rotuloDoEnunciado, `Preencha "${rotuloDoEnunciado}".`)
+ if (false) pedir('enunciado', rotuloDoEnunciado, `Preencha "${rotuloDoEnunciado}".`)
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › o enunciado de discursiva que passa do teto
- else if (enunciado.length > teto) pedir('enunciado', rotuloDoEnunciado, `Use até ${formatNumber(teto)} caracteres em "${rotuloDoEnunciado}".`)
+ else if (false) pedir('enunciado', rotuloDoEnunciado, `Use até ${formatNumber(teto)} caracteres em "${rotuloDoEnunciado}".`)
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a discursiva sem gênero, sem critérios
- if (rascunho.formato === 'redacao' && rascunho.genero.trim() === '') pedir('genero', 'Gênero', 'Diga o gênero do texto que o aluno vai escrever.')
+ if (rascunho.genero.trim() === '') pedir('genero', 'Gênero', 'Diga o gênero do texto que o aluno vai escrever.')
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a redação exige o gênero
falha: expect(screen.queryByText('Diga o gênero do texto que o aluno vai escrever.')).toBeNull()
- if (rascunho.formato === 'redacao' && rascunho.genero.trim() === '') pedir('genero', 'Gênero', 'Diga o gênero do texto que o aluno vai escrever.')
+ if (rascunho.formato === 'redacao') pedir('genero', 'Gênero', 'Diga o gênero do texto que o aluno vai escrever.')
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › os critérios: entram até seis
- const problema = nome === '' ? vazio : repetido(nomes, posicao) ? igual : undefined
+ const problema = nome === '' ? vazio : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › os critérios: entram até seis
- return problema === undefined ? [] : [{ campo: `${campo}-${String(posicao)}`, rotulo: `${rotulo} ${String(posicao + 1)}`, mensagem: problema }]
+ return true ? [] : [{ campo: `${campo}-${String(posicao)}`, rotulo: `${rotulo} ${String(posicao + 1)}`, mensagem: problema }]
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a discursiva sem gênero, sem critérios
- const comNomes = nomes.some((nome) => nome !== '')
+ const comNomes = true
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a discursiva sem gênero, sem critérios
- ...pendenciasDosNomes(comNomes ? nomes : [], 'nivel', 'Nome do nível', 'Escreva o nome deste nível, ou apague o nome de todos.', 'Este nome já foi usado em outro nível.'),
+ ...pendenciasDosNomes(nomes, 'nivel', 'Nome do nível', 'Escreva o nome deste nível, ou apague o nome de todos.', 'Este nome já foi usado em outro nível.'),
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a redação exige o gênero
- if (pendencias.length > 0) return { pendencias }
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a discursiva sem gênero, sem critérios
- ...(genero === '' ? {} : { genero }),
+ genero,
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a discursiva sem gênero, sem critérios
- ...(criterios.length === 0 ? {} : { criterios }),
+ criterios,
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › a discursiva sem gênero, sem critérios
- ...(comNomes ? { nomesDosNiveis: nomes } : {}),
+ nomesDosNiveis: nomes,
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/ferramentas.test.ts › o que os campos não seguram e o contrato recusa
- return lido.success ? { pendencias, parametros: lido.data } : { pendencias: [{ campo: 'enunciado', rotulo: rotuloDoEnunciadoDaRubrica(rascunho.formato), mensagem: 'Confira os campos e tente de novo.' }] }
+ return true ? { pendencias, parametros: lido.data } : { pendencias: [{ campo: 'enunciado', rotulo: rotuloDoEnunciadoDaRubrica(rascunho.formato), mensagem: 'Confira os campos e tente de novo.' }] }
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts
teste: apps/web/src/areas/professor/ferramentas/ferramentas.test.ts › o resumo sem o nome da turma
- return [turma, ROTULOS_DO_FORMATO[parametros.formato], `${String(parametros.niveis)} níveis`].filter((parte) => parte !== '').join(' · ')
+ return [turma, ROTULOS_DO_FORMATO[parametros.formato], `${String(parametros.niveis)} níveis`].filter((parte) => true).join(' · ')
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/components/ui/ai/pecas-revestidas.test.tsx › sem o pedido na mão
- {resumo !== '' && <> · {resumo}</>}
+ {true && <> · {resumo}</>}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › gerando: o pedido recolhido diz a turma
- {resumo !== '' && <> · {resumo}</>}
+ {resumo !== '' && null}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › gerando: o pedido recolhido diz a turma
falha: expect(screen.queryByRole('button', { name: 'Editar os campos' })).toBeNull()
- {estado === 'pronto' && aoEditar !== undefined && (
+ {aoEditar !== undefined && (
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › pronto: o resultado entra embaixo do pedido
- {estado === 'pronto' && aoEditar !== undefined && (
- <Button variante="discreto" tamanho="compacto" onClick={aoEditar}>
- Editar os campos
- </Button>
- )}
+ {estado === 'pronto' && aoEditar !== undefined && null}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/components/ui/ai/pecas-revestidas.test.tsx › pronto sem quem edite não oferece
falha: expect(screen.queryByRole('button', { name: 'Editar os campos' })).toBeNull()
- {estado === 'pronto' && aoEditar !== undefined && (
+ {estado === 'pronto' && (
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › gerando: o pedido recolhido diz a turma
- {estado === 'gerando' ? (
+ {false ? (
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › "Discursivas" fica ao lado de "Questões"
- const texto = typeof valor === 'string' ? valor : ''
+ const texto = ''
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › "Discursivas" fica ao lado de "Questões"
falha: expect(linha.contains(screen.getByLabelText(/^Tema/))).toBe(false)
- {campo.tipo === 'texto' && (
+ {false && (
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › "Discursivas" fica ao lado de "Questões"
- {campo.tipo === 'texto' && (
- <FormField
- rotulo={campo.rotulo}
- {...(campo.dica === undefined ? {} : { dica: campo.dica })}
- erro={erro}
- value={texto}
- onChange={(evento) => aoMudar(evento.target.value)}
- {...(campo.exemplo === undefined ? {} : { placeholder: campo.exemplo })}
- maxLength={campo.maximo ?? MAXIMO_DO_TEXTO}
- obrigatorio={campo.obrigatorio === true}
- autoComplete="off"
- />
- )}
+ {campo.tipo === 'texto' && null}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › "Discursivas" fica ao lado de "Questões"
  rotulo={campo.rotulo}
- {...(campo.dica === undefined ? {} : { dica: campo.dica })}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › "Discursivas" fica ao lado de "Questões"
- {...(campo.exemplo === undefined ? {} : { placeholder: campo.exemplo })}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › "Discursivas" fica ao lado de "Questões"
- maxLength={campo.maximo ?? MAXIMO_DO_TEXTO}
+ maxLength={MAXIMO_DO_TEXTO}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › "Discursivas" fica ao lado de "Questões"
- {campo.tipo === 'numero' && (
+ {false && (
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › "Discursivas" fica ao lado de "Questões"
- {campo.tipo === 'numero' && (
- <FormField
- rotulo={campo.rotulo}
- dica={campo.dica ?? `De ${String(campo.minimo)} a ${String(campo.maximo)}.`}
- erro={erro}
- value={texto}
- onChange={(evento) => aoMudar(evento.target.value)}
- inputMode="numeric"
- obrigatorio={campo.obrigatorio === true}
- autoComplete="off"
- />
- )}
+ {campo.tipo === 'numero' && null}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › "Discursivas" fica ao lado de "Questões"
- dica={campo.dica ?? `De ${String(campo.minimo)} a ${String(campo.maximo)}.`}
+ dica={`De ${String(campo.minimo)} a ${String(campo.maximo)}.`}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › "Discursivas" fica ao lado de "Questões"
- {campo.tipo === 'selecao' && <Select rotulo={campo.rotulo} {...(campo.dica === undefined ? {} : { dica: campo.dica })} erro={erro} opcoes={campo.opcoes} valor={texto} aoMudar={aoMudar} marcador="Escolha…" obrigatoria={campo.obrigatorio === true} />}
+ {false && <Select rotulo={campo.rotulo} {...(campo.dica === undefined ? {} : { dica: campo.dica })} erro={erro} opcoes={campo.opcoes} valor={texto} aoMudar={aoMudar} marcador="Escolha…" obrigatoria={campo.obrigatorio === true} />}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › "Discursivas" fica ao lado de "Questões"
- {campo.tipo === 'selecao' && <Select rotulo={campo.rotulo} {...(campo.dica === undefined ? {} : { dica: campo.dica })} erro={erro} opcoes={campo.opcoes} valor={texto} aoMudar={aoMudar} marcador="Escolha…" obrigatoria={campo.obrigatorio === true} />}
+ {campo.tipo === 'selecao' && null}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › o cartão da Adaptação abre só com a atividade
- {campo.tipo === 'multipla' && <CampoDeVarias campo={campo} marcados={Array.isArray(valor) ? valor : []} erro={erro} aoMudar={aoMudar} />}
+ {false && <CampoDeVarias campo={campo} marcados={Array.isArray(valor) ? valor : []} erro={erro} aoMudar={aoMudar} />}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › o cartão da Adaptação abre só com a atividade
- {campo.tipo === 'multipla' && <CampoDeVarias campo={campo} marcados={Array.isArray(valor) ? valor : []} erro={erro} aoMudar={aoMudar} />}
+ {campo.tipo === 'multipla' && null}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › gerando: o pedido recolhido continua com o ícone
- <PedidoRecolhido ref={recolhido} estado={estado} nome={descricao.nome} resumo={pedido === undefined ? '' : resumoDoPedido(campos, pedido)} idDoTitulo={idDoTitulo} icone={icone} aoEditar={aoEditar}>
+ <PedidoRecolhido ref={recolhido} estado={estado} nome={descricao.nome} resumo="" idDoTitulo={idDoTitulo} icone={icone} aoEditar={aoEditar}>
```

```mutacao
arquivo: apps/web/src/components/ui/ai/SchemaForm.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.test.tsx › "Discursivas" fica ao lado de "Questões"
- if (desenhados.length === 1) return desenhados
```

```mutacao
arquivo: apps/web/src/components/ui/ai/schema-form.ts
teste: apps/web/src/components/ui/ai/schema-form.test.ts › os campos na linha
- if (campo.tipo === 'numero' && anterior?.at(-1)?.tipo === 'numero') anterior.push(campo)
+ if (anterior?.at(-1)?.tipo === 'numero') anterior.push(campo)
```

```mutacao
arquivo: apps/web/src/components/ui/ai/schema-form.ts
teste: apps/web/src/components/ui/ai/schema-form.test.ts › os campos na linha
- if (campo.tipo === 'numero' && anterior?.at(-1)?.tipo === 'numero') anterior.push(campo)
+ if (campo.tipo === 'numero' && anterior !== undefined) anterior.push(campo)
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › o resumo mostra cada discursiva
- {discursiva.citacao !== undefined && <CitationChip citacao={discursiva.citacao} materiais={resto.materiais} />}
+ {discursiva.citacao !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › o resumo mostra cada discursiva
- {discursiva.citacao === undefined && isSoRubrica(conteudo) && <span className="text-sm text-sutil">{TEXTO_DA_RUBRICA_SEM_PAGINA}</span>}
+ {discursiva.citacao === undefined && <span className="text-sm text-sutil">{TEXTO_DA_RUBRICA_SEM_PAGINA}</span>}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › no artefato do cartão Rubrica, sem objetiva
- {discursiva.citacao === undefined && isSoRubrica(conteudo) && <span className="text-sm text-sutil">{TEXTO_DA_RUBRICA_SEM_PAGINA}</span>}
+ {isSoRubrica(conteudo) && <span className="text-sm text-sutil">{TEXTO_DA_RUBRICA_SEM_PAGINA}</span>}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
teste: apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx › no artefato do cartão Rubrica, sem objetiva
- {discursiva.citacao === undefined && isSoRubrica(conteudo) && <span className="text-sm text-sutil">{TEXTO_DA_RUBRICA_SEM_PAGINA}</span>}
+ {discursiva.citacao === undefined && isSoRubrica(conteudo) && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › a discursiva escrita à mão na atividade gerada
falha: expect(screen.queryByText('Rubrica sem página do material')).toBeNull()
- export const isSoRubrica = (conteudo: { readonly questoes: readonly unknown[] }): boolean => conteudo.questoes.length === 0
+ export const isSoRubrica = (conteudo: { readonly questoes: readonly unknown[] }): boolean => conteudo.questoes.length >= 0
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › a discursiva escrita à mão na atividade gerada
- if (discursivas.length === 0) return APOIO_SEM_DISCURSIVA
+ if (false) return APOIO_SEM_DISCURSIVA
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o artefato à mão não leva a assinatura
- return escritoAMao ? APOIO_DA_ESCRITA_A_MAO : APOIO_COM_DISCURSIVA
+ return APOIO_COM_DISCURSIVA
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › a atividade gerada que ganhou discursiva
- return escritoAMao ? APOIO_DA_ESCRITA_A_MAO : APOIO_COM_DISCURSIVA
+ return APOIO_DA_ESCRITA_A_MAO
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/Artefato.test.tsx › a escrita à mão não tem página para faltar
falha: expect(screen.queryByText('Rubrica sem página do material')).toBeNull()
- dizSemPagina: artefato.escritoAMao !== true && isSoRubrica(conteudo),
+ dizSemPagina: isSoRubrica(conteudo),
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › a discursiva escrita à mão na atividade gerada
falha: expect(screen.queryByText('Rubrica sem página do material')).toBeNull()
- dizSemPagina: artefato.escritoAMao !== true && isSoRubrica(conteudo),
+ dizSemPagina: artefato.escritoAMao !== true,
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › aberto pelo menu, a tela para no começo do cartão
- if (ferramentaDoCartao !== undefined) secaoDoCartao.current?.focus({ preventScroll: true })
+ if (ferramentaDoCartao !== undefined) secaoDoCartao.current?.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › aberto pelo menu, a tela para no começo do cartão
- secaoDoCartao.current?.scrollIntoView({ block: 'start' })
+ void 0
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › quem chega com o cartão já pedido
  secaoDoCartao.current?.scrollIntoView({ block: 'start' })
- }, [ferramentaDoCartao, conversaLida])
+ }, [ferramentaDoCartao])
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › aberto pelo menu, a tela para no começo do cartão
falha: expect(rolagens).toHaveLength(antes)
  fim.current?.scrollIntoView({ block: 'end' })
- }, [marca])
+ }, [marca, ferramentaDoCartao])
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › o cartão que volta a abrir com a geração no ar
- if (ciclo?.pedido.ferramenta !== 'rubrica') return ''
+ if (true) return ''
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › duas disciplinas na mesma turma
- const turma = turmas.find((outra) => outra.valor === `${parametros.turmaId}:${parametros.disciplinaId}`)
+ const turma = turmas.find((outra) => outra.valor.startsWith(parametros.turmaId))
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/Ferramentas.tsx
teste: e2e/professor-ferramentas.spec.ts › o catálogo tem só as quatro ferramentas
falha: texto.scrollHeight > texto.clientHeight).length)).toBe(0)
- <span data-descricao="" className="block">
+ <span data-descricao="" className="line-clamp-3">
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
teste: apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx › duas disciplinas na mesma turma
- if (parametros === undefined) {
+ if (true) {
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `frontend-reviewer` 1ª | Incluir o começo do enunciado no título da rubrica | Recusada: a `techspec.md` manda "título sem o enunciado", porque nele pode vir texto de aluno colado; e `apps/api` não é arquivo desta tarefa |
| `frontend-reviewer` 1ª | O menu "Ferramenta" a 1366 px esconde Atividade e Rubrica sem indicar a rolagem | `TODO.md` |
| `frontend-reviewer` 1ª e `privacy-guardian` 1ª | A aba Atividades mostra "5 de 4 alunos enviaram" (fora do diff) | `TODO.md`: conferir se é o dado da vitrine ou a contagem |
| `frontend-reviewer` 1ª | Criados (798 px) e a conversa com o cartão de Adaptação (864 px) rolam a 1366 × 768 (fora do diff) | `TODO.md` |
| `privacy-guardian` 1ª | Ver se a detecção da 4.0 deve reconhecer texto de aluno colado como enunciado | `TODO.md`, junto do "Resto aceito" da correção `d55-recusa-rubrica` (retro e AIA) |
| `privacy-guardian` 1ª | A foto `…nth-1--celular-2.png` tem 360 × 42 px e está em branco | Recusada: é a sobra da foto do celular dividida em partes, não uma tela |
| `conformidade-reviewer` 1ª | Marca de IA na linha de Criados | `TODO.md` (retro: vale para todo artefato) |
| `conformidade-reviewer` 1ª | Nível em número fica perto de pontuação: atenção onde a rubrica aparece na correção | `TODO.md`, para a tarefa que mostra a rubrica na correção; a dica do cartão fica como está |
| `conformidade-reviewer` 1ª | Conferir de ponta a ponta uma recusa real do servidor para o pedido de juízo | `TODO.md`, para a validação da funcionalidade |
| `infra-guardian` 1ª | "Pedir de novo" esperar o `Retry-After` do `429` | `TODO.md`: é o componente comum a todas as ferramentas e muda o comportamento |
| `infra-guardian` 1ª | `repetir` sorteia `chaveEnvio` nova depois de falha de rede | `TODO.md` (retro): código anterior à tarefa, em `apps/web/src/api/execucoes.ts` |
| revisor-geral (2ª) | `artefatos/EditorDeDiscursivas.tsx`, comentário de `dizSemPagina`: ainda descreve o critério antigo ("Um modelo escreveu o documento…"); a frase sai só no artefato do cartão Rubrica gerado | `TODO.md` |
| revisor-geral (2ª) | `artefatos/ConteudoDoArtefato.tsx`, o resumo usa só `isSoRubrica` e não olha `escritoAMao`; se o resumo passar a ser usado em outro lugar, passar o mesmo `dizSemPagina` da vista | Recusada: não há defeito hoje, o único uso mostra artefato gerado (o próprio revisor) |
| conformidade-reviewer (2ª), infra-guardian (2ª), test-engineer (2ª) | Marca de origem em cada discursiva, para a auditoria e a frase "Rubrica sem página do material" valerem por questão; `isSoRubrica` revista quando o conteúdo guardar a origem, com o teste que fixe | `TODO.md` |
| infra-guardian (2ª), revisor-geral (2ª), test-engineer (2ª) | `e2e/professor-ferramentas.spec.ts`, a marca `data-202-lido` depende de `Response.prototype.json`: dizer isso no comentário, ou trocar por um marcador que a tela exponha | `TODO.md` |
| test-engineer (2ª) | Tabela "Testes que provam a regra": linha "Conversa › cartão pelo menu" (`Conversa.test.tsx` e o `toBeInViewport` do e2e) e "duas disciplinas na mesma turma…" na linha "§6 Ferramentas › Rubrica"; `cenarios.md` §6, linha "Conversa", citar `professor-ferramentas.spec.ts` e `Conversa.test.tsx` | Tarefa 10.0, que mexe na Conversa e na linha §6 Conversa do `cenarios.md` |
| frontend-reviewer (2ª) | No celular, a caixa de pedido presa (desligada com o cartão no formulário) e a barra de baixo deixam cerca de 400 dos 800 px para o cartão Rubrica: encolher a caixa nesse estado | `TODO.md` |
| frontend-reviewer (2ª) | A 360 px a barra de baixo corta o rótulo "FERRAMEN..." | Já está no `TODO.md` (X3, item (a) das recomendações de tela) |
| conformidade-reviewer (2ª) | Fotos "celular-2" quase vazias | Recusada: é a sobra da fatia da captura; o conteúdo está inteiro na "celular-1" |

Repetidas da rodada 1 (IA sem marca na lista de Criados, nível numérico, texto de aluno colado, "5 de 4 alunos enviaram", títulos iguais e cortados em Criados) já estão na tabela "Sem aplicar" de `.processo/ordens/9_task-r1.md`.

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-14 04:07:59 | 2026-12-14 04:08:32 | `tenancy-guardian` | 1 | APROVADO | a538a03a9a26a5c3d |
| 2026-12-14 04:07:45 | 2026-12-14 04:08:34 | `privacy-guardian` | 1 | APROVADO | a0a049daf01c06ad2 |
| 2026-12-14 04:07:31 | 2026-12-14 04:08:59 | `conformidade-reviewer` | 1 | APROVADO | a2671ee80bc10352c |
| 2026-12-14 04:08:13 | 2026-12-14 04:09:03 | `infra-guardian` | 1 | APROVADO | a3ba76a2c41f9ec2a |
| 2026-12-14 04:08:41 | 2026-12-14 04:10:45 | `revisor-geral` | 1 | REPROVADO | ad36b801a87b4976d |
| 2026-12-14 04:08:27 | 2026-12-14 04:11:16 | `test-engineer` | 1 | APROVADO | ac826d34c65899534 |
| 2026-12-14 04:07:17 | 2026-12-14 04:11:42 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | aa16019c7f690b20c |
| 2026-12-14 05:53:22 | 2026-12-14 05:53:37 | `tenancy-guardian` | 2 | APROVADO | a2abacd0778fbf92e |
| 2026-12-14 05:52:50 | 2026-12-14 05:53:37 | `conformidade-reviewer` | 2 | APROVADO | a4f11c02a39c285b9 |
| 2026-12-14 05:53:06 | 2026-12-14 05:53:49 | `privacy-guardian` | 2 | APROVADO | ad673cbce92c4e62f |
| 2026-12-14 05:53:39 | 2026-12-14 05:53:59 | `infra-guardian` | 2 | APROVADO | a6795a573a0b3452b |
| 2026-12-14 05:52:34 | 2026-12-14 05:54:02 | `frontend-reviewer` | 2 | APROVADO | a142c9e0f3d6c99f8 |
| 2026-12-14 05:54:15 | 2026-12-14 05:55:06 | `revisor-geral` | 2 | APROVADO | aa4cfd15d0169becc |
| 2026-12-14 05:53:55 | 2026-12-14 05:55:25 | `test-engineer` | 2 | APROVADO | ad1c9ed3f6cbbe7c4 |
