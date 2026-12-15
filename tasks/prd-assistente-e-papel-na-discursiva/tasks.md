# Tarefas — assistente-e-papel-na-discursiva (F6f)

**PRD:** `prd.md` · **Tech Spec:** `techspec.md` · **Cenários:** `cenarios.md`
<!-- Quantas estão concluídas não se escreve aqui: `node tools/processo/estado.ts` conta pela lista. -->

## Lista

- [x] **1.0 — Os contratos da F6f e o banco que recusa aprovar o papel com discursiva sem lançamento**
  - [x] 1.1 Os esquemas da §3: `citacao?`, `discursivas` e o peso, a união da proposta, `parametrosDaRubricaSchema`, `marcas: []`, todos estritos
  - [x] 1.2 Os contratos da §4: o `GET` e o `PUT` do lançamento, `discursivas?` nas folhas, `texto` nulo no `meu-diagnostico`, `JULGAMENTO_DE_TEXTO_DE_ALUNO`
  - [x] 1.3 A matriz: `discursivas.pdf` em `imprimir`, o `GET` do lançamento em `ver_folhas`, o `PUT` em `lancar`, a rota da rubrica
  - [x] 1.4 Os leitores de hoje compilam e leem o dado novo (a proposta `rubrica`, a `citacao`), sem mudar o que mostram
  - [x] 1.5 Migration `0077` e `docs/modelo-de-dados.md`
  - [x] 1.6 Testes

- [x] **2.0 — A atividade gera até três discursivas com rubrica e a página do material**
  - [x] 2.1 A tarefa recebe `discursivas`, e o prompt (versão nova) pede as discursivas com rubrica e página
  - [x] 2.2 A conferência da saída: a contagem (a mais é inválida), o esquema estreito da rubrica, nomes, a lista fechada de juízo (constante nomeada), …
  - [x] 2.3 O comando confere citação e habilidade das discursivas como das objetivas
  - [x] 2.4 `PUT /v1/artefatos/:id/discursivas` só mantém a `citacao` igual a uma do artefato; a adaptação e o PDF a copiam
  - [x] 2.5 Testes

- [x] **3.0 — A tarefa `gerar_rubrica` devolve a rubrica conferida, e o banco a aceita sem guardar a conversa**
  - [x] 3.1 A tarefa, o prompt, o esquema estrito; `levaTextoDeAluno` e `levaTextoLivreDePessoa`
  - [x] 3.2 A conferência da §8 e a segunda chave da §7b, sem `atribuiNotaOuConceito` nos níveis (constante nomeada)
  - [x] 3.3 `TAREFAS_DE_IA`, `FUNCAO_DA_TAREFA_DE_IA`, `TAREFAS_SEM_CHAMADOR` (a 4.0 tira)
  - [x] 3.4 A 0078 e o schema Drizzle dos três checks; `TODO.md`; runbook "Se a 0078 falhar no deploy"; `docs/infra.md` §5.3 e §5.4; `docs/lgpd.md` linha 109
  - [x] 3.5 Testes

- [x] **4.0 — O cartão Rubrica gera pela fila e grava a rubrica como atividade de uma discursiva**
  - [x] 4.1 A rota: vínculo, a regra de entrada só no enunciado (`422`), suspensão, `chaveEnvio`
  - [x] 4.2 O comando: vínculo de novo, busca na escola sem o recorte de série, o artefato com título sem o enunciado; tira `gerar_rubrica` de …
  - [x] 4.3 O `fazSozinha` e o `esperaAprovacao` novos; `docs/agentes.md`; `docs/lgpd.md`, linha 107
  - [x] 4.4 A sentinela ganha as duas gerações (rubrica e atividade com discursivas)
  - [x] 4.5 Testes

- [x] **5.0 — Aplicar no papel com discursiva e imprimir a folha das discursivas, à parte**
  - [x] 5.1 Aplicar: o papel com discursiva vale; `correcaoCega: true` no papel é `ENTRADA_INVALIDA`, ausente grava `false`; sem objetiva, `versoes = 1`
  - [x] 5.2 Versões e caderno só com objetivas, com a linha que aponta a folha; sem objetiva, `cadernos.pdf` é `404`
  - [x] 5.3 `discursivas.pdf`: o gerador (pautas, rubrica só com `mostrarRubrica`, `setImmediate`), `LimiteDoPdf`, `no-store`, a métrica com atributo próprio, …
  - [x] 5.4 O conjunto da leitura ganha a folha da mista
  - [x] 5.5 A medida da §1 RF4 num caso de `discursivas-em-pdf.test.ts` que imprime os números sem afirmar tempo de parede (o modelo é o de 20 discursivas da …
  - [x] 5.6 Testes

- [x] **6.0 — "Marcar presente" na prova só discursiva, e o lote só com quem veio**
  - [x] 6.1 `marcas: []` só sem objetiva (`ENTRADA_INVALIDA` na prova com objetiva); cria a tentativa sem autor; o `DELETE` desfaz
  - [x] 6.2 O encerramento leva ao lote só quem tem tentativa
  - [x] 6.3 Testes, com as três corridas em ordem forçada

- [x] **7.0 — O professor lança, por aluno, o nível e a devolutiva das discursivas do papel**
  - [x] 7.1 O núcleo do `corrigir` extraído, com o aluno pelo id, `cega = false` e `niveis` nulo como em branco; o caminho online segue igual
  - [x] 7.2 As duas rotas, só na encerrada, aluno do lote e número de discursiva; o resto é o `404`
  - [x] 7.3 A guarda aceita `prova-no-papel/` importando `atividade/discursiva/`
  - [x] 7.4 Testes

- [x] **8.0 — Aprovar o papel com as discursivas lançadas, e o aluno lê o resultado**
  - [x] 8.1 As pendentes e o `apresentado` com o ramo do papel (§5.4)
  - [x] 8.2 `GET …/papel/folhas` com `discursivas { lancadas, total }`, pela mesma função das pendentes
  - [x] 8.3 `meu-diagnostico` no papel com `texto` nulo; o arquivo do titular com as versões aprovadas, sem quem corrigiu
  - [x] 8.4 `docs/runbook.md`, "Voltar o código depois da F6f": esvaziar os jobs de `gerar_rubrica`, listar (primeiro as aprovadas) e apagar as aplicações do …
  - [x] 8.5 `docs/lgpd.md`: as linhas 62 e 64 e a da correção e da resposta (§7)
  - [x] 8.6 Testes

- [x] **9.0 — Tela Ferramentas: o cartão Rubrica, "Discursivas" na Atividade e a página citada no Artefato**
  - [x] 9.1 O cartão Rubrica: campos, avisos fixos, a recusa fixa em `role="alert"`, gerando e a falha, a suspensão, só a escola ativa (D87)
  - [x] 9.2 "Discursivas" na Atividade, com o aviso do peso; o rótulo "Atividade" (`grep -rn "Atividade objetiva" apps/web/src e2e docs`, cada ocorrência …
  - [x] 9.3 Artefato: o selo, a página citada, "Rubrica sem página do material"; o editor mantém a `citacao`
  - [x] 9.4 `docs/interface.md` (Parte A de Ferramentas e Artefato); o roteiro da demonstração conferido contra `e2e/roteiro-da-demonstracao.spec.ts`
  - [x] 9.5 Testes

- [x] **10.0 — A conversa aponta o cartão Rubrica, sem chamar o modelo**
  - [x] 10.1 `pedeRubrica` (o `PEDE_RUBRICA_NO_PEDIDO` exportado) depois da recusa fixa; `semProposta` com o texto que aponta o cartão; a reserva devolve a …
  - [x] 10.2 A API grava e relê a proposta `rubrica`, com turma e disciplina do Assistente
  - [x] 10.3 A Conversa mostra as duas opções com o mesmo peso e abre o cartão
  - [x] 10.4 Os textos desmentidos; `docs/interface.md` (Conversa); `docs/runbook.md`, a proposta `rubrica` na seção "Voltar o código depois da F6f"
  - [x] 10.5 Testes

- [x] **11.0 — Telas Aplicar e Prova no papel: imprimir as discursivas, marcar presente e a contagem**
  - [x] 11.1 Aplicar: o papel liberado com discursiva, sem "Correção cega" (com o porquê), "Imprimir a rubrica na folha das discursivas"
  - [x] 11.2 Prova no papel: "Imprimir as discursivas"; sem objetiva, "Marcar presente" e "Desfazer"; encerrada, a contagem por aluno
  - [x] 11.3 Os leitores da estrutura estendida, sem "0 de 0"; `docs/interface.md`
  - [x] 11.4 Testes

- [x] **12.0 — Tela nova "Lançar as discursivas", aberta da Prova no papel e do "Faltam N" do Aprovar**
  - [x] 12.1 A rota nova e a tela: `fieldset` por critério, "Em branco", a devolutiva com o teto, "Salvar e ir para o próximo aluno", o último aluno e o lote vazio
  - [x] 12.2 O erro do salvar no item; carregando e falha do `GET`
  - [x] 12.3 Aprovar: "Faltam N discursivas" leva à tela; o resumo do papel
  - [x] 12.4 `docs/interface.md`; o roteiro da demonstração conferido contra `e2e/roteiro-da-demonstracao.spec.ts`
  - [x] 12.5 Testes

- [x] **13.0 — Tela do aluno: o resultado da discursiva no papel**
  - [x] 13.1 O resultado com `texto` nulo, o nível, a devolutiva; em branco; nenhum "0 de 0"
  - [x] 13.2 `docs/interface.md`
  - [x] 13.3 Testes

- [x] **14.0 — Amostras da rubrica do cartão e da discursiva com página, no Ollama local**
  - [x] 14.1 As duas amostras, escritas por um subagente em contexto limpo e revisadas pelo `pedagogia-reviewer`
  - [x] 14.2 As duas linhas em `amostras.ts` e o julgamento (a eliminatória e os limiares da §7)
  - [x] 14.3 (adiada pelo Joaquim em 15/12 para a primeira avaliação; item no `TODO.md`) A rodada no Ollama local, 3 execuções; o resultado e os tokens em `avaliacao.md`. Passando de 6.000, o peso sobe aqui (`packages/shared`, com a …
  - [x] 14.4 Testes

## Dependências e paralelismo

| Tarefa | Depende de | Pode correr em paralelo com |
|---|---|---|
| 1.0 | — | — |
| 2.0 | 1.0 | 5.0, 6.0, 7.0 |
| 3.0 | 2.0 | 5.0, 6.0, 7.0 |
| 4.0 | 3.0 | 5.0, 6.0, 7.0, 14.0 |
| 5.0 | 1.0 | 2.0, 3.0, 4.0, 9.0 |
| 6.0 | 5.0 | 2.0, 3.0, 4.0, 9.0, 14.0 |
| 7.0 | 6.0 | 2.0, 3.0, 4.0, 9.0, 14.0 |
| 8.0 | 4.0, 7.0 | 9.0, 14.0 |
| 9.0 | 4.0 | 5.0, 6.0, 7.0, 8.0, 14.0 |
| 10.0 | 8.0, 9.0 | 14.0 |
| 11.0 | 6.0, 10.0 | 14.0 |
| 12.0 | 8.0, 11.0 | 14.0 |
| 13.0 | 8.0, 12.0 | 14.0 |
| 14.0 | 3.0 | 4.0, 6.0, 7.0, 8.0, 9.0, 10.0, 11.0, 12.0, 13.0 |

Três linhas depois do tronco. **O tronco** (1.0) leva todos os contratos de `packages/shared` que as duas metades leem e a
0077. **A do Assistente** (2.0 → 3.0 → 4.0) corre em fila: as três mexem em `packages/core/src/ia/tasks/`, e a 3.0 traz a
0078 e `TAREFAS_DE_IA`. **A do papel** (5.0 → 6.0 → 7.0) corre em fila ao lado dela: as três mexem em
`apps/api/src/atividade/prova-no-papel/`, e nenhuma toca `packages/shared`, migration nem documento que a outra linha edita.
Por isso as linhas do `docs/lgpd.md` do papel (62, 64, a da correção e da resposta) e o runbook "Voltar o código depois da
F6f" ficam na **8.0**, que espera a 4.0 e a 7.0. **As telas** (9.0 a 13.0) correm em fila, porque todas editam o
`docs/interface.md`; a 10.0 leva o core, a API e a tela da Conversa, e espera a 8.0 pelo runbook. A 14.0 roda no Ollama
local ao lado de tudo depois da 3.0.

São 14 tarefas, duas acima da meta. O corte em duas specs seria **Assistente** (2.0, 3.0, 4.0, 9.0, 10.0, 14.0) e
**Papel** (5.0, 6.0, 7.0, 8.0, 11.0, 12.0, 13.0), cada uma com o seu pedaço do tronco. A recomendação é não cortar: as três
linhas já correm as duas metades juntas, e o corte somaria um segundo tronco, uma segunda validação e uma segunda retro,
sem encurtar o caminho.

## Critério de pronto da funcionalidade

Do `ROADMAP.md` (F6f) e do PRD §2: o professor gera discursiva e rubrica com a IA a partir do material, e aplica, lança e
aprova a discursiva no papel, sem que a IA corrija, avalie ou chegue a um texto de aluno (D55). Em detalhe:

- A atividade gera até 3 discursivas com rubrica e a página entregue, dentro do peso (2.0); a rubrica do cartão sai com
  os níveis do professor, e a que aponta texto de aluno é reprovada (3.0, 4.0)
- O pedido de rubrica na conversa não chama o modelo (10.0), e o pedido de julgar texto de aluno segue recusado (4.0, 10.0)
- `gerar_rubrica` declara texto de aluno (D62), e `consumo_ia` não guarda entrada nem saída dela (3.0)
- A sentinela de ponta a ponta inclui as duas gerações, e a guarda `discursiva-fora-da-ia` aceita só `prova-no-papel/`
  (4.0, 7.0)
- No papel, as discursivas saem numa folha à parte, sem nome, nos limites do PDF, com a medida registrada (5.0)
- O lote no papel só aprova com as discursivas lançadas, pelo gatilho e pela rota, com `cega: false` no registro (1.0, 8.0)
- O aluno lê nível e devolutiva da versão aprovada, sem texto, e o arquivo do titular os traz (8.0, 13.0)
- `docs/lgpd.md` (3.0, 4.0, 8.0), o runbook com "Se a 0078 falhar no deploy" (3.0) e "Voltar o código depois da F6f"
  (8.0, 10.0), os `VALIDATE` no `TODO.md` (3.0), o `docs/infra.md` (3.0)
- As amostras e o peso 5 ficam para a primeira rodada da avaliação (Joaquim, 15/12: sem servidor de modelo na 14.0): os
  limiares do `cenarios.md` §7 e os tokens no teto, na rodada do Ollama local ou do finalista da D37, a que vier antes
  (`TODO.md`, item da 14.3). A 14.0 entregou as linhas, as medidas e a recusa com o cartão (14.2c)
- O roteiro da demonstração conferido passo a passo contra `e2e/roteiro-da-demonstracao.spec.ts` na 9.0 (o rótulo
  "Atividade") e na 12.0 (Aprovar)
