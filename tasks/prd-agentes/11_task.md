# Tarefa 11.0 — Quem pediu vê a mensagem do limite, onde pediu

**Funcionalidade:** agentes · **Depende de:** 7.0, 8.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `frontend-reviewer`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** pequeno

## Objetivo

A execução que termina em `LIMITE_DA_EXECUCAO` aparece, sem código nem termo técnico: na ferramenta e na conversa do professor,
"Não deu para terminar este pedido. Tente de novo, com um pedido menor."; no Tutor do aluno, a mensagem de quando o Tutor não
consegue responder (a de `IA_INDISPONIVEL`); no resumo do Analista, "Não deu para gerar o resumo agora. Tente de novo em
instantes.". Tentar de novo é pedido novo.

## Contexto necessário

- `techspec.md` §9 ("Limite"), §5 "Limite" item 6
- `prd.md` RF6, §7 (o turno do Tutor no meio da aula)
- `cenarios.md` §1 (RF6, a linha "Telas"), §5 ("Mensagens")
- `.claude/rules/50` (item 12), `70` (item 4b), `80` (item 4: nunca erro cru para o aluno)
- Código: `apps/web/src/api/ciclo-de-execucao.ts:118` (`aparenciaDaFalha`: o código novo cai em `explicada`, com a mensagem do
  catálogo); `apps/web/src/areas/aluno/tutor.ts` (`pausaDoErro` e a falha da pergunta); `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:211`
  (`falhaDoResumo`)
- Da 8.0: `LIMITE_DA_EXECUCAO` já está em `ErrorCode` e em `MENSAGENS_DE_ERRO`, com o texto da ferramenta. Da 7.0: a pausa do Tutor
  já diz "suspensa nesta escola"

## Subtarefas

- [x] 11.1 — O Tutor trata `LIMITE_DA_EXECUCAO` como a falha do modelo (o texto de `IA_INDISPONIVEL`, com "Tente de novo"), e não como pausa
- [x] 11.2 — `falhaDoResumo` devolve o texto do Analista, repetível
- [x] 11.3 — A ferramenta e a conversa mostram a mensagem do catálogo; "Tentar de novo" manda pedido novo
- [x] 11.4 — `docs/interface.md`, as três mensagens
- [x] 11.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/aluno/tutor.ts` | alterado |
| `apps/web/src/areas/aluno/tutor.test.ts` | alterado |
| `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts` | alterado |
| `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts` | alterado |
| `apps/web/src/areas/coordenacao/governanca/Analista.test.tsx` | alterado |
| `apps/web/src/areas/professor/ferramentas/Ferramenta.test.tsx` | alterado |
| `apps/web/src/areas/professor/assistente/Conversa.test.tsx` | alterado |
| `docs/interface.md` | alterado |
| `apps/web/src/areas/coordenacao/governanca/Analista.tsx` | alterado (divergência 1) |
| `e2e/professor-conversa.spec.ts`, `e2e/aluno-tutor.spec.ts` | alterados (divergência 2) |
| `tasks/prd-agentes/techspec.md`, `tasks/prd-agentes/cenarios.md` | alterados (as divergências) |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| ferramenta cortada no limite | unidade de tela | "Não deu para terminar este pedido…" | `IA_INDISPONIVEL` mostra outra | `Ferramenta.test.tsx › o corte do limite da execução: a mensagem do catálogo, sem o código nem "Tentar de novo"; gerar de novo é pedido novo, de chave diferente (agentes, 11.0)` (a mensagem inteira e o aviso da fila ausente); `Ferramenta.test.tsx › a falha que passa sozinha (IA_INDISPONIVEL) mostra o aviso da fila, e não a mensagem do limite` (a outra) |
| conversa do Assistente cortada | unidade de tela | a mesma mensagem | | `Conversa.test.tsx › o pedido cortado no limite da execução: a mensagem do catálogo dentro da conversa, sem o código nem "Tentar de novo"; a falha que passa sozinha segue com o aviso da fila (agentes, 11.0)` (a mensagem dentro do `log`, e o `IA_INDISPONIVEL` com o aviso da fila no mesmo caso) |
| Tutor cortado | unidade | a mensagem de `IA_INDISPONIVEL` | "pedido menor" não aparece ao aluno | `tutor.test.ts › a falha do modelo deixa a pergunta com "Tente de novo"; pergunta demais em pouco tempo pede para esperar; nenhuma mostra código` (o corte entra no laço dos que dão `tentar` com o texto de `IA_INDISPONIVEL`); `tutor.test.ts › a pergunta cortada no limite da execução mostra a mensagem de quando o Tutor não responde, sem "pedido menor" nem código, e "Tentar de novo" sai com chave nova` (igual a `IA_INDISPONIVEL`, não é pausa, nada de `pedido menor`) |
| resumo do Analista cortado | unidade | "Não deu para gerar o resumo agora…" | `repetivel: true` | `textos-da-governanca.test.ts › o corte do limite diz o texto do Analista, repetível, sem código, sem gritar nem culpar, e sem o "pedido menor" do catálogo` (o `toEqual` com `repetivel: true` e o texto); `Analista.test.tsx › o corte do limite: diz o texto do Analista, sem o código, e "Tentar de novo" manda pedido novo, com a chave diferente da primeira` (na tela) |
| as quatro mensagens | unidade | sem código, sem gritar nem culpar | `/[A-Z]{3,}_/` | cada área prova a sua, sem importar de outra área: ferramenta e conversa (as duas são a mensagem do catálogo) em `Ferramenta.test.tsx` e `Conversa.test.tsx`, os mesmos casos da linha de cima (`not.toMatch(/[A-Z]{3,}_/)` e `not.toContain('!')`); Tutor em `tutor.test.ts` (`not.toMatch(/[A-Z]{3,}_/)`); Analista em `textos-da-governanca.test.ts` (`/[A-Z]{3,}_/` e `!`) |
| "Tentar de novo" depois do corte | unidade de tela | pedido novo | a chave difere da primeira | `Analista.test.tsx › o corte do limite: diz o texto do Analista…` (a segunda `chaveEnvio` difere da primeira); `tutor.test.ts › a pergunta cortada no limite da execução…` (`retry` depois de `falhou` com `execucaoId` sorteia a chave nova); `Ferramenta.test.tsx › o corte do limite da execução…` (gerar de novo sai com chave diferente). Na ferramenta e na conversa não há botão (divergência 3); `Analista.test.tsx › o limite de pedidos por minuto pede para esperar…` prova que só o corte e a falha que passa sozinha repetem |
| conversa e Tutor, erro servido pela rota | e2e | a mensagem no lugar da falha | | `e2e/professor-conversa.spec.ts › os quatro estados da conversa; a resposta com chip de página e fontes; a falha vira aviso com "Tentar de novo", nunca código; a função suspensa vira aviso que explica` (o trecho "A execução cortada no limite (agentes, 11.0)": a mensagem do catálogo no `log`, o aviso da fila e o botão ausentes, e o pedido novo que sai); `e2e/aluno-tutor.spec.ts › a função suspensa pela escola vira aviso que explica; a falha do modelo deixa a pergunta na conversa com "Tentar de novo"` (o trecho "A execução cortada no limite": a mesma frase e o botão, sem `LIMITE_DA_EXECUCAO` nem "pedido menor", e "Tentar de novo" manda o terceiro pedido) |
| não se aplicam | — | 1366 e 360 além do e2e; estados; recomeço; concorrência; log | | |

## Como testar

- Tutor: `apps/web/src/areas/aluno/tutor.test.ts › a falha do modelo deixa a pergunta com "Tente de novo"…; nenhuma mostra código` (o corte entra no laço) e `› a pergunta cortada no limite da execução mostra a mensagem de quando o Tutor não responde…`.
- Analista: `Analista.test.tsx › o corte do limite: diz o texto do Analista, sem o código, e "Tentar de novo" manda pedido novo…` e `textos-da-governanca.test.ts › o corte do limite diz o texto do Analista, repetível…`, com a execução `falhou` no código novo.
- Ferramenta e conversa: `Ferramenta.test.tsx › o corte do limite da execução: a mensagem do catálogo, sem o código nem "Tentar de novo"…` e `Conversa.test.tsx › o pedido cortado no limite da execução: a mensagem do catálogo dentro da conversa…`.
- Comando: `npx vitest run --project unidade apps/web/src/areas/aluno/tutor.test.ts`.
- Telas: `aluno`, o Tutor com a pergunta cortada; `professora`, a ferramenta e a conversa com a execução cortada; `coordenacao`, o
  Analista com o resumo cortado.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano:

1. Mutação de cada cláusula: a seção "Mutações" (13 blocos e 1 motivo; o contexto cobre `{falha !== undefined &&`). Cada ramo novo tem o seu: o `if` do Tutor (3 blocos: sair, o texto, o tipo), o `if` e o texto do Analista (4), o ternário `falha.texto === ''`, o botão (a condição `falha.repetivel` e o `onClick`), o texto da falha e o atributo.
2. O texto novo já aparece na tela? `grep -rln` em `e2e/` das frases do corte: só `professor-conversa.spec.ts` (a que acrescentei) cita a da ferramenta e da conversa, e nenhum spec cita a do Analista; `e2e/analista.spec.ts` não conta alertas da falha do resumo. Os dois specs que alterei rodam isolados e repetidos 3 vezes com 2 trabalhadores.
3. "O que distingue" está nos testes: a ferramenta e a conversa trazem o `IA_INDISPONIVEL` (aviso da fila) ao lado do corte; o Tutor, o `not.toEqual` da mensagem do catálogo; o Analista, o `IA_INDISPONIVEL`, o `LIMITE_EXCEDIDO` e o corte.
4. Nenhuma checagem anterior responde antes: a rede falsa devolve a execução `falhou` com o código pelo `GET /v1/execucoes/:id`, que é o caminho de produção (o `schema` estrito da execução aceita `LIMITE_DA_EXECUCAO` desde a 8.0).
5. Asserção de ausência: a ferramenta e a conversa só olham o "Tentar de novo" depois de a mensagem do corte estar na tela (a positiva vem antes); no Analista, o `LIMITE_EXCEDIDO` espera o `alert`; nenhum `expect` dentro de `if` (o do Tutor saiu do `if`).
6. Não há guarda nova.
7. Comentários: o docblock de `PASSAGEIROS` já diz que a tela não oferece "Tentar de novo" no corte; o de `falhaDaPergunta` e o de `falhaDoResumo` dizem o que o código faz agora. `grep -rn "pedido menor" apps/web/src packages/shared/src` acha só a mensagem do catálogo, os comentários que explicam por que o Tutor e o Analista não a usam e os testes.
8. As divergências estão na `techspec.md` (11.0) e no `cenarios.md` §5, com a palavra do código (`TEXTO_DO_LIMITE_DO_RESUMO`, `data-falha-do-resumo`, `falhaDaPergunta`); o `prd.md` RF6 não diz o contrário.
9. Peça que já existe: `aparenciaDaFalha`, `QueueAlert`, `FalhaDoPedido` e `retry` ficam como estão; só o Tutor e o Analista ganham um ramo.
10. Concorrência: nada novo no servidor; o pedido novo sai pelo `comecarEnvio`/`retry`, que já têm o teste do clique duplo (`ciclo-de-execucao.test.ts`).
11. Isolamento: a tarefa não toca repository. Cada linha da tabela tem o caso na coluna "Caso".
12. `conformidade-reviewer` (regra 70, item 4b; o Tutor não deixa o aluno sem saber o que fazer) e `frontend-reviewer` (os quatro estados, 360 px, o botão do Analista de 44 px pelo `Button`): o botão é o `Button` de sempre, e a mensagem do Tutor não tem nem código nem culpa.
13. Nenhum número da spec depende de medida desta tarefa; a medida de tempo é a dos e2e alterados (36 s e 17 s contra os 45 s da metade do prazo de 90 s).

## Fora do escopo desta tarefa

O que o servidor grava e devolve (9.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| `Analista.tsx` muda (fora dos "Arquivos previstos"): o resumo repetível com texto vira o texto e "Tentar de novo" (`data-falha-do-resumo`), e o `QueueAlert` fica para o repetível sem texto | a subtarefa 11.2 manda `falhaDoResumo` devolver o texto do Analista, repetível, e a tela só desenhava `repetivel` pelo `QueueAlert`, que não recebe texto (regra 80, item 4: o aviso genérico não diz "gerar o resumo") | `techspec.md` §5, "Ao implementar a 11.0" (a); `cenarios.md` §5 (a linha "Corte, "Tentar de novo"") |
| Na ferramenta e na conversa o corte **não** tem "Tentar de novo": a mensagem do catálogo em `role="alert"`, e "pedido novo" é gerar ou enviar de novo, de chave nova. O botão com chave nova é o do Tutor e o do Analista | o `PASSAGEIROS` não contém `LIMITE_DA_EXECUCAO` (8.0 (h): repetir o mesmo pedido dá o mesmo corte), e a mensagem do catálogo manda fazer um pedido menor; a linha "Tentar de novo depois do corte" da tabela vale onde há botão | `techspec.md` §5, "Ao implementar a 11.0" (b) e "Ao implementar a 8.0" (h); `cenarios.md` §5 (a linha "Corte, "Tentar de novo"") |
| No Tutor, `falhaDaPergunta` trata o corte antes de `aparenciaDaFalha`, como `tentar`, e `pausaDoErro` não o conhece | `aparenciaDaFalha(LIMITE_DA_EXECUCAO)` é `explicada` (a ferramenta e a conversa precisam disso), e o Tutor precisa de `tentar`; mudar `aparenciaDaFalha` quebraria a ferramenta | `techspec.md` §5, "Ao implementar a 11.0" (c); `cenarios.md` §5 (a linha "Mensagens") |
| Os e2e entram em `e2e/professor-conversa.spec.ts` e `e2e/aluno-tutor.spec.ts` (fora dos "Arquivos previstos"), dentro de dois casos que já eram `test.slow()`, e não em casos novos | caso novo com a entrada passa dos 15 s que o portão mede (13,5 a 17 s, medidos); a tabela de testes pede o e2e ("erro servido pela rota") | `techspec.md` §5, "Ao implementar a 11.0" (d); `cenarios.md` §5 (a linha "Corte, pela rota") |

## Mutações

--faltando: 0 linhas (13 blocos, 1 motivos)

Cada bloco é uma cláusula nova ou movida do diff, com o caso que fica vermelho sem ela.

```mutacao
arquivo: apps/web/src/areas/aluno/tutor.ts
teste: apps/web/src/areas/aluno/tutor.test.ts › a falha do modelo deixa a pergunta com "Tente de novo"; pergunta demais em pouco tempo pede para esperar; nenhuma mostra código
-  if (erro === ErrorCode.LIMITE_DA_EXECUCAO) return { tipo: 'tentar', texto: TEXTO_DA_FALHA_DO_TUTOR }
```

```mutacao
arquivo: apps/web/src/areas/aluno/tutor.ts
teste: apps/web/src/areas/aluno/tutor.test.ts › a falha do modelo deixa a pergunta com "Tente de novo"; pergunta demais em pouco tempo pede para esperar; nenhuma mostra código
-  if (erro === ErrorCode.LIMITE_DA_EXECUCAO) return { tipo: 'tentar', texto: TEXTO_DA_FALHA_DO_TUTOR }
+  if (erro === ErrorCode.LIMITE_DA_EXECUCAO) return { tipo: 'tentar', texto: MENSAGENS_DE_ERRO[erro] }
```

```mutacao
arquivo: apps/web/src/areas/aluno/tutor.ts
teste: apps/web/src/areas/aluno/tutor.test.ts › a pergunta cortada no limite da execução mostra a mensagem de quando o Tutor não responde, sem "pedido menor" nem código, e "Tentar de novo" sai com chave nova
-  if (erro === ErrorCode.LIMITE_DA_EXECUCAO) return { tipo: 'tentar', texto: TEXTO_DA_FALHA_DO_TUTOR }
+  if (erro === ErrorCode.LIMITE_DA_EXECUCAO) return { tipo: 'explicada', texto: TEXTO_DA_FALHA_DO_TUTOR }
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › o corte do limite diz o texto do Analista, repetível, sem código, sem gritar nem culpar, e sem o "pedido menor" do catálogo
-  if (erro === ErrorCode.LIMITE_DA_EXECUCAO) return { repetivel: true, texto: TEXTO_DO_LIMITE_DO_RESUMO }
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › o corte do limite diz o texto do Analista, repetível, sem código, sem gritar nem culpar, e sem o "pedido menor" do catálogo
-  if (erro === ErrorCode.LIMITE_DA_EXECUCAO) return { repetivel: true, texto: TEXTO_DO_LIMITE_DO_RESUMO }
+  if (erro === ErrorCode.LIMITE_DA_EXECUCAO) return { repetivel: false, texto: TEXTO_DO_LIMITE_DO_RESUMO }
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › o corte do limite diz o texto do Analista, repetível, sem código, sem gritar nem culpar, e sem o "pedido menor" do catálogo
-  if (erro === ErrorCode.LIMITE_DA_EXECUCAO) return { repetivel: true, texto: TEXTO_DO_LIMITE_DO_RESUMO }
+  if (erro === ErrorCode.LIMITE_DA_EXECUCAO) return { repetivel: true, texto: '' }
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › o corte do limite diz o texto do Analista, repetível, sem código, sem gritar nem culpar, e sem o "pedido menor" do catálogo
-export const TEXTO_DO_LIMITE_DO_RESUMO = 'Não deu para gerar o resumo agora. Tente de novo em instantes.'
+export const TEXTO_DO_LIMITE_DO_RESUMO = 'Não deu para terminar este pedido. Tente de novo, com um pedido menor.'
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Analista.tsx
teste: apps/web/src/areas/coordenacao/governanca/Analista.test.tsx › o corte do limite: diz o texto do Analista, sem o código, e "Tentar de novo" manda pedido novo, com a chave diferente da primeira
           {falha !== undefined &&
-            (falha.repetivel && falha.texto === '' ? (
+            (falha.repetivel ? (
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Analista.tsx
teste: apps/web/src/areas/coordenacao/governanca/Analista.test.tsx › o limite de pedidos por minuto pede para esperar, com o texto dele e sem "Tentar de novo": só o corte e a falha que passa sozinha repetem
falha: queryByRole('button', { name: 'Tentar de novo' })).toBeNull()
-                {falha.repetivel && <Button variante="secundario" onClick={repetir}>Tentar de novo</Button>}
+                {true && <Button variante="secundario" onClick={repetir}>Tentar de novo</Button>}
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Analista.tsx
teste: apps/web/src/areas/coordenacao/governanca/Analista.test.tsx › o corte do limite: diz o texto do Analista, sem o código, e "Tentar de novo" manda pedido novo, com a chave diferente da primeira
-                {falha.repetivel && <Button variante="secundario" onClick={repetir}>Tentar de novo</Button>}
+                {falha.repetivel && <Button variante="secundario" onClick={() => undefined}>Tentar de novo</Button>}
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Analista.tsx
teste: apps/web/src/areas/coordenacao/governanca/Analista.test.tsx › o corte do limite: diz o texto do Analista, sem o código, e "Tentar de novo" manda pedido novo, com a chave diferente da primeira
-                <p role="alert" className="rounded-controle border border-pendente bg-pendente-cx p-3 break-words text-pendente">{falha.texto}</p>
+                <p role="alert" className="rounded-controle border border-pendente bg-pendente-cx p-3 break-words text-pendente">{''}</p>
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Analista.tsx
teste: apps/web/src/areas/coordenacao/governanca/Analista.test.tsx › a falha que não é o corte continua sem o texto do corte: a que passa sozinha usa o aviso da fila, com o botão
-              <QueueAlert situacao="falha" aoTentarDeNovo={repetir} />
+              <QueueAlert situacao="falha" />
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/Analista.tsx
teste: apps/web/src/areas/coordenacao/governanca/Analista.test.tsx › o corte do limite: diz o texto do Analista, sem o código, e "Tentar de novo" manda pedido novo, com a chave diferente da primeira
falha: querySelector('[data-falha-do-resumo]')).not.toBeNull()
-              <div data-falha-do-resumo="" className="flex min-w-0 flex-col items-start gap-2">
+              <div className="flex min-w-0 flex-col items-start gap-2">
```

Os termos e linhas que ficam **sem bloco**, com o motivo:

- `{falha !== undefined &&`: entra como contexto do primeiro bloco do `Analista.tsx`, que é a linha de baixo dele. Ele só estreita o tipo de `falha` para ler `repetivel` e `texto`; sem ele o TypeScript recusa o arquivo, e a mutação que o troca derruba a renderização por exceção, que a regra recusa como vermelho.
- `falha.repetivel`: o termo de `falha.repetivel && falha.texto === ''`. `falhaDoResumo` só devolve `texto` vazio com `repetivel: true` (a falha que passa sozinha), então tirar o termo não muda o resultado; o termo `falha.texto === ''` é o que decide e tem bloco.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian (1ª) | O comentário de `PASSAGEIROS` em `packages/shared/src/tutor/passageiros.ts:7-9` diz que a tela não deve oferecer "Tentar de novo" no `LIMITE_DA_EXECUCAO`, e o Tutor oferece | `TODO.md`, para a próxima tarefa que tocar `passageiros.ts` (a 9.0 mexe no servidor do limite): é arquivo de `packages/shared`, que a tarefa não toca (o critério de aplicar é arquivo que ela já toca); o comentário continua certo para a ferramenta e a conversa |
| infra-guardian (1ª) | O retry do Tutor depois do corte cria execução nova (até R$ 0,22) sem contar no freio diário; o runbook deve dizer que os cortes podem se multiplicar | RF7 da 9.0 (contador `ia.execucao.no_limite`) e `docs/runbook.md`, que a tarefa não toca |
| infra-guardian (1ª) | O retry do Analista abre execução de até R$ 40,04 por clique; confirmar que o corte não se repete sempre igual com a mesma entrada | 9.0 ou RF7: é comportamento do servidor, fora desta tarefa ("Fora do escopo": o que o servidor grava e devolve) |
| privacy-guardian (1ª) | Cada "Tentar de novo" grava a pergunta do aluno de novo e a manda outra vez ao provedor; decidir na retro se a que falhou deve ser gravada uma vez só, e conferir no arquivo do titular | Retro da funcionalidade e a 9.0: é o que o servidor grava, fora desta tarefa, e já era assim antes dela |
| revisor-geral (1ª) | `Analista.tsx:100` escolhe entre `QueueAlert` e o texto próprio por `texto === ''`; um campo explícito em `falhaDoResumo` deixaria a regra legível | Recusada: muda o contrato de `falhaDoResumo` e o que o teste de `textos-da-governanca.test.ts` fixa (`toEqual`), e a divergência 1 da tarefa já registra a escolha |
| revisor-geral (1ª) | `techspec.md` tem o parágrafo "Ao implementar a 5.0" duplicado (linhas 113 e 114), em duas versões que se contradizem | `TODO.md`, para o Arquiteto fechar a spec: já existia antes desta tarefa, e qual versão vale é decisão de quem escreve a spec |
| frontend-reviewer (1ª) | No Analista, o botão some com a falha; checar no e2e que o foco não se perde ao clicar em "Tentar de novo" | `TODO.md` e a validação da funcionalidade: pede decidir para onde vai o foco, e isso é comportamento de tela novo, não ajuste de teste |
| conformidade-reviewer (1ª) | As fotos não mostram o estado de corte (a vitrine não o provoca); a mensagem só foi conferida por teste | Registrado para a validação, que fotografa cada requisito com tela |
| test-engineer (2ª) | O e2e do Tutor prova a chave nova só entre o 2º e o 3º pedido; entre o 1º e o 2º (depois da falha `IA_INDISPONIVEL`) fica sem prova | Próxima tarefa que tocar `e2e/aluno-tutor.spec.ts`: o comportamento é o mesmo e não é desta tarefa; recomendação de revisor que aprovou, depois da ordem já feita |
| test-engineer (2ª), revisor-geral (2ª) | O foco do "Tentar de novo" do Analista e o comentário de `PASSAGEIROS` | Já estão no `TODO.md` (linhas da 11.0); nada a fazer |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 18:57:48 | 2026-12-17 18:58:09 | `tenancy-guardian` | 1 | APROVADO | a08a1023e44417724 |
| 2026-12-17 18:57:40 | 2026-12-17 18:58:09 | `conformidade-reviewer` | 1 | APROVADO | aca21a5a7e3a8bbb8 |
| 2026-12-17 18:57:45 | 2026-12-17 18:58:12 | `frontend-reviewer` | 1 | APROVADO | adc8ceb5c81af2577 |
| 2026-12-17 18:57:51 | 2026-12-17 18:58:16 | `privacy-guardian` | 1 | APROVADO | a7309e1faa64b031d |
| 2026-12-17 18:58:00 | 2026-12-17 18:58:39 | `revisor-geral` | 1 | APROVADO | a88c22e4d3ac87448 |
| 2026-12-17 18:57:54 | 2026-12-17 18:59:02 | `infra-guardian` | 1 | APROVADO | a266ce1bc2fe1833a |
| 2026-12-17 18:57:57 | 2026-12-17 18:59:49 | `test-engineer` | 1 | APROVADO | a27c00b97f677295b |
| 2026-12-17 19:12:17 | 2026-12-17 19:12:37 | `revisor-geral` | 2 | APROVADO | a2a164c1f6d287479 |
| 2026-12-17 19:12:11 | 2026-12-17 19:12:42 | `test-engineer` | 2 | APROVADO | aabc61e8d672b50d0 |
