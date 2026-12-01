# Cenários — Prova no papel

Acompanha a `techspec.md`. Cada caso diz a camada, o que prova e a mutação que o deixa vermelho. "Integração" é
`apps/api` com Postgres real; "banco" é INSERT direto que espera `23514` ou o erro do gatilho.

## 1. Por requisito

| RF | Caso | Camada | Mutação que derruba |
|---|---|---|---|
| RF1 | turmas de 7, 30 e 45 com 1 a 4 versões: maior menos menor contagem ≤ 1; 4 versões e 30 alunos: 8, 8, 7, 7 | unidade | sorteio independente por aluno |
| RF1 | aluno com vínculo encerrado na turma não recebe folha | integração | não filtrar aluno ativo |
| RF1 | serviço, um `400` por campo: `duracaoMin`, sem janela, `avaliativa = false`, `versoes` 0 ou 5, `online_objetiva` com `versoes`, `versoes > 1` sem embaralhar, artefato não objetivo | integração | tirar cada validação |
| RF1 | banco: cada check novo de `atividade_aplicada` e `resposta_atividade` recusa o INSERT direto | banco | tirar o check |
| RF2 | o texto do PDF (extraído com `pdf-parse`, dev) não tem nenhuma `explicacao`, "gabarito" nem "versão"; o gerador recebe questões sem `gabarito`; ordem alfabética; `?alunoId=` traz só aquele aluno; `attachment` e `no-store`; rodapé de IA presente | integração | passar a explicação ao gerador |
| RF2 | dois alunos da mesma versão: mesma sequência de enunciados; versões diferentes com embaralhar: sequências diferentes | integração | ignorar a ordem da versão |
| RF3 | o QR de cada folha, decodificado pelo `jsqr` sobre a matriz do `qrcode-generator` usada no PDF, é igual ao `codigo` | integração | pôr a versão no conteúdo |
| RF2 | aplicação sem nenhuma folha ativa: `404 NAO_ENCONTRADO` (com `?alunoId=` de quem não tem folha, `404 FOLHA_NAO_E_DESTA_PROVA`), e nenhum PDF em branco | integração | devolver um PDF sem páginas |
| RF3 | o mesmo aluno, na mesma versão, em duas aplicações e numa reimpressão: três códigos diferentes | integração | `codigo = base32(sha256(alunoId ‖ versao))` |
| RF4 | reimprimir em sequência: código novo a cada vez, mesma versão; o código antigo dá `404` (os pedidos em paralelo estão no §4) | integração | não marcar `substituida_em` |
| RF4 | aluno sem folha (entrou depois), com as versões em 8, 8, 7, 7: a reimpressão cria a folha na versão 3; a lista o mostra `sem_folha` antes | integração | versão fixa 1 |
| RF5 | e2e: "Escolher fotos" com três fotos geradas: "Lida: <nome>" nas três | e2e | trocar o nome pelo do aluno seguinte |
| RF5 | duas "Ana Souza" na turma: cada código resolve o `alunoId` certo; a tela mostra o nome como a lista da turma | integração | resolver o aluno pelo nome |
| RF6 | e2e: cada `PUT /papel/leituras` só tem `marcas` e `substituir`; `localStorage`, `sessionStorage` e IndexedDB sem chave da prova **enquanto** uma linha está "Não enviada" e depois | e2e; schema `strict` | aceitar `imagem` no schema |
| RF6 | o aviso "Essas fotos têm o nome dos alunos. Apague-as do aparelho e da nuvem depois da leitura." está junto do seletor "Escolher fotos" (citado no "Como se confere" do N20 da AIA) | unidade (tela) | tirar o aviso |
| §4 | contrato: as saídas de `GET /papel/folhas`, `PUT /papel/leituras` (e o `409`), `reimpressao` não têm `versao`, `ordem`, `gabarito` nem `explicacao`; `meu-diagnostico` não tem `versao`, origem nem a ordem do caderno (o `gabarito` e a `explicacao` da questão ficam como no diagnóstico online, que só existe com o lote aprovado); `GET /correcao` e a abertura do destaque não têm `versao`, `ordem`, `explicacao`, autor nem o gabarito do aluno (o gabarito da questão continua só no resumo por questão e na abertura do destaque, como na prova online) | integração | incluir `versao` no item de `GET /papel/folhas` |
| RF7 | o mesmo `404`, corpo idêntico: código de outra prova, de outra turma do mesmo professor, da escola B, substituído, de prova encerrada | integração | `409` para a encerrada |
| RF7 | e2e: foto de folha de outra prova: "Esta folha não é desta prova." e nenhum `PUT` | e2e | consultar a API para código fora da lista |
| RF8 | leitor, conjunto gerado (§3): zero letras diferentes da desenhada sem conferência; ≥ 90% das boas sem conferência; toda bolinha entre 0,2 e 0,55 (inclusive a meia-lua) em conferência | unidade | limiar de preenchida em 0,45 |
| RF8 | `PUT /papel/leituras` com `anulada` e `conferida: false`: `400`; banco: anulada com origem `leitura`, recusada | integração; banco | tirar a validação |
| RF8 | linha toda vazia sai branco, sem conferência, e vira o destaque "em branco" no lote | unidade e integração | tratar vazio como dúvida |
| RF8 | a tela não envia folha com questão em dúvida | unidade (tela) | enviar com dúvida |
| RF9 | leitor: 15° de inclinação, 20% de perspectiva, sombra, ruído: lidas; sem um canto: "A folha inteira na foto"; escura: "Mais luz". Amassada só no conjunto real | unidade | amostrar sem a homografia |
| RF9 | câmera: dois quadros diferentes não emitem leitura | unidade | aceitar o primeiro quadro |
| RF10 | tempo por folha medido com o conjunto real em emulação (CPU do Chromium a ×4 e a ×2, `techspec.md` §5, "A resolução"), registrado no documento da tarefa; no aparelho, no piloto (`TODO.md`; Joaquim, 01/12) | medida | — |
| RF11 | mesmo `PUT` duas vezes: uma tentativa, `200` nas duas; outra letra sem `substituir`: `409` com as marcas **na posição do caderno**, iguais às do primeiro envio; com `substituir`: troca e audita `leitura_substituida`. Mesmas marcas com `conferida` diferente: `200`, nada muda, nem a origem | integração | gravar por cima sem `substituir`; comparar `conferida` |
| RF11 | e2e: depois do `409`, as duas leituras lado a lado; escolher a nova grava | e2e | "Usar a nova" sem mandar `substituir` |
| RF11 | o `409` só leva as marcas gravadas a quem o servidor já autorizou para aquela folha: a professora que não alcança a aplicação recebe `404` antes dele (o isolamento mora na 5.0, `prova-no-papel-isolamento.int.test.ts` › "o código da escola A lido por quem não alcança a aplicação…"; a 16.0 só mostra o que o `409` traz e não o repete) | integração (5.0) | procurar o código só por `codigo` |
| RF11 | mesmas marcas com `substituir: true` (leitura e manual): nada muda, nenhuma `leitura_substituida` | integração | auditar sempre que `substituir` vem |
| RF12 | dois alunos da mesma versão, um lido e outro lançado à mão com as mesmas letras: correção idêntica; manual com outras marcas por cima de tentativa: `409` sem `substituir`, auditado com ele | integração | trocar sem auditar |
| RF12 | desfazer: a tentativa some; a folha pode ser lida de novo; auditoria `respostas_desfeitas` com o aluno como alvo e sem letras; sem respostas (sem tentativa): `204`, e nenhuma auditoria nasce; o `409` do lançamento à mão é o `LEITURA_DIFERENTE`, com as marcas gravadas; o `alunoId` fora do formato de UUID é `NAO_ENCONTRADO` | integração | apagar sem auditar |
| RF12 | colegas trocaram de folha, em versões diferentes da original: desfazer as duas, lançar pelo caderno de cada um, correção certa | integração | lançar à mão na numeração original |
| RF12 | manual e desfazer para aluno `sem_folha`: `404`, nada gravado | integração | não exigir folha ativa |
| RF12 | manual, desfazer e reimpressão depois de encerrar: `404`, respostas intactas | integração | tirar a conferência do estado sob a trava |
| RF13 | e2e com `page.clock`: API em `503`, a linha fica "Não enviada"; a API volta e o relógio anda até o teto do primeiro intervalo: "Lida", sem nova leitura | e2e | não reenviar |
| RF13 | dez folhas na fila com a API lenta: nunca mais de 4 `PUT` em andamento | unidade (tela) | enviar todas juntas |
| RF13 | recuo, com relógio falso e variação de semente fixa: intervalos de cerca de 10, 20, 40, 60 e 60 s, cada um dentro de ±20%; duas sementes dão intervalos diferentes; o `429` também recua | unidade (tela) | intervalo fixo de 10 s; sem variação |
| RF14 | `GET /papel/folhas`: contagens batem com tentativas e folhas ativas; substituída conta uma vez. As contagens locais da leitura (lidas, em conferência, não enviadas) na unidade da tela | integração; unidade | contar a substituída |
| RF15 | mesma resposta lógica em versões 1 e 2, posições de questão **e** de alternativa diferentes: mesmos `acertos` e `por_habilidade` | integração | converter a questão e não a alternativa |
| RF15 | 20 questões, 1 anulada, 1 branco conferido, 18 certas: 18 acertos, 1 em branco; o relatório por questão conta a anulada em `anuladas` | integração | gravar anulada como branco |
| RF16 | `apresentado` traz `{ lidas, conferidas, manuais }`; `GET /correcao` traz a origem com `conferidas` na numeração original; nenhuma consulta soma origem por professor ou aluno entre provas | integração | tirar as contagens |
| RF16 | a questão anulada traz `anuladas` no resumo só quando há uma (o lote online e o registro gravado antes da F6b não ganham a chave); `origemDasRespostas` só no papel, com as três contagens sem se sobrepor (manual, depois conferida, depois lida) | unidade; integração | `anuladas: 0` sempre; contar o aluno em duas |
| RF16 | abrir o destaque devolve a questão anulada com `anulada: true`, `alternativa` nula e errada, e a origem do aluno; o padrão de erro dispara com a anulada no meio | integração | devolver a anulada como branco |
| RF16 | `registrada_por` é o professor da sessão em leitura, conferida e manual: um segundo professor vinculado à turma e à disciplina lê, e o autor é ele; o corpo não o define | integração | `registrada_por` = `aplicada_por` |
| RF12 | o mesmo `PUT /papel/alunos/:alunoId/respostas` duas vezes, sem `substituir`: `204` nas duas, uma tentativa, nenhuma auditoria; manual com as mesmas marcas de uma leitura: `204`, a origem fica `leitura` | integração | comparar só pela existência da tentativa |
| RF17 | prova lida e não aprovada (aberta, e encerrada com lote pendente): `GET prova` como não começada, sem questão nem resposta | integração | deixar `prova` seguir para `#emAndamento` |
| RF17 | lote aprovado, aluno com uma letra, um branco e uma anulada: `GET prova` `200`, as questões na ordem do caderno, `respostas` só com a letra, sem `versao` nem origem, `enviadaEm` nulo e `tempo.envio` `papel` | integração | `prova` mudo depois da aprovação; passar a linha de `alternativa` nula ao contrato do `prova`; numeração original no lugar da ordem do caderno |
| RF17 | tela do aluno, prova no papel aberta, antes da aprovação: `ProvaNoPapel` com "Prova no papel · <dia>", sem "Começar" | unidade (tela) | montar `AntesDeComecar` no papel |
| RF17 | contrato: `GET prova` traz `modo` nos dois ramos e `janela` no `comecou: true`; o aprovado do papel, com `tempo.envio` `papel`, passa por `provaOnlineResponseSchema` | integração | tirar `papel` de `ENVIOS_DA_TENTATIVA` |
| RF17 | tela do aluno, lote aprovado no papel: nenhum `POST comecar` sai, o diagnóstico aparece | unidade (tela) | chamar `comecar` antes de ler no papel |
| RF17 | a atividade online não começada continua chamando `comecar` (os casos de hoje em `Atividade.test.tsx` e `e2e/aluno-prova.spec.ts` seguem verdes) | unidade; e2e | não chamar `comecar` na online não começada |
| RF17 | rota de foco (`/prova`) digitada no papel: volta para a porta, sem `ProvaAberta` | unidade (tela) | montar `ProvaAberta` no papel |
| RF12 | o lançamento à mão sem tentativa cria a tentativa com `envio = 'papel'`, iniciada e enviada no lançamento | integração | criar sem `envio` (o gatilho recusa) |
| RF17 | tela do aluno, lote aprovado: o diagnóstico aparece; a questão anulada diz "Anulada (conta como erro)", não "Ficou em branco"; a posição é a do caderno; "Prova no papel · <dia>" aparece e "Você respondeu" e "Enviada em", não | unidade (tela) | anulada rotulada como em branco; mostrar "Enviada em" no papel |
| RF17 | antes e depois da aprovação: a rota `GET …/tempo` como não começada | integração | ler a tentativa no papel |
| RF17 | antes e depois da aprovação: `respostas/:questao` e `enviar` recusados como prova não começada | integração | aceitar a escrita no papel |
| RF17 | `saidas-da-aba` no papel: recusada como prova não começada, antes e depois | integração | contar a saída |
| RF17 | lote do papel (avaliativo): nem `saidasDaAba` por aluno nem na abertura do destaque, e o registro da validação sem `saidaDaAbaMostrada` (a coluna não foi mostrada, D56); o lote online avaliativo continua com os dois (`saida-da-aba.int.test.ts`) | integração | mandar a contagem no papel |
| RF17 | `comecar` no papel: recusado | integração | tirar a recusa (o gatilho do banco também barra) |
| RF17 | a lista depois da aprovação: o lido `com_diagnostico`, o ausente `encerrada`; `prova` do ausente como não começada | integração | dar `com_diagnostico` ao ausente |
| RF17 | a lista antes da aprovação: `respondidas` 0, sem `iniciadaEm` nem `enviadaEm`; `situacao` `para_fazer` com a prova aberta e lida; encerrada e não aprovada, lido e ausente, os dois `encerrada` | integração | deixar `situacao` ler `enviadaEm` no papel |
| RF16 | registro de validação gravado antes da F6b (sem `anuladas`) continua válido no schema | unidade | `anuladas` obrigatório |
| RF17 | depois da aprovação, `meu-diagnostico`: o resultado sem `versao` nem `origem`; a questão anulada com `anulada: true`, errada, não "em branco" | integração | tratar anulada como branco no resultado |
| RF17 | destaques: só anuladas não é `em_branco`; a anulada fica fora de "mesma alternativa em todas" | unidade (`correcao-de-objetiva`) | contar anulada como branco |
| RF17 | banco: tentativa em aplicação `papel_foto` com `envio` diferente de `papel` é recusada | banco | tirar o gatilho |
| RF18 | segunda chamada no papel: só quem não tem tentativa é convocado (`envio = 'papel'` conta como enviou); versões sorteadas de novo; com o lote aprovado, ele não muda | integração | contar fora a tentativa do papel em `quemEnviou` (o lido e o lançado voltam a ser convocáveis) |
| RF18 | segunda chamada no papel: com `duracaoMin` ou `tempoAdicional` é `ENTRADA_INVALIDA`; as versões saem do mesmo sorteio do aplicar (`prepararOPapel`), uma ordem por posição da prova | integração | aceitar a duração no papel; sortear com outro sorteador ou com menos questões |
| RF18 | segunda chamada: só os convocados têm folha; o PDF sem `alunoId` e `GET /papel/folhas` trazem só eles | integração | criar folha para a turma inteira |
| RF1 | versão única, sem embaralhar: o caderno na ordem original | integração | sortear mesmo sem embaralhar |
| §7 | feriado: `PATCH /janela` antes da primeira leitura muda; depois, recusado | integração | tirar "sem tentativa" |
| §7 | função de correção suspensa: ler e lançar gravam; encerrar não cria lote | integração | não consultar a suspensão |
| §7 | transferido depois da prova: a lista ainda o traz com o código; a leitura grava; manual e desfazer valem; a tentativa fica na turma de origem e a turma nova não a vê | integração | exigir vínculo ativo na leitura |
| §7 | e2e: foto da folha do transferido: "Lida: <nome>" e um `PUT` | e2e | montar a lista só pelos alunos ativos |
| §7 | câmera negada (permissão negada no Playwright): "Sem câmera. Escolha as fotos das folhas." e o seletor | e2e | não tratar o `NotAllowedError` |
| — | rotina das vencidas, com prova no papel vencida: `escolasComProvaVencida` não a lista; `vencidasDaEscola` não a encerra; o medidor `prova.aberta_alem_do_fim` não a conta | integração (`packages/core`, `apps/worker`) | tirar o filtro de cada consulta |
| — | Tutor: prova no papel aberta dentro da janela, `TUTOR_PAUSADO_EM_AVALIACAO`; depois do `fecha_em`, aberta e com tentativa lida, o Tutor responde (em `tutor-trava-da-prova.int.test.ts`) | integração | travar até o `encerrada_em` em vez do `fecha_em` |
| — | banco: tentativa `envio = 'papel'` sem `enviada_em` ou sem `iniciada_em`; com `limite_base_em` preenchido; `UPDATE` de `envio` para `aluno` em aplicação no papel; resposta de tentativa do papel sem origem: recusados | banco | tirar o check ou o gatilho |
| — | banco: `registrada_por` com o uuid de um aluno e com o de uma pessoa da escola B: recusados | banco | tirar o gatilho de `registrada_por` |
| — | banco: `UPDATE` de `estado` para `encerrada` em `papel_foto` sem o `set_config`: recusado; `encerrarProva` do código novo encerra; `encerrarPeloLimite` com prova no papel dá `nao_aplicavel` | banco; integração | tirar o gatilho; tirar o `set_config` do encerrar |
| — | tempo adicional na aplicação no papel e extensão de tempo: recusados | integração | aceitar |
| — | extensão numa prova no papel **encerrada** (por SQL, com `set_config`): `ENTRADA_INVALIDA`, não `ATIVIDADE_ENCERRADA` | integração (`extensao.int.test.ts`) | conferir o estado antes do modo |
| RF1 | versões distintas: com o sorteador injetado devolvendo, na 2ª versão, a ordem da 1ª, ela é sorteada de novo e sai diferente; 4 versões com 3 questões e só "embaralhar questões": quatro ordens diferentes | unidade (`distribuicao.test.ts`) | aceitar a ordem repetida |
| RF1 | só "embaralhar questões": 1 questão com 2 versões e 2 questões com 3 versões, `ENTRADA_INVALIDA` e nada gravado; 2 questões com 2 versões, aceita; 1 questão com 4 versões e "alternativas", aceita | integração | tirar a conta de ordens possíveis; contar sem as alternativas |
| — | banco (0071): tentativa com `envio = 'papel'` em aplicação online, no INSERT e no `UPDATE OF envio`: recusada; a mesma com `atividade_aplicada_id` do papel da escola B: o erro da FK, não `23514` | banco | manter o `WHEN` |
| — | banco (0071): `UPDATE` de `modo` (nos dois sentidos) e de `versoes` numa aplicação existente: recusado; `UPDATE` que repete o mesmo valor e o de `abre_em` passam | banco | tirar o gatilho; comparar sem `IS DISTINCT FROM` |
| — | métricas do PDF e da leitura só com `escola_id` | unidade | rótulo com `professorId` |
| §6 | aluno que saiu da turma antes do dia da prova, com folha do aplicar: a folha continua lida e lançada (esperado, pela folha ativa); a lista o traz | integração | exigir vínculo ativo para quem tem folha ativa |
| — | arquivo do titular: `folha_resposta` com versão e datas, sem `codigo`; `origem` e `anulada` nas duas versões; sem `registrada_por` | integração (`arquivo-do-titular.int.test.ts`) | incluir o `codigo` |
| — | virada do ano com prova no papel aberta: leitura e PDF dão `404` | integração | usar o ano da aplicação em vez do ano em curso |
| — | o gerador do PDF recebe uma função de ceder, espionada: chamada n − 1 vezes para n alunos | unidade | gerar tudo de uma vez |
| — | a constante de "preenchida" nunca fica abaixo de 0,60 | unidade | calibrar para 0,55 |
| — | medida: dois PDFs de 45 alunos na instância, duração e atraso do event loop no documento da tarefa | medida | — |
| — | k6 `infra/k6/prova-online.js` com a 0070: p95 de `put_fluxo_normal_ms` abaixo de `LIMITE_P95_DO_PUT_MS` e comparado à base; `put_falhas_fora_da_queda` zero; resultado no documento da tarefa | carga | — |
| — | medida do encerrar no papel (17.0): turma de 40 alunos, 20 questões, dez encerrar em sequência; p95 no documento da tarefa, abaixo de 2 s. Sem concorrência: a fase no k6 (dez escolas encerrando ao mesmo tempo, p95 de `duracaoHttp`) é da F16, antes do portão (`techspec.md` §7c, "Encerrar no papel") | medida | — |

Com a 1.0, a leitura das respostas ignora a linha sem `alternativa` (o branco lido e a anulada): a correção de objetiva (`respostasPorAluno`) não a conta como resposta, e `respostas` e `responder` do aluno não a devolvem. O caso é `prova-no-papel.int.test.ts › a correção não conta o branco lido…` e `prova-online-aluno.int.test.ts › a linha sem letra…`; o diagnóstico da linha é da 7.0 e da 10.0.

## 2. Isolamento

Cada linha vale para as rotas novas: `folhas`, `cadernos.pdf`, `reimpressao`, `leituras/:codigo`, `respostas` (PUT e DELETE).

| Caso | Esperado | Mutação |
|---|---|---|
| professor de A lê código de folha de B, com a aplicação de A | `404` igual ao inexistente | procurar o código só por `codigo` |
| professor de A usa a aplicação de B | `404` | tirar o escopo da aplicação |
| professor sem vínculo na turma; com vínculo encerrado nela e aberto noutra; com vínculo na turma mas noutra disciplina | `404` | tirar `confirmado` do `exists`; ignorar a disciplina |
| aplicação de A com `alunoId` de outra turma de A | `404`, nada gravado | conferir o aluno só pela escola |
| aplicação de A com `alunoId` da escola B | `404` (não `23503`), nada gravado | tirar a conferência do aluno |
| segunda chamada no papel, `alunoId` da turma não convocado, em `reimpressao`, `respostas` (PUT e DELETE) e `cadernos.pdf?alunoId=` | `404`, nada gravado | conferir só pela turma (derruba a `reimpressao` e o PDF; no PUT e no DELETE, a falta de folha já dá `404`) |
| código de outra aplicação do mesmo professor | `404` | procurar o código só pela escola |
| escola sem ano letivo em curso | `404`, nada gravado | trocar `requireAnoEmCurso()` pelo ano da aplicação |
| aluno, coordenação e rede, também em `respostas` (PUT e DELETE, 6.0) | `404` pela matriz, o do inexistente (regra 10, item 6), e nunca `403`: o `403` confirmaria que a aplicação existe | abrir a ação |

O `409` com as marcas do RF11 (`leituras/:codigo`) só chega a quem passou por todas as linhas acima, e por isso o caso que o prova é o da linha "professor de A lê código de folha de B…", na 5.0 (`prova-no-papel-isolamento.int.test.ts` › "o código da escola A lido por quem não alcança a aplicação…"): a tela da 16.0 mostra as marcas do envelope e não abre outro caminho para elas.

## 3. O conjunto de fotos

- **Gerado** (unidade, em Node): `generateFotoDeTeste({ marcas, deformacao, seed })` rasteriza a folha de `folha.ts` em
  cinza (marcas, matriz do `qrcode-generator`, bolinhas na fração pedida, meia-lua) e aplica perspectiva, rotação,
  sombra em gradiente, desfoque e ruído, com semente fixa, sem dependência nova. 200 folhas: 120 boas, 80 com dúvida
  (duas marcas; fração 0,2 a 0,55; meia-lua; rasura em X, de 0,35 a 0,55: o X de menos de meio milímetro é risco, e não
  rasura). O esperado vem do gerador, que recusa a fração que não sabe desenhar (0 a 0,2 e 0,55 a 0,9).
- **Real**: o Joaquim imprime o PDF de uma turma sintética, preenche e fotografa as folhas. O roteiro pedia 24 (14 boas
  e 10 com dúvida); vieram **18** (decisão do Joaquim, 30/11): as 14 boas e 4 com dúvida. O JSON marca as questões de
  dúvida, e o teste exige conferência nelas nas 4.
  - **Boas:** 6 retas no celular, 3 tortas, 2 com sombra, 1 amassada e 2 na webcam.
  - **Com dúvida:** 3 com duas marcas e 1 com lápis fraco. Faltam 2 com lápis fraco, 2 com meia bolinha e 2 com rasura:
    nesta spec, meia bolinha e rasura ficam provadas só pelo conjunto gerado; a foto real delas está no `TODO.md`, antes
    do piloto.
  - **A verdade é o papel:** a letra de cada questão no JSON é a que se vê na foto, e não a do `roteiro.md` (o Joaquim
    marcou algumas diferentes de propósito); onde divergem, a do roteiro fica como anotação, nunca como erro do leitor.
    Questão de folha boa com marca de dúvida no papel entra como dúvida, e a folha sai da conta das boas.
  - **Taxa:** 0 letras erradas sem conferência, e as boas sem conferência a 3072 px são **a medida**, sem mínimo: o número
    que der a combinação de limite e fechamento escolhida (techspec §5.4, "A resolução"), escrito aqui e no RF8 pela 19.0: **7 das 14** (limite de 0,60, fechamento de 0,25 mm)
    (decisões de 30/11, nas paradas da 19.6 e da retomada: o rabisco a caneta com vãos mede como a rasura em X, e fechar mais
    os vãos faz a rasura virar letra a 3072). O conjunto gerado segue com os 90% das boas (§1, RF8).
  - **Formato:** JPEG decodificado com `jpeg-js` (dev), com o EXIF tirado e recortado na folha antes do commit, em
    `apps/web/src/areas/professor/prova-no-papel/leitor/__fixtures__/`, com um JSON das letras. Roda na unidade e
    falha como qualquer teste. Uma guarda falha se algum JPEG da pasta tiver EXIF (o repositório é público).
  - **O fundo** (Arquiteto, 30/11; techspec §5.4, "Nas fotos reais"): o recorte na folha tira o fundo que enganou o leitor
    (colcha nas 02, 03 e 05, toalha na 18), e a foto inteira não entra no repositório público (fundo da casa, mão sob o vidro
    na 18). A 19.0 lê também as 18 **sem recorte**, fora do repositório, e escreve o resultado folha a folha no documento da
    tarefa; e o conjunto gerado ganha folhas com **fundo de blocos escuros** do tamanho da marca, perto dos cantos, em que o
    leitor acha as quatro marcas certas, não lê ou manda a folha inteira à conferência, nunca uma letra errada sem conferência.
  - **Os três passos** da §5.4 têm cada um o seu caso, vermelho no leitor da 14.0: a marca rodeada de papel (o quarteto da
    folha 18), o rabisco a caneta fechado (bolinha cheia da folha 07 abaixo de 0,65 antes, letra depois), e o registro local
    (a linha sem contorno na janela vai à conferência; a folha com menos da metade das linhas registradas vai **inteira à
    conferência**, as registradas também, e não é não lida: decisão do Joaquim, 30/11).
  - **A resolução** (decisão do Joaquim, 30/11; techspec §5.4, "A resolução"): as 18 entram **duas vezes**. A 1280 px (as
    fixtures de hoje, 960 × 1280) provam o **piso**: 0 letra errada sem conferência, sem exigir a taxa. A N px
    (`LADO_MAIOR_DO_BITMAP_PX` = **3072**, decisão de 30/11; o mesmo `ffmpeg` com `scale` ao lado maior N, `flags=area`,
    e o recorte em `[x, y, w, h]` na escala de N, no JSON) provam a **taxa**: 0 errada e as boas sem conferência que a combinação
    escolhida der (techspec §5.4, "A resolução": limite e fechamento varridos a 3072, tinta plena 0,22): **7 das 14**, com limite de 0,60 e
    fechamento de 0,25 mm. Com 0,62 e 0,4 mm, a medida de 30/11 dava 9 das 14, mas 4 rasuras em X do gerado viravam letra a 3072; essa combinação sai
    (a tabela da varredura está em "Divergências resolvidas" de `19_task.md`).
    O conjunto gerado (14.0) segue verde a 1280, e as **80 com dúvida também a N** (`conjunto-gerado-a-n.test.ts`): nenhuma
    dúvida desenhada sai como letra na escala que o produto usa. **É este caso que prova a rasura em X** com o fechamento; o
    `gerar-foto.fixture.test.ts` › "a fração pedida…" mede a fidelidade do gerador **sem fechamento** (`fracaoEscura` com
    `raioDoFechamento = 0`), com as tolerâncias de hoje (0,06 na meia-lua, 0,08 na rasura). A foto menor que N não é ampliada: a escala da abertura é função pura do
    worker, com caso de unidade (800 px fica 800; 5712 vai a N). Medidas no documento da tarefa: tempo (RF10) e pico de memória a N, declarado (a linha de 128 MB era de triagem; a 19.0 mediu 154 a 328 MB no Chromium e a medida foi aceita, `techspec.md` §5.4).
- O gerador desenha a dúvida até 0,55, longe do piso de 0,60.

## 4. Corridas

Ordem forçada com `WriteBlockTrigger` (escrita segura) ou `esperarNaTrava` (trava segura).

| Corrida | Ordem forçada | Esperado | Troca que deixa vermelho |
|---|---|---|---|
| leitura × leitura, letras diferentes | a primeira segura a tentativa | a segunda: `409` com as marcas da primeira; uma tentativa | tirar o `FOR UPDATE` da folha |
| leitura × leitura, mesmas letras | idem | duas `200`, uma tentativa | idem |
| reimpressão antes da leitura | a reimpressão segura a folha | a leitura do código antigo: `404`, nada gravado | conferir `substituida_em` fora da trava |
| leitura antes da reimpressão | a leitura segura a folha | a reimpressão vale; a tentativa fica | a reimpressão apaga a tentativa |
| leitura, manual e desfazer × encerrar | o encerrar segura a aplicação | `404`; o lote não muda | tirar o `FOR SHARE` da aplicação |
| encerrar × leitura | a leitura segura o `FOR SHARE` | o encerrar espera; o aluno entra no lote | encerrar sem `FOR UPDATE` (derruba porque o `encerrarProva` lê as tentativas antes do `UPDATE`) |
| manual × leitura | a leitura segura a folha | o manual sem `substituir`: `409`; uma tentativa | tirar a trava do manual |
| manual × manual, marcas diferentes | o primeiro segura a folha | o segundo: `409`; conjunto sem mistura | idem |
| manual × manual, mesmas marcas | idem | as duas `204`, uma tentativa | idem |
| desfazer × leitura | o desfazer segura a folha | a leitura depois grava de novo; nunca meia tentativa | tirar a trava do desfazer |
| janela × leitura | a leitura segura a aplicação | o `PATCH` depois: recusado | conferir "sem tentativa" fora da trava |
| aplicar duas vezes | o primeiro segura | uma aplicação, um jogo de folhas | o índice das abertas de hoje |
| reimpressão × reimpressão, com folha ativa | a primeira segura a folha | o mesmo código nas duas respostas; uma ativa, uma substituída | tirar o `FOR UPDATE` da folha |
| primeira folha × primeira folha (aluno sem folha) | a primeira segura o `INSERT` | o mesmo código, uma folha, nenhum `23505` | tirar o `ON CONFLICT` |
| dois PDFs do mesmo usuário, teto da instância em 2 | o primeiro segura a vaga (gerador falso que espera uma promessa) | `429 PDF_OCUPADO`, motivo usuário; com o primeiro ainda segurando, um PDF de outra escola: `200` | não ocupar a vaga do usuário; não devolver a vaga da instância quando o usuário recusa |
| quatro PDFs da mesma escola, de quatro professores, com o teto da instância injetado em 10 | três seguram | três `200`, o quarto `429`, motivo escola | `maximo` 1 na escola; sem a vaga da escola |
| três PDFs na mesma instância, de escolas diferentes | dois seguram o semáforo | o terceiro: `429`, motivo instância | sem o teto da instância |
| PDF depois de outro que terminou, e de outro que falhou (gerador falso que lança), teto da instância em 1 (o do usuário, 1, e o da escola, 3, são constantes da §7c, e não opções de montagem: só o da instância o é; a validade da vaga é constante, e o teste a vence no Redis) | — | o seguinte do mesmo usuário: `200`; e, com a instância em 10, três professores da escola ao mesmo tempo: `200` nos três (se o `finally` deixasse uma vaga da escola, o terceiro seria recusado) | não soltar no `finally` a `rl:pdf:u:{usuarioId}`, a `rl:pdf:e:{escolaId}` ou a da instância |
| a instância recusa | dois de outras escolas seguram a instância | `429`, motivo instância; assim que a instância abre, o mesmo usuário: `200` | não devolver as vagas tomadas quando a instância recusa (se a ordem mudar) |
| a escola recusa | três professores da escola seguram, teto da instância em 4; o quarto toma a última vaga da instância e a do usuário, e a escola recusa | logo depois, um PDF de outra escola, que termina: `200`; quando um dos três termina, o quarto: `200` | não devolver a vaga da instância na recusa da escola; não devolver a do usuário |
| a vaga de um PDF vence e outro a ocupa; o primeiro termina | o primeiro segura além da validade | o `finally` do primeiro não solta a vaga do segundo | soltar sem o token |

## 5. Telas, estados e textos

| Tela | Estados | Textos |
|---|---|---|
| Aplicar | erro de campo ao lado do campo | "Onde a turma faz a prova": "No computador", "No papel"; "Versões" 1 a 4; "Cada aluno recebe uma versão. Nada no papel diz qual." |
| Painel | carregando; vazio "Imprima os cadernos e, depois da prova, leia as folhas."; erro "Não foi possível carregar as folhas. Tente de novo."; com dado | "<n> lidas · <n> faltam"; "Imprimir cadernos"; "Ler folhas"; "Encerrar e corrigir"; confirmação: "<n> alunos ficam sem folha. Eles entram na segunda chamada, se você abrir."; no cartão e no painel da atividade, a situação "Aberta · no papel · <n> de <m> alunos com respostas" ("Encerrada · no papel · …"), nunca "enviaram"; com a prova aberta, "A prova é no papel. Depois dela, leia as folhas e encerre: a correção sai pelo gabarito e espera você aprovar."; com a correção esperando, "A correção pelo gabarito espera você. Revise os destaques e aprove antes de os alunos verem o diagnóstico.", sem "o Assistente corrigiu" (Arquiteto, 30/11, correção `textos-do-papel`) |
| PDF | gerando; `429` do usuário "Seu PDF ainda está sendo gerado. Espere ele baixar."; `429` da escola ou da instância "Muitos PDFs sendo gerados agora. Tente de novo em um minuto."; erro "Não foi possível gerar o PDF. Tente de novo." | — |
| Por aluno | sem folha, falta, lida, à mão | "Imprimir caderno"; "Reimprimir" confirma "A folha atual de <nome> deixa de valer."; "Lançar à mão"; "Desfazer leitura" confirma "As respostas de <nome> saem. A folha pode ser lida de novo." |
| Lançar à mão | carregando (o salvar: "Salvando…"), erro, com dado | uma linha por posição do caderno: A, B, C, D, "Em branco", "Anulada (conta como erro)", nenhuma marcada de saída; linha sem marca: "Marque uma opção em cada questão."; por cima de leitura: "<nome> já tem respostas (lida). Trocar pelas suas?" ("lançada à mão" quando foi lançado), com "Trocar pelas minhas" |
| Leitura | preparando "Preparando a leitura…"; o leitor não abriu "Não foi possível preparar a leitura. Tente de novo.", com "Tentar de novo" e "Recarregar a página"; pedindo câmera; "Sem câmera. Escolha as fotos das folhas."; lista não carregada "Não foi possível carregar a turma. Tente de novo."; câmera ligada sem linha "Aponte a câmera para uma folha inteira, com o código à vista."; lendo; com linhas | "Lida: <nome>"; "Confira <n> questões" ("Confira 1 questão"), com o botão "Conferir"; "Esta folha já foi lida com outras marcas.", com o botão "Ver as duas leituras"; "Leitura anterior mantida: <nome>" (a folha que ficou com a leitura anterior; conta como lida); "Não enviada, tentando de novo"; "Enviando: <nome>"; a recusada: "Não foi possível salvar. Escolha a foto desta folha de novo." (só volta pela foto escolhida: a câmera não a reenvia); "Esta folha não é desta prova." ("Foto <n>: Esta folha não é desta prova." na foto escolhida que não é folha da lista; também na prova encerrada, RF7); "A folha inteira na foto"; "Mais luz"; aviso fixo no seletor: "Essas fotos têm o nome dos alunos. Apague-as do aparelho e da nuvem depois da leitura." A conferência e as duas leituras só abrem por esses dois botões, e o botão leva o nome do aluno no nome acessível. **Sair da leitura** ("Terminar a leitura" e o "Voltar" do alto), com folha pendente (em conferência, enviando, não enviada ou recusada), confirma: "Terminar a leitura?", "As folhas que ainda não foram enviadas ou conferidas precisam ser lidas de novo.", com "Continuar lendo" antes de "Terminar a leitura"; **"Sair" (da sessão) nunca pergunta** (D59), mesmo com folha pendente. A folha "Enviando" conta como pendente desde a correção `leitura-com-folha-enviando` (Arquiteto, 30/11; regra 80, item 6). |
| Conferência | com dado; gravando; erro ao gravar; sem o recorte (o leitor não o mandou) | "Conferir a folha"; o nome do aluno e, na folha com mais de uma dúvida, "<nome> · <n> de <m>"; o recorte da linha da questão; "A", "B", "C", "D", "Em branco", "Anulada (conta como erro)", nenhuma marcada de saída; "Confirmar" ("Salvando…" enquanto grava); "Escolha uma opção." (sem escolha, nada sobe); "Não foi possível salvar. Tente de novo em instantes."; sem recorte: "Não foi possível mostrar a linha desta questão. Escolha a foto desta folha de novo." e nenhuma escolha vale |
| Duas leituras (`409`) | com dado; gravando; erro ao gravar | "Duas leituras"; "Esta folha já foi lida com outras marcas."; "Leitura anterior" e "Leitura nova" lado a lado (empilhadas a 360 px), cada questão com "· diferente" quando as duas não dizem a mesma coisa; "Ficar com a anterior" (não manda nada: a linha passa a "Leitura anterior mantida: <nome>"), "Usar a nova" ("Salvando…" enquanto grava; manda a leitura nova com `substituir`); "Não foi possível salvar. Tente de novo em instantes." A janela abre **sozinha só no `409` da confirmação** da conferência; o da folha que a fila mandou abre pelo botão "Ver as duas leituras" da linha. |
| Lote | o de hoje | "lida", "conferida nas questões 3 e 7", "lançada à mão" (coluna "Como entrou"; "Como entrou: <frase>." no destaque aberto); "<n> anuladas" por questão; a pista "Há questão anulada: pode ser a sua decisão" no padrão de erro; sem "Saiu da aba" |
| Aluno | antes da aprovação; com o resultado | "Prova no papel · <dia>", sem "Começar"; "Esta prova é feita no papel. Não há o que responder aqui." e "Se você fez a prova, o resultado aparece aqui depois que quem dá a aula aprovar a correção." (o mesmo para a folha lida, o ausente e a encerrada com o lote pendente; correção `textos-do-papel`); depois, o diagnóstico de hoje, com "Anulada (conta como erro)", e "Prova no papel · <dia>" no lugar de "Você respondeu" e "Enviada em" |

## 6. Acessibilidade, celular e Chromebook

- Linhas da leitura em `aria-live="polite"`; recorte com nome acessível ("Questão 7 da folha de <nome>"); foco preso na
  conferência e no lançamento à mão e devolvido ao fechar; estado sempre em texto, nunca só cor; foco visível.
- Alvos de 44 px em "Ler folhas", "Encerrar e corrigir" e nos botões da conferência; 24 px no resto.
- O painel no papel mora no painel ao lado da atividade (12.0): a 1366 × 768 a página não rola e o painel rola por dentro (turma de 45); a lista é relida a cada 15 s com a prova aberta.
- A 360 px: conferência em uma coluna; lançamento à mão rolando dentro da folha de baixo; nada de rolagem horizontal.
- O leitor fora da thread principal (Web Worker); as fotos uma por vez. e2e `chromebook` com CPU 4× mais lenta e rede
  reduzida, sem medir tempo e com prazo calculado; `celular` a 360 px.
- As duas leituras do `409` empilhadas a 360 px. Erro de ação que grava (reimprimir, desfazer, salvar à mão, confirmar
  a conferência): "Não foi possível salvar. Tente de novo em instantes." Turma sem alunos: "Esta turma ainda não tem
  alunos." "Imprimir cadernos" também com 44 px.

## 7. Caminho feliz

Um e2e `chromebook`: aplicar no papel, imprimir, ler três fotos (uma com conferência), encerrar, aprovar o lote e o
aluno ver o resultado.
