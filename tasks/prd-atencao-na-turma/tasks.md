# Tarefas — atencao-na-turma (F6e)

**PRD:** `prd.md` · **Tech Spec:** `techspec.md` · **Cenários:** `cenarios.md`
<!-- Quantas estão concluídas não se escreve aqui: `node tools/processo/estado.ts` conta pela lista. -->

## Lista

- [x] **1.0 — A regra da D88, o piso de 3 e a permissão, em código puro**
  - [x] 1.1 Contratos das três rotas, constantes, `contagemProjetadaSchema` e `pisoDeTres` em `packages/shared`
  - [x] 1.2 Recurso `atencao_na_turma` na matriz: professor `turma_vinculada`, os outros `nunca`
  - [x] 1.3 `abaixoDaMetade` e `atividadesDevidas` em `packages/core`
  - [x] 1.4 Testes: as fronteiras da D88, a atividade devida, o piso e as nove células `nunca`

- [ ] **2.0 — A entrega lida por uma função só: `envioDaTentativa` no `packages/core`**
  - [ ] 2.1 `envioDaTentativa` e `venceu` saem de `minha-atividade.service.ts` para o `core`, sem mudar o corpo
  - [ ] 2.2 `minha-atividade.service.ts` importa do `core`
  - [ ] 2.3 Guarda: nenhum arquivo de `apps/` define a sua cópia
  - [ ] 2.4 Testes: os casos da função, a tela do aluno igual, a guarda

- [ ] **3.0 — `GET /v1/turmas/:id/atencao`: quem precisa de atenção, com o motivo**
  - [ ] 3.1 Repository dos fatos (d), (b), (a), (c), com o escopo e a transação `repeatable read, read only`
  - [ ] 3.2 Service com o alcance, `abaixoDaMetade`, `atividadesDevidas` e a entrega por `envioDaTentativa` (limite `null`)
  - [ ] 3.3 Rota, `no-store`, teto de 200 e `truncada`
  - [ ] 3.4 Testes: RF1, RF5, o isolamento

- [ ] **4.0 — A entrega na segunda chamada aberta pelo limite efetivo**
  - [ ] 4.1 Extensões por aluno, quedas e pulso no fato (c)
  - [ ] 4.2 O limite de `limiteDaTentativa` passado a `envioDaTentativa`
  - [ ] 4.3 Medida de 45 alunos × 40 atividades, com `EXPLAIN`
  - [ ] 4.4 Testes: as extensões, a indisponibilidade e o pulso, cada um com a sua mutação

- [ ] **5.0 — `GET /v1/turmas/:id/alunos/:alunoId/ficha`: a ficha do aluno, por habilidade e com as entregas**
  - [ ] 5.1 O estado do lote para a `correcao` da entrega
  - [ ] 5.2 Ficha inteira, "saiu da turma" e `NAO_ENCONTRADO` (§5.5)
  - [ ] 5.3 Rota com `no-store`
  - [ ] 5.4 Testes: RF2, a corrida de `cenarios.md` §3, o isolamento

- [ ] **6.0 — A ficha do aluno: as contestações e os tetos**
  - [ ] 6.1 Fato (e), as contestações, sem justificativa nem quem decidiu
  - [ ] 6.2 Tetos, cortados depois dos motivos
  - [ ] 6.3 Testes: as contestações, os tetos, o isolamento do fato (e)

- [ ] **7.0 — `GET /v1/turmas/:id/evolucao`: a evolução da turma, sem nome e com o piso de 3**
  - [ ] 7.1 Soma por habilidade e por atividade dos alunos na turma agora
  - [ ] 7.2 Piso de 3 no ponto, na soma e nas contagens
  - [ ] 7.3 A linha sem habilidade
  - [ ] 7.4 Tetos, `truncada`, `no-store`
  - [ ] 7.5 Testes: RF3, RF4, o isolamento

- [ ] **8.0 — Hoje: "menos de 3" nos sinais e na atenção humana**
  - [ ] 8.1 `tituloDaAtencaoHumana` e `textoDaAtencaoHumana` com o piso
  - [ ] 8.2 `falaDoGrupo` com o piso
  - [ ] 8.3 O "Ver quem" segue com os nomes e o número exato
  - [ ] 8.4 O texto antigo em `e2e/` e `docs/`
  - [ ] 8.5 `docs/interface.md` 1.7 (Hoje, sinais)
  - [ ] 8.6 Testes: 1, 2 e 3 alunos

- [ ] **9.0 — Alunos › "Precisam de atenção"**
  - [ ] 9.1 Leitura de `/atencao` na web, sob `DESEMPENHO_QUERY_KEY`
  - [ ] 9.2 A seção acima de "Por aluno", com a frase da regra e os motivos em texto
  - [ ] 9.3 Estados carregando, vazio e erro
  - [ ] 9.4 Semente coerente na vitrine
  - [ ] 9.5 `docs/interface.md` 1.7 (Alunos)
  - [ ] 9.6 Testes: tela, e2e contra a API real

- [ ] **10.0 — A ficha do aluno, em `Sheet`, pelos dois caminhos**
  - [ ] 10.1 Leitura da ficha na web
  - [ ] 10.2 `FichaDoAluno` com as quatro seções e a linha da origem
  - [ ] 10.3 O nome vira botão nas duas seções; a ficha no estado, nunca no endereço
  - [ ] 10.4 Foco ao fechar; a troca de escola (D87) fecha a ficha
  - [ ] 10.5 `docs/interface.md` 1.7 (ficha)
  - [ ] 10.6 Testes: estados, e2e pelos dois caminhos e com o transferido

- [ ] **11.0 — Hoje › "Acerto por habilidade" lê `/evolucao`**
  - [ ] 11.1 Leitura de `/evolucao` na web
  - [ ] 11.2 A barra e, recolhido, "Atividade a atividade"
  - [ ] 11.3 Os textos do piso
  - [ ] 11.4 Hoje deixa de pedir `/desempenho`
  - [ ] 11.5 Texto antigo; `docs/interface.md` 1.7 (Hoje); o roteiro da demonstração conferido
  - [ ] 11.6 Testes: estados, piso, e2e

- [ ] **12.0 — As AIAs e o mapa de dados com o que a F6e construiu**
  - [ ] 12.1 `docs/aia/diagnostico-por-habilidade.md`, etapas 2 a 6
  - [ ] 12.2 `docs/aia/sinais-e-alertas.md`, 1.4 item 6, 1.6 e 1.7 ponto 3
  - [ ] 12.3 `docs/lgpd.md`: calculado na leitura; a lista de nomes com o "Saiu da turma"
  - [ ] 12.4 Busca do texto antigo em `docs/`

## Dependências e paralelismo

| Tarefa | Depende de | Pode correr em paralelo com |
|---|---|---|
| 1.0 | — | — |
| 2.0 | 1.0 | 8.0 |
| 3.0 | 1.0, 2.0 | 8.0 |
| 4.0 | 3.0 | 8.0, 9.0 |
| 5.0 | 4.0 | 8.0, 9.0 |
| 6.0 | 5.0 | 8.0, 9.0 |
| 7.0 | 6.0 | 8.0, 9.0, 10.0 |
| 8.0 | 1.0 | 2.0 a 7.0 |
| 9.0 | 3.0, 8.0 | 4.0 a 7.0 |
| 10.0 | 6.0, 9.0 | 7.0 |
| 11.0 | 7.0, 10.0 | 12.0 |
| 12.0 | 7.0, 10.0 | 11.0 |

Duas linhas: a da API (1.0 a 7.0) e a das telas (8.0 a 11.0, e a 12.0 ao lado da 11.0). As tarefas da API correm uma depois da outra porque todas
mexem em `apps/api/src/atividade/atencao/` e em `atividade.module.ts` (o encontro em conflito da F6d, `encontro-9`). As
quatro de tela mexem em `docs/interface.md` 1.7, e por isso também correm em fila.

## Critério de pronto da funcionalidade

Do `ROADMAP.md`: o professor vê em Turmas quem precisa de atenção, pelo indicador da D88, com o motivo e o caminho de
contestação, e a API de Hoje não devolve nome de aluno. Em detalhe:

- `/atencao`, a ficha e `/evolucao` respondem só ao professor da turma, nas disciplinas dele e só com lote aprovado (RF5)
- "Precisam de atenção" e a ficha usam a mesma regra (`abaixoDaMetade`, `atividadesDevidas`) e a mesma entrega
  (`envioDaTentativa`, com o limite efetivo) que a tela do aluno
- `/evolucao` não leva id nem nome de aluno, e nenhuma contagem projetada é 1 ou 2 (RF3, RF4)
- A AIA do diagnóstico tem as etapas 2 a 6, e a de sinais e alertas está revista (RF6)
- O roteiro da demonstração conferido passo a passo contra `e2e/roteiro-da-demonstracao.spec.ts` na 11.0, que muda a aba
  Hoje do passo 4
