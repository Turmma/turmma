# Tech Spec — Atenção na turma (F6e)

**PRD:** `tasks/prd-atencao-na-turma/prd.md`
**Status:** rascunho

Decidido pelo Joaquim (04/12/2026), nas perguntas desta Tech Spec: (1) "Precisa de atenção" **sem chave** em `FUNCOES`; (2) a
unidade do "Não enviou" é a **atividade**; (3) a leitura dos sinais (F3) continua com o nome, para o "Ver quem"; (4) o piso de 3
vale também para o acerto de um ponto da evolução, aplicado na API.

## 1. Resumo da abordagem

Três leituras novas, só do professor da turma, sem tabela nova e sem IA: tudo é calculado na leitura (PRD §8) a partir do que já
está gravado (`correcao.por_habilidade` de lote `aprovada`, `tentativa_atividade.enviada_em`, `vinculo`, `contestacao_de_questao`).
A regra da D88 é uma função pura só (`packages/core`), usada pelas três. Hoje deixa de ler `/desempenho`, que traz nome.

**A atividade** (decisão 2): o artefato original (`coalesce(artefato.origem_id, artefato.id)`) aplicado à turma. Junta a original,
as versões adaptadas e as segundas chamadas. É a unidade do "Não enviou", da contagem de atividades da D88 e de cada ponto da
evolução. O título é o do original; a data, a menor `aplicada_em` fora das segundas chamadas.

## 2. Módulos afetados

| Módulo | Novo ou alterado | O quê |
|---|---|---|
| `packages/shared/src/atividade/atencao.ts` | novo | os três contratos, `MINIMO_DE_ATIVIDADES_NA_HABILIDADE` (2), `MINIMO_DE_QUESTOES_NA_HABILIDADE` (4), `PISO_DA_TELA_PROJETADA` (3), `contagemProjetadaSchema` |
| `packages/shared/src/permissao/matriz.ts` | alterado | recurso `atencao_na_turma`, ações `ler`, `ler_ficha`, `ler_evolucao`: professor `turma_vinculada`; coordenação, rede e aluno `nunca` |
| `packages/core/src/atividade/atencao.ts` | novo | `abaixoDaMetade`, `atividadesDevidas`, `pisoDeTres` (§5) |
| `apps/api/src/atividade/atencao/` | novo | controller, service, repository das três rotas; o alcance reaproveita `DesempenhoRepository.disciplinasDaProfessora` |
| `apps/web/src/areas/professor/turmas/` | alterado | Alunos (lista e ficha), Hoje (evolução e piso), `sinais.ts` (piso) |
| `docs/aia/diagnostico-por-habilidade.md`, `docs/aia/sinais-e-alertas.md` | alterado | RF6 e a pergunta 10.1 do PRD (§7b) |

## 3. Modelo de dados

Nenhuma tabela, coluna ou migration. Índices: os de hoje bastam (§7c).

## 4. API

| Método | Rota | Papel | Saída |
|---|---|---|---|
| GET | `/v1/turmas/:id/atencao` | professor | `alunos[]` em ordem de nome (e id): `alunoId`, `nome`, `motivos[]` |
| GET | `/v1/turmas/:id/alunos/:alunoId/ficha` | professor | `aluno` (id, nome), `saiuDaTurma`, `desde` (início do vínculo), `porHabilidade[]` (habilidade, acertos, total, `atividades[]` com id, título, data, acertos, total), `entregas[]`, `motivos[]`, `contestacoes[]` |
| GET | `/v1/turmas/:id/evolucao` | professor | `lotesAprovados`, `porHabilidade[]`: habilidade, acertos, total, `alunosAbaixoDaMetade` (contagem projetada), `atividades[]` (id, título, data, `alunosCorrigidos` em contagem projetada; `acertos` e `total` só com 3 ou mais corrigidos) |

- **Motivo**: `{ tipo: 'abaixo_da_metade', habilidade, acertos, total, atividades }` ou `{ tipo: 'nao_enviou', atividadeId, titulo,
  encerradaEm }`. A tela escreve a frase (§9).
- **Entrega** na ficha, por atividade desde `desde`: `enviou` (data), `nao_enviou`, `aberta`; com a correção `aprovada`,
  `esperando_voce` ou nenhuma.
- **Contestação** na ficha: atividade, questão, alternativa marcada, `situacao` (`situacaoDaContestacao`, F6d), datas. Sem
  justificativa nem quem decidiu.
- **Contagem projetada**: `0`, um inteiro ≥ 3, ou `'menos_de_3'`. Nenhum campo de `/evolucao` leva id ou nome de aluno; o schema é
  estrito.
- Tetos: 200 alunos (o do desempenho), 200 atividades, 60 habilidades, 700 contestações (as abertas primeiro), com `truncada`.
- `Cache-Control: no-store` nas três. Código de erro novo: nenhum.

## 5. Fluxo

**Alcance antes de tudo**: escola e ano em curso do contexto; o professor da sessão com vínculo `confirmado` na turma (as
disciplinas dele ali, `disciplinasDaProfessora`); lista vazia é `NAO_ENCONTRADO`. Tudo abaixo só conta atividade dessas disciplinas
(RF5) e só lote `aprovada` (o `substituida` fica fora, e o aprovado anterior vale até a nova aprovação: PRD §7, borda 5).

1. **Fatos** (uma transação `repeatable read, read only`, para os números fecharem entre si):
   (a) acerto por aluno, habilidade e atividade: `jsonb_to_recordset(correcao.por_habilidade)` em lote `aprovada`, como o
   `acertosPorAlunoEHabilidade` de hoje, agrupado também pela atividade; (b) as aplicações da turma nas disciplinas, com estado,
   `aplicada_em`, `segunda_chamada_de` e a atividade; (c) as tentativas enviadas por aluno e atividade; (d) os alunos com o início
   do vínculo de aluno (`decidido_em` do vínculo `confirmado` atual na turma).
2. **`abaixoDaMetade`** (D88): por aluno e habilidade com código, soma de acertos e de questões e atividades distintas; vale com
   `atividades ≥ 2`, `total ≥ 4` e `acertos × 2 < total`. A questão sem habilidade não é habilidade e não entra.
3. **`atividadesDevidas`**: a atividade é devida pelo aluno quando alguma aplicação dela fora das segundas chamadas foi aplicada
   em ou depois de `desde`, e nenhuma aplicação dela fora das segundas chamadas está aberta. "Não enviou" é devida sem tentativa
   enviada em aplicação nenhuma dela (a segunda chamada aberta não tira o motivo; enviada, tira: PRD §7, borda 1).
4. **Atenção**: os alunos com vínculo `confirmado` agora e usuário ativo que têm ao menos um motivo. Quem saiu não aparece.
5. **Ficha**: o aluno tem de ter vínculo de aluno nesta turma no ano em curso. Com o `confirmado` e usuário ativo, a ficha
   inteira; só com `encerrado` (transferido), ou desativado, `saiuDaTurma: true`, `aluno` e o resto vazio, sem número (regra 20,
   item 5, como "Por aluno"). Sem vínculo nesta turma, `NAO_ENCONTRADO`, também o aluno de outra turma da mesma professora.
6. **Evolução**: a soma por habilidade e por atividade **dos alunos na turma agora**, como o desempenho. `alunosAbaixoDaMetade`
   usa o mesmo `abaixoDaMetade`. `pisoDeTres` em toda contagem de alunos; o ponto com menos de 3 corrigidos sai sem acertos.
7. Sem fila, sem escrita, sem auditoria: é a leitura do professor da própria turma, como `/desempenho` sem finalidade.

## 6. Isolamento

Repository com `requireEscolaId()` e `requireAnoEmCurso()` em toda consulta, e todo `join` pela escola e pelo ano; nenhuma
`@Unscoped`. Teste de isolamento por rota (`cenarios.md` §2): turma e aluno da escola B pelo contexto da A, `NAO_ENCONTRADO` igual
ao inexistente; trocar o `alunoId` por aluno de outra turma; professor de outra disciplina da mesma turma não vê a atividade da
primeira; vínculo encerrado na turma e aberto em outra; a escola sem ano em curso.

## 7. Dado pessoal

| Item | Resposta |
|---|---|
| Campos pessoais tocados | nome do aluno; acerto, entrega e contestação (`trabalho_do_aluno`), só leitura |
| Novos campos | nenhum: "Precisa de atenção" não é gravado. `docs/lgpd.md` ganha só a nota de que é calculado na leitura (o "se a marcação for guardada", de `sinais-e-alertas.md` 1.6) |
| Log | só ids e códigos; nenhum motivo, habilidade com aluno, nem nome |
| Auditoria | nenhuma: leitura do professor da própria turma (regra 20, item 10, só exige a da coordenação) |
| Provedor externo, Tutor, Analista | nada: as leituras não alimentam prompt, memória do Tutor nem indicador de professor |
| Arquivo do titular | nada novo: os fatos já estão nele (tentativa, correção, contestação) |
| Autorização por objeto | §5, alcance e passo 5 |
| DTO | §4; `/evolucao` sem identificador de aluno |

## 7b. Conformidade CNE

Alto risco (perfil acadêmico individual), sem IA e sem autonomia de agente: é regra determinística sobre o que uma pessoa
aprovou e sobre entrega (D88). Não decide nada sobre o aluno: é aviso para o professor olhar (regra 70, item 2). Não usa Tutor,
tempo, saída da aba nem comparação com colegas (regra 70, item 7; D70). A ficha diz de onde vem cada número, e o caminho de
contestação é o da F6d.

**Suspensão (decisão 1):** sem chave. O que sai de lote aprovado continua visível, como o diagnóstico (AIA do diagnóstico, 1.7).

**AIAs (RF6, uma tarefa):** etapas 2 a 6 de `diagnostico-por-habilidade.md`, com a evolução, a ficha e a atenção, o que depende de
advogado marcado **[advogado]**. Em `sinais-e-alertas.md` (pergunta 10.1 do PRD: é **revisão**, não requisito novo): o item 6 de
1.4 deixa de dizer "e de onde o aluno travou" (a D88 tirou o Tutor), o ponto 3 de 1.7 fecha com a decisão 1, e 1.6 diz que não há
marcação gravada.

## 7c. Carga e falha

| Item | Resposta |
|---|---|
| Caminho quente | nenhum: leitura do professor, fora da sala e da prova |
| Carga | uma leitura por abertura de aba; `/evolucao` sem releitura sozinha (`staleTime` de 60 s), ao lado dos sinais de 15 s |
| Limite | o por usuário de hoje; sem rota de escrita |
| Corridas | nenhuma trava: só leitura, numa transação `repeatable read` |
| Medida | a tarefa da atenção mede a turma de 45 alunos com 40 atividades de 20 questões; acima de 500 ms, `EXPLAIN` e índice começando por `(escola_id, …)` |
| Migration e volta | nada gravado; a volta do código é segura |
| Dependência cai | banco: erro com "Tentar de novo"; a falha de uma leitura não tira as outras da aba |
| Prazo ou conexão | leitura sem efeito: a tela relê |
| Métrica | nenhuma nova |

## 8. Uso de IA

Nenhum.

## 9. Frontend

Medidas e peças: `docs/interface.md` 1.7, que a tarefa de cada tela atualiza.

- **Alunos › "Precisam de atenção"**, acima de "Por aluno": a frase da regra ("Quem acertou menos da metade numa habilidade, em
  ao menos 2 atividades e 4 questões dela, ou não enviou uma atividade que já encerrou. Só das correções que você aprovou."), e
  um item por aluno, em ordem de nome: o nome (botão que abre a ficha) e cada motivo em texto ("Abaixo da metade em EF07MA01: 3
  de 8, em 2 atividades"; "Não enviou: Prova de frações"). Sem cor de erro, sem número de posição. Vazio: "Ninguém precisa de
  atenção agora", com a regra. Erro com "Tentar de novo", sem tirar "Por aluno".
- **Ficha do aluno**: `Sheet` (folha de baixo a 360 px), aberta pelo nome em "Precisam de atenção" e em "Por aluno". **Fica no
  estado da página, nunca no endereço** (regra 50, item 7). Seções: por que está em atenção; por habilidade, com cada atividade
  ("Prova de frações, 12/11: 2 de 4"); o que enviou desde `desde`; contestações. Uma linha diz de onde vêm os números ("Das
  correções que você aprovou, nas suas disciplinas, desde que o aluno entrou na turma"). Saiu da turma: só "Saiu da turma".
- **Hoje › "Acerto por habilidade"** lê `/evolucao`: a barra de hoje e, recolhido, "Atividade a atividade". O ponto sem acerto diz
  "Menos de 3 alunos corrigidos".
- **Piso (RF4)**, por `pisoDeTres` (`packages/shared`): o aviso de atenção humana ("Menos de 3 alunos precisam de um adulto"), as
  falas dos grupos e a contagem abaixo da metade. O painel "Ver quem" e Alunos mostram o número exato.

**De onde vem cada coisa**: a lista e os motivos, `GET …/atencao`; a ficha, `GET …/ficha`; a evolução e o acerto de Hoje,
`GET …/evolucao`; os nomes de "Por aluno" seguem de `/alunos` e `/desempenho`; a atenção humana e os grupos, dos sinais (F3).

**O texto que a mudança desmente**: `sinais.ts` (`tituloDaAtencaoHumana`, `textoDaAtencaoHumana`, `falaDoGrupo`, no singular "1 aluno
travou"), `TurmaHoje.tsx` (`detalheDaHabilidade`), `e2e/professor-tutor.spec.ts:91`, `e2e/professor-turma-aberta.spec.ts:72-73`,
`docs/interface.md` 1.7 (Hoje e Alunos), `docs/roteiro-da-demonstracao.md:248`, `docs/fluxos.md:151` ("e que dois pediram"). Cada
um vai para a tarefa da tela dele.

**Altura**: as três peças moram no painel da aba, que já rola por dentro (casca da turma aberta, RF22 da X3); a ficha rola dentro do
`Sheet`. Nenhuma calcula a própria altura.

## 10. Testes

`cenarios.md`, na mesma pasta: por RF, isolamento e alcance, o piso, as telas e o e2e nos perfis `chromebook` e `celular`.

## 11. Conformidade com as regras

Regras 10 (§5, §6), 20 (§7), 70 (§7b), 40 (`cenarios.md`), 80 (§7c) e 50 (§9). Sem desvio.

## 12. Premissas não verificadas

⚠️ NÃO VERIFICADO: as três leituras abaixo de 500 ms na turma de 45 alunos com 40 atividades. A tarefa da atenção mede (§7c).

## 13. Riscos técnicos

- **A versão adaptada aplicada à turma inteira** (AIA da adaptação, 1.8, item 7): com a atividade como unidade, quem fez só a
  adaptada não aparece em "Não enviou", e quem não fez nenhuma aparece uma vez. Se o destino da adaptada mudar, a regra continua.
- **Vitrine incoerente** (validação da F6d, menor): a tarefa de Alunos semeia duas atividades aprovadas e uma encerrada sem envio
  para a foto mostrar a lista com dado.
