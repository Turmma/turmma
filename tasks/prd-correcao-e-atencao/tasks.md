# Tarefas — Correção e atenção (F6d: a correção)

**PRD:** `prd.md` · **Tech Spec:** `techspec.md` · **Cenários:** `cenarios.md` · **Revisão da spec:** `revisao-spec.md` (aprovada, rodada 5)
<!-- Quantas estão concluídas não se escreve aqui: `node tools/processo/estado.ts` conta pela lista. -->

Lista mostrada ao Joaquim às 12:47 de 01/12/2026. São 13 tarefas, uma acima da meta de 12. O corte em F6d-a (a correção) e
F6d-b (a contestação) foi oferecido; o Joaquim manteve uma spec só (pelo Orquestrador, 01/12). Todo contrato de
`packages/shared` entra na 1.0, para as seguintes correrem em linhas.

## Lista

- [x] **1.0 — O banco aceita o gabarito corrigido, a contestação e o lote substituído; os contratos e a matriz existem**
  - [x] 1.1 Migration e schema Drizzle (techspec §3)
  - [x] 1.2 Contratos da §4, `substituida`, códigos novos, matriz
  - [x] 1.3 Classificação, cascata, arquivo do titular; `docs/modelo-de-dados.md`
  - [x] 1.4 O rótulo "Substituída" em todo `Record<EstadoDeEntrega, …>` da web
  - [x] 1.5 Testes

- [ ] **2.0 — Toda leitura do lote mostra um por aplicação, e a governança conta o substituído**
  - [ ] 2.1 `loteDaTela` em `loteMaisNovo`, `loteDaAplicacao` e na Semana
  - [ ] 2.2 Governança: `aprovada` e `substituida`; o `geradoPorIa` sem o recorrigido
  - [ ] 2.3 Testes, com os lotes semeados por SQL

- [ ] **3.0 — Os destaques do lote seguem a D88, e o relatório por questão diz "Quase todos acertaram"**
  - [ ] 3.1 Sai `errouOndeATurmaAcertou` do destaque
  - [ ] 3.2 `quaseTodosAcertaram` no relatório por questão e no `apresentado`
  - [ ] 3.3 "Quase todos acertaram" em `Aprovar`
  - [ ] 3.4 Os textos que falam da turma acertando
  - [ ] 3.5 Testes

- [ ] **4.0 — "Corrigir de novo" recorrige o lote pelo gabarito efetivo**
  - [ ] 4.1 `gabaritoEfetivo` e `gabaritoDoLote`
  - [ ] 4.2 `corrigirLote` recorrige o pendente no lugar e cria o substituto do aprovado
  - [ ] 4.3 `historicoAprovado` com `excetoAplicacao` e o corte do instante
  - [ ] 4.4 `gabaritoDesatualizado` na correção e na lista; `meu-diagnostico` pelo gabarito do lote
  - [ ] 4.5 Testes, com as corridas com o aprovar e o rejeitar

- [ ] **5.0 — Aprovar o recorrigido substitui o anterior com nova validação; rejeitar mantém o aprovado**
  - [ ] 5.1 `aprovarLote` com a substituição; auditoria com `substituiu`
  - [ ] 5.2 `recorrecao` no `GET …/correcao` e no `apresentado`
  - [ ] 5.3 Runbook "Voltar o código depois da 5.0"
  - [ ] 5.4 Testes

- [ ] **6.0 — O professor corrige o gabarito de uma questão, e toda turma onde a atividade foi aplicada é recorrigida**
  - [ ] 6.1 A rota, com o alcance antes de tudo
  - [ ] 6.2 A transação da §5.1: as travas, as abertas da alternativa nova aceitas, a auditoria
  - [ ] 6.3 `GET …/gabarito`
  - [ ] 6.4 A métrica e a medida dos 2 s (techspec §10)
  - [ ] 6.5 Testes

- [ ] **7.0 — O aluno contesta uma questão marcando a alternativa que acha certa**
  - [ ] 7.1 `POST …/contestacoes`, com a trava
  - [ ] 7.2 O nascimento `aceita` ou `aberta`; `JA_CONTESTADA`
  - [ ] 7.3 O limite por aluno
  - [ ] 7.4 Testes

- [ ] **8.0 — O professor lista e recusa com justificativa, e o aluno lê a situação da contestação**
  - [ ] 8.1 `GET …/contestacoes` e `POST /v1/contestacoes/:id/recusar`
  - [ ] 8.2 As abertas no lote e a contagem na lista da turma
  - [ ] 8.3 A `situacao` no `meu-diagnostico`
  - [ ] 8.4 Testes

- [ ] **9.0 — A explicação escrita pela IA não fica ao lado de um gabarito corrigido**
  - [ ] 9.1 `meu-diagnostico` sem a explicação da questão corrigida
  - [ ] 9.2 `ArtefatoResponse` e o PDF
  - [ ] 9.3 `ConteudoDoArtefato` mostra o efetivo
  - [ ] 9.4 A adaptação e a conferência usam o efetivo
  - [ ] 9.5 A tela do aluno sem `explicacao`
  - [ ] 9.6 Testes

- [ ] **10.0 — Na tela, o professor corrige o gabarito e revisa o lote recorrigido**
  - [ ] 10.1 "Corrigir o gabarito" e o diálogo em `Aprovar`
  - [ ] 10.2 O recorrigido no alto, com a lista de quem mudou recolhida
  - [ ] 10.3 "Corrigir de novo" em Atividades da turma
  - [ ] 10.4 Estados, erros e `docs/interface.md` 1.4 e 1.9
  - [ ] 10.5 e2e `professor-gabarito`; testes de componente

- [ ] **11.0 — Na tela, o professor vê as contestações abertas e as aceita ou recusa**
  - [ ] 11.1 As abertas por questão, com "Aceitar" e "Recusar"
  - [ ] 11.2 O diálogo de recusa
  - [ ] 11.3 "N contestações abertas" na lista da turma
  - [ ] 11.4 e2e `aluno-contestacao`; testes de componente

- [ ] **12.0 — Na tela, o aluno contesta uma questão e lê a resposta**
  - [ ] 12.1 "Contestar esta questão" em `Atividade.tsx`
  - [ ] 12.2 Uma frase por `situacao`
  - [ ] 12.3 "Como estou indo"
  - [ ] 12.4 Testes

- [ ] **13.0 — A AIA da correção de objetiva tem as etapas 2 a 6**
  - [ ] 13.1 a 13.5 Etapas 2 a 6 em `docs/aia/correcao-de-objetiva.md`
  - [ ] 13.6 Conferência de cada frase contra o código

## Dependências e paralelismo

| Tarefa | Depende de | Pode correr em paralelo com |
|---|---|---|
| 1.0 | — | — |
| 2.0 | 1.0 | 3.0 |
| 3.0 | 1.0 | 2.0 |
| 4.0 | 2.0, 3.0 | — |
| 5.0 | 4.0 | 9.0 |
| 6.0 | 5.0 | 9.0 |
| 7.0 | 6.0 | 9.0, 10.0 |
| 8.0 | 7.0, 9.0 | 10.0 |
| 9.0 | 4.0 | 5.0, 6.0, 7.0 |
| 10.0 | 6.0 | 7.0, 8.0, 12.0 |
| 11.0 | 8.0, 10.0, 12.0 | — |
| 12.0 | 8.0, 9.0 | 10.0 |
| 13.0 | 11.0 | — |

## Critério de pronto da funcionalidade

Do `ROADMAP.md` (F6d), detalhado:

- O gabarito corrigido de uma questão recorrige a atividade em toda turma em que ela foi aplicada (original, adaptadas e
  segunda chamada); o lote volta a "para revisar", e o aluno só vê resultado novo depois da reaprovação, com dois registros
  de validação (RF2, D56)
- O destaque "errou o que a turma acertou" não existe; "Quase todos acertaram" é informação por questão (RF1, D88)
- O aluno contesta marcando a alternativa, uma vez por questão; o professor aceita corrigindo o gabarito ou recusa com
  justificativa, e o aluno lê a resposta pela `situacao` (RF3, RF4)
- A explicação escrita pela IA nunca aparece ao lado de um gabarito que ela contradiz
- Todo leitor de lote vê um por aplicação; a Semana, a governança e o arquivo do titular conhecem `substituida`
- A AIA da correção de objetiva tem as etapas 2 a 6 (RF5)
- Os e2e `professor-gabarito` e `aluno-contestacao` passam nos perfis `chromebook` e `celular`
- O `docs/roteiro-da-demonstracao.md` não percorre a correção do gabarito; a 10.0 confere com `grep` e diz no documento
- Esteira verde no último commit que alterou código
