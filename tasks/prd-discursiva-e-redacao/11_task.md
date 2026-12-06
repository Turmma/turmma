# Tarefa 11.0 — Tela: escrever à mão, editar a rubrica e aplicar com as duas opções

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 4.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `frontend-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

A professora escreve à mão uma redação ou discursivas a partir de Criados, acrescenta discursivas a uma atividade gerada e edita
enunciado, habilidade, limite e rubrica no artefato até aplicar; ao aplicar, escolhe se o aluno lê a rubrica e se a correção é
cega. O que foi escrito à mão não leva o selo da IA.

## Contexto necessário

- `techspec.md` §3 (limites), §4 (as duas rotas da 2.0 e o `POST /v1/atividades-aplicadas`), §5.1, §5.2, §7b(d), §9 (o primeiro
  parágrafo e as linhas "Escrever à mão" e "Aplicar")
- `prd.md` RF1, RF2, RF3a, RF4, RF7
- `cenarios.md` §1 (RF4 "rubrica 5 × 6", §7b(d) "o artefato à mão sem `AgentSignature`"), §6 (Editor e Aplicar)
- `.claude/rules/50` (estados, 44 px, rótulo em todo campo, uma ação cheia por tela), `70` (4a)
- `docs/interface.md` §1.2 e §1.9 (o padrão das seções de tela), §6 ("Em toda tela")
- Código: `apps/web/src/areas/professor/artefatos/Artefato.tsx` (onde entra o `AgentSignature`), `TrocaDeHabilidade.tsx` (a
  edição dentro do artefato, com o porquê do desligado), `Criados.tsx`; `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx`
  e os textos de aplicar em `aprovar.ts` (por volta da 224–234)

## Subtarefas

- [x] 11.1 — "Escrever à mão" em Criados: redação, ou discursivas, com turma, disciplina e título; abre o artefato criado
- [x] 11.2 — O editor no artefato: enunciado, habilidade (a lista da troca), limite, rubrica de 1 a 6 critérios com 2 a 6
  níveis (nome e descrição), erro por campo; aplicado ou adaptado, só leitura com a frase do porquê; o à mão sem `AgentSignature`
- [x] 11.3 — Aplicar: "O aluno lê a rubrica antes de responder" e "Correção cega", ligados, só com discursiva; "No papel"
  desligado com o porquê quando há discursiva
- [x] 11.4 — `docs/interface.md`: a seção nova "Discursiva e redação" (Parte A desta tela e do Aplicar; medidas, textos,
  44 px, `role="status"`, `fieldset` por critério); o roteiro da demonstração conferido contra
  `e2e/roteiro-da-demonstracao.spec.ts` no passo de aplicar
- [x] 11.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/artefatos/Criados.tsx` | alterado |
| `apps/web/src/areas/professor/artefatos/Artefato.tsx` | alterado |
| `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx` | novo |
| `apps/web/src/areas/professor/artefatos/EscreverAMao.tsx` | novo (divergência: o diálogo de 11.1) |
| `e2e/support/assistente.ts` | alterado (divergência: as rotas simuladas novas) |
| `TODO.md` | alterado (os dois itens da 11.0) |
| `apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts` | novo |
| `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx` | novo |
| `apps/web/src/areas/professor/artefatos/api/artefatos.ts` | alterado |
| `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/aprovar.ts` | alterado |
| `e2e/professor-discursiva-editor.spec.ts` | novo |
| `docs/interface.md` | alterado |
| `docs/roteiro-da-demonstracao.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| rubrica 5 × 6 de "0" a "200" | unidade de tela | salva e mostra | | `EditorDeDiscursivas.test.tsx` › a rubrica de 5 critérios com 6 níveis |
| nível sem nome; o 7º nível; o 7º critério | unidade de tela | erro no campo, sem chamar a API | o 6º entra | `EditorDeDiscursivas.test.tsx` › nível sem nome…; › o 6º nível e o 6º critério entram… |
| contador do limite e do enunciado | unidade de tela | os tetos da §3, o limite de 100 a 1.500 (1.500 e 100 passam) e o da redação de 500 a 5.000 | | `EditorDeDiscursivas.test.tsx` › os tetos do enunciado e do limite (4 casos) |
| artefato aplicado | unidade de tela | só leitura, a frase do porquê; o editor aberto fecha quando a releitura traz a atividade já aplicada | o não aplicado edita | `EditorDeDiscursivas.test.tsx` › depois de aplicar ou adaptar (6 casos) |
| `CONFLITO` no salvar (aplicado por outra aba) | unidade de tela | a frase, o editor relido | | `EditorDeDiscursivas.test.tsx` › o CONFLITO ao salvar… |
| artefato à mão | unidade de tela | sem `AgentSignature`; a versão adaptada dele não diz "Escrita por você." | o gerado com discursiva tem | `EditorDeDiscursivas.test.tsx` › a assinatura da IA (4 casos) |
| diálogo "Escrever à mão": a habilidade se escolhe depois; os vínculos carregando, em erro (com "Tentar de novo") e sem turma; dois envios seguidos mandam um só pedido | unidade de tela | a frase da habilidade; o vazio só com a leitura terminada sem erro; o erro não diz que não há turma; um só `POST` | | `EditorDeDiscursivas.test.tsx` › Escrever à mão, em Criados (os casos "a redação escrita vai com a turma…", que confere a frase de que a habilidade se escolhe depois; "com a leitura dos vínculos…"; "sem vínculo confirmado…"; e "dois envios seguidos…") |
| isolamento do `PUT /discursivas` e do `POST /a-mao` (outra escola, outra turma, outra disciplina) | integração (2.0) | o 404 do inexistente, igual ao id que não existe | a dona alcança | `apps/api/src/artefato/discursiva-a-mao.int.test.ts` › isolamento ("a outra escola: a turma, a disciplina e o artefato dela respondem como o inexistente…"; "na própria escola: sem vínculo na turma…"). A tela não repete: o mock do e2e tem uma escola só |
| aplicar com discursiva | unidade de tela | os dois interruptores ligados, e o pedido os leva | sem discursiva, não aparecem | `AplicacaoDoArtefato.test.tsx` › a atividade com discursiva (8 casos) |
| "No papel" com discursiva | unidade de tela | desligado com o porquê | sem discursiva, "No papel" ligado | `AplicacaoDoArtefato.test.tsx` › "No papel" fica desligado…; › a atividade sem discursiva não diz o texto do papel… |
| estados de Criados e do artefato: carregando, erro, vazio, com dado | unidade de tela e e2e | | o vazio só com a leitura terminada | `Criados.test.tsx` › Criados: os quatro estados (já existia: o botão novo não muda a lista); `e2e/professor-discursiva-editor.spec.ts` › a leitura tem o botão de editar… |
| recomeço, um caso cada: (1) a segunda professora na mesma aba, sem reload; (2) a mesma entrada de novo (o mesmo endereço colado na aba); (3) a resposta atrasada da anterior, segurada com `page.route` desde antes da primeira leitura; (4) a lista relida (invalidada de dentro da página) ou a falha com o diálogo aberto | e2e | nada da anterior; o foco e o aviso da tentativa anterior saem | | `e2e/professor-discursiva-editor.spec.ts` › recomeço (1), (2), (3) e (4), cada um com o nome no título do caso |
| 1366 × 768 sem a página rolar (`paginaNaoRola`) e 360 px sem rolar de lado; 44 px nas ações principais ("Criar", "Salvar", "Aplicar à turma") | e2e | | | `e2e/professor-discursiva-editor.spec.ts` › a leitura tem o botão de editar…; › o botão abre o diálogo…; › o erro de um campo… (nos projetos `chromebook` e `celular`) |
| vocabulário de nota (`VOCABULARIO_DE_NOTA`) | e2e | ausente da tela | | `e2e/professor-discursiva-editor.spec.ts` › o botão abre o diálogo…; › a leitura tem o botão de editar… |

## Como testar

- Edição no artefato: `apps/web/src/areas/professor/artefatos/TrocaDeHabilidade.test.tsx` (o desligado com o porquê);
  `e2e/professor-artefato.spec.ts › os quatro estados…` (18) e `› recomeço: a professora seguinte entra pela tela…` (312).
- Aplicar: `e2e/professor-aplicacao.spec.ts › aplicar pede a escolha "é avaliativa?"…` (16).
- Peças: `paginaNaoRola` (`e2e/support/coordenacao.ts`), `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts`),
  `e2e/support/professor/criados.ts`.
- Comando: `npx vitest run apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx`;
  `node tools/ci/e2e.ts --manter-ambiente e2e/professor-discursiva-editor.spec.ts`.
- **Telas** (`professora`): Criados, `/criados` → "Escrever à mão"; o artefato, `/artefatos/:artefatoId` → o editor aberto, e
  aplicado (só leitura); Aplicar, no artefato → "Aplicar à turma", com discursiva. Mockup: nenhum.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

A prova do aluno (12.0); Corrigir (13.0); Aprovar (14.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| Dois arquivos fora da tabela prevista: `apps/web/src/areas/professor/artefatos/EscreverAMao.tsx` (o diálogo de 11.1) e `e2e/support/assistente.ts` (as rotas simuladas `POST /v1/artefatos/a-mao` e `PUT /v1/artefatos/:id/discursivas`, e a contagem de questões com discursiva no aplicar); `TODO.md` mudou nos dois itens da 11.0 | o diálogo não cabia em `Criados.tsx` sem passar de 300 linhas, e o e2e precisa das rotas simuladas | `techspec.md` §9 ("Escrever à mão, na tela"); `cenarios.md` §6, linha "Escrever à mão"; `docs/interface.md` §1.10 |
| O aviso de que as adaptações de linguagem não alcançam a discursiva mora na página da versão adaptada, e não no diálogo de decisão | o diálogo de decisão (`Time.tsx`) não conhece os tipos da adaptação; a página que "Abrir a versão" e "Ver e decidir" abrem os tem (decisão (a) do Joaquim) | `techspec.md` §9 ("Aviso das adaptações de linguagem"); `cenarios.md` §6, linha "Versão adaptada com discursiva"; `docs/interface.md` §1.10 |
| A criação à mão sai sem habilidade; ela se escolhe depois, no documento criado, e o diálogo diz isso | o seletor lê as candidatas do artefato (`GET /v1/habilidades-bncc?artefatoId=`), que ainda não existe na criação | `techspec.md` §9 ("Escrever à mão, na tela"); `cenarios.md` §6, linha "Escrever à mão"; `docs/interface.md` §1.10 |

## Mutações

--faltando: 175 linhas (41 blocos). Os 41 blocos prendem as cláusulas de regra: os limites (6 critérios, 6 níveis, o mínimo de 1 e de 2), o editor fechado (versão adaptada, aplicada, com versão adaptada), o `CONFLITO`, a assinatura da IA nos dois sentidos, o aviso das adaptações
de linguagem (as três e as que não valem), o "Gabarito" só com objetiva, a chave de envio (repete só com o mesmo corpo e muda com o conteúdo), "Criar" desligado sem turma, os dois interruptores (padrão ligado, pedido, resumo, só com discursiva), "No papel" desligado e as questões do resumo; e, da primeira rodada, o editor fechado pelo `vista.motivo` (na tela e com o editor aberto), os limites do total (0 e mais de 20 itens) e do limite de caracteres (100 a 1.500, 500 a 5.000), a frase da D55 na confirmação de aplicar, o gênero obrigatório e só na redação, "Escrita por você." fora da versão adaptada, o envio único (`enviando.current`) e o carregando e o erro dos vínculos no diálogo.
As outras 175 linhas são, na maioria, apresentação sob condição que o `e2e/professor-discursiva-editor.spec.ts` e o `EditorDeDiscursivas.test.tsx` percorrem sem prender uma cláusula cada: `{aberta && (…)}` e `{redacao && …}` de rótulo e legenda, `erros?.x`, `?? ''` do rascunho,
`arrow-cmp` de `find` e `filter` por chave, o foco (`abrindo.current`, `focoPendente.current`) e os `?:` de texto de botão ("Salvando…"/"Salvar", "Criando…"/"Criar"). Nenhuma é decisão de regra de negócio; o `test-engineer` diz quais pedir.

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o único critério e os dois níveis do mínimo não saem
-   if (discursiva.criterios.length <= 1) return undefined
+   if (discursiva.criterios.length <= 0) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o 6º nível e o 6º critério entram
-   if (discursiva.criterios.length >= MAXIMO_DE_CRITERIOS_DA_RUBRICA) return undefined
+   if (discursiva.criterios.length > MAXIMO_DE_CRITERIOS_DA_RUBRICA) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o 6º nível e o 6º critério entram
-   if (criterio === undefined || criterio.niveis.length >= MAXIMO_DE_NIVEIS_DO_CRITERIO) return undefined
+   if (criterio === undefined || criterio.niveis.length > MAXIMO_DE_NIVEIS_DO_CRITERIO) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o único critério e os dois níveis do mínimo não saem
-   if (criterio === undefined || criterio.niveis.length <= MINIMO_DE_NIVEIS_DO_CRITERIO) return undefined
+   if (criterio === undefined || criterio.niveis.length < MINIMO_DE_NIVEIS_DO_CRITERIO) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › a versão adaptada diz que repete a origem
-   if (artefato.origemId !== null) return TEXTO_DO_EDITOR_DA_VERSAO_ADAPTADA
+   if (false) return TEXTO_DO_EDITOR_DA_VERSAO_ADAPTADA
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o artefato aplicado é só leitura
-   if (artefato.aplicacoes.length > 0 || artefato.versoesAdaptadas.length > 0) return TEXTO_DO_EDITOR_FECHADO
+   if (artefato.versoesAdaptadas.length > 0) return TEXTO_DO_EDITOR_FECHADO
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o artefato que já tem versão adaptada também é só leitura
-   if (artefato.aplicacoes.length > 0 || artefato.versoesAdaptadas.length > 0) return TEXTO_DO_EDITOR_FECHADO
+   if (artefato.aplicacoes.length > 0) return TEXTO_DO_EDITOR_FECHADO
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o CONFLITO ao salvar
-   return erro instanceof ApiError && erro.codigo === ErrorCode.CONFLITO
+   return false
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › a versão adaptada de uma atividade sem discursiva não diz a frase
-   if ((artefato.conteudo.discursivas ?? []).length === 0) return false
+   if (false) return false
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › só com Fonte ampliada e Tempo adicional, a frase não aparece
-   return artefato.adaptacao.tipos.some((tipo) => ADAPTACOES_QUE_NAO_ALCANCAM_A_DISCURSIVA.includes(tipo))
+   return artefato.adaptacao.tipos.length > 0
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/Artefato.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o artefato à mão não leva a assinatura nem o selo da IA
-           {escritoAMao ? !adaptada && <p className="text-apoio">Escrita por você.</p> : <AgentSignature funcao={funcao} />}
+           {false ? !adaptada && <p className="text-apoio">Escrita por você.</p> : <AgentSignature funcao={funcao} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/Artefato.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › a atividade gerada que ganhou discursiva tem a assinatura
-           {escritoAMao ? !adaptada && <p className="text-apoio">Escrita por você.</p> : <AgentSignature funcao={funcao} />}
+           {true ? !adaptada && <p className="text-apoio">Escrita por você.</p> : <AgentSignature funcao={funcao} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/Artefato.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › com Linguagem direta, a tela diz
-         {adaptacaoNaoAlcancaADiscursiva(dados) && <p className="min-w-0 text-sm break-words text-sutil">{TEXTO_DAS_ADAPTACOES_E_A_DISCURSIVA}</p>}
+         {false && <p className="min-w-0 text-sm break-words text-sutil">{TEXTO_DAS_ADAPTACOES_E_A_DISCURSIVA}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/Artefato.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › a redação à mão, sem objetiva, não tem o interruptor
-               {dados.conteudo.tipo === 'atividade_objetiva' && dados.conteudo.questoes.length > 0 && (
+               {dados.conteudo.tipo === 'atividade_objetiva' && (
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › a atividade à mão só com discursivas não deixa tirar a última
-           removivel={rascunho.formato === 'discursiva' && (rascunhos.length > 1 || objetivas > 0)}
+           removivel={rascunho.formato === 'discursiva'}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › com 19 objetivas e uma discursiva
-         <Button variante="secundario" className="self-start" disabled={desligado || vagas === 0} onClick={() => mudar([...rascunhos, discursivaVazia('discursiva')])}>
+         <Button variante="secundario" className="self-start" disabled={desligado} onClick={() => mudar([...rascunhos, discursivaVazia('discursiva')])}>
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EscreverAMao.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › reenviar o mesmo corpo repete a chave de envio
-   return anterior?.assinatura === assinatura ? anterior.chave : crypto.randomUUID()
+   return crypto.randomUUID()
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EscreverAMao.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › mudar o tema de uma discursiva também sorteia outra chave
-   return anterior?.assinatura === assinatura ? anterior.chave : crypto.randomUUID()
+   return anterior !== undefined ? anterior.chave : crypto.randomUUID()
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EscreverAMao.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › sem vínculo confirmado, a tela diz e não deixa criar
-         <Button type="submit" disabled={criando || semTurma}>
+         <Button type="submit" disabled={criando}>
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › a atividade sem discursiva não mostra os dois interruptores
-   const comDiscursiva = artefato.conteudo.tipo === 'atividade_objetiva' && (artefato.conteudo.discursivas?.length ?? 0) > 0
+   const comDiscursiva = artefato.conteudo.tipo === 'atividade_objetiva' && (artefato.conteudo.discursivas?.length ?? 0) >= 0
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › com discursiva, os dois interruptores abrem ligados
-     definirCorrecaoCega(true)
+     definirCorrecaoCega(false)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › com discursiva, os dois interruptores abrem ligados
-     definirMostrarRubrica(true)
+     definirMostrarRubrica(false)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › com os padrões, o resumo diz que o aluno lê a rubrica
-     aplicar.mutate({ ...(escolhida.avaliativa && conferida.pedido !== undefined ? { avaliativa: true, ...conferida.pedido } : { avaliativa: false }), ...(discursiva ?? {}) })
+     aplicar.mutate({ ...(escolhida.avaliativa && conferida.pedido !== undefined ? { avaliativa: true, ...conferida.pedido } : { avaliativa: false }) })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" fica desligado na avaliativa com discursiva
-             <OptionCard key={opcao.valor} tipo="radio" nome="modo-da-prova" valor={opcao.valor} rotulo={opcao.rotulo} marcada={formulario.modo === opcao.valor} desligada={desligados || (comDiscursiva && opcao.valor === 'papel_foto')} aoMudar={(marcada) => {
+             <OptionCard key={opcao.valor} tipo="radio" nome="modo-da-prova" valor={opcao.valor} rotulo={opcao.rotulo} marcada={formulario.modo === opcao.valor} desligada={desligados} aoMudar={(marcada) => {
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › desligar os dois muda o resumo e o pedido
-   if (discursiva !== undefined) resumo.push({ rotulo: 'Rubrica', valor: discursiva.mostrarRubrica ? 'O aluno a lê antes de responder' : 'O aluno não a lê' }, { rotulo: 'Correção', valor: discursiva.correcaoCega ? 'Às cegas' : 'Com o nome do aluno' })
+   if (discursiva !== undefined) resumo.push({ rotulo: 'Rubrica', valor: 'O aluno a lê antes de responder' }, { rotulo: 'Correção', valor: 'Às cegas' })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › o resumo diz só "1 discursiva" quando não há objetiva
-     ...(conteudo.questoes.length > 0 ? [formatQuantity(conteudo.questoes.length, 'objetiva', 'objetivas')] : []),
+     ...[formatQuantity(conteudo.questoes.length, 'objetiva', 'objetivas')],
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › a redação sozinha aparece no resumo
-   const redacao = discursivas.length === 1 && discursivas[0]?.formato === 'redacao'
+   const redacao = false
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o artefato aplicado é só leitura, com a frase do porquê; o que ainda não foi aplicado tem o botão que edita
-         {...(editando || vista.motivo !== undefined ? {} : { acao: <BotaoDeEditar botaoRef={foco.botaoDeEditar} rotulo={vista.rotuloDoBotao} aoClicar={entrarNaEdicao} /> })}
+         {...(editando ? {} : { acao: <BotaoDeEditar botaoRef={foco.botaoDeEditar} rotulo={vista.rotuloDoBotao} aoClicar={entrarNaEdicao} /> })}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o editor aberto fecha quando a releitura traz a atividade já aplicada: o que estava escrito não fica na tela
-   const editando = rascunhos !== undefined && vista.motivo === undefined
+   const editando = rascunhos !== undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › sem nenhuma questão no total, a atividade não vale; com 20 objetivas, nenhuma discursiva cabe; com 19, uma
-   if (rascunhos.length + objetivas === 0) geral = TEXTO_DO_TOTAL_VAZIO
+   if (rascunhos.length + objetivas === -1) geral = TEXTO_DO_TOTAL_VAZIO
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › sem nenhuma questão no total, a atividade não vale; com 20 objetivas, nenhuma discursiva cabe; com 19, uma
-   else if (rascunhos.length + objetivas > MAXIMO_DE_ITENS_NA_ATIVIDADE) geral = TEXTO_DA_DISCURSIVA_A_MAIS
+   else if (rascunhos.length + objetivas >= MAXIMO_DE_ITENS_NA_ATIVIDADE) geral = TEXTO_DA_DISCURSIVA_A_MAIS
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › a conferência do limite da redação: 500 e 5.000 passam, 499 e 5.001 recusam
-   if (!(numero >= MINIMO_DO_LIMITE_DE_CARACTERES[formato] && numero <= MAXIMO_DO_LIMITE_DE_CARACTERES[formato])) return `O limite vai ${textoDoIntervaloDoLimite(formato)}, em número inteiro.`
+   if (!(numero > MINIMO_DO_LIMITE_DE_CARACTERES[formato] && numero <= MAXIMO_DO_LIMITE_DE_CARACTERES[formato])) return `O limite vai ${textoDoIntervaloDoLimite(formato)}, em número inteiro.`
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › a conferência do limite da redação: 500 e 5.000 passam, 499 e 5.001 recusam
-   if (!(numero >= MINIMO_DO_LIMITE_DE_CARACTERES[formato] && numero <= MAXIMO_DO_LIMITE_DE_CARACTERES[formato])) return `O limite vai ${textoDoIntervaloDoLimite(formato)}, em número inteiro.`
+   if (!(numero >= MINIMO_DO_LIMITE_DE_CARACTERES[formato] && numero < MAXIMO_DO_LIMITE_DE_CARACTERES[formato])) return `O limite vai ${textoDoIntervaloDoLimite(formato)}, em número inteiro.`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › com discursiva, os dois interruptores abrem ligados, com o que cada um faz embaixo, e o efeito diz que a correção é da professora
-           efeito={ehAvaliativa && formulario.modo === 'papel_foto' ? EFEITO_DE_APLICAR_NO_PAPEL : comDiscursiva ? EFEITO_DE_APLICAR_COM_DISCURSIVA : EFEITO_DE_APLICAR}
+           efeito={ehAvaliativa && formulario.modo === 'papel_foto' ? EFEITO_DE_APLICAR_NO_PAPEL : false ? EFEITO_DE_APLICAR_COM_DISCURSIVA : EFEITO_DE_APLICAR}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EscreverAMao.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › dois envios seguidos do formulário, antes de a resposta chegar, mandam um só pedido
-     if (enviando.current) return false
+     if (false) return false
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EscreverAMao.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › com a leitura dos vínculos no ar, o diálogo diz que carrega, sem o vazio nem o erro, e não deixa criar
-   if (vinculos.isPending) return <LoadingState rotulo="Carregando as suas turmas…" />
+   if (false) return <LoadingState rotulo="Carregando as suas turmas…" />
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/EscreverAMao.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › com a leitura dos vínculos em erro, o diálogo diz o que fazer e oferece "Tentar de novo", sem dizer que não há turma
-   if (vinculos.isError) return <ErrorState erro={vinculos.error} tentando={vinculos.isFetching} aoTentarDeNovo={() => void vinculos.refetch({ cancelRefetch: false })} />
+   if (false) return <ErrorState erro={vinculos.error} tentando={vinculos.isFetching} aoTentarDeNovo={() => void vinculos.refetch({ cancelRefetch: false })} />
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/Artefato.tsx
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › a versão adaptada de um artefato à mão não diz "Escrita por você.": quem a gerou foi a adaptação
-           {escritoAMao ? !adaptada && <p className="text-apoio">Escrita por você.</p> : <AgentSignature funcao={funcao} />}
+           {escritoAMao ? <p className="text-apoio">Escrita por você.</p> : <AgentSignature funcao={funcao} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o gênero é obrigatório e o texto motivador aceita 3.000
-   const genero = redacao ? conferirTextoObrigatorio(discursiva.genero, MAXIMO_DO_GENERO, 'Diga o gênero do texto que o aluno vai escrever.', `O gênero passa de ${String(MAXIMO_DO_GENERO)} caracteres.`) : undefined
+   const genero = false ? conferirTextoObrigatorio(discursiva.genero, MAXIMO_DO_GENERO, 'Diga o gênero do texto que o aluno vai escrever.', `O gênero passa de ${String(MAXIMO_DO_GENERO)} caracteres.`) : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o pedido leva o gênero e o texto motivador só na redação, e a habilidade pelo código
-     ...(redacao ? { genero: discursiva.genero } : {}),
+     ...(true ? { genero: discursiva.genero } : {}),
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
teste: apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx › o pedido leva o gênero e o texto motivador só na redação, e a habilidade pelo código
-     ...(redacao && discursiva.textoMotivador.trim() !== '' ? { textoMotivador: discursiva.textoMotivador } : {}),
+     ...(discursiva.textoMotivador.trim() !== '' ? { textoMotivador: discursiva.textoMotivador } : {}),
```

## Recomendações sem aplicar

- **O selo da IA item a item** (`conformidade-reviewer`, 2.0; TODO.md): na atividade **gerada** que ganhou discursiva à mão, `escritoAMao` é falso e a assinatura do Assistente fica no documento inteiro, inclusive sobre a discursiva que ela escreveu. A 11.0 diz "Escrita por você." só no
  artefato inteiro à mão; marcar a discursiva escrita à mão dentro de uma atividade gerada pede um campo por item no contrato (hoje não há). Dono: Arquiteto.
- **Aviso para não pôr nome de aluno no enunciado** (`privacy-guardian`, 3.0; TODO.md): o editor não traz esse aviso, e o PDF leva o enunciado inteiro. Uma frase de ajuda no campo cobriria o editor e o PDF; não entrou porque o texto é de produto.
- **O PDF leva a rubrica sempre** (`conformidade-reviewer`, 3.0; TODO.md): o diálogo de aplicar diz se o aluno lê a rubrica na tela, mas o PDF exportado a traz de qualquer jeito; a 11.0 não diz isso à professora. Falta a frase (produto).

Da primeira rodada de revisão (ordem `.processo/ordens/11_task-r1.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | O aviso para não pôr nome de aluno no enunciado, no tema ou no texto motivador | Já em `TODO.md` e em "Recomendações sem aplicar": o texto é de produto |
| privacy-guardian (1ª) | A assinatura da chave de envio não deve ir a armazenamento nem a log | Sem ação: nada é persistido hoje; fica como cuidado para quem mexer depois |
| tenancy-guardian (1ª) | O mock do e2e responder 404 também ao `PUT` de artefato de outra turma ou escola | Recusada: o mock tem uma escola só; o isolamento do `PUT` está no teste de integração da 2.0 e no recomeço (1) |
| infra-guardian (1ª) | Travar o salvar por `ref`, como o `EscreverAMao` | Recusada: o `PUT` troca a lista inteira e dá o mesmo resultado; a API já trava o artefato (`for update`) |
| infra-guardian (1ª) | Versão no `PUT /discursivas`, com `CONFLITO` quando não bater | Muda o contrato da 2.0: `TODO.md`, dono Arquiteto |
| frontend-reviewer (1ª) | O vazio de Criados citar "Escrever à mão" | Texto de tela é de produto: `TODO.md` |
| frontend-reviewer (1ª) | O `<h3>` "Editando. Nada muda…" virar parágrafo com foco | Muda a estrutura e os testes que o buscam pelo título: `TODO.md` |
| frontend-reviewer (1ª), revisor-geral (1ª), conformidade-reviewer (1ª) | Foto do editor aberto, do só leitura e do Aplicar com discursiva; vitrine com atividade com discursiva | Fora desta tarefa: o Validador fotografa cada requisito com tela; a vitrine, `TODO.md` |
| revisor-geral (1ª) | `textoDaFalhaDoEditor` responde ao `CONFLITO` na criação com o texto do editor fechado | Recusada: a rota `a-mao` não responde `CONFLITO`; o texto é de produto |
| revisor-geral (1ª) | Dividir `EditorDeDiscursivas.tsx` (589 linhas) em leitura e formulário | Não é barata e não muda comportamento: `TODO.md` |
| revisor-geral (1ª), conformidade-reviewer (1ª) | A vitrine mostra "Escrita por você." numa atividade de aparência gerada: os seeds de e2e gravam a atividade sem `execucao_agente` | Fora desta tarefa (cinco arquivos de seed): `TODO.md` |
| conformidade-reviewer (1ª) | O selo da IA item a item na atividade gerada que ganhou discursiva à mão | Já em `TODO.md`: contrato, dono Arquiteto |
| conformidade-reviewer (1ª) | O PDF sempre traz a rubrica | Já em `TODO.md`: texto de produto |
| conformidade-reviewer (1ª) | A versão adaptada de uma atividade à mão fica com a linha da assinatura vazia | Texto de tela é de produto: `TODO.md` |

Da segunda rodada (`.processo/ordens/11_task-r2.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral, infra-guardian, frontend-reviewer e test-engineer (2ª) | Em `e2e/professor-discursiva-editor.spec.ts` o comentário "// Aplicar com discursiva: …" está no fim da linha do `expect`; quebrar a linha | `TODO.md`: mexer no arquivo agora invalidaria a rodada |
| revisor-geral (2ª) | O caso "o erro de um campo…" do e2e junta o editor e o Aplicar; um caso próprio isolaria as falhas | Não é barata: cada caso a mais pesa no teto de 197 casos da fatia. `TODO.md` |
| revisor-geral e test-engineer (2ª) | `invalidarConsultas` depende da árvore interna do React; comentar de qual versão, ou expor o `QueryClient` só no build de teste | Muda o build de teste: `TODO.md` |
| tenancy-guardian (2ª) | Tipar o parâmetro `discursivas` de `criarArtefatoDoVinculo` com o contrato da discursiva | `TODO.md` |
| privacy-guardian (2ª) | Seeds de atividade gerada sem `execucao_agente` | Já em `TODO.md` |
| privacy-guardian (2ª) | O aviso para não pôr nome de aluno no enunciado, no tema ou no texto motivador | Já em `TODO.md`: texto de produto |
| conformidade-reviewer (2ª) | Fotos do editor aberto, do só leitura e do Aplicar com discursiva | Já em `TODO.md`; o Validador fotografa |
| conformidade-reviewer e frontend-reviewer (2ª) | Versão adaptada sem assinatura; o vazio de Criados citar "Escrever à mão"; o `<h3>` do editor virar parágrafo com foco | Já em `TODO.md` (1ª rodada) |
| infra-guardian (2ª) | Versão no `PUT /discursivas` | Já em `TODO.md`: contrato da 2.0, Arquiteto |
| frontend-reviewer (2ª) | `ErrorState` do diálogo aparece com turmas já na mão se a releitura falhar depois; mostrar só sem `data` | Muda comportamento e pede teste e bloco: `TODO.md` |
| frontend-reviewer (2ª) | A foto mostra "Escrita por você." numa atividade de aparência gerada | Já em `TODO.md`: o seed da vitrine |
| test-engineer (2ª) | A linha do diálogo na tabela não citava o caso da frase "a habilidade se escolhe depois" | Feito no documento |
| test-engineer (2ª) | O caso do erro dos vínculos exige "um alerta com texto", e não a frase do `ErrorState` para o 500 | `TODO.md`: arquivo de teste |
| test-engineer (2ª) | O `aria-describedby` do fieldset do "No papel" não tem asserção | `TODO.md`: arquivo de teste |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-06 03:56:44 | 2026-12-06 03:57:25 | `privacy-guardian` | 1 | APROVADO | a5011b0e838a1d127 |
| 2026-12-06 03:57:04 | 2026-12-06 03:57:32 | `tenancy-guardian` | 1 | APROVADO | aa3071762f1df207f |
| 2026-12-06 03:57:07 | 2026-12-06 03:57:50 | `infra-guardian` | 1 | APROVADO | a4654ef514813affd |
| 2026-12-06 03:56:50 | 2026-12-06 03:58:13 | `frontend-reviewer` | 1 | APROVADO | ad0bc46deb6c96d4a |
| 2026-12-06 03:57:01 | 2026-12-06 03:58:45 | `revisor-geral` | 1 | REPROVADO | abd30b3601c7ed0d7 |
| 2026-12-06 03:56:38 | 2026-12-06 03:59:14 | `conformidade-reviewer` | 1 | APROVADO | a443c9f53a71ea543 |
| 2026-12-06 03:56:55 | 2026-12-06 03:59:59 | `test-engineer` | 1 | REPROVADO | a4db26b99a572558f |
| 2026-12-06 04:54:57 | 2026-12-06 04:55:38 | `revisor-geral` | 2 | APROVADO | a521a5e8126434d32 |
| 2026-12-06 04:55:21 | 2026-12-06 04:55:43 | `tenancy-guardian` | 2 | APROVADO | a8e5a4faef915bdd3 |
| 2026-12-06 04:55:17 | 2026-12-06 04:55:47 | `privacy-guardian` | 2 | APROVADO | a509bba108de8a1de |
| 2026-12-06 04:55:12 | 2026-12-06 04:55:51 | `conformidade-reviewer` | 2 | APROVADO | ae08916543d4f5b7d |
| 2026-12-06 04:55:26 | 2026-12-06 04:55:52 | `infra-guardian` | 2 | APROVADO | a8d4175d1ab2422b6 |
| 2026-12-06 04:55:05 | 2026-12-06 04:56:12 | `frontend-reviewer` | 2 | APROVADO | aaa4a3a19409981be |
| 2026-12-06 04:54:47 | 2026-12-06 04:56:17 | `test-engineer` | 2 | APROVADO | a7cff5690d8bafc98 |
