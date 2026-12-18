# Tarefa 7.0 — Nenhuma tela diz quem suspendeu: os avisos dizem "suspensa nesta escola"

**Funcionalidade:** agentes · **Depende de:** 5.0, 6.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `frontend-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

Com a suspensão vinda da coordenação ou da Turmma, o professor e o aluno leem o mesmo aviso, que diz que a função está suspensa
nesta escola e o que ainda podem fazer, sem atribuir a suspensão a ninguém; uma guarda sobre `apps/web/src` impede que a
atribuição volte. Os docblocks que dizem que só a coordenação suspende passam a dizer a verdade.

## Contexto necessário

- `techspec.md` §9 ("Textos desmentidos" e "Professor"), §5 "Suspensão" item 3
- `prd.md` RF11, RF12, §4 (Aluno e Professor)
- `cenarios.md` §2 (a linha da guarda, RF11; RF12 "com a suspensão vinda da Turmma")
- `.claude/rules/50` (itens 11 e 12), `70` (itens 4 e 4b: a pausa do Tutor continua dizendo o ponto de parada)
- Código, cada ocorrência de hoje: `apps/web/src/areas/aluno/tutor.ts:47` e `:77`; `apps/web/src/areas/professor/assistente/Time.tsx:211`
  e `api/time.ts:8`; `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:242`; `apps/web/src/areas/professor/ferramentas/Ferramentas.tsx:50`,
  `:73`, `:110`; `apps/web/src/areas/professor/atividades/aprovar.ts:195` e `:415`, `corrigir-de-novo.ts:7`, `AtividadesDaTurma.tsx:31`;
  `apps/web/src/areas/professor/comum/avisos.tsx:14` e `:15`; `apps/web/src/areas/professor/artefatos/entregas.ts:79`;
  `packages/shared/src/errors/error-code.ts:65`, `packages/shared/src/atividade/gabarito.ts:19`; `packages/core/src/ia/suspensao.ts`,
  `suspensao.repository.ts`, `README.md`; `docs/interface.md:225`, `:408`
- A guarda que serve de molde: `tools/guardas/discursiva-fora-da-ia.ts` (a exclusão por caminho a partir da raiz, e a falha quando o
  alvo some)

## Subtarefas

- [x] 7.1 — Os textos de tela: o selo vira "Suspensa nesta escola"; os avisos de `avisos.tsx`, `aprovar.ts`, `corrigir-de-novo.ts`,
  `entregas.ts` e a pausa do Tutor do aluno (`avisoDaPausa('suspenso')`) dizem "suspensa nesta escola", sem "coordenação"; o caminho de
  quem fala com quem continua ("chame quem dá a aula", "fale com a coordenação para saber quando volta")
- [x] 7.2 — Os docblocks de `apps/web/src`, `packages/shared`, `packages/core/src/ia/` e o `README.md` da IA; `acoes.ts:960` fica (é a
  ação da coordenação), com a justificativa no documento
- [x] 7.3 — A guarda `tools/guardas/suspensao-sem-autor.test.ts` sobre `apps/web/src`, fora os testes
- [x] 7.4 — Busca pelos textos antigos em `apps/web/src`, `e2e/` e `docs/` (`grep -rn 'Suspensa pela coordenação\|coordenação suspendeu\|coordenação pausou'`),
  com cada ocorrência trocada ou justificada; `docs/interface.md`, as telas que mostram o selo e os avisos
- [x] 7.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/aluno/tutor.ts` | alterado |
| `apps/web/src/areas/aluno/tutor.test.ts` | alterado |
| `apps/web/src/areas/professor/assistente/Time.tsx` | alterado |
| `apps/web/src/areas/professor/assistente/api/time.ts` | alterado |
| `apps/web/src/areas/professor/turmas/TurmaHoje.tsx` | alterado |
| `apps/web/src/areas/professor/ferramentas/Ferramentas.tsx` | alterado |
| `apps/web/src/areas/professor/ferramentas/Ferramentas.test.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/aprovar.ts` | alterado |
| `apps/web/src/areas/professor/atividades/corrigir-de-novo.ts` | alterado |
| `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx` | alterado |
| `apps/web/src/areas/professor/comum/avisos.tsx` | alterado |
| `apps/web/src/areas/professor/artefatos/entregas.ts` | alterado |
| `apps/web/src/areas/professor/artefatos/entregas.test.ts` | alterado |
| `packages/shared/src/errors/error-code.ts` | alterado |
| `packages/shared/src/atividade/gabarito.ts` | alterado |
| `packages/core/src/ia/suspensao.ts` | alterado |
| `packages/core/src/ia/suspensao.repository.ts` | alterado |
| `packages/core/src/ia/README.md` | alterado |
| `tools/guardas/suspensao-sem-autor.ts` | novo |
| `tools/guardas/suspensao-sem-autor.test.ts` | novo |
| `e2e/professor-entregas.spec.ts` | alterado |
| `e2e/aluno-tutor.spec.ts` | alterado |
| `e2e/professor-ferramentas.spec.ts` | alterado |
| `e2e/professor-conversa.spec.ts` | alterado |
| `e2e/professor-aplicacao.spec.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `apps/web/src`, fora testes, contra o regex do `cenarios.md`/70 | guarda | nenhuma tela diz quem suspendeu | repositório real |  `suspensao-sem-autor.test.ts` › o repositório de verdade › nenhum texto de apps/web/src, fora os testes, atribui a suspensão à coordenação |
| as ocorrências de hoje, como fixture no caminho real | guarda | cada uma acusada | acusações = lista do `grep` |  › as ocorrências de hoje, como estavam no caminho real › as onze frases… (uma por linha) e o trecho acusado |
| contorno: "Coordenação suspendeu", maiúscula no começo | guarda | acusado | o regex de hoje não pega |  › os contornos do regex de hoje › `MAIUSCULA é acusada` |
| contorno: quebra de linha ou dois espaços no JSX | guarda | acusado | |  › os contornos › `QUEBRA_NO_JSX`, `ESPACO_DOBRADO`, `NO_MEIO_DE_UM_ELEMENTO`, `FRAGMENTO` |
| contorno: concatenação e template literal | guarda | acusado | |  › os contornos › `CONCATENACAO`, `MODELO`, `PARENTESES_NA_SOMA`, `ARGUMENTO_DE_CHAMADA_SOMADO` |
| contorno: sem acento e com escape unicode | guarda | acusado | |  › os contornos › `SEM_ACENTO`, `ENTIDADE_NO_JSX`, `ENTIDADE_HEXADECIMAL`, `ENTIDADE_NUMERICA`, `DECOMPOSTO` |
| contorno: palavra no meio ("coordenação da escola suspendeu") | guarda | acusado | |  › os contornos › `PALAVRA_NO_MEIO` e › a expressão que não é texto vale uma palavra no meio da frase |
| vizinho legítimo: o texto à própria coordenação | guarda | passa | |  › o vizinho legítimo passa (o texto à própria coordenação) e › o comentário não é texto de tela |
| teste excluído pelo caminho, não pelo nome | guarda | | `teste-da-pausa.ts` comum segue lido |  › o teste fica de fora pelo caminho, e não pelo nome (`teste-da-pausa.tsx` segue lido) |
| `apps/web/src` ausente ou sem `.ts` lido | guarda | reprova: o alvo não existe | |  › o alvo some (sem `apps/web/src`, sem `.ts` lido: reprova, sem lançar) |
| `avisoDaPausa('suspenso')` do aluno | unidade | sem atribuição; "não é com você" | `not.toMatch(/coordena/)` |  `tutor.test.ts` › a pausa da função suspensa diz que o Tutor está suspenso nesta escola… |
| avisos do professor | unidade | "suspensa nesta escola" | um caso por texto |  `avisos.test.ts` › os avisos do professor com a função suspensa dizem "suspensa nesta escola"… (um caso por texto) |
| selo em `Time`, `TurmaHoje`, `Ferramentas` | unidade de tela | "Suspensa nesta escola" | |  `Time.test.tsx` › o selo da função suspensa…; `TurmaHoje.test.tsx` › Hoje: a função do Tutor suspensa na escola; `Ferramentas.test.tsx` › só a Adaptação suspensa… |
| aviso do Painel da coordenação diz quem retoma (`quemRetoma`): a escola a dela, a Turmma a da Turmma, as duas juntas, no singular e no plural | unidade de tela | "Ela recusa pedido novo até ser retomada. Em Agentes, a escola a retoma." e as outras três frases | a da escola, a da Turmma e as duas em funções diferentes ou na mesma | `Painel.test.tsx` › a função de IA suspensa vira um aviso com o caminho até Agentes; › a função suspensa só pela Turmma também vira o aviso; › a da escola e a da Turmma juntas, em funções diferentes ou na mesma, dizem quem retoma cada uma; › com duas funções suspensas, o aviso nomeia as duas |
| Tutor com a suspensão da Turmma | e2e | o aviso igual ao da coordenação | as duas origens, uma de cada vez |  `aluno-fluxo.spec.ts` › o Tutor suspenso pela coordenação e pela Turmma: o aluno lê o mesmo (as duas origens) |
| conversa da professora com a da Turmma | e2e | selo e aviso iguais | |  `professor-conversa.spec.ts` › a função suspensa pela coordenação e pela Turmma: a professora lê o mesmo |
| o texto antigo em `e2e/` e `docs/` | `grep` no documento | trocado ou justificado | o spec que conta o texto roda |  a seção "A busca pelo texto antigo (7.4)" da Autoconferência, abaixo |
| não se aplicam | — | 1366 e 360 (mesmo texto, mesmo lugar); recomeço; concorrência; log | |  o 1366 e o 360 são a mesma tela com o mesmo texto: as duas fotos da vitrine |

## Como testar

- Guarda: copie a estrutura de `tools/guardas/discursiva-fora-da-ia.test.ts` (`describe('a exceção do papel é só a pasta dele')`, o
  vizinho legítimo que passa) e as fixtures em `tools/guardas/__fixtures__/`.
- Textos: `apps/web/src/areas/aluno/tutor.test.ts` (`avisoDaPausa`), `entregas.test.ts` (`avisoDaFuncaoSuspensa`).
- Antes da rodada, rode isolados os e2e que citam os textos trocados (`grep -rln 'suspensa nesta escola' e2e/`), nos dois projetos.
- Comando: `npx vitest run --project unidade tools/guardas/suspensao-sem-autor.test.ts`.
- Telas: `professora`, `/professor/time/assistente` e a Turma de hoje, com uma função suspensa; `aluno`, o Tutor com o Tutor suspenso
  (`apps/web/src/areas/aluno/Tutor.tsx`).

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas antes de codar.

1. **Mutações**: um bloco por texto de tela que a tarefa troca (a pausa do Tutor, os quatro de `avisos.tsx`, os dois de `aprovar.ts`, `corrigir-de-novo.ts`, `entregas.ts`, o selo das três telas e o aviso do Ferramentas), por cada termo de `Time.tsx` e `TurmaHoje.tsx` (`funcao.suspensa &&` e o selo), por cada linha de `quemRetoma` e da frase do Painel (os dois lados de cada ternário, o `> 1`, o `!== null`, o `.length > 0`), e **um por termo da guarda**: cada alternativa do regex `ATRIBUICAO`, cada `{0,n}`, `ões|oes`, `ç|c`, cada pontuação de `PALAVRA`, cada entidade, `arvoreDe`, cada ramo de `textoDaExpressao`, `textoDoJsx`, `atribui` (o `normalize`), `conferir`, `ehJsx`, `arquivosLidos`, `alvosQueSumiram`, `lerFontesDaWeb`, e o `ehTeste` reusado. O `--faltando` não lista mais nada; rodei cada bloco e conferi o vermelho (um script aplica, roda o caso e restaura). **Dois blocos ficam vermelhos por exceção, e não pela asserção:** o que tira `ts.isBinaryExpression(no) &&` de `textoDaExpressao` (sem o estreitamento a guarda lê `no.left` de nó que não é soma e lança `TypeError`) e o que troca `texto === undefined ? null : atribui(texto)` por `atribui(texto as string)` (o `normalize` de `undefined` lança). São estreitamentos de tipo, que o compilador exige; o caso citado nos dois (`DIFERENCA, sozinho` e `MAIUSCULA é acusada`) fica vermelho porque a guarda lança.
2. **O texto novo já aparece na tela?** `grep -rln 'suspensa nesta escola' e2e apps/web/src`: `aluno-fluxo.spec.ts` e `professor-conversa.spec.ts` (novos, com a API de verdade, nas duas origens), `professor-ferramentas.spec.ts`, `aluno-tutor.spec.ts` e `professor-aplicacao.spec.ts` (o texto trocado). O `getByText('Suspensa nesta escola')` casa por trecho, e o aviso do Ferramentas ("Se uma ferramenta estiver suspensa nesta escola") o repetia: os `toHaveCount(0)` e o `.first()` usam `exact: true`. `agentes.spec.ts` e `roteiro-da-demonstracao.spec.ts` citam a Governança ("Suspensa nesta escola desde"), que a coordenação lê e não muda.
3. **O que distingue**: a origem (coordenação e Turmma, uma por vez), a função suspensa e a que não está, e, na guarda, a fixture na forma mais provável (a das onze frases de hoje, `.tsx` no caminho real), o vizinho legítimo ("Fale com a coordenação"), o teste excluído pelo caminho a partir da raiz (`teste-da-pausa.tsx` segue lido) e o alvo que some.
4. **Alguma checagem anterior responde antes?** No e2e do Tutor, a pergunta só chega à recusa depois de o aluno entrar e de a lista do Início abrir o Tutor da atividade; o caso confere `data-pausa-do-tutor="suspenso"` antes de negar a atribuição, e a negação é sobre o elemento da pausa (a página inteira tem "Turmma" na lateral: foi o que a primeira rodada do e2e mostrou).
5. **A asserção olha o resultado?** O texto exato na tela, e a ausência só depois do positivo (o selo da outra função, o `queryByText` depois da leitura do time). A guarda compara o que acusa (linha e trecho), não o texto do arquivo.
6. **Guarda nova**: `suspensao-sem-autor.test.ts`, com fixture de cada contorno (maiúscula, plural, sem acento, soma, template, parênteses, JSX em várias linhas, fragmento, entidade, decomposto, palavra no meio, até três palavras), vizinho legítimo, exclusão por caminho a partir da raiz, e falha quando o alvo some. O limite que ela não cobre (a frase montada por variável ou por `join`, mais de três palavras, comentário) é declarado e tem teste.
7. **Comentários**: os docblocks de `apps/web/src`, `packages/shared`, `packages/core/src/ia/errors.ts` e o README da IA diziam que só a coordenação suspende, e foram corrigidos. `suspensao.ts` e `suspensao.repository.ts` já descrevem as duas origens (a 2.0 e a 6.0 os escreveram): ficam como estão. `acoes.ts:961` fica: é a ação da coordenação ("A coordenação suspendeu uma função…"), o nome é verdade.

   **A busca pelo texto antigo (7.4)**, `grep -rniE "Suspensa pela coordena|coordena[çc][ãa]o (suspendeu|pausou)|suspens[ao]s? (pela|pelas) coordena" apps packages e2e docs`, depois da tarefa:

   - `apps/api/src/entrega/entrega.int.test.ts:446`: a justificativa que a professora digita na rejeição (dado do teste, não texto de tela); fica;
   - `apps/api/test/volta-da-f11.int.test.ts:56`: nome de caso sobre a suspensão que a coordenação faz na Governança; fica;
   - `CartaoDaRubrica.test.tsx:119` e `AtividadesDaTurma.test.tsx:138`: título de caso (outras tarefas citam o título em blocos de mutação); o texto que eles conferem já é o novo; ficam;
   - `Time.test.tsx:160`, `TurmaHoje.test.tsx:370`, `Ferramentas.test.tsx:188`, `e2e/professor-conversa.spec.ts:420,438` e `e2e/aluno-fluxo.spec.ts:217`: são as asserções de que a atribuição **não** aparece, e os nomes dos casos da 7.0;
   - `packages/core/src/auditoria/acoes.ts:961`: a ação da coordenação; fica, por escrito aqui;
   - `docs/aia/*.md` ("a coordenação suspende…"): é o procedimento da coordenação, escrito pela 14.0; fica. O `docs/aia/tutor.md:495` foi corrigido (o texto novo do aluno);
   - `docs/interface.md:2865`: a nota nova da 7.0, que diz as duas origens; os textos antigos de `:225` e `:408` foram trocados;
   - `tools/guardas/suspensao-sem-autor.*`: a guarda e as fixtures, que citam as frases para acusá-las;
   - **Rodada 1 (docblocks):** `grep -rnE "escola suspend|suspens[ãa]o (pela|da) escola|suspens[ao]s? pela escola|Função suspensa pela escola" apps/web/src apps/api/src packages/shared/src packages/core/src/ia` (fora os testes) achou oito comentários que diziam que a escola suspende (`avisos.tsx:18`, `CaixaDoAssistente.tsx:41`, `AtalhosDeFerramenta.tsx:14`, `CartaoDeFerramenta.tsx:42`, `time/funcoes.ts:26`, `llm-gateway.ts:298` e `:351`, `tutor.service.ts:71`) e um nono em `aluno/tutor.ts:201`: todos trocados por "suspensa na escola" ou "pela coordenação ou pela Turmma". O que sobra no `grep` é a coordenação em Agentes (`Agentes.tsx:123`, `governanca.ts:108`: "a escola pode suspender"), que é a ação dela, e `suspensao.ts`, que já diz as duas origens.
   - **Rodada 1 (a pausa do Tutor):** `grep -rn "pausado na sua escola" apps e2e docs` só achava `tutor.ts` e o bloco de mutação; o título passou a "O Tutor está suspenso." e o texto a "Ele está suspenso nesta escola por enquanto…": uma palavra, um "escola".
8. **Divergência**: nenhuma de desenho. O que a Tech Spec e o `cenarios.md` calavam (a guarda mais larga que o regex, o `ehTeste` reusado, o Painel que diz quem retoma, os docblocks e os e2e a mais) está em `techspec.md` §5, "Ao implementar a 7.0", e nas Divergências abaixo.
9. **Peça que já existe**: `ehTeste` (agora exportado de `discursiva-fora-da-ia.ts`), o molde da guarda (`discursiva-fora-da-ia.ts`), `suspenderFuncaoPelaTurmma` e `suspenderFuncaoPorOutraPessoa` (`e2e/support/governanca.ts`), `TEXTO_DA_SUSPENSAO` (`avisos.tsx`), `avisoDaPausa`. Nada novo no `core`.
10. **Corrida**: a tarefa não tem operação concorrente (só texto de tela e uma guarda estática).
11. **Isolamento e coluna "Caso"**: a coluna está preenchida; não há tabela, repository nem rota nova, então não há teste de isolamento.
12. **Guardiões**: `conformidade-reviewer` (regra 70, itens 4 e 4b: a pausa do Tutor continua dizendo o ponto de parada e o que fazer), `frontend-reviewer` (os textos, o selo, o celular a 360 px).
13. **Medida de número da spec**: a tarefa não tem número a medir.

## Fora do escopo desta tarefa

A mensagem do limite (11.0). O selo da Turmma na Governança (5.0), que diz que só a Turmma retoma: a guarda olha só a atribuição à
coordenação. O `falhaDoResumo` (`textos-da-governanca.ts`) fica com a correção `2026-12-17-retomada-da-turmma-sem-aviso`, na linha 2:
a 7.0 não o toca.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| A guarda `ATRIBUICAO` lê o texto por AST (literal, soma, template, parênteses, JSX por elemento, entidades) e é mais larga que o regex do `cenarios.md` (maiúscula, plural, sem acento, até três palavras no meio, "suspensa pela coordenação" com duas) | o regex da spec não pega o contorno de maiúscula, plural, quebra de linha no JSX nem entidade, e a pergunta 6 exige a fixture de cada um | `techspec.md` §5, "Ao implementar a 7.0" (a); `cenarios.md` §2 (RF11, a linha de `ATRIBUICAO`) |
| `ehTeste` passa a ser exportado de `tools/guardas/discursiva-fora-da-ia.ts` (arquivo fora dos "Arquivos previstos") e a guarda o reusa | a exclusão por caminho é a mesma da guarda-molde; copiar criaria duas listas do que é teste | `techspec.md` §5, "Ao implementar a 7.0" (b); `cenarios.md` §2 (RF11, a linha de `ATRIBUICAO`) |
| O aviso do Painel da coordenação diz quem retoma (`quemRetoma` em `Painel.tsx`, e `Painel.test.tsx`), fora dos "Arquivos previstos" | recomendação da 5.0 (`5_task.md`, a tabela de recomendações): o aviso dizia "até ser retomada" sem dizer quem retoma. O `falhaDoResumo` **não** entra: fica com a correção `2026-12-17-retomada-da-turmma-sem-aviso` (Arquiteto) | `techspec.md` §5, "Ao implementar a 7.0" (c); `cenarios.md` §2 (RF11, a linha de `ATRIBUICAO`) |
| Docblocks a mais: `packages/core/src/ia/errors.ts`, `apps/web/src/api/ciclo-de-execucao.ts`, `CaixaDoAssistente.tsx`, `ferramentas.ts`, `api/time.ts`, `docs/aia/tutor.md`; e `suspensao.ts` e `suspensao.repository.ts` ficam sem mudança | o `grep` de "só a coordenação suspende" achou esses; os dois do `core` já diziam as duas origens | `techspec.md` §5, "Ao implementar a 7.0" (d); `cenarios.md` §2 (RF11, a linha de `ATRIBUICAO`) |
| O e2e do Tutor suspenso entra em `e2e/aluno-fluxo.spec.ts` (fora dos "Arquivos previstos"), e o da professora em `professor-conversa.spec.ts`, os dois com a API de verdade e as duas origens; `professor-entregas.spec.ts` não muda (já nega `coordena\|turmma`) | o `aluno-tutor.spec.ts` usa rede falsa e não tem a suspensão da Turmma | `techspec.md` §5, "Ao implementar a 7.0" (e); `cenarios.md` §2 (RF11, a linha de `ATRIBUICAO`) |
| O aviso do cartão de ferramentas (`Ferramentas.tsx`, quando a leitura do time falha) deixa de falar em "a coordenação" e passa a "Se uma ferramenta estiver suspensa nesta escola" | era a ocorrência de `:110` da lista de hoje; a pergunta do `cenarios.md` é "nenhum texto atribui" | `techspec.md` §5, "Ao implementar a 7.0" (a); `cenarios.md` §2 (RF11, a linha de `ATRIBUICAO`) |

## Mutações

--faltando: 0 linhas (92 blocos, 0 motivos)

Cada bloco foi aplicado, com o teste citado rodando e ficando vermelho (script que aplica, roda o caso e restaura); a exceção são os dois blocos de estreitamento de tipo de `suspensao-sem-autor.ts` (`ts.isBinaryExpression(no) &&` e `texto === undefined ? null :`), que ficam vermelhos porque o caso lança `TypeError`, e não pela asserção: sem o termo, a guarda lança `TypeError` em todo nó, e o caso fica vermelho por essa exceção. Onde a linha tinha uma condição composta, cada termo tem o seu bloco; as alternativas do regex da guarda têm um caso cada.

```mutacao
arquivo: apps/web/src/areas/aluno/tutor.ts
teste: apps/web/src/areas/aluno/tutor.test.ts › a pausa da função suspensa diz que o Tutor está suspenso nesta escola
-  return { pausa, titulo: 'O Tutor está suspenso.', texto: 'Ele está suspenso nesta escola por enquanto. Não é um erro, e não é com você. Se precisar de ajuda na atividade, chame quem dá a aula.' }
+  return { pausa, titulo: 'O Tutor está suspenso.', texto: 'A coordenação pausou o Tutor por enquanto. Não é um erro, e não é com você. Se precisar de ajuda na atividade, chame quem dá a aula.' }
```

```mutacao
arquivo: apps/web/src/areas/aluno/tutor.ts
teste: apps/web/src/areas/aluno/tutor.test.ts › a pausa da função suspensa diz que o Tutor está suspenso nesta escola
-  return { pausa, titulo: 'O Tutor está suspenso.', texto: 'Ele está suspenso nesta escola por enquanto. Não é um erro, e não é com você. Se precisar de ajuda na atividade, chame quem dá a aula.' }
+  return { pausa, titulo: 'O Tutor está pausado na sua escola.', texto: 'Ele está suspenso nesta escola por enquanto. Não é um erro, e não é com você. Se precisar de ajuda na atividade, chame quem dá a aula.' }
```

```mutacao
arquivo: apps/web/src/areas/professor/comum/avisos.tsx
teste: apps/web/src/areas/professor/comum/avisos.test.ts › a conversa e as ferramentas
-  conversa_e_ferramentas: 'A função "Conversa e ferramentas" está suspensa nesta escola. Enquanto isso o Assistente não responde a pedidos novos; o que você já gerou continua em Criados. Fale com a coordenação para saber quando volta.',
+  conversa_e_ferramentas: 'A coordenação suspendeu a conversa e as ferramentas do Assistente nesta escola. Enquanto isso ele não responde a pedidos novos; o que você já gerou continua em Criados. Fale com a coordenação para saber quando volta.',
```

```mutacao
arquivo: apps/web/src/areas/professor/comum/avisos.tsx
teste: apps/web/src/areas/professor/comum/avisos.test.ts › o caminho de quem fala com quem continua
-  conversa_e_ferramentas: 'A função "Conversa e ferramentas" está suspensa nesta escola. Enquanto isso o Assistente não responde a pedidos novos; o que você já gerou continua em Criados. Fale com a coordenação para saber quando volta.',
+  conversa_e_ferramentas: 'A função "Conversa e ferramentas" está suspensa nesta escola. Enquanto isso o Assistente não responde a pedidos novos; o que você já gerou continua em Criados.',
```

```mutacao
arquivo: apps/web/src/areas/professor/comum/avisos.tsx
teste: apps/web/src/areas/professor/comum/avisos.test.ts › a adaptação
-  adaptacao: 'A função "Adaptação" está suspensa nesta escola. Enquanto isso o Assistente não prepara versão adaptada nova; as que você já aprovou continuam valendo. Fale com a coordenação para saber quando volta.',
+  adaptacao: 'A coordenação suspendeu a Adaptação nesta escola. Enquanto isso o Assistente não prepara versão adaptada nova; as que você já aprovou continuam valendo. Fale com a coordenação para saber quando volta.',
```

```mutacao
arquivo: apps/web/src/areas/professor/comum/avisos.tsx
teste: apps/web/src/areas/professor/comum/avisos.test.ts › o caminho de quem fala com quem continua
-  adaptacao: 'A função "Adaptação" está suspensa nesta escola. Enquanto isso o Assistente não prepara versão adaptada nova; as que você já aprovou continuam valendo. Fale com a coordenação para saber quando volta.',
+  adaptacao: 'A função "Adaptação" está suspensa nesta escola. Enquanto isso o Assistente não prepara versão adaptada nova; as que você já aprovou continuam valendo.',
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/comum/avisos.test.ts › o lote de correção pendente
-export const AVISO_DO_LOTE_SUSPENSO = 'A função "Correção de objetiva" está suspensa nesta escola. Esta correção fica esperando e pode ser aprovada quando a função voltar; por ora, só pode ser rejeitada. Fale com a coordenação para saber quando ela volta.'
+export const AVISO_DO_LOTE_SUSPENSO = 'A coordenação suspendeu a função "Correção de objetiva" nesta escola. Esta correção fica esperando e pode ser aprovada quando a função voltar; por ora, só pode ser rejeitada. Fale com a coordenação para saber quando ela volta.'
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/comum/avisos.test.ts › a atividade que encerrou sem correção
-  correcao_suspensa: 'A atividade encerrou sem corrigir: a função "Correção de objetiva" está suspensa nesta escola. Quando a função voltar, peça a correção de novo.',
+  correcao_suspensa: 'A atividade encerrou sem corrigir: a coordenação suspendeu a correção de objetiva nesta escola. Quando a função voltar, peça a correção de novo.',
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/corrigir-de-novo.ts
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › a função segue suspensa: o lote continua no gabarito de antes
-const TEXTO_CONTINUA_NO_GABARITO_DE_ANTES = 'A correção continua no gabarito de antes: a função "Correção de objetiva" está suspensa nesta escola. Quando a função voltar, peça a correção de novo.'
+const TEXTO_CONTINUA_NO_GABARITO_DE_ANTES = 'A correção continua no gabarito de antes: a coordenação suspendeu a correção de objetiva nesta escola. Quando a função voltar, peça a correção de novo.'
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › D60: a entrega pendente de função suspensa
-  return `A função "${FUNCOES[entrega.funcao].nome}" está suspensa nesta escola: o Assistente não prepara outra enquanto isso. ${decisao}`
+  return `A coordenação suspendeu a função "${FUNCOES[entrega.funcao].nome}" nesta escola: o Assistente não prepara outra enquanto isso. ${decisao}`
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › o selo da função suspensa na lista das funções
-                      {funcao.suspensa && <StatusBadge familia="info">Suspensa nesta escola</StatusBadge>}
+                      {funcao.suspensa && <StatusBadge familia="info">Suspensa pela coordenação</StatusBadge>}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › o selo da função suspensa na lista das funções
falha: queryByText('Suspensa nesta escola')).toBeNull()
-                      {funcao.suspensa && <StatusBadge familia="info">Suspensa nesta escola</StatusBadge>}
+                      {<StatusBadge familia="info">Suspensa nesta escola</StatusBadge>}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › o selo da função suspensa na lista das funções
-                      {funcao.suspensa && <StatusBadge familia="info">Suspensa nesta escola</StatusBadge>}
+                      {funcao.suspensa}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › sem dizer quem suspendeu, só na função suspensa
-                  {funcao.suspensa && <StatusBadge familia="info">Suspensa nesta escola</StatusBadge>}
+                  {funcao.suspensa && <StatusBadge familia="info">Suspensa pela coordenação</StatusBadge>}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › sem dizer quem suspendeu, só na função suspensa
falha: queryByText('Suspensa nesta escola')).toBeNull()
-                  {funcao.suspensa && <StatusBadge familia="info">Suspensa nesta escola</StatusBadge>}
+                  {<StatusBadge familia="info">Suspensa nesta escola</StatusBadge>}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › sem dizer quem suspendeu, só na função suspensa
-                  {funcao.suspensa && <StatusBadge familia="info">Suspensa nesta escola</StatusBadge>}
+                  {funcao.suspensa}
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/Ferramentas.tsx
teste: apps/web/src/areas/professor/ferramentas/Ferramentas.test.tsx › só a Adaptação suspensa
-                          <StatusBadge familia="info">Suspensa nesta escola</StatusBadge>
+                          <StatusBadge familia="info">Suspensa pela coordenação</StatusBadge>
```

```mutacao
arquivo: apps/web/src/areas/professor/ferramentas/Ferramentas.tsx
teste: apps/web/src/areas/professor/ferramentas/Ferramentas.test.tsx › a leitura do time falha: os cartões ficam
-            Os cartões continuam abertos. Se uma ferramenta estiver suspensa nesta escola, o Assistente avisa na hora de gerar.
+            Os cartões continuam abertos. Se a coordenação tiver suspendido uma ferramenta, o Assistente avisa na hora de gerar.
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/painel/Painel.tsx
teste: apps/web/src/areas/coordenacao/painel/Painel.test.tsx › a função suspensa só pela Turmma também vira o aviso
-  if (daEscola && daTurmma) return 'Em Agentes, a escola retoma a que é dela; a da Turmma, quem retoma é a Turmma.'
+  if (daTurmma) return 'Em Agentes, a escola retoma a que é dela; a da Turmma, quem retoma é a Turmma.'
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/painel/Painel.tsx
teste: apps/web/src/areas/coordenacao/painel/Painel.test.tsx › a função de IA suspensa vira um aviso com o caminho até Agentes
-  if (daEscola && daTurmma) return 'Em Agentes, a escola retoma a que é dela; a da Turmma, quem retoma é a Turmma.'
+  if (daEscola) return 'Em Agentes, a escola retoma a que é dela; a da Turmma, quem retoma é a Turmma.'
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/painel/Painel.tsx
teste: apps/web/src/areas/coordenacao/painel/Painel.test.tsx › a da escola e a da Turmma juntas
-  if (daTurmma) return plural ? 'Quem as retoma é a Turmma.' : 'Quem a retoma é a Turmma.'
+  if (daTurmma) return 'Quem a retoma é a Turmma.'
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/painel/Painel.tsx
teste: apps/web/src/areas/coordenacao/painel/Painel.test.tsx › a função suspensa só pela Turmma também vira o aviso
-  if (daTurmma) return plural ? 'Quem as retoma é a Turmma.' : 'Quem a retoma é a Turmma.'
+  if (daTurmma) return plural ? 'Quem a retoma é a Turmma.' : 'Quem as retoma é a Turmma.'
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/painel/Painel.tsx
teste: apps/web/src/areas/coordenacao/painel/Painel.test.tsx › com duas funções suspensas, o aviso nomeia as duas
-  return plural ? 'Em Agentes, a escola retoma cada uma.' : 'Em Agentes, a escola a retoma.'
+  return 'Em Agentes, a escola a retoma.'
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/painel/Painel.tsx
teste: apps/web/src/areas/coordenacao/painel/Painel.test.tsx › a função de IA suspensa vira um aviso com o caminho até Agentes
-  return plural ? 'Em Agentes, a escola retoma cada uma.' : 'Em Agentes, a escola a retoma.'
+  return plural ? 'Em Agentes, a escola a retoma.' : 'Em Agentes, a escola retoma cada uma.'
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/painel/Painel.tsx
teste: apps/web/src/areas/coordenacao/painel/Painel.test.tsx › a função de IA suspensa vira um aviso com o caminho até Agentes
-  const plural = suspensas.length > 1
+  const plural = suspensas.length > 0
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/painel/Painel.tsx
teste: apps/web/src/areas/coordenacao/painel/Painel.test.tsx › a função suspensa só pela Turmma também vira o aviso
-  const daEscola = suspensas.some((funcao) => funcao.suspensao !== null)
+  const daEscola = suspensas.some((funcao) => funcao.suspensao === null)
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/painel/Painel.tsx
teste: apps/web/src/areas/coordenacao/painel/Painel.test.tsx › a função de IA suspensa vira um aviso com o caminho até Agentes
-  const daTurmma = suspensas.some((funcao) => funcao.suspensaoPelaTurmma.length > 0)
+  const daTurmma = suspensas.some((funcao) => funcao.suspensaoPelaTurmma.length >= 0)
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/painel/Painel.tsx
teste: apps/web/src/areas/coordenacao/painel/Painel.test.tsx › a função de IA suspensa vira um aviso com o caminho até Agentes
-  const frase = `${plural ? 'Elas recusam pedido novo até serem retomadas.' : 'Ela recusa pedido novo até ser retomada.'} ${quemRetoma(daEscola, daTurmma, plural)}`
+  const frase = `${plural ? 'Ela recusa pedido novo até ser retomada.' : 'Elas recusam pedido novo até serem retomadas.'} ${quemRetoma(daEscola, daTurmma, plural)}`
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › a coordenação como sujeito, com "suspend"
-export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
+export const ATRIBUICAO = new RegExp(`(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › "suspens" e "pela coordenação"
-export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
+export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}`, 'iu')
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › três palavras entre a coordenação e o verbo
-export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
+export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,2}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › duas palavras entre "suspensa" e "pela coordenação"
-export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
+export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,1}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › "suspens" e "pela coordenação"
-export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
+export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › "suspend" e "pela coordenação"
-export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
+export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › "paus" e "pela coordenação"
-export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
+export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › "pelas" e o plural
-export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
+export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pela\\s+${COORDENACAO}`, 'iu')
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › a maiúscula
-export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')
+export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'u')
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › a coordenação como sujeito, com "paus"
-const PAUSA_OU_SUSPENSAO = '(?:suspend|paus)\\w*'
+const PAUSA_OU_SUSPENSAO = '(?:suspend)\\w*'
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › a coordenação como sujeito, com "suspend"
-const PAUSA_OU_SUSPENSAO = '(?:suspend|paus)\\w*'
+const PAUSA_OU_SUSPENSAO = '(?:paus)\\w*'
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › o "c" sem cedilha
-const COORDENACAO = 'coordena(?:ç|c)(?:ão|ao|ões|oes)'
+const COORDENACAO = 'coordena(?:ç)(?:ão|ao|ões|oes)'
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › "ao" sem til
-const COORDENACAO = 'coordena(?:ç|c)(?:ão|ao|ões|oes)'
+const COORDENACAO = 'coordena(?:ç|c)(?:ão|ões|oes)'
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › "ões"
-const COORDENACAO = 'coordena(?:ç|c)(?:ão|ao|ões|oes)'
+const COORDENACAO = 'coordena(?:ç|c)(?:ão|ao|oes)'
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › "oes" sem til e sem acento
-const COORDENACAO = 'coordena(?:ç|c)(?:ão|ao|ões|oes)'
+const COORDENACAO = 'coordena(?:ç|c)(?:ão|ao|ões)'
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › o ponto no meio, entre a coordenação e o verbo
-const PALAVRA = '[^\\s.!?;:]+'
+const PALAVRA = '[^\\s!?;:]+'
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › o ponto de exclamação no meio
-const PALAVRA = '[^\\s.!?;:]+'
+const PALAVRA = '[^\\s.?;:]+'
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › o ponto de interrogação no meio
-const PALAVRA = '[^\\s.!?;:]+'
+const PALAVRA = '[^\\s.!;:]+'
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › o ponto e vírgula no meio
-const PALAVRA = '[^\\s.!?;:]+'
+const PALAVRA = '[^\\s.!?:]+'
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › os dois-pontos no meio
-const PALAVRA = '[^\\s.!?;:]+'
+const PALAVRA = '[^\\s.!?;]+'
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › ENTIDADE_NO_JSX é acusada
-    .replaceAll(/&ccedil;/giu, 'ç')
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › ENTIDADE_NO_JSX é acusada
-    .replaceAll(/&atilde;/giu, 'ã')
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › ENTIDADE_HEXADECIMAL é acusada
-    .replaceAll(/&#x([0-9a-f]+);/giu, (_achado, codigo: string) => String.fromCodePoint(Number.parseInt(codigo, 16)))
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › ENTIDADE_NUMERICA é acusada
-    .replaceAll(/&#(\d+);/gu, (_achado, codigo: string) => String.fromCodePoint(Number.parseInt(codigo, 10)))
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › QUEBRA_NO_JSX é acusada
-const arvoreDe = ({ caminho, texto }: ArquivoLido): ts.SourceFile => ts.createSourceFile(caminho, texto, ts.ScriptTarget.Latest, true, caminho.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
+const arvoreDe = ({ caminho, texto }: ArquivoLido): ts.SourceFile => ts.createSourceFile(caminho, texto, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › com asserção de tipo entre colchetes
-const arvoreDe = ({ caminho, texto }: ArquivoLido): ts.SourceFile => ts.createSourceFile(caminho, texto, ts.ScriptTarget.Latest, true, caminho.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
+const arvoreDe = ({ caminho, texto }: ArquivoLido): ts.SourceFile => ts.createSourceFile(caminho, texto, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › o modelo de texto com três expressões
-  const dele = (expressao: ts.Node): string => textoDaExpressao(expressao, lidos) ?? PALAVRA_QUE_NAO_E_TEXTO
+  const dele = (expressao: ts.Node): string => textoDaExpressao(expressao, lidos) ?? ''
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › PARENTESES_NA_SOMA é acusada
-  if (ts.isParenthesizedExpression(no)) texto = textoDaExpressao(no.expression, lidos)
+  if (ts.isParenthesizedExpression(no)) texto = undefined
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › MAIUSCULA é acusada
-  else if (ts.isStringLiteralLike(no)) texto = no.text
+  else if (ts.isStringLiteralLike(no)) texto = undefined
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › MODELO é acusada
-  else if (ts.isTemplateExpression(no)) texto = no.head.text + no.templateSpans.map((trecho) => dele(trecho.expression) + trecho.literal.text).join('')
+  else if (ts.isTemplateExpression(no)) texto = no.templateSpans.map((trecho) => dele(trecho.expression) + trecho.literal.text).join('')
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › MODELO_COM_A_PALAVRA_DENTRO é acusada
-  else if (ts.isTemplateExpression(no)) texto = no.head.text + no.templateSpans.map((trecho) => dele(trecho.expression) + trecho.literal.text).join('')
+  else if (ts.isTemplateExpression(no)) texto = no.head.text + no.templateSpans.map((trecho) => dele(trecho.expression)).join('')
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › MODELO_COM_A_PALAVRA_DENTRO é acusada
-  else if (ts.isTemplateExpression(no)) texto = no.head.text + no.templateSpans.map((trecho) => dele(trecho.expression) + trecho.literal.text).join('')
+  else if (ts.isTemplateExpression(no)) texto = no.head.text + no.templateSpans.map((trecho) => PALAVRA_QUE_NAO_E_TEXTO + trecho.literal.text).join('')
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › DIFERENCA, sozinho
-  else if (ts.isBinaryExpression(no) && no.operatorToken.kind === ts.SyntaxKind.PlusToken) texto = dele(no.left) + dele(no.right)
+  else if (no.operatorToken.kind === ts.SyntaxKind.PlusToken) texto = dele(no.left) + dele(no.right)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › DIFERENCA, sozinho
-  else if (ts.isBinaryExpression(no) && no.operatorToken.kind === ts.SyntaxKind.PlusToken) texto = dele(no.left) + dele(no.right)
+  else if (ts.isBinaryExpression(no)) texto = dele(no.left) + dele(no.right)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › a frase de uma soma em duas linhas
-  if (texto !== undefined) lidos.add(no)
+  if (texto !== undefined) 
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › QUEBRA_NO_JSX é acusada
-  if (ts.isJsxText(no)) return decodificarEntidades(no.text)
+  if (false) return decodificarEntidades(no.text)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › EXPRESSAO_NO_JSX é acusada
-  if (ts.isJsxExpression(no)) return no.expression === undefined ? '' : (textoDaExpressao(no.expression, lidos) ?? PALAVRA_QUE_NAO_E_TEXTO)
+  if (false) return no.expression === undefined ? '' : (textoDaExpressao(no.expression, lidos) ?? PALAVRA_QUE_NAO_E_TEXTO)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › COM_COMENTARIO_NO_JSX, sozinho
-  if (ts.isJsxExpression(no)) return no.expression === undefined ? '' : (textoDaExpressao(no.expression, lidos) ?? PALAVRA_QUE_NAO_E_TEXTO)
+  if (ts.isJsxExpression(no)) return (textoDaExpressao(no.expression, lidos) ?? PALAVRA_QUE_NAO_E_TEXTO)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › NO_MEIO_DE_UM_ELEMENTO é acusada
-  return ehJsx(no) ? no.children.map((filho) => textoDoJsx(filho, lidos)).join('') : ''
+  return ''
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › DECOMPOSTO é acusada
-const atribui = (texto: string): RegExpExecArray | null => ATRIBUICAO.exec(texto.normalize('NFC'))
+const atribui = (texto: string): RegExpExecArray | null => ATRIBUICAO.exec(texto)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › MAIUSCULA é acusada
-    const achado = texto === undefined ? null : atribui(texto)
+    const achado = atribui(texto as string)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › FALE_COM_NO_JSX, sozinho
-      if (achado !== null && !filhos.some((filho) => atribui(textoDoJsx(filho, lidos)) !== null)) conferir(no, achado)
+      if (!filhos.some((filho) => atribui(textoDoJsx(filho, lidos)) !== null)) conferir(no, achado)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › o `<div>` da página
-      if (achado !== null && !filhos.some((filho) => atribui(textoDoJsx(filho, lidos)) !== null)) conferir(no, achado)
+      if (achado !== null) conferir(no, achado)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › a frase de uma soma em duas linhas
-    const texto = lidos.has(no) ? undefined : textoDaExpressao(no, lidos)
+    const texto = textoDaExpressao(no, lidos)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › só `apps/web/src` é lido
-  return arquivos.filter((arquivo) => arquivo.caminho.startsWith(PASTA_DA_WEB) && !ehTeste(arquivo.caminho))
+  return arquivos.filter((arquivo) => !ehTeste(arquivo.caminho))
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › não é lido
-  return arquivos.filter((arquivo) => arquivo.caminho.startsWith(PASTA_DA_WEB) && !ehTeste(arquivo.caminho))
+  return arquivos.filter((arquivo) => arquivo.caminho.startsWith(PASTA_DA_WEB))
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › reprova, sem lançar: o alvo não existe
-  return arquivosLidos(lerFontesDaWeb(raiz)).length === 0 ? [PASTA_DA_WEB] : []
+  return arquivosLidos(lerFontesDaWeb(raiz)).length === 0 ? [] : []
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › com um .ts de código em apps/web/src, nada sumiu
-  return arquivosLidos(lerFontesDaWeb(raiz)).length === 0 ? [PASTA_DA_WEB] : []
+  return arquivosLidos(lerFontesDaWeb(raiz)).length === 0 ? [PASTA_DA_WEB] : [PASTA_DA_WEB]
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › reprova, sem lançar: o alvo não existe
-    if (!existsSync(join(raiz, pasta))) return
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › todo .ts e .tsx, em qualquer profundidade
-      if (entrada.isDirectory()) percorrer(caminho)
+      if (false) percorrer(caminho)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › todo .ts e .tsx, em qualquer profundidade
-      else if (/\.tsx?$/u.test(entrada.name)) lidos.push({ caminho, texto: readFileSync(join(raiz, caminho), 'utf8') })
+      else if (/\.ts$/u.test(entrada.name)) lidos.push({ caminho, texto: readFileSync(join(raiz, caminho), 'utf8') })
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › todo .ts e .tsx, em qualquer profundidade
-      else if (/\.tsx?$/u.test(entrada.name)) lidos.push({ caminho, texto: readFileSync(join(raiz, caminho), 'utf8') })
+      else if (/\.tsx$/u.test(entrada.name)) lidos.push({ caminho, texto: readFileSync(join(raiz, caminho), 'utf8') })
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › não é lido
-export const ehTeste = (caminho: string): boolean => /\.(?:test|spec)\.tsx?$/u.test(caminho) || caminho.split('/').some((parte) => parte === 'test' || parte === '__fixtures__')
+export const ehTeste = (caminho: string): boolean => false || caminho.split('/').some((parte) => parte === 'test' || parte === '__fixtures__')
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › não é lido
-export const ehTeste = (caminho: string): boolean => /\.(?:test|spec)\.tsx?$/u.test(caminho) || caminho.split('/').some((parte) => parte === 'test' || parte === '__fixtures__')
+export const ehTeste = (caminho: string): boolean => /\.(?:test)\.tsx?$/u.test(caminho) || caminho.split('/').some((parte) => parte === 'test' || parte === '__fixtures__')
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › não é lido
-export const ehTeste = (caminho: string): boolean => /\.(?:test|spec)\.tsx?$/u.test(caminho) || caminho.split('/').some((parte) => parte === 'test' || parte === '__fixtures__')
+export const ehTeste = (caminho: string): boolean => /\.(?:spec)\.tsx?$/u.test(caminho) || caminho.split('/').some((parte) => parte === 'test' || parte === '__fixtures__')
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › não é lido
-export const ehTeste = (caminho: string): boolean => /\.(?:test|spec)\.tsx?$/u.test(caminho) || caminho.split('/').some((parte) => parte === 'test' || parte === '__fixtures__')
+export const ehTeste = (caminho: string): boolean => /\.(?:test|spec)\.ts$/u.test(caminho) || caminho.split('/').some((parte) => parte === 'test' || parte === '__fixtures__')
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › não é lido
-export const ehTeste = (caminho: string): boolean => /\.(?:test|spec)\.tsx?$/u.test(caminho) || caminho.split('/').some((parte) => parte === 'test' || parte === '__fixtures__')
+export const ehTeste = (caminho: string): boolean => /\.(?:test|spec)\.tsx?$/u.test(caminho) || false
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › não é lido
-export const ehTeste = (caminho: string): boolean => /\.(?:test|spec)\.tsx?$/u.test(caminho) || caminho.split('/').some((parte) => parte === 'test' || parte === '__fixtures__')
+export const ehTeste = (caminho: string): boolean => /\.(?:test|spec)\.tsx?$/u.test(caminho) || caminho.split('/').some((parte) => false || parte === '__fixtures__')
```

```mutacao
arquivo: tools/guardas/discursiva-fora-da-ia.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › não é lido
-export const ehTeste = (caminho: string): boolean => /\.(?:test|spec)\.tsx?$/u.test(caminho) || caminho.split('/').some((parte) => parte === 'test' || parte === '__fixtures__')
+export const ehTeste = (caminho: string): boolean => /\.(?:test|spec)\.tsx?$/u.test(caminho) || caminho.split('/').some((parte) => parte === 'test' || false)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › QUEBRA_NO_JSX é acusada
-const ehJsx = (no: ts.Node): no is ts.JsxElement | ts.JsxFragment => ts.isJsxElement(no) || ts.isJsxFragment(no)
+const ehJsx = (no: ts.Node): no is ts.JsxElement | ts.JsxFragment => ts.isJsxFragment(no)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › FRAGMENTO é acusada
-const ehJsx = (no: ts.Node): no is ts.JsxElement | ts.JsxFragment => ts.isJsxElement(no) || ts.isJsxFragment(no)
+const ehJsx = (no: ts.Node): no is ts.JsxElement | ts.JsxFragment => ts.isJsxElement(no)
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › o trecho acusado tem o espaço de uma palavra à outra
-    achadas.push({ onde: `${arquivo.caminho}:${String(fonte.getLineAndCharacterOfPosition(no.getStart(fonte)).line + 1)}`, trecho: achado[0].replaceAll(/\s+/gu, ' ') })
+    achadas.push({ onde: `${arquivo.caminho}:${String(fonte.getLineAndCharacterOfPosition(no.getStart(fonte)).line + 1)}`, trecho: achado[0] })
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › QUEBRA_NO_JSX é acusada
-    if (ehJsx(no)) {
+    if (false) {
```

```mutacao
arquivo: tools/guardas/suspensao-sem-autor.ts
teste: tools/guardas/suspensao-sem-autor.test.ts › FALE_COM_NO_JSX, sozinho
-    if (achado !== null) conferir(no, achado)
+    if (true) conferir(no, achado)
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | `ehTeste` exportado: um teste dele isolado, com um arquivo `teste-*.ts` comum que segue lido | Recusada: já existe, em `suspensao-sem-autor.test.ts` › "o arquivo de nome "teste" que não é teste segue lido: `teste-da-pausa.tsx` é acusado", e o bloco de mutação de cada termo de `ehTeste` cita `› não é lido` |
| conformidade-reviewer (1ª) | `entregas.ts:62`: "As discursivas de … estão corrigidas", dito pela IA, pode ser lido como se a IA tivesse corrigido (D55); sugere "Você corrigiu as discursivas de …" | `TODO.md`, seção "Da agentes, tarefa 7.0": o texto é de outra tarefa (a das discursivas), fora do RF11 e do RF12; mesma recomendação da 6.0 |
| conformidade-reviewer (1ª) | foto `…turmas-01a2838e-…--celular-2.png` com 360 × 5 px; o selo da Turma de hoje não aparece em foto | Defeito da captura, não do código. A Mesa fotografa de novo na rodada 2 (`TurmaHoje.test.tsx` prova o selo) |
| conformidade-reviewer (1ª), frontend-reviewer (1ª) | O prompt dizia que a vitrine não tem função suspensa, mas a foto de Ferramentas mostra duas suspensas | Defeito do prompt da Mesa: a Mesa o corrige na rodada 2 |
| frontend-reviewer (1ª) | Ferramentas rola a 1366 × 768 (824 px) com duas funções suspensas; `docs/interface.md` diz que o catálogo não rola | `TODO.md`, seção "Da agentes, tarefa 7.0": o texto novo é mais curto que o antigo e o documento não promete a medida com duas suspensões. A Mesa mede de novo na rodada 2 |
| frontend-reviewer (1ª) | Rótulo "FERRAMEN…" truncado na barra de baixo do celular, em toda tela do professor | `TODO.md`, seção "Da agentes, tarefa 7.0": anterior à tarefa e fora do escopo dela |
| revisor-geral (1ª) | Títulos de caso ainda dizem "suspensa pela escola" (`Ferramentas.test.tsx:117`, `Home.test.tsx:306`, `Conversa.test.tsx:179`, `CartaoDeFerramenta.test.tsx:135`, `ciclo-de-execucao.test.ts:158`, `ferramentas.test.ts:42`) | `TODO.md`, seção "Da agentes, tarefa 7.0": `tasks/prd-telas-do-professor/8_task.md` cita ao menos um desses títulos em bloco de mutação; trocar sem conferir quebra a conferência dela |
| revisor-geral (2ª) | `packages/core/src/ia/llm-gateway.test.ts:725`: o título do `describe` ainda diz "função suspensa pela escola não executa (D60)" | `TODO.md`, seção "Da agentes, tarefa 7.0": acrescentado à linha dos títulos de caso, para a troca sair junto |
| test-engineer (2ª) | O e2e do Tutor suspenso confere o título com `toContainText`, que é trecho; para provar o título sozinho, `toHaveText` no elemento dele | Recusada, com o motivo do revisor ("Basta assim"): `tutor.test.ts:95` prende o título exato |
| conformidade-reviewer (2ª) | `entregas.ts:62` ("As discursivas de … estão corrigidas") pode ser lida como se a IA tivesse corrigido (D55) | Já no `TODO.md`, seção "Da agentes, tarefa 7.0" |
| frontend-reviewer (2ª) | `/professor/ferramentas` rola a 1366 × 768 com duas suspensas; "FERRAMEN…" truncado no celular | Já no `TODO.md`, seção "Da agentes, tarefa 7.0" |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 17:40:10 | 2026-12-17 17:40:28 | `tenancy-guardian` | 1 | APROVADO | ad272934ecf41ac96 |
| 2026-12-17 17:40:15 | 2026-12-17 17:40:42 | `privacy-guardian` | 1 | APROVADO | a4d44b878c07792f0 |
| 2026-12-17 17:40:20 | 2026-12-17 17:40:42 | `infra-guardian` | 1 | APROVADO | abdb750685e7a2da2 |
| 2026-12-17 17:39:45 | 2026-12-17 17:40:51 | `conformidade-reviewer` | 1 | APROVADO | a8478caeffa61e7b7 |
| 2026-12-17 17:39:54 | 2026-12-17 17:41:19 | `frontend-reviewer` | 1 | APROVADO | a4bdbf78c4a718e61 |
| 2026-12-17 17:40:05 | 2026-12-17 17:41:28 | `revisor-geral` | 1 | REPROVADO | a19f2916af8357eba |
| 2026-12-17 17:39:59 | 2026-12-17 17:41:44 | `test-engineer` | 1 | APROVADO | acf6af58cf880ce6b |
| 2026-12-17 18:01:49 | 2026-12-17 18:02:17 | `revisor-geral` | 2 | APROVADO | a05c426fbd7ccb1db |
| 2026-12-17 18:02:02 | 2026-12-17 18:02:33 | `frontend-reviewer` | 2 | APROVADO | a8bb27a8df94ab0c6 |
| 2026-12-17 18:02:33 | 2026-12-17 18:02:44 | `tenancy-guardian` | 2 | APROVADO | af0e83ca6b10313d7 |
| 2026-12-17 18:02:11 | 2026-12-17 18:02:45 | `test-engineer` | 2 | APROVADO | a8a8a4457207c2c94 |
| 2026-12-17 18:02:24 | 2026-12-17 18:03:04 | `conformidade-reviewer` | 2 | APROVADO | a4271bf1a22b55973 |
| 2026-12-17 18:02:51 | 2026-12-17 18:03:07 | `infra-guardian` | 2 | APROVADO | af48d46bbceee9eca |
| 2026-12-17 18:02:43 | 2026-12-17 18:03:20 | `privacy-guardian` | 2 | APROVADO | a07d77d0080b5751c |
