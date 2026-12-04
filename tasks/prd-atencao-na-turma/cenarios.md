# Cenários — Atenção na turma (F6e)

> Acompanha `techspec.md`. Cada linha diz o teste, a camada e a mutação que o derruba. Os nomes de arquivo são os prováveis; a
> tarefa fixa o caminho. Precedentes: `apps/api/test/atividade.fixture.ts` (`criarAtividade`, `criarVersaoAdaptada`,
> `aplicarAtividade`, `responderProva`, `encerrarAtividade`, `aprovarOLote`, `semearLote`, `corrigirGabaritoNoBanco`; a segunda
> chamada pela rota `segundaChamada`), `apps/api/src/atividade/atividade-isolamento.int.test.ts:161` (o desempenho: outra escola,
> outra turma, outra disciplina), `apps/api/src/atividade/segunda-chamada.int.test.ts:415` e `:425` (a escola sem ano em curso; o
> repository com a escola ou o ano trocados), `apps/api/test/input-boundary-late-modules.int.test.ts` (o id malformado).
> Nenhum teste dorme nem mede relógio de parede; datas pelo banco (`aplicada_em`, `decidido_em` gravados na semente).

## 1. Por RF

| RF | Cenário | Camada e arquivo | Mutação que o derruba |
|---|---|---|---|
| RF1 | `abaixoDaMetade`: 3 de 8 em 2 atividades, sim; 3 de 8 em **1** atividade, não; 1 de 3 em 2 atividades (3 questões), não; 2 de 4 em 2, não (metade não é abaixo); 1 de 4 em 2, sim | unidade, `packages/core/src/atividade/atencao.test.ts` | trocar `atividades ≥ 2` por `≥ 1`; `total ≥ 4` por `≥ 3`; `<` por `<=` |
| RF1 | A questão sem habilidade (`codigo` nulo) com 0 de 6 em 3 atividades não vira motivo | unidade | tirar o filtro do código nulo |
| RF1 | Dois lotes aprovados em EF07MA01 (2 questões cada), aluno com 1 de 4: na lista, com o motivo `abaixo_da_metade` (acertos 1, total 4, atividades 2); colega com 3 de 4, fora | integração, `apps/api/src/atividade/atencao/atencao.int.test.ts` | contar por questão e não por atividade; somar a turma em vez do aluno |
| RF1 | Um lote aprovado e outro **pendente** na mesma habilidade: o aluno com 0 de 4 não aparece (1 atividade aprovada) | integração | filtrar `estado in ('aprovada','pendente')` |
| RF1 | Atividade encerrada sem tentativa enviada: `nao_enviou`, com título e `encerradaEm`; com tentativa enviada e lote ainda pendente: não é motivo | integração | `nao_enviou` por ausência de correção aprovada |
| RF1 | Faltou à original (encerrada), convocado à segunda chamada **aberta**: segue `nao_enviou`; enviou na segunda chamada: sai (PRD §7, borda 1) | integração | tirar a segunda chamada da atividade |
| RF1 | Original encerrada e versão adaptada encerrada na turma; o aluno enviou só a adaptada: sem `nao_enviou` (decisão 2) | integração | atividade = aplicação, e não o original |
| RF1 | A original encerrada e a adaptada ainda aberta: ninguém tem `nao_enviou` dela | integração | ignorar a adaptada aberta em `atividadesDevidas` |
| RF1 | Aluno que chegou depois (`decidido_em` posterior à `aplicada_em`): a atividade não vira `nao_enviou`; a aplicada depois dele, sim (PRD §7, borda 4) | integração | comparar com o `criado_em` da turma, ou não comparar |
| RF1 | Ordem de nome, com dois alunos do mesmo nome (desempate por id); nenhum campo de posição, média ou cor no contrato (schema estrito) | integração e unidade (schema) | ordenar por quantidade de motivos |
| RF1 | Transferido no meio do ano (vínculo `encerrado`, outro `confirmado` em outra turma): fora da lista da turma antiga (PRD §7, borda 2) | integração | ler vínculo sem filtrar `confirmado` |
| RF2 | Ficha: por habilidade, cada atividade com acertos e total, em ordem de data; as entregas desde `desde`; os motivos iguais aos da lista para o mesmo aluno | integração, `ficha.int.test.ts` | montar os motivos por outra função que a da lista |
| RF2 | Ficha sem média, colegas nem Tutor: o schema estrito recusa campo a mais; nenhum dado de `sinal_tutor` nem de `mensagem_tutor` é lido (o repository não os importa) | unidade (schema) e leitura (`revisor-geral`) | somar campo `media` |
| RF2 | Contestações do aluno nas atividades da professora, com a `situacao` (`aceita_esperando` com recorrigido pendente); sem `justificativa` de outro aluno nem `decidida_por` | integração | ler a contestação de outra turma; expor `decidida_por` |
| RF2 | Transferido: `saiuDaTurma: true`, listas vazias, sem número | integração | devolver a ficha inteira do vínculo encerrado |
| RF2 | Aluno de outra turma da mesma professora: `NAO_ENCONTRADO`, igual ao inexistente | integração | conferir só a escola |
| RF2 | Gabarito corrigido, recorrigido pendente: a ficha e a lista leem o aprovado anterior; aprovado o novo, leem o novo uma vez só (PRD §7, borda 5) | integração (`corrigirGabaritoNoBanco`, `aprovarOLote`) | somar `substituida` |
| RF3 | `/evolucao`: por habilidade e por atividade, a soma dos alunos na turma agora; a segunda chamada somada à original | integração, `evolucao.int.test.ts` | ponto por aplicação |
| RF3 | O corpo de `/evolucao` não contém id nem nome de nenhum aluno da semente (busca no JSON pelos ids e nomes); schema estrito | integração e unidade | devolver `alunos` |
| RF3 | Hoje não pede `/desempenho` (a tela monta só com `/evolucao`, os sinais e as atividades) | unidade, `TurmaHoje.test.tsx` | manter a leitura antiga |
| RF4 | `pisoDeTres`: 0 → 0; 1 e 2 → `menos_de_3`; 3 → 3 | unidade, `packages/shared` | `< 2` no lugar de `< 3` |
| RF4 | Ponto com 2 corrigidos: `alunosCorrigidos: 'menos_de_3'` e sem `acertos`/`total`; com 3, os números | integração | aplicar o piso só na tela |
| RF4 | Hoje: 2 alunos com atenção humana → "Menos de 3 alunos precisam de um adulto"; grupo de 2 que travaram → "Menos de 3 alunos travaram…"; no "Ver quem", os 2 nomes | unidade (`sinais.test.ts`) e `TurmaHoje.test.tsx` | usar o número cru no título |
| RF5 | Professora de Matemática e de Física na mesma turma: Física não vê a atividade de Matemática na lista, na ficha nem na evolução; a professora das duas vê as duas | integração | `disciplinas = 'todas'` para professor |
| RF6 | AIA do diagnóstico com as etapas 2 a 6 preenchidas ou marcadas **[advogado]**; `sinais-e-alertas.md` 1.4 item 6, 1.6 e 1.7 ponto 3 revistos | leitura (`conformidade-reviewer`) | — |

## 2. Isolamento e alcance

Para as três rotas, cada caso responde `NAO_ENCONTRADO` igual ao id inexistente, e o teste confere que a mutação indicada o deixa
vermelho.

| Caso | Mutação |
|---|---|
| Turma da escola B pelo token da A | tirar `requireEscolaId()` do repository |
| No repository, os ids da B com o contexto da A, e o id certo com o ano trocado: nada (precedente `segunda-chamada.int.test.ts:425`) | tirar o `eq` do ano |
| Professora com vínculo encerrado na turma e aberto em outra | ler vínculo sem `estado = 'confirmado'` |
| Vínculo `pendente` ou `contestado` na turma | idem |
| Escola sem ano em curso | `requireAnoEmCurso()` trocado pelo último ano |
| Ficha: `alunoId` de outra turma, de outra escola, de professor e inexistente | conferir só o vínculo da professora |
| Coordenação e aluno nas três rotas: a guarda recusa (`nunca` na matriz) | dar `nominal_auditado` à coordenação |
| `:id` e `:alunoId` malformados: `NAO_ENCONTRADO` pelo `IdPipe` | `ParseUUIDPipe` cru |

## 3. Corridas

Nenhuma escrita. Um caso só: os números de `/atencao` e da ficha do mesmo aluno, lidos com uma aprovação entre as consultas
(`WriteBlockTrigger` segurando a aprovação até a primeira consulta terminar), fecham entre si: a ficha diz a mesma soma que o
motivo. Mutação: tirar o `repeatable read`.

## 4. Telas: estados, textos e acessibilidade

| Tela | Estado | O que diz |
|---|---|---|
| Alunos › Precisam de atenção | carregando | "Carregando quem precisa de atenção…" |
| | vazio | "Ninguém precisa de atenção agora", com a frase da regra |
| | erro | a mensagem e "Tentar de novo"; "Por aluno" continua |
| | com dado | nome (botão, nome acessível "Abrir a ficha de <nome>"), motivos em lista, a frase da regra no apoio |
| Ficha | carregando, erro | dentro do `Sheet`, com "Tentar de novo" |
| | saiu da turma | "Saiu da turma", sem número |
| | sem correção aprovada | "Sem correção aprovada nas suas disciplinas", e as entregas |
| | com dado | "Por que está em Precisam de atenção", "Por habilidade", "O que enviou", "Contestações" (vazia: "Nenhuma contestação"), a linha de onde vêm os números |
| Hoje › Acerto por habilidade | ponto pequeno | "Menos de 3 alunos corrigidos" |
| | contagem 1 ou 2 | "Menos de 3 alunos abaixo da metade nesta habilidade" |

- Nenhuma cor de família `erro` nem vermelho nos motivos e nas barras; o motivo é texto.
- O foco volta ao nome que abriu a ficha ao fechar; com o nome fora da tela, ao título da seção.
- A ficha não muda o endereço: recarregar a página fecha a ficha.
- 360 × 800 e 1366 × 768: sem rolagem de lado; alvos de 44 px nos nomes.

## 4b. E2E

`e2e/professor-turma-alunos.spec.ts` (lista, ficha, transferido) e `e2e/professor-turma-aberta.spec.ts` (Hoje com a evolução e o
piso), contra a API real, nos perfis `chromebook` e `celular`. A semente leva duas atividades aprovadas em EF07MA01, uma encerrada
sem envio de um aluno e um aluno transferido.
