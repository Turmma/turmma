# Tarefa 11.0 — Tela de aplicar: "No papel", o dia, o horário e as versões

**Funcionalidade:** prova-no-papel · **Depende de:** 2.0
**Subagentes obrigatórios:** `privacy-guardian`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

Ao aplicar uma atividade avaliativa, o professor escolhe "No computador" ou "No papel"; no papel, dia, horário, versões e
embaralhar, sem duração, e o erro de cada campo aparece ao lado dele.

## Contexto necessário

- `techspec.md` §9 "Aplicar"
- `prd.md` RF1
- `cenarios.md` §5 "Aplicar", §6
- `docs/interface.md`, a seção que descreve o aplicar (procure `AplicacaoDoArtefato` e "Aplicar")
- `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx` e `prova-online.ts`

## Subtarefas

- [x] 11.1 — "Onde a turma faz a prova"; no papel, "Versões" 1 a 4 e o embaralhar, sem duração nem tempo adicional; o texto
  "Cada aluno recebe uma versão. Nada no papel diz qual."
- [x] 11.2 — `docs/interface.md`, a Parte A do aplicar
- [x] 11.3 — O roteiro da demonstração conferido passo a passo contra `e2e/roteiro-da-demonstracao.spec.ts` (o aplicar abre
  em "No computador"). Conferido: os dois aplicar do roteiro (linhas 465–475 e 603–607) escolhem o rádio `/^É avaliativa/` ou
  `/^É prática/` e, na avaliativa, escrevem "Abre em", "Fecha em" e "Duração (minutos)" e esperam o resumo `abre … · fecha … · 40 min`;
  com "No computador" marcado ao abrir, os três campos e o resumo são os de antes, o pedido não leva `modo` e o spec não precisa de
  mudança. A outra jornada que abre o diálogo (`a3-a4-professor.spec.ts`, `classificacao-bncc.spec.ts`, `professor-aplicacao.spec.ts`)
  também escolhe o rádio pelo nome.
- [x] 11.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx`, `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx` | alterados |
| `apps/web/src/areas/professor/atividades/prova-online.ts`, `apps/web/src/areas/professor/atividades/prova-online.test.ts` | alterados |
| `apps/web/src/areas/professor/atividades/aprovar.ts` | alterado: o texto do que acontece ao aplicar no papel (`EFEITO_DE_APLICAR_NO_PAPEL`) |
| `e2e/professor-prova-no-papel.spec.ts` | novo |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| "No computador" e "No papel" | unidade (tela) | os textos do §5 | — | `AplicacaoDoArtefato.test.tsx › a avaliativa pergunta "Onde a turma faz a prova" com "No computador" e "No papel", e abre em "No computador"; a prática não pergunta` |
| no papel: dia, horário, versões, embaralhar; sem duração | unidade (tela) | os campos por modo | voltar a "No computador" devolve a duração | `AplicacaoDoArtefato.test.tsx › "No papel" pede o dia, o horário, as versões de 1 a 4 e o embaralhar, sem duração nem tempo adicional; voltar a "No computador" devolve a duração e o tempo adicional escritos`; a conferência, em `prova-online.test.ts › a prova no papel conferida antes de enviar` (quatro casos: o pedido sem duração, o que o formulário guarda não entra, as versões e o embaralhar, a faixa de 1 a 4) |
| o texto das versões | unidade (tela) | — | — | `AplicacaoDoArtefato.test.tsx › o texto das versões está junto do campo, e o leitor de tela o lê com ele` |
| erro de campo ao lado do campo | unidade (tela) | a conferência da tela, que é a mesma função da API (`camposInvalidosDaProva`): o erro cai no campo antes de qualquer pedido, e um `400` que ainda viesse da API cairia na falha geral do diálogo (Autoconferência 4) | dois campos com erro | `AplicacaoDoArtefato.test.tsx › sem escrever nada, o erro de cada campo aparece ao lado dele: dois campos de uma vez…` (os horários e o embaralhar) e `› a versão que não é de 1 a 4 é erro do campo "Versões", e nenhum pedido sai` |
| aplicar no papel | e2e | o POST leva `modo` e `versoes` | o corpo conferido | `professor-prova-no-papel.spec.ts › "No papel": o pedido leva o modo e as versões, com a janela em UTC e sem duração nem tempo adicional` (corpo com `toEqual`); na unidade, `AplicacaoDoArtefato.test.tsx › aplicar no papel manda o modo e as versões, sem duração nem tempo adicional, mesmo com os que o professor escreveu antes de trocar…` |
| cabe a 1366 × 768 sem a página rolar | e2e | `paginaNaoRola` | no modo papel, com a leitura terminada | `professor-prova-no-papel.spec.ts › no papel, o diálogo cabe a 1366 × 768 sem a página rolar e a 360 px sem rolagem horizontal; os alvos têm 24 px e nenhum texto fala em nota` (o `paginaNaoRola` espera a tela sem "Carregando…"). A primeira carga da página vai sem a rede do perfil (`loadUnthrottled`, como `professor-ferramentas.spec.ts`): a cascata de uns oitenta arquivos a 562 ms por salto levava 12 a 15 s por caso, e o que o caso afirma é o diálogo |
| 360 px sem rolagem horizontal | e2e (`celular`) | `paginaNaoRola` | — | o mesmo caso, no projeto `celular` (`horizontalOverflow` e `larguraExcedenteDoDialogo` igual a zero) |
| alvos de 24 px; foco visível; `seriousViolations` vazio | e2e | — | — | os alvos: o caso de cima, a altura de cada controle e dos rótulos das opções (≥ 24 px) e a do botão de confirmar (≥ 44 px); o foco e o axe: `professor-prova-no-papel.spec.ts › no papel, o foco do campo "Versões" aparece e o diálogo não tem violação séria` (o foco chegando por Shift+Tab, `isFocusVisible`, e `seriousViolations`) |
| vocabulário | e2e | `VOCABULARIO_DE_NOTA` ausente | — | o mesmo caso: `dialogo.innerText` não casa `VOCABULARIO_DE_NOTA` |
| recomeço: falha com o formulário aberto | e2e | o erro anterior sai ao corrigir e enviar | — | `professor-prova-no-papel.spec.ts › recomeço: o erro de campo e o da API saem ao corrigir e enviar de novo, com o diálogo aberto` |
| recomeço: o mesmo aplicar de novo | e2e | volta a "No computador", sem as versões de antes | — | `professor-prova-no-papel.spec.ts › recomeço: aplicar de novo abre em "No computador", sem as versões nem o dia de antes`; na unidade, `AplicacaoDoArtefato.test.tsx › aplicar de novo abre em "No computador", sem as versões nem o dia de antes` |
| recomeço: segunda pessoa e resposta atrasada | — | quem implementa diz por que não se aplicam (o formulário não guarda estado fora do componente) | — | Não se aplicam. O formulário é `useState` do componente: não há leitura que outra pessoa mude enquanto o diálogo está aberto, e `openAplicar` o refaz a cada abertura. A única resposta que chega depois é a do próprio aplicar, e a trava `decidindo` (já provada em `professor-aplicacao.spec.ts`, dois cliques, e no teste "dois cliques no mesmo instante") segura o segundo envio. Escolher a prática depois do papel é o caso `› quem escolheu "No papel" e voltou a "É prática"` |

## Como testar

- Unidade: `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › sem escrever nada, confirmar mostra o erro
  de cada campo…`
- e2e: `e2e/professor-aplicacao.spec.ts:112` (`paginaNaoRola`, de `e2e/support/coordenacao.ts`); `VOCABULARIO_DE_NOTA` de
  `e2e/support/professor/scenario.ts`
- `node tools/ci/e2e.ts --manter-ambiente e2e/professor-prova-no-papel.spec.ts`
- Telas: `professora`, a turma aberta (`apps/web/src/paths.ts`), aba Atividades, "Aplicar" num artefato objetivo, "No papel"

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 2: "No computador" e "Versões" procurados em
`e2e/` antes.

1. **Mutação de cada cláusula.** Os 23 blocos de "Mutações", um por termo de cada `&&` e de cada ternário novo do JSX, e as
   fiações que passam adiante (`semDuracao`, `dica`, `erro`, `versoes` do resumo). `--faltando` termina vazio; as duas linhas sem bloco
   têm motivo. O vermelho de cada negativa leva `falha:` com a linha do `expect`.
2. **O texto novo já aparece na tela?** `grep -rn "No computador\|Versões\|No papel" e2e` achou só "Versões adaptadas" (outra aba, outro
   texto, `professor-artefato.spec.ts`) e comentários de "No computador" (layout). O que conta rádio no diálogo
   (`professor-aplicacao.spec.ts:71`, `:72`, `:140`) olha o diálogo **antes** de "É avaliativa", onde o grupo novo não existe; rodo
   esse spec isolado.
3. **O que distingue.** Online e papel no mesmo caso (a duração e o tempo adicional escritos voltam); duas versões e uma; erro de dois campos
   ao mesmo tempo; prática depois do papel.
4. **Checagem anterior que responde antes?** A conferência da tela vem antes da API: o `400` da 2.0 só chega se a tela deixar passar, e por isso o
   erro de campo é o da própria tela, que usa `camposInvalidosDaProva` (a mesma função). O caso de erro não chega ao `POST`.
5. **A asserção olha o resultado?** O corpo do `POST` com `toEqual`, o texto na tela e o `aria-describedby`; as de ausência (`toBeNull`,
   `toHaveCount(0)`) vêm depois da positiva do mesmo estado, e no e2e a ausência da duração vem depois de a opção "No papel" ficar marcada.
6. **Guarda nova?** Não há.
7. **Comentário ou nota que afirma o que o código não faz?** Os docblocks de `CamposDaProva`, `conferirAProvaNoPapel` e
   `FormularioDaAplicacao` dizem o que o código faz; a Parte A do `docs/interface.md` descreve o que `AplicacaoDoArtefato.test.tsx` prova.
   `grep -rn "avaliativa" docs/roteiro-da-demonstracao.md` não diz nada do aplicar no papel.
8. **Divergência.** Nenhuma: a tabela fica vazia. `FormularioDaAplicacao` é tipo interno da tela (a segunda chamada mantém o
   `FormularioDaProva` de antes), e não é peça que a Tech Spec nomeie.
9. **Peça que já existe.** `camposInvalidosDaProva` (a conferência), `OptionCard`, `Select`, `FieldError`, `CamposDaJanela` e
   `resumoDaProva` são reaproveitados; nada novo copia a regra da API.
10. **Duas chamadas ao mesmo tempo.** O aplicar tem a trava `decidindo` de antes, que não mudou (teste "dois cliques no mesmo instante", o mesmo
    com "No papel" marcado, que manda um pedido só com o modo e as versões, e o `dblclick` de `professor-aplicacao.spec.ts`). Não há relógio nem "hoje" nos casos novos: as datas são as de 2030.
11. **Isolamento e coluna "Caso".** Não há repository nem escopo: a tarefa é só tela. Cada linha da tabela tem o caso (a de recomeço
    "segunda pessoa e resposta atrasada" diz por que não se aplica).
12. **Guardiões marcados.** `privacy-guardian`: a tela não guarda nem manda dado de pessoa novo (o pedido leva `modo`, `versoes`, janela e
    embaralhar; no papel não leva `tempoAdicional`, que é adaptação, dado sensível, e o formulário não o envia). `frontend-reviewer`: os
    quatro estados (a lista do tempo adicional continua só no computador), 360 px, 24 e 44 px, foco e `seriousViolations` estão no e2e novo, e a
    tela é vista na vitrine antes do portão. O `achados/indice.md` não tem linha de tela.

## Fora do escopo desta tarefa

O painel no papel (12.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

--faltando: 0 linhas (23 blocos, 2 motivos)

Cada bloco sai da tela (`AplicacaoDoArtefato.tsx`) ou da conferência (`prova-online.ts`) e roda o caso que o nome diz, na unidade. O `if (Object.keys(erros).length > 0 || …)` do papel existe também em `conferirAJanela`, e por isso o bloco dele leva a linha de cima como contexto. A tela do aplicar tem o e2e `professor-prova-no-papel.spec.ts`, mas a cláusula de cada pedaço do JSX é provada na unidade: o e2e sobe o ambiente inteiro e não distingue o termo que o bloco tira.

Motivos das duas linhas que nenhum bloco derruba:

- `horarios.janela === undefined`: só estreita o tipo. `conferirOsHorarios` devolve a janela indefinida **só** quando já pôs erro em `abre` ou `fecha`, e o termo da frente (`Object.keys(erros).length > 0`) já devolveu antes; tirar este termo não muda o resultado de nenhuma entrada.
- `'modo' in formulario`: só estreita o tipo da união `FormularioDaProva | FormularioDaAplicacao`. Em tempo de execução, o formulário sem `modo` (a segunda chamada) lê `formulario.modo` como `undefined`, que nunca é `'papel_foto'`; tirar o termo dá o mesmo resultado.

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" pede o dia
falha: expect(screen.queryByLabelText(rotulo), rotulo).toBeNull()
-{!semDuracao && <FormField rotulo="Duração (minutos)" type="number" inputMode="numeric" min={5} max={300} step={1} value={valor.duracao} onChange={(evento) => aoMudar({ ...valor, duracao: evento.target.value })} erro={erros.duracao} dica="Conta do começo de cada aluno. Sem duração, vale a janela." disabled={desligados} />}
+{true && <FormField rotulo="Duração (minutos)" type="number" inputMode="numeric" min={5} max={300} step={1} value={valor.duracao} onChange={(evento) => aoMudar({ ...valor, duracao: evento.target.value })} erro={erros.duracao} dica="Conta do começo de cada aluno. Sem duração, vale a janela." disabled={desligados} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › a avaliativa pergunta "Onde a turma faz a prova"
-{!semDuracao && <FormField rotulo="Duração (minutos)" type="number" inputMode="numeric" min={5} max={300} step={1} value={valor.duracao} onChange={(evento) => aoMudar({ ...valor, duracao: evento.target.value })} erro={erros.duracao} dica="Conta do começo de cada aluno. Sem duração, vale a janela." disabled={desligados} />}
+{!semDuracao && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" pede o dia
-if (marcada) aoMudar({ ...formulario, modo: opcao.valor })
+if (false) aoMudar({ ...formulario, modo: opcao.valor })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" pede o dia
-{noPapel ? 'A prova é no dia e no horário que você disser, e o tempo é o da sala.' : 'Os alunos começam a prova dentro da janela, e a duração conta do começo de cada um.'}
+{false ? 'A prova é no dia e no horário que você disser, e o tempo é o da sala.' : 'Os alunos começam a prova dentro da janela, e a duração conta do começo de cada um.'}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › a avaliativa pergunta "Onde a turma faz a prova"
falha: expect(within(dialogo).queryByLabelText('Versões')).toBeNull()
-{noPapel && <Select rotulo="Versões" opcoes={OPCOES_DE_VERSOES} valor={formulario.versoes} aoMudar={(versoes) => aoMudar({ ...formulario, versoes })} dica={TEXTO_DAS_VERSOES} erro={erros.versoes} desligada={desligados} />}
+{true && <Select rotulo="Versões" opcoes={OPCOES_DE_VERSOES} valor={formulario.versoes} aoMudar={(versoes) => aoMudar({ ...formulario, versoes })} dica={TEXTO_DAS_VERSOES} erro={erros.versoes} desligada={desligados} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" pede o dia
-{noPapel && <Select rotulo="Versões" opcoes={OPCOES_DE_VERSOES} valor={formulario.versoes} aoMudar={(versoes) => aoMudar({ ...formulario, versoes })} dica={TEXTO_DAS_VERSOES} erro={erros.versoes} desligada={desligados} />}
+{noPapel && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › a versão que não é de 1 a 4 é erro do campo
-{noPapel && <Select rotulo="Versões" opcoes={OPCOES_DE_VERSOES} valor={formulario.versoes} aoMudar={(versoes) => aoMudar({ ...formulario, versoes })} dica={TEXTO_DAS_VERSOES} erro={erros.versoes} desligada={desligados} />}
+{noPapel && <Select rotulo="Versões" opcoes={OPCOES_DE_VERSOES} valor={formulario.versoes} aoMudar={(versoes) => aoMudar({ ...formulario, versoes })} dica={TEXTO_DAS_VERSOES} erro={undefined} desligada={desligados} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › o texto das versões está junto do campo
-{noPapel && <Select rotulo="Versões" opcoes={OPCOES_DE_VERSOES} valor={formulario.versoes} aoMudar={(versoes) => aoMudar({ ...formulario, versoes })} dica={TEXTO_DAS_VERSOES} erro={erros.versoes} desligada={desligados} />}
+{noPapel && <Select rotulo="Versões" opcoes={OPCOES_DE_VERSOES} valor={formulario.versoes} aoMudar={(versoes) => aoMudar({ ...formulario, versoes })} dica={undefined} erro={erros.versoes} desligada={desligados} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › o erro de cada campo aparece ao lado dele
-<div role="group" aria-label="Embaralhar a prova" {...(erros.embaralhar === undefined ? {} : { 'aria-describedby': idDoErroDoEmbaralhar })} className="flex min-w-0 flex-col gap-2">
+<div role="group" aria-label="Embaralhar a prova" {...(true ? {} : { 'aria-describedby': idDoErroDoEmbaralhar })} className="flex min-w-0 flex-col gap-2">
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" pede o dia
falha: expect(embaralhar.querySelector('p')).toBeNull()
-{erros.embaralhar !== undefined && <FieldError id={idDoErroDoEmbaralhar}>{erros.embaralhar}</FieldError>}
+{true && <FieldError id={idDoErroDoEmbaralhar}>{erros.embaralhar}</FieldError>}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › o erro de cada campo aparece ao lado dele
-{erros.embaralhar !== undefined && <FieldError id={idDoErroDoEmbaralhar}>{erros.embaralhar}</FieldError>}
+{erros.embaralhar !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" pede o dia
falha: expect(screen.queryByLabelText(rotulo), rotulo).toBeNull()
-{!noPapel && <TempoAdicionalPorAluno turmaId={turmaId} valor={formulario.tempoAdicional} aoMudar={(tempoAdicional) => aoMudar({ ...formulario, tempoAdicional })} erro={erros.tempoAdicional} desligado={desligados} />}
+{true && <TempoAdicionalPorAluno turmaId={turmaId} valor={formulario.tempoAdicional} aoMudar={(tempoAdicional) => aoMudar({ ...formulario, tempoAdicional })} erro={erros.tempoAdicional} desligado={desligados} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" pede o dia
-{!noPapel && <TempoAdicionalPorAluno turmaId={turmaId} valor={formulario.tempoAdicional} aoMudar={(tempoAdicional) => aoMudar({ ...formulario, tempoAdicional })} erro={erros.tempoAdicional} desligado={desligados} />}
+{!noPapel && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › "No papel" pede o dia
falha: expect(screen.queryByLabelText(rotulo), rotulo).toBeNull()
-<CamposDaJanela valor={formulario} aoMudar={(campos) => aoMudar({ ...formulario, ...campos })} erros={erros} desligados={desligados} semDuracao={noPapel} />
+<CamposDaJanela valor={formulario} aoMudar={(campos) => aoMudar({ ...formulario, ...campos })} erros={erros} desligados={desligados} semDuracao={false} />
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › aplicar no papel manda o modo e as versões
-if (prova !== undefined) resumo.push({ rotulo: 'Prova', valor: resumoDaProva({ turma, janela: prova.janela, duracaoMin: prova.duracaoMin, comTempoAdicional: prova.tempoAdicional.length, versoes: prova.versoes }) })
+if (false) resumo.push({ rotulo: 'Prova', valor: resumoDaProva({ turma, janela: prova.janela, duracaoMin: prova.duracaoMin, comTempoAdicional: prova.tempoAdicional.length, versoes: prova.versoes }) })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › aplicar no papel manda o modo e as versões
-if (prova !== undefined) resumo.push({ rotulo: 'Prova', valor: resumoDaProva({ turma, janela: prova.janela, duracaoMin: prova.duracaoMin, comTempoAdicional: prova.tempoAdicional.length, versoes: prova.versoes }) })
+if (prova !== undefined) resumo.push({ rotulo: 'Prova', valor: resumoDaProva({ turma, janela: prova.janela, duracaoMin: prova.duracaoMin, comTempoAdicional: prova.tempoAdicional.length, versoes: undefined }) })
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › quem escolheu "No papel" e voltou a "É prática"
-efeito={ehAvaliativa && formulario.modo === 'papel_foto' ? EFEITO_DE_APLICAR_NO_PAPEL : EFEITO_DE_APLICAR}
+efeito={true && formulario.modo === 'papel_foto' ? EFEITO_DE_APLICAR_NO_PAPEL : EFEITO_DE_APLICAR}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
teste: apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › a avaliativa pergunta "Onde a turma faz a prova"
-efeito={ehAvaliativa && formulario.modo === 'papel_foto' ? EFEITO_DE_APLICAR_NO_PAPEL : EFEITO_DE_APLICAR}
+efeito={ehAvaliativa && true ? EFEITO_DE_APLICAR_NO_PAPEL : EFEITO_DE_APLICAR}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/prova-online.ts
teste: apps/web/src/areas/professor/atividades/prova-online.test.ts › o resumo do papel diz
-if (versoes !== undefined) partes.push('no papel', formatQuantity(versoes, 'versão', 'versões'))
+if (false) partes.push('no papel', formatQuantity(versoes, 'versão', 'versões'))
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/prova-online.ts
teste: apps/web/src/areas/professor/atividades/prova-online.test.ts › as versões fora de 1 a 4
-if (recusados.includes('versoes')) erros.versoes = TEXTO_DA_VERSAO_FORA
+if (false && recusados.includes('versoes')) erros.versoes = TEXTO_DA_VERSAO_FORA
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/prova-online.ts
teste: apps/web/src/areas/professor/atividades/prova-online.test.ts › mais de uma versão pede embaralhar
-if (recusados.includes('embaralhar')) erros.embaralhar = TEXTO_DO_EMBARALHAR_DAS_VERSOES
+if (false && recusados.includes('embaralhar')) erros.embaralhar = TEXTO_DO_EMBARALHAR_DAS_VERSOES
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/prova-online.ts
teste: apps/web/src/areas/professor/atividades/prova-online.test.ts › mais de uma versão pede embaralhar
 if (recusados.includes('embaralhar')) erros.embaralhar = TEXTO_DO_EMBARALHAR_DAS_VERSOES
-if (Object.keys(erros).length > 0 || horarios.janela === undefined) return { erros }
+if (false || horarios.janela === undefined) return { erros }
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/prova-online.ts
teste: apps/web/src/areas/professor/atividades/prova-online.test.ts › a duração e o tempo adicional que o formulário guarda não entram
-if ('modo' in formulario && formulario.modo === 'papel_foto') return conferirAProvaNoPapel(formulario)
+if ('modo' in formulario && true) return conferirAProvaNoPapel(formulario)
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | No papel o tempo adicional marcado é descartado sem aviso; aviso curto sem citar aluno, ou uma linha na Tech Spec dizendo que foi decidido | `TODO.md`, ao Arquiteto: é decisão de produto sobre D35 e muda texto de tela; esta tarefa não decide texto |
| privacy-guardian (1ª) | e2e: marcar um aluno com tempo adicional antes de passar a "No papel" e conferir o corpo com `toEqual` | Recusada: a ausência do `tempoAdicional` no pedido já está provada na unidade, com o que o professor escreveu antes de trocar (`AplicacaoDoArtefato.test.tsx › aplicar no papel manda o modo e as versões, … mesmo com os que o professor escreveu antes de trocar…`), e o `test-engineer` aprovou essa cobertura |
| frontend-reviewer (1ª) | `mm/dd/yyyy` nos campos "Abre em" e "Fecha em" | Recusada: é a localidade do Chromium de teste; o `datetime-local` segue a do aparelho, e o aplicar online já era assim |
| frontend-reviewer (1ª) | Foto com 3 versões para ver o erro do embaralhar a 360 px | Validador: ele fotografa cada requisito com tela no fim da spec; o texto do erro já está provado na unidade |
| frontend-reviewer (1ª) | No computador, com os erros dos dois horários, o rodapé do diálogo fica parcialmente fora da janela a 1366 × 768 | `TODO.md`: o revisor disse que não bloqueia (o diálogo rola por dentro e a ação continua alcançável) |
| infra-guardian (1ª) | Se alguma tarefa passar a gerar o caderno ou o PDF das folhas, isso vai para a fila de lote, e não para o request | Tarefa futura que gerar o caderno ou o PDF das folhas; nada disso é gerado nesta tarefa |
| conformidade-reviewer (1ª) e revisor-geral (1ª) | A descrição de "É avaliativa" (`aprovar.ts:141`) ainda diz "(ou até o fim do tempo de quem recebeu mais)", e no papel não existe tempo adicional; confirmar que a API pausa o Tutor na janela do papel | Tarefa 8.0 (`tasks.md`, "O Tutor da turma trava só no dia e no horário da prova no papel"), que é a que trata o Tutor no papel |
| conformidade-reviewer (1ª) | Na tela de leitura da folha (12.0 em diante), o teste de vocabulário de nota e a marca de leitura sem IA (D83, D89) acompanham essa tela | Tarefa 12.0 e as seguintes que abrirem tela de leitura |
| revisor-geral (1ª) | Três textos novos (`EFEITO_DE_APLICAR_NO_PAPEL`, "A prova é no dia e no horário que você disser, e o tempo é o da sala.", o trecho "no papel · N versões" do resumo) só estão no código e no `docs/interface.md`, e deveriam entrar na linha "Aplicar" do `cenarios.md` §5 | `TODO.md`, ao Arquiteto: o `cenarios.md` é documento de spec e não é do Implementador; o Validador confere contra ele |
| revisor-geral (1ª) | Dois estilos de opção no mesmo diálogo (o rádio de "Esta atividade é avaliativa?" feito à mão, e `OptionCard`) | Recusada: o rádio à mão é o de antes desta tarefa, fora do escopo, e o `frontend-reviewer` viu a tela e aprovou |
| revisor-geral (1ª) | O `FormField` da duração virou uma linha só com mais de 200 caracteres (`AplicacaoDoArtefato.tsx:80`) | Recusada: é só forma, não muda comportamento, e o bloco de mutação do documento cita a linha inteira |
| test-engineer (1ª) | Versão fora de 1 a 4 na tela: o caso só cobre o vazio | Sem ação: o próprio revisor diz que as outras entradas estão em `prova-online.test.ts` e que "pode ficar como está" |
| test-engineer (2ª) | `AplicacaoDoArtefato.test.tsx:801`: o caso de dois cliques marca "Embaralhar questões" mas o `toMatchObject` não confere o `embaralhar`; pôr `embaralhar: { questoes: true, alternativas: false }` na asserção | Opcional, a critério de quem implementa, se for tocar o arquivo de novo: a asserção é de teste, o corpo completo já é conferido com `toEqual` em `aplicar no papel manda o modo e as versões…` e no e2e. Não pede rodada nova |
| test-engineer (2ª) | `e2e/professor-prova-no-papel.spec.ts:125-126`: guardar a lista `api.pedidosEm(...)` uma vez em vez de lê-la duas | Recusada: só legibilidade, sem mudar o que o caso prova |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 09:45:59 | 2026-11-29 09:46:21 | `tenancy-guardian` | 1 | APROVADO | a7e5c72304ae780c9 |
| 2026-11-29 09:45:47 | 2026-11-29 09:46:28 | `frontend-reviewer` | 1 | APROVADO | a5ba8256a52d9673c |
| 2026-11-29 09:46:07 | 2026-11-29 09:46:35 | `infra-guardian` | 1 | APROVADO | afbe4931c35bbc5ad |
| 2026-11-29 09:45:43 | 2026-11-29 09:46:39 | `privacy-guardian` | 1 | APROVADO | a7f86d60cf01b929f |
| 2026-11-29 09:46:03 | 2026-11-29 09:46:56 | `conformidade-reviewer` | 1 | APROVADO | a1a525d3c88f90628 |
| 2026-11-29 09:45:55 | 2026-11-29 09:47:11 | `revisor-geral` | 1 | APROVADO | a3b9e2ad17f99e82a |
| 2026-11-29 09:45:51 | 2026-11-29 09:47:38 | `test-engineer` | 1 | APROVADO | a3c11c2d054a515a5 |
| 2026-11-29 10:01:17 | 2026-11-29 10:01:46 | `revisor-geral` | 2 | APROVADO | ab5c02b1f45409cc1 |
| 2026-11-29 10:01:10 | 2026-11-29 10:01:50 | `test-engineer` | 2 | APROVADO | a532f907e1c9fd3bd |
