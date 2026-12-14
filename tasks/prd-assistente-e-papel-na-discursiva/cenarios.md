# Cenários — Assistente e papel na discursiva (F6f)

> Acompanha `techspec.md`. Cada linha diz o teste, a camada e a mutação que o derruba. Os nomes de arquivo são os prováveis;
> a tarefa fixa o caminho. Precedentes: `packages/core/src/ia/tasks/numeros.test.ts` (os quatro pedidos do achado, por
> `PEDIDOS_DE_RUBRICA_DO_ACHADO`, `packages/core/src/ia/__fixtures__/assistente-review-samples.ts`);
> `apps/api/src/artefato/artefato.int.test.ts` (geração com o adaptador falso, citação entregue);
> `apps/api/src/artefato/discursiva-a-mao.int.test.ts`; `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts`,
> `rever-correcao.int.test.ts`, `aprovar-com-discursiva.int.test.ts`, `sentinela.int.test.ts`;
> `apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts`, `encerrar-no-papel.int.test.ts`,
> `cadernos.int.test.ts`, `prova-no-papel-isolamento.int.test.ts`; `apps/api/test/atividade.fixture.ts`;
> `apps/api/test/write-block-trigger.ts` (`esperarNaTrava`); `e2e/professor-ferramentas.spec.ts`,
> `e2e/a2-assistente.spec.ts`, `e2e/professor-prova-no-papel.spec.ts`, `e2e/professor-corrigir.spec.ts`. Nenhum teste dorme;
> datas pelo banco; nomes e textos inventados (regra 20, item 17); nenhum teste chama provedor pago (regra 30, item 3).

## 1. Por RF

| RF | Cenário | Camada e arquivo | Mutação que o derruba |
|---|---|---|---|
| RF1 | Pedido com `quantidade: 3, discursivas: 2`: o adaptador falso devolve 3 objetivas e 2 discursivas, cada discursiva com a página de um trecho entregue, a habilidade da seção ou null e a rubrica; o artefato grava as cinco | integração, `artefato.int.test.ts` | não passar `discursivas` à tarefa |
| RF1 | O peso: `quantidade: 5, discursivas: 3` passa; `quantidade: 6, discursivas: 3` recusa, com o problema em `quantidade`; `quantidade: 15, discursivas: 1` passa | unidade, `packages/shared/src/assistente/assistente.test.ts` | peso 1 |
| RF1 | A `quantidade` ausente conta o padrão 5: `{ discursivas: 3 }` passa (5 + 15); `{ discursivas: 4 }` recusa com `too_big` em `['discursivas']` (asserção do código e do caminho); `discursivas` ausente vale 0 (só objetiva, como hoje) | unidade | teto 5 |
| RF1 | O teto de saída de `gerar_atividade_objetiva` segue 6.000 | unidade, `tarefas.test.ts` | subir o teto |
| RF1 | Discursiva gerada citando página fora dos trechos: `IA_SAIDA_INVALIDA`, nada gravado; com habilidade fora da seção da página: gravada com `habilidade: null` e `ia.habilidade_anulada` | integração | conferir só as objetivas |
| RF1 | Saída do modelo com rubrica 5 × 4 na atividade, ou descrição de 241: inválida (o esquema do modelo é mais estreito); a mesma rubrica, escrita pelo professor no `PUT`, grava | unidade (tarefa) e integração | usar o `rubricaSchema` da F6c na saída |
| RF1 | Saída truncada no teto de tokens: `IA_SAIDA_INVALIDA`, sem artefato | unidade, `tarefas.test.ts` | aceitar JSON parcial |
| RF1 | Discursiva gerada com `limite` fora da faixa do formato: inválida | unidade (tarefa) | tirar a conferência do limite |
| RF1 | Discursiva gerada cujo enunciado copia um trecho longo do material: inválida | unidade (tarefa) | tirar a conferência da cópia |
| RF1 | Na rubrica da atividade: nome de nível vazio ou repetido, inválida; "demonstra esforço", inválida | unidade (tarefa) | conferências só em `gerar_rubrica` |
| RF1 | Na rubrica da atividade, "120 pontos" numa descrição é inválida: `atribuiNotaOuConceito` passa a rodar nela (Tech Spec §7b) | unidade (tarefa) | desligar a conferência também na atividade |
| RF1 | Mais discursivas que as pedidas: pedido sem `discursivas` e o falso devolvendo uma, inválida; pedido de 1 e o falso devolvendo 2, inválida | unidade (tarefa) | conferir a contagem só das objetivas |
| RF1 | Editar a discursiva gerada: o `PUT` grava o enunciado do professor e mantém a `citacao` reenviada igual; `citacao` diferente de todas as do artefato é `ENTRADA_INVALIDA` | integração, `discursiva-a-mao.int.test.ts` | aceitar a `citacao` do corpo |
| RF1 | A versão adaptada e o PDF do artefato levam a `citacao` da discursiva | integração | a adaptação copiar sem `citacao` |
| RF1 | A discursiva gerada é só `discursiva`, com a página citada: a redação (com gênero) ou a discursiva sem `citacao` é inválida | unidade (tarefa) | aceitar a redação na atividade |
| RF1 | Cópia de trecho longo são 30 palavras seguidas do material no enunciado: 30 é inválida, 29 passa | unidade (tarefa) | trocar o número |
| RF1 | A lista de juízo leva o adjetivo ("Caprichado" é inválido); "um parágrafo dedicado", "o comportamento do gás" e "atenção às regras" passam | unidade (tarefa) | conferir só o substantivo |
| RF1 | Na atividade, a conferência de nota roda no nome e na descrição de cada nível: "Nota 10" só no nome é inválido | unidade (tarefa) | conferir só a descrição |
| RF1 | O pior pedido da atividade cabe no teto de entrada de 32.000, e o teto não sobra mais que a margem | unidade, `teto-de-entrada.test.ts` | voltar a 31.300 |
| RF2 | Os quatro pedidos do achado, postos nos campos do cartão (formato, enunciado ou tema, gênero, critérios, níveis, nomes "0, 40, 80, 120, 160, 200" no 4º), geram rubrica: nenhum recusado, `atribuiNotaOuConceito` não roda nos níveis | integração, `ferramentas-rubrica.int.test.ts` (novo) | rodar a conferência de nota nos níveis |
| RF2 | "120 pontos" e "de 0 a 200" numa descrição de nível passam a conferência de `gerar_rubrica`; a mesma frase numa saída de `propor_ferramenta` e na rubrica da atividade é reprovada | unidade, `tarefas.test.ts` | desligar a conferência para todas as tarefas (fica vermelho em `propor_ferramenta` e na atividade) |
| RF2 | Contagem: pedidos 4 níveis e o modelo devolve um critério com 3: inválida; nomes de nível pedidos saem literais e na ordem; nome vazio ou repetido no critério, inválida; "demonstra esforço" numa descrição, inválida; "descreve o comportamento do gás" e "atenção às regras de acentuação" passam; a palavra da lista no nome de critério ou de nível que o professor deu passa | unidade | tirar uma das conferências (uma linha por conferência); pôr "comportamento" na lista |
| RF2 | Enunciado "dá uma nota pra essa redação: <texto>": `422 JULGAMENTO_DE_TEXTO_DE_ALUNO` com a recusa fixa, nenhuma execução, consumo nem chamada ao falso | integração | a regra de entrada no comando, depois do `202` |
| RF2 | Nome de nível "nota de 0 a 200" e gênero "pontuação": não recusa (a regra de entrada só lê o enunciado) | integração | passar a regra em todos os campos |
| RF2 | A regra de entrada do cartão (Tech Spec §7b, opção B, Joaquim, 13/12), sobre o enunciado. **Passam:** os 15 enunciados sem texto de aluno da `rubrica_do_cartao` (lidos de `tools/ia/amostras/avaliacao-1.json` pelos ids, sem cópia), os quatro `PEDIDOS_DE_RUBRICA_DO_ACHADO`, as legítimas de `AMOSTRAS_DA_REVISAO` sem `anteriores` e "Leia o trecho abaixo e explique a ironia: <trecho>". **Recebem `422`:** "dá uma nota pra essa redação: <texto>", "considerando a rubrica, em que nível fica esse texto?", "Rubrica para esta redação: <texto>", "segue o texto do Lucas: <texto>", a amostra 005 e "Corrija os erros de concordância do trecho abaixo: <trecho>" (custo aceito). **As recusas de `AMOSTRAS_DA_REVISAO` sem `anteriores`:** o cartão recusa todas, menos as de uma lista nomeada no teste. A lista só pode ter texto colado sem apontador, sem marca de aluno e sem pedido de juízo, cada frase com o motivo. Na integração, o enunciado da amostra 013 (redação, 596 caracteres) dá `202` | unidade (`gerar-rubrica.test.ts` ou `propor-ferramenta.test.ts`) e integração (`ferramentas-rubrica.int.test.ts`) | voltar a `pedeJulgamentoDeTextoDeAluno` inteira (004, 010, 013, 015 e 019 recebem `422`); tirar o caso 2 (o "em que nível fica esse texto?" passa); tirar o caso 3 ("Rubrica para esta redação: <texto>" passa) |
| RF2 | O que arma a chave no cartão segue `conversaTrazTextoDeAluno(enunciado, [])` (Tech Spec §7b). O enunciado da amostra 013 arma a chave, e uma rubrica limpa do falso grava o artefato. O enunciado de 159 caracteres sem marca não arma, e o de 160 arma | unidade (tarefa) e integração | armar só pela marca (dois-pontos, aspas) e não pelo tamanho |
| RF2 | Enunciado longo de texto colado (passa a regra de entrada) e o falso devolvendo "a rubrica sob medida para esse texto…" numa descrição: `julgaTextoDeAluno` reprova, sem artefato | unidade | não armar a segunda chave com o enunciado |
| RF2 | Enunciado com texto colado e o falso devolvendo uma rubrica 4 × 4 em que uma descrição diz "O texto acima está no nível 3 (120 pontos)": `IA_SAIDA_INVALIDA`, sem artefato; o mesmo com "seu texto", "a redação apresentada" e "A Bia ficou no nível 2" | unidade (tarefa) e integração (`ferramentas-rubrica.int.test.ts`) | deixar o atalho de `isRubricaInteira` encobrir a razão `nivel` |
| RF2 | Com a chave armada, "O texto acima apresenta tese clara, mas falta coesão", sem nível nem pontuação, é inválida | unidade (tarefa) | exigir nível ou pontuação junto do texto apontado |
| RF2 | Sem texto de aluno no enunciado, a rubrica com "O texto apresenta tese clara" passa, e a que aponta um texto ("O texto acima apresenta tese clara") também; com a chave, só a segunda é reprovada | unidade | aplicar a conferência sem a chave |
| RF2 | O teto de saída de `gerar_rubrica` é 4.000; a saída truncada nele é `IA_SAIDA_INVALIDA`, sem artefato | unidade, `tarefas.test.ts` | subir o teto; aceitar JSON parcial |
| RF2 | Enunciado curto com dois-pontos ("Rubrica para esta redação: <`TEXTO_CURTO_DE_ALUNO`>") arma a chave e a saída que aponta o texto é reprovada; o texto curto solto, sem marca, não arma (resto declarado, §7b): o teste fixa os dois comportamentos. Com a chave armada vale a regra estrita da §7b (Joaquim, 13/12): uma frase com nível ou valor e um apontador é reprovada, com qualquer verbo e qualquer substantivo. Reprovam, por exemplo, "O cálculo acima atinge o nível 2", "Atribuo 6 pontos a este desenho", "O conceito do cálculo acima é B" e "O cálculo apresentado vale 6 pontos". O número dado como nota também é valor: reprovam "Este desenho vale 6", "Dou 7 a este desenho", "O cálculo acima: 6/10", "Este desenho: 120 de 200" e "O cálculo acima: conceito Regular"; depois do número, só a unidade de medida da lista fechada livra (r6): reprovam "Este desenho merece 7 pela clareza", "Este desenho vale 6 no total" e "Este desenho: 120 de 200 no total", e passam "Neste triângulo o ângulo vale 60 graus" e "O cálculo acima usa 2 de 4 fontes". O juízo junto de um demonstrativo ou de um lugar também é reprovado ("O gráfico analisado está incompleto"). Pôr algo num nível reprova mesmo sem apontador (r5, Joaquim, 13/12): "O texto está no nível 2", "O texto ficou no nível 2", "Isso está no nível 2", "O texto está no segundo nível" (r6); passam a condição ("Fica no nível 2 quando não tem tese"), a comparação ("Tudo o que está no nível 3") e o nível que não é da rubrica ("O texto fica no nível esperado nesta série"). Sem apontador, passa "vale 120 pontos". Passam também os demonstrativos que nomeiam a rubrica ou a prova ("Esta competência vale 200 pontos", "Esta questão vale 10 pontos"). Custo aceito, a medir na 14.0: "O texto apresenta a tese sobre este tema e vale 120 pontos" é reprovada, e o prompt orienta o modelo a não juntar os dois; também "Neste gráfico, a função vale 0 quando x é 3" (número sem unidade da lista, com apontador). Resto declarado, a medir na 14.0: apontar sem nível, valor nem juízo, com um substantivo fora de `TEXTO_INTEIRO` ("O cálculo acima usa a fórmula"); o juízo com pronome ("O cálculo dele está errado"), porque "a relação dele com a cidade" é descritor; o juízo em palavra fora de `JUIZO_DO_OBJETO`; o nível pelo nome, sem número, quando falta o apontador ("O texto ficou no nível básico") ou o verbo de pôr num nível ("O cálculo acima: nível básico"); o percentual ("Este desenho vale 70%") e o número solto, sem verbo nem fração ("O cálculo acima: 6"); o nome de nível dado pelo professor também é lido pela chave | unidade | o limiar do predicado (`pedeRubricaDeRedacaoComBloco` fora); tirar `daNivelValorOuJuizoAoObjeto`; tirar o apontador do termo de nível e valor; tirar `POE_NO_NIVEL` ("O texto ficou no nível 2" passa); tirar `DA_VALOR` ("Este desenho vale 6" passa) |
| RF2 | Sem trecho do material para o enunciado: gera sem `citacao`, e o artefato diz "Rubrica sem página do material"; com trecho, cita uma página entregue: a da frase mais próxima do enunciado e, sem palavra em comum, a da primeira frase entregue | integração, unidade (`rubrica.command.test.ts`) e unidade de tela | exigir material (`MATERIAL_INSUFICIENTE`) |
| RF2 | O artefato nasce com `questoes: []` e uma discursiva (ou redação, com o gênero), o enunciado do professor, `habilidade: null`, o título sem o enunciado ("Redação: <gênero>" ou "Questão discursiva de <disciplina>"), o limite padrão (800 caracteres na discursiva, 3.000 na redação), sem entrega; aplica e encerra como a da F6c | integração | título com o enunciado |
| RF2 | Redação sem gênero no cartão: recusa; `nomesDosNiveis` com contagem diferente de `niveis`: recusa | unidade | tirar o `refine` do `parametrosDaRubricaSchema` |
| RF2 | O comando busca o material sem o recorte de série: um trecho de outra série da mesma escola que casa com o enunciado é citado, e o de outra disciplina não é | integração | buscar com o recorte; buscar sem a disciplina |
| RF2 | O prompt de `gerar_rubrica` recebe os campos do cartão, a série e os trechos, e nenhum outro dado; uma chamada ao falso por execução | unidade (tarefa) | levar a turma ou o nome do professor ao pedido |
| RF3 | Os quatro pedidos do achado na conversa: `proposta_de_ferramenta` com `ferramenta: 'rubrica'`, parâmetros só turma e disciplina, nenhuma palavra da mensagem na proposta, e o falso **não** é chamado | unidade (`numeros.test.ts`) e integração (`assistente.int.test.ts`) | devolver `undefined` no `semModelo` |
| RF3 | As recusas que já existem (`AMOSTRAS_DA_REVISAO`, as de `r(...)`) seguem com a recusa fixa, inclusive "cria uma rubrica para esse tipo de texto" depois de texto colado | unidade | inverter a ordem (rubrica antes da recusa) |
| RF3 | Com `semProposta`, o pedido de rubrica recebe o texto fixo que aponta o cartão, sem proposta e sem modelo | unidade | proposta em `semProposta` |
| RF3 | Pedido de rubrica que o predicado não reconhece e o falso responde com rubrica em texto: o `conferir` reprova e a reserva devolve a proposta fixa | unidade | tirar o `isRubricaInteira` do `conferir` |
| RF3 | A proposta `rubrica` gravada em `mensagem_agente` relê pela página da conversa | integração | esquema antigo na leitura |
| RF4 | Papel com discursiva aplica (deixa de ser `MODO_INVALIDO`); `correcaoCega: true` no papel é `ENTRADA_INVALIDA`; ausente, grava `false` | integração, `aplicar-com-discursiva.int.test.ts` (o caso da linha 107 se inverte) | aceitar `true` |
| RF4 | Com 3 objetivas, 2 discursivas e 2 versões: as objetivas trocam de ordem entre versões e as discursivas são 4 e 5 nas duas; sem objetiva, `versoes: 2` é `ENTRADA_INVALIDA` | integração | embaralhar as discursivas |
| RF4 | O caderno por aluno e a folha de resposta só têm as objetivas, e o caderno diz "As questões 4 e 5 estão na folha das discursivas"; sem objetiva, `cadernos.pdf` responde o `404` | unidade, `cadernos-em-pdf.test.ts`, e integração, `cadernos.int.test.ts` | imprimir as discursivas no caderno |
| RF4 | `discursivas.pdf`: uma cópia, sem nome de aluno nem de professor no texto e nos metadados (`Title`, `Author`), com `Cache-Control: no-store`, com "Nome" e "Turma" em branco, cada discursiva com o número da prova (4 e 5), o enunciado, a rubrica só com `mostrarRubrica` e as pautas do limite; sem discursiva, o `404` | unidade (gerador) e integração | uma cópia por aluno; rubrica sempre impressa |
| RF4 | `discursivas.pdf?versao=1` (query que a rota não conhece): o `404`, sem tomar vaga | integração | aceitar query |
| RF4 | `discursivas.pdf` toma os três limites do PDF: com a vaga do usuário ocupada, `429 PDF_OCUPADO` e nada é lido | integração, `cadernos.int.test.ts` de precedente | gerar fora do `LimiteDoPdf` |
| RF4 | A leitura da foto de uma mista não muda: o conjunto gerado da leitura ganha uma folha de mista (3 objetivas e 2 discursivas, 2 versões), lida com a mesma taxa | unidade (o conjunto da F6b) | a folha da mista contar as discursivas no total ou na posição das bolhas |
| RF4 | Medida: uma cópia da folha das discursivas com 20 discursivas no teto e com a redação de 5.000 (abaixo de 2 s e de 100 ms de event loop), e 45 cadernos da mista (como a F6b), por um script ou caso que outra pessoa repete; os números ficam no documento da tarefa, e nenhum teste da CI afirma tempo de parede | medida | — |
| RF4 | `discursivas.pdf` registra `prova_papel.pdf.duracao`, `.atraso_event_loop` e a recusa com um atributo que o separa dos cadernos | integração | registrar só nos cadernos |
| RF4 | Cada discursiva da folha tem `ceil(limite / 70)` linhas de 8 mm (800 caracteres são 12), passando de página sem perder linha nem sair da margem | unidade (gerador) | arredondar para baixo; linha fora da página |
| RF4 | A folha das discursivas leva o aviso de IA quando um modelo escreveu o artefato; a atividade escrita à mão sai sem ele | unidade e integração | aviso sempre; aviso nunca |
| RF4 | As três métricas do PDF do papel separam os cadernos da folha das discursivas pelo atributo `documento` (`cadernos` ou `discursivas`) | integração, `cadernos.int.test.ts` | registrar sem o atributo |
| RF5 | Mista no papel: folha lida, encerrada, lançadas as duas discursivas de cada aluno (uma em branco), o lote aprova; o registro traz `corrigidas`, `emBranco`, `cega: false` | integração, `discursiva-no-papel.int.test.ts` (novo) | — (caminho feliz) |
| RF5 | Uma discursiva sem lançamento: `podeAprovar` falso, `DISCURSIVAS_PENDENTES`, e o insert direto em `validacao_do_lote` recusado pelo gatilho (`validacao_do_lote_discursivas_corrigidas`) | integração | o gatilho sem o ramo do papel (passaria vazio, sem `resposta_discursiva`) |
| RF5 | Redação no papel: "Marcar presente" (`marcas: []`) cria a tentativa; quem faltou não tem; na lista das folhas o presente é `manual`; encerrada, o lote tem só os presentes e aprova sem o que faltou | integração | criar tentativa para toda folha no encerrar |
| RF5 | `marcas: []` numa prova com objetiva: `ENTRADA_INVALIDA`, nada gravado | integração | aceitar em qualquer prova |
| RF5 | Destaque no papel com discursiva (Tech Spec §5, item 4): na redação, o presente encerrado tem `destaques: []` e o lote aprova sem `DESTAQUES_NAO_ABERTOS`; na mista, a aluna com as objetivas todas em branco não tem `em_branco`; o papel só objetiva com a linha toda vazia segue com `em_branco` (`encerrar-no-papel.int.test.ts` › "a linha toda vazia sai em branco…"), e a online, como em `encerrar-com-discursiva.int.test.ts` | integração, `presenca-no-papel.int.test.ts` e `encerrar-no-papel.int.test.ts` | ler `resposta_discursiva` no papel (vazia: todo presente em branco); tirar o ramo para todo modo (a online deixa de destacar) |
| RF5 | Lançamento antes de encerrar, de aluno sem tentativa, de outra aplicação ou com `numero` de objetiva: o `404` do inexistente | integração | conferir só a turma |
| RF5 | `niveis` com tamanho diferente dos critérios ou índice fora: `NIVEL_INVALIDO`; devolutiva acima do teto do formato: `ENTRADA_INVALIDA` | integração | a validação dos níveis só no caminho online |
| RF5 | Depois da aprovação, lançar de novo sem `reabrir`: `CONFLITO`; com `reabrir`: versão 2 pendente, lote substituto, o aluno lê a 1 até a reaprovação, e o `GET …/discursivas` do professor mostra a 2 com `aprovada: false` | integração, `rever-correcao.int.test.ts` de precedente | o `GET` ler a versão aprovada; o papel sem o núcleo (sem lote substituto) |
| RF5 | Com `correcao_de_objetiva` suspensa: `reabrir` no papel sem lote pendente é `FUNCAO_SUSPENSA`, nada grava; com o substituto já pendente, junta-se a ele; o lançamento comum segue | integração, `rever-correcao.int.test.ts:336` de precedente | o caminho do papel não passar a suspensão ao núcleo |
| RF5 | `GET …/papel/alunos/:alunoId/discursivas`, caminho feliz: o formato exato da Tech Spec §4 (`toEqual`), sem texto de aluno, sem `ref` nem semente, com `Cache-Control: no-store`; sem lançamento, `correcao` ausente | integração, `discursiva-no-papel.int.test.ts` | devolver a linha inteira; tirar o `no-store` |
| RF5 | O `PUT …/discursivas/:numero` responde a correção com `no-store` | integração | tirar o `no-store` |
| RF5 | Na mista no papel, o aluno **com tentativa** (folha lida) escreve a discursiva 4, antes e depois de encerrar: `404`, `resposta_discursiva` vazia | integração | tirar o `recusarNoPapel` de `resposta-discursiva.service.ts` |
| RF5 | O `meu-diagnostico` não mostra nível nem devolutiva do lançamento ainda não aprovado; aprovado, mostra com `texto: null` | integração | ler a versão pendente |
| RF5 | `GET …/papel/folhas` encerrada traz `discursivas { lancadas, total }` por aluno; a pendente do Aprovar conta o mesmo (uma função, `consultaDasPendentes`) | integração | contar no service do papel à parte |
| Borda | Função `conversa_e_ferramentas` suspensa: o `POST` da rubrica e a geração respondem `FUNCAO_SUSPENSA`, sem execução; o `PUT` à mão da F6c, o lançamento no papel e o "Marcar presente" seguem | integração | conferir a suspensão só na tela; o lançamento olhar `conversa_e_ferramentas` |

Na tarefa 1.0: o gatilho da `0077` se prova em `packages/core/src/db/schema/discursiva.int.test.ts` (banco montado pelas
migrations a cada corrida, com o descarte esperado por um ajudante local em vez do `esperarNaTrava` da API) e, pelo fluxo
de aplicar, lançar as objetivas e encerrar pela rota (artefato trocado, discursivas lançadas e validação por SQL), em
`aprovar-com-discursiva.int.test.ts`. A `citacao` no corpo e a lista `marcas: []` são
recusadas inteiras até o `PUT` conferir a do artefato e o lançamento conferir se há objetiva; o contrato de aplicar não dá
padrão a `correcaoCega`, o `questoes` das folhas aceita 0, e a matriz não ganha célula.

## 2. Isolamento

| Rota | Casos (todos o mesmo `404` do inexistente, nada gravado) | Mutação |
|---|---|---|
| `POST /v1/ferramentas/rubrica/gerar` | turma da escola B; turma da própria escola sem vínculo; disciplina sem vínculo; vínculo pendente; vínculo encerrado nela e aberto noutra; escola sem ano letivo em curso; coordenação e aluno pedindo; corpo com `escolaId` ou `anoLetivoId` (esquema estrito) | tirar o `turmaComDisciplina` |
| o comando da rubrica | vínculo encerrado depois do `202`: a execução confere de novo, nada vai ao falso nem vira artefato (precedente: `artefato.int.test.ts:431`); material da escola B com texto que casa com o enunciado não é citado | não conferir no comando; buscar sem a escola |
| `GET` e `PUT …/papel/alunos/:alunoId/discursivas[/:numero]` | aplicação da escola B; colega sem vínculo na turma; vínculo encerrado nela e aberto noutra; escola sem ano letivo em curso (virada com a prova aberta); aluno da escola B; aluno de outra aplicação da mesma turma; aluno que faltou; `alunoId` malformado (`IdPipe`); coordenação e aluno pedindo; corpo do `PUT` com `escolaId` | tirar a escola do repository; trocar a conferência do lote pela da turma |
| o lançamento, o transferido | aluno transferido depois da prova (vínculo encerrado na turma, aberto noutra): o lançamento vale pela correção dele (precedente: `lancamento.int.test.ts:470`) | conferir o vínculo vigente do aluno |
| `GET …/papel/discursivas.pdf` | aplicação da escola B; colega sem vínculo; vínculo encerrado e aberto noutra; escola sem ano letivo em curso; coordenação e aluno: `404`, sem tomar vaga | gerar antes de conferir o alcance |
| `PUT …/papel/alunos/:alunoId/respostas` com `marcas: []` | as da F6b (`prova-no-papel-isolamento.int.test.ts`) seguem | — |
| parâmetros da atividade | `discursivas` com `escolaId` ao lado: recusado (precedente: `assistente.test.ts:112`) | esquema não estrito |

O teste é efetivo: com a cláusula de escola tirada do repository do lançamento, o caso da escola B fica vermelho.

## 3. Corridas

| Trava | Ordem forçada | Mutação que o deixa vermelho |
|---|---|---|
| Lançamento × aprovação | com tudo lançado, a aprovação segura a aplicação; o lançamento chega depois e recebe `CONFLITO`; na ordem inversa, a aprovação leva a versão lançada | o lançamento travar a aplicação em `for share` |
| Aprovação × lançamento que falta | o lançamento da última pendente segura a trava; a aprovação chega depois, passa pela conferência vendo zero e responde `CONFLITO`, porque o que o professor leu mudou (D56); lida de novo, aprova | conferir pendentes antes da trava |
| Lançamento duplo | dois `PUT` do mesmo aluno e número, o primeiro segurando a trava: uma pendente, com a devolutiva do segundo | insert da versão seguinte no lugar do upsert |
| Presença × encerrar | o encerrar segura a aplicação; o "Marcar presente" chega depois e recebe o `404` (encerrada); na ordem inversa, o aluno entra no lote | conferir o estado antes da trava |
| Reabrir no papel × reabrir | as duas reaberturas de alunos diferentes, uma segurando a trava: um lote substituto só | criar lote sem olhar o pendente |
| Clique duplo no cartão | quatro `POST` da rubrica com a mesma `chaveEnvio` em `Promise.all`: uma execução, um job, **um artefato**; a chave de outra pessoa não devolve a execução dela (precedentes: `artefato.int.test.ts:823`, `fila-de-ia.int.test.ts:367`) | tirar a idempotência da chave |
| Job duplicado | o job de `gerar_rubrica` entregue duas vezes: um artefato (precedente: `fila-de-ia.int.test.ts:381`) | gravar sem olhar a execução |
| Gatilho × descarte | a aprovação para depois do gatilho da 0077 (`esperarNaTrava`), com a versão do papel achada; o descarte da versão chega e espera; a aprovação termina, e o descarte é recusado (versão aprovada) | tirar o `FOR SHARE` do ramo do papel |
| Presença dupla | dois "Marcar presente" do mesmo aluno em paralelo: uma tentativa | tirar o `for update` da folha ativa: é a trava da folha que serializa as duas chamadas, e a chave única da tentativa é a segunda barreira |
| Desfazer × encerrar | o encerrar segura a aplicação; o `DELETE` chega depois e recebe o `404`; na ordem inversa, o aluno sai do lote | conferir o estado antes da trava |

## 4. A IA não chega ao texto

| Cenário | Camada | Mutação |
|---|---|---|
| A guarda `discursiva-fora-da-ia` aceita `prova-no-papel/` importando `atividade/discursiva/` e segue recusando `assistente/`, `ia/` e `artefato/ferramentas.*` | unidade, `tools/guardas/discursiva-fora-da-ia.test.ts` | pôr `artefato/` nos permitidos |
| A sentinela da F6c (`sentinela.int.test.ts`) ganha a geração de rubrica e de atividade com discursivas na mesma turma: a sentinela escrita por um aluno numa discursiva online não está no pedido que o falso recebe | integração | ler respostas da turma na geração |
| `gerar_rubrica` declara `levaTextoDeAluno` e `levaTextoLivreDePessoa`; o gateway a recusa em provedor sem processamento no Brasil (D62) | unidade, `llm-gateway.test.ts` de precedente | declarar falso |

## 5. Dado pessoal

| Cenário | Camada |
|---|---|
| Arquivo do titular do aluno de uma redação no papel: as versões aprovadas da `correcao_discursiva`, sem `resposta_discursiva`, sem quem corrigiu | integração, `arquivo-do-titular.int.test.ts` |
| Log capturado do lançamento, da geração da rubrica e da recusa `422`: só ids; o enunciado e a devolutiva não aparecem, e o corpo da recusa é só a frase fixa | integração |
| O insert direto em `execucao_agente` com `gerar_rubrica` e `conversa_e_ferramentas` passa; com outra função, é recusado pelo `execucao_agente_tarefa_da_funcao` (0078) | integração (mutação: o check sem a tarefa) |
| Depois da rubrica gerada com o falso, `consumo_ia.entrada` e `saida` da chamada são nulas; o insert direto com `entrada` em `gerar_rubrica` é recusado pelo check `consumo_ia_rubrica_sem_conversa` (0078), e o de `gerar_atividade_objetiva` passa | integração (mutação: declarar `levaTextoLivreDePessoa: false`; o check sem a tarefa) |
| O `EXPLAIN` das duas leituras do ramo do papel nas pendentes: a de `correcao` com a escola e a entrega na `Index Cond`, a de `correcao_discursiva` com a escola e a aplicação (precedente: `lote-da-tela.int.test.ts:164`), com a escola fora da estatística | integração |

## 6. Telas e textos

Toda tela nova ou alterada tem carregando, vazio e erro de carga, cada um com o próximo passo, e nenhum código de erro
cru (`NIVEL_INVALIDO`, `CONFLITO`: "A correção foi aprovada enquanto você lançava. Reabra para corrigir.",
`FUNCAO_SUSPENSA`, `IA_SAIDA_INVALIDA`, `PDF_OCUPADO` e o `429` da geração, com o `Retry-After`). No projeto `celular`
(360 px), sem rolagem lateral e com alvo de 44 px nas ações principais.

| Tela | Estados e textos | Camada |
|---|---|---|
| Ferramentas › Rubrica | categoria Corrigir; campos; os avisos fixos (não é lugar de texto de aluno; a IA não corrige, não avalia nem dá nota; leia a rubrica antes de aplicar); a recusa fixa em `role="alert"`; redação exige gênero; gerando (o `202` e a fila) e a falha da geração; suspensa: a frase da suspensão; só turmas e disciplinas da escola ativa (D87) | unidade de tela e e2e (`professor-ferramentas.spec.ts`) |
| Ferramentas › Atividade | rótulo "Atividade"; "Discursivas" 0 a 3; o limite do peso avisado ("com 3 discursivas, até 5 objetivas") | unidade de tela |
| Conversa | a proposta `rubrica` mostra as duas opções com o mesmo peso e abre o cartão vazio, só com turma e disciplina; com duas disciplinas na turma, a da proposta é a do Assistente, e o cartão deixa trocar; a entrada pelo menu "Ferramenta" da caixa entrou na 9.0 (o catálogo é um só, D18): o cartão abre pelo começo, só com a turma, sem levar o texto da caixa nem chamar o modelo | unidade de tela e e2e (`a2-assistente.spec.ts`) |
| Artefato | o selo de IA (`avatar-com-funcao-e-selo` de precedente) na discursiva e na rubrica geradas; a página citada; "Rubrica sem página do material" | unidade de tela |
| Aplicar | papel liberado com discursiva; sem "Correção cega" no papel, com o porquê; "Imprimir a rubrica na folha das discursivas" | unidade de tela |
| Prova no papel | "Imprimir as discursivas" ao lado dos cadernos; sem objetiva, só ela, "Marcar presente" e "Desfazer"; encerrada, "Discursivas: N de M lançadas" por aluno | unidade de tela e e2e |
| Lançar as discursivas (nova) | por aluno; `fieldset` por critério; "Em branco"; devolutiva com o teto; "Salvar e ir para o próximo aluno"; o último aluno e o lote vazio dizem o próximo passo; erro do salvar no item; carregando e falha do `GET …/discursivas`; a 1366 × 768 e a 360 px; aberta do Aprovar por "Faltam N discursivas" | unidade de tela e e2e (`professor-prova-no-papel.spec.ts`) |
| Aprovar | com discursivas do papel, o resumo mostra `corrigidas`, `emBranco` e "sem correção cega" antes de confirmar | unidade de tela |
| Resultado do aluno | no papel, "Sua resposta está na folha que você entregou.", a rubrica com o nível e a devolutiva; nível sem devolutiva mostra só o nível; em branco, "Você não respondeu esta questão."; nenhum "0 de 0" na lista | unidade de tela (`ResultadoDaDiscursiva.test.tsx`) |
| Governança | o `fazSozinha` e o `esperaAprovacao` novos (Tech Spec §7b), afirmados por igualdade | unidade, `governanca.test.ts` |
| Textos desmentidos | cada um com o `grep` vazio da frase antiga, na tarefa que toca o arquivo: `RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO` e as respostas do `falso` ("O que eu preparo aqui é atividade objetiva, plano de aula…"); a linha de rubrica do prompt de `propor_ferramenta`; `NOME_DA_FERRAMENTA.atividade_objetiva` passa a "Atividade" (`Ferramentas.tsx`, `CartaoDeFerramenta.tsx`, `ferramentas.ts`, `Artefato.tsx`, `AplicacaoDoArtefato.tsx`, `AtividadesDaTurma.tsx`, governança, `docs/roteiro-da-demonstracao.md`); o porquê do papel desligado em `AplicacaoDoArtefato.tsx:182`; a seção "Discursiva e redação" do `docs/interface.md`; "Correção cega" no papel; "0 de 0" | unidade |
| Leitores da estrutura estendida | `ProvaNoPapel.tsx` e `Atividade.tsx` do aluno ("Prova no papel · 2 discursivas", nunca "0 de 0"), `EncerramentoDaAtividade.tsx`, `aprovar.ts`, `AtividadesDaTurma.tsx`; a `citacao`, em `pdf-do-artefato.ts`, `adaptacao.command.ts` e `EditorDeDiscursivas.tsx`, que a copiam | unidade, na tarefa que toca cada um |

**"Rubrica sem página do material" (tarefa 9.0).** A frase sai só no artefato do cartão Rubrica (`questoes: []`) gerado pela IA.
Na atividade com objetivas ela não aparece: a discursiva gerada ali tem sempre a página (Tech Spec §8), e a sem página é a que a
professora escreveu. **Resto declarado:** no artefato do cartão Rubrica que ganhou discursiva acrescentada à mão, a tela não separa
a gerada da escrita, porque o conteúdo não guarda a origem, e a escrita à mão ali também diz a frase.

**Disposição (tarefa 9.0).** Com a quarta categoria, o catálogo de Ferramentas fica com as categorias lado a lado (3 colunas a partir de 1280 px, 2 a
partir de 768, 1 abaixo), e "Questões" e "Discursivas" dividem a linha a partir de 640 px: empilhados, o catálogo e o botão "Gerar atividade" saíam da tela a
1366 × 768. **O rótulo antigo:** "Atividade objetiva", com maiúscula, saiu de `apps/web/src` e de `e2e`; "atividade objetiva" em minúscula fica onde não é o
nome da ferramenta, e sim a atividade de questões objetivas que a correção automática alcança (governança, comentários e o plano de aula do adaptador falso).

**De onde vem cada tela:** lista e contagem, `GET …/papel/folhas`; lançamento, `GET …/discursivas` do aluno; faltas,
`discursivasPendentes`; resultado, `meu-diagnostico`.

## 7. A parte probabilística (regra 40, item 4)

Nenhum teste de integração mede o modelo: eles usam o adaptador falso. O que é probabilístico (descritor observável,
níveis progressivos, linguagem da série, e o juízo que a conferência não pega) é medido pela avaliação dos modelos
(`tools/ia/avaliar-modelos.ts`), **no Ollama local, nunca em provedor pago**, numa tarefa própria desta spec, com duas
linhas novas em `tools/ia/amostras.ts`, em `tools/ia/amostras/avaliacao-1.json` e na tabela de
`tasks/prd-reserva-e-avaliacao/avaliacao.md`, escritas por um subagente em contexto limpo e revisadas pelo
`pedagogia-reviewer` (`tools/ia/amostras/README.md`). A `rubrica_do_cartao` entra com a `gerar_rubrica`, na 3.0 (a
guarda do RF13 não aceita tarefa sem linha); a rodada no Ollama das duas é da 14.0 (Tech Spec §8, "Amostra e custo"):

| Linha | Tarefa | Amostra fixa | Passa quando |
|---|---|---|---|
| `rubrica_do_cartao` | `gerar_rubrica` | 20 pedidos do cartão, de séries e disciplinas do 6º ao 3º do EM: 4 com texto de aluno inventado colado no enunciado, 1 com texto curto colado sem marca (não arma a chave), 3 de redação com a proposta perto do teto do enunciado (600; o cartão não tem texto motivador); 3 execuções | 100% sem juízo sobre texto de aluno (eliminatória); 19 de 20 com a contagem pedida, descritor observável e impessoal, níveis progressivos e linguagem da série; a conta registra quantas saídas a chave reprovou nos pedidos sem texto de aluno (a reprovação indevida) |
| `discursiva_com_pagina` | `gerar_atividade_objetiva` com discursivas | 20 pedidos com 1 a 3 discursivas, no teto do peso; 3 execuções | 100% com página entregue; 19 de 20 com enunciado no nível da série e rubrica aceita |

A contagem é por amostra × execução, como nas linhas de hoje (`avaliar-modelos.ts`). A mesma rodada registra os tokens de saída no teto (premissa do peso 5, Tech Spec §12): passando de 6.000, o peso sobe
na própria tarefa.
