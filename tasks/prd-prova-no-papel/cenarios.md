# Cenários — Prova no papel

Acompanha a `techspec.md`. Cada caso diz a camada, o que prova e a mutação que o deixa vermelho.

## 1. Por requisito

| RF | Caso | Camada | Mutação que derruba |
|---|---|---|---|
| RF1 | 4 versões, 30 alunos: contagens 8, 8, 7, 7; com 1 versão, todas as folhas na versão 1 e ordem original sem embaralhar | unidade (sorteio) e integração (aplicar) | trocar o rodízio por sorteio independente por aluno |
| RF1 | papel com `duracaoMin`, `tempoAdicional` ou sem janela: `400` com o campo; papel com `avaliativa = false`: `400` | integração | tirar o check `papel ⇒ avaliativa` |
| RF2 | o texto extraído do PDF não contém o texto de nenhuma `explicacao`, nem "gabarito", nem "versão"; cada aluno tem caderno e folha; ordem alfabética | integração | incluir a explicação no caderno |
| RF2 | dois alunos da mesma versão: mesma sequência de enunciados; de versões diferentes com embaralhar ligado: sequências diferentes | integração | ignorar a ordem da versão no PDF |
| RF3 | o QR do PDF decodificado (pelo `jsqr` sobre a página rasterizada no teste) é igual ao `codigo` e nada mais | integração | pôr a versão no conteúdo do QR |
| RF3 | códigos de 30 folhas: todos diferentes, 12 caracteres do alfabeto de Crockford; nenhum par de mesma versão tem prefixo comum maior que o acaso | unidade | gerar o código a partir de aluno e versão |
| RF4 | reimprimir: código novo, mesma versão; `PUT` com o código antigo: `404 FOLHA_NAO_E_DESTA_PROVA` | integração | não marcar `substituida_em` |
| RF5 | e2e: "Escolher fotos" com três fotos fixas da folha gerada; as três linhas dizem "Lida: <nome>" | e2e | trocar o nome pelo do aluno seguinte |
| RF6 | e2e: o corpo de cada `PUT /papel/leituras` não tem `image`, `data:` nem campo além de `marcas` e `substituir`; depois da leitura, `localStorage`, `sessionStorage` e IndexedDB sem chave da prova | e2e; contrato: o schema `strict` recusa campo a mais | aceitar `imagem` opcional no schema |
| RF7 | o mesmo `404`, corpo idêntico, para: código de outra prova, de outra turma do mesmo professor, da escola B, substituído, de prova encerrada | integração | responder `409` para a prova encerrada |
| RF8 | leitor: no conjunto gerado (§3), toda folha com duas marcas, marca fraca (fração entre 0,15 e 0,45) ou rasura sai com a questão em conferência; **zero** letras diferentes da desenhada sem conferência; ≥ 90% das folhas boas sem conferência | unidade | baixar o limiar de preenchida para 0,30 |
| RF8 | servidor: marca `conferida = false` numa questão que o leitor marcou como dúvida não existe no contrato: o leitor só envia letra, branco ou anulada, e a dúvida bloqueia o envio na tela | unidade (tela) | enviar a folha com questão em dúvida |
| RF9 | leitor: inclinação de 15°, perspectiva de 20%, sombra em gradiente, ruído: lidas; foto sem um canto: "a folha inteira na foto"; foto escura: "mais luz" | unidade | ignorar a homografia (amostrar sem endireitar) |
| RF10 | a 12.0 mede o tempo por folha no celular e no Chromebook da referência, com as fotos reais, e registra no documento dela | medida | — |
| RF11 | o mesmo `PUT` duas vezes: uma tentativa, as mesmas respostas, `200` nas duas; com uma letra diferente e sem `substituir`: `409 LEITURA_DIFERENTE` com as marcas gravadas; com `substituir`: troca e audita `prova_papel.leitura_substituida` | integração | gravar por cima sem `substituir` |
| RF12 | lançamento à mão com as mesmas letras de uma leitura: correção idêntica; desfazer: a tentativa some, a auditoria `prova_papel.respostas_desfeitas` tem o aluno como alvo e não tem letra | integração | apagar sem auditar |
| RF13 | e2e: API fora (rota interceptada com `503`): a linha fica "Não enviada"; volta: "Lida", sem nova leitura | e2e | não reenviar |
| RF14 | `GET /papel/folhas`: as contagens batem com tentativas e folhas ativas; aluno com folha substituída conta uma vez | integração | contar a folha substituída |
| RF15 | mesmas respostas lógicas em versões 1 e 2 (posições diferentes no caderno): mesmas `correcao.acertos` e `por_habilidade` | integração | gravar a posição do caderno sem converter |
| RF15 | anulada conta erro e não branco: 20 questões, 1 anulada, 19 certas: 19 acertos, 0 em branco | integração | gravar anulada como ausência de linha |
| RF16 | `validacao_do_lote.apresentado` traz `{ lidas, conferidas, manuais }`; `GET /correcao` traz a origem por aluno; a contagem não aparece em consulta por professor | integração | tirar as contagens do `loteApresentado` |
| RF17 | antes da aprovação, `GET meu-diagnostico` do aluno: `404`; `POST comecar` da prova no papel: recusado; depois: o resultado sem `versao` nem `origem` | integração | deixar o aluno começar |
| RF18 | segunda chamada no papel: só quem não tem tentativa é convocado; as folhas novas são só dos convocados; com o lote aprovado, o lote não muda | integração | convocar quem tem tentativa |
| — | a rotina das provas vencidas não lista prova no papel com `fecha_em` passado | integração | tirar o `modo = 'online'` do filtro |
| — | `tempo_adicional`, `extensao_de_tempo` e `saidas-da-aba` em prova no papel: recusados | integração | — (o check do serviço) |

## 2. Isolamento

| Caso | Esperado | Mutação |
|---|---|---|
| professor de A lê código de folha de B, com o id da aplicação de A | `404` igual ao do código inexistente | tirar `escola_id` do `where` do código |
| professor de A usa o id da aplicação de B em `folhas`, `cadernos.pdf`, `reimpressao`, `respostas` | `404` | tirar o escopo da aplicação |
| professor de A sem vínculo na turma da aplicação | `404` | trocar `turma_vinculada` por `escola` |
| código de outra aplicação do mesmo professor | `404` | procurar o código só pela escola |
| aluno e coordenação nas rotas novas | `403` pela matriz | abrir a ação na matriz |

## 3. O conjunto de fotos

- **Gerado** (6.0): `gerarFotoDeTeste({ layout, marcas, deformacao, seed })` rasteriza a folha de `folha.ts` em cinza
  (marcas, QR do `qrcode-generator`, bolinhas preenchidas na fração pedida) e aplica perspectiva, rotação, sombra em
  gradiente, desfoque e ruído com semente fixa. Ao menos 200 folhas: 120 boas, 80 com dúvida (duas marcas, fração 0,2 a
  0,4, rasura em X). O resultado esperado vem do gerador, não do leitor.
- **Real** (12.0): o Joaquim imprime o PDF de uma turma sintética, preenche e fotografa ~24 folhas (celular e webcam;
  torta, sombra, amassada, lápis fraco, caneta, duas marcas). As fotos entram como JPEG em
  `apps/web/src/areas/professor/prova-no-papel/leitor/__fixtures__/`, com um JSON das letras marcadas; sem aluno real.

## 4. Corridas

| Trava | Ordem forçada | Esperado | Troca que deixa vermelho |
|---|---|---|---|
| leitura × leitura | a primeira segura a folha (`WriteBlockTrigger` na `tentativa_atividade`); a segunda chega com outras letras | a segunda recebe `409` com as marcas da primeira; uma tentativa | tirar o `FOR UPDATE` da folha |
| leitura × reimpressão | a reimpressão segura a folha; a leitura do código antigo chega | `404`; nenhuma tentativa | ler a folha sem conferir `substituida_em` dentro da trava |
| leitura × encerrar | o encerrar segura a aplicação (`esperarNaTrava`); a leitura chega | `404`; o lote não tem o aluno | tirar o `FOR SHARE` da aplicação |

## 5. Telas e textos

| Tela | Estados | Textos |
|---|---|---|
| Aplicar | — | "Onde a turma faz a prova": "No computador", "No papel"; "Versões": 1 a 4; ajuda: "Cada aluno recebe uma versão. Nada no papel diz qual." |
| Painel no papel | carregando, vazio (sem folha lida: "Imprima os cadernos e, depois da prova, leia as folhas."), erro, com dado | "<n> lidas · <n> faltam"; "Imprimir cadernos"; "Ler folhas"; "Encerrar e corrigir"; confirmação: "<n> alunos ficam sem folha e entram na segunda chamada, se você abrir." |
| Por aluno | falta, lida, à mão | "Reimprimir", "Lançar à mão", "Desfazer leitura"; desfazer confirma: "As respostas de <nome> saem. A folha pode ser lida de novo." |
| Leitura | pedindo câmera, câmera negada ("Sem câmera. Escolha as fotos das folhas."), lendo, com linhas | "Lida: <nome>"; "Confira <n> questões"; "Não enviada, tentando de novo"; "Esta folha não é desta prova."; "A folha inteira na foto"; "Mais luz" |
| Conferência | — | o recorte da linha; botões "A", "B", "C", "D", "Em branco", "Anulada (duas marcas)"; "Confirmar" |
| Lote | — | ao lado do aluno: "lida", "conferida nas questões 3 e 7", "lançada à mão" |
| Aluno | — | "Prova no papel · <dia>"; sem "Começar" |

Celular a 360 px e Chromebook: projetos `celular` e `chromebook` nos e2e das telas acima.
