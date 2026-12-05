# Cenários — Atenção na turma (F6e)

> Acompanha `techspec.md`. Cada linha diz o teste, a camada e a mutação que o derruba. Os nomes de arquivo são os prováveis; a
> tarefa fixa o caminho. Precedentes: `apps/api/test/atividade.fixture.ts` (`criarAtividade`, `criarVersaoAdaptada`,
> `aplicarAtividade`, `responderProva` — com `enviar = false` para a tentativa começada —, `encerrarAtividade`, `aprovarOLote`, `pulsoFresco` (`apps/api/src/atividade/extensao.int.test.ts:110`, antes de cada leitura com limite),
> `semearLote`, `corrigirGabaritoNoBanco`; a segunda chamada pela rota `segundaChamada`),
> `apps/api/src/atividade/atividade-isolamento.int.test.ts:161` (o desempenho: outra escola, turma, disciplina),
> `apps/api/src/atividade/segunda-chamada.int.test.ts:415` e `:425` (escola sem ano em curso; repository com escola ou ano
> trocados), `apps/api/src/atividade/prova-online-aluno.int.test.ts:466` (o encerramento corrige quem estava no tempo, sem
> `enviada_em`), `apps/api/src/atividade/atividade.int.test.ts:531` (encerrar com `correcao_de_objetiva` suspensa), `recusa.int.test.ts:211` (`no-store`) e `:613`, `folhas.int.test.ts:250` (tetos), `apps/api/test/write-block-trigger.ts`
> (`esperarNaTrava`), `apps/api/test/input-boundary-late-modules.int.test.ts` (id malformado). Nenhum teste dorme nem mede relógio
> de parede; datas pelo banco. A semente tem nomes inventados (regra 20, item 17). O desempate por id compara com os ids
> ordenados, nunca com a ordem de criação (regra 40).

## 1. Por RF

| RF | Cenário | Camada e arquivo | Mutação que o derruba |
|---|---|---|---|
| RF1 | `abaixoDaMetade`: 3 de 8 em 2 atividades, sim; 3 de 8 em **1**, não; 1 de 3 em 2 (3 questões), não; 2 de 4 em 2, não; 1 de 4 em 2, sim | unidade, `packages/core/src/atividade/atencao.test.ts` | `atividades ≥ 1`; `total ≥ 3`; `<=` no lugar de `<` |
| RF1 | Questão sem habilidade (código nulo) com 0 de 6 em 3 atividades não vira motivo | unidade | tirar o filtro do código nulo |
| RF1 | Dois lotes aprovados em EF07MA01 (2 questões cada), aluno com 1 de 4: motivo `abaixo_da_metade` (1, 4, 2 atividades); colega com 3 de 4, fora | integração, `apps/api/src/atividade/atencao/atencao.int.test.ts` | contar por questão e não por atividade; somar a turma |
| RF1 | Um lote aprovado e outro **pendente** na habilidade: o aluno com 0 de 4 não aparece | integração | `estado in ('aprovada','pendente')` |
| RF1 | Atividade encerrada sem tentativa: `nao_enviou` com título e `encerradaEm` | integração | contar a aplicação aberta |
| RF1 | Encerrada pela professora com o aluno ainda no tempo (tentativa sem `enviada_em`): **sem** `nao_enviou`, com a correção ativa (lote pendente, aprovado) e com `correcao_de_objetiva` **suspensa** (sem lote); na ficha, `enviou` com `enviadaEm` nula e correção `esperando_voce`, `aprovada` ou nenhuma | integração | contar só `enviada_em`; exigir correção ou lote |
| RF1 | Segunda chamada **aberta**, pulso fresco (`pulsoFresco`), tentativa sem `enviada_em` com o limite base vencido há 20 min e uma extensão do aluno de 10 min: entrega, sem `nao_enviou`, e na ficha `enviou` com `enviadaEm` = base + 10 min | integração e unidade (`envioDaTentativa` em `packages/core`) | tirar o caso do limite vencido; `enviadaEm` = `limite_base_em` |
| RF1 | Idem, base vencido há 5 min e extensão do aluno de 10 min: segue `nao_enviou`, e a entrega na ficha `nao_enviou` (não `aberta`: a original já é devida) | integração (extensão pela rota de estender, precedente `apps/api/src/atividade/extensao.int.test.ts`) | comparar com `limite_base_em` sem extensões; `aberta` na entrega com a segunda chamada aberta |
| RF1 | Idem, base vencido há 5 min e uma extensão **da turma** de 10 min, sem a do aluno: segue `nao_enviou` | integração | ler só a extensão do aluno |
| RF1 | Idem, **sem extensão** e com o pulso fresco: `iniciada_em` há 20 min (pelo banco), base vencido há 5 min e uma indisponibilidade fechada de 10 min dentro da tentativa, começando antes do limite base: segue `nao_enviou` | integração (precedente `apps/api/src/atividade/pulso/pulso.int.test.ts`; indisponibilidade e pulso são globais, semeados e apagados no próprio teste) | não ler as indisponibilidades |
| RF1 | Idem, **sem extensão**: a tentativa começada (`responderProva` com `enviar = false`), `iniciada_em` levada a 20 min atrás, depois o `ultimo_em` do pulso a 10 min atrás e o base vencido há 5 min (a lacuna começa dentro da tentativa e antes do limite): segue `nao_enviou`, ficha sem `enviou`; o pulso volta ao fim do teste | integração | passar `pulso: null` |
| RF1 | Idem, **sem extensão**, `iniciada_em` há 20 min, pulso parado há 2 min e o base vencido há 5 min (a lacuna começa depois do limite e não soma): `enviou` | integração | com o pulso velho, dar a prova como no tempo |
| RF1 | Segunda chamada aberta com a tentativa começada e no tempo: segue `nao_enviou`; enviada pelo aluno: sai | integração | contar tentativa de aplicação aberta |
| RF1 | Prova no papel: tentativa `envio = 'papel'` conta como entrega e, na ficha, `enviou` com `enviadaEm: null`; folha não lançada, `nao_enviou` | integração (`aplicar-no-papel.int.test.ts` como precedente) | filtrar o envio online; devolver o `enviada_em` do banco |
| RF1 | Faltou à original (encerrada), convocado à segunda chamada **aberta**: segue `nao_enviou`, e a entrega na ficha `nao_enviou`; o colega não convocado, também `nao_enviou`; enviou nela: sai (borda 1) | integração | tirar a segunda chamada da atividade; `aberta` na entrega com a segunda chamada aberta |
| RF1 | `minha-atividade.service.ts` importa `envioDaTentativa` do `packages/core`, sem cópia local | unidade (guarda de import, precedente `tools/guardas/executor-so-na-bancada.test.ts`) | manter a função antiga no serviço |
| RF1 | Original e versão adaptada encerradas; o aluno enviou só a adaptada: sem `nao_enviou` | integração | atividade = aplicação |
| RF1 | Original encerrada e adaptada aberta: ninguém tem `nao_enviou` dela | integração | ignorar a adaptada aberta |
| RF1 | Chegou depois: aplicada antes de `decidido_em`, sem motivo; aplicada **no mesmo instante** e depois, `nao_enviou` (borda 4); saiu e voltou à turma: vale o `decidido_em` do vínculo atual | integração | comparar com outra data; `>` no lugar de `>=` |
| RF1 | Ordem de nome; dois alunos de mesmo nome na ordem dos ids ordenados; schema estrito sem posição, média ou cor | integração e unidade | tirar o `id` do `order by` |
| RF1 | Transferido (vínculo `encerrado`, outro `confirmado` em outra turma): fora da lista antiga (borda 2); desativado com vínculo confirmado: fora | integração | ler vínculo sem `confirmado`; tirar o filtro de usuário ativo |
| RF1 | Regra do PRD §6: aluno acima da metade, com sinal `travou` do Tutor e saídas da aba semeados, fora da lista e da ficha | integração | somar o sinal como motivo |
| RF2 | Ficha: por habilidade, cada atividade com acertos e total, em ordem de data; título do original e data da menor `aplicada_em` fora da segunda chamada (com uma adaptada e uma segunda chamada de outras datas); motivos iguais aos da lista | integração, `ficha.int.test.ts` | título ou data da aplicação; motivos por outra função |
| RF2 | Entregas só desde `desde`, com `enviou` (também na aplicação aberta já enviada), `nao_enviou`, `aberta` e a correção `aprovada`, `esperando_voce` ou nenhuma | integração | tirar o `desde` das entregas; `aberta` para quem já enviou |
| RF2 | Sem média, colegas nem Tutor: schema estrito; o repository não importa `sinal_tutor`, `mensagem_tutor` nem `saida_da_aba` | unidade (schema) e leitura (`revisor-geral`) | somar campo `media` |
| RF2 | Contestações do aluno nas atividades da professora, com a `situacao` (`aceita_esperando` com recorrigido pendente), sem `justificativa` nem `decidida_por` | integração | ler contestação de outra turma; expor `decidida_por` |
| RF2 | Transferido, desativado, e vínculo `encerrado` com outro `pendente` na turma: `saiuDaTurma: true`, listas vazias | integração | ficha inteira do encerrado; tirar o filtro de usuário ativo |
| RF2 | Vínculo de aluno `pendente`, `contestado` ou `recusado`, e aluno de outra turma da mesma professora: `NAO_ENCONTRADO` | integração | tratar o não confirmado como "saiu" |
| RF2 | Gabarito corrigido, recorrigido pendente: a ficha e a lista leem o aprovado anterior; aprovado o novo, o novo, uma vez (borda 5) | integração | somar `substituida` |
| RF2 | Tetos da ficha: 202 atividades, uma habilidade com 201. A entrega mais antiga é um `nao_enviou` do aluno; o aluno tem correção aprovada nas 201 daquela habilidade, abaixo da metade, e a mais antiga delas também. Ficam as 200 mais recentes em `entregas[]` e na habilidade, `truncada`, e os dois motivos iguais aos de `/atencao` (o `atividades` do motivo é 201, contando a cortada) | integração | tirar o `limit`; ficar com as mais antigas; cortar antes dos motivos |
| RF2 | 61 habilidades na ficha, semeadas fora da ordem do código: as 60 primeiras por código, `truncada` | integração | habilidades por id ou por inserção |
| RF2 | 701 contestações: todas as abertas, depois as decididas mais recentes, `truncada` | integração | ordenar sem as abertas primeiro; ficar com as decididas mais antigas |
| RF1 | Teto de `/atencao`: 201 alunos com motivo, 200 em ordem de nome e `truncada` | integração | tirar o `limit` |
| RF3 | Tetos de `/evolucao`: 201 atividades numa habilidade; a mais antiga com 3 ou mais corrigidos, e é a segunda atividade de um aluno abaixo da metade. Ficam as 200 mais recentes, `truncada`, e `acertos`, `total`, `alunosCorrigidos` e `alunosAbaixoDaMetade` da habilidade iguais aos de antes do corte | integração | tirar o `limit`; ficar com as mais antigas; cortar antes de somar |
| RF3 | 61 habilidades em `/evolucao`, semeadas fora da ordem do código: as 60 primeiras por código, `truncada` | integração | habilidades por id ou por inserção |
| RF3 | `/evolucao`: soma dos alunos na turma agora; segunda chamada somada à original; pontos em ordem de data | integração, `evolucao.int.test.ts` | ponto por aplicação; ordem por id |
| RF3 | Transferido com acerto aprovado na turma antiga, e desativado com vínculo confirmado, não entram na evolução | integração | somar toda correção aprovada da turma; tirar o filtro de usuário ativo |
| RF3 | O corpo de `/evolucao` não contém id nem nome de aluno da semente; schema estrito | integração e unidade | devolver `alunos` |
| RF3 | Questões sem habilidade: a linha `habilidade: null`, com acertos e o piso, sem `alunosAbaixoDaMetade`, nunca somada a uma habilidade | integração | somar a linha `null` a uma habilidade; contar abaixo da metade nela |
| RF3 | Hoje não pede `/desempenho` | unidade, `TurmaHoje.test.tsx` | manter a leitura antiga |
| RF4 | `pisoDeTres`: 0 → 0; 1 e 2 → `menos_de_3`; 3 → 3; `contagemProjetadaSchema` recusa 1 e 2 | unidade, `packages/shared` | `< 2`; `z.number()` sem piso |
| RF4 | Ponto com 2 corrigidos: `menos_de_3`, sem acertos; com 3, os números | integração | piso só na tela |
| RF4 | Habilidade com um ponto de 2 corrigidos: sem acertos e `alunosCorrigidos: 0`; dois pontos de 2 alunos diferentes (4 distintos, nenhum ponto com 3): idem; um de 25 e um de 2: acertos, total e `alunosCorrigidos` iguais aos do ponto de 25 | integração | somar todos os pontos; contar os alunos de todos os pontos; tirar o piso da habilidade |
| RF4 | 2 alunos abaixo da metade: `alunosAbaixoDaMetade: 'menos_de_3'` | integração | número cru no campo |
| RF4 | Um ponto de 25 e outro de 2 (A e B); A e B abaixo da metade somando os dois: `alunosAbaixoDaMetade: 'menos_de_3'` (conta sobre todos os pontos, como `/atencao`), e a habilidade com os acertos só do ponto de 25 | integração | contar só os pontos que entram na soma |
| RF4 | 3 alunos que cumprem a regra, um exatamente na metade e um com 1 atividade só: `3` | integração | contar por outra regra que não `abaixoDaMetade` |
| RF4 | "Triângulo": A, B e C em três atividades de 2 corrigidos (X: A e B; Y: B e C; Z: A e C), cada um abaixo da metade: `alunosCorrigidos: 0`, sem acertos, `alunosAbaixoDaMetade: 3` | integração | contar os abaixo da metade só nos pontos que somam |
| RF4 | Hoje: 2 alunos com atenção humana → "Menos de 3 alunos precisam de um adulto"; grupo de 2 → "Menos de 3 alunos travaram…"; o "Ver quem" mostra os 2 nomes | unidade (`sinais.test.ts`, `TurmaHoje.test.tsx`) | número cru no título |
| RF5 | Na Matemática, um lote aprovado abaixo da metade, uma atividade encerrada sem envio, outra com tentativa enviada e uma contestação; a professora só de Física não vê nenhum dos quatro (lista, ficha com `entregas[]`, evolução); a das duas vê | integração | tirar o filtro de disciplina do fato (a); do (b); do (c); das contestações |
| — | `Cache-Control: no-store` nas três rotas | integração | tirar o cabeçalho |
| RF6 | AIA do diagnóstico, etapas 2 a 6 preenchidas ou **[advogado]**; `sinais-e-alertas.md` 1.4 item 6, 1.6 e 1.7 ponto 3; `docs/lgpd.md` | leitura (`conformidade-reviewer`) | — |

Os contratos das três rotas, com os nomes e nulos da §4 da Tech Spec ("Nomes e nulos que a lista acima não escreve"), são
provados na unidade, em `packages/shared/src/atividade/atencao.test.ts` (1.0): a ficha de quem saiu com `desde: null` e sem
número, a linha `habilidade: null` na ficha, a entrega sem hora e sem correção, e o aluno de `/atencao` sem motivo recusado.

A função da entrega (2.0) é provada na unidade em `packages/core/src/atividade/envio-da-tentativa.test.ts`, o arquivo ao lado
de `atencao.ts`. A guarda da linha "`minha-atividade.service.ts` importa `envioDaTentativa`" é
`tools/guardas/envio-da-tentativa-unico.test.ts`, com a regra em `envio-da-tentativa-unico.ts` e as fixtures em
`tools/guardas/__fixtures__/envio-da-tentativa-unico/`: nenhum arquivo de `apps/` declara a sua cópia, a função tem de estar
exportada no `core` e a tela do aluno tem de importá-la do `@educa/core`. Está no `docs/guia-do-desenvolvedor.md`, na tabela
das travas.

Na lista (3.0, `apps/api/src/atividade/atencao/atencao.int.test.ts`) há casos além das linhas acima: o acerto que o aluno teve em
outra turma não entra; o vínculo sem `decidido_em` vale desde a criação; os motivos saem na ordem (habilidades pelo código, depois
as atividades na ordem de aplicação), e o `encerradaEm` com original e adaptada é o mais tarde; a transação `repeatable read, read
only` é provada com uma entrega gravada no meio da leitura (a corrida da §3 é a da ficha). Na linha do RF5, o fato (c) de
`/atencao` não tem filtro de disciplina próprio: as mutações são a do (a) e a do (b), e o caso da tentativa enviada prova que ela
não aparece para a professora de outra disciplina.

No limite efetivo da lista (4.0, o mesmo arquivo) há casos além das linhas acima: a extensão da turma numa aplicação não segura a
tentativa vencida noutra; a do aluno e a da turma somam na mesma tentativa; as quedas são lidas desde a tentativa mais antiga ainda aberta, e cada uma conta só as da tentativa dela;
as extensões, o pulso e as quedas são do mesmo instante da lista (extensão e queda gravadas com a leitura parada); e sem tentativa
que o limite decida (enviada, sem limite base ou de aplicação encerrada) nem as extensões nem o pulso são lidos. A medida da §7c é
o caso "45 alunos e 40 atividades de 20 questões", que imprime a duração e confere o plano de cada consulta que a leitura manda ao
banco, pelo texto e pelos parâmetros tirados do registro de consultas do drizzle.

Na ficha (5.0, `apps/api/src/atividade/atencao/ficha.int.test.ts`, e o alcance em `atencao-isolamento.int.test.ts`) há casos além
das linhas acima: com a original e a adaptada enviadas, `enviadaEm` é a hora conhecida mais tarde, e a entrega sem hora não a apaga;
o lote rejeitado dá correção nenhuma; quem saiu e voltou tem a ficha inteira, com o `desde` do vínculo atual nas entregas e o acerto
aprovado de antes em `porHabilidade[]` e nos motivos; a turma sem aplicação
dá a ficha vazia; e, no repository, os lotes de um aluno são os dele e só os das aplicações pedidas. O vínculo de aluno "recusado"
da linha do RF2 não é um estado: a reivindicação recusada não cria vínculo, e o caso é o da pessoa sem vínculo na turma.

Nas contestações e nos tetos da ficha (6.0) há casos além das linhas acima: a aceita com o recorrigido pendente e depois aprovado,
com a do colega na mesma aplicação fora; a da versão adaptada, com a atividade e o título do original; a ordem inteira, com os
empates; cada teto no limite (200, 200, 60 e 700, sem `truncada`) e acima dele, e a habilidade com 201 atividades com `entregas[]`
vazia, em que só ela marca o corte; a consulta das tentativas da ficha levando o id do aluno; no repository, as contestações e as
tentativas de um aluno só das aplicações pedidas, a consulta das contestações lendo no máximo 701, as contestações e as extensões sem consulta quando não há aplicação, e os vínculos
do aluno na ordem da criação. Contestar não muda os motivos nem põe o aluno em "Precisa de atenção" (aberta, recusada e aceita à espera), e o caso da transação
semeia uma contestação e roda com uma conexão só. A ficha não escreve log novo, e por isso a contestação no log não tem caso próprio. A medida da ficha é
`atencao.int.test.ts`, "a ficha de um aluno no mesmo pior caso".

**Na evolução (7.0,** `apps/api/src/atividade/atencao/evolucao.int.test.ts`, e o alcance em `atencao-isolamento.int.test.ts`) há casos além das linhas acima: a versão adaptada soma no mesmo ponto que a original e a segunda chamada; o aluno corrigido em três pontos conta uma vez na habilidade; o lote pendente não entra em número nenhum; da nota alterada depois de lançada, o substituído, o rejeitado e o recorrigido que ainda espera ficam fora, e vale o aprovado em vigor; quem saiu e voltou à turma conta com todo acerto aprovado nela, o de antes da saída também; o corpo não leva id nem nome do transferido e do desativado com acerto aprovado; o lote em que só estão o transferido e o desativado conta em `lotesAprovados` e não vira ponto; a atividade corrigida só nas questões sem habilidade vira ponto só na linha delas, que é a última; os 3 abaixo da metade são os mesmos alunos de `/atencao`; cada teto no limite (200 e 60, sem `truncada`) e acima dele; e a transação `repeatable read, read only` é provada com uma conexão só. A medida da evolução é `atencao.int.test.ts`, "a evolução da turma no mesmo pior caso".

**Na leitura do RF6 (12.0)**, além da linha dele: nas duas AIAs, os trechos fora dos pontos que a linha cita que diziam o
contrário do que o F3, a F6d e a F6e construíram, ou da medida local de 19/11, são lidos junto, e o índice
`docs/aia/README.md` acompanha o nome "Precisam de atenção" e o estado das duas. Os testes que leem esses documentos são de
unidade.

## 2. Isolamento e alcance

Nas três rotas, cada caso responde `NAO_ENCONTRADO` igual ao id inexistente.

| Caso | Mutação |
|---|---|
| Turma da escola B pelo token da A | tirar `requireEscolaId()` |
| No repository, **cada método novo** (alcance, fatos (a) a (e)) com os ids da B no contexto da A, e com o ano trocado: nada (precedente `segunda-chamada.int.test.ts:425`) | tirar o `eq` da escola ou do ano de um método |
| Professora com vínculo encerrado na turma e aberto em outra; vínculo `pendente` ou `contestado` | ler vínculo sem `confirmado` |
| Escola sem ano em curso | trocar `requireAnoEmCurso()` pelo último ano |
| Ficha: `alunoId` de outra turma, de outra escola, de professor e inexistente | conferir só o vínculo da professora |
| Coordenação, aluno e rede nas três rotas; e as nove células `nunca` (três papéis × três ações) em `packages/shared/src/permissao/matriz.test.ts`, com a cópia à mão em `matriz.expectativa.ts` | dar `nominal_auditado` à coordenação ou `agregado` à rede |
| `:id` e `:alunoId` malformados | `ParseUUIDPipe` cru |

## 3. Corrida

Uma requisição só, `GET …/ficha`. O teste segura, numa conexão de apoio, `lock table tentativa_atividade in access exclusive mode`
(o fato (c), que a §5.1 lê depois do (a)); confirma com `esperarNaTrava(pool, '%tentativa_atividade%')` que a requisição já leu o
fato (a), quando o snapshot nasceu; faz o commit da aprovação de um lote pendente do aluno por SQL, sem tocar `tentativa_atividade`;
solta a trava. A resposta tem `entregas[].correcao = 'esperando_voce'` naquela atividade **e** ela fora de `porHabilidade`: os dois
fatos veem o mesmo instante. Mutação: `read committed` (a entrega diz `aprovada` e o acerto não está lá).

## 4. Telas: estados, textos e acessibilidade

| Tela e estado | O que diz | Teste | Mutação |
|---|---|---|---|
| Atenção, carregando | "Carregando quem precisa de atenção…" | `AlunosDaTurma.test.tsx` | tirar o estado |
| Atenção, vazio | "Ninguém precisa de atenção agora", com a frase da regra | idem | texto de desculpa |
| Atenção, erro | "Não foi possível carregar quem precisa de atenção. Tente de novo em instantes." e "Tentar de novo"; "Por aluno" continua | idem | erro que derruba a aba |
| Atenção, com dado | nome em botão "Abrir a ficha de <nome>", motivos em lista, sem classe de família `erro` | idem | classe de erro no motivo |
| Ficha aberta por "Por aluno" e pela lista | o mesmo `Sheet`; o endereço não muda | `FichaDoAluno.test.tsx` | abrir por parâmetro de busca |
| Ficha, carregando | "Carregando a ficha…" dentro do `Sheet` | `FichaDoAluno.test.tsx` | tirar o estado |
| Ficha fechada | o foco volta ao nome; com ele fora da tela, ao título da seção | idem | foco no `body` |
| Ficha, saiu da turma | "Saiu da turma", sem número | idem | mostrar os números |
| Ficha, sem correção | "Sem correção aprovada nas suas disciplinas", e as entregas | idem | "0 de 0" |
| Ficha, sem contestação | "Nenhuma contestação" | idem | seção em branco |
| Ficha, com dado | as quatro seções e "Das correções aprovadas nas suas disciplinas nesta turma, neste ano letivo" (sem "desde que", que só "O que enviou" diz) | idem | tirar a linha da origem |
| Ficha, erro | dentro do `Sheet`, com "Tentar de novo"; a lista continua | idem | erro que fecha a aba |
| Hoje, evolução carregando | "Carregando o desempenho da turma…" (o de hoje) | `TurmaHoje.test.tsx` | tirar o estado |
| Hoje, `lotesAprovados: 0` | o vazio tracejado de hoje ("Ainda não há correção aprovada nesta turma") | idem | barras vazias |
| Hoje, barra sem ponto que conte e 3 abaixo da metade | "Nenhuma atividade com 3 ou mais alunos corrigidos" e "3 alunos abaixo da metade nesta habilidade", lado a lado | idem | esconder a contagem sem acertos |
| Hoje, ponto pequeno | "Menos de 3 alunos corrigidos" | `TurmaHoje.test.tsx` | número cru |
| Hoje, barra sem ponto que conte | "Nenhuma atividade com 3 ou mais alunos corrigidos" | idem | barra com "0 de 0" |
| Hoje, contagem 1 ou 2 | "Menos de 3 alunos abaixo da metade nesta habilidade" | idem | número cru |
| Hoje, a evolução cai e os sinais não | o erro da seção com "Tentar de novo"; os sinais continuam | idem | um erro só para a aba |
| Escola trocada no seletor com a ficha aberta (D87) | a ficha fecha | `AlunosDaTurma.test.tsx` | manter a ficha aberta |

**Na lista (9.0, em `AlunosDaTurma.test.tsx`)**, além das quatro linhas de Atenção: o nome saía em texto (na 10.0 vira o botão da ficha); o
vazio diz "Quem passar a cumprir a regra acima aparece aqui, com o motivo."; `truncada` diz "A lista mostra os 200 primeiros alunos
em ordem de nome. Há mais alunos que precisam de atenção."; a ordem é a da API (mutação: a tela reordenar); a aprovação do lote relê,
porque a chave é `['desempenho', 'atencao', turmaId]` (mutação: chave fora do prefixo, ou sem a turma); os nomes saem do cache com a
aba (`gcTime: 0`); a releitura que falha deixa a lista; e o aluno que saiu com a senha provisória aberta sai também daqui. O recomeço
da segunda professora na mesma aba está no caso de `e2e/professor-sino.spec.ts`: como caso próprio passava de metade do prazo.

A 360 × 800 e a 1366 × 768, sem rolagem de lado e com alvos de 44 px nos nomes e no fechar da ficha: o e2e mede (`scrollWidth` e
`boundingBox`), e cai com uma largura fixa ou um botão `sm`.

**Na ficha (10.0, em `FichaDoAluno.test.tsx`)**, além das linhas dela: o título é "Ficha de <nome>"; o envio sem hora diz "Enviou",
sem hora inventada; "Não enviou" e "Ainda aberta, sem envio"; a correção que espera diz "Sem resultado: a correção espera a sua
aprovação"; as seis situações da contestação como fato, sem cor de pendência nem de erro; sem motivo, "Nenhum motivo de atenção
agora"; sem entrega, "Nenhuma atividade das suas disciplinas desde então", sob "Atividades desde que entrou na turma, em 02/03."; com `truncada`, "A ficha mostra até
60 habilidades, as 200 atividades mais recentes em cada lista e até 700 contestações. Há mais além destes."; a releitura que falha
tira os números (mutação: deixar o dado velho junto do erro); outra turma na aba fecha a ficha. Em `AlunosDaTurma.test.tsx`, na
mesma tarefa: a escola trocada, e em "Precisam de atenção" o "Tentar de novo" leva o foco ao título e a releitura pedida pela senha
provisória aproveita a que está no ar.

**Em Hoje (11.0, em `TurmaHoje.test.tsx`)**, além das linhas dela: a contagem zero diz "Nenhum aluno abaixo da metade nesta
habilidade"; o apoio da seção diz a regra e que a atividade com menos de 3 corrigidos não entra na soma; a linha sem habilidade diz
só a explicação, também sem barra; um só dos dois números (`acertos` ou `total`), que o contrato aceita, não vira barra nem número
pela metade; a habilidade sem `alunosAbaixoDaMetade` não ganha a linha; com lote aprovado e `porHabilidade[]` vazio, "Nenhum aluno
que está na turma agora tem correção aprovada"; com `truncada`, "Aparecem até 60 habilidades e, em cada uma, as 200 atividades mais
recentes. Há mais além destas."; "Tentar de novo" dos sinais não relê a evolução que não falhou; a frase de que os dois caíram só
aparece com os dois em erro e sem dado; não há releitura em intervalo, voltar à janela só relê depois de 60 s, a invalidação de
`DESEMPENHO_QUERY_KEY` a relê, fora da tela a leitura e a chave saem da memória, e outra turma no mesmo cliente tem a leitura dela.

## 4b. E2E

`e2e/professor-turma-alunos.spec.ts` (lista, ficha pelos dois caminhos, transferido) e `e2e/professor-turma-aberta.spec.ts` (Hoje
com a evolução e o piso), contra a API real, nos perfis `chromebook` e `celular`. Semente sintética: duas atividades aprovadas em
EF07MA01, uma encerrada sem envio de um aluno e um aluno transferido. A semente é `e2e/support/atencao-db.ts` (9.0), a mesma da
vitrine, numa turma de Matemática do 7º ano; a encerrada sem envio é uma terceira, a "Prova de frações", em EF07MA08. Na 9.0, o caso da lista lê tudo da API real; o de 360 px e o da resposta atrasada simulam o resto da casca
e os acertos (`mockAssistenteApi`, que não atende `/atencao`: a atenção continua a real), pelo prazo de cada caso. Na 10.0, a ficha
é sempre a da API real (o simulado também não atende `/ficha`): pela lista de atenção, com as quatro seções, o endereço, o
armazenamento, o foco e o cache; por "Por aluno", a do transferido, que só os acertos simulados ainda trazem (a lista de nomes da
API não o traz), com o id que a semente devolve; a 360 × 800 e a 1366 × 768, cada uma um caso; a acessibilidade, outro, pelo prazo.
A segunda professora na mesma aba é o caso de `e2e/professor-sino.spec.ts`, em que a primeira abre e fecha uma ficha.

Na 11.0, Hoje é sempre da API real (`mockAssistenteApi` não atende `/evolucao`), com a semente em `comListaDeDois`: em EF07MA01, duas
atividades com 4 corrigidos e uma com 2. Os casos são a barra com o piso e a cor neutra, 1366 × 768 e 360 × 800 com "Atividade a
atividade" aberto, a acessibilidade e a resposta atrasada da turma anterior; a segunda professora, no mesmo caso do sino, em que a
primeira também abre Hoje.
