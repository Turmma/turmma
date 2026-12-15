# Tarefa 11.0 — Telas Aplicar e Prova no papel: imprimir as discursivas, marcar presente e a contagem

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 6.0, 10.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`, `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

O professor aplica no papel a atividade com discursiva, imprime a folha das discursivas ao lado dos cadernos, marca presença na prova só discursiva e vê, encerrada, "Discursivas: N de M lançadas" por aluno.

## Contexto necessário

- `techspec.md` §9 (Aplicar, Prova no papel)
- `prd.md` RF4, RF5, §7
- `cenarios.md` §6 (Aplicar, Prova no papel; os textos desmentidos: o porquê em `AplicacaoDoArtefato.tsx:182`, "Correção cega" no papel, "0 de 0"; os leitores: `ProvaNoPapel.tsx`, `EncerramentoDaAtividade.tsx`, `AtividadesDaTurma.tsx`)
- `.claude/rules/50` (tela), `docs/interface.md` (a seção "Discursiva e redação"); a 1366 × 768 sem a página rolar (`paginaNaoRola`, `e2e/support/coordenacao.ts`), 360 px sem rolagem lateral, alvos de 44 px, `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts`)
- Código: `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx`; `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx`, `painel-no-papel.ts`, `LancarAMao.tsx`, `impressao-no-papel.ts`, `api.ts`
- Da 5.0: a API deixou de responder `MODO_INVALIDO` no papel com discursiva. A mensagem do código em `packages/shared/src/errors/messages.ts` ("Atividade com questão discursiva ainda não pode ser aplicada no papel…") e o comentário em `AplicacaoDoArtefato.tsx:182` ficam para esta tarefa, que libera o papel na tela. No papel, `correcaoCega: true` é `ENTRADA_INVALIDA`: o pedido da tela não pode levá-lo (ausente ou `false`)
- Da 5.0: a vaga por usuário é uma só para os dois PDFs do papel. Se o "Imprimir" disparar `cadernos.pdf` e `discursivas.pdf` juntos, o segundo volta `429 PDF_OCUPADO` com o motivo `usuario`: a tela baixa um depois do outro, ou repete pelo `Retry-After`
- Da 5.0: a API não lança mais o `MODO_INVALIDO` (o comentário em `packages/shared/src/errors/error-code.ts` o diz). Se esta tarefa decidir que ele não tem uso, o código sai junto com a mensagem (`messages.ts`) e o status (`packages/core/src/error/domain.exception.ts`), para não sobrar código de erro morto
- Da 6.0: o aluno marcado presente sai na lista das folhas com `situacao` `manual`, e o painel de hoje diz "(lançada à mão)" (`painel-no-papel.ts`); na prova sem objetiva a tela precisa dizer que ele está presente. Marcar é o `PUT …/respostas` com `marcas: []`, e desfazer é o `DELETE` de sempre

## Subtarefas

- [x] 11.1 — Aplicar: o papel liberado com discursiva, sem "Correção cega" (com o porquê), "Imprimir a rubrica na folha das discursivas"
- [x] 11.2 — Prova no papel: "Imprimir as discursivas"; sem objetiva, "Marcar presente" e "Desfazer"; encerrada, a contagem por aluno
- [x] 11.3 — Os leitores da estrutura estendida, sem "0 de 0"; `docs/interface.md`
- [x] 11.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx` | alterado |
| `apps/web/src/areas/professor/prova-no-papel/` | alterado |
| `e2e/professor-prova-no-papel.spec.ts` | alterado |
| `e2e/professor-painel-no-papel.spec.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §6 Aplicar | unidade de tela | papel liberado; sem "Correção cega", com o porquê; "Imprimir a rubrica…" | o pedido sem `correcaoCega`, a rubrica da folha em vez da do aluno, e a prova só discursiva sem versões nem embaralhar | `AplicacaoDoArtefato.test.tsx › "No papel" fica liberado com discursiva, sem "Correção cega"…`; `› só com discursiva, o papel não pede versões…`; `› quem escolheu "No papel" e voltou a "É prática" vê a correção cega de novo…` |
| §6 Prova no papel | unidade de tela e e2e | "Imprimir as discursivas"; sem objetiva, "Marcar presente" e "Desfazer"; "N de M lançadas" | a só de objetivas sem o botão; a sem objetiva sem caderno, leitura, letra nem código; singular e plural de "lançada" | `PresencaNoPapel.test.tsx › "Imprimir as discursivas" fica ao lado dos cadernos…`; `› só de objetivas, o botão das discursivas não existe…`; `› "Desfazer" confirma antes…`; `› diz "N de M lançadas"…`; `e2e/professor-painel-no-papel.spec.ts › com objetiva e discursiva, "Imprimir as discursivas" fica ao lado de "Imprimir cadernos"…` |
| os leitores | unidade | `ProvaNoPapel.tsx`, `EncerramentoDaAtividade.tsx`, `AtividadesDaTurma.tsx`: nunca "0 de 0" | a lista, a situação, o texto da aberta e o do encerramento contam presentes, e não respostas nem acertos | `Atividade.test.tsx › antes da aprovação: a porta mostra "Prova no papel · 24/11"…`; `EncerramentoDaAtividade.test.tsx › o botão é "Encerrar a prova", a confirmação conta os presentes…`; `AtividadesDaTurma.test.tsx › a linha da lista no papel conta presentes…`; `› encerrada no papel sem ninguém presente…` |
| os textos desmentidos | unidade | `AplicacaoDoArtefato.tsx:182` e "Correção cega": `grep` vazio | a frase antiga e o `MODO_INVALIDO` não estão em `apps`, `packages`, `e2e` nem em `docs/interface.md` (`grep` vazio) | `AplicacaoDoArtefato.test.tsx › "No papel" fica liberado com discursiva…`; `packages/shared/src/assistente/discursiva.test.ts › os três erros novos têm frase própria` |
| erros | unidade de tela | `PDF_OCUPADO`; o `404` do "Marcar presente" depois de encerrar | a frase do usuário, não a genérica; os dois PDFs na mesma vaga; o erro na linha do aluno, que fica quando o botão sai | `PresencaNoPapel.test.tsx › "Imprimir as discursivas" baixa o PDF delas, um por vez…`; `› os dois PDFs dividem a vaga…`; `› o \`404\` diz que a prova pode ter sido encerrada…`; `› a presença recusada com a prova que encerrou…`; `e2e/professor-painel-no-papel.spec.ts › a prova encerrada por fora com o painel aberto…` |
| estados | unidade de tela | a contagem só com a leitura terminada | enquanto o artefato é lido não há botão nem alerta; com a falha, a frase e "Tentar de novo" | `PresencaNoPapel.test.tsx › só de objetivas, o botão das discursivas não existe, depois de o artefato chegar`; `› se não dá para saber se há discursiva…`; `› com ninguém marcado, o convite é imprimir as discursivas e marcar…` |
| recomeço | e2e | "Marcar" com o pedido no ar (`rede.segurar()`); a contagem da aplicação anterior atrasada; falha no item; lista recarregada | a outra prova não herda "Marcando…" nem o erro que chega depois | `e2e/professor-painel-no-papel.spec.ts › recomeço: com o "Marcar presente" no ar, a outra prova não herda…`; `AtividadesDaTurma.test.tsx › o erro do PDF de uma prova não aparece na outra…` |
| clique duplo em "Marcar presente" | unidade de tela | um `PUT` | dois cliques no mesmo instante, antes de o botão se desligar | `PresencaNoPapel.test.tsx › o clique duplo manda um \`PUT\` só…`; `› duas alunas com o mesmo nome…`; `e2e/professor-painel-no-papel.spec.ts › só discursiva: "Marcar presente" com o pedido no ar manda um só…` |
| 1366 × 768, 360 px, 44 px, `VOCABULARIO_DE_NOTA` | e2e | `paginaNaoRola` com 45 alunos | a prova só discursiva, a lista mais comprida do painel | `e2e/professor-painel-no-papel.spec.ts › só discursiva com 45 alunos…`; `e2e/professor-prova-no-papel.spec.ts › só com discursiva, "No papel": a rubrica na folha…` |

## Como testar

- E2E: `e2e/professor-prova-no-papel.spec.ts › "No papel": o pedido leva o modo e as versões…`, `› no papel, o diálogo cabe a 1366 × 768…`, `› recomeço: aplicar de novo abre em "No computador"…`.
- Unidade: `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx`, `LancarAMao.test.tsx`.
- Comando: `npx vitest run apps/web/src/areas/professor/prova-no-papel/ apps/web/src/areas/professor/atividades/` e `node tools/ci/e2e.ts --manter-ambiente e2e/professor-prova-no-papel.spec.ts`.
- Armadilha: na resposta atrasada, `e2e/aluno-atividade.spec.ts › o aluno seguinte vê as tarefas dele, e a resposta atrasada do anterior não aparece`.
- **Telas** (`professora`): o diálogo Aplicar em "No papel" com discursiva; o painel da prova no papel aberta, só discursiva e encerrada. Mockup: nenhum.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A tela de lançar (12.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| Na prova aberta com objetiva, o painel lê o artefato para saber se há discursiva; a falha diz isso e oferece tentar de novo | a lista das folhas só traz `discursivas` na encerrada, e esta tarefa não muda a API | `cenarios.md` §6, "De onde vem cada tela" |
| Na prova sem objetiva, "Marcar presente" de quem não tem folha cria a folha pela rota da reimpressão antes de gravar | o `PUT` das respostas pede folha ativa, e sem objetiva não há caderno a imprimir de quem entrou depois | `techspec.md` §5, item 4; `cenarios.md` §6, "Prova só de discursivas ou de redação" |
| Textos próprios da prova sem objetiva: "Encerrar a prova", presentes, e nenhuma promessa de correção do Assistente, inclusive na online sem objetiva | a tela prometia correção, destaque e diagnóstico, que não existem sem objetiva, e a D55 não deixa a IA corrigir discursiva | `cenarios.md` §6, "Prova só de discursivas ou de redação" |

## Arquivos além dos previstos

| Arquivo | Porquê |
|---|---|
| `atividades/aprovar.ts`, `atividades/prova-online.ts` e os testes deles e do painel | os textos e a situação da aplicação moram neles |
| `prova-no-papel/PresencaDaLinha.tsx` e `PresencaNoPapel.test.tsx` (novos) | o "Marcar presente" e o "Desfazer" de cada linha |
| `apps/web/src/areas/aluno/Atividade.test.tsx` | a asserção de que a porta do aluno não diz "0 de 0" |
| `e2e/professor-discursiva-editor.spec.ts` | afirmava o papel desligado com discursiva |
| `e2e/support/atividade-db.ts` | semeia a prova com 0 objetivas e com discursivas |
| `packages/shared` (`errors/error-code.ts`, `errors/messages.ts`, `assistente/discursiva.test.ts`) e `packages/core/src/error/domain.exception.ts` | o `MODO_INVALIDO` ficou sem uso e saiu |

## Mutações

`--faltando: 0 linhas (105 blocos, 3 motivos)`

Os blocos rodam na unidade. Três termos ficam sem bloco, porque só existem para o TypeScript estreitar o tipo e nenhum
estado da tela os distingue:

- `artefato.conteudo.tipo === 'atividade_objetiva'`: o diálogo de aplicar só existe para atividade objetiva (`canAplicar`).
- `conteudo?.tipo === 'atividade_objetiva'`: o artefato de uma aplicação no papel é sempre uma atividade.
- `linha !== undefined`: o `Map` só não tem a linha quando o aluno saiu da lista, e então o componente já saiu com ela.

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › sem escrever nada, o erro de cada campo
- <div role="group" aria-label="Embaralhar a prova" {...(erro === undefined ? {} : { 'aria-describedby': idDoErro })} className="flex min-w-0 flex-col gap-2">
+ <div role="group" aria-label="Embaralhar a prova" {...(erro !== undefined ? {} : { 'aria-describedby': idDoErro })} className="flex min-w-0 flex-col gap-2">
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › sem escrever nada, o erro de cada campo
- {erro !== undefined && <FieldError id={idDoErro}>{erro}</FieldError>}
+ {erro !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › sem escrever nada, o erro de cada campo
- {erro !== undefined && <FieldError id={idDoErro}>{erro}</FieldError>}
+ {<FieldError id={idDoErro}>{erro}</FieldError>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › só com discursiva, o papel não pede versões
- const semCaderno = noPapel && semObjetiva
+ const semCaderno = semObjetiva
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" pede o dia, o horário
- const semCaderno = noPapel && semObjetiva
+ const semCaderno = noPapel
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" pede o dia, o horário
- {noPapel && !semObjetiva && <Select rotulo="Versões" opcoes={OPCOES_DE_VERSOES} valor={formulario.versoes} aoMudar={(versoes) => aoMudar({ ...formulario, versoes })} dica={TEXTO_DAS_VERSOES} erro={erros.versoes} desligada={desligados} />}
+ {!semObjetiva && <Select rotulo="Versões" opcoes={OPCOES_DE_VERSOES} valor={formulario.versoes} aoMudar={(versoes) => aoMudar({ ...formulario, versoes })} dica={TEXTO_DAS_VERSOES} erro={erros.versoes} desligada={desligados} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › só com discursiva, o papel não pede versões
- {noPapel && !semObjetiva && <Select rotulo="Versões" opcoes={OPCOES_DE_VERSOES} valor={formulario.versoes} aoMudar={(versoes) => aoMudar({ ...formulario, versoes })} dica={TEXTO_DAS_VERSOES} erro={erros.versoes} desligada={desligados} />}
+ {noPapel && <Select rotulo="Versões" opcoes={OPCOES_DE_VERSOES} valor={formulario.versoes} aoMudar={(versoes) => aoMudar({ ...formulario, versoes })} dica={TEXTO_DAS_VERSOES} erro={erros.versoes} desligada={desligados} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" pede o dia, o horário
- {noPapel && !semObjetiva && <Select rotulo="Versões" opcoes={OPCOES_DE_VERSOES} valor={formulario.versoes} aoMudar={(versoes) => aoMudar({ ...formulario, versoes })} dica={TEXTO_DAS_VERSOES} erro={erros.versoes} desligada={desligados} />}
+ {noPapel && !semObjetiva && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › só com discursiva, o papel não pede versões
- {!semCaderno && <EmbaralharAProva valor={formulario.embaralhar} aoMudar={(embaralhar) => aoMudar({ ...formulario, embaralhar })} erro={erros.embaralhar} desligado={desligados} />}
+ {<EmbaralharAProva valor={formulario.embaralhar} aoMudar={(embaralhar) => aoMudar({ ...formulario, embaralhar })} erro={erros.embaralhar} desligado={desligados} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" pede o dia, o horário
- {!semCaderno && <EmbaralharAProva valor={formulario.embaralhar} aoMudar={(embaralhar) => aoMudar({ ...formulario, embaralhar })} erro={erros.embaralhar} desligado={desligados} />}
+ {!semCaderno && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" fica liberado com discursiva
- if (noPapel) {
+ if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" fica liberado com discursiva
- { rotulo: 'Rubrica', valor: mostrarRubrica ? 'Sai impressa na folha das discursivas' : 'Não sai na folha das discursivas' },
+ { rotulo: 'Rubrica', valor: 'Sai impressa na folha das discursivas' },
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › desligar os dois muda o resumo
- { rotulo: 'Rubrica', valor: mostrarRubrica ? 'O aluno a lê antes de responder' : 'O aluno não a lê' },
+ { rotulo: 'Rubrica', valor: 'O aluno a lê antes de responder' },
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › com os padrões, o resumo diz
- { rotulo: 'Correção', valor: correcaoCega === true ? 'Às cegas' : 'Com o nome do aluno' },
+ { rotulo: 'Correção', valor: 'Com o nome do aluno' },
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" fica liberado com discursiva
- if (discursiva !== undefined) resumo.push(...linhasDaDiscursiva(discursiva, noPapel))
+ if (false) resumo.push(...linhasDaDiscursiva(discursiva, noPapel))
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › só com discursiva, o papel não pede versões
- if (prova !== undefined) resumo.push({ rotulo: 'Prova', valor: resumoDaProva({ turma, janela: prova.janela, duracaoMin: prova.duracaoMin, comTempoAdicional: prova.tempoAdicional.length, versoes: prova.versoes, semCaderno: semObjetiva }) })
+ if (prova !== undefined) resumo.push({ rotulo: 'Prova', valor: resumoDaProva({ turma, janela: prova.janela, duracaoMin: prova.duracaoMin, comTempoAdicional: prova.tempoAdicional.length, versoes: prova.versoes, semCaderno: false }) })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › com discursiva, os dois interruptores abrem ligados
- if (!noPapel) return comDiscursiva ? EFEITO_DE_APLICAR_COM_DISCURSIVA : EFEITO_DE_APLICAR
+ if (!noPapel) return EFEITO_DE_APLICAR
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › só com discursiva, o papel não pede versões
- if (semObjetiva) return EFEITO_DE_APLICAR_NO_PAPEL_SEM_OBJETIVA
+ if (false) return EFEITO_DE_APLICAR_NO_PAPEL_SEM_OBJETIVA
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" fica liberado com discursiva
- return comDiscursiva ? EFEITO_DE_APLICAR_NO_PAPEL_COM_DISCURSIVA : EFEITO_DE_APLICAR_NO_PAPEL
+ return EFEITO_DE_APLICAR_NO_PAPEL
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" fica liberado com discursiva
- const semObjetiva = artefato.conteudo.tipo === 'atividade_objetiva' && artefato.conteudo.questoes.length === 0
+ const semObjetiva = artefato.conteudo.tipo === 'atividade_objetiva'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › quem escolheu "No papel" e voltou a "É prática" vê a correção cega
- const noPapel = ehAvaliativa && formulario.modo === 'papel_foto'
+ const noPapel = formulario.modo === 'papel_foto'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › só com discursiva, o papel não pede versões
- const noPapel = ehAvaliativa && formulario.modo === 'papel_foto'
+ const noPapel = ehAvaliativa
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" fica liberado com discursiva
- const discursiva: EscolhasDaDiscursiva | undefined = comDiscursiva ? { mostrarRubrica, ...(noPapel ? {} : { correcaoCega }) } : undefined
+ const discursiva: EscolhasDaDiscursiva | undefined = comDiscursiva ? { mostrarRubrica, correcaoCega } : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › quem preencheu a prova e voltou a "É prática"
- resumo={resumoDaAplicacao(artefato, turma, ehAvaliativa ? conferida.pedido : undefined, discursiva, { noPapel, semObjetiva })}
+ resumo={resumoDaAplicacao(artefato, turma, conferida.pedido, discursiva, { noPapel, semObjetiva })}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" fica liberado com discursiva
- <InterruptorDaDiscursiva rotulo={noPapel ? ROTULO_DA_RUBRICA_NO_PAPEL : ROTULO_DA_RUBRICA_AO_ALUNO} dica={noPapel ? DICA_DA_RUBRICA_NO_PAPEL : DICA_DA_RUBRICA_AO_ALUNO} ligado={mostrarRubrica} aoMudar={definirMostrarRubrica} desligado={aplicar.isPending} />
+ <InterruptorDaDiscursiva rotulo={ROTULO_DA_RUBRICA_AO_ALUNO} dica={noPapel ? DICA_DA_RUBRICA_NO_PAPEL : DICA_DA_RUBRICA_AO_ALUNO} ligado={mostrarRubrica} aoMudar={definirMostrarRubrica} desligado={aplicar.isPending} />
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" fica liberado com discursiva
- {noPapel ? (
+ {false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › a prática não tem campo de prova
- {ehAvaliativa && <CamposDaProva turmaId={artefato.turmaId} formulario={formulario} aoMudar={definirFormulario} erros={tentou ? conferida.erros : {}} desligados={aplicar.isPending} semObjetiva={semObjetiva} />}
+ {<CamposDaProva turmaId={artefato.turmaId} formulario={formulario} aoMudar={definirFormulario} erros={tentou ? conferida.erros : {}} desligados={aplicar.isPending} semObjetiva={semObjetiva} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › a prática não tem campo de prova
- {ehAvaliativa && <CamposDaProva turmaId={artefato.turmaId} formulario={formulario} aoMudar={definirFormulario} erros={tentou ? conferida.erros : {}} desligados={aplicar.isPending} semObjetiva={semObjetiva} />}
+ {ehAvaliativa && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › no papel aberta, manda marcar
- if (aplicada.modo === 'papel_foto') return isSoDiscursivaNoPapel(aplicada) ? TEXTO_DA_PROVA_SO_DISCURSIVA_NO_PAPEL_ABERTA : TEXTO_DA_PROVA_NO_PAPEL_ABERTA
+ if (aplicada.modo === 'papel_foto') return TEXTO_DA_PROVA_NO_PAPEL_ABERTA
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › a online aberta, com e sem janela
- if (aplicada.questoes === 0) return textoDaAbertaSemObjetiva(aplicada)
+ if (false) return textoDaAbertaSemObjetiva(aplicada)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx
- if (hasJanela(aplicada)) return 'Os alunos estão respondendo. A prova encerra sozinha quando a janela fecha (ou quando acaba o tempo de quem recebeu mais), e o Assistente corrige. Se a turma terminar antes, você pode encerrar agora: as respostas param.'
+ if (false) return 'Os alunos estão respondendo. A prova encerra sozinha quando a janela fecha (ou quando acaba o tempo de quem recebeu mais), e o Assistente corrige. Se a turma terminar antes, você pode encerrar agora: as respostas param.'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx
- if (estado === 'aberta') return textoDaAtividadeAberta(aplicada)
+ if (false) return textoDaAtividadeAberta(aplicada)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › a correção esperando não fala
- if (estado === 'para_revisar') return aplicada.questoes === 0 ? TEXTO_DAS_DISCURSIVAS_ESPERANDO : textoDaCorrecaoEsperando(aplicada.modo)
+ if (estado === 'para_revisar') return textoDaCorrecaoEsperando(aplicada.modo)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx
- return textoSemCorrecao(semCorrecao(aplicada) ?? 'correcao_suspensa', aplicada)
+ return textoSemCorrecao('correcao_suspensa', aplicada)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › a online aberta, com e sem janela
- if (hasJanela(aplicada)) return 'Os alunos estão respondendo. A prova encerra sozinha quando a janela fecha (ou quando acaba o tempo de quem recebeu mais). A correção das discursivas é sua. Se a turma terminar antes, você pode encerrar agora: as respostas param.'
+ if (false) return 'Os alunos estão respondendo. A prova encerra sozinha quando a janela fecha (ou quando acaba o tempo de quem recebeu mais). A correção das discursivas é sua. Se a turma terminar antes, você pode encerrar agora: as respostas param.'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › o erro do PDF de uma prova não aparece na outra
- if (aplicada.modo === 'papel_foto') return <PainelNoPapel key={aplicada.id} aplicada={aplicada} focoDeReserva={focoDeReserva} />
+ if (aplicada.modo === 'papel_foto') return <PainelNoPapel aplicada={aplicada} focoDeReserva={focoDeReserva} />
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx
teste: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx › o botão é "Encerrar a prova"
- if (isSoDiscursivaNoPapel(aplicada)) return TEXTOS_DO_PAPEL_SEM_OBJETIVA
+ if (false) return TEXTOS_DO_PAPEL_SEM_OBJETIVA
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx
teste: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx › o botão e o diálogo se chamam
- if (aplicada.modo === 'papel_foto') return TEXTOS_DO_PAPEL
+ if (false) return TEXTOS_DO_PAPEL
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx
teste: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx › sem a leitura das folhas
- if (folhas.data === undefined) return undefined
+ if (false) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx
teste: apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx › o botão é "Encerrar a prova"
- return aplicada.questoes === 0 ? textoDosSemPresenca(folhas.data.contagens) : textoDosSemFolha(folhas.data.contagens)
+ return textoDosSemFolha(folhas.data.contagens)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › a situação conta presentes
- if (aplicada.modo === 'papel_foto') {
+ if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › a situação conta presentes
- const comQue = isSoDiscursivaNoPapel(aplicada) ? (alunos === 1 ? 'presente' : 'presentes') : 'com respostas'
+ const comQue = 'com respostas'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › a situação conta presentes
- return [aplicada.estado === 'aberta' ? 'Aberta' : 'Encerrada', 'no papel', `${String(enviaram)} de ${textoDeAlunos(alunos)} ${comQue}`].join(' · ')
+ return ['Aberta', 'no papel', `${String(enviaram)} de ${textoDeAlunos(alunos)} ${comQue}`].join(' · ')
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts › só o "ninguém respondeu" vira
- if (motivo === 'ninguem_respondeu' && isSoDiscursivaNoPapel(aplicada)) return TEXTO_SEM_PRESENCA_NENHUMA
+ if (isSoDiscursivaNoPapel(aplicada)) return TEXTO_SEM_PRESENCA_NENHUMA
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › encerrada no papel sem ninguém presente
- if (motivo === 'ninguem_respondeu' && isSoDiscursivaNoPapel(aplicada)) return TEXTO_SEM_PRESENCA_NENHUMA
+ if (motivo === 'ninguem_respondeu') return TEXTO_SEM_PRESENCA_NENHUMA
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › encerrada no papel sem ninguém presente
- return aplicada.modo === 'papel_foto' && aplicada.questoes === 0
+ return aplicada.questoes === 0
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/aprovar.test.ts
- return aplicada.modo === 'papel_foto' && aplicada.questoes === 0
+ return aplicada.modo === 'papel_foto'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/prova-online.ts
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › só com discursiva, o papel não pede versões
- if (versoes !== undefined) partes.push('no papel', ...(semCaderno ? [] : [formatQuantity(versoes, 'versão', 'versões')]))
+ if (versoes !== undefined) partes.push('no papel', formatQuantity(versoes, 'versão', 'versões'))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › conta presentes, diz "Presente"
- return { comDiscursiva: questoes === 0 || (conteudo?.tipo === 'atividade_objetiva' && (conteudo.discursivas?.length ?? 0) > 0), artefato }
+ return { comDiscursiva: false || (conteudo?.tipo === 'atividade_objetiva' && (conteudo.discursivas?.length ?? 0) > 0), artefato }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › "Imprimir as discursivas" fica ao lado dos cadernos
- return { comDiscursiva: questoes === 0 || (conteudo?.tipo === 'atividade_objetiva' && (conteudo.discursivas?.length ?? 0) > 0), artefato }
+ return { comDiscursiva: questoes === 0, artefato }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › só de objetivas, o botão das discursivas não existe
- return { comDiscursiva: questoes === 0 || (conteudo?.tipo === 'atividade_objetiva' && (conteudo.discursivas?.length ?? 0) > 0), artefato }
+ return { comDiscursiva: questoes === 0 || (conteudo?.tipo === 'atividade_objetiva'), artefato }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › só de objetivas, o botão das discursivas não existe
- if (artefato.isError && artefato.data === undefined) {
+ if (artefato.data === undefined) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › a releitura do artefato que falha
- if (artefato.isError && artefato.data === undefined) {
+ if (artefato.isError) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › só de objetivas, o botão das discursivas não existe
- if (!comDiscursiva) return null
+ if (false) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › conta presentes, diz "Presente"
- <Button variante={semObjetiva ? 'primario' : 'secundario'} disabled={impressao.ocupado} onClick={impressao.imprimirAsDiscursivas}>
+ <Button variante={'secundario'} disabled={impressao.ocupado} onClick={impressao.imprimirAsDiscursivas}>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › "Imprimir cadernos" pede o PDF de todos
- const desligado = impressao.ocupado || !haFolhaParaImprimir(contagens)
+ const desligado = !haFolhaParaImprimir(contagens)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › sem nenhuma folha ativa
- const desligado = impressao.ocupado || !haFolhaParaImprimir(contagens)
+ const desligado = impressao.ocupado
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › conta presentes, diz "Presente"
- {semObjetiva ? textoDasPresencas(contagens) : textoDasContagens(contagens)}
+ {textoDasContagens(contagens)}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › conta presentes, diz "Presente"
- {!semObjetiva && <ImprimirOsCadernos contagens={contagens} impressao={impressao} />}
+ {<ImprimirOsCadernos contagens={contagens} impressao={impressao} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › "Imprimir cadernos" pede o PDF de todos
- {!semObjetiva && <ImprimirOsCadernos contagens={contagens} impressao={impressao} />}
+ {!semObjetiva && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › conta presentes, diz "Presente"
- {!semObjetiva && aplicada.estado === 'aberta' && <LerFolhas atividadeAplicadaId={aplicada.id} />}
+ {aplicada.estado === 'aberta' && <LerFolhas atividadeAplicadaId={aplicada.id} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › "Ler folhas" leva ao endereço
- {!semObjetiva && aplicada.estado === 'aberta' && <LerFolhas atividadeAplicadaId={aplicada.id} />}
+ {!semObjetiva && <LerFolhas atividadeAplicadaId={aplicada.id} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › "Ler folhas" leva ao endereço
- {!semObjetiva && aplicada.estado === 'aberta' && <LerFolhas atividadeAplicadaId={aplicada.id} />}
+ {!semObjetiva && aplicada.estado === 'aberta' && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › com ninguém marcado, o convite
- return <p className="min-w-0 text-sm break-words text-sutil">{semObjetiva ? TEXTO_DO_VAZIO_SEM_OBJETIVA : TEXTO_DO_VAZIO_DO_PAPEL}</p>
+ return <p className="min-w-0 text-sm break-words text-sutil">{TEXTO_DO_VAZIO_DO_PAPEL}</p>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › conta presentes, diz "Presente"
- if (aplicada.questoes === 0) return <PresencaDaLinha aplicada={aplicada} folha={folha} linhas={impressao.linhas} lancamento={lancamento} />
+ if (false) return <PresencaDaLinha aplicada={aplicada} folha={folha} linhas={impressao.linhas} lancamento={lancamento} />
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › "Ler folhas" leva ao endereço
- if (aplicada.estado !== 'aberta') return null
+ if (false) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › conta presentes, diz "Presente"
- const selo = (aplicada.questoes === 0 ? SELO_DA_PRESENCA : SELO_DA_FOLHA)[folha.aluno.situacao]
+ const selo = SELO_DA_FOLHA[folha.aluno.situacao]
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › diz "N de M lançadas"
- {folha.aluno.discursivas !== undefined && <p className="min-w-0 text-sm break-words text-sutil">{textoDasLancadas(folha.aluno.discursivas)}</p>}
+ {<p className="min-w-0 text-sm break-words text-sutil">{textoDasLancadas(folha.aluno.discursivas)}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › diz "N de M lançadas"
- {folha.aluno.discursivas !== undefined && <p className="min-w-0 text-sm break-words text-sutil">{textoDasLancadas(folha.aluno.discursivas)}</p>}
+ {folha.aluno.discursivas !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › a situação de cada aluno é texto
- {dados.alunos.length > 0 && <ListaDeFolhas alunos={dados.alunos} aplicada={aplicada} impressao={impressao} lancamento={lancamento} />}
+ {dados.alunos.length > 0 && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › "Desfazer" confirma antes
- titulo={semObjetiva ? 'Desfazer a presença' : 'Desfazer a leitura'}
+ titulo={'Desfazer a leitura'}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › "Desfazer" confirma antes
- efeito={semObjetiva ? textoDeDesfazerPresenca(aluno.nomeNaTela) : textoDeDesfazerLeitura(aluno.nomeNaTela)}
+ efeito={textoDeDesfazerLeitura(aluno.nomeNaTela)}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › "Desfazer" confirma antes
- rotuloDeConfirmar={semObjetiva ? 'Desfazer a presença' : 'Desfazer leitura'}
+ rotuloDeConfirmar={'Desfazer leitura'}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › quem entrou depois ganha a folha
- if (aluno.situacao === 'sem_folha') await reimprimirFolha(aplicada.id, aluno.alunoId)
+ if (false) await reimprimirFolha(aplicada.id, aluno.alunoId)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › o clique duplo manda um `PUT`
- if (linha !== undefined && (document.activeElement === document.body || linha.contains(document.activeElement))) linha.focus()
+ if (linha !== undefined && (linha.contains(document.activeElement))) linha.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › no navegador que deixa o foco no botão desligado
- if (linha !== undefined && (document.activeElement === document.body || linha.contains(document.activeElement))) linha.focus()
+ if (linha !== undefined && (document.activeElement === document.body)) linha.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › quem marcou e já foi para outra linha
- if (linha !== undefined && (document.activeElement === document.body || linha.contains(document.activeElement))) linha.focus()
+ if (linha !== undefined) linha.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › o clique duplo manda um `PUT`
- if (trava.current) return
+ if (false) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › conta presentes, diz "Presente"
- const presente = aluno.situacao === 'manual' || aluno.situacao === 'lida'
+ const presente = aluno.situacao === 'lida'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › conta presentes, diz "Presente"
- if (!aberta && !marcar.isError) return null
+ if (!marcar.isError) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › a presença recusada com a prova que encerrou
- if (!aberta && !marcar.isError) return null
+ if (!aberta) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › a presença recusada com a prova que encerrou
- {aberta && <BotaoDaPresenca presente={presente} nomeNaTela={nomeNaTela} gravando={marcar.isPending} aoMarcar={marcarUmaVez} aoDesfazer={openDesfazer} />}
+ {<BotaoDaPresenca presente={presente} nomeNaTela={nomeNaTela} gravando={marcar.isPending} aoMarcar={marcarUmaVez} aoDesfazer={openDesfazer} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › conta presentes, diz "Presente"
- {aberta && <BotaoDaPresenca presente={presente} nomeNaTela={nomeNaTela} gravando={marcar.isPending} aoMarcar={marcarUmaVez} aoDesfazer={openDesfazer} />}
+ {aberta && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › conta presentes, diz "Presente"
- {marcar.isError && <ErroDaPresenca erro={marcar.error} />}
+ {<ErroDaPresenca erro={marcar.error} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › o `404` diz que a prova pode ter sido encerrada
- {marcar.isError && <ErroDaPresenca erro={marcar.error} />}
+ {marcar.isError && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › conta presentes, diz "Presente"
- if (presente) {
+ if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › o clique duplo manda um `PUT`
  <Button key="marcar" variante="secundario" aria-label={`${gravando ? 'Marcando…' : 'Marcar presente'}: ${nomeNaTela}`} disabled={gravando} onClick={aoMarcar}>
- {gravando ? 'Marcando…' : 'Marcar presente'}
+ {'Marcar presente'}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › "Imprimir as discursivas" baixa o PDF delas
- const pdf = useMutation({ mutationFn: (pedido: PdfDoPapel) => (pedido.documento === 'discursivas' ? baixarAsDiscursivas(aplicada.id) : baixarOsCadernos(aplicada.id, pedido.alunoId)) })
+ const pdf = useMutation({ mutationFn: (pedido: PdfDoPapel) => baixarOsCadernos(aplicada.id, pedido.documento === 'cadernos' ? pedido.alunoId : undefined) })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › "Imprimir as discursivas" baixa o PDF delas
- return { pdf, reimprimir, reimprimindo, definirReimprimindo, linhas, refazerAFolha, imprimirTodos, imprimirAsDiscursivas, openReimpressao, ocupado: pdf.isPending || reimprimir.isPending }
+ return { pdf, reimprimir, reimprimindo, definirReimprimindo, linhas, refazerAFolha, imprimirTodos, imprimirAsDiscursivas, openReimpressao, ocupado: reimprimir.isPending }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › só o `404` da API diz
- return erro instanceof ApiError && erro.codigo === ErrorCode.NAO_ENCONTRADO ? TEXTO_DA_PRESENCA_RECUSADA : TEXTO_DO_ERRO_AO_SALVAR
+ return erro.codigo === ErrorCode.NAO_ENCONTRADO ? TEXTO_DA_PRESENCA_RECUSADA : TEXTO_DO_ERRO_AO_SALVAR
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › só o `404` da API diz
- return erro instanceof ApiError && erro.codigo === ErrorCode.NAO_ENCONTRADO ? TEXTO_DA_PRESENCA_RECUSADA : TEXTO_DO_ERRO_AO_SALVAR
+ return erro instanceof ApiError ? TEXTO_DA_PRESENCA_RECUSADA : TEXTO_DO_ERRO_AO_SALVAR
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › o singular e o plural de presentes
- return `${String(presentes)} ${presentes === 1 ? 'presente' : 'presentes'} · ${String(faltam + semFolha)} sem presença marcada`
+ return `${String(presentes)} ${'presentes'} · ${String(faltam + semFolha)} sem presença marcada`
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › diz "N de M lançadas"
- return `Discursivas: ${String(lancadas)} de ${String(total)} ${total === 1 ? 'lançada' : 'lançadas'}`
+ return `Discursivas: ${String(lancadas)} de ${String(total)} ${'lançadas'}`
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › o aviso de quem fica sem presença
  export function textoDosSemPresenca({ faltam, semFolha }: Pick<FolhasResponse['contagens'], 'faltam' | 'semFolha'>): string | undefined {
  const quantos = faltam + semFolha
- if (quantos === 0) return undefined
+ if (false) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › o aviso de quem fica sem presença
- return quantos === 1 ? '1 aluno fica sem presença marcada. Ele entra na segunda chamada, se você abrir.' : `${String(quantos)} alunos ficam sem presença marcada. Eles entram na segunda chamada, se você abrir.`
+ return false ? '1 aluno fica sem presença marcada. Ele entra na segunda chamada, se você abrir.' : `${String(quantos)} alunos ficam sem presença marcada. Eles entram na segunda chamada, se você abrir.`
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › a folha que a API diz lida
- const presente = aluno.situacao === 'manual' || aluno.situacao === 'lida'
+ const presente = aluno.situacao === 'manual'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › a turma sem alunos diz isso
- {dados.alunos.length > 0 && <ListaDeFolhas alunos={dados.alunos} aplicada={aplicada} impressao={impressao} lancamento={lancamento} />}
+ {<ListaDeFolhas alunos={dados.alunos} aplicada={aplicada} impressao={impressao} lancamento={lancamento} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx › o clique duplo em confirmar manda um pedido só
- return { pdf, reimprimir, reimprimindo, definirReimprimindo, linhas, refazerAFolha, imprimirTodos, imprimirAsDiscursivas, openReimpressao, ocupado: pdf.isPending || reimprimir.isPending }
+ return { pdf, reimprimir, reimprimindo, definirReimprimindo, linhas, refazerAFolha, imprimirTodos, imprimirAsDiscursivas, openReimpressao, ocupado: pdf.isPending }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › os dois PDFs dividem a vaga
- <Button variante={semObjetiva ? 'primario' : 'secundario'} disabled={impressao.ocupado} onClick={impressao.imprimirAsDiscursivas}>
+ <Button variante={semObjetiva ? 'primario' : 'secundario'} disabled={impressao.pdf.isPending && impressao.pdf.variables?.documento === 'discursivas'} onClick={impressao.imprimirAsDiscursivas}>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › os dois PDFs dividem a vaga
- const desligado = impressao.ocupado || !haFolhaParaImprimir(contagens)
+ const desligado = (impressao.pdf.isPending && impressao.pdf.variables?.documento === 'cadernos') || !haFolhaParaImprimir(contagens)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/prova-online.ts
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › só com discursiva, o papel não pede versões
- const embaralhar = questoes === 0 ? { questoes: false, alternativas: false } : formulario.embaralhar
+ const embaralhar = formulario.embaralhar
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/prova-online.ts
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › aplicar no papel manda o modo e as versões
- const embaralhar = questoes === 0 ? { questoes: false, alternativas: false } : formulario.embaralhar
+ const embaralhar = true ? { questoes: false, alternativas: false } : formulario.embaralhar
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › o singular e o plural de presentes
- const presentes = lidas + manuais
+ const presentes = manuais
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
teste: apps/web/src/areas/professor/prova-no-papel/painel-no-papel.test.ts › "<n> lidas · <n> faltam" usa os dois números
- return `${String(lidas)} lidas · ${String(faltam)} ${faltam === 1 ? 'falta' : 'faltam'}`
+ return `${String(lidas)} lidas · ${String(faltam)} ${'faltam'}`
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
teste: apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx › o clique duplo manda um `PUT`
- <Button key="marcar" variante="secundario" aria-label={`${gravando ? 'Marcando…' : 'Marcar presente'}: ${nomeNaTela}`} disabled={gravando} onClick={aoMarcar}>
+ <Button key="marcar" variante="secundario" aria-label={`Marcar presente: ${nomeNaTela}`} disabled={gravando} onClick={aoMarcar}>
```

## Recomendações sem aplicar

Nenhuma de quem implementa. As dos revisores, das rodadas 1 e 2:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian 1ª | Conferir se "Desfazer" a presença de quem já tem nível lançado apaga os níveis; se apagar, auditar como alteração de correção | Tarefa 12.0 (a de lançar); o desfazer já é auditado (6.0) |
| conformidade-reviewer 1ª e 2ª | "Correção para revisar" e "Revisar a correção" na prova sem objetiva dão a entender que já há correção pronta: considerar "Discursivas para corrigir" ou "para lançar" | `TODO.md` (o revisor indica a 12.0, que não lista `AtividadesDaTurma.tsx`) |
| conformidade-reviewer 1ª | Fotografar também o topo do diálogo Aplicar (a frase da D55) | Feita pela Mesa na rodada 2 |
| test-engineer 1ª | A asserção `queryByText(/0 de 0/)` em `aluno/Atividade.test.tsx` não falha em caso algum, e "Prova no papel · 2 discursivas" não está na porta do aluno | Tarefa 13.0, que lê `cenarios.md` §6 ("Prova no papel · 2 discursivas") e tem a linha "o leitor `Atividade.tsx`: nunca \"0 de 0\"" |
| test-engineer 1ª | "Desfazer" é `compacto` e o e2e só mede os 44 px do "Marcar presente" | Recusada: o frontend-reviewer, com quem o test-engineer deixou a decisão, aprovou; `docs/interface.md` o descreve como `compacto`, e não é a ação principal da linha |
| privacy-guardian 1ª | "Imprimir as discursivas" continua primário na prova encerrada | Recusada: `docs/interface.md` ("A prova sem objetiva") o define como o botão `primario`; o frontend-reviewer aprovou |
| infra-guardian 1ª e revisor-geral 1ª | A tela decide reimprimir antes do `PUT` por uma situação que pode estar velha; a ordem dos pedidos fica no cliente | Recusada: `techspec.md` §5, item 4, define a folha criada pela rota da reimpressão antes de gravar; sem objetiva não há caderno impresso cujo código a troca invalide, e o revisor-geral a dá como inofensiva |
| infra-guardian 1ª | Agrupar a releitura da lista de atividades a cada "Marcar presente" | Recusada: carga baixa (só o professor, como o revisor diz), e `docs/interface.md` pede lista e atividade relidas a cada gravação |
| tenancy-guardian 1ª e infra-guardian 1ª | `MODO_INVALIDO` ainda em `packages/shared/dist` e `packages/core/dist` | Recusada: `dist` não é versionado (`git ls-files` vazio) e o build o refaz |
| frontend-reviewer 1ª | O selo "Sem presença marcada" quebra em duas linhas a 1366 px | Recusada: é o texto de `docs/interface.md`, e o revisor diz que não esconde nada |
| frontend-reviewer 1ª e 2ª | A 360 px os botões do rodapé do painel empilham e apertam a lista (padrão do `Sheet`, anterior) | `TODO.md` |
| revisor-geral 2ª | "1 lidas" continua no plural | `TODO.md` |
| frontend-reviewer 2ª | Na mista, "0 lidas · 1 falta" não conta quem está sem folha: somar "N sem folha" à contagem | `TODO.md` (texto anterior a esta tarefa) |
| revisor-geral 2ª | No celular, a foto da só discursiva aberta mostra uma faixa com um cartão cortado abaixo do rodapé | Recusada: o frontend-reviewer (2ª) a atribui à captura de página inteira (914 px; a de 800 px não a mostra) e este diff não mexe no componente; não conferido em viewport real |
| tenancy-guardian 2ª | O comentário do `404` em `painel-no-papel.ts` podia citar o teste de integração que o prova | Recusada: o comentário já cita a regra que o sustenta (regra 10, item 6) |
| test-engineer 2ª | Trocar a leitura imediata de `pdfsPedidos()` por espera curta se a proteção mudar | Recusada: hoje basta, como o revisor diz |
| test-engineer 2ª | Conferir que "Imprimir cadernos" volta a ligar depois do primeiro PDF | Recusada: o caso já termina afirmando que "Imprimir cadernos" volta a ligar |
| privacy-guardian 2ª | Manter o sufixo "(1 de 2)" para alunas homônimas, sem trocar por matrícula | Sem ação: pede para manter como está |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 00:56:37 | 2026-12-15 00:57:04 | `tenancy-guardian` | 1 | APROVADO | a3afc3bb4663bebe0 |
| 2026-12-15 00:56:28 | 2026-12-15 00:57:11 | `privacy-guardian` | 1 | APROVADO | ac41acc2dfcf27031 |
| 2026-12-15 00:56:55 | 2026-12-15 00:57:46 | `infra-guardian` | 1 | APROVADO | accf9a0cd25036e43 |
| 2026-12-15 00:56:46 | 2026-12-15 00:58:04 | `conformidade-reviewer` | 1 | APROVADO | a96e1e35945ea976d |
| 2026-12-15 00:57:12 | 2026-12-15 00:58:41 | `revisor-geral` | 1 | APROVADO | a15f4cada20cb44fc |
| 2026-12-15 00:56:20 | 2026-12-15 00:58:42 | `frontend-reviewer` | 1 | APROVADO | a31cc103dc65a1bc6 |
| 2026-12-15 00:57:03 | 2026-12-15 01:01:09 | `test-engineer` | 1 | REPROVADO | a776a588e9c571455 |
| 2026-12-15 01:39:54 | 2026-12-15 01:40:41 | `revisor-geral` | 2 | APROVADO | ac88475d113d8c43d |
| 2026-12-15 01:40:25 | 2026-12-15 01:40:41 | `tenancy-guardian` | 2 | APROVADO | a88d865df3ba47ad6 |
| 2026-12-15 01:40:14 | 2026-12-15 01:40:42 | `privacy-guardian` | 2 | APROVADO | a9f7fc8f3d58dd6aa |
| 2026-12-15 01:40:45 | 2026-12-15 01:41:02 | `infra-guardian` | 2 | APROVADO | af64fb3193abe2875 |
| 2026-12-15 01:40:04 | 2026-12-15 01:41:13 | `frontend-reviewer` | 2 | APROVADO | a29923999ef0560c5 |
| 2026-12-15 01:40:35 | 2026-12-15 01:41:15 | `conformidade-reviewer` | 2 | APROVADO | a0162cf90095dd501 |
| 2026-12-15 01:39:44 | 2026-12-15 01:41:55 | `test-engineer` | 2 | APROVADO | a5d0294e2d014f204 |
