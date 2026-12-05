# Tech Spec — Atenção na turma (F6e)

**PRD:** `tasks/prd-atencao-na-turma/prd.md`
**Status:** implementada em 05/12/2026 (aprovada na revisão da spec, rodada 9, `revisao-spec.md`)

Decidido pelo Joaquim (04/12/2026), nas perguntas desta Tech Spec: (1) "Precisa de atenção" **sem chave** em `FUNCOES`; (2) a
unidade do "Não enviou" é a **atividade**; (3) a leitura dos sinais (F3) continua com o nome, para o "Ver quem"; (4) o piso de 3
vale também para o acerto de um ponto da evolução, aplicado na API.

## 1. Resumo da abordagem

Três leituras do professor da turma, sem tabela nem IA, calculadas na leitura (PRD §8). A regra da D88 é uma função pura só (`packages/core`), usada pelas três. Hoje deixa o `/desempenho`, que traz nome.

**A atividade** (decisão 2): o artefato original (`coalesce(artefato.origem_id, artefato.id)`) aplicado à turma. Junta a original,
as versões adaptadas e as segundas chamadas. É a unidade do "Não enviou", da contagem de atividades da D88 e de cada ponto da
evolução. O título é o do original; a data, a menor `aplicada_em` fora das segundas chamadas.

## 2. Módulos afetados

| Módulo | Novo ou alterado | O quê |
|---|---|---|
| `packages/shared/src/atividade/atencao.ts` | novo | os três contratos, `MINIMO_DE_ATIVIDADES_NA_HABILIDADE` (2), `MINIMO_DE_QUESTOES_NA_HABILIDADE` (4), `PISO_DA_TELA_PROJETADA` (3), `contagemProjetadaSchema`, `pisoDeTres` (a tela também usa) |
| `packages/shared/src/permissao/matriz.ts` | alterado | recurso `atencao_na_turma`, ações `ler`, `ler_ficha`, `ler_evolucao`: professor `turma_vinculada`; coordenação, rede e aluno `nunca` |
| `packages/core/src/atividade/atencao.ts` | novo | `abaixoDaMetade`, `atividadesDevidas` (§5); a entrega, `envioDaTentativa`, mora ao lado, em `envio-da-tentativa.ts`, com `venceu`, e `tools/guardas/envio-da-tentativa-unico.test.ts` recusa a cópia em `apps/` |
| `apps/api/src/atividade/atencao/` | novo | as três rotas; o alcance reaproveita `DesempenhoRepository.disciplinasDaProfessora` |
| `apps/web/src/areas/professor/turmas/` | alterado | Alunos (lista e ficha), Hoje (evolução e piso), `sinais.ts` (piso) |
| `docs/aia/` (diagnóstico, sinais), `docs/lgpd.md` | alterado | RF6 e a pergunta 10.1 (§7b); no mapa, "calculado na leitura" e "Saiu da turma" |

## 3. Modelo de dados

Nenhuma tabela, coluna ou migration; os índices de hoje (§7c).

## 4. API

| Método | Rota | Papel | Saída |
|---|---|---|---|
| GET | `/v1/turmas/:id/atencao` | professor | `alunos[]` em ordem de nome (e id): `alunoId`, `nome`, `motivos[]` |
| GET | `/v1/turmas/:id/alunos/:alunoId/ficha` | professor | `aluno` (id, nome), `saiuDaTurma`, `desde` (início do vínculo), `porHabilidade[]` (habilidade, acertos, total, `atividades[]`: id, título, data, acertos, total), `entregas[]`, `motivos[]`, `contestacoes[]` |
| GET | `/v1/turmas/:id/evolucao` | professor | `lotesAprovados`, `porHabilidade[]`: habilidade (`null`, as questões sem habilidade, como hoje, sem `alunosAbaixoDaMetade`), `alunosCorrigidos` e `alunosAbaixoDaMetade` (contagens projetadas), `acertos` e `total` (§5.6), `atividades[]` em ordem de data (id, título, data, `alunosCorrigidos` projetada; `acertos` e `total` só com 3 ou mais corrigidos) |

- **Motivo**: `{ tipo: 'abaixo_da_metade', habilidade, acertos, total, atividades }` ou `{ tipo: 'nao_enviou', atividadeId, titulo,
  encerradaEm }`. A tela escreve a frase (§9).
- **Entrega** na ficha, por atividade desde `desde`: `enviou` (também na aplicação aberta; `enviadaEm` a de `envioDaTentativa`: nula no
  encerramento e no papel, o limite efetivo na vencida); sem entrega, `aberta` se ainda não é devida (§5.3), senão `nao_enviou`
  (com a segunda chamada aberta, inclusive para quem não foi convocado); com a correção `aprovada`, `esperando_voce` ou nenhuma.
- **Contestação** na ficha: atividade, questão, a alternativa que o aluno acha certa, `situacao` (`situacaoDaContestacao`, F6d), datas. Sem
  justificativa nem quem decidiu.
- **Contagem projetada**: `0`, um inteiro ≥ 3, ou `'menos_de_3'`. Nenhum campo de `/evolucao` leva id ou nome de aluno; o schema é
  estrito.
- Tetos, cortados na saída, depois dos motivos, com `truncada`: `/atencao`, 200 alunos; ficha e `/evolucao`, 60 habilidades (por
  código) e as 200 atividades mais recentes (em cada habilidade e em `entregas[]`); ficha, 700 contestações (abertas primeiro).
- `Cache-Control: no-store` nas três. Código de erro novo: nenhum.

**Nomes e nulos que a lista acima não escreve** (fixados na 1.0, em `packages/shared/src/atividade/atencao.ts`): em `entregas[]`,
`atividadeId`, `titulo`, `data`, `situacao` (`enviou`, `nao_enviou`, `aberta`), `enviadaEm` e `correcao` (`aprovada`,
`esperando_voce`, ou `null` para nenhuma); em `contestacoes[]`, `atividadeId`, `titulo`, `questao`, `alternativa`, `situacao`,
`criadaEm`, `decididaEm`. Na ficha, `desde` é `null` quando `saiuDaTurma`, e `porHabilidade[]` aceita `habilidade: null`, a linha
das questões sem habilidade, como no desempenho. Em `/atencao`, o aluno da lista tem ao menos um motivo.

**Fixado na 3.0**, em `apps/api/src/atividade/atencao/`: os motivos de um aluno saem os de habilidade primeiro, na ordem do código, e
depois os de `nao_enviou`, na ordem em que as atividades foram aplicadas. Com mais de uma aplicação fora das segundas chamadas (a
original e a adaptada), o `encerradaEm` do motivo é o encerramento mais tarde entre elas; o da segunda chamada não conta. O início
do vínculo (o fato (d)) é o `decidido_em` do `confirmado` atual e, na linha sem ele (a coluna aceita nulo), o `criado_em`. Em
`/atencao`, o fato (c) não tem recorte de disciplina próprio: lê as tentativas das aplicações que o (b) devolveu.

**Fixado na 4.0**: o limite efetivo só se calcula na tentativa sem `enviada_em`, com limite base, em aplicação aberta, a única em
que ele decide a entrega. As extensões (as das aplicações abertas do (b)), o pulso e as indisponibilidades (desde o começo da mais
antiga dessas tentativas) são lidos na mesma transação; sem nenhuma tentativa assim, não são lidos.

**Fixado na 5.0**, na ficha: com mais de uma entrega da mesma atividade (a original e a adaptada, ou a segunda chamada),
`enviadaEm` é a hora conhecida mais tarde, e nula só quando nenhuma tem hora. A `correcao` é `aprovada` quando o aluno está num lote
aprovado em qualquer aplicação da atividade (o recorrigido pendente não a tira); sem aprovado, o pendente é `esperando_voce`; o
rejeitado e o substituído não dizem nada. "Entregas desde `desde`" é a atividade com alguma aplicação fora das segundas chamadas
aplicada em ou depois dele, a mesma regra de data da devida (`atividadesAplicadasDesde`, `packages/core`). Vínculo de aluno
"recusado" não existe: a reivindicação recusada não cria vínculo, e a pessoa sem vínculo na turma é `NAO_ENCONTRADO`. O acerto, os
lotes e, desde a 6.0, as tentativas são lidos só do aluno; as extensões continuam as das aplicações abertas. O acerto não é cortado
pelo `desde`, na lista nem na ficha (passo 1 (a) e passo 2 da §5): quem saiu e voltou à turma no mesmo ano tem o acerto aprovado de
antes em `porHabilidade[]` e nos motivos; o `desde` corta só `entregas[]` e o `nao_enviou`.

**Fixado na 6.0**, na ficha: `contestacoes[]` são as do aluno nas aplicações do fato (b), sem corte pelo `desde`, cada uma lida com o
gabarito do lote aprovado em que ele está naquela aplicação (a contestação nasce sobre um resultado aprovado) e com as correções do
gabarito do artefato original: é o que `situacaoDaContestacao` compara. Saem as abertas primeiro, a criada por último na frente, e
depois as decididas, da decisão mais recente para a mais antiga; no empate, a criada por último e então o id. Os tetos: as 60
primeiras habilidades na ordem do código (a linha sem habilidade é a última); as 200 atividades mais recentes em cada habilidade e em
`entregas[]`, que seguem em ordem de data; os `acertos` e o `total` da habilidade continuam os de todas as atividades; e as 700
primeiras contestações na ordem acima, de que a consulta lê no máximo 701. `truncada` quando qualquer uma dessas listas foi cortada; `motivos[]` não tem teto.

**Fixado na 7.0**, em `/evolucao`: o ponto de uma habilidade só existe para a atividade com algum aluno da turma agora corrigido nela, em lote `aprovada`. A habilidade sem ponto que conte continua na lista, com os pontos dela. As habilidades saem na ordem do código, com a linha sem habilidade por último, e os pontos em ordem de data. `lotesAprovados` é o do desempenho: os lotes aprovados da turma nas disciplinas, quem quer que esteja corrigido neles, e por isso pode ser maior que zero com `porHabilidade[]` vazio. `truncada` quando há mais de 60 habilidades ou alguma tem mais de 200 pontos; as somas e as contagens da habilidade contam também os pontos cortados.

## 5. Fluxo

**Alcance antes de tudo**: escola e ano em curso do contexto; o professor da sessão com vínculo `confirmado` na turma (as
disciplinas dele ali, `disciplinasDaProfessora`); lista vazia é `NAO_ENCONTRADO`. Tudo abaixo só conta atividade dessas disciplinas
(RF5) e só lote `aprovada` (o `substituida` fica fora, e o aprovado anterior vale até a nova aprovação: PRD §7, borda 5).

1. **Fatos**, numa transação `repeatable read, read only` (os números de uma resposta fecham entre si), **nesta ordem**: (d) os
   alunos com o início do vínculo de aluno (`decidido_em` do `confirmado` atual na turma); (b) as aplicações da turma nas
   disciplinas, com estado, `aplicada_em`, `segunda_chamada_de` e a atividade; (a) o acerto por aluno, habilidade e atividade,
   do `correcao.por_habilidade` em lote `aprovada`, em quatro leituras de uma tabela cada (lotes, aplicações, artefatos e correções), somadas no repository, e não num `join`, que a escola fora da estatística do banco levava a dezenas de segundos (correção `2026-12-05-acertos-com-estatistica-velha`); (c) por aluno e
   atividade das aplicações do (b), a entrega (`tentativa_atividade`, com as extensões, as indisponibilidades e o pulso que o limite efetivo pede) e, só para a
   `correcao` da ficha, o estado do lote; (e) na ficha, as contestações. Nenhum lê `sinal_tutor`,
   `mensagem_tutor` nem a saída da aba.
2. **`abaixoDaMetade`** (D88): por aluno e habilidade com código, soma de acertos e de questões e atividades distintas; vale com
   `atividades ≥ 2`, `total ≥ 4` e `acertos × 2 < total`. A questão sem habilidade não é habilidade e não entra.
3. **`atividadesDevidas`**: a atividade é devida pelo aluno quando alguma aplicação dela fora das segundas chamadas foi aplicada
   em ou depois de `desde`, e nenhuma aplicação dela fora das segundas chamadas está aberta. "Não enviou" é devida sem entrega em
   aplicação nenhuma dela. **Entrega** é a tentativa que `envioDaTentativa` dá por enviada
   (hoje em `minha-atividade.service.ts`; passa a `packages/core`, uma função só para o aluno e a ficha; não `quemEnviou`): com
   `enviada_em` (inclui o papel), em aplicação encerrada (o encerramento leva o que o aluno no tempo salvou, sem lote, também com a
   correção suspensa), ou com o limite efetivo (`limiteDaTentativa`) vencido. A segunda chamada no tempo não tira o motivo; a
   entrega nela, tira (PRD §7, borda 1).
4. **Atenção**: os alunos com vínculo `confirmado` agora e usuário ativo que têm ao menos um motivo. Quem saiu não aparece.
5. **Ficha**: o aluno tem de ter vínculo de aluno nesta turma no ano em curso. Com o `confirmado` e usuário ativo, a ficha
   inteira; só com `encerrado` (transferido), ou desativado, `saiuDaTurma: true`, `aluno` e o resto vazio, sem número (regra 20,
   item 5, como "Por aluno"). Sem `confirmado` nem `encerrado` nesta turma, `NAO_ENCONTRADO`, também o aluno de outra turma da
   professora.
6. **Evolução**: soma por habilidade e por atividade **dos alunos na turma agora**, como o desempenho. `alunosAbaixoDaMetade`
   conta, sobre **todos** os pontos, os alunos que `abaixoDaMetade` marca naquela habilidade: os mesmos de `/atencao`.
   `pisoDeTres` em toda contagem. O ponto com menos de 3 corrigidos sai sem acertos **e fora da soma**: a habilidade soma só os
   pontos com 3 ou mais, e o `alunosCorrigidos` dela conta os alunos só desses; sem nenhum, sai sem acertos. Nem a barra nem a
   diferença entre habilidade e pontos devolve o acerto de 1 ou 2 alunos.
7. Sem fila, escrita nem auditoria: leitura do professor da própria turma, como `/desempenho` sem finalidade.

## 6. Isolamento

Repository com `requireEscolaId()` e `requireAnoEmCurso()` em toda consulta e todo `join` pela escola e pelo ano; nenhuma
`@Unscoped`. Os casos, com a mutação de cada um: `cenarios.md` §2.

## 7. Dado pessoal

| Item | Resposta |
|---|---|
| Campos pessoais tocados | nome do aluno; acerto, entrega e contestação (`trabalho_do_aluno`), só leitura |
| Novos campos | nenhum: "Precisa de atenção" não é gravado (§2, a nota no mapa) |
| Log | só ids e códigos; nem motivo nem nome |
| Auditoria | nenhuma: leitura do professor da própria turma (regra 20, item 10) |
| Provedor externo, Tutor, Analista | nada: não alimentam prompt, memória do Tutor nem indicador de professor |
| Arquivo do titular | nada novo: os fatos já estão nele |
| Autorização e DTO | §5 (alcance, passo 5) e §4 |

## 7b. Conformidade CNE

Alto risco (perfil acadêmico individual), sem IA nem agente: regra determinística sobre correção aprovada e entrega (D88).
Não decide sobre o aluno (regra 70, item 2); sem Tutor, tempo de uso, saída da aba nem comparação com colegas (item 7). A ficha diz de
onde vem cada número; a contestação é a da F6d.

**Suspensão (decisão 1):** sem chave. O que sai de lote aprovado continua visível, como o diagnóstico (AIA do diagnóstico, 1.7);
suspender `correcao_de_objetiva` congela o motivo de habilidade; o "Não enviou" segue, contando como entrega quem começou a prova encerrada e, na aberta, a de limite efetivo vencido. A etapa 6 da AIA diz isso e o caminho de
contestação de cada motivo, e marca **[advogado]** se basta para a D60. A métrica do PRD §9, se um dia medida, é agregada (D64).

**AIAs (RF6, uma tarefa):** etapas 2 a 6 de `diagnostico-por-habilidade.md`, com a evolução, a ficha e a atenção, o que depende de
advogado marcado **[advogado]**. Em `sinais-e-alertas.md` (pergunta 10.1 do PRD: é **revisão**, não requisito novo): o item 6 de
1.4 deixa de dizer "e de onde o aluno travou" (a D88 tirou o Tutor), o ponto 3 de 1.7 fecha com a decisão 1, e 1.6 diz que não há
marcação gravada.

**Fixado na 12.0:** nas duas AIAs, os trechos fora dos itens acima que diziam o contrário do que o F3, a F6d e a F6e construíram,
ou da medida local de 19/11, são alinhados junto, e o índice `docs/aia/README.md` acompanha o nome "Precisam de atenção" e o estado
das duas.

## 7c. Carga e falha

| Item | Resposta |
|---|---|
| Caminho quente | nenhum: leitura do professor, fora da sala e da prova |
| Carga | uma leitura por abertura de aba; `/evolucao` sem releitura sozinha (`staleTime` 60 s) |
| Corridas | nenhuma trava: leitura em `repeatable read` |
| Medida | a tarefa da atenção mede 45 alunos, 40 atividades de 20 questões; acima de 500 ms, `EXPLAIN` e índice por `(escola_id, …)`. Medido na 4.0 (§12): abaixo, sem índice novo; o `EXPLAIN` usa o texto e os parâmetros que cada repository manda ao banco, tirados do registro de consultas do drizzle |
| Falha | banco: erro com "Tentar de novo", sem tirar as outras leituras da aba; nada gravado, volta segura |

## 8. Uso de IA

Nenhum.

## 9. Frontend

Peças: `docs/interface.md` 1.7, que cada tarefa de tela atualiza; textos e estados, `cenarios.md` §4.

- **Alunos › "Precisam de atenção"**, acima de "Por aluno": a frase da regra ("Quem acertou menos da metade numa habilidade, em
  ao menos 2 atividades e 4 questões dela, ou não enviou uma atividade que já encerrou. Das correções aprovadas nas suas disciplinas."), e
  um item por aluno, em ordem de nome: o nome (botão que abre a ficha) e cada motivo em texto ("Abaixo da metade em EF07MA01: 3
  de 8, em 2 atividades"; "Não enviou: Prova de frações"). Sem cor de erro nem número de posição.
- **Ficha do aluno**: `Sheet` (folha de baixo a 360 px), aberta pelo nome em "Precisam de atenção" e em "Por aluno". **Fica no
  estado da página, nunca no endereço** (regra 50, item 7). Seções: por que está em atenção; por habilidade, com cada atividade
  ("Prova de frações, 12/11: 2 de 4"); o que enviou desde `desde`; contestações. Uma linha diz de onde vêm os números ("Das
  correções aprovadas nas suas disciplinas nesta turma, neste ano letivo"; sem o `desde`, que não corta o acerto: §4, "Fixado na
  5.0"). O `desde` é dito só sob "O que enviou", a única seção que ele corta. Saiu da turma: só "Saiu da turma".
- **Hoje › "Acerto por habilidade"** lê `/evolucao`: a barra de hoje e, recolhido, "Atividade a atividade". O ponto sem acerto diz
  "Menos de 3 alunos corrigidos"; a barra sem ponto que conte, "Nenhuma atividade com 3 ou mais alunos corrigidos".
- **Piso (RF4)**, por `pisoDeTres` (`packages/shared`): o aviso de atenção humana ("Menos de 3 alunos precisam de um adulto"), as
  falas dos grupos e a contagem abaixo da metade. O painel "Ver quem" e Alunos mostram o número exato.

**De onde vem**: rotas da §4; "Por aluno", `/alunos` e `/desempenho`; atenção humana e grupos, sinais (F3).

**O texto que a mudança desmente**: `sinais.ts` (`tituloDaAtencaoHumana`, `textoDaAtencaoHumana`, `falaDoGrupo`, no singular "1 aluno
travou"), `TurmaHoje.tsx` (`detalheDaHabilidade`), `e2e/professor-tutor.spec.ts:91`, `e2e/professor-turma-aberta.spec.ts:72-73`,
`docs/interface.md` 1.7 (Hoje e Alunos), `docs/roteiro-da-demonstracao.md:248`, `docs/fluxos.md:151` ("e que dois pediram").

**Altura**: tudo no painel da aba, que já rola (RF22 da X3), e a ficha no `Sheet`; nenhuma peça calcula altura.

**Fixado na 9.0** (a seção "Precisam de atenção"): a chave da consulta é `['desempenho', 'atencao', turmaId]`, sob
`DESEMPENHO_QUERY_KEY`, com `gcTime: 0`. A falha usa o `ErrorState` de sempre, com a prop `mensagem` (o texto de `cenarios.md`
§4 no lugar da mensagem do catálogo), e só aparece sem dado: a releitura que falha deixa a lista. A confirmação da senha
provisória que acha o aluno fora da turma relê também a atenção. Sem ninguém, a descrição é "Quem passar a cumprir a regra acima
aparece aqui, com o motivo."; a linha do corte é "A lista mostra os 200 primeiros alunos em ordem de nome. Há mais alunos que
precisam de atenção.". A semente da vitrine e do e2e é `e2e/support/atencao-db.ts`: como a professora da vitrine dá Química no
Ensino Médio, ela ganha uma turma de Matemática do 7º ano, com três listas aprovadas (duas em EF07MA01 e a "Prova de frações",
em EF07MA08, que parte dos alunos não enviou) e um aluno transferido.

**Fixado na 10.0** (a ficha): a chave da consulta é `['desempenho', 'ficha', turmaId, alunoId]`, com `gcTime: 0`. O nome é um botão
sublinhado de 44 px, também o de quem saiu da turma em "Por aluno"; o painel se chama "Ficha de <nome>". O aluno aberto mora no
estado da aba, e a troca de sessão (`aoTrocarDeSessao`, D87) ou de turma o fecha. Ao fechar, o foco volta ao nome; com ele fora da
tela, ao título da seção de onde veio (`SectionHeader` ganha `refDoTitulo`); sem a seção, ao título "Acesso dos alunos". A falha da
leitura, também a da releitura com dado na tela, tira os números e mostra o `ErrorState` do catálogo; "Tentar de novo" leva o foco
ao conteúdo do painel. Em "Precisam de atenção", "Tentar de novo" passa a levar o foco ao título da seção e a aproveitar a leitura
que está no ar, como a releitura que a senha provisória pede. A ficha mostra o critério da regra (sem a frase da origem, que está no alto) sob "Por que está em atenção" e, sob
"O que enviou", "Atividades desde que entrou na turma, em 02/03." (`formatDayAndMonth`), e sem entrega "Nenhuma atividade das suas
disciplinas desde então": a linha da origem, no alto, é "Das correções aprovadas nas suas disciplinas nesta turma, neste ano
letivo", sem o `desde` (quem saiu e voltou tem o acerto de antes em "Por habilidade"; divergência da 10.0, frontend-reviewer e
revisor-geral da 1ª). Os textos de cada seção (vazios, envio,
correção, situação da contestação e a linha do corte) estão em `docs/interface.md` 1.7 e em `textos-da-atencao.ts`. O e2e chega ao
transferido em "Por aluno" pelos acertos simulados, com o id dele que a semente passa a devolver: a lista de nomes da API não o traz.

**Fixado na 11.0** (Hoje com a evolução): a chave da consulta é `['desempenho', 'evolucao', turmaId]`, sob `DESEMPENHO_QUERY_KEY`,
com `staleTime` de 60 s (com a aba aberta, voltar à janela só relê depois dele), sem releitura em intervalo e com `gcTime: 0`: uma
leitura por abertura da aba (§7c), e fora da tela não fica nem a chave com o id da turma, que a troca de sessão esvaziaria sem tirar
(o recomeço do sino o prova). "Atividade a atividade" é um `details` por habilidade, recolhido, com o código dela no nome para o leitor
de tela, e os pontos na ordem da API: "Prova de frações, 12/11: 9 de 16" ou "…: Menos de 3 alunos corrigidos". A habilidade sem
`acertos` e `total` não desenha barra: rótulo, "Nenhuma atividade com 3 ou mais alunos corrigidos" e a segunda linha. A segunda
linha é a contagem ("Nenhum aluno abaixo da metade nesta habilidade" no zero; "3 alunos…", "Menos de 3 alunos…") e, na linha sem
habilidade, só `EXPLICACAO_SEM_HABILIDADE`. O apoio da seção diz a regra, "nas suas disciplinas" porque a evolução soma as da
professora na turma (RF5), como em Alunos: "Só das correções que você já aprovou, nas suas disciplinas.
Abaixo da metade: menos da metade das questões da habilidade, em ao menos 2 atividades e 4 questões dela. Atividade com menos de 3
alunos corrigidos não entra na soma.". Com `lotesAprovados` maior que zero e `porHabilidade[]` vazio, o vazio tracejado "Nenhum
aluno que está na turma agora tem correção aprovada" ("O acerto soma só quem está na turma hoje. Ele aparece quando você aprovar
uma correção com algum desses alunos."). Com `truncada`, "Aparecem até 60 habilidades e, em cada uma, as 200 atividades mais
recentes. Há mais além destas.". A releitura que falha com o dado na tela o mantém, como o desempenho mantinha. A semente
`atencao-db.ts` ganha `comListaDeDois`: uma quarta lista de EF07MA01 com 2 corrigidos, desligada por padrão porque mudaria a lista
de atenção dos outros specs e da vitrine.

## 10. Testes

`cenarios.md`.

## 11. Conformidade com as regras

Regras 10 (§5, §6), 20 (§7), 70 (§7b), 40 (`cenarios.md`), 80 (§7c), 50 (§9): sem desvio.

## 12. Premissas não verificadas

`/evolucao` foi medida na 7.0 (05/12/2026), no mesmo pior caso: 48 a 57 ms, no banco de teste da máquina de desenvolvimento, medindo o service, sem o HTTP. O caso é `atencao.int.test.ts`, "a evolução da turma no mesmo pior caso". Abaixo dos 500 ms, sem índice novo; o plano das consultas dela não é conferido por caso.

A ficha foi medida na 6.0 (05/12/2026), no mesmo pior caso e com 800 contestações do aluno: 20 a 33 ms, no banco de teste da máquina
de desenvolvimento, medindo o service, sem o HTTP. O caso é `atencao.int.test.ts`, "a ficha de um aluno no mesmo pior caso". Abaixo
dos 500 ms, sem índice novo; o plano das consultas dela não é conferido por caso.

`/atencao` foi medida na 4.0 (04/12/2026): 54 a 125 ms no pior caso (45 alunos; 40 atividades de 20 questões, cada uma com a
original corrigida e a segunda chamada aberta, 1.800 tentativas decididas pelo limite efetivo), no banco de teste da máquina de
desenvolvimento, medindo o service, sem o HTTP. O caso é `atencao.int.test.ts`, "45 alunos e 40 atividades de 20 questões".
O plano é conferido com `enable_seqscan` e `enable_bitmapscan` desligados: o caso prova que cada consulta tem um índice que cita
a escola (ou entra pela chave primária, com a escola no filtro; as tabelas globais ficam fora), não que o planejador o escolhe com
o volume real.

## 13. Riscos técnicos

- **A adaptada vai à turma inteira** (AIA da adaptação, 1.8, item 7): a atividade como unidade vale se isso mudar.
- **Vitrine incoerente** (validação da F6d): a semente de `cenarios.md` §4b a corrige.
