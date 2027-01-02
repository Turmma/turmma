# Tarefas — specs-em-paralelo (X9)

**PRD:** `prd.md` · **Tech Spec:** `techspec.md` · **Cenários:** `cenarios.md`
**Migrations reservadas:** nenhuma
<!-- Quantas estão concluídas não se escreve aqui: `node tools/processo/estado.ts` conta pela lista. As subtarefas ficam só no `N_task.md`. -->

## Lista

- [x] **1.0 — A máquina tem três linhas, e as duas specs as enxergam** (grande)
  A partida e a abertura recusam a linha que outra spec ou correção avulsa ocupa, lendo os quadros de todos os andares. Nasce o registro da máquina: dono de cada spec, número de decisão e paradas.
- [x] **2.0 — A spec atual tem prioridade, e as duas não mexem no mesmo arquivo** (grande)
  A linha que a atual não consegue usar vai para a seguinte; quando a atual volta a precisar, leva a próxima que se soltar. Tarefas que se tocam não correm juntas, de uma spec para a outra.
- [ ] **3.0 — A correção espera na frente, e o quadro mostra a máquina inteira** (grande)
  A correção avulsa, ou a da atual, que não acha linha entra numa espera e leva a primeira que se soltar. O quadro mostra as três linhas com o dono, e o tempo de cada uma sai de registro.
- [x] **4.0 — A lista se confere antes de sair, e a seguinte não espera a retro à toa** (pequeno)
  O `criar-tasks` mede se a lista termina larga, e diz se pode gerar as tarefas da seguinte com a atual ainda construindo.
- [x] **5.0 — Duas specs criam migration sem que nenhuma se perca** (grande)
  Cada spec gera migration na faixa dela. A que o banco já migrado pularia calada fica vermelha, e o `juntar` a põe depois das que chegaram.
- [x] **6.0 — Os documentos das duas specs se juntam, e a base fixa não estoura no commit** (grande)
  Acréscimos das duas specs nos cinco documentos entram os dois, e a mesma linha alterada é conflito à vista. O commit que passa do teto da base é recusado, com ou sem papel.
- [ ] **7.0 — Pousa uma de cada vez, com a soma verde** (grande)
  Uma spec ou avulsa só valida e pousa com a `develop` nova dentro dela e a esteira verde sobre a soma, e com a vez na mão.
- [x] **8.0 — O banco das migrations é o banco do código** (grande)
  Restrição, índice, gatilho ou função que uma junção de migrations perdeu fica vermelha na integração, e o ambiente que trocou de spec recria o banco.
- [ ] **9.0 — A esteira calcula as fatias do e2e e o prazo do exame de segredo** (pequeno)
  Acrescentar caso de e2e, ou commit, não pede mais mudar número à mão no `ci.yml`.
- [x] **10.0 — O caso lento de unidade e de integração reprova no portão** (grande)
  O caso de unidade ou de integração que a tarefa alterou e que gasta mais de metade do prazo fica vermelho no portão, com o nome e o tempo, antes de cair na esteira.
- [ ] **11.0 — Dois Orquestradores conduzem sem se atropelar** (grande)
  Cada Orquestrador sabe qual spec é a dele, com a sua vigia e a sua limpeza, e os passos do `/seguir` dizem como conduzir duas specs.
- [ ] **12.0 — O ensaio: duas specs de mentira, da abertura ao pouso** (grande)
  Um teste leva duas specs e uma correção avulsa da abertura aos dois pousos, num repositório temporário, na ordem em que as coisas acontecem.

## Dependências e paralelismo

| Tarefa | Depende de | Pode correr em paralelo com |
|---|---|---|
| 1.0 | — | 6.0, 9.0, 10.0 |
| 2.0 | 1.0 | 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0 |
| 3.0 | 2.0 | 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0 |
| 4.0 | 5.0 | 2.0, 3.0, 7.0, 8.0, 9.0, 10.0, 12.0 |
| 5.0 | 1.0, 6.0 | 2.0, 3.0, 7.0, 10.0 |
| 6.0 | — | 1.0, 2.0, 3.0, 10.0 |
| 7.0 | 1.0, 6.0 | 2.0, 3.0, 4.0, 5.0, 8.0, 9.0, 10.0 |
| 8.0 | 1.0, 5.0 | 2.0, 3.0, 4.0, 7.0, 9.0, 10.0, 11.0, 12.0 |
| 9.0 | — | 1.0, 2.0, 3.0, 4.0, 7.0, 8.0, 10.0, 11.0, 12.0 |
| 10.0 | — | 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 11.0, 12.0 |
| 11.0 | 2.0, 3.0, 4.0, 7.0 | 8.0, 9.0, 10.0, 12.0 |
| 12.0 | 3.0, 5.0, 7.0 | 4.0, 8.0, 9.0, 10.0, 11.0 |

**Duas filas por arquivo:** 1.0 → 2.0 → 3.0 mexem no `linhas.ts`; 6.0 → 5.0, nos drivers e no `package.json`, que a 9.0 também altera.

**O fim da lista é largo.** Com três linhas, 145 min por tarefa grande e 105 por pequena, a conta do RF15 dá cadeia de 4 em 12 tarefas e 0,4 linha parada no último terço (o limite é uma).

**O que não é tarefa e tem de estar feito antes:**

| Antes da | O quê | Dono |
|---|---|---|
| 1.0 | a prova de dois terminais Maestro no Maestri (`techspec.md` §12), com a resposta no `estado.md` | Orquestrador |
| 1.0 | a M2 da retro da F7 (`trava-por-ambiente`), pousada e na branch | Orquestrador |
| validação | a F7f escrita até a revisão aprovada, com as horas no `estado.md` (RF2) | `Arquiteto 2` |

**Quatro tarefas pedem os quatro guardiões** (5.0, 6.0, 8.0 e 10.0): é o caminho dos arquivos que pede, e dividir a tarefa não muda isso.

## Critério de pronto da funcionalidade

Do `ROADMAP.md` (X9), com a tarefa que entrega cada parte:

- A seguinte chega à revisão aprovada com a atual construindo, e o `criar-tasks` só parte sem a retro enquanto a atual tem tarefa pendente (4.0, 11.0; a F7f)
- Nunca mais de três linhas na soma (1.0); a linha parada de uma vai para a outra, e tarefas que se tocam não correm juntas (2.0); a correção espera na frente (3.0)
- O número de migration reservado no `tasks.md`, e a migration pulada ou desfeita fica vermelha (5.0, 8.0)
- `docs/lgpd.md`, `docs/interface.md`, `docs/modelo-de-dados.md` e `docs/decisoes.md` com junção (6.0)
- A segunda a pousar só valida com a `develop` dentro dela e a esteira verde sobre a soma (7.0)
- Cada spec com o seu Orquestrador (1.0, 3.0, 11.0)
- Os três tetos reprovam antes do commit ou são calculados (6.0, 9.0, 10.0)
- A lista se confere antes de sair (4.0), e a retro mede o tempo de cada linha (3.0)
- Com uma spec só, tudo como hoje: os testes das linhas passam sem mudar o que afirmam (1.0 a 4.0, 11.0)
- O ensaio de ponta a ponta verde na esteira (12.0)
