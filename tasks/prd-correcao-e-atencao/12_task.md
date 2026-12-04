# Tarefa 12.0 — Na tela, o aluno contesta uma questão e lê a resposta

**Funcionalidade:** correcao-e-atencao · **Depende de:** 8.0, 9.0
**Subagentes obrigatórios:** `frontend-reviewer`, `conformidade-reviewer`, `pedagogia-reviewer`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** pequeno

## Objetivo

No resultado aprovado, cada questão oferece "Contestar esta questão": o aluno marca a alternativa que acha certa, sem campo
de texto; depois lê uma frase por `situacao`.

## Contexto necessário

- `techspec.md` §8 ("Aluno")
- `cenarios.md` §4 ("Estados"; a tabela de erros: `JA_CONTESTADA`, 429, prazo ou conexão; "Textos": "Aluno, por
  questão", "Como estou indo"; "Acessibilidade e aparelho")
- `prd.md` RF3; regra 70, item 4b (sair não é mais difícil que entrar)
- `apps/web/src/areas/aluno/Atividade.tsx` (o resultado; a 9.0 já tirou a explicação da questão corrigida)
- `apps/web/src/areas/aluno/como-estou-indo.ts:15`
- Recomendação da revisão da spec (`pedagogia-reviewer`): a frase do gabarito corrigido também para quem não contestou

## Subtarefas

- [x] 12.1 — "Contestar esta questão" → "Qual você acha que é a resposta certa?", as alternativas (sem a do gabarito), o
  efeito antes de enviar, cancelar com um toque; nenhum campo de texto
- [x] 12.2 — Uma frase por `situacao` (`cenarios.md` §4), escolhida só por ela; `aria-live="polite"` no resultado de enviar
- [x] 12.3 — "Como estou indo": a frase de `como-estou-indo.ts:15` trocada
- [x] 12.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/aluno/Atividade.tsx`, `apps/web/src/areas/aluno/Atividade.test.tsx` | alterado |
| `apps/web/src/areas/aluno/Contestar.tsx`, `apps/web/src/areas/aluno/Contestar.test.tsx` | novo |
| `apps/web/src/areas/aluno/contestacao.ts`, `apps/web/src/areas/aluno/contestacao.test.ts` | novo |
| `apps/web/src/areas/aluno/como-estou-indo.ts`, `apps/web/src/areas/aluno/como-estou-indo.test.ts` | alterado |

## Testes que provam a regra

`cenarios.md` §1 RF3 ("A tela escolhe a frase só pela `situacao`").

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| sem campo de texto | unidade (componente) | o diálogo só tem as alternativas | — | `Contestar.test.tsx` › "cada questão do resultado oferece contestar; a folha pergunta, mostra o efeito antes de enviar e só tem as alternativas: nenhum campo de texto" |
| a alternativa do gabarito | unidade (componente) | não é oferecida | — | `Contestar.test.tsx` › "a alternativa do gabarito não é oferecida, e as outras vêm com a letra e na ordem em que o aluno as viu"; `contestacao.test.ts` › "todas menos a do gabarito, pelo índice original e na ordem em que o aluno as viu" |
| uma frase por `situacao` | unidade | os seis valores, cada um com o texto do `cenarios.md` §4 | a mesma `situacao` com estados diferentes | `contestacao.test.ts` › "os seis valores, cada um com o texto do `cenarios.md` §4" e "a frase sai só da `situacao`…" |
| a questão corrigida sem contestação | unidade (componente) | "O gabarito desta questão foi corrigido por um professor da escola em <data>." | sem `gabaritoCorrigidoEm`, nada | `Contestar.test.tsx` › "a questão corrigida diz quando foi corrigida, contestada ou não; sem `gabaritoCorrigidoEm`, nada" e "a questão corrigida e contestada diz as duas coisas" |
| `JA_CONTESTADA`, 429, conexão | unidade (componente) | a frase e a ação da tabela | — | `Contestar.test.tsx` › "`JA_CONTESTADA`: a frase fica na questão…", "429: a frase fica na folha…", "o prazo estourado no navegador: não se sabe se salvou…" e "a conexão que cai: não se sabe se salvou…"; `contestacao.test.ts` › "o prazo estourado e a conexão que cai ficam em dúvida e relêem" |
| o erro do envio à vista na folha | e2e | a 360 × 640, com o miolo rolando, o 429 aparece inteiro sobre os botões | o aviso no fim do miolo fica fora da janela | `e2e/aluno-atividade.spec.ts` › "na folha que rola, o erro do envio aparece inteiro sobre os botões, sem o aluno procurar" |
| "Como estou indo" | unidade | a frase nova | — | `como-estou-indo.test.ts` › "dizem o vazio e a contestação com as palavras da spec"; `e2e/aluno-eu.spec.ts` (o texto na tela) |
| estados da tela | e2e (na 11.0) | carregando, erro, com dado; o foco depois de enviar | — | na 11.0 (`e2e/aluno-contestacao.spec.ts`); aqui, o foco depois de enviar em `Contestar.test.tsx` › "a contestação aparece na questão…" |
| 360 px | e2e (na 11.0) | sem rolar de lado; alvo de toque pela peça | — | na 11.0 (`e2e/aluno-contestacao.spec.ts`); vistas aqui pela vitrine |

## Como testar

- `apps/web/src/areas/aluno/Atividade.test.tsx` (o resultado aprovado) e `como-estou-indo.test.ts`
- `npx vitest run apps/web/src/areas/aluno/contestacao/Contestar.test.tsx`
- `node tools/ci/e2e.ts --manter-ambiente e2e/aluno-atividade.spec.ts` (o erro do envio a 360 × 640)
- Telas: `aluno`, `caminhoDaAtividadeDoAluno(id)` (`apps/web/src/paths.ts`), a atividade com o resultado aprovado →
  "Contestar esta questão"

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

O e2e do fluxo (11.0); a explicação (9.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A contestação do aluno mora em `areas/aluno/contestacao/`, e não solta em `areas/aluno/` como nos arquivos previstos; `isSalvamentoIncerto` e o aviso dele saem de `professor/atividades/aprovar.ts` para `api/client.ts` | a trava de 25 arquivos de produção por pasta (`areas/aluno` e `api/` já estavam em 25), e as duas áreas usam a mesma pergunta sem cópia | `techspec.md` §8 ("Onde mora a contestação do aluno"); `cenarios.md` §1 RF3 (o arquivo do teste da frase) |

## Mutações

`--faltando`: 0 linhas sem bloco (60 blocos, 3 motivos)

- `escolha !== undefined` (`Contestar.tsx`, o `aEnviar`): sem bloco, porque `opcoes.includes(undefined)` já é falso; o termo é do tipo.
- `questao.contestacao !== undefined` (`Contestar.tsx`, a região): sem o termo a `ContestacaoFeita` lê `situacao` de `undefined` e derruba a renderização; o bloco da mesma linha troca a peça por `null`.
- `lido === undefined ? lido : …` não tem lado alcançável (o botão só existe com o resultado no cache); o bloco da linha mexe no `questao.numero === numero`.

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/contestacao.ts
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a alternativa do gabarito não é oferecida, e as outras vêm com a letra e na ordem em que o aluno as viu
-  return questao.alternativas.map((_, posicao) => alternativaOriginal(questao, posicao)).filter((original) => original !== gabarito)
+  return questao.alternativas.map((_, posicao) => alternativaOriginal(questao, posicao))
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/contestacao.ts
teste: apps/web/src/areas/aluno/contestacao/contestacao.test.ts › todas menos a do gabarito, pelo índice original e na ordem em que o aluno as viu
-  return questao.alternativas.map((_, posicao) => alternativaOriginal(questao, posicao)).filter((original) => original !== gabarito)
+  return questao.alternativas.map((_, posicao) => posicao).filter((original) => original !== gabarito)
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/contestacao.ts
teste: apps/web/src/areas/aluno/contestacao/contestacao.test.ts › sem a data da decisão ou sem a justificativa
-  return { frase: RECUSADA, ...(contestacao.justificativa === null ? {} : { justificativa: contestacao.justificativa }) }
+  return { frase: RECUSADA, justificativa: contestacao.justificativa as string }
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/contestacao.ts
teste: apps/web/src/areas/aluno/contestacao/contestacao.test.ts › sem a data da decisão ou sem a justificativa
-  aceita_corrigida_de_novo: ({ decididaEm }) => ({ frase: `Aceita${decididaEm === null ? '' : ` em ${formatDayOfInstant(decididaEm)}`}. Depois, o gabarito desta questão foi corrigido de novo.` }),
+  aceita_corrigida_de_novo: ({ decididaEm }) => ({ frase: `Aceita em ${formatDayOfInstant(decididaEm ?? '2000-01-01T12:00:00.000Z')}. Depois, o gabarito desta questão foi corrigido de novo.` }),
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/contestacao.ts
teste: apps/web/src/areas/aluno/contestacao/contestacao.test.ts › os seis valores, cada um com o texto do `cenarios.md` §4
-  recusada_e_corrigida: (contestacao) => ({ ...recusada(contestacao), depois: 'Depois, o gabarito foi corrigido para a alternativa que você marcou.' }),
+  recusada_e_corrigida: recusada,
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/contestacao.ts
teste: apps/web/src/areas/aluno/contestacao/contestacao.test.ts › a frase sai só da `situacao`
-  return POR_SITUACAO[contestacao.situacao](contestacao)
+  return POR_SITUACAO[contestacao.estado === 'aberta' ? 'aberta' : contestacao.situacao](contestacao)
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/contestacao.ts
teste: apps/web/src/areas/aluno/contestacao/contestacao.test.ts › o código num erro que não é da API não vale
-  if (erro instanceof ApiError && erro.codigo === ErrorCode.JA_CONTESTADA) return { texto: errorMessage(erro), releia: true }
+  if (erro !== null && erro.codigo === ErrorCode.JA_CONTESTADA) return { texto: errorMessage(erro), releia: true }
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/contestacao.ts
teste: apps/web/src/areas/aluno/contestacao/contestacao.test.ts › o 429 manda esperar um minuto, sem reler
-  if (erro instanceof ApiError && erro.codigo === ErrorCode.JA_CONTESTADA) return { texto: errorMessage(erro), releia: true }
+  if (erro instanceof ApiError) return { texto: errorMessage(erro), releia: true }
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/contestacao.ts
teste: apps/web/src/areas/aluno/contestacao/contestacao.test.ts › o prazo estourado e a conexão que cai ficam em dúvida e relêem
-  if (isSalvamentoIncerto(erro)) return { texto: AVISO_DE_SALVAMENTO_INCERTO, releia: true }
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/contestacao.ts
teste: apps/web/src/areas/aluno/contestacao/contestacao.test.ts › o código num erro que não é da API não vale
-  if (erro instanceof ApiError && erro.codigo === ErrorCode.LIMITE_EXCEDIDO) return { texto: AVISO_DE_MUITAS_CONTESTACOES, releia: false }
+  if (erro !== null && erro.codigo === ErrorCode.LIMITE_EXCEDIDO) return { texto: AVISO_DE_MUITAS_CONTESTACOES, releia: false }
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/contestacao.ts
teste: apps/web/src/areas/aluno/contestacao/contestacao.test.ts › o resto diz a frase do catálogo, sem reler
-  if (erro instanceof ApiError && erro.codigo === ErrorCode.LIMITE_EXCEDIDO) return { texto: AVISO_DE_MUITAS_CONTESTACOES, releia: false }
+  if (erro instanceof ApiError) return { texto: AVISO_DE_MUITAS_CONTESTACOES, releia: false }
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/areas/aluno/contestacao/contestacao.test.ts › o código num erro que não é da API não vale
-export const isSalvamentoIncerto = (erro: unknown) => erro instanceof ApiError && (erro.codigo === ErrorCode.TEMPO_ESGOTADO || erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)
+export const isSalvamentoIncerto = (erro: unknown) => erro !== null && (erro.codigo === ErrorCode.TEMPO_ESGOTADO || erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/areas/aluno/contestacao/contestacao.test.ts › o 429 manda esperar um minuto, sem reler
-export const isSalvamentoIncerto = (erro: unknown) => erro instanceof ApiError && (erro.codigo === ErrorCode.TEMPO_ESGOTADO || erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)
+export const isSalvamentoIncerto = (erro: unknown) => erro instanceof ApiError
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/areas/aluno/contestacao/contestacao.test.ts › o prazo estourado e a conexão que cai ficam em dúvida e relêem
-export const isSalvamentoIncerto = (erro: unknown) => erro instanceof ApiError && (erro.codigo === ErrorCode.TEMPO_ESGOTADO || erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)
+export const isSalvamentoIncerto = (erro: unknown) => erro instanceof ApiError && (erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)
```

```mutacao
arquivo: apps/web/src/api/client.ts
teste: apps/web/src/areas/aluno/contestacao/contestacao.test.ts › o prazo estourado e a conexão que cai ficam em dúvida e relêem
-export const isSalvamentoIncerto = (erro: unknown) => erro instanceof ApiError && (erro.codigo === ErrorCode.TEMPO_ESGOTADO || erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)
+export const isSalvamentoIncerto = (erro: unknown) => erro instanceof ApiError && (erro.codigo === ErrorCode.TEMPO_ESGOTADO)
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a questão do resultado que não está na prova lida não oferece contestar
-                    {daProva !== undefined && <Contestar atividadeAplicadaId={prova.atividadeAplicadaId} posicao={posicaoDaQuestao(prova, questao.numero)} questao={questao} daProva={daProva} />}
+                    {<Contestar atividadeAplicadaId={prova.atividadeAplicadaId} posicao={posicaoDaQuestao(prova, questao.numero)} questao={questao} daProva={daProva} />}
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › cada questão do resultado oferece contestar
-                    {daProva !== undefined && <Contestar atividadeAplicadaId={prova.atividadeAplicadaId} posicao={posicaoDaQuestao(prova, questao.numero)} questao={questao} daProva={daProva} />}
+                    {daProva !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a alternativa do gabarito não é oferecida, e as outras vêm com a letra e na ordem em que o aluno as viu
-                    {daProva !== undefined && <Contestar atividadeAplicadaId={prova.atividadeAplicadaId} posicao={posicaoDaQuestao(prova, questao.numero)} questao={questao} daProva={daProva} />}
+                    {daProva !== undefined && <Contestar atividadeAplicadaId={prova.atividadeAplicadaId} posicao={questao.numero} questao={questao} daProva={daProva} />}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › o resultado relido com a folha aberta torna gabarito a alternativa marcada
-  const aEnviar = escolha !== undefined && opcoes.includes(escolha) ? escolha : undefined
+  const aEnviar = escolha !== undefined ? escolha : undefined
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › nada sai sem alternativa marcada
falha: expect(pedidos(rede)).toHaveLength(0)
-    if (aEnviar !== undefined) aoEnviar(aEnviar)
+    aoEnviar(aEnviar as number)
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › nada sai sem alternativa marcada
-          <Button type="submit" form={formulario} disabled={aEnviar === undefined || enviando}>
+          <Button type="submit" form={formulario} disabled={enviando}>
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › dois cliques no mesmo instante mandam uma contestação só
-          <Button type="submit" form={formulario} disabled={aEnviar === undefined || enviando}>
+          <Button type="submit" form={formulario} disabled={aEnviar === undefined}>
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › dois cliques no mesmo instante mandam uma contestação só
-            {enviando ? ROTULO_ENVIANDO_A_CONTESTACAO : ROTULO_DE_ENVIAR_A_CONTESTACAO}
+            {ROTULO_DE_ENVIAR_A_CONTESTACAO}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › cada questão do resultado oferece contestar
-      descritoPor={efeito}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › nada sai sem alternativa marcada
-            <OptionCard key={original} tipo="radio" nome={grupo} valor={String(original)} rotulo={alternativaComTexto(daProva, original)} marcada={aEnviar === original} aoMudar={() => aoEscolher(original)} desligada={enviando} />
+            <OptionCard key={original} tipo="radio" nome={grupo} valor={String(original)} rotulo={alternativaComTexto(daProva, original)} marcada={false} aoMudar={() => aoEscolher(original)} desligada={enviando} />
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a folha fechada com o pedido no ar
-            <OptionCard key={original} tipo="radio" nome={grupo} valor={String(original)} rotulo={alternativaComTexto(daProva, original)} marcada={aEnviar === original} aoMudar={() => aoEscolher(original)} desligada={enviando} />
+            <OptionCard key={original} tipo="radio" nome={grupo} valor={String(original)} rotulo={alternativaComTexto(daProva, original)} marcada={aEnviar === original} aoMudar={() => aoEscolher(original)} desligada={false} />
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a questão corrigida e contestada diz as duas coisas
-      {justificativa !== undefined && <p className="min-w-0 break-words whitespace-pre-wrap">{justificativa}</p>}
+      {true && <p className="min-w-0 break-words whitespace-pre-wrap">{justificativa}</p>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a contestada não oferece contestar de novo
-      {justificativa !== undefined && <p className="min-w-0 break-words whitespace-pre-wrap">{justificativa}</p>}
+      {justificativa !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a questão corrigida e contestada diz as duas coisas
-      {depois !== undefined && <p className="min-w-0 break-words">{depois}</p>}
+      {true && <p className="min-w-0 break-words">{depois}</p>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a contestada não oferece contestar de novo
-      {depois !== undefined && <p className="min-w-0 break-words">{depois}</p>}
+      {depois !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › 429: a frase fica na folha
falha: expect(within(screen.getByRole('dialog')).getByRole('alert').closest('[data-painel-miolo]')).toBeNull()
-          <p role="alert" className="w-full rounded-controle bg-erro-cx p-3 break-words text-erro empty:hidden">
-            {falha}
-          </p>
           <Button variante="secundario" onClick={aoFechar}>
             Cancelar
           </Button>
           <Button type="submit" form={formulario} disabled={aEnviar === undefined || enviando}>
             {enviando ? ROTULO_ENVIANDO_A_CONTESTACAO : ROTULO_DE_ENVIAR_A_CONTESTACAO}
           </Button>
         </>
       }
     >
       <form id={formulario} className="flex min-w-0 flex-col gap-4" onSubmit={submit}>
+        <p role="alert" className="w-full rounded-controle bg-erro-cx p-3 break-words text-erro empty:hidden">
+          {falha}
+        </p>
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a contestação aparece na questão
-      cliente.setQueryData<MeuDiagnosticoResponse>(chave, (lido) => (lido === undefined ? lido : { ...lido, questoes: lido.questoes.map((questao) => (questao.numero === numero ? { ...questao, contestacao } : questao)) }))
+      cliente.setQueryData<MeuDiagnosticoResponse>(chave, (lido) => (lido === undefined ? lido : { ...lido, questoes: lido.questoes.map((questao) => ({ ...questao, contestacao })) }))
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a contestação aparece na questão
-      cliente.setQueryData<MeuDiagnosticoResponse>(chave, (lido) => (lido === undefined ? lido : { ...lido, questoes: lido.questoes.map((questao) => (questao.numero === numero ? { ...questao, contestacao } : questao)) }))
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a contestação aparece na questão
       cliente.setQueryData<MeuDiagnosticoResponse>(chave, (lido) => (lido === undefined ? lido : { ...lido, questoes: lido.questoes.map((questao) => (questao.numero === numero ? { ...questao, contestacao } : questao)) }))
-      releia()
       aoResolver()
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › dois cliques no mesmo instante mandam uma contestação só
       cliente.setQueryData<MeuDiagnosticoResponse>(chave, (lido) => (lido === undefined ? lido : { ...lido, questoes: lido.questoes.map((questao) => (questao.numero === numero ? { ...questao, contestacao } : questao)) }))
       releia()
-      aoResolver()
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › 429: a frase fica na folha
-      if (!falhaDaContestacao(erro).releia) return
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a conexão que cai: não se sabe se salvou
       if (!falhaDaContestacao(erro).releia) return
-      releia()
       aoResolver()
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › `JA_CONTESTADA`: a frase fica na questão
       if (!falhaDaContestacao(erro).releia) return
       releia()
-      aoResolver()
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › dois cliques no mesmo instante mandam uma contestação só
-    if (enviando.current) return
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › 429: a frase fica na folha
-    onSettled: () => (enviando.current = false),
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a contestação aparece na questão
-  const falha = envio.isError ? falhaDaContestacao(envio.error).texto : undefined
+  const falha = falhaDaContestacao(envio.error).texto
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › cancelar é um toque
-    if (!irAoResultado.current) return
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a contestação aparece na questão
-    irAoResultado.current = true
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a folha fechada com o pedido no ar
-  }, [aberta, envio.status])
+  }, [aberta])
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a folha fechada com o pedido no ar
-    if (!envio.isPending) {
+    {
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a conexão que cai: não se sabe se salvou
-      envio.reset()
       definirEscolha(undefined)
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › cancelar é um toque
falha: toHaveLength(0)
       envio.reset()
-      definirEscolha(undefined)
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a recusa do servidor que chega com a folha fechada é dita na questão
-    if (!envio.isPending) envio.reset()
+    envio.reset()
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › 429: a frase fica na folha
-    if (!envio.isPending) envio.reset()
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a contestação aparece na questão
-      <div ref={regiao} tabIndex={-1} aria-live="polite" data-resultado-da-contestacao="" className="flex min-w-0 flex-col gap-1 self-stretch rounded-controle empty:sr-only">
+      <div ref={regiao} tabIndex={-1} data-resultado-da-contestacao="" className="flex min-w-0 flex-col gap-1 self-stretch rounded-controle empty:sr-only">
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › 429: a frase fica na folha
-        {!aberta && falha !== undefined && <p className="min-w-0 break-words text-erro">{falha}</p>}
+        {falha !== undefined && <p className="min-w-0 break-words text-erro">{falha}</p>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a questão corrigida e contestada diz as duas coisas
-        {!aberta && falha !== undefined && <p className="min-w-0 break-words text-erro">{falha}</p>}
+        {!aberta && <p className="min-w-0 break-words text-erro">{falha}</p>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a conexão que cai: não se sabe se salvou
-        {!aberta && falha !== undefined && <p className="min-w-0 break-words text-erro">{falha}</p>}
+        {!aberta && falha !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a contestada não oferece contestar de novo
-        {questao.contestacao !== undefined && <ContestacaoFeita contestacao={questao.contestacao} />}
+        {questao.contestacao !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › a contestada não oferece contestar de novo
falha: expect(contestar(1)).toBeNull()
-      {questao.contestacao === undefined && <BotaoDeContestar posicao={posicao} aoAbrir={openSheet} />}
+      {<BotaoDeContestar posicao={posicao} aoAbrir={openSheet} />}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › cada questão do resultado oferece contestar
-      {questao.contestacao === undefined && <BotaoDeContestar posicao={posicao} aoAbrir={openSheet} />}
+      {questao.contestacao === undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › cada questão do resultado oferece contestar
falha: expect(screen.queryAllByRole('dialog')).toHaveLength(0)
-      {aberta && <FolhaDaContestacao posicao={posicao} daProva={daProva} gabarito={questao.gabarito} escolha={escolha} aoEscolher={definirEscolha} aoEnviar={send} aoFechar={closeSheet} enviando={envio.isPending} falha={falha} />}
+      {<FolhaDaContestacao posicao={posicao} daProva={daProva} gabarito={questao.gabarito} escolha={escolha} aoEscolher={definirEscolha} aoEnviar={send} aoFechar={closeSheet} enviando={envio.isPending} falha={falha} />}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › cada questão do resultado oferece contestar
-      {aberta && <FolhaDaContestacao posicao={posicao} daProva={daProva} gabarito={questao.gabarito} escolha={escolha} aoEscolher={definirEscolha} aoEnviar={send} aoFechar={closeSheet} enviando={envio.isPending} falha={falha} />}
+      {aberta && null}
```

```mutacao
arquivo: apps/web/src/areas/aluno/contestacao/Contestar.tsx
teste: apps/web/src/areas/aluno/contestacao/Contestar.test.tsx › nada sai sem alternativa marcada
-  const { envio, send } = useContestacaoDaQuestao(atividadeAplicadaId, questao.numero, () => {
+  const { envio, send } = useContestacaoDaQuestao(atividadeAplicadaId, posicao, () => {
```

```mutacao
arquivo: apps/web/src/areas/aluno/como-estou-indo.ts
teste: apps/web/src/areas/aluno/como-estou-indo.test.ts › dizem o vazio e a contestação com as palavras da spec
-export const TEXTO_DA_CONTESTACAO = 'Achou uma questão corrigida errado? Conteste no resultado da atividade.'
+export const TEXTO_DA_CONTESTACAO = 'Achou uma questão corrigida errado? Fale com quem dá a aula.'
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian 1ª | Ver se o aviso da tela de recusar (a justificativa que o aluno lê não cita outro aluno) está firme e coberto por teste | tarefa 11.0 (11.2, o diálogo de recusa) e retro |
| privacy-guardian 1ª | Fotografar também a situação `recusada`, com a justificativa, e conferir que não aparece quem decidiu | tarefa 11.0 |
| infra-guardian 1ª | `contestarQuestao` usa o prazo padrão; se a contestação passar a ser feita durante a prova, usar `tipo: 'prova'` | recusada: o RF3 só deixa contestar no resultado aprovado, e o revisor diz que o prazo padrão basta para a escrita de uma linha |
| infra-guardian 1ª; test-engineer 1ª | O e2e a 360 px e os estados do fluxo (carregando, erro): conferir que a 11.0 cita os dois | tarefa 11.0 (11.4, `e2e/aluno-contestacao.spec.ts`; a tabela de testes dela já tem "a tela do aluno (da 12.0)") |
| conformidade-reviewer 1ª; pedagogia-reviewer 1ª | A frase de "Como estou indo" deixou de indicar a quem recorrer no que não é contestar uma questão (habilidade, depois da recusa) | `TODO.md`, para a retro: o texto é o do `cenarios.md` §4 |
| revisor-geral 1ª | Nomes em inglês ao lado de nomes em português em `Contestar.tsx` | recusada: `send`, `openSheet` e `closeSheet` seguem o `docs/guia-do-desenvolvedor.md` §9 (verbo técnico em inglês, domínio em português), e as props `ao…` são o contrato das peças (`Sheet.aoFechar`) |
| revisor-geral 1ª | "Contestar esta questão" também na questão que o aluno acertou: frase própria ou sair | `TODO.md`, para a retro: o revisor diz que o RF3 permite, e mudar é decisão de produto |
| pedagogia-reviewer 1ª | Mostrar a alternativa contestada ("Você contestou marcando: C. …") e trocar o fim da frase de `recusada_e_corrigida` | `TODO.md`: texto novo e mudança no `cenarios.md` §4 |
| pedagogia-reviewer 1ª; frontend-reviewer 1ª | Na folha, dizer a resposta do gabarito (e o que o aluno marcou) e avisar que cada questão só se contesta uma vez | `TODO.md`: textos novos, que mudam o `cenarios.md` §4 |
| pedagogia-reviewer 1ª | Lote reaprovado com a folha aberta: marcar o novo gabarito dá `ENTRADA_INVALIDA`, sem reler; frase própria com `releia: true` | `TODO.md`: texto e comportamento novos |
| frontend-reviewer 1ª | "Cancelar" durante o "Enviando…" fecha a folha sem sinal de envio na questão | `TODO.md`: texto e comportamento novos |
| frontend-reviewer 1ª | A 1366 × 768 o resultado mede 830 px e o Eu 848 px; a lista da questão para antes do fim da coluna e corta o botão da questão 2 | `TODO.md`, e conferir na tarefa 11.0 com descrição longa (a tabela de testes dela pede `paginaNaoRola` na tela do aluno, `cenarios.md` §4b) |
| frontend-reviewer 1ª | "Conteste no resultado da atividade." não leva a lugar nenhum: link para Tarefas ou no título da atividade | `TODO.md`: navegação nova em `ComoEstouIndo.tsx`, que a tarefa não toca |
| conformidade-reviewer, pedagogia-reviewer e frontend-reviewer 1ª | Vitrine incoerente ("respondeu 0 de 4" e "acertou 3 de 4"), habilidades que não combinam com as listas, e semear contestação recusada e aceita | `TODO.md`: `e2e/support/governanca.ts` (`loteAprovado`), fora do diff |
| pedagogia-reviewer 2ª | Marcar a justificativa como fala de quem dá a aula (recuo, borda ou aspas), para separá-la da frase do sistema que vem depois (`recusada_e_corrigida`) | `TODO.md` |
| frontend-reviewer 2ª | Com o erro no rodapé o miolo encolhe: a 360 × 640 e a 640 × 360 a alternativa marcada fica quase toda escondida depois do 429; trazê-la à vista quando a falha aparece | `TODO.md` |
| revisor-geral 2ª | O comentário em `Contestar.tsx:54` e a frase nova do `docs/interface.md` contam o defeito antigo, e não como a tela funciona hoje | `TODO.md` |
| conformidade-reviewer 2ª; pedagogia-reviewer 2ª; frontend-reviewer 2ª | Fotografar `recusada` com justificativa, `recusada_e_corrigida` e aceita (`aceita_esperando`), que a vitrine não semeia | tarefa 11.0 (a semente da vitrine já está no `TODO.md`) |
| infra-guardian 2ª; frontend-reviewer 2ª | `e2e/aluno-contestacao.spec.ts` cobrir carregando, erro e 360 px do fluxo, com o aviso de salvamento incerto à vista na questão | tarefa 11.0, e conferir na validação |
| test-engineer 2ª | A validação conferir que o e2e novo de `e2e/aluno-atividade.spec.ts` roda verde pela esteira | validação da spec (dono: Validador) |
| infra-guardian 2ª | O teste do prazo estourado avança o prazo de `leitura`: se `contestarQuestao` passar a `tipo: 'prova'`, o teste precisa acompanhar | recusada: o RF3 só deixa contestar no resultado aprovado, fora da prova; hoje o teste usa o prazo que a chamada usa |
| test-engineer 2ª | `vi.useFakeTimers()` é chamado depois de a tela montar; um temporizador pendente em `abrirResultado` confundiria a contagem | recusada: o revisor diz que hoje passa, e o `finally` devolve o relógio real |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 04:05:48 | 2026-12-04 04:06:09 | `tenancy-guardian` | 1 | APROVADO | a5e8483bd2caf0758 |
| 2026-12-04 04:05:56 | 2026-12-04 04:06:32 | `privacy-guardian` | 1 | APROVADO | a884a8fd3706940ac |
| 2026-12-04 04:06:03 | 2026-12-04 04:06:37 | `infra-guardian` | 1 | APROVADO | a9019ee69dea725aa |
| 2026-12-04 04:05:34 | 2026-12-04 04:06:38 | `conformidade-reviewer` | 1 | APROVADO | a99d2e064101573e9 |
| 2026-12-04 04:06:17 | 2026-12-04 04:07:10 | `revisor-geral` | 1 | APROVADO | a8828c26c75207bb3 |
| 2026-12-04 04:06:10 | 2026-12-04 04:07:16 | `test-engineer` | 1 | APROVADO | a2d45a67d65121cec |
| 2026-12-04 04:05:41 | 2026-12-04 04:07:39 | `pedagogia-reviewer` | 1 | APROVADO | af029dfd6d4313f81 |
| 2026-12-04 04:05:26 | 2026-12-04 04:08:11 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | a081d7e77cdf4ed9c |
| 2026-12-04 04:47:20 | 2026-12-04 04:47:51 | `conformidade-reviewer` | 2 | APROVADO | a2703d784587af1f5 |
| 2026-12-04 04:47:37 | 2026-12-04 04:47:54 | `tenancy-guardian` | 2 | APROVADO | a60ce08baca990ee5 |
| 2026-12-04 04:47:45 | 2026-12-04 04:48:07 | `privacy-guardian` | 2 | APROVADO | ab38ae4db5b8d00ad |
| 2026-12-04 04:47:54 | 2026-12-04 04:48:19 | `infra-guardian` | 2 | APROVADO | ad232c414545acbbb |
| 2026-12-04 04:47:28 | 2026-12-04 04:48:24 | `pedagogia-reviewer` | 2 | APROVADO | ae1c55f3b565aa46e |
| 2026-12-04 04:48:02 | 2026-12-04 04:48:37 | `test-engineer` | 2 | APROVADO | a41c05e8f4eabe8ab |
| 2026-12-04 04:48:10 | 2026-12-04 04:48:49 | `revisor-geral` | 2 | APROVADO | aeab7f065d37c5a07 |
| 2026-12-04 04:47:11 | 2026-12-04 04:48:55 | `frontend-reviewer` | 2 | APROVADO | af8f4e03fba4c89dd |
