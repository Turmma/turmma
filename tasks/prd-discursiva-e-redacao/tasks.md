# Tarefas — discursiva-e-redacao (F6c)

**PRD:** `prd.md` · **Tech Spec:** `techspec.md` · **Cenários:** `cenarios.md`
<!-- Quantas estão concluídas não se escreve aqui: `node tools/processo/estado.ts` conta pela lista. -->

## Lista

- [x] **1.0 — O banco guarda a resposta e a correção da discursiva, e recusa o que a D55 proíbe**
  - [x] 1.1 Schema das duas tabelas e das colunas novas de `atividade_aplicada`
  - [x] 1.2 Migration `0075`: tabelas, FK compostas, índices, a semente em passos, o check de `total = 0`
  - [x] 1.3 Os três gatilhos: autor da equipe, aprovada imutável (a cascata passa), validação com as discursivas corrigidas
  - [x] 1.4 Retenção `trabalho_do_aluno`, em cascata com a tentativa no expurgo e na eliminação
  - [x] 1.5 `docs/lgpd.md`, `docs/modelo-de-dados.md` e a linha do `TODO.md` (antes da primeira escola real)
  - [x] 1.6 Testes: cada restrição com a mutação, a migration sobre dado antigo, o expurgo e a eliminação

- [x] **2.0 — Contratos e matriz; o professor escreve à mão e edita até aplicar ou adaptar**
  - [x] 2.1 Contratos da §3 e da §4, os erros novos e as ações novas da matriz, em `packages/shared`
  - [x] 2.2 `POST /v1/artefatos/a-mao` e `PUT /v1/artefatos/:id/discursivas`, com a trava do artefato
  - [x] 2.3 O `aplicar` e o `concluir` da adaptação travam o artefato; a adaptação copia as discursivas relidas, sem o modelo
  - [x] 2.4 A atividade à mão aplica sem entrega
  - [x] 2.5 Testes: RF1, RF2, RF3a, RF4, as corridas de edição, o isolamento

- [x] **3.0 — O PDF leva as discursivas e a rubrica, sem o aviso de IA no que foi escrito à mão**
  - [x] 3.1 O PDF com o enunciado, o limite e a rubrica de cada discursiva, e a redação com tema, gênero e texto motivador
  - [x] 3.2 O artefato à mão sai sem o aviso "gerado por inteligência artificial"
  - [x] 3.3 Testes e a medida com 20 discursivas e rubricas 6 × 6

- [x] **4.0 — Aplicar com rubrica e correção cega, e a prova traz as discursivas**
  - [x] 4.1 `mostrarRubrica` e `correcaoCega` no aplicar, ligados por padrão; a segunda chamada herda, com semente própria
  - [x] 4.2 Papel com discursiva: `MODO_INVALIDO`
  - [x] 4.3 `GET :id/prova` com as discursivas (sem rubrica quando escondida) e o texto salvo
  - [x] 4.4 Testes: RF7, RF13 (padrões e herança), o isolamento

- [x] **5.0 — O aluno grava o texto, e nada confirmado se perde**
  - [x] 5.1 `PUT /v1/atividades-aplicadas/:id/discursivas/:numero`, com as travas de `responder` e a `sequencia`
  - [x] 5.2 Limite de caracteres, tempo e encerramento sob a trava; o transferido
  - [x] 5.3 A rota no alerta `prova-put-p95.yaml` e no runbook; o grupo em redação no `prova-online.js`, com a corrida registrada
  - [x] 5.4 Testes: RF8, RF9, as corridas do texto, o log, o isolamento

- [x] **6.0 — Encerrar com discursivas: total zero, em branco e as pendentes por questão**
  - [x] 6.1 `correcao` com `total = 0`; `em_branco` com as discursivas
  - [x] 6.2 `discursivasPendentes` em `GET :id/correcao`, numa consulta agregada
  - [x] 6.3 Runbook "Voltar o código depois da F6c", com o caso que roda o bloco
  - [x] 6.4 Testes: RF2, RF11, RF14, o encerramento × texto

- [x] **7.0 — O professor lê e corrige as respostas, às cegas**
  - [x] 7.1 `GET …/discursivas/:numero/respostas`: o `ref`, a ordem, em branco, `revelada`, só com a aplicação encerrada
  - [x] 7.2 `PUT …/respostas/:ref`: níveis, devolutiva, `cega`, upsert na pendente, `CONFLITO` depois da aprovação
  - [x] 7.3 Testes: RF12, RF13, RF14, as corridas da correção, o isolamento

- [x] **8.0 — Aprovar exige as discursivas corrigidas e as registra, e o aluno lê o resultado**
  - [x] 8.1 `DISCURSIVAS_PENDENTES`, `apresentado.discursivas`, as versões marcadas na mesma transação
  - [x] 8.2 O primeiro lote rejeitado deixa as pendentes; a correção suspensa; o gabarito corrigido na mista
  - [x] 8.3 `meu-diagnostico` com as discursivas da última aprovada, sem total; o lote de `total = 0` sem resumo de acerto
  - [x] 8.4 Testes: RF15, RF17, as corridas da aprovação, o isolamento

- [x] **9.0 — Rever a correção depois de aprovar, e o substituto rejeitado descarta**
  - [x] 9.1 `reabrir`: a versão seguinte, o lote pendente que existe ou o substituto, a auditoria
  - [x] 9.2 A rejeição do substituto apaga as pendentes com auditoria, na ordem da §5.6
  - [x] 9.3 Testes: RF16, as cinco corridas da reabertura e da rejeição

- [x] **10.0 — O texto do aluno só chega ao professor e ao titular**
  - [x] 10.1 A guarda `tools/guardas/discursiva-fora-da-ia.ts`
  - [x] 10.2 O Tutor: número de discursiva não é questão; o lote de `total = 0` fora da memória
  - [x] 10.3 A governança e o dossiê não contam o lote de `total = 0` como gerado por IA; a AIA N5 e o `fazSozinha`
  - [x] 10.4 O arquivo do titular: aluno, coordenação e professor
  - [x] 10.5 Testes: a sentinela de ponta a ponta, a guarda, o titular

- [x] **11.0 — Tela: escrever à mão, editar a rubrica e aplicar com as duas opções**
  - [x] 11.1 "Escrever à mão" em Criados, e o editor no artefato; só leitura depois de aplicar
  - [x] 11.2 Os dois interruptores em Aplicar, só com discursiva; o papel desligado com o porquê
  - [x] 11.3 `docs/interface.md`, a seção nova "Discursiva e redação"; o roteiro da demonstração
  - [x] 11.4 Testes: estados, medidas, e2e

- [x] **12.0 — Tela do aluno: responder a discursiva e a redação**
  - [ ] 12.1 O campo, o contador, "Resposta salva" só com a confirmação, a rubrica recolhível, a redação
  - [ ] 12.2 A cadência pelo relógio do servidor; o espelho guarda o texto não confirmado
  - [ ] 12.3 Sem "Pedir ajuda ao Tutor" na discursiva
  - [ ] 12.4 Testes: a cadência com relógio falso, o espelho, a queda de rede em e2e

- [x] **13.0 — Tela Corrigir: questão por questão, às cegas**
  - [ ] 13.1 Rota nova a partir de Aprovar, a primeira pendente, "Salvar e ir para a próxima"
  - [ ] 13.2 Tela de trabalho a 1366 × 768 e a 360 px; estados e textos
  - [ ] 13.3 Testes: estados, medidas, recomeço, e2e

- [ ] **14.0 — Tela Aprovar: "Faltam N", o diálogo com as contagens e "Rever correção"**
  - [ ] 14.1 "Faltam N discursivas" e o diálogo; o erro de aprovar
  - [ ] 14.2 "Rever correção" com a confirmação
  - [ ] 14.3 A fala da entrega e a fila do início; os textos que a mudança desmente
  - [ ] 14.4 Testes: estados, o diálogo contra a rota, e2e; o roteiro da demonstração

- [ ] **15.0 — O resultado da discursiva para o aluno, e o caminho de ponta a ponta**
  - [ ] 15.1 O resultado: texto, rubrica com o nível marcado, devolutiva assinada pelo professor; em branco
  - [ ] 15.2 Sem "0 de 0" nem assinatura da IA no lote de `total = 0`; "Como estou indo" sem ele
  - [ ] 15.3 E2E de ponta a ponta, `e2e/professor-discursiva.spec.ts`

## Dependências e paralelismo

| Tarefa | Depende de | Pode correr em paralelo com |
|---|---|---|
| 1.0 | — | — |
| 2.0 | 1.0 | — |
| 3.0 | 2.0 | 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0, 11.0, 12.0, 13.0, 14.0 |
| 4.0 | 2.0 | 3.0 |
| 5.0 | 4.0 | 3.0, 11.0 |
| 6.0 | 5.0 | 3.0, 11.0, 12.0 |
| 7.0 | 6.0 | 3.0, 11.0, 12.0 |
| 8.0 | 7.0 | 3.0, 12.0, 13.0 |
| 9.0 | 8.0 | 3.0, 10.0, 13.0 |
| 10.0 | 8.0 | 3.0, 9.0, 13.0, 14.0, 15.0 |
| 11.0 | 4.0 | 3.0, 5.0, 6.0, 7.0 |
| 12.0 | 5.0, 11.0 | 3.0, 6.0, 7.0, 8.0 |
| 13.0 | 7.0, 12.0 | 3.0, 8.0, 9.0, 10.0 |
| 14.0 | 9.0, 13.0 | 3.0, 10.0 |
| 15.0 | 8.0, 14.0 | 10.0 |

Três linhas. **A da API** (1.0, 2.0, 4.0 a 9.0) corre em fila: todas mexem em `apps/api/src/atividade/` e em
`atividade.module.ts`, e a 1.0 e a 2.0 são o tronco (migration e `packages/shared`). Os contratos da API e as ações da matriz
entram todos na 2.0. Depois dela, só a 10.0 (o `fazSozinha`) e a 12.0 (o `espelhoDaFilaSchema`) tocam o `packages/shared`, e as
duas não correm juntas. **A das telas** (11.0 a 15.0) também corre em fila, porque todas
editam a seção "Discursiva e redação" do `docs/interface.md`, que a 11.0 cria. **A terceira** leva o PDF (3.0, só em
`pdf-do-artefato.ts`) e a 10.0 (guarda, Tutor, governança, titular), ao lado das outras duas.

A 1.0 marca os quatro guardiões: é a migration, e a regra 20, item 1, põe a linha do `docs/lgpd.md` na mesma tarefa. O hook já
exige os quatro em todo arquivo de `apps/` e `packages/`. A Tech Spec diz "na 1.0" (o `lgpd.md`) e "na 5.0" (o espelho). Nesta
lista o espelho fica na **12.0**, e a §7 foi corrigida para apontar para ela.

São 15 tarefas, três a mais que a meta. O corte em duas specs seria escrever, aplicar e responder (1.0 a 6.0, 11.0 e 12.0)
pousando antes de corrigir, aprovar e devolver. **Não se corta** (Joaquim, 05/12/2026, pela recomendação). A primeira metade sozinha deixaria na `develop` uma
atividade mista que se aprova sem as discursivas corrigidas e sem as contagens no registro da validação (RF15, D56), e a
demonstração sobe a partir da `develop`.

## Critério de pronto da funcionalidade

Do `ROADMAP.md` e do PRD §2: a discursiva e a redação são aplicadas, corrigidas pelo professor com rubrica, às cegas, e
aprovadas no lote, sem que nenhum texto de aluno chegue a um modelo de IA. Em detalhe:

- Nenhuma `execucao_agente.entrada`, nenhum log, nenhum `apresentado` e nenhum relatório traz o texto de uma resposta
  discursiva (a sentinela da 10.0), e a guarda `discursiva-fora-da-ia` está na esteira
- Nenhum campo guarda nível, devolutiva ou nota de IA sobre o texto: `correcao_discursiva.corrigida_por` é sempre uma pessoa da
  equipe (1.0), e o `mvp-tables.int.test.ts` aceita `devolutiva` só ali
- O lote não aprova com discursiva pendente, e o registro da validação traz corrigidas, em branco, cega e quem corrigiu (8.0)
- Depois da aprovação, mudar a correção cria uma versão nova e uma validação nova, e o aluno lê a anterior até lá (9.0)
- O aluno lê o texto, a rubrica, o nível de cada critério e a devolutiva assinada pelo professor, sem total (15.0)
- O lote de `total = 0` não mostra "0 de 0" nem a assinatura da IA, e não conta como gerado por IA (8.0, 10.0, 14.0, 15.0)
- `docs/lgpd.md` com as linhas novas (1.0), o runbook com "Voltar o código depois da F6c" (6.0) e o `TODO.md` com a tolerância
  ou o pouso antes da primeira escola real (1.0)
- A carga do grupo em redação registrada contra os critérios da §7c (5.0)
- O roteiro da demonstração conferido passo a passo contra `e2e/roteiro-da-demonstracao.spec.ts` na 11.0 (Aplicar) e na 14.0
  (Aprovar), as duas telas que ele percorre e esta spec muda
