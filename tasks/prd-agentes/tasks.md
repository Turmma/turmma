# Tarefas — agentes (F11 mínima)

**PRD:** `prd.md` · **Tech Spec:** `techspec.md` · **Cenários:** `cenarios.md`
<!-- Quantas estão concluídas não se escreve aqui: `node tools/processo/estado.ts` conta pela lista. -->

## Lista

- [x] **1.0 — O banco guarda a suspensão da Turmma, e a porta da suspensão a lê**
  - [x] 1.1 `0079`, só expansão: a tabela, o único parcial, os checks, a auditoria sem escola, o índice de `execucao_agente`
  - [x] 1.2 `MOTIVOS_DA_TURMMA` e `NOME_DO_MOTIVO_DA_TURMMA`
  - [x] 1.3 `ENTIDADES_DE_AUDITORIA_SEM_ESCOLA` igual ao check
  - [x] 1.4 `vigentes()` e `estaSuspensa` sobre as duas tabelas
  - [x] 1.5 A cerca da tabela nova
  - [x] 1.6 `docs/modelo-de-dados.md` e `docs/lgpd.md`
  - [x] 1.7 Testes: a porta nas três origens, os checks e o índice, a cerca

- [ ] **2.0 — A suspensão da Turmma vale em todo pedido e em toda execução**
  - [ ] 2.1 A Governança lê pela porta
  - [ ] 2.2 O `GET /v1/time` lê pela porta
  - [ ] 2.3 A classificação lê pela porta
  - [ ] 2.4 A cerca da `suspensao_de_funcao`
  - [ ] 2.5 Testes: pedido, fila, classificação, Tutor rodando, escola criada depois, RF12 nas três origens, isolamento

- [ ] **3.0 — A Operação suspende e retoma uma função numa escola, com auditoria "Turmma"**
  - [ ] 3.1 Os contratos estritos
  - [ ] 3.2 O módulo `operacao/funcoes` e as rotas da escola
  - [ ] 3.3 Suspender e retomar numa transação
  - [ ] 3.4 As ações de auditoria e `autorParaAEscola`
  - [ ] 3.5 `docs/lgpd.md` e o `TODO.md`
  - [ ] 3.6 Testes: as combinações com a coordenação, as corridas, os guards, o `NAO_ENCONTRADO`, isolamento

- [ ] **4.0 — A Operação suspende e retoma uma função em todas as escolas, tudo ou nada**
  - [ ] 4.1 As rotas em todas
  - [ ] 4.2 A transação com a auditoria global e por escola
  - [ ] 4.3 O runbook "Voltar o código depois da 4.0"
  - [ ] 4.4 O `TODO.md`
  - [ ] 4.5 Testes: a escola criada depois, o gatilho que derruba a transação, a corrida em todas

- [ ] **5.0 — A Governança mostra a suspensão da Turmma, sem botão para retomá-la**
  - [ ] 5.1 `suspensaoPelaTurmma` no contrato, no serviço e nas respostas do `POST`
  - [ ] 5.2 A aba Agentes: o selo, "Funcionando", "Suspender" e o anúncio
  - [ ] 5.3 `EFEITO_DA_SUSPENSAO.adaptacao` (RF15) e `falhaDoResumo`
  - [ ] 5.4 `docs/interface.md` e o roteiro, passo 6
  - [ ] 5.5 Testes: as quatro combinações na API e na tela, a virada do ano, a escola sem ano

- [ ] **6.0 — A adaptação pendente com a função suspensa só se rejeita**
  - [ ] 6.1 `decidir`: `for update` da entrega e `exigirFuncaoAtiva` na mesma conexão
  - [ ] 6.2 A tela do professor: Aprovar some, Rejeitar fica
  - [ ] 6.3 `docs/interface.md` e a busca pelo texto antigo
  - [ ] 6.4 Testes: aprovar recusa nas duas origens, rejeitar grava, retomada aprova, as corridas

- [ ] **7.0 — Nenhuma tela diz quem suspendeu: os avisos dizem "suspensa nesta escola"**
  - [ ] 7.1 Os textos de tela
  - [ ] 7.2 Os docblocks
  - [ ] 7.3 A guarda `tools/guardas/suspensao-sem-autor.test.ts`
  - [ ] 7.4 A busca pelos textos antigos e `docs/interface.md`
  - [ ] 7.5 Testes: a guarda, quem a contorna, o alvo que some; o mesmo aviso nas duas origens

- [ ] **8.0 — Toda tarefa declara o limite da execução, e o gateway corta antes do passo**
  - [ ] 8.1 `limiteDaExecucao` em cada tarefa
  - [ ] 8.2 `GastoDaExecucao`, `daExecucao` e a fiação
  - [ ] 8.3 `conferirPasso` antes de cada chamada que sai
  - [ ] 8.4 `LIMITE_DA_EXECUCAO` e a mensagem
  - [ ] 8.5 O desvio da regra 30, item 8, e o `TODO.md`
  - [ ] 8.6 Testes: um caso por limite e por saída, o pior caminho de cada tarefa, o gasto anterior, a fiação, isolamento

- [ ] **9.0 — A execução da fila para no limite, sem adiar, e conta o que já gastou**
  - [ ] 9.1 O processador, a classificação e o contador
  - [ ] 9.2 `execucaoResponseSchema` e as quatro superfícies
  - [ ] 9.3 A bancada com o limite de teste
  - [ ] 9.4 O runbook "Voltar o código depois da 9.0"
  - [ ] 9.5 A carga, `FASE=sala` e `FASE=reserva`
  - [ ] 9.6 Testes: o lote, a reentrega, o consumo, o freio, o pior caminho de cada tarefa, o contador com corrida

- [ ] **10.0 — A Operação vê as execuções paradas no limite, e o alerta tem runbook**
  - [ ] 10.1 A contagem no `uso`, pelo índice
  - [ ] 10.2 A aba Uso
  - [ ] 10.3 O alerta e a entrada no runbook
  - [ ] 10.4 `docs/interface.md`
  - [ ] 10.5 Testes: hoje e o mês no fuso de São Paulo, por escola e tarefa; o `EXPLAIN`; a tela a 360 e a 1366 px

- [ ] **11.0 — Quem pediu vê a mensagem do limite, onde pediu**
  - [ ] 11.1 O Tutor
  - [ ] 11.2 O Analista
  - [ ] 11.3 A ferramenta e a conversa
  - [ ] 11.4 `docs/interface.md`
  - [ ] 11.5 Testes: a mensagem de cada superfície, sem código

- [ ] **12.0 — Operação, aba Funções: suspender e retomar, numa escola ou em todas**
  - [ ] 12.1 A rota, a navegação e o título
  - [ ] 12.2 A lista e as três linhas da escola escolhida
  - [ ] 12.3 Os diálogos de suspender e retomar
  - [ ] 12.4 Os quatro estados e o celular
  - [ ] 12.5 `docs/interface.md`
  - [ ] 12.6 Testes: sem confirmação não suspende; o motivo em português; o recomeço; 360 e 1366 px

- [ ] **13.0 — As AIAs da adaptação e do resumo e alerta do Analista, etapas 2 a 6**
  - [ ] 13.1 `docs/aia/adaptacao.md`
  - [ ] 13.2 `docs/aia/sinais-e-alertas.md`
  - [ ] 13.3 O lugar da seção da 14.0

- [ ] **14.0 — "Suspensão numa escola" nas seis AIAs, com guarda, e o procedimento de incidente**
  - [ ] 14.1 A seção nas seis funções
  - [ ] 14.2 O mapa chave → arquivo no `docs/aia/README.md`
  - [ ] 14.3 A guarda
  - [ ] 14.4 `docs/agentes.md` e o runbook de incidente
  - [ ] 14.5 Testes: cada chave com a tabela; quem a contorna; o alvo que some

## Dependências e paralelismo

| Tarefa | Depende de | Pode correr em paralelo com |
|---|---|---|
| 1.0 | — | — |
| 2.0 | 1.0 | 8.0 |
| 3.0 | 2.0 | 6.0, 13.0 |
| 4.0 | 3.0 | 6.0, 13.0 |
| 5.0 | 4.0 | 13.0, 14.0 |
| 6.0 | 2.0 | 3.0, 4.0, 8.0 |
| 7.0 | 5.0, 6.0 | 13.0, 14.0 |
| 8.0 | — | 2.0, 6.0, 12.0, 13.0, 14.0 |
| 9.0 | 8.0 | 11.0, 12.0, 13.0 |
| 10.0 | 1.0, 9.0 | 13.0 |
| 11.0 | 7.0, 8.0 | 9.0, 13.0, 14.0 |
| 12.0 | 4.0 | 8.0, 9.0, 13.0, 14.0 |
| 13.0 | 6.0 | 3.0, 4.0, 5.0, 7.0, 8.0, 9.0, 10.0, 11.0, 12.0 |
| 14.0 | 4.0, 6.0, 13.0 | 5.0, 7.0, 8.0, 11.0, 12.0 |

**O tronco** é a 1.0: a `0079` inteira e a porta. Ninguém corre com ela.

**A suspensão** (2.0 → 3.0 → 4.0 → 5.0 → 7.0) corre em fila: mexe em `packages/shared`, no barril do `core` e em
`docs/interface.md`. A 6.0 (a adaptação) corre ao lado da 3.0 e da 4.0, que não tocam tela nem `entrega/`.

**O limite** (8.0 → 9.0 → 10.0) não depende da suspensão, mas mexe em `packages/shared`, no barril do `core` e no `TODO.md`:
entra ao lado da 2.0 ou da 6.0, e não corre com a 1.0, a 3.0, a 4.0, a 5.0 nem a 7.0. A 9.0 e a 10.0 escrevem no
`docs/runbook.md`, como a 4.0 e a 14.0, e não correm com elas.

**As telas** (5.0, 6.0, 7.0, 10.0, 11.0, 12.0) editam `docs/interface.md` e não correm juntas. **Os documentos** (13.0, 14.0)
correm ao lado do código que não toca o que eles editam.

**São 14 tarefas, duas acima da meta.** A 1.0 e a 2.0 de antes tinham cerca de 40 comportamentos cada na tabela do
`test-engineer`, mais do que cabe numa rodada; viraram 1.0 e 2.0 (o banco e a porta; o efeito) e 3.0 e 4.0 (na escola; em
todas). O corte em duas specs seria **Limite** (8.0 a 11.0) e **Suspensão e AIAs** (o resto). A recomendação é não cortar: o
limite já corre ao lado da suspensão nas linhas, a 10.0 lê o índice que a `0079` da 1.0 cria, e o corte somaria um segundo
tronco, uma segunda validação e uma segunda retro, sem encurtar o caminho.

## Critério de pronto da funcionalidade

Do `ROADMAP.md` (F11, "No piloto") e do PRD §2: nenhuma execução de IA gasta além do limite declarado, a Turmma desliga uma
função numa escola ou em todas a qualquer hora, e cada função de alto risco do piloto tem AIA e procedimento de suspensão
escritos e provados. Em detalhe:

- Toda tarefa declara passos e custo, e o pior caminho de hoje cabe (8.0, 9.0); a execução que passaria do limite para antes
  da chamada, avisa quem pediu e não conta no freio (8.0, 9.0, 11.0)
- A Operação vê as paradas no limite, e o alerta tem runbook (10.0)
- A Turmma suspende e retoma pela aba Funções, com auditoria "Turmma" na escola e o apelido na Operação (3.0, 4.0, 12.0); a
  suspensão vale no servidor no pedido e na fila, também para a escola criada depois (2.0, 4.0)
- A coordenação vê a suspensão da Turmma e não a retoma; a dela continua independente (3.0, 5.0)
- A adaptação pendente com a função suspensa só se rejeita (6.0), e nenhuma tela diz quem suspendeu (7.0)
- As AIAs da adaptação e do resumo e alerta com as etapas 2 a 6 (13.0), e as seis com "Suspensão numa escola", guardadas por
  teste (14.0)
- `docs/lgpd.md` (1.0, 3.0), `docs/modelo-de-dados.md` (1.0), o runbook "Voltar o código" (4.0, 9.0), o alerta (10.0) e o
  incidente (14.0), `docs/agentes.md` e `docs/aia/README.md` (14.0), o `TODO.md` (3.0, 4.0, 8.0)
- A carga `justica-entre-escolas.js`, `FASE=sala` e `FASE=reserva`, sem `LIMITE_DA_EXECUCAO` no banco (9.0)
- O roteiro da demonstração conferido passo a passo contra `e2e/roteiro-da-demonstracao.spec.ts` na 5.0 (passo 6, a confirmação
  da adaptação)
