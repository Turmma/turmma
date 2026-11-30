# Tarefas — Prova no papel (F6b)

**PRD:** `prd.md` · **Tech Spec:** `techspec.md` · **Cenários:** `cenarios.md` · **Revisão da spec:** `revisao-spec.md` (aprovada, rodada 7)
<!-- Quantas estão concluídas não se escreve aqui: `node tools/processo/estado.ts` conta pela lista. -->

Lista mostrada ao Joaquim às 03:19 de 29/11/2026, com o corte em duas specs (abaixo). 19 tarefas: passa de 12, e a
recomendação foi manter uma spec só, com as telas e o leitor em linhas ao lado da API.

## Lista

- [x] **1.0 — O banco aceita a prova no papel e recusa o inválido, e a rotina das vencidas não a toca**
  - [ ] 1.1 Migration `0070_prova_no_papel` e o schema Drizzle (techspec §3)
  - [ ] 1.2 Classificação, expurgo, arquivo do titular e as exceções do `architecture.test.ts`; `docs/modelo-de-dados.md`
  - [ ] 1.3 As consultas das vencidas filtram `online_objetiva`; `encerrarPeloLimite` dá `nao_aplicavel`
  - [ ] 1.4 Runbook "Voltar o código da prova no papel"
  - [ ] 1.5 k6 da prova online com a 0070
  - [ ] 1.6 Testes: os checks e os gatilhos, a rotina, o titular e a carga

- [x] **2.0 — O professor aplica no papel com 1 a 4 versões, e cada aluno ativo recebe a folha**
  - [x] 2.1 Contratos da §4, `folha.ts`, `ENVIOS_DA_TENTATIVA` com `papel`, `anuladas` opcional e a matriz de permissão
  - [x] 2.2 Dependências novas, com versão fixa
  - [x] 2.3 `aplicar` no papel: validações, versões, distribuição e folhas na mesma transação; o código de 60 bits
  - [x] 2.4 `PATCH /janela` só sem tentativa; tempo adicional e extensão recusados no papel
  - [x] 2.5 Testes: RF1, feriado, corridas "janela × leitura" e "aplicar duas vezes", schemas e matriz

- [x] **3.0 — Lista das folhas e reimpressão: o código antigo deixa de valer, e quem entrou depois ganha a primeira folha**
  - [x] 3.1 Módulo `prova-no-papel`, o alcance da §6 e `GET /papel/folhas` com as contagens
  - [x] 3.2 `POST …/reimpressao`, com a primeira folha por `ON CONFLICT`
  - [x] 3.3 Testes: RF4, RF14, isolamento (§2), corridas de reimpressão
  - [x] 3.4 (a 3.5 do `3_task.md`) Decisões do Arquiteto de 29/11: a `0071`, versões distintas, a extensão do papel encerrada, `versoes` em `acoes.ts`

- [x] **4.0 — O PDF dos cadernos e das folhas, sem gabarito, com o QR opaco e o limite por instância, usuário e escola**
  - [x] 4.1 `cadernos-em-pdf.ts`, cedendo o event loop entre alunos
  - [x] 4.2 `GET …/papel/cadernos.pdf` com os três limites e a devolução das vagas
  - [x] 4.3 Métricas; medida de dois PDFs de 45 alunos
  - [x] 4.4 Testes: RF2, RF3, corridas do PDF

- [x] **5.0 — A leitura grava pelo código, com origem e autor; ler de novo não duplica, e a troca é auditada**
  - [ ] 5.1 `PUT …/papel/leituras/:codigo`: da posição do caderno à numeração original, na ordem de travas da §7c
  - [ ] 5.2 Mesmas marcas, nada muda; outras, `409` com as marcas gravadas; `substituir` audita
  - [ ] 5.3 Testes: RF6, RF7, RF8, RF11 na API; corridas de leitura

- [x] **6.0 — O professor lança à mão e desfaz as respostas de um aluno**
  - [ ] 6.1 `PUT` e `DELETE …/papel/alunos/:alunoId/respostas`, com a folha ativa exigida
  - [ ] 6.2 A auditoria de `respostas_desfeitas` e do manual por cima
  - [ ] 6.3 Testes: RF12 na API; corridas do manual e do desfazer

- [x] **7.0 — Encerrar corrige cada aluno pelo gabarito da versão dele, e o lote diz como cada resposta entrou**
  - [x] 7.1 O encerrar do papel, com o `set_config` e a ordem de travas
  - [x] 7.2 Anulada é erro; `anuladas` por questão; destaques
  - [x] 7.3 A origem no `GET /correcao` e as contagens no registro da validação
  - [x] 7.4 Testes: RF15, RF16, função suspensa, corridas com o encerrar

- [x] **8.0 — O Tutor da turma trava só no dia e no horário da prova no papel**
  - [x] 8.1 `#quemTrava` com a prova no papel, sem `limite_base_em`
  - [x] 8.2 Testes

- [x] **9.0 — Segunda chamada no papel: só quem ficou sem folha, com versões novas e folhas só dos convocados**
  - [x] 9.1 `segunda-chamada` no papel; o alcance pelo convocado
  - [x] 9.2 Testes: RF18, isolamento do não convocado

- [x] **10.0 — As rotas do aluno ficam mudas até a aprovação, e depois mostram o resultado sem versão nem origem**
  - [x] 10.1 `comecar`, `tempo`, `respostas`, `enviar`, `saidas-da-aba` e `prova` no papel
  - [x] 10.2 `prova` e `meu-diagnostico` depois da aprovação; a lista do aluno
  - [x] 10.3 Testes: RF17 na API

- [x] **11.0 — Tela de aplicar: "No papel", o dia, o horário e as versões**
  - [x] 11.1 `AplicacaoDoArtefato.tsx`
  - [x] 11.2 `docs/interface.md` e o roteiro da demonstração conferido
  - [x] 11.3 Testes

- [x] **12.0 — Painel no papel: contagens, lista, imprimir e reimprimir**
  - [x] 12.1 O painel ao lado de "Na turma"; estados e textos do `cenarios.md` §5
  - [x] 12.2 Imprimir os cadernos e reimprimir um aluno, com os estados do PDF
  - [x] 12.3 `docs/interface.md` 1.9 (nova): as telas do professor na prova no papel
  - [x] 12.4 Testes

- [x] **13.0 — Lançar à mão e desfazer, por aluno, no painel**
  - [x] 13.1 Lançamento à mão na folha de baixo, na numeração do caderno
  - [x] 13.2 Desfazer com confirmação
  - [x] 13.3 Testes

- [x] **14.0 — O leitor da folha num Web Worker, provado no conjunto gerado**
  - [ ] 14.1 Leitor: homografia, faixas, QR pelo `jsqr`, as mensagens do RF9
  - [ ] 14.2 `generateFotoDeTeste` e o conjunto de 200 folhas; a guarda de EXIF
  - [ ] 14.3 O chunk `leitor-folha-*` e o teto de 40 kB
  - [ ] 14.4 Testes: RF8, RF9 na unidade

- [x] **15.0 — Tela de leitura: câmera ou fotos, "Lida: <nome>", e a fila de envio com recuo**
  - [x] 15.1 Tela de foco, câmera e "Escolher fotos", com o aviso da galeria
  - [x] 15.2 Fila de envio só em memória: até 4, recuo com variação
  - [x] 15.3 Testes: RF5, RF6, RF7, RF13, câmera negada, transferido

- [x] **16.0 — Conferência da dúvida e as duas leituras do `409`**
  - [ ] 16.1 Conferência com o recorte; a folha não sai com dúvida
  - [ ] 16.2 As duas leituras lado a lado
  - [ ] 16.3 Testes: RF8 e RF11 na tela

- [x] **17.0 — Encerrar no painel, e o lote com a origem e as anuladas**
  - [x] 17.1 "Encerrar e corrigir" com quantos ficam sem folha
  - [x] 17.2 `Aprovar.tsx`: lida, conferida, à mão; anuladas por questão; `docs/interface.md`
  - [x] 17.3 Testes

- [x] **18.0 — A tela do aluno na prova no papel, e o caminho feliz de ponta a ponta**
  - [x] 18.1 `ProvaNoPapel` antes da aprovação; o resultado depois, sem `comecar`
  - [x] 18.2 `docs/interface.md` §2 e o roteiro da demonstração conferido
  - [x] 18.3 Testes: RF17 na tela; o e2e `chromebook` do `cenarios.md` §7

- [x] **19.0 — O leitor calibrado nas 18 folhas reais, com a taxa declarada e o tempo do RF10**
  - [x] 19.1 O Joaquim imprime, preenche e fotografa as folhas (`cenarios.md` §3): 18 das 24, decisão de 30/11
  - [x] 19.2 JPEG sem EXIF, recortado, e o JSON das letras do papel
  - [x] 19.3 Calibração das constantes, nunca abaixo de 0,60
  - [x] 19.4 Testes: a taxa nas reais; a medida do RF10

## Dependências e paralelismo

| Tarefa | Depende de | Pode correr em paralelo com |
|---|---|---|
| 1.0 | — | — |
| 2.0 | 1.0 | — |
| 3.0 | 2.0 | 8.0, 11.0, 14.0 |
| 4.0 | 3.0 | 8.0, 11.0 |
| 5.0 | 4.0 | 8.0, 11.0, 12.0, 14.0 |
| 6.0 | 5.0 | 8.0, 11.0, 12.0, 14.0, 15.0 |
| 7.0 | 6.0 | 8.0, 11.0, 12.0, 13.0, 14.0, 15.0, 16.0 |
| 8.0 | 2.0 | 3.0, 4.0, 5.0, 6.0, 7.0, 9.0, 11.0, 12.0, 13.0, 14.0, 15.0, 16.0 |
| 9.0 | 7.0 | 8.0, 10.0, 13.0, 14.0, 15.0, 16.0, 17.0 |
| 10.0 | 7.0 | 9.0, 13.0, 14.0, 15.0, 16.0, 17.0 |
| 11.0 | 2.0 | 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 14.0 |
| 12.0 | 4.0 | 5.0, 6.0, 7.0, 8.0, 14.0 |
| 13.0 | 6.0, 12.0 | 7.0, 8.0, 9.0, 10.0, 14.0, 15.0 |
| 14.0 | 2.0 | 3.0, 5.0 a 13.0 |
| 15.0 | 5.0, 12.0, 14.0 | 6.0, 7.0, 8.0, 9.0, 10.0, 13.0 |
| 16.0 | 15.0 | 7.0, 8.0, 9.0, 10.0 |
| 17.0 | 7.0, 13.0 | 9.0, 10.0 |
| 18.0 | 10.0, 16.0, 17.0 | 19.0 |
| 19.0 | 4.0, 14.0 | 5.0 a 13.0, 15.0 a 18.0 |

A 4.0 e a 14.0 não correm juntas: as duas registram um desvio da §11 em `docs/arquitetura.md`. As tarefas de API (2.0 a
7.0) correm em série: mexem no mesmo módulo `apps/api/src/atividade/prova-no-papel/`. O
`docs/interface.md` é editado só pela 11.0, 12.0, 17.0 e 18.0; a 13.0, a 15.0 e a 16.0 conferem a seção 1.9 que a
12.0 escreve, e a diferença vira divergência.

## Subagentes por tarefa

| Tarefa | Subagentes obrigatórios |
|---|---|
| 1.0 | `tenancy-guardian`, `privacy-guardian`, `infra-guardian` |
| 2.0 | 1.0 | — |
| 3.0 | 2.0 | 8.0, 11.0, 14.0 |
| 4.0 | 3.0 | 8.0, 11.0 |
| 5.0 | `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer` |
| 6.0 | `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer` |
| 7.0 | `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian` |
| 8.0 | `conformidade-reviewer`, `infra-guardian` |
| 9.0 | `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer` |
| 10.0 | `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer` |
| 11.0 | `privacy-guardian`, `frontend-reviewer` |
| 12.0 | `privacy-guardian`, `frontend-reviewer` |
| 13.0 | `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer` |
| 14.0 | 2.0 | 3.0, 5.0 a 13.0 |
| 15.0 | `privacy-guardian`, `infra-guardian`, `frontend-reviewer` |
| 16.0 | `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer` |
| 17.0 | `conformidade-reviewer`, `frontend-reviewer` |
| 18.0 | `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer` |
| 19.0 | `privacy-guardian` |

`test-engineer` e `revisor-geral` em todas. Nenhuma chama modelo: sem `llm-integrator` nem `pedagogia-reviewer`.

## O corte em duas specs, se o Joaquim preferir

- **F6b-1, prova no papel com lançamento à mão:** 1.0 a 4.0, 6.0 a 13.0, 17.0, 18.0. A 6.0 passa a criar a gravação com
  origem e autor que a 5.0 cria hoje.
- **F6b-2, leitura por foto:** 5.0, 14.0, 15.0, 16.0, 19.0.

Não recomendado: a F6b-1 pousaria sem o objetivo do PRD (§2), a leitura por foto.

## Critério de pronto da funcionalidade

Do `ROADMAP.md` (F6b), detalhado:

- O professor aplica no papel com 1 a 4 versões; cada aluno ativo recebe uma por sorteio equilibrado (RF1; 2.0, 11.0)
- O PDF traz caderno e folha de cada aluno, sem gabarito, explicação nem versão; o QR leva só o código opaco (RF2, RF3; 4.0)
- A reimpressão troca o código e o antigo deixa de valer (RF4; 3.0, 12.0)
- A leitura roda no navegador e a imagem não sai do aparelho: nenhuma rota aceita imagem, nada no armazenamento do
  navegador (RF6, D89; 5.0, 15.0)
- Nenhuma letra duvidosa entra sem conferência; ao menos 90% das folhas boas saem sem ela no conjunto gerado, e no
  real, a 3072 px, a taxa medida e declarada, 7 das 14 (RF8, decisões de 30/11; 14.0, 16.0, 19.0); uma folha em até 2 s no celular e 4 s no Chromebook (RF10; 19.0)
- A folha que não é desta prova tem uma resposta só (RF7; 5.0, 15.0); ler de novo não duplica (RF11; 5.0, 16.0)
- Lançar à mão corrige igual a ler; desfazer é auditado (RF12; 6.0, 13.0)
- Encerrar corrige pela versão de cada aluno, no lote da prova online, com destaques e o registro da validação com as
  três contagens (RF15, RF16; 7.0, 17.0)
- O aluno não vê nada antes da aprovação, e depois vê o resultado sem versão nem origem (RF17; 10.0, 18.0)
- Segunda chamada no papel só para quem ficou sem folha (RF18; 9.0)
- O Tutor trava só no dia e no horário da prova (8.0); a rotina das vencidas não toca o papel (1.0)
- Nenhum campo guarda nota nem devolutiva de IA: não há modelo no caminho (§8 da Tech Spec)
- O roteiro da demonstração conferido contra `e2e/roteiro-da-demonstracao.spec.ts` na 11.0 e na 18.0
