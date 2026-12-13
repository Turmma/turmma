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
| RF1 | `discursivas: 4` recusa; `quantidade: 18, discursivas: 3` recusa; `discursivas` ausente vale 0 (só objetiva, como hoje) | unidade, `packages/shared/src/assistente/assistente.test.ts` | teto 5; soma não conferida |
| RF1 | Discursiva gerada citando página fora dos trechos: `IA_SAIDA_INVALIDA`, nada gravado; com habilidade fora da seção da página: gravada com `habilidade: null` e `ia.habilidade_anulada` | integração | conferir só as objetivas |
| RF1 | Saída do modelo com rubrica 5 × 4 na atividade, ou descrição de 241: inválida (o esquema do modelo é mais estreito); a mesma rubrica, escrita pelo professor no `PUT`, grava | unidade (tarefa) e integração | usar o `rubricaSchema` da F6c na saída |
| RF1 | Saída truncada no teto de tokens: `IA_SAIDA_INVALIDA`, sem artefato | unidade, `tarefas.test.ts` | aceitar JSON parcial |
| RF1 | Editar a discursiva gerada: o `PUT` grava o enunciado do professor e mantém a `citacao` reenviada igual; `citacao` diferente de todas as do artefato é `ENTRADA_INVALIDA` | integração, `discursiva-a-mao.int.test.ts` | aceitar a `citacao` do corpo |
| RF1 | A versão adaptada e o PDF do artefato levam a `citacao` da discursiva | integração | a adaptação copiar sem `citacao` |
| RF2 | Os quatro pedidos do achado, postos nos campos do cartão (formato, enunciado ou tema, gênero, critérios, níveis, nomes "0, 40, 80, 120, 160, 200" no 4º), geram rubrica: nenhum recusado, `atribuiNotaOuConceito` não roda nos níveis | integração, `ferramentas-rubrica.int.test.ts` (novo) | rodar a conferência de nota nos níveis |
| RF2 | "120 pontos" e "de 0 a 200" numa descrição de nível passam a conferência de `gerar_rubrica`; a mesma frase numa saída de `propor_ferramenta` segue reprovada | unidade, `tarefas.test.ts` | desligar a conferência para todas as tarefas |
| RF2 | Contagem: pedidos 4 níveis e o modelo devolve um critério com 3: inválida; nomes de nível pedidos saem literais e na ordem; nome vazio ou repetido no critério, inválida; "demonstra esforço" numa descrição, inválida | unidade | tirar uma das conferências (uma linha por conferência) |
| RF2 | Enunciado "dá uma nota pra essa redação: <texto>": `422 JULGAMENTO_DE_TEXTO_DE_ALUNO` com a recusa fixa, nenhuma execução, consumo nem chamada ao falso | integração | a regra de entrada no comando, depois do `202` |
| RF2 | Nome de nível "nota de 0 a 200" e gênero "pontuação": não recusa (a regra de entrada só lê o enunciado) | integração | passar a regra em todos os campos |
| RF2 | Enunciado longo de texto colado (passa a regra de entrada) e o falso devolvendo "a rubrica sob medida para esse texto…" numa descrição: `julgaTextoDeAluno` reprova, sem artefato | unidade | não armar a segunda chave com o enunciado |
| RF2 | Sem trecho do material para o enunciado: gera sem `citacao`, e o artefato diz "Rubrica sem página do material"; com trecho, cita uma página entregue | integração e unidade de tela | exigir material (`MATERIAL_INSUFICIENTE`) |
| RF2 | O artefato nasce com `questoes: []` e uma discursiva (ou redação, com o gênero), o enunciado do professor, `habilidade: null`, o título sem o enunciado, sem entrega; aplica e encerra como a da F6c | integração | título com o enunciado |
| RF2 | Redação sem gênero no cartão: recusa; `nomesDosNiveis` com contagem diferente de `niveis`: recusa | unidade | — |
| RF3 | Os quatro pedidos do achado na conversa: `proposta_de_ferramenta` com `ferramenta: 'rubrica'`, parâmetros só turma e disciplina, nenhuma palavra da mensagem na proposta, e o falso **não** é chamado | unidade (`numeros.test.ts`) e integração (`assistente.int.test.ts`) | devolver `undefined` no `semModelo` |
| RF3 | As recusas que já existem (`AMOSTRAS_DA_REVISAO`, as de `r(...)`) seguem com a recusa fixa, inclusive "cria uma rubrica para esse tipo de texto" depois de texto colado | unidade | inverter a ordem (rubrica antes da recusa) |
| RF3 | Com `semProposta`, o pedido de rubrica recebe o texto fixo que aponta o cartão, sem proposta e sem modelo | unidade | proposta em `semProposta` |
| RF3 | Pedido de rubrica que o predicado não reconhece e o falso responde com rubrica em texto: o `conferir` reprova e a reserva devolve a proposta fixa | unidade | tirar o `isRubricaInteira` do `conferir` |
| RF3 | A proposta `rubrica` gravada em `mensagem_agente` relê pela página da conversa | integração | esquema antigo na leitura |
| RF4 | Papel com discursiva aplica (deixa de ser `MODO_INVALIDO`); `correcaoCega: true` no papel é `ENTRADA_INVALIDA`; ausente, grava `false` | integração, `aplicar-com-discursiva.int.test.ts` (o caso da linha 107 se inverte) | aceitar `true` |
| RF4 | Com 3 objetivas, 2 discursivas e 2 versões: as objetivas trocam de ordem entre versões e as discursivas são 4 e 5 nas duas; sem objetiva, `versoes: 2` é `ENTRADA_INVALIDA` | integração | embaralhar as discursivas |
| RF4 | O caderno traz o enunciado, a rubrica só com `mostrarRubrica` e as pautas do limite; a folha de resposta só tem as objetivas; sem objetiva, nenhuma folha | unidade, `cadernos-em-pdf.test.ts` | imprimir folha sem linha |
| RF4 | A leitura da foto de uma mista não muda: o conjunto gerado da F6b segue verde | unidade (o existente) | — |
| RF4 | PDF de 45 alunos em redação de 5.000 e de 20 discursivas no teto, medido: duração e atraso do event loop no documento da tarefa | medida | — |
| RF5 | Mista no papel: folha lida, encerrada, lançadas as duas discursivas de cada aluno (uma em branco), o lote aprova; o registro traz `corrigidas`, `emBranco`, `cega: false` | integração, `discursiva-no-papel.int.test.ts` (novo) | — (caminho feliz) |
| RF5 | Uma discursiva sem lançamento: `podeAprovar` falso, `DISCURSIVAS_PENDENTES`, e o insert direto em `validacao_do_lote` recusado pelo gatilho (`validacao_do_lote_discursivas_corrigidas`) | integração | o gatilho sem o ramo do papel (passaria vazio, sem `resposta_discursiva`) |
| RF5 | Redação no papel: "Marcar presente" (`marcas: []`) cria a tentativa; quem faltou não tem; encerrada, o lote tem só os presentes e aprova sem o que faltou | integração | criar tentativa para toda folha no encerrar |
| RF5 | `marcas: []` numa prova com objetiva: `ENTRADA_INVALIDA`, nada gravado | integração | aceitar em qualquer prova |
| RF5 | Lançamento antes de encerrar, de aluno sem tentativa, de outra aplicação ou com `numero` de objetiva: o `404` do inexistente | integração | conferir só a turma |
| RF5 | `niveis` com tamanho diferente dos critérios ou índice fora: `NIVEL_INVALIDO`; devolutiva acima do teto do formato: `ENTRADA_INVALIDA` | integração | — |
| RF5 | Depois da aprovação, lançar de novo sem `reabrir`: `CONFLITO`; com `reabrir`: versão 2 pendente, lote substituto, o aluno lê a 1 até a reaprovação (a regra da F6c, pelo núcleo extraído) | integração, `rever-correcao.int.test.ts` de precedente | duplicar a regra no papel |
| RF5 | Nenhuma resposta nem tabela do papel guarda texto do aluno: `resposta_discursiva` vazia para a aplicação; o `meu-diagnostico` traz `texto: null` | integração | — |
| RF5 | `GET …/papel/folhas` encerrada traz `discursivas { lancadas, total }` por aluno; a pendente do Aprovar conta o mesmo (uma função, `consultaDasPendentes`) | integração | contar no service do papel à parte |
| Borda | Função `conversa_e_ferramentas` suspensa: o `POST` da rubrica e a geração respondem `FUNCAO_SUSPENSA`, sem execução; o `PUT` à mão da F6c segue | integração | conferir a suspensão só na tela |

## 2. Isolamento

| Rota | Casos (todos o mesmo `404` do inexistente, nada gravado) | Mutação |
|---|---|---|
| `POST /v1/ferramentas/rubrica/gerar` | turma da escola B; turma da própria escola sem vínculo; disciplina sem vínculo; vínculo pendente | tirar o `turmaComDisciplina` |
| `GET` e `PUT …/papel/alunos/:alunoId/discursivas[/:numero]` | aplicação da escola B; colega sem vínculo na turma; aluno da escola B; aluno de outra aplicação da mesma turma; aluno que faltou; `alunoId` malformado (`IdPipe`); coordenação e aluno pedindo | tirar a escola do repository; trocar a conferência do lote pela da turma |
| `PUT …/papel/alunos/:alunoId/respostas` com `marcas: []` | as da F6b (`prova-no-papel-isolamento.int.test.ts`) seguem | — |

O teste é efetivo: com a cláusula de escola tirada do repository do lançamento, o caso da escola B fica vermelho.

## 3. Corridas

| Trava | Ordem forçada | Mutação que o deixa vermelho |
|---|---|---|
| Lançamento × aprovação | com tudo lançado, a aprovação segura a aplicação; o lançamento chega depois e recebe `CONFLITO`; na ordem inversa, a aprovação leva a versão lançada | o lançamento travar a aplicação em `for share` |
| Aprovação × lançamento que falta | o lançamento da última pendente segura a trava; a aprovação chega depois e passa, vendo zero | conferir pendentes antes da trava |
| Lançamento duplo | dois `PUT` do mesmo aluno e número, o primeiro segurando a trava: uma pendente, com a devolutiva do segundo | insert da versão seguinte no lugar do upsert |
| Presença × encerrar | o encerrar segura a aplicação; o "Marcar presente" chega depois e recebe o `404` (encerrada); na ordem inversa, o aluno entra no lote | conferir o estado antes da trava |
| Reabrir no papel × reabrir | as duas reaberturas de alunos diferentes, uma segurando a trava: um lote substituto só | criar lote sem olhar o pendente |
| Clique duplo no cartão | dois `POST` da rubrica com a mesma `chaveEnvio`: uma execução | tirar a idempotência da chave |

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
| Log capturado do lançamento e da geração da rubrica: só ids; o enunciado e a devolutiva não aparecem | integração |

## 6. Telas e textos

| Tela | Estados e textos | Camada |
|---|---|---|
| Ferramentas › Rubrica | categoria Corrigir; campos; o aviso fixo; a recusa fixa em `role="alert"`; redação exige gênero; suspensa: a frase da suspensão; 360 px sem rolagem lateral | unidade de tela e e2e (`professor-ferramentas.spec.ts`) |
| Ferramentas › Atividade | rótulo "Atividade"; "Discursivas" 0 a 3; a soma acima de 20 avisada | unidade de tela |
| Conversa | a proposta `rubrica` mostra as duas opções com o mesmo peso e abre o cartão vazio, só com turma e disciplina | unidade de tela e e2e (`a2-assistente.spec.ts`) |
| Artefato | a página citada da discursiva; "Rubrica sem página do material" | unidade de tela |
| Aplicar | papel liberado com discursiva; sem "Correção cega" no papel, com o porquê; "Imprimir a rubrica no caderno" | unidade de tela |
| Prova no papel | sem objetiva, "Marcar presente" e "Desfazer"; encerrada, "Discursivas: N de M lançadas" por aluno | unidade de tela e e2e |
| Lançar as discursivas (nova) | por aluno; `fieldset` por critério; "Em branco"; devolutiva com o teto; "Salvar e ir para o próximo aluno"; erro do salvar no item; a 1366 × 768 e a 360 px; aberta do Aprovar por "Faltam N discursivas" | unidade de tela e e2e (`professor-prova-no-papel.spec.ts`) |
| Resultado do aluno | no papel, "Sua resposta está no caderno que você entregou.", a rubrica com o nível e a devolutiva; em branco, "Você não respondeu esta questão."; nenhum "0 de 0" na lista | unidade de tela (`ResultadoDaDiscursiva.test.tsx`) |
| Textos desmentidos | os da Tech Spec §9, cada um com o `grep` vazio da frase antiga | unidade |
