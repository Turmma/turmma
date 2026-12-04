# Cenários — Correção e atenção (F6d: a correção)

> Acompanha `techspec.md`. Cada linha diz o teste, a camada e a mutação que o derruba. Os nomes de arquivo são os
> prováveis; a tarefa fixa o caminho. Precedentes: `apps/api/src/atividade/correcao/correcao.int.test.ts` (o lote, a
> marca de leitura, os destaques, a aprovação, o diagnóstico do aluno), `apps/api/test/atividade.fixture.ts`
> (`criarAtividade` com `conteudoDeTeste(…, gabarito)`, `criarVersaoAdaptada`, `aplicarAtividade`, `responderProva`,
> `encerrarAtividade`, `aprovarOLote`), `packages/core/src/atividade/correcao-de-objetiva.test.ts` (os destaques),
> `apps/api/test/write-block-trigger.ts` (`esperarNaTrava`, `WriteBlockTrigger`; uso em `segunda-chamada.int.test.ts`),
> `apps/api/src/atividade/segunda-chamada.int.test.ts:415` (a escola sem ano em curso) e
> `apps/api/test/arquivo-do-titular.int.test.ts`. Nenhum teste dorme nem mede relógio de parede.

## 1. Por RF

| RF | Cenário | Camada e arquivo | Mutação que o derruba |
|---|---|---|---|
| RF1 | Aluno que erra só as questões que 9 de 10 colegas acertaram, com respostas variadas: nenhum destaque | unidade, `correcao-de-objetiva.test.ts` | devolver `errouOndeATurmaAcertou` ao `padrao_de_erro` |
| RF1 | A mesma alternativa em 4 respondidas, com erro: `padrao_de_erro`; em branco: `em_branco`; 40 pontos abaixo do histórico (≥ 5 questões): `fora_do_historico`; 39: nada | unidade | `>=` trocado por `>` na distância |
| RF1 | `quaseTodosAcertaram`: 9 de 10 corrigidos, sim; 8 de 10, não; 4 de 4, não (menos de 5) | unidade, `lote.test.ts` | tirar o mínimo de corrigidos |
| RF1 | O `apresentado` gravado traz `quaseTodosAcertaram` igual ao de `GET …/correcao` | integração, `correcao.int.test.ts` | montar o `apresentado` por outra função |
| RF2 | Lote **aprovado**, questão 2 corrigida de B para C: nasce um pendente com `substitui_id`; o aluno continua lendo o diagnóstico e o gabarito anteriores (`meu-diagnostico`, desempenho, memória do Tutor) até a aprovação | integração, `gabarito.int.test.ts` | o aluno ler o efetivo em vez do `gabaritoDoLote` |
| RF2 | Aprovar o recorrigido: o anterior `substituida`, o novo `aprovada`, **duas** validações, `lote.aprovado` com `substituiu`; o aluno lê o novo; desempenho e histórico contam a aplicação uma vez | integração | não mudar o anterior; ou o desempenho filtrar `aprovada` e `substituida` |
| RF2 | O lote `substituida` só existe com o registro da validação: o banco recusa (23514, `entrega_lote_aprovado_com_validacao`) o `substituida` sem `validacao_do_lote`, no insert e no update a partir de `pendente`, como o `aprovada` (D56); com a validação, passa | integração, `correcao-e-atencao.int.test.ts` | tirar o `substituida` do `WHEN` do gatilho ou da função `exigir_validacao_do_lote_aprovado` |
| RF2 | Aprovar o recorrigido sem reabrir os destaques: `DESTAQUES_NAO_ABERTOS`; o `apresentado` não traz abertura herdada (no recalculado no lugar e no que substitui) | integração | copiar as aberturas |
| RF2 | Lote **pendente** corrigido: o mesmo lote, recalculado (`gabarito` novo); a leitura anterior não aprova (`CONFLITO`) | integração | recalcular sem trocar o `gabarito` |
| RF2 | Duas correções antes de reaprovar (Q2, depois Q5): um pendente só, que ainda substitui o mesmo aprovado; `recorrecao` lista Q2 e Q5; quem mudou é contado contra o **aprovado** | integração | comparar com a versão anterior do pendente |
| RF2 | A mesma questão em sequência, B → C e C → D: o efetivo é D; a segunda linha tem `anterior` C | integração | efetivo pelo primeiro registro; `anterior` lido do artefato |
| RF2 | `recorrecao` no `GET …/correcao`: as questões e, com `substitui`, cada aluno que mudou, antes e agora; no `apresentado`, só as questões, `substitui` e a contagem (o schema estrito recusa acertos por aluno) | integração e unidade (`loteApresentadoSchema`) | gravar a lista por aluno no `apresentado` |
| RF2 | O lote que nasceu no gabarito já corrigido (sem aprovado antes) traz `recorrecao` com as questões contra o artefato, sem `substitui` nem lista de quem mudou, e o `apresentado` sem `mudaram`; o lote que ninguém corrigiu, e o pendente devolvido à alternativa do aprovado, não trazem `recorrecao` | integração, `substituicao.int.test.ts` | `recorrecao` com lista vazia; comparar sempre com o artefato |
| RF2 | O segundo recorrigido, sobre um aprovado que já foi corrigido, lista só a questão nova e conta quem mudou contra esse aprovado | integração, `substituicao.int.test.ts` | comparar com o gabarito do artefato e não com o do aprovado |
| RF2 | O lote que o recorrigido diz substituir e que não está `aprovada`: a aprovação responde `CONFLITO` e nada é gravado | integração, `substituicao.int.test.ts` | `update … 'substituida'` sem `where estado = 'aprovada'` |
| RF2 | Voltar o código: o bloco do runbook devolve o anterior a `aprovada` e rejeita o recorrigido aprovado; o aluno volta a ler o anterior; o pendente e o lote comum ficam como estavam | integração, `substituicao.int.test.ts` | rejeitar o novo depois de devolver o anterior (23505) |
| RF2 | Atividade aplicada em 7A e 7B (encerradas) e 7C (aberta): corrigir em 7A recorrige 7A e 7B; 7C encerra já no efetivo | integração | recorrigir só o `:id` |
| RF2 | Segunda chamada e versão adaptada aplicada (`criarVersaoAdaptada`): recorrigidas junto; corrigir pela aplicação da adaptada grava no original | integração | listar só as aplicações do artefato do `:id` |
| RF2 | Prova no papel com 2 versões embaralhadas: quem marcou a alternativa nova na versão 2 passa a acertar; "Corrigir de novo" passa pelo gatilho `encerrar_papel` | integração | corrigir pela ordem da versão, e não pelo número original |
| RF2 | Outra aplicação encerrada sem lote (ninguém abriu): `sem_lote`; `:id` sem lote (aberta ou sem tentativa): `NAO_ENCONTRADO`, sem `gabarito_corrigido` | integração | tirar "precisa ter lote" |
| RF2 | Função suspensa: o gabarito grava, as abertas com a alternativa nova viram aceitas, nenhum lote muda (`esperando_a_funcao`); retomada, `encerrar` recorrige | integração | conferir a suspensão antes de gravar o gabarito |
| RF2 | O encerrar repetido com o vigente no efetivo não escreve nada | integração | comparar com o gabarito do artefato |
| RF2 | Rejeitar o recorrigido: o aprovado continua; `gabaritoDesatualizado` verdadeiro na correção e na lista; depois de reaprovar, falso; `encerrar` cria outro recorrigido | integração | `gabaritoDesatualizado` comparado com o artefato |
| RF2 | Com aprovado e recorrigido pendente (ou rejeitado), `GET …/correcao`, a lista da turma e a Semana mostram o pendente (ou o aprovado); nunca o substituído; a Semana não responde 500 | integração, `semana.int.test.ts` | `loteMaisNovo` sem o `loteDaTela` |
| RF2 | A Semana mostra **um item de correção por aplicação**, o do lote da tela, no dia em que ele nasceu; o contrato do lote da tela (`GET …/correcao` e a lista da turma) recusa `substituida`; o filtro "Estado" da governança ignora `?estado=substituida` (a linha substituída aparece em "Todos") | integração, `semana-itens.int.test.ts`; unidade, `correcao-e-atencao.test.ts` e `textos-da-governanca.test.ts` | a Semana sem o `idDoLoteDaTela`; `ESTADOS_DO_LOTE_DA_TELA` com `substituida`; o `estadoDoEndereco` aceitando o que o filtro não oferece |
| RF2 | O histórico do `fora_do_historico` e o da abertura do destaque não contam o lote da mesma aplicação, e dizem o mesmo número; também no pendente recalculado no lugar com um lote de outra aplicação aprovado entre a criação e o recálculo, e com o lote de outra aplicação substituído (e o substituto aprovado) entre o cálculo e a abertura; um substituto **rejeitado** antes do corte não tira o lote dele do histórico | integração | `excetoAplicacao` só no cálculo; recalcular sem `antes = criadaEm`; só `aprovada` no histórico com corte; "substituto decidido" no lugar de "aprovado" |
| RF2 | Corrigir para a alternativa efetiva: `GABARITO_JA_E_ESTE`, nada gravado | integração | gravar a linha |
| RF2 | Lote de antes da F6d (`gabarito` nulo) lê o gabarito do artefato | integração | ler o efetivo |
| RF2 | A explicação: depois da reaprovação, `meu-diagnostico` da questão corrigida (também na versão adaptada) não traz a `explicacao` e traz `gabaritoCorrigidoEm`; com o recorrigido ainda pendente, traz a explicação e não traz `gabaritoCorrigidoEm`; `GET /v1/artefatos/:id` traz o efetivo e as correções; o PDF diz o efetivo na página do gabarito e não traz explicação nenhuma (ele nunca a imprimiu); a visualização do artefato mostra o efetivo e marca a explicação | integração e unidade (`pdf-do-artefato.test.ts`, `ConteudoDoArtefato.test.tsx`) | devolver `questao.explicacao` |
| RF2 | A adaptação pedida depois da correção nasce com o efetivo, e `exigirAdaptacaoFiel` compara com o efetivo; a correção que chega enquanto o modelo gera a versão a deixa no gabarito de antes, e a conferência a recusa | unidade, `conferencia.test.ts`; integração, `artefato.int.test.ts` | comparar com o conteúdo do original; ler as correções só no `preparar` |
| RF2 | A versão adaptada pedida depois da correção não herda a explicação escrita para o gabarito anterior: na questão em outro gabarito, ela não vai ao modelo, e a versão grava a frase fixa no lugar, também por cima do que o modelo devolver; o aluno a lê no `meu-diagnostico`; a questão devolvida ao gabarito do modelo fica com a explicação | unidade, `conferencia.test.ts`; integração, `explicacao.int.test.ts` e `artefato.int.test.ts` | gravar a `explicacao` que o modelo devolveu |
| RF2 | A auditoria `gabarito.corrigido`, com o professor, a data, o antes, o depois, as aplicações recorrigidas e as aceitas, só ids; a consulta de auditoria do lote responde a cadeia (aprovado, gabarito corrigido, substituto) | integração, `gabarito.int.test.ts` | não gravar a auditoria |
| RF2 | Governança: `aprovada` e `substituida` contam como aprovadas por pessoa; o `geradoPorIa` não conta o recorrigido; o arquivo do titular mostra a substituída como "substituída por nova correção", com os números | integração, `governanca.int.test.ts`, `arquivo-do-titular.int.test.ts` | contar só `aprovada`; o `else` do titular |
| RF2 | O contrato do `meu-diagnostico` (`packages/shared/src/atividade/prova.ts:203`) tem `explicacao` opcional, e a tela do aluno sem ela não quebra | unidade (`packages/shared`, componente) | `explicacao` obrigatória |
| RF3 | Aluno com resultado aprovado contesta a questão 3 marcando a C (gabarito B): 201; a segunda, na mesma questão: `JA_CONTESTADA`, uma linha | integração, `contestacao.int.test.ts` | upsert no lugar do `on conflict do nothing` |
| RF3 | Marcando a própria alternativa do gabarito, a 5, ou com chave a mais (texto livre): `ENTRADA_INVALIDA` | unidade (`packages/shared`) e integração | schema sem `.strict()` |
| RF3 | Lote pendente, rejeitado ou sem lote: `NAO_ENCONTRADO`, sem linha. No pendente e no rejeitado o aluno tem a correção; sem lote não há correção naquela aplicação (ela pertence a um lote). Nos três ele tem um resultado aprovado em outra atividade | integração | contestar sem o lote aprovado |
| RF3 | Questão já corrigida de B para C, recorrigido pendente: a contestação que marca C nasce `aceita`, com o último `gabarito_corrigido`, e `situacao` `aceita_esperando`; a que marca D nasce `aberta` | integração | contestar sem comparar o efetivo; aceitar sem comparar a alternativa |
| RF3 | O autor do último `gabarito_corrigido` da questão foi **eliminado** (`CicloDeVidaService.eliminar`): a contestação que marca a alternativa nova nasce `aceita` (201), com `decidida_por` igual ao `corrigido_por` dele e `gabarito_corrigido_id` do último; com dois registros na questão (B → D por um, D → C por outro), assina o autor do D → C. O aluno não recebe `decidida_por` | integração, `contestacao.int.test.ts` | assinar com o professor da turma ou com o autor do primeiro registro; nascer `aberta` quando o autor não é mais da equipe |
| RF3 | O banco recusa a aceita assinada por quem não fez a correção: insert e update com `decidida_por` de outro professor da mesma escola, com o `gabarito_corrigido_id` de outro registro ou trocando só o `gabarito_corrigido_id` dão 23514, `contestacao_de_questao_aceita_pelo_autor_da_correcao`; assinada pelo `corrigido_por` passa, também depois de a linha do `usuario` dele sair; a recusada segue no `contestacao_de_questao_decidida_por_da_equipe` (23503 com aluno ou professor de outra escola) | integração, `correcao-e-atencao.int.test.ts` | o gatilho novo sem `gabarito_corrigido_id` no `UPDATE OF`; o antigo valendo também na aceita (a do eliminado cai); comparar só a escola do autor |
| RF3 | A `situacao` de uma aceita de C, em cada caso: B → C reaprovado, `aceita_valendo`; B → C pendente, rejeitado ou com a função suspensa, `aceita_esperando`; A → B aprovado e B → C pendente, `aceita_esperando`; C → D pendente, `aceita_valendo` (nada novo antes da reaprovação); C → D ou C → B reaprovado, `aceita_corrigida_de_novo` | unidade (a função da `situacao`) e integração | a `situacao` pelo estado da contestação e pela data, e não pela alternativa contra o lote vigente e o efetivo |
| RF3 | A recusada que marcou C, com o gabarito depois corrigido para C: pendente, `recusada`; reaprovado, `recusada_e_corrigida`; a contestação segue `recusada` no banco | integração | comparar com o efetivo no lugar do lote vigente |
| RF3 | A tela escolhe a frase só pela `situacao` (um texto por valor, §4) | unidade (componente), `areas/aluno/contestacao/contestacao.test.ts` e `Contestar.test.tsx` | escolher o texto pelo estado |
| RF3 | Dois alunos do mesmo laboratório (mesmo IP), 30 cada no minuto (as `JA_CONTESTADA` contam): todas passam; a 31ª do mesmo aluno: 429; outra rota não conta | integração | balde por IP |
| RF4 | O professor lista as da aplicação (nome, questão, alternativa, estado); recusa com 8 a 500 caracteres; o aluno lê estado e justificativa, sem quem decidiu | integração | devolver `decidida_por` ao aluno |
| RF4 | O aluno é transferido de turma depois de contestar: **é o esperado** que a contestação continue na lista e na contagem do professor da turma em que a prova foi feita (a correção é do trabalho feito), e que ele a recuse; o aluno, pelo alcance de hoje (a turma atual), não lê o diagnóstico da turma antiga, e a recebe pelo arquivo do titular (regra anterior: o arquivo lê pelo aluno, sem a turma; `recusa.int.test.ts` não assere o arquivo, e o caso do transferido não tem teste próprio nele) | integração, `recusa.int.test.ts` | juntar a lista ao vínculo atual do aluno na turma |
| RF4 | Justificativa vazia, com 7 ou com 501: `ENTRADA_INVALIDA` | unidade e integração | aceitar fora do limite |
| RF4 | Recusar a aceita ou a recusada: `CONTESTACAO_JA_DECIDIDA`, nada muda (estado final conferido) | integração | `update` sem `where estado = 'aberta'` |
| RF4 | Na Q3, abertas que marcam C e D e uma recusada que marca C, em 7A e 7B; corrigir para C aceita as abertas de C nas duas turmas, com `gabarito_corrigido_id`; a de D segue aberta; a recusada e as de outra questão não mudam; a correção responde com sucesso e grava o `gabarito_corrigido`; a auditoria lista só as aceitas | integração | aceitar só as do `:id`; aceitar sem comparar a alternativa; aceitar em qualquer estado |
| RF4 | As abertas por questão no lote e a contagem na lista da turma: só as da aplicação do `:id`, só `aberta` | integração | contar todas as aplicações ou todos os estados |
| RF4 | A auditoria `contestacao.recusada` gravada, só com ids; a justificativa fora de log e de auditoria | integração e `guardas/log-sem-conteudo-montado` | gravar a justificativa no `depois` |
| RF4 | `GET …/contestacoes` com mais que o teto de 700 (36 alunos e 20 questões, 30 recusadas na questão 1): responde com 700, e as 690 abertas estão todas | integração, `recusa.int.test.ts` | ordenar só por questão e nome, sem as abertas primeiro |
| RF4 | `GET …/gabarito`: o gabarito do artefato, o efetivo, as correções com quem e quando; de cada turma, só nome e estado do lote; das turmas sem vínculo de quem pede, as abertas só como contagem por turma, sem nome, sem questão nem alternativa | integração | devolver as contestações nominais das outras turmas |
| RF5 | Etapas 2 a 6 preenchidas ou marcadas "depende de advogado"; a etapa 5 resolve o `blur` | revisão, `conformidade-reviewer` | — |
| — | A eliminação do aluno leva a contestação (cascata da tentativa); o expurgo do trabalho do aluno também | integração, `ciclo-de-vida.int.test.ts` | FK sem `cascade` |

## 2. Isolamento e alcance

Cada linha usa, para quem está de fora, a entrada que daria o código específico a quem tem alcance (regra 10, item 6).

| Cenário | Camada | Mutação |
|---|---|---|
| Professor da escola B com o id da aplicação de A e a **alternativa efetiva** de A: `NAO_ENCONTRADO` (e não `GABARITO_JA_E_ESTE`) em `POST …/gabarito`; o mesmo em `GET …/gabarito`, `GET …/contestacoes`, `GET …/correcao`; nada gravado | integração, `gabarito.int.test.ts` | conferir o efetivo antes do alcance |
| Professor de B recusa uma contestação de A **já recusada**: `NAO_ENCONTRADO` (e não `CONTESTACAO_JA_DECIDIDA`) | integração, `recusa.int.test.ts` | conferir o estado antes do alcance |
| Aluno de outra turma contesta a **questão 9**, que a atividade de A não tem: `NAO_ENCONTRADO` (e não `ENTRADA_INVALIDA`) | integração | conferir a questão antes do alcance |
| Aluno da 7C, com a mesma atividade aberta na turma dele, contesta a aplicação aprovada da 7A marcando **a alternativa do gabarito do lote**: `NAO_ENCONTRADO` (e não `ENTRADA_INVALIDA`), nenhuma linha | integração | conferir a alternativa antes do alcance |
| Professor de B corrige a **questão 9** de uma atividade de 8 de A: `NAO_ENCONTRADO` (e não `ENTRADA_INVALIDA`) | integração | conferir a questão antes do alcance |
| Professor com vínculo **encerrado** em 7A e aberto em 7B, nas rotas de professor com o `:id` da 7A e a entrada que daria o código específico (a alternativa efetiva, a contestação já recusada): `NAO_ENCONTRADO` | integração | "qualquer vínculo do professor na escola" |
| Professor com vínculo em 7A em outra disciplina, com as mesmas entradas: o mesmo | integração | conferir só a turma |
| Aluno transferido de 7A para 7B contesta a atividade da 7A marcando a alternativa do gabarito do lote: `NAO_ENCONTRADO` | integração | "algum vínculo aberto do aluno" no lugar do da turma |
| Escola sem ano letivo em curso: `NAO_ENCONTRADO` em cada rota nova e nas mudadas (`gabarito`, `GET …/contestacoes` do professor, `POST …/contestacoes` do aluno, `recusar`, `correcao`, `meu-diagnostico`, `encerrar`), nada gravado | integração | tirar o ano em curso do alcance |
| Repository novo (gabarito, contestação, aplicações do artefato) no contexto de A com ids de B: vazio | integração | escopo por parâmetro no lugar de `requireEscolaId` |
| Coordenação em `GET …/contestacoes` e aluno nas rotas de professor, por HTTP: `NAO_ENCONTRADO`; na matriz, `nunca` | integração e unidade (`matriz.test.ts`) | coordenação com `escola` na ação nova |
| Arquivo do titular: a contestação nas versões `completa` e `coordenacao`, sem `decidida_por`; o `gabarito_corrigido` no do professor, nunca no do aluno | integração, `arquivo-do-titular.int.test.ts` | tirar a tabela da versão `coordenacao` |

## 3. Corridas

A ordem das travas é sempre: artefato original, aplicações por id (encerradas `for update`, abertas `for share`), lote
pendente, lote aprovado.

| Trava | Ordem forçada | Cenário | Mutação que o deixa vermelho |
|---|---|---|---|
| Correção × encerrar | o encerrar segura a aplicação aberta depois de ler o efetivo (`esperarNaTrava` no `for update`); a correção espera | o lote sai recorrigido, ou nasce no efetivo: **nunca** um lote no gabarito antigo sem pendente que o substitua | a correção não travar as abertas |
| Correção × resposta da prova aberta | a correção segura as aplicações; um aluno da 7C salva uma resposta | a resposta grava sem esperar a correção terminar: com a correção ainda presa, `pg_locks` não mostra a resposta esperando (sem prazo de relógio) | travar a aberta em `for update` |
| Correção × correção, questões diferentes | a primeira segura o artefato | o lote final tem as duas no `gabarito`; duas linhas | nenhuma sozinha: sem a trava do artefato, a trava `for update` das aplicações encerradas ainda as põe em fila (a trava do artefato se prova no clique duplo) |
| Correção × correção, mesma questão e alternativa (clique duplo) | a primeira segura o artefato | uma linha; a segunda, `GABARITO_JA_E_ESTE` | ler o efetivo antes de travar |
| Correção × aprovar | a aprovação segura o pendente (`lockLote`) | depois, a correção acha o aprovado desatualizado e cria o recorrigido; na ordem inversa, a aprovação responde `CONFLITO` | recalcular o pendente sem travá-lo nem reler o estado |
| Aprovar o recorrigido | — | o anterior passa a `substituida` antes de o novo virar `aprovada`; na ordem inversa, 23505 | inverter os dois `update` |
| Dois cliques em aprovar o recorrigido | `WriteBlockTrigger` no `update … 'substituida'` | uma validação, uma substituição; o segundo, `ENTREGA_JA_DECIDIDA` | substituir antes do `lockLote` (a releitura da F6 fica) |
| Contestar duas vezes | `WriteBlockTrigger` no insert | uma linha; o outro, `JA_CONTESTADA` | "verifica e grava" no lugar do índice único |
| Contestar × corrigir a mesma questão | a correção, presa **depois** do `update` que aceita as abertas (`WriteBlockTrigger` na auditoria `gabarito.corrigido`), segura a aplicação encerrada; a contestação espera no `for share` | marcando a alternativa nova, nasce `aceita`, ligada à correção; marcando outra, nasce `aberta`; na ordem inversa, a correção aceita a da alternativa nova | contestar sem a trava |
| Recusar × corrigir a questão | a recusa segura a contestação | a correção responde com sucesso, acha a recusada e não a muda | a correção seleciona as abertas e atualiza por id, sem `where estado = 'aberta'` |
| Corrigir × recusar | a correção segura a contestação | a recusa: `CONTESTACAO_JA_DECIDIDA`; o estado final é `aceita` | `update` da recusa sem `where estado = 'aberta'` |
| Rejeitar × corrigir de novo | a rejeição segura o pendente | a correção depois cria outro recorrigido sobre o aprovado; o rejeitado fica | a correção ler o estado sem travar (recalcula o rejeitado) |

## 4. Telas: estados, textos e acessibilidade

**Estados.** Cada leitura nova (`GET …/gabarito`, `GET …/contestacoes`, `recorrecao`, o resultado do aluno com a
contestação) tem carregando (`LoadingState`), erro com "Tentar de novo" (`ErrorState`) e, quando lista, vazio que diz o que
aparece ali ("Nenhuma contestação nesta atividade. Quando um aluno contestar uma questão, ela aparece aqui."). O diálogo de
corrigir, durante a recorreção: botão "Corrigindo…" desligado, sem fechar por Esc; depois, o resultado por turma em texto
("7A e 7B: para revisar"; "7C e 8A: nada a recorrigir: a prova ainda está aberta ou ninguém fez"; com a função suspensa: "O
gabarito fica corrigido, e a correção espera a função voltar."). O `sem_lote` é uma frase só: a aberta e a encerrada sem
resposta chegam iguais, e o contrato não as separa (divergência da 10.0). O `recorrigida` se lê com o `estadoDoLote` do
`GET …/gabarito` relido depois do `POST`: `pendente`, "para revisar"; `aprovada` (o `ja_no_gabarito`, nada escrito),
"7A: o resultado aprovado já está neste gabarito". O diálogo mostra a questão pelo número e pela habilidade, com as
alternativas do gabarito de agora e do novo; o enunciado não vem.

**Erros** (código → frase → ação), cada um com teste que lê o texto:

| Código | Frase | Ação |
|---|---|---|
| `JA_CONTESTADA` | "Você já contestou esta questão. A resposta aparece aqui." | relê o resultado |
| `CONTESTACAO_JA_DECIDIDA` | "Esta contestação já foi respondida." | relê a lista |
| `GABARITO_JA_E_ESTE` | "Esta já é a resposta certa da questão." | volta à escolha |
| `CONFLITO` (aprovar) | "A correção mudou desde que você abriu. Confira de novo antes de aprovar." | relê o lote |
| 429 (contestar) | "Muitas contestações em pouco tempo. Espere um minuto e tente de novo." | — |
| prazo ou conexão | "Não sabemos se foi salvo. Confira abaixo antes de tentar de novo." | relê |

**Textos.**
- Aprovar, relatório por questão: "Quase todos acertaram", em texto; nenhuma linha de aluno ganha marca por ela.
  Vem na célula "Acertaram" da questão, depois dos acertos ("9 de 10 · Quase todos acertaram"). O padrão de erro diz só "A mesma alternativa em todas as questões respondidas.": a frase e a pista da anulada
  (`aprovar.ts:63-90`) saem em vez de trocadas, porque a anulada deixou de poder causar o destaque (3.0).
- Corrigir o gabarito (ação oficial): a questão, o de agora e o novo; "A atividade foi aplicada em 7A, 7B e 7C. Cada
  turma volta a 'para revisar', e o resultado anterior vale até a nova aprovação."; as contestações que serão aceitas, as
  que marcam outra alternativa e ficam abertas ("Estas continuam abertas: responda cada uma. O aluno lê a sua justificativa."), e, das outras turmas, só
  as contagens. Com muitas turmas, a lista recolhida com a contagem.
- Recorrigido, no alto: "Gabarito corrigido: questão 2, de B para C (Ana, 01/12, 10h40)"; "N alunos mudaram", recolhido
  (`details`), abrindo antes e agora, até os alunos do lote; "O resultado anterior vale até você aprovar."
- Na tela do gabarito (10.0): das outras turmas, "Contestações abertas nesta atividade em outras turmas: 8A (3). As desta
  questão que marcam a resposta que você escolher também são aceitas." (a contagem que vem é de todas as questões). No
  resultado, a turma cujo lote não está pendente nem aprovado na releitura diz "a correção mudou de novo; confira em
  Atividades da turma", e a turma que já está em outra linha não se repete na frase do `sem_lote`. A lista de quem mudou,
  acima de 60 alunos, fica inteira no documento com `content-visibility: auto`. O aviso de rejeitar e o do resumo mandam
  corrigir o gabarito da questão em vez de rejeitar. Em Atividades da turma, o painel diz por que oferece "Corrigir de
  novo" (e, no lote aprovado, que é ele que os alunos veem até a nova aprovação); pedida a correção com a função
  suspensa, o aviso diz que ela continua no gabarito de antes e quando pedir de novo, nunca "Correção feita".
- Recusar: o aluno e a questão no alto; a justificativa com "Escreva sobre a questão, não sobre o aluno. O aluno lê o que
  você escrever."; a prévia "O aluno vai ler:".
- Na tela das contestações (11.0): a seção "Contestações abertas", na aba Resumo, com "Aceitar é corrigir o gabarito da
  questão. Recusar pede uma justificativa, que o aluno lê."; por questão, "<nome> · acha que a certa é C" (a alternativa
  da contestação, e não a resposta da prova), em ordem de nome; no diálogo de recusar, a linha "Acha que a certa é". "Aceitar"
  abre o diálogo da correção com a alternativa do aluno já escolhida, e confirmar continua sendo outro clique. Só com
  contestações já respondidas, o vazio diz "Nenhuma contestação aberta nesta atividade." com a mesma segunda frase. No
  diálogo de recusar, "Por que você está recusando?" e "O aluno lê a sua justificativa no resultado. O gabarito e o
  resultado não mudam. Fica registrado que você recusou, com a data e a hora."; recusada, "Contestação recusada. A
  justificativa fica no resultado do aluno.". O botão que confirma diz "Recusar". O campo corta em 500 caracteres; o 501 é
  recusado pelo contrato (8.0). Na lista das atividades, "1 contestação aberta" no singular, só na linha.
- Atividades da turma: "Correção para revisar"; "N contestações abertas"; "Corrigir de novo" com `gabaritoDesatualizado`.
- Aluno, por questão: "Contestar esta questão" → "Qual você acha que é a resposta certa?", as alternativas, e o efeito
  antes de enviar ("Quem dá a aula vai ver e responder aqui."). Nenhum campo de texto. Depois, pela `situacao`:
  `aberta`, "Contestação enviada. Quem dá a aula ainda vai responder."; `aceita_esperando`, "Aceita: o gabarito foi
  corrigido. O resultado muda quando quem dá a aula aprovar a nova correção."; `aceita_valendo`, "Aceita: o gabarito foi
  corrigido, e o seu resultado já é o novo."; `aceita_corrigida_de_novo`, "Aceita em <data>. Depois, o gabarito desta
  questão foi corrigido de novo."; `recusada`, "Recusada por quem dá a aula:" com a justificativa; `recusada_e_corrigida`,
  a recusa e "Depois, o gabarito foi corrigido para a alternativa que você marcou." Onde o gabarito do lote vigente difere
  do artefato, contestada ou não: "O gabarito desta questão foi corrigido por um professor da escola em <data>.", sem a
  explicação antiga; com o recorrigido pendente, nada muda.
- "Como estou indo": "Achou uma questão corrigida errado? Conteste no resultado da atividade."
- Textos desmentidos, cada um trocado na tarefa da tela, com teste: `como-estou-indo.ts:15`; `aprovar.ts:54` e as frases
  da anulada (`aprovar.ts:63-90`, que falam da turma acertando); `shared/atividade/correcao.ts:19`; `docs/interface.md` 1.4
  e 1.9; `gallery/sections/surfaces.tsx:32`. "Substituída" em toda tela que mostra o estado da entrega. Na linha de aprovação (`ApprovalLine`), a
  variante `substituida` diz "Aprovado por … · substituída por nova correção", em `info`, e nunca "rejeitou".

**Acessibilidade e aparelho.** Teclado em todo diálogo; foco devolvido a quem abriu; `aria-live="polite"` no resultado de
enviar; marcas em texto, nunca só cor. 360 px com a folha de baixo; alvo de toque pela peça (`docs/interface.md` 10.2).
Testes de componente: nenhum campo de texto no "Contestar"; nenhuma linha de aluno marcada por "Quase todos acertaram".

## 4b. E2E

Nos perfis `chromebook` e `celular`, que já limitam CPU e rede (`e2e/support/profiles.ts`), com axe:

| Fluxo | Arquivo provável |
|---|---|
| A professora aprova o lote, corrige o gabarito de uma questão, vê o que mudou e reaprova | `e2e/professor-gabarito.spec.ts` |
| O aluno contesta uma questão, a professora recusa com justificativa, e o aluno lê | `e2e/aluno-contestacao.spec.ts` |

**O fluxo da contestação** (11.0) são quatro casos contra a API real, um por tela (o aluno contesta, a professora vê a
contagem na turma, a professora recusa, o aluno lê), com o que vem antes de cada um feito pela API. Neles a primeira carga
vai sem a rede do perfil (`loadUnthrottled`, com a CPU limitada); as mesmas telas carregam na rede do perfil nos casos
com a API simulada.

**Cabe na janela, em `Aprovar`** (triagem da 10.0, 02/12). A página de `Aprovar` já rolava a 1366 × 768 antes desta spec, e o
`paginaNaoRola` não se pede dela aqui (fica no `TODO.md`). Mede-se o que a spec acrescenta: o diálogo aberto inteiro dentro da
janela (a caixa entre 0 e a altura do viewport), rolando por dentro; `larguraExcedenteDoDialogo` e `horizontalOverflow` iguais a
zero, nos perfis `chromebook` e `celular`, com a lista de quem mudou aberta no `chromebook`. O vocabulário (`VOCABULARIO_DE_NOTA`)
e a uma ação cheia continuam valendo para a tela inteira. A tela do aluno (`Atividade.tsx`) segue com o `paginaNaoRola`.
