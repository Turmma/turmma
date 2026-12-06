# Cenários — Discursiva e redação (F6c)

> Acompanha `techspec.md`. Cada linha diz o teste, a camada e a mutação que o derruba. Os nomes de arquivo são os prováveis; a
> tarefa fixa o caminho. Precedentes: `apps/api/test/atividade.fixture.ts` (`criarAtividade`, `criarVersaoAdaptada`,
> `aplicarAtividade`, `responderProva` com `enviar = false`, `encerrarAtividade`, `aprovarOLote`, `semearLote`);
> `apps/api/src/atividade/atividade.int.test.ts:173` e `:216` (resposta idempotente e a `sequencia` nas duas ordens);
> `apps/api/src/atividade/correcao/substituicao.int.test.ts:113` e `:182` (lote substituído, duas validações, a ordem dos
> `update`); `apps/api/src/atividade/atividade-isolamento.int.test.ts`; `apps/api/test/write-block-trigger.ts`
> (`esperarNaTrava`); `apps/api/test/input-boundary-late-modules.int.test.ts` (id malformado); `e2e/aluno-prova.spec.ts` e
> `e2e/professor-aprovar.spec.ts`. Nenhum teste dorme; datas pelo banco; nomes e textos inventados (regra 20, item 17). A frase
> sentinela dos testes de texto é única por teste (`SENTINELA-<uuid>`), para a busca no banco e no log não achar outro teste.

## 1. Por RF

| RF | Cenário | Camada e arquivo | Mutação que o derruba |
|---|---|---|---|
| RF1 | 3 objetivas e 2 discursivas: schema aceita; 21 itens no total, recusa; 0 objetivas e 0 discursivas, recusa | unidade, `packages/shared/src/assistente/discursiva.test.ts` | `max(20)` só em `questoes`; `min(1)` tirado |
| RF1 | Limite de caracteres da discursiva: 1.500 passa, 1.501 recusa, 99 recusa | unidade | trocar 1500 por 5000 |
| RF1 | A atividade mista é aplicada, respondida, encerrada e aprovada; o lote tem a correção das 3 objetivas e as 2 discursivas corrigidas | integração, `apps/api/src/atividade/discursiva/discursiva.int.test.ts` | — (caminho feliz; prova a costura) |
| RF1 | Numeração: com 3 objetivas, a 1ª discursiva é a 4; com "embaralhar questões", as objetivas trocam de ordem e as discursivas seguem 4 e 5 | unidade e integração (`embaralhamento.int.test.ts` de precedente) | embaralhar as discursivas junto |
| RF2 | Redação com objetiva junto: recusa; redação com 2 itens: recusa; redação de 5.000 passa, 5.001 recusa | unidade | tirar o `refine` da redação sozinha |
| RF2 | Redação à mão (`POST /v1/artefatos/a-mao`) aplicada e encerrada: `correcao` com `total = 0`, `por_habilidade` vazio, sem destaque `em_branco` se a redação foi escrita | integração | `em_branco` só pelas objetivas (`emBranco == total` com 0) |
| RF3a | `PUT /v1/artefatos/:id/discursivas` antes de aplicar grava; depois de aplicar, `CONFLITO` e nada muda; depois de adaptar, `CONFLITO` | integração, `apps/api/src/artefato/discursiva-a-mao.int.test.ts` | tirar a conferência da aplicação; tirar a da adaptação |
| RF3a | A versão adaptada de uma atividade mista leva as discursivas iguais, e o adaptador falso não recebe nenhum enunciado de discursiva | integração (`adaptacao.command`) | mandar as discursivas ao modelo |
| RF1 | Na rota: artefato com 15 objetivas e `PUT` de 6 discursivas, recusado; redação num artefato com objetivas, recusada; `textoMotivador` numa discursiva comum, recusado | integração | conferir a soma só no schema |
| RF3a | A atividade gerada cuja versão adaptada tem a entrega pendente segue recusada no aplicar mesmo com discursivas acrescentadas; a feita à mão aplica sem entrega | integração | dispensar a entrega quando há discursiva |
| RF3a | `PUT :id/discursivas` num plano de aula: recusa | integração | aceitar qualquer `tipo` |
| RF3a | A atividade sem objetiva ganha a versão adaptada sem chamar o modelo: nenhuma entrada, nenhum consumo, as discursivas iguais, a entrega pendente (2.0) | integração, `apps/api/src/artefato/discursiva-a-mao.int.test.ts` | tirar o caminho sem modelo |
| RF2 | Redação sem gênero: recusa (2.0) | unidade, `packages/shared/src/assistente/discursiva.test.ts` | exigir o gênero de ninguém |
| RF1 | As duas rotas de escrita gravam 20 discursivas com a rubrica no teto, mais de 100 KB de corpo (2.0) | integração e unidade (`apps/api/src/configure-app.test.ts`) | as duas rotas no teto de 100 KB |
| RF4 | Rubrica: 0 critérios recusa, 7 recusa; nível com 1 recusa, 7 recusa; 5 critérios com 6 níveis "0" a "200" passa | unidade | `min(2)` nos níveis tirado |
| RF7 | `mostrarRubrica` falso: `GET :id/prova` não traz `rubrica`; verdadeiro: traz | integração | devolver sempre a rubrica |
| RF7 | Aplicada a atividade, o `PUT` das discursivas (e portanto da rubrica) é `CONFLITO` | integração | (o mesmo da RF3a) |
| RF7, RF13 | Aplicar **sem** `mostrarRubrica` e **sem** `correcaoCega`: a prova traz a rubrica e `…/respostas` vem cega | integração | `.default(false)` no DTO |
| RF7, RF13 | Segunda chamada de uma aplicação com a rubrica escondida e sem cega: herda os dois; a semente é outra (a ordem dos `ref` difere) | integração (`segunda-chamada.int.test.ts:314` de precedente) | segunda chamada com os padrões |
| RF8 | Texto gravado e relido: `GET :id/prova` devolve o texto e a `sequencia` | integração | não devolver o texto salvo |
| RF8 | Texto chegado depois do limite (`TEMPO_ESGOTADO`) não grava; o encerramento corrige com o anterior | integração (`prova-online-aluno.int.test.ts` de precedente) | comparar o limite com o relógio do cliente |
| RF8 | Texto depois do envio do aluno, e depois do encerramento numa atividade sem relógio: `ATIVIDADE_ENCERRADA`, nada gravado | integração | conferir o estado antes da trava |
| RF8 | `PUT` do aluno antes da janela, e sem tentativa começada: recusado como a objetiva, nada gravado | integração | tirar a conferência da janela; a da tentativa |
| RF8 | Tempo esgotado na tela: o aluno lê por que o texto não entrou ("vale o último texto salvo") | unidade de tela | mostrar "Resposta salva", ou nenhuma frase |
| RF8 | Cadência, com relógio falso: 60 s digitando sem parar dão no máximo 6 `PUT` e ao menos 3 em 30 s; parar grava 3 s depois; no último minuto, a cada 5 s; sair do item, enviar, `pagehide` e `visibilitychange` gravam na hora, mesmo dentro dos 10 s; o texto digitado 5 s antes do limite grava antes do limite | unidade, `apps/web/src/areas/aluno/` | tirar o mínimo de 10 s; tirar o máximo de 10 s; o envio respeitar os 10 s |
| RF8 | Janela final pelo relógio do servidor: com o relógio do cliente 2 min adiantado e 2 min atrasado, a cadência de 5 s começa no último minuto do servidor | unidade, relógio falso | usar `Date.now()` sem o desvio do servidor; não apertar no último minuto |
| RF8 | O espelho recebe o texto a cada segundo de pausa, antes da gravação | unidade, relógio falso, `espelho-da-fila.test.ts` | escrever no espelho só ao gravar |
| RF8 | Duas abas: a resposta com `sequencia` maior que a enviada faz a tela reler o texto e avisar, sem "Resposta salva" | unidade de tela | mostrar "Resposta salva" |
| RF8, borda | Aluno transferido com a discursiva aberta: o `PUT` dele depois de sair é recusado; o texto confirmado fica no lote da turma de origem e entra nas pendências de lá; o professor da turma nova não alcança a tentativa | integração (`prova-no-papel/leituras.int.test.ts:406` de precedente) | ler a turma atual do aluno |
| RF8 | Queda de rede (e2e): o aluno digita, a rota cai (`page.route` aborta), "Resposta salva" não aparece; a rota volta, o texto sobe e "Resposta salva" aparece; recarregar mantém o texto | e2e, `e2e/aluno-discursiva.spec.ts` | mostrar "Resposta salva" antes da confirmação |
| RF9 | 1.501 caracteres na discursiva de 1.500: `TEXTO_ACIMA_DO_LIMITE` antes de gravar, também por `fetch` direto | integração | conferir só no web |
| RF9 | O contador diz "faltam N caracteres" e o campo não aceita passar do limite | unidade de tela | `maxLength` tirado |
| RF9 | Emoji e acento composto no limite: a contagem do web e a da API dão o mesmo número | unidade e integração | contar `length` de um lado e pontos de código do outro |
| borda | Colar texto no campo não mostra aviso e não chama nada além do `PUT` do texto (D57: o vedado é testado) | unidade de tela | um `onPaste` que avisa ou registra |
| RF10 | Na discursiva, nenhum "Pedir ajuda ao Tutor"; na objetiva da mesma atividade, sim | e2e e unidade de tela | mostrar o botão por atividade e não por item |
| RF10 | `turno.command`: `?questao=4` (discursiva) não leva questão ao Tutor | integração, `apps/api/src/tutor/tutor.int.test.ts` | ler `discursivas` em `questaoSemGabarito` |
| RF11 | Encerrada a mista com 30 alunos e 5 em branco na discursiva 4: `discursivasPendentes` = `{4: 25, 5: …}`; a fala da entrega e a fila do início dizem quantas esperam; cada correção salva baixa a contagem | integração de `GET /v1/entregas` (o lote pendente traz `discursivas { objetivas, pendentes: 25 }`; a versão adaptada e o lote só de objetivas não trazem o campo; a decidida traz `pendentes: 0`; uma correção salva baixa para 24) e unidade de `falaDaEntrega` (mista com e sem pendentes; redação sem "Corrigi"; singular) e `fila-do-professor.ts` (o `detalhe` com o número; `esperaNaTurma` segue 1 por entrega) (divergência da 14.0) | contar a em branco como pendente; a redação dizer "Corrigi" |
| RF11, RF14 | O aluno que abriu a prova e não tocou na discursiva 5 (sem linha): aparece em `…/respostas` como em branco, com `ref`; conta em `emBranco`, não em pendentes; aceita devolutiva com `niveis` nulo. O que faltou (sem tentativa) fica fora da lista e das contagens | integração | listar só as linhas da tabela |
| RF12 | Salvar a correção com um nível por critério e a devolutiva grava `corrigida_por` = professor da sessão; salvar de novo antes de aprovar atualiza a mesma linha (versão 1) | integração | inserir versão nova a cada salvar |
| RF12 | Nível fora da rubrica (índice 6 num critério de 6 níveis) ou número de níveis diferente do de critérios: `NIVEL_INVALIDO` | integração | não comparar com a rubrica |
| RF12 | Devolutiva de 1.501 na discursiva e de 3.001 na redação: recusa | integração | um teto só |
| RF12 | O aluno não lê a correção antes da aprovação (`meu-diagnostico` responde `NAO_ENCONTRADO`) | integração | ler a versão pendente |
| RF12 | Nível negativo: `NIVEL_INVALIDO` | integração | tirar o piso 0 |
| RF12 | Com 3 corrigidas, a tela abre na 4ª; devolutiva vazia com nível mostra o aviso e salva | unidade de tela | abrir sempre na primeira |
| RF12 | Durante a prova (aplicação aberta), `GET …/respostas` e o `PUT` da correção respondem o 404 de id inexistente, e o corpo não tem a sentinela | integração | tirar a conferência do encerramento |
| RF13 | Cega: as respostas do `GET …/respostas`, do `PUT` da correção e dos erros dele (`CONFLITO`, `NIVEL_INVALIDO`) não trazem `aluno`, nem id nem nome, nem o id da tentativa; a busca pelo id e pelo nome de cada aluno no corpo inteiro não acha (o aluno que escreveu o próprio nome no texto fica fora da busca pelo nome, e o texto dele volta idêntico) | integração | devolver `aluno` com `cega`; ecoar o aluno no erro |
| RF12 | `GET …/respostas` traz `questao` com o enunciado, o formato, o limite e a rubrica da discursiva pedida (a 5 e não a 4), também com `mostrarRubrica` falso; na redação, `genero` e `textoMotivador`; nada de `habilidade` (divergência da 13.0) | integração | reusar a discursiva da prova do aluno, que tira a rubrica; ler a discursiva de outro número |
| RF13 | A ordem é a mesma em duas leituras, e diferente da ordem de nome, de id, de criação da tentativa e de envio, em 30 alunos | integração | ordenar por nome; por id; por criação |
| RF13 | `ref` de uma tentativa apagada (eliminação do titular) entre o `GET` e o `PUT`: 404, e nenhuma correção nasce em outro aluno | integração | gravar pela posição na lista |
| RF12, RF13 | A devolutiva acima do teto do formato é `ENTRADA_INVALIDA` (a de 1.500 passa na discursiva e a de 3.000, na redação); a `ref` malformada, a de outra aplicação e a de tentativa apagada dão o mesmo 404; as duas rotas respondem `Cache-Control: no-store` (divergência da 7.0) | integração | tetos trocados entre os formatos; a `ref` que responde outro erro; esquecer o cabeçalho |
| RF13 | `semente_da_cega` não aparece em nenhuma rota (busca no corpo das rotas do professor e do aluno sobre a aplicação) | integração | expor a semente no `GET :id/correcao` |
| RF13 | `cega` gravado: verdadeiro antes de revelar; falso na correção editada depois de revelada e na versão de reabertura; o `apresentado.cega` diz se alguma foi feita com o nome à vista | integração | gravar `cega` só da opção da aplicação |
| RF13 | Com todas as discursivas corrigidas, menos uma, `revelada` falso; corrigida a última, verdadeiro e com `aluno` | integração | revelar por questão e não pelo lote |
| RF13 | Cega com todas as respostas em branco: `revelada` verdadeiro desde o começo, com o nome ao lado das em branco (por vacuidade, intencional; divergência da 7.0) | integração | exigir uma correção para revelar |
| RF13 | `correcaoCega` falso: `aluno` vem desde o começo, e a correção grava `cega = false` | integração | ignorar a opção |
| RF14 | Resposta vazia ou só de espaços conta como em branco: `emBranco`, sem pendência; correção com devolutiva e `niveis` nulo é aceita; com `niveis` é `NIVEL_INVALIDO` | integração | `texto is null` sem `btrim` |
| RF15 | Uma discursiva pendente: `aprovar-lote` responde `DISCURSIVAS_PENDENTES` e nada grava; inserir a validação direto no banco é recusado pelo gatilho | integração | tirar a conferência do service (o gatilho segura); tirar o gatilho (o teste do banco) |
| RF15 | O gatilho da validação, no banco: pede correção só da resposta de aluno com `correcao` naquela entrega; sem linha, ou só com espaço, tabulação e quebra de linha, é em branco; a correção que o liberou fica travada até o commit | integração, `packages/core/src/db/schema/discursiva.int.test.ts` | tirar o `texto ~ '\S'`; tirar a entrega da leitura da `correcao`; tirar o `for share` |
| RF15 | A validação apontada por uma versão aprovada não sai antes da tentativa (FK sem cascata, e a aprovada não se apaga direto): a limpeza de teste (`sessao.fixture.ts`) a apaga depois dela | integração, o caso do catálogo das FKs e o `fechar` do arquivo do titular | pôr a validação antes da correção na ordem de limpeza |
| RF15 | Aprovado: `apresentado.discursivas` com corrigidas, em branco, `cega` e `corrigidasPor` (dois professores no lote, os dois, em ordem de id e só pelo id); as versões pendentes ganham `aprovada_em` e `validacao_id` na mesma transação, e a aprovada de um lote anterior mantém a `validacao_id` dela | integração | marcar `aprovada_em` fora da transação |
| RF15 | A correção que chega entre a leitura e a aprovação muda as contagens lidas: a aprovação responde `CONFLITO` sem gravar, e, lida de novo, aprova; `cega` é falso se uma correção foi refeita com o nome à vista, e a resposta em branco por espaço, tabulação e quebra de linha conta em branco (divergência da 8.0) | integração | marca de leitura sem as discursivas; `cega` lido da versão mais antiga; `discursivaEscrita` fora da contagem |
| RF15 | O diálogo de confirmar mostra os mesmos números que o service grava em `apresentado.discursivas` (a tela lê o que a rota do lote devolve, e o teste compara os dois) | unidade de tela e integração | o diálogo contar no cliente |
| RF15 | O diálogo de aprovar mostra turma, avaliação, corrigidas, em branco, se foi às cegas e o nome de cada um de `corrigidasPor` | unidade de tela | tirar um dos seis do diálogo |
| RF15 | Erro ao aprovar: "Não foi possível aprovar. Nada foi publicado. Tente de novo em instantes.", e o lote segue pendente na tela | unidade de tela | marcar aprovado antes da resposta da API (otimista) |
| RF15 | `validacao_id` de outra escola ou de outra aplicação: o banco recusa (FK composta) | integração | FK de coluna única |
| RF15 | Primeiro lote rejeitado: as versões pendentes seguem pendentes, e o lote seguinte (novo encerrar) as leva; o aluno não lê nada | integração | apagar as pendentes em toda rejeição |
| RF15 | `correcao_de_objetiva` suspensa: encerrada sem lote, o professor corrige as discursivas; aprovar espera o lote; `GET :id/correcao` responde 404 (sem lote) e as pendentes se contam por `CorrecaoRepository.discursivasPendentes`, uma entrada por discursiva (6.0) | integração (`atividade.int.test.ts:531` de precedente) | exigir o lote para corrigir |
| RF15, regra do PRD §6 | Gabarito corrigido (F6d) numa mista aprovada: o lote recorrigido leva as correções discursivas aprovadas; aprovar não dá `DISCURSIVAS_PENDENTES`; o aluno segue lendo a devolutiva | integração (`gabarito.int.test.ts` de precedente) | prender a correção discursiva ao lote |
| RF16 | Aprovado, `PUT` sem `reabrir`: `CONFLITO`; com `reabrir`: versão 2 pendente, lote novo pendente com `substituiId`, auditoria `correcao_discursiva.reaberta`; o aluno lê a versão 1 | integração (`substituicao.int.test.ts` de precedente) | atualizar a versão 1 no lugar |
| RF16 | Reaprovado: o lote anterior `substituida`, duas validações, o aluno lê a versão 2; as objetivas com o mesmo resultado | integração | recorrigir as objetivas com outro gabarito |
| RF16 | A versão aprovada não muda nem some por `update`/`delete` direto no banco, com a tentativa existindo (gatilho) | integração | tirar o gatilho de imutável; gatilho só em `update` |
| RF16 | Reabrir o aluno A e depois o B, com o substituto pendente: um lote pendente só; a aprovação marca as duas versões | integração (`substituicao.int.test.ts:348` de precedente) | criar lote a cada reabertura |
| RF16 | Rejeitar o lote substituto: a versão 2 é apagada, com `correcao_discursiva.descartada` na auditoria; o aluno segue lendo a versão 1; reabrir outro aluno depois cria um lote que aprova só a versão nova dele, e a rejeitada não chega ao aluno | integração | manter as pendentes na rejeição do substituto; o `meu-diagnostico` ler a versão do lote mais novo |
| RF16 | `reabrir` onde não há o que reabrir (a aplicação que nunca teve o lote aprovado, ou a resposta que já tem versão pendente): grava no lugar, sem versão nova, sem lote e sem auditoria | integração | criar a versão 2 sempre que vem `reabrir` |
| RF16 | `correcao_de_objetiva` suspensa: a reabertura que criaria o lote responde `FUNCAO_SUSPENSA` e não grava versão, lote nem auditoria; com o substituto já pendente, a reabertura se junta a ele; retomada a função, reabrir cria o lote | integração | consultar a suspensão antes de olhar o lote pendente; deixar a versão gravada sem lote |
| RF14, RF16 | Lote aprovado: a devolutiva numa resposta em branco sem correção, sem `reabrir`, responde `CONFLITO`; com `reabrir`, nasce a versão 1 pendente num lote pendente (o que existe ou um substituto) | integração | upsert fora de lote depois da aprovação |
| RF16 | "Rever correção" pede confirmação com o aluno (ou "Resposta 7"), a questão, "segue lendo a versão anterior" e "o lote volta a esperar aprovação", antes de chamar `reabrir` | unidade de tela | chamar `reabrir` direto |
| RF17 | `meu-diagnostico` aprovado traz texto, rubrica, nível por critério, devolutiva e o nome de quem corrigiu; nenhum campo de total, soma, média ou percentual; o professor eliminado sai sem nome; quem só encerrou o vínculo segue com o nome | integração e contrato (`apps/api/test/contracts.test.ts`) | somar os níveis |
| RF17 | Redação (só discursiva): o `meu-diagnostico` traz `acertos: 0` e `total: 0` (o esquema da 2.0 os exige; o `total` é o número de objetivas, e não uma soma de níveis), nenhuma questão nem habilidade, e nenhum total, soma, média ou percentual nas `discursivas` (divergência da 8.0); a tela do resultado e a de Aprovar não mostram "0 de 0" nem a assinatura da correção por IA; o histórico do destaque e "Como estou indo" não trazem esse lote | contrato (as `discursivas`, em `contracts.test.ts`), integração (os zeros, em `aprovar-com-discursiva.int.test.ts`) e unidade de tela | mostrar o resumo com `total = 0` |
| RF17 | Na mista, a parte discursiva fica fora do bloco assinado pela IA, com a assinatura do professor; em branco, "Você não respondeu esta questão.", sem rubrica vazia | unidade de tela | renderizar a discursiva dentro do bloco com a `AgentSignature` |
| RF17, D66 | Com o adaptador falso, a entrada do turno do Tutor (a que `comando.preparar` monta; `execucao_agente.entrada` guarda só `{ tarefa }`, ver a nota da 10.0 no fim da §4) de um aluno com a redação aprovada não traz esse lote nem o total 0 | integração, `apps/api/src/tutor/tutor.int.test.ts` | a memória ler o lote sem olhar o `total` |
| §7b(d) | O artefato à mão: sem `AgentSignature` na tela e sem o aviso "gerado por inteligência artificial" no PDF; a governança não conta o lote de `total = 0` como gerado por IA | unidade de tela e integração | selo em todo artefato; contar todo lote |
| §7b(d) | No PDF, a versão adaptada do artefato à mão, ainda pendente: a marca de rascunho em toda página e nenhum aviso de IA (3.0) | unidade e integração (`pdf-do-artefato.test.ts`, `discursiva-a-mao.int.test.ts`) | o aviso do rascunho ignorar o `escritoAMao` |
| RF2, §7b(d) | O PDF da atividade sem objetiva não tem página de gabarito; o da versão adaptada dela tem a página "Para o professor" com os tipos, fora da folha do aluno (3.0) | unidade (`pdf-do-artefato.test.ts`) | a página "Gabarito" vazia; a adaptada sem a página dos tipos |
| §7c | O PDF do pior caso cede o event loop antes de cada discursiva: menos de 2 s no total e de 100 ms no maior trecho sem ceder (3.0) | unidade (`pdf-do-artefato.test.ts`) | o gerador sem ceder; a cedência que não devolve o event loop |
| §7c | O PDF do artefato: um por usuário, três por escola, dois por instância; `429 PDF_OCUPADO` com motivo e `Retry-After`; a vaga volta em toda saída; quem não alcança o artefato recebe `404` e não toma vaga (3.0) | integração (`exportacao-do-pdf.int.test.ts`) | sem a recusa; as chaves dos cadernos; sem soltar a vaga |
| §7c | A duração e o maior trecho sem ceder do PDF do artefato saem por escola e nada mais; a recusa vai ao log só com ids (3.0) | integração (`exportacao-do-pdf.int.test.ts`) | o rótulo com o artefato; o valor em milissegundos |
| §6, §7b(d) | A versão adaptada de um artefato escrito à mão da outra escola responde ao PDF como o inexistente (3.0) | integração (`discursiva-a-mao.int.test.ts`) | o artefato lido sem o escopo da escola |
| §7b(c) | `mvp-tables.int.test.ts`: `devolutiva` só passa em `correcao_discursiva`, e `mostrar_rubrica` só em `atividade_aplicada` e como `boolean`; noutra tabela, com outro nome ou outro tipo, recusadas | integração | liberar a palavra em qualquer tabela; tirar a conferência do tipo |
| RF17 | E2E de ponta a ponta: o professor escreve a redação à mão, aplica, o aluno escreve, o professor encerra, corrige às cegas, aprova; o aluno lê a devolutiva | e2e, `e2e/professor-discursiva.spec.ts` | — |

## 2. Isolamento

Cada rota nova (`POST a-mao`, `PUT :id/discursivas`, o `PUT` do aluno, `GET …/respostas`, o `PUT` da correção) e cada leitura
que ganhou discursiva (`prova`, `meu-diagnostico`, `GET :id/correcao`), com o mesmo corpo de 404 e nada gravado para: id da
escola B; escola sem ano letivo em curso (precedente `prova-no-papel-isolamento.int.test.ts:138`); aplicação do ano anterior da
mesma escola; turma da mesma escola sem vínculo; vínculo encerrado nesta turma com outro aberto noutra, e vínculo na mesma
turma em outra disciplina (precedentes `prova-no-papel-isolamento.int.test.ts:106`, `contestacao/recusa.int.test.ts:436`);
vínculo pendente e contestado; aluno de outra turma; `ref` de outra aplicação; `numero` de uma objetiva ou além da última
discursiva; id malformado. Papéis do PRD §4: o aluno (também o dono da resposta) em `GET …/respostas` e no `PUT` da correção; a
coordenação nas mesmas; o professor no `PUT` do aluno; todos 404. As rotas novas entram na `matriz.test.ts`. No repository, contexto da escola A com os ids da B não acha nada (remover o `eq(escolaId)` de
cada leitura deixa o teste vermelho, e tirar o `eq(anoLetivoId)` deixa o do ano anterior). Arquivo: `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts`.

## 3. Corridas

| Trava | Ordem forçada | Mutação que o deixa vermelho |
|---|---|---|
| Texto em duas abas | `PUT` com `sequencia` 7 segura a trava da tentativa (`for update`; `esperarNaTrava` casando pela consulta da tentativa); o de 5 chega depois; nas duas ordens, fica o 7 | `where excluded.sequencia > …` tirado |
| Texto × encerramento | o encerramento segura a trava da aplicação; o `PUT` chega depois e recebe `ATIVIDADE_ENCERRADA`; na ordem inversa, o texto entra e o encerramento o conta nas pendências | conferir o estado antes da trava |
| Correção × aprovação | com tudo corrigido, a aprovação segura a trava da aplicação; a edição de uma correção pendente chega depois e responde `CONFLITO` (a versão virou aprovada; sem `reabrir`); na ordem inversa, a edição entra e a aprovação leva a versão editada | a correção travar a aplicação em `for share` |
| Aprovação × correção que falta | a correção de uma discursiva pendente segura a trava; a aprovação chega depois e só passa depois dela, vendo zero pendente | conferir pendentes antes da trava |
| Duas correções da mesma resposta | a primeira segura a trava da aplicação; a segunda chega depois; fica uma linha pendente, com a devolutiva exata da segunda | trocar o upsert por um insert da versão seguinte |
| Clique duplo no `a-mao` | dois `POST` com a mesma `chaveEnvio` em paralelo: o primeiro para depois do insert, o segundo espera no índice único; um artefato, e os dois respondem o mesmo id. A chave do colega da mesma turma é 404, a mesma chave noutra escola grava o dela | tirar o `on conflict` |
| Edição × aplicar | o `PUT` das discursivas segura a trava do artefato; o `aplicar` chega depois e aplica o novo; na ordem inversa, o `PUT` recebe `CONFLITO` | conferir a aplicação antes da trava |
| Edição × adaptação | o `PUT` segura a trava do artefato; o `concluir` da adaptação chega depois e copia as discursivas novas; na ordem inversa, o `PUT` recebe `CONFLITO` | copiar do artefato lido no `preparar` |
| Reabrir duas vezes | dois `reabrir` da mesma resposta: uma versão 2 só, um lote novo só | sem trava na reabertura |
| Reabrir dois alunos | os dois `reabrir` em paralelo, um segurando a trava: um lote pendente só, com as duas versões | criar lote sem olhar o pendente |
| Reabrir × gabarito corrigido | o gabarito corrigido (F6d) segura a trava e cria o lote pendente; a reabertura chega depois e se junta a ele; na ordem inversa, o gabarito recalcula o lote da reabertura | dois lotes pendentes (23505) |
| Aprovar duas vezes | dois cliques: uma validação, as versões com uma `validacao_id` só (precedente `substituicao.int.test.ts:200`) | marcar `aprovada_em` sem filtrar `aprovada_em is null` |
| Rejeição × reabertura | a rejeição do substituto segura a aplicação (`for key share`); a reabertura de outro aluno chega depois e cria um lote novo, sem a versão descartada; na ordem inversa, a reabertura se junta ao substituto e a rejeição descarta as duas. Estado final: nenhuma versão pendente presa a lote rejeitado | rejeitar sem travar a aplicação |
| Aprovar × rejeitar o substituto | a aprovação para depois do `lockLote` e antes de marcar `aprovada_em`; aprovação primeiro: a rejeição responde `ENTREGA_JA_DECIDIDA` e a versão 2 fica aprovada; rejeição primeiro: a aprovação é recusada, a versão 2 apagada, sem validação nova | apagar antes de travar o lote (o vermelho esperado é 40P01) |
| Índice parcial | duas versões pendentes da mesma resposta inseridas direto no banco: 23505 | tirar o índice parcial |

## 4. A IA não chega ao texto (§7b)

| Cenário | Camada | Mutação |
|---|---|---|
| Guarda: a função recebe a lista de arquivos; em cada pasta proibida (`packages/core/src/ia/`, `apps/api/src/ia/`, `tutor/`, `assistente/`, `governanca/`, os processadores de IA do worker), um caso com o import da tabela (também pelo barril `@educa/core`), um com o import de `atividade/discursiva/` e um com `resposta_discursiva` em SQL cru falham; nos permitidos, passam | unidade, `tools/guardas/discursiva-fora-da-ia.test.ts` | tirar uma pasta da lista; procurar só o import |
| Ponta a ponta com o adaptador falso: a sentinela escrita pelo aluno não está em nenhuma `execucao_agente.entrada`, no log capturado, no `apresentado` nem no relatório do lote, depois de encerrar, corrigir, aprovar, rodar o Tutor numa objetiva, o Assistente, o relatório da correção e o Analista na turma | integração | mandar a resposta ao relatório do lote |
| As duas tabelas estão em `tools/guardas/tabelas-do-nucleo.mjs`: consulta a elas fora de repository falha na guarda | unidade, `tools/guardas/tabelas-do-nucleo.test.ts` | tirar uma das duas linhas |
| `correcao_discursiva` sem `corrigida_por`, ou com um aluno no lugar, é recusada pelo banco | integração (`mvp-tables.int.test.ts` de precedente) | tirar o gatilho da equipe |

Divergência da 10.0 (06/12/2026), sem linha na tabela: a conta do lote de `total = 0` mora nas consultas (`TutorDoAlunoRepository.trabalhos`, `CorrecaoDeObjetivaRepository.historicoAprovado` e `GovernancaRepository.numeros`), com o caso de cada uma em `tutor.int.test.ts` (a memória e a entrada do turno, por `comando.preparar`), `aprovar-com-discursiva.int.test.ts` (o histórico do destaque) e `governanca.int.test.ts`; a sentinela ponta a ponta confere o pedido que o modelo de mentira recebe, porque `execucao_agente.entrada` guarda só `{ tarefa }`; o número da discursiva como questão do Tutor tem o caso em `tutor.int.test.ts` e em `turno.command.test.ts`, e o `arquivo-do-titular.int.test.ts` ganha o caso da redação gravada pelas rotas.

## 5. Dado pessoal

| Cenário | Camada |
|---|---|
| Arquivo do titular, versão do aluno e da coordenação: traz o texto e toda versão aprovada (a substituída também), sem `corrigida_por`; a pendente como "em validação pelo professor", sem conteúdo. O arquivo do professor traz só o ato das correções que fez (sem aluno, nível nem devolutiva), e a atividade que ele aplicou, com as duas escolhas e sem `semente_da_cega` | integração, `apps/api/test/arquivo-do-titular.int.test.ts`; mutações: a pendente com conteúdo; trazer `corrigida_por`; omitir a substituída |
| Plano: as leituras do arquivo em `resposta_discursiva` e `correcao_discursiva` (a do aluno e a de quem corrigiu) descem pelo índice da pessoa, sem varrer a tabela | integração, `apps/api/test/arquivo-do-titular.int.test.ts`; mutação: tirar um dos três índices |
| Expurgo e eliminação, com uma versão aprovada, uma substituída e uma pendente: as duas tabelas somem com a tentativa | integração, `apps/worker/test/expurgo.int.test.ts`, `apps/api/test/ciclo-de-vida.int.test.ts`; mutações: FK sem `on delete cascade`; o gatilho de imutável recusar também o `delete` da cascata |
| O insert em `atividade_aplicada` sem `semente_da_cega`, como o do código anterior, passa e recebe semente | integração, a migration | tirar o default |
| Aplicação gravada antes da `0075`: depois dela tem semente, encerra e muda a janela sem erro | integração, a migration | tirar o preenchimento |
| Log: gravar e corrigir, também nos recusados (`TEXTO_ACIMA_DO_LIMITE`, `TEMPO_ESGOTADO`, `NIVEL_INVALIDO`), não escrevem texto nem devolutiva, e o corpo do erro não ecoa o texto | integração; mutações: logar o texto no recusado; ecoar no erro |
| O espelho do texto some do `sessionStorage` ao confirmar; outro `dono` entra e o texto é apagado sem ser mostrado; "Sair" e suspensão apagam o de todas as atividades; acima de 5.000 caracteres o esquema recusa; a recusa definitiva (`ATIVIDADE_ENCERRADA`, ou `TEMPO_ESGOTADO` com o limite vencido pelo relógio do servidor) apaga, e o `TEMPO_ESGOTADO` com tempo sobrando (o prazo do banco) mantém o texto e a tela repete; a extensão do limite desfaz a recusa por tempo (o campo volta, o texto sobe e fica salvo); nunca vai ao `localStorage` nem à URL. A sessão vence e o mesmo `dono` volta: o texto continua | unidade, `apps/web/src/api/espelho-da-fila.test.ts`; mutações: apagar em qualquer troca de sessão; manter na recusa definitiva |
| Carga: o grupo em redação no `prova-online.js`, com o último minuto (dos 360 aos 420 s) de todos juntos, a API fora por 90 s, p95 ≤ 500 ms fora da volta, `LIMITE_DA_VOLTA_S`, zero texto perdido contra `resposta_discursiva`, WAL por minuto no relatório; reprova também o WAL do minuto mais pesado acima de `max_wal_size` ÷ minutos do `checkpoint_timeout`, o autovacuum que não passa pela tabela e pela TOAST dela, e os multixacts da corrida, vezes 1.000, acima de `autovacuum_multixact_freeze_max_age` (corrida própria, `npm run carga:prova -- --redacao`) | `infra/k6/prova-online.js`, `infra/test/carga-prova.test.ts` |

## 6. Telas e textos

O texto exato mora no `docs/interface.md`, seção "Discursiva e redação" (a tarefa do editor a escreve). Estados que cada tela
mostra: carregando, vazio, erro e com dado (regra 50, item 5); a 360 px e a 1366 × 768, com foco visível e rótulo em todo campo.

| Tela | O que a foto mostra |
|---|---|
| Editor | rubrica com 5 critérios e 6 níveis; erro de nível sem nome; só leitura depois de aplicar, com a frase do porquê |
| Aplicar | os dois interruptores só com discursiva; o papel desligado com a frase |
| Escrever à mão | o diálogo sem nenhum campo preenchido, com a frase de que a habilidade se escolhe depois, no documento criado; a falha de criar e a chave de envio que repete só com o mesmo corpo |
| Versão adaptada com discursiva | a frase, antes da aprovação, de que Linguagem direta, Enunciado simplificado e Leitura de apoio não alcançam a discursiva nem a redação |
| Aluno | contador, "Salvando…", "Resposta salva", o aviso de texto não salvo, a rubrica recolhida e aberta, a redação com texto motivador |
| Corrigir | "Resposta 7", "7 de 32", em branco, a rubrica com os rádios, "Salvar e ir para a próxima" (alvo de 44 px); revelado, com o nome; vazio ("Nenhuma resposta nesta questão") e erro ("pode ter gravado"); com a escola ativa da D87 |
| Aprovar | "Faltam N discursivas" junto do botão travado; o diálogo com as contagens; depois, "Rever correção" e a confirmação dele (teclado, e o foco volta ao botão) |
| Resultado | texto, níveis marcados, devolutiva assinada; nenhum total |

**Divergência da 15.0 (06/12/2026):** os casos de "Resultado" moram em `ResultadoDaDiscursiva.test.tsx` (a `Atividade` inteira, para a mista ter o bloco da IA ao lado), e não em `Atividade.test.tsx`; o caso de "Como estou indo" (sem o lote de `total = 0`, com o da mista) é de `Eu.test.tsx`, porque `ComoEstouIndo.tsx` não muda: a API já tira o lote (RF17, linha 95). Na mista, o resultado rola numa região só a partir de 1024 px. O `VOCABULARIO_DE_NOTA` do e2e passa a recusar "N pontos".

**Medida da tela de trabalho (e2e, `e2e/professor-corrigir.spec.ts`):** a Corrigir, com redação de 5.000 caracteres e rubrica
5 × 6, no projeto desktop (1366 × 768) tem `document.scrollingElement.scrollHeight <= innerHeight` e o botão "Salvar e ir para a
próxima" visível; no projeto `celular` (360 px), `scrollWidth <= 360`. Mutação: tirar o `overflow` do miolo.
